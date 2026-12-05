// Payme Merchant API: lokal baza va ishlab turgan API bilan to'liq aylanish. Faqat sinov kaliti; oxirida hammasi tozalanadi.
// Manba: Davra video/tools/payme-test.mjs (Payme sandbox'idan o'tgan kod bilan yozilgan, 2026-12-01). Stsenariylar va
// kutilgan kodlar o'zgarishsiz; farqlar: yo'llar, buyurtma darajasi «pro», «obuna yoqildi» tekshiruvi pro_until bo'yicha.
//   npm run dev:db && npm run dev:all   (DEV_AUTH=true, lokal DATABASE_URL)
//   npm run test:payme
// API_URL (standart http://localhost:3100/api) va DATABASE_URL (standart — ../../.env dagi) muhitdan olinadi.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
if (!process.env.DATABASE_URL) {
  const env = readFileSync(new URL('../../../.env', import.meta.url), 'utf8');
  const m = /^DATABASE_URL=(.+)$/m.exec(env);
  if (m) process.env.DATABASE_URL = m[1].trim();
}
import { randomBytes } from 'node:crypto';
if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '')) throw new Error('faqat lokal baza');
const { PrismaClient } = createRequire(new URL('../package.json', import.meta.url))('@prisma/client');
const p = new PrismaClient();
const B = process.env.API_URL || 'http://localhost:3100/api';
const KEY = 'sinov-' + randomBytes(8).toString('hex');
const keys = ['pay.payme.enabled', 'pay.payme.merchantId', 'pay.payme.key', 'pay.payme.test', 'pay.payme.testers'];
const old = await p.setting.findMany({ where: { key: { in: keys } } });
const set = async (key, value) => p.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
const TG = 990017n;
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? '✓' : '✗ XATO', n, c ? '' : JSON.stringify(x)); };
let rid = 0;
const call = async (method, params, key = KEY, login = 'Paycom') => {
  const r = await fetch(B + '/pay/payme', { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Basic ' + Buffer.from(`${login}:${key}`).toString('base64') } : {}) }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rid, method, params }) });
  const j = await r.json();
  return { http: r.status, id: j.id, code: j.error?.code, msg: j.error?.message, ...(j.result ?? {}) };
};
try {
  await set('pay.payme.enabled', true); await set('pay.payme.merchantId', '587f72c72cac0d162c722ae2'); await set('pay.payme.key', KEY); await set('pay.payme.test', false);
  await new Promise((r) => setTimeout(r, 35000)); // sozlama keshi yangilansin
  await call('CheckTransaction', { id: 'x' }); await new Promise((r) => setTimeout(r, 2000));
  await fetch(B + '/auth/telegram', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: 'dev:990017:PaymeTest' }) });
  const u = await p.user.findUniqueOrThrow({ where: { telegramId: TG } });
  const mk = () => p.paymentOrder.create({ data: { userId: u.id, provider: 'payme', plan: 'monthly', tier: 'pro', amount: 10000 } });
  const o = await mk(); const acc = { order_id: o.id }; const a = 1000000; const tx = randomBytes(12).toString('hex'); const time = Date.now();
  let r = await call('CheckPerformTransaction', { amount: a, account: acc }, null); ok('kalitsiz -32504, HTTP 200', r.code === -32504 && r.http === 200, r);
  r = await call('CheckPerformTransaction', { amount: a, account: acc }, 'xato'); ok('noto\'g\'ri kalit -32504', r.code === -32504, r);
  r = await call('CheckPerformTransaction', { amount: a, account: acc }, KEY, 'Boshqa'); ok('noto\'g\'ri login -32504', r.code === -32504, r);
  r = await call('CheckPerformTransaction', { amount: a, account: acc }); ok('CheckPerform: ruxsat', r.allow === true && r.id === rid, r);
  r = await call('CheckPerformTransaction', { amount: a + 1, account: acc }); ok('noto\'g\'ri summa -31001', r.code === -31001, r);
  r = await call('CheckPerformTransaction', { amount: a, account: { order_id: 'yoq' } }); ok('yo\'q buyurtma -31050 (uch tilda)', r.code === -31050 && r.msg.uz && r.msg.ru && r.msg.en, r);
  r = await call('CreateTransaction', { id: tx, time, amount: a, account: acc }); ok('Create: state 1', r.state === 1 && r.create_time > 0 && r.transaction, r);
  const c1 = r.create_time;
  r = await call('CreateTransaction', { id: tx, time, amount: a, account: acc }); ok('Create takror: bir xil javob', r.state === 1 && r.create_time === c1, r);
  r = await call('CreateTransaction', { id: randomBytes(12).toString('hex'), time, amount: a, account: acc }); ok('band buyurtmaga ikkinchi tranzaksiya -31050', r.code === -31050, r);
  r = await call('CheckTransaction', { id: tx }); ok('CheckTransaction: 1', r.state === 1 && r.perform_time === 0 && r.cancel_time === 0 && r.reason === null, r);
  r = await call('PerformTransaction', { id: tx }); ok('Perform: state 2', r.state === 2 && r.perform_time > 0, r); const pt = r.perform_time;
  r = await call('PerformTransaction', { id: tx }); ok('Perform takror: bir xil', r.state === 2 && r.perform_time === pt, r);
  ok('obuna yoqildi', (await p.paymentOrder.findUnique({ where: { id: o.id } })).status === 'paid');
  const sub = await p.user.findUnique({ where: { id: u.id } }); ok('Pro muddati uzaydi va to\'lov yozuvi bor', !!sub.proUntil && sub.proUntil > new Date(Date.now() + 25 * 86400_000) && (await p.payment.count({ where: { userId: u.id, provider: 'payme' } })) === 1, { proUntil: sub.proUntil });
  r = await call('CancelTransaction', { id: tx, reason: 5 }); ok('Cancel (to\'langandan keyin): -2', r.state === -2 && r.cancel_time > 0, r); const ct = r.cancel_time;
  r = await call('CancelTransaction', { id: tx, reason: 5 }); ok('Cancel takror: bir xil', r.state === -2 && r.cancel_time === ct, r);
  r = await call('CheckTransaction', { id: tx }); ok('CheckTransaction: -2, sabab 5', r.state === -2 && r.reason === 5 && r.perform_time === pt, r);
  r = await call('PerformTransaction', { id: tx }); ok('bekor bo\'lganni o\'tkazib bo\'lmaydi -31008', r.code === -31008, r);
  const o2 = await mk(); const tx2 = randomBytes(12).toString('hex'); await call('CreateTransaction', { id: tx2, time: Date.now(), amount: a, account: { order_id: o2.id } });
  r = await call('CancelTransaction', { id: tx2, reason: 3 }); ok('Cancel (to\'lovdan oldin): -1', r.state === -1, r);
  const o3 = await mk(); const tx3 = randomBytes(12).toString('hex'); await call('CreateTransaction', { id: tx3, time: Date.now(), amount: a, account: { order_id: o3.id } });
  await p.paymentOrder.update({ where: { id: o3.id }, data: { createTime: new Date(Date.now() - 13 * 3600_000) } });
  r = await call('PerformTransaction', { id: tx3 }); ok('12 soatdan o\'tgan -31008', r.code === -31008, r);
  r = await call('CheckTransaction', { id: tx3 }); ok('muddati o\'tgan: -1, sabab 4', r.state === -1 && r.reason === 4, r);
  r = await call('CheckTransaction', { id: 'yoq' }); ok('yo\'q tranzaksiya -31003', r.code === -31003, r);
  r = await call('GetStatement', { from: time - 1000, to: Date.now() + 1000 }); ok('GetStatement ro\'yxat', Array.isArray(r.transactions) && r.transactions.some((t) => t.id === tx && t.time === time && t.amount === a && t.account.order_id === o.id), r);
  r = await call('GetStatement', { from: 1, to: 2 }); ok('GetStatement bo\'sh oraliq', r.transactions?.length === 0, r);
  r = await call('ChangePassword', { password: 'x' }); ok('ChangePassword yo\'q -32601', r.code === -32601, r);
} finally {
  const u = await p.user.findUnique({ where: { telegramId: TG } });
  if (u) { await p.paymentOrder.deleteMany({ where: { userId: u.id } }); await p.payment.deleteMany({ where: { userId: u.id } }).catch(() => 0); await p.user.delete({ where: { id: u.id } }).catch((e) => console.log('foydalanuvchi qoldi', e.code)); }
  await p.setting.deleteMany({ where: { key: { in: keys } } });
  for (const s of old) await set(s.key, s.value);
  console.log(bad ? `XATOLAR: ${bad}` : 'HAMMASI O\'TDI', 'tozalandi');
  await p.$disconnect();
  if (bad) process.exitCode = 1;
}
