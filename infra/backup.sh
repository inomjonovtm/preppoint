#!/bin/sh
# PostgreSQL zaxira nusxasi (spetsifikatsiya 10-bo'lim: kunlik nusxa + tiklash sinovi).
#   sh backup.sh dump            — /backups/marra-YYYYmmdd-HHMM.dump, 14 kundan eskilari o'chiriladi.
#                                  BACKUP_REMOTE (rclone manzili, masalan `b2:marra-backups`) berilgan va rclone
#                                  o'rnatilgan bo'lsa, yangi nusxa o'sha yerga ham ko'chiriladi.
#   sh backup.sh restore-test    — oxirgi nusxani vaqtinchalik bazaga tiklab, jadvallar sonini tekshiradi
#   sh backup.sh restore --yes [fayl] — oxirgi (yoki ko'rsatilgan) nusxani ASOSIY bazaga tiklaydi.
#                                  Mavjud ma'lumotlar o'chadi! Avval api/worker ni to'xtating.
# Chiqish kodi: 0 — muvaffaqiyatli; 1 — nusxa olish/tiklash xatosi; 2 — nusxa olindi, lekin tashqi nusxa yuborilmadi.
set -eu
DIR=/backups
mkdir -p "$DIR"

newest() {
  ls -1t "$DIR"/marra-*.dump 2>/dev/null | head -1
}

case "${1:-dump}" in
  dump)
    f="$DIR/marra-$(date +%Y%m%d-%H%M).dump"
    if ! pg_dump -Fc -f "$f"; then
      rm -f "$f"
      echo "backup XATO: pg_dump bajarilmadi ($f yaratilmadi)" >&2
      exit 1
    fi
    if [ ! -s "$f" ]; then
      rm -f "$f"
      echo "backup XATO: nusxa fayli bo'sh ($f)" >&2
      exit 1
    fi
    echo "backup ok: $f ($(du -h "$f" | cut -f1))"
    find "$DIR" -name 'marra-*.dump' -mtime +14 -delete
    if [ -n "${BACKUP_REMOTE:-}" ]; then
      if ! command -v rclone >/dev/null 2>&1; then
        echo "backup XATO: BACKUP_REMOTE berilgan, lekin rclone topilmadi — tashqi nusxa yuborilmadi" >&2
        exit 2
      fi
      if rclone copy "$f" "$BACKUP_REMOTE"; then
        echo "backup offsite ok: $BACKUP_REMOTE/$(basename "$f")"
      else
        echo "backup XATO: rclone $BACKUP_REMOTE ga ko'chira olmadi (lokal nusxa saqlangan: $f)" >&2
        exit 2
      fi
    fi
    ;;
  restore-test)
    last=$(newest)
    if [ -z "$last" ]; then
      echo "restore XATO: $DIR da marra-*.dump topilmadi" >&2
      exit 1
    fi
    psql -d postgres -c "DROP DATABASE IF EXISTS marra_restore_test" >/dev/null
    psql -d postgres -c "CREATE DATABASE marra_restore_test" >/dev/null
    pg_restore -d marra_restore_test "$last"
    n=$(psql -d marra_restore_test -tAc "SELECT count(*) FROM users")
    echo "restore ok: $last → users=$n"
    psql -d postgres -c "DROP DATABASE marra_restore_test" >/dev/null
    ;;
  restore)
    if [ "${2:-}" != "--yes" ]; then
      echo "restore: bu buyruq ASOSIY bazadagi ma'lumotlarni nusxadagi holatga qaytaradi (hozirgilari o'chadi)." >&2
      echo "Tasdiqlash uchun: sh backup.sh restore --yes [fayl]" >&2
      exit 1
    fi
    last="${3:-$(newest)}"
    if [ -z "$last" ] || [ ! -f "$last" ]; then
      echo "restore XATO: nusxa fayli topilmadi (${last:-$DIR/marra-*.dump})" >&2
      exit 1
    fi
    db="${PGDATABASE:?PGDATABASE berilmagan}"
    echo "restore: $last → $db"
    # Bitta tranzaksiyada: xato chiqsa baza avvalgi holatida qoladi.
    if ! pg_restore --clean --if-exists --no-owner --single-transaction -d "$db" "$last"; then
      echo "restore XATO: pg_restore bajarilmadi, baza o'zgarmadi" >&2
      exit 1
    fi
    n=$(psql -d "$db" -tAc "SELECT count(*) FROM users")
    echo "restore ok: $last → $db (users=$n)"
    ;;
  *)
    echo "foydalanish: sh backup.sh [dump | restore-test | restore --yes [fayl]]" >&2
    exit 1
    ;;
esac
