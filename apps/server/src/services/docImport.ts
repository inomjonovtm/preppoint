import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import sharp from 'sharp';
import type { ImportParseRes, ImportRow } from '@marra/shared';
import { badRequest } from '../lib/errors';
import { IMAGE_MAX, storeMedia } from './media';
import { child, kids, parseXml, tagOf } from './omml';
import {
  OBJ_CHAR,
  bodyBlocks,
  cellPlain,
  cellRich,
  gridRows,
  parseNumbering,
  parseRels,
  plainOf,
  renderItems,
  sliceItems,
  supSub,
  tableMarkdown,
  type Block,
  type DocxCtx,
  type Item,
} from './docxText';

/**
 * Word (.docx) / Excel (.xlsx) fayldan savol qatorlari (POST /api/admin/import/parse).
 * Natija ko'rib chiqiladi, so'ng POST /api/admin/import (importRows) orqali saqlanadi.
 *
 *  - XLSX: birinchi varaq, sarlavha qatori (Turi | Savol | A..F | Javob | Izoh | Mavzu), katakka bog'langan rasmlar.
 *  - DOCX: shunday sarlavhali birinchi jadval yoki raqamlangan matn («1. …», «A) …», «Javob: B», «Izoh: …»).
 *  - Rasmlar media sifatida saqlanadi (sha256 bo'yicha takrorlanmaydi), matnda ![](media:ID).
 */

export const IMPORT_LIMITS = { file: 12 * 1024 * 1024, unzipped: 60 * 1024 * 1024, entries: 5000, rows: 500, images: 300 };

type Store = (mime: string, bytes: Buffer) => Promise<{ id: string }>;

// ---------- xavfsiz zip ----------

const TOO_BIG = `Fayl ochilganda ${IMPORT_LIMITS.unzipped / 1024 / 1024} MB dan katta — rasmlarni kichraytiring yoki faylni bo'ling`;

interface SafeZip {
  names: string[];
  read(name: string): Promise<Buffer | null>;
  readXml(name: string): Promise<string | null>;
}

/** Ochilgan hajm oldindan (sarlavhalar bo'yicha) va o'qish paytida (haqiqiy baytlar) tekshiriladi. */
async function openZip(data: Buffer, ext: string): Promise<SafeZip> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw badRequest(`Fayl buzilgan yoki .${ext} emas`);
  }
  const files = Object.values(zip.files).filter((f) => !f.dir);
  if (files.length > IMPORT_LIMITS.entries) throw badRequest('Fayl ichida juda ko\'p qism bor');
  let declared = 0;
  for (const f of files) {
    const n = (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (typeof n === 'number') declared += n;
  }
  if (declared > IMPORT_LIMITS.unzipped) throw badRequest(TOO_BIG);

  let used = 0;
  const cache = new Map<string, Promise<Buffer | null>>();
  const inflate = (f: JSZip.JSZipObject) =>
    new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      let done = false;
      const s = (f as unknown as { internalStream(t: 'nodebuffer'): JSZip.JSZipStreamHelper<Buffer> }).internalStream('nodebuffer');
      s.on('data', (c) => {
        if (done) return;
        used += c.length;
        if (used > IMPORT_LIMITS.unzipped) {
          done = true;
          s.pause();
          return reject(badRequest(TOO_BIG));
        }
        chunks.push(c);
      });
      s.on('error', () => {
        if (!done) (done = true), reject(badRequest(`Fayl buzilgan yoki .${ext} emas`));
      });
      s.on('end', () => {
        if (!done) (done = true), resolve(Buffer.concat(chunks));
      });
      s.resume();
    });
  const read = (name: string) => {
    let p = cache.get(name);
    if (!p) {
      const f = zip.file(name);
      p = f && !f.dir ? inflate(f) : Promise.resolve(null);
      cache.set(name, p);
    }
    return p;
  };
  return {
    names: files.map((f) => f.name),
    read,
    async readXml(name) {
      const b = await read(name);
      return b && assertSafeXml(b).toString('utf8');
    },
  };
}

/** Office XML qismlarida DOCTYPE bo'lmaydi; bo'lsa (XXE / «billion laughs» urinishi) — rad etiladi. */
function assertSafeXml(b: Buffer): Buffer {
  if (/<!DOCTYPE|<!ENTITY/i.test(b.toString('latin1'))) throw badRequest('Faylda ruxsat etilmagan XML (DOCTYPE/ENTITY) bor');
  return b;
}

// ---------- rasm va ogohlantirish belgilari ----------

const TOKEN = /\u0000([IW])(\d+)\u0000/g;

class Registry {
  images: { ext: string; load: () => Promise<Buffer | null> }[] = [];
  private byKey = new Map<string, number>();
  warns: string[] = [];
  image(key: string, ext: string, load: () => Promise<Buffer | null>): string {
    let i = this.byKey.get(key);
    if (i === undefined) {
      i = this.images.push({ ext: ext.toLowerCase(), load }) - 1;
      this.byKey.set(key, i);
    }
    return `\u0000I${i}\u0000`;
  }
  warn(msg: string): string {
    return `\u0000W${this.warns.push(msg) - 1}\u0000`;
  }
}

const UNSUPPORTED_EXT = new Set(['emf', 'wmf', 'emz', 'wmz', 'svg', 'svgz']);
const DIRECT: Record<string, string> = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
const PIXELS = 50_000_000;

/** 700 KB dan katta yoki PNG/JPEG/WebP/GIF bo'lmagan rasm — 1600 px gacha kichraytirib qayta kodlanadi. */
export async function prepareImage(bytes: Buffer, ext: string): Promise<{ mime: string; bytes: Buffer } | { error: string }> {
  const unsupported = { error: `rasm formati qo'llanmaydi (${(ext || '?').toUpperCase()})` };
  if (UNSUPPORTED_EXT.has(ext)) return unsupported;
  const meta = await Promise.resolve()
    .then(() => sharp(bytes, { limitInputPixels: PIXELS }).metadata())
    .catch(() => null);
  if (!meta?.format || meta.format === 'svg') return unsupported;
  const direct = DIRECT[meta.format];
  if (direct && bytes.length <= IMAGE_MAX) return { mime: direct, bytes };
  try {
    for (const [size, q] of [[1600, 85], [1200, 75], [900, 65], [640, 60]]) {
      const pipe = () => sharp(bytes, { limitInputPixels: PIXELS }).rotate().resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true });
      if (meta.hasAlpha) {
        for (const palette of [false, true]) {
          const p = await pipe().png({ compressionLevel: 9, palette }).toBuffer();
          if (p.length <= IMAGE_MAX) return { mime: 'image/png', bytes: p };
        }
      }
      const j = await pipe().flatten({ background: '#ffffff' }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
      if (j.length <= IMAGE_MAX) return { mime: 'image/jpeg', bytes: j };
    }
  } catch {
    return unsupported;
  }
  return { error: "rasm juda katta — 700 KB gacha kichraytirib bo'lmadi" };
}

// ---------- ustunlar va qatorlar ----------

interface Draft {
  label: string;
  type: string;
  prompt: string;
  options: string[];
  correct: string;
  explanation: string;
  topic: string;
}

const LETTERS = 'ABCDEF';
const APOS = /[‘’ʻʼ`´]/g;
const HOMO: Record<string, string> = { А: 'A', В: 'B', С: 'C', Е: 'E', а: 'a', с: 'c', е: 'e' };
/** Kirill «А», «В», «С», «Е» lotincha harfga (indekslar o'zgarmaydi). */
const latinize = (s: string) => s.replace(APOS, "'").replace(/[АВСЕасе]/g, (c) => HOMO[c]);
const norm = (s: string) => latinize(s).toLowerCase().replace(/[*:]/g, '').replace(/\s+/g, ' ').trim();

type Field = 'type' | 'prompt' | 'correct' | 'explanation' | 'topic';
const ALIASES: Record<Field, string[]> = {
  type: ['turi', 'tur', 'type', 'savol turi'],
  prompt: ['savol', 'prompt', 'question', 'savol matni', 'matn', 'topshiriq'],
  correct: ['javob', 'correct', 'answer', "to'g'ri javob", 'kalit'],
  explanation: ['izoh', 'explanation', 'yechim', 'tushuntirish'],
  topic: ['mavzu', 'topic'],
};
type ColMap = Partial<Record<Field, number>> & { opts: number[] };

/** Sarlavha qatori → ustun indekslari (prompt va variant yoki javob bo'lishi shart). */
function mapHeader(texts: string[]): (ColMap & { prompt: number }) | null {
  const m: ColMap = { opts: [] };
  texts.forEach((raw, col) => {
    const h = norm(raw ?? '');
    if (!h) return;
    const o = /^(?:variant\s*)?([a-f])\s*[).]?$/.exec(h);
    if (o) {
      const k = o[1].charCodeAt(0) - 97;
      if (m.opts[k] === undefined) m.opts[k] = col;
      return;
    }
    for (const f of Object.keys(ALIASES) as Field[]) if (m[f] === undefined && ALIASES[f].includes(h)) m[f] = col;
  });
  // A, B, … ketma-ket bo'lishi kerak (A yo'q bo'lsa — variant ustunlari yo'q).
  const opts: number[] = [];
  for (let k = 0; k < m.opts.length && m.opts[k] !== undefined; k++) opts.push(m.opts[k]);
  m.opts = opts;
  if (m.prompt === undefined || (!opts.length && m.correct === undefined)) return null;
  return m as ColMap & { prompt: number };
}

const TYPES: Record<string, string> = { single: 'single', bitta: 'single', multi: 'multi', kop: 'multi', "ko'p": 'multi', tfng: 'tfng', ynng: 'ynng', short: 'short', qisqa: 'short', matching: 'matching', writing: 'writing', speaking: 'speaking' };
const TF: Record<string, string> = { true: 'true', t: 'true', false: 'false', f: 'false', 'not given': 'not_given', not_given: 'not_given', ng: 'not_given' };
const YN: Record<string, string> = { yes: 'yes', y: 'yes', no: 'no', n: 'no', 'not given': 'not_given', not_given: 'not_given', ng: 'not_given' };
const stripRich = (s: string) => s.replace(TOKEN, '').replace(/!\[[^\]]*\]\(media:[^)]*\)/g, '').replace(/\*/g, '').trim();

/** Javobdagi harflar: «B», «b)», «A, C», «AC» yoki variant matnining o'zi. */
function letters(raw: string, options: string[]): string[] | null {
  const s = latinize(raw).trim();
  if (!s) return null;
  if (/^[A-Fa-f][.)]?$/.test(s)) return [s[0].toUpperCase()];
  if (/^[A-Fa-f]{2,6}$/.test(s)) return [...s.toUpperCase()];
  const parts = s.split(/[\s,;]+/).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => /^[A-Fa-f][.)]?$/.test(p))) return parts.map((p) => p[0].toUpperCase());
  const k = options.findIndex((o) => stripRich(o).toLowerCase() === s.toLowerCase());
  return k >= 0 ? [LETTERS[k]] : null;
}

function tidy(s: string): string {
  return s
    .replace(/[​­]/g, '')
    .replace(/[\t ]/g, ' ')
    .split('\n')
    .map((l) => l.replace(/ {2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Tur aniqlash va javobni importRows kutgan ko'rinishga keltirish. */
function finishRow(d: Draft, warnings: string[]): ImportRow {
  const options = d.options.map(tidy);
  while (options.length && !options[options.length - 1]) options.pop();
  options.forEach((o, k) => {
    if (!o) warnings.push(`${d.label}: ${LETTERS[k]} varianti bo'sh`);
  });
  const prompt = tidy(d.prompt);
  const raw = tidy(d.correct).replace(/\n/g, ' ');
  const n = norm(raw);
  let type = TYPES[norm(d.type)] ?? d.type.trim();
  if (!type) {
    if (options.length) type = (letters(raw, options)?.length ?? 0) > 1 ? 'multi' : 'single';
    else if (['true', 'false', 'not given', 'not_given', 'ng'].includes(n)) type = 'tfng';
    else if (n === 'yes' || n === 'no') type = 'ynng';
    else type = 'short';
  }
  let correct = raw;
  if (type === 'single' || type === 'multi') {
    const ls = letters(raw, options);
    if (ls && (type === 'multi' || ls.length === 1)) correct = ls.join(',');
  } else if (type === 'tfng') correct = TF[n] ?? raw;
  else if (type === 'ynng') correct = YN[n] ?? raw;
  if (!prompt) warnings.push(`${d.label}: savol matni bo'sh`);
  if (!raw && type !== 'writing' && type !== 'speaking') warnings.push(`${d.label}: javob ko'rsatilmagan`);
  return { type, prompt, options, correct, explanation: tidy(d.explanation), topic: tidy(d.topic).replace(/\n/g, ' ') };
}

/** Belgilarni media ID / ogohlantirishga almashtiradi, rasmlarni saqlaydi. */
async function finalize(drafts: Draft[], reg: Registry, warnings: string[], store: Store): Promise<ImportParseRes> {
  if (!drafts.length) {
    throw badRequest("Faylda savol topilmadi — «Savol | A | B | … | Javob» sarlavhali jadval yoki «1. Savol», «A) variant», «Javob: B» ko'rinishidagi matn kerak");
  }
  if (drafts.length > IMPORT_LIMITS.rows) throw badRequest(`Bir faylda ${IMPORT_LIMITS.rows} tadan ko'p savol bo'lmasin (faylda ${drafts.length} ta)`);
  const fields = (d: Draft) => [d.prompt, d.explanation, ...d.options, d.type, d.correct, d.topic];
  const used: number[] = [];
  const seen = new Set<number>();
  for (const d of drafts)
    for (const f of fields(d))
      for (const m of f.matchAll(TOKEN))
        if (m[1] === 'I' && !seen.has(Number(m[2]))) seen.add(Number(m[2])), used.push(Number(m[2]));
  if (used.length > IMPORT_LIMITS.images) throw badRequest(`Bir faylda ${IMPORT_LIMITS.images} tadan ko'p rasm bo'lmasin (faylda ${used.length} ta)`);

  const resolved = new Map<number, { id: string } | { error: string }>();
  for (const idx of used) {
    const ref = reg.images[idx];
    const bytes = await ref.load().catch(() => null);
    if (!bytes) {
      resolved.set(idx, { error: 'rasm fayli topilmadi' });
      continue;
    }
    const prep = await prepareImage(bytes, ref.ext);
    if ('error' in prep) {
      resolved.set(idx, prep);
      continue;
    }
    try {
      resolved.set(idx, { id: (await store(prep.mime, prep.bytes)).id });
    } catch (e) {
      resolved.set(idx, { error: (e as Error).message || 'rasmni saqlab bo\'lmadi' });
    }
  }

  const rows: ImportRow[] = [];
  for (const d of drafts) {
    const rowWarn = new Set<string>();
    const sub = (s: string, plain = false) =>
      s.replace(TOKEN, (_m, kind: string, i: string) => {
        if (kind === 'W') {
          rowWarn.add(reg.warns[Number(i)]);
          return '';
        }
        const r = resolved.get(Number(i));
        if (!r || 'error' in r) {
          rowWarn.add(r?.error ?? 'rasm fayli topilmadi');
          return '';
        }
        return plain ? '' : `![](media:${r.id})`;
      });
    const draft: Draft = { ...d, prompt: sub(d.prompt), explanation: sub(d.explanation), options: d.options.map((o) => sub(o)), type: sub(d.type, true), correct: sub(d.correct, true), topic: sub(d.topic, true) };
    const w: string[] = [...rowWarn].map((m) => `${d.label}: ${m}`);
    rows.push(finishRow(draft, w));
    warnings.push(...w);
  }
  const ids = new Set([...resolved.values()].flatMap((r) => ('id' in r ? [r.id] : [])));
  return { rows, warnings, images: ids.size };
}

// ---------- Excel ----------

type CellVal = ExcelJS.CellValue | { richText?: ExcelJS.RichText[]; text?: unknown; result?: unknown; error?: unknown };

function xlsxItems(v: unknown): Item[] {
  if (v === null || v === undefined) return [];
  if (v instanceof Date) return [{ k: 't', s: v.toISOString().slice(0, 10), b: false, i: false }];
  if (typeof v !== 'object') return [{ k: 't', s: String(v), b: false, i: false }];
  const o = v as { richText?: ExcelJS.RichText[]; formula?: unknown; sharedFormula?: unknown; result?: unknown; text?: unknown; error?: unknown };
  if (Array.isArray(o.richText)) {
    return o.richText.map((rt): Item => {
      const va = rt.font?.vertAlign;
      if (va === 'superscript' || va === 'subscript') return { k: 'raw', s: supSub(rt.text ?? '', va) };
      return { k: 't', s: rt.text ?? '', b: !!rt.font?.bold, i: !!rt.font?.italic };
    });
  }
  if ('formula' in o || 'sharedFormula' in o) return xlsxItems(o.result);
  if ('text' in o) return xlsxItems(o.text);
  return [];
}
const xlsxPlain = (v: CellVal) => plainOf(xlsxItems(v)).split(OBJ_CHAR).join('').trim();

const SKIP_XLSX = /^(xl\/(vbaProject\.bin|embeddings\/|activeX\/|ctrlProps\/|externalLinks\/)|customUI)/i;

async function parseXlsx(zip: SafeZip, reg: Registry, warnings: string[]): Promise<Draft[]> {
  // Makros, OLE obyektlar va tashqi havolalarsiz, hajmi tekshirilgan nusxa.
  const clean = new JSZip();
  for (const name of zip.names) {
    if (SKIP_XLSX.test(name)) continue;
    const buf = await zip.read(name);
    if (buf === null) continue;
    if (/\.(xml|rels|vml)$/i.test(name)) assertSafeXml(buf);
    clean.file(name, buf);
  }
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load((await clean.generateAsync({ type: 'nodebuffer', compression: 'STORE' })) as never);
  } catch {
    throw badRequest("Excel faylni o'qib bo'lmadi — fayl buzilgan bo'lishi mumkin");
  }
  const ws = wb.worksheets[0];
  if (!ws) throw badRequest("Excel faylda varaq yo'q");

  let headerRow = 0;
  let map: ReturnType<typeof mapHeader> = null;
  for (let r = 1; r <= Math.min(10, ws.rowCount) && !map; r++) {
    const row = ws.getRow(r);
    const texts: string[] = [];
    for (let c = 1; c <= row.cellCount; c++) texts[c] = xlsxPlain(row.getCell(c).value);
    map = mapHeader(texts);
    if (map) headerRow = r;
  }
  if (!map) throw badRequest('Birinchi varaqda sarlavha qatori topilmadi — ustunlar: Turi, Savol, A, B, C, D, Javob, Izoh, Mavzu');
  const cols = map;

  const richCols = new Set([cols.prompt, cols.explanation, ...cols.opts].filter((c): c is number => c !== undefined));
  const imgAt = new Map<string, string[]>();
  let lastRow = ws.rowCount;
  for (const im of ws.getImages()) {
    const tl = im.range?.tl as Partial<ExcelJS.Anchor> | undefined;
    if (!tl) continue;
    const r = Math.floor(tl.nativeRow ?? tl.row ?? 0) + 1;
    const c = Math.floor(tl.nativeCol ?? tl.col ?? 0) + 1;
    if (r <= headerRow || !richCols.has(c)) {
      warnings.push(`${r}-qator: rasm savol, variant yoki izoh ustunida emas — e'tiborsiz qoldirildi`);
      continue;
    }
    const media = wb.getImage(Number(im.imageId)) as (ExcelJS.Image & { type?: string }) | undefined;
    if (!media?.buffer) continue;
    const buf = Buffer.from(media.buffer);
    const tok = reg.image(`x${im.imageId}`, String(media.extension ?? ''), async () => buf);
    const key = `${r}:${c}`;
    imgAt.set(key, [...(imgAt.get(key) ?? []), tok]);
    lastRow = Math.max(lastRow, r);
  }

  const drafts: Draft[] = [];
  for (let r = headerRow + 1; r <= lastRow; r++) {
    const row = ws.getRow(r);
    const rich = (c: number | undefined, sep: string) => {
      if (c === undefined) return '';
      return [renderItems(xlsxItems(row.getCell(c).value)), ...(imgAt.get(`${r}:${c}`) ?? [])].filter((s) => s.trim()).join(sep);
    };
    const plain = (c: number | undefined) => (c === undefined ? '' : xlsxPlain(row.getCell(c).value));
    const d: Draft = {
      label: `${r}-qator`,
      type: plain(cols.type),
      prompt: rich(cols.prompt, '\n'),
      options: cols.opts.map((c) => rich(c, ' ')),
      correct: plain(cols.correct),
      explanation: rich(cols.explanation, '\n'),
      topic: plain(cols.topic),
    };
    if (![d.type, d.prompt, d.correct, d.explanation, d.topic, ...d.options].some((s) => s.trim())) continue;
    drafts.push(d);
    if (drafts.length > IMPORT_LIMITS.rows) throw badRequest(`Bir faylda ${IMPORT_LIMITS.rows} tadan ko'p savol bo'lmasin`);
  }
  return drafts;
}

// ---------- Word ----------

function tableLayout(tbl: Block & { k: 'tbl' }, ctx: DocxCtx): Draft[] | null {
  const rows = gridRows(tbl.node);
  for (let h = 0; h < Math.min(3, rows.length); h++) {
    const map = mapHeader(rows[h].map((tc) => cellPlain(tc, ctx)));
    if (!map) continue;
    const drafts: Draft[] = [];
    rows.slice(h + 1).forEach((row, k) => {
      const at = (c: number | undefined) => (c === undefined ? null : row[c] ?? null);
      const d: Draft = {
        label: `${k + 1}-qator`,
        type: cellPlain(at(map.type), ctx),
        prompt: cellRich(at(map.prompt), ctx),
        options: map.opts.map((c) => cellRich(at(c), ctx)),
        correct: cellPlain(at(map.correct), ctx),
        explanation: cellRich(at(map.explanation), ctx),
        topic: cellPlain(at(map.topic), ctx),
      };
      if ([d.type, d.prompt, d.correct, d.explanation, d.topic, ...d.options].some((s) => s.trim())) drafts.push(d);
    });
    return drafts;
  }
  return null;
}

const Q_START = /^\s*(\d{1,4})\s*([.)])(?:\s+|(?=￼)|$)/;
const OPT_START = /^\s*([A-Fa-f])\s*(?:\)\s*|\.(?:\s+|(?=￼)|$))/;
const KEY = (words: string) => new RegExp(`^\\s*(?:${words})\\s*[:\\-–—]\\s*`, 'i');
const JAVOB = KEY("to'g'ri javob|javob|correct answer|correct|answer|kalit");
const IZOH = KEY('izoh|yechim|tushuntirish|explanation');
const MAVZU = KEY('mavzu|topic');
const TURI = KEY('savol turi|turi|type');

interface Q {
  num: number;
  prompt: string[];
  opts: string[];
  type: string;
  correct: string;
  javob: boolean;
  explanation: string[];
  topic: string;
  state: 'prompt' | 'opts' | 'after' | 'izoh';
}

/** «A) bir  B) ikki  C) uch» — bitta abzatsdagi variantlar (harflar ketma-ket bo'lsa). */
function splitOptions(items: Item[], pm: string, first: RegExpExecArray, startLetter: number): string[] {
  const upper = first[1] === first[1].toUpperCase();
  const cuts: { at: number; body: number }[] = [{ at: 0, body: first[0].length }];
  let pos = first[0].length;
  for (let k = startLetter + 1; k < LETTERS.length; k++) {
    const L = upper ? LETTERS[k] : LETTERS[k].toLowerCase();
    const re = new RegExp(`(^|\\s)${L}\\s*(?:\\)\\s*|\\.(?:\\s+|(?=\\uFFFC)|$))`, 'g');
    re.lastIndex = pos;
    const m = re.exec(pm);
    if (!m) break;
    const at = m.index + m[1].length;
    cuts.push({ at, body: at + m[0].length - m[1].length });
    pos = at + 1;
  }
  return cuts.map((c, k) => renderItems(sliceItems(items, c.body, cuts[k + 1]?.at ?? Infinity)));
}

function numberedLayout(blocks: Block[], ctx: DocxCtx, warnings: string[]): Draft[] {
  const qs: Q[] = [];
  let qSep = '';
  const tail: string[] = [];
  for (const b of blocks) {
    const q = qs[qs.length - 1];
    if (b.k === 'tbl') {
      if (!q) continue;
      const md = tableMarkdown(b.node, ctx);
      if (q.state === 'prompt') q.prompt.push(md);
      else if (q.state === 'opts') q.opts[q.opts.length - 1] += '\n' + md;
      else if (q.state === 'izoh') q.explanation.push(md);
      else tail.push(`${q.num}-savol: javobdan keyin kelgan jadval e'tiborsiz qoldirildi`);
      continue;
    }
    const items = b.items;
    const plain = plainOf(items);
    if (!plain.trim()) continue;
    const pm = latinize(plain);
    const rest = (m: RegExpExecArray) => renderItems(sliceItems(items, m[0].length));
    const restPlain = (m: RegExpExecArray) => plain.slice(m[0].length).split(OBJ_CHAR).join('').trim();

    const qm = Q_START.exec(pm);
    if (qm && (!q || q.state !== 'prompt' || (Number(qm[1]) === q.num + 1 && qm[2] === qSep))) {
      if (!qs.length) qSep = qm[2];
      const body = rest(qm);
      qs.push({ num: Number(qm[1]), prompt: body.trim() ? [body] : [], opts: [], type: '', correct: '', javob: false, explanation: [], topic: '', state: 'prompt' });
      continue;
    }
    if (!q) continue; // birinchi savoldan oldingi matn (sarlavha, ko'rsatma)
    let m: RegExpExecArray | null;
    if ((m = JAVOB.exec(pm))) {
      q.correct = restPlain(m);
      q.javob = true;
      q.state = 'after';
    } else if ((m = IZOH.exec(pm))) {
      const body = rest(m);
      if (body.trim()) q.explanation.push(body);
      q.state = 'izoh';
    } else if ((m = MAVZU.exec(pm))) q.topic = restPlain(m);
    else if ((m = TURI.exec(pm))) q.type = restPlain(m);
    else if ((q.state === 'prompt' || q.state === 'opts') && (m = OPT_START.exec(pm)) && m[1].toUpperCase() === LETTERS[q.opts.length]) {
      q.opts.push(...splitOptions(items, pm, m, q.opts.length));
      q.state = 'opts';
    } else if (q.state === 'prompt') q.prompt.push(renderItems(items));
    else if (q.state === 'opts') q.opts[q.opts.length - 1] += '\n' + renderItems(items);
    else if (q.state === 'izoh') q.explanation.push(renderItems(items));
    else tail.push(`${q.num}-savol: javobdan keyin kelgan matn e'tiborsiz qoldirildi («${plain.trim().slice(0, 40)}»)`);
  }
  warnings.push(...tail);
  return qs.map((q) => ({
    label: `${q.num}-savol`,
    type: q.type,
    prompt: q.prompt.join('\n'),
    options: q.opts,
    correct: q.correct,
    explanation: q.explanation.join('\n'),
    topic: q.topic,
  }));
}

async function parseDocx(zip: SafeZip, reg: Registry, warnings: string[]): Promise<Draft[]> {
  const xml = await zip.readXml('word/document.xml');
  if (xml === null) throw badRequest('Bu fayl Word (.docx) hujjati emas');
  const relsXml = await zip.readXml('word/_rels/document.xml.rels');
  const numXml = await zip.readXml('word/numbering.xml');
  const ctx: DocxCtx = {
    rels: relsXml ? parseRels(relsXml) : new Map(),
    numbering: numXml ? parseNumbering(numXml) : null,
    image: (path) => reg.image(`d:${path}`, path.split('.').pop() ?? '', () => zip.read(path)),
    warn: (msg) => reg.warn(msg),
  };
  const doc = parseXml(xml).find((n) => tagOf(n) === 'w:document');
  const blocks = bodyBlocks(kids(child(doc, 'w:body')), ctx);
  for (const b of blocks) {
    if (b.k !== 'tbl') continue;
    const drafts = tableLayout(b, ctx);
    if (drafts) return drafts;
  }
  return numberedLayout(blocks, ctx, warnings);
}

// ---------- kirish nuqtasi ----------

export async function parseImportFile(filename: string, _mime: string, data: Buffer, store: Store = storeMedia): Promise<ImportParseRes> {
  const ext = /\.([a-z0-9]+)$/i.exec(filename.trim())?.[1]?.toLowerCase() ?? '';
  if (ext === 'doc' || ext === 'xls') throw badRequest("Eski .doc/.xls formati qo'llanmaydi — faylni Word yoki Excel'da .docx / .xlsx qilib saqlang");
  if (ext !== 'docx' && ext !== 'xlsx') throw badRequest('Faqat Word (.docx) yoki Excel (.xlsx) fayl yuklang');
  if (data.length > IMPORT_LIMITS.file) throw badRequest(`Fayl ${IMPORT_LIMITS.file / 1024 / 1024} MB dan oshmasin`);
  if (data.length < 22 || data.readUInt32LE(0) !== 0x04034b50) throw badRequest(`Fayl buzilgan yoki .${ext} emas`);
  const zip = await openZip(data, ext);
  const reg = new Registry();
  const warnings: string[] = [];
  let drafts: Draft[];
  if (ext === 'xlsx') {
    if (!zip.names.includes('xl/workbook.xml')) throw badRequest('Bu fayl Excel (.xlsx) jadvali emas');
    drafts = await parseXlsx(zip, reg, warnings);
  } else {
    if (!zip.names.includes('word/document.xml')) throw badRequest('Bu fayl Word (.docx) hujjati emas');
    drafts = await parseDocx(zip, reg, warnings);
  }
  return finalize(drafts, reg, warnings, store);
}
