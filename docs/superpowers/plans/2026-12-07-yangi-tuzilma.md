# Yangi tuzilma (1-bosqich) — amalga oshirish rejasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyu Bosh sahifa · Reja · AI ustoz · Profil; Reja yo'li va Ko'nikmalar; kunlik topshiriq bo'limlari; rejada `vocab`/`speaking` turlari; Ustoz Nur chati.

**Architecture:** Rejalashtiruvchi yangi turlarni qo'yadi (shared); server `section` hisoblaydi va `/path`, `/day`, `/skills`, `/tutor/chat` beradi; web yangi ekranlar mavjud ekranlarga ichki havola bilan ulanadi. Minimal va toza: yangi ekranlar o'z CSS faylida, mavjud komponentlar (`ListRow`, `useLoad`, `api`) qayta ishlatiladi.

**Tech Stack:** TypeScript, Fastify, Prisma, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-yangi-tuzilma-design.md`

## Global Constraints
- Uslub: `apps/web/src/styles.css` tokenlari; soya/gradient yo'q; kartalarda `border-bottom` «lab» 4–5 px; emoji yo'q (ilovada).
- Bo'lim ranglari: vocab lime `--ielts`, listening `--sat`, reading/writing/test `--milliy`, speaking `--ink`.
- CSS prefikslar: `pa-` (Yo'l), `dy-` (Kun), `us-` (Ustoz), `hm-` (Bosh), `pf-` (Profil) — mavjud prefikslar bilan to'qnashmasin (grep bilan tekshirish).
- Chat: `tutor.chatPerDay` = 30, `tutor.monthlyBudgetUsd` = 10, model `coach.model`.
- Qattiq paywall: yangi yo'llar `OPEN_ROUTES`ga qo'shilmaydi.

## Review Focus
1. Kalitsiz prod: `speaking` qo'yilmaydi, chat 503 → ekranda «Ustoz hozircha dam olmoqda». → Task 2, 4 testlari.
2. SAT maqsadi: `speaking` yo'q, ko'nikmalar 3 ta (Math, Reading & Writing, Lug'at). → Task 1, 3.
3. Mock kuni: kun ekranida mock bitta bo'lim, vocab 5 daq. → Task 1.
4. Chatda boshqa foydalanuvchi ma'lumoti yo'q; o'quvchi matni teg ichida. → Task 4.
5. Pro'siz foydalanuvchi yangi ekranlarga kira olmaydi (402 → to'lov oynasi). → Task 3/4 (route-table testi avtomatik).

---

### Task 1: Rejalashtiruvchi — `vocab` va `speaking`
**Files:** Modify `packages/shared/src/planner.ts`; Test `packages/shared/test/planner.test.ts`
**Produces:** `PlanItemKind` += `'vocab'|'speaking'`; `PlanReason.code` += `'vocab'|'speaking'`; `PlanInput.vocab?: { minutes: number }`, `PlanInput.speaking?: { perWeek: number; minutes: number }`.
- Har o'qish kuni bitta `vocab` (mock kunida ham, 5 daq; arafada ham), `speaking` 7 kunlik bo'lakda `perWeek` ta (mock kuni va arafadan tashqari, kvota kabi tarqatiladi). Ikkalasi kun daqiqasidan ayiriladi. Oyna rejimida ham ishlaydi.
- [ ] Testlar: har o'qish kunida 1 vocab; 7 kunda 2 speaking, mock/arafa kunida yo'q; `speaking` berilmasa yo'q; daqiqa ayiriladi (40 daq, vocab 10 + speaking 10 → mashq 1 ta). FAIL → implement → PASS → commit.

### Task 2: Server — reja kirishlari, bo'lim, bajarildi xuklari, speaking bahosi
**Files:** Modify `services/plans.ts`, `services/goalMastery.ts`, `services/vocab.ts`, `services/ai/speakingSessions.ts`, `packages/shared/src/api.ts`; Create `services/planDone.ts`; Test `test/db/sections.test.ts`
**Produces:** `PlanItemView.section: Section`; `type Section = 'vocab'|'listening'|'reading'|'writing'|'speaking'|'test'|'mock'|'review'|'diag'`; `speakingAvailable(): Promise<boolean>`; `markVocabDone(userId, today?)`, `markSpeakingDone(userId, examCode, today?)`; `sectionOf(item, skillOfTopic)`.
- `planContext`: `vocab: { minutes: 10 }` (minutesPerDay ≥ 40, aks holda 5); IELTS/CEFR va `speakingAvailable()` → `speaking: { perWeek: 2, minutes: 15 }` va Speaking mavzulari `quotaTopics`dan chiqariladi.
- `goalMastery`: shu imtihon `SpeakingSession` (`done`, `result.band`/`scaled`) → Speaking mavzulariga `AiBand`.
- Xuklar: lug'at baholash/mashq javobidan keyin `markVocabDone` (bugun ≥ `VOCAB_DAILY_GOAL`); speaking `done` bo'lganda `markSpeakingDone`.
- [ ] Testlar: section (listening mavzu → listening, SAT → test, vocab → vocab); kalitsiz — speaking element yo'q, kalit bilan — bor va Speaking kvota yo'q; 19 so'z — todo, 20 — done; speaking sessiya done → element done; sessiya bahosi mastery'ga kiradi. FAIL → PASS → commit.

### Task 3: Server — `/path`, `/day`, `/skills`
**Files:** Create `services/path.ts`; Modify `api/routes/goals.ts`, `packages/shared/src/api.ts`; Test `test/db/path.test.ts`
**Produces:** `PathRes`, `DayRes`, `SkillsRes` (spec §6); `pathView(userId, goalId, today?)`, `dayView(userId, goalId, date, today?)`, `skillsView(userId, goalId, today?)`.
- Hammasi shu imtihon Pro'sini tekshiradi (402, `progressView` kabi). Bosqichlar spec §6. `skillsView` `progressView` ma'lumotlarini (trend14, changes) ham qaytaradi; `/progress` ekrani Reja → Ko'nikmalar'ga yo'naltiriladi (web).
- [ ] Testlar: path — o'tgan/bugun/kelgusi holatlar, 7 kundan keyin `locked`, bosqich nomlari; day — bo'limlar tartibi (vocab, listening, reading, writing, test, speaking, mock), foizlar; skills — IELTS 5, SAT 3 ustun; boshqa imtihon Pro'si — 402. FAIL → PASS → commit.

### Task 4: Server — Ustoz Nur chati
**Files:** Modify `prisma/schema.prisma` (+migratsiya `20261207200000_tutor_chat`), `packages/shared/src/settings.ts`; Create `services/tutorChat.ts`; Modify `api/routes/learn.ts`; Test `test/db/tutorChat.test.ts`
**Produces:** `TutorMessage { id, userId, role, text, createdAt }`; `GET /api/tutor/chat` → `{ messages, left, available }`; `POST /api/tutor/chat { text ≤ 1000 }` → `{ reply, left }`; `chatContext(userId)`.
- Kontekst: maqsad, qolgan kun, bugungi kun bo'limlari, 3 zaif mavzu, 5 oxirgi xato (`ReviewCard` + savol), oxirgi 10 xabar; o'quvchi matni `fenceText`. Limit 30/kun (429), budjet `tutor.monthlyBudgetUsd` (503 `ai_unavailable`), kalitsiz 503.
- [ ] Testlar: soxta client bilan javob saqlanadi; 31-xabar 429; kalitsiz 503 va `available: false`; kontekstda faqat shu foydalanuvchi xatolari; prompt `<student_message>` ichida. FAIL → PASS → commit.

### Task 5: Web — menyu, Reja yo'li, Ko'nikmalar, Kun
**Files:** Modify `components/shell.tsx`, `App.tsx`; Create `screens/Path.tsx`, `screens/Day.tsx`, `screens/path.css`
- Tablar: `/` Bosh sahifa, `/plan` Reja, `/ustoz` AI ustoz, `/profile` Profil (Pro'siz: `/`, `/profile`). `/progress/:goalId` → `/plan?view=skills`.
- Path: mockup 2-variant «Reja — yo'l» (ilon izi, plitka foiz bilan to'ladi, mock — bayroq, `locked`), «Ko'nikmalar» — daraxt + o'zgarishlar; pastda «Qo'shimcha mashq» (`/tests`, `/vocab`).
- Day: mockup «Kunlik topshiriq» — bo'lim plitkalari, tanlangan bo'lim elementlari (ListRow), murabbiy izohi; element bosilganda mavjud `useOpenItem` (vocab → `/vocab`, speaking → `/speaking`).
- [ ] `npm run typecheck -w @marra/web`; preview 375/1280 → commit.

### Task 6: Web — AI ustoz, Bosh sahifa, Profil
**Files:** Create `screens/Ustoz.tsx`, `screens/ustoz.css`; Modify `screens/Home.tsx`, `screens/Profile.tsx` (+ `screens/home.css` kerak bo'lsa)
- Ustoz: Ustoz Nur plitkasi + chat (xabarlar, taklif tugmalari, yuborish, limit), vositalar: Speaking imtihon, Writing tekshiruv (`/tests?section=writing` yoki writing mashqlar ro'yxati), Xatolarim; `available: false` — «Ustoz hozircha dam olmoqda».
- Home: ko'nikma ustunlari (`/skills`), sur'at qatori, bugungi kun kartasi (halqa + chiplar + Davom etish → `/day/<bugun>`), Ustoz Nur plitkasi, keyingi bosqich. Pro'siz holat (daraja testi / to'lov kartasi) o'zgarmaydi.
- Profil: menyu kartalari; mavjud tablar mazmuni ichki sahifalarga.
- [ ] typecheck, preview → commit.

### Task 7: Yakuniy tekshiruv
- [ ] `npm run typecheck`, `npm test` — yashil; fresh-context sharh; deploy — egasining roziligi bilan.
