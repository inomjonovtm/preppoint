/**
 * Smart mashq — moslashuvchan qisqa sessiya (faqat shu imtihon Pro'si bilan).
 *
 * Tayyor uzun mashq testi o'rniga savollar bazadan o'quvchiga qarab bittalab tanlanadi:
 *  - mavzu: rejadagi mavzu yoki (erkin sessiyada) o'zlashtirishi eng past 3 ta mavzu;
 *  - qiyinlik: o'zlashtirishdan boshlanadi va har javobdan keyin ko'tariladi / tushadi (`@marra/shared` → adaptive);
 *  - yangilik: hali ko'rilmagan savollar birinchi; muddati kelgan xatolar (daftar) sessiyaga aralashtiriladi;
 *  - javob darhol tekshiriladi (to'g'ri javob + izoh), xato savollar oxirida yana bir marta so'raladi.
 * Natija mavzular o'zlashtirishiga dalil bo'ladi (goalMastery), rejadagi vazifa bajarildi deb belgilanadi, xatolar
 * daftarga tushadi. Savol havzasi: nashr qilingan mashq testlari + AI yozgan qo'shimcha savollar (aiBank).
 */
import {
  DRILL_DEFAULT,
  DRILL_RETRY_MAX,
  addDaysStr,
  dailyXpGoal,
  drillFinishXp,
  drillMinutes,
  drillSize,
  drillTopicTotals,
  drillXp,
  focusTopics,
  gradeAnswer,
  isExamCode,
  levelBand,
  nextLevel,
  pickDrillQuestion,
  startLevel,
  tashkentDayStartOf,
  tashkentToday,
  type DrillAnswerReq,
  type DrillAnswerRes,
  type DrillCandidate,
  type DrillHomeRes,
  type DrillItem,
  type DrillQuestion,
  type DrillResult,
  type DrillStartReq,
  type DrillView,
  type ExamCode,
  type QuestionType,
  type TopicMastery,
} from '@marra/shared';
import { Prisma, type Drill, type Goal } from '@prisma/client';
import { prisma } from '../db';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { log } from '../lib/log';
import { mediaUrl, questionPublic, transcriptHidden } from './attempts';
import { track } from './events';
import { PRODUCTIVE_SKILLS, goalMastery } from './goalMastery';
import { DRILL_AUTO_TYPES, DRILL_MIN_TOPIC_QUESTIONS, aiBankWhere, drillTestWhere, drillTopicCounts, isAiBank } from './drillPool';
import { testScope } from './plans';
import { MASTERED_BOX, REVIEW_INTERVALS, isAnswered, scheduleReview } from './review';
import { hasExamPro } from './subscription';

const POOL_MAX = 240;
/** Erkin sessiya shu vaqt ichida davom ettiriladi; eskisi tashlab ketilgan hisoblanadi. */
const RESUME_MS = 12 * 3600_000;

export { DRILL_AUTO_TYPES, DRILL_MIN_TOPIC_QUESTIONS, aiBankWhere, drillTestWhere, drillTopicCounts, isAiBank };

/** Saqlanadigan boshlang'ich holat. `pool`: [savol, mavzu indeksi, qiyinlik, birlik indeksi (-1 — yo'q), yangilik, tartib]. */
interface DrillMeta {
  title: string;
  levelFrom: number;
  before: Record<string, number | null>;
  weights: Record<string, number>;
  topics: string[];
  units: string[];
  pool: [string, number, number, number, 0 | 1 | 2, number][];
  /** Muddati kelgan daftar savollari (sessiyaga aralashtiriladi). */
  reviews: string[];
}

const metaOf = (d: Pick<Drill, 'meta'>): DrillMeta => {
  const m = (d.meta ?? {}) as Partial<DrillMeta>;
  return { title: m.title ?? 'Smart mashq', levelFrom: m.levelFrom ?? 1.5, before: m.before ?? {}, weights: m.weights ?? {}, topics: m.topics ?? [], units: m.units ?? [], pool: m.pool ?? [], reviews: m.reviews ?? [] };
};
const itemsOf = (d: Pick<Drill, 'items'>): DrillItem[] => (Array.isArray(d.items) ? (d.items as unknown as DrillItem[]) : []);
const candidatesOf = (m: DrillMeta): DrillCandidate[] => m.pool.map(([id, t, difficulty, u, seen, sort]) => ({ id, topicId: m.topics[t] ?? '', difficulty, unit: u >= 0 ? m.units[u] ?? null : null, seen, sort }));
const pctOf = (t?: TopicMastery | null): number | null => (t && t.n > 0 ? Math.round(t.m * 100) : null);
const band = (d: number): 1 | 2 | 3 => (d <= 1 ? 1 : d >= 3 ? 3 : 2);
const answered = (items: DrillItem[]) => items.filter((i) => i.correct !== undefined);
/** Sessiya hajmiga kiradigan javoblar (qayta urinishlar kirmaydi). */
const counted = (items: DrillItem[]) => answered(items).filter((i) => i.kind !== 'retry');
function runOf(items: DrillItem[]): number {
  let n = 0;
  const done = answered(items);
  for (let i = done.length - 1; i >= 0 && done[i].correct; i--) n++;
  return n;
}

async function proGoal(userId: string, goalId: string): Promise<Goal> {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId, active: true } });
  if (!goal) throw notFound('Maqsad topilmadi');
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, premiumUntil: true, proUntil: true } });
  if (!(await hasExamPro(user, goal.examCode))) throw new HttpError(402, 'pro_required', 'Pro kerak', { exam: goal.examCode });
  return goal;
}

/** O'quvchi oldin ko'rgan savollar: savol → oxirgi javob to'g'rimi (smart mashqlar va mashq testlaridan). */
async function seenMap(goal: Goal, correctOf: Map<string, { type: string; correct: unknown }>): Promise<Map<string, boolean>> {
  const [drills, attempts] = await Promise.all([
    prisma.drill.findMany({ where: { userId: goal.userId, examCode: goal.examCode }, orderBy: { startedAt: 'asc' }, take: 200, select: { items: true } }),
    prisma.attempt.findMany({ where: { userId: goal.userId, status: 'submitted', kind: 'practice', test: testScope(goal) }, orderBy: { submittedAt: 'asc' }, take: 200, select: { answers: true } }),
  ]);
  const seen = new Map<string, boolean>();
  for (const a of attempts)
    for (const [qid, given] of Object.entries((a.answers ?? {}) as Record<string, unknown>)) {
      const q = correctOf.get(qid);
      if (q && isAnswered(given)) seen.set(qid, gradeAnswer(q.type as QuestionType, q.correct, given));
    }
  for (const d of drills) for (const it of itemsOf(d)) if (it.correct !== undefined && correctOf.has(it.q)) seen.set(it.q, it.correct);
  return seen;
}

/** Mavzular bo'yicha savollar havzasi (ko'rilmaganlar birinchi; ko'pi bilan POOL_MAX). */
async function buildPool(goal: Goal, topicIds: string[]): Promise<Pick<DrillMeta, 'topics' | 'units' | 'pool'>> {
  const rows = await prisma.question.findMany({
    where: { topicId: { in: topicIds }, type: { in: DRILL_AUTO_TYPES }, section: { test: drillTestWhere(goal) } },
    select: { id: true, topicId: true, difficulty: true, sort: true, type: true, correct: true, sectionId: true, section: { select: { passageId: true, audioMediaId: true } } },
    orderBy: [{ sectionId: 'asc' }, { sort: 'asc' }],
  });
  const seen = await seenMap(goal, new Map(rows.map((r) => [r.id, { type: r.type, correct: r.correct }])));
  const seenOf = (id: string): 0 | 1 | 2 => (!seen.has(id) ? 0 : seen.get(id) ? 2 : 1);
  // ko'p bo'lsa: ko'rilmagan → xato qilingan → to'g'ri yechilgan tartibida kesiladi (birlik savollari birga qoladi)
  const sorted = rows.map((r) => ({ r, s: seenOf(r.id) })).sort((a, b) => a.s - b.s);
  const kept = sorted.slice(0, POOL_MAX);
  const units: string[] = [];
  const unitIdx = (r: (typeof rows)[number]) => {
    if (!r.section.passageId && !r.section.audioMediaId) return -1;
    let i = units.indexOf(r.sectionId);
    if (i < 0) i = units.push(r.sectionId) - 1;
    return i;
  };
  return { topics: topicIds, units, pool: kept.map(({ r, s }) => [r.id, topicIds.indexOf(r.topicId!), band(r.difficulty), unitIdx(r), s, r.sort]) };
}

/** Muddati kelgan daftar savollari (shu imtihon, avtomatik tekshiriladigan turlar). */
async function dueReviews(goal: Goal, today: string, take: number, exclude: Set<string>): Promise<string[]> {
  if (take <= 0) return [];
  const cards = await prisma.reviewCard.findMany({
    where: { userId: goal.userId, examCode: goal.examCode, box: { lt: MASTERED_BOX }, dueOn: { lte: today }, question: { type: { in: DRILL_AUTO_TYPES }, section: { test: drillTestWhere(goal) } } },
    orderBy: [{ dueOn: 'asc' }, { createdAt: 'asc' }],
    take: take + exclude.size,
    select: { questionId: true },
  });
  return cards.map((c) => c.questionId).filter((id) => !exclude.has(id)).slice(0, take);
}

async function serve(qid: string, kind: DrillItem['kind'], n: number): Promise<{ view: DrillQuestion; item: DrillItem } | null> {
  const q = await prisma.question.findUnique({ where: { id: qid }, include: { topic: { select: { title: true } }, section: { include: { passage: true, test: { select: { meta: true } } } } } });
  if (!q || !DRILL_AUTO_TYPES.includes(q.type as QuestionType)) return null;
  const unit = q.section.passageId || q.section.audioMediaId ? q.sectionId : null;
  return {
    item: { q: q.id, topicId: q.topicId, d: band(q.difficulty), kind, unit },
    view: {
      question: questionPublic(q, n),
      topicId: q.topicId,
      topicTitle: q.topic?.title ?? null,
      difficulty: band(q.difficulty),
      kind,
      ai: isAiBank(q.section.test),
      passage: q.section.passage && !transcriptHidden(q.section) ? { title: q.section.passage.title, body: q.section.passage.body } : null,
      audioUrl: mediaUrl(q.section.audioMediaId),
    },
  };
}

/**
 * Keyingi savol: sessiya hajmi to'lmagan bo'lsa — daftar savoli (har 4-o'rinda) yoki havzadan moslashuvchan tanlov;
 * to'lgan bo'lsa — xato qilingan mustaqil savollar yana bir marta (ko'pi bilan DRILL_RETRY_MAX). Yo'q — null (yakun).
 */
async function pickNext(meta: DrillMeta, items: DrillItem[], level: number, size: number, rnd?: () => number): Promise<{ view: DrillQuestion; item: DrillItem } | null> {
  const used = new Set(items.map((i) => i.q));
  const done = counted(items);
  const n = answered(items).length + 1;
  // o'chirilgan savolga duch kelsa — keyingisiga o'tiladi (cheklangan urinish)
  for (let guard = 0; guard < 8; guard++) {
    if (done.length < size) {
      const reviews = meta.reviews.filter((id) => !used.has(id));
      const cands = candidatesOf(meta);
      const lastItem = items[items.length - 1];
      let unitRun = 0;
      if (lastItem?.unit) for (let i = items.length - 1; i >= 0 && items[i].unit === lastItem.unit; i--) unitRun++;
      const fresh = pickDrillQuestion({ candidates: cands, used, level, weights: meta.weights, last: lastItem?.topicId ? { topicId: lastItem.topicId, unit: lastItem.unit ?? null, unitRun } : null, rnd });
      const midUnit = !!lastItem?.unit && !!fresh && fresh.unit === lastItem.unit;
      const reviewTurn = reviews.length > 0 && !midUnit && (done.length % 4 === 2 || !fresh);
      const pick = reviewTurn ? { id: reviews[0], kind: 'review' as const } : fresh ? { id: fresh.id, kind: 'new' as const } : null;
      if (pick) {
        used.add(pick.id);
        const s = await serve(pick.id, pick.kind, n);
        if (s) return s;
        continue;
      }
    }
    const retried = new Set(items.filter((i) => i.kind === 'retry').map((i) => i.q));
    if (retried.size >= DRILL_RETRY_MAX) return null;
    const wrong = items.find((i) => i.kind === 'new' && i.correct === false && !i.unit && !retried.has(i.q));
    if (!wrong) return null;
    const s = await serve(wrong.q, 'retry', n);
    if (s) return s;
    // savol yo'qolgan — qayta urinilgan deb belgilab, davom etiladi
    items = [...items, { ...wrong, kind: 'retry', correct: undefined }];
  }
  return null;
}

async function xpToday(userId: string, today: string): Promise<number> {
  const r = await prisma.drill.aggregate({ _sum: { xp: true }, where: { userId, startedAt: { gte: tashkentDayStartOf(today) } } });
  return r._sum.xp ?? 0;
}

async function viewOf(d: Drill): Promise<DrillView> {
  const meta = metaOf(d);
  const items = itemsOf(d);
  const done = answered(items);
  const pending = d.status === 'active' && d.currentId ? items[items.length - 1] : null;
  const current = pending && pending.q === d.currentId ? (await serve(pending.q, pending.kind, done.length + 1))?.view ?? null : null;
  return {
    id: d.id,
    goalId: d.goalId,
    examCode: (isExamCode(d.examCode) ? d.examCode : 'milliy') as ExamCode,
    status: d.status === 'active' && current ? 'active' : 'done',
    title: meta.title,
    size: Math.max(d.size, counted(items).length),
    answered: done.length,
    correct: done.filter((i) => i.correct).length,
    run: runOf(items),
    level: d.level,
    xp: d.xp,
    current,
    result: (d.result as unknown as DrillResult | null) ?? null,
  };
}

export async function startDrill(userId: string, req: DrillStartReq, opts: { today?: string; rnd?: () => number } = {}): Promise<DrillView> {
  const today = opts.today ?? tashkentToday();
  // rejadagi vazifa o'z maqsadini biladi — klient goalId yubormasa ham bo'ladi
  let goalId = req.goalId;
  if (!goalId && req.planItemId) goalId = (await prisma.planItem.findFirst({ where: { id: req.planItemId, goal: { userId } }, select: { goalId: true } }))?.goalId;
  if (!goalId) throw notFound('Maqsad topilmadi');
  const goal = await proGoal(userId, goalId);
  const { mastery, topics } = await goalMastery(goal, today);
  const topicTitle = new Map(topics.map((t) => [t.id, t.title]));

  let topicIds: string[];
  let weights: Record<string, number> = {};
  let size = DRILL_DEFAULT;
  let planItemId: string | null = null;
  let title: string;

  if (req.planItemId) {
    const item = await prisma.planItem.findFirst({ where: { id: req.planItemId, goalId: goal.id } });
    if (!item || item.kind !== 'practice' || !item.topicId) throw notFound('Vazifa topilmadi');
    const active = await prisma.drill.findFirst({ where: { userId, planItemId: item.id, status: 'active' }, orderBy: { startedAt: 'desc' } });
    if (active) {
      const v = await viewOf(active);
      if (v.status === 'active') return v;
    }
    if (item.status === 'done') {
      // bajarilgan vazifa qayta ochilsa — o'sha sessiyaning natijasi ko'rsatiladi
      const last = await prisma.drill.findFirst({ where: { userId, planItemId: item.id, status: 'done' }, orderBy: { finishedAt: 'desc' } });
      if (last) return viewOf(last);
      throw badRequest('Bu vazifa bajarilgan');
    }
    topicIds = [item.topicId];
    size = drillSize(item.minutes);
    planItemId = item.id;
    title = topicTitle.get(item.topicId) ?? 'Mashq';
  } else if (req.topicId) {
    if (!topicTitle.has(req.topicId)) throw notFound('Mavzu topilmadi');
    topicIds = [req.topicId];
    title = topicTitle.get(req.topicId)!;
  } else {
    const counts = await drillTopicCounts(goal);
    const available = topics.filter((t) => !(t.skill && PRODUCTIVE_SKILLS.has(t.skill)) && (counts.get(t.id) ?? 0) >= DRILL_MIN_TOPIC_QUESTIONS).map((t) => t.id);
    const focus = focusTopics(mastery, available, 3);
    topicIds = focus.map((f) => f.topicId);
    weights = Object.fromEntries(focus.map((f) => [f.topicId, f.weight]));
    title = 'Zaif joylar';
  }
  if (!topicIds.length) throw new HttpError(409, 'no_questions', "Bu yo'nalishda smart mashq uchun savollar hali yetarli emas");

  // erkin sessiya: yaqinda boshlangan shu mavzulardagisi davom ettiriladi, boshqalari yopiladi
  if (!planItemId) {
    const open = await prisma.drill.findMany({ where: { userId, goalId: goal.id, status: 'active', planItemId: null }, orderBy: { startedAt: 'desc' } });
    const key = [...topicIds].sort().join(',');
    const same = open.find((d) => [...d.topicIds].sort().join(',') === key && Date.now() - d.startedAt.getTime() < RESUME_MS);
    const stale = open.filter((d) => d.id !== same?.id).map((d) => d.id);
    if (stale.length) await prisma.drill.updateMany({ where: { id: { in: stale } }, data: { status: 'abandoned', currentId: null, finishedAt: new Date() } });
    if (same) {
      const v = await viewOf(same);
      if (v.status === 'active') return v;
      await prisma.drill.update({ where: { id: same.id }, data: { status: 'abandoned', currentId: null, finishedAt: new Date() } });
    }
  }

  const pool = await buildPool(goal, topicIds);
  const reviews = await dueReviews(goal, today, Math.floor(size / 4), new Set());
  if (pool.pool.length + reviews.length < 3) throw new HttpError(409, 'no_questions', "Bu mavzuda smart mashq uchun savollar hali yetarli emas");
  size = Math.min(size, pool.pool.length + reviews.length);

  const levels = topicIds.map((id) => startLevel(mastery[id]));
  const level = Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 100) / 100;
  const meta: DrillMeta = { title, levelFrom: level, before: Object.fromEntries(topicIds.map((id) => [id, pctOf(mastery[id])])), weights, ...pool, reviews };

  const first = await pickNext(meta, [], level, size, opts.rnd);
  if (!first) throw new HttpError(409, 'no_questions', "Bu mavzuda smart mashq uchun savollar hali yetarli emas");
  const drill = await prisma.drill.create({
    data: { userId, goalId: goal.id, examCode: goal.examCode, planItemId, topicIds, size, level, currentId: first.item.q, items: [first.item] as unknown as Prisma.InputJsonValue, meta: meta as unknown as Prisma.InputJsonValue },
  });
  track(userId, 'drill_started', { exam: goal.examCode, plan: !!planItemId, topics: topicIds.length, size });
  return { ...(await viewOf(drill)), current: first.view };
}

export async function getDrill(userId: string, id: string): Promise<DrillView> {
  const d = await prisma.drill.findFirst({ where: { id, userId } });
  if (!d) throw notFound('Mashq topilmadi');
  // oxirgi javobdan keyin yakun yozilmay qolgan bo'lsa (uzilish) — shu yerda yakunlanadi
  if (d.status === 'active' && !d.currentId) {
    await finish(d.id, tashkentToday());
    return viewOf(await prisma.drill.findUniqueOrThrow({ where: { id } }));
  }
  return viewOf(d);
}

const clipGiven = (v: unknown): unknown => (typeof v === 'string' ? v.slice(0, 500) : JSON.stringify(v ?? null).length > 2000 ? null : v);

/** Xato javob — daftarga (0-quti, ertaga); daftardagi savol — jadval bo'yicha quti almashadi. */
async function touchReviewCard(userId: string, examCode: string, questionId: string, kind: DrillItem['kind'], correct: boolean, today: string): Promise<boolean> {
  const card = await prisma.reviewCard.findUnique({ where: { userId_questionId: { userId, questionId } } });
  if (kind === 'review' && card) {
    if (card.box >= MASTERED_BOX || card.dueOn > today) return false;
    const s = scheduleReview(card.box, correct, today);
    await prisma.reviewCard.updateMany({
      where: { id: card.id, box: card.box, dueOn: card.dueOn },
      data: { box: s.box, dueOn: s.dueOn ?? addDaysStr(today, REVIEW_INTERVALS[REVIEW_INTERVALS.length - 1]), reviews: { increment: 1 }, lastAt: new Date(), ...(correct ? {} : { lapses: { increment: 1 } }) },
    });
    return !correct;
  }
  if (correct || kind === 'retry') return false;
  const dueOn = addDaysStr(today, REVIEW_INTERVALS[0]);
  await prisma.reviewCard.upsert({
    where: { userId_questionId: { userId, questionId } },
    create: { userId, questionId, examCode: isExamCode(examCode) ? examCode : 'milliy', box: 0, dueOn },
    update: { box: 0, dueOn, lapses: { increment: 1 } },
  });
  return true;
}

async function buildResult(d: Drill, goal: Goal, items: DrillItem[], today: string, planDone: boolean): Promise<DrillResult> {
  const meta = metaOf(d);
  const done = answered(items);
  const main = done.filter((i) => i.kind !== 'retry');
  const totals = drillTopicTotals(items);
  const [{ mastery, topics }, today_] = await Promise.all([goalMastery(goal, today), xpToday(d.userId, today)]);
  const title = new Map(topics.map((t) => [t.id, t.title]));
  return {
    correct: main.filter((i) => i.correct).length,
    total: main.length,
    xp: d.xp,
    minutes: Math.max(1, Math.round((Date.now() - d.startedAt.getTime()) / 60_000)),
    levelFrom: meta.levelFrom,
    levelTo: d.level,
    topics: totals.map((t) => ({ ...t, title: title.get(t.topicId) ?? 'Mavzu', before: meta.before[t.topicId] ?? null, after: pctOf(mastery[t.topicId]) })).sort((a, b) => b.total - a.total),
    mistakes: main.filter((i) => i.correct === false).length,
    planDone,
    xpToday: today_,
    xpGoal: dailyXpGoal(goal.minutesPerDay),
  };
}

type FinishHook = (drill: Drill, goal: Goal, items: DrillItem[]) => unknown;
const finishHooks: FinishHook[] = [];
/** Sessiya yakunlangach (natija yozilgandan keyin) chaqiriladi — AI savollar bazasini to'ldirish va h.k. */
export function onDrillFinished(h: FinishHook): void {
  finishHooks.push(h);
}

/** Yakun: natija, XP bonusi, rejadagi vazifa. `early` — o'quvchi o'zi to'xtatdi. */
async function finish(drillId: string, today: string, early = false): Promise<DrillResult | null> {
  const d0 = await prisma.drill.findUniqueOrThrow({ where: { id: drillId } });
  if (d0.status === 'done') return (d0.result as unknown as DrillResult | null) ?? null;
  const items = answered(itemsOf(d0));
  const main = counted(items);
  // juda erta to'xtatilgan sessiya natijasiz yopiladi (javoblar baribir o'zlashtirishga kiradi)
  if (early && main.length < 3) {
    await prisma.drill.update({ where: { id: drillId }, data: { status: 'abandoned', currentId: null, finishedAt: new Date(), items: items as unknown as Prisma.InputJsonValue } });
    return null;
  }
  const bonus = early ? 0 : drillFinishXp(main.filter((i) => i.correct).length, main.length);
  const claimed = await prisma.drill.updateMany({ where: { id: drillId, status: 'active' }, data: { status: 'done', currentId: null, finishedAt: new Date(), xp: { increment: bonus }, items: items as unknown as Prisma.InputJsonValue } });
  if (!claimed.count) return ((await prisma.drill.findUnique({ where: { id: drillId } }))?.result as unknown as DrillResult | null) ?? null;
  if (bonus) await prisma.user.update({ where: { id: d0.userId }, data: { xp: { increment: bonus } } });

  let planDone = false;
  if (d0.planItemId && main.length >= Math.ceil(d0.size * 0.6)) {
    const r = await prisma.planItem.updateMany({ where: { id: d0.planItemId, status: { in: ['todo', 'missed'] } }, data: { status: 'done' } });
    planDone = r.count > 0;
  }
  const d = await prisma.drill.findUniqueOrThrow({ where: { id: drillId } });
  const goal = await prisma.goal.findUniqueOrThrow({ where: { id: d.goalId } });
  const result = await buildResult(d, goal, items, today, planDone);
  await prisma.drill.update({ where: { id: drillId }, data: { result: result as unknown as Prisma.InputJsonValue } });
  track(d.userId, 'drill_done', { exam: d.examCode, correct: result.correct, total: result.total, xp: result.xp, levelTo: d.level, plan: !!d.planItemId, early });
  for (const h of finishHooks) Promise.resolve().then(() => h(d, goal, items)).catch((err) => log.warn({ err, drillId }, 'drill finish hook failed'));
  return result;
}

export async function answerDrill(userId: string, drillId: string, req: DrillAnswerReq, opts: { today?: string; rnd?: () => number } = {}): Promise<DrillAnswerRes> {
  const today = opts.today ?? tashkentToday();
  const d = await prisma.drill.findFirst({ where: { id: drillId, userId } });
  if (!d) throw notFound('Mashq topilmadi');
  if (d.status !== 'active' || !d.currentId) throw new HttpError(409, 'drill_closed', 'Bu mashq yakunlangan');
  if (d.currentId !== req.questionId) throw new HttpError(409, 'drill_stale', 'Savol yangilandi — sahifani yangilang');
  const q = await prisma.question.findUnique({ where: { id: req.questionId }, select: { id: true, type: true, correct: true, explanation: true } });
  const items = itemsOf(d);
  const cur = items[items.length - 1];
  if (!q || !cur || cur.q !== q.id || cur.correct !== undefined) throw new HttpError(409, 'drill_stale', 'Savol yangilandi — sahifani yangilang');

  const correct = isAnswered(req.answer) && gradeAnswer(q.type as QuestionType, q.correct, req.answer);
  cur.given = clipGiven(req.answer);
  cur.correct = correct;
  cur.at = new Date().toISOString();
  if (typeof req.ms === 'number' && Number.isFinite(req.ms)) cur.ms = Math.min(3_600_000, Math.max(0, Math.round(req.ms)));
  const run = runOf(items);
  const level = cur.kind === 'new' ? nextLevel(d.level, correct, run) : d.level;
  const gained = cur.kind === 'retry' ? (correct ? 5 : 0) : drillXp(cur.d, correct, run);

  const meta = metaOf(d);
  const next = await pickNext(meta, items, level, d.size, opts.rnd);
  const nextItems = next ? [...items, next.item] : items;
  // shartli yangilash: ikki marta bosilgan «Tekshirish» faqat bir marta hisoblanadi
  const upd = await prisma.drill.updateMany({
    where: { id: d.id, status: 'active', currentId: q.id },
    data: { items: nextItems as unknown as Prisma.InputJsonValue, level, xp: { increment: gained }, currentId: next?.item.q ?? null },
  });
  if (!upd.count) throw new HttpError(409, 'drill_stale', 'Savol yangilandi — sahifani yangilang');

  await Promise.all([
    touchReviewCard(userId, d.examCode, q.id, cur.kind, correct, today).catch((err) => (log.warn({ err, drillId }, 'drill review card failed'), false)),
    gained ? prisma.user.update({ where: { id: userId }, data: { xp: { increment: gained } } }) : null,
    // faollik (ketma-ketlik uchun) — kutib yoziladi, /stats darhol ko'rsin
    prisma.event.create({ data: { userId, name: 'drill_answer', props: { correct, d: cur.d, kind: cur.kind } } }).catch((err) => log.warn({ err }, 'drill event failed')),
  ]);

  const result = next ? null : await finish(d.id, today);
  const done = answered(nextItems);
  return {
    correct,
    right: q.correct as unknown,
    explanation: q.explanation,
    xp: gained,
    level,
    levelMove: Math.sign(levelBand(level) - levelBand(d.level)) as -1 | 0 | 1,
    run,
    answered: done.length,
    size: Math.max(d.size, counted(nextItems).length) + nextItems.filter((i) => i.kind === 'retry').length,
    next: next?.view ?? null,
    result,
  };
}

/** O'quvchi sessiyani o'zi tugatdi: 3+ javob bo'lsa natija bilan, aks holda shunchaki yopiladi (`result: null`). */
export async function finishDrill(userId: string, drillId: string, today = tashkentToday()): Promise<DrillView> {
  const d = await prisma.drill.findFirst({ where: { id: drillId, userId } });
  if (!d) throw notFound('Mashq topilmadi');
  if (d.status === 'active') await finish(d.id, today, true);
  return viewOf(await prisma.drill.findUniqueOrThrow({ where: { id: drillId } }));
}

export async function drillHome(userId: string, goalId: string, today = tashkentToday()): Promise<DrillHomeRes> {
  const goal = await proGoal(userId, goalId);
  const [{ mastery, topics }, counts, active, todays, user] = await Promise.all([
    goalMastery(goal, today),
    drillTopicCounts(goal),
    prisma.drill.findFirst({ where: { userId, goalId, status: 'active', currentId: { not: null }, startedAt: { gte: new Date(Date.now() - RESUME_MS) } }, orderBy: { startedAt: 'desc' }, select: { id: true } }),
    prisma.drill.findMany({ where: { userId, startedAt: { gte: tashkentDayStartOf(today) } }, select: { xp: true, items: true } }),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { xp: true } }),
  ]);
  const available = topics.filter((t) => !(t.skill && PRODUCTIVE_SKILLS.has(t.skill)) && (counts.get(t.id) ?? 0) >= DRILL_MIN_TOPIC_QUESTIONS).map((t) => t.id);
  const title = new Map(topics.map((t) => [t.id, t.title]));
  const focus = focusTopics(mastery, available, 3);
  const done = todays.flatMap((d) => counted(itemsOf(d)));
  return {
    focus: focus.map((f) => ({ topicId: f.topicId, title: title.get(f.topicId) ?? 'Mavzu', pct: pctOf(mastery[f.topicId]) })),
    size: DRILL_DEFAULT,
    minutes: drillMinutes(DRILL_DEFAULT),
    activeId: active?.id ?? null,
    xpToday: todays.reduce((s, d) => s + d.xp, 0),
    xpGoal: dailyXpGoal(goal.minutesPerDay),
    xpTotal: user.xp,
    today: { answered: done.length, correct: done.filter((i) => i.correct).length },
    available: available.length > 0,
  };
}
