import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/db', () => ({ prisma: {} }));

describe('worker ishlari', () => {
  it("AI reja va nazorat ishlari ro'yxatda", async () => {
    const { JOBS } = await import('../src/worker/jobs');
    const names = JOBS.map((j) => j.name);
    for (const n of ['nightly-plan', 'control', 'evening-summary', 'center-digest']) expect(names).toContain(n);
  });
});
