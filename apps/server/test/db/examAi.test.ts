import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { updateSettings } from '../../src/services/settings';
import { getAttempt, submitAttempt } from '../../src/services/attempts';
import { storeMedia } from '../../src/services/media';
import { processQueuedReviews, type Graders } from '../../src/services/ai/review';
import { lengthCap } from '../../src/services/ai/rubrics';
import { parseTranscript, stripId3 } from '../../src/services/ai/tts';
import { api, makeUser, resetDb, subjectId } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await updateSettings({ 'ai.anthropicKey': 'sk-ant-test', 'ai.sttKey': 'sk-test', 'ai.enabled': true, 'ai.dailyLimit': 5, 'ai.monthlyBudgetUsd': 30 });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const usage = { input: 1000, output: 500 };
const common = { summary: 'Yaxshi', tips: ['a', 'b', 'c'], errors: [] };
const fb = (score: number) => ({ score, feedback: 'izoh' });

function graders(over: Partial<Graders> = {}): Graders {
  return {
    writing: vi.fn(async () => Promise.reject(new Error('legacy writing should not be called'))),
    speaking: vi.fn(async () => Promise.reject(new Error('legacy speaking should not be called'))),
    transcribe: vi.fn(async () => ({ text: 'I really like my home town because it is green', seconds: 25 })),
    cefrWriting: vi.fn(async () => ({ result: { tasks: { t11: fb(4), t12: fb(4), t2: fb(5) }, ...common }, usage, model: 'claude-opus-5-5' })),
    cefrSpeaking: vi.fn(async () => ({ result: { blocks: { p11: fb(5), p12: fb(4), p2: fb(3), p3: fb(4) }, ...common }, usage, model: 'claude-opus-5-5' })),
    ieltsSpeakingSection: vi.fn(async () => ({ result: { criteria: { fluency: fb(6), lexical: fb(6.5), grammar: fb(6), pronunciationEstimate: fb(5.5) }, ...common }, usage, model: 'claude-opus-5-5' })),
    ...over,
  };
}

async function testWith(exam: string, subject: string, format: string, sections: { title: string; skill: string; questions: { type: string; options: unknown; prompt?: string }[] }[]) {
  return prisma.test.create({
    data: {
      subjectId: await subjectId(exam, subject),
      kind: 'mock',
      title: `${exam} AI`,
      minutes: 60,
      status: 'published',
      format,
      sections: { create: sections.map((s, si) => ({ title: s.title, sort: si, stage: si + 1, minutes: 20, skill: s.skill, scoreKey: s.skill, questions: { create: s.questions.map((q, qi) => ({ sort: qi, type: q.type, prompt: q.prompt ?? `${s.title} ${qi + 1}`, options: q.options as Prisma.InputJsonValue })) } })) },
    },
    include: { sections: { orderBy: { sort: 'asc' }, include: { questions: { orderBy: { sort: 'asc' } } } } },
  });
}
const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');
const webm = (k: number) => Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(40, k)]);

async function attemptWith(userId: string, testId: string, answers: Record<string, unknown>) {
  return prisma.attempt.create({ data: { userId, testId, kind: 'mock', deadlineAt: new Date(Date.now() + 3600_000), answers: answers as Prisma.InputJsonValue } });
}

describe('CEFR Writing — yaxlit baholash (1.1 + 1.2 + 2)', () => {
  async function setup(pro = true) {
    const { user } = await makeUser({ pro });
    const t = await testWith('cefr', 'ingliz-tili', 'standard', [{ title: 'Writing', skill: 'writing', questions: ['1.1', '1.2', '2'].map((task) => ({ type: 'writing', options: { task } })) }]);
    const [q1, q2, q3] = t.sections[0].questions;
    const a = await attemptWith(user.id, t.id, { [q1.id]: words(55), [q2.id]: words(130), [q3.id]: words(20) });
    return { user, t, a };
  }

  it("bitta navbat qatori (skill:writing); natija: vazifalar, uzunlik chegarasi, rasmiy jadval, daraja", async () => {
    const { user, a } = await setup();
    await submitAttempt(a.id, user.id);
    const rows = await prisma.aiReview.findMany({ where: { attemptId: a.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ questionId: 'skill:writing', scope: 'skill', rubric: 'cefr_writing', kind: 'writing', status: 'queued' });
    const pending = (await getAttempt(a.id, user.id)) as any;
    expect(pending.score.sections[0]).toMatchObject({ key: 'writing', value: null, status: 'pending', display: 'baholanmoqda' });
    const g = graders();
    await processQueuedReviews(g);
    expect(g.cefrWriting).toHaveBeenCalledTimes(1);
    const items = (g.cefrWriting as any).mock.calls[0][0].items;
    expect(items.map((i: any) => i.task)).toEqual(['1.1', '1.2', '2']);
    // Task 2: 20 so'z (≤ 37) → ko'pi bilan 1; xom 4 + 4 + 1 = 9 → 50 (B1)
    const view = (await getAttempt(a.id, user.id)) as any;
    expect(view.skillReviews).toHaveLength(1);
    expect(view.skillReviews[0]).toMatchObject({ skill: 'writing', rubric: 'cefr_writing', status: 'done', raw: 9, max: 16, scaled: 50, level: 'B1', band: 50 });
    expect(view.skillReviews[0].parts.map((p: any) => [p.key, p.score, p.max])).toEqual([
      ['t11', 4, 5],
      ['t12', 4, 5],
      ['t2', 1, 6],
    ]);
    expect(view.score.sections[0]).toMatchObject({ key: 'writing', value: 50, display: '50', status: 'scored', level: 'B1', raw: 9, max: 16 });
    expect(view.score).toMatchObject({ total: 50, level: 'B1', estimated: true });
    expect(view.questions.every((q: any) => q.ai === null)).toBe(true);
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(1);
  });

  it("tekin foydalanuvchi — «free», natijada «baholanmadi»", async () => {
    const { user, a } = await setup(false);
    await submitAttempt(a.id, user.id);
    expect(await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a.id } })).toMatchObject({ status: 'unavailable', reason: 'free' });
    const view = (await getAttempt(a.id, user.id)) as any;
    expect(view.score.sections[0]).toMatchObject({ value: null, status: 'not_graded', display: 'baholanmadi' });
    expect(view.score.total).toBeNull();
  });

  it('uzunlik chegaralari (rasmiy shkala)', () => {
    expect(lengthCap('1.1', 0)).toBe(0);
    expect(lengthCap('1.1', 25)).toBe(2);
    expect(lengthCap('1.1', 50)).toBe(5);
    expect(lengthCap('1.2', 24)).toBe(1);
    expect(lengthCap('1.2', 60)).toBe(2);
    expect(lengthCap('1.2', 61)).toBe(5);
    expect(lengthCap('2', 37)).toBe(1);
    expect(lengthCap('2', 90)).toBe(2);
    expect(lengthCap('2', 180)).toBe(6);
  });
});

describe('CEFR Speaking — bloklar 5 / 5 / 5 / 6', () => {
  const PARTS: [string, number, number][] = [
    ['1.1', 0, 30],
    ['1.1', 0, 30],
    ['1.1', 0, 30],
    ['1.2', 0, 45],
    ['1.2', 0, 30],
    ['1.2', 0, 30],
    ['2', 60, 120],
    ['3', 60, 120],
  ];
  it("8 javob matnga o'giriladi, bitta so'rov; xom 16 → 57 (B2)", async () => {
    const { user } = await makeUser({ pro: true });
    const t = await testWith('cefr', 'ingliz-tili', 'standard', [{ title: 'Speaking', skill: 'speaking', questions: PARTS.map(([part, prepSec, speakSec]) => ({ type: 'speaking', options: { part, prepSec, speakSec } })) }]);
    const answers: Record<string, unknown> = {};
    for (const [i, q] of t.sections[0].questions.entries()) answers[q.id] = { mediaId: (await storeMedia('audio/webm', webm(i), user.id)).id, seconds: 20 };
    const a = await attemptWith(user.id, t.id, answers);
    await submitAttempt(a.id, user.id);
    const g = graders();
    await processQueuedReviews(g);
    expect(g.transcribe).toHaveBeenCalledTimes(8);
    expect((g.cefrSpeaking as any).mock.calls[0][0].items.map((i: any) => i.part)).toEqual(PARTS.map((p) => p[0]));
    const r = await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a.id } });
    expect(r).toMatchObject({ status: 'done', rubric: 'cefr_speaking' });
    expect(r.transcript).toContain('[1.2]');
    expect(r.result).toMatchObject({ raw: 16, max: 21, scaled: 57, level: 'B2' });
    const view = (await getAttempt(a.id, user.id)) as any;
    expect(view.score.sections[0]).toMatchObject({ key: 'speaking', value: 57, level: 'B2' });
  });

  it("begona audio — baholanmaydi (failed)", async () => {
    const { user } = await makeUser({ pro: true });
    const other = await makeUser();
    const t = await testWith('cefr', 'ingliz-tili', 'standard', [{ title: 'Speaking', skill: 'speaking', questions: [{ type: 'speaking', options: { part: '1.1', prepSec: 0, speakSec: 30 } }] }]);
    const m = await storeMedia('audio/webm', webm(9), other.user.id);
    const a = await attemptWith(user.id, t.id, { [t.sections[0].questions[0].id]: { mediaId: m.id, seconds: 10 } });
    await submitAttempt(a.id, user.id);
    await processQueuedReviews(graders());
    expect((await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a.id } })).status).toBe('failed');
  });
});

describe('IELTS Speaking — butun bo\'lim bitta imtihonchi kabi (ketma-ket test)', () => {
  it('FC 6, LR 6.5, GRA 6, P 5.5 → 6.0; standard testda esa savol bo\'yicha (avvalgidek)', async () => {
    const { user } = await makeUser({ pro: true });
    const sq = ['1', '1', '2', '3'].map((part) => ({ type: 'speaking', options: { part, prepSec: part === '2' ? 60 : 0, speakSec: part === '2' ? 120 : 40 } }));
    const t = await testWith('ielts', 'speaking', 'sequential', [{ title: 'Speaking', skill: 'speaking', questions: sq }]);
    const answers: Record<string, unknown> = {};
    for (const [i, q] of t.sections[0].questions.entries()) answers[q.id] = { mediaId: (await storeMedia('audio/webm', webm(20 + i), user.id)).id, seconds: 30 };
    const a = await attemptWith(user.id, t.id, answers);
    await prisma.attempt.update({ where: { id: a.id }, data: { progress: { v: 1, rev: 0, current: 0, steps: [{ stage: 1, title: 'Speaking', key: 'speaking', skill: 'speaking', adaptive: false, sectionIds: [t.sections[0].id], minutes: 20, breakAfter: 0, variant: null }], sectionDeadline: new Date(Date.now() + 600_000).toISOString(), breakUntil: null, done: [], route: {} } } });
    await submitAttempt(a.id, user.id);
    const g = graders();
    await processQueuedReviews(g);
    expect(g.ieltsSpeakingSection).toHaveBeenCalledTimes(1);
    expect(g.speaking).not.toHaveBeenCalled();
    const r = await prisma.aiReview.findFirstOrThrow({ where: { attemptId: a.id } });
    expect(r).toMatchObject({ scope: 'skill', rubric: 'ielts_speaking', status: 'done' });
    expect(r.result).toMatchObject({ band: 6, pronunciationEstimated: true });
    const view = (await getAttempt(a.id, user.id)) as any;
    expect(view.score.sections[0]).toMatchObject({ key: 'speaking', value: 6, display: '6.0' });
    expect(view.skillReviews[0].parts.map((p: any) => p.score)).toEqual([6, 6.5, 6, 5.5]);

    // standard IELTS testi — har savolga alohida qator (eski yo'l)
    const t2 = await testWith('ielts', 'speaking', 'standard', [{ title: 'Speaking', skill: 'speaking', questions: sq }]);
    const ans2: Record<string, unknown> = {};
    for (const [i, q] of t2.sections[0].questions.entries()) ans2[q.id] = { mediaId: (await storeMedia('audio/webm', webm(40 + i), user.id)).id, seconds: 30 };
    const a2 = await attemptWith(user.id, t2.id, ans2);
    await submitAttempt(a2.id, user.id);
    const rows = await prisma.aiReview.findMany({ where: { attemptId: a2.id } });
    expect(rows).toHaveLength(4);
    expect(rows.every((x) => x.scope === 'question')).toBe(true);
  });
});

// ───────────────────────────── TTS ─────────────────────────────

const frame = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x64]), Buffer.alloc(60, 1)]);
const id3 = Buffer.concat([Buffer.from('ID3'), Buffer.from([4, 0, 0, 0, 0, 0, 10]), Buffer.alloc(10, 0)]);
const SCRIPT = 'NARRATOR: You will hear a conversation in a library.\nA: Good morning. Can I renew these books?\nB: Of course. May I see your card?\nA: Here it is.\nThe card is blue.';

async function adminAuth() {
  const a = await prisma.adminUser.create({ data: { email: 'tts@marra.test', name: 'x', role: 'content', passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, 'content')}` };
}
async function listeningSection() {
  const t = await prisma.test.create({
    data: { subjectId: await subjectId('cefr', 'ingliz-tili'), kind: 'practice', title: 'L', minutes: 10, sections: { create: [{ title: 'Part 1', skill: 'listening', passage: { create: { title: 'Script', body: SCRIPT } } }] } },
    include: { sections: true },
  });
  return t.sections[0];
}

describe('Listening TTS (admin)', () => {
  beforeEach(async () => {
    await prisma.adminUser.deleteMany();
  });

  it("transkript so'zlovchilar bo'yicha bo'linadi", () => {
    expect(parseTranscript(SCRIPT)).toEqual([
      { speaker: 'NARRATOR', text: 'You will hear a conversation in a library.' },
      { speaker: 'A', text: 'Good morning. Can I renew these books?' },
      { speaker: 'B', text: 'Of course. May I see your card?' },
      { speaker: 'A', text: 'Here it is. The card is blue.' },
    ]);
    expect(stripId3(Buffer.concat([id3, frame]))[0]).toBe(0xff);
  });

  it("har bo'lak OpenAI'ga (ovozlar bilan), MP3 ulanadi, bo'lim audiosi saqlanadi, transkript yashiriladi", async () => {
    const auth = await adminAuth();
    const sec = await listeningSection();
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(new Uint8Array(Buffer.concat([id3, frame]))));
    vi.stubGlobal('fetch', fetchMock);
    const r = await api(app, 'POST', `/api/admin/sections/${sec.id}/tts`, auth, { voices: { B: 'sage' } });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ segments: 4, speakers: ['NARRATOR', 'A', 'B'], bytes: frame.length * 4, warnings: [] });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe('https://api.openai.com/v1/audio/speech');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer sk-test');
    const bodies = fetchMock.mock.calls.map((c) => JSON.parse(String(c[1].body)));
    expect(bodies.map((b) => b.voice)).toEqual(['alloy', 'coral', 'sage', 'coral']);
    expect(bodies[0]).toMatchObject({ model: 'gpt-4o-mini-tts', response_format: 'mp3', input: 'You will hear a conversation in a library.' });
    const s = await prisma.testSection.findUniqueOrThrow({ where: { id: sec.id } });
    expect(s).toMatchObject({ audioMediaId: r.body.mediaId, transcriptHidden: true });
    const m = await prisma.media.findUniqueOrThrow({ where: { id: r.body.mediaId } });
    expect(m).toMatchObject({ kind: 'audio', mime: 'audio/mpeg', ownerId: null });
    expect(Buffer.from(m.bytes)[0]).toBe(0xff);
  });

  it("kalit yo'q — 503 ai_unavailable; OpenAI xatosi — 502", async () => {
    const auth = await adminAuth();
    const sec = await listeningSection();
    const fetchMock = vi.fn(async () => new Response('nope', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    await updateSettings({ 'ai.sttKey': null });
    const r = await api(app, 'POST', `/api/admin/sections/${sec.id}/tts`, auth, {});
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('ai_unavailable');
    expect(fetchMock).not.toHaveBeenCalled();
    await updateSettings({ 'ai.sttKey': 'sk-test' });
    const e = await api(app, 'POST', `/api/admin/sections/${sec.id}/tts`, auth, {});
    expect(e.status).toBe(502);
    expect(e.body.error).toBe('tts_failed');
  });
});
