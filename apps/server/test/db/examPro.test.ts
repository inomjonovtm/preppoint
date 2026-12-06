import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { discountedPrice } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { loadSettings } from '../../src/services/settings';
import { applyStarsPayment, extraExamDiscountPct, hasAnyPro, hasExamPro, markRefunded } from '../../src/services/subscription';
import { completeOrder, refundOrder } from '../../src/services/payments';
import { invoiceStars, parseInvoicePayload } from '../../src/bot/payments';
import bcrypt from 'bcryptjs';
import { signAdminToken } from '../../src/auth/jwt';
import { api, makeUser, resetDb } from './helpers';

/**
 * Imtihon bo'yicha Pro (2026-12-06): yangi xarid bitta imtihonni ochadi (ExamPass), qo'shimcha imtihonga chegirma,
 * eski (imtihonsiz) buyurtma — umumiy Pro, qaytarish — o'sha imtihon qisqaradi. Payme protokoli o'zgarmagan.
 */

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});

const PAYME_KEY = 'test-payme-key-123';
const DAY = 86400_000;
beforeEach(async () => {
  await resetDb();
  await prisma.setting.createMany({
    data: [
      { key: 'pay.payme.enabled', value: true },
      { key: 'pay.payme.merchantId', value: 'm-test' },
      { key: 'pay.payme.key', value: PAYME_KEY },
      { key: 'pay.payme.proMonthly', value: 34_900 },
    ],
  });
  await loadSettings(true);
});

const payme = async (method: string, params: Record<string, unknown>) => {
  const r = await app.inject({ method: 'POST', url: '/api/pay/payme', headers: { authorization: `Basic ${Buffer.from(`Paycom:${PAYME_KEY}`).toString('base64')}` }, payload: { id: 1, method, params } });
  return r.json() as { result?: Record<string, unknown>; error?: { code: number } };
};
const checkout = (auth: Record<string, string>, exam: string, plan = 'monthly') => api(app, 'POST', '/api/premium/checkout', auth, { plan, provider: 'payme', exam });
const passOf = (userId: string, exam: string) => prisma.examPass.findUnique({ where: { userId_examCode: { userId, examCode: exam } } });
let txSeq = 0;
/** Payme to'liq oqimi: CheckPerform → Create → Perform. */
async function paymePay(orderId: string, amount: number) {
  const id = `tx-${++txSeq}-${Date.now()}`;
  expect((await payme('CheckPerformTransaction', { amount: amount * 100, account: { order_id: orderId } })).result?.allow).toBe(true);
  expect((await payme('CreateTransaction', { id, time: Date.now(), amount: amount * 100, account: { order_id: orderId } })).result?.state).toBe(1);
  expect((await payme('PerformTransaction', { id })).result?.state).toBe(2);
  return id;
}

describe('hasExamPro', () => {
  it("umumiy Pro — barcha imtihonlar; imtihon Pro'si — faqat o'zi; muddati o'tgani — yo'q", async () => {
    const g = await makeUser({ pro: true });
    for (const e of ['sat', 'ielts', 'cefr']) expect(await hasExamPro(g.user, e)).toBe(true);
    const u = await makeUser();
    expect(await hasExamPro(u.user, 'sat')).toBe(false);
    expect(await hasAnyPro(u.user)).toBe(false);
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'sat', until: new Date(Date.now() + DAY) } });
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'cefr', until: new Date(Date.now() - 1000) } });
    expect(await hasExamPro(u.user, 'sat')).toBe(true);
    expect(await hasExamPro(u.user, 'ielts')).toBe(false);
    expect(await hasExamPro(u.user, 'cefr')).toBe(false);
    expect(await hasExamPro(u.user, null)).toBe(false);
    expect(await hasAnyPro(u.user)).toBe(true);
  });

  it("/api/me: isPro — umumiy, proExams — faol imtihon Pro'lari", async () => {
    const u = await makeUser();
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'ielts', until: new Date(Date.now() + 5 * DAY) } });
    await prisma.examPass.create({ data: { userId: u.user.id, examCode: 'sat', until: new Date(Date.now() - DAY) } });
    const me = await api(app, 'GET', '/api/me', u.auth);
    expect(me.body.isPro).toBe(false);
    expect(me.body.proExams).toEqual([{ exam: 'ielts', until: expect.any(String) }]);
  });
});

describe("narx: birinchi imtihon to'liq, qo'shimcha imtihon chegirma bilan", () => {
  it("birinchi xarid — to'liq narx; boshqa imtihon — −30% (yuzlikkacha); shu imtihonni uzaytirish — to'liq", async () => {
    const u = await makeUser();
    const first = await checkout(u.auth, 'sat');
    expect(first.status).toBe(200);
    expect(first.body.amount).toBe(34_900);
    const o1 = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: first.body.orderId } });
    expect(o1.data).toMatchObject({ exam: 'sat', discountPct: 0 });
    // to'lanmagan buyurtma chegirma bermaydi
    expect((await checkout(u.auth, 'ielts')).body.amount).toBe(34_900);
    const again = await checkout(u.auth, 'sat');
    await completeOrder(again.body.orderId, 'tx-sat-1');

    // SAT — to'liq narx (shu imtihon), IELTS va CEFR — chegirma
    expect((await checkout(u.auth, 'sat')).body.amount).toBe(34_900);
    const ielts = await checkout(u.auth, 'ielts');
    expect(ielts.body.amount).toBe(24_400); // 34 900 × 0.7 = 24 430 → 24 400
    expect(ielts.body.amount).toBe(discountedPrice(34_900, 30, false));
    expect((await prisma.paymentOrder.findUniqueOrThrow({ where: { id: ielts.body.orderId } })).data).toMatchObject({ exam: 'ielts', discountPct: 30 });

    // /premium/plans: imtihon holati va chegirma
    const plans = await api(app, 'GET', '/api/premium/plans', u.auth);
    expect(plans.body.extraExamDiscountPct).toBe(30);
    const byExam = Object.fromEntries(plans.body.exams.map((e: { exam: string }) => [e.exam, e]));
    expect(byExam.sat).toMatchObject({ discountPct: 0, until: expect.any(String) });
    expect(byExam.ielts).toMatchObject({ discountPct: 30, until: null });
    expect(byExam.cefr).toMatchObject({ discountPct: 30 });
  });

  it("chegirma sozlamasi (0 — o'chiq); qaytarilgan to'lov chegirma bermaydi; eski imtihonsiz to'lov — beradi; bonus Pro — bermaydi", async () => {
    const u = await makeUser();
    await prisma.payment.create({ data: { userId: u.user.id, provider: 'payme', providerTxId: 'payme:r1', plan: 'monthly', amount: 34_900, currency: 'UZS', status: 'refunded', exam: 'sat', rawPayload: {} } });
    expect(await extraExamDiscountPct(u.user.id, 'ielts')).toBe(0);
    // faqat bonus bilan olingan umumiy Pro hisoblanmaydi
    await prisma.user.update({ where: { id: u.user.id }, data: { proUntil: new Date(Date.now() + DAY), premiumUntil: new Date(Date.now() + DAY) } });
    expect(await extraExamDiscountPct(u.user.id, 'ielts')).toBe(0);
    // eski (imtihonsiz) to'lov — «to'lagan» hisoblanadi
    await prisma.payment.create({ data: { userId: u.user.id, provider: 'payme', providerTxId: 'payme:l1', plan: 'monthly', amount: 29_000, currency: 'UZS', status: 'paid', rawPayload: {} } });
    expect(await extraExamDiscountPct(u.user.id, 'ielts')).toBe(30);
    await prisma.setting.create({ data: { key: 'pay.extraExamDiscountPct', value: 0 } });
    await loadSettings(true);
    expect(await extraExamDiscountPct(u.user.id, 'ielts')).toBe(0);
    // boshqa imtihonning faol Pro'si (admin bergan) — chegirma
    const v = await makeUser();
    await prisma.setting.update({ where: { key: 'pay.extraExamDiscountPct' }, data: { value: 50 } });
    await loadSettings(true);
    await prisma.examPass.create({ data: { userId: v.user.id, examCode: 'cefr', until: new Date(Date.now() + DAY) } });
    expect(await extraExamDiscountPct(v.user.id, 'sat')).toBe(50);
    expect(await extraExamDiscountPct(v.user.id, 'cefr')).toBe(0);
    expect((await checkout(v.auth, 'sat')).body.amount).toBe(17_500); // 34 900 × 0.5 = 17 450 → 17 500
  });

  it("imtihon tekshiriladi: milliy yoki noma'lum — 400; summa klientdan olinmaydi", async () => {
    const u = await makeUser();
    expect((await checkout(u.auth, 'milliy')).status).toBe(400);
    expect((await api(app, 'POST', '/api/premium/checkout', u.auth, { plan: 'monthly', provider: 'payme' })).status).toBe(400);
    const r = await api(app, 'POST', '/api/premium/checkout', u.auth, { plan: 'monthly', provider: 'payme', exam: 'cefr', amount: 100 });
    expect(r.body.amount).toBe(34_900);
  });

  it('stars: chegirmali summa yuqoriga yaxlitlanadi; payload imtihonni saqlaydi va tekshiriladi', () => {
    expect(discountedPrice(250, 30, true)).toBe(175);
    expect(discountedPrice(249, 30, true)).toBe(175); // 174.3 → 175
    expect(invoiceStars({ p: 'monthly', t: 'pro', d: 30 })).toBe(175);
    expect(invoiceStars({ p: 'monthly', t: 'pro' })).toBe(250);
    expect(parseInvoicePayload(JSON.stringify({ u: 'x', p: 'monthly', t: 'pro', e: 'ielts', d: 30, n: 'a' }))?.e).toBe('ielts');
    expect(parseInvoicePayload(JSON.stringify({ u: 'x', p: 'monthly', e: 'milliy', n: 'a' }))).toBeNull();
    expect(parseInvoicePayload(JSON.stringify({ u: 'x', p: 'monthly', e: 'sat', d: 95, n: 'a' }))).toBeNull();
    // eski invoys (imtihonsiz) — hali ham qabul qilinadi
    expect(parseInvoicePayload(JSON.stringify({ u: 'x', p: 'monthly', t: 'pro', n: 'a' }))).not.toBeNull();
    expect(Buffer.byteLength(JSON.stringify({ u: 'cmxc5g2xb00hlrwc0l2ry2ki6', p: 'monthly', t: 'pro', e: 'ielts', d: 30, n: 'abcdefgh' }))).toBeLessThanOrEqual(128);
  });
});

describe("Payme: imtihon buyurtmasi (protokol o'zgarmagan)", () => {
  it("CheckPerform / Create / Perform — chegirmali to'g'ri summa; noto'g'ri summa -31001; shu imtihon Pro'si uzayadi, umumiy Pro emas", async () => {
    const u = await makeUser();
    // birinchi imtihon (SAT) to'langan
    const sat = await checkout(u.auth, 'sat');
    await paymePay(sat.body.orderId, 34_900);
    const satPass = await passOf(u.user.id, 'sat');
    expect(satPass!.until.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);

    const ielts = await checkout(u.auth, 'ielts');
    expect(ielts.body.amount).toBe(24_400);
    // to'liq (chegirmasiz) summa — rad etiladi
    expect((await payme('CheckPerformTransaction', { amount: 34_900 * 100, account: { order_id: ielts.body.orderId } })).error?.code).toBe(-31001);
    expect((await payme('CreateTransaction', { id: 'tx-wrong', time: Date.now(), amount: 1, account: { order_id: ielts.body.orderId } })).error?.code).toBe(-31001);
    await paymePay(ielts.body.orderId, 24_400);

    const pass = await passOf(u.user.id, 'ielts');
    expect(pass!.until.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } });
    expect(user.proUntil).toBeNull();
    const pay = await prisma.payment.findFirstOrThrow({ where: { userId: u.user.id, exam: 'ielts' } });
    expect(pay).toMatchObject({ amount: 24_400, status: 'paid', exam: 'ielts' });
    expect(pay.rawPayload).toMatchObject({ exam: 'ielts', discountPct: 30 });
    expect(await prisma.subscription.count({ where: { userId: u.user.id, exam: 'ielts' } })).toBe(1);
  });

  it("eski buyurtma (imtihonsiz, to'lov yo'lida qolgan) — umumiy Pro beradi", async () => {
    const u = await makeUser();
    const o = await prisma.paymentOrder.create({ data: { userId: u.user.id, provider: 'payme', plan: 'monthly', tier: 'pro', amount: 29_000, data: { prepareId: 1 } } });
    await paymePay(o.id, 29_000);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } });
    expect(user.proUntil!.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
    expect(user.premiumUntil!.getTime()).toBe(user.proUntil!.getTime());
    expect(await prisma.examPass.count({ where: { userId: u.user.id } })).toBe(0);
    expect((await prisma.payment.findFirstOrThrow({ where: { userId: u.user.id } })).exam).toBeNull();
  });

  it("CancelTransaction (to'langandan keyin) — o'sha imtihon Pro'si qisqaradi, boshqasi o'zgarmaydi", async () => {
    const u = await makeUser();
    await completeOrder((await checkout(u.auth, 'sat')).body.orderId, 'tx-s');
    const satBefore = (await passOf(u.user.id, 'sat'))!.until.getTime();
    const ielts = await checkout(u.auth, 'ielts');
    const tx = await paymePay(ielts.body.orderId, ielts.body.amount);
    const r = await payme('CancelTransaction', { id: tx, reason: 5 });
    expect(r.result?.state).toBe(-2);
    expect((await passOf(u.user.id, 'ielts'))!.until.getTime()).toBeLessThan(Date.now() + 60_000);
    expect((await passOf(u.user.id, 'sat'))!.until.getTime()).toBe(satBefore);
    expect((await prisma.payment.findFirstOrThrow({ where: { userId: u.user.id, exam: 'ielts' } })).status).toBe('refunded');
  });

  it("qaytarish (refundOrder): ikki marta xarid qilingan imtihon — bitta davrga qisqaradi; eski to'lov — umumiy Pro qisqaradi", async () => {
    const u = await makeUser();
    const a = await checkout(u.auth, 'cefr');
    await completeOrder(a.body.orderId, 'tx-c1');
    const b = await checkout(u.auth, 'cefr');
    await completeOrder(b.body.orderId, 'tx-c2');
    const two = (await passOf(u.user.id, 'cefr'))!.until.getTime();
    expect(two).toBeGreaterThan(Date.now() + 59 * DAY);
    await refundOrder(b.body.orderId, { state: -2 });
    const one = (await passOf(u.user.id, 'cefr'))!.until.getTime();
    expect(Math.round((two - one) / DAY)).toBe(30);

    const legacy = await prisma.paymentOrder.create({ data: { userId: u.user.id, provider: 'payme', plan: 'monthly', tier: 'pro', amount: 29_000, data: {} } });
    await completeOrder(legacy.id, 'tx-l');
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } })).proUntil!.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
    await refundOrder(legacy.id, { state: -2 });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } })).proUntil!.getTime()).toBeLessThan(Date.now() + 60_000);
    expect((await passOf(u.user.id, 'cefr'))!.until.getTime()).toBe(one);
  });
});

describe("Stars: imtihon Pro'si", () => {
  const base = { tier: 'pro' as const, currency: 'XTR', isRecurring: true, subscriptionExpiresAt: null, raw: { x: 1 } };
  it("oylik obuna: yangi — imtihon Pro'si; uzaytirish — o'sha imtihon shartnomasi; qaytarish — o'sha imtihon qisqaradi; eski invoys — umumiy Pro", async () => {
    const u = await makeUser();
    const r1 = await applyStarsPayment({ ...base, userId: u.user.id, plan: 'monthly', exam: 'ielts', discountPct: 0, chargeId: 'c1', amount: 250, isFirstRecurring: true });
    expect(r1.duplicate).toBe(false);
    await applyStarsPayment({ ...base, userId: u.user.id, plan: 'monthly', exam: 'sat', discountPct: 30, chargeId: 'c2', amount: 175, isFirstRecurring: true });
    // IELTS uzaytirildi — SAT shartnomasi emas
    await applyStarsPayment({ ...base, userId: u.user.id, plan: 'monthly', exam: 'ielts', discountPct: 0, chargeId: 'c3', amount: 250, isFirstRecurring: false });
    const subs = await prisma.subscription.findMany({ where: { userId: u.user.id }, orderBy: { createdAt: 'asc' } });
    expect(subs.map((s) => [s.exam, s.days])).toEqual([['ielts', 60], ['sat', 30]]);
    expect((await passOf(u.user.id, 'ielts'))!.until.getTime()).toBeGreaterThan(Date.now() + 59 * DAY);
    const sat = await prisma.payment.findUniqueOrThrow({ where: { providerTxId: 'c2' } });
    expect(sat.rawPayload).toMatchObject({ exam: 'sat', discountPct: 30 });
    await markRefunded(sat.id);
    expect((await passOf(u.user.id, 'sat'))!.until.getTime()).toBeLessThan(Date.now() + 60_000);
    expect((await passOf(u.user.id, 'ielts'))!.until.getTime()).toBeGreaterThan(Date.now() + 59 * DAY);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } })).proUntil).toBeNull();

    await applyStarsPayment({ ...base, userId: u.user.id, plan: 'yearly', exam: null, discountPct: 0, chargeId: 'c4', amount: 2000, isRecurring: false, isFirstRecurring: false });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.user.id } })).proUntil!.getTime()).toBeGreaterThan(Date.now() + 364 * DAY);
  });
});

describe('Profil: GET /api/me/payments', () => {
  it("faqat o'z to'lovlari; rawPayload va to'liq tranzaksiya raqami yo'q; qaytarilgan — refunded; eski — «Barcha imtihonlar»", async () => {
    const u = await makeUser();
    const other = await makeUser();
    await completeOrder((await checkout(u.auth, 'sat')).body.orderId, 'payme-tx-secret-0123456789');
    const ielts = await checkout(u.auth, 'ielts');
    await completeOrder(ielts.body.orderId, 'payme-tx-ielts-abcdef');
    await refundOrder(ielts.body.orderId, { state: -2 });
    await prisma.payment.create({ data: { userId: u.user.id, provider: 'click', providerTxId: 'click:legacy-777777', plan: 'yearly', amount: 249_000, currency: 'UZS', status: 'paid', rawPayload: { secret: 'RAW-SECRET' }, createdAt: new Date(Date.now() - 10 * DAY) } });
    await prisma.payment.create({ data: { userId: other.user.id, provider: 'payme', providerTxId: 'payme:other-1', plan: 'monthly', amount: 1, currency: 'UZS', status: 'paid', rawPayload: {} } });

    const r = await api(app, 'GET', '/api/me/payments', u.auth);
    expect(r.status).toBe(200);
    const text = JSON.stringify(r.body);
    expect(text).not.toContain('rawPayload');
    expect(text).not.toContain('RAW-SECRET');
    expect(text).not.toContain('payme-tx-secret');
    expect(text).not.toContain('other-1');
    expect(r.body.items).toHaveLength(3);
    const [i1, i2, i3] = r.body.items;
    expect(i1).toMatchObject({ exam: 'ielts', examTitle: 'IELTS', status: 'refunded', discountPct: 30, amount: 24_400, provider: 'payme' });
    expect(i1.refundedAt).toEqual(expect.any(String));
    expect(i2).toMatchObject({ exam: 'sat', examTitle: 'SAT', status: 'paid', discountPct: 0, txMasked: '••••456789', currency: 'UZS' });
    expect(i2.periodTo).toEqual(expect.any(String));
    expect(i3).toMatchObject({ exam: null, examTitle: 'Barcha imtihonlar', plan: 'yearly', provider: 'click', status: 'paid' });
    expect(r.body.active).toEqual([expect.objectContaining({ exam: 'sat', examTitle: 'SAT', source: 'payme', daysLeft: 30 })]);
    expect(r.body.nextCursor).toBeNull();
  });

  it("20 tadan sahifalanadi; begona cursor — 404; umumiy (bonus) Pro — «Barcha imtihonlar»", async () => {
    const u = await makeUser({ pro: true });
    for (let i = 0; i < 23; i++) {
      await prisma.payment.create({ data: { userId: u.user.id, provider: 'stars', providerTxId: `ch-${i}`, plan: 'monthly', exam: 'sat', amount: 250, currency: 'XTR', status: 'paid', rawPayload: {}, createdAt: new Date(Date.now() - i * 60_000) } });
    }
    const p1 = await api(app, 'GET', '/api/me/payments', u.auth);
    expect(p1.body.items).toHaveLength(20);
    expect(p1.body.active).toEqual([expect.objectContaining({ exam: null, examTitle: 'Barcha imtihonlar', source: 'bonus' })]);
    const p2 = await api(app, 'GET', `/api/me/payments?cursor=${p1.body.nextCursor}`, u.auth);
    expect(p2.body.items).toHaveLength(3);
    expect(p2.body.nextCursor).toBeNull();
    expect(new Set([...p1.body.items, ...p2.body.items].map((x: { id: string }) => x.id)).size).toBe(23);
    const other = await makeUser();
    expect((await api(app, 'GET', `/api/me/payments?cursor=${p1.body.nextCursor}`, other.auth)).status).toBe(404);
  });
});

describe("admin: imtihon Pro'si berish", () => {
  it("owner N kun beradi (audit yoziladi); foydalanuvchi sahifasida imtihon Pro'lari; milliy — 400; content roli — 403", async () => {
    await prisma.adminUser.deleteMany();
    const mk = async (role: 'owner' | 'content') => {
      const a = await prisma.adminUser.create({ data: { email: `${role}-ep@marra.test`, name: role, role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
      return { authorization: `Bearer ${signAdminToken(a.id, role)}` };
    };
    const owner = await mk('owner');
    const u = await makeUser();
    const r = await api(app, 'POST', `/api/admin/users/${u.user.id}/exam-pass`, owner, { exam: 'ielts', days: 10 });
    expect(r.status).toBe(200);
    expect(await hasExamPro(u.user, 'ielts')).toBe(true);
    expect(await hasExamPro(u.user, 'sat')).toBe(false);
    expect(await prisma.auditLog.count({ where: { action: 'grant_exam_pass', entityId: u.user.id } })).toBe(1);
    const d = await api(app, 'GET', `/api/admin/users/${u.user.id}`, owner);
    expect(d.body.isPro).toBe(true);
    expect(d.body.examPasses).toEqual([{ exam: 'ielts', until: expect.any(String), active: true }]);
    expect((await api(app, 'POST', `/api/admin/users/${u.user.id}/exam-pass`, owner, { exam: 'milliy', days: 10 })).status).toBe(400);
    expect((await api(app, 'POST', `/api/admin/users/${u.user.id}/exam-pass`, await mk('content'), { exam: 'sat', days: 10 })).status).toBe(403);
    // to'liq bekor qilish imtihon Pro'larini ham yopadi
    expect((await api(app, 'DELETE', `/api/admin/users/${u.user.id}/premium`, owner)).status).toBe(200);
    expect(await hasExamPro(u.user, 'ielts')).toBe(false);
  });
});
