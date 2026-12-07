import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { updateSettings } from '../../src/services/settings';
import { tutorExplain } from '../../src/services/tutor';
import type { AiClient } from '../../src/services/ai/anthropic';
import { api, makeTest, makeUser, resetDb, softPaywall } from './helpers';

/**
 * Xavfsizlik auditi (2026-12-06), bazali qism:
 *  - admin paroli almashtirilganda / tiklanganda eski (o'g'irlangan) tokenlar darhol yaroqsiz;
 *  - yakunlangan urinishga Speaking audiosi saqlanmaydi (yetim 3 MB yozuvlar bilan bazani to'ldirish);
 *  - AI ustoz xatosida provayder xato matni foydalanuvchiga qaytmaydi.
 */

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
  await prisma.adminUser.deleteMany();
  await prisma.auditLog.deleteMany();
});

let seq = 0;
async function adminAccount(role: 'owner' | 'content' | 'support', password = 'parol-parol-1') {
  const email = `${role}${++seq}@marra.test`;
  await prisma.adminUser.create({ data: { email, name: role, role, passwordHash: await bcrypt.hash(password, 4), totpSecret: 'X' } });
  const r = await api(app, 'POST', '/api/admin/auth/login', {}, { email, password });
  expect(r.status).toBe(200);
  return { email, auth: { authorization: `Bearer ${r.body.token as string}` }, id: r.body.admin.id as string };
}

describe('admin tokenlari: parol almashganda eski sessiyalar yopiladi', () => {
  it("o'z parolini almashtirgan admin: eski token 401, javobdagi yangi token ishlaydi", async () => {
    const a = await adminAccount('owner');
    const stolen = a.auth; // boshqa qurilmadagi / o'g'irlangan nusxa
    expect((await api(app, 'GET', '/api/admin/me', stolen)).status).toBe(200);
    const r = await api(app, 'POST', '/api/admin/me/password', a.auth, { currentPassword: 'parol-parol-1', newPassword: 'yangi-parol-2026' });
    expect(r.status).toBe(200);
    expect((await api(app, 'GET', '/api/admin/me', stolen)).status).toBe(401);
    expect((await api(app, 'GET', '/api/admin/me', { authorization: `Bearer ${r.body.token}` })).status).toBe(200);
    // yangi parol bilan kirish — ishlaydigan token
    const login = await api(app, 'POST', '/api/admin/auth/login', {}, { email: a.email, password: 'yangi-parol-2026' });
    expect((await api(app, 'GET', '/api/admin/me', { authorization: `Bearer ${login.body.token}` })).status).toBe(200);
  });

  it("owner boshqa admin parolini tiklasa yoki rolini o'zgartirsa — o'sha adminning eski tokeni 401", async () => {
    const owner = await adminAccount('owner');
    const c = await adminAccount('content');
    expect((await api(app, 'GET', '/api/admin/me', c.auth)).status).toBe(200);
    expect((await api(app, 'PATCH', `/api/admin/admins/${c.id}`, owner.auth, { password: 'tiklangan-parol-1' })).status).toBe(200);
    expect((await api(app, 'GET', '/api/admin/me', c.auth)).status).toBe(401);

    const s = await adminAccount('support');
    expect((await api(app, 'PATCH', `/api/admin/admins/${s.id}`, owner.auth, { name: 'Yangi ism' })).status).toBe(200);
    expect((await api(app, 'GET', '/api/admin/me', s.auth)).status).toBe(200); // ism o'zgarishi sessiyani yopmaydi
    expect((await api(app, 'PATCH', `/api/admin/admins/${s.id}`, owner.auth, { role: 'content' })).status).toBe(200);
    expect((await api(app, 'GET', '/api/admin/me', s.auth)).status).toBe(401);
    // owner'ning o'z sessiyasi ta'sirlanmaydi
    expect((await api(app, 'GET', '/api/admin/me', owner.auth)).status).toBe(200);
  });
});

describe('Speaking yuklash: faqat davom etayotgan urinishga', () => {
  const ogg = Buffer.concat([Buffer.from('OggS'), Buffer.alloc(60, 1)]).toString('base64');

  it("yakunlangan urinish — 409, media yozuvi yaratilmaydi", async () => {
    const { user, auth } = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = t.sections[0].questions[0];
    await prisma.question.update({ where: { id: q.id }, data: { type: 'speaking' } });
    const a = await prisma.attempt.create({ data: { userId: user.id, testId: t.id, kind: 'practice', status: 'submitted', deadlineAt: new Date(Date.now() + 60_000), submittedAt: new Date() } });
    const before = await prisma.media.count();
    const r = await api(app, 'POST', `/api/attempts/${a.id}/speaking/${q.id}`, auth, { mime: 'audio/ogg', data: ogg, seconds: 5 });
    expect(r.status).toBe(409);
    expect(r.body.error).toBe('finished');
    expect(await prisma.media.count()).toBe(before);
  });

  it("begona urinish — 404; davom etayotgan urinishda tekshiruvlar avvalgidek (speaking bo'lmagan savol — 404)", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = t.sections[0].questions[0];
    const a = await prisma.attempt.create({ data: { userId: owner.user.id, testId: t.id, kind: 'practice', deadlineAt: new Date(Date.now() + 600_000) } });
    expect((await api(app, 'POST', `/api/attempts/${a.id}/speaking/${q.id}`, other.auth, { mime: 'audio/ogg', data: ogg, seconds: 5 })).status).toBe(404);
    const r = await api(app, 'POST', `/api/attempts/${a.id}/speaking/${q.id}`, owner.auth, { mime: 'audio/ogg', data: ogg, seconds: 5 });
    expect(r.status).toBe(404);
    expect(await prisma.media.count()).toBe(0);
  });
});

describe('promokod terib topishga qarshi cheklov', () => {
  it("soatiga 20 urinishdan keyin 429 (noto'g'ri kodlar)", async () => {
    const { auth } = await makeUser();
    for (let i = 0; i < 20; i++) expect((await api(app, 'POST', '/api/promo', auth, { code: `GUESS${i}` })).status).toBe(404);
    expect((await api(app, 'POST', '/api/promo', auth, { code: 'GUESS99' })).status).toBe(429);
  });
});

describe("AI ustoz: provayder xatosi foydalanuvchiga ko'rinmaydi", () => {
  it("502 ai_failed — xato matni (kalit, hisob ma'lumoti) javobda yo'q", async () => {
    await updateSettings({ 'ai.anthropicKey': 'sk-ant-test' });
    const { user } = await makeUser({ pro: true });
    const t = await makeTest({ exam: 'sat', subject: 'math', kind: 'practice', n: 1 });
    const q = t.sections[0].questions[0];
    const a = await prisma.attempt.create({ data: { userId: user.id, testId: t.id, kind: 'practice', status: 'submitted', deadlineAt: new Date(), submittedAt: new Date(), answers: { [q.id]: 'b' } } });
    const secret = 'invalid x-api-key sk-ant-api03-SIRLI-KALIT org=org_123';
    const client = { beta: { messages: { create: async () => Promise.reject(new Error(`401 ${secret}`)) } } } as unknown as AiClient;
    const err = await tutorExplain(user.id, { questionId: q.id, attemptId: a.id }, client).then(
      () => null,
      (e: unknown) => e as { status: number; code: string; message: string; details?: unknown },
    );
    expect(err).not.toBeNull();
    expect(err!.status).toBe(502);
    expect(err!.code).toBe('ai_failed');
    expect(err!.details).toBeUndefined();
    expect(JSON.stringify({ m: err!.message, d: err!.details })).not.toContain('SIRLI');
  });
});
