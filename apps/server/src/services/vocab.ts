import { addDaysStr, isExamCode, tashkentDayStartOf, tashkentToday, type ExamCode, type VocabCard, type VocabDeckView, type VocabGradeRes, type VocabNextRes } from '@marra/shared';
import type { VocabDeck, VocabWord } from '@prisma/client';
import { prisma } from '../db';
import { notFound } from '../lib/errors';
import { log } from '../lib/log';

/**
 * Lug'at kartochkalari — Leitner qutilari 0..5, keyingi ko'rish 1, 2, 4, 7, 15, 30 kundan keyin.
 * Bildi — +1 quti (5 dan oshmaydi), bilmadi — 0-quti (ertaga). Kuniga ko'pi bilan 20 ta yangi so'z.
 * To'plam mazmuni prisma/content/vocab/ dan seed qilinadi.
 */

export const VOCAB_INTERVALS = [1, 2, 4, 7, 15, 30] as const;
export const VOCAB_MAX_BOX = 5;
/** Kuniga yangi so'zlar chegarasi (bir foydalanuvchi, barcha to'plamlar). */
export const VOCAB_NEW_PER_DAY = 20;
/** «O'rganilgan» — shu qutidan boshlab (kamida 7 kunlik oraliq). */
export const VOCAB_LEARNED_BOX = 3;

export function scheduleVocab(box: number, knew: boolean, today: string): { box: number; dueOn: string } {
  const next = knew ? Math.min(VOCAB_MAX_BOX, Math.max(0, box) + 1) : 0;
  return { box: next, dueOn: addDaysStr(today, VOCAB_INTERVALS[next]) };
}

interface DeckStats {
  learned: number;
  due: number;
}

async function userDeckStats(userId: string, today: string, deckId?: string): Promise<Map<string, DeckStats>> {
  const rows = deckId
    ? await prisma.$queryRaw<{ deck_id: string; learned: bigint; due: bigint }[]>`
        SELECT w.deck_id, count(*) FILTER (WHERE p.box >= ${VOCAB_LEARNED_BOX}) AS learned, count(*) FILTER (WHERE p.due_on <= ${today}) AS due
        FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
        WHERE p.user_id = ${userId} AND w.deck_id = ${deckId} GROUP BY w.deck_id`
    : await prisma.$queryRaw<{ deck_id: string; learned: bigint; due: bigint }[]>`
        SELECT w.deck_id, count(*) FILTER (WHERE p.box >= ${VOCAB_LEARNED_BOX}) AS learned, count(*) FILTER (WHERE p.due_on <= ${today}) AS due
        FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
        WHERE p.user_id = ${userId} GROUP BY w.deck_id`;
  return new Map(rows.map((r) => [r.deck_id, { learned: Number(r.learned), due: Number(r.due) }]));
}

function deckView(d: VocabDeck, total: number, s: DeckStats | undefined): VocabDeckView {
  return { id: d.id, examCode: (isExamCode(d.examCode) ? d.examCode : 'milliy') as ExamCode, slug: d.slug, title: d.title, level: d.level, total, learned: s?.learned ?? 0, due: s?.due ?? 0 };
}

export async function vocabDecks(userId: string): Promise<VocabDeckView[]> {
  const today = tashkentToday();
  const [decks, totals, stats] = await Promise.all([
    prisma.vocabDeck.findMany({ orderBy: [{ sort: 'asc' }, { title: 'asc' }] }),
    prisma.vocabWord.groupBy({ by: ['deckId'], _count: { _all: true } }),
    userDeckStats(userId, today),
  ]);
  const total = new Map(totals.map((t) => [t.deckId, t._count._all]));
  return decks.map((d) => deckView(d, total.get(d.id) ?? 0, stats.get(d.id)));
}

/** Bugun boshlangan yangi so'zlar soni (barcha to'plamlar). */
async function newToday(userId: string, today: string): Promise<number> {
  return prisma.event.count({ where: { userId, name: 'vocab_new', createdAt: { gte: tashkentDayStartOf(today) } } });
}

const card = (w: VocabWord, box: number, isNew: boolean): VocabCard => ({ wordId: w.id, word: w.word, pos: w.pos, ipa: w.ipa, meaningUz: w.meaningUz, meaningEn: w.meaningEn, example: w.example, box, isNew });

/** Navbatdagi kartalar: avval muddati kelganlar (eng eskisi birinchi), keyin yangi so'zlar `sort` tartibida (kunlik chegara ichida). */
export async function vocabNext(userId: string, deckId: string, limit = 20): Promise<VocabNextRes> {
  const deck = await prisma.vocabDeck.findUnique({ where: { id: deckId } });
  if (!deck) throw notFound("To'plam topilmadi");
  const today = tashkentToday();
  const take = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.floor(limit))) : 20;
  const due = await prisma.vocabProgress.findMany({
    where: { userId, dueOn: { lte: today }, word: { deckId } },
    orderBy: [{ dueOn: 'asc' }, { box: 'asc' }, { updatedAt: 'asc' }],
    take,
    include: { word: true },
  });
  const cards = due.map((p) => card(p.word, p.box, false));
  const room = Math.min(take - cards.length, VOCAB_NEW_PER_DAY - (await newToday(userId, today)));
  if (room > 0) {
    const fresh = await prisma.vocabWord.findMany({ where: { deckId, progress: { none: { userId } } }, orderBy: [{ sort: 'asc' }, { word: 'asc' }], take: room });
    cards.push(...fresh.map((w) => card(w, 0, true)));
  }
  const [total, stats] = await Promise.all([prisma.vocabWord.count({ where: { deckId } }), userDeckStats(userId, today, deckId)]);
  return { deck: deckView(deck, total, stats.get(deckId)), cards };
}

export async function gradeVocab(userId: string, wordId: string, knew: boolean): Promise<VocabGradeRes> {
  const word = await prisma.vocabWord.findUnique({ where: { id: wordId }, select: { id: true } });
  if (!word) throw notFound("So'z topilmadi");
  const today = tashkentToday();
  const cur = await prisma.vocabProgress.findUnique({ where: { userId_wordId: { userId, wordId } } });
  if (cur && cur.dueOn > today) {
    // muddati kelmagan: jadval o'zgarmaydi (ikki marta bosish)
    return { box: cur.box, nextDue: cur.dueOn };
  }
  const s = scheduleVocab(cur?.box ?? 0, knew, today);
  if (!cur) {
    try {
      await prisma.vocabProgress.create({ data: { userId, wordId, box: s.box, dueOn: s.dueOn, seen: 1, knew: knew ? 1 : 0 } });
      await prisma.event.create({ data: { userId, name: 'vocab_new', props: { wordId } } }).catch((err) => log.warn({ err }, 'vocab event failed'));
      return { box: s.box, nextDue: s.dueOn };
    } catch {
      // parallel so'rov allaqachon yaratgan
      const p = await prisma.vocabProgress.findUniqueOrThrow({ where: { userId_wordId: { userId, wordId } } });
      return { box: p.box, nextDue: p.dueOn };
    }
  }
  const upd = await prisma.vocabProgress.updateMany({
    where: { userId, wordId, box: cur.box, dueOn: cur.dueOn },
    data: { box: s.box, dueOn: s.dueOn, seen: { increment: 1 }, ...(knew ? { knew: { increment: 1 } } : {}) },
  });
  if (!upd.count) {
    const p = await prisma.vocabProgress.findUniqueOrThrow({ where: { userId_wordId: { userId, wordId } } });
    return { box: p.box, nextDue: p.dueOn };
  }
  return { box: s.box, nextDue: s.dueOn };
}
