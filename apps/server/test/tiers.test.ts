import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/db', () => ({ prisma: { setting: { findMany: async () => [] } } }));

import { buildSubscriptionInfo, hasTier, planPrice, tierOf } from '../src/services/subscription';

const day = 86400_000;
const future = (d: number) => new Date(Date.now() + d * day);
const past = new Date(Date.now() - day);

describe('obuna darajalari: faqat Pro (Plus olib tashlangan)', () => {
  it('daraja muddatlardan hisoblanadi; eski Plus muddati ham Pro', () => {
    expect(tierOf({ premiumUntil: null, proUntil: null })).toBe('free');
    expect(tierOf({ premiumUntil: past, proUntil: past })).toBe('free');
    expect(tierOf({ premiumUntil: future(5), proUntil: null })).toBe('pro');
    expect(tierOf({ premiumUntil: future(5), proUntil: past })).toBe('pro');
    expect(tierOf({ premiumUntil: future(30), proUntil: future(5) })).toBe('pro');
  });

  it('Pro hamma narsani ochadi, bepul — faqat bepulni', () => {
    const pro = { premiumUntil: future(5), proUntil: future(5) };
    expect(hasTier(pro, 'pro')).toBe(true);
    expect(hasTier({ premiumUntil: null }, 'pro')).toBe(false);
    expect(hasTier({ premiumUntil: null }, 'free')).toBe(true);
  });


  it('har bir to‘lov usuli uchun Pro narxi: yillik oylikdan qimmat', () => {
    for (const p of ['stars', 'click', 'payme', 'uzum'] as const) {
      expect(planPrice(p, 'pro', 'yearly')).toBeGreaterThan(planPrice(p, 'pro', 'monthly'));
      expect(planPrice(p, 'pro', 'monthly')).toBeGreaterThan(0);
    }
  });

  it('obuna ma‘lumoti: tugash vaqti — ikki ustundan kechrog‘i', () => {
    const info = buildSubscriptionInfo({ premiumUntil: future(40), proUntil: future(10) }, []);
    expect(info).toMatchObject({ tier: 'pro', isPremium: true });
    expect(info.proExpiresAt).toBe(info.expiresAt);
    expect(buildSubscriptionInfo({ premiumUntil: past, proUntil: past }, [])).toMatchObject({ tier: 'free', proExpiresAt: null, expiresAt: null });
  });

});
