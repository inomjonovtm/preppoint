import { describe, expect, it } from 'vitest';
import { GUIDES, getGuide } from '../src/content/guides';

describe("qo'llanmalar kontenti", () => {
  it("slug noyob, formati to'g'ri; related va alt mavjud maqolaga", () => {
    const seen = new Set<string>();
    for (const g of GUIDES) {
      const key = `${g.lang}/${g.slug}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      expect(g.slug, key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(g.updated, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const r of g.related) expect(getGuide(g.lang, r), `${key} related ${r}`).toBeDefined();
      if (g.alt) {
        const other = getGuide(g.lang === 'ru' ? 'uz' : 'ru', g.alt);
        if (other) expect(other.alt, `${key} ↔ ${g.alt}`).toBe(g.slug);
      }
    }
  });

  it("har maqolada bitta CTA, kamida 3 bo'lim va 3 savol", () => {
    for (const g of GUIDES) {
      expect(g.blocks.filter((b) => b.t === 'cta').length, g.slug).toBe(1);
      expect(g.blocks.filter((b) => b.t === 'h2').length, g.slug).toBeGreaterThanOrEqual(3);
      expect(g.faq.length, g.slug).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("imtihon sahifalaridagi ichki havolalar", () => {
  it('har havola mavjud qo\'llanma yoki kalkulyatorga', async () => {
    const { EXAM_GUIDES } = await import('../src/screens/ExamPage');
    const { allRoutes } = await import('../src/seoRoutes');
    const routes = allRoutes();
    for (const list of Object.values(EXAM_GUIDES)) for (const [href] of list) expect(routes[href], href).toBeDefined();
  });
});
