import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { importFromDavra } from '../../scripts/import-from-davra';
import { resetDb } from './helpers';

/** Davra bazasi o'rnida — xuddi shu jadval nomlari bilan alohida test bazasi. */
const base = process.env.DATABASE_URL!;
const srcUrl = base.replace(/\/([^/?]+)(\?|$)/, '/$1_davra$2');
let src: PrismaClient;

beforeAll(async () => {
  const admin = new PrismaClient({ datasourceUrl: base.replace(/\/[^/?]+(\?|$)/, '/postgres$1') });
  const db = new URL(srcUrl).pathname.slice(1);
  const rows = await admin.$queryRawUnsafe<unknown[]>(`SELECT 1 FROM pg_database WHERE datname = '${db}'`);
  if (!rows.length) await admin.$executeRawUnsafe(`CREATE DATABASE "${db}"`);
  await admin.$disconnect();
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: srcUrl }, stdio: 'pipe' });
  src = new PrismaClient({ datasourceUrl: srcUrl });
}, 120_000);

afterAll(async () => {
  await src?.$disconnect();
});

beforeEach(async () => {
  await resetDb();
  await src.$executeRawUnsafe('TRUNCATE payment_orders, payments, subscriptions, users, settings RESTART IDENTITY CASCADE');
  const u = await src.user.create({ data: { telegramId: 777001n, firstName: 'Ali', username: 'ali' } });
  const u2 = await src.user.create({ data: { telegramId: 777002n, firstName: 'Vali' } });
  await src.setting.createMany({
    data: [
      { key: 'pay.payme.key', value: 'prod-key-xyz' },
      { key: 'pay.payme.merchantId', value: 'm-123' },
      { key: 'pay.payme.enabled', value: true },
      { key: 'pay.payme.proMonthly', value: 24900 },
      { key: 'app.supportUsername', value: 'davra_support' },
      { key: 'game.something', value: 1 },
    ],
  });
  await src.paymentOrder.createMany({
    data: [
      { id: 'ord_paid', userId: u.id, provider: 'payme', plan: 'monthly', amount: 24900, status: 'paid', providerTxId: 'tx-1', state: 2, createTime: new Date('2026-11-20'), performTime: new Date('2026-11-20') },
      { id: 'ord_cancel', userId: u2.id, provider: 'payme', plan: 'yearly', amount: 249000, status: 'cancelled', providerTxId: 'tx-2', state: -1, reason: 4 },
      { id: 'ord_untouched', userId: u2.id, provider: 'payme', plan: 'monthly', amount: 24900 },
    ],
  });
});

describe("Davra'dan import (Payme sozlamalari va tranzaksiyalari)", () => {
  it("pay.* va qo'llab-quvvatlash sozlamalari ko'chadi, boshqalari yo'q", async () => {
    const r = await importFromDavra(src, prisma);
    expect(r.settings).toBe(5);
    const keys = (await prisma.setting.findMany()).map((s) => s.key).sort();
    expect(keys).toEqual(['app.supportUsername', 'pay.payme.enabled', 'pay.payme.key', 'pay.payme.merchantId', 'pay.payme.proMonthly']);
    expect((await prisma.setting.findUniqueOrThrow({ where: { key: 'pay.payme.key' } })).value).toBe('prod-key-xyz');
  });

  it("Marra'da allaqachon o'rnatilgan sozlama ustidan yozilmaydi", async () => {
    await prisma.setting.create({ data: { key: 'pay.payme.proMonthly', value: 29000 } });
    const r = await importFromDavra(src, prisma);
    expect(r.settings).toBe(4);
    expect((await prisma.setting.findUniqueOrThrow({ where: { key: 'pay.payme.proMonthly' } })).value).toBe(29000);
  });

  it("tranzaksiyasi bor buyurtmalar o'sha id bilan ko'chadi; foydalanuvchilar Telegram ID bo'yicha (Pro berilmaydi)", async () => {
    const r = await importFromDavra(src, prisma);
    expect(r.orders).toBe(2);
    const o = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: 'ord_paid' }, include: { user: true } });
    expect(o).toMatchObject({ provider: 'payme', providerTxId: 'tx-1', state: 2, status: 'paid', amount: 24900, paymentId: null });
    expect(o.user.telegramId).toBe(777001n);
    expect(o.user.proUntil).toBeNull();
    expect(await prisma.paymentOrder.findUnique({ where: { id: 'ord_untouched' } })).toBeNull();
    expect(await prisma.paymentOrder.findUniqueOrThrow({ where: { id: 'ord_cancel' } })).toMatchObject({ state: -1, reason: 4 });
  });

  it('qayta ishga tushirish xavfsiz (idempotent), mavjud foydalanuvchi qayta ishlatiladi', async () => {
    await prisma.user.create({ data: { telegramId: 777001n, firstName: 'Ali (Marra)' } });
    await importFromDavra(src, prisma);
    const again = await importFromDavra(src, prisma);
    expect(again).toMatchObject({ settings: 0, orders: 0 });
    expect(await prisma.user.count()).toBe(2);
    expect(await prisma.paymentOrder.count()).toBe(2);
  });
});
