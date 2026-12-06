import type { SeedDeck } from './types';
import { IELTS_AWL_DECKS } from './ielts-awl';
import { IELTS_TOPIC_DECKS_1 } from './ielts-topics1';
import { IELTS_TOPIC_DECKS_2 } from './ielts-topics2';
import { IELTS_PHRASE_DECKS } from './ielts-phrases';

/** IELTS lug'at to'plamlari: AWL (3×100), 7 ta mavzu (7×60), Writing va Speaking iboralari (2×60). */
export const IELTS_DECKS: SeedDeck[] = [...IELTS_AWL_DECKS, ...IELTS_TOPIC_DECKS_1, ...IELTS_TOPIC_DECKS_2, ...IELTS_PHRASE_DECKS];
