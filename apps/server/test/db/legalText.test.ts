import { beforeEach, describe, expect, it } from 'vitest';
import { legalDoc } from '../../src/services/legal';
import { loadSettings } from '../../src/services/settings';
import { resetDb, softPaywall } from './helpers';

beforeEach(async () => {
  await resetDb();
  await loadSettings(true);
});

describe('ommaviy oferta matni paywall rejimiga mos', () => {
  it("qattiq paywall: bepul — faqat daraja testi; AI reja va CEFR tilga olinadi", () => {
    const body = legalDoc('offer')!.body;
    expect(body).not.toContain('Tekin rejada');
    expect(body).toContain("Bepul: daraja testi va uning qisqa xulosasi");
    expect(body).toContain('CEFR Multilevel');
    expect(body).toContain('har kecha yangilanadigan');
    expect(body).not.toContain('Milliy sertifikat');
  });

  it("yumshoq rejimda tekin reja haqidagi jumla qoladi", async () => {
    await softPaywall();
    expect(legalDoc('offer')!.body).toContain('Tekin rejada');
  });
});
