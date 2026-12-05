import { defineConfig } from 'vitest/config';

/**
 * test/*.test.ts — bazasiz (Prisma soxta modul bilan).
 * test/db/*.test.ts — haqiqiy PostgreSQL: lokal `npm run dev:db` (5434) dagi alohida `marra_test` bazasi;
 * globalSetup uni yaratadi va migratsiyalarni qo'llaydi. Fayllar ketma-ket ishlaydi (bitta baza).
 */
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/db/globalSetup.ts'],
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL || 'postgresql://marra:marra@localhost:5434/marra_test',
      REDIS_URL: 'memory',
      JWT_SECRET: 'test-secret-test-secret',
      ADMIN_JWT_SECRET: 'test-admin-secret-test',
      DEV_AUTH: 'false',
    },
  },
});
