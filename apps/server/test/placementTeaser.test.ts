import { describe, expect, it } from 'vitest';
import { placementTeaser } from '../src/services/attempts';

const score = (total: number | null, extra: Record<string, unknown> = {}) => ({ total, display: '', estimated: true, sections: [], ...extra });
const topic = (title: string, correct: number, total: number) => ({ topicId: title, title, correct, total });

describe("bepul daraja testi xulosasi (qulf natija)", () => {
  it('IELTS: ±0.5 band, 0–9 chegarasida', () => {
    expect(placementTeaser('ielts', score(6), []).range).toBe('Band 5.5–6.5');
    expect(placementTeaser('ielts', score(6.25), []).range).toBe('Band 6.0–7.0');
    expect(placementTeaser('ielts', score(9), []).range).toBe('Band 8.5–9.0');
    expect(placementTeaser('ielts', score(0), []).range).toBe('Band 0.0–0.5');
  });

  it('SAT: 50 ga yaxlitlab ±50, 400–1600 ichida', () => {
    expect(placementTeaser('sat', score(1210), []).range).toBe('1150–1250');
    expect(placementTeaser('sat', score(400), []).range).toBe('400–500');
    expect(placementTeaser('sat', score(1600), []).range).toBe('1500–1600');
  });

  it('CEFR: daraja yozuvi; daraja yo\'q — oraliq yo\'q', () => {
    expect(placementTeaser('cefr', score(55, { level: 'B2', levelLabel: 'B2' }), []).range).toBe('taxminan B2');
    expect(placementTeaser('cefr', score(20, { level: null }), []).range).toBeNull();
  });

  it("ball yo'q — oraliq null", () => {
    expect(placementTeaser('ielts', score(null), []).range).toBeNull();
  });

  it("eng zaif mavzu: kamida 2 savolli mavzular ichida eng past ulush; hammasi to'g'ri — null", () => {
    const topics = [topic('Algebra', 3, 4), topic('Geometriya', 1, 4), topic('Bitta savol', 0, 1)];
    expect(placementTeaser('sat', score(1100), topics).weakTopic).toBe('Geometriya');
    expect(placementTeaser('sat', score(1100), [topic('Algebra', 4, 4)]).weakTopic).toBeNull();
  });
});
