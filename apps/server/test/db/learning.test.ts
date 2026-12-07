import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { addDaysStr, isoWeekday, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { signInitData } from '../../src/auth/initData';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { submitAttempt } from '../../src/services/attempts';
import { answerReview, nextReview, reviewSummary } from '../../src/services/review';
import { attachReferrer, maybeRewardReferral, referralInfo } from '../../src/services/referral';
import { tutorExplain } from '../../src/services/tutor';
import { generateQuestions } from '../../src/services/aiGenerate';
import { toGoalSummary } from '../../src/services/goalSummary';
import { api, makeTest, makeUser, resetDb, softPaywall, subjectId } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  // funksiyalarning o'zi sinovda (tekin oqim bilan) — yumshoq paywall rejimi
  await softPaywall();
  await prisma.$executeRawUnsafe('TRUNCATE tutor_cache, vocab_progress, vocab_words, vocab_decks, question_reports, review_cards RESTART IDENTITY CASCADE');
  await prisma.adminUser.deleteMany();
  await prisma.auditLog.deleteMany();
  await loadSettings(true);
});

const today = () => tashkentToday();

type T = Awaited<ReturnType<typeof makeTest>>;
async function solve(userId: string, test: T, answers: Record<string, unknown>) {
  const a = await prisma.attempt.create({ data: { userId, testId: test.id, kind: test.kind, deadlineAt: new Date(Date.now() + 3600_000), answers: answers as object } });
  await submitAttempt(a.id, userId);
  return a;
}
const qs = (t: T) => t.sections[0].questions.sort((a, b) => a.sort - b.sort);

async function admin(role: 'owner' | 'content' | 'support' = 'owner') {
  const a = await prisma.adminUser.create({ data: { email: `${role}-${Math.random()}@marra.test`, name: role, role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { id: a.id, auth: { authorization: `Bearer ${signAdminToken(a.id, role)}` } };
}

/** Claude soxta mijozi: navbatdagi matnlarni qaytaradi. */
function fakeClient(texts: string[]) {
  const create = vi.fn(async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: texts.shift() ?? '' }], usage: { input_tokens: 1000, output_tokens: 500 }, model: 'claude-opus-5-5' }));
  return { client: { beta: { messages: { create } } } as never, create };
}

// ─────────────────────────── Xatolar daftari ───────────────────────────

describe('xatolar daftari', () => {
  it("faqat xato javoblar daftarga tushadi (javobsiz va to'g'ri — yo'q), takroriy xato lapses+1", async () => {
    const { user } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 3 });
    const [q1, q2] = qs(t);
    await solve(user.id, t, { [q1.id]: 'a', [q2.id]: 'b' });
    const cards = await prisma.reviewCard.findMany({ where: { userId: user.id } });
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ questionId: q2.id, box: 0, lapses: 0, examCode: 'sat', dueOn: addDaysStr(today(), 1) });

    await prisma.reviewCard.update({ where: { id: cards[0].id }, data: { box: 3 } });
    await solve(user.id, t, { [q2.id]: 'c' });
    const again = await prisma.reviewCard.findUniqueOrThrow({ where: { id: cards[0].id } });
    expect(again).toMatchObject({ box: 0, lapses: 1, dueOn: addDaysStr(today(), 1) });
  });

  it("navbat: faqat muddati kelganlar, javob va izohsiz; imtihon bo'yicha filtr; xulosa", async () => {
    const { user } = await makeUser();
    const sat = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 2 });
    const milliy = await makeTest({ exam: 'ielts', subject: 'reading', kind: 'practice', n: 1 });
    await solve(user.id, sat, { [qs(sat)[0].id]: 'b', [qs(sat)[1].id]: 'b' });
    await solve(user.id, milliy, { [qs(milliy)[0].id]: 'c' });
    expect((await nextReview(user.id)).items).toHaveLength(0); // ertaga
    await prisma.reviewCard.updateMany({ where: { userId: user.id }, data: { dueOn: today() } });

    const all = await nextReview(user.id);
    expect(all.due).toBe(3);
    expect(all.items).toHaveLength(3);
    expect(JSON.stringify(all)).not.toMatch(/"correct"|"explanation"|Izoh/);
    expect(all.items[0].question.prompt).toMatch(/Savol/);
    expect(all.items[0].subjectTitle).toBeTruthy();

    const onlySat = await nextReview(user.id, { exam: 'sat', limit: 1 });
    expect(onlySat.items).toHaveLength(1);
    expect(onlySat.due).toBe(2);
    expect(onlySat.items[0].examCode).toBe('sat');

    const s = await reviewSummary(user.id);
    expect(s).toMatchObject({ due: 3, total: 3, mastered: 0 });
    expect(s.byExam.find((x) => x.examCode === 'sat')?.due).toBe(2);
  });

  it("qutilar: to'g'ri — yuqoriga (3, 7, 14, 30 kun), xato — 0-quti, 5-quti — o'zlashtirilgan", async () => {
    const { user } = await makeUser({ pro: true });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    await solve(user.id, t, { [qs(t)[0].id]: 'b' });
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: user.id } });
    const due = () => prisma.reviewCard.update({ where: { id: card.id }, data: { dueOn: today() } });

    await due();
    let r = await answerReview(user.id, card.id, 'a');
    expect(r).toMatchObject({ correct: true, box: 1, nextDue: addDaysStr(today(), 3), mastered: false });
    // muddati kelmagan kartani qayta yuborish jadvalni o'zgartirmaydi (ikki marta bosish)
    r = await answerReview(user.id, card.id, 'a');
    expect(r.box).toBe(1);

    await due();
    r = await answerReview(user.id, card.id, 'b');
    expect(r).toMatchObject({ correct: false, box: 0, nextDue: addDaysStr(today(), 1) });
    expect((await prisma.reviewCard.findUniqueOrThrow({ where: { id: card.id } })).lapses).toBe(1);

    for (const [box, days] of [[1, 3], [2, 7], [3, 14], [4, 30]] as const) {
      await due();
      r = await answerReview(user.id, card.id, 'a');
      expect(r).toMatchObject({ box, nextDue: addDaysStr(today(), days), mastered: false });
    }
    await due();
    r = await answerReview(user.id, card.id, 'a');
    expect(r).toMatchObject({ box: 5, mastered: true, nextDue: null });
    expect((await reviewSummary(user.id)).mastered).toBe(1);
    expect((await nextReview(user.id)).due).toBe(0);
    const fresh = await prisma.reviewCard.findUniqueOrThrow({ where: { id: card.id } });
    expect(fresh.reviews).toBe(7);
    expect(fresh.lastAt).toBeTruthy();
  });

  it("tekin foydalanuvchi: to'g'ri javob va izoh yopiq (proLocked); Pro — ochiq", async () => {
    const free = await makeUser();
    const pro = await makeUser({ pro: true });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = qs(t)[0];
    await solve(free.user.id, t, { [q.id]: 'b' });
    await solve(pro.user.id, t, { [q.id]: 'b' });
    await prisma.reviewCard.updateMany({ data: { dueOn: today() } });
    const fc = await prisma.reviewCard.findFirstOrThrow({ where: { userId: free.user.id } });
    const pc = await prisma.reviewCard.findFirstOrThrow({ where: { userId: pro.user.id } });

    const f = await api(app, 'POST', `/api/review/${fc.id}/answer`, free.auth, { answer: 'c' });
    expect(f.status).toBe(200);
    expect(f.body).toMatchObject({ correct: false, right: null, explanation: null, proLocked: true });
    const p = await api(app, 'POST', `/api/review/${pc.id}/answer`, pro.auth, { answer: 'c' });
    expect(p.body).toMatchObject({ correct: false, right: 'a', explanation: 'Izoh 1', proLocked: false });
  });

  it("boshqa foydalanuvchining kartasi — 404; yo'llar ishlaydi", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    await solve(a.user.id, t, { [qs(t)[0].id]: 'b' });
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: a.user.id } });
    await prisma.reviewCard.update({ where: { id: card.id }, data: { dueOn: today() } });
    expect((await api(app, 'POST', `/api/review/${card.id}/answer`, b.auth, { answer: 'a' })).status).toBe(404);
    expect((await prisma.reviewCard.findUniqueOrThrow({ where: { id: card.id } })).box).toBe(0);

    const sum = await api(app, 'GET', '/api/review/summary', a.auth);
    expect(sum.body).toMatchObject({ due: 1, total: 1 });
    expect((await api(app, 'GET', '/api/review/summary', b.auth)).body).toMatchObject({ due: 0, total: 0 });
    const next = await api(app, 'GET', '/api/review/next?exam=sat&limit=50', a.auth);
    expect(next.status).toBe(400);
    const ok = await api(app, 'GET', '/api/review/next?exam=sat', a.auth);
    expect(ok.body.items).toHaveLength(1);
  });
});

// ─────────────────────────── Taklif ───────────────────────────

describe('taklif (referral)', () => {
  async function goal(auth: Record<string, string>) {
    return api(app, 'POST', '/api/goals', auth, { examCode: 'sat', target: 1400, examDate: addDaysStr(today(), 90), minutesPerDay: 40, studyDays: [1, 3, 5], reminderAt: '19:00', baseline: { type: 'unknown' } });
  }
  const bonus = (userId: string) => prisma.subscription.count({ where: { userId, source: 'referral' } });

  it("havola: kod bir marta yaratiladi, 7 belgi, base32", async () => {
    await updateSettings({ 'bot.username': 'marra_test_bot' });
    const { user } = await makeUser();
    const a = await referralInfo(user.id);
    expect(a.code).toMatch(/^[A-Z2-7]{7}$/);
    expect(a.link).toBe(`https://t.me/marra_test_bot?start=ref_${a.code}`);
    expect((await referralInfo(user.id)).code).toBe(a.code);
    expect(a).toMatchObject({ invited: 0, rewarded: 0, rewardDays: 3, enabled: true });
  });

  it("faqat yangi foydalanuvchi bog'lanadi; o'zini, eski va maqsadi borini — yo'q", async () => {
    const inviter = await makeUser();
    const { code } = await referralInfo(inviter.user.id);
    expect(await attachReferrer(inviter.user.id, code)).toBe(false);

    const old = await makeUser();
    await prisma.user.update({ where: { id: old.user.id }, data: { createdAt: new Date(Date.now() - 2 * 86400_000) } });
    expect(await attachReferrer(old.user.id, code)).toBe(false);

    const withGoal = await makeUser();
    expect((await goal(withGoal.auth)).status).toBe(200);
    expect(await attachReferrer(withGoal.user.id, code)).toBe(false);

    const fresh = await makeUser();
    expect(await attachReferrer(fresh.user.id, 'NOPE234')).toBe(false);
    expect(await attachReferrer(fresh.user.id, `ref_${code.toLowerCase()}`)).toBe(true);
    expect(await attachReferrer(fresh.user.id, code)).toBe(false); // allaqachon bog'langan
    expect((await prisma.user.findUniqueOrThrow({ where: { id: fresh.user.id } })).referredById).toBe(inviter.user.id);
  });

  it('mukofot: birinchi maqsadda ikkalasiga bir marta', async () => {
    const inviter = await makeUser();
    const { code } = await referralInfo(inviter.user.id);
    const fresh = await makeUser();
    expect(await attachReferrer(fresh.user.id, code)).toBe(true);
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: inviter.user.id } })).proUntil;
    expect(before).toBeNull();

    expect((await goal(fresh.auth)).status).toBe(200);
    expect(await bonus(fresh.user.id)).toBe(1);
    expect(await bonus(inviter.user.id)).toBe(1);
    const inv = await prisma.user.findUniqueOrThrow({ where: { id: inviter.user.id } });
    expect(inv.proUntil!.getTime()).toBeGreaterThan(Date.now() + 2.9 * 86400_000);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: fresh.user.id } })).referralRewardedAt).toBeTruthy();

    await goal(fresh.auth);
    await maybeRewardReferral(fresh.user.id);
    await Promise.all([maybeRewardReferral(fresh.user.id), maybeRewardReferral(fresh.user.id)]);
    expect(await bonus(fresh.user.id)).toBe(1);
    expect(await bonus(inviter.user.id)).toBe(1);

    const info = await api(app, 'GET', '/api/referral', inviter.auth);
    expect(info.body).toMatchObject({ code, invited: 1, rewarded: 1 });
  });

  it("o'chirilgan bo'lsa mukofot yo'q", async () => {
    await updateSettings({ 'referral.enabled': false });
    const inviter = await makeUser();
    const { code } = await referralInfo(inviter.user.id);
    const fresh = await makeUser();
    await attachReferrer(fresh.user.id, code);
    await goal(fresh.auth);
    expect(await bonus(inviter.user.id)).toBe(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: fresh.user.id } })).referralRewardedAt).toBeNull();
  });

  it("Mini App: birinchi kirishda startParam ref_<kod> bog'laydi", async () => {
    const token = '123456:' + 'A'.repeat(35);
    await updateSettings({ 'bot.token': token });
    const inviter = await makeUser();
    const { code } = await referralInfo(inviter.user.id);
    const initData = signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 990001, first_name: 'Ali' }), start_param: `ref_${code}` }, token);
    const r = await api(app, 'POST', '/api/auth/telegram', {}, { initData });
    expect(r.status).toBe(200);
    expect(r.body.isNew).toBe(true);
    const u = await prisma.user.findUniqueOrThrow({ where: { telegramId: 990001n } });
    expect(u.referredById).toBe(inviter.user.id);
  });
});

// ─────────────────────────── Shikoyat ───────────────────────────

describe('savol shikoyati', () => {
  it('bir foydalanuvchi — bitta yozuv (yangilanadi); nashr qilinmagan yoki yo\'q savol — 404', async () => {
    const { user, auth } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = qs(t)[0];
    expect((await api(app, 'POST', `/api/questions/${q.id}/report`, auth, { reason: 'typo', text: 'harf' })).status).toBe(200);
    await prisma.questionReport.updateMany({ data: { status: 'resolved' } });
    expect((await api(app, 'POST', `/api/questions/${q.id}/report`, auth, { reason: 'wrong_answer', text: 'javob b' })).status).toBe(200);
    const rows = await prisma.questionReport.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ reason: 'wrong_answer', text: 'javob b', status: 'open' });

    expect((await api(app, 'POST', `/api/questions/${q.id}/report`, auth, { reason: 'bad' })).status).toBe(400);
    expect((await api(app, 'POST', '/api/questions/nope/report', auth, { reason: 'typo' })).status).toBe(404);
    await prisma.test.update({ where: { id: t.id }, data: { status: 'draft' } });
    expect((await api(app, 'POST', `/api/questions/${q.id}/report`, auth, { reason: 'typo' })).status).toBe(404);
  });

  it('admin: ro\'yxat, holatni o\'zgartirish (audit), ruxsat', async () => {
    const u1 = await makeUser();
    const u2 = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 2 });
    const [q1, q2] = qs(t);
    await api(app, 'POST', `/api/questions/${q1.id}/report`, u1.auth, { reason: 'typo' });
    await api(app, 'POST', `/api/questions/${q1.id}/report`, u2.auth, { reason: 'unclear', text: 'tushunarsiz' });
    await api(app, 'POST', `/api/questions/${q2.id}/report`, u1.auth, { reason: 'other' });
    const { auth } = await admin('content');
    const list = await api(app, 'GET', '/api/admin/reports?status=open', auth);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(3);
    const row = list.body.items.find((r: { questionId: string; reason: string }) => r.questionId === q1.id && r.reason === 'unclear');
    expect(row).toMatchObject({ testId: t.id, testTitle: t.title, openForQuestion: 2, text: 'tushunarsiz', prompt: 'Savol 1' });

    expect((await api(app, 'PATCH', `/api/admin/reports/${row.id}`, auth, { status: 'resolved' })).status).toBe(200);
    expect((await api(app, 'GET', '/api/admin/reports?status=open', auth)).body.total).toBe(2);
    expect((await api(app, 'GET', '/api/admin/reports?status=resolved', auth)).body.items[0].status).toBe('resolved');
    expect(await prisma.auditLog.count({ where: { entity: 'question_report', entityId: row.id } })).toBe(1);
    const r = await prisma.questionReport.findUniqueOrThrow({ where: { id: row.id } });
    expect(r.resolvedAt).toBeTruthy();

    const support = await admin('support');
    expect((await api(app, 'GET', '/api/admin/reports', support.auth)).status).toBe(403);
  });
});

// ─────────────────────────── Lug'at ───────────────────────────

describe("lug'at kartochkalari", () => {
  async function deck(n = 25) {
    return prisma.vocabDeck.create({
      data: { examCode: 'ielts', slug: 'ielts-core', title: 'IELTS Core', level: 'B2', words: { create: Array.from({ length: n }, (_, i) => ({ word: `word${i}`, meaningUz: `so'z ${i}`, sort: i })) } },
      include: { words: { orderBy: { sort: 'asc' } } },
    });
  }

  it("yangi so'zlar kuniga 20 ta, avval muddati kelganlar; Leitner qutilari", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    const decks = await api(app, 'GET', '/api/vocab/decks', auth);
    expect(decks.body).toEqual([expect.objectContaining({ id: d.id, total: 25, learned: 0, due: 0, examCode: 'ielts' })]);

    let next = await api(app, 'GET', `/api/vocab/decks/${d.id}/next?limit=50`, auth);
    expect(next.status).toBe(200);
    expect(next.body.cards).toHaveLength(20);
    expect(next.body.cards[0]).toMatchObject({ word: 'word0', isNew: true, box: 0 });

    for (const w of d.words.slice(0, 3)) {
      const g = await api(app, 'POST', `/api/vocab/words/${w.id}/grade`, auth, { knew: true });
      expect(g.body).toEqual({ box: 1, nextDue: addDaysStr(today(), 2) });
    }
    next = await api(app, 'GET', `/api/vocab/decks/${d.id}/next?limit=50`, auth);
    expect(next.body.cards).toHaveLength(17);
    expect(next.body.cards[0].word).toBe('word3');

    // muddati kelgan karta birinchi
    await prisma.vocabProgress.update({ where: { userId_wordId: { userId: user.id, wordId: d.words[1].id } }, data: { dueOn: today(), box: 4 } });
    next = await api(app, 'GET', `/api/vocab/decks/${d.id}/next?limit=5`, auth);
    expect(next.body.cards).toHaveLength(5);
    expect(next.body.cards[0]).toMatchObject({ word: 'word1', isNew: false, box: 4 });
    expect(next.body.deck).toMatchObject({ due: 1 });

    let g = await api(app, 'POST', `/api/vocab/words/${d.words[1].id}/grade`, auth, { knew: true });
    expect(g.body).toEqual({ box: 5, nextDue: addDaysStr(today(), 30) });
    await prisma.vocabProgress.update({ where: { userId_wordId: { userId: user.id, wordId: d.words[1].id } }, data: { dueOn: today() } });
    g = await api(app, 'POST', `/api/vocab/words/${d.words[1].id}/grade`, auth, { knew: false });
    expect(g.body).toEqual({ box: 0, nextDue: addDaysStr(today(), 1) });

    expect((await api(app, 'POST', '/api/vocab/words/nope/grade', auth, { knew: true })).status).toBe(404);
    expect((await api(app, 'GET', '/api/vocab/decks/nope/next', auth)).status).toBe(404);
  });
});

// ─────────────────────────── Bashorat ───────────────────────────

describe('maqsad bashorati', () => {
  it("2 ta natijadan bashorat, shkala chegarasida; 1 ta — null", async () => {
    // ball va bashorat — Pro (tekin: paywall.test.ts)
    const { user } = await makeUser({ pro: true });
    const goal = await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1500, examDate: addDaysStr(today(), 120), minutesPerDay: 40, studyDays: [1, 2, 3], reminderAt: '19:00' } });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock', n: 1 });
    const mk = (daysAgo: number, total: number) =>
      prisma.attempt.create({ data: { userId: user.id, testId: t.id, goalId: goal.id, kind: 'mock', status: 'submitted', deadlineAt: new Date(), submittedAt: new Date(Date.now() - daysAgo * 86400_000), result: { score: { total } } } });
    await mk(30, 1100);
    expect((await toGoalSummary(goal)).predicted).toBeNull();
    await mk(1, 1550);
    const s = await toGoalSummary(goal);
    expect(s.lastScore).toBe(1550);
    expect(s.predicted).toBe(1600);
    expect(s.predictedDisplay).toBe('1600');
  });
});

// ─────────────────────────── Ketma-ketlik ───────────────────────────

describe('/stats: ketma-ketlik va muzlatish', () => {
  it("test va takrorlash kunlari faol; o'tkazilgan bitta kun muzlatiladi", async () => {
    const { user, auth } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const at = (day: string) => new Date(`${day}T12:00:00+05:00`);
    const d0 = today();
    const d1 = addDaysStr(d0, -1);
    const d2 = addDaysStr(d0, -2);
    const d3 = addDaysStr(d0, -3);
    await prisma.attempt.create({ data: { userId: user.id, testId: t.id, kind: 'practice', status: 'submitted', deadlineAt: new Date(), submittedAt: at(d0), result: { score: { total: 50 } } } });
    await prisma.event.create({ data: { userId: user.id, name: 'review_answer', createdAt: at(d1) } });
    await prisma.attempt.create({ data: { userId: user.id, testId: t.id, kind: 'practice', status: 'submitted', deadlineAt: new Date(), submittedAt: at(d3), result: { score: { total: 50 } } } });
    const r = await api(app, 'GET', '/api/stats', auth);
    expect(r.status).toBe(200);
    expect(r.body.streak).toBe(3);
    expect(r.body.frozenDays).toEqual([d2]);
    expect([...r.body.activeDays].sort()).toEqual([d3, d1, d0]);
    const monday = (d: string) => addDaysStr(d, 1 - isoWeekday(d));
    expect(r.body.freezesLeft).toBe(monday(d2) === monday(d0) ? 0 : 1);
  });

  it('takrorlash javobi faollik sifatida yoziladi', async () => {
    const { user, auth } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    await solve(user.id, t, { [qs(t)[0].id]: 'b' });
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: user.id } });
    await answerReview(user.id, card.id, 'a');
    expect(await prisma.event.count({ where: { userId: user.id, name: 'review_answer' } })).toBe(1);
    const r = await api(app, 'GET', '/api/stats', auth);
    expect(r.body.activeDays).toEqual([today()]);
    expect(r.body.streak).toBe(1);
  });
});

// ─────────────────────────── Ilova xatolari ───────────────────────────

describe('client-error', () => {
  it('IP bo\'yicha cheklanadi, stack qisqartiriladi, adminda ko\'rinadi', async () => {
    const h = { 'x-forwarded-for': '10.9.8.7', 'user-agent': 'TestUA/1.0' };
    for (let i = 0; i < 30; i++) expect((await api(app, 'POST', '/api/client-error', h, { message: `xato ${i}`, stack: 'at x\n'.repeat(5000), url: 'https://app/x' })).status).toBe(200);
    expect((await api(app, 'POST', '/api/client-error', h, { message: 'yana' })).status).toBe(429);
    expect((await api(app, 'POST', '/api/client-error', { 'x-forwarded-for': '10.9.8.6' }, { message: 'boshqa IP' })).status).toBe(200);
    expect((await api(app, 'POST', '/api/client-error', { 'x-forwarded-for': '10.9.8.5' }, { message: '' })).status).toBe(400);
    expect((await api(app, 'POST', '/api/client-error', { 'x-forwarded-for': '10.9.8.5' }, { message: 'x'.repeat(5000) })).status).toBe(400);

    const ev = await prisma.event.findFirstOrThrow({ where: { name: 'client_error', props: { path: ['message'], equals: 'xato 0' } } });
    const props = ev.props as { stack: string; ua: string; url: string };
    expect(props.stack.length).toBeLessThanOrEqual(4000);
    expect(props.ua).toBe('TestUA/1.0');
    expect(props.url).toBe('https://app/x');

    const { auth } = await admin('owner');
    const list = await api(app, 'GET', '/api/admin/client-errors?page=1', auth);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(31);
    expect(list.body.items[0]).toMatchObject({ message: 'boshqa IP' });
    const support = await admin('support');
    expect((await api(app, 'GET', '/api/admin/client-errors', support.auth)).status).toBe(403);
  });
});

// ─────────────────────────── Admin: test tahlili ───────────────────────────

describe('admin: test tahlili', () => {
  it("to'g'ri %, tanlovlar taqsimoti, diskriminatsiya (yuqori/past 27%)", async () => {
    const { user } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 3 });
    const [q1, q2, q3] = qs(t);
    for (let i = 0; i < 3; i++) await solve(user.id, t, { [q1.id]: 'a', [q2.id]: 'a', [q3.id]: 'a' }); // 3/3
    for (let i = 0; i < 4; i++) await solve(user.id, t, { [q1.id]: 'a', [q2.id]: 'b', [q3.id]: 'a' }); // 2/3
    for (let i = 0; i < 3; i++) await solve(user.id, t, { [q1.id]: 'b', [q2.id]: 'c', [q3.id]: 'a' }); // 1/3
    await prisma.attempt.create({ data: { userId: user.id, testId: t.id, kind: 'practice', deadlineAt: new Date(Date.now() + 3600_000) } }); // yakunlanmagan — hisobga kirmaydi
    await prisma.questionReport.create({ data: { questionId: q2.id, userId: user.id, reason: 'typo' } });

    const { auth } = await admin('content');
    const r = await api(app, 'GET', `/api/admin/tests/${t.id}/analysis`, auth);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ testId: t.id, attempts: 10, avgPct: 66.7 });
    const [s1, s2, s3] = r.body.questions;
    expect(s1).toMatchObject({ questionId: q1.id, n: 1, answered: 10, correctPct: 70, choices: { a: 7, b: 3 }, discrimination: 1, reports: 0 });
    expect(s2).toMatchObject({ n: 2, answered: 10, correctPct: 30, choices: { a: 3, b: 4, c: 3 }, discrimination: 1, reports: 1 });
    expect(s3).toMatchObject({ n: 3, correctPct: 100, choices: { a: 10 }, discrimination: 0 });
    expect((await api(app, 'GET', '/api/admin/tests/nope/analysis', auth)).status).toBe(404);
  });

  it('kam urinish — diskriminatsiya null', async () => {
    const { user } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    await solve(user.id, t, { [qs(t)[0].id]: 'a' });
    const { auth } = await admin('content');
    const r = await api(app, 'GET', `/api/admin/tests/${t.id}/analysis`, auth);
    expect(r.body.questions[0]).toMatchObject({ correctPct: 100, discrimination: null });
  });
});

// ─────────────────────────── AI: generator va ustoz ───────────────────────────

describe('admin: AI savol generatori', () => {
  async function draft() {
    const sid = await subjectId('sat', 'math');
    const topic = await prisma.topic.findFirstOrThrow({ where: { subjectId: sid } });
    const t = await prisma.test.create({ data: { subjectId: sid, kind: 'practice', title: 'AI mashq', minutes: 20, topicId: topic.id, sections: { create: [{ title: 'B', questions: { create: [{ type: 'single', prompt: 'Eski', options: ['1', '2'], correct: 'a' }] } }] } }, include: { sections: true } });
    return { t, section: t.sections[0], topic };
  }
  const OUT = {
    questions: [
      { prompt: 'Agar $2x+3=11$ bo\'lsa, $x$ nechaga teng?', options: ['3', '4', '5', '6'], correct: 'b', explanation: '$2x=8$, demak $x=4$.' },
      { prompt: '$x^2=9$ va $x>0$. $x$?', options: ['1', '2', '3', '9'], correct: 'c', explanation: '$x=3$.' },
      { prompt: 'Buzuq', options: ['1', '2'], correct: 'z', explanation: '' },
    ],
  };

  it("savollar qoralama testga qo'shiladi, buzuqlari tashlanadi, xarajat yoziladi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { t, section, topic } = await draft();
    const f = fakeClient([JSON.stringify(OUT)]);
    const r = await generateQuestions({ sectionId: section.id, topicId: topic.id, count: 3, type: 'single', difficulty: 'medium', language: 'uz' }, { id: 'admin1' }, f.client);
    expect(r.created).toBe(2);
    expect(r.questionIds).toHaveLength(2);
    expect(r.costUsd).toBeGreaterThan(0);
    const q = await prisma.question.findMany({ where: { sectionId: section.id }, orderBy: { sort: 'asc' } });
    expect(q.map((x) => x.prompt)).toEqual(['Eski', OUT.questions[0].prompt, OUT.questions[1].prompt]);
    expect(q[1]).toMatchObject({ type: 'single', correct: 'b', topicId: topic.id, sort: 1 });
    expect((await prisma.test.findUniqueOrThrow({ where: { id: t.id } })).status).toBe('draft');
    expect(await prisma.aiUsage.count()).toBe(1);
    const prompt = JSON.stringify((f.create.mock.calls[0] as unknown[])[0]);
    expect(prompt).toMatch(/SAT/);
    expect(prompt).toMatch(/3/);
  });

  it("kalitsiz — 503 ai_unavailable; nashr qilingan testga — 409; ruxsat", async () => {
    const { t, section } = await draft();
    const { auth } = await admin('content');
    const body = { sectionId: section.id, count: 2, type: 'single', difficulty: 'easy', language: 'en' };
    const r = await api(app, 'POST', '/api/admin/ai/generate', auth, body);
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('ai_unavailable');
    expect((await api(app, 'POST', '/api/admin/ai/generate', auth, { ...body, count: 31 })).status).toBe(400);
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    await prisma.test.update({ where: { id: t.id }, data: { status: 'published' } });
    expect((await api(app, 'POST', '/api/admin/ai/generate', auth, body)).status).toBe(409);
    const support = await admin('support');
    expect((await api(app, 'POST', '/api/admin/ai/generate', support.auth, body)).status).toBe(403);
  });
});

describe('AI ustoz', () => {
  const OUT = { explanation: '1-qadam: ... Shuning uchun **A** to\'g\'ri.', similar: { prompt: 'Yangi savol', options: ['1', '2', '3', '4'], correct: 'a', explanation: 'Chunki' } };

  async function wrong(pro = true) {
    const u = await makeUser({ pro });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = qs(t)[0];
    const a = await solve(u.user.id, t, { [q.id]: 'b' });
    return { ...u, q, a, t };
  }

  it("tushuntirish va o'xshash savol; kesh (questionId + javob)", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q, a, t } = await wrong();
    const f = fakeClient([JSON.stringify(OUT)]);
    const r = await tutorExplain(user.id, { questionId: q.id, attemptId: a.id }, f.client);
    expect(r).toEqual({ explanation: OUT.explanation, similar: OUT.similar, cached: false });
    const sent = JSON.stringify((f.create.mock.calls[0] as unknown[])[0]);
    expect(sent).toMatch(/Savol 1/);
    expect(sent).toMatch(/Izoh 1/);
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(1);

    // boshqa foydalanuvchi, xuddi shu xato javob (katta harf bilan) — keshdan
    const other = await makeUser({ pro: true });
    const a2 = await solve(other.user.id, t, { [q.id]: 'B' });
    const r2 = await tutorExplain(other.user.id, { questionId: q.id, attemptId: a2.id }, f.client);
    expect(r2).toEqual({ ...r, cached: true });
    expect(f.create).toHaveBeenCalledTimes(1);
  });

  it("noto'g'ri o'xshash savol — null; daftar kartasi orqali javob so'rovdan olinadi", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user, q } = await wrong();
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: user.id } });
    const f = fakeClient([JSON.stringify({ ...OUT, similar: { ...OUT.similar, correct: 'q' } })]);
    const r = await tutorExplain(user.id, { questionId: q.id, cardId: card.id, answer: 'c' }, f.client);
    expect(r.similar).toBeNull();
    expect(JSON.stringify((f.create.mock.calls[0] as unknown[])[0])).toMatch(/C\)/);
  });

  it('Pro emas — 402; kalitsiz — 503; begona urinish — 404; kunlik limit — 429', async () => {
    const free = await wrong(false);
    expect((await api(app, 'POST', '/api/tutor', free.auth, { questionId: free.q.id, attemptId: free.a.id })).status).toBe(402);
    const pro = await wrong(true);
    const r = await api(app, 'POST', '/api/tutor', pro.auth, { questionId: pro.q.id, attemptId: pro.a.id });
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('ai_unavailable');
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.tutorDailyLimit': 1 });
    expect((await api(app, 'POST', '/api/tutor', pro.auth, { questionId: pro.q.id, attemptId: free.a.id })).status).toBe(404);
    expect((await api(app, 'POST', '/api/tutor', pro.auth, { questionId: pro.q.id })).status).toBe(400);

    const f = fakeClient([JSON.stringify(OUT), JSON.stringify(OUT)]);
    await tutorExplain(pro.user.id, { questionId: pro.q.id, attemptId: pro.a.id }, f.client);
    const card = await prisma.reviewCard.findFirstOrThrow({ where: { userId: pro.user.id } });
    await expect(tutorExplain(pro.user.id, { questionId: pro.q.id, cardId: card.id, answer: 'c' }, f.client)).rejects.toMatchObject({ status: 429 });
    // keshdagisi limitga kirmaydi
    expect((await tutorExplain(pro.user.id, { questionId: pro.q.id, attemptId: pro.a.id }, f.client)).cached).toBe(true);
  });
});

// ─────────────────────────── Sozlamalar ───────────────────────────

describe('sozlamalar tekshiruvi', () => {
  it('bot.dailyTime — HH:MM; bot.dailyChannel — bo\'sh, @kanal yoki -100…', async () => {
    await expect(updateSettings({ 'bot.dailyTime': '9:00' })).rejects.toMatchObject({ status: 400 });
    await expect(updateSettings({ 'bot.dailyTime': '24:00' })).rejects.toMatchObject({ status: 400 });
    await updateSettings({ 'bot.dailyTime': '08:30' });
    await updateSettings({ 'bot.dailyChannel': '@marra_daily' });
    await updateSettings({ 'bot.dailyChannel': '-1001234567890' });
    await updateSettings({ 'bot.dailyChannel': '' });
    await expect(updateSettings({ 'bot.dailyChannel': 'marra' })).rejects.toMatchObject({ status: 400 });
    await expect(updateSettings({ 'bot.dailyChannel': '-12345' })).rejects.toMatchObject({ status: 400 });
  });
});

// ─────────────────────────── Yopilgan teshiklar ───────────────────────────

describe("tekin daraja testi natijasi boshqa yo'llar bilan bilinmaydi", () => {
  it("tekin foydalanuvchining daraja testi xatolari daftarga tushmaydi; Pro'niki tushadi", async () => {
    const free = await makeUser();
    const pro = await makeUser({ pro: true });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'diagnostic', n: 3 });
    const wrong = Object.fromEntries(qs(t).map((q) => [q.id, 'b']));
    await solve(free.user.id, t, wrong);
    await solve(pro.user.id, t, wrong);
    expect(await prisma.reviewCard.count({ where: { userId: free.user.id } })).toBe(0);
    expect(await prisma.reviewCard.count({ where: { userId: pro.user.id } })).toBe(3);
  });
});

describe('taklif: oylik chegara', () => {
  it("taklif qiluvchi oyiga referral.monthlyCap tadan ortiq mukofot olmaydi; taklif qilingan esa oladi", async () => {
    await updateSettings({ 'referral.monthlyCap': 1 });
    try {
      const inviter = await makeUser();
      const { code } = await referralInfo(inviter.user.id);
      const goalReq = (auth: Record<string, string>) => api(app, 'POST', '/api/goals', auth, { examCode: 'sat', target: 1400, examDate: addDaysStr(today(), 90), minutesPerDay: 40, studyDays: [1, 3, 5], reminderAt: '19:00', baseline: { type: 'unknown' } });
      const a = await makeUser();
      const b = await makeUser();
      expect(await attachReferrer(a.user.id, code)).toBe(true);
      expect(await attachReferrer(b.user.id, code)).toBe(true);
      expect((await goalReq(a.auth)).status).toBe(200);
      expect((await goalReq(b.auth)).status).toBe(200);
      const count = (userId: string) => prisma.subscription.count({ where: { userId, source: 'referral' } });
      expect(await count(inviter.user.id)).toBe(1);
      expect(await count(a.user.id)).toBe(1);
      expect(await count(b.user.id)).toBe(1);
    } finally {
      await updateSettings({ 'referral.monthlyCap': 10 });
    }
  });
});
