#!/usr/bin/env bash
# PrepPoint: saytni yangi domenga ko'chirish (bitta buyruq, qayta ishga tushirish xavfsiz — idempotent).
#
#   sudo bash infra/change-domain.sh <yangi-domen> [parametrlar]
#
# Parametrlar:
#   --alias <nom>        sayt to'g'ridan-to'g'ri ochiladigan qo'shimcha nom (masalan www.<yangi-domen>); takrorlash mumkin
#   --no-redirect        hozirgi domenni OLD_DOMAINS ga qo'shmaslik (eski domendan yo'naltirish bo'lmaydi)
#   --email <manzil>     Let's Encrypt hisobi uchun email (faqat serverda hali certbot hisobi bo'lmasa kerak)
#   --skip-dns-check     DNS/HTTP tekshiruvini o'tkazib yuborish (tavsiya etilmaydi)
#   --dry-run            faqat reja va tekshiruvlar; hech narsa o'zgarmaydi
#   -y, --yes            tasdiqlash so'ralmaydi
#
# Qadamlar:
#   1. yangi nomlar (va yo'naltiriladigan eski nomlar) shu serverga qarashini tekshiradi: DNS + HTTP orqali
#      infra/certbot/www dagi vaqtinchalik faylni o'qib ko'radi (certbot webroot aynan shu yo'l bilan ishlaydi);
#   2. certbot webroot bilan sertifikat oladi yoki kengaytiradi (bitta sertifikat, barcha nomlar SAN da;
#      nomlar o'zgarmagan va muddati uzoq bo'lsa — hech narsa qilmaydi);
#   3. .env da DOMAIN, DOMAINS, PUBLIC_URL, CORS_ORIGINS, OLD_DOMAINS (va eski domenga qaragan PUBLIC_API_URL) ni
#      yangilaydi — avval .env.bak-<vaqt> nusxasi olinadi (faqat o'zgarish bo'lsa);
#   4. yangi nginx konfiguratsiyasini `nginx -t` bilan sinaydi (xato bo'lsa .env qaytariladi), so'ng nginx, api,
#      worker ni yangi sozlamalar bilan qayta yaratadi va https://<yangi-domen>/health ni kutadi;
#   5. setup-bot: Telegram webhook va menyu tugmasi yangi manzilga;
#   6. qo'lda qilinadigan qolgan ishlarni chiqaradi (Payme/Click/Uzum kabinetlari, BotFather, watchdog).
# Sirlar (tokenlar, parollar) chiqarilmaydi; hech qanday ma'lumot (baza, sertifikat, zaxira) o'chirilmaydi.
set -euo pipefail

die() { echo "XATO: $*" >&2; exit 1; }
info() { echo "==> $*"; }
warn() { echo "OGOHLANTIRISH: $*" >&2; }

usage() { sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT"
ENV_FILE="$ROOT/.env"
WEBROOT="$ROOT/infra/certbot/www"
LE_DIR="$ROOT/infra/certbot/conf"

# ───────── parametrlar ─────────
NEW=""
ALIASES=()
REDIRECT=1
EMAIL=""
DNS_CHECK=1
DRY=0
YES=0
while [ $# -gt 0 ]; do
  case "$1" in
    --alias) [ $# -ge 2 ] || die "--alias nom talab qiladi"; ALIASES+=("$2"); shift 2 ;;
    --no-redirect) REDIRECT=0; shift ;;
    --email) [ $# -ge 2 ] || die "--email manzil talab qiladi"; EMAIL=$2; shift 2 ;;
    --skip-dns-check) DNS_CHECK=0; shift ;;
    --dry-run) DRY=1; shift ;;
    -y|--yes) YES=1; shift ;;
    -h|--help) usage 0 ;;
    -*) echo "Noma'lum parametr: $1" >&2; usage 1 ;;
    *) [ -z "$NEW" ] || die "faqat bitta yangi domen beriladi"; NEW=$1; shift ;;
  esac
done
[ -n "$NEW" ] || usage 1

# ───────── yordamchilar ─────────
norm_name() { local n=${1,,}; n=${n#http://}; n=${n#https://}; n=${n%%/*}; printf '%s' "$n"; }
valid_name() { [[ $1 =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$ ]]; }
# .env dan qiymat (oxirgi qator ustun; qo'shtirnoq va \r olib tashlanadi). Faqat sir bo'lmagan kalitlar o'qiladi.
env_get() { { grep -E "^$1=" "$ENV_FILE" 2>/dev/null || true; } | tail -n 1 | cut -d= -f2- | tr -d "\"'\r"; }
split_list() { tr ',; ' '\n\n\n' <<<"${1:-}" | sed '/^$/d'; }
join_by() { local IFS=$1; shift; printf '%s' "$*"; }
in_list() { local x=$1; shift; local y; for y in "$@"; do [ "$x" = "$y" ] && return 0; done; return 1; }

if docker compose version >/dev/null 2>&1; then DC=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then DC=(docker-compose)
else die "docker compose topilmadi"; fi

[ -f "$ENV_FILE" ] || die ".env topilmadi ($ENV_FILE)"
[ -f docker-compose.yml ] || die "docker-compose.yml topilmadi — skript repo ichidagi infra/ dan ishga tushirilsin"

# bir vaqtda ikki marta ishga tushmasin
if command -v flock >/dev/null 2>&1; then
  mkdir -p "$ROOT/infra/certbot"
  exec 9>"$ROOT/infra/certbot/.change-domain.lock"
  flock -n 9 || die "change-domain.sh allaqachon ishlayapti"
fi

# ───────── reja ─────────
NEW=$(norm_name "$NEW")
valid_name "$NEW" || die "domen noto'g'ri: $NEW"

CUR=$(norm_name "$(env_get DOMAIN)")
CUR_PUBLIC_URL=$(env_get PUBLIC_URL)
CUR_API_URL=$(env_get PUBLIC_API_URL)
mapfile -t CUR_DOMAINS < <(split_list "$(env_get DOMAINS)" | while read -r n; do norm_name "$n"; echo; done | sed '/^$/d')
mapfile -t CUR_OLD < <(split_list "$(env_get OLD_DOMAINS)" | while read -r n; do norm_name "$n"; echo; done | sed '/^$/d')

# sayt to'g'ridan-to'g'ri ochiladigan nomlar: yangi domen + --alias lar
SERVE=("$NEW")
for a in "${ALIASES[@]+"${ALIASES[@]}"}"; do
  a=$(norm_name "$a"); valid_name "$a" || die "alias noto'g'ri: $a"
  in_list "$a" "${SERVE[@]}" || SERVE+=("$a")
done
# domen o'zgarmagan bo'lsa (qayta ishga tushirish), avvalgi alias'lar saqlanadi
if [ "$CUR" = "$NEW" ]; then
  for a in "${CUR_DOMAINS[@]+"${CUR_DOMAINS[@]}"}"; do valid_name "$a" && ! in_list "$a" "${SERVE[@]}" && SERVE+=("$a"); done
fi

# yo'naltiriladigan eski nomlar: avvalgi OLD_DOMAINS + (domen o'zgarsa) hozirgi DOMAIN va DOMAINS
OLD=()
CANDIDATES=("${CUR_OLD[@]+"${CUR_OLD[@]}"}")
if [ "$REDIRECT" = 1 ] && [ -n "$CUR" ] && [ "$CUR" != "$NEW" ]; then
  CANDIDATES+=("$CUR" "${CUR_DOMAINS[@]+"${CUR_DOMAINS[@]}"}")
fi
for o in "${CANDIDATES[@]+"${CANDIDATES[@]}"}"; do
  [ -n "$o" ] || continue
  [ "$o" = localhost ] && continue
  valid_name "$o" || { warn "eski nom noto'g'ri, tashlab yuborildi: $o"; continue; }
  in_list "$o" "${SERVE[@]}" && continue
  in_list "$o" "${OLD[@]+"${OLD[@]}"}" || OLD+=("$o")
done

# ───────── 1. DNS va HTTP tekshiruvi ─────────
PROBE_FILE=""
cleanup() { [ -n "$PROBE_FILE" ] && rm -f "$PROBE_FILE"; return 0; }
trap cleanup EXIT

reaches_here() {
  # $1 — nom. DNS'da bo'lishi va http://<nom>/.well-known/acme-challenge/<fayl> shu serverdagi faylni qaytarishi kerak.
  local name=$1 ips got
  ips=$(getent ahosts "$name" 2>/dev/null | awk '{print $1}' | sort -u | paste -sd' ' - || true)
  if [ -z "$ips" ]; then echo "  $name: DNS yozuvi yo'q"; return 1; fi
  got=$(curl -fsS -m 10 -H 'Cache-Control: no-cache' "http://$name/.well-known/acme-challenge/$(basename "$PROBE_FILE")" 2>/dev/null || true)
  if [ "$got" = "$PROBE_TOKEN" ]; then echo "  $name → $ips: shu server ✓"; return 0; fi
  echo "  $name → $ips: boshqa serverga qaraydi yoki 80-port yopiq ✗"
  return 1
}

if [ "$DNS_CHECK" = 1 ]; then
  command -v curl >/dev/null || die "curl kerak"
  command -v getent >/dev/null || die "getent kerak"
  mkdir -p "$WEBROOT/.well-known/acme-challenge" 2>/dev/null || die "$WEBROOT ga yozib bo'lmadi — sudo bilan ishga tushiring"
  PROBE_TOKEN=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
  PROBE_FILE="$WEBROOT/.well-known/acme-challenge/marra-check-$PROBE_TOKEN"
  printf '%s' "$PROBE_TOKEN" > "$PROBE_FILE" || die "$PROBE_FILE ni yozib bo'lmadi — sudo bilan ishga tushiring"
  chmod 644 "$PROBE_FILE"
  info "DNS tekshiruvi (yangi nomlar)"
  for n in "${SERVE[@]}"; do
    reaches_here "$n" || die "$n shu serverga qaramaydi. DNS A/AAAA yozuvini shu server IP'siga qarating (tarqalishi bir necha daqiqa–soat) va qayta urining. DNS to'g'ri, lekin server o'z tashqi IP'siga ulana olmasa (NAT) — --skip-dns-check (certbot baribir o'zi tekshiradi)."
  done
  if [ ${#OLD[@]} -gt 0 ]; then
    info "DNS tekshiruvi (yo'naltiriladigan eski nomlar)"
    KEEP=()
    for n in "${OLD[@]}"; do
      if reaches_here "$n"; then KEEP+=("$n"); else warn "$n endi shu serverga qaramaydi — yo'naltirish va sertifikatdan chiqarildi"; fi
    done
    OLD=("${KEEP[@]+"${KEEP[@]}"}")
  fi
  rm -f "$PROBE_FILE"; PROBE_FILE=""
else
  warn "DNS tekshiruvi o'tkazib yuborildi (--skip-dns-check)"
fi

CERT_NAMES=("${SERVE[@]}" "${OLD[@]+"${OLD[@]}"}")
NEW_DOMAINS=$(join_by , "${SERVE[@]}")
NEW_OLD=$(join_by , "${OLD[@]+"${OLD[@]}"}")
NEW_CORS=$(for n in "${SERVE[@]}"; do printf 'https://%s\n' "$n"; done | paste -sd, -)
NEW_PUBLIC_URL="https://$NEW"
NEW_API_URL=$CUR_API_URL
if [ -n "$CUR_API_URL" ]; then
  api_host=$(norm_name "$CUR_API_URL")
  if [ "$api_host" = "$CUR" ] || in_list "$api_host" "${OLD[@]+"${OLD[@]}"}" "${CUR_OLD[@]+"${CUR_OLD[@]}"}"; then
    NEW_API_URL="https://$NEW${CUR_API_URL#*://$api_host}"
  else
    warn "PUBLIC_API_URL boshqa xostga qaraydi ($api_host) — o'zgartirilmadi"
  fi
fi

echo
info "Reja"
EMPTY="(bo'sh)"
NONE="(yo'q)"
echo "  DOMAIN        ${CUR:-$EMPTY} → $NEW"
echo "  DOMAINS       → $NEW_DOMAINS"
echo "  PUBLIC_URL    ${CUR_PUBLIC_URL:-$EMPTY} → $NEW_PUBLIC_URL"
echo "  CORS_ORIGINS  → $NEW_CORS"
echo "  OLD_DOMAINS   → ${NEW_OLD:-$NONE}  (301 → https://$NEW; /api/pay/* va /bot/webhook shu yerda qabul qilinadi)"
if [ "$NEW_API_URL" != "$CUR_API_URL" ]; then echo "  PUBLIC_API_URL $CUR_API_URL → $NEW_API_URL"; fi
echo "  Sertifikat    live/$NEW: $(join_by ' ' "${CERT_NAMES[@]}")"
echo

if [ "$DRY" = 1 ]; then info "--dry-run: hech narsa o'zgartirilmadi"; exit 0; fi
if [ "$YES" != 1 ]; then
  [ -t 0 ] || die "tasdiqlash uchun terminal yo'q — -y bilan ishga tushiring"
  read -r -p "Davom etilsinmi? [y/N] " ans
  [[ ${ans,,} =~ ^(y|ha|yes)$ ]] || die "bekor qilindi"
fi

# ───────── 2. sertifikat ─────────
info "Sertifikat (certbot webroot)"
CB_ARGS=(certonly --webroot -w /var/www/certbot --cert-name "$NEW" --non-interactive --agree-tos --keep-until-expiring --renew-with-new-domains)
for n in "${CERT_NAMES[@]}"; do CB_ARGS+=(-d "$n"); done
if [ -n "$EMAIL" ]; then CB_ARGS+=(--email "$EMAIL" --no-eff-email)
elif [ ! -d "$LE_DIR/accounts" ]; then CB_ARGS+=(--register-unsafely-without-email); fi
"${DC[@]}" run --rm --no-deps --entrypoint certbot certbot "${CB_ARGS[@]}"
[ -f "$LE_DIR/live/$NEW/fullchain.pem" ] || die "sertifikat topilmadi: $LE_DIR/live/$NEW/fullchain.pem"

# ───────── 3. .env ─────────
set_env() {
  # set_env <fayl> <kalit> <qiymat> — mavjud qator(lar) almashtiriladi, bo'lmasa oxiriga qo'shiladi
  local file=$1 key=$2 val=$3 tmp
  tmp=$(mktemp "$ROOT/.env.tmp.XXXXXX")
  awk -v k="$key" -v v="$val" 'BEGIN { done = 0 }
    $0 ~ "^" k "=" { print k "=" v; done = 1; next }
    { print }
    END { if (!done) print k "=" v }' "$file" > "$tmp"
  cat "$tmp" > "$file"   # cat — fayl egasi va huquqlari (600) saqlanadi
  rm -f "$tmp"
}

info ".env"
WORK=$(mktemp "$ROOT/.env.new.XXXXXX")
chmod 600 "$WORK"
cat "$ENV_FILE" > "$WORK"
set_env "$WORK" DOMAIN "$NEW"
set_env "$WORK" DOMAINS "$NEW_DOMAINS"
set_env "$WORK" PUBLIC_URL "$NEW_PUBLIC_URL"
set_env "$WORK" CORS_ORIGINS "$NEW_CORS"
set_env "$WORK" OLD_DOMAINS "$NEW_OLD"
if [ "$NEW_API_URL" != "$CUR_API_URL" ]; then set_env "$WORK" PUBLIC_API_URL "$NEW_API_URL"; fi
BACKUP=""
if cmp -s "$WORK" "$ENV_FILE"; then
  echo "  o'zgarish yo'q"
  rm -f "$WORK"
else
  BACKUP="$ROOT/.env.bak-$(date +%Y%m%d-%H%M%S)"
  cp -p "$ENV_FILE" "$BACKUP"
  chmod 600 "$BACKUP"
  cat "$WORK" > "$ENV_FILE"
  rm -f "$WORK"
  echo "  yangilandi (avvalgi nusxa: $(basename "$BACKUP"))"
fi
restore_env() {
  if [ -n "$BACKUP" ]; then cat "$BACKUP" > "$ENV_FILE"; warn ".env avvalgi holatiga qaytarildi ($(basename "$BACKUP"))"; fi
}

# ───────── 4. nginx, api, worker ─────────
info "nginx image tekshiruvi"
if ! "${DC[@]}" run --rm --no-deps --entrypoint sh nginx -c 'test -x /docker-entrypoint.d/40-marra-domains.sh' >/dev/null 2>&1; then
  echo "  image eski (domenlar skripti yo'q) — qayta yig'iladi"
  "${DC[@]}" build nginx || { restore_env; die "nginx image yig'ilmadi"; }
fi
info "nginx konfiguratsiyasi sinovi (nginx -t)"
if ! "${DC[@]}" run --rm --no-deps nginx nginx -t; then
  restore_env
  die "nginx konfiguratsiyasi xato — hech narsa qayta ishga tushirilmadi"
fi
info "nginx, api, worker yangi sozlamalar bilan"
"${DC[@]}" up -d --no-deps nginx api worker

info "https://$NEW/health kutilmoqda"
ok=0
for _ in $(seq 1 30); do
  if curl -fsS -m 5 "https://$NEW/health" >/dev/null 2>&1; then ok=1; break; fi
  sleep 2
done
[ "$ok" = 1 ] || die "https://$NEW/health javob bermadi — \`${DC[*]} logs nginx api\` ni tekshiring (.env nusxasi: ${BACKUP:-$NONE})"
echo "  ok"

# ───────── 5. bot ─────────
info "Telegram bot: webhook va menyu tugmasi"
if [ "$(env_get BOT_MODE)" = webhook ]; then
  "${DC[@]}" run --rm --no-deps api node dist/setup-bot.js || warn "setup-bot xato bilan tugadi — keyinroq qo'lda: ${DC[*]} run --rm api node dist/setup-bot.js"
else
  warn "BOT_MODE webhook emas — webhook o'rnatilmadi"
fi

# ───────── 6. qo'lda qilinadiganlar ─────────
cat <<EOF

Tayyor: sayt https://$NEW da. Qo'lda qolgan ishlar:
  1. Payme kabinet (merchant.paycom.uz) → kassa → «Endpoint URL»: https://$NEW/api/pay/payme
  2. Click kabinet (merchant.click.uz) → servis → Prepare URL: https://$NEW/api/pay/click/prepare,
     Complete URL: https://$NEW/api/pay/click/complete
  3. Uzum Bank Merchant: callback manzillari https://$NEW/api/pay/uzum/{check,create,confirm,reverse,status}
     (Uzum menejeriga yozma ravishda yuboriladi)
  4. BotFather → /myapps → Mini App → Edit Web App URL: https://$NEW
     (menyu tugmasi va webhook setup-bot bilan allaqachon yangilandi)
  5. Kuzatuv (watchdog): /etc/marra-watchdog.env da SITE= qatori bo'lsa — SITE=https://$NEW qiling yoki o'chiring
     (SITE bo'lmasa .env dagi DOMAIN ishlatiladi); skriptni yangilash: sudo install -m 755 infra/watchdog/marra-watchdog.sh /usr/local/bin/
EOF
if [ -n "$NEW_OLD" ]; then
cat <<EOF
  6. Eski domen(lar) ($NEW_OLD) yo'naltirilmoqda; to'lov kabinetlari yangilangach ham kamida bir necha oy
     DNS'ni saqlang (eski havolalar va Payme qaytish manzillari). Keyin .env dan OLD_DOMAINS ni olib,
     \`${DC[*]} up -d nginx\` qiling; eski sertifikat: \`${DC[*]} run --rm --entrypoint certbot certbot certificates\`.
EOF
fi
