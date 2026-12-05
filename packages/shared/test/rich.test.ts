import { describe, expect, it } from 'vitest';
import { richToHtml } from '../src/rich';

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
