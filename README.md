# PrepPoint

Imtihonga tayyorlov Telegram Mini App: SAT, IELTS va Milliy sertifikat. Foydalanuvchi imtihon, maqsad, sana va
jadvalni tanlaydi; PrepPoint kunlik vazifalar va mock testlardan iborat reja tuzadi. Testlarni ilovada ham, botda ham
yechish mumkin. To'lov: Payme, Click, Uzum, Telegram Stars (Pro obuna).

## Tuzilma

| Papka | Nima |
|---|---|
| `apps/server` | Fastify API, grammY bot, BullMQ worker, Prisma (PostgreSQL) |
| `apps/web` | Mini App (React + Vite) |
| `apps/admin` | Admin panel (`/admin/`) |
| `packages/shared` | Umumiy turlar, sozlamalar, ball hisoblash, reja tuzish, rich matn |
| `infra` | Dockerfile, nginx, zaxira nusxa, kuzatuv (watchdog) |
| `docs` | Dizayn spetsifikatsiyasi, to'lov ko'chirish hujjati, reja |

## Lokal ishga tushirish

```sh
npm ci
cp .env.example .env
npm run -w @marra/server dev:db          # PostgreSQL :5434
npx -w @marra/server prisma migrate deploy
npm run -w @marra/server db:seed         # katalog, testlar, owner admin
npm run -w @marra/server dev:all         # API + worker :3100
npm run -w @marra/web dev                # Mini App
npm run -w @marra/admin dev              # admin
```

Testlar: `npm test -ws`. Payme uchtan-uchga sinov (API ishlab turganda): `npm run -w @marra/server test:payme`.

## Production (bitta VPS, Docker)

1. Serverda `.env` (`.env.example` asosida): `NODE_ENV=production`, `DEV_AUTH=false`, `BOT_MODE=webhook`,
   `DOMAIN`, `PUBLIC_URL=https://<DOMAIN>`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `ADMIN_JWT_SECRET`,
   `BOT_TOKEN`, `BOT_USERNAME`, `BOT_WEBHOOK_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
2. TLS: `infra/certbot/conf/live/<DOMAIN>/` da sertifikat bo'lsin (birinchi marta —
   `docker compose run --rm -p 80:80 --entrypoint certbot certbot certonly --standalone -d <DOMAIN> --email <EMAIL> --agree-tos --no-eff-email`).
3. `docker compose up -d --build` — migratsiyalar avtomatik.
4. `docker compose run --rm api node dist/seed.js` — katalog, boshlang'ich testlar, owner admin.
5. `docker compose run --rm api node dist/setup-bot.js` — webhook, buyruqlar, menyu tugmasi, bot tavsifi.
6. nginx `api` ni Docker DNS orqali har so'rovda topadi (`resolver`), `api` qayta yaratilganda nginx'ni qayta
   ishga tushirish shart emas.

Tekshiruv: `curl https://<DOMAIN>/health`; Payme manzili kalitsiz so'rovga `-32504` qaytaradi:
`curl -s -X POST https://<DOMAIN>/api/pay/payme -H 'Content-Type: application/json' -d '{"id":1,"method":"CheckPerformTransaction","params":{}}'`.

Kodda domen yo'q: Mini App va admin `/api` ga nisbiy so'rov yuboradi, bot havolalari `t.me/<bot>`, Payme/Click
qaytish manzili ham `t.me/<bot>/<qisqa nom>` (domenga bog'liq emas). Domen faqat `.env` da: `DOMAIN`, `DOMAINS`,
`PUBLIC_URL`, `CORS_ORIGINS`, `OLD_DOMAINS` (va ixtiyoriy `PUBLIC_API_URL`).

### Domenni almashtirish

Bitta buyruq; qayta ishga tushirish xavfsiz (idempotent), sirlarni chiqarmaydi, hech narsa o'chirmaydi.

1. Yangi domenning DNS A (va bo'lsa AAAA) yozuvini shu server IP'siga qarating; eski domen DNS'ini **o'zgartirmang**.
2. Avval joriy kodni deploy qiling (skript va yangi nginx shabloni image ichida bo'lishi kerak):
   `git pull && docker compose up -d --build`.
3. Serverda, repo papkasida:

   ```sh
   sudo bash infra/change-domain.sh yangi-domen.uz --dry-run            # reja va DNS tekshiruvi, hech narsa o'zgarmaydi
   sudo bash infra/change-domain.sh yangi-domen.uz --alias www.yangi-domen.uz
   ```

   Skript: DNS/HTTP orqali yangi nom shu serverga qarashini tekshiradi → certbot webroot bilan bitta sertifikat
   oladi (yangi domen + `--alias` lar + eski domen, SAN) → `.env` ni `.env.bak-<vaqt>` nusxasini olib yangilaydi
   (`DOMAIN`, `DOMAINS`, `PUBLIC_URL`, `CORS_ORIGINS`, `OLD_DOMAINS`) → `nginx -t` bilan sinaydi (xato bo'lsa `.env`
   qaytariladi, hech narsa qayta ishga tushmaydi) → nginx, api, worker ni yangilaydi → `setup-bot` (webhook va
   menyu tugmasi yangi manzilga) → qo'lda qolgan ishlarni chiqaradi.
   Parametrlar: `--no-redirect` (eski domendan yo'naltirmaslik), `--email <manzil>` (certbot hisobi hali yo'q bo'lsa),
   `--skip-dns-check` (server o'z tashqi IP'siga ulana olmasa), `-y` (tasdiqsiz).
4. Eski domen (`OLD_DOMAINS`): har qanday sahifa yo'li bilan `https://<yangi>` ga 301 (API so'rovlari 308);
   **istisno** — `/api/pay/*` va `/bot/webhook` eski domenda ham to'g'ridan-to'g'ri qabul qilinadi, chunki Payme,
   Click, Uzum va Telegram POST'ni yo'naltirishga ergashmaydi. Shu tufayli to'lovlar kabinetlar yangilanguncha uzilmaydi.
5. Qo'lda (skript oxirida ham chiqadi):
   - Payme kabinet → kassa → Endpoint URL: `https://<yangi>/api/pay/payme`;
   - Click kabinet → Prepare / Complete URL: `https://<yangi>/api/pay/click/prepare`, `.../complete`;
   - Uzum Bank: `https://<yangi>/api/pay/uzum/{check,create,confirm,reverse,status}` (menejer orqali);
   - BotFather → `/myapps` → Mini App → Edit Web App URL: `https://<yangi>`;
   - watchdog: `/etc/marra-watchdog.env` da `SITE=` bo'lsa yangilang yoki olib tashlang (bo'lmasa `.env` dagi `DOMAIN`
     ishlatiladi), so'ng `sudo install -m 755 infra/watchdog/marra-watchdog.sh /usr/local/bin/`.
6. Bir necha oydan keyin (kabinetlar yangilangan, eski havolalar eskirgan): `.env` dan `OLD_DOMAINS` ni olib
   `docker compose up -d nginx`. Eski sertifikat certbot'da qoladi (o'chirish — qo'lda, ixtiyoriy).

Orqaga qaytish: `.env.bak-<vaqt>` ni `.env` ga ko'chirib `docker compose up -d nginx api worker` va
`docker compose run --rm api node dist/setup-bot.js`.

### Davra'dan ko'chish (bir marta)

Payme kassasi `https://davragame.uz/api/pay/payme` ga bog'langan, PrepPoint shu manzilni ishlatadi. To'lov
sozlamalari va Payme tranzaksiyalari Davra bazasidan ko'chiriladi (obunalar ko'chirilmaydi):

```sh
docker network connect marra_default davra-postgres-1
docker compose run --rm -e DAVRA_DATABASE_URL=postgresql://davra:<parol>@davra-postgres-1:5432/davra api node dist/import-from-davra.js
docker network disconnect marra_default davra-postgres-1
```

### Orqaga qaytish

PrepPoint'ni to'xtatib, Davra'ni qayta yoqish (ikkala bazaning ma'lumotlari saqlanib qoladi):

```sh
cd ~/marra && docker compose down
cd ~/davra && docker compose up -d
```

### BotFather (qo'lda, ixtiyoriy)

`t.me/<bot>/<nom>` ko'rinishidagi havola uchun BotFather → `/newapp` → URL `https://<DOMAIN>`, qisqa nom `app`
(so'ng admin → Sozlamalar → «Mini App qisqa nomi»). Qisqa nom bo'lmasa, havolalar `t.me/<bot>?start=...` ga
tushadi va bot «Ochish» tugmasini beradi.

### Kuzatuv

`infra/watchdog/marra-watchdog.sh` (systemd timer, har daqiqada): sayt, `/health`, disk, xotira, server soati.
Sozlamalar `/etc/marra-watchdog.env` da (`ALERT_CHAT_ID`, `ENV_FILE`, `SITE`).
