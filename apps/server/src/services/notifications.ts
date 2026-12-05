import { Queue, Worker, type Job } from 'bullmq';
import { isLang, pickLang, type Lang, type UserSettings } from '@marra/shared';
import { prisma } from '../db';
import { isMemoryRedis, redisConnectionForBull } from '../redis';
import { log } from '../lib/log';
import { escapeHtml } from '../lib/util';
import { readSettings } from './users';
import type { BotTextKey } from '../bot/texts';
import { botText } from './botContent';

/**
 * Bot bildirishnomalari navbat orqali yuboriladi (Telegram ~30 xabar/soniya limiti).
 * Bot faqat /start bosgan va botni bloklamagan foydalanuvchiga yozadi; foydalanuvchi
 * sozlamalarda turlarni o'chira oladi.
 */
export type NotificationKind =
  | 'premium_expiring' // notifications.premium
  | 'payment_success' // har doim (tranzaksion)
  | 'refund_done'
  | 'reminder' // notifications.reminders (kunlik reja, mock kuni, imtihon oldi)
  | 'ai_review' // har doim (foydalanuvchi o'zi so'ragan baho tayyor)
  | 'admin_message'; // har doim (admin panel → foydalanuvchi → «Bot orqali xabar»)

const PREF: Record<NotificationKind, keyof UserSettings['notifications'] | null> = {
  admin_message: null,
  premium_expiring: 'premium',
  reminder: 'reminders',
  ai_review: null,
  payment_success: null,
  refund_done: null,
};

export interface LocalText {
  uz: string;
  ru: string;
  en?: string;
}

export interface NotificationJob {
  userId: string;
  kind: NotificationKind;
  /** Bot matni kaliti, tayyor matn (`raw`) yoki har til uchun alohida matn (`i18n`; inglizchasi bo'lmasa o'zbekcha). */
  text: BotTextKey | { raw: string } | { i18n: LocalText };
  params?: Record<string, string | number>;
  /** Tilga bog'liq parametrlar (masalan sovrin nomi): `params` ustiga qo'shiladi. */
  paramsByLang?: Partial<Record<Lang, Record<string, string | number>>>;
  /** Mini App'ni ochuvchi tugma: startapp parametri (masalan result_<id>). */
  openApp?: { label: BotTextKey; startParam?: string };
}

export type Sender = (chatId: string, text: string, button?: { text: string; url: string }) => Promise<void>;

let sender: Sender | null = null;
let appLinkBuilder: (startParam?: string) => string = () => '';

export function setNotificationSender(s: Sender, linkBuilder: (startParam?: string) => string): void {
  sender = s;
  appLinkBuilder = linkBuilder;
}

export function renderText(lang: Lang, key: NotificationJob['text'], params: Record<string, string | number> = {}): string {
  const tpl = typeof key === 'string' ? botText(lang, key) : 'i18n' in key ? pickLang(lang, key.i18n.uz, key.i18n.ru, key.i18n.en) : key.raw;
  // xabar HTML rejimida yuboriladi: qo'yiladigan qiymatlar (test nomi, ism...) ekranlanadi, aks holda Telegram 400 qaytaradi
  // qiymati yo'q joy (masalan, yangilanishdan oldin navbatga tushgan xabarda {tier}) qalin matn oxirida bo'sh joy qoldirmasin
  return tpl.replace(/\{(\w+)\}/g, (_, k) => escapeHtml(String(params[k] ?? ''))).replace(/ +(<\/b>)/g, '$1');
}

export class BotBlockedError extends Error {}

async function deliver(job: NotificationJob): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: job.userId } });
  if (!user || !user.botStarted || user.botBlocked || user.isBanned) return;
  const pref = PREF[job.kind];
  if (pref && !readSettings(user.settings).notifications[pref]) return;
  if (!sender) {
    log.warn({ kind: job.kind }, 'notification sender not configured (BOT_MODE=off?)');
    return;
  }
  const lang: Lang = isLang(user.language) ? user.language : 'uz';
  const text = renderText(lang, job.text, { ...job.params, ...(job.paramsByLang?.[lang] ?? job.paramsByLang?.uz) });
  const button = job.openApp ? { text: botText(lang, job.openApp.label), url: appLinkBuilder(job.openApp.startParam) } : undefined;
  try {
    await sender(user.telegramId.toString(), text, button);
  } catch (err) {
    if (err instanceof BotBlockedError) {
      await prisma.user.update({ where: { id: user.id }, data: { botBlocked: true } });
      return;
    }
    throw err;
  }
}

// ───────────── Navbat: Redis bo'lsa BullMQ, "memory" rejimida jarayon ichidagi navbat ─────────────

const QUEUE = 'notifications';
let queue: Queue<NotificationJob> | null = null;
const memQueue: NotificationJob[] = [];
let memRunning = false;

async function runMemQueue() {
  if (memRunning) return;
  memRunning = true;
  while (memQueue.length) {
    const job = memQueue.shift()!;
    try {
      await deliver(job);
    } catch (err) {
      log.warn({ err, kind: job.kind }, 'notification failed');
    }
    await new Promise((r) => setTimeout(r, 40)); // ~25/s
  }
  memRunning = false;
}

export async function notify(job: NotificationJob, opts: { dedupeKey?: string; delayMs?: number } = {}): Promise<void> {
  if (isMemoryRedis) {
    setTimeout(() => {
      memQueue.push(job);
      void runMemQueue();
    }, opts.delayMs ?? 0);
    return;
  }
  if (!queue) queue = new Queue<NotificationJob>(QUEUE, { connection: redisConnectionForBull() });
  await queue.add(job.kind, job, {
    // BullMQ maxsus ID'da ":" ni qabul qilmaydi (xato tashlaydi) — xavfsiz belgiga almashtiramiz
    jobId: opts.dedupeKey?.replace(/:/g, '_'),
    delay: opts.delayMs,
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  });
}

export async function notifyMany(userIds: string[], make: (userId: string) => NotificationJob, dedupePrefix?: string): Promise<void> {
  for (const id of userIds) await notify(make(id), { dedupeKey: dedupePrefix ? `${dedupePrefix}:${id}` : undefined });
}

/** Faqat worker jarayonida ishga tushiriladi. */
export function startNotificationWorker(): Worker<NotificationJob> | null {
  if (isMemoryRedis) return null;
  const w = new Worker<NotificationJob>(QUEUE, async (job: Job<NotificationJob>) => deliver(job.data), {
    connection: redisConnectionForBull(),
    concurrency: 5,
    limiter: { max: 25, duration: 1000 },
  });
  w.on('failed', (job, err) => log.warn({ err, kind: job?.data.kind }, 'notification job failed'));
  return w;
}
