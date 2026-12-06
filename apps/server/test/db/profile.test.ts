import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { loadSettings } from '../../src/services/settings';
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
  await loadSettings(true);
});

describe('PUT /api/me/profile', () => {
  it("javoblarni settings.profile ga yozadi va /me da qaytaradi; bildirishnoma sozlamalari saqlanadi", async () => {
    const { user, auth } = await makeUser();
    expect((await api(app, 'GET', '/api/me', auth)).body.profile).toBeNull();
    await api(app, 'PATCH', '/api/me', auth, { settings: { notifications: { premium: false } } });

    const r = await api(app, 'PUT', '/api/me/profile', auth, {
      why: 'abroad',
      where: 'uk',
      studyTime: 'evening',
      heardFrom: 'friends',
      exams: { ielts: { selfRating: { listening: 4, writing: 2 }, weak: ['writing2', 'writing2', 'speaking'], tookBefore: true, prevScore: 6 } },
    });
    expect(r.status).toBe(200);
    expect(r.body.profile).toMatchObject({ why: 'abroad', where: 'uk', studyTime: 'evening', heardFrom: 'friends' });
    expect(r.body.profile.exams.ielts.weak).toEqual(['writing2', 'speaking']);
    expect(typeof r.body.profile.updatedAt).toBe('string');

    const me = (await api(app, 'GET', '/api/me', auth)).body;
    expect(me.profile.exams.ielts).toMatchObject({ selfRating: { listening: 4, writing: 2 }, tookBefore: true, prevScore: 6 });
    expect(me.settings.notifications).toEqual({ reminders: true, premium: false });
    const raw = (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).settings as Record<string, any>;
    expect(raw.notifications.premium).toBe(false);
  });

  it("ikkinchi yo'nalish: oddiy maydonlar almashtiriladi, imtihonlar birlashtiriladi; PATCH /me profilni o'chirmaydi", async () => {
    const { auth } = await makeUser();
    await api(app, 'PUT', '/api/me/profile', auth, { why: 'grant', exams: { ielts: { weak: ['writing'] } } });
    await api(app, 'PUT', '/api/me/profile', auth, { studyTime: 'morning', exams: { sat: { selfRating: { math: 5, rw: 3 } }, ielts: { tookBefore: false } } });
    await api(app, 'PATCH', '/api/me', auth, { settings: { notifications: { reminders: false } } });
    const p = (await api(app, 'GET', '/api/me', auth)).body.profile;
    expect(p.why).toBe('grant');
    expect(p.studyTime).toBe('morning');
    expect(p.exams.ielts).toEqual({ weak: ['writing'], tookBefore: false });
    expect(p.exams.sat).toEqual({ selfRating: { math: 5, rw: 3 } });
  });

  it("noto'g'ri qiymat, noma'lum kalit, Milliy va katta profil — 400", async () => {
    const { auth } = await makeUser();
    const bad = [
      { why: 'fun' },
      { studyTime: 'noon' },
      { heardFrom: 'tv', extra: 1 },
      { secret: 'x' },
      { where: 'Not A Key!' },
      { exams: { milliy: { weak: ['matematika'] } } },
      { exams: { sat: { selfRating: { math: 9 } } } },
      { exams: { sat: { selfRating: { chemistry: 3 } } } },
      { exams: { ielts: { weak: Array.from({ length: 9 }, (_, i) => `k${i}x`) } } },
      { exams: { cefr: { prevScore: -5 } } },
    ];
    for (const body of bad) expect((await api(app, 'PUT', '/api/me/profile', auth, body)).status, JSON.stringify(body)).toBe(400);
    // juda katta so'rov tanasi
    expect((await api(app, 'PUT', '/api/me/profile', auth, { where: 'a'.repeat(9000) })).status).not.toBe(200);
    expect((await api(app, 'GET', '/api/me', auth)).body.profile).toBeNull();
  });

  it('kirishsiz — 401', async () => {
    expect((await api(app, 'PUT', '/api/me/profile', {}, { why: 'growth' })).status).toBe(401);
  });
});
