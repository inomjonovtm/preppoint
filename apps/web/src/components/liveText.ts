/** Yopilmagan formula / qalin bo'lagi shu uzunlikkacha yashirib turiladi; undan uzun bo'lsa — bu oddiy belgi ekan. */
const HOLD_MAX = 240;

/**
 * Oqim (stream) paytida ko'rsatiladigan qism: matn oxiridagi hali yopilmagan formula ($… yoki $$…) va **qalin**
 * bo'lagi vaqtincha yashiriladi (xom LaTeX va yulduzchalar lip-lip ko'rinmasin) — yopilgach tayyor holda chiqadi.
 * Natija har doim `text` ning boshi (prefiksi); to'liq, yopilgan matn o'zgarishsiz qaytadi.
 */
export function settledText(text: string): string {
  let open = -1;
  let wide = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') {
      i++; // \$ — pul belgisi, formulani ochmaydi
      continue;
    }
    if (c === '\n' && open >= 0 && !wide) {
      open = -1; // qator ichidagi formula qatordan oshmaydi — bu oddiy $ ekan
      continue;
    }
    if (c !== '$') continue;
    const two = text[i + 1] === '$';
    if (open < 0) {
      open = i;
      wide = two;
      if (two) i++;
    } else if (!wide) open = -1;
    else if (two) {
      open = -1;
      i++;
    }
  }
  let cut = open >= 0 && text.length - open <= HOLD_MAX ? open : text.length;
  // oxirgi belgi yolg'iz `\` bo'lsa — keyingi belgi bilan birga keladi (\$)
  if (cut === text.length && /(^|[^\\])(\\\\)*\\$/.test(text)) cut--;
  const lineStart = text.lastIndexOf('\n', cut - 1) + 1;
  const line = text.slice(lineStart, cut);
  if ((line.split('**').length - 1) % 2 === 1) {
    const at = lineStart + line.lastIndexOf('**');
    if (cut - at <= HOLD_MAX) cut = at;
  }
  // yarim kelgan `**` (bitta yulduzcha) ham kutib turadi
  if (cut > 0 && text[cut - 1] === '*' && text[cut - 2] !== '*') cut--;
  return text.slice(0, cut);
}
