/**
 * Botni sozlash (idempotent, deploydan keyin bir marta):
 *   npm run setup:bot -w @marra/server             — webhook va buyruqlar menyusi; tavsif, qisqa tavsif va Mini App
 *                                                    menyu tugmasi faqat bo'sh bo'lsa o'rnatiladi
 *   npm run setup:bot -w @marra/server -- --force  — tavsiflar va menyu tugmasi ham majburan yangilanadi
 * Bot nomi o'zgartirilmaydi (BotFather'da egasi qo'ygan nom qoladi).
 * Webhook manzili: <PUBLIC_API_URL yoki PUBLIC_URL>/bot/webhook
 * Buyruqlar menyusi (setMyCommands, har safar yangilanadi — bot/bot.ts COMMANDS):
 *   /start /test /takrorlash /reja /natijalar /taklif /pro /yordam /paysupport
 * Kunlik savol kanali (bot.dailyChannel) uchun botni kanalga «xabar yuborish» huquqi bilan admin qiling.
 */
import { config } from '../src/config';
import { configureBot, getBot, webhookUrl } from '../src/bot/bot';
import { loadSettings, settings } from '../src/services/settings';

const url = config.BOT_MODE === 'webhook' ? webhookUrl() : null;
const force = process.argv.includes('--force');

/** Kunlik savol kanali sozlangan bo'lsa: bot u yerda post yoza oladimi (aks holda worker har kuni o'tkazib yuboradi). */
async function checkDailyChannel(): Promise<string> {
  const channel = settings.str('bot.dailyChannel').trim();
  const api = getBot()?.api;
  if (!channel || !api) return "kunlik savol kanali: o'chiq";
  try {
    const me = await api.getMe();
    const m = await api.getChatMember(channel, me.id);
    const ok = m.status === 'creator' || (m.status === 'administrator' && m.can_post_messages !== false);
    return ok ? `kunlik savol kanali: ${channel} — tayyor` : `kunlik savol kanali: ${channel} — bot admin emas yoki post yozish huquqi yo'q`;
  } catch (e) {
    return `kunlik savol kanali: ${channel} — tekshirib bo'lmadi (${e instanceof Error ? e.message : String(e)})`;
  }
}

loadSettings(true)
  .then(() => configureBot(url, { force }))
  .then(async (done) => {
    console.log(`Bot sozlandi: ${done.join(', ') || "o'zgarish yo'q"}.`, url ? `Webhook: ${url}` : "(webhook o'rnatilmadi: BOT_MODE != webhook)");
    console.log(await checkDailyChannel());
    process.exit(0);
  })
  .catch((e) => {
    // xato matni chiqariladi (so'rov tafsilotlarida token bo'lishi mumkin)
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
