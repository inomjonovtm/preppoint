import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { legalDoc } from '../../src/services/legal';
import { loadSettings } from '../../src/services/settings';
import { api, resetDb } from './helpers';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});
const set = async (value: string) => {
  await prisma.setting.upsert({ where: { key: 'analytics.yandexMetrica' }, create: { key: 'analytics.yandexMetrica', value }, update: { value } });
  await loadSettings(true);
};

describe('analitika (Yandex Metrica) — admin sozlamasi bilan', () => {
  it("standart: o'chiq, maxfiylik siyosatida tilga olinmaydi", async () => {
    const r = await api(app, 'GET', '/api/config', {});
    expect(r.body.analytics).toEqual({ yandexMetrica: null });
    expect(legalDoc('privacy')!.body).not.toContain('Yandex Metrica');
  });

  it("ID kiritilsa — config'da raqam, maxfiylik siyosatida izoh", async () => {
    await set(' 98765432 ');
    expect((await api(app, 'GET', '/api/config', {})).body.analytics).toEqual({ yandexMetrica: 98765432 });
    expect(legalDoc('privacy')!.body).toContain('Yandex Metrica');
  });

  it("raqam bo'lmagan qiymat — o'chiq (sahifaga begona matn chiqmaydi)", async () => {
    await set('12345"><script>');
    expect((await api(app, 'GET', '/api/config', {})).body.analytics).toEqual({ yandexMetrica: null });
  });
});
