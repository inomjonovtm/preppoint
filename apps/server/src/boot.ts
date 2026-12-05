import { config } from './config';
import { buildApp } from './api/app';
import { ensureBotPolling, getBot, setTodayProvider, startBotPolling, stopBotPolling } from './bot/bot';
import { todayList } from './services/plans';
import { prisma } from './db';
import { log } from './lib/log';
import { startJobs } from './worker/jobs';
import { startNotificationWorker } from './services/notifications';
import { isMemoryRedis } from './redis';
import { loadSettings } from './services/settings';

// bot /reja buyrug'i bugungi rejani shu yerdan oladi (bot bazaga bevosita bog'lanmasin)
setTodayProvider(todayList);

type Stop = () => Promise<void>;

/** API + bot servisi: REST, Telegram webhook, to'lovlar (bot tokeni admin paneldan ham o'zgaradi). */
export async function startApi(): Promise<Stop> {
  const app = await buildApp();
  await app.listen({ port: config.API_PORT, host: config.HOST });
  await loadSettings(true);
  if (config.BOT_MODE === 'polling') await startBotPolling();
  else getBot();
  // admin paneldan token o'zgartirilsa — bot yangi token bilan qayta ulanadi
  const watch = setInterval(() => void loadSettings().then(() => (config.BOT_MODE === 'polling' ? ensureBotPolling() : void getBot())).catch(() => undefined), 20_000);
  return async () => {
    clearInterval(watch);
    if (config.BOT_MODE === 'polling') await stopBotPolling();
    await app.close();
  };
}

/** Worker: bildirishnomalar navbati + davriy vazifalar (obuna muddati, eslatmalar, AI baholash). */
export async function startWorker(): Promise<Stop> {
  getBot();
  await loadSettings(true);
  const w = startNotificationWorker();
  const stopJobs = startJobs();
  log.info({ queue: isMemoryRedis ? 'memory' : 'bullmq' }, 'worker started');
  return async () => {
    stopJobs();
    await w?.close();
  };
}

export function runMain(starters: (() => Promise<Stop>)[]) {
  Promise.all(starters.map((s) => s()))
    .then((stops) => {
      let closing = false;
      const shutdown = async () => {
        if (closing) return;
        closing = true;
        log.info('shutting down');
        for (const s of stops) await s().catch((err) => log.error({ err }, 'stop failed'));
        await prisma.$disconnect();
        process.exit(0);
      };
      process.on('SIGTERM', shutdown);
      process.on('SIGINT', shutdown);
    })
    .catch((err) => {
      log.error({ err }, 'failed to start');
      process.exit(1);
    });
  process.on('unhandledRejection', (err) => log.error({ err: err as Error }, 'unhandled rejection'));
}
