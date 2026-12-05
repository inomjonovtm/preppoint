import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';

/**
 * Xavfsizlik tekshiruvlari (bazasiz): DEV_AUTH himoyasi, Payme/Uzum webhook'larida autentifikatsiya va
 * bitta buyurtmani parallel ikki tranzaksiya band qila olmasligi.
 */

type Order = Record<string, unknown> & { id: string; provider: string; status: string; amount: number; providerTxId: string | null };
const h = vi.hoisted(() => ({ orders: [] as Record<string, unknown>[], settings: new Map<string, string>() }));

vi.mock('../src/db', () => {
  const orders = () => h.orders as Order[];
  const match = (o: Order, where: Record<string, unknown>): boolean =>
    Object.entries(where).every(([k, v]) => {
      if (k === 'OR') return (v as Record<string, unknown>[]).some((w) => match(o, w));
      return o[k] === v;
    });
  // o'qish — o'qilgan paytdagi nusxa (baza kabi) va biroz kechikadi: parallel so'rovlar haqiqatan aralashib ishlaydi
  // (tekshiruv → yozish orasidagi poyga)
  const read = async <T,>(row: T | undefined): Promise<T | null> => {
    const snap = row ? { ...row } : null;
    await new Promise((r) => setTimeout(r, 5));
    return snap;
  };
  return {
    prisma: {
      paymentOrder: {
        findUnique: async ({ where }: { where: { id: string } }) => read(orders().find((o) => o.id === where.id)),
        findUniqueOrThrow: async ({ where }: { where: { id: string } }) => {
          const o = orders().find((x) => x.id === where.id);
          if (!o) throw Object.assign(new Error('nf'), { code: 'P2025' });
          return o;
        },
        findFirst: async ({ where }: { where: Record<string, unknown> }) => read(orders().find((o) => match(o, where))),
        updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          const hit = orders().filter((o) => match(o, where));
          hit.forEach((o) => Object.assign(o, data));
          return { count: hit.length };
        },
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => Object.assign(orders().find((o) => o.id === where.id)!, data),
      },
    },
  };
});
vi.mock('../src/services/settings', () => ({
  settings: { str: (k: string) => h.settings.get(k) ?? '', bool: (k: string) => h.settings.get(k) === 'true', num: () => 0 },
}));
vi.mock('../src/services/payments', () => ({
  providerReady: () => true,
  paymeTester: (id: bigint) => (h.settings.get('pay.payme.testers') ?? '').split(',').includes(String(id)),
  completeOrder: vi.fn(),
  cancelOrder: vi.fn(),
  refundOrder: vi.fn(),
}));

import { checkConfig, config } from '../src/config';
import { payRoutes } from '../src/api/routes/pay';

describe('DEV_AUTH himoyasi', () => {
  it('productionda DEV_AUTH bilan ishga tushmaydi', () => {
    expect(() => checkConfig({ ...config, NODE_ENV: 'production', DEV_AUTH: true })).toThrow(/DEV_AUTH/);
  });
  it("NODE_ENV unutilgan bo'lsa ham webhook rejimida DEV_AUTH rad etiladi", () => {
    expect(() => checkConfig({ ...config, NODE_ENV: 'development', DEV_AUTH: true, BOT_MODE: 'webhook' })).toThrow(/DEV_AUTH/);
  });
  it('lokal ishlab chiqishda (polling/off) DEV_AUTH ruxsat etiladi', () => {
    expect(() => checkConfig({ ...config, NODE_ENV: 'development', DEV_AUTH: true, BOT_MODE: 'off' })).not.toThrow();
  });
});

describe("to'lov webhook'lari", () => {
  let app: FastifyInstance;
  const basic = (s: string) => `Basic ${Buffer.from(s).toString('base64')}`;
  const payme = (method: string, params: Record<string, unknown>, auth = basic('Paycom:payme-secret-key')) =>
    app.inject({ method: 'POST', url: '/pay/payme', headers: { authorization: auth }, payload: { id: 1, method, params } });
  const uzum = (step: string, body: Record<string, unknown>, auth = basic('uzum-login:uzum-pass')) =>
    app.inject({ method: 'POST', url: `/pay/uzum/${step}`, headers: { authorization: auth }, payload: body });

  beforeAll(async () => {
    app = Fastify();
    await app.register(payRoutes);
    await app.ready();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    h.settings = new Map([
      ['pay.payme.key', 'payme-secret-key'],
      ['pay.uzum.serviceId', '777'],
      ['pay.uzum.login', 'uzum-login'],
      ['pay.uzum.password', 'uzum-pass'],
    ]);
    h.orders = [
      { id: 'o-payme', provider: 'payme', status: 'pending', amount: 10_000, providerTxId: null, state: 0, createTime: null, data: {}, user: { telegramId: 42n } },
      { id: 'o-uzum', provider: 'uzum', status: 'pending', amount: 10_000, providerTxId: null, state: 0, createTime: null },
    ];
  });

  it("Payme: noto'g'ri yoki yo'q Basic kaliti rad etiladi (-32504)", async () => {
    for (const auth of [basic('Paycom:wrong-key'), basic('Paycom:'), 'Bearer x', '']) {
      const res = await payme('CheckPerformTransaction', { amount: 1_000_000, account: { order_id: 'o-payme' } }, auth);
      expect(res.json().error.code).toBe(-32504);
    }
  });

  it("Payme: summa buyurtmanikidan farq qilsa rad etiladi", async () => {
    const res = await payme('CheckPerformTransaction', { amount: 100, account: { order_id: 'o-payme' } });
    expect(res.json().error.code).toBe(-31001);
  });

  it('Payme: bitta buyurtmani ikkinchi tranzaksiya band qila olmaydi (parallel ham)', async () => {
    const params = (id: string) => ({ id, time: Date.now(), amount: 1_000_000, account: { order_id: 'o-payme' } });
    const [a, b] = (await Promise.all([payme('CreateTransaction', params('tx-A')), payme('CreateTransaction', params('tx-B'))])).map((r) => r.json());
    const ok = [a, b].filter((r) => r.result);
    const failed = [a, b].filter((r) => r.error);
    expect(ok).toHaveLength(1);
    expect(failed[0].error.code).toBe(-31050);
    // band qilgan tranzaksiya o'zgarmay qoladi
    const winner = a.result ? 'tx-A' : 'tx-B';
    expect(h.orders.find((o) => o.id === 'o-payme')!.providerTxId).toBe(winner);
    // takroriy CreateTransaction (o'sha id) — idempotent
    const again = await payme('CreateTransaction', params(winner));
    expect(again.json().result.state).toBe(1);
  });

  it('Payme test rejimi: sinovchi bo\'lmagan odamning buyurtmasi test kaliti bilan ham to\'lanmaydi', async () => {
    const params = { amount: 1_000_000, account: { order_id: 'o-payme' } };
    h.settings.set('pay.payme.test', 'true');
    for (const m of ['CheckPerformTransaction', 'CreateTransaction']) expect((await payme(m, { id: 'tx-T', time: 1, ...params })).json().error.code).toBe(-31050);
    h.settings.set('pay.payme.testers', '7,42');
    expect((await payme('CheckPerformTransaction', params)).json().result.allow).toBe(true);
  });

  it('Payme: chek ma\'lumotlari faqat MXIK va o\'rov kodi kiritilganda yuboriladi', async () => {
    const params = { amount: 1_000_000, account: { order_id: 'o-payme' } };
    expect((await payme('CheckPerformTransaction', params)).json().result.detail).toBeUndefined();
    h.settings.set('pay.payme.mxik', '00702001001000001');
    h.settings.set('pay.payme.packageCode', '123456');
    expect((await payme('CheckPerformTransaction', params)).json().result.detail.items[0]).toMatchObject({ price: 1_000_000, count: 1, code: '00702001001000001', package_code: '123456', vat_percent: 0 });
  });

  it("Uzum: noto'g'ri login/parol rad etiladi", async () => {
    const res = await uzum('check', { serviceId: 777, params: { order_id: 'o-uzum' } }, basic('uzum-login:wrong'));
    expect(res.statusCode).toBe(401);
    expect(res.json().errorCode).toBe('10001');
  });

  it('Uzum: band qilingan buyurtmani boshqa transId ustidan yoza olmaydi', async () => {
    const body = (transId: string) => ({ serviceId: 777, transId, amount: 1_000_000, params: { order_id: 'o-uzum' } });
    const [a, b] = await Promise.all([uzum('create', body('t-1')), uzum('create', body('t-2'))]);
    const statuses = [a.statusCode, b.statusCode].sort();
    expect(statuses).toEqual([200, 400]);
    const winner = a.statusCode === 200 ? 't-1' : 't-2';
    expect(h.orders.find((o) => o.id === 'o-uzum')!.providerTxId).toBe(winner);
  });
});
