import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { GrammyError } from 'grammy';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { signAdminToken } from '../../src/auth/jwt';
import { getBot } from '../../src/bot/bot';
import { supportClose, supportReply, supportThreads, supportWrite } from '../../src/services/support';
import { updateSettings } from '../../src/services/settings';
import { api, makeUser, resetDb } from './helpers';

/** Haqiqiy grammY bot (soxta token), Bot API chaqiruvi tarmoqqa chiqmaydi — sendMessage o'rniga josus. */
const FAKE_TOKEN = '123456:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const sendMessage = vi.fn(async (..._args: unknown[]) => ({ message_id: 1 }) as never);

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await prisma.$executeRawUnsafe('TRUNCATE support_tickets, admin_users, audit_log CASCADE');
  await updateSettings({ 'bot.token': FAKE_TOKEN });
  sendMessage.mockReset();
  sendMessage.mockResolvedValue({ message_id: 1 } as never);
  vi.spyOn(getBot()!.api, 'sendMessage').mockImplementation(sendMessage as never);
});

async function admin(role: 'owner' | 'content' | 'support' | 'center') {
  const a = await prisma.adminUser.create({ data: { email: `${role}-${Math.random().toString(36).slice(2, 8)}@marra.test`, name: `Admin ${role}`, role, passwordHash: await bcrypt.hash('parol-parol-1', 4), totpSecret: 'X' } });
  return { a, h: { authorization: `Bearer ${signAdminToken(a.id, role)}` } };
}

describe('murojaatlar: xizmat', () => {
  it("birinchi xabar yangi murojaat ochadi, keyingilari unga qo'shiladi; yopilgandan keyin — yangisi", async () => {
    const { user } = await makeUser();
    const w1 = await supportWrite(user.id, 'Salom, to\'lov o\'tmadi', { topic: 'payment' });
    expect(w1.isNew).toBe(true);
    const w2 = await supportWrite(user.id, 'Yana bir savol', { topic: 'bug' });
    expect(w2).toEqual({ ticketId: w1.ticketId, isNew: false });
    const t = await prisma.supportTicket.findUniqueOrThrow({ where: { id: w1.ticketId } });
    expect(t.topic).toBe('payment'); // mavzu faqat yangi murojaatda
    expect(t.status).toBe('open');
    expect(await prisma.supportMessage.count({ where: { ticketId: w1.ticketId } })).toBe(2);

    await supportClose(user.id, w1.ticketId);
    const w3 = await supportWrite(user.id, 'Yangi muammo');
    expect(w3.isNew).toBe(true);
    expect(w3.ticketId).not.toBe(w1.ticketId);
  });

  it("javob: holat answered, foydalanuvchi yozsa yana open va lastMessageAt yangilanadi", async () => {
    const { user } = await makeUser();
    const { ticketId } = await supportWrite(user.id, 'Savol');
    const before = (await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } })).lastMessageAt;
    await new Promise((r) => setTimeout(r, 5));
    await supportReply(ticketId, 'Javob', null);
    const t1 = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(t1.status).toBe('answered');
    expect(t1.lastMessageAt.getTime()).toBeGreaterThan(before.getTime());

    await new Promise((r) => setTimeout(r, 5));
    const w = await supportWrite(user.id, 'Rahmat, lekin yana bir narsa');
    expect(w).toEqual({ ticketId, isNew: false });
    const t2 = await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(t2.status).toBe('open');
    expect(t2.lastMessageAt.getTime()).toBeGreaterThan(t1.lastMessageAt.getTime());

    const threads = await supportThreads(user.id);
    expect(threads).toHaveLength(1);
    expect(threads[0].messages.map((m) => m.author)).toEqual(['user', 'admin', 'user']);
  });

  it("javob bot orqali yetkaziladi: sarlavha, HTML ekranlangan matn, «Javob yozish» va «Murojaatni yopish» tugmalari", async () => {
    await updateSettings({ 'bot.username': 'marra_test_bot', 'bot.token': FAKE_TOKEN });
    const { user } = await makeUser();
    const { ticketId } = await supportWrite(user.id, 'Savol');
    await supportReply(ticketId, 'Narx <b>29 000</b> & bepul', 'admin-1');
    expect(sendMessage).toHaveBeenCalledTimes(1);
    const [chatId, text, opts] = sendMessage.mock.calls[0] as [string, string, { parse_mode: string; reply_markup: { inline_keyboard: { text: string; callback_data?: string }[][] } }];
    expect(chatId).toBe(user.telegramId.toString());
    expect(text).toContain('jamoasi javobi');
    expect(text).toContain('Narx &lt;b&gt;29 000&lt;/b&gt; &amp; bepul');
    expect(opts.parse_mode).toBe('HTML');
    // bot/support.ts formatSupportReply — admin panel va guruhdagi «Reply» javobi bir xil ko'rinishda
    expect(opts.reply_markup.inline_keyboard.flat().map((b) => b.callback_data)).toEqual([`sr:${ticketId}`, `sc:${ticketId}`]);
    const msg = await prisma.supportMessage.findFirstOrThrow({ where: { ticketId, author: 'admin' } });
    expect(msg.adminId).toBe('admin-1');
  });

  it("bot 403 qaytarsa foydalanuvchi botBlocked bo'ladi, javob baribir saqlanadi", async () => {
    const { user } = await makeUser();
    const { ticketId } = await supportWrite(user.id, 'Savol');
    sendMessage.mockRejectedValueOnce(new GrammyError('Forbidden', { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }, 'sendMessage', {}));
    await supportReply(ticketId, 'Javob', null);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).botBlocked).toBe(true);
    expect((await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } })).status).toBe('answered');
  });

  it("boshqaning murojaatini yopib bo'lmaydi (404)", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const { ticketId } = await supportWrite(a.user.id, 'Savol');
    await expect(supportClose(b.user.id, ticketId)).rejects.toMatchObject({ status: 404 });
    expect((await prisma.supportTicket.findUniqueOrThrow({ where: { id: ticketId } })).status).toBe('open');
  });
});

describe('murojaatlar: yo\'llar', () => {
  it('foydalanuvchi: yozish, ro\'yxat, yopish; matn tekshiruvi', async () => {
    const { auth } = await makeUser();
    expect((await api(app, 'POST', '/api/support', auth, { text: '   ' })).status).toBe(400);
    expect((await api(app, 'POST', '/api/support', auth, { text: 'x'.repeat(2001) })).status).toBe(400);
    expect((await api(app, 'POST', '/api/support', auth, { text: 'Salom', topic: 'nimadir' })).status).toBe(400);
    const w = await api(app, 'POST', '/api/support', auth, { text: 'Salom', topic: 'bug' });
    expect(w.status).toBe(200);
    expect(w.body.ticketId).toBeTruthy();
    const list = await api(app, 'GET', '/api/support', auth);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ id: w.body.ticketId, status: 'open', topic: 'bug', messages: [{ author: 'user', text: 'Salom' }] });
    expect((await api(app, 'POST', `/api/support/${w.body.ticketId}/close`, auth)).status).toBe(200);
    expect((await api(app, 'GET', '/api/support', auth)).body[0].status).toBe('closed');
  });

  it('foydalanuvchi boshqaning murojaatini yopa olmaydi', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const w = await api(app, 'POST', '/api/support', a.auth, { text: 'Salom' });
    expect((await api(app, 'POST', `/api/support/${w.body.ticketId}/close`, b.auth)).status).toBe(404);
  });

  it("admin: ro'yxat (o'qilmagan, oxirgi xabar), suhbat, javob, holat; audit; ruxsatlar", async () => {
    const { user, auth } = await makeUser();
    await api(app, 'POST', '/api/support', auth, { text: 'Birinchi' });
    await api(app, 'POST', '/api/support', auth, { text: 'Ikkinchi' });
    const { a, h } = await admin('support');

    const list = await api(app, 'GET', '/api/admin/support?status=open', h);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);
    expect(list.body.counts).toEqual({ open: 1, answered: 0, closed: 0 });
    const row = list.body.items[0];
    expect(row).toMatchObject({ status: 'open', unread: 2, user: { id: user.id, telegramId: user.telegramId.toString(), isPro: false }, lastMessage: { author: 'user', text: 'Ikkinchi' } });

    expect((await api(app, 'POST', `/api/admin/support/${row.id}/reply`, h, { text: '' })).status).toBe(400);
    const r = await api(app, 'POST', `/api/admin/support/${row.id}/reply`, h, { text: 'Javobimiz' });
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('answered');
    expect(r.body.unread).toBe(0);
    expect(r.body.messages.at(-1)).toMatchObject({ author: 'admin', text: 'Javobimiz', adminName: a.name });
    expect(sendMessage).toHaveBeenCalledTimes(1);

    await api(app, 'POST', '/api/support', auth, { text: 'Uchinchi' });
    const t = await api(app, 'GET', `/api/admin/support/${row.id}`, h);
    expect(t.body).toMatchObject({ status: 'open', unread: 1 });
    expect(t.body.messages).toHaveLength(4);

    const p = await api(app, 'PATCH', `/api/admin/support/${row.id}`, h, { status: 'closed' });
    expect(p.status).toBe(200);
    expect(p.body.status).toBe('closed');
    expect((await api(app, 'GET', '/api/admin/support?status=closed', h)).body.total).toBe(1);

    const logs = await prisma.auditLog.findMany({ where: { entity: 'support', entityId: row.id }, orderBy: { createdAt: 'asc' } });
    expect(logs.map((l) => l.action)).toEqual(['reply', 'status']);

    // «content» va markaz roli murojaatlarni ko'rmaydi
    expect((await api(app, 'GET', '/api/admin/support', (await admin('content')).h)).status).toBe(403);
    expect((await api(app, 'GET', '/api/admin/support', (await admin('center')).h)).status).toBe(403);
    expect((await api(app, 'GET', '/api/admin/support/nope', h)).status).toBe(404);
  });

  it("sozlama bot.supportChatId: guruh id yoki @username, boshqasi — 400", async () => {
    await expect(updateSettings({ 'bot.supportChatId': '-1001234567890' })).resolves.toEqual(['bot.supportChatId']);
    await expect(updateSettings({ 'bot.supportChatId': '-4012345678' })).resolves.toBeTruthy();
    await expect(updateSettings({ 'bot.supportChatId': '@marra_support' })).resolves.toBeTruthy();
    await expect(updateSettings({ 'bot.supportChatId': '' })).resolves.toBeTruthy();
    await expect(updateSettings({ 'bot.supportChatId': 'https://t.me/x' })).rejects.toMatchObject({ status: 400 });
  });
});
