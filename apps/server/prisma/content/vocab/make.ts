import type { SeedDeck, SeedWord } from './types';

/** Ixcham yozuv: [so'z, so'z turkumi, IPA, o'zbekcha ma'no, inglizcha ta'rif, misol]. */
export type Row = readonly [word: string, pos: string, ipa: string, meaningUz: string, meaningEn: string, example: string];

export function deck(examCode: SeedDeck['examCode'], slug: string, title: string, level: string, sort: number, rows: readonly Row[]): SeedDeck {
  const words: SeedWord[] = rows.map(([word, pos, ipa, meaningUz, meaningEn, example]) => ({ word, pos, ipa, meaningUz, meaningEn, example }));
  return { examCode, slug, title, level, sort, words };
}
