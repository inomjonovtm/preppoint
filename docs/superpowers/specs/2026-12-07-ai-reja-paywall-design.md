# AI reja va qattiq paywall — dizayn

Sana: 2026-12-07. Mockup (tasdiqlangan): https://claude.ai/artifact/TLREHXqMXPnbtxxCuVHqoi

## 1. Nega

Egasi PrepPoint'ni «o'quvchiga natija beradigan» mahsulot qilmoqchi: ilovaga faqat to'lagan kiradi, to'lagan o'quvchini
esa AI kunma-kun boshqaradi — natijasiga qarab har kuni reja tuzadi, bajarilishini kuzatadi, orqada qolsa aralashadi va
markazga xabar beradi. Hozirgi reja (`packages/shared/src/planner.ts`) maqsad yaratilganda bir marta tuziladi, zaif
mavzularni faqat oxirgi daraja testi / mockdan oladi va kundalik mashqlardan o'rganmaydi; nazorat faqat kunlik eslatma.

## 2. Maqsadlar, maqsad emas, anti-maqsadlar

**Maqsadlar**
- Pro'siz foydalanuvchi faqat: kirish, onboarding, bepul daraja testi, to'lov oynasi, profil (obuna, to'lovlar,
  sozlamalar), yordam, markazga qo'shilish. Qolgani serverda yopiq.
- Daraja testidan keyin to'lov oynasi: xira ball, AI xulosasidan 2 qator, qulfli birinchi hafta.
- Har kecha har bir Pro maqsad uchun: mavzular o'zlashtirishi qayta hisoblanadi, keyingi 7 kun qayta tuziladi, har
  vazifaga «nega» sababi yoziladi, o'zgarishlar jurnali yoziladi, ertangi murabbiy matni tayyorlanadi.
- «Bugun» ekrani: murabbiy kartasi, reja bajarilishi %, sur'at, bashorat, sababli vazifalar.
- «Darajangiz» ekrani: mavzular foizi va 14 kunlik o'zgarish, hafta kalendari, «Reja qanday o'zgardi».
- Bot nazorati: ertalabki reja (mavjud eslatma boyitiladi), kechki yakun, 2 kun o'tkazilsa qisqa variant, 3 kun —
  reja qayta moslanadi va markazga xabar.
- Markaz paneli: «Orqada qolganlar», «Eslatma yuborish», markaz adminining Telegram'ini ulash va 07:00 dagi hisobot.

**Maqsad emas (keyingi bosqich)**
- C yondashuv: haftalik LLM tahlili rejaga o'zgartirish taklif qiladi.
- Ota-ona nazorati, natija kafolati, Speaking avatar, Writing tekshiruvchi.
- Yangi kontent (mini-mock testlari). Haftalik nazorat nuqtasi — mavjud mock kunlari.

**Anti-maqsadlar** (texnik ishlasa ham muvaffaqiyatsizlik)
- AI kalitlari bo'lmaganda reja yoki xabarlar to'xtab qolishi.
- Ball paywall orqasida bo'la turib, klientga yuborilishi (xira qilish faqat ko'rinish, haqiqiy qiymat kelmasin).
- O'quvchini spam qilish: bir kunda nazorat xabari 1 tadan oshmaydi (ertalab + kechqurun + nazorat = ko'pi bilan 3).
- Markazga a'zo bo'lmagan o'quvchi ma'lumoti markazga ko'rinishi.
- Bajarilgan yoki boshlangan vazifani qayta tuzish o'chirib yuborishi.

## 3. Cheklovlar

- Stek: Fastify API + worker (`apps/server`), Prisma/PostgreSQL, Redis, React web (`apps/web`), admin (`apps/admin`),
  umumiy mantiq `packages/shared`. Toshkent vaqti (`tashkentToday`, `tashkentClock`).
- Prod'da AI kalitlari hali bo'sh; LLM ixtiyoriy qatlam (`services/ai/anthropic.ts`, `budget.ts`).
- Mavzular yirik: SAT 9, IELTS 15, CEFR 18 (`prisma/catalog.ts`). Har urinish natijasida `result.topics`
  (`topicId, correct, total`) bor — o'zlashtirish shu bilan hisoblanadi.
- Pro — imtihon bo'yicha (`hasExamPro`, `ExamPass`), global Pro va markaz Pro'si ham hisoblanadi.
- Prod'da faqat egasining 2 ta test akkaunti bor: migratsiya muammosi yo'q.
- UI: PrepPoint uslubi (`apps/web/src/styles.css`): soya, gradient, emoji yo'q; botda emoji bor.

## 4. Yondashuvlar

| | Tavsif | Narxi |
|---|---|---|
| **A (tanlandi)** | Har kecha algoritm o'zlashtirishni hisoblab, 7 kunni qayta tuzadi; matnni AI yozadi, kalit bo'lmasa shablon | Arzon, testlanadi, kalitsiz ishlaydi; «aqlli»lik qoidalar bilan cheklangan |
| B | Har kecha har o'quvchi uchun Claude rejani JSON'da tuzadi | Har kuni har o'quvchiga xarajat, barqaror emas, kalitsiz ishlamaydi |
| C (keyin) | A ustiga haftada bir marta LLM haftani ko'rib, cheklangan o'zgartirishlar taklif qiladi | Haftalik bitta so'rov; A ma'lumoti yig'ilgach mazmunli |

Egasi «A, keyin C» ni tanladi. Nazorat xabarlari: o'quvchi + markaz admini (ota-ona yo'q).

## 5. Paywall

### 5.1 Server darvozasi
- Yangi `requirePro` qatlami: route'lar ikki xil.
  - **Imtihonli** (test boshlash, reja, bugun, natija, mock, speaking/writing): o'sha imtihon uchun `hasExamPro`.
    Daraja testi istisno — hozirgi qoida (`canStartTest`, `resultLocked`) saqlanadi.
  - **Imtihonsiz** (lug'at, xatolar daftari, statistika, tutor): kamida bitta faol Pro (har qanday imtihon).
- Ochiq ro'yxat (allowlist): auth/web-login, `me`, profil/onboarding (`PUT /api/me/profile`, maqsad yaratish),
  daraja testi boshlash/javob/yakunlash, to'lov va buyurtmalar, `me/payments`, sozlamalar, support, markazlar
  (ro'yxat, qo'shilish, chiqish), legal, client-error log, paywall teaser, promo-kod (Pro olish yo'li), referal
  (bot va API — tekin jalb qilish), maqsadni tahrirlash/o'chirish, `/today` (Pro'siz maqsad `locked: true` bilan
  qaytadi — daraja testi kartasi uchun). *(mening qarorim)*
- Yopiq route javobi: 402 `{ code: 'pro_required', exam? }`. Klient uni to'lov oynasiga yo'naltiradi.
- Test: route jadvalini aylanib chiqadigan test — allowlist'dan tashqaridagi har bir route tekin foydalanuvchiga 402.
- Tekin qoldiqlar olib tashlanadi: `free.practicePerDay` va `free.mocksPerMonth` 0, lug'at tekin limiti yo'q. Botdagi
  kunlik savol tekin qoladi (marketing). Botda savol yechishning boshqa buyruqlari Pro (mening qarorim).
- Sozlama `paywall.hard` (standart `true`): o'chirilsa eski yumshoq rejim ishlaydi — tez qaytarish uchun.

### 5.2 To'lov oynasi (mockup 1)
- `GET /api/paywall/:goalId` → `{ examCode, daysLeft, target, teaser: { strong, gain }, firstWeek: { count, minutes }, prices }`.
  Ball va reja elementlari **yuborilmaydi**: xira raqam va xira qatorlar klientdagi o'zgarmas joy to'ldiruvchi.
- `teaser` algoritmik: daraja testi `result.topics` dan eng yuqori aniqlikdagi mavzu (`strong`) va «eng ko'p ball»
  mavzusi = (1 − aniqlik) × mavzu savollari ulushi eng kattasi (`gain`), 1–2 ta. Matn shablon; LLM ishlatilmaydi.
- Narxlar mavjud `pay.*` sozlamalaridan, yillik standart tanlangan. Tejash = 12 × oylik − yillik.
- «O'quv markazim orqali kirish» → mavjud markazga qo'shilish oqimi; tasdiq va Pro'ni markaz beradi.
- Klientda: Pro'siz foydalanuvchida pastki menyu yashirin; har qanday yopiq ekran → to'lov oynasi.
  Daraja testi yechilmagan bo'lsa — «Bugun» o'rnida bepul daraja testi kartasi (hozirgidek).

## 6. AI reja dvigateli

### 6.1 O'zlashtirish modeli (`packages/shared/src/mastery.ts`, sof funksiya)
- Kirish: maqsad bo'yicha barcha `submitted` urinishlar `result.topics` va sanasi; onboarding `selfRating` / `weak`.
- Har mavzu: og'irlikli aniqlik, og'irlik = savollar soni × yangilik (yarim yemirilish 10 kun).
  Boshlang'ich (prior): 2 ta virtual savol, qiymati onboarding bahosidan (o'z bahosi 1–5 → 0.3–0.8; `weak` ichida
  bo'lsa −0.15). Natija 0..1, `n` (dalil hajmi).
- Daraja testi/mock savollari mashqdan 1.5× og'irroq (rasmiy formatga yaqin).
- `trend14` = bugungi qiymat − 14 kun oldingi saqlangan qiymat (6.4 dagi kundalik yozuvdan).
- **Writing / Speaking mavzulari** (`result.topics` ularni o'tkazib yuboradi): AI bahosi bo'lsa (`AiReview` band /
  CEFR ball) shu bahodan mastery (IELTS band/9, CEFR ball/75); bo'lmasa mavzu og'irlikdan chiqariladi, «baho yo'q»
  deb ko'rsatiladi va rejaga qat'iy kvota bilan kiradi: har ko'nikma (Writing, Speaking) haftasiga kamida 1 ta mashq.
  Teaser `gain` faqat bahosi bor mavzulardan tanlanadi. *(mening qarorim)*

### 6.2 Kechki qayta tuzish
- Worker: Toshkent 00:30 dan keyin, har faol maqsad (shu imtihon Pro'si bor) uchun kuniga bir marta, mavjud
  «missed» siljitishdan keyin.
- Qadamlar: o'zlashtirish → `buildPlan` ga `weakness = 1 − mastery`, `accuracy = mastery` → faqat **keyingi 7 kun**
  qayta yoziladi. 7 kundan keyingi qism skelet bo'lib qoladi (keyingi kechalar yangilaydi).
- Tegilmaydiganlar: `done`/boshlangan elementlar; mavjud mock elementlari (siljitilgan nusxalari ham) va imtihon arafasi
  takrorlash — `buildPlan` 7 kunlik oyna ichida o'zi mock qo'ymaydi; `PlanItem.source` = `carried` (missed nusxasi)
  yoki `deferred` («20 daqiqa» / «Ertaga» surgani) bo'lgan elementlar. Qayta tuzish ular atrofidagi bo'sh vaqtni
  to'ldiradi (kunlik daqiqadan ularning daqiqasi ayiriladi). *(mening qarorim)*
- Pro'siz maqsadlar uchun reja tuzilmaydi va «missed» siljitish ishlamaydi; Pro boshlangan kuni reja shu kundan
  tuziladi. *(mening qarorim)*
- Xatolar daftarida bugun muddati kelgan kartalar bo'lsa → kuniga bitta `review` elementi (`testId: null`,
  takrorlash ekraniga ochiladi), daqiqasi kartalar soniga qarab 5–15.
- Har elementga `reason`: `{ code: 'weak' | 'due' | 'stretch' | 'keep' | 'mock' | 'diag' | 'eve', pct? }`.
  `weak` — mastery < 0.5; `stretch` — mastery ≥ 0.75 va qiyinlik oshdi; `due` — takrorlash; `keep` — qolgani.
- O'zgarishlar jurnali: eski va yangi 7 kun mavzu ulushlarini solishtirish; ±1 tadan katta farqlar 1–3 qator
  (`{ code: 'less' | 'more' | 'harder' | 'easier', topicId, pct }`).

### 6.3 Kun ichidagi moslashuv
- Mashq topshirilganda: ≥ 85% → shu kunning keyingi boshlanmagan mashqi shu mavzuda bo'lsa, qiyinroq testga
  almashtiriladi; ≤ 40% → osonroqqa. Boshqa mavzulardagi vazifalarga tegilmaydi.

### 6.4 Kundalik yozuv — yangi `GoalDay` jadvali
`goalId, date, mastery Json ({topicId: {m, n}}), predicted Float?, planDonePct Int, minutesDone Int, status
('ahead'|'on_track'|'behind'), missedStreak Int, changes Json, coachText String?, coachSource ('ai'|'template')`.
Unikal `(goalId, date)`. Trend, hafta kalendari, markaz paneli va murabbiy matni shu yerdan o'qiladi.

### 6.5 Ko'rsatkichlar
- `planDonePct` = bajarilgan / (bajarilgan + missed), shu imtihon Pro'si boshlangan kundan (`Goal.proSince`, yangi)
  bugungacha; 0 element — 100.
- `missedStreak` = ketma-ket o'tkazib yuborilgan **o'qish kunlari** (`studyDays`) soni. Kunda biror vazifa (20 daqiqalik
  qisqa variant ham) bajarilsa 0 ga tushadi. «Ertaga» bosilgan kun va hamma vazifasi surilgan kun — o'tkazilgan hisoblanadi
  (cheksiz surishning oldini oladi). *(mening qarorim)*
- Sur'at: `ahead` — bashorat ≥ maqsad; `behind` — `planDonePct` < 70 yoki `missedStreak` ≥ 2 yoki bashorat maqsaddan
  imtihon shkalasining 10% idan ko'p past; qolgani `on_track`. Bashorat — mavjud `predictScore` (yo'q bo'lsa «—»).
- Yuklama oshishi: `missedStreak` 3 ga yetganda `Goal.loadBoost` = min(1.5, 1 + o'tkazilgan daqiqalar /
  qolgan o'quv kunlari daqiqasi); `buildPlan` kunlik daqiqani min(`minutesPerDay × loadBoost`, 120) bilan oladi va
  kunlik vazifa chegarasi 3 dan 4 ga ko'tariladi (`perDay = min(4, max(1, floor(daqiqa / 15)))`) — aks holda 60–90
  daqiqalik o'quvchilarda boost hech narsa o'zgartirmaydi. *(mening qarorim)*
  Har 7 kun ketma-ket `on_track` bo'lsa, boost 0.1 ga kamayadi (1 gacha).

### 6.6 Murabbiy matni
- Avval shablon: kechagi natija (eng katta o'zgarish), bugungi urg'u mavzusi va sababi, yaqin mock. Ma'lumotlar
  `GoalDay` dan.
- AI kaliti va budjeti bo'lsa: shablon ma'lumotlari (raqamlar bilan) LLM'ga yuboriladi → 2–3 gapli iliq matn,
  o'zbekcha, raqamlarni o'zgartirmasdan. Javob raqamlari kirishdagi raqamlarga mos kelmasa — shablon. Arzon model,
  `budget.ts` orqali; `GoalDay.coachText` da keshlanadi.
- Sozlama `coach.ai` (standart `true`).

## 7. Nazorat

| Holat | O'quvchiga | Markazga |
|---|---|---|
| Har o'qish kuni, `Goal.reminderAt` | Mavjud eslatma + murabbiy qatori + «Rejani ochish» | — |
| 21:00, bugun faollik bo'lsa | Kun yakuni: bajarildi n/m, eng katta o'zgarish, bashorat, ertangi urg'u | — |
| `missedStreak` = 2, `reminderAt` da (ertalabki eslatma o'rniga) | Qisqa variant taklifi: «⚡ 20 daqiqa» (bugungi reja ≤ 20 daqiqaga qisqaradi, qolgani `missed`ga emas, ertaga suriladi), «📅 Ertaga» | — |
| `missedStreak` = 3 | Yuklama oshdi, reja qayta moslandi | Markaz a'zosi (approved) bo'lsa — kunlik hisobotga qo'shiladi |
| `missedStreak` ≥ 4 | Har 3 o'qish kunida bitta eslatma | Hisobotda qoladi |

- Har tur xabar Redis `once` kaliti bilan kuniga bir marta; foydalanuvchi bildirishnoma sozlamasi hurmat qilinadi.
- Kunlik chegara (foydalanuvchi bo'yicha, maqsadlar soniga qaramay): **reja xabarlari** ko'pi bilan 3 — ertalabki
  (mock kuni va ertaga imtihon eslatmalari shu xabarga qo'shiladi, alohida ketmaydi), kechki, nazorat. Ikki maqsad
  bo'lsa — bitta xabarda ikkalasi. Markaz «Eslatma yuborish»i nazorat o'rnini egallaydi (o'sha kun nazorat xabari
  ketmaydi). Tizim xabarlari (to'lov, obuna, broadcast, kunlik savol, haftalik hisobot) chegaraga kirmaydi.
- `missedStreak` ≥ 2 bo'lsa kechki yakun yuborilmaydi (faollik yo'q); ertalabki eslatma davom etadi. *(mening qarorlarim)*
- Bot matnlari `bot/texts.ts` da; emoji bor.

### 7.1 Markaz paneli (admin, `role = center`, mockup 5)
- Sahifa «Orqada qolganlar»: o'z markazining approved a'zolari, faol maqsad, `status = behind` yoki
  `missedStreak` ≥ 2. Ustunlar: ism + guruh, imtihon, reja bajarilishi, oxirgi dars, bashorat / maqsad.
  Filtrlar: hammasi, 3+ kun, guruh. Yuqorida 4 raqam.
- «Eslatma yuborish»: shablon bot xabari o'quvchiga, o'quvchi boshiga kuniga 1 marta, audit jurnaliga yoziladi.
- Telegram ulash: `AdminUser.telegramId` (yangi, unikal). Panel bir martalik token (10 daqiqa, Redis) bilan
  `t.me/<bot>?start=cadm_<token>` havolasini beradi; bot `telegramId` ni bog'laydi. Har kuni 07:00 da, `missedStreak`
  ≥ 3 bo'lgan o'quvchilar bo'lsa, bitta qisqa xabar (ular soni va ismlari) va panel havolasi. Panel kengroq ro'yxatni
  ko'rsatadi (`behind` yoki ≥ 2 kun). *(mening qarorim)*
- Markazga qo'shilish formasida bir qator: «Markaz reja bajarilishingiz va natijalaringizni ko'radi».
- Owner admin ham bu sahifani har markaz bo'yicha ko'ra oladi.

## 8. Ma'lumotlar o'zgarishi
- `PlanItem.reason Json?`, `PlanItem.source String @default("plan")` (`plan` | `carried` | `deferred`)
- `Goal.loadBoost Float @default(1)`, `Goal.proSince String?` (Toshkent sanasi; Pro ochilganda yoziladi)
- `GoalDay` jadvali (6.4)
- `AdminUser.telegramId BigInt? @unique`
- Sozlamalar: `paywall.hard`, `coach.ai`; `free.practicePerDay` / `free.mocksPerMonth` = 0.

## 9. API (yangi yoki kengaygan)
- `GET /api/today` → har maqsadga `coach { text }`, `pace { donePct, status, missedStreak }`, elementlarga `reason`.
- `GET /api/goals/:id/progress` → mavzular (`title, pct, trend14`), hafta (7 kun holati), `changes`.
- `GET /api/paywall/:goalId` (5.2).
- Admin: `GET /admin/center/behind`, `POST /admin/center/members/:id/nudge`, `POST /admin/me/telegram-link`.
- Bot: `start=cadm_<token>`, qisqa variant va «Ertaga» callback'lari.

## 10. Worker
- `nightly-plan` (har 5 daq; 00:30–05:00 oralig'ida bugungi `GoalDay` yo'q maqsadlarni qayta ishlaydi; to'plam bilan).
- `evening-summary` (21:00–21:59), `center-digest` (07:00–07:59). Nazorat xabarlari mavjud `reminders` tick ichida.

## 11. Testlar
- `mastery`, `pace`, `buildPlan` sabablar va 7 kunlik oyna, yuklama oshishi — sof funksiya unit testlari.
- Paywall route jadvali testi (5.1), teaser ball yubormasligi testi.
- Nazorat holat mashinasi: 2/3/4+ kun, kuniga bir marta, markaz a'zosi emas holati.
- Murabbiy: LLM raqamni buzsa shablonga qaytish.

## 12. Builder'ga qoldirilganlar
- Fayl va komponent nomlari, SQL va to'plam hajmlari, shablon matnlarning aniq so'zi (mockupdagi ohangda).
- Mockupdagi «mini-mock» so'zi — mavjud mock kuni («Shanba — mock»).
- Admin sahifa dizayni mavjud admin uslubida, mockup tuzilishi bilan.

## 13. Chiqarish
- Bitta deploy; `paywall.hard` va `coach.ai` sozlamalari bilan tez o'chirish mumkin. Odatiy deploy tartibi va
  zaxira nusxa (`backup-marra-pre-<sha>.dump`).
