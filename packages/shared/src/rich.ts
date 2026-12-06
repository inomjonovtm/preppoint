/**
 * Savol/izoh matni → xavfsiz HTML.
 *  **qalin**, *kursiv*, qator tashlash, $formula$ / $$formula$$ (KaTeX),
 *  ![izoh](media:ID) — faqat o'zimizdagi media (tashqi manzil matn bo'lib qoladi),
 *  markdown jadval: | a | b |  /  |---|---|  /  | 1 | 2 |   (katakda \| — oddiy chiziq).
 */
type MathFn = (tex: string, display: boolean) => string;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const IMG = /!\[([^\]\n]*)\]\(media:([A-Za-z0-9_-]{1,64})\)/g;

function inline(text: string, breaks = true): string {
  const imgs: string[] = [];
  const marked = text.replace(IMG, (_m, alt: string, id: string) => {
    imgs.push(`<img class="rich-img" src="/api/media/${id}" alt="${esc(alt)}" loading="lazy">`);
    return `\u0000${imgs.length - 1}\u0000`;
  });
  let html = esc(marked.replace(/\\\$/g, '$')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  if (breaks) html = html.replace(/\n/g, '<br>');
  return html.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => imgs[Number(i)]);
}

function textBlock(src: string, renderMath: MathFn, breaks = true): string {
  const out: string[] = [];
  // \$ — ekranlangan dollar (pul belgisi): formulani ochmaydi/yopmaydi. Birinchi muqobil uni alohida "yutadi",
  // shuning uchun lookbehind kerak emas (eski iOS Safari < 16.4 lookbehind'ni bilmaydi — butun ilova ochilmay qoladi).
  const re = /\\\$|\$\$((?:\\\$|[^$])+?)\$\$|\$((?:\\\$|[^$\n])+?)\$/g;
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    if (m[1] === undefined && m[2] === undefined) continue; // \$ — matn ichida qoladi (inline uni $ ga aylantiradi)
    out.push(inline(src.slice(last, m.index), breaks));
    out.push(m[1] !== undefined ? renderMath(m[1], true) : renderMath(m[2], false));
    last = m.index + m[0].length;
  }
  out.push(inline(src.slice(last), breaks));
  return out.join('');
}

const SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const isRow = (l: string) => l.trim().startsWith('|');

function cells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s
    .replace(/\\\|/g, '\u0001')
    .split('|')
    .map((c) => c.trim().replace(/\u0001/g, '|'));
}

export function richToHtml(src: string, renderMath: MathFn): string {
  const lines = src.split('\n');
  const out: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) out.push(textBlock(buf.join('\n'), renderMath));
    buf = [];
  };
  for (let i = 0; i < lines.length; ) {
    if (isRow(lines[i]) && i + 1 < lines.length && SEP.test(lines[i + 1])) {
      flush();
      const head = cells(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isRow(lines[i])) rows.push(cells(lines[i++]));
      const cell = (c: string, tag: 'th' | 'td') => `<${tag}>${textBlock(c, renderMath, false)}</${tag}>`;
      out.push(
        '<table class="rich-table"><thead><tr>' + head.map((c) => cell(c, 'th')).join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + head.map((_h, k) => cell(r[k] ?? '', 'td')).join('') + '</tr>').join('') +
          '</tbody></table>',
      );
    } else buf.push(lines[i++]);
  }
  flush();
  return out.join('');
}
