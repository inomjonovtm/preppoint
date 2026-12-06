/**
 * Mahsulot qoidalari (2026-12-06) — bazadagi sozlamalarni yangi standartlarga keltiradi (bir martalik, takror
 * ishga tushirish xavfsiz):
 *   welcome.enabled     → false  (yangi foydalanuvchiga 2 kunlik sovg'a Pro o'chiq)
 *   free.mocksPerMonth  → 0      (mocklar faqat Pro)
 *   free.practicePerDay → 3      (tekin: kuniga 3 ta mashq testi)
 * Faqat yozuv yo'q yoki hali eski standartda bo'lsa yoziladi; admin boshqa qiymat qo'ygan bo'lsa — tegilmaydi
 * (hisobotda «saqlandi» deb ko'rsatiladi).
 *
 *   npx tsx --env-file=../../.env scripts/apply-product-rules.ts [--dry-run]
 */
import { PrismaClient, type Prisma } from '@prisma/client';
import { SETTING_BY_KEY } from '@marra/shared';

type Value = number | boolean | string;

/** Kalit → yangi qiymat va eski standartlar (shu qiymatlardan biri bo'lsa — yangilanadi). */
export const PRODUCT_RULES: { key: string; value: Value; oldDefaults: Value[] }[] = [
  { key: 'welcome.enabled', value: false, oldDefaults: [true] },
  { key: 'free.mocksPerMonth', value: 0, oldDefaults: [1] },
  { key: 'free.practicePerDay', value: 3, oldDefaults: [] },
];

export type RuleOutcome = { key: string; action: 'set' | 'updated' | 'unchanged' | 'kept'; from: unknown; to: Value | null };

export async function applyProductRules(db: PrismaClient, opts: { dryRun?: boolean } = {}): Promise<RuleOutcome[]> {
  const out: RuleOutcome[] = [];
  for (const r of PRODUCT_RULES) {
    if (!SETTING_BY_KEY[r.key]) throw new Error(`Noma'lum sozlama: ${r.key}`);
    const row = await db.setting.findUnique({ where: { key: r.key } });
    const cur = row?.value as unknown;
    if (row && cur === r.value) {
      out.push({ key: r.key, action: 'unchanged', from: cur, to: r.value });
      continue;
    }
    if (row && !r.oldDefaults.some((d) => d === cur)) {
      out.push({ key: r.key, action: 'kept', from: cur, to: null });
      continue;
    }
    if (!opts.dryRun) {
      // shartli yozish: parallel admin o'zgarishini bosib ketmaslik uchun eski qiymat bo'yicha
      if (row) await db.setting.updateMany({ where: { key: r.key, value: { equals: cur as Prisma.InputJsonValue } }, data: { value: r.value } });
      else await db.setting.createMany({ data: [{ key: r.key, value: r.value }], skipDuplicates: true });
    }
    out.push({ key: r.key, action: row ? 'updated' : 'set', from: row ? cur : undefined, to: r.value });
  }
  return out;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const db = new PrismaClient();
  try {
    const res = await applyProductRules(db, { dryRun });
    for (const r of res) {
      const what = r.action === 'kept' ? `admin qiymati saqlandi (${JSON.stringify(r.from)})` : r.action === 'unchanged' ? `allaqachon ${JSON.stringify(r.to)}` : `${r.from === undefined ? "yo'q" : JSON.stringify(r.from)} → ${JSON.stringify(r.to)}`;
      console.log(`${dryRun && (r.action === 'set' || r.action === 'updated') ? '[dry-run] ' : ''}${r.key}: ${what}`);
    }
    console.log('Ishlab turgan jarayonlar yangi qiymatlarni ~10 soniyada oladi (sozlamalar keshi).');
  } finally {
    await db.$disconnect();
  }
}

const isMain = process.argv[1]?.replace(/\\/g, '/').match(/(scripts\/apply-product-rules\.ts|dist\/apply-product-rules\.js)$/);
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
