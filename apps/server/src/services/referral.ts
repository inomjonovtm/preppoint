import { randomBytes } from 'node:crypto';
import { tashkentDayStartOf, tashkentMonth, type ReferralRes } from '@marra/shared';
import { prisma } from '../db';
import { log } from '../lib/log';
import { botUsername, settings } from './settings';
import { grantBonusDays } from './subscription';
import { notify } from './notifications';
import { track } from './events';

/**
 * Taklif: havola kodi, taklif qiluvchini bog'lash (faqat yangi foydalanuvchi), ikki tomonga Pro kunlari.
 *  - Kod: 7 belgi, base32 (A–Z, 2–7), birinchi so'ralganda yaratiladi. Havola: t.me/<bot>?start=ref_<kod>
 *  - Bog'lash: hisob 24 soatdan yangi, maqsadi yo'q, o'zini emas, hali taklif qiluvchisi yo'q.
 *  - Mukofot: taklif qilingan foydalanuvchi birinchi maqsadini yaratganda (referral.enabled) — ikkalasiga
 *    `referral.days` kunlik Pro, bir marta (users.referral_rewarded_at).
 */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const CODE_LEN = 7;
const NEW_USER_MS = 24 * 3600_000;

function randomCode(): string {
  const bytes = randomBytes(CODE_LEN);
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += B32[bytes[i] & 31];
  return s;
}

/** «ref_abc2345» / «ABC2345» → «ABC2345»; noto'g'ri bo'lsa null. */
export function normalizeRefCode(raw: string): string | null {
  const s = String(raw ?? '').trim().replace(/^ref_/i, '').toUpperCase();
  return s.length === CODE_LEN && [...s].every((c) => B32.includes(c)) ? s : null;
}

/** Foydalanuvchining taklif kodi (bo'lmasa yaratiladi). */
export async function ensureRefCode(userId: string): Promise<string> {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { refCode: true } });
  if (u.refCode) return u.refCode;
  for (let i = 0; i < 6; i++) {
    const code = randomCode();
    try {
      const r = await prisma.user.updateMany({ where: { id: userId, refCode: null }, data: { refCode: code } });
      if (r.count) return code;
      // parallel so'rov allaqachon yaratgan
      return (await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { refCode: true } })).refCode!;
    } catch (e) {
      if ((e as { code?: string }).code !== 'P2002') throw e; // to'qnashuv — boshqa kod
    }
  }
  throw new Error('ref code generation failed');
}

export async function attachReferrer(userId: string, code: string): Promise<boolean> {
  const norm = normalizeRefCode(code);
  if (!norm) return false;
  const [user, inviter] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, createdAt: true, referredById: true } }),
    prisma.user.findUnique({ where: { refCode: norm }, select: { id: true, referredById: true, isBanned: true } }),
  ]);
  if (!user || !inviter || inviter.isBanned) return false;
  if (inviter.id === user.id || inviter.referredById === user.id) return false; // o'zini yoki bir-birini
  if (user.referredById) return false;
  if (Date.now() - user.createdAt.getTime() > NEW_USER_MS) return false;
  if (await prisma.goal.count({ where: { userId } })) return false;
  const r = await prisma.user.updateMany({ where: { id: userId, referredById: null }, data: { referredById: inviter.id } });
  if (r.count) track(userId, 'referral_attached', { inviterId: inviter.id });
  return r.count === 1;
}

export async function referralInfo(userId: string): Promise<ReferralRes> {
  const code = await ensureRefCode(userId);
  const [invited, rewarded] = await Promise.all([
    prisma.user.count({ where: { referredById: userId } }),
    prisma.user.count({ where: { referredById: userId, referralRewardedAt: { not: null } } }),
  ]);
  return {
    link: `https://t.me/${botUsername()}?start=ref_${code}`,
    code,
    invited,
    rewarded,
    rewardDays: settings.num('referral.days'),
    enabled: settings.bool('referral.enabled'),
  };
}

/** Taklif qilingan foydalanuvchi birinchi maqsadini yaratganda chaqiriladi (idempotent). */
export async function maybeRewardReferral(userId: string): Promise<void> {
  if (!settings.bool('referral.enabled')) return;
  const days = settings.num('referral.days');
  if (!(days > 0)) return;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { referredById: true, referralRewardedAt: true, firstName: true } });
  if (!user?.referredById || user.referralRewardedAt) return;
  if (!(await prisma.goal.count({ where: { userId } }))) return;
  const inviterId = user.referredById;
  const inviter = await prisma.user.findUnique({ where: { id: inviterId }, select: { id: true, isBanned: true } });
  // oylik chegara: taklif qiluvchi shu Toshkent oyida nechta mukofot olgan
  const monthStart = tashkentDayStartOf(`${tashkentMonth()}-01`);
  const inviterGotThisMonth = await prisma.user.count({ where: { referredById: inviterId, referralRewardedAt: { gte: monthStart } } });
  const inviterEligible = !!inviter && !inviter.isBanned && inviterGotThisMonth < settings.num('referral.monthlyCap');

  const granted = await prisma.$transaction(async (tx) => {
    // shartli belgi: parallel chaqiruvlardan faqat bittasi mukofot beradi
    const claim = await tx.user.updateMany({ where: { id: userId, referredById: inviterId, referralRewardedAt: null }, data: { referralRewardedAt: new Date() } });
    if (!claim.count) return false;
    await grantBonusDays(userId, days, 'referral', tx);
    if (inviterEligible) await grantBonusDays(inviterId, days, 'referral', tx);
    return true;
  });
  if (!granted) return;
  track(userId, 'referral_rewarded', { inviterId, days });
  if (inviterEligible) {
    await notify({
      userId: inviterId,
      kind: 'admin_message',
      text: {
        i18n: {
          uz: "Do'stingiz <b>{name}</b> PrepPoint'da birinchi maqsadini qo'ydi — sizga <b>{days} kunlik Pro</b> qo'shildi. Rahmat!",
          ru: 'Ваш друг <b>{name}</b> поставил первую цель в PrepPoint — вам добавлено <b>{days} дн. Pro</b>. Спасибо!',
          en: 'Your friend <b>{name}</b> set their first goal in PrepPoint — you got <b>{days} days of Pro</b>. Thank you!',
        },
      },
      params: { name: user.firstName || "do'stingiz", days },
      openApp: { label: 'btn_open' },
    }).catch((err) => log.warn({ err }, 'referral notify failed'));
  }
}
