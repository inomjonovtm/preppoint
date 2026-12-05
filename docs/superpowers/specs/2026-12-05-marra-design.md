# Marra — imtihonga tayyorlov platformasi (dizayn)

Sana: 2026-12-05. Holat: tasdiqlash kutilmoqda.

## 1. Maqsad va sabab

Davra o'yin platformasi (D:\Game, `inomjonovtm/davra`) o'rniga **Marra** — SAT, IELTS va Milliy sertifikat
imtihonlariga tayyorlovchi Telegram Mini App. Foydalanuvchi qaysi imtihon(lar)ga tayyorlanishini, maqsadini va
imtihon sanasini aytadi; Marra unga sanagacha **mock testlar va kunlik vazifalar rejasini** tuzadi, natijalarni
o'lchaydi va rejani moslab boradi.

Biznes: freemium + **Pro obuna** (Davra'dagi bilan bir xil to'lov kodi). Payme integratsiyasi Payme sandbox'ining
barcha stsenariylaridan o'tgan — **u buzilmasligi eng muhim talab**.

## 2. Maqsadlar

- Telegram Mini App — asosiy (yagona) mahsulot. Brauzer orqali deyarli hech kim kirmaydi.
- To'liq oqim: bot → telefon raqami → mini app → 7 qadamli ro'yxatdan o'tish → daraja testi → reja → kunlik
  vazifalar va mocklar → natija va tahlil → Pro.
- Admin panel: test bazasi (qo'lda va Excel orqali), rasmiy imtihon sanalari, foydalanuvchilar, to'lovlar,
  sozlamalar (to'lov kalitlari, AI kalitlari va limitlari), bot xabarnomalari.
- AI faqat IELTS Writing va Speaking'ni baholaydi (Pro).
- Deploydan oldingi holatgacha tayyor: build, testlar, docker-compose, nginx, README'da deploy qadamlari.

## 3. Maqsad emas (non-goals)

- O'yinlar, Zakovat, Qishki uy, turnirlar, klanlar, do'stlar, referal, tangalar, kosmetika, spin — **hech biri
  qolmaydi** (na kodda, na bazada, na asset'larda).
- Rus va ingliz interfeysi — yo'q. Faqat o'zbekcha (lotin). (Payme xato matnlari uz/ru/en qoladi — bu to'lov kodi.)
- AI test savollari yaratmaydi. Rasmiy SAT/IELTS/DTM materiallari ko'chirilmaydi (mualliflik huquqi).
- Deploy qilinmaydi, serverga tegilmaydi, Davra o'chirilmaydi — bu keyin, foydalanuvchining alohida «ha»si bilan.

## 4. Anti-maqsadlar (texnik ishlasa ham muvaffaqiyatsizlik)

- Payme: birorta javob kodi, maydon, xato matni, idempotentlik yoki poyga himoyasi o'zgarsa.
- Payme kalitlari, narxlar, MXIK sozlamalari qo'lda qayta kiritilishi kerak bo'lsa yoki yo'qolsa.
- Payme `GetStatement` (solishtirish) eski tranzaksiyalarni qaytara olmay qolsa.
- Ekranlarda Davra/o'yin qoldiqlari (matn, rang, ikonka, route) ko'rinsa.
- Dizayn spetsifikatsiyasidan chetga chiqish: soya, gradient, emoji, dekorativ ikonka.

## 5. Cheklovlar

- Domen **`davragame.uz` qoladi** (Payme kassasi shu manzilga ochilgan). Domen bitta sozlama (`PUBLIC_URL`), keyin
  almashtirish oson bo'lsin.
- Server: Uztelecom VM, 2 vCPU / 4 GB, 10 Mbit/s, ~30 GB disk. Image kichik bo'lsin, build tez bo'lsin.
- Payme webhook: `POST /api/pay/payme`, hisob maydoni `order_id`, summa tiyinda — o'zgarmaydi.
- Telegram qoidasi: Mini App ichida raqamli tovar — Stars. Davra'da egasi Stars + Payme'ni tanlagan; shu qoladi.
- Windows'da ishlanadi; manba fayllarni PowerShell Get/Set-Content bilan tahrirlamaslik (UTF-8 buziladi).

## 6. Ko'rib chiqilgan yo'llar (Approaches)

| | Yo'l | Afzalligi | Kamchiligi |
|---|---|---|---|
| **A** ✅ | Yangi toza loyiha `D:\Marra`, Davra'dan to'lov/obuna/auth/sozlamalar/admin bo'laklari **o'zgarishsiz** ko'chiriladi, ustiga imtihon qismi yoziladi | Qoldiq yo'q; bitta toza migratsiya; image kichik; tez build | Git tarixi yangi repoda noldan |
| B | Davra'ni o'z joyida tozalash | Git tarixi saqlanadi | 121k qator ichida qoldiq xavfi; 19 migratsiya o'chirilgan jadvallarni olib yuradi; «hech narsa qolmasin» ga zid |
| C | Davra ichida yangi app sifatida | — | Talabga zid, rad etildi |

**Tanlandi: A** (foydalanuvchi, 2026-12-05). Shart: «Payme bilan muammo bo'lmasin».

Boshqa qarorlar (foydalanuvchi tanlagan):
- Test kontenti: **admin bazasi + AI faqat Writing/Speaking baholash uchun** (C variant).
- Pro chegarasi: **1-variant** — tekin «ta'm beradi», Pro to'liq (7-bo'lim).
- Ma'lumotlar: **Marra noldan** — yangi baza; Davra foydalanuvchilari, o'yin ma'lumotlari ko'chmaydi.
- Telefon raqami **botda** so'raladi.
- **Yangi Telegram bot** (Davra boti emas). `BOT_USERNAME`, `BOT_TOKEN` — `.env` da.
- Domen `davragame.uz` qoladi.

## 7. Mahsulot

### 7.1 Imtihonlar va fanlar

| Imtihon | Rang | Bo'limlar / fanlar | Ball shkalasi |
|---|---|---|---|
| SAT | `#2B4BFF`, oq matn | Math; Reading & Writing | 400–1600 (har bo'lim 200–800) |
| IELTS | `#C8F03C` (nuqta `#9CC400`), qora matn | Listening, Reading, Writing, Speaking; tur: Academic / General | band 0–9 (0.5 qadam) |
| Milliy sertifikat | `#FF6A4D`, qora matn | Matematika, Ona tili va adabiyot, Tarix, Ingliz tili, Rus tili, Fizika, Kimyo, Biologiya, Geografiya, Huquq | ball → daraja A+ / A / B+ / B / C+ / C |

Fanlar ro'yxati va daraja chegaralari admin panelda tahrirlanadi (seed — yuqoridagi). Bir foydalanuvchi bir nechta
«maqsad»ga ega bo'lishi mumkin (masalan IELTS + Milliy matematika); har biriga alohida reja. Tanlangan maqsad
o'zgarsa butun UI urg'u rangi o'sha imtihon rangiga o'tadi.

### 7.2 Bot (`grammY`)

- `/start` → salom + **«Raqamni yuborish»** (request_contact) tugmasi. Raqam `users.phone` ga yoziladi
  (faqat foydalanuvchining o'z kontakti qabul qilinadi: `contact.user_id === from.id`). Keyin «Marra'ni ochish»
  web_app tugmasi.
- Raqam yuborilmasa ham mini app ochiladi (majburiy emas) — **builder chaqiruvi**; agar majburiy qilish kerak bo'lsa
  sozlama `bot.requirePhone` (standart: o'chiq).
- Kunlik eslatma: foydalanuvchi tanlagan soatda (Toshkent vaqti) bugungi vazifalar ro'yxati + «Ochish» tugmasi.
  Faqat o'qish kunlarida; bugungi vazifalar bajarilgan bo'lsa yuborilmaydi.
- Mock kuni ertalab eslatma; imtihondan 1 kun oldin «omad» xabari.
- To'lov: Stars invoice, `pre_checkout_query`, `successful_payment`, `refunded_payment` — Davra'dan o'zgarishsiz.
  To'lov muvaffaqiyati xabari matni Marra'ga moslanadi.
- Buyruqlar: `/start`, `/reja` (bugungi vazifalar), `/pro`, `/yordam`.
- Admin xabarnomalari (broadcast) — Davra'dagi mexanizm ko'chiriladi.

### 7.3 Mini App ekranlari

Tab bar (qora kapsula): **Bosh sahifa · Testlar · Profil**.

1. **Ro'yxatdan o'tish** (7 qadam, mockup: `.superpowers/brainstorm/.../onboarding.html`):
   imtihon → fan/tur → maqsad → hozirgi daraja (bilmayman = daraja testi / ballni kiritaman / noldan) →
   imtihon sanasi (kalendar, rasmiy sanalar rangli; istalgan sana ham mumkin) → kunlik vaqt (20/40/60/90 daq),
   o'qish kunlari, eslatma soati → «Reja tayyor» (kunlar, mocklar soni, vaqt chizig'i, «Daraja testini boshlash»).
2. **Bosh sahifa** (spetsifikatsiya bo'yicha): «Salom, {ism}», imtihon chiplari, natija kartasi (oxirgi mock /
   maqsad / progress), imtihongacha qolgan kunlar, «Bugun» vazifalari (birinchi faol vazifa laym doira), «Butun reja»
   havolasi.
3. **Reja**: kunlar bo'yicha ro'yxat/kalendar; bajarilgan, o'tkazib yuborilgan, kelgusi; mock kunlari ajralgan.
   Tekin foydalanuvchiga 1-haftadan keyingisi qulf (xira emas — «Pro bilan och» bloki).
4. **Testlar**: imtihon → bo'lim/fan → testlar ro'yxati (daraja testi, mocklar, mavzu bo'yicha mashqlar),
   har birida savollar soni, vaqt, holat (yechilgan / ball), Pro qulfi.
5. **Test yechish**: taymer, savol navigatsiyasi (raqamlar to'ri), belgilash (flag), oldingi/keyingi,
   «Yakunlash» tasdig'i, uzilishda davom ettirish (javoblar serverda saqlanadi). Savol turlari:
   bitta javob, ko'p javob, True/False/Not Given (Yes/No/Not Given), qisqa javob (matn/son), matching,
   matnga asoslangan (Reading — matn va savollar ikki qism, telefonda almashinuvchi), audio (Listening — bir marta
   ijro, pauza yo'q, admin sozlaydi), Writing (matn muharriri, so'z sanagich), Speaking (ovoz yozish, 3 qism).
   SAT Math uchun formulalar (KaTeX), kalkulyator emas — **builder chaqiruvi**: oddiy kalkulyator kerak bo'lsa keyin.
6. **Natija**: umumiy ball shkalada, bo'limlar bo'yicha, maqsadgacha farq, mavzular bo'yicha zaif joylar,
   javoblarni ko'rib chiqish. Tekin: to'g'ri/noto'g'ri belgisi. Pro: to'g'ri javob + izoh. Writing/Speaking: AI
   bahosi (4 mezon, band, izoh, yaxshilash bo'yicha 3 maslahat) — Pro.
7. **Statistika** (Profil ichida): mocklar bo'yicha ball grafigi, mavzular aniqligi, ketma-ket kunlar (streak).
8. **Profil**: ism, telefon, maqsadlar (qo'shish/o'zgartirish/o'chirish, sana va vaqtni o'zgartirish → reja qayta
   tuziladi), eslatma soati, Pro holati va muddati, «Pro olish», yordam (admin Telegram username sozlamadan),
   oferta va maxfiylik siyosati.
9. **Pro / to'lov**: Davra'dagi `Premium` ekranining oqimi (rejalar oylik/yillik, usullar Stars/Payme/Click/Uzum —
   qaysi yoqilgan bo'lsa, buyurtma holati, to'lovdan qaytish) Marra dizaynida qayta chiziladi; API chaqiruvlari
   bir xil.
10. **Qulf oynasi** (paywall): Pro talab qilinadigan har joyda bir xil — nima ochilishi, narx, «Pro olish».

### 7.4 Ochiq veb sahifa (brauzer)

Spetsifikatsiyadagi bitta landing sahifa (nav: logo, «Kurslar», «Mock testlar», «Narxlar» — sahifa ichidagi
bo'limlarga anchor; «Kirish» va «Telegramda ochish» → bot havolasi), hero + bento + «Bugungi reja» paneli, narxlar
bo'limi (sozlamalardan), oferta, maxfiylik, kontaktlar. Maqsad: Payme moderatsiyasi va havola ulashish.
Mini App'ni brauzerda ochgan odamga «Telegramda ochish» ko'rsatiladi.

### 7.5 Reja algoritmi (`planner` — sof funksiya, test bilan)

Kirish: maqsad (imtihon, fan/bo'lim, maqsad ball), hozirgi baho (daraja testi yoki kiritilgan), imtihon sanasi,
kunlik daqiqa, o'qish kunlari, mavjud testlar ro'yxati, oldingi natijalar.

- 1-kun: daraja testi (agar «bilmayman»).
- To'liq mocklar: imtihongacha > 21 kun — har ~10 kunda; oxirgi 21 kun — har 5–7 kunda; oxirgi mock imtihondan
  3–4 kun oldin; imtihon kuni va oldingi kun — yengil takrorlash. Mocklar faqat o'qish kunlariga tushadi.
- Mocklar orasidagi o'qish kunlari: kunlik daqiqaga sig'adigan 1–3 qisqa vazifa (mavzu mashqi 10–20 daq),
  mavzular oxirgi natijadagi zaiflik bo'yicha og'irlik bilan tanlanadi; zaif mavzu — ko'proq.
- Mock yoki daraja testi tugagach — kelgusi kunlar qayta hisoblanadi (o'tganlar o'zgarmaydi).
- O'tkazib yuborilgan vazifa keyingi bo'sh o'qish kuniga ko'chadi (bir kunga 1 tadan ortiq ko'chmaydi);
  o'tkazilgan mock — keyingi o'qish kuniga.
- Sana, kunlik vaqt yoki o'qish kunlari o'zgarsa — reja qaytadan.
- Test yetishmasa: mock o'rniga mavjud eng to'liq test; umuman bo'lmasa — «Tez orada» vazifasi emas, reja shu
  turdagi vazifasiz tuziladi va admin dashboard'da «kontent yetishmaydi» ogohlantirishi.
- Imtihon sanasi < 7 kun: qisqa «shoshilinch» reja (daraja testi + 1 mock + zaif mavzular).

### 7.6 Pro chegarasi

| | Tekin | Pro |
|---|---|---|
| Ro'yxatdan o'tish, daraja testi | ✓ | ✓ |
| Reja | faqat 1-hafta | imtihon sanasigacha |
| To'liq mock | oyiga 1 ta (sozlama `free.mocksPerMonth`) | cheksiz |
| Kunlik vazifalar (1-hafta ichida) | ✓ | ✓ |
| Javoblar | to'g'ri/noto'g'ri | + to'g'ri javob va izoh |
| AI Writing/Speaking bahosi | — | ✓ (kunlik limit `ai.dailyLimit`) |
| Statistika | umumiy ball | to'liq (mavzular, grafik) |

Yangi foydalanuvchiga sovg'a Pro (Davra'dagi `welcome.*` mexanizmi, standart **2 kun**). Narxlar Davra'dagi kabi
admin sozlamasida (prod: Pro 24 900 / 249 000 so'm; Stars — prod qiymatlari). Pro faqat bitta daraja.

### 7.7 AI baholash

- Model: Anthropic Claude API (Messages API, strukturalangan JSON chiqish). Model ID va narxni build vaqtida
  `claude-api` skill bilan tekshirish. Kalit — admin Sozlamalar (`ai.anthropicKey`, secret), model nomi sozlama.
- Writing: Task 1/Task 2 matni + topshiriq → 4 mezon (Task Achievement/Response, Coherence & Cohesion, Lexical
  Resource, Grammatical Range & Accuracy) bandlari, umumiy band, izoh o'zbekcha, 3 ta maslahat, xatolar ro'yxati.
- Speaking: ovoz (webm/ogg) → **nutqni matnga o'girish (STT)** alohida provayder orqali (Claude audio qabul qilmaydi —
  build vaqtida tasdiqlash). Standart: OpenAI transcription API, kalit `ai.sttKey`. Matn + davomiylik → Fluency,
  Lexical, Grammar bandlari; talaffuz faqat taxminiy deb belgilanadi (UI'da shunday yoziladi).
- Navbat: worker (BullMQ) — so'rov navbatga, natija tayyor bo'lganda UI yangilanadi va bot xabar beradi.
- Limit: kunlik `ai.dailyLimit` (standart 5) foydalanuvchiga; jami oylik xarajat chegarasi `ai.monthlyBudgetUsd`
  — oshsa AI vaqtincha o'chadi va admin ogohlantiriladi. Har chaqiruv `ai_usage` jadvaliga (tokenlar, narx).
- Kalit yo'q yoki AI o'chiq: Writing/Speaking saqlanadi, «baholash vaqtincha mavjud emas» va o'z-o'zini baholash
  mezonlari ko'rsatiladi.

### 7.8 Admin panel

Davra admin karkasidan (login, 2FA, adminlar, audit jurnali, layout) — Marra uslubida:
- **Dashboard**: foydalanuvchilar, faol Pro, bugungi/oylik tushum, faol rejalar, AI xarajati, kontent yetishmovchiligi.
- **Foydalanuvchilar** + tafsilot: maqsadlar, reja, natijalar, to'lovlar, Pro berish/olish.
- **To'lovlar**: Davra'dagi sahifa (buyurtmalar, to'lovlar, qaytarish).
- **Kontent**: imtihonlar → fanlar/bo'limlar → mavzular → testlar → savollar; savol muharriri (barcha turlar,
  rasm, audio, KaTeX formula, izoh); test sozlamasi (turi: daraja/mock/mashq, vaqt, savollar, ball jadvali
  xom ball → shkala, Pro yoki tekin); nashr qilish/qoralama.
- **Excel import**: shablon fayl yuklab olish, to'ldirib yuklash, oldindan ko'rish va xatolar ro'yxati.
- **Imtihon sanalari**: imtihon/fan bo'yicha rasmiy sanalar.
- **Bot**: xabarnomalar (broadcast), bot matnlari.
- **Sozlamalar**: Davra'dagi to'lov guruhlari **o'zgarishsiz** + welcome, free, ai, bot, legal guruhlari.
- **AI**: foydalanish jurnali, xarajat.

### 7.9 Seed kontent (original, rasmiy materiallardan ko'chirilmagan)

**Builder chaqiruvi** (hajm): har bir imtihon uchun daraja testi + 2 ta mock + har asosiy mavzuga 1 ta mashq.
- SAT: Math va R&W, har modulda haqiqiy formatga yaqin savollar soni (mock qisqartirilmasdan).
- IELTS: Reading (Academic), Writing Task 1/2 topshiriqlari, Speaking 3 qism savollari. Listening — audio kerak:
  seed'da audio yo'q, test qolipi va savollar bor, admin audio yuklaguncha «nashr qilinmagan».
- Milliy: Matematika, Ona tili va adabiyot, Tarix, Ingliz tili — to'liq; qolgan fanlar — faqat mavzular ro'yxati.

### 7.10 Vizual spetsifikatsiya va mockuplar

- Foydalanuvchi bergan «Marra» dizayn spetsifikatsiyasi (ranglar, shriftlar, radiuslar, oraliqlar, tugmalar, veb
  sahifa va Mini App tuzilishi, qoidalar) so'zma-so'z `docs/DESIGN_SPEC.md` ga yoziladi va UI uchun asosiy manba.
- Spetsifikatsiya faqat landing va Bosh sahifani tasvirlaydi. Qolgan ekranlar (reja, testlar, test yechish, natija,
  statistika, profil, Pro, qulf oynasi, admin) uchun **UI yozishdan oldin** shu spetsifikatsiya uslubida mockuplar
  ko'rsatiladi va foydalanuvchi tasdiqlaydi (onboarding mockupi allaqachon ko'rsatilgan). Bu rejada alohida qadam.

## 8. Texnik dizayn

### 8.1 Stek (Davra bilan bir xil)

npm workspaces monorepo: `apps/server` (Fastify 5, Prisma 6.19.3, PostgreSQL, Redis/ioredis, BullMQ, grammY, zod),
`apps/web` (React 18, Vite 5, react-router), `apps/admin` (React, Vite), `packages/shared` (tiplar, sozlamalar
ta'riflari, planner va ball hisoblash sof funksiyalari). Socket.IO, three.js, o'yin serveri — yo'q.
Shriftlar: Bricolage Grotesque + DM Sans (`@fontsource`, lokal, Google CDN emas — Telegram WebView tezligi uchun).
Paket nomlari `@marra/*`.

### 8.2 Ko'chiriladigan to'lov qismi — «muzlatilgan» zona

Fayllar **matni o'zgarishsiz** ko'chiriladi (faqat import yo'llari `@davra/shared` → `@marra/shared` va
o'yinlarga bog'liq qatorlar). Har bir o'zgargan qator `docs/PAYMENT_PORT.md` da sababi bilan qayd etiladi:

- `api/routes/pay.ts` — Payme/Click/Uzum webhooklar. **Payme bo'limi bayt-ma-bayt** (bundan mustasno: chek
  `title` matni `Davra Pro` → `Marra Pro`).
- `services/payments.ts` — buyurtma, `completeOrder`, `cancelOrder`, `refundOrder`, `payUrl`, provayder holati.
  `completeOrder` dan `checkAchievements` chaqiruvi olib tashlanadi (yutuqlar yo'q) — yagona mantiqiy o'zgarish.
- `services/subscription.ts` — Pro muddati, Stars obunasi, `extendPremium` (qator qulfi), `grantBonusDays`.
  `grantPremiumFreeCosmetics` olib tashlanadi (kosmetika yo'q).
- `api/routes/premium.ts` — rejalar, Stars invoice, checkout, buyurtma holati, bekor/qayta yoqish.
- `bot` — to'lov handlerlari (`pre_checkout_query`, `successful_payment`, `refunded_payment`, invoice yaratish)
  alohida `bot/payments.ts` ga, mantiqi o'zgarishsiz.
- `services/settings.ts` + `shared/settings.ts` — `pay.*`, `welcome.*` ta'riflari o'zgarishsiz.
- `services/welcome.ts`, `services/promo.ts` (promokod — Pro kunlari; **builder chaqiruvi**: qoladi, arzon).
- `auth/initData.ts`, `auth/jwt.ts`, admin auth (2FA), audit, `lib/*`.
- Prisma modellari: `User` (faqat kerakli maydonlar + `phone`), `Subscription`, `Payment`, `PaymentOrder`,
  `PromoCode`, `PromoRedemption`, `WelcomeGrant`, `Setting`, `AdminUser`, `AuditLog`, `Event`, `Broadcast`,
  `BotContent` — **jadval va ustun nomlari Davra bilan bir xil** (ko'chirish skripti uchun).
- Testlar: `security.test.ts` (Payme/Uzum), `tiers.test.ts`, `admin.test.ts` va `bot.test.ts` dagi to'lov qismlari.

### 8.3 Payme kafolatlari

1. Ko'chirilgan unit testlar o'tadi. `security.test.ts` ning Payme/Uzum qismi **o'zgarishsiz**. Boshqa testlardagi
   o'yinga oid tekshiruvlar (masalan `tiers.test.ts` dagi `sanitizeOptions`, `accessNeeds` quick/join/create) olib
   tashlanadi va sababi `docs/PAYMENT_PORT.md` da yoziladi (builder chaqiruvi).
2. `video/tools/payme-test.mjs` → `apps/server/scripts/payme-e2e.mjs`: lokal embedded Postgres + ishlab turgan API
   bilan Payme Merchant API to'liq aylanishi (auth, summa, account, CheckPerform, Create, takror Create, band
   buyurtma −31050, CheckTransaction, Perform, takror Perform, Cancel −1/−2, GetStatement, test rejimi sinovchisi,
   chek `detail`). Barcha stsenariylar ✓ bo'lishi — «tayyor» shartlaridan biri. Buyruq: `npm run test:payme`.
3. Endpoint yo'li, `order_id`, tiyin, Basic `Paycom:<key>`, nginx'da `/api/pay/` uchun body hajmi va timeoutlar —
   Davra'dagi nginx sozlamasi bilan bir xil.
4. **Ko'chirish skripti** `scripts/import-from-davra.ts` (deploy kuni ishlatiladi, hozir lokal nusxada sinaladi):
   eski bazadan `settings` jadvalidagi `pay.*` kalitlarini (Payme/Click/Uzum kalitlari, narxlar, MXIK, test
   rejimi, sinovchilar, `payMethods`) va **Payme tranzaksiyasi bor `payment_orders`** qatorlarini (egasi uchun
   minimal `users` qatori — telegramId, ism) ko'chiradi. Shunda kalitlar qayta kiritilmaydi va `GetStatement` /
   `CheckTransaction` eski tranzaksiyalarni topadi. Boshqa Davra ma'lumotlari ko'chmaydi.
   Davra'da to'langan Pro muddatlari, `subscriptions` va `payments` **ko'chmaydi** (foydalanuvchi qarori,
   2026-12-05). Payme ko'chirilgan buyurtma bo'yicha CancelTransaction yuborsa, buyurtma `refunded` bo'ladi
   (`paymentId` yo'q — Pro kunlari ayirilmaydi), pulni qaytarish — Payme tomonida.
   README deploy ro'yxatiga (foydalanuvchining «ha»si bilan, Davra o'chirilishidan oldin): Davra botida faol Stars
   oylik obunalarini bekor qilish (yangi to'lov olinmasin) va Davra foydalanuvchilariga xabarnoma (Marra'ga o'tish,
   pul qaytarish so'rovi uchun kontakt).
5. Payme kabinetida (foydalanuvchi ishi, kod emas): kassa toifasini ta'limga, MXIK kodini ta'lim xizmatiga
   almashtirishni so'rash; sayt manzili o'zgarmaydi.

### 8.4 Yangi ma'lumot modeli (asosiy)

`Exam`, `Subject` (fan/bo'lim), `Topic`, `Test` (turi: diagnostic | mock | practice; vaqt; pro; holat),
`TestSection`, `Question` (turi, matn, variantlar JSON, to'g'ri javob, izoh, mavzu, media), `Passage`, `Media`,
`ScoreTable` (xom → shkala), `ExamDate`, `Goal` (foydalanuvchi maqsadi: imtihon, fan, maqsad ball, sana,
daqiqa, kunlar, eslatma soati, boshlang'ich baho), `PlanItem` (sana, turi, test/mavzu, holat), `Attempt`
(boshlandi/tugadi, javoblar JSON, ball, bo'limlar), `AiReview` (attempt/savol, holat, natija JSON, xarajat),
`AiUsage`.

### 8.5 Ish jarayonlari (worker)

BullMQ: kunlik eslatmalar (har 5 daqiqada vaqti kelganlar), AI baholash navbati, obuna muddati tugashi
(Davra'dagi `expireSubscriptions`), welcome eslatmasi, broadcast yuborish. (Payme tranzaksiyasining 12 soatlik muddati
Davra'dagidek webhook ichida tekshiriladi.)

### 8.6 Infra

`docker-compose.yml`: postgres, redis, migrate, api, worker, nginx (web + admin statik, `/api`, `/bot/webhook`),
certbot — Davra'dagidan o'yin xizmatlari olib tashlangan. `infra/watchdog` (soat tuzatish bilan) ko'chiriladi.
`.env.example`, README: lokal ishga tushirish, testlar, `test:payme`, deploy qadamlari (Davra o'rniga qo'yish,
ko'chirish skripti, bot webhook, BotFather menyu tugmasi), qaytarish (rollback) rejasi.

### 8.7 Repo va papka

- Yangi papka `D:\Marra`, yangi git repo, birinchi commit — toza tarix. `D:\Game` arxiv bo'lib qoladi
  (foydalanuvchi keyin o'zi o'chiradi).
- Yangi GitHub repo/akkaunt — foydalanuvchi manzilni beradi; push faqat uning «ha»si bilan.

## 9. «Tayyor» degani

- `npm run typecheck`, `npm test`, `npm run build` — xatosiz.
- `npm run test:payme` — barcha Payme stsenariylari ✓.
- Lokal ishga tushirib (dev foydalanuvchi bilan) to'liq oqim brauzer panelida tekshirilgan: onboarding → daraja
  testi → natija → reja → mock → Pro to'lov (Payme test rejimi stsenariysi) → Pro ochilgan joylar.
- Telefon kengligida (375 px) va Telegram WebView qirralari (safe area, yuqori panel) bilan skrinshotlar.
- Davra so'zlari qidiruvi (`davra`, `o'yin`, `zakovat`, ...) — UI va kodda faqat to'lov ko'chirish izohlari va
  domen nomi qoladi.
- `docker compose build` lokal o'tadi.

## 10. Builderga qoldirilgan

Fayl tuzilishi, komponentlar bo'linishi, savol muharriri UX'i, statistika grafiklari ko'rinishi, seed savollar
matni, AI prompt matni, eslatma matnlari, landing'dagi matnlar (spetsifikatsiyada yo'qlari), aniq ball jadvallari
(ommaviy ma'lum taxminiy jadvallar asosida, admin tahrirlaydi).
