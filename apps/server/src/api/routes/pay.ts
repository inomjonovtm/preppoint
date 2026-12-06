import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PaymentOrder } from '@prisma/client';
import { prisma } from '../../db';
import { log } from '../../lib/log';
import { settings } from '../../services/settings';
import { cancelOrder, completeOrder, paymeTester, providerReady, refundOrder } from '../../services/payments';

/**
 * To'lov tizimlari webhook'lari (autentifikatsiya har bir tizimning o'z usulida):
 *  POST /api/pay/payme                       — Payme Merchant API (JSON-RPC, Basic "Paycom:<key>")
 *  POST /api/pay/click/prepare | /complete   — Click SHOP API (form-urlencoded, md5 imzo)
 *  POST /api/pay/uzum/{check,create,confirm,reverse,status} — Uzum Bank Merchant API (Basic login:parol)
 */

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const basic = (req: FastifyRequest): string | null => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Basic ')) return null;
  try {
    return Buffer.from(h.slice(6), 'base64').toString('utf8');
  } catch {
    return null;
  }
};
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

// ───────────────────────── Payme ─────────────────────────

const PAYME_TIMEOUT_MS = 12 * 3600_000;
/** Xato matnlari — Payme ularni to'lovchiga o'z tilida ko'rsatadi. */
const PAYME_MSG = {
  denied: { uz: "Ruxsat yo'q", ru: 'Недостаточно привилегий', en: 'Access denied' },
  notFound: { uz: 'Buyurtma topilmadi', ru: 'Заказ не найден', en: 'Order not found' },
  amount: { uz: "Summa noto'g'ri", ru: 'Неверная сумма', en: 'Wrong amount' },
  txNotFound: { uz: 'Tranzaksiya topilmadi', ru: 'Транзакция не найдена', en: 'Transaction not found' },
  closed: { uz: "Buyurtma to'lovga yopiq", ru: 'Заказ недоступен для оплаты', en: 'Order is closed for payment' },
  busy: { uz: "Buyurtma bo'yicha boshqa to'lov kutilmoqda", ru: 'По заказу ожидается другая оплата', en: 'Another payment for this order is pending' },
  state: { uz: "Amalni bajarib bo'lmaydi", ru: 'Невозможно выполнить операцию', en: 'Operation is not possible' },
  expired: { uz: 'Tranzaksiya muddati tugagan', ru: 'Время транзакции истекло', en: 'Transaction has expired' },
  method: { uz: 'Metod topilmadi', ru: 'Метод не найден', en: 'Method not found' },
  internal: { uz: 'Ichki xato', ru: 'Внутренняя ошибка', en: 'Internal error' },
} as const;
type PaymeMsg = keyof typeof PAYME_MSG;
class PaymeError extends Error {
  constructor(public code: number, public key: PaymeMsg, public data?: string) {
    super(PAYME_MSG[key].uz);
  }
}
const ms = (d: Date | null) => (d ? d.getTime() : 0);
/** Payme tomonidagi yaratilgan vaqt (GetStatement shu bo'yicha qidiradi); eski yozuvlarda — o'zimizning vaqt. */
const paymeTime = (o: PaymentOrder) => Number((o.data as { paymeTime?: unknown } | null)?.paymeTime) || ms(o.createTime);

/** Chek (fiskal) ma'lumotlari — admin panelda MXIK va o'rov kodi kiritilgan bo'lsa. */
function paymeDetail(o: PaymentOrder): { detail: unknown } | undefined {
  const code = settings.str('pay.payme.mxik').trim();
  const package_code = settings.str('pay.payme.packageCode').trim();
  if (!code || !package_code) return undefined;
  const title = `PrepPoint Pro (${o.plan === 'yearly' ? '1 yil' : '1 oy'})`;
  return { detail: { receipt_type: 0, items: [{ title, price: o.amount * 100, count: 1, code, package_code, vat_percent: settings.num('pay.payme.vat') }] } };
}
const paymeTx = (o: PaymentOrder) => ({ create_time: ms(o.createTime), perform_time: ms(o.performTime), cancel_time: ms(o.cancelTime), transaction: o.id, state: o.state, reason: o.reason });

async function paymeOrderFor(params: Record<string, unknown>): Promise<PaymentOrder> {
  const id = str((params.account as Record<string, unknown> | undefined)?.order_id);
  const order = id ? await prisma.paymentOrder.findUnique({ where: { id }, include: { user: { select: { telegramId: true } } } }) : null;
  if (!order || order.provider !== 'payme') throw new PaymeError(-31050, 'notFound', 'order_id');
  // test rejimida begona foydalanuvchining buyurtmasi test kartasi bilan to'lanmaydi
  if (settings.bool('pay.payme.test') && !paymeTester(order.user.telegramId)) throw new PaymeError(-31050, 'notFound', 'order_id');
  if (Number(params.amount) !== order.amount * 100) throw new PaymeError(-31001, 'amount');
  return order;
}

async function paymeByTx(params: Record<string, unknown>): Promise<PaymentOrder> {
  const order = await prisma.paymentOrder.findFirst({ where: { provider: 'payme', providerTxId: str(params.id) } });
  if (!order) throw new PaymeError(-31003, 'txNotFound');
  return order;
}

async function paymeCall(method: string, p: Record<string, unknown>): Promise<unknown> {
  switch (method) {
    case 'CheckPerformTransaction': {
      const o = await paymeOrderFor(p);
      if (o.status !== 'pending' || o.providerTxId) throw new PaymeError(-31050, 'closed', 'order_id');
      return { allow: true, ...paymeDetail(o) };
    }
    case 'CreateTransaction': {
      const txId = str(p.id);
      const existing = await prisma.paymentOrder.findFirst({ where: { provider: 'payme', providerTxId: txId } });
      if (existing) {
        if (existing.state !== 1) throw new PaymeError(-31008, 'state');
        if (Date.now() - ms(existing.createTime) > PAYME_TIMEOUT_MS) {
          await cancelOrder(existing.id, { state: -1, reason: 4 });
          throw new PaymeError(-31008, 'expired');
        }
        return { create_time: ms(existing.createTime), transaction: existing.id, state: 1 };
      }
      const o = await paymeOrderFor(p);
      if (o.status !== 'pending') throw new PaymeError(-31050, 'closed', 'order_id');
      // to'lov kutayotgan buyurtmaga yangi tranzaksiya — bir martalik hisobda Payme sandbox -31050…-31099 kutadi (2026-12-01 tekshirilgan)
      if (o.providerTxId) throw new PaymeError(-31050, 'busy', 'order_id');
      // shartli (atomik) band qilish: bir buyurtmaga parallel kelgan ikkinchi tranzaksiya birinchisini ustidan yozmaydi
      const claimed = await prisma.paymentOrder.updateMany({ where: { id: o.id, status: 'pending', providerTxId: null }, data: { providerTxId: txId, state: 1, createTime: new Date(), data: { ...(o.data as object), paymeTime: Number(p.time) || Date.now() } } });
      if (claimed.count !== 1) throw new PaymeError(-31050, 'busy', 'order_id');
      const u = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: o.id } });
      return { create_time: ms(u.createTime), transaction: u.id, state: 1 };
    }
    case 'PerformTransaction': {
      const o = await paymeByTx(p);
      if (o.state === 2) return { transaction: o.id, perform_time: ms(o.performTime), state: 2 };
      if (o.state !== 1) throw new PaymeError(-31008, 'state');
      if (Date.now() - ms(o.createTime) > PAYME_TIMEOUT_MS) {
        await cancelOrder(o.id, { state: -1, reason: 4 });
        throw new PaymeError(-31008, 'expired');
      }
      await prisma.paymentOrder.update({ where: { id: o.id }, data: { performTime: new Date() } });
      await completeOrder(o.id, o.providerTxId!);
      // shartli: shu orada CancelTransaction qaytarib ulgurgan bo'lsa (state -2) ustidan yozilmaydi
      await prisma.paymentOrder.updateMany({ where: { id: o.id, status: 'paid' }, data: { state: 2 } });
      const u = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: o.id } });
      return { transaction: u.id, perform_time: ms(u.performTime), state: u.state };
    }
    case 'CancelTransaction': {
      const o = await paymeByTx(p);
      const reason = Number.isInteger(p.reason) ? (p.reason as number) : null;
      let u = o;
      if (o.state === 1) {
        u = await cancelOrder(o.id, { state: -1, reason });
        // PerformTransaction bilan poyga: to'lov o'tib ulgurgan — bekor qilish emas, qaytarish kerak
        if (u.status === 'paid') u = await refundOrder(o.id, { state: -2, reason });
      } else if (o.state === 2) u = await refundOrder(o.id, { state: -2, reason });
      return { transaction: u.id, cancel_time: ms(u.cancelTime), state: u.state };
    }
    case 'CheckTransaction':
      return paymeTx(await paymeByTx(p));
    case 'GetStatement': {
      const from = Number(p.from) || 0;
      const to = Math.min(Number(p.to) || Date.now(), Date.now() + 365 * 24 * 3600_000);
      // Payme vaqti bo'yicha; bazadan bir kun zaxira bilan olinadi (Payme va bizning soat farqi)
      const pad = 24 * 3600_000;
      const rows = await prisma.paymentOrder.findMany({ where: { provider: 'payme', providerTxId: { not: null }, createTime: { gte: new Date(Math.max(0, from - pad)), lte: new Date(to + pad) } }, orderBy: { createTime: 'asc' } });
      const inRange = rows.filter((o) => paymeTime(o) >= from && paymeTime(o) <= to).sort((a, b) => paymeTime(a) - paymeTime(b));
      return { transactions: inRange.map((o) => ({ id: o.providerTxId, time: paymeTime(o), amount: o.amount * 100, account: { order_id: o.id }, ...paymeTx(o) })) };
    }
    default:
      throw new PaymeError(-32601, 'method');
  }
}

// ───────────────────────── Click ─────────────────────────

const md5 = (s: string) => createHash('md5').update(s).digest('hex');

async function clickHandle(b: Record<string, string>, complete: boolean) {
  const base = { click_trans_id: b.click_trans_id, merchant_trans_id: b.merchant_trans_id };
  const fail = (error: number, error_note: string) => ({ ...base, error, error_note });
  if (!providerReady('click')) return fail(-8, 'Click is disabled');
  const secret = settings.str('pay.click.secretKey');
  const action = complete ? '1' : '0';
  const sign = md5(`${b.click_trans_id}${b.service_id}${secret}${b.merchant_trans_id}${complete ? b.merchant_prepare_id : ''}${b.amount}${b.action}${b.sign_time}`);
  if (!b.sign_string || !safeEq(sign, String(b.sign_string).toLowerCase()) || b.service_id !== settings.str('pay.click.serviceId')) return fail(-1, 'SIGN CHECK FAILED');
  if (b.action !== action) return fail(-3, 'Action not found');
  const order = b.merchant_trans_id ? await prisma.paymentOrder.findUnique({ where: { id: b.merchant_trans_id } }) : null;
  if (!order || order.provider !== 'click') return fail(-5, 'Order does not exist');
  if (Math.abs(Number(b.amount) - order.amount) > 0.01) return fail(-2, 'Incorrect parameter amount');
  const prepareId = Number((order.data as { prepareId?: number }).prepareId ?? 0);
  if (order.status === 'paid') return complete && order.providerTxId === b.click_trans_id ? { ...base, merchant_confirm_id: prepareId, error: 0, error_note: 'Success' } : fail(-4, 'Already paid');
  if (order.status !== 'pending') return fail(-9, 'Transaction cancelled');
  if (!complete) {
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { state: 1, createTime: new Date(), data: { ...(order.data as object), clickTransId: b.click_trans_id } } });
    return { ...base, merchant_prepare_id: prepareId, error: 0, error_note: 'Success' };
  }
  if (Number(b.merchant_prepare_id) !== prepareId) return fail(-6, 'Transaction does not exist');
  if (Number(b.error) < 0) {
    await cancelOrder(order.id, { state: -1 });
    return fail(-9, 'Transaction cancelled');
  }
  await completeOrder(order.id, b.click_trans_id);
  return { ...base, merchant_confirm_id: prepareId, error: 0, error_note: 'Success' };
}

// ───────────────────────── Uzum ─────────────────────────

class UzumError extends Error {
  constructor(public errorCode: string) {
    super(errorCode);
  }
}

async function uzumHandle(step: string, b: Record<string, unknown>) {
  const serviceId = Number(b.serviceId);
  if (String(b.serviceId) !== settings.str('pay.uzum.serviceId')) throw new UzumError('10006');
  const now = Date.now();
  const out = (o: PaymentOrder, extra: Record<string, unknown>) => ({ serviceId, transId: o.providerTxId, data: { order_id: { value: o.id } }, amount: o.amount * 100, ...extra });
  if (step === 'check' || step === 'create') {
    const id = str((b.params as Record<string, unknown> | undefined)?.order_id);
    const order = id ? await prisma.paymentOrder.findUnique({ where: { id } }) : null;
    if (!order || order.provider !== 'uzum') throw new UzumError('10007');
    if (order.status === 'paid') throw new UzumError('10008');
    if (order.status !== 'pending') throw new UzumError('10009');
    if (step === 'check') return { serviceId, timestamp: now, status: 'OK', data: { order_id: { value: order.id } } };
    if (Number(b.amount) !== order.amount * 100) throw new UzumError('10011');
    const transId = str(b.transId);
    if (!transId) throw new UzumError('10005');
    if (order.providerTxId && order.providerTxId !== transId) throw new UzumError('10010');
    // shartli yangilash: parallel boshqa transId bilan kelgan so'rov band qilingan buyurtmani ustidan yozmaydi
    const claimed = await prisma.paymentOrder.updateMany({
      where: { id: order.id, status: 'pending', OR: [{ providerTxId: null }, { providerTxId: transId }] },
      data: { providerTxId: transId, state: 1, createTime: order.createTime ?? new Date() },
    });
    if (claimed.count !== 1) throw new UzumError('10010');
    const u = await prisma.paymentOrder.findUniqueOrThrow({ where: { id: order.id } });
    return out(u, { status: 'CREATED', transTime: ms(u.createTime) });
  }
  const order = await prisma.paymentOrder.findFirst({ where: { provider: 'uzum', providerTxId: str(b.transId) } });
  if (!order) throw new UzumError('10014');
  if (step === 'confirm') {
    if (order.status === 'cancelled' || order.status === 'refunded') throw new UzumError('10015');
    const u = await completeOrder(order.id, order.providerTxId!);
    return out(u, { status: 'CONFIRMED', confirmTime: ms(u.performTime) });
  }
  if (step === 'reverse') {
    let u = order.status === 'paid' ? await refundOrder(order.id, { state: -2 }) : order.status === 'pending' ? await cancelOrder(order.id, { state: -1 }) : order;
    // confirm bilan poyga: bekor qilish paytida to'lov o'tib ulgurgan — qaytariladi
    if (order.status === 'pending' && u.status === 'paid') u = await refundOrder(order.id, { state: -2 });
    return out(u, { status: 'REVERSED', reverseTime: ms(u.cancelTime) });
  }
  const status = order.status === 'paid' ? 'CONFIRMED' : order.status === 'pending' ? 'CREATED' : 'REVERSED';
  return out(order, { status, transTime: ms(order.createTime), confirmTime: order.performTime ? ms(order.performTime) : null, reverseTime: order.cancelTime ? ms(order.cancelTime) : null });
}

export async function payRoutes(app: FastifyInstance) {
  // Click so'rovlari application/x-www-form-urlencoded
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (_req, body, done) => {
    done(null, Object.fromEntries(new URLSearchParams(body as string)));
  });

  app.post('/pay/payme', async (req, reply: FastifyReply) => {
    const body = (req.body ?? {}) as { method?: string; params?: Record<string, unknown>; id?: unknown };
    const id = body.id ?? null;
    const err = (code: number, key: PaymeMsg, data?: string) => reply.send({ error: { code, message: PAYME_MSG[key], data }, id });
    const auth = basic(req);
    const key = settings.str('pay.payme.key');
    if (!providerReady('payme') || !auth || !key || !safeEq(auth, `Paycom:${key}`)) return err(-32504, 'denied');
    try {
      return reply.send({ result: await paymeCall(String(body.method), body.params ?? {}), id });
    } catch (e) {
      if (e instanceof PaymeError) return err(e.code, e.key, e.data);
      log.error({ err: e }, 'payme webhook failed');
      return err(-32400, 'internal');
    }
  });

  for (const step of ['prepare', 'complete'] as const) {
    app.post(`/pay/click/${step}`, async (req) => {
      const b = Object.fromEntries(Object.entries((req.body ?? {}) as Record<string, unknown>).map(([k, v]) => [k, str(v)]));
      try {
        return await clickHandle(b, step === 'complete');
      } catch (e) {
        log.error({ err: e }, 'click webhook failed');
        return { click_trans_id: b.click_trans_id, merchant_trans_id: b.merchant_trans_id, error: -7, error_note: 'Failed to update user' };
      }
    });
  }

  for (const step of ['check', 'create', 'confirm', 'reverse', 'status']) {
    app.post(`/pay/uzum/${step}`, async (req, reply) => {
      const b = (req.body ?? {}) as Record<string, unknown>;
      const fail = (http: number, errorCode: string) => reply.status(http).send({ serviceId: Number(b.serviceId) || 0, timestamp: Date.now(), status: 'FAILED', errorCode });
      const auth = basic(req);
      if (!providerReady('uzum') || !auth || !safeEq(auth, `${settings.str('pay.uzum.login')}:${settings.str('pay.uzum.password')}`)) return fail(401, '10001');
      try {
        return await uzumHandle(step, b);
      } catch (e) {
        if (e instanceof UzumError) return fail(400, e.errorCode);
        log.error({ err: e }, 'uzum webhook failed');
        return fail(500, '99999');
      }
    });
  }
}
