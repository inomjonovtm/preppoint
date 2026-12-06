/**
 * Onboarding javoblari (User.settings.profile): nega tayyorlanmoqda, qayerga, o'z bahosi, eng qiyin joylar,
 * oldingi natija, o'qish vaqti, biz haqimizda qayerdan eshitgan. Sxema o'zgarmaydi — `settings` JSON maydonida.
 */
import { z } from 'zod';
import type { UserProfile } from '@marra/shared';
import { badRequest } from '../lib/errors';

/** Saqlangan profil JSON hajmi chegarasi (bayt). */
export const PROFILE_MAX_BYTES = 4096;

const key = z.string().regex(/^[a-z0-9_]{2,24}$/, "Kalit noto'g'ri");
const examProfileZ = z
  .object({
    selfRating: z.record(z.enum(['math', 'rw', 'listening', 'reading', 'writing', 'speaking']), z.number().int().min(1).max(5)).optional(),
    weak: z.array(key).max(8).transform((a) => [...new Set(a)]).optional(),
    tookBefore: z.boolean().optional(),
    prevScore: z.number().min(0).max(1600).nullable().optional(),
  })
  .strict();

export const profilePatchZ = z
  .object({
    why: z.enum(['abroad', 'grant', 'local', 'work', 'growth']).optional(),
    where: key.optional(),
    studyTime: z.enum(['morning', 'afternoon', 'evening', 'night']).optional(),
    heardFrom: z.enum(['telegram', 'instagram', 'friends', 'center', 'youtube', 'search', 'other']).optional(),
    exams: z.object({ sat: examProfileZ.optional(), ielts: examProfileZ.optional(), cefr: examProfileZ.optional() }).strict().optional(),
  })
  .strict();

const storedZ = profilePatchZ.extend({ updatedAt: z.string().max(40).optional() }).strip();

/** settings JSON ichidagi profil (buzilgan yoki eski bo'lsa — null). */
export function readProfile(settings: unknown): UserProfile | null {
  const raw = (settings as { profile?: unknown } | null)?.profile;
  if (!raw || typeof raw !== 'object') return null;
  const r = storedZ.safeParse(raw);
  return r.success ? (r.data as UserProfile) : null;
}

/** Joriy profilga o'zgarishlarni qo'shadi: oddiy maydonlar almashtiriladi, `exams` imtihon bo'yicha birlashtiriladi. */
export function mergeProfile(cur: UserProfile | null, raw: unknown, now = new Date()): UserProfile {
  const patch = profilePatchZ.parse(raw);
  const exams = { ...(cur?.exams ?? {}) };
  for (const [code, p] of Object.entries(patch.exams ?? {}) as [keyof NonNullable<UserProfile['exams']>, NonNullable<UserProfile['exams']>['sat']][]) {
    if (p) exams[code] = { ...(exams[code] ?? {}), ...p };
  }
  const { exams: _ignored, ...flat } = patch;
  const next: UserProfile = { ...(cur ?? {}), ...flat, ...(Object.keys(exams).length ? { exams } : {}), updatedAt: now.toISOString() };
  if (Buffer.byteLength(JSON.stringify(next)) > PROFILE_MAX_BYTES) throw badRequest('Profil juda katta');
  return next;
}
