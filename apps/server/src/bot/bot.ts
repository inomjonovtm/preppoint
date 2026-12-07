import { Bot, GrammyError, InlineKeyboard, type Context } from 'grammy';
import type { User } from '@prisma/client';
import { config } from '../config';
import { prisma } from '../db';
import { log } from '../lib/log';
import { redis } from '../redis';
import { botToken, loadSettings, settings } from '../services/settings';
import { BotBlockedError, setNotificationSender } from '../services/notifications';
import { loadBotContent } from '../services/botContent';
import { track } from '../services/events';
import { enabledProviders, planUzs } from '../services/payments';
import { extraExamDiscountSetting, hasAnyPro, planStars } from '../services/subscription';
import { aiStatus } from '../services/ai/budget';
import { encodeCb } from '../services/botQuiz';
import { warmMath } from '../services/mathImage';
import { appLink, escapeName, isGone, menuButtonUpdate, normalizePhone, retryOn429, siteUrl } from './common';
import { setPaymentBot, setupPaymentHandlers } from './payments';
import { awaitsShortAnswer, handleQuizText, handleStartPayload, registerQuizHooks, setupQuiz, showPlan, showResults, showTestMenu } from './quiz';
import { handleReviewText, showReviewStart } from './review';
import { REF_PAYLOAD, attachFromStart, showReferral } from './referral';
import { clearSupportMode, handleSupportMessage, setupSupportGroup, showSupportHome, startSupportTopic, supportModeActive } from './support';
import { addAppButton, addHomeButton, isLabel, menuFor, menuItemOf, openAppKeyboard, phoneKeyboard, t, upsertFromChat, upsertFromChatEx, userOf } from './ui';
import { setupWebLogin, showWebLogin } from './webLogin';
import { setupControl } from './control';
import { bindCenterAdmin } from '../services/centers';
import { LOGIN_PAYLOAD } from '../services/webLogin';

export { appLink } from './common';
export { openAppKeyboard } from './ui';
export { createStarsInvoice, refundStars, setStarSubscriptionCanceled, stopStarsRenewal } from './payments';

/**
 * PrepPoint boti (faqat shaxsiy chat):
 *  /start — qisqa salom, «Bepul testni boshlash» (ilova) va pastki menyu (Pro / tekin — ui.ts menuKeyboard);
 *    telefon raqami: bot.requirePhone yoqilgan bo'lsa — darhol (majburiy), aks holda birinchi testdan keyin bir marta;
 *  /ustoz — Ustoz Nur (ilovadagi AI chat);
 *    ?start=test_<id> | result_<id> | dq_<post>_<harf> | ref_<kod> | tests | plan | results | review | pro |
 *    support (bog'lanish bo'limi) | markaz (o'quv markazi murojaati — saytdagi «Hamkor bo'lish») |
 *    login_<token> (brauzerda kirish — bot/webLogin.ts);
 *  /test — botda test yechish (bot/quiz.ts); /takrorlash — xatolar daftari (bot/review.ts); /reja — bugungi reja;
 *  /natijalar — so'nggi natijalar; /taklif — taklif havolasi (bot/referral.ts); /pro — obuna; /yordam;
 *  /boglanish — PrepPoint jamoasiga yozish (bot/support.ts); /paysupport — o'sha oqim, «To'lov» mavzusi (Stars talabi).
 *  Murojaatlar guruhi (bot.supportChatId) — admin «Reply» bilan javob beradi (bot/support.ts).
 *  To'lov: pre_checkout_query, successful_payment, refunded_payment — bot/payments.ts (o'zgarishsiz).
 * Productionda webhook rejimida (secret_token tekshiriladi), devda polling.
 * Bot API: 429 — `retry_after` qisqa bo'lsa kutib qayta yuboriladi (common.retryOn429); 403 — foydalanuvchi
 * `botBlocked` deb belgilanadi (xato middleware'i).
 */

const UPDATES = ['message', 'callback_query', 'pre_checkout_query', 'my_chat_member'] as const;
const API_TIMEOUT_SEC = 60;

let bot: Bot | null = null;
let botTokenUsed = '';
let wantPolling = false;

/**
 * boot.ts bugungi reja manbasini shu yerda ro'yxatdan o'tkazadi. Endi /reja rejani to'g'ridan-to'g'ri
 * services/plans.ts dan oladi (har vazifaga «Botda yechish» tugmasi kerak) — funksiya moslik uchun qoldirilgan.
 */
type TodayProvider = (userId: string) => Promise<{ title: string; minutes: number }[] | null>;
export function setTodayProvider(_p: TodayProvider): void {
  /* moslik uchun */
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
    b.api.config.use(retryOn429);
    bot = b;
    botTokenUsed = token;
    statusCache = null;
    setupHandlers(b);
    // MathJax'ni oldindan yuklab qo'yish (birinchi formulali savol kutmasin); testlarda kerak emas
    if (process.env.NODE_ENV !== 'test' && !old) setTimeout(warmMath, 3000).unref();
    setNotificationSender(sendWithButton, (sp) => appLink(sp));
    setPaymentBot(() => bot);
    registerQuizHooks(() => bot?.api ?? null);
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

/** Ro'yxatdan o'tgach (3 qadam): yo'nalishni tanlash (ilova) va bepul daraja testi (botda). */
function nextStepsKeyboard(): InlineKeyboard {
  return addAppButton(new InlineKeyboard(), t('btn_choose_goal'), '/onboarding').row().text(t('btn_menu_test'), encodeCb({ op: 'tm' }));
}

/** /ustoz: Pro va AI yoqilgan — chatni ochish; tekin — Pro taklifi; kalit yo'q — «dam olmoqda». */
async function sendUstoz(ctx: { reply: (text: string, other?: object) => Promise<unknown> }, user: User) {
  await loadSettings();
  const pro = await hasAnyPro(user);
  if (!pro) {
    const kb = addAppButton(new InlineKeyboard(), t('btn_premium'), '/pro').row();
    return void (await ctx.reply(`${t('ustoz_info')}\n\n${t('ustoz_pro')}`, { parse_mode: 'HTML', reply_markup: addHomeButton(kb) }));
  }
  if (!aiStatus().tutor) return void (await ctx.reply(`${t('ustoz_info')}\n\n${t('ustoz_off')}`, { parse_mode: 'HTML', reply_markup: addHomeButton(new InlineKeyboard()) }));
  const kb = addAppButton(new InlineKeyboard(), t('btn_ustoz_open'), '/ustoz/chat').row();
  await ctx.reply(t('ustoz_info'), { parse_mode: 'HTML', reply_markup: addHomeButton(kb) });
}

const supportUsername = () => settings.str('app.supportUsername') || config.SUPPORT_USERNAME;

async function sendHelp(ctx: { reply: (text: string, other?: object) => Promise<unknown> }) {
  const u = supportUsername();
  const kb = new InlineKeyboard().text(t('btn_menu_support'), encodeCb({ op: 'sh' }));
  addAppButton(kb, t('btn_open'), '/').row();
  await ctx.reply(`${t('help')}\n\n${u ? t('support', { username: escapeName(u) }) : t('support_none')}`, { parse_mode: 'HTML', reply_markup: addHomeButton(kb) });
}

async function sendPro(ctx: { reply: (text: string, other?: object) => Promise<unknown> }) {
  await loadSettings();
  const uzs = (n: number) => `${n.toLocaleString('ru-RU').replace(/ /g, ' ')} so'm`;
  const local = enabledProviders().some((p) => p !== 'stars');
  const monthly = local ? uzs(planUzs('monthly')) : `${planStars('monthly')} Stars`;
  const yearly = local ? uzs(planUzs('yearly')) : `${planStars('yearly')} Stars`;
  const pct = extraExamDiscountSetting();
  const discount = pct > 0 ? `\nIkkinchi imtihon uchun −${pct}% chegirma.` : '';
  await ctx.reply(t('premium_info', { monthly, yearly, discount }), { parse_mode: 'HTML', reply_markup: addHomeButton(openAppKeyboard('/pro', 'btn_premium', 'pro').row()) });
}

function setupHandlers(b: Bot) {
  // Bir xil yangilanish ikki marta ishlanmasin (webhook qayta urinishi); xato bo'lsa foydalanuvchi javobsiz qolmasin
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
      // boshqa hollarda — muloyim javob
      try {
        // tugma bosilgan bo'lsa — ogohlantirish oynasi; so'rovga allaqachon javob berilgan bo'lsa — chatga xabar
        const alerted = ctx.callbackQuery ? await ctx.answerCallbackQuery({ text: t('error_generic'), show_alert: true }).then(() => true, () => false) : false;
        if (!alerted && ctx.chat?.type === 'private') await ctx.reply(t('error_generic'));
      } catch {
        /* javob ham yetib bormadi — log yetarli */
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

  setupWebLogin(b);
  setupControl(b);
  setupQuiz(b);
  setupSupportGroup(b);

  const priv = b.chatType('private');

  /** Bloklangan hisob: pastki menyu ham olinadi (tugmalar ishlamaydi). */
  const banned = (ctx: { reply: (text: string, other?: object) => Promise<unknown> }) => ctx.reply(t('banned'), { reply_markup: { remove_keyboard: true } });

  priv.command('start', async (ctx) => {
    const { user, created } = await upsertFromChatEx(ctx.from);
    if (user.isBanned) return void (await banned(ctx));
    await clearSupportMode(user.telegramId);
    let payload = (ctx.match ?? '').trim();
    // brauzerda kirish (login_<token>): telefon so'ralmaydi — tasdiqlash 5 daqiqa ichida bo'lishi kerak
    const login = LOGIN_PAYLOAD.exec(payload);
    if (login) return void (await showWebLogin(ctx, user, login[1]));
    // markaz admini Telegram'ini bog'lash (cadm_<token>) — kunlik «orqada qolganlar» hisoboti uchun
    const cadm = /^cadm_([a-f0-9]{32})$/.exec(payload);
    if (cadm) {
      const role = await bindCenterAdmin(cadm[1], BigInt(ctx.from.id));
      return void (await ctx.reply(t(!role ? 'center_tg_expired' : role === 'center' ? 'center_tg_linked' : 'admin_tg_linked'), { parse_mode: 'HTML' }));
    }
    // taklif havolasi: faqat yangi foydalanuvchi bog'lanadi, so'ng oddiy start (telefon so'rash ham)
    const ref = REF_PAYLOAD.exec(payload);
    if (ref) {
      payload = '';
      // yangi: shu yerda yaratilgan yoki botga birinchi marta kelgan (masalan, ilovada ochilgan) hisob;
      // qolgan shartlar (24 soat, maqsadsiz, o'zini emas) — services/referral.ts
      if (created || !user.botStep) await attachFromStart(user.id, ref[1]);
    }
    const needPhone = !user.phone && settings.bool('bot.requirePhone');
    if (payload) {
      // havola bilan kelgan (test, natija, kunlik savol…): telefon majburiy bo'lsa — raqamdan keyin ochiladi
      if (needPhone) await stashPayload(ctx.from.id, payload);
      else {
        if (payload === 'pro') return sendPro(ctx);
        if (await handleStartPayload(ctx, user, payload)) return;
      }
    }
    const name = escapeName(ctx.from.first_name);
    if (user.phone || !needPhone) {
      // qaytgan foydalanuvchi: pastki menyu qayta ko'rsatiladi (yo'qolgan bo'lsa ham tiklanadi)
      if (user.botStep && user.botStep !== 'phone') return void (await ctx.reply(t('start_back', { name }), { parse_mode: 'HTML', reply_markup: await menuFor(user) }));
      // yangi: qisqa salom va bitta tugma — ilova (yo'nalish → bepul daraja testi). Raqam birinchi testdan keyin so'raladi.
      await ctx.reply(t('start', { name }), { parse_mode: 'HTML', reply_markup: addAppButton(new InlineKeyboard(), t('btn_start_free'), '/') });
      await ctx.reply(t('menu_text'), { parse_mode: 'HTML', reply_markup: await menuFor(user) });
      await prisma.user.update({ where: { id: user.id }, data: { botStep: 'done' } });
      return;
    }
    await ctx.reply(t('start', { name }), { parse_mode: 'HTML' });
    await prisma.user.update({ where: { id: user.id }, data: { botStep: 'phone' } });
    await ctx.reply(t(settings.bool('bot.requirePhone') ? 'ask_phone_required' : 'ask_phone'), { parse_mode: 'HTML', reply_markup: phoneKeyboard() });
  });

  priv.on('message:contact', async (ctx) => {
    const user = await upsertFromChat(ctx.from);
    if (user.isBanned) return void (await banned(ctx));
    const c = ctx.message.contact;
    const phone = c.user_id === ctx.from.id ? normalizePhone(c.phone_number) : null;
    if (!phone) return void (await ctx.reply(t('phone_not_yours'), { reply_markup: phoneKeyboard() }));
    await prisma.user.update({ where: { id: user.id }, data: { phone, botStep: 'done' } });
    track(user.id, 'phone_shared');
    await ctx.reply(t('phone_saved'), { reply_markup: await menuFor(user) });
    // testdan keyin so'ralgan raqam — «boshlaymiz» qadamlari kerak emas
    if (user.botStep === 'asked') return;
    // raqam so'ralgani uchun kutib turgan havola (test, natija, kunlik savol) — endi ochiladi
    const sp = await popPayload(ctx.from.id);
    if (sp === 'pro') return sendPro(ctx);
    if (sp && (await handleStartPayload(ctx, { ...user, phone, botStep: 'done' }, sp))) return;
    await ctx.reply(t('next_steps'), { reply_markup: nextStepsKeyboard() });
  });

  /** Buyruq: foydalanuvchi (bloklangan bo'lsa — rad). Boshqa bo'limga o'tildi — «Bog'lanish» yozish rejimi o'chadi. */
  const userCommand = (name: string | string[], run: (ctx: Context, user: User) => Promise<unknown>) =>
    priv.command(name, async (ctx) => {
      const user = await upsertFromChat(ctx.from);
      if (user.isBanned) return void (await banned(ctx));
      await clearSupportMode(user.telegramId);
      await run(ctx, user);
    });

  userCommand('test', (ctx, user) => showTestMenu(ctx, user));
  userCommand('takrorlash', (ctx, user) => showReviewStart(ctx, user));
  userCommand('reja', (ctx, user) => showPlan(ctx, user));
  userCommand('ustoz', (ctx, user) => sendUstoz(ctx, user));
  userCommand('natijalar', (ctx, user) => showResults(ctx, user));
  userCommand('taklif', (ctx, user) => showReferral(ctx, user));
  userCommand('pro', (ctx) => sendPro(ctx));
  userCommand(['yordam', 'help'], (ctx) => sendHelp(ctx));
  userCommand('boglanish', (ctx, user) => showSupportHome(ctx, user));
  // Telegram Stars talabi: /paysupport bo'lishi shart — «Bog'lanish» oqimi, «To'lov» mavzusi bilan
  userCommand('paysupport', async (ctx, user) => {
    const u = supportUsername();
    await startSupportTopic(ctx, user, 'payment', { intro: u ? t('paysupport', { username: escapeName(u) }) : t('paysupport_none'), awaitsAnswer: await awaitsShortAnswer(user) });
  });

  /**
   * Matn — ustuvorlik (bot/support.ts ham qarang):
   *  1) buyruq va pastki menyu tugmasi (yangi emoji'li yoki eski yozuv) — o'z bo'limi, «Bog'lanish» rejimi o'chadi;
   *  2) bot testi / takrorlash joriy savolga matnli javob kutyapti — matn o'sha javob;
   *  3) «Bog'lanish» rejimi yoqilgan — matn murojaatga;
   *  4) test (tugmali savol — «tugmalar orqali»), takrorlash; aks holda «menyudan tanlang».
   */
  priv.on('message:text', async (ctx) => {
    const text = ctx.message.text;
    const user = await upsertFromChat(ctx.from);
    if (user.isBanned) return void (await banned(ctx));
    if (text.startsWith('/')) return void (await ctx.reply(t('unknown_text'), { reply_markup: await menuFor(user) }));
    if (isLabel(text, 'btn_later')) {
      if (settings.bool('bot.requirePhone')) return void (await ctx.reply(t('ask_phone_required'), { parse_mode: 'HTML', reply_markup: phoneKeyboard() }));
      await prisma.user.update({ where: { id: user.id }, data: { botStep: 'later' } });
      await ctx.reply(t('phone_later'), { reply_markup: await menuFor(user) });
      if (user.botStep !== 'asked') await ctx.reply(t('next_steps'), { reply_markup: nextStepsKeyboard() });
      return;
    }
    const item = menuItemOf(text);
    if (item) {
      await clearSupportMode(user.telegramId);
      if (item === 'test') return showTestMenu(ctx, user);
      if (item === 'review') return showReviewStart(ctx, user);
      if (item === 'plan') return showPlan(ctx, user);
      if (item === 'results') return showResults(ctx, user);
      if (item === 'pro') return sendPro(ctx);
      if (item === 'support') return showSupportHome(ctx, user);
      if (item === 'ustoz') return sendUstoz(ctx, user);
      // inline web_app tugma — Mini App initData bilan ochiladi (pastki klaviaturadagi web_app tugma uni bermaydi)
      if (item === 'app') return void (await ctx.reply(t('open_app'), { parse_mode: 'HTML', reply_markup: openAppKeyboard('/') }));
      return sendHelp(ctx);
    }
    if (await awaitsShortAnswer(user)) {
      if (await handleQuizText(ctx, user, text)) return;
      if (await handleReviewText(ctx, user, text)) return;
    }
    if (await handleSupportMessage(ctx, user, { text })) return;
    if (await handleQuizText(ctx, user, text)) return;
    if (await handleReviewText(ctx, user, text)) return;
    // telefon majburiy, raqam hali yo'q — menyu emas, raqam so'rash tugmasi
    if (!user.phone && settings.bool('bot.requirePhone')) return void (await ctx.reply(t('ask_phone_required'), { parse_mode: 'HTML', reply_markup: phoneKeyboard() }));
    await ctx.reply(t('unknown_text'), { reply_markup: await menuFor(user) });
  });

  // «Bog'lanish» rejimida rasm (izohi bilan) — murojaatga
  priv.on('message:photo', async (ctx, next) => {
    const user = await upsertFromChat(ctx.from);
    if (user.isBanned) return void (await banned(ctx));
    if (await handleSupportMessage(ctx, user, { text: ctx.message.caption ?? '', photo: ctx.message.photo })) return;
    return next();
  });

  // Boshqa xabar turlari (rasm, ovoz, stiker…) — javobsiz qolmasin
  priv.on('message', async (ctx, next) => {
    if (ctx.message.successful_payment || ctx.message.refunded_payment) return next();
    if (ctx.from && !ctx.message.contact) {
      const user = await prisma.user.findUnique({ where: { telegramId: BigInt(ctx.from.id) }, select: { telegramId: true } });
      if (user && (await supportModeActive(user.telegramId))) return void (await ctx.reply(t('support_unsupported')));
    }
    await ctx.reply(t('unknown_text'), ctx.from ? { reply_markup: await menuFor(await userOf(ctx.from)) } : {});
  });

  // Tanilmagan yoki eskirgan tugma (masalan, eski versiyadagi callback) — «soat» belgisi osilib qolmasin
  b.on('callback_query', async (ctx) => {
    await ctx.answerCallbackQuery({ text: t('quiz_stale') }).catch(() => undefined);
  });
}

/** Telefon majburiy bo'lganda /start havolasi raqam yuborilguncha saqlanadi (1 soat). */
const payloadKey = (tg: number) => `bot:sp:${tg}`;
async function stashPayload(tg: number, payload: string): Promise<void> {
  await redis().set(payloadKey(tg), payload.slice(0, 64), 'EX', 3600).catch(() => undefined);
}
async function popPayload(tg: number): Promise<string | null> {
  try {
    const v = await redis().get(payloadKey(tg));
    if (v) await redis().del(payloadKey(tg));
    return v;
  } catch {
    return null;
  }
}

const COMMANDS = ['start', 'test', 'ustoz', 'takrorlash', 'reja', 'natijalar', 'taklif', 'pro', 'boglanish', 'yordam', 'paysupport'] as const;

/**
 * Webhook, buyruqlar menyusi, Mini App menyu tugmasi va bot profili (scripts/setup-bot.ts; idempotent).
 * Bot nomi (BotFather'da egasi qo'ygan) o'zgartirilmaydi. Tavsif, qisqa tavsif va menyu tugmasi faqat bo'sh
 * bo'lsa o'rnatiladi — egasining matni ustidan yozilmaydi (`force` — majburan yangilash).
 */
export async function configureBot(webhookUrlValue: string | null, opts: { force?: boolean } = {}): Promise<string[]> {
  const b = getBot();
  if (!b) throw new Error('BOT_TOKEN sozlanmagan');
  const done: string[] = [];
  await loadBotContent(true);
  if (webhookUrlValue) {
    await b.api.setWebhook(webhookUrlValue, { secret_token: config.BOT_WEBHOOK_SECRET, allowed_updates: [...UPDATES], drop_pending_updates: false });
    done.push('webhook');
  }
  await b.api.setMyCommands(COMMANDS.map((c) => ({ command: c, description: t(`cmd_${c}`) })));
  done.push('commands');
  const site = siteUrl();
  if (site) {
    const cur = await b.api.getChatMenuButton().catch(() => null);
    // domen almashganda (PUBLIC_URL yangi) tugma eski manzilda qolmasin — egasining matni saqlanadi
    const next = menuButtonUpdate(cur as Parameters<typeof menuButtonUpdate>[0], site, t('menu_button'), opts.force);
    if (next) {
      await b.api.setChatMenuButton({ menu_button: next });
      done.push('menu_button');
    }
  }
  try {
    const desc = await b.api.getMyDescription();
    if (opts.force || !desc.description.trim()) {
      await b.api.setMyDescription(t('bot_description').slice(0, 512));
      done.push('description');
    }
    const short = await b.api.getMyShortDescription();
    if (opts.force || !short.short_description.trim()) {
      await b.api.setMyShortDescription(t('bot_short_description').slice(0, 120));
      done.push('short_description');
    }
  } catch (err) {
    log.warn({ err }, 'bot description setup failed');
  }
  return done;
}
