import type { Prisma } from '@prisma/client';
import type { QuestionType, ResultView } from '@marra/shared';
import { prisma } from '../db';
import { redis } from '../redis';
import { loadTest } from './attempts';

/**
 * Botda test yechish — bazaga va Telegramga bog'liq bo'lmagan qismlar:
 *  - qaysi testlar botga mos (faqat «standard» formatli daraja testi va mashq; savollari: single, multi, tfng, ynng, short);
 *  - callback_data kodlash (≤ 64 bayt);
 *  - holat mashinasi (joriy savol, javob berilganlar, «oxiriga yetildi» / «yakunlashni tasdiqlash»);
 *  - Redis'dagi holat (`botquiz:<telegramId>`), qulf (ikki marta bosish) va natija bir marta yuborilishi belgisi.
 * Urinish, javoblarni saqlash, muddat va natija — services/attempts.ts (ilova bilan bir xil qoidalar).
 */

export const BOT_TYPES = ['single', 'multi', 'tfng', 'ynng', 'short'] as const satisfies readonly QuestionType[];
export const BOT_KINDS = ['diagnostic', 'practice'] as const;
export const LETTERS = 'abcdefghij';

export const TRI: Record<'tfng' | 'ynng', { value: string; label: string }[]> = {
  tfng: [
    { value: 'true', label: 'True' },
    { value: 'false', label: 'False' },
    { value: 'not_given', label: 'Not given' },
  ],
  ynng: [
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
    { value: 'not_given', label: 'Not given' },
  ],
};

export const isBotType = (t: string): boolean => (BOT_TYPES as readonly string[]).includes(t);

/** Test botda yechiladimi: format (faqat standard — ketma-ket/adaptiv testlar ilovada), turi va barcha savollari. */
export function isBotTest(t: { kind: string; format?: string | null; sections: { questions: { type: string }[] }[] }): boolean {
  const qs = t.sections.flatMap((s) => s.questions);
  return (t.format ?? 'standard') === 'standard' && (BOT_KINDS as readonly string[]).includes(t.kind) && qs.length > 0 && qs.every((q) => isBotType(q.type));
}

/** Prisma filtri: botga mos nashr qilingan testlar. */
export function botTestWhere(scope: Prisma.TestWhereInput): Prisma.TestWhereInput {
  return {
    AND: [scope, { status: 'published', format: 'standard', kind: { in: [...BOT_KINDS] } }],
    sections: { some: { questions: { some: {} } }, every: { questions: { every: { type: { in: [...BOT_TYPES] } } } } },
  };
}

export interface BotTestItem {
  id: string;
  title: string;
  kind: string;
  minutes: number;
  pro: boolean;
  questions: number;
}

export const PAGE_SIZE = 6;

export async function listBotTests(scope: Prisma.TestWhereInput, page: number): Promise<{ items: BotTestItem[]; total: number }> {
  const where = botTestWhere(scope);
  const [rows, total] = await Promise.all([
    prisma.test.findMany({
      where,
      orderBy: [{ kind: 'asc' }, { sort: 'asc' }, { createdAt: 'asc' }],
      skip: page * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, title: true, kind: true, minutes: true, pro: true, sections: { select: { minutes: true, _count: { select: { questions: true } } } } },
    }),
    prisma.test.count({ where }),
  ]);
  return {
    total,
    items: rows.map((r) => {
      const timed = r.sections.length > 0 && r.sections.every((s) => s.minutes);
      return { id: r.id, title: r.title, kind: r.kind, pro: r.pro, minutes: timed ? r.sections.reduce((s, x) => s + (x.minutes ?? 0), 0) : r.minutes, questions: r.sections.reduce((s, x) => s + x._count.questions, 0) };
    }),
  };
}

// ── Test keshi (har bosishda butun testni bazadan o'qimaslik uchun) ──

type FullTest = NonNullable<Awaited<ReturnType<typeof loadTest>>>;
const testCache = new Map<string, { at: number; test: FullTest }>();
const testLoading = new Map<string, Promise<FullTest | null>>();
const TEST_TTL_MS = 60_000;

/**
 * Test (bo'limlar, savollar) — jarayon xotirasida 60 soniya. Bir vaqtda kelgan so'rovlar bitta bazaviy o'qishni
 * kutadi (ko'p foydalanuvchi bir testni boshlaganda bazaga «to'lqin» bo'lmasin).
 */
export async function cachedTest(id: string): Promise<FullTest | null> {
  const hit = testCache.get(id);
  if (hit && Date.now() - hit.at < TEST_TTL_MS) return hit.test;
  const pending = testLoading.get(id);
  if (pending) return pending;
  const p = loadTest(id)
    .then((test) => {
      if (test) {
        testCache.delete(id);
        testCache.set(id, { at: Date.now(), test });
        if (testCache.size > 200) testCache.delete(testCache.keys().next().value!);
      }
      return test;
    })
    .finally(() => testLoading.delete(id));
  testLoading.set(id, p);
  return p;
}

export type FlatQuestion = FullTest['sections'][number]['questions'][number] & { section: FullTest['sections'][number] };
/** Savollar ilovadagi tartibda (bo'lim, keyin savol). */
export const flatQuestions = (t: FullTest): FlatQuestion[] => t.sections.flatMap((s) => s.questions.map((q) => ({ ...q, section: s })));

// ── callback_data ──

/**
 * Qisqa kodlar (Telegram cheklovi: 64 bayt):
 *  qa:<urinish>:<i>:<k>  javob (single/tfng/ynng; k — variant tartibi)
 *  qm:<urinish>:<i>:<k>  multi — belgilash/olib tashlash      qc:<urinish>:<i>  multi — tasdiqlash
 *  qs:<urinish>:<i>      o'tkazib yuborish                   qf:<urinish>      yakunlash (so'rash)
 *  qy:<urinish>          yakunlash (tasdiq)                  qn:<urinish>      davom etish / javobsizlarga qaytish
 *  qe:<urinish>:<sahifa> xatolar tahlili                     qr:<urinish>      natija kartasi
 *  tm                    test menyusi                        tg:<maqsad>:<sahifa>  maqsad bo'yicha testlar
 *  tx:<imtihon>:<sahifa> imtihon bo'yicha (Milliy — fanlar)  tb:<fan>:<sahifa>     fan bo'yicha testlar
 *  ti:<test>[:<reja>]    test haqida                         ts:<test>[:<reja>]    testni boshlash
 * Takrorlash (xatolar daftari) va shikoyat:
 *  rv                    keyingi savol / boshlash            rx                    takrorlashni to'xtatish
 *  ra:<karta>:<k>        javob (single/tfng/ynng)            rm:<karta>:<k>        multi — belgilash   rc:<karta>  multi — tasdiqlash
 *  rp:<savol>            «Savolda xato bor» — sabablar       rr:<savol>:<k>        sabab tanlandi      rq          bekor qilish
 * Umumiy va «Bog'lanish» (bot/support.ts):
 *  mn                    asosiy menyu («🏠 Menyu»)            sh                    bog'lanish bosh ekrani
 *  st:<k>                murojaat mavzusi (k — tartib)       sl                    mening murojaatlarim
 *  sx                    yozishni tugatish / bekor qilish    sr:<murojaat>         javob yozish        sc:<murojaat>  yopish
 */
export type Cb =
  | { op: 'qa' | 'qm'; att: string; i: number; k: number }
  | { op: 'qc' | 'qs'; att: string; i: number }
  | { op: 'qf' | 'qy' | 'qn' | 'qr'; att: string }
  | { op: 'qe'; att: string; p: number }
  | { op: 'tm' }
  | { op: 'tg' | 'tx' | 'tb'; id: string; p: number }
  | { op: 'ti' | 'ts'; id: string; item?: string }
  | { op: 'rv' | 'rx' | 'rq' }
  | { op: 'ra' | 'rm' | 'rr'; id: string; k: number }
  | { op: 'rc' | 'rp'; id: string }
  | { op: 'mn' }
  | { op: 'sh' | 'sl' | 'sx' }
  | { op: 'st'; k: number }
  | { op: 'sr' | 'sc'; id: string };

const ID = /^[A-Za-z0-9_-]{1,40}$/;
const NUM = /^\d{1,4}$/;

export function encodeCb(c: Cb): string {
  let parts: (string | number)[];
  switch (c.op) {
    case 'qa':
    case 'qm':
      parts = [c.op, c.att, c.i, c.k];
      break;
    case 'qc':
    case 'qs':
      parts = [c.op, c.att, c.i];
      break;
    case 'qf':
    case 'qy':
    case 'qn':
    case 'qr':
      parts = [c.op, c.att];
      break;
    case 'qe':
      parts = [c.op, c.att, c.p];
      break;
    case 'tm':
    case 'rv':
    case 'rx':
    case 'rq':
    case 'mn':
    case 'sh':
    case 'sl':
    case 'sx':
      parts = [c.op];
      break;
    case 'st':
      parts = [c.op, c.k];
      break;
    case 'sr':
    case 'sc':
      parts = [c.op, c.id];
      break;
    case 'ra':
    case 'rm':
    case 'rr':
      parts = [c.op, c.id, c.k];
      break;
    case 'rc':
    case 'rp':
      parts = [c.op, c.id];
      break;
    case 'tg':
    case 'tx':
    case 'tb':
      parts = [c.op, c.id, c.p];
      break;
    case 'ti':
    case 'ts':
      parts = c.item ? [c.op, c.id, c.item] : [c.op, c.id];
      break;
  }
  for (const p of parts.slice(1)) if (!(typeof p === 'number' ? Number.isInteger(p) && p >= 0 && p < 10000 : ID.test(p))) throw new Error(`callback qismi noto'g'ri: ${String(p)}`);
  const s = parts.join(':');
  if (Buffer.byteLength(s) > 64) throw new Error('callback_data 64 baytdan uzun');
  return s;
}

export function decodeCb(data: string | undefined): Cb | null {
  if (!data || data.length > 64) return null;
  const [op, ...a] = data.split(':');
  const id = (i: number) => (a[i] !== undefined && ID.test(a[i]) ? a[i] : null);
  const num = (i: number) => (a[i] !== undefined && NUM.test(a[i]) ? Number(a[i]) : null);
  switch (op) {
    case 'qa':
    case 'qm': {
      const [att, i, k] = [id(0), num(1), num(2)];
      return att && i !== null && k !== null && a.length === 3 ? { op, att, i, k } : null;
    }
    case 'qc':
    case 'qs': {
      const [att, i] = [id(0), num(1)];
      return att && i !== null && a.length === 2 ? { op, att, i } : null;
    }
    case 'qf':
    case 'qy':
    case 'qn':
    case 'qr':
      return id(0) && a.length === 1 ? { op, att: a[0] } : null;
    case 'qe': {
      const [att, p] = [id(0), num(1)];
      return att && p !== null && a.length === 2 ? { op, att, p } : null;
    }
    case 'tm':
    case 'rv':
    case 'rx':
    case 'rq':
    case 'mn':
    case 'sh':
    case 'sl':
    case 'sx':
      return a.length === 0 ? { op } : null;
    case 'st': {
      const k = num(0);
      return k !== null && a.length === 1 ? { op, k } : null;
    }
    case 'sr':
    case 'sc':
      return id(0) && a.length === 1 ? { op, id: a[0] } : null;
    case 'ra':
    case 'rm':
    case 'rr': {
      const [x, k] = [id(0), num(1)];
      return x && k !== null && a.length === 2 ? { op, id: x, k } : null;
    }
    case 'rc':
    case 'rp':
      return id(0) && a.length === 1 ? { op, id: a[0] } : null;
    case 'tg':
    case 'tx':
    case 'tb': {
      const [x, p] = [id(0), num(1)];
      return x && p !== null && a.length === 2 ? { op, id: x, p } : null;
    }
    case 'ti':
    case 'ts': {
      if (!id(0) || a.length > 2 || (a.length === 2 && !id(1))) return null;
      return a.length === 2 ? { op, id: a[0], item: a[1] } : { op, id: a[0] };
    }
    default:
      return null;
  }
}

// ── Holat mashinasi ──

export interface QuizState {
  v: 1;
  /** Urinish va test. */
  att: string;
  test: string;
  /** Savollar soni. */
  n: number;
  /** Joriy savol (0 dan). */
  idx: number;
  /** Javob berilgan savollar. */
  done: number[];
  /** Multi: joriy belgilanganlar (harflar). */
  multi: string[];
  /** q — savol ko'rsatilgan; end — oxiriga yetildi, javobsizlar bor; confirm — yakunlash so'raldi. */
  phase: 'q' | 'end' | 'confirm';
  /** Joriy savol xabari: id, turi (matn / rasm) va belgisiz asosiy matni (tahrirlash uchun). */
  msg?: number;
  mk?: 't' | 'p';
  base?: string;
  /** Matn/audio yuborilgan bo'limlar. */
  sent: string[];
  /** Urinish muddati (ms) — «vaqt qoldi» ogohlantirishi uchun. */
  dl?: number;
}

export function initialState(att: string, test: string, n: number, answeredIdx: number[]): QuizState {
  const done = [...new Set(answeredIdx)].filter((i) => i >= 0 && i < n).sort((a, b) => a - b);
  const first = firstOpen({ n, done }, -1);
  return { v: 1, att, test, n, idx: first ?? Math.max(0, n - 1), done, multi: [], phase: first === null ? 'end' : 'q', sent: [] };
}

/** `after` dan keyingi birinchi javobsiz savol. */
function firstOpen(s: Pick<QuizState, 'n' | 'done'>, after: number): number | null {
  for (let i = after + 1; i < s.n; i++) if (!s.done.includes(i)) return i;
  return null;
}

export const unanswered = (s: Pick<QuizState, 'n' | 'done'>): number => s.n - s.done.length;

export type QuizEvent =
  | { type: 'answer'; i: number }
  | { type: 'skip'; i: number }
  | { type: 'toggle'; i: number; letter: string }
  | { type: 'finish' }
  | { type: 'confirmFinish' }
  | { type: 'continue' };

export type QuizEffect =
  | { t: 'show'; i: number }
  | { t: 'redraw' }
  | { t: 'end'; left: number }
  | { t: 'confirm'; left: number }
  | { t: 'submit' }
  | { t: 'resume'; i: number }
  | { t: 'stale' };

/** Sof funksiya: holat + hodisa → yangi holat + nima qilish kerak. Eski xabardagi tugma — `stale`. */
export function reduce(s: QuizState, e: QuizEvent): { state: QuizState; effect: QuizEffect } {
  const onCurrent = (i: number) => i === s.idx && s.phase !== 'end' && !s.done.includes(i);
  const advance = (st: QuizState): { state: QuizState; effect: QuizEffect } => {
    const next = firstOpen(st, st.idx);
    if (next !== null) return { state: { ...st, idx: next, multi: [], phase: 'q' }, effect: { t: 'show', i: next } };
    const left = unanswered(st);
    if (!left) return { state: { ...st, multi: [], phase: 'q' }, effect: { t: 'submit' } };
    return { state: { ...st, multi: [], phase: 'end' }, effect: { t: 'end', left } };
  };
  switch (e.type) {
    case 'answer':
      if (!onCurrent(e.i)) return { state: s, effect: { t: 'stale' } };
      return advance({ ...s, done: [...s.done, e.i].sort((a, b) => a - b) });
    case 'skip':
      if (!onCurrent(e.i)) return { state: s, effect: { t: 'stale' } };
      return advance(s);
    case 'toggle': {
      if (!onCurrent(e.i)) return { state: s, effect: { t: 'stale' } };
      const multi = s.multi.includes(e.letter) ? s.multi.filter((x) => x !== e.letter) : [...s.multi, e.letter].sort();
      return { state: { ...s, multi, phase: 'q' }, effect: { t: 'redraw' } };
    }
    case 'finish': {
      const left = unanswered(s);
      if (!left) return { state: s, effect: { t: 'submit' } };
      return { state: { ...s, phase: 'confirm' }, effect: { t: 'confirm', left } };
    }
    case 'confirmFinish':
      return { state: s, effect: { t: 'submit' } };
    case 'continue': {
      if (s.phase === 'end') {
        const first = firstOpen(s, -1);
        if (first === null) return { state: s, effect: { t: 'submit' } };
        return { state: { ...s, idx: first, multi: [], phase: 'q' }, effect: { t: 'show', i: first } };
      }
      return { state: { ...s, phase: 'q' }, effect: { t: 'resume', i: s.idx } };
    }
  }
}

// ── Redis ──

const STATE_TTL_SEC = 3 * 86400;
const stateKey = (tg: number | bigint | string) => `botquiz:${tg}`;

export async function loadState(tg: number | bigint | string): Promise<QuizState | null> {
  try {
    const raw = await redis().get(stateKey(tg));
    if (!raw) return null;
    const s = JSON.parse(raw) as QuizState;
    return s?.v === 1 && typeof s.att === 'string' ? s : null;
  } catch {
    return null;
  }
}

export async function saveState(tg: number | bigint | string, s: QuizState): Promise<void> {
  await redis().set(stateKey(tg), JSON.stringify(s), 'EX', STATE_TTL_SEC);
}

export async function clearState(tg: number | bigint | string, att?: string): Promise<void> {
  if (att) {
    const cur = await loadState(tg);
    if (cur && cur.att !== att) return;
  }
  await redis().del(stateKey(tg));
}

/** Foydalanuvchi bo'yicha qisqa qulf: ikki marta tez bosish yoki parallel yangilanishlar bir-birini buzmasin. */
export async function withLock<T>(tg: number | bigint | string, fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }> {
  const key = `botquiz:lock:${tg}`;
  const token = Math.random().toString(36).slice(2);
  let got = false;
  try {
    // 30 s: Telegram 429 bo'lsa transformer ~10 s gacha kutadi — qulf ish tugamasdan ochilib ketmasin
    got = (await redis().set(key, token, 'PX', 30_000, 'NX')) === 'OK';
  } catch {
    got = true; // Redis vaqtincha yo'q — bloklab qo'ygandan ko'ra ishlagan ma'qul
  }
  if (!got) return { ok: false };
  try {
    return { ok: true, value: await fn() };
  } finally {
    try {
      if ((await redis().get(key)) === token) await redis().del(key);
    } catch {
      /* TTL tozalaydi */
    }
  }
}

/** Natija kartasi har urinish uchun bir marta avtomatik yuboriladi (bot va ilova yakunlashi bir vaqtda bo'lsa ham). */
export async function claimResultDelivery(att: string): Promise<boolean> {
  try {
    return (await redis().set(`botquiz:done:${att}`, '1', 'EX', 7 * 86400, 'NX')) === 'OK';
  } catch {
    return true;
  }
}

/** Yuborilgan rasm/audio uchun Telegram file_id (qayta yuklamaslik uchun). */
export async function getFileId(key: string): Promise<string | null> {
  try {
    return await redis().get(`botquiz:fid:${key}`);
  } catch {
    return null;
  }
}
export async function setFileId(key: string, fileId: string): Promise<void> {
  await redis().set(`botquiz:fid:${key}`, fileId, 'EX', 60 * 86400).catch(() => undefined);
}

// ── Natija ──

/** Zaif mavzular: aniqlik 70% dan past, eng zaiflari birinchi (ko'pi bilan 3 ta). */
export function weakTopics(topics: ResultView['topics'], max = 3): ResultView['topics'] {
  return topics
    .filter((t) => t.total > 0 && t.correct / t.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
    .slice(0, max);
}

/** «12 daq 05 s» / «45 s». */
export function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) return `${Math.floor(m / 60)} soat ${m % 60} daq`;
  return m ? `${m} daq ${String(s).padStart(2, '0')} s` : `${s} s`;
}

/** Javobni o'qiladigan ko'rinishga keltiradi (variant harfi, True/False, matn). */
export function answerLabel(type: string, value: unknown): string {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return '';
  if (type === 'tfng' || type === 'ynng') return TRI[type].find((x) => x.value === value)?.label ?? String(value);
  if (type === 'single') return String(value).toUpperCase();
  if (type === 'multi' && Array.isArray(value)) return value.map((v) => String(v).toUpperCase()).join(', ');
  if (Array.isArray(value)) return value.map(String).join(' / ');
  return String(value);
}

/** Javob bo'sh emasmi (urinishdagi `answers` bo'yicha javob berilgan savollarni topish uchun). */
export const hasAnswer = (v: unknown): boolean => v !== undefined && v !== null && !(typeof v === 'string' && !v.trim()) && !(Array.isArray(v) && !v.length);
