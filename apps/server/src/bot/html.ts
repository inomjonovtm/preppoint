/**
 * Telegram HTML xabarlarini xavfsiz bo'lish va qisqartirish.
 *
 * Oddiy `.slice()` teg (`<a href="…">`) yoki entity (`&amp;`) ichida kesishi, ochiq `<b>` ni yopmay qoldirishi mumkin —
 * Telegram bunday xabarni «can't parse entities» bilan rad etadi. Bu yerda matn atomlarga (teg, entity, so'z, bo'sh joy)
 * ajratiladi va faqat ularning orasidan kesiladi; har bo'lak oxirida ochiq teglar yopiladi, keyingi bo'lak boshida
 * xuddi shu teglar (atributlari bilan) qayta ochiladi. Uzunlik — xom HTML bo'yicha (Telegram hisoblaydigan ko'rinadigan
 * matndan har doim uzun yoki teng, demak chegara xavfsiz).
 */

type Atom = { k: 'open' | 'close'; s: string; name: string } | { k: 'ent' | 'word' | 'ws'; s: string };
type Open = { name: string; open: string };

const ATOM = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*)?>|&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);|\s+|[^<&\s]+|[<&]/g;

function tokenize(html: string): Atom[] {
  const out: Atom[] = [];
  ATOM.lastIndex = 0;
  for (let m = ATOM.exec(html); m; m = ATOM.exec(html)) {
    const s = m[0];
    if (m[2]) out.push({ k: m[1] ? 'close' : 'open', s, name: m[2].toLowerCase() });
    else if (s[0] === '&' && s.length > 1) out.push({ k: 'ent', s });
    else if (/^\s/.test(s)) out.push({ k: 'ws', s });
    else out.push({ k: 'word', s });
  }
  return out;
}

function step(stack: Open[], a: Atom): Open[] {
  if (a.k === 'open') return [...stack, { name: a.name, open: a.s }];
  if (a.k === 'close') {
    const at = stack.map((t) => t.name).lastIndexOf(a.name);
    return at < 0 ? stack : stack.slice(0, at);
  }
  return stack;
}

const closers = (stack: Open[]) => stack.map((t) => `</${t.name}>`).reverse().join('');
const hasText = (s: string) => s.replace(/<[^>]*>/g, '').trim().length > 0;

/** `s` ning boshidan ko'pi bilan `n` ta UTF-16 birligi, surrogat juftligini bo'lmasdan. */
function headOf(s: string, n: number): string {
  let cut = Math.max(1, Math.min(n, s.length));
  const c = s.charCodeAt(cut - 1);
  if (c >= 0xd800 && c <= 0xdbff && cut < s.length) cut = cut > 1 ? cut - 1 : cut + 1;
  return s.slice(0, cut);
}

interface Break {
  /** Keyingi bo'lak shu atomdan boshlanadi. */
  next: number;
  /** Bo'lak tanasi uzunligi (oxiridagi bo'sh joysiz). */
  len: number;
  stack: Open[];
  /** 3 — bo'sh qator, 2 — qator tashlash, 1 — bo'sh joy, 0 — teg/so'z chegarasi. */
  prio: number;
}

/**
 * HTML ni har biri `max` belgidan oshmaydigan, o'zi yopiq bo'laklarga ajratadi. Afzal kesish joyi — bo'sh qator,
 * keyin qator tashlash, keyin bo'sh joy (bo'lak kamida `minFill` qismigacha to'lgan bo'lsa).
 */
export function splitHtml(html: string, max: number, minFill = 0.5): string[] {
  if (html.length <= max) return [html];
  const atoms = tokenize(html);
  const out: string[] = [];
  let stack: Open[] = [];
  let i = 0;
  while (i < atoms.length) {
    while (i < atoms.length && atoms[i].k === 'ws') i++;
    if (i >= atoms.length) break;
    let body = stack.map((t) => t.open).join('');
    let cur = stack;
    const breaks: Break[] = [];
    let j = i;
    for (; j < atoms.length; j++) {
      const a = atoms[j];
      const next = step(cur, a);
      if (body.length + a.s.length + closers(next).length > max) break;
      body += a.s;
      cur = next;
      if (a.k === 'ws') breaks.push({ next: j + 1, len: body.length - a.s.length, stack: cur, prio: a.s.includes('\n\n') ? 3 : a.s.includes('\n') ? 2 : 1 });
      else if (a.k !== 'open') breaks.push({ next: j + 1, len: body.length, stack: cur, prio: 0 });
    }
    if (j >= atoms.length) {
      out.push(body + closers(cur));
      break;
    }
    const a = atoms[j];
    const room = max - body.length - closers(cur).length;
    // sig'magan atom — chegaradan uzun so'z: shu yerda bo'lib yuboriladi
    if (a.k === 'word' && (!breaks.length || a.s.length > max / 2) && room > 0) {
      const head = headOf(a.s, room);
      out.push(body + head + closers(cur));
      atoms[j] = { k: 'word', s: a.s.slice(head.length) };
      stack = cur;
      i = j;
      continue;
    }
    const full = breaks.filter((b) => b.len >= max * minFill);
    const pool = full.length ? full : breaks;
    const best = pool.reduce<Break | null>((acc, b) => (!acc || b.prio > acc.prio || (b.prio === acc.prio && b.len >= acc.len) ? b : acc), null);
    if (!best) {
      // juda kichik `max` (teg sig'maydi) — cheksiz tsikl bo'lmasin: atom majburan qo'shiladi
      out.push(body + a.s + closers(step(cur, a)));
      stack = step(cur, a);
      i = j + 1;
      continue;
    }
    out.push(body.slice(0, best.len) + closers(best.stack));
    stack = best.stack;
    i = best.next;
  }
  return out.filter(hasText);
}

/** HTML ni `max` belgigacha qisqartiradi (teglar yopiq, oxirida «…»). Sig'sa — o'zgarishsiz. */
export function truncateHtml(html: string, max: number, ellipsis = '…'): string {
  if (html.length <= max) return html;
  const head = splitHtml(html, Math.max(1, max - ellipsis.length), 0.8)[0] ?? '';
  return `${head}${ellipsis}`;
}
