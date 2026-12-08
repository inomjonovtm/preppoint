import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  cefrBarPct,
  cefrCalc,
  clampStep,
  fmtBand,
  fmtMean,
  ieltsCalc,
  ieltsRawBand,
  ieltsRawForBand,
  parseNum,
  roundingCase,
  satCalc,
  satNeeded,
  satSection,
  satSectionScore,
  satSplitTarget,
} from '../src/screens/tools/calc';
import { IeltsBandTool } from '../src/screens/tools/IeltsBandTool';
import { SatScoreTool } from '../src/screens/tools/SatScoreTool';
import { CefrScoreTool } from '../src/screens/tools/CefrScoreTool';

describe('kiritish', () => {
  it('parseNum: vergul, nuqta, bo\'sh va noto\'g\'ri matn', () => {
    expect(parseNum('6,5')).toBe(6.5);
    expect(parseNum(' 12 ')).toBe(12);
    expect(parseNum('.5')).toBe(0.5);
    expect(parseNum('6.')).toBe(6);
    expect(parseNum('')).toBeNull();
    expect(parseNum('.')).toBeNull();
    expect(parseNum('-3')).toBeNull();
    expect(parseNum('1e3')).toBeNull();
  });
  it('clampStep: oraliqqa siqadi va qadamga moslaydi', () => {
    expect(clampStep(6.3, 0, 9, 0.5)).toBe(6.5);
    expect(clampStep(6.2, 0, 9, 0.5)).toBe(6);
    expect(clampStep(65, 0, 9, 0.5)).toBe(9);
    expect(clampStep(-1, 0, 40)).toBe(0);
    expect(clampStep(1404, 400, 1600, 10)).toBe(1400);
    expect(clampStep(Number.NaN, 0, 40)).toBe(0);
  });
});

describe('IELTS', () => {
  it('rasmiy misollar va yaxlitlash holati', () => {
    expect(ieltsCalc([6.5, 6.5, 5, 7])).toEqual({ mean: 6.25, overall: 6.5, rounding: 'q25' });
    expect(ieltsCalc([4, 3.5, 4, 4])).toEqual({ mean: 3.875, overall: 4, rounding: 'up' });
    expect(ieltsCalc([6.5, 6.5, 5.5, 6])).toEqual({ mean: 6.125, overall: 6, rounding: 'down' });
    expect(ieltsCalc([7, 6.5, 6, 6]).overall).toBe(6.5);
    expect(ieltsCalc([7, 7, 7, 6]).rounding).toBe('q75');
    expect(ieltsCalc([7, 7, 7, 6]).overall).toBe(7);
    expect(ieltsCalc([6.5, 6.5, 6.5, 6.5]).rounding).toBe('exact');
    expect(roundingCase(6.375, 6.5)).toBe('up');
  });
  it('format: band bitta kasr, o\'rtacha ortiqcha nolsiz', () => {
    expect(fmtBand(6)).toBe('6.0');
    expect(fmtMean(6.375)).toBe('6.375');
    expect(fmtMean(6.25)).toBe('6.25');
    expect(fmtMean(6.5)).toBe('6.5');
    expect(fmtMean(6)).toBe('6.0');
  });
  it('to\'g\'ri javoblar → band va teskarisi rasmiy ankerlarga mos', () => {
    expect(ieltsRawBand('listening', 30, 'academic')).toBe(7);
    expect(ieltsRawBand('reading', 35, 'general')).toBe(7);
    expect(ieltsRawBand('reading', 34, 'general')).toBe(6.5);
    expect([5, 6, 7, 8].map((b) => ieltsRawForBand('listening', b, 'academic'))).toEqual([16, 23, 30, 35]);
    expect([5, 6, 7, 8].map((b) => ieltsRawForBand('reading', b, 'academic'))).toEqual([15, 23, 30, 35]);
    expect([4, 5, 6, 7].map((b) => ieltsRawForBand('reading', b, 'general'))).toEqual([15, 23, 30, 35]);
    // boshlang'ich holat: band 6.5 ↔ Listening 26, Academic Reading 27
    expect(ieltsRawForBand('listening', 6.5, 'academic')).toBe(26);
    expect(ieltsRawForBand('reading', 6.5, 'academic')).toBe(27);
  });
});

describe('Digital SAT (taxminiy)', () => {
  it('2-modul yo\'li SAT_ROUTING_DEFAULT bo\'yicha (RW 18, Math 15)', () => {
    expect(satSection('rw', 18, 0).route).toBe('hard');
    expect(satSection('rw', 17, 27).route).toBe('easy');
    expect(satSection('math', 15, 0).route).toBe('hard');
    expect(satSection('math', 14, 22).route).toBe('easy');
  });
  it('chegaralar: 0 → 200, hammasi to\'g\'ri → 800, oson yo\'l shifti 600', () => {
    expect(satSection('rw', 0, 0).score).toBe(200);
    expect(satSection('rw', 27, 27).score).toBe(800);
    expect(satSection('math', 22, 22).score).toBe(800);
    expect(satSection('rw', 17, 27).score).toBeLessThanOrEqual(600);
    expect(satSectionScore('math', 44, 'easy')).toBe(600);
    expect(satSection('rw', 40, 40).raw).toBe(54);
  });
  it('ball 10 qadamli, monoton, umumiy = yig\'indi', () => {
    let prev = 0;
    for (let r = 0; r <= 54; r++) {
      const v = satSectionScore('rw', r, 'hard');
      expect(v % 10).toBe(0);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    const c = satCalc(18, 15, 14, 12);
    expect(c.rw.route).toBe('hard');
    expect(c.math.route).toBe('easy');
    expect(c.total).toBe(c.rw.score + c.math.score);
    expect(c.total).toBeGreaterThanOrEqual(400);
    expect(c.total).toBeLessThanOrEqual(1600);
  });
  it('maqsad: teng bo\'lish va kerakli to\'g\'ri javoblar', () => {
    expect(satSplitTarget(1400)).toEqual({ rw: 700, math: 700 });
    expect(satSplitTarget(1410)).toEqual({ rw: 710, math: 700 });
    expect(satSplitTarget(400)).toEqual({ rw: 200, math: 200 });
    expect(satSplitTarget(1600)).toEqual({ rw: 800, math: 800 });
    const n = satNeeded('rw', 700)!;
    expect(n.path).toBe('hard');
    expect(satSectionScore('rw', n.raw, 'hard')).toBeGreaterThanOrEqual(700);
    expect(satSectionScore('rw', n.raw - 1, 'hard')).toBeLessThan(700);
    expect(satNeeded('math', 800)).toEqual({ raw: 44, path: 'hard' });
    expect(satNeeded('rw', 200)).toEqual({ raw: 0, path: 'easy' });
    expect(satNeeded('rw', 810)).toBeNull();
  });
});

describe('CEFR Multilevel', () => {
  it('boshlang\'ich holat 22 / 22 / 50 / 50 → B2', () => {
    const c = cefrCalc(22, 22, 50, 50);
    expect(c.listening).toBe(57);
    expect(c.reading).toBe(57);
    expect(c.overall).toBe(54);
    expect(c.level).toBe('B2');
  });
  it('daraja chegaralari va siqish', () => {
    expect(cefrCalc(35, 35, 75, 75)).toMatchObject({ overall: 75, level: 'C1' });
    expect(cefrCalc(0, 0, 0, 0)).toMatchObject({ overall: 0, level: 'A2' });
    expect(cefrCalc(10, 10, 38, 38)).toMatchObject({ overall: 38, level: 'B1' });
    expect(cefrCalc(28, 28, 65, 65).level).toBe('C1');
    expect(cefrCalc(99, -5, 200, 50)).toMatchObject({ listening: 75, reading: 0, writing: 75, speaking: 50 });
  });
  it('daraja chizig\'idagi joy', () => {
    expect(cefrBarPct(0)).toBe(0);
    expect(cefrBarPct(75)).toBe(100);
    expect(cefrBarPct(38)).toBe(50.7);
    expect(cefrBarPct(90)).toBe(100);
  });
});

describe('build vaqtidagi render (renderToString)', () => {
  const tools = [IeltsBandTool, SatScoreTool, CefrScoreTool];
  it.each(['uz', 'ru'] as const)('%s: uchala vidjet bir xil HTML beradi va izoh bo\'limi bor', (lang) => {
    for (const Tool of tools) {
      const a = renderToString(createElement(Tool, { lang }));
      const b = renderToString(createElement(Tool, { lang }));
      expect(a).toBe(b);
      expect(a).toContain(lang === 'ru' ? 'Как считается' : 'Qanday hisoblanadi');
      expect(a).toContain('<table');
      expect(a).toContain('aria-live="polite"');
    }
  });
  it('boshlang\'ich natijalar HTML ichida', () => {
    expect(renderToString(createElement(IeltsBandTool, { lang: 'uz' }))).toContain('>6.5<');
    expect(renderToString(createElement(CefrScoreTool, { lang: 'ru' }))).toContain('>54<');
    const sat = satCalc(18, 15, 14, 12);
    expect(renderToString(createElement(SatScoreTool, { lang: 'uz' }))).toContain(`>${sat.total}<`);
  });
});
