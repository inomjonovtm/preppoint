import { describe, expect, it } from 'vitest';
import { BOOST_CAP, missedStreak, nextLoadBoost, paceStatus, planDonePct, type PaceItem } from '../src/pace';

// 2026-12-07 — dushanba
const today = '2026-12-07';
const it_ = (date: string, status: PaceItem['status']): PaceItem => ({ date, status });
const ALL = [1, 2, 3, 4, 5, 6, 7];

describe('reja bajarilishi %', () => {
  it("bajarilgan / (bajarilgan + o'tkazilgan), `from` dan bugungacha (bugun va keyingi kunlar kirmaydi)", () => {
    const items = [it_('2026-12-01', 'missed'), it_('2026-12-03', 'done'), it_('2026-12-04', 'done'), it_('2026-12-05', 'missed'), it_('2026-12-06', 'done'), it_(today, 'done'), it_('2026-12-08', 'todo')];
    expect(planDonePct(items, '2026-12-03', today)).toBe(75);
    expect(planDonePct(items, null, today)).toBe(60);
  });
  it("element yo'q — 100", () => expect(planDonePct([], '2026-12-01', today)).toBe(100));
});

describe("ketma-ket o'tkazilgan o'qish kunlari", () => {
  it("kechadan orqaga; bajarilgan kun to'xtatadi", () => {
    const items = [it_('2026-12-03', 'done'), it_('2026-12-04', 'missed'), it_('2026-12-05', 'missed'), it_('2026-12-06', 'missed')];
    expect(missedStreak(items, ALL, today, '2026-12-01')).toBe(3);
  });
  it('bugun biror vazifa bajarilgan bo\'lsa — 0', () => {
    expect(missedStreak([it_('2026-12-05', 'missed'), it_('2026-12-06', 'missed'), it_(today, 'done')], ALL, today, '2026-12-01')).toBe(0);
  });
  it("dam olish kunlari sanalmaydi va zanjirni uzmaydi", () => {
    // shanba (6) va yakshanba (7) — dam; juma (12-04) o'tkazilgan, payshanba bajarilgan
    const items = [it_('2026-12-03', 'done'), it_('2026-12-04', 'missed')];
    expect(missedStreak(items, [1, 2, 3, 4, 5], today, '2026-12-01')).toBe(1);
  });
  it("vazifasi yo'q (hammasi surilgan) o'qish kuni — o'tkazilgan", () => {
    const items = [it_('2026-12-04', 'done'), it_('2026-12-06', 'missed')];
    expect(missedStreak(items, ALL, today, '2026-12-01')).toBe(2);
  });
  it('`from` dan oldingi kunlar sanalmaydi; from yo\'q — 0', () => {
    expect(missedStreak([], ALL, today, '2026-12-05')).toBe(2);
    expect(missedStreak([], ALL, today, null)).toBe(0);
  });
});

describe("sur'at", () => {
  const base = { donePct: 90, streak: 0, predicted: 1350 as number | null, target: 1400, scaleSpan: 1200 };
  it('rejada', () => expect(paceStatus(base)).toBe('on_track'));
  it('oldinda — bashorat maqsaddan yuqori', () => expect(paceStatus({ ...base, predicted: 1420 })).toBe('ahead'));
  it("orqada: bajarilish < 70, 2 kun o'tkazilgan yoki bashorat shkalaning 10% idan ko'p past", () => {
    expect(paceStatus({ ...base, donePct: 69 })).toBe('behind');
    expect(paceStatus({ ...base, streak: 2, predicted: 1420 })).toBe('behind');
    expect(paceStatus({ ...base, predicted: 1279 })).toBe('behind');
    expect(paceStatus({ ...base, predicted: 1281 })).toBe('on_track');
  });
  it("bashorat yo'q — faqat bajarilish va zanjir", () => expect(paceStatus({ ...base, predicted: null })).toBe('on_track'));
});

describe('yuklama oshishi', () => {
  it("3 kun o'tkazilsa oshadi, 1.5 dan oshmaydi", () => {
    expect(nextLoadBoost({ current: 1, streak: 3, missedMinutes: 120, remainingMinutes: 1200, onTrackDays: 0 })).toBeCloseTo(1.1, 5);
    expect(nextLoadBoost({ current: 1.2, streak: 3, missedMinutes: 2000, remainingMinutes: 100, onTrackDays: 0 })).toBe(BOOST_CAP);
  });
  it('kamaymaydi (3 kunda) va 2 kunda o\'zgarmaydi', () => {
    expect(nextLoadBoost({ current: 1.3, streak: 3, missedMinutes: 10, remainingMinutes: 1000, onTrackDays: 0 })).toBe(1.3);
    expect(nextLoadBoost({ current: 1.3, streak: 2, missedMinutes: 500, remainingMinutes: 1000, onTrackDays: 0 })).toBe(1.3);
  });
  it("7 kun rejada — 0.1 ga kamayadi, 1 dan pastga tushmaydi", () => {
    expect(nextLoadBoost({ current: 1.3, streak: 0, missedMinutes: 0, remainingMinutes: 1000, onTrackDays: 7 })).toBeCloseTo(1.2, 5);
    expect(nextLoadBoost({ current: 1.05, streak: 0, missedMinutes: 0, remainingMinutes: 1000, onTrackDays: 14 })).toBe(1);
    // 8, 9 … 13-kunlar — o'zgarmaydi (har kecha kamaymaydi)
    expect(nextLoadBoost({ current: 1.2, streak: 0, missedMinutes: 0, remainingMinutes: 1000, onTrackDays: 9 })).toBe(1.2);
  });
  it("qolgan daqiqa 0 — cap", () => expect(nextLoadBoost({ current: 1, streak: 4, missedMinutes: 60, remainingMinutes: 0, onTrackDays: 0 })).toBe(BOOST_CAP));
});
