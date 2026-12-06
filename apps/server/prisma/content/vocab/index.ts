import type { PrismaClient } from '@prisma/client';
import type { SeedDeck } from './types';
import { IELTS_DECKS } from './ielts';
import { SAT_DECKS } from './sat';
import { CEFR_DECKS } from './cefr';

export type { SeedDeck, SeedWord } from './types';

/** Barcha lug'at to'plamlari: IELTS, SAT va CEFR Multilevel. */
export const ALL_DECKS: SeedDeck[] = [...IELTS_DECKS, ...SAT_DECKS, ...CEFR_DECKS];

/**
 * To'plamlarni slug bo'yicha yaratadi va yetishmayotgan so'zlarni qo'shadi.
 * Mavjud to'plam va so'zlar o'zgartirilmaydi va o'chirilmaydi — admin tahrirlari saqlanib qoladi.
 */
export async function seedVocab(db: PrismaClient): Promise<{ decks: number; words: number }> {
  let decks = 0;
  let words = 0;
  for (const d of ALL_DECKS) {
    const existing = await db.vocabDeck.findUnique({ where: { slug: d.slug }, select: { id: true } });
    let deckId = existing?.id;
    if (!deckId) {
      const created = await db.vocabDeck.upsert({
        where: { slug: d.slug },
        create: { examCode: d.examCode, slug: d.slug, title: d.title, level: d.level, sort: d.sort },
        update: {},
        select: { id: true },
      });
      deckId = created.id;
      decks++;
    }
    const res = await db.vocabWord.createMany({
      data: d.words.map((w, i) => ({
        deckId: deckId!,
        word: w.word,
        pos: w.pos,
        ipa: w.ipa,
        meaningUz: w.meaningUz,
        meaningEn: w.meaningEn,
        example: w.example,
        sort: i + 1,
      })),
      skipDuplicates: true,
    });
    words += res.count;
  }
  return { decks, words };
}
