# AI reja va qattiq paywall — amalga oshirish rejasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ilovani faqat Pro uchun ochish va har kecha o'quvchi natijasidan qayta tuziladigan, sababli, nazoratli AI rejani qo'shish.

**Architecture:** Sof hisob-kitob (`mastery`, `pace`, `buildPlan` oynasi, o'zgarishlar) `packages/shared` da, testlanadi.
Server har kecha maqsad bo'yicha `GoalDay` yozadi va 7 kunlik oynani qayta tuzadi; API `/today`, `/goals/:id/progress`,
`/paywall/:goalId` shu yozuvdan o'qiydi. Paywall — `requireUser` dan keyingi `preHandler`, route siyosat jadvali bilan.
Murabbiy matni shablon, AI kaliti bo'lsa LLM qayta yozadi (raqam tekshiruvi bilan).

**Tech Stack:** TypeScript, Fastify, Prisma/PostgreSQL, Redis/BullMQ, grammY bot, React (web, admin), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-ai-reja-paywall-design.md` (mockup: https://claude.ai/artifact/TLREHXqMXPnbtxxCuVHqoi)

## Global Constraints

- Vaqt — Toshkent (`tashkentToday`, `tashkentClock`, `addDaysStr`, `diffDays`, `isoWeekday` — `@marra/shared`).
- Pro — imtihon bo'yicha: `hasExamPro(user, exam)`, `hasAnyPro(user)`, `examProOf(user, passes, exam)` (`services/subscription.ts`).
- Yopiq javob: HTTP 402, `code: 'pro_required'`, `details: { exam? }` — klient `components/ui.tsx` dagi mavjud paywall oqimi ushlaydi.
- Sozlamalar: `paywall.hard` (bool, `true`), `coach.ai` (bool, `true`); `free.practicePerDay` va `free.mocksPerMonth` standarti 0.
- Kunlik vazifa chegarasi 4, kunlik daqiqa ≤ 120, `loadBoost` ≤ 1.5, qayta tuzish oynasi 7 kun.
- Sur'at: `behind` — `planDonePct` < 70 yoki `missedStreak` ≥ 2 yoki bashorat maqsaddan shkalaning 10% idan ko'p past; `ahead` — bashorat ≥ maqsad.
- Reja xabarlari kuniga ko'pi bilan 3 (ertalab, kechki, nazorat), foydalanuvchi bo'yicha; tizim xabarlari kirmaydi.
- Web UI: soya, gradient, emoji yo'q (`apps/web/src/styles.css` tokenlari); bot matnlarida emoji bor.
- Ball paywall orqasida klientga yuborilmaydi.

## Review Focus

1. Ikki maqsad (masalan SAT Pro + IELTS tekin) — `/today` da IELTS `locked`, SAT ochiq; nazorat xabari bitta. → Task 8 testi.
2. Imtihon sanasi o'tgan yoki ≤ 7 kun qolgan maqsad — qayta tuzish yiqilmaydi, mock/arafa saqlanadi. → Task 4 testi.
3. Pro tugagan maqsad — kechki ish uni o'tkazib yuboradi, `proSince` null bo'ladi, `missed` yig'ilmaydi. → Task 5 testi.
4. AI javobidagi raqam kirishdagidan farq qilsa — shablon ishlatiladi. → Task 6 testi.
5. Markaz admini Telegram'ni ulamagan — hisobot yuborilmaydi, xato yo'q; markazga a'zo bo'lmagan o'quvchi ro'yxatda yo'q. → Task 10 testi.

---

### Task 1: Sxema va sozlamalar

**Files:**
- Modify: `apps/server/prisma/schema.prisma` (PlanItem, Goal, AdminUser, yangi GoalDay)
- Create: `apps/server/prisma/migrations/20261207100000_ai_plan/migration.sql` (`prisma migrate dev --create-only` bilan)
- Modify: `packages/shared/src/settings.ts` (yangi kalitlar va standartlar)
- Test: `apps/server/test/settings.test.ts`

**Interfaces — Produces:**
- `PlanItem.reason Json?`, `PlanItem.source String @default("plan")`
- `Goal.loadBoost Float @default(1)` (`load_boost`), `Goal.proSince String?` (`pro_since`)
- `AdminUser.telegramId BigInt? @unique` (`telegram_id`)
- `model GoalDay { id, goalId, date String, mastery Json, predicted Float?, planDonePct Int, minutesDone Int, status String, missedStreak Int, changes Json @default("[]"), coachText String?, coachSource String?, createdAt; @@unique([goalId, date]); @@map("goal_days") }`, `Goal.days GoalDay[]`
- Sozlamalar: `paywall.hard`, `coach.ai`; `free.practicePerDay` = 0, `free.mocksPerMonth` = 0.

- [ ] Test: `settings` testiga `expect(settings.bool('paywall.hard')).toBe(true)`, `coach.ai` true, `free.practicePerDay` 0.
- [ ] Ishga tushirib FAIL ko'rish: `npm test -w @marra/server -- settings`
- [ ] Sxema, migratsiya, sozlamalar; `npx prisma generate`.
- [ ] PASS + `npm run typecheck`.
- [ ] Commit: `feat(db): AI reja jadvali va paywall sozlamalari`

### Task 2: O'zlashtirish modeli (sof)

**Files:** Create `packages/shared/src/mastery.ts`; export `index.ts`; Test `packages/shared/test/mastery.test.ts`

**Interfaces — Produces:**
```ts
export interface MasteryEvidence { date: string; kind: 'diagnostic'|'mock'|'practice'|'review'; topics: { topicId: string; correct: number; total: number }[] }
export interface MasteryPrior { topicId: string; value: number }          // 0..1
export interface AiBand { topicId: string; date: string; value: number }   // 0..1 (band/9 yoki ball/75)
export interface TopicMastery { m: number; n: number }                    // n = og'irlikli dalil
export function priorFromProfile(topicIds: string[], skillOf: (topicId: string) => string | null, selfRating?: Record<string, number>, weak?: string[]): MasteryPrior[]
export function computeMastery(today: string, evidence: MasteryEvidence[], priors: MasteryPrior[], bands?: AiBand[]): Record<string, TopicMastery>
export const MASTERY_HALF_LIFE_DAYS = 10; export const PRIOR_WEIGHT = 2; export const OFFICIAL_WEIGHT = 1.5;
```
Algoritm: har dalil og'irligi `total × 0.5^(age/10) × (diagnostic|mock ? 1.5 : 1)`; `m = (PRIOR_WEIGHT·prior + Σw·acc) / (PRIOR_WEIGHT + Σw)`.
Prior: `selfRating` 1..5 → `0.3 + (r-1)·0.125`, `weak` ichida → −0.15 (≥ 0.1), yo'q → 0.5. `bands` dalil sifatida `total=4` bilan qo'shiladi.
Dalilsiz va bahosiz mavzu → `n = 0` (chaqiruvchi «baho yo'q» deb biladi).

- [ ] Testlar: (a) dalilsiz → prior, n=0; (b) 10/10 bugun → m > 0.8; (c) 20 kun oldingi 0/10 + bugun 10/10 → m > 0.7; (d) mock 1.5× og'irroq (bir xil hajmda mock pastroq bo'lsa m mock tomonga og'adi); (e) `priorFromProfile` reyting 5 → 0.8, weak → 0.65.
- [ ] FAIL → implement → PASS: `npm test -w @marra/shared -- mastery`
- [ ] Commit: `feat(shared): mavzular o'zlashtirish modeli`

### Task 3: Sur'at va yuklama (sof)

**Files:** Create `packages/shared/src/pace.ts`; Test `packages/shared/test/pace.test.ts`

**Interfaces — Produces:**
```ts
export interface PaceItem { date: string; status: 'todo'|'done'|'missed'; source?: string; deferredByUser?: boolean }
export function planDonePct(items: PaceItem[], from: string | null, today: string): number          // from..today-1; 0 element → 100
export function missedStreak(items: PaceItem[], studyDays: number[], today: string, from: string | null): number
export function paceStatus(i: { donePct: number; streak: number; predicted: number | null; target: number; scaleSpan: number }): 'ahead'|'on_track'|'behind'
export function nextLoadBoost(i: { current: number; streak: number; missedMinutes: number; remainingMinutes: number; onTrackDays: number }): number
export const PERDAY_CAP = 4; export const MINUTES_CAP = 120; export const BOOST_CAP = 1.5;
```
`missedStreak`: kechadan orqaga o'qish kunlari bo'yicha; kunda `done` bo'lsa to'xtaydi; vazifasi yo'q yoki hammasi surilgan o'qish kuni — o'tkazilgan; `from` dan oldin sanalmaydi.
`nextLoadBoost`: streak ≥ 3 → `min(1.5, max(current, 1 + missed/remaining))`; `onTrackDays` ≥ 7 → `max(1, current − 0.1)`; aks holda `current`.

- [ ] Testlar: done/missed foiz; dam olish kunlari streakni buzmaydi; surilgan kun o'tkazilgan; `from` chegarasi; `paceStatus` uch holat (shkala 10% chegarasi); boost 3-kunda oshadi, 1.5 dan oshmaydi, 7 on_track kundan keyin kamayadi.
- [ ] FAIL → implement → PASS → Commit: `feat(shared): reja sur'ati va yuklama`

### Task 4: Reja oynasi, sabablar, o'zgarishlar (sof)

**Files:** Modify `packages/shared/src/planner.ts`; Test `packages/shared/test/planner.test.ts`

**Interfaces — Produces:**
```ts
export type PlanReason = { code: 'weak'|'due'|'stretch'|'keep'|'mock'|'diag'|'eve'|'quota'; pct?: number }
PlanItemDraft += { reason?: PlanReason }
PlanInput += {
  windowDays?: number;                 // berilsa: faqat today..today+windowDays-1 qaytariladi, oynada yangi mock qo'yilmaydi
  loadBoost?: number;                  // daqiqa = min(minutesPerDay*loadBoost, 120)
  reserved?: { date: string; minutes: number }[];  // himoyalangan (done/carried/deferred/mock) elementlar daqiqasi
  dueReview?: { date: string; minutes: number } | null;  // xatolar daftari elementi (bugun)
  quotaTopics?: string[];              // bahosiz Writing/Speaking: haftasiga ≥1, reason 'quota'
}
export function planChanges(before: { topicId: string|null }[], after: { topicId: string|null }[], mastery: Record<string, { m: number }>): { code: 'less'|'more'|'harder'|'easier'; topicId: string; pct: number }[]  // ≤3, |Δ|>1
```
`perDay = min(4, max(1, floor(minutes/15)))` (chegara 3 → 4). Sabab: `weakness>0.5` → `weak`; `accuracy ≥ 0.75` va qiyinlik startdan yuqori → `stretch`; boshqa → `keep`; fixed elementlar → `mock`/`diag`/`eve`.
Kun daqiqasidan `reserved` ayiriladi; qolgani 15 dan kam bo'lsa — mashq qo'shilmaydi.

- [ ] Testlar: 60 daqiqa → kuniga 4 ta; boost 1.5 × 90 → 120 cap; `windowDays: 7` → 7 kundan tashqari element yo'q va oynada mock yo'q; `reserved` 45 daqiqa + 60 → 1 ta mashq; `quotaTopics` 7 kunda ≥1 marta; imtihonga 3 kun qolgan holat yiqilmaydi; `planChanges` faqat >1 farq, ko'pi bilan 3; eski testlar o'tadi.
- [ ] FAIL → implement → PASS → Commit: `feat(shared): reja oynasi, sabablar va o'zgarishlar jurnali`

### Task 5: Server — kechki qayta tuzish va GoalDay

**Files:** Create `apps/server/src/services/coachPlan.ts`; Modify `services/plans.ts`, `services/goals.ts`, `services/attempts.ts`, `services/reminders.ts` (`shiftAllMissed`); Test `apps/server/test/db/coachPlan.test.ts`

**Interfaces:**
- Consumes: Task 2–4.
- Produces:
```ts
export async function goalMastery(goalId: string, today?: string): Promise<{ mastery: Record<string, TopicMastery>; titles: Map<string,string> }>
export async function ensureProStart(goalId: string, today?: string): Promise<boolean>   // Pro bo'lsa proSince ni yozadi (+ regeneratePlan), bo'lmasa null qiladi; Pro'mi qaytaradi
export async function nightlyGoal(goalId: string, today?: string): Promise<GoalDay | null> // Pro'siz → null
export async function nightlyTick(now?: Date): Promise<number>                         // 00:30–05:00, bugungi GoalDay'i yo'q faol maqsadlar, 50 tadan
export async function adaptAfterPractice(attemptId: string): Promise<void>              // ≥85% qiyinroq, ≤40% osonroq (shu kun, shu mavzu, boshlanmagan)
```
- `regeneratePlan` Pro'siz maqsadda hech narsa yozmaydi; Pro'da `buildPlan({ windowDays: 7, loadBoost, reserved, dueReview, quotaTopics })`, faqat oynadagi `source='plan'`, `todo`, `attemptId: null` elementlarni almashtiradi; `reason` yoziladi.
- `applyShiftMissed`: Pro'siz maqsad — o'tkazib yuboriladi; nusxa `source: 'carried'`.
- `goals.ts` yaratishda va `attempts.ts` (mock/diagnostic) dagi `regeneratePlan` — `ensureProStart` orqali.
- `submitHooks` ga `adaptAfterPractice` (faqat `kind: 'practice'`).
- GoalDay: `mastery`, `predicted` (`predictScore`), `planDonePct`, `missedStreak`, `status`, `changes`, `minutesDone` (kechagi bajarilgan daqiqa); `loadBoost` yangilanadi.

- [ ] DB testlar: tekin maqsadda reja elementi yo'q va shift ishlamaydi; Pro ochilgach `ensureProStart` → `proSince = today`, elementlar bor; `nightlyGoal` GoalDay yozadi, ikkinchi chaqiruvda takrorlamaydi; `carried`/`deferred`/`done`/mock elementlar qoladi; 3 kun o'tkazilgan → `loadBoost > 1`; Pro tugagan maqsad → null, `proSince` null; `adaptAfterPractice` 90% → keyingi shu mavzu mashqi qiyinroq testga almashadi.
- [ ] FAIL → implement → PASS: `npm test -w @marra/server -- coachPlan` → Commit: `feat(server): kechki AI reja va kundalik yozuv`

### Task 6: Murabbiy matni

**Files:** Create `apps/server/src/services/coach.ts`; Test `apps/server/test/db/coach.test.ts`

**Interfaces — Produces:**
```ts
export interface CoachFacts { name: string; yesterday?: { topic: string; correct: number; total: number }; focus?: { topic: string; pct: number }; nextMock?: string; streak: number }
export function coachTemplate(f: CoachFacts): string                                   // 2–3 gap, o'zbekcha
export async function coachText(f: CoachFacts, client?: AiClient): Promise<{ text: string; source: 'ai'|'template' }>
export function sameNumbers(input: string, output: string): boolean                    // chiqishdagi barcha raqamlar kirishda bor
```
AI: `coach.ai` va `ai.enabled` va `ai.anthropicKey` bo'lsa, `askJson` (`{ text: string }` sxema, `maxTokens: 400`), `monthSpend` < budjet; xato yoki `sameNumbers` false → shablon. `nightlyGoal` natijani `GoalDay.coachText/Source` ga yozadi.

- [ ] Testlar: shablon fokus mavzuni va foizni o'z ichiga oladi; kalitsiz → `template`; soxta client to'g'ri raqamlar → `ai`; soxta client «52%» o'rniga «72%» → `template`.
- [ ] FAIL → implement → PASS → Commit: `feat(server): murabbiy matni (shablon + AI)`

### Task 7: Paywall darvozasi va teaser

**Files:** Create `apps/server/src/api/paywall.ts`, `apps/server/src/services/paywall.ts`; Modify `api/app.ts` (hook), `api/routes/goals.ts` (`GET /paywall/:goalId`); Test `apps/server/test/db/hardPaywall.test.ts`

**Interfaces — Produces:**
```ts
export const OPEN_ROUTES: ReadonlySet<string>   // `${METHOD} ${routeUrl}`
export async function requirePro(req: FastifyRequest): Promise<void>   // paywall.hard o'chiq → hech narsa; OPEN → o'tadi; aks holda hasAnyPro, yo'q → 402 pro_required
export async function paywallTeaser(userId: string, goalId: string): Promise<PaywallRes>  // shared/api.ts ga PaywallRes
PaywallRes = { examCode; daysLeft; target; teaser: { strong: string|null; gain: string[] }; firstWeek: { count: number; minutes: number }; diagnosticDone: boolean }
```
OPEN: `GET /me`, `PATCH /me`, `PUT /me/profile`, `POST /promo`, `GET /me/payments`, `GET /premium/plans`, `POST /premium/invoice|checkout|cancel|resume`, `GET /premium/orders/:id`, `POST /goals`, `PATCH|DELETE /goals/:id`, `GET /plan`, `GET /today`, `GET /exam-dates`, `GET /subjects`, `GET /tests`, `POST /tests/:id/start`, `GET /attempts/:id`, `PUT /attempts/:id/answers`, `POST /attempts/:id/section/next`, `POST /attempts/:id/submit`, `GET /referral`, `GET|POST /support`, `POST /support/:id/close`, `GET /centers`, `GET /center/me`, `POST /center/join|leave`, `GET /paywall/:goalId`.
`firstWeek` — `buildPlan` quruq chaqiruvi (bazaga yozmaydi). Ball va mavzu foizlari javobda yo'q.
Bot: `/test` va bot ichida savol yechish (`bot/quiz.ts`) — `paywall.hard` yoqilganda `hasAnyPro` talab qiladi (Pro'siz → to'lov havolasi); kunlik savol (`dq_`) tekin qoladi.

- [ ] Testlar: app route ro'yxatini (`app.printRoutes` yoki `onRoute` yig'indisi) aylanib — OPEN'dan tashqari har bir user route tekin foydalanuvchiga 402; Pro'ga 402 emas; `paywall.hard=false` → eski xatti-harakat; teaser javobida `score`/`pct` kalitlari yo'q, `strong`/`gain` diagnostikadan; tekin `practice` start → 402 yoki `practice_limit`.
- [ ] FAIL → implement → PASS → Commit: `feat(server): qattiq paywall va to'lov oynasi ma'lumoti`

### Task 8: Bugun va Darajangiz API

**Files:** Modify `services/plans.ts` (`todayView`, `toView`), `packages/shared/src/api.ts`; Create route `GET /goals/:id/progress` in `api/routes/goals.ts`; Test `apps/server/test/db/goals.test.ts` (kengaytirish)

**Interfaces — Produces:**
```ts
PlanItemView += { reason: PlanReason | null }
TodayGoal += { coach: { text: string } | null; pace: { donePct: number; status: 'ahead'|'on_track'|'behind'; missedStreak: number } | null }
ProgressRes = { topics: { topicId: string; title: string; pct: number | null; trend14: number | null }[]; week: { date: string; state: 'done'|'partial'|'missed'|'todo'|'mock'|'rest' }[]; changes: { date: string; code: string; topic: string; pct: number }[] }
```
`todayView` Pro maqsadda `ensureProStart` ni chaqiradi (to'lovdan keyin birinchi ochilishda reja darhol paydo bo'ladi). Coach/pace — bugungi `GoalDay`, bo'lmasa `coachTemplate` + jonli hisob.

- [ ] Testlar: Pro maqsad — `reason`, `coach`, `pace` bor; ikki maqsad, biri tekin — u `locked`, coach null; progress `pct: null` bahosiz writing mavzusi; tekin → progress 402.
- [ ] FAIL → implement → PASS → Commit: `feat(api): bugungi murabbiy, sur'at va daraja ekrani`

### Task 9: Bot nazorati

**Files:** Modify `services/reminders.ts`, `bot/texts.ts`, `bot/bot.ts` (callback'lar); Create `services/control.ts`; Test `apps/server/test/db/control.test.ts`

**Interfaces — Produces:**
```ts
export async function planMessageAllowed(userId: string, kind: 'morning'|'evening'|'control', today: string): Promise<boolean>   // Redis once + kuniga 3
export async function controlTick(now?: Date): Promise<void>    // reminderAt oynasida: streak 2 → nudge (callback ctl_short_<goalId>, ctl_later_<goalId>), 3 → escalate, ≥4 har 3 o'qish kunida
export async function eveningTick(now?: Date): Promise<void>    // 21:00–21:59, bugun done bor va streak<2
export async function shortenToday(goalId: string, today: string): Promise<void>  // ≤20 daq qoldiradi, qolganini ertangi o'qish kuniga source='deferred'
export async function postponeToday(goalId: string, today: string): Promise<void> // hammasi ertaga, source='deferred'
```
Ertalabki `sendDailyReminders` matniga murabbiy qatori qo'shiladi; mock kuni va arafa xabarlari ertalabki xabarga birlashadi (alohida `mockMorning` faqat ertalabki eslatma yuborilmagan foydalanuvchiga). Matn kalitlari: `ctl_nudge`, `ctl_escalate`, `ctl_repeat`, `evening_summary`, `btn_short`, `btn_later` (mockup 4 ohangida, emoji bilan).

- [ ] Testlar: streak 2 → bitta nudge, ikkinchi tick → yo'q; streak 3 → escalate, boost > 1; uchinchi reja xabaridan keyin to'rtinchisi rad; `shortenToday` 50 daq → 20 qoladi, qolgani ertaga `deferred`; `postponeToday` → kun o'tkazilgan hisoblanadi (Task 3 bilan); bildirishnoma o'chiq → yubormaydi.
- [ ] FAIL → implement → PASS → Commit: `feat(bot): kunlik nazorat — qisqa variant, ertaga, eskalatsiya`

### Task 10: Markaz — orqada qolganlar, eslatma, Telegram, hisobot

**Files:** Modify `services/centers.ts`, `api/routes/admin/centers.ts`, `bot/bot.ts` (`start=cadm_<token>`), `bot/texts.ts`; Test `apps/server/test/db/centers.test.ts` (kengaytirish)

**Interfaces — Produces:**
```ts
export async function centerBehind(centerId: string, today?: string): Promise<CenterBehindRes>   // shared/admin.ts
CenterBehindRes = { stats: { active: number; onTrack: number; behind: number; missed3: number }; rows: { memberId; name; group; exam; donePct; lastActive: string|null; missedStreak; predicted: string|null; target: string }[] }
export async function nudgeMember(centerId: string, memberId: string, adminEmail: string): Promise<void>  // kuniga 1, audit, nazorat o'rnini egallaydi
export async function centerTelegramLink(adminId: string): Promise<{ url: string; expiresAt: string }>  // Redis token 10 daq
export async function bindCenterAdmin(token: string, telegramId: bigint): Promise<boolean>
export async function centerDigestTick(now?: Date): Promise<number>  // 07:00–07:59, streak≥3, telegramId bor
```
Routes (role center, `own`): `GET /admin/center/behind`, `POST /admin/center/members/:id/nudge`, `POST /admin/me/telegram-link`.
Owner (`manage`): `GET /admin/centers/:id/behind` — xuddi shu javob.

- [ ] Testlar: faqat approved a'zolar; boshqa markaz a'zosi yo'q; nudge ikkinchi marta 429; token bilan bog'lash, eskirgan token rad; digest Telegram'siz → 0; streak 2 digestga kirmaydi.
- [ ] FAIL → implement → PASS → Commit: `feat(centers): orqada qolganlar, eslatma va Telegram hisobot`

### Task 11: Worker ishlari

**Files:** Modify `apps/server/src/worker/jobs.ts`; Test `apps/server/test/db/botJobs.test.ts` (ro'yxat)
- `nightly-plan` (5 daq, `nightlyTick`), `control` (1 daq, `controlTick`), `evening-summary` (5 daq, `eveningTick`), `center-digest` (5 daq, `centerDigestTick`).
- [ ] Test: `JOBS` ro'yxatida 4 nom bor → implement → PASS → Commit: `feat(worker): AI reja va nazorat ishlari`

### Task 12: Web — to'lov oynasi, Bugun, Darajangiz

**Files:** Create `apps/web/src/screens/Unlock.tsx`, `apps/web/src/screens/Progress.tsx`, `apps/web/src/screens/coach.css`; Modify `screens/Home.tsx`, `App.tsx` (marshrutlar `/unlock/:goalId`, `/progress/:goalId`, Pro'siz holatda pastki menyu yashirin), `components/ui.tsx` (402 → `/unlock/<goal>` agar maqsad bor), markazga qo'shilish formasi (rozilik qatori).
- Mockup 1–3 tuzilishi: Unlock — xira joy to'ldiruvchi ball (o'zgarmas «1•••»), teaser, qulfli hafta, narxlar (`/premium/plans`), to'lov usullari, «O'quv markazim orqali kirish».
- Home: «Murabbiy» kartasi (accent fonda), 3 raqam, vazifa sabab chiplari (`weak` → «Zaif mavzu: N%», `stretch` → «Kuchli: qiyinlik oshdi», `due` → «Takrorlash vaqti», `quota` → «Haftalik mashq»), «Nega aynan shu?» → Progress.
- Progress: mavzular foizi (≥70 accent, 50–70 ink, <50 `--bad`; `null` → «Baho yo'q»), hafta kalendari, o'zgarishlar.
- [ ] `npm run typecheck -w @marra/web` va `npm run build -w @marra/web` → preview'da 390 px va 1280 px'da tekshirish (tekin foydalanuvchi: faqat Unlock/daraja testi; dev Pro foydalanuvchi: Bugun va Progress).
- [ ] Commit: `feat(web): to'lov oynasi, murabbiy kartasi va daraja ekrani`

### Task 13: Admin — Orqada qolganlar sahifasi

**Files:** Create `apps/admin/src/pages/center/Behind.tsx`; Modify `apps/admin/src/App.tsx` (`center/behind`), markaz menyusi, `pages/center/CenterHome.tsx` (Telegram ulash kartasi).
- Mockup 5: 4 raqam, filtrlar (hammasi, 3+ kun, guruh), jadval (o'ralgan `overflow-x: auto`), «Eslatma yuborish» (bajarilgach «Yuborildi»), Telegram ulash.
- [ ] `npm run typecheck -w @marra/admin`, build, preview'da tekshirish → Commit: `feat(admin): markaz uchun orqada qolganlar`

### Task 14: Yakuniy tekshiruv

- [ ] `npm run typecheck`, `npm test` (barcha workspace'lar) — hammasi yashil.
- [ ] Fresh-context kod sharhi (butun branch).
- [ ] Deploy — faqat egasining roziligi bilan (odatiy tartib, `backup-marra-pre-<sha>.dump`, `marra-*:prev`).
