# Marra

Imtihonga tayyorlov Telegram Mini App: SAT, IELTS va Milliy sertifikat. Foydalanuvchi imtihon, maqsad, sana va
jadvalni tanlaydi; Marra kunlik vazifalar va mock testlardan iborat reja tuzadi. Testlarni ilovada ham, botda ham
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
6. Har `api` qayta yaratilgandan keyin: `docker compose restart nginx`.

Tekshiruv: `curl https://<DOMAIN>/health`; Payme manzili kalitsiz so'rovga `-32504` qaytaradi:
`curl -s -X POST https://<DOMAIN>/api/pay/payme -H 'Content-Type: application/json' -d '{"id":1,"method":"CheckPerformTransaction","params":{}}'`.

### Davra'dan ko'chish (bir marta)

Payme kassasi `https://davragame.uz/api/pay/payme` ga bog'langan, Marra shu manzilni ishlatadi. To'lov
sozlamalari va Payme tranzaksiyalari Davra bazasidan ko'chiriladi (obunalar ko'chirilmaydi):

```sh
docker network connect marra_default davra-postgres-1
docker compose run --rm -e DAVRA_DATABASE_URL=postgresql://davra:<parol>@davra-postgres-1:5432/davra api node dist/import-from-davra.js
docker network disconnect marra_default davra-postgres-1
```

### Orqaga qaytish

Marra'ni to'xtatib, Davra'ni qayta yoqish (ikkala bazaning ma'lumotlari saqlanib qoladi):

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
