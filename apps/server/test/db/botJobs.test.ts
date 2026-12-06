import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { loadSettings } from '../../src/services/settings';
import { makeUser, resetDb, subjectId } from './helpers';

/**
 * Worker ishlari: yakshanba kungi haftalik hisobot (mazmuni, faqat faollarga, bir marta) va kanaldagi kunlik savol
 * (tanlash, kuniga bitta post, kanal yo'q/ruxsat yo'q — qulamaydi) hamda botda `/start dq_…` javobi.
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

import { getBot } from '../../src/bot/bot';
import { sendWeeklyReports, weeklyStats, weeklyText, weeklyTick } from '../../src/services/weekly';
import { dailyTick, pickDailyQuestion } from '../../src/services/daily';

type Call = { method: string; payload: Record<string, any> };
let bot: Bot;
const calls: Call[] = [];
let updateId = 290_000;
let mid = 500;
/** Shu chatga yuborish xato bilan tugaydi (bloklagan foydalanuvchi / ruxsatsiz kanal). */
const failChats = new Map<string, { code: number; description: string }>();

const of = (method: string) => calls.filter((c) => c.method === method);
const sentTo = (chatId: string | number) => calls.filter((c) => (c.method === 'sendMessage' || c.method === 'sendPhoto') && String(c.payload.chat_id) === String(chatId));
const texts = () => calls.filter((c) => c.method === 'sendMessage' || c.method === 'editMessageText').map((c) => String(c.payload.text));
const kbOf = (c: Call) => (c.payload.reply_markup?.inline_keyboard ?? []).flat() as { text: string; callback_data?: string; url?: string; web_app?: { url: string } }[];

const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });
function msg(tg: number, text: string): Update {
  const m = /^\/\w+/.exec(text);
  return { update_id: updateId++, message: { message_id: ++mid, date: Math.floor(Date.now() / 1000), chat: chat(tg), from: from(tg), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}) } } as Update;
}

beforeAll(() => {
  bot = getBot()!;
  bot.botInfo = { id: 123456, is_bot: true, first_name: 'Marra', username: 'marrauzbot', can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, any> });
    const p = payload as Record<string, any>;
    const fail = failChats.get(String(p.chat_id));
    if (fail && (method === 'sendMessage' || method === 'sendPhoto')) return { ok: false, error_code: fail.code, description: fail.description } as never;
    if (method === 'sendMessage') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id) || 1), text: p.text } } as never;
    if (method === 'sendPhoto') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id) || 1), photo: [{ file_id: `photo${mid}`, file_unique_id: `u${mid}`, width: 1080, height: 600 }] } } as never;
    return { ok: true, result: true } as never;
  });
});

beforeEach(async () => {
  await resetDb();
  await prisma.$executeRawUnsafe('TRUNCATE daily_posts');
  await redis().flushall();
  await loadSettings(true);
  calls.length = 0;
  failChats.clear();
});

async function setSetting(key: string, value: string | boolean) {
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  await loadSettings(true);
}

/** 2026-12-06 — yakshanba; 18:05 Toshkent = 13:05 UTC. */
const SUNDAY_18 = new Date('2026-12-06T13:05:00Z');
const MONDAY_18 = new Date('2026-12-07T13:05:00Z');
const day = (offsetDays: number, base = SUNDAY_18) => new Date(base.getTime() - offsetDays * 86400_000);

async function finished(userId: string, testId: string, at: Date, correct: number, total: number, topics: { title: string; correct: number; total: number }[], kind = 'practice') {
  return prisma.attempt.create({
    data: {
      userId,
      testId,
      kind,
      status: 'submitted',
      startedAt: new Date(at.getTime() - 600_000),
      deadlineAt: new Date(at.getTime() + 600_000),
      submittedAt: at,
      result: { score: { total: (100 * correct) / total, display: `${Math.round((100 * correct) / total)}%`, estimated: false, sections: [] }, grade: null, correctCount: correct, questionCount: total, topics: topics.map((t, k) => ({ topicId: `t${k}`, ...t })), marks: {} },
    },
  });
}

async function anyTest() {
  const sid = await subjectId('sat', 'math');
  return prisma.test.create({ data: { subjectId: sid, kind: 'practice', title: 'Mashq', minutes: 10, status: 'published' } });
}

describe('haftalik hisobot', () => {
  it("mazmuni: faol kunlar, testlar, o'rtacha natija o'zgarishi, eng zaif mavzu, takrorlash; ilova va «Takrorlash» tugmalari", async () => {
    const { user } = await makeUser();
    await prisma.user.update({ where: { id: user.id }, data: { botStarted: true, lastSeenAt: day(1) } });
    const t = await anyTest();
    // o'tgan hafta: 50%; bu hafta: 70% va 90% (o'rtacha 80%) — ikki xil kunda
    await finished(user.id, t.id, day(9), 5, 10, [{ title: 'Kasrlar', correct: 1, total: 4 }]);
    await finished(user.id, t.id, day(2), 7, 10, [{ title: 'Tenglamalar', correct: 1, total: 4 }, { title: 'Foizlar', correct: 3, total: 3 }]);
    await finished(user.id, t.id, day(1), 9, 10, [{ title: 'Tenglamalar', correct: 2, total: 3 }]);

    expect(await weeklyTick(SUNDAY_18)).toBe(1);
    const sent = sentTo(String(user.telegramId));
    expect(sent).toHaveLength(1);
    const text = String(sent[0].payload.text);
    expect(text).toContain('Faol kunlar: <b>2</b>');
    expect(text).toContain('Yechilgan testlar: <b>2</b>');
    expect(text).toMatch(/80%.*\+30/);
    expect(text).toContain('Tenglamalar');
    const kb = kbOf(sent[0]);
    expect(kb.some((b) => b.callback_data === 'rv')).toBe(true);
    expect(kb.some((b) => b.web_app || b.url)).toBe(true);
  });

  it("tekin: daraja testi (natijasi Pro'da) testlar soniga kiradi, lekin o'rtacha, o'zgarish va zaif mavzu undan olinmaydi; Pro — oladi", async () => {
    const t = await anyTest();
    const seed = async (pro: boolean) => {
      const { user } = await makeUser({ pro });
      await finished(user.id, t.id, day(9), 9, 10, [{ title: 'Kasrlar', correct: 1, total: 4 }], 'diagnostic');
      await finished(user.id, t.id, day(2), 2, 10, [{ title: 'Geometriya', correct: 0, total: 5 }], 'diagnostic');
      await finished(user.id, t.id, day(1), 8, 10, [{ title: 'Tenglamalar', correct: 3, total: 4 }]);
      return user;
    };
    const free = await weeklyStats((await seed(false)).id, SUNDAY_18);
    expect(free.tests).toBe(2);
    expect(free.avg).toBe(80);
    expect(free.prevAvg).toBeNull();
    expect(free.weakest?.title).toBe('Tenglamalar');
    const freeText = weeklyText(free);
    expect(freeText).not.toContain('Geometriya');
    expect(freeText).not.toContain("o'tgan haftaga");

    const pro = await weeklyStats((await seed(true)).id, SUNDAY_18);
    expect(pro.tests).toBe(2);
    expect(pro.avg).toBe(50);
    expect(pro.prevAvg).toBe(90);
    expect(pro.weakest?.title).toBe('Geometriya');
  });

  it("bir hafta — bir marta (idempotent); dushanba va o'chiq sozlamada yuborilmaydi", async () => {
    const { user } = await makeUser();
    await prisma.user.update({ where: { id: user.id }, data: { botStarted: true, lastSeenAt: day(3) } });
    expect(await weeklyTick(MONDAY_18)).toBe(0);
    expect(await weeklyTick(SUNDAY_18)).toBe(1);
    expect(await weeklyTick(new Date(SUNDAY_18.getTime() + 30 * 60_000))).toBe(0);
    expect(sentTo(String(user.telegramId))).toHaveLength(1);
    await redis().flushall();
    await setSetting('bot.weeklyReport', false);
    expect(await weeklyTick(SUNDAY_18)).toBe(0);
  });

  it("faol bo'lmagan, botni bloklagan va /start bosmaganlarga yuborilmaydi; bloklagan deb belgilanadi", async () => {
    const { user: idle } = await makeUser();
    await prisma.user.update({ where: { id: idle.id }, data: { botStarted: true, lastSeenAt: day(20) } });
    const { user: blocked } = await makeUser();
    await prisma.user.update({ where: { id: blocked.id }, data: { botStarted: true, botBlocked: true, lastSeenAt: day(1) } });
    const { user: noBot } = await makeUser();
    await prisma.user.update({ where: { id: noBot.id }, data: { botStarted: false, lastSeenAt: day(1) } });
    const { user: gone } = await makeUser();
    await prisma.user.update({ where: { id: gone.id }, data: { botStarted: true, lastSeenAt: day(1) } });
    failChats.set(String(gone.telegramId), { code: 403, description: 'Forbidden: bot was blocked by the user' });

    expect(await sendWeeklyReports(SUNDAY_18, { gapMs: 0 })).toBe(0);
    expect(of('sendMessage').filter((c) => [idle, blocked, noBot].some((u) => String(u.telegramId) === String(c.payload.chat_id)))).toHaveLength(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: gone.id } })).botBlocked).toBe(true);
  });
});

describe('kunlik savol kanali', () => {
  async function seedQuestions() {
    const sid = await subjectId('sat', 'math');
    const free = await prisma.test.create({
      data: {
        subjectId: sid,
        kind: 'practice',
        title: 'Ochiq',
        minutes: 10,
        status: 'published',
        sections: {
          create: [
            {
              title: "1-bo'lim",
              questions: {
                create: [
                  { sort: 0, type: 'single', prompt: 'Qaysi biri tub son?', options: ['4', '6', '7', '9'], correct: 'c', explanation: 'Izoh-D1: 7 faqat 1 ga va o\'ziga bo\'linadi.' },
                  { sort: 1, type: 'short', prompt: 'Qisqa', options: [], correct: '1', explanation: '' },
                  { sort: 2, type: 'multi', prompt: 'Multi', options: ['a', 'b'], correct: ['a'], explanation: '' },
                ],
              },
            },
          ],
        },
      },
    });
    // qoralama va Pro testlardagi savollar kanalga chiqmaydi
    await prisma.test.create({ data: { subjectId: sid, kind: 'practice', title: 'Qoralama', minutes: 10, status: 'draft', sections: { create: [{ title: 's', questions: { create: [{ type: 'single', prompt: 'Draft', options: ['1', '2'], correct: 'a' }] } }] } } });
    await prisma.test.create({ data: { subjectId: sid, kind: 'practice', title: 'Pro', minutes: 10, status: 'published', pro: true, sections: { create: [{ title: 's', questions: { create: [{ type: 'single', prompt: 'ProQ', options: ['1', '2'], correct: 'a' }] } }] } } });
    return free;
  }

  it("faqat nashr qilingan, Pro bo'lmagan bitta javobli savol; yaqinda ishlatilgani qayta tanlanmaydi", async () => {
    await seedQuestions();
    const q = await pickDailyQuestion(tashkentToday(SUNDAY_18));
    expect(q?.prompt).toBe('Qaysi biri tub son?');
    await prisma.dailyPost.create({ data: { date: '2026-12-01', questionId: q!.id, chatId: '@x' } });
    expect(await pickDailyQuestion(tashkentToday(SUNDAY_18))).toBeNull();
  });

  it("belgilangan vaqtda kuniga bir marta; tugmalar — botga chuqur havola dq_<post>_<harf>; /start dq_… javob va izoh beradi", async () => {
    await seedQuestions();
    await setSetting('bot.dailyChannel', '@marra_daily');
    await setSetting('bot.dailyTime', '09:00');
    const early = new Date('2026-12-06T03:30:00Z'); // 08:30 Toshkent
    const onTime = new Date('2026-12-06T04:01:00Z'); // 09:01
    expect(await dailyTick(early)).toBe('not_yet');
    expect(await dailyTick(onTime)).toBe('posted');
    expect(await dailyTick(new Date(onTime.getTime() + 60_000))).toBe('exists');
    const posts = sentTo('@marra_daily');
    expect(posts).toHaveLength(1);
    const post = await prisma.dailyPost.findFirstOrThrow();
    expect(post.date).toBe('2026-12-06');
    expect(post.messageId).toBeTruthy();
    const urls = kbOf(posts[0]).map((b) => b.url);
    expect(urls).toEqual(['a', 'b', 'c', 'd'].map((l) => `https://t.me/marrauzbot?start=dq_${post.id}_${l}`));

    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await prisma.user.update({ where: { id: user.id }, data: { phone: '+998901234567', botStep: 'done' } });
    await bot.handleUpdate(msg(tg, `/start dq_${post.id}_a`));
    expect(texts().at(-1)).toContain("noto'g'ri");
    expect(texts().at(-1)).toContain("To'g'ri javob: <b>C</b>");
    expect(texts().at(-1)).toContain('Izoh-D1');
    await bot.handleUpdate(msg(tg, `/start dq_${post.id}_c`));
    expect(texts().at(-1)).toContain("to'g'ri");
    expect(kbOf(calls.at(-1)!).some((b) => b.callback_data === 'tm')).toBe(true);
  });

  it("kanal yo'q yoki botda ruxsat yo'q — log va o'tkazib yuborish, qulamaydi; kanal sozlanmagan — hech narsa", async () => {
    await seedQuestions();
    const onTime = new Date('2026-12-06T04:01:00Z');
    expect(await dailyTick(onTime)).toBe('off');
    await setSetting('bot.dailyChannel', '@nochannel');
    failChats.set('@nochannel', { code: 400, description: 'Bad Request: chat not found' });
    expect(await dailyTick(onTime)).toBe('failed');
    expect(await prisma.dailyPost.count()).toBe(0);
    // birozdan keyin qayta urinmaydi (har daqiqada xato jurnali to'lmasin)
    expect(await dailyTick(new Date(onTime.getTime() + 60_000))).toBe('backoff');
  });

  it("noma'lum yoki buzilgan dq_ havola — tushunarli xabar", async () => {
    const { user } = await makeUser();
    await prisma.user.update({ where: { id: user.id }, data: { phone: '+998901234567', botStep: 'done' } });
    await bot.handleUpdate(msg(Number(user.telegramId), '/start dq_nonexistent_a'));
    expect(texts().at(-1)).toMatch(/topilmadi/);
  });
});

