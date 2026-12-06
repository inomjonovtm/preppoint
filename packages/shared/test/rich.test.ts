import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { richToHtml } from '../src/rich';

describe('eski iOS (Safari < 16.4) mosligi', () => {
  it("rich.ts da regex lookbehind yo'q — aks holda eski iPhone'larda butun ilova ochilmaydi", () => {
    const src = readFileSync(new URL('../src/rich.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/\(\?<[!=]/);
  });
  it('jadval katagidagi \\| oddiy chiziq bo\'lib qoladi', () => {
    expect(richToHtml('| a \\| b | c |\n|---|---|\n| 1 | 2 |', math)).toBe('<table class="rich-table"><thead><tr><th>a | b</th><th>c</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>');
  });
});

const math = (tex: string, display: boolean) => `[${display ? 'D' : 'I'}:${tex}]`;

describe('richToHtml', () => {
  it('HTML ekranlanadi (savol matnidagi <script> ishlamaydi)', () => {
    expect(richToHtml('<script>alert(1)</script>', math)).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
  it('qalin, kursiv va qator tashlash', () => {
    expect(richToHtml('**a** va *b*\nc', math)).toBe('<b>a</b> va <i>b</i><br>c');
  });
  it('formulalar: $…$ qator ichida, $$…$$ alohida; formula ichidagi * belgisi tegilmaydi', () => {
    expect(richToHtml('x: $a*b$ va $$x^2$$', math)).toBe('x: [I:a*b] va [D:x^2]');
  });
  it("yopilmagan $ — oddiy matn", () => {
    expect(richToHtml('narx 5$', math)).toBe('narx 5$');
  });
});

describe('richToHtml — rasm va jadval', () => {
  it('![izoh](media:ID) → /api/media/ID rasmi', () => {
    expect(richToHtml('Chizma: ![uchburchak](media:abc123)', math)).toBe('Chizma: <img class="rich-img" src="/api/media/abc123" alt="uchburchak" loading="lazy">');
  });
  it('tashqi manzilli rasm qabul qilinmaydi (matn bo\'lib qoladi)', () => {
    expect(richToHtml('![x](https://evil.example/a.png)', math)).toBe('![x](https://evil.example/a.png)');
  });
  it('markdown jadval', () => {
    expect(richToHtml('| x | y |\n|---|---|\n| 1 | $a$ |', math)).toBe('<table class="rich-table"><thead><tr><th>x</th><th>y</th></tr></thead><tbody><tr><td>1</td><td>[I:a]</td></tr></tbody></table>');
  });
});

describe('richToHtml — ekranlangan dollar', () => {
  it('formula ichida \$ (pul belgisi) formulani bo\'lmaydi', () => {
    expect(richToHtml('narx $\\$50$ edi', math)).toBe('narx [I:\\$50] edi');
  });
  it('formula tashqarisida \\$ — oddiy $ belgisi', () => {
    expect(richToHtml('narxi \\$5, $x$ esa', math)).toBe('narxi $5, [I:x] esa');
  });
});
