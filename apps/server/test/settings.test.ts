import { describe, expect, it, vi } from 'vitest';
import { SETTINGS, SETTING_BY_KEY } from '@marra/shared';

const saved = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../src/db', () => ({
  prisma: {
    setting: {
      findMany: async () => [...saved].map(([key, value]) => ({ key, value })),
      upsert: async ({ where, create }: { where: { key: string }; create: { value: unknown } }) => saved.set(where.key, create.value),
      deleteMany: async ({ where }: { where: { key: string } }) => saved.delete(where.key),
    },
  },
}));

import { settingJson, updateSettings } from '../src/services/settings';

describe('Sozlamalar ro\'yxati', () => {
  it('to\'lov kalitlari sir sifatida, standartlar spetsifikatsiyadagidek', () => {
    expect(SETTING_BY_KEY['pay.payme.key'].type).toBe('secret');
    expect(SETTING_BY_KEY['ai.anthropicKey'].type).toBe('secret');
    expect(SETTING_BY_KEY['welcome.days'].default).toBe(2);
    // 2026-12-06 mahsulot qoidalari: mocklar faqat Pro, tekin — kuniga 3 ta mashq, sovg'a Pro o'chiq
    expect(SETTING_BY_KEY['free.mocksPerMonth'].default).toBe(0);
    // 2026-12-07: qattiq paywall — tekin mashq yo'q; AI murabbiy yoqilgan
    expect(SETTING_BY_KEY['free.practicePerDay'].default).toBe(0);
    expect(SETTING_BY_KEY['paywall.hard'].default).toBe(true);
    expect(SETTING_BY_KEY['coach.ai'].default).toBe(true);
    expect(SETTING_BY_KEY['welcome.enabled'].default).toBe(false);
    expect(SETTING_BY_KEY['free.planDays'].default).toBe(7);
    expect(SETTING_BY_KEY['ai.dailyLimit'].default).toBe(5);
    expect(SETTING_BY_KEY['ai.monthlyBudgetUsd'].default).toBe(30);
    expect(SETTING_BY_KEY['bot.requirePhone'].default).toBe(false);
  });
  it('o\'yin davridan qolgan sozlamalar yo\'q', () => {
    expect(SETTINGS.every((s) => !/^(economy|game|zakovat|shop|access|gate)\./.test(s.key))).toBe(true);
  });
  it('Davra to\'lov kalitlari nomlari o\'zgarmagan (ko\'chirish skripti shularni oladi)', () => {
    for (const k of ['pay.payme.enabled', 'pay.payme.merchantId', 'pay.payme.key', 'pay.payme.test', 'pay.payme.testers', 'pay.payme.mxik', 'pay.payme.packageCode', 'pay.payme.vat', 'pay.payme.proMonthly', 'pay.payme.proYearly', 'pay.stars.proMonthly', 'pay.click.secretKey', 'pay.uzum.password']) {
      expect(SETTING_BY_KEY[k], k).toBeDefined();
    }
  });
});

describe('JSON va soat sozlamalari tekshiruvi', () => {
  it("Milliy darajalari — noto'g'ri JSON rad etiladi, to'g'risi saqlanadi", async () => {
    await expect(updateSettings({ 'milliy.grades': 'buzuq' })).rejects.toThrow(/JSON/);
    await expect(updateSettings({ 'milliy.grades': '[{"grade":"A+"}]' })).rejects.toThrow(/JSON/);
    await updateSettings({ 'milliy.grades': '[{"grade":"A+","min":71}]' });
    expect(settingJson<{ grade: string; min: number }[]>('milliy.grades')[0].min).toBe(71);
  });
  it('eslatma soati HH:MM bo\'lishi shart', async () => {
    await expect(updateSettings({ 'bot.reminderDefault': '25:00' })).rejects.toThrow(/HH:MM/);
    await updateSettings({ 'bot.reminderDefault': '07:30' });
  });
});
