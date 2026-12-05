/**
 * Savol matni (packages/shared/src/rich.ts formati) → bot uchun tuzilma va Telegram HTML.
 *  **qalin**, *kursiv*, qator tashlash, $formula$ / $$formula$$, ![izoh](media:ID), markdown jadval.
 * Formula yoki jadval bo'lsa savol rasm (services/mathImage.ts) qilib yuboriladi; bu yerdagi HTML — oddiy matnli
 * savollar va rasm chizib bo'lmagan holatdagi zaxira (formula Unicode ko'rinishida).
 */

export type Inline = { t: 'text'; s: string; b?: boolean; i?: boolean } | { t: 'math'; tex: string } | { t: 'br' };
export type Block =
  | { t: 'para'; items: Inline[] }
  | { t: 'display'; tex: string }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'image'; id: string; alt: string };

const IMG = /!\[([^\]\n]*)\]\(media:([A-Za-z0-9_-]{1,64})\)/g;
/** `\$` formula ichida — dollar belgisi (masalan `$\$50$`). */
const MATH = /\$\$((?:\\\$|[^$])+?)\$\$|\$((?:\\\$|[^$\n])+?)\$/g;
const SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const isRow = (l: string) => l.trim().startsWith('|');

function cells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

/** **qalin** / *kursiv* bo'laklari (bir qator ichida). */
function styled(text: string, out: Inline[]): void {
  const lines = text.split('\n');
  lines.forEach((line, li) => {
    if (li > 0) out.push({ t: 'br' });
    const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
    let last = 0;
    for (let m = re.exec(line); m; m = re.exec(line)) {
      if (m.index > last) out.push({ t: 'text', s: line.slice(last, m.index) });
      out.push(m[1] !== undefined ? { t: 'text', s: m[1], b: true } : { t: 'text', s: m[2], i: true });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: 'text', s: line.slice(last) });
  });
}

/** Matn bo'lagi → bloklar (display formula alohida blok bo'ladi). */
function textBlocks(src: string, out: Block[]): void {
  let items: Inline[] = [];
  const flush = () => {
    // boshidagi va oxiridagi bo'sh qatorlar kerak emas
    while (items.length && items[0].t === 'br') items.shift();
    while (items.length && items[items.length - 1].t === 'br') items.pop();
    if (items.some((x) => x.t !== 'br' && (x.t !== 'text' || x.s.trim()))) out.push({ t: 'para', items });
    items = [];
  };
  let last = 0;
  MATH.lastIndex = 0;
  for (let m = MATH.exec(src); m; m = MATH.exec(src)) {
    styled(src.slice(last, m.index), items);
    if (m[1] !== undefined) {
      flush();
      out.push({ t: 'display', tex: m[1].trim() });
    } else items.push({ t: 'math', tex: m[2].trim() });
    last = m.index + m[0].length;
  }
  styled(src.slice(last), items);
  flush();
}

function inlineOnly(src: string): Inline[] {
  const tmp: Block[] = [];
  textBlocks(src.replace(/\$\$/g, '$'), tmp);
  return tmp.flatMap((b) => (b.t === 'para' ? b.items : []));
}

/** Rich matn → bloklar. Rasmlar matndan ajratib olinadi (Telegramda alohida rasm sifatida yuboriladi). */
export function parseRich(src: string): Block[] {
  const out: Block[] = [];
  const images: Block[] = [];
  const text = (src ?? '').replace(/\r\n?/g, '\n').replace(IMG, (_m, alt: string, id: string) => {
    images.push({ t: 'image', id, alt });
    return '';
  });
  const lines = text.split('\n');
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) textBlocks(buf.join('\n'), out);
    buf = [];
  };
  for (let i = 0; i < lines.length; ) {
    if (isRow(lines[i]) && i + 1 < lines.length && SEP.test(lines[i + 1])) {
      flush();
      const head = cells(lines[i]).map(inlineOnly);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && isRow(lines[i])) {
        const r = cells(lines[i++]);
        rows.push(head.map((_h, k) => inlineOnly(r[k] ?? '')));
      }
      out.push({ t: 'table', head, rows });
    } else buf.push(lines[i++]);
  }
  flush();
  return [...out, ...images];
}

/** Matnda formula yoki jadval bormi (bo'lsa — rasm qilib chiziladi). */
export function needsRender(blocks: Block[]): boolean {
  return blocks.some((b) => b.t === 'display' || b.t === 'table' || (b.t === 'para' && b.items.some((x) => x.t === 'math')));
}

export const mediaIdsOf = (blocks: Block[]): string[] => blocks.flatMap((b) => (b.t === 'image' ? [b.id] : []));

export function escapeHtml(s: string): string {
  return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}

// ── TeX → o'qiladigan Unicode (zaxira yo'li) ──

const SYMBOLS: Record<string, string> = {
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡',
  infty: '∞', pi: 'π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', lambda: 'λ', mu: 'μ', sigma: 'σ', Sigma: 'Σ',
  phi: 'φ', omega: 'ω', Omega: 'Ω', angle: '∠', degree: '°', circ: '°', perp: '⊥', parallel: '∥', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩',
  emptyset: '∅', varnothing: '∅', to: '→', rightarrow: '→', Rightarrow: '⇒', leftarrow: '←', Leftrightarrow: '⇔', iff: '⇔', implies: '⇒',
  ldots: '…', cdots: '⋯', dots: '…', triangle: '△', sqrt: '√', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', prime: '′',
  quad: ' ', qquad: '  ', ',': ' ', ';': ' ', '!': '', ' ': ' ', '%': '%', '$': '$', '{': '{', '}': '}', '&': '&', '#': '#', '_': '_',
  left: '', right: '', big: '', Big: '', displaystyle: '', textstyle: '', limits: '', nolimits: '',
  lt: '<', gt: '>', sin: 'sin', cos: 'cos', tan: 'tan', cot: 'cot', log: 'log', ln: 'ln', lg: 'lg', lim: 'lim', max: 'max', min: 'min',
};
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', x: 'ˣ' };
const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };

/** `{...}` guruhini o'qiydi; `i` — ochuvchi qavsdan keyingi pozitsiya emas, guruh boshi. */
function group(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
    }
    return [s.slice(i + 1), s.length];
  }
  if (s[i] === '\\') {
    const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i));
    if (m) return [m[0], i + m[0].length];
  }
  return [s[i] ?? '', i + 1];
}

const wrapIfLong = (x: string) => (x.length > 1 && !/^[\w.]+$/.test(x) ? `(${x})` : x);
const script = (x: string, map: Record<string, string>, mark: string) => ([...x].every((c) => map[c]) ? [...x].map((c) => map[c]).join('') : `${mark}${wrapIfLong(x)}`);

export function texToPlain(tex: string): string {
  let out = '';
  for (let i = 0; i < tex.length; ) {
    const c = tex[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(tex.slice(i));
      const name = m ? m[1] : '';
      i += m ? m[0].length : 1;
      if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const [a, j] = group(tex, i);
        const [b, k] = group(tex, j);
        i = k;
        out += `${wrapIfLong(texToPlain(a))}/${wrapIfLong(texToPlain(b))}`;
      } else if (name === 'sqrt') {
        let n = '';
        if (tex[i] === '[') {
          const end = tex.indexOf(']', i);
          n = tex.slice(i + 1, end);
          i = end + 1;
        }
        const [a, j] = group(tex, i);
        i = j;
        out += `${n ? script(n, SUP, '') : ''}√${wrapIfLong(texToPlain(a))}`;
      } else if (['text', 'mathrm', 'textbf', 'mathbf', 'textit', 'mathit', 'operatorname', 'boldsymbol', 'overline', 'vec', 'hat', 'bar'].includes(name)) {
        const [a, j] = group(tex, i);
        i = j;
        out += texToPlain(a);
      } else out += SYMBOLS[name] ?? name;
    } else if (c === '^' || c === '_') {
      const [a, j] = group(tex, i + 1);
      i = j;
      out += script(texToPlain(a), c === '^' ? SUP : SUB, c);
    } else if (c === '{' || c === '}') i++;
    else {
      out += c;
      i++;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

// ── Telegram HTML ──

function inlineHtml(items: Inline[]): string {
  return items
    .map((x) => {
      if (x.t === 'br') return '\n';
      if (x.t === 'math') return escapeHtml(texToPlain(x.tex));
      const s = escapeHtml(x.s);
      return x.b ? `<b>${s}</b>` : x.i ? `<i>${s}</i>` : s;
    })
    .join('');
}

const plainCell = (items: Inline[]) => items.map((x) => (x.t === 'text' ? x.s : x.t === 'math' ? texToPlain(x.tex) : ' ')).join('');

/** Bloklar → Telegram HTML (rasmlar tashlab yuboriladi — ular alohida yuboriladi). */
export function blocksToHtml(blocks: Block[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.t === 'para') parts.push(inlineHtml(b.items));
    else if (b.t === 'display') parts.push(escapeHtml(texToPlain(b.tex)));
    else if (b.t === 'table') {
      const rows = [b.head, ...b.rows].map((r) => r.map(plainCell));
      const widths = rows[0].map((_c, k) => Math.max(...rows.map((r) => (r[k] ?? '').length)));
      const line = (r: string[]) => r.map((c, k) => c.padEnd(widths[k])).join(' | ');
      parts.push(`<pre>${escapeHtml([line(rows[0]), widths.map((w) => '-'.repeat(w)).join('-+-'), ...rows.slice(1).map(line)].join('\n'))}</pre>`);
    }
  }
  return parts.join('\n\n');
}

export const richToHtml = (src: string): string => blocksToHtml(parseRich(src));

/** Tugma yoki qisqa joy uchun: belgilarsiz bir qatorli matn. */
export function richToPlain(src: string, max = 60): string {
  const s = parseRich(src)
    .map((b) => (b.t === 'para' ? plainCell(b.items) : b.t === 'display' ? texToPlain(b.tex) : b.t === 'table' ? '[jadval]' : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
