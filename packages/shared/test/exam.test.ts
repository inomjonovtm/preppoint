import { describe, expect, it } from 'vitest';
import { DEFAULT_MILLIY_GRADES, MILLIY_SUBJECTS, gradeAnswer, ieltsOverall, milliyGrade, satTotal, scaleScore } from '../src/exam';

describe('gradeAnswer', () => {
  it('bitta javob va True/False/Not Given — aynan teng', () => {
    expect(gradeAnswer('single', 'b', 'b')).toBe(true);
    expect(gradeAnswer('single', 'b', 'c')).toBe(false);
    expect(gradeAnswer('tfng', 'not_given', 'not_given')).toBe(true);
    expect(gradeAnswer('single', 'b', undefined)).toBe(false);
  });
  it("qisqa javob: son sifatida (o'nli, kasr) va matn sifatida (katta-kichik harf, bo'shliqlar)", () => {
    expect(gradeAnswer('short', '1/2', '.5')).toBe(true);
    expect(gradeAnswer('short', '0.5', '1/2')).toBe(true);
    expect(gradeAnswer('short', '12', '12.0')).toBe(true);
    expect(gradeAnswer('short', ['color', 'colour'], ' Colour ')).toBe(true);
    expect(gradeAnswer('short', 'new  york', 'New York')).toBe(true);
    expect(gradeAnswer('short', '3', '4')).toBe(false);
    expect(gradeAnswer('short', '1/0', '1/0')).toBe(true);
    expect(gradeAnswer('short', '5', '')).toBe(false);
  });
  it("ko'p javob: tartib muhim emas, to'liq mos kelishi shart", () => {
    expect(gradeAnswer('multi', ['a', 'c'], ['c', 'a'])).toBe(true);
    expect(gradeAnswer('multi', ['a', 'c'], ['a'])).toBe(false);
    expect(gradeAnswer('multi', ['a', 'c'], ['a', 'c', 'd'])).toBe(false);
  });
  it('moslashtirish: har bir juft teng', () => {
    expect(gradeAnswer('matching', { '1': 'B', '2': 'A' }, { '2': 'A', '1': 'B' })).toBe(true);
    expect(gradeAnswer('matching', { '1': 'B', '2': 'A' }, { '1': 'B' })).toBe(false);
  });
  it('Writing va Speaking avtomatik tekshirilmaydi', () => {
    expect(gradeAnswer('writing', null, 'matn')).toBe(false);
    expect(gradeAnswer('speaking', null, 'm1')).toBe(false);
  });
});

describe('ball shkalalari', () => {
  it("xom ball jadvali: eng yaqin pastki qator", () => {
    const t = [
      { raw: 0, scaled: 200 },
      { raw: 10, scaled: 400 },
      { raw: 20, scaled: 600 },
    ];
    expect(scaleScore(t, 7)).toBe(200);
    expect(scaleScore(t, 10)).toBe(400);
    expect(scaleScore(t, 25)).toBe(600);
    expect(scaleScore([], 5)).toBe(0);
  });
  it('IELTS umumiy band: rasmiy yaxlitlash (.25 → .5, .75 → keyingi butun)', () => {
    expect(ieltsOverall([6.5, 6.5, 5, 7])).toBe(6.5);
    expect(ieltsOverall([4, 3.5, 4, 4])).toBe(4);
    expect(ieltsOverall([6, 6, 6, 6.5])).toBe(6);
    expect(ieltsOverall([7, 7, 7.5, 7.5])).toBe(7.5);
    expect(ieltsOverall([])).toBe(0);
  });
  it('SAT: ikki bo\'lim yig\'indisi 400–1600', () => {
    expect(satTotal(650, 700)).toBe(1350);
    expect(satTotal(100, 900)).toBe(1000);
  });
  it('Milliy sertifikat darajasi', () => {
    expect(milliyGrade(70, DEFAULT_MILLIY_GRADES)).toBe('A+');
    expect(milliyGrade(64.9, DEFAULT_MILLIY_GRADES)).toBe('B+');
    expect(milliyGrade(46, DEFAULT_MILLIY_GRADES)).toBe('C');
    expect(milliyGrade(45.9, DEFAULT_MILLIY_GRADES)).toBeNull();
  });
  it("Milliy sertifikat fanlari — 10 ta", () => {
    expect(MILLIY_SUBJECTS).toHaveLength(10);
    expect(MILLIY_SUBJECTS[0]).toEqual({ slug: 'matematika', title: 'Matematika' });
  });
});
