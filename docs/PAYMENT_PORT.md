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
