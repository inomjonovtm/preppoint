/**
 * Davra'dan PrepPoint'ga bir martalik ko'chirish (faqat to'lov qismi):
 *  - `pay.*` sozlamalari (Payme/Click/Uzum kalitlari, narxlar, MXIK) va qo'llab-quvvatlash akkaunti —
 *    PrepPoint'da hali o'rnatilmagan bo'lsa;
 *  - to'lov tizimida tranzaksiyasi bor buyurtmalar (o'sha id bilan: Payme `account.order_id`, CheckTransaction va
 *    GetStatement ularni topa olsin). Egalari Telegram ID bo'yicha PrepPoint foydalanuvchisiga bog'lanadi;
 *    yo'q bo'lsa — oddiy yozuv yaratiladi (Pro berilmaydi: Davra obunalari ko'chirilmaydi).
 * Takror ishga tushirish xavfsiz.
 *
 *   DAVRA_DATABASE_URL=postgresql://... node dist/import-from-davra.js
 */
import { PrismaClient, type Prisma } from '@prisma/client';

export interface DavraImportReport {
  settings: number;
  orders: number;
  users: number;
}

interface SrcOrder {
  id: string;
  provider: string;
  plan: string;
  tier: string;
  amount: number;
  status: string;
  provider_tx_id: string | null;
  state: number;
  reason: number | null;
  create_time: Date | null;
  perform_time: Date | null;
  cancel_time: Date | null;
  data: Prisma.JsonValue;
  created_at: Date;
  telegram_id: bigint;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
}

export async function importFromDavra(src: PrismaClient, dst: PrismaClient): Promise<DavraImportReport> {
  const report: DavraImportReport = { settings: 0, orders: 0, users: 0 };

  const settings = await src.$queryRawUnsafe<{ key: string; value: Prisma.JsonValue }[]>(
    "SELECT key, value FROM settings WHERE key LIKE 'pay.%' OR key = 'app.supportUsername' ORDER BY key",
  );
  for (const s of settings) {
    if (await dst.setting.findUnique({ where: { key: s.key }, select: { key: true } })) continue;
    await dst.setting.create({ data: { key: s.key, value: s.value as Prisma.InputJsonValue } });
    report.settings++;
  }

  const orders = await src.$queryRawUnsafe<SrcOrder[]>(
    `SELECT o.id, o.provider, o.plan, o.tier, o.amount, o.status, o.provider_tx_id, o.state, o.reason, o.create_time, o.perform_time,
            o.cancel_time, o.data, o.created_at, u.telegram_id, u.username, u.first_name, u.last_name
       FROM payment_orders o JOIN users u ON u.id = o.user_id
      WHERE o.provider_tx_id IS NOT NULL
      ORDER BY o.created_at`,
  );
  for (const o of orders) {
    if (await dst.paymentOrder.findUnique({ where: { id: o.id }, select: { id: true } })) continue;
    let user = await dst.user.findUnique({ where: { telegramId: o.telegram_id }, select: { id: true } });
    if (!user) {
      user = await dst.user.create({ data: { telegramId: o.telegram_id, username: o.username, firstName: o.first_name, lastName: o.last_name }, select: { id: true } });
      report.users++;
    }
    await dst.paymentOrder.create({
      data: {
        id: o.id,
        userId: user.id,
        provider: o.provider,
        plan: o.plan,
        tier: o.tier,
        amount: o.amount,
        status: o.status,
        providerTxId: o.provider_tx_id,
        state: o.state,
        reason: o.reason,
        createTime: o.create_time,
        performTime: o.perform_time,
        cancelTime: o.cancel_time,
        data: (o.data ?? {}) as Prisma.InputJsonValue,
        createdAt: o.created_at,
      },
    });
    report.orders++;
  }
  return report;
}

async function main() {
  const url = process.env.DAVRA_DATABASE_URL;
  if (!url) throw new Error('DAVRA_DATABASE_URL berilmagan');
  const src = new PrismaClient({ datasourceUrl: url });
  const dst = new PrismaClient();
  try {
    const r = await importFromDavra(src, dst);
    console.log(`Davra'dan: sozlamalar +${r.settings}, buyurtmalar +${r.orders}, foydalanuvchilar +${r.users}.`);
  } finally {
    await src.$disconnect();
    await dst.$disconnect();
  }
}

const isMain = process.argv[1]?.replace(/\\/g, '/').match(/(scripts\/import-from-davra\.ts|dist\/import-from-davra\.js)$/);
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
