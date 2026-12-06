import { createHash } from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor, type LiteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { TeXFont } from 'mathjax-full/js/output/svg/fonts/tex.js';
import { parseRich, texToPlain, type Block, type Inline } from '../bot/rich';
import { log } from '../lib/log';

/**
 * Savol kartasi (PNG): oq fon, #111 matn, ~1080 px eni. Formula va jadvalli savollar bot orqali rasm bo'lib boradi.
 *
 * Production konteynerida (node:22-alpine) tizim shriftlari ham, internet ham yo'q. Shuning uchun hech qanday
 * `<text>` ishlatilmaydi: formulalar MathJax (TeX → SVG, glif = path), oddiy matn esa MathJax TeX shriftining glif
 * path'lari bilan shu yerning o'zida teriladi (so'zlarga bo'lib, qo'lda qator tashlanadi). Rasterlash —
 * resvg, `loadSystemFonts: false`. Shriftda yo'q belgi (masalan kirill) uchrasa karta chizilmaydi (`null`) —
 * chaqiruvchi oddiy matnga qaytadi: buzilgan rasm yuborilmaydi.
 */

export const CARD_WIDTH = 1080;
const PAD = 64;
const FS = 38; // px / em
const INK = '#111111';
const RULE = '#d6d6d6';
const CONTENT_W = CARD_WIDTH - PAD * 2;
const MAX_HEIGHT = 6000;

class Unsupported extends Error {}

// ── MathJax (birinchi chaqiruvda ishga tushadi) ──

let mj: { adaptor: LiteAdaptor; doc: ReturnType<typeof mathjax.document> } | null = null;
let font: TeXFont | null = null;

function mathDoc() {
  if (!mj) {
    const adaptor = liteAdaptor();
    RegisterHTMLHandler(adaptor);
    // tashqi yuklash (require/autoload) va \text ichidagi makrolar kerak emas
    const packages = (AllPackages as string[]).filter((p) => !['bussproofs', 'require', 'autoload', 'textmacros', 'noundefined'].includes(p));
    const doc = mathjax.document('', { InputJax: new TeX({ packages }), OutputJax: new SVG({ fontCache: 'none' }) });
    mj = { adaptor, doc };
  }
  return mj;
}

function texFont(): TeXFont {
  if (!font) font = new TeXFont();
  return font;
}

// ── Qutilar (px, blok koordinatalarida) ──

interface Box {
  w: number;
  asc: number;
  desc: number;
  /** `x` — chap chet, `base` — tayanch chiziq. */
  draw: (x: number, base: number) => string;
}

function scaled(b: Box, f: number): Box {
  if (f >= 1) return b;
  return { w: b.w * f, asc: b.asc * f, desc: b.desc * f, draw: (x, base) => `<g transform="translate(${r(x)},${r(base)}) scale(${r(f, 4)})">${b.draw(0, 0)}</g>` };
}

const r = (n: number, d = 2) => Number(n.toFixed(d));

/** Shriftda yo'q, ammo o'xshashi bor belgilar (o'zbekcha tutuq belgisi, qo'shtirnoq, bo'sh joylar). */
const CHAR_MAP: Record<string, string> = {
  'ʻ': '‘', 'ʼ': '’', '`': '‘', '´': '’', '«': '“', '»': '”', '„': '“', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ', '\t': ' ', '−': '-', '‐': '-', '‑': '-', '″': '"', '′': '’',
};

type Glyph = { h: number; d: number; w: number; p: string };

function glyph(cp: number, bold: boolean, italic: boolean): Glyph | null {
  const f = texFont();
  const chain = bold && italic ? ['bold-italic', 'bold', 'normal'] : bold ? ['bold', 'normal'] : italic ? ['-tex-mathit', 'italic', 'normal'] : ['normal', 'italic'];
  for (const v of chain) {
    let c = f.getChar(v, cp) as [number, number, number, { p?: string; smp?: number }] | undefined;
    if (c && c[3]?.smp) c = f.getChar(v, c[3].smp) as typeof c;
    if (c && typeof c[2] === 'number') return { h: c[0], d: c[1], w: c[2], p: c[3]?.p ?? '' };
  }
  return null;
}

/** Bitta so'z (yoki so'z bo'lagi) — glif path'lari. */
function wordBox(text: string, bold = false, italic = false, size = FS): Box {
  const parts: string[] = [];
  let x = 0;
  let h = 0;
  let d = 0;
  for (const ch0 of text) {
    const ch = CHAR_MAP[ch0] ?? ch0;
    const cps: number[] = [];
    const g0 = glyph(ch.codePointAt(0)!, bold, italic);
    if (g0) cps.push(ch.codePointAt(0)!);
    else {
      // é → e + ́  (birlashtiruvchi belgi oldingi harf ustiga tushadi)
      const nfd = [...ch.normalize('NFD')];
      if (nfd.length < 2) throw new Unsupported(`glyph U+${ch.codePointAt(0)!.toString(16)}`);
      for (const c of nfd) cps.push(c.codePointAt(0)!);
    }
    for (const cp of cps) {
      const g = glyph(cp, bold, italic);
      if (!g) throw new Unsupported(`glyph U+${cp.toString(16)}`);
      if (g.p) parts.push(`<path d="M${g.p}Z" transform="translate(${r(x * 1000, 1)},0)"/>`);
      x += g.w;
      h = Math.max(h, g.h);
      d = Math.max(d, g.d);
    }
  }
  const k = size / 1000;
  const body = parts.join('');
  return { w: x * size, asc: h * size, desc: d * size, draw: (bx, base) => (body ? `<g transform="translate(${r(bx)},${r(base)}) scale(${r(k, 5)},${r(-k, 5)})">${body}</g>` : '') };
}

const mathCache = new Map<string, Box>();

/** TeX → MathJax SVG qutisi. Xato yoki shriftsiz belgi bo'lsa — formula matni Unicode ko'rinishida teriladi. */
function mathBox(tex: string, display: boolean, size = FS): Box {
  const key = `${display ? 'D' : 'I'}${size}:${tex}`;
  const hit = mathCache.get(key);
  if (hit) return hit;
  let box: Box;
  try {
    const { adaptor, doc } = mathDoc();
    const src = tex.replace(/[ʻ`]/g, '‘').replace(/ʼ/g, '’');
    const out = adaptor.innerHTML(doc.convert(src, { display, em: 16, ex: 8, containerWidth: 80 * 16 }) as never);
    if (out.includes('<text') || out.includes('data-mjx-error') || out.includes('<use')) throw new Error('unrenderable');
    const vb = /viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/.exec(out);
    if (!vb) throw new Error('no viewBox');
    const [minX, minY, vw, vh] = vb.slice(1).map(Number);
    const k = size / 1000;
    const inner = out.slice(out.indexOf('>') + 1, out.lastIndexOf('</svg>')).replace(/currentColor/g, INK).replace(/ data-[\w-]+="[^"]*"/g, '');
    const w = vw * k;
    const asc = -minY * k;
    const desc = (vh + minY) * k;
    box = { w, asc, desc, draw: (x, base) => `<svg x="${r(x)}" y="${r(base - asc)}" width="${r(w)}" height="${r(asc + desc)}" viewBox="${minX} ${minY} ${vw} ${vh}" overflow="visible">${inner}</svg>` };
  } catch (err) {
    if (err instanceof Unsupported) throw err;
    box = wordBox(texToPlain(tex), false, false, size);
  }
  if (mathCache.size > 2000) mathCache.clear();
  mathCache.set(key, box);
  return box;
}

// ── Qatorlarga terish ──

interface Line {
  atoms: { box: Box; x: number }[];
  w: number;
  asc: number;
  desc: number;
}

type Atom = { box: Box; space: boolean } | 'br';

function atomsOf(items: Inline[], bold: boolean, size: number): Atom[] {
  const out: Atom[] = [];
  let pending = false;
  for (const it of items) {
    if (it.t === 'br') {
      out.push('br');
      pending = false;
    } else if (it.t === 'math') {
      // kasrlar telefon ekranida o'qilishi uchun to'liq o'lchamda
      const tex = /\\[dt]?frac|\\sum|\\int/.test(it.tex) ? `\\displaystyle ${it.tex}` : it.tex;
      out.push({ box: mathBox(tex, false, size), space: pending });
      pending = false;
    } else {
      for (const piece of it.s.split(/(\s+)/)) {
        if (!piece) continue;
        if (/^\s+$/.test(piece)) pending = true;
        else {
          out.push({ box: wordBox(piece, bold || !!it.b, !!it.i, size), space: pending });
          pending = false;
        }
      }
    }
  }
  return out;
}

function layoutInline(items: Inline[], maxW: number, bold = false, size = FS): Line[] {
  const spaceW = size * 0.333;
  const minAsc = size * 0.78;
  const minDesc = size * 0.26;
  const lines: Line[] = [];
  let cur: Line = { atoms: [], w: 0, asc: minAsc, desc: minDesc };
  const newLine = () => {
    lines.push(cur);
    cur = { atoms: [], w: 0, asc: minAsc, desc: minDesc };
  };
  // bo'shliqsiz yopishgan bo'laklar (masalan **x**y yoki formula+vergul) bitta so'z bo'lib ko'chadi
  const words: Box[][] = [];
  const breaks = new Map<number, number>();
  for (const a of atomsOf(items, bold, size)) {
    if (a === 'br') breaks.set(words.length, (breaks.get(words.length) ?? 0) + 1);
    else if (a.space || !words.length || breaks.has(words.length)) words.push([a.box]);
    else words[words.length - 1].push(a.box);
  }
  words.forEach((word, wi) => {
    for (let n = breaks.get(wi) ?? 0; n > 0; n--) newLine();
    let ww = word.reduce((s, b) => s + b.w, 0);
    let boxes = word;
    if (ww > maxW) {
      const f = maxW / ww;
      boxes = word.map((b) => scaled(b, f));
      ww = maxW;
    }
    const gap = cur.atoms.length ? spaceW : 0;
    if (cur.atoms.length && cur.w + gap + ww > maxW) newLine();
    let x = cur.w + (cur.atoms.length ? spaceW : 0);
    for (const b of boxes) {
      cur.atoms.push({ box: b, x });
      x += b.w;
      cur.asc = Math.max(cur.asc, b.asc);
      cur.desc = Math.max(cur.desc, b.desc);
    }
    cur.w = x;
  });
  if (cur.atoms.length || !lines.length) lines.push(cur);
  return lines;
}

/** Blok (0,0 dan chiziladi). */
interface Drawn {
  w: number;
  h: number;
  svg: string;
}

function drawLines(lines: Line[], size = FS, align: 'left' | 'center' = 'left', width = 0): Drawn {
  const gap = size * 0.3;
  let y = 0;
  const parts: string[] = [];
  let w = 0;
  lines.forEach((l, i) => {
    if (i) y += gap;
    const base = y + l.asc;
    const dx = align === 'center' ? Math.max(0, (width - l.w) / 2) : 0;
    for (const a of l.atoms) parts.push(a.box.draw(dx + a.x, base));
    y = base + l.desc;
    w = Math.max(w, l.w);
  });
  return { w, h: y, svg: parts.join('') };
}

function drawTable(head: Inline[][], rows: Inline[][][], maxW: number): Drawn {
  const size = FS * 0.92;
  const padX = size * 0.5;
  const padY = size * 0.32;
  const grid = [head, ...rows].map((row, ri) => row.map((cell) => drawLines(layoutInline(cell, Infinity, ri === 0, size), size)));
  const cols = head.length;
  const colW = Array.from({ length: cols }, (_c, k) => Math.max(...grid.map((row) => row[k]?.w ?? 0)) + padX * 2);
  const rowH = grid.map((row) => Math.max(size, ...row.map((c) => c.h)) + padY * 2);
  const W = colW.reduce((s, x) => s + x, 0);
  const H = rowH.reduce((s, x) => s + x, 0);
  const parts: string[] = [`<rect x="0.75" y="0.75" width="${r(W - 1.5)}" height="${r(H - 1.5)}" rx="10" fill="none" stroke="${RULE}" stroke-width="1.5"/>`];
  let y = 0;
  grid.forEach((row, ri) => {
    if (ri) parts.push(`<rect x="0" y="${r(y - 0.75)}" width="${r(W)}" height="${ri === 1 ? 2 : 1.5}" fill="${RULE}"/>`);
    let x = 0;
    row.forEach((c, k) => {
      if (k && ri === 0) parts.push(`<rect x="${r(x - 0.75)}" y="0" width="1.5" height="${r(H)}" fill="${RULE}"/>`);
      parts.push(`<g transform="translate(${r(x + padX)},${r(y + (rowH[ri] - c.h) / 2)})">${c.svg}</g>`);
      x += colW[k];
    });
    y += rowH[ri];
  });
  const f = W > maxW ? maxW / W : 1;
  const svg = parts.join('');
  return f < 1 ? { w: maxW, h: H * f, svg: `<g transform="scale(${r(f, 4)})">${svg}</g>` } : { w: W, h: H, svg };
}

function drawBlocks(blocks: Block[], maxW: number): Drawn {
  const parts: string[] = [];
  let y = 0;
  let w = 0;
  const gap = FS * 0.55;
  for (const b of blocks) {
    let d: Drawn | null = null;
    if (b.t === 'para') d = drawLines(layoutInline(b.items, maxW));
    else if (b.t === 'display') {
      const box = mathBox(b.tex, true);
      const f = box.w > maxW ? maxW / box.w : 1;
      const sb = scaled(box, f);
      const vpad = FS * 0.15;
      d = { w: maxW, h: sb.asc + sb.desc + vpad * 2, svg: sb.draw((maxW - sb.w) / 2, vpad + sb.asc) };
    } else if (b.t === 'table') d = drawTable(b.head, b.rows, maxW);
    if (!d) continue;
    if (parts.length) y += gap;
    parts.push(`<g transform="translate(0,${r(y)})">${d.svg}</g>`);
    y += d.h;
    w = Math.max(w, d.w);
  }
  return { w, h: y, svg: parts.join('') };
}

// ── Karta ──

export interface CardPart {
  /** Rich matn (savol formati). */
  text: string;
  /** Variant harfi: A, B, … — ramkali qator bo'lib chiziladi. */
  label?: string;
  /** Oldidan ingichka ajratuvchi chiziq. */
  rule?: boolean;
}

function drawOption(label: string, text: string): Drawn {
  const padX = FS * 0.55;
  const padY = FS * 0.4;
  const lab = wordBox(label, true);
  const labW = Math.max(lab.w, FS * 0.8) + FS * 0.55;
  const body = drawBlocks(parseRich(text), CONTENT_W - padX * 2 - labW);
  const firstAsc = FS * 0.78;
  const h = Math.max(body.h, FS * 1.04) + padY * 2;
  const svg =
    `<rect x="0.75" y="0.75" width="${r(CONTENT_W - 1.5)}" height="${r(h - 1.5)}" rx="14" fill="none" stroke="${RULE}" stroke-width="1.5"/>` +
    // bir qatorli variantda harf o'rtada, ko'p qatorlida — birinchi qator bilan bir chiziqda
    lab.draw(padX, body.h < FS * 2.4 ? (h + FS * 0.68) / 2 : padY + firstAsc) +
    `<g transform="translate(${r(padX + labW)},${r(padY)})">${body.svg}</g>`;
  return { w: CONTENT_W, h, svg };
}

function buildSvg(parts: CardPart[]): { svg: string; height: number } {
  const out: string[] = [];
  let y = PAD;
  parts.forEach((p, i) => {
    if (i) y += p.label ? FS * 0.4 : FS * 0.8;
    if (p.rule) {
      out.push(`<rect x="${PAD}" y="${r(y)}" width="${CONTENT_W}" height="1.5" fill="${RULE}"/>`);
      y += FS * 0.8;
    }
    const d = p.label ? drawOption(p.label, p.text) : drawBlocks(parseRich(p.text), CONTENT_W);
    out.push(`<g transform="translate(${PAD},${r(y)})">${d.svg}</g>`);
    y += d.h;
  });
  const height = Math.ceil(y + PAD);
  // juda uzun karta kesilib qolmasin — chaqiruvchi matnga qaytadi
  if (height > MAX_HEIGHT) throw new Unsupported('card too tall');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${height}" viewBox="0 0 ${CARD_WIDTH} ${height}">` +
    `<rect width="100%" height="100%" fill="#ffffff"/><g fill="${INK}" stroke="none">${out.join('')}</g></svg>`;
  return { svg, height };
}

export interface CardImage {
  key: string;
  png: Buffer;
  width: number;
  height: number;
}

export const cardKey = (parts: CardPart[]): string => createHash('sha256').update(JSON.stringify(['v1', parts])).digest('hex').slice(0, 40);

const LRU_MAX = 64;
const lru = new Map<string, CardImage>();
/** Chizib bo'lmagan kartalar (shriftda yo'q belgi) — har safar MathJax + resvg ni qayta ishga tushirmaslik uchun. */
const failed = new Set<string>();
const FAILED_MAX = 2000;

/** Karta chizadi (xotirada keshlanadi). Shriftda yo'q belgi bo'lsa yoki chizishda xato — `null`. */
export function renderCard(parts: CardPart[]): CardImage | null {
  const key = cardKey(parts);
  const hit = lru.get(key);
  if (hit) {
    lru.delete(key);
    lru.set(key, hit);
    return hit;
  }
  if (failed.has(key)) return null;
  try {
    const { svg, height } = buildSvg(parts);
    const png = new Resvg(svg, { font: { loadSystemFonts: false }, background: '#ffffff', fitTo: { mode: 'original' } }).render().asPng();
    const img: CardImage = { key, png: Buffer.from(png), width: CARD_WIDTH, height };
    lru.set(key, img);
    if (lru.size > LRU_MAX) lru.delete(lru.keys().next().value!);
    return img;
  } catch (err) {
    if (!(err instanceof Unsupported)) log.warn({ err }, 'question card render failed');
    if (failed.size >= FAILED_MAX) failed.clear();
    failed.add(key);
    return null;
  }
}

/** Savol kartasining qismlari: savol matni va variantlar (A, B, …). */
export const questionCardParts = (prompt: string, options: string[] = []): CardPart[] => [{ text: prompt }, ...options.map((o, i) => ({ text: o, label: String.fromCharCode(65 + i) }))];

/** Savol kartasi: savol matni va variantlar (A, B, …). */
export function renderQuestionCard(prompt: string, options: string[] = []): CardImage | null {
  return renderCard(questionCardParts(prompt, options));
}

/**
 * MathJax va shrift jadvallari birinchi chaqiruvda ~0.5–1 s yuklanadi. Jarayon ishga tushgach fon rejimida bir marta
 * chaqiriladi — birinchi formulali savolni bosgan foydalanuvchi buni kutmasin.
 */
export function warmMath(): void {
  try {
    mathBox('x^2+\\frac{1}{2}', false);
    wordBox('PrepPoint');
  } catch {
    /* faqat isitish */
  }
}

/** Faqat testlar uchun: SVG matni (`<text>` yo'qligini tekshirish). */
export function __cardSvgForTests(parts: CardPart[]): string {
  return buildSvg(parts).svg;
}
