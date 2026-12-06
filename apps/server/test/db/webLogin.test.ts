import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import jwt from 'jsonwebtoken';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { api, resetDb } from './helpers';

/**
 * Brauzerda parolsiz kirish: POST /api/auth/web/start → bot `/start login_<token>` → «Tasdiqlash» → GET /api/auth/web/poll.
 * Tekshiriladi: to'liq oqim (yangi va mavjud foydalanuvchi), 30 kunlik JWT, muddat tugashi, bir martalik ishlatish,
 * boshqa foydalanuvchi tasdiqlay olmasligi, poll tokenni faqat bir marta qaytarishi, bekor qilish, cheklovlar,
 * Redis'da xom token saqlanmasligi va audit hodisalari.
 */

vi.mock('../../src/services/settings', async (orig) => {
  const real = await orig<typeof import('../../src/services/settings')>();
  return { ...real, botToken: () => '123456:TEST_TOKEN_TEST_TOKEN_TEST_TOKEN_TEST', botUsername: () => 'marrauzbot' };
});
vi.mock('../../src/services/notifications', () => ({
  notify: async () => undefined,
  setNotificationSender: () => undefined,
  BotBlockedError: class extends Error {},
}));

import { buildApp } from '../../src/api/app';
import { getBot } from '../../src/bot/bot';
import { describeUa } from '../../src/services/webLogin';

type Call = { method: string; payload: Record<string, any> };
let app: FastifyInstance;
let bot: Bot;
const calls: Call[] = [];
let updateId = 290_000;
let mid = 9000;
const BOT_ID = 123456;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', username: 'umid_k', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });
function msg(tg: number, text: string): Update {
  const m = /^\/\w+/.exec(text);
  return { update_id: updateId++, message: { message_id: ++mid, date: Math.floor(Date.now() / 1000), chat: chat(tg), from: from(tg), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}) } } as Update;
}
function cbq(tg: number, data: string): Update {
  return { update_id: updateId++, callback_query: { id: `cq${updateId}`, from: from(tg), chat_instance: 'x', data, message: { message_id: 1, date: 0, chat: chat(tg), text: 'x' } } } as Update;
}
const textOf = (c: Call) => String(c.payload.text ?? '');
const lastText = (tg: number) => textOf(calls.filter((c) => (c.method === 'sendMessage' || c.method === 'editMessageText') && String(c.payload.chat_id) === String(tg)).at(-1)!);
const toasts = () => calls.filter((c) => c.method === 'answerCallbackQuery').map((c) => c.payload.text as string | undefined);
function lastButtons(): string[] {
  for (let i = calls.length - 1; i >= 0; i--) {
    const kb = calls[i].payload.reply_markup?.inline_keyboard as { callback_data?: string }[][] | undefined;
    if (kb?.length) return kb.flat().map((b) => b.callback_data ?? '');
  }
  return [];
}

async function start(ip = '10.0.0.1') {
  const r = await app.inject({ method: 'POST', url: '/api/auth/web/start', headers: { 'user-agent': UA }, remoteAddress: ip });
  return { status: r.statusCode, body: JSON.parse(r.body) as any };
}
const poll = (token: string, ip = '10.0.0.1') => app.inject({ method: 'GET', url: `/api/auth/web/poll?token=${encodeURIComponent(token)}`, remoteAddress: ip }).then((r) => ({ status: r.statusCode, body: JSON.parse(r.body) as any }));

/** Botda havolani ochib, tugmalardan tasdiqlash / bekor qilish callback'larini qaytaradi. */
async function open(tg: number, token: string) {
  await bot.handleUpdate(msg(tg, `/start login_${token}`));
  const [yes, no] = lastButtons();
  return { yes, no };
}

beforeAll(async () => {
  app = await buildApp();
  bot = getBot()!;
  bot.botInfo = { id: BOT_ID, is_bot: true, first_name: 'PrepPoint', username: 'marrauzbot', can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    const p = payload as Record<string, any>;
    calls.push({ method, payload: p });
    if (method === 'sendMessage') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), text: p.text } } as never;
    return { ok: true, result: true } as never;
  });
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  calls.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
});

describe('brauzerda kirish: oqim', () => {
  it("start → bot havolasi; botda qurilma, ogohlantirish va tugmalar; tasdiqlash → poll bir marta 30 kunlik JWT beradi", async () => {
    const s = await start();
    expect(s.status).toBe(200);
    expect(s.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(s.body.botUrl).toBe(`https://t.me/marrauzbot?start=login_${s.body.token}`);
    const ttl = new Date(s.body.expiresAt).getTime() - Date.now();
    expect(ttl).toBeGreaterThan(290_000);
    expect(ttl).toBeLessThanOrEqual(300_000);
    expect((await poll(s.body.token)).body).toEqual({ status: 'pending' });

    const tg = 777_001;
    const { yes, no } = await open(tg, s.body.token);
    const prompt = lastText(tg);
    expect(prompt).toContain('Brauzerda kirish');
    expect(prompt).toContain('Chrome · Windows');
    expect(prompt).toContain("Bu siz bo'lsangiz tasdiqlang");
    expect(prompt).toContain("Agar siz hozir saytga kirmayotgan bo'lsangiz — <b>Bekor qiling</b>");
    // callback'da xom token emas (xesh id)
    expect(yes).toMatch(/^wl:y:[A-Za-z0-9_-]{43}$/);
    expect(no).toMatch(/^wl:n:/);
    expect(yes).not.toContain(s.body.token);
    expect((await poll(s.body.token)).body).toEqual({ status: 'pending' });

    await bot.handleUpdate(cbq(tg, yes));
    expect(lastText(tg)).toContain('Kirildi — brauzerga qayting');

    const ok = await poll(s.body.token);
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('ok');
    const claims = jwt.decode(ok.body.token) as { sub: string; tg: string; exp: number; iat: number };
    expect(claims.tg).toBe(String(tg));
    expect(ok.body.user.id).toBe(claims.sub);
    expect(claims.exp - claims.iat).toBe(30 * 86400);
    expect(ok.body.expiresIn).toBe(30 * 86400);
    // token ishlaydi
    const me = await api(app, 'GET', '/api/me', { authorization: `Bearer ${ok.body.token}` });
    expect(me.status).toBe(200);
    expect(me.body.id).toBe(claims.sub);

    // poll natijani faqat bir marta beradi
    expect((await poll(s.body.token)).body).toEqual({ status: 'expired' });

    // audit: botdagi tasdiqlash va saytga token berilishi
    const events = await prisma.event.findMany({ where: { userId: claims.sub, name: { in: ['web_login_confirmed', 'web_login'] } }, orderBy: { createdAt: 'asc' } });
    expect(events.map((e) => e.name).sort()).toEqual(['web_login', 'web_login_confirmed']);
    expect((events.find((e) => e.name === 'web_login')!.props as { browser: string }).browser).toBe('Chrome · Windows');
  });

  it('yangi Telegram foydalanuvchi: /start login_ hisob yaratadi, tasdiqlagach o\'sha hisobga kiradi', async () => {
    const tg = 777_002;
    expect(await prisma.user.findUnique({ where: { telegramId: BigInt(tg) } })).toBeNull();
    const s = await start();
    const { yes } = await open(tg, s.body.token);
    const user = await prisma.user.findUniqueOrThrow({ where: { telegramId: BigInt(tg) } });
    await bot.handleUpdate(cbq(tg, yes));
    const ok = await poll(s.body.token);
    expect(ok.body.status).toBe('ok');
    expect((jwt.decode(ok.body.token) as { sub: string }).sub).toBe(user.id);
  });

  it('Redis\'da xom token saqlanmaydi (faqat sha256 xeshi)', async () => {
    const s = await start();
    await open(777_003, s.body.token);
    const keys = await redis().keys('*');
    expect(keys.some((k) => k.startsWith('weblogin:'))).toBe(true);
    for (const k of keys) {
      expect(k).not.toContain(s.body.token);
      const t = await redis().type(k);
      if (t === 'hash') expect(JSON.stringify(await redis().hgetall(k))).not.toContain(s.body.token);
      if (t === 'string') expect(String(await redis().get(k))).not.toContain(s.body.token);
    }
  });
});

describe('brauzerda kirish: xavfsizlik', () => {
  it('boshqa foydalanuvchi tasdiqlay olmaydi va havolani ocha olmaydi; egasi esa tasdiqlaydi', async () => {
    const owner = 777_010;
    const stranger = 777_011;
    const s = await start();
    const { yes } = await open(owner, s.body.token);

    await bot.handleUpdate(cbq(stranger, yes));
    expect(toasts().at(-1)).toBe('Bu tasdiqlash sizga tegishli emas.');
    expect((await poll(s.body.token)).body).toEqual({ status: 'pending' });

    calls.length = 0;
    await bot.handleUpdate(msg(stranger, `/start login_${s.body.token}`));
    expect(lastText(stranger)).toContain('allaqachon ishlatilgan');
    expect(lastButtons()).toEqual([]);

    await bot.handleUpdate(cbq(owner, yes));
    const ok = await poll(s.body.token);
    expect(ok.body.status).toBe('ok');
    expect((jwt.decode(ok.body.token) as { tg: string }).tg).toBe(String(owner));
  });

  it('bir martalik: tasdiqlangandan keyin qayta bosish va havolani qayta ochish — «ishlatilgan»', async () => {
    const tg = 777_020;
    const s = await start();
    const { yes, no } = await open(tg, s.body.token);
    await bot.handleUpdate(cbq(tg, yes));
    await bot.handleUpdate(cbq(tg, no));
    expect(lastText(tg)).toContain('allaqachon ishlatilgan');
    await bot.handleUpdate(cbq(tg, yes));
    expect(lastText(tg)).toContain('allaqachon ishlatilgan');
    await bot.handleUpdate(msg(tg, `/start login_${s.body.token}`));
    expect(lastText(tg)).toContain('allaqachon ishlatilgan');
    expect((await poll(s.body.token)).body.status).toBe('ok');
    // olingandan keyin — havola yo'q
    await bot.handleUpdate(msg(tg, `/start login_${s.body.token}`));
    expect(lastText(tg)).toContain('muddati tugagan');
    expect((await poll(s.body.token)).body).toEqual({ status: 'expired' });
  });

  it("parallel ikki poll: token faqat bittasiga beriladi", async () => {
    const tg = 777_025;
    const s = await start();
    const { yes } = await open(tg, s.body.token);
    await bot.handleUpdate(cbq(tg, yes));
    const rs = await Promise.all([poll(s.body.token), poll(s.body.token), poll(s.body.token)]);
    expect(rs.filter((r) => r.body.status === 'ok')).toHaveLength(1);
    expect(rs.filter((r) => r.body.status === 'expired')).toHaveLength(2);
  });

  it('bekor qilish: poll «cancelled», keyin tasdiqlab bo\'lmaydi', async () => {
    const tg = 777_030;
    const s = await start();
    const { yes, no } = await open(tg, s.body.token);
    await bot.handleUpdate(cbq(tg, no));
    expect(lastText(tg)).toContain('bekor qilindi');
    await bot.handleUpdate(cbq(tg, yes));
    expect(lastText(tg)).toContain('allaqachon ishlatilgan');
    expect((await poll(s.body.token)).body).toEqual({ status: 'cancelled' });
    expect((await poll(s.body.token)).body).toEqual({ status: 'expired' });
  });

  it('muddat: 5 daqiqadan keyin poll «expired», botda havola ochilmaydi va tasdiqlab bo\'lmaydi', async () => {
    const tg = 777_040;
    const s = await start();
    const { yes } = await open(tg, s.body.token);
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 301_000 });
    await bot.handleUpdate(cbq(tg, yes));
    expect(lastText(tg)).toContain('muddati tugagan');
    expect((await poll(s.body.token)).body).toEqual({ status: 'expired' });
    const s2 = await start();
    vi.setSystemTime(Date.now() + 301_000);
    calls.length = 0;
    await bot.handleUpdate(msg(tg, `/start login_${s2.body.token}`));
    expect(lastText(tg)).toContain('muddati tugagan');
    expect(lastButtons()).toEqual([]);
  });

  it("noto'g'ri yoki noma'lum token: poll «expired», bot «muddati tugagan»", async () => {
    expect((await poll('abc')).body).toEqual({ status: 'expired' });
    expect((await poll('A'.repeat(43))).body).toEqual({ status: 'expired' });
    await bot.handleUpdate(msg(777_050, `/start login_${'B'.repeat(43)}`));
    expect(lastText(777_050)).toContain('muddati tugagan');
    await bot.handleUpdate(cbq(777_050, `wl:y:${'C'.repeat(43)}`));
    expect(lastText(777_050)).toContain('muddati tugagan');
  });
});

describe('brauzerda kirish: cheklovlar', () => {
  it('start — IP bo\'yicha 10 daqiqada 20 ta, keyin 429 (boshqa IP — ruxsat)', async () => {
    for (let i = 0; i < 20; i++) expect((await start('10.0.0.9')).status).toBe(200);
    expect((await start('10.0.0.9')).status).toBe(429);
    expect((await start('10.0.0.10')).status).toBe(200);
  });

  it('poll — bitta token bo\'yicha daqiqasiga 90 ta, keyin 429', async () => {
    const s = await start();
    for (let i = 0; i < 90; i++) expect((await poll(s.body.token)).status).toBe(200);
    expect((await poll(s.body.token)).status).toBe(429);
    // boshqa token cheklanmagan
    const s2 = await start();
    expect((await poll(s2.body.token)).status).toBe(200);
  });

  it('bot — bitta Telegram foydalanuvchi 10 daqiqada 20 marta havola ochishi / bosishi mumkin', async () => {
    const tg = 777_060;
    for (let i = 0; i < 20; i++) await bot.handleUpdate(msg(tg, `/start login_${'D'.repeat(43)}`));
    const s = await start();
    calls.length = 0;
    await bot.handleUpdate(msg(tg, `/start login_${s.body.token}`));
    expect(lastButtons()).toEqual([]);
  });
});

describe('chiqish va yordamchilar', () => {
  it('POST /api/auth/logout — tokenli va tokensiz 200 (holatsiz JWT)', async () => {
    expect((await api(app, 'POST', '/api/auth/logout', {})).body).toEqual({ ok: true });
    const s = await start();
    const { yes } = await open(777_070, s.body.token);
    await bot.handleUpdate(cbq(777_070, yes));
    const ok = await poll(s.body.token);
    expect((await api(app, 'POST', '/api/auth/logout', { authorization: `Bearer ${ok.body.token}` })).body).toEqual({ ok: true });
  });

  it('describeUa: asosiy brauzer va tizimlar', () => {
    expect(describeUa(UA)).toBe('Chrome · Windows');
    expect(describeUa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')).toBe('Safari · iPhone');
    expect(describeUa('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toBe('Chrome · Android');
    expect(describeUa('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:132.0) Gecko/20100101 Firefox/132.0')).toBe('Firefox · macOS');
    expect(describeUa('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('Edge · Windows');
    expect(describeUa('')).toBe("Noma'lum brauzer · noma'lum tizim");
  });
});
