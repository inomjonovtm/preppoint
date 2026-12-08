import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_PATHS, GUIDE_PREFIXES, isGuidePath, prerenderPathOf } from '../src/prerenderPaths';
import { APP_SEGMENTS, isAppRoute } from '../src/appRoutes';
import { allRoutes } from '../src/seoRoutes';

describe("prerender yo'llari", () => {
  it('oxirgi «/» va boshqa manzillar', () => {
    expect(prerenderPathOf('/')).toBe('/');
    expect(prerenderPathOf('/ru/')).toBe('/ru');
    expect(prerenderPathOf('/ielts')).toBe('/ielts');
    expect(prerenderPathOf('/qollanma/ielts-ga-qanday-tayyorlanish/')).toBe('/qollanma/ielts-ga-qanday-tayyorlanish');
    expect(prerenderPathOf('/tests')).toBeNull();
    expect(prerenderPathOf('/legal/offer')).toBeNull();
    expect(isGuidePath('/qollanmalar')).toBe(false);
    expect(isGuidePath('/ru/guide')).toBe(true);
  });

  it("public/pp-boot.js dagi ro'yxat va prefikslar bilan bir xil (CSP sabab u alohida faylda)", () => {
    const boot = readFileSync(join(__dirname, '..', 'public', 'pp-boot.js'), 'utf8');
    const m = /var pages = \{([^}]*)\}/.exec(boot);
    expect(m).not.toBeNull();
    const keys = [...m![1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
    expect(keys).toEqual([...BASE_PATHS].sort());
    const pre = /var prefixes = \[([^\]]*)\]/.exec(boot);
    expect(pre).not.toBeNull();
    expect([...pre![1].matchAll(/'([^']+)'/g)].map((x) => x[1])).toEqual([...GUIDE_PREFIXES]);
  });

  it("build'da chiziladigan har yo'l pp-boot ro'yxatida yoki prefiksida (aks holda tayyor HTML yashirinadi)", () => {
    const routes = allRoutes();
    for (const [path, m] of Object.entries(routes)) {
      if (!m.prerender) continue;
      expect(prerenderPathOf(path), path).toBe(path);
      expect(isAppRoute(path), path).toBe(false);
    }
  });
});

describe('ilova manzillari va nginx', () => {
  it("infra/nginx.conf dagi `map $uri $pp_spa` — APP_SEGMENTS bilan bir xil", () => {
    const conf = readFileSync(join(__dirname, '..', '..', '..', 'infra', 'nginx.conf'), 'utf8');
    const m = /map \$uri \$pp_spa \{[\s\S]*?~\^\/\(([^)]*)\)\(\/\|\$\) 1;/.exec(conf);
    expect(m).not.toBeNull();
    expect(m![1].split('|')).toEqual([...APP_SEGMENTS]);
  });

  it("AppAuthed.tsx dagi har Route'ning birinchi bo'lagi ro'yxatda", () => {
    const src = readFileSync(join(__dirname, '..', 'src', 'AppAuthed.tsx'), 'utf8');
    const segs = new Set([...src.matchAll(/<Route path="\/([a-z-]+)/g)].map((x) => x[1]));
    for (const s of segs) expect(APP_SEGMENTS as readonly string[], s).toContain(s);
    expect(isAppRoute('/pro')).toBe(true);
    expect(isAppRoute('/profile/exams')).toBe(true);
    expect(isAppRoute('/promo')).toBe(false);
  });
});
