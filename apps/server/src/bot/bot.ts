import { Bot, GrammyError, InlineKeyboard, Keyboard } from 'grammy';
import { config } from '../config';
import { prisma } from '../db';
import { log } from '../lib/log';
import { redis } from '../redis';
import { botToken, loadSettings, settings } from '../services/settings';
import { BotBlockedError, setNotificationSender } from '../services/notifications';
import { botText, fillText, loadBotContent } from '../services/botContent';
import { safeGrantWelcomePro } from '../services/welcome';
import { track } from '../services/events';
import { enabledProviders, planUzs } from '../services/payments';
import { planStars } from '../services/subscription';
import { appLink, escapeName, isGone, normalizePhone } from './common';
import { setPaymentBot, setupPaymentHandlers } from './payments';
import type { BotTextKey } from './texts';

export { appLink } from './common';
export { createStarsInvoice, refundStars, setStarSubscriptionCanceled, stopStarsRenewal } from './payments';

/**
 * Marra boti (faqat shaxsiy chat):
 *  /start — salom, telefon raqamini so'rash (faqat o'z kontakti, «Keyinroq» mumkin), Mini App tugmasi;
 *  /reja — bugungi vazifalar; /pro — obuna; /yordam; /paysupport (Telegram Stars talabi).
 *  To'lov: pre_checkout_query, successful_payment, refunded_payment — bot/payments.ts (Davra'dan o'zgarishsiz).
 * Productionda webhook rejimida (secret_token tekshiriladi), devda polling.
 */

const UPDATES = ['message', 'callback_query', 'pre_checkout_query', 'my_chat_member'] as const;
const API_TIMEOUT_SEC = 60;

let bot: Bot | null = null;
let botTokenUsed = '';
let wantPolling = false;

const t = (key: BotTextKey, params?: Record<string, string | number>) => fillText(botText('uz', key), params);

/** Bugungi reja matni (services/plans.ts ro'yxatdan o'tkazadi — bot bazaga bog'liq bo'lmasin). */
type TodayProvider = (userId: string) => Promise<{ title: string; minutes: number }[] | null>;
let todayProvider: TodayProvider = async () => null;
export function setTodayProvider(p: TodayProvider): void {
  todayProvider = p;
}

/**
 * Joriy bot. Token admin paneldan (Sozlamalar → Telegram bot) o'zgartirilsa, keyingi chaqiruvda
 * yangi token bilan qayta yaratiladi.
 */
export function getBot(): Bot | null {
  const token = botToken();
  if (!token) return null;
  if (!bot || botTokenUsed !== token) {
    const old = bot;
    const b = new Bot(token, { client: { timeoutSeconds: API_TIMEOUT_SEC } });
    bot = b;
    botTokenUsed = token;
    statusCache = null;
    setupHandlers(b);
    setNotificationSender(sendWithButton, (sp) => appLink(sp));
    setPaymentBot(() => bot);
    void loadBotContent();
    if (old) {
      log.info('bot token changed — reconnecting');
      if (wantPolling) void ensureBotPolling();
      else if (config.BOT_MODE === 'webhook') void configureBot(webhookUrl()).catch((err) => log.warn({ err }, 'webhook setup after token change failed'));
    }
  }
  return bot;
}

export function webhookUrl(): string {
  return `${(config.PUBLIC_API_URL || config.PUBLIC_URL).replace(/\/$/, '')}/bot/webhook`;
}

let pollingBot: Bot | null = null;
let pollingBusy = false;

export async function ensureBotPolling(): Promise<void> {
  if (!wantPolling || pollingBusy) return;
  const b = getBot();
  if (!b || b === pollingBot) return;
  pollingBusy = true;
  try {
    if (pollingBot) await pollingBot.stop().catch(() => undefined);
    pollingBot = b;
    await b.api.deleteWebhook();
    void b.start({ allowed_updates: [...UPDATES], onStart: () => log.info('bot polling started') }).catch((err) => log.error({ err }, 'bot polling stopped'));
  } catch (err) {
    log.error({ err }, "bot polling failed to start (token noto'g'ri bo'lishi mumkin)");
  } finally {
    pollingBusy = false;
  }
}

export async function startBotPolling(): Promise<void> {
  wantPolling = true;
  await ensureBotPolling();
}

export async function stopBotPolling(): Promise<void> {
  wantPolling = false;
  await pollingBot?.stop().catch(() => undefined);
  pollingBot = null;
}

let statusCache: { at: number; value: { configured: boolean; username: string | null; error: string | null } } | null = null;

/** Admin panel uchun: token bor-yo'qligi va Telegram uni qabul qilyaptimi. */
export async function botStatus(): Promise<{ configured: boolean; username: string | null; error: string | null }> {
  const b = getBot();
  if (!b) return { configured: false, username: null, error: null };
  if (statusCache && Date.now() - statusCache.at < 60_000) return statusCache.value;
  let value: { configured: boolean; username: string | null; error: string | null };
  try {
    const me = await b.api.getMe();
    value = { configured: true, username: me.username ?? null, error: null };
  } catch (err) {
    value = { configured: true, username: null, error: err instanceof GrammyError ? err.description : (err as Error).message };
  }
  statusCache = { at: Date.now(), value };
  return value;
}

async function sendWithButton(chatId: string, text: string, button?: { text: string; url: string }) {
  const b = getBot();
  if (!b) return;
  try {
    await b.api.sendMessage(chatId, text, {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: button ? new InlineKeyboard().url(button.text, button.url) : undefined,
    });
  } catch (err) {
    if (isGone(err)) throw new BotBlockedError();
    if (err instanceof GrammyError && err.error_code === 429) {
      await new Promise((r) => setTimeout(r, (err.parameters?.retry_after ?? 1) * 1000));
      throw err; // navbat qayta urinadi
    }
    throw err;
  }
}

/** Ilovani ochish tugmasi: HTTPS bo'lsa web_app, devda — oddiy havola. */
export function openAppKeyboard(path = '/', label: BotTextKey = 'btn_open'): InlineKeyboard {
  const base = config.PUBLIC_URL.replace(/\/$/, '');
  const kb = new InlineKeyboard();
  return base.startsWith('https://') ? kb.webApp(t(label), base + path) : kb.url(t(label), appLink());
}

/** Bot orqali ro'yxatdan o'tgan yoki qaytgan foydalanuvchi. Yangi bo'lsa — sovg'a Pro (Mini App bilan bir xil qoida). */
async function upsertFromChat(from: { id: number; first_name?: string; last_name?: string; username?: string }) {
  const telegramId = BigInt(from.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  if (existing) {
    return prisma.user.update({ where: { id: existing.id }, data: { botStarted: true, botBlocked: false, firstName: from.first_name ?? existing.firstName, lastSeenAt: new Date() } });
  }
  try {
    const user = await prisma.user.create({ data: { telegramId, firstName: from.first_name ?? null, lastName: from.last_name ?? null, username: from.username ?? null, botStarted: true, language: 'uz', settings: {} } });
    track(user.id, 'signup', { from: 'bot' });
    await safeGrantWelcomePro(user);
    return user;
  } catch {
    return prisma.user.findUniqueOrThrow({ where: { telegramId } });
  }
}

function phoneKeyboard() {
  return new Keyboard().requestContact(t('btn_send_phone')).row().text(t('btn_later')).resized().oneTime();
}

function setupHandlers(b: Bot) {
  // Bir xil yangilanish ikki marta ishlanmasin (webhook qayta urinishi)
  b.use(async (ctx, next) => {
    const key = `bot:upd:${ctx.update.update_id}`;
    try {
      if ((await redis().set(key, '1', 'EX', 3600, 'NX')) !== 'OK') return;
    } catch {
      /* Redis vaqtincha yo'q — yangilanishni yo'qotgandan ko'ra ishlagan ma'qul */
    }
    try {
      await next();
    } catch (err) {
      if (isGone(err)) {
        if (ctx.from && (!ctx.chat || ctx.chat.type === 'private')) await prisma.user.updateMany({ where: { telegramId: BigInt(ctx.from.id) }, data: { botBlocked: true } }).catch(() => undefined);
        return;
      }
      log.error({ err, update: ctx.update.update_id }, 'bot handler error');
      // To'lov yangilanishi yo'qolmasin: xato tashqariga chiqadi va Telegram qayta yuboradi
      if (ctx.preCheckoutQuery || ctx.message?.successful_payment || ctx.message?.refunded_payment) {
        await redis().del(key).catch(() => undefined);
        throw err;
      }
    }
  });

  setupPaymentHandlers(b);

  b.on('my_chat_member', async (ctx) => {
    const m = ctx.myChatMember;
    if (m.chat.type !== 'private') return;
    const blocked = m.new_chat_member.status === 'kicked';
    await prisma.user.updateMany({ where: { telegramId: BigInt(m.from.id) }, data: { botBlocked: blocked } });
  });

  const priv = b.chatType('private');

  priv.command('start', async (ctx) => {
    const user = await upsertFromChat(ctx.from);
    if (user.isBanned) return void (await ctx.reply(t('banned')));
    await ctx.reply(t('start', { name: escapeName(ctx.from.first_name) }), { parse_mode: 'HTML', reply_markup: user.phone ? openAppKeyboard() : undefined });
    if (!user.phone) {
      await prisma.user.update({ where: { id: user.id }, data: { botStep: 'phone' } });
      await ctx.reply(t(settings.bool('bot.requirePhone') ? 'ask_phone_required' : 'ask_phone'), { parse_mode: 'HTML', reply_markup: phoneKeyboard() });
    }
  });

  priv.on('message:contact', async (ctx) => {
    const user = await upsertFromChat(ctx.from);
    const c = ctx.message.contact;
    const phone = c.user_id === ctx.from.id ? normalizePhone(c.phone_number) : null;
    if (!phone) return void (await ctx.reply(t('phone_not_yours'), { reply_markup: phoneKeyboard() }));
    await prisma.user.update({ where: { id: user.id }, data: { phone, botStep: 'done' } });
    track(user.id, 'phone_shared');
    await ctx.reply(t('phone_saved'), { reply_markup: { remove_keyboard: true } });
    await ctx.reply(t('plan_no_goal'), { reply_markup: openAppKeyboard() });
  });

  priv.on('message:text', async (ctx, next) => {
    if (ctx.message.text !== botText('uz', 'btn_later')) return next();
    const user = await upsertFromChat(ctx.from);
    if (settings.bool('bot.requirePhone')) return void (await ctx.reply(t('ask_phone_required'), { parse_mode: 'HTML', reply_markup: phoneKeyboard() }));
    await prisma.user.update({ where: { id: user.id }, data: { botStep: 'later' } });
    await ctx.reply(t('phone_later'), { reply_markup: { remove_keyboard: true } });
    await ctx.reply(t('plan_no_goal'), { reply_markup: openAppKeyboard() });
  });

  priv.command('reja', async (ctx) => {
    const user = await upsertFromChat(ctx.from);
    const items = await todayProvider(user.id);
    if (items === null) return void (await ctx.reply(t('plan_no_goal'), { reply_markup: openAppKeyboard('/onboarding') }));
    if (!items.length) return void (await ctx.reply(t('plan_empty'), { reply_markup: openAppKeyboard() }));
    const list = items.map((i) => t('plan_item', { title: escapeName(i.title), minutes: i.minutes })).join('\n');
    await ctx.reply(`${t('plan_head')}\n\n${list}`, { parse_mode: 'HTML', reply_markup: openAppKeyboard() });
  });

  priv.command('pro', async (ctx) => {
    await upsertFromChat(ctx.from);
    await loadSettings();
    const uzs = (n: number) => `${n.toLocaleString('ru-RU').replace(/ /g, ' ')} so'm`;
    const local = enabledProviders().some((p) => p !== 'stars');
    const monthly = local ? uzs(planUzs('monthly')) : `${planStars('monthly')} Stars`;
    const yearly = local ? uzs(planUzs('yearly')) : `${planStars('yearly')} Stars`;
    await ctx.reply(t('premium_info', { monthly, yearly }), { parse_mode: 'HTML', reply_markup: openAppKeyboard('/pro', 'btn_premium') });
  });

  priv.command(['yordam', 'help'], async (ctx) => {
    const u = settings.str('app.supportUsername') || config.SUPPORT_USERNAME;
    await ctx.reply(`${t('help')}\n\n${u ? t('support', { username: u }) : t('support_none')}`, { parse_mode: 'HTML', reply_markup: openAppKeyboard() });
  });

  priv.command('paysupport', async (ctx) => {
    const u = settings.str('app.supportUsername') || config.SUPPORT_USERNAME;
    await ctx.reply(u ? t('paysupport', { username: u }) : t('paysupport_none'));
  });
}

/** Webhook, buyruqlar menyusi va Mini App tugmasini sozlash (scripts/setup-bot.ts). */
export async function configureBot(webhookUrlValue: string | null): Promise<void> {
  const b = getBot();
  if (!b) throw new Error('BOT_TOKEN sozlanmagan');
  await loadBotContent(true);
  if (webhookUrlValue) {
    await b.api.setWebhook(webhookUrlValue, { secret_token: config.BOT_WEBHOOK_SECRET, allowed_updates: [...UPDATES], drop_pending_updates: false });
  }
  await b.api.setMyCommands([
    { command: 'start', description: t('cmd_start') },
    { command: 'reja', description: t('cmd_reja') },
    { command: 'pro', description: t('cmd_pro') },
    { command: 'yordam', description: t('cmd_yordam') },
    { command: 'paysupport', description: t('cmd_paysupport') },
  ]);
  await b.api.setChatMenuButton({ menu_button: { type: 'web_app', text: t('menu_button').slice(0, 20), web_app: { url: config.PUBLIC_URL } } });
  try {
    await b.api.setMyDescription(t('bot_description'));
    await b.api.setMyShortDescription(t('bot_short_description'));
  } catch (err) {
    log.warn({ err }, 'bot description setup failed');
  }
}
