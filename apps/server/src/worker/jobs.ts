import { PREMIUM_DEFAULTS } from '@marra/shared';
import { settings } from '../services/settings';
import { prisma } from '../db';
import { keys, redis } from '../redis';
import { log } from '../lib/log';
import { tashkentDate, tashkentHour } from '../lib/util';
import { expireSubscriptions } from '../services/subscription';
import { closeExpiredAttempts } from '../services/attempts';
import { notify } from '../services/notifications';
import { processQueuedReviews } from '../services/ai/review';
import '../services/review'; // xatolar daftari: ishchi yopgan urinishlar uchun ham yakunlash hook'i
import { remindersTick } from '../services/reminders';
import { broadcastTick } from '../services/broadcasts';
import { weeklyTick } from '../services/weekly';
import { dailyTick } from '../services/daily';
import { nightlyTick } from '../services/coachPlan';
import { controlTick, eveningTick } from '../services/control';
import { centerDigestTick } from '../services/centers';

/**
 * Davriy ishlar (worker jarayoni). To'lov bilan bog'liqlari (obuna muddati, Pro eslatmalari, to'lanmagan
 * buyurtmalarni yopish) Davra'dan o'zgarishsiz ko'chirilgan — docs/PAYMENT_PORT.md.
 */

/** Bir martalik bajarilishni kafolatlash (bir nechta worker bo'lsa ham). */
export async function once(key: string, ttlSec: number): Promise<boolean> {
  return (await redis().set(key, '1', 'EX', ttlSec, 'NX')) === 'OK';
}

async function premiumReminders() {
  const now = Date.now();
  const from = new Date(now + (PREMIUM_DEFAULTS.expiryReminderDays - 1) * 86400_000);
  const to = new Date(now + PREMIUM_DEFAULTS.expiryReminderDays * 86400_000);
  const users = await prisma.user.findMany({ where: { premiumUntil: { gt: from, lte: to }, botStarted: true, botBlocked: false }, select: { id: true, premiumUntil: true } });
  for (const u of users) {
    // avtomatik uzayadigan Stars obunasi bo'lsa eslatma kerak emas
    const auto = await prisma.subscription.findFirst({ where: { userId: u.id, provider: 'stars', plan: 'monthly', status: 'active', autoRenew: true } });
    if (auto) continue;
    // faqat sovg'a Pro tugayapti — unga alohida eslatma bor (welcomeReminders)
    if (await prisma.welcomeGrant.findFirst({ where: { userId: u.id, expiresAt: { gte: new Date(u.premiumUntil!.getTime() - 60_000) } }, select: { userId: true } })) continue;
    const until = u.premiumUntil!.toISOString().slice(0, 10);
    if (!(await once(keys.remind('premium', `${u.id}:${until}`), 10 * 86400))) continue;
    await notify({ userId: u.id, kind: 'premium_expiring', text: 'premium_expiring', params: { days: PREMIUM_DEFAULTS.expiryReminderDays, until }, openApp: { label: 'btn_premium' } });
  }
}

/** Sovg'a Pro tugashiga ~12 soat qolganda — hali obuna bo'lmaganlarga bir marta eslatma (admin: welcome.reminder). */
export const WELCOME_REMIND_HOURS = 12;
export async function welcomeReminders(now = new Date()): Promise<number> {
  if (!settings.bool('welcome.reminder')) return 0;
  const due = await prisma.welcomeGrant.findMany({
    where: { remindedAt: null, userId: { not: null }, expiresAt: { gt: now, lte: new Date(now.getTime() + WELCOME_REMIND_HOURS * 3600_000) } },
    select: { telegramId: true, userId: true, expiresAt: true, user: { select: { proUntil: true, botStarted: true, botBlocked: true } } },
    take: 500,
  });
  let sent = 0;
  for (const g of due) {
    // bir marta: belgi birinchi qo'yiladi (parallel worker ham ikkinchi marta yubormaydi)
    const mark = await prisma.welcomeGrant.updateMany({ where: { telegramId: g.telegramId, remindedAt: null }, data: { remindedAt: now } });
    if (!mark.count || !g.userId || !g.user) continue;
    // sotib olgan yoki Pro boshqa yo'l bilan uzaygan bo'lsa — eslatma kerak emas
    if (g.user.proUntil && g.user.proUntil.getTime() > g.expiresAt.getTime() + 60_000) continue;
    if (!g.user.botStarted || g.user.botBlocked) continue;
    const hours = Math.max(1, Math.round((g.expiresAt.getTime() - now.getTime()) / 3600_000));
    await notify({ userId: g.userId, kind: 'premium_expiring', text: 'welcome_pro_ending', params: { hours }, openApp: { label: 'btn_subscribe' } }, { dedupeKey: `welcome:${g.userId}` });
    sent++;
  }
  return sent;
}

/** To'lanmay qolgan mahalliy buyurtmalar (Click / Payme / Uzum) bir sutkadan keyin yopiladi. */
export async function expireOrders() {
  const old = new Date(Date.now() - 24 * 3600_000);
  // hali to'lov tizimiga yetib bormagan buyurtmalar
  await prisma.paymentOrder.updateMany({ where: { status: 'pending', state: 0, providerTxId: null, createdAt: { lt: old } }, data: { status: 'cancelled' } });
  // Yaratilgan, lekin bajarilmagan tranzaksiya — «vaqt tugadi» (reason 4). Provayderning 12 soatlik oynasi buyurtma
  // yaratilgan paytdan emas, tranzaksiya yaratilgan paytdan (createTime) hisoblanadi: jonli tranzaksiya bekor qilinmasin.
  const txOld = new Date(Date.now() - 12 * 3600_000);
  await prisma.paymentOrder.updateMany({
    where: { status: 'pending', state: 1, OR: [{ createTime: { lt: txOld } }, { createTime: null, createdAt: { lt: old } }] },
    data: { status: 'cancelled', state: -1, reason: 4, cancelTime: new Date() },
  });
}

/** Maxfiylik siyosatidagi muddat: hodisalar 12 oy saqlanadi. */
async function cleanup() {
  if (tashkentHour() === 4 && (await once(keys.remind('cleanup', tashkentDate()), 26 * 3600))) {
    await prisma.event.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 365 * 86400_000) } } });
  }
}

/**
 * REST API banni Redis'dagi `ban:{id}` kaliti bo'yicha tekshiradi. Redis tozalansa, bloklanganlar qayta kira olmasin:
 * `users.is_banned` bo'yicha kesh tiklanadi.
 */
async function banCacheResync() {
  const banned = await prisma.user.findMany({ where: { isBanned: true }, select: { id: true }, take: 5000 });
  for (const u of banned) {
    if (!(await redis().exists(keys.ban(u.id)))) await redis().set(keys.ban(u.id), JSON.stringify({ reason: '' }), 'EX', 10 * 365 * 86400);
  }
}

interface Job {
  name: string;
  everyMs: number;
  run: () => Promise<unknown>;
}

export const JOBS: Job[] = [
  { name: 'expire-subscriptions', everyMs: 10 * 60_000, run: expireSubscriptions },
  { name: 'premium-reminders', everyMs: 60 * 60_000, run: premiumReminders },
  { name: 'welcome-reminders', everyMs: 15 * 60_000, run: () => welcomeReminders() },
  { name: 'expire-orders', everyMs: 60 * 60_000, run: expireOrders },
  { name: 'cleanup', everyMs: 30 * 60_000, run: cleanup },
  { name: 'ban-cache-resync', everyMs: 5 * 60_000, run: banCacheResync },
  // vaqti o'tgan testlar: javobli — yakunlanadi (natija botga ham boradi), javobsiz — «abandoned»
  { name: 'close-expired-attempts', everyMs: 60_000, run: () => closeExpiredAttempts() },
  // IELTS Writing/Speaking AI baholash navbati
  { name: 'ai-reviews', everyMs: 10_000, run: () => processQueuedReviews() },
  // kunlik reja eslatmasi, yarim tunda vazifalarni siljitish, mock kuni va imtihon arafasi xabarlari
  { name: 'reminders', everyMs: 60_000, run: () => remindersTick() },
  // admin paneldan yuborilgan ommaviy xabarlar
  { name: 'broadcasts', everyMs: 15_000, run: () => broadcastTick() },
  // bot: yakshanba 18:00 dan haftalik hisobot (bot.weeklyReport) va kanalga kunlik savol (bot.dailyChannel)
  { name: 'weekly-report', everyMs: 5 * 60_000, run: () => weeklyTick() },
  { name: 'daily-question', everyMs: 60_000, run: () => dailyTick() },
  // AI reja: 00:30–05:00 har maqsad uchun kechki qayta tuzish va murabbiy matni (GoalDay)
  { name: 'nightly-plan', everyMs: 5 * 60_000, run: () => nightlyTick() },
  // nazorat: eslatma soatida 2/3/4+ kun o'tkazganlarga xabar (qisqa variant, eskalatsiya)
  { name: 'control', everyMs: 60_000, run: () => controlTick() },
  // 21:00 — kun yakuni
  { name: 'evening-summary', everyMs: 5 * 60_000, run: () => eveningTick() },
  // 07:00 — markaz adminlariga «orqada qolganlar» hisoboti
  { name: 'center-digest', everyMs: 5 * 60_000, run: () => centerDigestTick() },
];

/** Keyingi vazifalar (eslatmalar, AI navbati, xabar tarqatish) o'z ishlarini shu ro'yxatga qo'shadi. */
export function registerJob(job: Job): void {
  if (!JOBS.some((j) => j.name === job.name)) JOBS.push(job);
}

export function startJobs(): () => void {
  const timers: NodeJS.Timeout[] = [];
  for (const job of JOBS) {
    let running = false;
    const exec = async () => {
      if (running) return;
      running = true;
      try {
        await job.run();
      } catch (err) {
        log.error({ err, job: job.name }, 'job failed');
      } finally {
        running = false;
      }
    };
    timers.push(setInterval(exec, job.everyMs));
    setTimeout(exec, 5_000);
  }
  return () => timers.forEach(clearInterval);
}
