# Yangi tuzilma: Reja yo'li, kunlik topshiriq, AI ustoz — 1-bosqich dizayni

Sana: 2026-12-07. Mockup (tasdiqlangan, «2-variant» sahifasi): https://claude.ai/artifact/Qct4BziURDohhRQZaCLGfk
Oldingi ish: `2026-12-07-ai-reja-paywall-design.md` (qattiq paywall, kechki AI reja) — prod'da 2f06e3f.

## 1. Nega

Egasi ilovani «sodda, aniq topshiriqlar» atrofida qurmoqchi: o'quvchi menyuda faqat 4 narsani ko'radi, reja —
imtihongacha bo'lgan o'yin uslubidagi yo'l, har kun ichida aniq bo'limlar (lug'at, listening, test, speaking), lug'at
va testlar alohida bo'lim emas, reja ichida. AI ustoz — chat va AI vositalari bir joyda. Andoza sifatida boshqa
ilovaning skrinshotlari berildi, lekin «ko'chirilgani bilinmasin»: g'oya olinadi, ko'rinish PrepPoint'niki.

## 2. Maqsadlar / maqsad emas / anti-maqsadlar

**Maqsadlar (1-bosqich)**
1. Menyu: Bosh sahifa · Reja · AI ustoz · Profil (telefonda pastki menyu, kompyuterda chap menyu). «Testlar» va
   «Lug'at» menyudan chiqadi.
2. Reja: «Yo'l» (ilon izi, kun plitkalari foiz bilan to'ladi) va «Ko'nikmalar» (daraxt: maqsad → 5 ko'nikma shoxi →
   mavzu tugunlari) ko'rinishlari. Pastda «Qo'shimcha mashq» (hozirgi Testlar va Lug'at ekranlari shu yerdan ochiladi).
3. Kunlik topshiriq ekrani: kun bo'limlari rangli plitkalarda, har biri foiz bilan; tanlangan bo'lim ichidagi qadamlar;
   murabbiy izohi.
4. Rejaga yangi topshiriq turlari: `vocab` (har o'qish kuni) va `speaking` (IELTS/CEFR). Listening/Reading/Writing —
   alohida tur emas, mashq mavzusining ko'nikmasidan (`section`).
5. AI ustoz: «Ustoz Nur» bilan chat (yangi server qismi) + mavjud vositalar plitkalari: Speaking imtihon, Writing
   tekshiruv, Xatolarim. Chat o'quvchining rejasi, o'zlashtirishi va xatolarini kontekst sifatida oladi.
6. Bosh sahifa: ko'nikma ustunlari (5 ta), bugungi kun kartasi (halqa + bo'lim chiplari), Ustoz Nur plitkasi, keyingi
   bosqich. Profil: menyu kartalari (Natijalarim, To'lovlar va cheklar, O'quv markazim, Eslatmalar, Yordam, Chiqish).

**Maqsad emas (keyingi bosqichlar)**: XP, Bellashuv, Suhbat xonasi (ovozli erkin suhbat), So'z o'yini, landing, admin.
Mockupdagi XP va Bellashuv plitkalari 1-bosqichda **ko'rsatilmaydi**.

**Anti-maqsadlar**
- Andoza ilovaning ko'rinishini takrorlash (qora fon, 3D rasmlar, ularning nomlari: «Suhbatxona», «Battle», «Mr …»).
- Funksiya yo'qolishi: Testlar, Lug'at mashqlari, Natijalar, Xatolar daftari, Speaking tarixi — barchasi yangi
  joyidan ochilishi shart (yo'l o'zgaradi, funksiya qolmaydi).
- Chat AI xarajatini nazoratsiz qoldirish yoki boshqa foydalanuvchi ma'lumotini kontekstga qo'shish.
- Tekin foydalanuvchiga yopiq narsani ochib qo'yish (qattiq paywall saqlanadi: Pro'siz — Bosh sahifa (daraja testi /
  to'lov) va Profil).

## 3. Cheklovlar
- Mavjud stek va uslub: `apps/web/src/styles.css` tokenlari (krem fon, oq karta, `--ink`, imtihon accent'i —
  SAT ko'k, IELTS lime, CEFR ink), Bricolage Grotesque + DM Sans, **soya va gradient yo'q**; kartalarda pastki
  «lab» (`border-bottom` 4–5 px to'qroq rang) — yangi qo'shiladigan yagona bezak. Rasmlar — oddiy inline SVG, emoji yo'q.
- Bo'lim ranglari tokenlardan: Lug'at — lime, Listening — ko'k (`--sat`), Test/Reading/Writing — coral (`--milliy`),
  Speaking — ink. (Imtihon accent'idan mustaqil — bo'limni rang bilan tanish uchun.)
- AI kaliti prod'da bo'sh bo'lishi mumkin: chat kalitsiz «hozircha ishlamaydi» holatini chiroyli ko'rsatadi.
- Telefon 360–430 px va kompyuter ≥1024 px (chap menyu) — ikkalasi ham.

## 4. Yondashuvlar

| | Tavsif | Narxi |
|---|---|---|
| **A (tanlandi)** | Rejaga `vocab` va `speaking` turlari qo'shiladi; kunlik foiz, zanjir, nazorat va AI ularni ham hisobga oladi | Rejalashtiruvchi, testlar, bajarilganini aniqlash xuklari |
| B | Reja o'zgarmaydi; kun ekrani reja + lug'at holati + speaking'ni yonma-yon ko'rsatadi | Tez, lekin lug'at/speaking reja foiziga kirmaydi, AI boshqara olmaydi |

Egasi A va yuqoridagi 1-bosqich tarkibini tasdiqladi (2026-12-07).

## 5. Reja: yangi turlar va bo'limlar

### 5.1 Rejalashtiruvchi (`packages/shared/src/planner.ts`)
- `PlanItemKind` += `'vocab' | 'speaking'`.
- `PlanInput` += `vocab?: { minutes: number }` (har o'qish kunida bitta `vocab` elementi, `reason: { code: 'vocab' }`),
  `speaking?: { perWeek: number; minutes: number }` (IELTS/CEFR: haftasiga `perWeek` ta, standart 2, `reason:
  { code: 'speaking' }`; mock kuni va arafada qo'yilmaydi).
- Ikkalasi ham kun daqiqasidan oladi (`reserved` kabi), mashqlar qolgan vaqtga.
- `PlanReason.code` += `'vocab' | 'speaking'`.
- **`speaking` faqat AI Speaking ishlay olsa** qo'yiladi: `ai.enabled`, Anthropic va STT kalitlari bor, oylik budjet
  tugamagan. Aks holda reja hozirgidek Speaking mavzulari kvota mashqini qo'yadi (o'quvchi bajara olmaydigan vazifa
  `missed` bo'lib, sur'at va markaz hisobotini buzmasin). AI bor bo'lsa — `speaking` elementlari Speaking mavzulari
  kvotasining **o'rnini** egallaydi (ikkalasi birga emas). *(mening qarorim)*
- Yakunlangan Speaking sessiyasining bahosi Speaking mavzulari o'zlashtirishiga qo'shiladi (`goalMastery` → `AiBand`,
  IELTS band/9, CEFR ball/75) — Bosh sahifadagi Speaking ustuni va daraxtdagi shox shundan o'sadi. *(mening qarorim)*

### 5.2 Bo'lim (`section`)
- `PlanItemView.section: 'vocab' | 'listening' | 'reading' | 'writing' | 'speaking' | 'test' | 'mock' | 'review' | 'diag'`.
  Server hisoblaydi: `vocab`/`speaking` turi → o'zi; `practice` → mavzu ko'nikmasi (`goalTopics().skill`: listening,
  reading, writing, speaking; SAT math/rw → `test`); `mock`, `review`, `diagnostic` → o'zi.

### 5.3 Bajarilganini aniqlash
- `vocab`: foydalanuvchi bugun (Toshkent) `VOCAB_DAILY_GOAL` ta so'zni baholagach — bugungi `vocab` elementi `done`
  (`gradeVocab` va lug'at mashqi javobidan keyin chaqiriladigan `markVocabDone(userId, today)`).
- `speaking`: shu imtihon bo'yicha Speaking sessiyasi `done` bo'lganda — bugungi birinchi `todo` `speaking` elementi
  `done` (`gradeSession`/yakunlash yo'lida `markSpeakingDone(userId, examCode, today)`).
- Ochilishi: `vocab` → `/vocab` (kunlik sessiya), `speaking` → `/speaking` (shu imtihon), mashq/mock → test.

### 5.4 Kunlik foiz
- Kun foizi = bajarilgan daqiqa / kun daqiqasi (elementlar bo'yicha; boshlangan urinish bo'lsa ham 0 — oddiy).
- Bo'lim plitkasi foizi: bo'lim elementlari bajarilgan / jami (bitta element bo'lsa 0 yoki 100; lug'at — bugun
  baholangan so'z / maqsad).

## 6. API

- `GET /api/path?goalId` → `PathRes`: `{ stages: { name, from, to }[], progressPct, days: { date, state:
  'done'|'partial'|'today'|'todo'|'mock'|'rest'|'locked', pct, sections: Section[], minutes, label }[] }` —
  o'tgan 7 kun + kelgusi 14 kun (oyna), haftalar sarlavhasi bilan. Kelgusi 7 kundan keyingisi `locked` (reja kechasi
  tuziladi).
- Bosqichlar (`stages`): Asos — reja boshidan (`proSince`) umumiy muddatning 25% igacha; Kuchaytirish — `hardPhaseStart`
  gacha; Qiyin bosqich — imtihondan 7 kun oldingacha; Imtihon — oxirgi 7 kun. `progressPct` — butun reja (o'tgan kun /
  jami kun); Yo'l kartasida joriy bosqich nomi va shu foiz. Bosh sahifadagi «Keyingi bosqich» — eng yaqin mock yoki
  keyingi bosqich boshlanishi (qaysi oldin). *(mening qarorim)*
- `GET /api/day?goalId&date` → `DayRes`: `{ date, weekIndex, dayIndex, pct, parts: { section, title, sub, pct,
  items: PlanItemView[] }[], coach: string | null }`.
- `GET /api/skills?goalId` → `SkillsRes`: 5 ko'nikma (Listening, Reading, Writing, Speaking, Lug'at) foizi + har biri
  uchun mavzu tugunlari (`{ topicId, short, state: 'mastered'|'today'|'ahead', pct }`) — Bosh sahifa ustunlari va
  «Ko'nikmalar» daraxti. SAT: Math, Reading & Writing, Lug'at (3 ustun).
  Lug'at foizi = o'rganilgan so'zlar / maqsad (masalan 1000) — mavjud `vocabSummary`dan.
- Chat: `GET /api/tutor/chat` (oxirgi 50 xabar, bugungi limit), `POST /api/tutor/chat { text }` → `{ reply, left }`.
  Hammasi qattiq paywall darvozasi ortida (Pro).

## 7. AI ustoz chat

- Jadval `TutorMessage { id, userId, role ('user'|'assistant'), text, createdAt }`, indeks `(userId, createdAt)`.
- Kontekst (har so'rovda, qisqa): imtihon, maqsad, qolgan kun, bugungi kun bo'limlari, eng zaif 3 mavzu (mastery),
  so'nggi 5 xato (savol matni qisqartirilgan, to'g'ri javob, o'quvchi javobi), oxirgi 10 xabar.
  O'quvchi matni `fenceText` bilan teg ichida (prompt injection).
- Model: `coach.model` (Haiku), `maxTokens` ~600, javob o'zbekcha, qisqa; ingliz tili misollari inglizcha.
- Limit: `tutor.chatPerDay` (standart 30) — foydalanuvchi bo'yicha, Toshkent kuni; budjet: chatning **o'z** oylik
  budjeti `tutor.monthlyBudgetUsd` (standart 10 $), murabbiy matni budjetiga tegmaydi; tugasa — «bugun AI band»
  xabari. Xarajat `AiUsage` (`reviewId: 'chat'`). *(mening qarorim)*
- Kalit yo'q / o'chiq: chat maydoni o'rnida «Ustoz hozircha dam olmoqda» kartasi, vositalar ishlayveradi.
- Taklif tugmalari: «Bugungi rejamni tushuntir», «Zaif joyim qayer?», «3 ta mashq ber» — oddiy matn sifatida yuboriladi.

## 8. Web ekranlar (mockup 2-variant)

- `components/shell.tsx`: tablar `/` Bosh sahifa, `/plan` Reja, `/ustoz` AI ustoz, `/profile` Profil. Pro'siz —
  `/` va `/profile` (hozirgidek). Eski yo'llar (`/tests`, `/vocab`, `/speaking`, `/review`, `/stats`, `/plan/:goalId`)
  ishlayveradi (ichki havolalar), menyuda yo'q.
- `screens/Home.tsx` → mockup «Bosh sahifa»: ko'nikma ustunlari, bugungi kun kartasi (halqa + chiplar + «Davom etish»),
  Ustoz Nur plitkasi (Bellashuv plitkasi o'rnida — «Xatolarim» yoki «Speaking imtihon»), keyingi bosqich.
- `screens/Path.tsx` (`/plan`): «Yo'l / Ko'nikmalar» tugmasi; yo'l — mockupdagi ilon izi (3 ustun pozitsiya, egri
  nuqtali chiziq SVG); ko'nikmalar — daraxt (mockup 1-variant «daraxt» tuzilmasi, yangi uslubda).
- `screens/Day.tsx` (`/day/:date`): mockup «Kunlik topshiriq». Bo'lim ichidagi «qadamlar» — shu bo'limning reja
  elementlari (odatda bitta): har biri nomi, savollar soni, daqiqa va sabab chipi bilan, «Boshlash/Davom etish».
  Mockupdagi uydirma ichki qadamlar («so'zlarni oldindan ko'rish → audio → AI tahlil») 1-bosqichda **qurilmaydi**.
  *(mening qarorim)*
- Oldingi relizdagi narsalar qayerga: murabbiy matni — Bosh sahifadagi Ustoz Nur plitkasi va Kun ekrani pastida;
  sur'at (bajarilish %, holat, zanjir) va bashorat — Bosh sahifada ko'nikma ustunlari ostidagi ixcham qator;
  sabab chiplari — Kun ekranida har element ostida; `/progress/:goalId` (14 kunlik o'zgarish, «Reja qanday
  o'zgardi») — Reja → «Ko'nikmalar» ko'rinishiga qo'shiladi, eski yo'l unga yo'naltiriladi. Botdagi «20 daqiqa /
  Ertaga» o'zgarmaydi. *(mening qarorim)*
- `screens/Ustoz.tsx` (`/ustoz`): mockup «AI ustoz» — Ustoz Nur plitkasi → chat paneli; vositalar: Speaking imtihon
  (`/speaking`), Writing tekshiruv (Writing mashqlari ro'yxati — Testlar ichidagi writing filtri), Xatolarim (`/review`).
  Bellashuv, Suhbat xonasi, So'z o'yini — ko'rsatilmaydi.
- `screens/Profile.tsx` → mockup «Profil» (menyu kartalari, Pro kartasi). Mavjud Profil tablari (natijalar, obuna,
  sozlamalar) menyu kartalari orqali ochiladigan ichki sahifalarga aylanadi.
- Yangi CSS fayl (`screens/path.css` va h.k.), prefikslar mavjudlari bilan to'qnashmasin (`pa-`, `dy-`, `us-`, `pf-`),
  pastki «lab» uslubi.

## 9. Testlar
- planner: `vocab` har o'qish kunida, mock kunida ham (5 daq) / arafada; `speaking` haftasiga 2, mock va arafada yo'q,
  SAT'da yo'q; daqiqa hisobi.
- server: `section` hisoblash; `markVocabDone` (19 so'z — yo'q, 20 — done, ikkinchi marta — o'zgarmaydi);
  `markSpeakingDone`; `/path` holatlari va oyna; `/day` bo'limlari va foizlar; `/skills` (SAT 3, IELTS 5 ustun);
  chat: limit 30 (31-chi 429), kalitsiz 503 `ai_unavailable`, kontekstda boshqa foydalanuvchi ma'lumoti yo'q,
  `fenceText`; paywall darvozasi yangi yo'llarni yopadi.
- web: tiplar, build; preview'da 375 px va 1280 px.

## 10. Builder'ga qoldirilganlar
- Rasmlar (SVG) shakli va matnlarning aniq so'zi — mockup ohangida.
- Kompyuterdagi joylashuv (chap menyu, kartalar ikki ustunda) — mavjud `s-wide` uslubiga mos.
- Ichki sahifalar (Profil menyusidan ochiladiganlar) qaysi mavjud komponentlardan yig'ilishi.
