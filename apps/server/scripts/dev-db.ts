/**
 * Docker'siz lokal PostgreSQL (embedded-postgres). Faqat ishlab chiqish uchun.
 *   npm run dev:db      → localhost:5434, user/parol: marra/marra, baza: marra
 * Ma'lumotlar apps/server/.devdb papkasida saqlanadi.
 */
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(process.cwd(), '.devdb');
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'marra',
  password: 'marra',
  port: 5434,
  persistent: true,
  // Windows'da standart WIN1252 bo'lib qoladi — emoji va kirill uchun UTF-8 shart
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  // Production'dagi kabi UTC: aks holda server kompyuter vaqt zonasini oladi va `timestamp >= $1` (Date) taqqoslashlari
  // Toshkent kunining ilk 5 soatida noto'g'ri ishlaydi (lug'at / reja testlari tunda yiqiladi)
  postgresFlags: ['-c', 'timezone=UTC'],
});

async function main() {
  const fresh = !existsSync(resolve(dir, 'PG_VERSION'));
  if (fresh) await pg.initialise();
  await pg.start();
  if (fresh) await pg.createDatabase('marra');
  console.log('PostgreSQL ishlayapti: postgresql://marra:marra@localhost:5434/marra  (to\'xtatish: Ctrl+C)');
}

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

main().catch(async (e) => {
  console.error(e);
  await pg.stop().catch(() => undefined);
  process.exit(1);
});
