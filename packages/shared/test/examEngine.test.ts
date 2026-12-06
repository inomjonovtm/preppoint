import { describe, expect, it } from 'vitest';
import {
  CEFR_WRITING_TABLE,
  EXAMS,
  EXAM_CODES,
  IELTS_READING_ACADEMIC_TABLE,
  IELTS_READING_GT_TABLE,
  SAT_ROUTING_DEFAULT,
  cefrLevel,
  cefrLevelLabel,
  cefrLevelTarget,
  cefrListeningReadingScore,
  cefrOverall,
  cefrSpeakingScore,
  cefrWritingScore,
  formatScore,
  ieltsBandFromRaw,
  isExamCode,
  milliyEstimate,
  satPathTable,
  satRoute,
  scaleScore,
  speakingOptionsProblem,
  validTarget,
  writingOptionsProblem,
} from '../src/exam';

describe('CEFR imtihon kodi', () => {
  it("'cefr' ro'yxatda, shkala 0–75, butun son", () => {
    expect(EXAM_CODES).toContain('cefr');
    expect(isExamCode('cefr')).toBe(true);
    expect(isExamCode('toefl')).toBe(false);
    const e = EXAMS.find((x) => x.code === 'cefr')!;
    expect(e).toMatchObject({ title: 'CEFR Multilevel', short: 'CEFR', scale: { min: 0, max: 75, step: 1 } });
    expect(validTarget('cefr', 65)).toBe(true);
    expect(validTarget('cefr', 64.5)).toBe(false);
    expect(validTarget('cefr', 76)).toBe(false);
    expect(formatScore('cefr', 57.6)).toBe('58');
  });
  it("Milliy sertifikat olib tashlangan (2026-12-06): faol imtihonlar ro'yxatida yo'q", () => {
    expect(EXAM_CODES).toEqual(['sat', 'ielts', 'cefr']);
    expect(EXAMS.find((x) => x.code === 'milliy')).toBeUndefined();
    expect(isExamCode('milliy')).toBe(false);
    expect(validTarget('milliy', 70)).toBe(false);
  });
});

describe('CEFR daraja', () => {
  it('chegaralar: 37, 38, 50, 51, 64, 65, 75', () => {
    expect(cefrLevel(37)).toBe('A2');
    expect(cefrLevel(38)).toBe('B1');
    expect(cefrLevel(50)).toBe('B1');
    expect(cefrLevel(51)).toBe('B2');
    expect(cefrLevel(64)).toBe('B2');
    expect(cefrLevel(65)).toBe('C1');
    expect(cefrLevel(75)).toBe('C1');
    expect(cefrLevel(0)).toBe('A2');
    expect(cefrLevelLabel('A2')).toBe('B1 dan past');
    expect(cefrLevelLabel('B2')).toBe('B2');
    expect(cefrLevelTarget('B2')).toBe(51);
  });
});

describe('CEFR Listening / Reading: xom 0–35 → 0–75 (bandlar ichida chiziqli)', () => {
  it('band chetlari rasmiy taxminiy ankerlarga tushadi', () => {
    expect(cefrListeningReadingScore(0)).toBe(0);
    expect(cefrListeningReadingScore(9)).toBe(37);
    expect(cefrListeningReadingScore(10)).toBe(38);
    expect(cefrListeningReadingScore(17)).toBe(50);
    expect(cefrListeningReadingScore(18)).toBe(51);
    expect(cefrListeningReadingScore(27)).toBe(64);
    expect(cefrListeningReadingScore(28)).toBe(65);
    expect(cefrListeningReadingScore(35)).toBe(75);
  });
  it('monoton va chegaralangan; boshqa maksimumda proporsional', () => {
    let prev = -1;
    for (let r = 0; r <= 35; r++) {
      const v = cefrListeningReadingScore(r);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(cefrListeningReadingScore(40)).toBe(75);
    expect(cefrListeningReadingScore(-3)).toBe(0);
    expect(cefrListeningReadingScore(7, 7)).toBe(75);
  });
});

describe('CEFR Writing: rasmiy jadval (xom 0–16)', () => {
  it('jadval qiymatlari', () => {
    expect(cefrWritingScore(16)).toBe(75);
    expect(cefrWritingScore(15.5)).toBe(72);
    expect(cefrWritingScore(14)).toBe(65);
    expect(cefrWritingScore(9.5)).toBe(51);
    expect(cefrWritingScore(9)).toBe(50);
    expect(cefrWritingScore(5.5)).toBe(38);
    expect(cefrWritingScore(5)).toBe(37);
    expect(cefrWritingScore(0.5)).toBe(10);
    expect(cefrWritingScore(0)).toBe(0);
    expect(CEFR_WRITING_TABLE).toHaveLength(33);
  });
  it("0.5 qadamga pastga yaxlitlanadi, 0–16 bilan chegaralanadi", () => {
    expect(cefrWritingScore(13.9)).toBe(64);
    expect(cefrWritingScore(20)).toBe(75);
    expect(cefrWritingScore(-1)).toBe(0);
  });
});

describe('CEFR Speaking: xom 0–21 → 0–75 (ilova xaritasi)', () => {
  it('21 → 75 va daraja chegaralari 38 / 51 / 65 ga tushadi', () => {
    expect(cefrSpeakingScore(21)).toBe(75);
    expect(cefrSpeakingScore(0)).toBe(0);
    expect(cefrSpeakingScore(9)).toBe(38);
    expect(cefrLevel(cefrSpeakingScore(8))).toBe('A2');
    expect(cefrSpeakingScore(14)).toBe(51);
    expect(cefrLevel(cefrSpeakingScore(13))).toBe('B1');
    expect(cefrSpeakingScore(19)).toBe(65);
    expect(cefrLevel(cefrSpeakingScore(18))).toBe('B2');
  });
  it('qat\'iy monoton', () => {
    for (let r = 1; r <= 21; r++) expect(cefrSpeakingScore(r)).toBeGreaterThan(cefrSpeakingScore(r - 1));
  });
});

describe('CEFR umumiy ball', () => {
  it("to'rt ko'nikma o'rtachasi, butun songa yaxlitlanadi", () => {
    expect(cefrOverall([60, 55, 51, 50])).toBe(54);
    expect(cefrOverall([65, 65, 65, 64])).toBe(65);
  });
  it("yo'q ko'nikmalar hisobga olinmaydi; hech biri yo'q — null", () => {
    expect(cefrOverall([60, null, 50, null])).toBe(55);
    expect(cefrOverall([null, null])).toBeNull();
  });
});

describe('IELTS Reading jadvallari: Academic va General Training', () => {
  it('rasmiy ankerlar', () => {
    expect(ieltsBandFromRaw('reading', 30, 'academic')).toBe(7);
    expect(ieltsBandFromRaw('reading', 23, 'academic')).toBe(6);
    expect(ieltsBandFromRaw('reading', 15, 'academic')).toBe(5);
    expect(ieltsBandFromRaw('reading', 35, 'academic')).toBe(8);
    expect(ieltsBandFromRaw('reading', 35, 'general')).toBe(7);
    expect(ieltsBandFromRaw('reading', 30, 'general')).toBe(6);
    expect(ieltsBandFromRaw('reading', 23, 'general')).toBe(5);
    expect(ieltsBandFromRaw('reading', 15, 'general')).toBe(4);
  });
  it('GT: 32–34 = 6.5, 35 = 7 (2025 yangilanishi)', () => {
    expect(ieltsBandFromRaw('reading', 32, 'general')).toBe(6.5);
    expect(ieltsBandFromRaw('reading', 34, 'general')).toBe(6.5);
    expect(ieltsBandFromRaw('reading', 36, 'general')).toBe(7.5);
    expect(ieltsBandFromRaw('reading', 34, 'academic')).toBe(7.5);
  });
  it('Listening: 30 → 7, 16 → 5; turi ahamiyatsiz', () => {
    expect(ieltsBandFromRaw('listening', 30, 'general')).toBe(7);
    expect(ieltsBandFromRaw('listening', 16, null)).toBe(5);
    expect(ieltsBandFromRaw('listening', 40, null)).toBe(9);
  });
  it('jadvallar monoton', () => {
    for (const t of [IELTS_READING_ACADEMIC_TABLE, IELTS_READING_GT_TABLE]) {
      for (let r = 1; r <= 40; r++) expect(scaleScore(t, r)).toBeGreaterThanOrEqual(scaleScore(t, r - 1));
    }
  });
});

describe('SAT marshrutlash va yo\'l jadvallari', () => {
  it('chegara: Math ≥ 15, RW ≥ 18 — qiyin modul', () => {
    expect(SAT_ROUTING_DEFAULT).toEqual({ math: 15, rw: 18 });
    expect(satRoute(14, 15)).toBe('easy');
    expect(satRoute(15, 15)).toBe('hard');
    expect(satRoute(16, 15)).toBe('hard');
    expect(satRoute(17, 18)).toBe('easy');
    expect(satRoute(18, 18)).toBe('hard');
  });
  it("qiyin yo'lning shifti 800, oson yo'lniki pastroq; bir xil xom ballda qiyin yo'l yuqori", () => {
    const hard = satPathTable(40, 'hard');
    const easy = satPathTable(40, 'easy');
    expect(scaleScore(hard, 40)).toBe(800);
    expect(scaleScore(easy, 40)).toBeLessThan(800);
    expect(scaleScore(easy, 40)).toBeGreaterThanOrEqual(550);
    for (let r = 1; r <= 40; r++) expect(scaleScore(hard, r)).toBeGreaterThanOrEqual(scaleScore(easy, r));
    expect(scaleScore(hard, 0)).toBe(200);
    for (const row of hard) expect(row.scaled % 10).toBe(0);
  });
});

describe('Milliy taxminiy ball', () => {
  it("vaznli foiz → 0–75, 0.1 aniqlikda", () => {
    expect(milliyEstimate(45, 45)).toBe(75);
    expect(milliyEstimate(0, 45)).toBe(0);
    expect(milliyEstimate(30, 45)).toBe(50);
    expect(milliyEstimate(1, 3)).toBe(25);
    expect(milliyEstimate(0, 0)).toBe(0);
  });
});

describe('Speaking / Writing variantlari', () => {
  it('speaking: part, prepSec, speakSec majburiy; rasm, jadval, cue ixtiyoriy', () => {
    expect(speakingOptionsProblem({ part: '1.1', prepSec: 0, speakSec: 30 })).toBeNull();
    expect(speakingOptionsProblem({ part: '3', prepSec: 60, speakSec: 120, table: { for: ['a', 'b', 'c'], against: ['d', 'e', 'f'] } })).toBeNull();
    expect(speakingOptionsProblem({ part: '1.2', prepSec: 0, speakSec: 45, images: ['m1', 'm2'] })).toBeNull();
    expect(speakingOptionsProblem({ part: '2', prepSec: 60, speakSec: 120, cue: ['Why?', 'When?', 'How?'] })).toBeNull();
    expect(speakingOptionsProblem({ part: '', prepSec: 0, speakSec: 30 })).not.toBeNull();
    expect(speakingOptionsProblem({ part: '1', prepSec: -1, speakSec: 30 })).not.toBeNull();
    expect(speakingOptionsProblem({ part: '1', prepSec: 0, speakSec: 0 })).not.toBeNull();
    expect(speakingOptionsProblem({ part: '1', prepSec: 0, speakSec: 30, images: [1] })).not.toBeNull();
    expect(speakingOptionsProblem({ part: '3', prepSec: 60, speakSec: 120, table: { for: ['a'] } })).not.toBeNull();
    expect(speakingOptionsProblem('x')).not.toBeNull();
  });
  it('writing: task 1 | 1.1 | 1.2 | 2 (eski 1 / 2 son ham), so\'z chegaralari ixtiyoriy', () => {
    expect(writingOptionsProblem({ task: '1.1', minWords: 50 })).toBeNull();
    expect(writingOptionsProblem({ task: '1.2', minWords: 120, maxWords: 150 })).toBeNull();
    expect(writingOptionsProblem({ task: 2 })).toBeNull();
    expect(writingOptionsProblem({ task: '3' })).not.toBeNull();
    expect(writingOptionsProblem({ task: '2', minWords: 200, maxWords: 180 })).not.toBeNull();
    expect(writingOptionsProblem({})).not.toBeNull();
  });
});
