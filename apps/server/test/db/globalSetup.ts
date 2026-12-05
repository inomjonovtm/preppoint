import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

/** `marra_test` bazasini yaratadi (bo'lmasa) va migratsiyalarni qo'llaydi. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL || 'postgresql://marra:marra@localhost:5434/marra_test';
  const admin = new PrismaClient({ datasourceUrl: url.replace(/\/[^/?]+(\?|$)/, '/postgres$1') });
  try {
    const db = new URL(url).pathname.slice(1);
    const rows = await admin.$queryRawUnsafe<{ n: number }[]>(`SELECT 1 AS n FROM pg_database WHERE datname = '${db.replace(/'/g, '')}'`);
    if (!rows.length) await admin.$executeRawUnsafe(`CREATE DATABASE "${db.replace(/"/g, '')}"`);
  } catch (err) {
    throw new Error(`Test bazasiga ulanib bo'lmadi (${url}). Avval: npm run dev:db\n${(err as Error).message}`);
  } finally {
    await admin.$disconnect();
  }
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
}
