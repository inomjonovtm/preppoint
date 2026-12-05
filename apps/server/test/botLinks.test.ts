import { afterEach, describe, expect, it, vi } from 'vitest';

/** appLink: Mini App qisqa nomi bo'lsa — startapp, bo'lmasa — bot /start havolasi; siteUrl: faqat HTTPS. */

const h = vi.hoisted(() => ({ username: 'marrauzbot', short: 'app' }));
vi.mock('../src/services/settings', () => ({
  botUsername: () => h.username,
  miniAppShortName: () => h.short,
}));

import { appLink, siteUrl } from '../src/bot/common';

afterEach(() => {
  h.username = 'marrauzbot';
  h.short = 'app';
  vi.unstubAllEnvs();
});

describe('appLink', () => {
  it("qisqa nom bor — t.me/<bot>/<nom>?startapp=", () => {
    expect(appLink()).toBe('https://t.me/marrauzbot/app');
    expect(appLink('result_abc')).toBe('https://t.me/marrauzbot/app?startapp=result_abc');
  });

  it("qisqa nom bo'sh — t.me/<bot>?start= (bot parametrni o'zi ochadi)", () => {
    h.short = '';
    expect(appLink()).toBe('https://t.me/marrauzbot');
    expect(appLink('result_abc')).toBe('https://t.me/marrauzbot?start=result_abc');
  });

  it("noto'g'ri parametr tashlab yuboriladi", () => {
    expect(appLink('a b&c')).toBe('https://t.me/marrauzbot/app');
  });
});

describe('siteUrl', () => {
  it('HTTPS bo\'lmagan PUBLIC_URL va DOMAIN yo\'q — null; DOMAIN bo\'lsa — https://DOMAIN', () => {
    // testda PUBLIC_URL — standart http://localhost:5173
    vi.stubEnv('DOMAIN', '');
    expect(siteUrl()).toBeNull();
    vi.stubEnv('DOMAIN', 'marra.uz');
    expect(siteUrl()).toBe('https://marra.uz');
  });
});
