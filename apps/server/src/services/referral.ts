import type { ReferralRes } from '@marra/shared';

/** Taklif: havola kodi, taklif qiluvchini bog'lash (faqat yangi foydalanuvchi), ikki tomonga Pro kunlari. */
export async function attachReferrer(_userId: string, _code: string): Promise<boolean> {
  throw new Error('not implemented');
}
export async function referralInfo(_userId: string): Promise<ReferralRes> {
  throw new Error('not implemented');
}
/** Taklif qilingan foydalanuvchi birinchi maqsadini yaratganda chaqiriladi (idempotent). */
export async function maybeRewardReferral(_userId: string): Promise<void> {
  throw new Error('not implemented');
}
