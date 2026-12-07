import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { tashkentToday } from '@marra/shared';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { makeUser, resetDb, softPaywall, subjectId } from './helpers';

/**
 * Botda test yechish — haqiqiy baza bilan: bot.handleUpdate ga yangilanishlar beriladi, Bot API chaqiruvlari ushlanadi.
 * Urinish services/attempts.ts orqali (startAttempt / saveAnswers / submitAttempt) — ilova bilan bir xil natija,
 * reja va limitlar. Tekshiriladi: to'liq yechish, javob sizmasligi, ikki marta bosish, muddat, ilovada yakunlash, reja.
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

import { getBot } from '../../src/bot/bot';
import { closeExpiredAttempts, submitAttempt } from '../../src/services/attempts';

type Call = { method: string; payload: Record<string, any> };
let bot: Bot;
const calls: Call[] = [];
let updateId = 90_000;
let mid = 100;
/** Keyingi shu metod chaqiruvi xato bilan tugaydi (kutilmagan xato sinovi). */
let failNext: string | null = null;

const of = (method: string) => calls.filter((c) => c.method === method);
const texts = () => calls.filter((c) => c.method === 'sendMessage' || c.method === 'editMessageText').map((c) => String(c.payload.text));
const captions = () => calls.filter((c) => c.payload.caption !== undefined).map((c) => String(c.payload.caption));
const allOutput = () => [...texts(), ...captions()].join('\n---\n');
const toasts = () => of('answerCallbackQuery').map((c) => c.payload.text as string | undefined);

function lastButtons(): string[] {
  for (let i = calls.length - 1; i >= 0; i--) {
    const kb = calls[i].payload.reply_markup?.inline_keyboard as { callback_data?: string }[][] | undefined;
    if (kb?.length && ['sendMessage', 'sendPhoto', 'editMessageText', 'editMessageReplyMarkup'].includes(calls[i].method)) return kb.flat().map((b) => b.callback_data ?? '').filter(Boolean);
  }
  return [];
}

const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });

function msg(tg: number, text: string): Update {
  const m = /^\/\w+/.exec(text);
  return { update_id: updateId++, message: { message_id: ++mid, date: Math.floor(Date.now() / 1000), chat: chat(tg), from: from(tg), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}) } } as Update;
}
function cbq(tg: number, data: string, messageId = 1): Update {
  return {
    update_id: updateId++,
    callback_query: { id: `cq${updateId}`, from: from(tg), chat_instance: 'x', data, message: { message_id: messageId, date: 0, chat: chat(tg), text: 'x' } },
  } as Update;
}

beforeAll(() => {
  bot = getBot()!;
  bot.botInfo = { id: 123456, is_bot: true, first_name: 'Marra', username: 'marrauzbot', can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, any> });
    if (failNext === method) {
      failNext = null;
      throw new Error('network down');
    }
    const p = payload as Record<string, any>;
    if (method === 'sendMessage') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), text: p.text } } as never;
    if (method === 'sendPhoto') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), photo: [{ file_id: `photo${mid}`, file_unique_id: `u${mid}`, width: 1080, height: 600 }] } } as never;
    if (method === 'sendAudio') return { ok: true, result: { message_id: ++mid, date: 0, chat: chat(Number(p.chat_id)), audio: { file_id: `audio${mid}`, file_unique_id: `a${mid}`, duration: 1 } } } as never;
    return { ok: true, result: true } as never;
  });
});

beforeEach(async () => {
  await resetDb();
  // botda tekin test oqimi — yumshoq paywall rejimida (qattiq rejimda bot testlari Pro)
  await softPaywall();
  await redis().flushall();
  calls.length = 0;
  failNext = null;
});

/** Botga mos mashq testi: single, single+formula, multi, tfng, short. */
async function botTest(opts: { kind?: 'practice' | 'diagnostic'; minutes?: number } = {}) {
  const sid = await subjectId('sat', 'math');
  const topic = await prisma.topic.findFirst({ where: { subjectId: sid }, orderBy: { sort: 'asc' } });
  return prisma.test.create({
    data: {
      subjectId: sid,
      kind: opts.kind ?? 'practice',
      title: 'Chiziqli tenglamalar',
      minutes: opts.minutes ?? 20,
      status: 'published',
      topicId: topic?.id ?? null,
      sections: {
        create: [
          {
            title: "1-bo'lim",
            questions: {
              create: [
                { sort: 0, type: 'single', prompt: '**Qaysi** son juft? <tag>', options: ['2', '3', '5'], correct: 'a', explanation: 'Izoh-1: 2 juft.', topicId: topic?.id },
                { sort: 1, type: 'single', prompt: 'Toping: $x^2 = 9$, $x > 0$', options: ['$1$', '$3$', '$\\frac{1}{3}$'], correct: 'b', explanation: 'Izoh-2: $x = 3$.', topicId: topic?.id },
                { sort: 2, type: 'multi', prompt: 'Tub sonlarni belgilang', options: ['2', '4', '5', '9'], correct: ['a', 'c'], explanation: 'Izoh-3', topicId: topic?.id },
                { sort: 3, type: 'tfng', prompt: 'Matnda shunday deyilgan.', options: [], correct: 'true', explanation: 'Izoh-4', topicId: topic?.id },
                { sort: 4, type: 'short', prompt: '$3 \\cdot 4$ ni hisoblang', options: [], correct: '12', explanation: 'Izoh-5', topicId: topic?.id },
              ],
            },
          },
        ],
      },
    },
  });
}

async function startViaBot(tg: number, testId: string, item?: string) {
  await bot.handleUpdate(cbq(tg, `ti:${testId}${item ? `:${item}` : ''}`));
  await bot.handleUpdate(cbq(tg, `ts:${testId}${item ? `:${item}` : ''}`));
  const user = await prisma.user.findUniqueOrThrow({ where: { telegramId: BigInt(tg) } });
  return prisma.attempt.findFirstOrThrow({ where: { userId: user.id, testId }, orderBy: { startedAt: 'desc' } });
}

describe('botda test yechish', () => {
  it("to'liq yechish: har savol alohida xabar, javoblar saqlanadi, natija kartasi; javob/izoh oldindan sizmaydi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();

    await bot.handleUpdate(msg(tg, '/test'));
    expect(lastButtons()).toContain('tx:sat:0'); // maqsad yo'q — imtihon tanlash
    await bot.handleUpdate(cbq(tg, 'tx:sat:0'));
    expect(lastButtons()).toContain(`ti:${test.id}`);

    const a = await startViaBot(tg, test.id);
    expect(a.status).toBe('in_progress');
    expect(texts().some((x) => x.includes('<b>1 / 5</b>') && x.includes('<b>Qaysi</b> son juft? &lt;tag&gt;'))).toBe(true);
    expect(lastButtons()).toEqual([`qa:${a.id}:0:0`, `qa:${a.id}:0:1`, `qa:${a.id}:0:2`, `qs:${a.id}:0`, `qf:${a.id}`]);

    // 1) to'g'ri; ikki marta bosish — ikkinchisi eskirgan
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`));
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:1`));
    expect(toasts()).toContain('Bu tugma eskirgan.');
    expect(of('editMessageText').some((c) => String(c.payload.text).includes('Javobingiz: <b>A</b>'))).toBe(true);

    // 2) formula — rasm-karta bilan; noto'g'ri javob
    const photo = of('sendPhoto').at(-1)!;
    expect(String(photo.payload.caption)).toContain('<b>2 / 5</b>');
    expect(photo.payload.photo).toBeTruthy();
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:1:0`));
    expect(of('editMessageCaption').at(-1)!.payload.caption).toContain('Javobingiz: <b>A</b>');

    // 3) multi: A va C, tasdiqlash
    await bot.handleUpdate(cbq(tg, `qm:${a.id}:2:0`));
    await bot.handleUpdate(cbq(tg, `qm:${a.id}:2:2`));
    expect(lastButtons()).toContain(`qc:${a.id}:2`);
    await bot.handleUpdate(cbq(tg, `qc:${a.id}:2`));

    // 4) True / False / Not given
    expect(lastButtons().slice(0, 3)).toEqual([`qa:${a.id}:3:0`, `qa:${a.id}:3:1`, `qa:${a.id}:3:2`]);
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:3:0`));

    // yakunlashdan oldin: to'g'ri javob va izohlar hech qayerda yo'q
    expect(allOutput()).not.toMatch(/Izoh-|To'g'ri javob/);

    // 5) qisqa javob — matn bilan
    await bot.handleUpdate(msg(tg, '12'));

    const done = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
    expect(done.status).toBe('submitted');
    expect(done.answers).toEqual({ [(await qid(test.id, 0))]: 'a', [(await qid(test.id, 1))]: 'a', [(await qid(test.id, 2))]: ['a', 'c'], [(await qid(test.id, 3))]: 'true', [(await qid(test.id, 4))]: '12' });
    expect((done.result as { correctCount: number }).correctCount).toBe(4);
    const card = texts().find((x) => x.includes('<b>Natija</b>'))!;
    expect(card).toContain("To'g'ri javoblar: 4 / 5");
    expect(card).toContain('Ball: <b>80%</b>');
    // tekin: izohlar yo'q, faqat xato savol raqami
    expect(card).toContain('Xato yoki javobsiz savollar: 2.');
    expect(allOutput()).not.toMatch(/Izoh-/);
    expect(await redis().get(`botquiz:${tg}`)).toBeNull();

    // tekin foydalanuvchi tahlilni bossa — Pro taklifi
    await bot.handleUpdate(cbq(tg, `qe:${a.id}:0`));
    expect(texts().at(-1)).toContain('Pro');
    expect(allOutput()).not.toMatch(/Izoh-/);
  });

  it("Pro: o'tkazib yuborish, yakunlashni tasdiqlash va xatolar tahlili (izoh bilan, sahifalab)", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const test = await botTest();
    const a = await startViaBot(tg, test.id);
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:1`)); // noto'g'ri
    await bot.handleUpdate(cbq(tg, `qs:${a.id}:1`)); // o'tkazildi
    expect(of('editMessageCaption').at(-1)!.payload.caption).toContain("O'tkazib yuborildi");
    await bot.handleUpdate(cbq(tg, `qf:${a.id}`));
    expect(texts().at(-1)).toContain('Javobsiz savollar: 4 ta');
    expect(lastButtons()).toEqual([`qy:${a.id}`, `qn:${a.id}`]);
    await bot.handleUpdate(cbq(tg, `qy:${a.id}`));
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } })).status).toBe('submitted');
    expect(lastButtons()).toContain(`qe:${a.id}:0`);

    await bot.handleUpdate(cbq(tg, `qe:${a.id}:0`));
    const page1 = texts().at(-1)!;
    expect(page1).toContain('Tahlil 1 / 5');
    expect(page1).toContain('Sizning javobingiz: B');
    expect(page1).toContain("To'g'ri javob: A");
    expect(page1).toContain('Izoh-1');
    // «Savolda xato bor» (rp:<savol>) — har tahlil sahifasida
    expect(lastButtons()).toEqual([`qe:${a.id}:1`, `rp:${await qid(test.id, 0)}`, `qr:${a.id}`]);
    // 2-sahifa formula bilan — rasm
    const before = of('sendPhoto').length + of('editMessageMedia').length;
    await bot.handleUpdate({ ...cbq(tg, `qe:${a.id}:1`), callback_query: { ...cbq(tg, `qe:${a.id}:1`).callback_query!, message: { message_id: 55, date: 0, chat: chat(tg), text: page1, reply_markup: { inline_keyboard: [[{ text: 'x', callback_data: `qr:${a.id}` }]] } } } } as Update);
    expect(of('sendPhoto').length + of('editMessageMedia').length).toBe(before + 1);
    expect(captions().at(-1)).toContain('Tahlil 2 / 5');
  });

  it("muddat o'tgach bosilsa — test yakunlanadi va «Vaqt tugadi» natijasi keladi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    const a = await startViaBot(tg, test.id);
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`));
    await prisma.attempt.update({ where: { id: a.id }, data: { deadlineAt: new Date(Date.now() - 3600_000) } });
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:1:1`));
    const done = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
    expect(done.status).toBe('submitted');
    expect(Object.keys(done.answers as object)).toHaveLength(1); // kechikkan javob saqlanmadi
    expect(texts().some((s) => s.includes('Vaqt tugadi'))).toBe(true);
  });

  it("javobsiz qoldirilib vaqti o'tgan test: ishchi «abandoned» qiladi, bot qotmaydi — qisqa xabar, keyin /test ishlaydi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    const a = await startViaBot(tg, test.id);
    await prisma.attempt.update({ where: { id: a.id }, data: { deadlineAt: new Date(Date.now() - 3600_000) } });
    await closeExpiredAttempts();
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } })).status).toBe('abandoned');
    await bot.handleUpdate(msg(tg, '/test'));
    expect(allOutput()).toContain('natija saqlanmadi');
    calls.length = 0;
    await bot.handleUpdate(msg(tg, '/test'));
    expect(allOutput()).not.toContain('nimadir xato');
    expect(allOutput()).not.toContain('natija saqlanmadi');
  });

  it('ilovada yakunlansa — natija botga ham keladi (bir marta)', async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    const a = await startViaBot(tg, test.id);
    await submitAttempt(a.id, user.id);
    await new Promise((r) => setTimeout(r, 300));
    expect(texts().filter((x) => x.includes('<b>Natija</b>'))).toHaveLength(1);
    // bot holati tozalangan: eski tugma eskirgan
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`));
    expect(toasts().at(-1)).toBe('Test yakunlangan.');
    expect(texts().filter((x) => x.includes('<b>Natija</b>'))).toHaveLength(1);
  });

  it("holat yo'qolsa (Redis) — urinishdan tiklanadi va joriy savol qayta yuboriladi; davom etayotganda /test davom etishni taklif qiladi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    const a = await startViaBot(tg, test.id);
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`));
    await redis().del(`botquiz:${tg}`);
    calls.length = 0;
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:1:0`));
    expect(captions().some((c) => c.includes('<b>2 / 5</b>'))).toBe(true);
    calls.length = 0;
    await bot.handleUpdate(msg(tg, 'Test ishlash'));
    expect(texts().at(-1)).toContain('tugallanmagan test');
    expect(lastButtons()).toEqual([`qn:${a.id}`, `qf:${a.id}`]);
  });

  it("bugungi reja: mashqda «Botda yechish», reja elementi bajarildi deb belgilanadi", async () => {
    // shaxsiy reja — Pro (2026-12-06)
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const test = await botTest();
    const goal = await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2099-01-01', minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: { type: 'beginner' }, proSince: tashkentToday() } });
    const item = await prisma.planItem.create({ data: { goalId: goal.id, date: tashkentToday(), kind: 'practice', testId: test.id, topicId: test.topicId, minutes: 20 } });
    await bot.handleUpdate(msg(tg, '/reja'));
    expect(texts().at(-1)).toContain('Bugungi reja');
    expect(lastButtons()).toContain(`ti:${test.id}:${item.id}`);
    const a = await startViaBot(tg, test.id, item.id);
    expect(a.planItemId).toBe(item.id);
    expect(a.goalId).toBe(goal.id);
    await bot.handleUpdate(cbq(tg, `qf:${a.id}`));
    await bot.handleUpdate(cbq(tg, `qy:${a.id}`));
    expect((await prisma.planItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('done');
    await bot.handleUpdate(msg(tg, '/natijalar'));
    expect(texts().at(-1)).toContain("So'nggi natijalar");
    expect(lastButtons()).toContain(`qr:${a.id}`);
  });

  it("Pro test tekin foydalanuvchiga — urinish ochilmaydi, Pro taklifi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    await prisma.test.update({ where: { id: test.id }, data: { pro: true } });
    await bot.handleUpdate(cbq(tg, `ts:${test.id}`));
    expect(await prisma.attempt.count({ where: { userId: user.id } })).toBe(0);
    expect(texts().at(-1)).toContain('PrepPoint Pro uchun');
  });
  it('kutilmagan xato — foydalanuvchi javobsiz qolmaydi (tugma: ogohlantirish, xabar: matn)', async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const test = await botTest();
    failNext = 'editMessageText';
    await bot.handleUpdate(cbq(tg, `ti:${test.id}`));
    expect(of('answerCallbackQuery').some((c) => c.payload.show_alert && String(c.payload.text).includes('xato'))).toBe(true);
    failNext = 'sendMessage';
    await bot.handleUpdate(msg(tg, '/natijalar'));
    expect(texts().at(-1)).toContain('nimadir xato ketdi');
  });
});

async function qid(testId: string, sort: number): Promise<string> {
  return (await prisma.question.findFirstOrThrow({ where: { sort, section: { testId } } })).id;
}

describe('nazorat tugmalari', () => {
  async function goalWithToday(userId: string) {
    const test = await botTest();
    const goal = await prisma.goal.create({ data: { userId, examCode: 'sat', target: 1400, examDate: '2099-01-01', minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: {}, proSince: tashkentToday() } });
    for (const minutes of [25, 15, 10]) await prisma.planItem.create({ data: { goalId: goal.id, date: tashkentToday(), kind: 'practice', testId: test.id, minutes } });
    return goal;
  }

  it("«20 daqiqa» — bugun ≤ 20 daqiqa qoladi; «Ertaga» — hammasi ertaga; begona maqsad — rad", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const goal = await goalWithToday(user.id);
    await bot.handleUpdate(cbq(tg, `ctl:s:${goal.id}`));
    const left = await prisma.planItem.findMany({ where: { goalId: goal.id, date: tashkentToday() } });
    expect(left.reduce((s, i) => s + i.minutes, 0)).toBeLessThanOrEqual(20);
    expect(texts().at(-1)).toContain('daqiqalik qisqa reja');

    await bot.handleUpdate(cbq(tg, `ctl:l:${goal.id}`));
    expect(await prisma.planItem.count({ where: { goalId: goal.id, date: tashkentToday() } })).toBe(0);

    const other = await makeUser({ pro: true });
    const foreign = await goalWithToday(other.user.id);
    await bot.handleUpdate(cbq(tg, `ctl:l:${foreign.id}`));
    expect(await prisma.planItem.count({ where: { goalId: foreign.id, date: tashkentToday() } })).toBe(3);
    expect(toasts().at(-1)).toContain('faol emas');
  });
});
