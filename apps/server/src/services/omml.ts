import { XMLParser } from 'fast-xml-parser';

/**
 * Word XML (preserveOrder) tugunlari bilan ishlash va OMML (Word formulasi, m:oMath) → LaTeX.
 * LaTeX `$...$` / `$$...$$` ichida richToHtml (packages/shared/src/rich.ts) orqali KaTeX bilan chiziladi.
 */

export type XNode = Record<string, unknown>;

/** DOCTYPE/ENTITY bo'lgan XML oldinroq rad etiladi (docImport.ts); bu yerda tashqi resurs hech qachon o'qilmaydi. */
const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: '',
  trimValues: false,
  parseTagValue: false,
  parseAttributeValue: false,
  processEntities: true,
  htmlEntities: true,
  ignoreDeclaration: true,
  ignorePiTags: true,
});

export function parseXml(xml: string): XNode[] {
  return parser.parse(xml.replace(/^﻿/, '')) as XNode[];
}

export function tagOf(n: XNode): string {
  for (const k in n) if (k !== ':@') return k;
  return '';
}
export function kids(n: XNode | undefined): XNode[] {
  if (!n) return [];
  const v = n[tagOf(n)];
  return Array.isArray(v) ? (v as XNode[]) : [];
}
export function attr(n: XNode | undefined, name: string): string | undefined {
  const a = n?.[':@'] as Record<string, unknown> | undefined;
  const v = a?.[name];
  return v === undefined ? undefined : String(v);
}
export const child = (n: XNode | undefined, tag: string) => kids(n).find((k) => tagOf(k) === tag);
export const childrenOf = (n: XNode | undefined, tag: string) => kids(n).filter((k) => tagOf(k) === tag);
/** Tugun ichidagi to'g'ridan-to'g'ri matn. */
export function textOf(n: XNode | undefined): string {
  return kids(n)
    .map((k) => (tagOf(k) === '#text' ? String(k['#text']) : ''))
    .join('');
}
/** Daraxt bo'ylab birinchi `tag` (chuqurlik bo'yicha). */
export function findDeep(n: XNode, tag: string): XNode | undefined {
  for (const k of kids(n)) {
    if (tagOf(k) === tag) return k;
    const f = findDeep(k, tag);
    if (f) return f;
  }
  return undefined;
}
export function findAllDeep(n: XNode, tag: string, out: XNode[] = []): XNode[] {
  for (const k of kids(n)) {
    if (tagOf(k) === tag) out.push(k);
    else findAllDeep(k, tag, out);
  }
  return out;
}
/** w:b, m:degHide kabi «yoqilgan» belgilar: element bor va val 0/false/off emas. */
export function isOn(n: XNode | undefined, valAttr = 'w:val'): boolean {
  if (!n) return false;
  const v = (attr(n, valAttr) ?? attr(n, 'm:val') ?? attr(n, 'w:val'))?.toLowerCase();
  return v === undefined || !['0', 'false', 'off', 'none'].includes(v);
}

// ---------- belgilar ----------

const SYMBOLS: Record<string, string> = {
  α: '\\alpha', β: '\\beta', γ: '\\gamma', δ: '\\delta', ε: '\\varepsilon', ϵ: '\\epsilon', ζ: '\\zeta', η: '\\eta', θ: '\\theta', ϑ: '\\vartheta',
  ι: '\\iota', κ: '\\kappa', λ: '\\lambda', μ: '\\mu', ν: '\\nu', ξ: '\\xi', π: '\\pi', ϖ: '\\varpi', ρ: '\\rho', ϱ: '\\varrho', σ: '\\sigma',
  ς: '\\varsigma', τ: '\\tau', υ: '\\upsilon', φ: '\\varphi', ϕ: '\\phi', χ: '\\chi', ψ: '\\psi', ω: '\\omega',
  Γ: '\\Gamma', Δ: '\\Delta', Θ: '\\Theta', Λ: '\\Lambda', Ξ: '\\Xi', Π: '\\Pi', Σ: '\\Sigma', Υ: '\\Upsilon', Φ: '\\Phi', Ψ: '\\Psi', Ω: '\\Omega',
  '×': '\\times', '÷': '\\div', '±': '\\pm', '∓': '\\mp', '⋅': '\\cdot', '·': '\\cdot', '∙': '\\cdot', '∗': '*', '∘': '\\circ',
  '≤': '\\le', '≥': '\\ge', '≦': '\\le', '≧': '\\ge', '≠': '\\ne', '≈': '\\approx', '≅': '\\cong', '≡': '\\equiv', '∼': '\\sim', '≃': '\\simeq',
  '∝': '\\propto', '≪': '\\ll', '≫': '\\gg', '∞': '\\infty', '→': '\\to', '←': '\\leftarrow', '↔': '\\leftrightarrow', '⇒': '\\Rightarrow',
  '⇐': '\\Leftarrow', '⇔': '\\Leftrightarrow', '↑': '\\uparrow', '↓': '\\downarrow', '∈': '\\in', '∉': '\\notin', '∋': '\\ni', '⊂': '\\subset',
  '⊃': '\\supset', '⊆': '\\subseteq', '⊇': '\\supseteq', '∪': '\\cup', '∩': '\\cap', '∅': '\\varnothing', '∖': '\\setminus', '∀': '\\forall',
  '∃': '\\exists', '¬': '\\neg', '∧': '\\wedge', '∨': '\\vee', '⊕': '\\oplus', '⊗': '\\otimes', '∠': '\\angle', '∡': '\\measuredangle',
  '⊥': '\\perp', '∥': '\\parallel', '∦': '\\nparallel', '△': '\\triangle', '∆': '\\Delta', '∂': '\\partial', '∇': '\\nabla', '°': '^{\\circ}',
  '′': "'", '″': "''", '−': '-', '–': '-', '…': '\\ldots', '⋯': '\\cdots', '⋮': '\\vdots', '⋱': '\\ddots', '∣': '\\mid', 'ℓ': '\\ell',
  'ℏ': '\\hbar', 'ℝ': '\\mathbb{R}', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}', 'ℂ': '\\mathbb{C}', '√': '\\surd',
  '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∬': '\\iint', '∮': '\\oint', '⟨': '\\langle', '⟩': '\\rangle', '〈': '\\langle', '〉': '\\rangle',
  '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil', '‖': '\\|', ' ': ' ', '⁡': '', '⁢': '', '⁣': '', '​': '',
  '{': '\\{', '}': '\\}', '%': '\\%', '#': '\\#', _: '\\_', '\\': '\\backslash', '^': '\\wedge', '~': '\\sim', $: '\\text{\\textdollar}',
};
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'coth', 'log', 'ln', 'lg', 'exp', 'lim', 'max', 'min', 'sup', 'inf', 'det', 'deg', 'gcd', 'arg', 'dim', 'ker']);
const LIMIT_OPS = new Set(['\\lim', '\\max', '\\min', '\\sup', '\\inf']);
const NARY: Record<string, string> = { '∑': '\\sum', '∏': '\\prod', '∐': '\\coprod', '∫': '\\int', '∬': '\\iint', '∭': '\\iiint', '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap', '⋁': '\\bigvee', '⋀': '\\bigwedge', '⨁': '\\bigoplus' };
const DELIM: Record<string, string> = { '(': '(', ')': ')', '[': '[', ']': ']', '{': '\\{', '}': '\\}', '|': '|', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle', '〈': '\\langle', '〉': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil', '': '.' };
const ACCENT: Record<string, string> = {
  '̂': '\\hat', '^': '\\hat', '̃': '\\tilde', '~': '\\tilde', '̄': '\\bar', '¯': '\\bar', '̅': '\\overline', '‾': '\\overline',
  '̇': '\\dot', '̈': '\\ddot', '⃗': '\\vec', '⃑': '\\vec', '→': '\\vec', '⃖': '\\overleftarrow', '⃡': '\\overleftrightarrow',
  '̌': '\\check', '́': '\\acute', '̀': '\\grave', '̆': '\\breve',
};
const WIDE: Record<string, string> = { '\\vec': '\\overrightarrow', '\\hat': '\\widehat', '\\tilde': '\\widetilde', '\\bar': '\\overline' };

/** Matematik kursiv/qalin harflar (𝑥, 𝐀 …) oddiy lotin harfiga. */
const plainMathAlnum = (s: string) => s.replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize('NFKC'));

function texChars(s: string, c: Ctx): string {
  let out = '';
  for (const ch of plainMathAlnum(s)) {
    if (/\s/.test(ch) && ch !== ' ') continue;
    if (ch === '&') out += c.arr ? '&' : '\\&';
    else if (SYMBOLS[ch] !== undefined) {
      const t = SYMBOLS[ch];
      out += /\\[a-zA-Z]+$/.test(t) ? t + ' ' : t;
    } else out += ch;
  }
  return out;
}
const textMode = (s: string) => `\\text{${s.replace(/[\\^~$]/g, '').replace(/[{}%#&_]/g, (m) => '\\' + m)}}`;

// ---------- konvertor ----------

interface Ctx {
  arr: boolean; // eqArr / matritsa ichida (& — ustun ajratuvchi)
  fn: boolean; // funksiya nomi (sin, lim …)
}

const val = (n: XNode | undefined, tag: string): string | undefined => attr(child(n, tag), 'm:val');
const conv = (nodes: XNode[], c: Ctx): string => nodes.map((n) => node(n, c)).join('');
const arg = (n: XNode, tag: string, c: Ctx): string => {
  const k = child(n, tag);
  return k ? conv(kids(k), c).trim() : '';
};
/** Bitta belgi yoki bitta buyruq bo'lsa qavssiz, aks holda {…}. */
const base = (s: string) => (/^(.|\\[a-zA-Z]+)$/u.test(s) ? s : `{${s}}`);

function run(n: XNode, c: Ctx): string {
  const rPr = child(n, 'm:rPr');
  const text = kids(n)
    .filter((k) => tagOf(k) === 'm:t' || tagOf(k) === 'w:t')
    .map(textOf)
    .join('');
  if (!text) return '';
  if (rPr && child(rPr, 'm:nor')) return textMode(text);
  const word = text.trim();
  if (FUNCS.has(word) && (c.fn || val(rPr, 'm:sty') === 'p')) return `\\${word} `;
  if (c.fn && /^[A-Za-z]{2,}$/.test(word)) return `\\operatorname{${word}}`;
  return texChars(text, c);
}

function node(n: XNode, c: Ctx): string {
  const tag = tagOf(n);
  switch (tag) {
    case 'm:r':
      return run(n, c);
    case 'm:f': {
      const num = arg(n, 'm:num', c);
      const den = arg(n, 'm:den', c);
      const type = val(child(n, 'm:fPr'), 'm:type');
      if (type === 'lin') return `${base(num)}/${base(den)}`;
      if (type === 'noBar') return `\\genfrac{}{}{0pt}{}{${num}}{${den}}`;
      return `\\frac{${num}}{${den}}`;
    }
    case 'm:sSup':
      return `${base(arg(n, 'm:e', c))}^{${arg(n, 'm:sup', c)}}`;
    case 'm:sSub':
      return `${base(arg(n, 'm:e', c))}_{${arg(n, 'm:sub', c)}}`;
    case 'm:sSubSup':
      return `${base(arg(n, 'm:e', c))}_{${arg(n, 'm:sub', c)}}^{${arg(n, 'm:sup', c)}}`;
    case 'm:sPre':
      return `{}_{${arg(n, 'm:sub', c)}}^{${arg(n, 'm:sup', c)}}${base(arg(n, 'm:e', c))}`;
    case 'm:rad': {
      const deg = isOn(child(child(n, 'm:radPr'), 'm:degHide'), 'm:val') ? '' : arg(n, 'm:deg', c);
      return deg ? `\\sqrt[${deg}]{${arg(n, 'm:e', c)}}` : `\\sqrt{${arg(n, 'm:e', c)}}`;
    }
    case 'm:nary': {
      const pr = child(n, 'm:naryPr');
      const chr = val(pr, 'm:chr') ?? '∫';
      let op = NARY[chr] ?? (SYMBOLS[chr] ? SYMBOLS[chr] : chr);
      if (val(pr, 'm:limLoc') === 'undOvr' && /int$/.test(op)) op += '\\limits';
      const sub = isOn(child(pr, 'm:subHide'), 'm:val') ? '' : arg(n, 'm:sub', c);
      const sup = isOn(child(pr, 'm:supHide'), 'm:val') ? '' : arg(n, 'm:sup', c);
      return `${op}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''}{${arg(n, 'm:e', c)}}`;
    }
    case 'm:d': {
      const pr = child(n, 'm:dPr');
      const beg = val(pr, 'm:begChr') ?? '(';
      const end = val(pr, 'm:endChr') ?? ')';
      const sep = val(pr, 'm:sepChr') ?? '|';
      const sepTex = sep === '|' ? '\\mid ' : texChars(sep, c);
      const inner = childrenOf(n, 'm:e')
        .map((e) => conv(kids(e), c).trim())
        .join(sepTex);
      return `\\left${DELIM[beg] ?? '.'}${inner}\\right${DELIM[end] ?? '.'}`;
    }
    case 'm:func': {
      const name = arg(n, 'm:fName', { ...c, fn: true });
      return `${name.trim()}{${arg(n, 'm:e', c)}}`;
    }
    case 'm:limLow': {
      const b = arg(n, 'm:e', { ...c, fn: true }).trim();
      const lim = arg(n, 'm:lim', { ...c, fn: false });
      return LIMIT_OPS.has(b) ? `${b}_{${lim}}` : `\\underset{${lim}}{${b}}`;
    }
    case 'm:limUpp':
      return `\\overset{${arg(n, 'm:lim', c)}}{${arg(n, 'm:e', c)}}`;
    case 'm:acc': {
      const chr = val(child(n, 'm:accPr'), 'm:chr') ?? '̂';
      const e = arg(n, 'm:e', c);
      let cmd = ACCENT[chr] ?? '\\hat';
      if (e.length > 1 && WIDE[cmd]) cmd = WIDE[cmd];
      return `${cmd}{${e}}`;
    }
    case 'm:bar':
      return val(child(n, 'm:barPr'), 'm:pos') === 'top' ? `\\overline{${arg(n, 'm:e', c)}}` : `\\underline{${arg(n, 'm:e', c)}}`;
    case 'm:groupChr': {
      const pr = child(n, 'm:groupChrPr');
      const chr = val(pr, 'm:chr') ?? '⏟';
      const e = arg(n, 'm:e', c);
      if (chr === '⏟') return `\\underbrace{${e}}`;
      if (chr === '⏞') return `\\overbrace{${e}}`;
      return val(pr, 'm:pos') === 'top' ? `\\overset{${texChars(chr, c)}}{${e}}` : `\\underset{${texChars(chr, c)}}{${e}}`;
    }
    case 'm:borderBox':
      return `\\boxed{${arg(n, 'm:e', c)}}`;
    case 'm:box':
      return arg(n, 'm:e', c);
    case 'm:phant': {
      const show = child(child(n, 'm:phantPr'), 'm:show');
      return show && !isOn(show, 'm:val') ? `\\phantom{${arg(n, 'm:e', c)}}` : arg(n, 'm:e', c);
    }
    case 'm:eqArr': {
      const rows = childrenOf(n, 'm:e').map((e) => conv(kids(e), { ...c, arr: true }).trim());
      return `\\begin{aligned}${rows.join('\\\\')}\\end{aligned}`;
    }
    case 'm:m': {
      const rows = childrenOf(n, 'm:mr').map((mr) =>
        childrenOf(mr, 'm:e')
          .map((e) => conv(kids(e), { ...c, arr: true }).trim())
          .join('&'),
      );
      return `\\begin{matrix}${rows.join('\\\\')}\\end{matrix}`;
    }
    case 'm:oMath':
      return conv(kids(n), c);
    case '#text':
      return '';
    default:
      // *Pr (xususiyatlar), w:rPr, xatcho'plar — e'tiborsiz; noma'lum m:* — ichidagisi.
      if (/Pr$/.test(tag) || tag.startsWith('w:') || tag === 'm:t') return '';
      return conv(kids(n), c);
  }
}

/** m:oMath tuguni → LaTeX (dollar belgisisiz). */
export function ommlToLatex(oMath: XNode): string {
  return conv(kids(oMath), { arr: false, fn: false }).replace(/\s+/g, ' ').trim();
}

/** Testlar uchun: `<m:oMath …>…</m:oMath>` XML matnidan LaTeX. */
export function latexFromOmmlXml(xml: string): string {
  const root = parseXml(xml).find((n) => tagOf(n) === 'm:oMath');
  return root ? ommlToLatex(root) : '';
}
