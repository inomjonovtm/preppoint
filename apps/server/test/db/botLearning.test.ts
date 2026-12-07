import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { makeUser, resetDb, subjectId } from './helpers';

/**
 * Botda: «Takrorlash» (xatolar daftari), «Savolda xato bor» shikoyati, taklif havolasi (/start ref_…, /taklif).
 * Haqiqiy baza; services/{review,referral,reports} hali yozilmagan bo'lsa — learningFakes dagi o'rinbosarlar.
 */

vi.mock('../../src/services/settings', async (orig) => ({
  ...(await orig<typeof import('../../src/services/settings')>()),
  botToken: () => '123456:TEST_TOKEN_TEST_TOKEN_TEST_TOKEN_TEST',
  botUsername: () => 'marrauzbot',
}));
vi.mock('../../src/services/notifications', () => ({
  notify: async () => undefined,
  setNotificationSender: () => undefined,
  BotBlockedError: class extends Error {},
}));
vi.mock('../../src/services/review', async (orig) => {
  const { pick, fakeReview } = await import('./learningFakes');
  return pick(await orig<typeof import('../../src/services/review')>(), (m) => m.reviewSummary('nobody'), fakeReview as never);
});
vi.mock('../../src/services/referral', async (orig) => {
  const { pick, fakeReferral } = await import('./learningFakes');
  const real = await orig<typeof import('../../src/services/referral')>();
  const chosen = await pick(real, (m) => m.attachReferrer('nobody', 'nocode'), fakeReferral as never);
  return { ...chosen, attachReferrer: vi.fn(chosen.attachReferrer) };
});
vi.mock('../../src/services/reports', async (orig) => {
  const { pick, fakeReports } = await import('./learningFakes');
  return pick(await orig<typeof import('../../src/services/reports')>(), (m) => m.reportQuestion('nobody', 'noquestion', { reason: 'other' }), fakeReports as never);
});

import { getBot } from '../../src/bot/bot';
import { attachReferrer } from '../../src/services/referral';

type Call = { method: string; payload: Record<string, any> };
let bot: Bot;
const calls: Call[] = [];
let updateId = 190_000;
let mid = 100;

const of = (method: string) => calls.filter((c) => c.method === method);
const texts = () => calls.filter((c) => c.method === 'sendMessage' || c.method === 'editMessageText').map((c) => String(c.payload.text));
const captions = () => calls.filter((c) => c.payload.caption !== undefined).map((c) => String(c.payload.caption));
const allOutput = () => [...texts(), ...captions()].join('\n---\n');
const toasts = () => of('answerCallbackQuery').map((c) => c.payload.text as string | undefined);

function lastKb(): { text: string; callback_data?: string; url?: string; web_app?: { url: string } }[] {
  for (let i = calls.length - 1; i >= 0; i--) {
    const kb = calls[i].payload.reply_markup?.inline_keyboard;
    if (kb?.length) return kb.flat();
  }
  return [];
}
const lastButtons = () => lastKb().map((b) => b.callback_data ?? '').filter(Boolean);

const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });
function msg(tg: number, text: string): Update {
  const m = /^\/\w+/.exec(text);
  return { update_id: updateId++, message: { message_id: ++mid, date: Math.floor(Date.now() / 1000), chat: chat(tg), from: from(tg), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}) } } as Update;
}
function cbq(tg: number, data: string, messageId = 1): Update {
  return { update_id: updateId++, callback_query: { id: `cq${updateId}`, from: from(tg), chat_instance: 'x', data, message: { message_id: messageId, date: 0, chat: chat(tg), text: 'x' } } } as Update;
}

beforeAll(() => {
  bot = getBot()!;
  bot.botInfo = { id: 123456, is_bot: true, first_name: 'Marra', username: 'marrauzbot', can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, any> });
    const p = payload as Record<string, any>;
    if (method === 'sendMessage') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), text: p.text } } as never;
    if (method === 'sendPhoto') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), photo: [{ file_id: `photo${mid}`, file_unique_id: `u${mid}`, width: 1080, height: 600 }] } } as never;
    return { ok: true, result: true } as never;
  });
});

beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  calls.length = 0;
  vi.mocked(attachReferrer).mockClear();
});

/** Mashq testi va undagi savollar; foydalanuvchi uchun bugun takrorlanadigan kartalar. */
async function seedCards(userId: string) {
  const sid = await subjectId('sat', 'math');
  const topic = await prisma.topic.findFirst({ where: { subjectId: sid }, orderBy: { sort: 'asc' } });
  const test = await prisma.test.create({
    data: {
      subjectId: sid,
      kind: 'practice',
      title: 'Takrorlash testi',
      minutes: 10,
      status: 'published',
      sections: {
        create: [
          {
            title: "1-bo'lim",
            questions: {
              create: [
                { sort: 0, type: 'single', prompt: 'Qaysi son **juft**?', options: ['3', '4', '5'], correct: 'b', explanation: 'Izoh-R1: 4 juft.', topicId: topic?.id },
                { sort: 1, type: 'multi', prompt: 'Tub sonlar?', options: ['2', '4', '5', '9'], correct: ['a', 'c'], explanation: 'Izoh-R2', topicId: topic?.id },
                { sort: 2, type: 'short', prompt: '$6 \\cdot 7$ = ?', options: [], correct: '42', explanation: 'Izoh-R3: $6 \\cdot 7 = 42$', topicId: topic?.id },
              ],
            },
          },
        ],
      },
    },
    include: { sections: { include: { questions: { orderBy: { sort: 'asc' } } } } },
  });
  const qs = test.sections[0].questions;
  const today = tashkentToday();
  const cards = [];
  for (const [k, q] of qs.entries()) cards.push(await prisma.reviewCard.create({ data: { userId, questionId: q.id, examCode: 'sat', box: 1, dueOn: today, createdAt: new Date(Date.now() - (10 - k) * 1000) } }));
  return { test, qs, cards };
}

describe('Takrorlash (xatolar daftari)', () => {
  it("tekin: savol tugmalar bilan, to'g'ri/noto'g'ri darhol, izoh yopiq; ko'p javobli va qisqa javob; oxirida yakun", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const { qs, cards } = await seedCards(user.id);

    await bot.handleUpdate(msg(tg, '/takrorlash'));
    const first = texts().at(-1)!;
    expect(first).toContain('Takrorlash');
    expect(first).toContain('Qaysi son <b>juft</b>?');
    expect(lastButtons()).toEqual([`ra:${cards[0].id}:0`, `ra:${cards[0].id}:1`, `ra:${cards[0].id}:2`, 'rx']);

    // noto'g'ri javob — tekin: to'g'ri javob va izoh ko'rsatilmaydi
    await bot.handleUpdate(cbq(tg, `ra:${cards[0].id}:0`));
    expect(of('editMessageText').some((c) => String(c.payload.text).includes('Javobingiz: <b>A</b>'))).toBe(true);
    const fb = texts().at(-1)!;
    expect(fb).toContain("Noto'g'ri");
    expect(fb).toContain('Pro');
    expect(allOutput()).not.toContain('Izoh-R1');
    expect(lastButtons()).toContain('rv');
    expect(lastButtons()).toContain(`rp:${qs[0].id}`);
    // ikkinchi bosish — eskirgan, javob qayta yozilmaydi
    await bot.handleUpdate(cbq(tg, `ra:${cards[0].id}:1`));
    expect(toasts().at(-1)).toBe('Bu tugma eskirgan.');
    expect((await prisma.reviewCard.findUniqueOrThrow({ where: { id: cards[0].id } })).reviews).toBe(1);

    // keyingisi: multi — belgilash va tasdiqlash
    await bot.handleUpdate(cbq(tg, 'rv'));
    expect(texts().at(-1)).toContain('Tub sonlar?');
    await bot.handleUpdate(cbq(tg, `rm:${cards[1].id}:0`));
    await bot.handleUpdate(cbq(tg, `rm:${cards[1].id}:2`));
    expect(lastButtons()).toContain(`rc:${cards[1].id}`);
    await bot.handleUpdate(cbq(tg, `rc:${cards[1].id}`));
    expect(texts().at(-1)).toContain("To'g'ri");

    // qisqa javob — formula bo'lgani uchun rasm-karta, javob matn bilan
    await bot.handleUpdate(cbq(tg, 'rv'));
    expect(of('sendPhoto').length).toBeGreaterThan(0);
    await bot.handleUpdate(msg(tg, '42'));
    expect(texts().at(-1)).toContain("To'g'ri");
    const card = await prisma.reviewCard.findUniqueOrThrow({ where: { id: cards[2].id } });
    expect(card.reviews).toBe(1);

    // boshqa savol yo'q — yakun
    await bot.handleUpdate(cbq(tg, 'rv'));
    expect(texts().at(-1)).toMatch(/takrorla/i);
    expect(lastButtons()).toContain('tm');
  });

  it("Pro: noto'g'ri javobda to'g'ri javob va izoh ko'rsatiladi", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const { cards } = await seedCards(user.id);
    await bot.handleUpdate(msg(tg, 'Takrorlash'));
    await bot.handleUpdate(cbq(tg, `ra:${cards[0].id}:2`));
    const fb = texts().at(-1)!;
    expect(fb).toContain("Noto'g'ri");
    expect(fb).toContain("To'g'ri javob: <b>B</b>");
    expect(fb).toContain('Izoh-R1');
  });

  it("takrorlanadigan savol yo'q — tushunarli xabar va keyingi qadam tugmalari", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/takrorlash'));
    expect(texts().at(-1)).toMatch(/takrorla/i);
    expect(lastButtons()).toContain('tm');
  });

  it("«Tugatish» — holat tozalanadi, eski tugma eskirgan", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const { cards } = await seedCards(user.id);
    await bot.handleUpdate(msg(tg, '/takrorlash'));
    await bot.handleUpdate(cbq(tg, 'rx'));
    expect(await redis().get(`botreview:${tg}`)).toBeNull();
    await bot.handleUpdate(cbq(tg, `ra:${cards[0].id}:1`));
    expect(toasts().at(-1)).toBe('Bu tugma eskirgan.');
    expect((await prisma.reviewCard.findUniqueOrThrow({ where: { id: cards[0].id } })).reviews).toBe(0);
  });

  it("menyuda va bugungi rejada «Takrorlash (N)»", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await seedCards(user.id);
    await bot.handleUpdate(msg(tg, '/test'));
    expect(lastKb().some((b) => b.callback_data === 'rv' && b.text === '🔁 Takrorlash (3)')).toBe(true);
    await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2099-01-01', minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: { type: 'beginner' } } });
    await bot.handleUpdate(msg(tg, '/reja'));
    expect(lastKb().some((b) => b.callback_data === 'rv' && b.text === '🔁 Takrorlash (3)')).toBe(true);
  });
});

describe('Savolda xato bor', () => {
  it("takrorlash javobidan keyin: 4 sabab tugmasi, tanlansa shikoyat saqlanadi va «Rahmat»", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const { qs, cards } = await seedCards(user.id);
    await bot.handleUpdate(msg(tg, '/takrorlash'));
    await bot.handleUpdate(cbq(tg, `ra:${cards[0].id}:1`));
    await bot.handleUpdate(cbq(tg, `rp:${qs[0].id}`));
    expect(lastButtons()).toEqual([`rr:${qs[0].id}:0`, `rr:${qs[0].id}:1`, `rr:${qs[0].id}:2`, `rr:${qs[0].id}:3`, 'rq']);
    await bot.handleUpdate(cbq(tg, `rr:${qs[0].id}:0`, 777));
    const r = await prisma.questionReport.findFirstOrThrow({ where: { userId: user.id, questionId: qs[0].id } });
    expect(r.reason).toBe('wrong_answer');
    expect(allOutput()).toContain('Rahmat');
  });

  it("«Bekor qilish» — shikoyat yozilmaydi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const { qs } = await seedCards(user.id);
    await bot.handleUpdate(cbq(tg, `rp:${qs[0].id}`));
    await bot.handleUpdate(cbq(tg, 'rq', 778));
    expect(await prisma.questionReport.count()).toBe(0);
    expect(of('deleteMessage').length + of('editMessageText').length).toBeGreaterThan(0);
  });

  it("xatolar tahlili sahifasida ham «Savolda xato bor»", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const { test, qs } = await seedCards(user.id);
    await bot.handleUpdate(cbq(tg, `ts:${test.id}`));
    const a = await prisma.attempt.findFirstOrThrow({ where: { userId: user.id } });
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`)); // noto'g'ri
    await bot.handleUpdate(cbq(tg, `qf:${a.id}`));
    await bot.handleUpdate(cbq(tg, `qy:${a.id}`));
    await bot.handleUpdate(cbq(tg, `qe:${a.id}:0`));
    expect(lastButtons()).toContain(`rp:${qs[0].id}`);
  });
});

describe('Taklif havolasi', () => {
  it("/start ref_<kod>: yangi foydalanuvchi taklif qiluvchiga bog'lanadi, so'ng oddiy start (raqam so'ralmaydi)", async () => {
    const { user: inviter } = await makeUser();
    await prisma.user.update({ where: { id: inviter.id }, data: { refCode: 'UMID234' } });
    await bot.handleUpdate(msg(77001, '/start ref_UMID234'));
    expect(attachReferrer).toHaveBeenCalledTimes(1);
    const u = await prisma.user.findUniqueOrThrow({ where: { telegramId: 77001n } });
    expect(vi.mocked(attachReferrer).mock.calls[0]).toEqual([u.id, 'UMID234']);
    expect(u.referredById).toBe(inviter.id);
    expect(u.botStep).toBe('done');
    const kb = of('sendMessage').map((c) => c.payload.reply_markup as { keyboard?: { request_contact?: boolean }[][] }).find((r) => r?.keyboard);
    expect(kb?.keyboard?.flat().some((b) => b.request_contact)).toBe(false);
  });

  it("botdan avval foydalangan foydalanuvchi uchun chaqirilmaydi; ilovada yangi ochilgan hisob — bog'lanadi", async () => {
    const { user: inviter } = await makeUser();
    await prisma.user.update({ where: { id: inviter.id }, data: { refCode: 'UMID234' } });
    const { user: old } = await makeUser();
    await prisma.user.update({ where: { id: old.id }, data: { botStep: 'done', phone: '+998901112233' } });
    await bot.handleUpdate(msg(Number(old.telegramId), '/start ref_UMID234'));
    expect(attachReferrer).not.toHaveBeenCalled();
    // Mini App orqali hozirgina yaratilgan, botga birinchi marta kelgan hisob
    const { user: fresh } = await makeUser();
    await bot.handleUpdate(msg(Number(fresh.telegramId), '/start ref_UMID234'));
    expect(attachReferrer).toHaveBeenCalledTimes(1);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: fresh.id } })).referredById).toBe(inviter.id);
  });

  it('/taklif: havola, ulashish tugmasi va hisoblagichlar', async () => {
    const { user } = await makeUser();
    await bot.handleUpdate(msg(Number(user.telegramId), '/taklif'));
    const text = texts().at(-1)!;
    expect(text).toMatch(/https:\/\/t\.me\/marrauzbot\?start=ref_/);
    expect(text).toMatch(/Taklif qilinganlar: 0/);
    const share = lastKb().find((b) => b.url?.startsWith('https://t.me/share/url?url='));
    expect(share).toBeTruthy();
    expect(decodeURIComponent(share!.url!)).toContain('start=ref_');
  });
});
