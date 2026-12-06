import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { updateSettings } from '../../src/services/settings';
import { api, makeUser, resetDb, subjectId, legacyMilliy } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await legacyMilliy();
  await prisma.adminUser.deleteMany();
  await prisma.auditLog.deleteMany();
});

async function admin(role: 'owner' | 'content' | 'support') {
  const a = await prisma.adminUser.create({ data: { email: `${role}@marra.test`, name: role, role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, role)}` };
}

async function draftTest() {
  const sid = await subjectId('milliy', 'matematika');
  const topic = await prisma.topic.findFirstOrThrow({ where: { subjectId: sid } });
  return prisma.test.create({
    data: {
      subjectId: sid,
      kind: 'practice',
      title: 'Mashq',
      minutes: 15,
      topicId: topic.id,
      sections: { create: [{ title: 'B', questions: { create: [{ type: 'single', prompt: 'Q1', options: ['1', '2'] }, { type: 'single', prompt: 'Q2', options: ['1', '2'], correct: 'a' }] } }] },
    },
    include: { sections: true },
  });
}

describe('admin: ruxsatlar va sozlamalar', () => {
  it('kirish: email + parol → token; noto\'g\'ri parol → 401', async () => {
    await prisma.adminUser.create({ data: { email: 'o@marra.test', name: 'O', role: 'owner', passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
    expect((await api(app, 'POST', '/api/admin/auth/login', {}, { email: 'o@marra.test', password: 'xato' })).status).toBe(401);
    const ok = await api(app, 'POST', '/api/admin/auth/login', {}, { email: 'o@marra.test', password: 'parol-parol-1' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
  });

  it("«content» roli sozlamalarga kira olmaydi (403); owner ko'radi, Payme kaliti niqoblangan", async () => {
    await updateSettings({ 'pay.payme.key': 'super-secret-key-1234' });
    expect((await api(app, 'GET', '/api/admin/settings', await admin('content'))).status).toBe(403);
    const r = await api(app, 'GET', '/api/admin/settings', await admin('owner'));
    expect(r.status).toBe(200);
    const key = r.body.values.find((v: { key: string }) => v.key === 'pay.payme.key');
    expect(key.value).toBe('••••1234');
    expect(JSON.stringify(r.body)).not.toContain('super-secret');
  });

  it("Pro berish va olish audit jurnaliga yoziladi", async () => {
    const { user } = await makeUser();
    const h = await admin('owner');
    expect((await api(app, 'POST', `/api/admin/users/${user.id}/premium`, h, { days: 10 })).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).proUntil).toBeInstanceOf(Date);
    expect((await api(app, 'DELETE', `/api/admin/users/${user.id}/premium`, h)).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { entityId: user.id } })).toBe(2);
  });
});

describe('admin: kontent', () => {
  it("nashr: to'g'ri javobi yo'q savol — 400, xatoda savol raqami", async () => {
    const t = await draftTest();
    const r = await api(app, 'POST', `/api/admin/tests/${t.id}/publish`, await admin('content'));
    expect(r.status).toBe(400);
    expect(r.body.message).toMatch(/1-savol/);
  });

  it("import: 3 qatordan 1 tasi noto'g'ri → 2 ta yaratiladi, xato 2-qatorda", async () => {
    const t = await draftTest();
    const rows = [
      { type: 'single', prompt: 'A?', options: ['x', 'y'], correct: 'b', explanation: 'e', topic: '' },
      { type: 'single', prompt: 'B?', options: ['x', 'y'], correct: 'd', explanation: '', topic: '' },
      { type: 'short', prompt: 'C?', options: [], correct: '12', explanation: '', topic: 'Tenglamalar' },
    ];
    const r = await api(app, 'POST', '/api/admin/import', await admin('content'), { sectionId: t.sections[0].id, rows });
    expect(r.status).toBe(200);
    expect(r.body.created).toBe(2);
    expect(r.body.errors).toEqual([{ row: 2, message: expect.any(String) }]);
    expect(await prisma.question.count({ where: { sectionId: t.sections[0].id } })).toBe(4);
  });

  it("testni to'liq saqlash savol id larini saqlaydi; to'g'ri bo'lgach nashr qilinadi", async () => {
    const t = await draftTest();
    const h = await admin('content');
    const full = (await api(app, 'GET', `/api/admin/tests/${t.id}`, h)).body;
    full.sections[0].questions[0].correct = 'b';
    const ids = full.sections[0].questions.map((q: { id: string }) => q.id);
    const saved = await api(app, 'PUT', `/api/admin/tests/${t.id}`, h, full);
    expect(saved.status).toBe(200);
    expect(saved.body.sections[0].questions.map((q: { id: string }) => q.id)).toEqual(ids);
    expect((await api(app, 'POST', `/api/admin/tests/${t.id}/publish`, h)).status).toBe(200);
    expect((await prisma.test.findUniqueOrThrow({ where: { id: t.id } })).status).toBe('published');
  });

  it('dashboard: kontent yetishmovchiligi ko\'rsatiladi', async () => {
    const r = await api(app, 'GET', '/api/admin/dashboard', await admin('owner'));
    expect(r.status).toBe(200);
    expect(r.body.contentGaps.find((g: { subjectSlug: string }) => g.subjectSlug === 'matematika').missing).toEqual(['diagnostic', 'mock', 'practice']);
  });
});
