/**
 * Botni sozlash (idempotent, deploydan keyin bir marta):
 *   npm run setup:bot -w @marra/server             — webhook va buyruqlar menyusi; tavsif, qisqa tavsif va Mini App
 *                                                    menyu tugmasi faqat bo'sh bo'lsa o'rnatiladi
 *   npm run setup:bot -w @marra/server -- --force  — tavsiflar va menyu tugmasi ham majburan yangilanadi
 * Bot nomi o'zgartirilmaydi (BotFather'da egasi qo'ygan nom qoladi).
 * Webhook manzili: <PUBLIC_API_URL yoki PUBLIC_URL>/bot/webhook
 */
import { config } from '../src/config';
import { configureBot, webhookUrl } from '../src/bot/bot';
import { loadSettings } from '../src/services/settings';

const url = config.BOT_MODE === 'webhook' ? webhookUrl() : null;
const force = process.argv.includes('--force');

loadSettings(true)
  .then(() => configureBot(url, { force }))
  .then((done) => {
    console.log(`Bot sozlandi: ${done.join(', ') || "o'zgarish yo'q"}.`, url ? `Webhook: ${url}` : "(webhook o'rnatilmadi: BOT_MODE != webhook)");
    process.exit(0);
  })
  .catch((e) => {
    // xato matni chiqariladi (so'rov tafsilotlarida token bo'lishi mumkin)
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
