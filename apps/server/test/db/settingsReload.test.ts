import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../src/db';
import { loadSettings, settings } from '../../src/services/settings';
import { resetDb } from './helpers';

beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});
afterEach(() => vi.restoreAllMocks());

describe('sozlamalar keshi', () => {
  it("majburiy qayta yuklash davom etayotgan eski yuklashni emas, yangi qiymatni o'qiydi", async () => {
    expect(settings.bool('paywall.hard')).toBe(true);
    // birinchi yuklash yangi qiymat yozilishidan oldin o'qigan (eski holat), lekin hali tugamagan
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    // Prisma delegati proxy — asl funksiya oldindan olinadi (spyOn uni o'zi saqlamaydi)
    const real = prisma.setting.findMany.bind(prisma.setting);
    let calls = 0;
    vi.spyOn(prisma.setting, 'findMany').mockImplementation(((...args: Parameters<typeof real>) =>
      calls++ === 0 ? gate.then(() => []) : real(...args)) as never);
    const stale = loadSettings(true);
    await prisma.setting.upsert({ where: { key: 'paywall.hard' }, create: { key: 'paywall.hard', value: false }, update: { value: false } });
    const fresh = loadSettings(true);
    release();
    await Promise.all([stale, fresh]);
    expect(settings.bool('paywall.hard')).toBe(false);
  });
});
