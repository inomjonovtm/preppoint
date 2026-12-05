import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { CARD_WIDTH, __cardSvgForTests, cardKey, renderCard, renderQuestionCard } from '../src/services/mathImage';

/**
 * Savol kartasi (PNG). Production konteynerida tizim shriftlari yo'q: SVG da `<text>` bo'lmasligi va
 * resvg `loadSystemFonts: false` bilan matn haqiqatan chizilishi tekshiriladi.
 */

function pngSize(buf: Buffer): { w: number; h: number } {
  expect(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
  expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

/** Qora (siyoh) piksellar soni — matn/formula chizilganini bildiradi. */
function inkPixels(svg: string): number {
  const px = new Resvg(svg, { font: { loadSystemFonts: false }, background: '#ffffff' }).render().pixels; // har murojaatda nusxa — bir marta olinadi
  let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] < 100 && px[i + 1] < 100 && px[i + 2] < 100) n++;
  return n;
}

const PROMPT = "Agar $a - b = 3$ va $ab = 10$ bo'lsa, $a^2 + b^2$ ni toping. **Qalin**, *kursiv*, o‘g‘il, oʻzbek.\n\n$$\\frac{x^2 - 1}{x + 1} = \\sqrt{16}$$\n\n| x | f(x) |\n|---|---|\n| 1 | $\\frac{1}{2}$ |";

describe('savol kartasi', () => {
  it("to'g'ri PNG: eni 1080, bo'yi mazmunga mos", () => {
    const card = renderQuestionCard(PROMPT, ['$29$', '$\\frac{3}{4}$', '9', 'Hech biri']);
    expect(card).not.toBeNull();
    const { w, h } = pngSize(card!.png);
    expect(w).toBe(CARD_WIDTH);
    expect(card!.width).toBe(CARD_WIDTH);
    expect(h).toBe(card!.height);
    expect(h).toBeGreaterThan(500);
    expect(h).toBeLessThan(2500);
  });

  it('qisqa savol — past karta', () => {
    const { h } = pngSize(renderQuestionCard('$2 + 2 = ?$')!.png);
    expect(h).toBeGreaterThan(100);
    expect(h).toBeLessThan(300);
  });

  it("tizim shriftlarisiz chiziladi: SVG da <text> yo'q, matn piksellari bor", () => {
    const textOnly = __cardSvgForTests([{ text: "Faqat matn: o'zbekcha so'zlar, raqamlar 12345 va belgilar (%, #, &)." }]);
    expect(textOnly).not.toMatch(/<text|font-family/);
    expect(inkPixels(textOnly)).toBeGreaterThan(2000);
    const withMath = __cardSvgForTests([{ text: PROMPT }, { text: '$\\frac{3}{4}$', label: 'A' }]);
    expect(withMath).not.toMatch(/<text|font-family|<use/);
    expect(inkPixels(withMath)).toBeGreaterThan(5000);
  });

  it("shriftda yo'q belgi (kirill) — karta chizilmaydi, null (oddiy matnga qaytiladi)", () => {
    expect(renderCard([{ text: 'Ёлка $x$' }])).toBeNull();
  });

  it('noto\'g\'ri formula ham yiqitmaydi (formula matni chiziladi)', () => {
    const card = renderQuestionCard('Xato: $\\frac{1}{$ va $\\undefinedmacro x$');
    expect(card).not.toBeNull();
    expect(pngSize(card!.png).w).toBe(CARD_WIDTH);
  });

  it('kesh kaliti mazmunga bog\'liq va barqaror', () => {
    expect(cardKey([{ text: 'a' }])).toBe(cardKey([{ text: 'a' }]));
    expect(cardKey([{ text: 'a' }])).not.toBe(cardKey([{ text: 'b' }]));
    expect(renderQuestionCard('$x$')).toBe(renderQuestionCard('$x$'));
  });
});

describe('chegaralar', () => {
  it("juda uzun karta kesilmaydi — null (matnga qaytiladi)", () => {
    const long = Array.from({ length: 400 }, (_v, i) => `Qator ${i}: $x_{${i}}$`).join('\n');
    expect(renderCard([{ text: long }])).toBeNull();
  });
});
