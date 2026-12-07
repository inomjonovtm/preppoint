import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRERENDER_PATHS, prerenderPathOf } from '../src/prerenderPaths';

describe('prerender yo\'llari', () => {
  it('oxirgi «/» va boshqa manzillar', () => {
    expect(prerenderPathOf('/')).toBe('/');
    expect(prerenderPathOf('/ru/')).toBe('/ru');
    expect(prerenderPathOf('/ielts')).toBe('/ielts');
    expect(prerenderPathOf('/tests')).toBeNull();
    expect(prerenderPathOf('/legal/offer')).toBeNull();
  });

  it("public/pp-boot.js dagi ro'yxat bilan bir xil (CSP sabab u alohida faylda)", () => {
    const boot = readFileSync(join(__dirname, '..', 'public', 'pp-boot.js'), 'utf8');
    const m = /var pages = \{([^}]*)\}/.exec(boot);
    expect(m).not.toBeNull();
    const keys = [...m![1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
    expect(keys).toEqual([...PRERENDER_PATHS].sort());
  });
});
