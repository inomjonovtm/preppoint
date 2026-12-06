import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { ZodError } from 'zod';
import { addDaysStr, tashkentToday } from '@marra/shared';

const { notify } = vi.hoisted(() => ({ notify: vi.fn(async (..._a: unknown[]) => undefined) }));
vi.mock('../../src/services/notifications', async (orig) => ({ ...(await orig<typeof import('../../src/services/notifications')>()), notify }));

import { buildApp } from '../../src/api/app';
import { adminRoutes } from '../../src/api/routes/admin';
import { centerRoleAllows } from '../../src/api/routes/admin/centers';
import { HttpError } from '../../src/lib/errors';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { maskPhone } from '../../src/services/centers';
import { api, makeTest, makeUser, resetDb } from './helpers';

const DAY = 86400_000;

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await prisma.$executeRawUnsafe('TRUNCATE learning_centers, admin_users, audit_log CASCADE');
  notify.mockClear();
});

let n = 0;
async function owner() {
  const a = await prisma.adminUser.create({ data: { email: `owner${++n}@marra.test`, name: 'Owner', role: 'owner', passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { authorization: `Bearer ${signAdminToken(a.id, 'owner')}` };
}

async function center(data: { name?: string; proSeats?: number; contractUntil?: string | null; active?: boolean; city?: string } = {}) {
  return prisma.learningCenter.create({ data: { name: data.name ?? `Markaz ${++n}`, city: data.city ?? 'Toshkent', proSeats: data.proSeats ?? 5, contractUntil: data.contractUntil ?? null, active: data.active ?? true } });
}

async function centerAdmin(centerId: string) {
  const a = await prisma.adminUser.create({ data: { email: `c${++n}@marra.test`, name: 'Markaz admini', role: 'center', centerId, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { a, h: { authorization: `Bearer ${signAdminToken(a.id, 'center')}` } };
}

/** O'quvchi markazga so'rov yuboradi; `approved` bo'lsa darhol tasdiqlanadi. */
async function student(centerId: string, status: 'pending' | 'approved' = 'approved', phone: string | null = '+998901234567') {
  const s = await makeUser();
  await prisma.user.update({ where: { id: s.user.id }, data: { phone, username: `talaba${n}` } });
  const m = await prisma.centerMember.create({ data: { centerId, userId: s.user.id, status, fullName: 'Ali Valiyev', groupName: 'IELTS-1' } });
  return { ...s, member: m };
}

describe("o'quv markazlari: o'quvchi", () => {
  it("ro'yxat: faqat faol markazlar, qidiruv", async () => {
    await center({ name: 'Cambridge School', city: 'Toshkent' });
    await center({ name: 'Oxford Academy', city: 'Samarqand' });
    await center({ name: 'Yopiq markaz', active: false });
    const { auth } = await makeUser();
    const all = await api(app, 'GET', '/api/centers', auth);
    expect(all.body.map((c: { name: string }) => c.name)).toEqual(['Cambridge School', 'Oxford Academy']);
    expect(Object.keys(all.body[0]).sort()).toEqual(['city', 'id', 'name']);
    expect((await api(app, 'GET', '/api/centers?q=samar', auth)).body.map((c: { name: string }) => c.name)).toEqual(['Oxford Academy']);
  });

  it("so'rov → pending; boshqasiga almashtirish; tasdiqlangandan keyin boshqa markaz — 409 already_member; chiqish", async () => {
    const a = await center({ name: 'A' });
    const b = await center({ name: 'B' });
    const off = await center({ name: 'C', active: false });
    const { user, auth } = await makeUser();

    expect((await api(app, 'GET', '/api/center/me', auth)).body).toEqual({ membership: null, proGrant: null });
    expect((await api(app, 'POST', '/api/center/join', auth, { centerId: a.id, fullName: 'A', groupName: 'g' })).status).toBe(400);
    expect((await api(app, 'POST', '/api/center/join', auth, { centerId: off.id, fullName: 'Ali Valiyev', groupName: 'g' })).status).toBe(404);

    const j = await api(app, 'POST', '/api/center/join', auth, { centerId: a.id, fullName: 'Ali Valiyev', groupName: 'IELTS-1' });
    expect(j.status).toBe(200);
    expect(j.body.membership).toEqual({ centerId: a.id, centerName: 'A', status: 'pending', fullName: 'Ali Valiyev', groupName: 'IELTS-1' });

    // kutilayotgan so'rov boshqa markazga almashtiriladi (bitta o'quvchi — bitta markaz)
    const j2 = await api(app, 'POST', '/api/center/join', auth, { centerId: b.id, fullName: 'Ali Valiyev', groupName: 'SAT' });
    expect(j2.body.membership).toMatchObject({ centerId: b.id, status: 'pending' });
    expect(await prisma.centerMember.count({ where: { userId: user.id } })).toBe(1);

    await prisma.centerMember.update({ where: { userId: user.id }, data: { status: 'approved' } });
    const conflict = await api(app, 'POST', '/api/center/join', auth, { centerId: a.id, fullName: 'Ali Valiyev', groupName: 'g' });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error).toBe('already_member');
    // o'sha markazga qayta — o'zgarishsiz
    expect((await api(app, 'POST', '/api/center/join', auth, { centerId: b.id, fullName: 'Ali Valiyev', groupName: 'g' })).body.membership).toMatchObject({ centerId: b.id, status: 'approved', groupName: 'SAT' });

    const left = await api(app, 'POST', '/api/center/leave', auth);
    expect(left.body.membership).toBeNull();
    expect((await api(app, 'POST', '/api/center/join', auth, { centerId: a.id, fullName: 'Ali Valiyev', groupName: 'g' })).body.membership.status).toBe('pending');
  });
});

describe("o'quv markazlari: markaz admini", () => {
  it("kirish javobi va /admin/me da centerId, centerName", async () => {
    const c = await center({ name: 'Cambridge School' });
    await prisma.adminUser.create({ data: { email: 'mk@marra.test', name: 'MK', role: 'center', centerId: c.id, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
    const login = await api(app, 'POST', '/api/admin/auth/login', {}, { email: 'mk@marra.test', password: 'parol-parol-1' });
    expect(login.status).toBe(200);
    expect(login.body.admin).toMatchObject({ role: 'center', centerId: c.id, centerName: 'Cambridge School', permissions: ['center.own'] });
    const me = await api(app, 'GET', '/api/admin/me', { authorization: `Bearer ${login.body.token}` });
    expect(me.body).toMatchObject({ centerId: c.id, centerName: 'Cambridge School' });
    // boshqa rollarda — null
    expect((await api(app, 'GET', '/api/admin/me', await owner())).body).toMatchObject({ role: 'owner', centerId: null, centerName: null });
  });

  it("tasdiqlash → o'quvchiga xabar; 30 kunlik Pro (aniq 30 kun); statistika; audit", async () => {
    const c = await center({ name: 'Cambridge School', proSeats: 2 });
    const { h } = await centerAdmin(c.id);
    const s = await student(c.id, 'pending');

    const list = await api(app, 'GET', '/api/admin/center/members?status=pending', h);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0]).toMatchObject({ id: s.member.id, status: 'pending', fullName: 'Ali Valiyev', phone: '+99890*****67', goals: [], recent: [], lastSeenAt: null });

    // tasdiqlanmagan o'quvchiga Pro berilmaydi
    expect((await api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h)).body.error).toBe('not_approved');

    const ap = await api(app, 'PATCH', `/api/admin/center/members/${s.member.id}`, h, { status: 'approved' });
    expect(ap.status).toBe(200);
    expect(ap.body.status).toBe('approved');
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0][0]).toMatchObject({ userId: s.user.id, params: { center: 'Cambridge School' }, openApp: { startParam: 'center' } });
    // qayta tasdiqlash — 409
    expect((await api(app, 'PATCH', `/api/admin/center/members/${s.member.id}`, h, { status: 'approved' })).status).toBe(409);

    const t0 = Date.now();
    const g = await api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h);
    expect(g.status).toBe(200);
    const grant = await prisma.centerProGrant.findFirstOrThrow({ where: { userId: s.user.id } });
    expect(grant.days).toBe(30);
    expect(grant.endsAt.getTime() - grant.startsAt.getTime()).toBe(30 * DAY);
    const u = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
    const proMs = u.proUntil!.getTime() - t0;
    expect(proMs).toBeGreaterThanOrEqual(30 * DAY - 1000);
    expect(proMs).toBeLessThanOrEqual(30 * DAY + 5000);
    expect(g.body).toMatchObject({ isPro: true, grantEndsAt: grant.endsAt.toISOString() });
    const sub = await prisma.subscription.findFirstOrThrow({ where: { userId: s.user.id } });
    expect(sub).toMatchObject({ provider: 'bonus', source: 'admin', days: 30 });
    expect(notify).toHaveBeenCalledTimes(2);
    expect(notify.mock.calls[1][0]).toMatchObject({ userId: s.user.id, params: { days: 30 } });

    const me = await api(app, 'GET', '/api/center/me', s.auth);
    expect(me.body.proGrant).toEqual({ endsAt: grant.endsAt.toISOString() });

    const st = await api(app, 'GET', '/api/admin/center', h);
    expect(st.body.center).toMatchObject({ id: c.id, name: 'Cambridge School' });
    expect(st.body.stats).toEqual({ members: 1, pending: 0, activeGrants: 1, seats: 2, contractUntil: null, active: true, contractExpired: false });

    const logs = await prisma.auditLog.findMany({ where: { entity: 'center', entityId: c.id }, orderBy: { createdAt: 'asc' } });
    expect(logs.map((l) => l.action)).toEqual(['member_status', 'grant_pro']);
  });

  it("amaldagi Pro tugamaguncha ikkinchisi berilmaydi; tugagach — yana mumkin (mavjud Pro'ga qo'shiladi)", async () => {
    const c = await center({ proSeats: 5 });
    const { h } = await centerAdmin(c.id);
    const s = await student(c.id);
    expect((await api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h)).status).toBe(200);
    const again = await api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h);
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('already_granted');
    expect(await prisma.centerProGrant.count()).toBe(1);

    // grant muddati tugagan deb belgilaymiz
    await prisma.centerProGrant.updateMany({ data: { startsAt: new Date(Date.now() - 31 * DAY), endsAt: new Date(Date.now() - DAY) } });
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } })).proUntil!;
    expect((await api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h)).status).toBe(200);
    const after = (await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } })).proUntil!;
    expect(after.getTime() - before.getTime()).toBe(30 * DAY);
    expect(await prisma.centerProGrant.count()).toBe(2);
  });

  it("o'rinlar chegarasi: proSeats dan oshmaydi; 0 — Pro berish o'chiq", async () => {
    const c = await center({ proSeats: 1 });
    const { h } = await centerAdmin(c.id);
    const s1 = await student(c.id);
    const s2 = await student(c.id);
    expect((await api(app, 'POST', `/api/admin/center/members/${s1.member.id}/pro`, h)).status).toBe(200);
    const full = await api(app, 'POST', `/api/admin/center/members/${s2.member.id}/pro`, h);
    expect(full.status).toBe(409);
    expect(full.body.error).toBe('no_seats');
    expect((await prisma.user.findUniqueOrThrow({ where: { id: s2.user.id } })).proUntil).toBeNull();

    // parallel so'rovlar ham chegaradan oshmaydi
    await prisma.learningCenter.update({ where: { id: c.id }, data: { proSeats: 2 } });
    const s3 = await student(c.id);
    const rs = await Promise.all([s2, s3].map((s) => api(app, 'POST', `/api/admin/center/members/${s.member.id}/pro`, h)));
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await prisma.centerProGrant.count({ where: { centerId: c.id } })).toBe(2);

    const zero = await center({ proSeats: 0 });
    const z = await centerAdmin(zero.id);
    const s4 = await student(zero.id);
    expect((await api(app, 'POST', `/api/admin/center/members/${s4.member.id}/pro`, z.h)).body.error).toBe('no_seats');
  });

  it("shartnoma muddati o'tgan yoki markaz faol emas — Pro berilmaydi (shartnomaning oxirgi kuni — mumkin)", async () => {
    const today = tashkentToday();
    const expired = await center({ contractUntil: addDaysStr(today, -1) });
    const e = await centerAdmin(expired.id);
    const s1 = await student(expired.id);
    const r1 = await api(app, 'POST', `/api/admin/center/members/${s1.member.id}/pro`, e.h);
    expect(r1.status).toBe(403);
    expect(r1.body.error).toBe('contract_expired');
    expect((await api(app, 'GET', '/api/admin/center', e.h)).body.stats.contractExpired).toBe(true);

    const lastDay = await center({ contractUntil: today });
    const l = await centerAdmin(lastDay.id);
    const s2 = await student(lastDay.id);
    expect((await api(app, 'POST', `/api/admin/center/members/${s2.member.id}/pro`, l.h)).status).toBe(200);

    const off = await center({ active: false });
    const o = await centerAdmin(off.id);
    const s3 = await student(off.id);
    expect((await api(app, 'POST', `/api/admin/center/members/${s3.member.id}/pro`, o.h)).body.error).toBe('center_inactive');
    expect(await prisma.centerProGrant.count({ where: { userId: { in: [s1.user.id, s3.user.id] } } })).toBe(0);
  });

  it("IDOR: boshqa markaz o'quvchisini ko'ra, o'zgartira, Pro bera olmaydi", async () => {
    const a = await center({ name: 'A' });
    const b = await center({ name: 'B' });
    const ah = (await centerAdmin(a.id)).h;
    const sa = await student(a.id);
    const sb = await student(b.id, 'pending');

    const list = await api(app, 'GET', '/api/admin/center/members', ah);
    expect(list.body.items.map((m: { id: string }) => m.id)).toEqual([sa.member.id]);
    expect((await api(app, 'PATCH', `/api/admin/center/members/${sb.member.id}`, ah, { status: 'approved' })).status).toBe(404);
    expect((await api(app, 'POST', `/api/admin/center/members/${sb.member.id}/pro`, ah)).status).toBe(404);
    expect((await api(app, 'GET', `/api/admin/center/members/${sb.member.id}/progress`, ah)).status).toBe(404);
    expect((await prisma.centerMember.findUniqueOrThrow({ where: { id: sb.member.id } })).status).toBe('pending');
    // klient yuborgan centerId e'tiborga olinmaydi
    expect((await api(app, 'GET', `/api/admin/center/members?centerId=${b.id}`, ah)).body.items.map((m: { id: string }) => m.id)).toEqual([sa.member.id]);
    // markazsiz center akkaunti — 403
    const orphan = await prisma.adminUser.create({ data: { email: 'orphan@marra.test', name: 'O', role: 'center', passwordHash: 'x', totpSecret: 'X' } });
    expect((await api(app, 'GET', '/api/admin/center', { authorization: `Bearer ${signAdminToken(orphan.id, 'center')}` })).status).toBe(403);
  });

  it("a'zolar qatori va progress: maqsad, oxirgi ball, so'nggi natijalar, faol kunlar", async () => {
    const c = await center();
    const { h } = await centerAdmin(c.id);
    const s = await student(c.id);
    const goal = await prisma.goal.create({ data: { userId: s.user.id, examCode: 'sat', target: 1400, examDate: '2099-01-01', minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5], reminderAt: '19:00', baseline: { type: 'beginner' } } });
    const test = await makeTest({ exam: 'sat', subject: 'math', kind: 'mock' });
    const at = (d: number) => new Date(Date.now() - d * DAY);
    for (const [d, total] of [[3, 1100], [1, 1250]] as const) {
      await prisma.attempt.create({ data: { userId: s.user.id, testId: test.id, goalId: goal.id, kind: 'mock', status: 'submitted', deadlineAt: at(d), startedAt: at(d), submittedAt: at(d), result: { score: { total } } } });
    }
    // boshqa o'quvchining natijasi aralashmaydi
    const other = await student(c.id, 'pending');
    await prisma.attempt.create({ data: { userId: other.user.id, testId: test.id, kind: 'mock', status: 'submitted', deadlineAt: at(0), submittedAt: at(0), result: { score: { total: 1600 } } } });

    const list = await api(app, 'GET', '/api/admin/center/members', h);
    const row = list.body.items.find((m: { id: string }) => m.id === s.member.id);
    expect(row.goals).toEqual([expect.objectContaining({ exam: 'sat', target: 1400, lastScore: '1250' })]);
    expect(row.recent.map((r: { score: string }) => r.score)).toEqual(['1250', '1100']);
    expect(list.body.items.find((m: { id: string }) => m.id === other.member.id).recent).toEqual([]);

    const p = await api(app, 'GET', `/api/admin/center/members/${s.member.id}/progress`, h);
    expect(p.status).toBe(200);
    expect(p.body.testsDone).toBe(2);
    expect(p.body.attempts).toHaveLength(2);
    expect(p.body.goals[0]).toMatchObject({ id: goal.id, lastScore: '1250' });
    expect(p.body.activeDays).toHaveLength(2);
  });

  it("progress: faqat tasdiqlangan o'quvchi; rad etish va chiqarish", async () => {
    const c = await center();
    const { h } = await centerAdmin(c.id);
    const s = await student(c.id);
    const p = await api(app, 'GET', `/api/admin/center/members/${s.member.id}/progress`, h);
    expect(p.status).toBe(200);
    expect(p.body).toMatchObject({ member: { id: s.member.id }, goals: [], attempts: [], streak: 0, testsDone: 0, activeDays: [] });

    const pend = await student(c.id, 'pending');
    expect((await api(app, 'GET', `/api/admin/center/members/${pend.member.id}/progress`, h)).status).toBe(409);
    expect((await api(app, 'PATCH', `/api/admin/center/members/${pend.member.id}`, h, { status: 'rejected' })).body.status).toBe('rejected');
    expect(notify).toHaveBeenCalledTimes(1);
    expect((await api(app, 'PATCH', `/api/admin/center/members/${s.member.id}`, h, { status: 'removed' })).body.status).toBe('removed');
    expect(notify).toHaveBeenCalledTimes(1); // chiqarishda xabar yo'q
    expect((await api(app, 'GET', '/api/center/me', s.auth)).body.membership.status).toBe('removed');
    expect((await api(app, 'PATCH', `/api/admin/center/members/${s.member.id}`, h, { status: 'pending' })).status).toBe(400);
  });

  it("markaz roli faqat /center* va /me* ga kiradi: boshqa barcha admin yo'llari — 403", async () => {
    const c = await center();
    const { h } = await centerAdmin(c.id);

    // admin yo'llarining to'liq ro'yxati (kelajakda qo'shiladiganlari ham tekshiriladi)
    const routes: { method: string; url: string }[] = [];
    const probe = Fastify();
    probe.addHook('onRoute', (r) => {
      for (const m of [r.method].flat()) if (m !== 'HEAD' && m !== 'OPTIONS') routes.push({ method: m, url: r.url });
    });
    probe.setErrorHandler((err, _req, reply) => {
      if (err instanceof HttpError) return reply.status(err.status).send({ error: err.code });
      if (err instanceof ZodError) return reply.status(400).send({ error: 'bad_request' });
      return reply.status((err as { statusCode?: number }).statusCode ?? 500).send({ error: 'x' });
    });
    await probe.register(adminRoutes, { prefix: '/api/admin' });
    await probe.ready();

    const closed = routes.filter((r) => !r.url.startsWith('/api/admin/auth/') && !centerRoleAllows(r.url));
    expect(closed.length).toBeGreaterThan(40);
    expect(closed.some((r) => r.url === '/api/admin/centers')).toBe(true);
    expect(closed.some((r) => r.url === '/api/admin/support')).toBe(true);
    for (const r of closed) {
      const res = await probe.inject({ method: r.method as never, url: r.url.replace(/:(\w+)/g, 'x'), headers: h, payload: ['POST', 'PUT', 'PATCH'].includes(r.method) ? {} : undefined });
      expect(`${r.method} ${r.url} → ${res.statusCode}`).toBe(`${r.method} ${r.url} → 403`);
    }
    await probe.close();

    // ochiq qolganlari
    expect(routes.filter((r) => centerRoleAllows(r.url)).map((r) => `${r.method} ${r.url}`).sort()).toEqual(
      expect.arrayContaining(['GET /api/admin/center', 'GET /api/admin/center/members', 'GET /api/admin/me', 'POST /api/admin/me/password']),
    );
    expect(centerRoleAllows('/api/admin/centers')).toBe(false);
    expect(centerRoleAllows('/api/admin/centers/:id')).toBe(false);

    // haqiqiy ilovada ham
    for (const [m, u] of [['GET', '/api/admin/centers'], ['POST', '/api/admin/centers'], ['GET', '/api/admin/users'], ['GET', '/api/admin/settings'], ['GET', '/api/admin/admins'], ['GET', '/api/admin/support'], ['GET', '/api/admin/audit']] as const) {
      expect((await api(app, m, u, h, m === 'POST' ? { name: 'X' } : undefined)).status).toBe(403);
    }
    expect((await api(app, 'GET', '/api/admin/center', h)).status).toBe(200);
  });
});

describe("o'quv markazlari: bosh admin", () => {
  it("CRUD, adminlar, audit; markaz admini o'z yo'llariga, bosh admin markaz yo'llariga kira olmaydi", async () => {
    const h = await owner();
    expect((await api(app, 'POST', '/api/admin/centers', h, { name: 'X', contractUntil: '2026-13-01' })).status).toBe(400);
    const cr = await api(app, 'POST', '/api/admin/centers', h, { name: 'Cambridge School', city: 'Toshkent', phone: '+998712000000', contractNo: 'SH-12', contractUntil: '2027-12-31', proSeats: 10 });
    expect(cr.status).toBe(200);
    expect(cr.body).toMatchObject({ name: 'Cambridge School', contractUntil: '2027-12-31', proSeats: 10, active: true, members: 0, pending: 0, activeGrants: 0 });
    const id = cr.body.id;

    const list = await api(app, 'GET', '/api/admin/centers?q=camb', h);
    expect(list.body).toMatchObject({ total: 1, items: [{ id }] });

    const up = await api(app, 'PATCH', `/api/admin/centers/${id}`, h, { proSeats: 3, contractUntil: null, active: false });
    expect(up.body).toMatchObject({ proSeats: 3, contractUntil: null, active: false });

    const ad = await api(app, 'POST', `/api/admin/centers/${id}/admins`, h, { email: 'Center@Marra.test', name: 'Markaz', password: 'parol-parol-1' });
    expect(ad.status).toBe(200);
    expect(ad.body.admin).toMatchObject({ email: 'center@marra.test', role: 'center' });
    expect((await prisma.adminUser.findUniqueOrThrow({ where: { email: 'center@marra.test' } })).centerId).toBe(id);
    expect((await api(app, 'POST', `/api/admin/centers/${id}/admins`, h, { email: 'center@marra.test', name: 'M', password: 'parol-parol-1' })).status).toBe(409);
    expect((await api(app, 'POST', `/api/admin/centers/${id}/admins`, h, { email: 'b@marra.test', name: 'M', password: 'qisqa' })).status).toBe(400);
    expect((await api(app, 'GET', `/api/admin/centers/${id}/admins`, h)).body).toHaveLength(1);

    const s = await student(id);
    const det = await api(app, 'GET', `/api/admin/centers/${id}`, h);
    expect(det.body).toMatchObject({ id, members: 1, memberList: [{ id: s.member.id, phone: '+99890*****67' }], grants: [], admins: [{ email: 'center@marra.test' }] });

    // a'zosi bor markaz o'chirilmaydi
    expect((await api(app, 'DELETE', `/api/admin/centers/${id}`, h)).status).toBe(409);
    await prisma.centerMember.deleteMany();
    expect((await api(app, 'DELETE', `/api/admin/centers/${id}`, h)).status).toBe(200);
    expect(await prisma.learningCenter.count()).toBe(0);
    expect((await prisma.adminUser.findUniqueOrThrow({ where: { email: 'center@marra.test' } })).isActive).toBe(false);

    const actions = (await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })).map((l) => `${l.action}:${l.entity}`);
    expect(actions).toEqual(['create:center', 'update:center', 'create:admin', 'delete:center']);

    // bosh admin markaz admini yo'llariga kira olmaydi (center.own yo'q)
    expect((await api(app, 'GET', '/api/admin/center', h)).status).toBe(403);
  });

  it('telefon niqobi', () => {
    expect(maskPhone('+998901234567')).toBe('+99890*****67');
    expect(maskPhone(null)).toBeNull();
    expect(maskPhone('12345')).toBe('*****');
  });
});
