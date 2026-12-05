/**
 * Savol, izoh va matnlar uchun kichik belgilash: **qalin**, *kursiv*, qator tashlash, $formula$ va $$formula$$.
 * Matn avval to'liq ekranlanadi (HTML yo'q), formulalar tashqi `renderMath` (KaTeX) bilan chiziladi.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function inline(text: string): string {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/\n/g, '<br>');
}

export function richToHtml(src: string, renderMath: (tex: string, display: boolean) => string): string {
  const out: string[] = [];
  const re = /\$\$([^$]+?)\$\$|\$([^$\n]+?)\$/g;
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    out.push(inline(src.slice(last, m.index)));
    out.push(m[1] !== undefined ? renderMath(m[1], true) : renderMath(m[2], false));
    last = m.index + m[0].length;
  }
  out.push(inline(src.slice(last)));
  return out.join('');
}
