import { describe, expect, it } from 'vitest';
import { blocksToHtml, mediaIdsOf, needsRender, parseRich, richToHtml, richToPlain, texToPlain } from '../src/bot/rich';

/** Savol matni (rich) → Telegram HTML: belgilar, ekranlash, formula/jadvalni aniqlash, rasmlar. */

describe('rich → Telegram HTML', () => {
  it('qalin va kursiv, HTML belgilar ekranlanadi', () => {
    expect(richToHtml('**Muhim**: a < b & *c* > d')).toBe('<b>Muhim</b>: a &lt; b &amp; <i>c</i> &gt; d');
  });

  it("foydalanuvchi matnidagi teglar ijro etilmaydi", () => {
    expect(richToHtml('<script>alert(1)</script> <b>x</b>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt; &lt;b&gt;x&lt;/b&gt;');
  });

  it('qator tashlash saqlanadi, bo\'sh qatorlar bilan paragraflar', () => {
    expect(richToHtml('Birinchi\nikkinchi\n\nUchinchi')).toBe('Birinchi\nikkinchi\n\nUchinchi');
  });

  it('formulasi yo\'q matn rasm talab qilmaydi', () => {
    expect(needsRender(parseRich('Oddiy savol: **qaysi** biri to\'g\'ri?'))).toBe(false);
  });

  it('inline va display formula, jadval — rasm kerak', () => {
    expect(needsRender(parseRich('Toping: $x^2 = 4$'))).toBe(true);
    expect(needsRender(parseRich('$$\\frac{1}{2}$$'))).toBe(true);
    expect(needsRender(parseRich('| a | b |\n|---|---|\n| 1 | 2 |'))).toBe(true);
  });

  it("formula ichidagi \\$ — dollar belgisi (formula shu yerda tugamaydi)", () => {
    const blocks = parseRich('Narx $\\$50$ va $\\$20$.');
    const p = blocks[0];
    expect(p.t).toBe('para');
    const maths = p.t === 'para' ? p.items.filter((x) => x.t === 'math') : [];
    expect(maths).toEqual([
      { t: 'math', tex: '\\$50' },
      { t: 'math', tex: '\\$20' },
    ]);
  });

  it("rasmlar matndan ajratiladi, id lar qaytariladi; tashqi manzil matn bo'lib qoladi", () => {
    const blocks = parseRich('Rasmga qarang:\n![grafik](media:abc_123)\nva ![x](https://evil.example/a.png)');
    expect(mediaIdsOf(blocks)).toEqual(['abc_123']);
    expect(blocksToHtml(blocks)).toContain('Rasmga qarang:');
    expect(blocksToHtml(blocks)).not.toContain('media:abc_123');
    expect(blocksToHtml(blocks)).toContain('https://evil.example/a.png');
  });

  it("zaxira: formula Unicode ko'rinishida, jadval — <pre>", () => {
    expect(texToPlain('x^2 + \\frac{1}{2} \\cdot y_1 \\le \\sqrt{16}')).toBe('x² + 1/2 · y₁ ≤ √16');
    expect(texToPlain('\\frac{a+b}{c}')).toBe('(a+b)/c');
    expect(richToHtml('| a | b |\n|---|---|\n| 1 | 22 |')).toBe('<pre>a | b \n--+---\n1 | 22</pre>');
  });

  it('tugma uchun qisqa matn', () => {
    expect(richToPlain('**Uzun** savol $x^2$ matni', 12)).toBe('Uzun savol …');
  });
});
