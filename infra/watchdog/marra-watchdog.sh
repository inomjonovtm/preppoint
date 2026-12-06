#!/bin/sh
# PrepPoint watchdog: har daqiqada sayt, API va server resurslarini tekshiradi.
# Muammo 2 marta ketma-ket takrorlansa — egasiga Telegram'da xabar; tiklanganda — «tiklandi» xabari.
# Har bir nosozlik /var/log/marra-watchdog.log ga yoziladi (uzilishlar tarixi).
#
# Sozlamalar: /etc/marra-watchdog.env (root, 600):
#   ALERT_CHAT_ID=<egasining Telegram id>
#   ENV_FILE=/home/ubuntu/marra/.env   (BOT_TOKEN va DOMAIN shu yerdan o'qiladi)
#   SITE=https://<domen>               (ixtiyoriy; bo'lmasa ENV_FILE dagi DOMAIN — domen almashsa o'zi ergashadi)
set -u

CONF=/etc/marra-watchdog.env
[ -r "$CONF" ] && . "$CONF"
ENV_FILE=${ENV_FILE:-/home/ubuntu/marra/.env}
STATE_DIR=/var/lib/marra-watchdog
LOG=/var/log/marra-watchdog.log
mkdir -p "$STATE_DIR"

env_get() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | head -1 | cut -d= -f2- | tr -d "\"'\r"; }
BOT_TOKEN=$(env_get BOT_TOKEN)
if [ -z "${SITE:-}" ]; then
  d=$(env_get DOMAIN)
  SITE=${d:+https://$d}
fi
if [ -z "${SITE:-}" ]; then
  echo "$(date '+%Y-%m-%d %H:%M:%S') CONFIG SITE ham, $ENV_FILE dagi DOMAIN ham yo'q" >> "$LOG"
  exit 1
fi

now() { date '+%Y-%m-%d %H:%M:%S'; }

send() {
  [ -n "${BOT_TOKEN:-}" ] && [ -n "${ALERT_CHAT_ID:-}" ] || return 0
  curl -s -m 15 -o /dev/null "https://api.telegram.org/bot${BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${ALERT_CHAT_ID}" \
    --data-urlencode "text=$1" \
    --data-urlencode "disable_web_page_preview=true" || true
}

# Sinov: `sudo marra-watchdog.sh --test` — egasiga bitta sinov xabari
if [ "${1:-}" = "--test" ]; then
  r=$(curl -s -m 15 "https://api.telegram.org/bot${BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${ALERT_CHAT_ID:-}" \
    --data-urlencode "text=🔔 PrepPoint kuzatuv tizimi yoqildi. Sayt, API, disk va xotira har daqiqada tekshiriladi. Biror narsa ishlamay qolsa — shu yerga xabar keladi, tiklanganda ham.")
  echo "$r" | grep -o '"ok":[a-z]*'
  exit 0
fi

# check <nom> <izoh> <ok? 0/1>
check() {
  name=$1; label=$2; ok=$3; detail=$4
  f="$STATE_DIR/$name"
  fails=$(cat "$f.fails" 2>/dev/null || echo 0)
  if [ "$ok" = 1 ]; then
    if [ -f "$f.down" ]; then
      since=$(cat "$f.down"); dur=$(( $(date +%s) - since ))
      rm -f "$f.down"
      echo "$(now) RECOVERED $name after ${dur}s" >> "$LOG"
      send "✅ PrepPoint: ${label} tiklandi (uzilish ~$(( (dur + 59) / 60 )) daqiqa davom etdi)."
    fi
    echo 0 > "$f.fails"
  else
    fails=$((fails + 1)); echo "$fails" > "$f.fails"
    echo "$(now) FAIL $name ($fails) $detail" >> "$LOG"
    if [ "$fails" -eq 2 ] && [ ! -f "$f.down" ]; then
      date +%s > "$f.down"
      send "🔴 PrepPoint: ${label} ishlamayapti. ${detail}"
    fi
  fi
}

# 0) Server soati. Provayder VM ni to'xtatib turib qaytarsa, tizim soati orqada qoladi (2026-12-01: 10,5 soat) va
#    har bir kirish «auth_date kelajakda» bilan 401 oladi. NTP (UDP 123) bu serverda yopiq, apparat soati (RTC) esa to'g'ri.
#    Soat faqat RTC va internet vaqti (HTTPS Date) bir-biriga mos kelgandagina RTC dan tiklanadi.
CLOCK_MAX=${CLOCK_MAX:-5}        # shuncha soniyadan katta farq tuzatiladi
CLOCK_RTC=${CLOCK_RTC:-/sys/class/rtc/rtc0/since_epoch}
CLOCK_DRY=${CLOCK_DRY:-}         # sinov: bo'sh bo'lmasa soat o'zgartirilmaydi
abs() { echo "${1#-}"; }
web_time() {
  # soat noto'g'ri bo'lsa sertifikat muddati ham «xato» ko'rinadi, shuning uchun -k; qiymat faqat RTC ni tasdiqlashga ishlatiladi
  for u in https://www.google.com https://api.telegram.org https://www.cloudflare.com; do
    d=$(curl -skI -m 8 "$u" | sed -n 's/^[Dd]ate: //p' | tr -d '\r' | head -1)
    [ -n "$d" ] && date -d "$d" +%s 2>/dev/null && return 0
  done
  return 1
}
rtc=$(cat "$CLOCK_RTC" 2>/dev/null)
case "$rtc" in
  ''|*[!0-9]*) : ;;
  *)
    diff=$((rtc - $(date +%s)))
    if [ "$(abs $diff)" -gt "$CLOCK_MAX" ]; then
      web=$(web_time || true)
      rtc=$(cat "$CLOCK_RTC")
      if [ -z "$web" ]; then
        check clock "Server soati" 0 "Farq ${diff} s, internet vaqti olinmadi; keyingi daqiqada yana urinaman"
      elif [ "$(abs $((rtc - web)))" -le 5 ]; then
        [ -n "$CLOCK_DRY" ] || date -u -s "@$(cat "$CLOCK_RTC")" >/dev/null 2>&1
        left=$(( $(cat "$CLOCK_RTC") - $(date +%s) ))
        if [ -n "$CLOCK_DRY" ]; then
          echo "DRY: soat tuzatilardi, farq ${diff} s"
        elif [ "$(abs $left)" -le 2 ]; then
          echo "$(now) CLOCK fixed ${diff}s" >> "$LOG"
          check clock "Server soati" 1 ""
          [ "$(abs $diff)" -ge 60 ] && send "🕒 PrepPoint: server soati ~$(( ($(abs $diff) + 59) / 60 )) daqiqaga adashgan edi, o'zi to'g'rilandi. Odatda bu provayder serverni to'xtatib turganini bildiradi."
        else
          check clock "Server soati" 0 "Farq ${diff} s, tuzatib bo'lmadi"
        fi
      elif [ "$(abs $((web - $(date +%s))))" -le 30 ]; then
        check clock "Server soati" 1 ""   # tizim soati to'g'ri, RTC adashgan: tegilmaydi
      else
        check clock "Server soati" 0 "Farq ${diff} s, apparat soati va internet vaqti mos emas; qo'lda tekshirish kerak"
      fi
    else
      check clock "Server soati" 1 ""
    fi
    ;;
esac

# 1) Sayt (nginx + TLS)
code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$SITE/")
[ "$code" = 200 ] && check site "Sayt" 1 "" || check site "Sayt" 0 "Javob kodi: $code"

# 2) API + baza + Redis (/health)
code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$SITE/health")
[ "$code" = 200 ] && check api "API (baza/Redis)" 1 "" || check api "API (baza/Redis)" 0 "/health javobi: $code"


# 4) Disk to'lishi
use=$(df -P / | awk 'NR==2{gsub("%","",$5); print $5}')
[ "${use:-0}" -lt 90 ] && check disk "Disk joyi" 1 "" || check disk "Disk joyi" 0 "Disk ${use}% to'lgan"

# 5) Disk qotishi (Uztelecom saqlash tizimi: 2026-11-28 dagi kabi IO osilib qolishi)
io=$(awk '/^some/{split($3,a,"="); print int(a[2])}' /proc/pressure/io 2>/dev/null)
[ "${io:-0}" -lt 60 ] && check io "Disk tezligi" 1 "" || check io "Disk tezligi" 0 "Disk osilib qolmoqda (IO bosimi ${io}%). Davom etsa — panel orqali qattiq qayta yuklash kerak bo'lishi mumkin."

# 6) Xotira
avail=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
[ "${avail:-1000}" -gt 200 ] && check mem "Xotira" 1 "" || check mem "Xotira" 0 "Bo'sh xotira ${avail} MB qoldi"

exit 0
