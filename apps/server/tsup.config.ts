import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    api: 'src/entry/api.ts',
    worker: 'src/entry/worker.ts',
    all: 'src/entry/all.ts',
    seed: 'prisma/seed.ts',
    'setup-bot': 'scripts/setup-bot.ts',
    'import-from-davra': 'scripts/import-from-davra.ts',
    'apply-product-rules': 'scripts/apply-product-rules.ts',
    'remove-milliy': 'scripts/remove-milliy.ts',
  },
  format: ['esm'],
  platform: 'node',
  target: 'node20',
  sourcemap: true,
  clean: true,
  // shared paketi TS manba sifatida, shuning uchun bundle ichiga kiritiladi
  noExternal: ['@marra/shared'],
});
