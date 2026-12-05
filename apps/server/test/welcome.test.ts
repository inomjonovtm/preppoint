/**
 * Yangi foydalanuvchiga sovg'a Pro: bir marta (Telegram ID bo'yicha), sozlama 0 / o'chiq bo'lsa berilmaydi,
 * mavjud Pro muddatiga qo'shiladi, aksiya sanalari ishlaydi, ro'yxatdan o'tishda avtomatik beriladi,
 * tugashidan oldin bir marta eslatma yuboriladi. DB — xotiradagi soxta jadvallar.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({
  users: [] as Row[],
  grants: [] as Row[],
  subs: [] as Row[],
  settings: {} as Record<string, number | string | boolean>,
}));
const notes = vi.hoisted(() => [] as { userId: string; text: unknown; params?: Record<string, unknown> }[]);

vi.mock('../src/db', () => {
  const byId = (id: unknown) => db.users.find((u) => u.id === id);
  const user = {
    findUnique: async ({ where }: { where: Row }) => {
      const u = where.id ? byId(where.id) : db.users.find((x) => x.telegramId === where.telegramId);
      return u ? { ...u } : null;
    },
    findUniqueOrThrow: async ({ where }: { where: Row }) => ({ ...byId(where.id)! }),
    update: async ({ where, data }: { where: Row; data: Row }) => ({ ...Object.assign(byId(where.id)!, data) }),
    create: async ({ data }: { data: Row }) => {
      const u = { id: `u${db.users.length + 1}`, premiumUntil: null, proUntil: null, createdAt: new Date(), botStarted: false, botBlocked: false, ...data };
      db.users.push(u);
      return { ...u };
    },
  };
  const welcomeGrant = {
    createMany: async ({ data }: { data: Row[] }) => {
      let count = 0;
      for (const r of data) {
        if (db.grants.some((g) => g.telegramId === r.telegramId)) continue; // ON CONFLICT DO NOTHING
        db.grants.push({ remindedAt: null, createdAt: new Date(), ...r });
        count++;
      }
      return { count };
    },
    update: async ({ where, data }: { where: Row; data: Row }) => Object.assign(db.grants.find((g) => g.telegramId === where.telegramId)!, data),
    findUnique: async ({ where }: { where: Row }) => db.grants.find((g) => (where.userId ? g.userId === where.userId : g.telegramId === where.telegramId)) ?? null,
    findMany: async ({ where }: { where: { expiresAt: { gt: Date; lte: Date } } }) =>
      db.grants
        .filter((g) => g.remindedAt === null && g.userId && (g.expiresAt as Date) > where.expiresAt.gt && (g.expiresAt as Date) <= where.expiresAt.lte)
        .map((g) => ({ ...g, user: { ...byId(g.userId)! } })),
    updateMany: async ({ where, data }: { where: Row; data: Row }) => {
      const hit = db.grants.filter((g) => g.telegramId === where.telegramId && g.remindedAt === null);
      hit.forEach((g) => Object.assign(g, data));
      return { count: hit.length };
    },
  };
  const subscription = { create: async ({ data }: { data: Row }) => (db.subs.push(data), data) };
  const tx = {
    user,
    welcomeGrant,
    subscription,
    cosmetic: { findMany: async () => [] },
    userCosmetic: { createMany: async () => ({ count: 0 }) },
    $queryRaw: async () => [],
  };
  return { prisma: { ...tx, setting: { findMany: async () => [] }, $transaction: async (fn: (t: unknown) => unknown) => fn(tx) } };
});
vi.mock('../src/services/settings', () => ({
  settings: {
    num: (k: string) => Number(db.settings[k] ?? 0),
    str: (k: string) => String(db.settings[k] ?? ''),
    bool: (k: string) => db.settings[k] === true,
    isSet: () => false,
  },
  maintenanceExempt: () => false,
}));
vi.mock('../src/services/events', () => ({ track: vi.fn() }));
vi.mock('../src/services/notifications', () => ({ notify: vi.fn(async (j: { userId: string; text: unknown; params?: Record<string, unknown> }) => void notes.push(j)) }));

import { activeWelcomeGift, grantWelcomePro, welcomeDays } from '../src/services/welcome';
import { findOrCreateTelegramUser } from '../src/services/users';
import { welcomeReminders } from '../src/worker/jobs';

const DAY = 86400_000;
const H = 3600_000;
/** «YYYY-MM-DD» Toshkent vaqti bo'yicha (bugundan `d` kun keyin). */
const ymd = (d: number) => new Date(Date.now() + d * DAY + 5 * H).toISOString().slice(0, 10);

function addUser(id: string, tg: number, extra: Row = {}): { id: string; telegramId: bigint } {
  const u = { id, telegramId: BigInt(tg), premiumUntil: null, proUntil: null, botStarted: true, botBlocked: false, ...extra };
  db.users.push(u);
  return { id, telegramId: u.telegramId };
}
const userOf = (id: string) => db.users.find((u) => u.id === id)!;
const daysLeft = (d: unknown) => Math.round(((d as Date).getTime() - Date.now()) / DAY);

beforeEach(() => {
  db.users = [];
  db.grants = [];
  db.subs = [];
  notes.length = 0;
  db.settings = { 'welcome.enabled': true, 'welcome.days': 2, 'welcome.startsAt': '', 'welcome.endsAt': '', 'welcome.reminder': true };
});

describe("sovg'a Pro: berish", () => {
  it('yangi foydalanuvchiga N kunlik Pro beradi (Subscription manbasi — welcome)', async () => {
    const u = addUser('A', 1001);
    const out = await grantWelcomePro(u);
    expect(out?.days).toBe(2);
    expect(daysLeft(userOf('A').proUntil)).toBe(2);
    expect(daysLeft(userOf('A').premiumUntil)).toBe(2);
    expect(db.subs).toEqual([expect.objectContaining({ userId: 'A', tier: 'pro', source: 'welcome', days: 2, provider: 'bonus' })]);
    expect(db.grants[0]).toMatchObject({ telegramId: 1001n, userId: 'A', days: 2 });
    expect((db.grants[0].expiresAt as Date).getTime()).toBe((userOf('A').proUntil as Date).getTime());
    expect(await activeWelcomeGift('A')).toMatchObject({ days: 2 });
  });

  it('bir marta: takroriy chaqiruv va qayta ro‘yxatdan o‘tish (yangi hisob, o‘sha Telegram ID) berilmaydi', async () => {
    const u = addUser('A', 1001);
    expect(await grantWelcomePro(u)).not.toBeNull();
    expect(await grantWelcomePro(u)).toBeNull();
    const again = addUser('B', 1001);
    expect(await grantWelcomePro(again)).toBeNull();
    expect(userOf('B').proUntil).toBeNull();
    expect(daysLeft(userOf('A').proUntil)).toBe(2);
    expect(db.subs).toHaveLength(1);
  });

  it('sozlama 0 yoki o‘chiq bo‘lsa berilmaydi', async () => {
    db.settings['welcome.days'] = 0;
    expect(welcomeDays()).toBe(0);
    expect(await grantWelcomePro(addUser('A', 1001))).toBeNull();
    db.settings['welcome.days'] = 3;
    db.settings['welcome.enabled'] = false;
    expect(await grantWelcomePro(addUser('B', 1002))).toBeNull();
    expect(db.grants).toHaveLength(0);
    // o'chiq paytda kelgan foydalanuvchi keyin yoqilganda ham «yangi» emas — chaqiruv faqat ro'yxatdan o'tishda bo'ladi
    db.settings['welcome.enabled'] = true;
    expect(welcomeDays()).toBe(3);
  });

  it('mavjud Pro muddatini qisqartirmaydi — ustiga qo‘shadi', async () => {
    const u = addUser('A', 1001, { premiumUntil: new Date(Date.now() + 10 * DAY), proUntil: new Date(Date.now() + 5 * DAY) });
    await grantWelcomePro(u);
    // Plus olib tashlangan: ikkala ustun bir xil — kechroq muddat ustiga qo'shiladi
    expect(daysLeft(userOf('A').proUntil)).toBe(12);
    expect(daysLeft(userOf('A').premiumUntil)).toBe(12);
  });

  it('aksiya sanalari: boshlanmagan va tugagan aksiyada berilmaydi, tugash kuni ham kiradi', async () => {
    db.settings['welcome.startsAt'] = ymd(2);
    expect(welcomeDays()).toBe(0);
    db.settings['welcome.startsAt'] = ymd(-3);
    db.settings['welcome.endsAt'] = ymd(-1);
    expect(welcomeDays()).toBe(0);
    db.settings['welcome.endsAt'] = ymd(0);
    expect(welcomeDays()).toBe(2);
    expect(await grantWelcomePro(addUser('A', 1001))).not.toBeNull();
  });
});

describe("sovg'a Pro: ro'yxatdan o'tish", () => {
  it('findOrCreateTelegramUser yangi hisobga sovg‘ani beradi va yangilangan hisobni qaytaradi; qaytgan foydalanuvchiga — yo‘q', async () => {
    const first = await findOrCreateTelegramUser({ id: 777, first_name: 'Ali' });
    expect(first.isNew).toBe(true);
    expect(first.user.proUntil).toBeInstanceOf(Date);
    expect(daysLeft(first.user.proUntil)).toBe(2);
    const back = await findOrCreateTelegramUser({ id: 777, first_name: 'Ali' });
    expect(back.isNew).toBe(false);
    expect(db.grants).toHaveLength(1);
    expect(db.subs).toHaveLength(1);
  });
});

describe("sovg'a Pro: tugash eslatmasi", () => {
  it('~12 soat qolganda bir marta yuboriladi; sotib olganlarga va o‘chiq sozlamada — yo‘q', async () => {
    const now = new Date();
    addUser('A', 1, { proUntil: new Date(now.getTime() + 10 * H) });
    addUser('B', 2, { proUntil: new Date(now.getTime() + 40 * DAY) }); // sovg'adan keyin sotib olgan
    addUser('C', 3, { proUntil: new Date(now.getTime() + 30 * H) }); // hali erta
    db.grants.push(
      { telegramId: 1n, userId: 'A', days: 2, expiresAt: new Date(now.getTime() + 10 * H), remindedAt: null },
      { telegramId: 2n, userId: 'B', days: 2, expiresAt: new Date(now.getTime() + 11 * H), remindedAt: null },
      { telegramId: 3n, userId: 'C', days: 2, expiresAt: new Date(now.getTime() + 30 * H), remindedAt: null },
    );
    expect(await welcomeReminders(now)).toBe(1);
    expect(notes).toEqual([expect.objectContaining({ userId: 'A', text: 'welcome_pro_ending', params: { hours: 10 } })]);
    expect(await welcomeReminders(now)).toBe(0);
    expect(notes).toHaveLength(1);

    db.settings['welcome.reminder'] = false;
    db.grants.push({ telegramId: 4n, userId: 'A', days: 2, expiresAt: new Date(now.getTime() + 5 * H), remindedAt: null });
    expect(await welcomeReminders(now)).toBe(0);
  });
});
