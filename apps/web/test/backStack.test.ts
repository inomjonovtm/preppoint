import { describe, expect, it } from 'vitest';
import { createBackStack, type BackAdapter } from '../src/backStack';

/** Telegram BackButton o'rnida: qaysi handler ulangan va tugma ko'rinadimi. */
function fakeButton() {
  const handlers = new Set<() => void>();
  let shown = false;
  const a: BackAdapter = {
    onClick: (f) => void handlers.add(f),
    offClick: (f) => void handlers.delete(f),
    show: () => void (shown = true),
    hide: () => void (shown = false),
  };
  return { a, click: () => [...handlers].forEach((f) => f()), count: () => handlers.size, shown: () => shown };
}

describe("Telegram «Orqaga» — faqat eng ustidagi handler", () => {
  it("ochiq oyna orqaga tugmasini oladi; yopilganda sahifaniki qaytadi", () => {
    const b = fakeButton();
    const s = createBackStack(() => b.a);
    const calls: string[] = [];
    s.push(() => calls.push('sahifa'));
    const offSheet = s.push(() => calls.push('oyna'));
    b.click();
    expect(calls).toEqual(['oyna']);
    expect(b.count()).toBe(1);
    offSheet();
    b.click();
    expect(calls).toEqual(['oyna', 'sahifa']);
    expect(b.shown()).toBe(true);
  });

  it("null — tugma yashirin (Bosh sahifa), ustiga oyna ochilsa ko'rinadi, yopilsa yana yashirin", () => {
    const b = fakeButton();
    const s = createBackStack(() => b.a);
    s.push(null);
    expect(b.shown()).toBe(false);
    const off = s.push(() => undefined);
    expect(b.shown()).toBe(true);
    off();
    expect(b.shown()).toBe(false);
    expect(b.count()).toBe(0);
  });

  it("o'rtadagi yozuv olib tashlansa ustidagisi o'zgarmaydi; hammasi ketganda tugma yashirinadi", () => {
    const b = fakeButton();
    const s = createBackStack(() => b.a);
    const calls: string[] = [];
    const offA = s.push(() => calls.push('a'));
    s.push(() => calls.push('b'));
    offA();
    b.click();
    expect(calls).toEqual(['b']);
  });

  it("Telegram yo'q (brauzer) — hech narsa qilmaydi", () => {
    const s = createBackStack(() => null);
    expect(() => s.push(() => undefined)()).not.toThrow();
  });
});

describe('oyna qavati sahifadan doim ustun', () => {
  it("sahifa effekti qayta ishga tushib (pop+push) oynadan keyin qo'shilsa ham — oyna yopiladi", () => {
    const b = fakeButton();
    const s = createBackStack(() => b.a);
    const calls: string[] = [];
    let offPage = s.push(() => calls.push('sahifa'));
    s.push(() => calls.push('oyna'), 'overlay');
    offPage();
    offPage = s.push(() => calls.push('sahifa2'));
    b.click();
    expect(calls).toEqual(['oyna']);
  });
});
