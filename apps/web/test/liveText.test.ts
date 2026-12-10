import { describe, expect, it } from 'vitest';
import { richToHtml } from '@marra/shared';
import { settledText } from '../src/components/liveText';

/** «Nega xato?» oqimi: yozilayotgan matnda yarim kelgan formula va qalin bo'lak ekranga chiqmaydi. */
describe('settledText', () => {
  it("to'liq (yopilgan) matn o'zgarmaydi", () => {
    for (const t of ['', 'Oddiy matn.', 'Bu **qalin** va $x^2$ formula.', '$$\\frac{1}{2}$$\n**Maslahat:** tekshiring.', 'Narxi \\$5 va \\$7.', '1. Birinchi\n2. Ikkinchi']) expect(settledText(t)).toBe(t);
  });

  it("yopilmagan formula yashiriladi, yopilgach chiqadi", () => {
    expect(settledText('Demak $x^2 + 3')).toBe('Demak ');
    expect(settledText('Demak $x^2 + 3$')).toBe('Demak $x^2 + 3$');
    expect(settledText('Demak $x$ va $y')).toBe('Demak $x$ va ');
    expect(settledText('Javob:\n$$\\frac{a}{b}')).toBe('Javob:\n');
    expect(settledText('Javob:\n$$\\frac{a}{b}$')).toBe('Javob:\n');
    expect(settledText('Javob:\n$$\\frac{a}{b}$$ tayyor')).toBe('Javob:\n$$\\frac{a}{b}$$ tayyor');
  });

  it("yopilmagan qalin bo'lak va yarim kelgan belgilar kutib turadi", () => {
    expect(settledText('Bu **muhim')).toBe('Bu ');
    expect(settledText('Bu **muhim*')).toBe('Bu ');
    expect(settledText('Bu **muhim**')).toBe('Bu **muhim**');
    expect(settledText('Bu *')).toBe('Bu ');
    expect(settledText('Narxi \\')).toBe('Narxi ');
    expect(settledText('Narxi \\$')).toBe('Narxi \\$');
    // avvalgi qatordagi yopilmagan ** keyingi qatorni yashirmaydi
    expect(settledText('2 ** 3 = 8\nKeyingi qator')).toBe('2 ** 3 = 8\nKeyingi qator');
  });

  it("adashgan $ matnni abadiy yashirmaydi: qator tugasa yoki 240 belgidan oshsa — ko'rinadi", () => {
    expect(settledText('Narxi 5$ edi\nKeyingi qator')).toBe('Narxi 5$ edi\nKeyingi qator');
    const long = `Narxi 5$ ${'so\'z '.repeat(60)}`;
    expect(settledText(long)).toBe(long);
    const wide = `$$ ${'x '.repeat(130)}`;
    expect(settledText(wide)).toBe(wide);
  });

  it("har qanday bo'lakda: natija — matnning boshi, hech narsa orqaga qaytmaydi (240 belgidan ortiq kutmaydi), chizish xato bermaydi", () => {
    const full = "Bu savol **chiziqli tenglama**ni tekshiradi.\n1. $2x+3=11$ dan $2x=8$.\n2. Demak $x=4$, ya'ni\n$$x=\\frac{8}{2}=4$$\nSiz B ni tanladingiz — narxi \\$4 emas.\n**Maslahat:** javobni *tenglamaga* qo'yib tekshiring.";
    for (let i = 0; i <= full.length; i++) {
      const part = full.slice(0, i);
      const shown = settledText(part);
      expect(part.startsWith(shown)).toBe(true);
      expect(part.length - shown.length).toBeLessThanOrEqual(241);
      // ko'rsatilgan qismda ochiq formula qolmaydi: xom LaTeX ekranga chiqmaydi
      expect(richToHtml(shown, () => '<i>formula</i>')).not.toMatch(/\\frac|\*\*/);
    }
    expect(settledText(full)).toBe(full);
  });
});
