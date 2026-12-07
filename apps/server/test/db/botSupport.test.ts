import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { prisma } from '../../src/db';
import { redis } from '../../src/redis';
import { makeUser, resetDb, subjectId } from './helpers';

/**
 * «📞 Bog'lanish» botda — haqiqiy baza va services/support.ts bilan; Bot API chaqiruvlari ushlanadi.
 * Tekshiriladi: mavzu → matn → tasdiq; rasm; /paysupport → «To'lov»; suhbat rejimi va test (matnli javob) ustuvorligi;
 * jamoa guruhiga sarlavhali nusxa; guruhda «Reply» bilan javob (a'zo bo'lmagan — e'tiborsiz); foydalanuvchiga yetkazish;
 * «Javob yozish» / «Murojaatni yopish»; eski pastki menyu yozuvlari; CEFR imtihon menyusida; qulf natija kartasi.
 */

const h = vi.hoisted(() => ({ supportChat: '-100777', members: new Set<number>() }));

vi.mock('../../src/services/settings', async (orig) => {
  const real = await orig<typeof import('../../src/services/settings')>();
  return {
    ...real,
    settings: { ...real.settings, str: (k: string) => (k === 'bot.supportChatId' ? h.supportChat : real.settings.str(k)) },
    botToken: () => '123456:TEST_TOKEN_TEST_TOKEN_TEST_TOKEN_TEST',
    botUsername: () => 'marrauzbot',
  };
});
vi.mock('../../src/services/notifications', () => ({
  notify: async () => undefined,
  setNotificationSender: () => undefined,
  BotBlockedError: class extends Error {},
}));

import { getBot } from '../../src/bot/bot';
import { formatSupportReply, shortTicket } from '../../src/bot/support';

type Call = { method: string; payload: Record<string, any> };
let bot: Bot;
const calls: Call[] = [];
let updateId = 190_000;
let mid = 5000;
const BOT_ID = 123456;
const GROUP = -100777;
const ADMIN = 900_001;

const of = (method: string) => calls.filter((c) => c.method === method);
const toChat = (id: number | string) => calls.filter((c) => (c.method === 'sendMessage' || c.method === 'sendPhoto' || c.method === 'editMessageText') && String(c.payload.chat_id) === String(id));
const textOf = (c: Call) => String(c.payload.text ?? c.payload.caption ?? '');
const lastTo = (id: number | string) => textOf(toChat(id).at(-1)!);
const toasts = () => of('answerCallbackQuery').map((c) => c.payload.text as string | undefined);

function lastButtons(): string[] {
  for (let i = calls.length - 1; i >= 0; i--) {
    const kb = calls[i].payload.reply_markup?.inline_keyboard as { callback_data?: string }[][] | undefined;
    if (kb?.length && ['sendMessage', 'sendPhoto', 'editMessageText'].includes(calls[i].method)) return kb.flat().map((b) => b.callback_data ?? '').filter(Boolean);
  }
  return [];
}

const from = (id: number) => ({ id, is_bot: false, first_name: 'Umid', last_name: 'Karimov', username: 'umid_k', language_code: 'uz' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'Umid' });
const group = { id: GROUP, type: 'supergroup' as const, title: 'Marra murojaatlar' };

function msg(tg: number, text: string): Update {
  const m = /^\/\w+/.exec(text);
  return { update_id: updateId++, message: { message_id: ++mid, date: Math.floor(Date.now() / 1000), chat: chat(tg), from: from(tg), text, ...(m ? { entities: [{ type: 'bot_command', offset: 0, length: m[0].length }] } : {}) } } as Update;
}
function photo(tg: number, caption: string): Update {
  return {
    update_id: updateId++,
    message: { message_id: ++mid, date: 0, chat: chat(tg), from: from(tg), caption, photo: [{ file_id: 'ph-small', file_unique_id: 's', width: 90, height: 90, file_size: 2000 }, { file_id: 'ph-big', file_unique_id: 'b', width: 1280, height: 720, file_size: 90_000 }] },
  } as Update;
}
function cbq(tg: number, data: string, messageId = 1): Update {
  return { update_id: updateId++, callback_query: { id: `cq${updateId}`, from: from(tg), chat_instance: 'x', data, message: { message_id: messageId, date: 0, chat: chat(tg), text: 'x' } } } as Update;
}
/** Guruhdagi xabar: `replyTo` — bot xabariga «Reply». */
function groupMsg(fromId: number, text: string, replyTo: number, chatOverride = group): Update {
  return {
    update_id: updateId++,
    message: {
      message_id: ++mid,
      date: 0,
      chat: chatOverride,
      from: { id: fromId, is_bot: false, first_name: 'Admin' },
      text,
      reply_to_message: { message_id: replyTo, date: 0, chat: chatOverride, from: { id: BOT_ID, is_bot: true, first_name: 'Marra' }, text: 'header' },
    },
  } as Update;
}

/** Jamoa guruhiga yuborilgan oxirgi xabar id si (javob shu xabarga «Reply» qilinadi). */
const lastGroupMessageId = () => {
  const c = toChat(GROUP).at(-1)!;
  return Number(c.payload.__mid);
};

beforeAll(() => {
  bot = getBot()!;
  bot.botInfo = { id: BOT_ID, is_bot: true, first_name: 'Marra', username: 'marrauzbot', can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false, can_connect_to_business: false, has_main_web_app: true } as Bot['botInfo'];
  bot.api.config.use(async (_prev, method, payload) => {
    const p = payload as Record<string, any>;
    calls.push({ method, payload: p });
    const id = Number(p.chat_id);
    const c = id === GROUP ? group : chat(id);
    if (method === 'sendMessage') {
      p.__mid = ++mid;
      return { ok: true, result: { message_id: mid, date: 0, chat: c, text: p.text } } as never;
    }
    if (method === 'sendPhoto') {
      p.__mid = ++mid;
      return { ok: true, result: { message_id: mid, date: 0, chat: c, photo: [{ file_id: String(p.photo), file_unique_id: 'u', width: 1, height: 1 }] } } as never;
    }
    if (method === 'getChatMember') return { ok: true, result: { status: h.members.has(Number(p.user_id)) ? 'member' : 'left', user: { id: Number(p.user_id), is_bot: false, first_name: 'X' } } } as never;
    return { ok: true, result: true } as never;
  });
});

beforeEach(async () => {
  await resetDb();
  await redis().flushall();
  calls.length = 0;
  h.supportChat = String(GROUP);
  h.members = new Set([ADMIN]);
});

const ticketsOf = (userId: string) => prisma.supportTicket.findMany({ where: { userId }, include: { messages: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'asc' } });

/** Botga mos test: 1-savol matnli (short), 2-savol bitta javobli. */
async function shortFirstTest() {
  const sid = await subjectId('sat', 'math');
  return prisma.test.create({
    data: {
      subjectId: sid,
      kind: 'practice',
      title: 'Hisoblash',
      minutes: 20,
      status: 'published',
      sections: {
        create: [
          {
            title: "1-bo'lim",
            questions: {
              create: [
                { sort: 0, type: 'short', prompt: '3 * 4 = ?', options: [], correct: '12', explanation: 'Izoh-S1' },
                { sort: 1, type: 'single', prompt: 'Juft son?', options: ['2', '3'], correct: 'a', explanation: 'Izoh-S2' },
              ],
            },
          },
        ],
      },
    },
  });
}

describe("Bog'lanish: foydalanuvchi oqimi", () => {
  it("menyu tugmasi → mavzu → matn → tasdiq (#id, javob muddati); jamoa guruhiga sarlavhali nusxa; qo'shimcha xabar o'sha murojaatga", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);

    await bot.handleUpdate(msg(tg, "📞 Bog'lanish"));
    expect(lastTo(tg)).toContain("Bog'lanish");
    expect(lastButtons()).toEqual(['st:0', 'st:1', 'st:2', 'st:3', 'st:4', 'sl', 'mn']);

    await bot.handleUpdate(cbq(tg, 'st:1')); // 🐞 Xatolik
    expect(lastTo(tg)).toContain('Xabaringizni yozing');
    expect(lastTo(tg)).toContain('Xatolik');
    expect(lastButtons()).toEqual(['sx', 'mn']);

    await bot.handleUpdate(msg(tg, 'Ilova ochilmayapti <b>'));
    const [ticket] = await ticketsOf(user.id);
    expect(ticket.topic).toBe('bug');
    expect(ticket.status).toBe('open');
    expect(ticket.messages.map((m) => [m.author, m.text])).toEqual([['user', 'Ilova ochilmayapti <b>']]);
    expect(lastTo(tg)).toContain(`#${shortTicket(ticket.id)}`);
    expect(lastTo(tg)).toContain('24 soat');
    expect(lastButtons()).toEqual(['sx', 'mn']);

    const head = lastTo(GROUP);
    expect(head).toContain(`Yangi murojaat #${shortTicket(ticket.id)}`);
    expect(head).toContain('Umid Karimov (@umid_k)');
    expect(head).toContain(String(tg));
    expect(head).toContain('Tekin');
    expect(head).toContain('Xatolik');
    expect(head).toContain('Ilova ochilmayapti &lt;b&gt;'); // foydalanuvchi matni ekranlangan
    expect(head).toContain('Reply');

    // rejim davom etadi: qo'shimcha xabar o'sha murojaatga, guruhga — «yangi xabar» sarlavhasi bilan
    await bot.handleUpdate(msg(tg, "Android 14, so'nggi versiya"));
    const after = await ticketsOf(user.id);
    expect(after).toHaveLength(1);
    expect(after[0].messages).toHaveLength(2);
    expect(lastTo(tg)).toContain("qo'shildi");
    expect(lastTo(GROUP)).toContain(`Murojaat #${shortTicket(ticket.id)}`);
    expect(lastTo(GROUP)).toContain('yangi xabar');

    // «Tayyor» — rejim o'chadi, keyingi matn murojaatga ketmaydi
    await bot.handleUpdate(cbq(tg, 'sx'));
    expect(lastTo(tg)).toContain('Rahmat');
    await bot.handleUpdate(msg(tg, 'salom'));
    expect((await ticketsOf(user.id))[0].messages).toHaveLength(2);
    expect(lastTo(tg)).toContain('menyudan');
  });

  it("/boglanish va izohli rasm: izoh — matn, guruhga rasm sarlavha bilan; «Bekor qilish» rejimni o'chiradi", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    expect(lastButtons()).toContain('st:3');
    await bot.handleUpdate(cbq(tg, 'st:3')); // 💡 Taklif
    await bot.handleUpdate(photo(tg, "Tungi rejim qo'shing"));
    const [ticket] = await ticketsOf(user.id);
    expect(ticket.topic).toBe('suggestion');
    expect(ticket.messages[0].text).toBe("Tungi rejim qo'shing");
    const sentPhoto = of('sendPhoto').at(-1)!;
    expect(String(sentPhoto.payload.chat_id)).toBe(String(GROUP));
    expect(sentPhoto.payload.photo).toBe('ph-big');
    expect(String(sentPhoto.payload.caption)).toContain('💎 Pro');
    expect(String(sentPhoto.payload.caption)).toContain('Taklif');

    // yangi mavzu — «Bekor qilish»: rejim o'chadi
    await bot.handleUpdate(cbq(tg, 'st:4'));
    await bot.handleUpdate(cbq(tg, 'sx'));
    expect(lastTo(tg)).toContain('bekor qilindi');
    await bot.handleUpdate(msg(tg, 'yana'));
    expect((await ticketsOf(user.id))[0].messages).toHaveLength(1);
  });

  it("/paysupport — «To'lov» mavzusi bilan o'sha oqim", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/paysupport'));
    expect(lastTo(tg)).toContain("To'lov bo'yicha murojaat");
    expect(lastButtons()).toEqual(['sx', 'mn']);
    await bot.handleUpdate(msg(tg, 'Chek 12345: Pro ochilmadi'));
    const [ticket] = await ticketsOf(user.id);
    expect(ticket.topic).toBe('payment');
    expect(lastTo(GROUP)).toContain("To'lov");
  });

  it("«Mening murojaatlarim»: holat, oxirgi xabar va jamoaning oxirgi javobi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:2'));
    await bot.handleUpdate(msg(tg, '5-savol javobi xato'));
    const [ticket] = await ticketsOf(user.id);
    await bot.handleUpdate(groupMsg(ADMIN, 'Rahmat, tuzatdik!', lastGroupMessageId()));
    await bot.handleUpdate(cbq(tg, 'sl'));
    const list = lastTo(tg);
    expect(list).toContain('Mening murojaatlarim');
    expect(list).toContain(`#${shortTicket(ticket.id)}`);
    expect(list).toContain('Javob berildi');
    expect(list).toContain('5-savol javobi xato');
    expect(list).toContain('Rahmat, tuzatdik!');
    expect(lastButtons()).toEqual(['sh', 'mn']);
  });
});

describe("Bog'lanish: ustuvorlik (suhbat rejimi va testdagi matnli javob)", () => {
  it("test matnli javob kutayotganda matn — testga; tugmali savolda — murojaatga", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    const test = await shortFirstTest();
    await bot.handleUpdate(cbq(tg, `ti:${test.id}`));
    await bot.handleUpdate(cbq(tg, `ts:${test.id}`));
    const a = await prisma.attempt.findFirstOrThrow({ where: { userId: user.id } });

    // bog'lanish rejimi yoqildi, lekin joriy savol matnli — ogohlantirish
    await bot.handleUpdate(cbq(tg, 'st:4'));
    expect(lastTo(tg)).toContain('javob kutayotgan test savoli');

    await bot.handleUpdate(msg(tg, '12'));
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } })).answers).toMatchObject({ [(await prisma.question.findFirstOrThrow({ where: { sort: 0, section: { testId: test.id } } })).id]: '12' });
    expect(await ticketsOf(user.id)).toHaveLength(0);

    // endi joriy savol tugmali — matn murojaatga (test «tugmalar orqali» demaydi)
    await bot.handleUpdate(msg(tg, 'Savolda rasm chiqmayapti'));
    const [ticket] = await ticketsOf(user.id);
    expect(ticket.messages[0].text).toBe('Savolda rasm chiqmayapti');
    expect(toChat(tg).some((c) => textOf(c).includes('tugmalar orqali'))).toBe(false);
  });

  it("rejim yo'q — tugmali savolda matn «tugmalar orqali»; menyu tugmasi rejimni o'chiradi", async () => {
    const { user } = await makeUser({ pro: true });
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:0'));
    await bot.handleUpdate(msg(tg, '📅 Bugungi reja'));
    expect(await redis().get(`botsupport:mode:${tg}`)).toBeNull();
    await bot.handleUpdate(msg(tg, 'bu murojaat emas'));
    expect(await ticketsOf(user.id)).toHaveLength(0);
  });
});

describe("Bog'lanish: jamoa guruhi", () => {
  async function opened() {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:0'));
    await bot.handleUpdate(msg(tg, "Pul yechildi, Pro yo'q"));
    const [ticket] = await ticketsOf(user.id);
    return { user, tg, ticket, fwd: lastGroupMessageId() };
  }

  it("a'zo «Reply» qilsa — javob saqlanadi, foydalanuvchiga yetkaziladi, guruhda tasdiq", async () => {
    const { user, tg, ticket, fwd } = await opened();
    calls.length = 0;
    await bot.handleUpdate(groupMsg(ADMIN, "Tekshirdik, Pro yoqildi. Uzr!", fwd));
    const t = (await ticketsOf(user.id))[0];
    expect(t.status).toBe('answered');
    expect(t.messages.at(-1)).toMatchObject({ author: 'admin', text: 'Tekshirdik, Pro yoqildi. Uzr!', adminId: null });
    expect(toChat(tg).some((c) => textOf(c).includes('Tekshirdik, Pro yoqildi. Uzr!'))).toBe(true);
    expect(lastTo(GROUP)).toContain(`Javob yuborildi · #${shortTicket(ticket.id)}`);
  });

  it("a'zo bo'lmagan, boshqa chat yoki noma'lum xabarga reply — e'tiborsiz", async () => {
    const { user, fwd } = await opened();
    calls.length = 0;
    await bot.handleUpdate(groupMsg(777_777, 'Men admin emasman', fwd));
    await bot.handleUpdate(groupMsg(ADMIN, 'Boshqa guruh', fwd, { id: -100555, type: 'supergroup', title: 'Begona' }));
    await bot.handleUpdate(groupMsg(ADMIN, "Noma'lum xabar", fwd + 1000));
    const t = (await ticketsOf(user.id))[0];
    expect(t.status).toBe('open');
    expect(t.messages.every((m) => m.author === 'user')).toBe(true);
    expect(of('sendMessage')).toHaveLength(0);
  });

  it("guruh sozlanmagan — murojaat baribir saqlanadi, guruhga hech narsa yuborilmaydi", async () => {
    h.supportChat = '';
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:4'));
    await bot.handleUpdate(msg(tg, 'Salom'));
    expect(await ticketsOf(user.id)).toHaveLength(1);
    expect(toChat(GROUP)).toHaveLength(0);
    expect(lastTo(tg)).toContain('qabul qilindi');
  });

  it("guruh sozlanmagan — Telegram'i bog'langan egasi va qo'llab-quvvatlashga shaxsiy xabar (markaz admini va o'chirilgan emas)", async () => {
    h.supportChat = '';
    const mk = (email: string, role: string, telegramId: bigint, isActive = true) =>
      prisma.adminUser.create({ data: { email, name: role, role, passwordHash: 'x', totpSecret: 'x', telegramId, isActive } });
    await prisma.adminUser.deleteMany({ where: { email: { endsWith: '-dm@test.uz' } } });
    await mk('owner-dm@test.uz', 'owner', 9_100_001n);
    await mk('support-dm@test.uz', 'support', 9_100_002n);
    await mk('center-dm@test.uz', 'center', 9_100_003n);
    await mk('off-dm@test.uz', 'owner', 9_100_004n, false);
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:4'));
    await bot.handleUpdate(msg(tg, 'Markaz bilan hamkorlik'));
    const [ticket] = await ticketsOf(user.id);
    for (const id of [9_100_001, 9_100_002]) {
      expect(lastTo(id)).toContain('Markaz bilan hamkorlik');
      expect(lastTo(id)).toContain(`#${shortTicket(ticket.id)}`);
    }
    expect(toChat(9_100_003)).toHaveLength(0);
    expect(toChat(9_100_004)).toHaveLength(0);
  });
});

describe("Bog'lanish: admin javobi foydalanuvchida", () => {
  it("«📞 PrepPoint jamoasi javobi», «Javob yozish» va «Murojaatni yopish» tugmalari", () => {
    const m = formatSupportReply('cmabc1234567890xyzqwerty1', 'Salom <i>');
    expect(m.text).toContain('PrepPoint jamoasi javobi');
    expect(m.text).toContain('#WERTY1');
    expect(m.text).toContain('Salom &lt;i&gt;');
    const kb = m.keyboard.inline_keyboard.flat().map((b) => ('callback_data' in b ? b.callback_data : ''));
    expect(kb).toEqual(['sr:cmabc1234567890xyzqwerty1', 'sc:cmabc1234567890xyzqwerty1']);
  });

  it("«Javob yozish» — keyingi matn o'sha murojaatga; «Murojaatni yopish» — yopiladi", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, '/boglanish'));
    await bot.handleUpdate(cbq(tg, 'st:2'));
    await bot.handleUpdate(msg(tg, 'Savol'));
    await bot.handleUpdate(cbq(tg, 'mn')); // menyuga — rejim o'chadi
    expect(lastTo(tg)).toContain('Asosiy menyu');
    const [ticket] = await ticketsOf(user.id);

    await bot.handleUpdate(cbq(tg, `sr:${ticket.id}`));
    expect(lastTo(tg)).toContain(`#${shortTicket(ticket.id)}`);
    await bot.handleUpdate(msg(tg, "Qo'shimcha"));
    expect((await ticketsOf(user.id))[0].messages.map((m) => m.text)).toEqual(['Savol', "Qo'shimcha"]);

    await bot.handleUpdate(cbq(tg, `sc:${ticket.id}`));
    expect((await ticketsOf(user.id))[0].status).toBe('closed');
    expect(lastTo(tg)).toContain('yopildi');

    // boshqaning murojaati — yopilmaydi
    const other = await makeUser();
    await bot.handleUpdate(cbq(Number(other.user.telegramId), `sc:${ticket.id}`));
    expect(toasts().at(-1)).toContain('yopib bo');
  });
});

describe('menyu va natija', () => {
  it("eski (emoji'siz) pastki menyu yozuvlari ishlaydi; imtihon menyusida CEFR", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await bot.handleUpdate(msg(tg, 'Test ishlash'));
    expect(lastButtons()).toEqual(expect.arrayContaining(['tx:sat:0', 'tx:ielts:0', 'tx:cefr:0', 'mn']));
    expect(lastTo(tg)).toContain('Test ishlash');
    await bot.handleUpdate(msg(tg, '📚 Test ishlash'));
    expect(lastButtons()).toContain('tx:cefr:0');
    await bot.handleUpdate(msg(tg, 'Takrorlash (3)'));
    expect(lastTo(tg)).toContain('Takrorlash');
    await bot.handleUpdate(msg(tg, 'Natijalar'));
    expect(lastTo(tg)).toContain('Hali yakunlangan test');
    await bot.handleUpdate(msg(tg, 'Yordam'));
    expect(lastTo(tg)).toContain('/boglanish');
    await bot.handleUpdate(msg(tg, '💎 Pro'));
    expect(lastTo(tg)).toContain('PrepPoint Pro');
  });

  it("tekin foydalanuvchining /reja: reja yopiq — «vazifa yo'q» emas, Pro taklifi va «Menyu»", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    await prisma.goal.create({ data: { userId: user.id, examCode: 'sat', target: 1400, examDate: '2099-01-01', minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '19:00', baseline: { type: 'beginner' } } });
    await bot.handleUpdate(msg(tg, '📅 Bugungi reja'));
    expect(lastTo(tg)).toContain("Shaxsiy reja — Pro'da");
    expect(lastButtons()).toEqual(['tm', 'mn']);
  });

  it("tekin foydalanuvchining daraja testi: «Test yakunlandi», natija — Pro'da (ball yo'q); /natijalar — 🔒", async () => {
    const { user } = await makeUser();
    const tg = Number(user.telegramId);
    const sid = await subjectId('sat', 'math');
    const test = await prisma.test.create({
      data: {
        subjectId: sid,
        kind: 'diagnostic',
        title: 'SAT daraja testi',
        minutes: 20,
        status: 'published',
        sections: { create: [{ title: "1-bo'lim", questions: { create: [{ sort: 0, type: 'single', prompt: 'Savol', options: ['A', 'B'], correct: 'a', explanation: 'Izoh-L' }] } }] },
      },
    });
    await bot.handleUpdate(cbq(tg, `ti:${test.id}`));
    await bot.handleUpdate(cbq(tg, `ts:${test.id}`));
    const a = await prisma.attempt.findFirstOrThrow({ where: { userId: user.id } });
    await bot.handleUpdate(cbq(tg, `qa:${a.id}:0:0`));
    const card = toChat(tg).map(textOf).find((s) => s.includes('Test yakunlandi'));
    expect(card).toBeDefined();
    expect(card).toContain("Pro'da");
    expect(card).not.toContain('Ball');
    // «Yana test» yo'q (qattiq paywall'da u ham Pro devori); + «Natija va rejani ochish», «Ilovada ko'rish» (web_app / url)
    expect(lastButtons()).toEqual(['mn']);
    await bot.handleUpdate(msg(tg, '📊 Natijalar'));
    expect(lastTo(tg)).toContain('🔒 Pro');
    expect(lastTo(tg)).not.toMatch(/<b>\d/);
  });
});
