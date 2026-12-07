import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { loadSettings, updateSettings } from '../../src/services/settings';
import { runTurn, startTurn } from '../../src/services/tutorChat';
import { speakable } from '../../src/services/tutorVoice';
import type { AiClient } from '../../src/services/ai/anthropic';
import { api, makeUser, resetDb } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await prisma.$executeRawUnsafe('TRUNCATE tutor_messages, ai_usage CASCADE');
  await redis().flushall();
  await loadSettings(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const KEYS = { 'ai.anthropicKey': 'sk-ant-test', 'ai.sttKey': 'sk-openai-test' };
const MP3 = Buffer.from([0xff, 0xfb, 0x90, 0x64, ...Array.from({ length: 400 }, (_, i) => i % 256)]);
const AUDIO = Buffer.alloc(4000, 7);

/** OpenAI'ning soxta javoblari: transkripsiya — `sttText`, nutq — MP3 baytlari. */
function mockOpenAi(sttText = 'Present Perfect qachon ishlatiladi?') {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = vi.fn(async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith('/audio/transcriptions')) return new Response(JSON.stringify({ text: sttText }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (String(url).endsWith('/audio/speech')) return new Response(new Uint8Array(MP3), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
    return new Response('not found', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

async function stt(auth: Record<string, string>, body: Buffer = AUDIO, ct = 'audio/webm;codecs=opus') {
  const r = await app.inject({ method: 'POST', url: '/api/tutor/voice/stt', headers: { ...auth, 'content-type': ct }, payload: body });
  return { status: r.statusCode, body: JSON.parse(r.body) as any };
}

describe('Ustoz Nur: holat va uslub', () => {
  it("GET /tutor/chat — voice va persona; OpenAI kalitisiz voice o'chiq", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { auth } = await makeUser({ pro: true });
    const a = await api(app, 'GET', '/api/tutor/chat', auth);
    expect(a.status).toBe(200);
    expect(a.body).toMatchObject({ available: true, voice: { stt: false, tts: false }, persona: 'friend' });
    await updateSettings({ 'ai.sttKey': 'sk-openai-test' });
    expect((await api(app, 'GET', '/api/tutor/chat', auth)).body.voice).toEqual({ stt: true, tts: true });
  });

  it("ustoz budjeti tugasa (ovoz xarajati ham hisoblanadi) — voice o'chiq", async () => {
    await updateSettings({ ...KEYS, 'tutor.monthlyBudgetUsd': 1 });
    const { user, auth } = await makeUser({ pro: true });
    await prisma.aiUsage.create({ data: { userId: user.id, reviewId: 'voice', model: 'gpt-4o-mini-tts', costUsd: 2 } });
    expect((await api(app, 'GET', '/api/tutor/chat', auth)).body).toMatchObject({ available: false, voice: { stt: false, tts: false } });
  });

  it("PUT /tutor/persona: tekshiruv; saqlanadi, settings'ning boshqa maydonlari qoladi", async () => {
    const { user, auth } = await makeUser({ pro: true });
    await api(app, 'PATCH', '/api/me', auth, { settings: { notifications: { premium: false } } });
    await api(app, 'PUT', '/api/me/profile', auth, { why: 'abroad' });
    expect((await api(app, 'PUT', '/api/tutor/persona', auth, { persona: 'angry' })).status).toBe(400);
    expect((await api(app, 'PUT', '/api/tutor/persona', auth, {})).status).toBe(400);
    const r = await api(app, 'PUT', '/api/tutor/persona', auth, { persona: 'strict' });
    expect(r).toEqual({ status: 200, body: { persona: 'strict' } });
    expect((await api(app, 'GET', '/api/tutor/chat', auth)).body.persona).toBe('strict');
    const raw = (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).settings as Record<string, any>;
    expect(raw).toMatchObject({ tutorPersona: 'strict', notifications: { premium: false }, profile: { why: 'abroad' } });
    // keyin profil yozilsa ham uslub saqlanadi
    await api(app, 'PUT', '/api/me/profile', auth, { studyTime: 'evening' });
    expect((await api(app, 'GET', '/api/tutor/chat', auth)).body.persona).toBe('strict');
  });
});

describe('Ustoz Nur: ovoz → matn (STT)', () => {
  it("audio → { text }; til majburlanmaydi, xarajat yoziladi", async () => {
    await updateSettings(KEYS);
    const { user, auth } = await makeUser({ pro: true });
    const { calls } = mockOpenAi('  Present Perfect qachon ishlatiladi?  ');
    const r = await stt(auth);
    expect(r).toEqual({ status: 200, body: { text: 'Present Perfect qachon ishlatiladi?' } });
    expect(calls).toHaveLength(1);
    const form = calls[0].init.body as FormData;
    expect(form.get('language')).toBeNull();
    expect(form.get('model')).toBe('gpt-4o-mini-transcribe');
    expect(String(form.get('prompt'))).toContain("o'zbekcha");
    expect((form.get('file') as File).name).toBe('answer.webm');
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe('Bearer sk-openai-test');
    const usage = await prisma.aiUsage.findMany({ where: { userId: user.id, reviewId: 'voice' } });
    expect(usage).toHaveLength(1);
    expect(usage[0].costUsd).toBeGreaterThan(0);
  });

  it("bo'sh transkript — 422 (o'zbekcha xabar)", async () => {
    await updateSettings(KEYS);
    const { auth } = await makeUser({ pro: true });
    mockOpenAi('   ');
    const r = await stt(auth, AUDIO, 'audio/mp4');
    expect(r.status).toBe(422);
    expect(r.body).toMatchObject({ error: 'no_speech', message: "Ovoz eshitilmadi, qayta urinib ko'ring" });
  });

  it("Pro'siz — 402 (qattiq paywall darvozasi ham, yumshoq rejimda xizmat ham)", async () => {
    await updateSettings(KEYS);
    const { fetchMock } = mockOpenAi();
    const free = await makeUser();
    expect((await stt(free.auth)).body).toMatchObject({ error: 'pro_required' });
    await updateSettings({ 'paywall.hard': false });
    const r = await stt(free.auth);
    expect(r.status).toBe(402);
    expect(r.body.error).toBe('pro_required');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("OpenAI kaliti yo'q — 503 ai_unavailable", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { auth } = await makeUser({ pro: true });
    const { fetchMock } = mockOpenAi();
    const r = await stt(auth);
    expect(r.status).toBe(503);
    expect(r.body.error).toBe('ai_unavailable');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("noma'lum audio turi — 415, 3 MB dan katta — 413", async () => {
    await updateSettings(KEYS);
    const { auth } = await makeUser({ pro: true });
    mockOpenAi();
    expect((await stt(auth, AUDIO, 'audio/wav')).status).toBe(415);
    expect((await stt(auth, Buffer.alloc(3 * 1024 * 1024 + 10, 1))).status).toBe(413);
  });
});

describe('Ustoz Nur: matn → ovoz (TTS)', () => {
  it("audio/mpeg, uslub ovozi va ko'rsatmasi, markdown tozalanadi; bir xil matn keshdan (fetch bir marta)", async () => {
    await updateSettings(KEYS);
    const { user, auth } = await makeUser({ pro: true });
    await api(app, 'PUT', '/api/tutor/persona', auth, { persona: 'strict' });
    const { fetchMock, calls } = mockOpenAi();
    const text = "**Present Perfect** — tajriba uchun: $x^{2} + \\frac{1}{2}$ 🙂\n- have + V3";
    const r1 = await app.inject({ method: 'POST', url: '/api/tutor/voice/tts', headers: auth, payload: { text } });
    expect(r1.statusCode).toBe(200);
    expect(r1.headers['content-type']).toContain('audio/mpeg');
    expect(r1.headers['x-tts-cache']).toBe('miss');
    expect(Buffer.compare(r1.rawPayload, MP3)).toBe(0);
    const sent = JSON.parse(String(calls[0].init.body)) as Record<string, string>;
    expect(sent).toMatchObject({ model: 'gpt-4o-mini-tts', voice: 'onyx', response_format: 'mp3' });
    expect(sent.instructions).toMatch(/demanding/);
    expect(sent.input).toBe('Present Perfect — tajriba uchun: x^2 + 1/2\nhave + V3');

    const r2 = await app.inject({ method: 'POST', url: '/api/tutor/voice/tts', headers: auth, payload: { text } });
    expect(r2.statusCode).toBe(200);
    expect(r2.headers['x-tts-cache']).toBe('hit');
    expect(Buffer.compare(r2.rawPayload, MP3)).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await prisma.aiUsage.count({ where: { userId: user.id, reviewId: 'voice' } })).toBe(1);

    // boshqa uslub — boshqa ovoz (kesh ulashilmaydi)
    await api(app, 'PUT', '/api/tutor/persona', auth, { persona: 'coach' });
    await app.inject({ method: 'POST', url: '/api/tutor/voice/tts', headers: auth, payload: { text } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(calls[1].init.body)).voice).toBe('nova');
  });

  it("tutor.voices sozlamasi; matn 1..1500; Pro'siz 402; kalitsiz 503", async () => {
    await updateSettings({ ...KEYS, 'tutor.voices': '{"friend":"sage","strict":"onyx","coach":"nova"}' });
    const { auth } = await makeUser({ pro: true });
    const { calls } = mockOpenAi();
    expect((await app.inject({ method: 'POST', url: '/api/tutor/voice/tts', headers: auth, payload: { text: 'Salom!' } })).statusCode).toBe(200);
    expect(JSON.parse(String(calls[0].init.body)).voice).toBe('sage');
    expect((await api(app, 'POST', '/api/tutor/voice/tts', auth, { text: '' })).status).toBe(400);
    expect((await api(app, 'POST', '/api/tutor/voice/tts', auth, { text: 'a'.repeat(1501) })).status).toBe(400);
    expect((await api(app, 'POST', '/api/tutor/voice/tts', auth, { text: '**$$**' })).status).toBe(400);
    const free = await makeUser();
    expect((await api(app, 'POST', '/api/tutor/voice/tts', free.auth, { text: 'Salom' })).status).toBe(402);
    await updateSettings({ 'ai.sttKey': null });
    expect((await api(app, 'POST', '/api/tutor/voice/tts', auth, { text: 'Salom' })).body).toMatchObject({ error: 'ai_unavailable' });
  });

  it('speakable: markdown, LaTeX, jadval va emoji tozalanadi', () => {
    expect(speakable('## Qoida\n> **Muhim**: *have* + V3\n1. birinchi')).toBe('Qoida\nMuhim: have + V3\n1. birinchi');
    expect(speakable('$\\sqrt{16} \\times 2 \\le 10$')).toBe('√(16) × 2 ≤ 10');
    expect(speakable('| A | B |\n|---|---|\n| 1 | 2 |')).toBe('A, B\n1, 2');
    expect(speakable('`code` 🎉 [havola](https://x.uz)')).toBe('code havola');
  });
});

describe('Ustoz Nur: uslub va ovozli xabar javob matniga', () => {
  it("persona va voice — keshlangan SYSTEM'dan keyin alohida blok", async () => {
    await updateSettings(KEYS);
    const { user, auth } = await makeUser({ pro: true });
    const today = tashkentToday();
    await prisma.goal.create({ data: { userId: user.id, examCode: 'ielts', variant: 'academic', target: 7, examDate: addDaysStr(today, 40), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: today } });
    await api(app, 'PUT', '/api/tutor/persona', auth, { persona: 'coach' });
    const systems: { text: string; cache_control?: unknown }[][] = [];
    const stream = vi.fn((params: { system: { text: string; cache_control?: unknown }[] }) => {
      systems.push(params.system);
      return {
        async *[Symbol.asyncIterator]() {
          yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Zo‘r savol!' } };
        },
        finalMessage: async () => ({ model: 'claude-haiku-5-5', stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: 'Zo‘r savol!' }] }),
      };
    });
    const client = { beta: { messages: { stream } } } as unknown as AiClient;
    await runTurn(await startTurn(user.id, { text: 'Salom', voice: true }), () => undefined, { client });
    await runTurn(await startTurn(user.id, { text: 'Yana' }), () => undefined, { client });
    expect(systems[0]).toHaveLength(2);
    expect(systems[0][0].cache_control).toEqual({ type: 'ephemeral' });
    expect(systems[0][0].text).toContain('You are "Ustoz Nur"');
    expect(systems[0][1].cache_control).toBeUndefined();
    expect(systems[0][1].text).toMatch(/motivating coach/);
    expect(systems[0][1].text).toMatch(/read aloud/);
    // keshlangan blok uslubdan qat'i nazar bir xil; ovozsiz xabarda qisqa javob talabi yo'q
    expect(systems[1][0].text).toBe(systems[0][0].text);
    expect(systems[1][1].text).not.toMatch(/read aloud/);
  });
});
