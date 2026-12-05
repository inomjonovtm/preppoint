# To'lov kodini Davra'dan ko'chirish qaydnomasi

Manba: `inomjonovtm/davra` (D:\Game), `main` = `a1fad7f` (2026-12-05). Payme Merchant API shu kod bilan Payme
sandbox'ining barcha stsenariylaridan o'tgan (2026-12-01). Shuning uchun to'lov fayllari **o'zgarishsiz** ko'chirildi;
quyida har bir farq va uning sababi. Tekshirish: `git diff --no-index <Davra fayli> <Marra fayli>`.

## Bayt-ma-bayt bir xil

| Fayl | Izoh |
|---|---|
| `apps/server/test/security.test.ts` | Payme/Uzum webhook autentifikatsiyasi, summa, parallel tranzaksiya, test rejimi sinovchisi, chek `detail`, DEV_AUTH himoyasi |

## Faqat import yo'li (`@davra/shared` → `@marra/shared`)

| Fayl |
|---|
| `apps/server/src/services/welcome.ts` |

## Ruxsat etilgan o'zgarishlar

| Fayl | O'zgarish | Sabab |
|---|---|---|
| `apps/server/src/api/routes/pay.ts` | chek `title`: `Davra Pro (…)` → `Marra Pro (…)` | Fiskal chekdagi mahsulot nomi. Payme bo'limining boshqa barcha qatorlari bir xil |
| `apps/server/src/services/payments.ts` | import yo'li; `checkAchievements` importi va chaqiruvi olib tashlandi | Yutuqlar (o'yin tizimi) Marra'da yo'q |
| `apps/server/src/services/subscription.ts` | import yo'li; `accessNeeds`, `itemTier`, `grantPremiumFreeCosmetics` olib tashlandi | O'yin qoidalari va kosmetika Marra'da yo'q. Pro muddati, Stars obunasi, qaytarish mantig'i bir xil |
| `apps/server/src/services/notifications.ts` | import yo'li; `NotificationKind` ro'yxati Marra'ga (payment_success, refund_done, premium_expiring + reminder, ai_review, admin_message); `UserSettings.notifications` kalitlari | Navbat, yetkazish, bot bloklanganini belgilash mantig'i bir xil |
| `apps/server/src/services/promo.ts` | faqat `premium_days` mukofoti | Kosmetika va XP mukofotlari Marra'da yo'q; Pro kunlari berish (`grantBonusDays`) bir xil |
| `apps/server/src/worker/jobs.ts` | `premiumReminders`, `welcomeReminders`, `expireOrders` — matni bir xil; o'yin ishlari olib tashlandi | To'lanmagan buyurtmalarni yopish (24 soat / Payme tranzaksiyasi 12 soat) o'zgarmagan |
| `apps/server/test/tiers.test.ts` | `sanitizeOptions` (xona variantlari) va `accessNeeds`/`itemTier` (o'yin qoidalari) tekshiruvlari olib tashlandi | Bu funksiyalar Marra'da yo'q; obuna darajasi, narx va obuna ma'lumoti tekshiruvlari qoldi |
| `apps/server/test/welcome.test.ts` | `tournaments`, `broadcasts`, `channelGate` modullarining soxta (mock) e'lonlari olib tashlandi | Bu modullar Marra'da yo'q |
| `packages/shared/src/settings.ts` | `pay.*` va `welcome.*` ta'riflari bir xil (faqat `welcome.days` standarti 7 → 2, spetsifikatsiya bo'yicha); o'yin guruhlari olib tashlandi, `free.*`, `ai.*`, `bot.requirePhone`, `milliy.grades` qo'shildi | Kalit nomlari o'zgarmagan — ko'chirish skripti ularni to'g'ridan-to'g'ri oladi |

## Payme kafolatlari

1. `npx vitest run test/security.test.ts test/tiers.test.ts test/welcome.test.ts` — 21 ta test.
2. `npm run test:payme` — Payme Merchant API to'liq aylanishi lokal baza va ishlab turgan API bilan (Task 5).
3. Endpoint `POST /api/pay/payme`, Basic `Paycom:<key>`, `account.order_id`, summa tiyinda — o'zgarmagan.

## Task 4–5 da qo'shilganlar

| Fayl | O'zgarish | Sabab |
|---|---|---|
| `apps/server/src/api/routes/premium.ts` | import yo'li; `accessNeeds` olib tashlandi; `features` ro'yxati Marra imkoniyatlari; tezlik cheklovi `roomCreate` → `payment` (bir xil 10 so'rov / 60 s) | Rejalar, Stars invoys, checkout, buyurtma holati, bekor/qayta yoqish mantig'i bir xil |
| `apps/server/src/bot/payments.ts` | Davra `bot/bot.ts` dagi `pre_checkout_query`, `successful_payment`, `refunded_payment` ishlovchilari va `createStarsInvoice`, `setStarSubscriptionCanceled`, `stopStarsRenewal`, `refundStars` — alohida faylga; `checkAchievements` chaqiruvi yo'q; invoys narx nomi `Marra Pro` | To'lov yangilanishi xato bersa webhook 500 qaytaradi va Telegram qayta yuboradi — bu ham bir xil (`bot/bot.ts` middleware) |
| `apps/server/scripts/payme-e2e.mjs` | Manba: Davra `video/tools/payme-test.mjs`. Yo'llar (`createRequire`, API manzili, `.env`), buyurtma `tier: 'pro'`, «obuna yoqildi» tekshiruvi `pro_until` va `payments` bo'yicha; xato bo'lsa chiqish kodi 1 | Stsenariylar va kutilgan Payme kodlari o'zgarishsiz |

### `npm run test:payme` natijasi (2026-12-05, lokal baza + API :3100)

25 ta tekshiruv ✓ — kalitsiz/noto'g'ri kalit/login −32504, CheckPerform, noto'g'ri summa −31001, yo'q buyurtma −31050
(uch tilda), Create va takrori, band buyurtma −31050, CheckTransaction, Perform va takrori, obuna yoqildi, Pro muddati
va to'lov yozuvi, Cancel −2 va takrori, CheckTransaction −2 sabab 5, bekor qilinganini bajarish −31008, Cancel −1,
12 soatdan o'tgan −31008, muddati o'tgan −1 sabab 4, yo'q tranzaksiya −31003, GetStatement ro'yxat va bo'sh oraliq,
ChangePassword −32601. «HAMMASI O'TDI».
