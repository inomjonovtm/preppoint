#!/bin/sh
# PrepPoint: nginx konteyneri ishga tushganda (docker-entrypoint.d) domenlar konfiguratsiyasini yozadi.
#   DOMAIN       — asosiy domen (TLS sertifikati /etc/letsencrypt/live/$DOMAIN/ da; Mini App shu yerda ochiladi)
#   DOMAINS      — ixtiyoriy, vergul bilan: sayt TO'G'RIDAN-TO'G'RI ochiladigan qo'shimcha nomlar (masalan www.<domen>)
#   OLD_DOMAINS  — ixtiyoriy, vergul bilan: eski domenlar. Ulardagi har qanday so'rov asosiy domenga yo'li bilan
#                  301 (GET) / 308 (/api/*) qilib yo'naltiriladi. Istisno: to'lov tizimlari (/api/pay/*) va Telegram
#                  webhook (/bot/webhook) — ular POST'ni yo'naltirishga ergashmaydi, shuning uchun kabinetlarda yangi
#                  manzil yozilguncha eski domenda ham to'g'ridan-to'g'ri qabul qilinadi.
# Natija:
#   /etc/nginx/marra/server-names.conf    — `server_name <DOMAIN> <DOMAINS...>;` (asosiy server bloklari include qiladi)
#   /etc/nginx/conf.d/marra-old-domains.conf — OLD_DOMAINS bo'lsa yo'naltirish bloklari, bo'lmasa o'chiriladi
# Noto'g'ri nom (harf, raqam, nuqta, chiziqchadan boshqa belgi) tashlab yuboriladi va logga yoziladi —
# bitta xato nom butun saytni to'xtatib qo'ymasin. Sertifikat barcha nomlarni (SAN) qamrashi kerak:
# infra/change-domain.sh shunday oladi.
set -eu

ME=marra-domains
# (yo'llarni o'zgartirish faqat sinov uchun)
OUT_DIR=${MARRA_NGINX_OUT_DIR:-/etc/nginx/marra}
OLD_CONF=${MARRA_NGINX_OLD_CONF:-/etc/nginx/conf.d/marra-old-domains.conf}
mkdir -p "$OUT_DIR"

log() { echo "$ME: $*"; }

lower() { printf '%s' "$1" | tr 'A-Z' 'a-z'; }

# vergul, nuqta-vergul va bo'shliqlar bilan ajratilgan ro'yxat → bo'shliq bilan ajratilgan
split() { printf '%s' "$1" | tr ',;' '  '; }

valid() {
  printf '%s' "$1" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$'
}

contains() {
  # contains "<ro'yxat>" "<nom>"
  case " $1 " in *" $2 "*) return 0 ;; *) return 1 ;; esac
}

primary=$(lower "${DOMAIN:-localhost}")
primary=${primary#http://}
primary=${primary#https://}
primary=${primary%/}
if ! valid "$primary"; then
  log "DOMAIN noto'g'ri ($primary) — localhost ishlatiladi"
  primary=localhost
fi

names="$primary"
for n in $(split "${DOMAINS:-}"); do
  n=$(lower "$n")
  if ! valid "$n"; then log "DOMAINS: noto'g'ri nom tashlab yuborildi: $n"; continue; fi
  contains "$names" "$n" || names="$names $n"
done

old=""
for n in $(split "${OLD_DOMAINS:-}"); do
  n=$(lower "$n")
  if ! valid "$n"; then log "OLD_DOMAINS: noto'g'ri nom tashlab yuborildi: $n"; continue; fi
  if contains "$names" "$n"; then log "OLD_DOMAINS: $n DOMAIN/DOMAINS da ham bor — yo'naltirilmaydi"; continue; fi
  contains "$old" "$n" || old="${old:+$old }$n"
done

printf 'server_name %s;\n' "$names" > "$OUT_DIR/server-names.conf"
log "server_name: $names"

if [ -z "$old" ]; then
  rm -f "$OLD_CONF"
  exit 0
fi

proxy_headers='    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;'

cat > "$OLD_CONF" <<EOF
# infra/nginx-domains.sh yozgan (qo'lda o'zgartirmang): eski domenlar → https://$primary
server {
  listen 80;
  server_name $old;
  location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; default_type text/plain; }
  location / { return 301 https://$primary\$request_uri; }
}

server {
  listen 443 ssl;
  http2 on;
  server_name $old;

  ssl_certificate     /etc/letsencrypt/live/$primary/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/$primary/privkey.pem;

  add_header Strict-Transport-Security "max-age=31536000" always;
  add_header X-Content-Type-Options nosniff always;
  client_max_body_size 256k;
  set \$api_up api:3000;

  # To'lov tizimlari (Payme, Click, Uzum) va Telegram webhook yo'naltirishga ergashmaydi — shu yerda qabul qilinadi
  location ^~ /api/pay/ {
    client_max_body_size 1m;
    limit_req zone=api burst=120 nodelay;
    proxy_pass http://\$api_up;
$proxy_headers
  }
  location = /bot/webhook {
    client_max_body_size 1m;
    proxy_pass http://\$api_up;
$proxy_headers
  }

  # API: usul (POST/PUT) saqlansin
  location /api/ { return 308 https://$primary\$request_uri; }
  location / { return 301 https://$primary\$request_uri; }
}
EOF
log "eski domenlar → https://$primary: $old"
