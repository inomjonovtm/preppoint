import type { AdminTestAnalysis, AdminTopic, QuestionType } from '@marra/shared';
import type { EQ, ES, ET, Issue } from './model';

export type Sel = { kind: 'test' } | { kind: 'block'; k: string } | { kind: 'q'; k: string };
export type Mode = 'edit' | 'analysis';
export type DropTarget = { qk?: string; sk: string; pos: 'before' | 'after' | 'start' };

/** Muharrir holati va amallari — panellar orasida uzatiladi. */
export interface Ed {
  t: ET;
  topics: AdminTopic[];
  examTitle: string;
  subjectTitle: string;
  /** Fan slug'i (Milliy andozasi uchun); fanlar yuklanguncha undefined. */
  subjectSlug?: string;
  sel: Sel;
  select: (s: Sel) => void;
  numOf: Map<string, number>;
  issues: Issue[];
  serverErrs: string[];
  qStatus: (k: string) => 'ok' | 'warn' | 'soft';
  findQ: (k: string) => { si: number; qi: number; s: ES; q: EQ } | null;
  setTest: (p: Partial<ET>) => void;
  setSec: (k: string, p: Partial<ES>) => void;
  setQ: (k: string, p: Partial<EQ>) => void;
  setType: (k: string, type: QuestionType) => void;
  addQ: (sk?: string, type?: QuestionType) => void;
  dupQ: (k: string) => void;
  delQ: (k: string) => void;
  moveQ: (k: string, d: -1 | 1) => void;
  dropQ: (k: string, to: DropTarget) => void;
  addS: () => void;
  delS: (k: string) => void;
  moveS: (k: string, d: -1 | 1) => void;
  save: () => Promise<boolean>;
  publish: () => Promise<void>;
  unpublish: () => Promise<void>;
  remove: () => Promise<void>;
  saving: boolean;
  dirty: boolean;
  savedAt: number | null;
  /** Markaziy panel: tahrirlash yoki savollar tahlili. */
  mode: Mode;
  setMode: (m: Mode) => void;
  /** Tahlil (birinchi ochilganda yuklanadi). */
  analysis: { data: AdminTestAnalysis | null; error: string | null; loading: boolean; reload: () => void };
  /** Bazadagi savol id si bo'yicha tanlash (tahrirlash rejimiga o'tadi). */
  selectById: (questionId: string) => boolean;
  /** Blok uchun «AI bilan yaratish» oynasini ochish. */
  openAi: (sk: string) => void;
  /** Listening bloki uchun «Ovoz yaratish (TTS)» oynasi. */
  openTts: (sk: string) => void;
}
