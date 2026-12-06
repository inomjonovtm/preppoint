/**
 * Lug'at (flashcard) kontenti formati. Barcha so'zlar, ta'riflar va misollar Marra uchun yozilgan.
 * IPA — britancha talaffuz, /ˌæk.əˈdem.ɪk/ ko'rinishida. meaningUz — lotin yozuvida, o' va g' oddiy apostrof bilan.
 */
export interface SeedWord {
  word: string;
  pos: string;
  ipa: string;
  meaningUz: string;
  meaningEn: string;
  example: string;
}

export interface SeedDeck {
  examCode: 'sat' | 'ielts' | 'cefr';
  slug: string;
  title: string;
  level: string;
  sort: number;
  words: SeedWord[];
}
