import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { closeExpiredAttempts, computeResult, loadTest, submitAttempt } from '../../src/services/attempts';
import { GRACE_MS } from '../../src/services/examFlow';
import { api, makeTest, makeUser, resetDb, subjectId } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
});

type Q = { type?: string; options?: unknown; correct?: unknown; scored?: boolean; prompt?: string };
type Sec = { title: string; stage?: number | null; variant?: string | null; minutes?: number | null; breakAfter?: number; skill?: string | null; scoreKey?: string | null; audioPlays?: number; passage?: { title: string; body: string }; transcriptHidden?: boolean; questions: Q[] };

/** Test yaratish: savollar standart — single, variantlar A–D, to'g'ri javob "a". */
async function createTest(exam: string, subject: string, o: { format: string; kind?: string; variant?: string | null; meta?: object; minutes?: number; sections: Sec[] }) {
  const sid = await subjectId(exam, subject);
  return prisma.test.create({
    data: {
      subjectId: sid,
      kind: o.kind ?? 'mock',
      title: `${exam} ${o.format}`,
      minutes: o.minutes ?? 60,
      status: 'published',
      format: o.format,
      variant: o.variant ?? null,
      meta: (o.meta ?? {}) as Prisma.InputJsonValue,
      sections: {
        create: o.sections.map((s, si) => ({
          title: s.title,
          sort: si,
          stage: s.stage ?? null,
          variant: s.variant ?? null,
          minutes: s.minutes ?? null,
          breakAfter: s.breakAfter ?? 0,
          skill: s.skill ?? null,
          scoreKey: s.scoreKey ?? null,
          audioPlays: s.audioPlays ?? 1,
          transcriptHidden: s.transcriptHidden ?? false,
          ...(s.passage ? { passage: { create: s.passage } } : {}),
          questions: {
            create: s.questions.map((q, qi) => ({ sort: qi, type: q.type ?? 'single', prompt: q.prompt ?? `${s.title} savol ${qi + 1}`, options: (q.options ?? ['A', 'B', 'C', 'D']) as Prisma.InputJsonValue, correct: (q.correct ?? 'a') as Prisma.InputJsonValue, scored: q.scored ?? true })),
          },
        })),
      },
    },
    include: { sections: { orderBy: { sort: 'asc' }, include: { questions: { orderBy: { sort: 'asc' } } } } },
  });
}
const qs = (n: number, pretest = 0): Q[] => Array.from({ length: n }, (_, i) => ({ scored: i < n - pretest }));

/** SAT: RW M1 (27, 2 pretest) → RW M2 easy | hard (+10 daqiqa tanaffus) → Math M1 (22) → Math M2 easy | hard. */
const satSections = (): Sec[] => [
  { title: 'Reading and Writing — Module 1', stage: 1, scoreKey: 'rw', minutes: 32, questions: qs(27, 2) },
  { title: 'Reading and Writing — Module 2', stage: 2, variant: 'easy', scoreKey: 'rw', minutes: 32, breakAfter: 10, questions: qs(27, 2) },
  { title: 'Reading and Writing — Module 2', stage: 2, variant: 'hard', scoreKey: 'rw', minutes: 32, breakAfter: 10, questions: qs(27, 2) },
  { title: 'Math — Module 1', stage: 3, scoreKey: 'math', minutes: 35, questions: qs(22, 2) },
  { title: 'Math — Module 2', stage: 4, variant: 'easy', scoreKey: 'math', minutes: 35, questions: qs(22, 2) },
  { title: 'Math — Module 2', stage: 4, variant: 'hard', scoreKey: 'math', minutes: 35, questions: qs(22, 2) },
];
const makeSat = () => createTest('sat', 'math', { format: 'sat_adaptive', minutes: 134, sections: satSections() });

/** Joriy bo'lim savollaridan birinchi `k` tasiga to'g'ri javob (pretestlar — oxirida, ularga ham to'g'ri berilsa hisoblanmaydi). */
function answersFor(view: { sections: { questions: { id: string }[] }[] }, k: number) {
  return Object.fromEntries(view.sections.flatMap((s) => s.questions).map((q, i) => [q.id, i < k ? 'a' : 'b']));
}

async function start(testId: string, pro = true) {
  const u = await makeUser({ pro });
  const r = await api(app, 'POST', `/api/tests/${testId}/start`, u.auth, {});
  expect(r.status).toBe(200);
  return { ...u, view: r.body };
}
const next = (id: string, auth: Record<string, string>, body: object = {}) => api(app, 'POST', `/api/attempts/${id}/section/next`, auth, body);
const progressOf = async (id: string) => (await prisma.attempt.findUniqueOrThrow({ where: { id } })).progress as any;

describe('SAT adaptiv oqim', () => {
  it("boshlanganda faqat RW 1-modul savollari; keyingi modullar faqat metama'lumot bilan", async () => {
    const t = await makeSat();
    const { view } = await start(t.id);
    expect(view.format).toBe('sat_adaptive');
    expect(view.sections.map((s: any) => s.id)).toEqual([t.sections[0].id]);
    expect(view.sections[0].questions).toHaveLength(27);
    expect(view.flow).toMatchObject({ phase: 'section', step: 0, stepCount: 4 });
    expect(view.flow.steps.map((s: any) => [s.title, s.state, s.questionCount, s.minutes])).toEqual([
      ['Reading and Writing — Module 1', 'current', 27, 32],
      ['Reading and Writing — Module 2', 'locked', 27, 32],
      ['Math — Module 1', 'locked', 22, 35],
      ['Math — Module 2', 'locked', 22, 35],
    ]);
    const raw = JSON.stringify(view);
    for (const s of t.sections.slice(1)) for (const q of s.questions) expect(raw).not.toContain(q.id);
    expect(raw).not.toMatch(/"scored"|"variant"|easy|hard|"correct"/);
    expect(new Date(view.flow.sectionDeadline).getTime() - Date.now()).toBeGreaterThan(31 * 60_000);
    // umumiy yuqori chegara: modullar + tanaffus + imtiyoz
    expect(new Date(view.deadlineAt).getTime() - Date.now()).toBeGreaterThan(143 * 60_000);
  });

  it('RW: 17 to\'g\'ri → easy, 18 → hard (pretestlar hisoblanmaydi)', async () => {
    const t = await makeSat();
    for (const [k, route] of [[17, 'easy'], [18, 'hard']] as const) {
      const { auth, view } = await start(t.id);
      const ans = answersFor(view, k);
      // pretest (oxirgi 2 savol) ham to'g'ri — baribir hisoblanmaydi
      const ids = view.sections[0].questions.map((q: any) => q.id);
      ans[ids[25]] = 'a';
      ans[ids[26]] = 'a';
      const r = await next(view.id, auth, { step: 0, answers: ans });
      expect(r.status).toBe(200);
      const variantId = t.sections.find((s) => s.variant === route)!.id;
      expect(r.body.sections.map((s: any) => s.id)).toEqual([variantId]);
      expect(r.body.flow.steps[0].state).toBe('done');
      expect((await progressOf(view.id)).route).toEqual({ rw: route });
      // n raqamlari davom etadi
      expect(r.body.sections[0].questions[0].n).toBe(28);
      await api(app, 'POST', `/api/attempts/${view.id}/submit`, auth, {});
    }
  });

  it("yopilgan va hali ochilmagan bo'limga javob saqlanmaydi (409)", async () => {
    const t = await makeSat();
    const { auth, view } = await start(t.id);
    const m1q = view.sections[0].questions[0].id;
    const future = t.sections[3].questions[0].id;
    expect((await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [future]: 'a' } })).body.error).toBe('section_closed');
    expect((await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [m1q]: 'a' } })).status).toBe(200);
    await next(view.id, auth, { step: 0 });
    const closed = await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [m1q]: 'b' } });
    expect(closed.status).toBe(409);
    expect(closed.body.error).toBe('section_closed');
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: view.id } });
    expect((a.answers as Record<string, unknown>)[m1q]).toBe('a');
  });

  it("tanaffus: savollar berilmaydi, saqlash 409 on_break, section/next tanaffusni o'tkazadi", async () => {
    const t = await makeSat();
    const { auth, view } = await start(t.id);
    await next(view.id, auth, { step: 0 });
    const r = await next(view.id, auth, { step: 1 });
    expect(r.body.flow).toMatchObject({ phase: 'break', step: 2 });
    expect(r.body.sections).toEqual([]);
    expect(new Date(r.body.flow.breakUntil).getTime() - Date.now()).toBeGreaterThan(9 * 60_000);
    const mathQ = t.sections[3].questions[0].id;
    expect((await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [mathQ]: 'a' } })).body.error).toBe('on_break');
    const g = await api(app, 'GET', `/api/attempts/${view.id}`, auth);
    expect(g.body.flow.phase).toBe('break');
    const skip = await next(view.id, auth, { step: 2 });
    expect(skip.body.flow).toMatchObject({ phase: 'section', step: 2, breakUntil: null });
    expect(skip.body.sections.map((s: any) => s.id)).toEqual([t.sections[3].id]);
    expect(new Date(skip.body.flow.sectionDeadline).getTime() - Date.now()).toBeGreaterThan(34 * 60_000);
  });

  it("muddat + imtiyoz o'tgach o'qishda avtomatik keyingi modul; ishchi ham o'tkazadi", async () => {
    const t = await makeSat();
    const { auth, view } = await start(t.id);
    const m1q = view.sections[0].questions[0].id;
    await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [m1q]: 'a' } });
    const p = await progressOf(view.id);
    await prisma.attempt.update({ where: { id: view.id }, data: { progress: { ...p, sectionDeadline: new Date(Date.now() - GRACE_MS - 5_000).toISOString() } } });
    const g = await api(app, 'GET', `/api/attempts/${view.id}`, auth);
    expect(g.body.flow.step).toBe(1);
    expect(g.body.sections[0].id).toBe(t.sections.find((s) => s.variant === 'easy')!.id);
    expect((await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [m1q]: 'b' } })).body.error).toBe('section_closed');
    // ishchi: RW 2-modul muddati ham o'tdi — tanaffusga
    const p2 = await progressOf(view.id);
    await prisma.attempt.update({ where: { id: view.id }, data: { progress: { ...p2, sectionDeadline: new Date(Date.now() - GRACE_MS - 5_000).toISOString() } } });
    await closeExpiredAttempts();
    const p3 = await progressOf(view.id);
    expect(p3.current).toBe(2);
    expect(p3.done).toHaveLength(2);
  });

  it("parallel section/next (ikki marta bosish) — bosqich bir marta yopiladi; takroriy `step` — o'zgarishsiz", async () => {
    const t = await makeSat();
    const { auth, view } = await start(t.id);
    const rs = await Promise.all(Array.from({ length: 5 }, () => next(view.id, auth, { step: 0 })));
    expect(rs.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(rs.map((r) => r.body.flow.step)).toEqual([1, 1, 1, 1, 1]);
    const p = await progressOf(view.id);
    expect(p.current).toBe(1);
    expect(p.rev).toBe(1);
    // `step`siz parallel so'rovlar ham holatni buzmaydi (CAS): bir vaqtda — bitta yopish; ketma-ket kelsa ikkinchisi
    // RW 2-modul yopilgach boshlangan tanaffusni o'tkazadi — har holda joriy bosqich Math 1-modul
    const [x, y] = await Promise.all([next(view.id, auth), next(view.id, auth)]);
    expect([x.status, y.status]).toEqual([200, 200]);
    const p2 = await progressOf(view.id);
    expect(p2.current).toBe(2);
    expect(p2.done).toHaveLength(2);
    expect([2, 3]).toContain(p2.rev);
    const again = await next(view.id, auth, { step: 0 });
    expect(again.body.flow.step).toBe(p2.current);
    expect((await progressOf(view.id)).rev).toBe(p2.rev);
  });

  it("oxirgi modul — natija: yo'lga qarab taxminiy ball, faqat tanlangan variant savollari", async () => {
    const t = await makeSat();
    const { auth, view } = await start(t.id);
    let r = await next(view.id, auth, { step: 0, answers: answersFor(view, 25) });
    r = await next(view.id, auth, { step: 1, answers: answersFor(r.body, 25) });
    r = await next(view.id, auth, { step: 2 });
    r = await next(view.id, auth, { step: 2, answers: answersFor(r.body, 10) });
    r = await next(view.id, auth, { step: 3, answers: answersFor(r.body, 10) });
    expect(r.body.status).toBe('submitted');
    expect(r.body.format).toBe('sat_adaptive');
    const rw = r.body.score.sections.find((s: any) => s.key === 'rw');
    const math = r.body.score.sections.find((s: any) => s.key === 'math');
    expect(rw).toMatchObject({ route: 'hard', value: 800 });
    expect(math.route).toBe('easy');
    expect(math.value).toBeLessThan(600);
    expect(r.body.score.estimated).toBe(true);
    expect(r.body.score.total).toBe(rw.value + math.value);
    expect(r.body.questions).toHaveLength(98);
    const ids = new Set(r.body.questions.map((q: any) => q.sectionId));
    expect(ids.has(t.sections.find((s) => s.variant === 'hard' && s.scoreKey === 'rw')!.id)).toBe(true);
    expect(ids.has(t.sections.find((s) => s.variant === 'easy' && s.scoreKey === 'rw')!.id)).toBe(false);
    expect(r.body.questions.map((q: any) => q.n)).toEqual(Array.from({ length: 98 }, (_, i) => i + 1));
    // yakunlangandan keyin section/next — natija (idempotent)
    expect((await next(view.id, auth)).body.status).toBe('submitted');
  });
});

describe('standard testlar avvalgidek', () => {
  it("format standard: hamma bo'limlar, flow null; section/next — 400 not_sequential", async () => {
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', n: 3, scoreKey: 'math' });
    const { auth, view } = await start(t.id, false);
    expect(view).toMatchObject({ format: 'standard', flow: null });
    expect(view.sections[0]).toMatchObject({ audioPlays: 1, stage: null, skill: null });
    expect(view.sections[0].questions).toHaveLength(3);
    const r = await next(view.id, auth);
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('not_sequential');
  });
});

const LISTENING_SCRIPT = 'NARRATOR: You will hear two friends.\nA: Shall we meet at the zebra crossing?\nB: Yes, at quarter past nine.';

describe('Listening transkripti yashirin', () => {
  it("skill = listening bo'limi matni urinishda ham, natijada ham berilmaydi", async () => {
    const t = await createTest('cefr', 'ingliz-tili', {
      format: 'sequential',
      sections: [
        { title: 'Listening Part 1', stage: 1, skill: 'listening', minutes: 45, audioPlays: 2, passage: { title: 'Script', body: LISTENING_SCRIPT }, questions: qs(2) },
        { title: 'Reading Part 1', stage: 2, skill: 'reading', minutes: 60, passage: { title: 'Text', body: 'Reading body visible' }, questions: qs(2) },
      ],
    });
    const { auth, view } = await start(t.id);
    expect(view.sections[0]).toMatchObject({ passage: null, audioPlays: 2, skill: 'listening' });
    expect(JSON.stringify(view)).not.toContain('zebra crossing');
    const r = await next(view.id, auth, { step: 0 });
    expect(r.body.sections[0].passage).toEqual({ title: 'Text', body: 'Reading body visible' });
    const res = await api(app, 'POST', `/api/attempts/${view.id}/submit`, auth, {});
    expect(JSON.stringify(res.body)).not.toContain('zebra crossing');
  });
  it('standard testda transcriptHidden bayrog\'i ham yashiradi', async () => {
    const t = await createTest('ielts', 'listening', { format: 'standard', kind: 'practice', sections: [{ title: 'Section 1', scoreKey: 'listening', transcriptHidden: true, passage: { title: 'S', body: LISTENING_SCRIPT }, questions: qs(1) }] });
    const { view } = await start(t.id);
    expect(view.sections[0].passage).toBeNull();
  });
});

describe('natija: CEFR, IELTS, Milliy', () => {
  it("CEFR: L/R 0–75, Writing/Speaking AI'siz «baholanmadi», umumiy — mavjudlari o'rtachasi va daraja", async () => {
    const t = await createTest('cefr', 'ingliz-tili', {
      format: 'sequential',
      sections: [
        { title: 'L', stage: 1, skill: 'listening', minutes: 45, questions: qs(35) },
        { title: 'R', stage: 2, skill: 'reading', minutes: 60, questions: qs(35) },
        { title: 'W', stage: 3, skill: 'writing', minutes: 60, questions: [{ type: 'writing', options: { task: '1.1' }, correct: null }] },
        { title: 'S', stage: 4, skill: 'speaking', minutes: 15, questions: [{ type: 'speaking', options: { part: '1.1', prepSec: 0, speakSec: 30 }, correct: null }] },
      ],
    });
    const full = (await loadTest(t.id))!;
    const ans = Object.fromEntries([...full.sections[0].questions.slice(0, 28), ...full.sections[1].questions.slice(0, 18)].map((q) => [q.id, 'a']));
    const r = computeResult(full, ans, {}, {});
    expect(r.score.sections.map((s) => [s.key, s.value, s.display, s.level])).toEqual([
      ['listening', 65, '65', 'C1'],
      ['reading', 51, '51', 'B2'],
      ['writing', null, 'baholanmadi', null],
      ['speaking', null, 'baholanmadi', null],
    ]);
    expect(r.score).toMatchObject({ total: 58, estimated: true, level: 'B2', levelLabel: 'B2' });
    const ai = computeResult(full, ans, {}, { aiSkills: { writing: { score: 40, raw: 6, max: 16 }, speaking: { score: 30 } } });
    expect(ai.score).toMatchObject({ total: 47, estimated: false, level: 'B1' });
    const low = computeResult(full, {}, {}, { aiSkills: { writing: { score: 20 }, speaking: { score: 20 } } });
    expect(low.score).toMatchObject({ total: 10, level: 'A2', levelLabel: 'B1 dan past' });
  });

  it("IELTS Reading: General Training va Academic jadvallari (35/40 → 7 va 8)", async () => {
    for (const [variant, band] of [['general', 7], ['academic', 8]] as const) {
      const t = await createTest('ielts', 'reading', { format: 'sequential', variant, sections: [{ title: 'R', stage: 1, skill: 'reading', minutes: 60, questions: qs(40) }] });
      const full = (await loadTest(t.id))!;
      const r = computeResult(full, Object.fromEntries(full.sections[0].questions.slice(0, 35).map((q) => [q.id, 'a'])));
      expect(r.score.sections[0]).toMatchObject({ key: 'reading', value: band });
    }
  });

  it("Milliy: vaznli foiz → 0–75 taxminiy ball va daraja (3/4 → 56.3, B)", async () => {
    const t = await makeTest({ exam: 'milliy', subject: 'matematika', kind: 'mock', n: 4 });
    const { auth, view } = await start(t.id);
    const q = view.sections[0].questions;
    await api(app, 'PUT', `/api/attempts/${view.id}/answers`, auth, { answers: { [q[0].id]: 'a', [q[1].id]: 'a', [q[2].id]: 'a', [q[3].id]: 'b' } });
    const r = await api(app, 'POST', `/api/attempts/${view.id}/submit`, auth, {});
    expect(r.body.score).toMatchObject({ total: 56.3, display: '56.3', estimated: true, note: 'taxminiy' });
    expect(r.body.grade).toBe('B');
  });
});

describe('CEFR maqsadi va onboarding', () => {
  it("CEFR maqsadi daraja bilan (B2 → 51); Milliy «Ingliz tili» — 400 subject_hidden, /subjects da hidden", async () => {
    const u = await makeUser();
    const body = { examDate: '2027-06-01', minutesPerDay: 40, studyDays: [1, 3, 5], reminderAt: '19:00', baseline: { type: 'beginner' } };
    const c = await api(app, 'POST', '/api/goals', u.auth, { ...body, examCode: 'cefr', target: 'B2' });
    expect(c.status).toBe(200);
    expect(c.body.goals[0]).toMatchObject({ examCode: 'cefr', target: 51, subjectSlug: 'ingliz-tili', subjectTitle: 'CEFR Multilevel' });
    expect((await api(app, 'POST', '/api/goals', u.auth, { ...body, examCode: 'cefr', target: 64.5 })).status).toBe(400);
    const h = await api(app, 'POST', '/api/goals', u.auth, { ...body, examCode: 'milliy', subjectSlugs: ['ingliz-tili'], target: 70 });
    expect(h.status).toBe(400);
    expect(h.body).toMatchObject({ error: 'subject_hidden', details: { steerTo: 'cefr' } });
    const subs = await api(app, 'GET', '/api/subjects?exam=milliy', u.auth);
    expect(subs.body.find((s: any) => s.slug === 'ingliz-tili')).toMatchObject({ hidden: true, steerTo: 'cefr' });
    expect(subs.body.find((s: any) => s.slug === 'matematika')).toMatchObject({ hidden: false, steerTo: null });
    expect((await api(app, 'GET', '/api/subjects?exam=cefr', u.auth)).body.map((s: any) => s.slug)).toEqual(['ingliz-tili']);
  });
});

describe('ketma-ket test: oxirgi bosqich muddati o\'tsa urinish yakunlanadi', () => {
  it("javob bor — submitted; javobsiz — abandoned", async () => {
    const t = await createTest('cefr', 'ingliz-tili', { format: 'sequential', sections: [{ title: 'R', stage: 1, skill: 'reading', minutes: 60, questions: qs(2) }] });
    const a = await start(t.id);
    const b = await start(t.id);
    await api(app, 'PUT', `/api/attempts/${a.view.id}/answers`, a.auth, { answers: { [a.view.sections[0].questions[0].id]: 'a' } });
    for (const id of [a.view.id, b.view.id]) {
      const p = await progressOf(id);
      await prisma.attempt.update({ where: { id }, data: { progress: { ...p, sectionDeadline: new Date(Date.now() - GRACE_MS - 1000).toISOString() } } });
    }
    expect(await closeExpiredAttempts()).toEqual({ abandoned: 1, submitted: 1 });
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: a.view.id } })).status).toBe('submitted');
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: b.view.id } })).status).toBe('abandoned');
  });
  it('submit bosqich o\'rtasida ham ishlaydi', async () => {
    const t = await makeSat();
    const { user, view } = await start(t.id);
    const r = await submitAttempt(view.id, user.id);
    // RW 1-modul + Math 1-modul (marshrutlanmagan 2-modullar natijaga kirmaydi)
    expect(r.questions).toHaveLength(27 + 22);
  });
});
