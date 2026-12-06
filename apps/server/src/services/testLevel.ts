/**
 * Mashq darajasi (1 oson, 2 o'rta, 3 qiyin): sarlavhadagi belgi («oson», «O'rta», «(qiyin)», CEFR «B1/B2/C1»),
 * bo'lmasa savollar qiyinligining o'rtachasi.
 */
export function levelOf(title: string, avg?: number): 1 | 2 | 3 | null {
  const t = title.toLowerCase().replace(/[‘’ʻʼ`]/g, "'");
  if (/(^|[^a-z'])oson([^a-z]|$)/.test(t)) return 1;
  if (/(^|[^a-z'])o'rta([^a-z]|$)/.test(t)) return 2;
  if (/(^|[^a-z'])qiyin([^a-z]|$)/.test(t)) return 3;
  const cefr = /(^|[^a-z0-9])(b1|b2|c1)([^a-z0-9]|$)/.exec(t);
  if (cefr) return cefr[2] === 'b1' ? 1 : cefr[2] === 'b2' ? 2 : 3;
  if (typeof avg !== 'number' || !Number.isFinite(avg)) return null;
  return avg < 1.67 ? 1 : avg < 2.34 ? 2 : 3;
}
