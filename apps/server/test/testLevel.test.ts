import { describe, expect, it } from 'vitest';
import { levelOf } from '../src/services/testLevel';

describe('levelOf — mashq darajasi sarlavhadan', () => {
  it("v2 kontentidagi sarlavha shakllari", () => {
    expect(levelOf('Mashq: Sonlar va hisoblash (oson)')).toBe(1);
    expect(levelOf("Mashq: Tenglamalar (o'rta)")).toBe(2);
    expect(levelOf('Mashq: Algebra: chiziqli tenglamalar · Qiyin 2')).toBe(3);
    expect(levelOf("Mashq: Algebra: chiziqli tenglamalar · O\u2018rta 1")).toBe(2);
    expect(levelOf("Forma va jadval to'ldirish · oson: Weekend trips")).toBe(1);
    expect(levelOf('CEFR Reading 2-qism: B2 mashq')).toBe(2);
    expect(levelOf('CEFR Speaking 1.1: C1 mashq')).toBe(3);
  });
  it("belgi bo'lmasa — savollar o'rtacha qiyinligi, u ham bo'lmasa null", () => {
    expect(levelOf('practice math', 1.2)).toBe(1);
    expect(levelOf('practice math', 2)).toBe(2);
    expect(levelOf('practice math', 2.8)).toBe(3);
    expect(levelOf('practice math')).toBeNull();
    expect(levelOf('Osonlik haqida', 2)).toBe(2);
  });
});
