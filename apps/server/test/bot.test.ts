import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';

/**
 * Bot ishlovchilari tarmoqsiz: yangilanishlar `bot.handleUpdate` ga beriladi, chiquvchi Bot API chaqiruvlari
 * transformer bilan ushlanadi. Tekshiriladi: /start va telefon so'rash, Stars to'lov yangilanishlari, takror yangilanish.
 */

interface FakeUser {
  id: string;
  telegramId: bigint;
  firstName: string | null;
  phone: string | null;
  botStep: string | null;
  botStarted: boolean;
  botBlocked: boolean;
  isBanned: boolean;
  premiumUntil: Date | null;
  proUntil: Date | null;
  [k: string]: unknown;
}

const h = vi.hoisted(() => ({
  users: [] as FakeUser[],
  charges: new Set<string>(),
  notes: [] as { userId: string; text: unknown }[],
  flags: {} as Record<string, boolean>,
}));

vi.mock('../src/db', () => {
  const by = (w: { id?: string; telegramId?: bigint }) => h.users.find((u) => (w.id ? u.id === w.id : u.telegramId === w.telegramId)) ?? null;
  return {
    prisma: {
      user: {
        findUnique: async ({ where }: { where: { id?: string; telegramId?: bigint } }) => (by(where) ? { ...by(where)! } : null),
        findUniqueOrThrow: async ({ where }: { where: { id?: string; telegramId?: bigint } }) => ({ ...by(where)! }),
        create: async ({ data }: { data: Partial<FakeUser> }) => {
          const u = { id: `u${h.users.length + 1}`, firstName: null, phone: null, botStep: null, botStarted: false, botBlocked: false, isBanned: false, premiumUntil: null, proUntil: null, createdAt: new Date(), settings: {}, ...data } as FakeUser;
          h.users.push(u);
          return { ...u };
        },
        update: async ({ where, data }: { where: { id: string }; data: Partial<FakeUser> }) => ({ ...Object.assign(by(where)!, data) }),
        updateMany: async ({ where, data }: { where: { telegramId?: bigint }; data: Partial<FakeUser> }) => {
          const hit = h.users.filter((u) => where.telegramId === undefined || u.telegramId === where.telegramId);
          hit.forEach((u) => Object.assign(u, data));
          return { count: hit.length };
        },
      },
      welcomeGrant: { findFirst: async () => null, findUnique: async () => null },
      subscription: { findMany: async () => [] },
      payment: { findUnique: async () => null },
      botContent: { findMany: async () => [] },
    },
  };
});
vi.mock('../src/services/settings', () => ({
  settings: { bool: (k: string) => h.flags[k] === true, str: () => '', num: (k: string) => (k === 'pay.stars.proMonthly' ? 250 : k === 'pay.stars.proYearly' ? 2000 : 0), isSet: () => false },
  botToken: () => '123456:TEST_TOKEN_TEST_TOKEN_TEST_TOKEN_TEST',
  botUsername: () => 'marra_bot',
  miniAppShortName: () => 'app',
  loadSettings: async () => undefined,
}));
vi.mock('../src/services/events', () => ({ track: () => undefined }));
vi.mock('../src/services/welcome', () => ({ safeGrantWelcomePro: async () => null, recentWelcomeGift: async () => null }));
vi.mock('../src/services/notifications', () => ({
  notify: async (j: { userId: string; text: unknown }) => void h.notes.push(j),
  setNotificationSender: () => undefined,
  BotBlockedError: class extends Error {},
}));
vi.mock('../src/services/subscription', async (orig) => ({
  ...(await orig<typeof import('../src/services/subscription')>()),
  applyStarsPayment: async (p: { chargeId: string }) => {
    if (h.charges.has(p.chargeId)) return { duplicate: true };
    h.charges.add(p.chargeId);
    return { duplicate: false, premiumUntil: new Date('2027-01-05T00:00:00Z'), renewal: false, superseded: null };
  },
  markRefunded: async () => null,
}));

import { getBot } from '../src/bot/bot';
import { menuItemOf, stripEmoji } from '../src/bot/ui';

type Call = { method: string; payload: Record<string, unknown> };
let bot: Bot;
const calls: Call[] = [];
let updateId = 5000;
const of = (method: string) => calls.filter((c) => c.method === method);
const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });
function msg(text: string, userId = 42, extra: Record<string, unknown> = {}): Update {
  const m = /^\/\w+/.exec(text);
  return {
    update_id: updateId++,
    message: { message_id: updateId, date: Math.floor(Date.now() / 1000), chat: chat(userId), from: from(userId), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}), ...extra },
  } as Update;
}
function contact(phone: string, contactUserId: number, userId = 42): Update {
  return { update_id: updateId++, message: { message_id: updateId, date: Math.floor(Date.now() / 1000), chat: chat(userId), from: from(userId), contact: { phone_number: phone, first_name: 'Umid', user_id: contactUserId } } } as Update;
}
const sentTexts = () => of('sendMessage').map((c) => String(c.payload.text));

beforeAll(() => {
  bot = getBot()!;
  bot.botInfo = { id: 123456, is_bot: true, first_name: 'Marra', username: 'marra_bot', can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, unknown> });
    if (method === 'sendMessage') return { ok: true, result: { message_id: 1, date: 0, chat: chat(1) } } as never;
    if (method === 'createInvoiceLink') return { ok: true, result: 'https://t.me/$invoice_test' } as never;
    return { ok: true, result: true } as never;
  });
});

beforeEach(() => {
  h.users.length = 0;
  h.charges.clear();
  h.notes.length = 0;
  h.flags = {};
  calls.length = 0;
});

describe("/start va telefon raqami", () => {
  it("yangi foydalanuvchi (telefon majburiy emas): raqam so'ralmaydi — qisqa salom, «Bepul testni boshlash» va tekin menyu", async () => {
    await bot.handleUpdate(msg('/start'));
    const u = h.users[0];
    expect(u.botStarted).toBe(true);
    expect(u.botStep).toBe('done');
    const markups = of('sendMessage').map((c) => c.payload.reply_markup as { keyboard?: { text: string; request_contact?: boolean }[][]; inline_keyboard?: { text: string }[][] });
    expect(markups.flatMap((r) => r?.keyboard?.flat() ?? []).some((b) => b.request_contact)).toBe(false);
    expect(markups.flatMap((r) => r?.inline_keyboard?.flat() ?? []).map((b) => b.text)).toContain('📱 Bepul testni boshlash');
    expect(markups.flatMap((r) => r?.keyboard?.flat() ?? []).map((b) => b.text)).toContain('📚 Bepul daraja testi');
    expect(sentTexts().some((t) => t.includes('PrepPoint'))).toBe(true);
  });

  it("telefon majburiy bo'lsa: salom va «Raqamni yuborish» (o'z kontakti) tugmasi", async () => {
    h.flags['bot.requirePhone'] = true;
    await bot.handleUpdate(msg('/start'));
    const u = h.users[0];
    expect(u.botStarted).toBe(true);
    expect(u.botStep).toBe('phone');
    const kb = of('sendMessage').map((c) => c.payload.reply_markup as { keyboard?: { text: string; request_contact?: boolean }[][] }).find((r) => r?.keyboard);
    expect(kb?.keyboard?.flat().some((b) => b.request_contact === true)).toBe(true);
    expect(sentTexts().some((t) => t.includes('PrepPoint'))).toBe(true);
  });

  it("boshqa odamning kontakti saqlanmaydi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(contact('+998901234567', 999));
    expect(h.users[0].phone).toBeNull();
    expect(sentTexts().at(-1)).toMatch(/o'zingizning/);
  });

  it("o'z kontakti +998 ko'rinishida saqlanadi va ilovani ochish tugmasi beriladi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(contact('901234567', 42));
    expect(h.users[0].phone).toBe('+998901234567');
    expect(h.users[0].botStep).toBe('done');
    const lastKb = of('sendMessage').at(-1)!.payload.reply_markup as { inline_keyboard: { url?: string; web_app?: { url: string } }[][] };
    expect(lastKb.inline_keyboard.flat().length).toBeGreaterThan(0);
  });

  it("telefon majburiy bo'lsa havola (?start=pro) raqamdan keyin ochiladi, yo'qolmaydi", async () => {
    h.flags['bot.requirePhone'] = true;
    await bot.handleUpdate(msg('/start pro'));
    expect(sentTexts().some((t) => t.includes('PrepPoint Pro</b>'))).toBe(false);
    expect(h.users[0].botStep).toBe('phone');
    await bot.handleUpdate(contact('+998901234567', 42));
    expect(sentTexts().at(-1)).toContain('PrepPoint Pro</b>');
  });

  it("«Keyinroq» — bosqich «later», ilova baribir ochiladi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(msg('Keyinroq'));
    expect(h.users[0].botStep).toBe('later');
    expect(h.users[0].phone).toBeNull();
  });

  it("raqami bor foydalanuvchiga qayta so'ralmaydi; pastki menyu qayta ko'rsatiladi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(contact('+998901234567', 42));
    calls.length = 0;
    await bot.handleUpdate(msg('/start'));
    const kbs = of('sendMessage').map((c) => c.payload.reply_markup as { keyboard?: { text: string; request_contact?: boolean }[][] }).filter((r) => r?.keyboard);
    // raqam so'ralmaydi (kontakt tugmasi yo'q), lekin menyu (Test ishlash, Takrorlash…) tiklanadi —
    // klaviaturani yopib qo'ygan yoki boshqa qurilmadan kirgan foydalanuvchi bo'limlarni yo'qotmasin
    expect(kbs.flatMap((r) => r.keyboard!.flat()).some((b) => b.request_contact)).toBe(false);
    // tekin foydalanuvchi menyusi (qattiq paywall): reja, takrorlash, natijalar Pro devoriga olib borardi — yo'q
    expect(kbs.flatMap((r) => r.keyboard!.flat()).map((b) => b.text)).toEqual(['📚 Bepul daraja testi', '📱 Ilovani ochish', '💎 Pro', "📞 Bog'lanish", '❓ Yordam']);
    // pastki klaviaturada web_app tugma yo'q (u Mini App'ni initData'siz ochadi)
    expect(kbs.flatMap((r) => r.keyboard!.flat()).some((b) => 'web_app' in b)).toBe(false);
    expect(sentTexts().at(-1)).toContain('Xush kelibsiz');
  });

  it('bloklangan foydalanuvchiga pastki menyu olinadi', async () => {
    await bot.handleUpdate(msg('/start'));
    h.users[0].isBanned = true;
    calls.length = 0;
    await bot.handleUpdate(msg('/test'));
    expect((of('sendMessage').at(-1)!.payload.reply_markup as { remove_keyboard?: boolean }).remove_keyboard).toBe(true);
  });

  it("matndan boshqa xabar (stiker) va noma'lum tugma — javobsiz qolmaydi", async () => {
    await bot.handleUpdate(msg('/start'));
    calls.length = 0;
    await bot.handleUpdate({ update_id: updateId++, message: { message_id: 9, date: 0, chat: chat(42), from: from(42), sticker: { file_id: 's', file_unique_id: 's', type: 'regular', width: 1, height: 1, is_animated: false, is_video: false } } } as Update);
    expect(sentTexts().at(-1)).toContain('menyudan');
    await bot.handleUpdate({ update_id: updateId++, callback_query: { id: 'cq-old', from: from(42), chat_instance: 'x', data: 'old:format:button' } } as Update);
    expect(of('answerCallbackQuery').at(-1)!.payload.text).toBe('Bu tugma eskirgan.');
  });
});

describe("Stars to'lovi", () => {
  const preCheckout = (amount: number, userId: string, tg = 42): Update =>
    ({ update_id: updateId++, pre_checkout_query: { id: 'pcq1', from: from(tg), currency: 'XTR', total_amount: amount, invoice_payload: JSON.stringify({ u: userId, p: 'monthly', t: 'pro', n: 'x' }) } }) as Update;
  const paid = (charge: string, userId: string, tg = 42): Update =>
    ({
      update_id: updateId++,
      message: { message_id: updateId, date: 0, chat: chat(tg), from: from(tg), successful_payment: { currency: 'XTR', total_amount: 250, invoice_payload: JSON.stringify({ u: userId, p: 'monthly', t: 'pro', n: 'x' }), telegram_payment_charge_id: charge, provider_payment_charge_id: '' } },
    }) as Update;

  it("noto'g'ri summa rad etiladi, to'g'risi tasdiqlanadi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(preCheckout(100, 'u1'));
    expect(of('answerPreCheckoutQuery').at(-1)!.payload.ok).toBe(false);
    await bot.handleUpdate(preCheckout(250, 'u1'));
    expect(of('answerPreCheckoutQuery').at(-1)!.payload.ok).toBe(true);
  });

  it("boshqa foydalanuvchi nomidagi invoys rad etiladi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(preCheckout(250, 'u1', 77));
    expect(of('answerPreCheckoutQuery').at(-1)!.payload.ok).toBe(false);
  });

  it("bir xil to'lov ikki marta kelsa xabar bir marta yuboriladi", async () => {
    await bot.handleUpdate(msg('/start'));
    await bot.handleUpdate(paid('ch1', 'u1'));
    await bot.handleUpdate(paid('ch1', 'u1'));
    expect(h.notes.filter((n) => n.text === 'payment_success')).toHaveLength(1);
  });
});

describe('mustahkamlik', () => {
  it('bir xil yangilanish (update_id) ikki marta ishlanmaydi', async () => {
    const u = msg('/start');
    await bot.handleUpdate(u);
    const n = of('sendMessage').length;
    await bot.handleUpdate(u);
    expect(of('sendMessage').length).toBe(n);
  });
});

describe('pastki menyu yozuvlari', () => {
  it("yangi (emoji'li) va eski (emoji'siz) yozuvlar bir bo'limga olib boradi", () => {
    expect(menuItemOf('📚 Test ishlash')).toBe('test');
    expect(menuItemOf('📚 Bepul daraja testi')).toBe('test');
    expect(menuItemOf('📱 Ilovani ochish')).toBe('app');
    expect(menuItemOf('🤖 Ustoz Nur')).toBe('ustoz');
    expect(menuItemOf('Test ishlash')).toBe('test');
    expect(menuItemOf('🔁 Takrorlash')).toBe('review');
    expect(menuItemOf('Takrorlash (3)')).toBe('review');
    expect(menuItemOf('🔁 Takrorlash (12)')).toBe('review');
    expect(menuItemOf('Bugungi reja')).toBe('plan');
    expect(menuItemOf('📊 Natijalar')).toBe('results');
    expect(menuItemOf('Yordam')).toBe('help');
    expect(menuItemOf('💎 Pro')).toBe('pro');
    expect(menuItemOf("📞 Bog'lanish")).toBe('support');
    expect(menuItemOf('12')).toBeNull();
    expect(menuItemOf('Testni ishlash')).toBeNull();
    expect(stripEmoji('❤️‍🔥 Salom')).toBe('Salom');
  });

  it("/paysupport — «To'lov» mavzusidagi yozish rejimi (bekor qilish va menyu tugmalari)", async () => {
    await bot.handleUpdate(msg('/start'));
    calls.length = 0;
    await bot.handleUpdate(msg('/paysupport'));
    expect(sentTexts().at(-1)).toContain("To'lov bo'yicha murojaat");
    const kb = of('sendMessage').at(-1)!.payload.reply_markup as { inline_keyboard: { callback_data?: string }[][] };
    expect(kb.inline_keyboard.flat().map((b) => b.callback_data)).toEqual(['sx', 'mn']);
  });
});
