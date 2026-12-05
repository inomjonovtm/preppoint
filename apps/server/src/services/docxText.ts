import { attr, child, childrenOf, findAllDeep, isOn, kids, ommlToLatex, parseXml, tagOf, textOf, type XNode } from './omml';

/**
 * Word (document.xml) → boy matn (packages/shared/src/rich.ts formati):
 *  **qalin**, *kursiv*, $formula$ / $$formula$$, ![](media:ID), markdown jadval, \n.
 * Rasm va ogohlantirishlar avval belgi (token) bo'lib qoladi — docImport.ts ularni media ID / ogohlantirishga almashtiradi.
 */

export type Item = { k: 't'; s: string; b: boolean; i: boolean } | { k: 'raw'; s: string };

export interface DocxCtx {
  rels: Map<string, { target: string; external: boolean }>;
  numbering: Numbering | null;
  /** Arxiv ichidagi rasm yo'li → token. */
  image: (path: string) => string;
  /** Ogohlantirish matni (qator belgisisiz) → token. */
  warn: (msg: string) => string;
}

export const OBJ = "joylashtirilgan obyekt (masalan, eski formula muharriri) o'tkazib yuborildi — rasm yoki Word formulasi sifatida qo'ying";
const SHAPE = "rasm bo'lmagan chizma (shakl, diagramma yoki grafik) o'tkazib yuborildi — uni rasm sifatida qo'ying";
const EXTERNAL = "tashqi havoladagi rasm o'tkazib yuborildi — rasmni hujjatga joylang";

/** Hujjatdagi har bir obyekt (rasm, formula) matnda bitta belgi bilan ifodalanadi. */
export const OBJ_CHAR = '￼';

// ---------- belgi darajasidagi yordamchilar ----------

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎' };

/** Yuqori/quyi indeks: raqamlar Unicode belgisiga (x²), qolgani $^{\text{…}}$. */
export function supSub(text: string, kind: 'superscript' | 'subscript'): string {
  const map = kind === 'superscript' ? SUP : SUB;
  const t = text.trim();
  if (!t) return text;
  if ([...t].every((c) => map[c])) return [...t].map((c) => map[c]).join('');
  const safe = t.replace(/[\\^~$\n]/g, '').replace(/[{}%#&_]/g, (m) => '\\' + m);
  return `$${kind === 'superscript' ? '^' : '_'}{\\text{${safe}}}$`;
}

/** Symbol shriftidagi w:sym belgilari (F0xx) → Unicode. */
const SYMBOL_FONT: Record<number, string> = {
  0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ', 0x67: 'γ', 0x68: 'η', 0x69: 'ι', 0x6a: 'ϕ', 0x6b: 'κ', 0x6c: 'λ', 0x6d: 'μ',
  0x6e: 'ν', 0x6f: 'ο', 0x70: 'π', 0x71: 'θ', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x75: 'υ', 0x76: 'ϖ', 0x77: 'ω', 0x78: 'ξ', 0x79: 'ψ', 0x7a: 'ζ',
  0x41: 'Α', 0x42: 'Β', 0x43: 'Χ', 0x44: 'Δ', 0x46: 'Φ', 0x47: 'Γ', 0x4c: 'Λ', 0x50: 'Π', 0x51: 'Θ', 0x53: 'Σ', 0x57: 'Ω', 0x58: 'Ξ', 0x59: 'Ψ',
  0xb4: '×', 0xb1: '±', 0xa3: '≤', 0xb3: '≥', 0xb9: '≠', 0xbb: '≈', 0xb0: '°', 0xb8: '÷', 0xae: '→', 0xac: '←', 0xab: '↔', 0xa5: '∞', 0xd6: '√',
  0xe5: '∑', 0xf2: '∫', 0xd0: '∠', 0x5e: '⊥', 0xce: '∈', 0xcf: '∉', 0xc7: '∩', 0xc8: '∪', 0xde: '⇒', 0xdb: '⇔', 0xb6: '∂', 0x2d: '−', 0xd7: '⋅',
  0xc6: '∅', 0xcc: '⊂', 0xcd: '⊆', 0xc9: '⊃', 0xa2: '′', 0xb2: '″', 0xba: '≡', 0x7e: '∼', 0xbc: '…', 0x22: '∀', 0x24: '∃', 0xd8: '¬', 0xd9: '∧', 0xda: '∨',
  0x28: '(', 0x29: ')', 0x2b: '+', 0x3d: '=', 0x3c: '<', 0x3e: '>', 0x5b: '[', 0x5d: ']', 0x7b: '{', 0x7d: '}', 0x7c: '|',
};
function symChar(n: XNode): string {
  const code = parseInt(attr(n, 'w:char') ?? '', 16);
  if (!Number.isFinite(code)) return '';
  const font = (attr(n, 'w:font') ?? '').toLowerCase();
  if (font.includes('symbol')) return SYMBOL_FONT[code & 0xff] ?? '';
  return code < 0xf000 ? String.fromCodePoint(code) : '';
}

// ---------- belgilar ro'yxati (Item[]) ----------

export const plainOf = (items: Item[]) => items.map((it) => (it.k === 'raw' ? OBJ_CHAR : it.s)).join('');

/** plainOf indekslari bo'yicha kesim. */
export function sliceItems(items: Item[], start: number, end = Infinity): Item[] {
  const out: Item[] = [];
  let pos = 0;
  for (const it of items) {
    const len = it.k === 'raw' ? 1 : it.s.length;
    const a = Math.max(start, pos);
    const b = Math.min(end, pos + len);
    if (a < b) out.push(it.k === 'raw' ? it : { ...it, s: it.s.slice(a - pos, b - pos) });
    pos += len;
  }
  return out;
}

function wrap(s: string, f: number): string {
  if (!f || !s.trim()) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  const mk = f === 3 ? '***' : f === 1 ? '**' : '*';
  return m[1] + mk + m[2] + mk + m[3];
}

/** Item[] → boy matn. Qo'lda yozilgan $…$ ichiga qalin/kursiv belgisi qo'yilmaydi. */
export function renderItems(items: Item[]): string {
  type Cell = { ch: string; f: number } | { raw: string };
  const cells: Cell[] = [];
  for (const it of items) {
    if (it.k === 'raw') cells.push({ raw: it.s });
    else for (let j = 0; j < it.s.length; j++) cells.push({ ch: it.s[j], f: (it.b ? 1 : 0) | (it.i ? 2 : 0) });
  }
  const plain = cells.map((c) => ('raw' in c ? OBJ_CHAR : c.ch)).join('');
  for (const m of plain.matchAll(/\$\$[^$]+?\$\$|\$[^$\n]+?\$/g)) {
    for (let k = m.index!; k < m.index! + m[0].length; k++) {
      const c = cells[k];
      if (!('raw' in c)) c.f = 0;
    }
  }
  let out = '';
  let buf = '';
  let f = 0;
  const flush = () => {
    out += wrap(buf, f);
    buf = '';
  };
  for (const c of cells) {
    if ('raw' in c) {
      flush();
      out += c.raw;
    } else if (c.ch === '\n') {
      flush();
      out += '\n';
    } else {
      if (c.f !== f) {
        flush();
        f = c.f;
      }
      buf += c.ch;
    }
  }
  flush();
  return out;
}

// ---------- abzats va yugurdaklar (w:p, w:r) ----------

function imageRel(rid: string | undefined, ctx: DocxCtx): string {
  if (!rid) return '';
  const rel = ctx.rels.get(rid);
  if (!rel) return '';
  if (rel.external) return ctx.warn(EXTERNAL);
  return ctx.image(rel.target);
}

function textBoxes(n: XNode, ctx: DocxCtx, out: Item[]) {
  for (const box of findAllDeep(n, 'w:txbxContent')) {
    for (const p of findAllDeep(box, 'w:p')) {
      const items = paragraphItems(p, ctx, false);
      if (plainOf(items).trim()) out.push({ k: 't', s: '\n', b: false, i: false }, ...items);
    }
  }
}

function drawingItems(n: XNode, ctx: DocxCtx, out: Item[]) {
  const blips = findAllDeep(n, 'a:blip');
  for (const b of blips) {
    const tok = imageRel(attr(b, 'r:embed') ?? attr(b, 'r:link'), ctx);
    if (tok) out.push({ k: 'raw', s: tok });
  }
  const before = out.length;
  textBoxes(n, ctx, out);
  if (!blips.length && out.length === before) out.push({ k: 'raw', s: ctx.warn(SHAPE) });
}

function pictItems(n: XNode, ctx: DocxCtx, out: Item[]) {
  for (const d of findAllDeep(n, 'v:imagedata')) {
    const tok = imageRel(attr(d, 'r:id') ?? attr(d, 'r:pict'), ctx);
    if (tok) out.push({ k: 'raw', s: tok });
  }
  textBoxes(n, ctx, out);
}

function runItems(nodes: XNode[], rPr: XNode | undefined, ctx: DocxCtx, out: Item[]) {
  const b = isOn(child(rPr, 'w:b'));
  const i = isOn(child(rPr, 'w:i'));
  const va = attr(child(rPr, 'w:vertAlign'), 'w:val');
  let text = '';
  const flush = () => {
    if (!text) return;
    if (va === 'superscript' || va === 'subscript') out.push({ k: 'raw', s: supSub(text, va) });
    else out.push({ k: 't', s: text, b, i });
    text = '';
  };
  for (const k of nodes) {
    switch (tagOf(k)) {
      case 'w:t':
        text += textOf(k);
        break;
      case 'w:tab':
      case 'w:ptab':
        text += '\t';
        break;
      case 'w:br':
      case 'w:cr':
        text += '\n';
        break;
      case 'w:noBreakHyphen':
        text += '-';
        break;
      case 'w:sym':
        text += symChar(k);
        break;
      case 'w:drawing':
        flush();
        drawingItems(k, ctx, out);
        break;
      case 'w:pict':
        flush();
        pictItems(k, ctx, out);
        break;
      case 'w:object':
      case 'w:embed':
        flush();
        out.push({ k: 'raw', s: ctx.warn(OBJ) });
        break;
      case 'mc:AlternateContent': {
        flush();
        const alt = child(k, 'mc:Choice') ?? child(k, 'mc:Fallback');
        runItems(kids(alt), rPr, ctx, out);
        break;
      }
      default:
        break; // w:rPr, w:instrText (maydon kodi), w:delText, w:fldChar …
    }
  }
  flush();
}

function inlineItems(nodes: XNode[], ctx: DocxCtx, out: Item[]) {
  for (const n of nodes) {
    switch (tagOf(n)) {
      case 'w:r':
        runItems(kids(n), child(n, 'w:rPr'), ctx, out);
        break;
      case 'w:hyperlink':
      case 'w:ins':
      case 'w:moveTo':
      case 'w:smartTag':
      case 'w:customXml':
      case 'w:fldSimple':
      case 'w:dir':
      case 'w:bdo':
        inlineItems(kids(n), ctx, out);
        break;
      case 'w:sdt':
        inlineItems(kids(child(n, 'w:sdtContent')), ctx, out);
        break;
      case 'm:oMath': {
        const t = ommlToLatex(n);
        if (t) out.push({ k: 'raw', s: `$${t}$` });
        break;
      }
      case 'm:oMathPara': {
        const parts = childrenOf(n, 'm:oMath').map(ommlToLatex).filter(Boolean);
        if (parts.length) out.push({ k: 'raw', s: parts.map((t) => `$$${t}$$`).join('\n') });
        break;
      }
      case 'mc:AlternateContent':
        inlineItems(kids(child(n, 'mc:Choice') ?? child(n, 'mc:Fallback')), ctx, out);
        break;
      default:
        break; // w:pPr, w:del, xatcho'plar, w:proofErr …
    }
  }
}

/** Abzats → Item[]. `numbered` — Word avtomatik raqamlashi («1.», «A)») matn boshiga qo'shiladi. */
export function paragraphItems(p: XNode, ctx: DocxCtx, numbered: boolean): Item[] {
  const out: Item[] = [];
  if (numbered && ctx.numbering) {
    const label = numLabel(child(p, 'w:pPr'), ctx.numbering);
    if (label) out.push({ k: 't', s: label + ' ', b: false, i: false });
  }
  inlineItems(kids(p), ctx, out);
  return out;
}

// ---------- jadvallar ----------

function flatten(nodes: XNode[], tag: string): XNode[] {
  const out: XNode[] = [];
  for (const n of nodes) {
    const t = tagOf(n);
    if (t === tag) out.push(n);
    else if (t === 'w:sdt') out.push(...flatten(kids(child(n, 'w:sdtContent')), tag));
    else if (t === 'w:customXml') out.push(...flatten(kids(n), tag));
  }
  return out;
}

/** Jadval qatorlari; birlashtirilgan (gridSpan) katak ustunlar soniga yoyiladi (qo'shimchalari null). */
export function gridRows(tbl: XNode): (XNode | null)[][] {
  return flatten(kids(tbl), 'w:tr').map((tr) => {
    const row: (XNode | null)[] = [];
    for (const tc of flatten(kids(tr), 'w:tc')) {
      const span = Math.min(50, Math.max(1, Number(attr(child(child(tc, 'w:tcPr'), 'w:gridSpan'), 'w:val') ?? 1) || 1));
      const vm = child(child(tc, 'w:tcPr'), 'w:vMerge');
      row.push(vm && attr(vm, 'w:val') !== 'restart' ? null : tc);
      for (let k = 1; k < span; k++) row.push(null);
    }
    return row;
  });
}

/** Katak → boy matn (abzatslar \n bilan, ichki jadval — markdown). */
export function cellRich(tc: XNode | null, ctx: DocxCtx): string {
  if (!tc) return '';
  return blocksRich(kids(tc), ctx);
}

function blocksRich(nodes: XNode[], ctx: DocxCtx): string {
  const parts: string[] = [];
  for (const n of nodes) {
    const t = tagOf(n);
    if (t === 'w:p') parts.push(renderItems(paragraphItems(n, ctx, false)));
    else if (t === 'w:tbl') parts.push(tableMarkdown(n, ctx));
    else if (t === 'w:sdt') parts.push(blocksRich(kids(child(n, 'w:sdtContent')), ctx));
    else if (t === 'w:customXml') parts.push(blocksRich(kids(n), ctx));
  }
  return parts.join('\n');
}

/** Katakning oddiy matni (sarlavha, javob, mavzu uchun). */
export function cellPlain(tc: XNode | null, ctx: DocxCtx): string {
  if (!tc) return '';
  return findAllDeep(tc, 'w:p')
    .map((p) => plainOf(paragraphItems(p, ctx, false)).split(OBJ_CHAR).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Word jadvali → markdown jadval (birinchi qator — sarlavha). */
export function tableMarkdown(tbl: XNode, ctx: DocxCtx): string {
  const rows = gridRows(tbl).map((r) => r.map((tc) => cellRich(tc, ctx).replace(/\s*\n+\s*/g, ' ').replace(/\|/g, '\\|').trim()));
  if (!rows.length) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const line = (r: string[]) => `| ${Array.from({ length: width }, (_, k) => r[k] ?? '').join(' | ')} |`;
  return [line(rows[0]), `| ${Array(width).fill('---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n');
}

// ---------- hujjat tanasi ----------

export type Block = { k: 'p'; items: Item[] } | { k: 'tbl'; node: XNode };

export function bodyBlocks(nodes: XNode[], ctx: DocxCtx, out: Block[] = []): Block[] {
  for (const n of nodes) {
    const t = tagOf(n);
    if (t === 'w:p') out.push({ k: 'p', items: paragraphItems(n, ctx, true) });
    else if (t === 'w:tbl') out.push({ k: 'tbl', node: n });
    else if (t === 'w:sdt') bodyBlocks(kids(child(n, 'w:sdtContent')), ctx, out);
    else if (t === 'w:customXml') bodyBlocks(kids(n), ctx, out);
  }
  return out;
}

// ---------- bog'lanishlar va raqamlash ----------

/** document.xml.rels → Id → arxiv ichidagi yo'l. */
export function parseRels(xml: string, baseDir = 'word/'): DocxCtx['rels'] {
  const map: DocxCtx['rels'] = new Map();
  const root = parseXml(xml).find((n) => tagOf(n) === 'Relationships');
  for (const r of childrenOf(root, 'Relationship')) {
    const id = attr(r, 'Id');
    const target = attr(r, 'Target') ?? '';
    if (!id) continue;
    const external = (attr(r, 'TargetMode') ?? '').toLowerCase() === 'external';
    map.set(id, { target: external ? target : resolvePath(baseDir, target), external });
  }
  return map;
}

export function resolvePath(baseDir: string, target: string): string {
  const parts = (target.startsWith('/') ? target.slice(1) : baseDir + target).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (p === '..') out.pop();
    else if (p && p !== '.') out.push(p);
  }
  return out.join('/');
}

interface Level {
  fmt: string;
  text: string;
  start: number;
}
export interface Numbering {
  nums: Map<string, { abs: string; over: Map<number, number> }>;
  abs: Map<string, Map<number, Level>>;
  counters: Map<string, number[]>;
}

export function parseNumbering(xml: string): Numbering {
  const root = parseXml(xml).find((n) => tagOf(n) === 'w:numbering');
  const abs: Numbering['abs'] = new Map();
  for (const a of childrenOf(root, 'w:abstractNum')) {
    const levels = new Map<number, Level>();
    for (const l of childrenOf(a, 'w:lvl')) {
      levels.set(Number(attr(l, 'w:ilvl') ?? 0), {
        fmt: attr(child(l, 'w:numFmt'), 'w:val') ?? 'decimal',
        text: attr(child(l, 'w:lvlText'), 'w:val') ?? '',
        start: Number(attr(child(l, 'w:start'), 'w:val') ?? 1) || 1,
      });
    }
    abs.set(attr(a, 'w:abstractNumId') ?? '', levels);
  }
  const nums: Numbering['nums'] = new Map();
  for (const n of childrenOf(root, 'w:num')) {
    const over = new Map<number, number>();
    for (const o of childrenOf(n, 'w:lvlOverride')) {
      const s = attr(child(o, 'w:startOverride'), 'w:val');
      if (s !== undefined) over.set(Number(attr(o, 'w:ilvl') ?? 0), Number(s) || 1);
    }
    nums.set(attr(n, 'w:numId') ?? '', { abs: attr(child(n, 'w:abstractNumId'), 'w:val') ?? '', over });
  }
  return { nums, abs, counters: new Map() };
}

const ROMAN: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
function fmtNum(n: number, fmt: string): string {
  const letter = () => {
    let s = '';
    for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(97 + ((k - 1) % 26)) + s;
    return s;
  };
  const roman = () => {
    let s = '';
    let k = n;
    for (const [v, r] of ROMAN) while (k >= v) (s += r), (k -= v);
    return s;
  };
  switch (fmt) {
    case 'upperLetter':
      return letter().toUpperCase();
    case 'lowerLetter':
      return letter();
    case 'upperRoman':
      return roman().toUpperCase();
    case 'lowerRoman':
      return roman();
    case 'decimalZero':
      return String(n).padStart(2, '0');
    default:
      return String(n);
  }
}

/** Abzatsning avtomatik raqami («1.», «A)»); hisoblagichlar hujjat tartibida oshadi. */
export function numLabel(pPr: XNode | undefined, nb: Numbering): string {
  const numPr = child(pPr, 'w:numPr');
  if (!numPr) return '';
  const numId = attr(child(numPr, 'w:numId'), 'w:val');
  if (!numId || numId === '0') return '';
  const ilvl = Math.min(8, Number(attr(child(numPr, 'w:ilvl'), 'w:val') ?? 0) || 0);
  const num = nb.nums.get(numId);
  const levels = num && nb.abs.get(num.abs);
  const lvl = levels?.get(ilvl);
  if (!num || !levels || !lvl) return '';
  const key = num.over.size ? `n${numId}` : `a${num.abs}`;
  let arr = nb.counters.get(key);
  if (!arr) nb.counters.set(key, (arr = []));
  const startOf = (l: number) => num.over.get(l) ?? levels.get(l)?.start ?? 1;
  arr[ilvl] = arr[ilvl] === undefined ? startOf(ilvl) : arr[ilvl] + 1;
  arr.length = ilvl + 1;
  if (lvl.fmt === 'bullet' || lvl.fmt === 'none') return '';
  return lvl.text.replace(/%(\d)/g, (_m, d: string) => {
    const l = Number(d) - 1;
    return fmtNum(arr![l] ?? startOf(l), levels.get(l)?.fmt ?? 'decimal');
  });
}
