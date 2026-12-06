import { describe, expect, it } from 'vitest';
import { splitHtml, truncateHtml } from '../src/bot/html';
import { retryOn429 } from '../src/bot/common';

/**
 * Telegram HTML xabarini bo'lish va qisqartirish: teg yoki `&amp;` ichida kesilmaydi, har bo'lak o'z teglarini yopadi
 * (aks holda Telegram «can't parse entities» bilan rad etadi).
 */

const TAG = /<\/?([a-z-]+)(?:\s[^>]*)?>/gi;

/** Telegram tahlilchisiga o'xshash tekshiruv: teglar muvozanatli, `<`/`&` faqat teg yoki entity boshida. */
function assertValidHtml(s: string): void {
  const stack: string[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '<') {
      TAG.lastIndex = i;
      const m = TAG.exec(s);
      expect(m && m.index === i, `buzilgan teg: ${s.slice(i, i + 20)}`).toBe(true);
      const name = m![1].toLowerCase();
      if (m![0].startsWith('</')) expect(stack.pop(), `yopilish tartibi: ${name}`).toBe(name);
      else stack.push(name);
      i += m![0].length;
    } else if (c === '&') {
      const m = /^&(?:[a-z]+|#\d+|#x[0-9a-f]+);/i.exec(s.slice(i));
      expect(m, `buzilgan entity: ${s.slice(i, i + 10)}`).toBeTruthy();
      i += m![0].length;
    } else i++;
  }
  expect(stack, 'yopilmagan teglar').toEqual([]);
}

const visible = (s: string) => s.replace(TAG, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

describe('splitHtml', () => {
  it("qisqa matn o'zgarmaydi", () => {
    expect(splitHtml('<b>Salom</b> dunyo', 100)).toEqual(['<b>Salom</b> dunyo']);
  });

  it("qalin matn ichidan kesilsa — bo'lak teglarni yopadi, keyingisi qayta ochadi", () => {
    const html = `Boshi. <b>${'qalin so\'z '.repeat(40)}</b> oxiri.`;
    const parts = splitHtml(html, 120);
    expect(parts.length).toBeGreaterThan(2);
    for (const p of parts) {
      expect(p.length).toBeLessThanOrEqual(120);
      assertValidHtml(p);
    }
    expect(parts[1].startsWith('<b>')).toBe(true);
    expect(visible(parts.join(' '))).toBe(visible(html));
  });

  it("teg atributi va entity hech qachon bo'linmaydi", () => {
    const html = Array.from({ length: 30 }, (_, k) => `<a href="https://t.me/marrauzbot?start=test_${k}">havola ${k}</a> &amp; &lt;x&gt;`).join(' ');
    for (const max of [64, 97, 150]) {
      const parts = splitHtml(html, max);
      for (const p of parts) {
        expect(p.length).toBeLessThanOrEqual(max);
        assertValidHtml(p);
      }
      expect(visible(parts.join(' '))).toBe(visible(html));
    }
  });

  it("ichma-ich teglar va <pre> jadval (qatorlari bilan)", () => {
    const pre = `<pre>${Array.from({ length: 40 }, (_, k) => `x${k} | ${k * k}`).join('\n')}</pre>`;
    const html = `<b>Jadval <i>ichida</i></b>\n\n${pre}\n\n<i>Izoh: <b>muhim</b> qism</i>`;
    const parts = splitHtml(html, 90);
    for (const p of parts) {
      expect(p.length).toBeLessThanOrEqual(90);
      assertValidHtml(p);
    }
    expect(visible(parts.join(' '))).toBe(visible(html));
  });

  it("paragraf chegarasi afzal: bo'sh qatordan bo'linadi", () => {
    const a = 'Birinchi paragraf matni. '.repeat(4).trim();
    const b = 'Ikkinchi paragraf matni. '.repeat(4).trim();
    const parts = splitHtml(`${a}\n\n${b}`, a.length + 20);
    expect(parts).toEqual([a, b]);
  });

  it("bo'sh joysiz juda uzun so'z ham chegaradan oshmaydi", () => {
    const html = `<b>${'x'.repeat(500)}</b>`;
    const parts = splitHtml(html, 100);
    for (const p of parts) {
      expect(p.length).toBeLessThanOrEqual(100);
      assertValidHtml(p);
    }
    expect(parts.join('').replace(TAG, '')).toBe('x'.repeat(500));
  });

  it("emoji/surrogat juftligi bo'linmaydi", () => {
    const html = '𝑥'.repeat(120);
    for (const p of splitHtml(html, 51)) expect(p).not.toMatch(/[\uD800-\uDBFF]$|^[\uDC00-\uDFFF]/);
  });
});

describe('truncateHtml', () => {
  it("chegaradan oshmaydi, teglar yopiq, oxirida «…»", () => {
    const html = `<b>Tahlil</b>\n\n${'<i>izoh</i> &amp; matn '.repeat(400)}`;
    const out = truncateHtml(html, 1000);
    expect(out.length).toBeLessThanOrEqual(1000);
    expect(out.endsWith('…')).toBe(true);
    assertValidHtml(out);
  });

  it('qisqa matn o\'zgarmaydi', () => {
    expect(truncateHtml('<b>a</b>', 10)).toBe('<b>a</b>');
  });

  it("caption: teg ichida kesilmaydi (eski .slice(0, 1000) xatosi)", () => {
    const base = `<b>1 / 5</b> · Mavzu\n\n${'<b>A.</b> variant matni '.repeat(60)}`;
    const out = truncateHtml(base, 1000);
    assertValidHtml(out);
    expect(out.length).toBeLessThanOrEqual(1000);
  });
});

describe('retryOn429', () => {
  it('429 da retry_after kutib qayta yuboradi, boshqa xatoda — yo\'q', async () => {
    let n = 0;
    const prev = async () => (++n === 1 ? { ok: false as const, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 0 } } : { ok: true as const, result: true });
    const res = await retryOn429(prev as never, 'sendMessage', {} as never);
    expect(res.ok).toBe(true);
    expect(n).toBe(2);
    let m = 0;
    const bad = async () => (++m, { ok: false as const, error_code: 400, description: 'Bad Request' });
    expect((await retryOn429(bad as never, 'sendMessage', {} as never)).ok).toBe(false);
    expect(m).toBe(1);
  });

  it('juda uzoq kutish kerak bo\'lsa — darhol qaytaradi (navbat keyinroq urinadi)', async () => {
    let n = 0;
    const prev = async () => (++n, { ok: false as const, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 120 } });
    const res = await retryOn429(prev as never, 'sendMessage', {} as never);
    expect(res.ok).toBe(false);
    expect(n).toBe(1);
  });
});
