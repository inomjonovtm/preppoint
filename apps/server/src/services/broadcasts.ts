import type { Broadcast, Prisma } from '@prisma/client';
import { prisma } from '../db';
import { log } from '../lib/log';
import { notify } from './notifications';

/**
 * Ommaviy xabar (admin panel → Bot → Xabar tarqatish). Auditoriya: { activeDays?, tier?, exam? }.
 * Worker har 15 soniyada: vaqti kelgan xabarni bo'lib-bo'lib bildirishnoma navbatiga qo'yadi (Telegram limiti navbatda);
 * `cursor` — uzilishdan keyin davom ettirish uchun.
 */

export interface Segment {
  activeDays?: number;
  tier?: 'free' | 'pro';
  exam?: 'sat' | 'ielts' | 'milliy' | 'cefr';
}
const BATCH = 200;

export function segmentWhere(s: Segment, now = new Date()): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = [{ botStarted: true, botBlocked: false, isBanned: false }];
  if (s.activeDays) and.push({ lastSeenAt: { gte: new Date(now.getTime() - s.activeDays * 86400_000) } });
  if (s.tier === 'pro') and.push({ OR: [{ proUntil: { gt: now } }, { premiumUntil: { gt: now } }] });
  if (s.tier === 'free') and.push({ AND: [{ OR: [{ proUntil: null }, { proUntil: { lte: now } }] }, { OR: [{ premiumUntil: null }, { premiumUntil: { lte: now } }] }] });
  if (s.exam) and.push({ goals: { some: { active: true, examCode: s.exam } } });
  return { AND: and };
}

export const audienceSize = (s: Segment) => prisma.user.count({ where: segmentWhere(s) });

async function step(b: Broadcast): Promise<void> {
  const seg = (b.segment ?? {}) as Segment;
  const users = await prisma.user.findMany({ where: { AND: [segmentWhere(seg), ...(b.cursor ? [{ id: { gt: b.cursor } }] : [])] }, orderBy: { id: 'asc' }, take: BATCH, select: { id: true } });
  if (!users.length) {
    await prisma.broadcast.update({ where: { id: b.id }, data: { status: 'done', finishedAt: new Date() } });
    return;
  }
  let failed = 0;
  for (const u of users) {
    try {
      await notify({ userId: u.id, kind: 'admin_message', text: { raw: b.text }, openApp: { label: 'btn_open' } }, { dedupeKey: `bc:${b.id}:${u.id}` });
    } catch (err) {
      failed++;
      log.warn({ err, broadcast: b.id }, 'broadcast enqueue failed');
    }
  }
  await prisma.broadcast.update({ where: { id: b.id }, data: { cursor: users.at(-1)!.id, sent: { increment: users.length - failed }, failed: { increment: failed } } });
}

export async function broadcastTick(now = new Date()): Promise<void> {
  const due = await prisma.broadcast.findMany({ where: { status: { in: ['scheduled', 'sending'] }, scheduledAt: { lte: now } }, orderBy: { scheduledAt: 'asc' }, take: 3 });
  for (const b of due) {
    if (b.status === 'scheduled') {
      const claimed = await prisma.broadcast.updateMany({ where: { id: b.id, status: 'scheduled' }, data: { status: 'sending', startedAt: now, total: await audienceSize((b.segment ?? {}) as Segment) } });
      if (!claimed.count) continue;
    }
    await step((await prisma.broadcast.findUniqueOrThrow({ where: { id: b.id } })) as Broadcast);
  }
}
