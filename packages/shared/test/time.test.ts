import { describe, expect, it } from 'vitest';
import { addDaysStr, diffDays, isoWeekday, tashkentToday } from '../src/time';

describe('Toshkent vaqti', () => {
  it('UTC 18:59 hali o\'sha kun, 19:00 dan Toshkentda ertangi kun', () => {
    expect(tashkentToday(new Date('2026-12-05T18:59:00Z'))).toBe('2026-12-05');
    expect(tashkentToday(new Date('2026-12-05T19:00:00Z'))).toBe('2026-12-06');
  });
  it('sanaga kun qo\'shish yil chegarasidan o\'tadi', () => {
    expect(addDaysStr('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysStr('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('kunlar farqi (b − a)', () => {
    expect(diffDays('2026-12-05', '2027-01-23')).toBe(49);
    expect(diffDays('2027-01-23', '2026-12-05')).toBe(-49);
  });
  it('ISO hafta kuni: 1 = dushanba, 7 = yakshanba', () => {
    expect(isoWeekday('2026-12-07')).toBe(1);
    expect(isoWeekday('2026-12-06')).toBe(7);
  });
});
