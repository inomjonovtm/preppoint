/**
 * Botni sozlash: webhook (secret_token bilan), buyruqlar menyusi, Mini App menyu tugmasi, bot tavsifi.
 *   npm run setup:bot -w @marra/server
 * Webhook manzili: <PUBLIC_API_URL yoki PUBLIC_URL>/bot/webhook
 */
import { config } from '../src/config';
import { configureBot, webhookUrl } from '../src/bot/bot';
import { loadSettings } from '../src/services/settings';

const url = config.BOT_MODE === 'webhook' ? webhookUrl() : null;

loadSettings(true)
  .then(() => configureBot(url))
  .then(() => {
    console.log('Bot sozlandi.', url ? `Webhook: ${url}` : "(webhook o'rnatilmadi: BOT_MODE != webhook)");
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
