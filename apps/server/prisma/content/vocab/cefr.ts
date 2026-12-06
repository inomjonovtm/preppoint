import type { SeedDeck } from './types';
import { CEFR_B1_DECKS } from './cefr-b1';
import { CEFR_B2_DECKS } from './cefr-b2';
import { CEFR_C1_DECKS } from './cefr-c1';

/** CEFR Multilevel lug'ati: B1 (4×50), B2 (5×50), C1 (4×50). */
export const CEFR_DECKS: SeedDeck[] = [...CEFR_B1_DECKS, ...CEFR_B2_DECKS, ...CEFR_C1_DECKS];
