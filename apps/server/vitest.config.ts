import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      REDIS_URL: 'memory',
      JWT_SECRET: 'test-secret-test-secret',
      ADMIN_JWT_SECRET: 'test-admin-secret-test',
    },
  },
});
