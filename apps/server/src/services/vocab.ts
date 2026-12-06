import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt } from 'node:crypto';
import {
  addDaysStr,
  isExamCode,
  tashkentDayStartOf,
  tashkentToday,
  type ExamCode,
  type VocabCard,
  type VocabDeckView,
  type VocabGradeRes,
  type VocabMyRes,
  type VocabMyWord,
  type VocabNextRes,
  type VocabPracticeAnswerRes,
  type VocabPracticeItem,
  type VocabPracticeKind,
  type VocabPracticeMode,
  type VocabPracticeOption,
  type VocabPracticeRes,
  type VocabSummary,
  type VocabWordFilter,
} from '@marra/shared';
import { Prisma, type VocabDeck, type VocabWord } from '@prisma/client';
import { config } from '../config';
import { prisma } from '../db';
import { badRequest, notFound } from '../lib/errors';
import { log } from '../lib/log';
import { computeStreak } from './streak';

/**
 * Lug'at kartochkalari — Leitner qutilari 0..5, keyingi ko'rish 1, 2, 4, 7, 15, 30 kundan keyin.
 * Bildi — +1 quti (5 dan oshmaydi), bilmadi — 0-quti (ertaga). Kuniga ko'pi bilan 20 ta yangi so'z.
 * To'plam mazmuni prisma/content/vocab/ dan seed qilinadi.
 *
 * Mashqlar (juftlash, tarjima, teskari tarjima, yozish, gapni to'ldirish) — `vocabPractice` va
 * `answerVocabPractice`. Har bir savol shifrlangan bir martalik belgi bilan keladi: to'g'ri javob
 * faqat belgi ichida (AES-GCM), variantlar serverda aralashtiriladi va tasodifiy kalitlar oladi.
 * Leitner qoidasi mashqda (`practiceSchedule`):
 *  - muddati kelgan yoki yangi so'z: to'g'ri — +1 quti; yozib ko'r (harf ochmasdan) — +2 quti;
 *  - muddati kelmagan so'z (oldindan mashq): to'g'ri — jadval o'zgarmaydi (faqat hisoblagichlar),
 *    shu bilan bir so'zni qayta-qayta mashq qilib qutini «sun'iy» oshirib bo'lmaydi;
 *  - xato — 0-quti, ertaga; yozishda bitta harf farqi (`near`) — bir quti pastga, ertaga.
 *  - belgi bilan birinchi javob baholanadi; keyingilari (juftlashdagi qayta urinish, takror yuborish) faqat tekshiriladi.
 */

export const VOCAB_INTERVALS = [1, 2, 4, 7, 15, 30] as const;
export const VOCAB_MAX_BOX = 5;
/** Kuniga yangi so'zlar chegarasi (bir foydalanuvchi, barcha to'plamlar). */
export const VOCAB_NEW_PER_DAY = 20;
/** «O'rganilgan» — shu qutidan boshlab (kamida 7 kunlik oraliq). */
export const VOCAB_LEARNED_BOX = 3;
/** Kunlik maqsad: shuncha turli so'z bilan ishlash. */
export const VOCAB_DAILY_GOAL = 20;
/** Mashq belgisining amal qilish muddati. */
const TOKEN_TTL_SEC = 6 * 3600;
const MY_PAGE = 30;

export function scheduleVocab(box: number, knew: boolean, today: string): { box: number; dueOn: string } {
  const next = knew ? Math.min(VOCAB_MAX_BOX, Math.max(0, box) + 1) : 0;
  return { box: next, dueOn: addDaysStr(today, VOCAB_INTERVALS[next]) };
}

interface DeckStats {
  learned: number;
  learning: number;
  due: number;
}

async function userDeckStats(userId: string, today: string, deckId?: string): Promise<Map<string, DeckStats>> {
  const rows = await prisma.$queryRaw<{ deck_id: string; learned: bigint; learning: bigint; due: bigint }[]>`
    SELECT w.deck_id, count(*) FILTER (WHERE p.box >= ${VOCAB_LEARNED_BOX}) AS learned, count(*) FILTER (WHERE p.box < ${VOCAB_LEARNED_BOX}) AS learning,
      count(*) FILTER (WHERE p.due_on <= ${today}) AS due
    FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
    WHERE p.user_id = ${userId} ${deckId ? Prisma.sql`AND w.deck_id = ${deckId}` : Prisma.empty} GROUP BY w.deck_id`;
  return new Map(rows.map((r) => [r.deck_id, { learned: Number(r.learned), learning: Number(r.learning), due: Number(r.due) }]));
}

const examOf = (code: string): ExamCode => (isExamCode(code) ? code : 'milliy');

function deckView(d: VocabDeck, total: number, s: DeckStats | undefined): VocabDeckView {
  return { id: d.id, examCode: examOf(d.examCode), slug: d.slug, title: d.title, level: d.level, total, learned: s?.learned ?? 0, due: s?.due ?? 0, learning: s?.learning ?? 0 };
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

async function oneDeckView(userId: string, deck: VocabDeck, today: string): Promise<VocabDeckView> {
  const [total, stats] = await Promise.all([prisma.vocabWord.count({ where: { deckId: deck.id } }), userDeckStats(userId, today, deck.id)]);
  return deckView(deck, total, stats.get(deck.id));
}

/** Bugun boshlangan yangi so'zlar soni (barcha to'plamlar). */
async function newToday(userId: string, today: string): Promise<number> {
  return prisma.event.count({ where: { userId, name: 'vocab_new', createdAt: { gte: tashkentDayStartOf(today) } } });
}

type WordLike = Pick<VocabWord, 'id' | 'word' | 'pos' | 'ipa' | 'meaningUz' | 'meaningEn' | 'example'>;
const card = (w: WordLike, box: number, isNew: boolean): VocabCard => ({ wordId: w.id, word: w.word, pos: w.pos, ipa: w.ipa, meaningUz: w.meaningUz, meaningEn: w.meaningEn, example: w.example, box, isNew });

/** Lug'at faolligi (kunlik maqsad va ketma-ketlik uchun). */
function logAnswer(userId: string, props: Record<string, string | number | boolean>): Promise<{ id: bigint }> {
  return prisma.event.create({ data: { userId, name: 'vocab_answer', props }, select: { id: true } });
}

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
  return { deck: await oneDeckView(userId, deck, today), cards };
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
  const logged = () => logAnswer(userId, { w: wordId, k: 'card', ok: knew }).catch((err) => log.warn({ err }, 'vocab event failed'));
  if (!cur) {
    try {
      await prisma.vocabProgress.create({ data: { userId, wordId, box: s.box, dueOn: s.dueOn, seen: 1, knew: knew ? 1 : 0 } });
      await prisma.event.create({ data: { userId, name: 'vocab_new', props: { wordId } } }).catch((err) => log.warn({ err }, 'vocab event failed'));
      await logged();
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
  await logged();
  return { box: s.box, nextDue: s.dueOn };
}

// ─────────────────────────── Matn yordamchilari (sof) ───────────────────────────

/** Yozilgan so'zni solishtirish uchun: katta-kichik harf, chetdagi va ortiqcha bo'sh joylar, egri apostrof va tirelar kechiriladi. */
export function normSpell(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tahrir masofasi (qo'shni harflar o'rin almashishi ham bitta xato: «acheive»). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) d.push([i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
      d[i][j] = v;
    }
  }
  return d[a.length][b.length];
}

/** O'zbekcha ma'no qismlari («natijada, shu bois» → ["natijada", "shu bois"]) — variantlar bir-birining javobi bo'lib qolmasligi uchun. */
export function meaningParts(m: string): string[] {
  return normSpell(m.replace(/\([^)]*\)/g, ' '))
    .split(/[,;/]/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const IRREGULAR: Record<string, string[]> = {
  arise: ['arose', 'arisen'], be: ['was', 'were', 'been', 'is', 'are'], bear: ['bore', 'borne'], begin: ['began', 'begun'], bind: ['bound'], break: ['broke', 'broken'],
  bring: ['brought'], build: ['built'], buy: ['bought'], catch: ['caught'], choose: ['chose', 'chosen'], come: ['came'], deal: ['dealt'], do: ['did', 'done', 'does'],
  draw: ['drew', 'drawn'], drive: ['drove', 'driven'], fall: ['fell', 'fallen'], feel: ['felt'], find: ['found'], forbid: ['forbade', 'forbidden'], foresee: ['foresaw', 'foreseen'],
  forgive: ['forgave', 'forgiven'], get: ['got', 'gotten'], give: ['gave', 'given'], go: ['went', 'gone', 'goes'], grow: ['grew', 'grown'], have: ['had', 'has'], hold: ['held'],
  keep: ['kept'], know: ['knew', 'known'], lay: ['laid'], lead: ['led'], leave: ['left'], lend: ['lent'], lie: ['lay', 'lain', 'lying'], lose: ['lost'], make: ['made'], mean: ['meant'],
  meet: ['met'], overcome: ['overcame'], pay: ['paid'], ride: ['rode', 'ridden'], rise: ['rose', 'risen'], run: ['ran'], say: ['said'], see: ['saw', 'seen'], seek: ['sought'],
  sell: ['sold'], send: ['sent'], shake: ['shook', 'shaken'], show: ['shown'], sing: ['sang', 'sung'], sink: ['sank', 'sunk'], speak: ['spoke', 'spoken'], spend: ['spent'],
  stand: ['stood'], steal: ['stole', 'stolen'], strike: ['struck'], strive: ['strove', 'striven'], swear: ['swore', 'sworn'], take: ['took', 'taken'], teach: ['taught'],
  tear: ['tore', 'torn'], tell: ['told'], think: ['thought'], throw: ['threw', 'thrown'], undergo: ['underwent', 'undergone'], understand: ['understood'],
  undertake: ['undertook', 'undertaken'], wear: ['wore', 'worn'], win: ['won'], withdraw: ['withdrew', 'withdrawn'], withhold: ['withheld'], write: ['wrote', 'written'],
};

/** So'z shakllari: -s, -ed, -ing, -ly, undosh ikkilanishi, y → ies, noto'g'ri fe'llar. */
function formsOf(base: string): Set<string> {
  const b = base.toLowerCase();
  const f = new Set([b, `${b}s`, `${b}es`, `${b}d`, `${b}ed`, `${b}ing`, `${b}er`, `${b}est`, `${b}ly`, `${b}'s`]);
  if (b.endsWith('e')) for (const s of ['ing', 'y']) f.add(b.slice(0, -1) + s);
  if (b.endsWith('y') && b.length > 2) for (const s of ['ies', 'ied', 'ier', 'iest', 'ily']) f.add(b.slice(0, -1) + s);
  if (b.endsWith('le')) f.add(`${b.slice(0, -1)}y`);
  if (b.endsWith('ic')) f.add(`${b}ally`);
  if (/[aeiou][bdgklmnprtv]$/.test(b) && !/[aeiou]{2}[a-z]$/.test(b)) for (const s of ['ed', 'ing', 'er']) f.add(b + b[b.length - 1] + s);
  for (const x of IRREGULAR[b] ?? []) f.add(x);
  return f;
}

export const BLANK = '_____';

/**
 * Misol gapdagi so'zni (yoki iborani) «_____» bilan almashtiradi; topilmasa — null.
 * Iboralar: har bir so'z shakl o'zgarishi bilan («carried out»), oralarida faqat bo'sh joy.
 */
export function blankExample(example: string, word: string): string | null {
  const parts = word.trim().split(/\s+/).filter(Boolean);
  if (!example || !parts.length || parts.some((p) => !/^[A-Za-z][A-Za-z'’-]*$/.test(p))) return null;
  const tokens: { s: string; start: number; end: number }[] = [];
  const re = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
  for (let m = re.exec(example); m; m = re.exec(example)) tokens.push({ s: normSpell(m[0]), start: m.index, end: m.index + m[0].length });
  const forms = parts.map((p) => formsOf(normSpell(p)));
  for (let i = 0; i + parts.length <= tokens.length; i++) {
    let ok = true;
    for (let k = 0; k < parts.length && ok; k++) {
      const t = tokens[i + k];
      if (!forms[k].has(t.s)) ok = false;
      // iborada so'zlar orasida faqat bo'sh joy
      else if (k > 0 && example.slice(tokens[i + k - 1].end, t.start).trim() !== '') ok = false;
    }
    if (ok) {
      const from = tokens[i].start;
      const to = tokens[i + parts.length - 1].end;
      return example.slice(0, from) + parts.map(() => BLANK).join(' ') + example.slice(to);
    }
  }
  return null;
}

/** Harflar o'rni: harf «•», qolgan belgilar o'zi. */
export const wordShape = (w: string): string => w.trim().replace(/[A-Za-z]/g, '•');
/** Kodlash (yashirish emas): o'qish (speechSynthesis) va «Harf ochish» uchun. */
export const encodeSay = (w: string): string => Buffer.from(w.trim().split('').reverse().join(''), 'utf8').toString('base64');

// ─────────────────────────── Belgi (token) ───────────────────────────

interface PracticeToken {
  /** foydalanuvchi */
  u: string;
  /** so'z */
  w: string;
  k: VocabPracticeKind;
  /** to'g'ri variant kaliti (spell — '') */
  c: string;
  /** bir martalik id */
  j: string;
  /** berilgan va tugash vaqti (soniya) */
  i: number;
  x: number;
}

const TOKEN_KEY = createHash('sha256').update(`marra:vocab-practice:${config.JWT_SECRET}`).digest();

function sealToken(t: PracticeToken): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', TOKEN_KEY, iv);
  const enc = Buffer.concat([c.update(JSON.stringify(t), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
}

function openToken(s: string): PracticeToken | null {
  try {
    const b = Buffer.from(s, 'base64url');
    if (b.length < 29) return null;
    const d = createDecipheriv('aes-256-gcm', TOKEN_KEY, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const t = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as PracticeToken;
    return t && typeof t.u === 'string' && typeof t.w === 'string' && typeof t.j === 'string' ? t : null;
  } catch {
    return null;
  }
}

// ─────────────────────────── So'z tanlash ───────────────────────────

type PWord = WordLike & { deckId: string };
interface WordRow {
  id: string;
  deck_id: string;
  word: string;
  pos: string;
  ipa: string;
  meaning_uz: string;
  meaning_en: string;
  example: string;
}
const fromRow = (r: WordRow): PWord => ({ id: r.id, deckId: r.deck_id, word: r.word, pos: r.pos, ipa: r.ipa, meaningUz: r.meaning_uz, meaningEn: r.meaning_en, example: r.example });
const WORD_COLS = Prisma.sql`w.id, w.deck_id, w.word, w.pos, w.ipa, w.meaning_uz, w.meaning_en, w.example`;

/** «Qiyin» so'z: kamida 2 marta xato yoki hozir 0-qutida va xatosi bor. */
const DIFFICULT_SQL = Prisma.sql`((p.seen - p.knew) >= 2 OR (p.box = 0 AND p.seen > p.knew))`;

function filterSql(f: VocabWordFilter | undefined): Prisma.Sql {
  if (f === 'learned') return Prisma.sql`p.box >= ${VOCAB_LEARNED_BOX}`;
  if (f === 'learning') return Prisma.sql`p.box < ${VOCAB_LEARNED_BOX}`;
  if (f === 'difficult') return DIFFICULT_SQL;
  return Prisma.sql`TRUE`;
}

function searchSql(q: string | undefined): Prisma.Sql {
  const s = normSpell(q ?? '');
  if (!s) return Prisma.sql`TRUE`;
  const like = `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return Prisma.sql`(lower(w.word) LIKE ${like} OR lower(w.meaning_uz) LIKE ${like})`;
}

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

export interface PracticeOpts {
  deck: string;
  mode: VocabPracticeMode;
  limit?: number;
  filter?: VocabWordFilter;
  q?: string;
  ids?: string[];
}

/**
 * Sessiya so'zlari: tanlangan so'zlar (ids) yoki filtr/qidiruv bo'yicha; aks holda — avval muddati kelganlar,
 * keyin yaqinda o'rganilganlar, yetmasa (faqat bitta to'plamda) kunlik chegara ichida yangi so'zlar.
 */
async function pickWords(userId: string, deckId: string | null, o: PracticeOpts, take: number, today: string): Promise<PWord[]> {
  const inDeck = deckId ? Prisma.sql`AND w.deck_id = ${deckId}` : Prisma.empty;
  if (o.ids?.length) {
    const rows = await prisma.$queryRaw<WordRow[]>`SELECT ${WORD_COLS} FROM vocab_words w WHERE w.id IN (${Prisma.join(o.ids)}) ${inDeck}`;
    return shuffle(rows.map(fromRow)).slice(0, take);
  }
  if ((o.filter && o.filter !== 'all') || o.q?.trim()) {
    const order = o.filter === 'difficult' ? Prisma.sql`(p.seen - p.knew) DESC, p.box ASC, random()` : Prisma.sql`(p.due_on <= ${today}) DESC, random()`;
    const rows = await prisma.$queryRaw<WordRow[]>`
      SELECT ${WORD_COLS} FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
      WHERE p.user_id = ${userId} ${inDeck} AND ${filterSql(o.filter)} AND ${searchSql(o.q)} ORDER BY ${order} LIMIT ${take}`;
    return shuffle(rows.map(fromRow));
  }
  const due = await prisma.$queryRaw<WordRow[]>`
    SELECT ${WORD_COLS} FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
    WHERE p.user_id = ${userId} ${inDeck} AND p.due_on <= ${today} ORDER BY p.due_on ASC, p.box ASC LIMIT ${take}`;
  const out = due.map(fromRow);
  if (out.length < take) {
    const recent = await prisma.$queryRaw<WordRow[]>`
      SELECT ${WORD_COLS} FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id
      WHERE p.user_id = ${userId} ${inDeck} AND p.due_on > ${today} ORDER BY p.updated_at DESC LIMIT ${take - out.length}`;
    out.push(...recent.map(fromRow));
  }
  if (deckId && out.length < take) {
    const room = Math.min(take - out.length, VOCAB_NEW_PER_DAY - (await newToday(userId, today)));
    if (room > 0) {
      const fresh = await prisma.vocabWord.findMany({ where: { deckId, progress: { none: { userId } } }, orderBy: [{ sort: 'asc' }, { word: 'asc' }], take: room });
      out.push(...fresh);
    }
  }
  return shuffle(out);
}

// ─────────────────────────── Variantlar ───────────────────────────

type OptKind = 'en_uz' | 'uz_en' | 'gap';
const posHead = (p: string) => p.trim().toLowerCase().split(/\s+/).pop() ?? '';

/**
 * Chalg'ituvchi variantlar: shu to'plamdan (yetmasa — boshqalaridan), iloji bo'lsa so'z turkumi bir xil.
 * Takror matn, to'g'ri javobning o'zi va ma'nosi to'g'ri javob bilan kesishadigan so'zlar (ikkinchi to'g'ri javob) chiqmaydi.
 */
export function pickDistractors(target: PWord, pool: PWord[], kind: OptKind, n = 3): PWord[] {
  const text = (w: PWord) => normSpell(kind === 'en_uz' ? w.meaningUz : w.word);
  const used = new Set([text(target)]);
  const tParts = new Set(meaningParts(target.meaningUz));
  const tWord = normSpell(target.word);
  const tPos = target.pos.trim().toLowerCase();
  const rank = (w: PWord) => (w.deckId === target.deckId ? 0 : 3) + (w.pos.trim().toLowerCase() === tPos ? 0 : posHead(w.pos) === posHead(tPos) ? 1 : 2);
  const cands = shuffle(pool.filter((w) => w.id !== target.id && normSpell(w.word) !== tWord && !meaningParts(w.meaningUz).some((p) => tParts.has(p))))
    .map((w) => ({ w, r: rank(w) }))
    .sort((a, b) => a.r - b.r);
  const out: PWord[] = [];
  for (const { w } of cands) {
    const t = text(w);
    if (!t || used.has(t)) continue;
    used.add(t);
    out.push(w);
    if (out.length >= n) break;
  }
  return out;
}

const optKey = () => randomBytes(5).toString('base64url');

interface Builder {
  userId: string;
  now: number;
  pool: PWord[];
}

function token(b: Builder, w: PWord, k: VocabPracticeKind, c: string): string {
  return sealToken({ u: b.userId, w: w.id, k, c, j: randomBytes(9).toString('base64url'), i: b.now, x: b.now + TOKEN_TTL_SEC });
}

function optionItem(b: Builder, w: PWord, kind: OptKind): VocabPracticeItem | null {
  const ctx = kind === 'gap' ? blankExample(w.example, w.word) : '';
  if (ctx === null) return null;
  const ds = pickDistractors(w, b.pool, kind);
  if (ds.length < 2) return null;
  const label = (x: PWord) => (kind === 'en_uz' ? x.meaningUz : x.word);
  const right = optKey();
  const options: VocabPracticeOption[] = shuffle([{ key: right, text: label(w) }, ...ds.map((d) => ({ key: optKey(), text: label(d) }))]);
  return {
    token: token(b, w, kind, right),
    kind,
    prompt: kind === 'en_uz' ? w.word : kind === 'uz_en' ? w.meaningUz : ctx,
    pos: w.pos,
    ipa: kind === 'en_uz' ? w.ipa : '',
    context: '',
    options,
  };
}

function spellItem(b: Builder, w: PWord): VocabPracticeItem {
  return {
    token: token(b, w, 'spell', ''),
    kind: 'spell',
    prompt: w.meaningUz,
    pos: w.pos,
    ipa: w.ipa,
    context: blankExample(w.example, w.word) ?? '',
    options: [],
    shape: wordShape(w.word),
    say: encodeSay(w.word),
  };
}

/** Juftlash guruhlari: 3–5 so'z, bir guruhda ma'nolari kesishmaydigan so'zlar. Joy topilmagan so'zlar — qaytariladi. */
function matchGroups(words: PWord[]): { groups: PWord[][]; rest: PWord[] } {
  if (words.length < 3) return { groups: [], rest: words };
  const k = Math.ceil(words.length / 5);
  const size = Math.ceil(words.length / k);
  const groups: PWord[][] = Array.from({ length: k }, () => []);
  const rest: PWord[] = [];
  for (const w of words) {
    const parts = meaningParts(w.meaningUz);
    const g = groups.find((x) => x.length < size && !x.some((y) => normSpell(y.word) === normSpell(w.word) || meaningParts(y.meaningUz).some((p) => parts.indexOf(p) >= 0)));
    if (g) g.push(w);
    else rest.push(w);
  }
  const ok = groups.filter((g) => g.length >= 3);
  for (const g of groups) if (g.length < 3) rest.push(...g);
  return { groups: ok, rest };
}

function matchItems(b: Builder, groups: PWord[][], first: number): VocabPracticeItem[] {
  const out: VocabPracticeItem[] = [];
  groups.forEach((g, gi) => {
    const keys = g.map(() => optKey());
    const options = shuffle(g.map((w, i) => ({ key: keys[i], text: w.meaningUz })));
    g.forEach((w, i) => out.push({ token: token(b, w, 'match', keys[i]), kind: 'match', prompt: w.word, pos: w.pos, ipa: '', context: '', options, group: first + gi }));
  });
  return out;
}

/** Bitta so'z uchun savol: tanlangan tur imkonsiz bo'lsa (misolda so'z yo'q, variant yetmaydi) — boshqa turga o'tadi. */
function singleItem(b: Builder, w: PWord, kind: VocabPracticeKind): VocabPracticeItem {
  if (kind === 'spell') return spellItem(b, w);
  const order: OptKind[] = kind === 'gap' ? ['gap', 'uz_en', 'en_uz'] : kind === 'uz_en' ? ['uz_en', 'en_uz'] : ['en_uz', 'uz_en'];
  for (const k of order) {
    const it = optionItem(b, w, k);
    if (it) return it;
  }
  return spellItem(b, w);
}

export async function vocabPractice(userId: string, o: PracticeOpts): Promise<VocabPracticeRes> {
  const today = tashkentToday();
  let deck: VocabDeck | null = null;
  if (o.deck !== 'all') {
    deck = await prisma.vocabDeck.findUnique({ where: { id: o.deck } });
    if (!deck) throw notFound("To'plam topilmadi");
  }
  const take = Math.min(20, Math.max(2, Math.floor(Number.isFinite(o.limit) ? (o.limit as number) : 10)));
  const words = await pickWords(userId, deck?.id ?? null, o, take, today);
  const deckIds = [...new Set(words.map((w) => w.deckId))];
  let pool: PWord[] = deckIds.length ? await prisma.vocabWord.findMany({ where: { deckId: { in: deckIds } } }) : [];
  // juda kichik to'plam — boshqa to'plamlardan ham chalg'ituvchi
  if (deckIds.length && pool.length < 12) pool = pool.concat(await prisma.vocabWord.findMany({ where: { deckId: { notIn: deckIds } }, take: 60 }));
  const b: Builder = { userId, now: Math.floor(Date.now() / 1000), pool };

  let items: VocabPracticeItem[] = [];
  if (o.mode === 'match') {
    const { groups, rest } = matchGroups(words);
    items = matchItems(b, groups, 0).concat(rest.map((w) => singleItem(b, w, 'en_uz')));
  } else if (o.mode === 'mixed') {
    let rest = words;
    if (words.length >= 8) {
      const m = matchGroups(words.slice(0, 4));
      items = matchItems(b, m.groups, 0);
      rest = m.rest.concat(words.slice(4));
    }
    // turlar navbatma-navbat (tasodifiy boshlanish) — har sessiyada hammasi uchraydi
    const kinds = shuffle<VocabPracticeKind>(['en_uz', 'uz_en', 'gap', 'spell']);
    rest.forEach((w, i) => items.push(singleItem(b, w, kinds[i % kinds.length])));
  } else {
    items = words.map((w) => singleItem(b, w, o.mode as VocabPracticeKind));
  }
  return { deck: deck ? await oneDeckView(userId, deck, today) : null, mode: o.mode, items };
}

// ─────────────────────────── Javob ───────────────────────────

export interface PracticeOutcome {
  correct: boolean;
  /** spell, harf ochmasdan — kuchli signal */
  strong: boolean;
  /** spell, bitta harf farqi */
  near: boolean;
}

/** Mashq natijasidan keyingi Leitner holati (qoidalar fayl boshida). */
export function practiceSchedule(cur: { box: number; dueOn: string } | null, r: PracticeOutcome, today: string): { box: number; dueOn: string } {
  const box = cur ? Math.max(0, cur.box) : 0;
  if (r.correct) {
    if (cur && cur.dueOn > today) return { box, dueOn: cur.dueOn };
    const next = Math.min(VOCAB_MAX_BOX, box + (r.strong ? 2 : 1));
    return { box: next, dueOn: addDaysStr(today, VOCAB_INTERVALS[next]) };
  }
  return { box: r.near ? Math.max(0, box - 1) : 0, dueOn: addDaysStr(today, 1) };
}

async function applyPractice(userId: string, wordId: string, r: PracticeOutcome, today: string): Promise<{ box: number; dueOn: string; isNew: boolean }> {
  for (let tries = 0; tries < 3; tries++) {
    const cur = await prisma.vocabProgress.findUnique({ where: { userId_wordId: { userId, wordId } } });
    const s = practiceSchedule(cur, r, today);
    if (!cur) {
      try {
        await prisma.vocabProgress.create({ data: { userId, wordId, box: s.box, dueOn: s.dueOn, seen: 1, knew: r.correct ? 1 : 0 } });
      } catch {
        continue; // parallel so'rov yaratgan — qaytadan
      }
      await prisma.event.create({ data: { userId, name: 'vocab_new', props: { wordId } } }).catch((err) => log.warn({ err }, 'vocab event failed'));
      return { ...s, isNew: true };
    }
    const upd = await prisma.vocabProgress.updateMany({
      where: { userId, wordId, box: cur.box, dueOn: cur.dueOn },
      data: { box: s.box, dueOn: s.dueOn, seen: { increment: 1 }, ...(r.correct ? { knew: { increment: 1 } } : {}) },
    });
    if (upd.count) return { ...s, isNew: false };
  }
  const p = await prisma.vocabProgress.findUniqueOrThrow({ where: { userId_wordId: { userId, wordId } } });
  return { box: p.box, dueOn: p.dueOn, isNew: false };
}

export async function answerVocabPractice(userId: string, tokenStr: string, answer: string, hints = 0): Promise<VocabPracticeAnswerRes> {
  const t = openToken(tokenStr);
  if (!t || t.u !== userId) throw badRequest("Mashq belgisi noto'g'ri");
  if (t.x < Math.floor(Date.now() / 1000)) throw badRequest('Mashq vaqti tugagan — qaytadan boshlang');
  const w = await prisma.vocabWord.findUnique({ where: { id: t.w } });
  if (!w) throw notFound("So'z topilmadi");
  const today = tashkentToday();

  let correct: boolean;
  let near = false;
  let right: string;
  if (t.k === 'spell') {
    right = w.word;
    const a = normSpell(answer);
    const r = normSpell(w.word);
    correct = a === r;
    near = !correct && a.length > 0 && r.length >= 4 && editDistance(a, r) <= 1;
  } else {
    right = t.c;
    correct = answer === t.c;
  }
  const h = Math.max(0, Math.min(40, Math.floor(hints) || 0));

  // bir martalik: shu belgi bilan birinchi yozilgan javob baholanadi (parallel so'rovlarda ham — eng kichik id)
  const ev = await logAnswer(userId, { j: t.j, w: w.id, k: t.k, ok: correct, h });
  const first = await prisma.event.findFirst({
    where: { userId, name: 'vocab_answer', createdAt: { gte: new Date((t.i - 120) * 1000) }, props: { path: ['j'], equals: t.j } },
    orderBy: { id: 'asc' },
    select: { id: true },
  });
  const graded = first?.id === ev.id;
  let box: number;
  let dueOn: string;
  let isNew = false;
  if (graded) {
    const s = await applyPractice(userId, w.id, { correct, strong: t.k === 'spell' && correct && h === 0, near }, today);
    box = s.box;
    dueOn = s.dueOn;
    isNew = s.isNew;
  } else {
    await prisma.event.delete({ where: { id: ev.id } }).catch(() => undefined);
    const p = await prisma.vocabProgress.findUnique({ where: { userId_wordId: { userId, wordId: w.id } } });
    box = p?.box ?? 0;
    dueOn = p?.dueOn ?? today;
  }
  return { correct, right, box, nextDue: dueOn, graded, ...(t.k === 'spell' ? { near } : {}), word: card(w, box, isNew) };
}

// ─────────────────────────── Mening so'zlarim ───────────────────────────

export async function vocabMy(userId: string, o: { filter?: VocabWordFilter; q?: string; page?: number }): Promise<VocabMyRes> {
  const f = o.filter ?? 'all';
  const page = Math.max(1, Math.floor(o.page || 1));
  const order =
    f === 'difficult'
      ? Prisma.sql`(p.seen - p.knew) DESC, p.box ASC, w.word ASC`
      : f === 'learned'
        ? Prisma.sql`p.box DESC, w.word ASC`
        : f === 'learning'
          ? Prisma.sql`p.due_on ASC, p.box ASC, w.word ASC`
          : Prisma.sql`p.updated_at DESC, w.word ASC`;
  const search = searchSql(o.q);
  const [rows, counts] = await Promise.all([
    prisma.$queryRaw<(WordRow & { box: number; due_on: string; seen: number; knew: number; deck_title: string; exam_code: string })[]>`
      SELECT ${WORD_COLS}, p.box, p.due_on, p.seen, p.knew, d.title AS deck_title, d.exam_code
      FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id JOIN vocab_decks d ON d.id = w.deck_id
      WHERE p.user_id = ${userId} AND ${filterSql(f)} AND ${search}
      ORDER BY ${order} LIMIT ${MY_PAGE} OFFSET ${(page - 1) * MY_PAGE}`,
    prisma.$queryRaw<{ n_all: bigint; n_learned: bigint; n_learning: bigint; n_difficult: bigint }[]>`
      SELECT count(*) AS n_all, count(*) FILTER (WHERE p.box >= ${VOCAB_LEARNED_BOX}) AS n_learned, count(*) FILTER (WHERE p.box < ${VOCAB_LEARNED_BOX}) AS n_learning,
        count(*) FILTER (WHERE ${DIFFICULT_SQL}) AS n_difficult
      FROM vocab_progress p JOIN vocab_words w ON w.id = p.word_id WHERE p.user_id = ${userId} AND ${search}`,
  ]);
  const c = counts[0];
  const n = { all: Number(c?.n_all ?? 0), learned: Number(c?.n_learned ?? 0), learning: Number(c?.n_learning ?? 0), difficult: Number(c?.n_difficult ?? 0) };
  const items: VocabMyWord[] = rows.map((r) => ({
    ...card(fromRow(r), Number(r.box), false),
    deckId: r.deck_id,
    deckTitle: r.deck_title,
    examCode: examOf(r.exam_code),
    seen: Number(r.seen),
    knew: Number(r.knew),
    misses: Math.max(0, Number(r.seen) - Number(r.knew)),
    dueOn: r.due_on,
  }));
  return { items, total: n[f], page, pageSize: MY_PAGE, counts: n };
}

/** Kunlik maqsad halqasi, ketma-ketlik va umumiy hisob. Faollik — `vocab_answer` (va eski `vocab_new`) hodisalari. */
export async function vocabSummary(userId: string): Promise<VocabSummary> {
  const today = tashkentToday();
  const [agg, done, days] = await Promise.all([
    prisma.$queryRaw<{ seen: bigint; learned: bigint; learning: bigint; difficult: bigint; due: bigint }[]>`
      SELECT count(*) AS seen, count(*) FILTER (WHERE p.box >= ${VOCAB_LEARNED_BOX}) AS learned, count(*) FILTER (WHERE p.box < ${VOCAB_LEARNED_BOX}) AS learning,
        count(*) FILTER (WHERE ${DIFFICULT_SQL}) AS difficult, count(*) FILTER (WHERE p.due_on <= ${today}) AS due
      FROM vocab_progress p WHERE p.user_id = ${userId}`,
    prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(DISTINCT coalesce(props->>'w', props->>'wordId')) AS n FROM events
      WHERE user_id = ${userId} AND name IN ('vocab_answer', 'vocab_new') AND created_at >= ${tashkentDayStartOf(today)}`,
    prisma.$queryRaw<{ d: string }[]>`
      SELECT DISTINCT to_char(created_at + interval '5 hours', 'YYYY-MM-DD') AS d FROM events
      WHERE user_id = ${userId} AND name IN ('vocab_answer', 'vocab_new') AND created_at >= ${new Date(Date.now() - 400 * 86400_000)}`,
  ]);
  const a = agg[0];
  return {
    goal: VOCAB_DAILY_GOAL,
    today: Number(done[0]?.n ?? 0),
    streak: computeStreak(days.map((r) => r.d), today).streak,
    seen: Number(a?.seen ?? 0),
    learned: Number(a?.learned ?? 0),
    learning: Number(a?.learning ?? 0),
    difficult: Number(a?.difficult ?? 0),
    due: Number(a?.due ?? 0),
  };
}
