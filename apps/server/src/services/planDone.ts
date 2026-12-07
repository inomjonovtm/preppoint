/**
 * Rejadagi `vocab` va `speaking` topshiriqlarini bajarildi deb belgilash: lug'at — bugun kunlik maqsadcha so'z
 * baholanganda, speaking — shu imtihon bo'yicha AI imtihonchi sessiyasi yakunlanganda.
 */
import { tashkentDayStartOf, tashkentToday } from '@marra/shared';
import { prisma } from '../db';

/** Lug'at kunlik maqsadi (vocab.ts dagi VOCAB_DAILY_GOAL bilan bir xil). */
export const VOCAB_GOAL = 20;

export async function vocabToday(userId: string, today = tashkentToday()): Promise<number> {
  const rows = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT count(DISTINCT coalesce(props->>'w', props->>'wordId')) AS n FROM events
    WHERE user_id = ${userId} AND name IN ('vocab_answer', 'vocab_new') AND created_at >= ${tashkentDayStartOf(today)}`;
  return Number(rows[0]?.n ?? 0);
}

export async function markVocabDone(userId: string, today = tashkentToday()): Promise<void> {
  if ((await vocabToday(userId, today)) < VOCAB_GOAL) return;
  await prisma.planItem.updateMany({ where: { kind: 'vocab', date: today, status: 'todo', goal: { userId, active: true } }, data: { status: 'done' } });
}

export async function markSpeakingDone(userId: string, examCode: string, today = tashkentToday()): Promise<void> {
  const item = await prisma.planItem.findFirst({ where: { kind: 'speaking', date: today, status: 'todo', goal: { userId, active: true, examCode } }, orderBy: { id: 'asc' }, select: { id: true } });
  if (item) await prisma.planItem.update({ where: { id: item.id }, data: { status: 'done' } });
}
