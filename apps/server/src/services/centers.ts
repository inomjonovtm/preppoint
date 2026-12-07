/**
 * Hamkor o'quv markazlari. O'quvchi ilovada markazini tanlaydi (pending) → markaz admini tasdiqlaydi →
 * ixtiyoriy ravishda 30 kunlik Pro beradi. Bir vaqtda amaldagi Pro'lar soni `proSeats` bilan cheklanadi,
 * bitta o'quvchiga amaldagisi tugamaguncha yangisi berilmaydi.
 */
import type { CenterMember, LearningCenter, Prisma } from '@prisma/client';
import {
  EXAMS,
  diffDays,
  formatScore,
  isExamCode,
  paceStatus,
  planDonePct,
  tashkentClock,
  tashkentToday,
  type CenterBehindRes,
  type PaceItem,
  type AdminCenterMemberRow,
  type AdminCenterProgress,
  type AdminCenterRow,
  type AdminCenterStats,
  type CenterMeRes,
  type CenterMemberStatus,
  type CenterView,
} from '@marra/shared';
import { prisma } from '../db';
import { HttpError, forbidden, notFound } from '../lib/errors';
import { addDays, escapeHtml } from '../lib/util';
import { anyProOf, grantBonusDays, proUntilOf } from './subscription';
import { notify, renderText } from './notifications';
import { botSender, goalStreak, planMessageAllowed, type ControlSender } from './control';
import { readSettings } from './users';
import { botUsername } from './settings';
import { keys, redis } from '../redis';
import { log } from '../lib/log';
import { randomBytes } from 'node:crypto';
import { predictScore, scoreOf, subjectTitleOf, toGoalSummary } from './goalSummary';

/** Markaz beradigan Pro muddati — har doim 30 kun. */
export const CENTER_PRO_DAYS = 30;
/** Ilovadagi markaz ekrani: bot tugmasi shu parametr bilan ochadi. */
export const CENTER_START_PARAM = 'center';

// ───────────── Umumiy ─────────────

/** Shartnoma muddati o'tganmi (contractUntil — YYYY-MM-DD, shu kun ham kiradi; bo'sh — muddatsiz). */
export function contractExpired(c: Pick<LearningCenter, 'contractUntil'>, today = tashkentToday()): boolean {
  return !!c.contractUntil && c.contractUntil < today;
}

/** +998901234567 → +99890*****67 (markaz o'quvchini tanishi uchun yetarli, to'liq raqam berilmaydi). */
export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const p = phone.trim();
  if (p.length <= 6) return '*'.repeat(p.length);
  return `${p.slice(0, 6)}${'*'.repeat(Math.max(1, p.length - 8))}${p.slice(-2)}`;
}

const activeGrantWhere = (now = new Date()): Prisma.CenterProGrantWhereInput => ({ endsAt: { gt: now } });

export async function centerCounts(centerIds: string[], now = new Date()): Promise<Map<string, { members: number; pending: number; activeGrants: number }>> {
  const out = new Map(centerIds.map((id) => [id, { members: 0, pending: 0, activeGrants: 0 }]));
  if (!centerIds.length) return out;
  const [byStatus, grants] = await Promise.all([
    prisma.centerMember.groupBy({ by: ['centerId', 'status'], where: { centerId: { in: centerIds }, status: { in: ['approved', 'pending'] } }, _count: { _all: true } }),
    prisma.centerProGrant.groupBy({ by: ['centerId'], where: { centerId: { in: centerIds }, ...activeGrantWhere(now) }, _count: { _all: true } }),
  ]);
  for (const r of byStatus) {
    const c = out.get(r.centerId)!;
    if (r.status === 'approved') c.members = r._count._all;
    else c.pending = r._count._all;
  }
  for (const r of grants) out.get(r.centerId)!.activeGrants = r._count._all;
  return out;
}

export function centerRow(c: LearningCenter, n: { members: number; pending: number; activeGrants: number }): AdminCenterRow {
  return {
    id: c.id,
    name: c.name,
    city: c.city,
    address: c.address,
    phone: c.phone,
    contractNo: c.contractNo,
    contractUntil: c.contractUntil || null,
    proSeats: c.proSeats,
    active: c.active,
    createdAt: c.createdAt.toISOString(),
    ...n,
  };
}

export async function centerRows(centers: LearningCenter[]): Promise<AdminCenterRow[]> {
  const counts = await centerCounts(centers.map((c) => c.id));
  return centers.map((c) => centerRow(c, counts.get(c.id)!));
}

export async function centerStats(c: LearningCenter): Promise<{ row: AdminCenterRow; stats: AdminCenterStats }> {
  const [row] = await centerRows([c]);
  return {
    row,
    stats: { members: row.members, pending: row.pending, activeGrants: row.activeGrants, seats: c.proSeats, contractUntil: row.contractUntil, active: c.active, contractExpired: contractExpired(c) },
  };
}

const memberUserSelect = { id: true, firstName: true, fullName: true, username: true, telegramId: true, phone: true, premiumUntil: true, proUntil: true, lastSeenAt: true, examPasses: { select: { examCode: true, until: true } } } as const;
type MemberWithUser = CenterMember & { user: Prisma.UserGetPayload<{ select: typeof memberUserSelect }> };
export const memberInclude = { user: { select: memberUserSelect } } as const;

/** A'zolar qatorlari. Maqsadlar, natijalar va oxirgi faollik faqat tasdiqlangan o'quvchilar uchun. */
export async function memberRows(rows: MemberWithUser[], now = new Date()): Promise<AdminCenterMemberRow[]> {
  if (!rows.length) return [];
  const userIds = rows.map((r) => r.userId);
  const approvedIds = rows.filter((r) => r.status === 'approved').map((r) => r.userId);
  const none = Promise.resolve([] as never[]);
  const [grants, goals, recentRows, goalScores] = await Promise.all([
    prisma.centerProGrant.findMany({ where: { userId: { in: userIds }, ...activeGrantWhere(now) }, orderBy: { endsAt: 'desc' }, select: { userId: true, endsAt: true } }),
    approvedIds.length ? prisma.goal.findMany({ where: { userId: { in: approvedIds }, active: true }, orderBy: { createdAt: 'asc' } }) : none,
    // har bir o'quvchining so'nggi 3 ta yakunlangan testi
    approvedIds.length
      ? prisma.$queryRaw<{ user_id: string; kind: string; result: unknown; submitted_at: Date; title: string; exam_code: string }[]>`
          SELECT user_id, kind, result, submitted_at, title, exam_code FROM (
            SELECT a.user_id, a.kind, a.result, a.submitted_at, t.title, s.exam_code,
                   row_number() OVER (PARTITION BY a.user_id ORDER BY a.submitted_at DESC) AS rn
            FROM attempts a JOIN tests t ON t.id = a.test_id JOIN subjects s ON s.id = t.subject_id
            WHERE a.user_id = ANY(${approvedIds}) AND a.status = 'submitted' AND a.submitted_at IS NOT NULL
          ) x WHERE rn <= 3 ORDER BY submitted_at DESC`
      : none,
    // har bir maqsadning oxirgi ballli mock / diagnostikasi
    approvedIds.length
      ? prisma.$queryRaw<{ goal_id: string; result: unknown }[]>`
          SELECT DISTINCT ON (goal_id) goal_id, result FROM attempts
          WHERE user_id = ANY(${approvedIds}) AND goal_id IS NOT NULL AND status = 'submitted' AND kind IN ('mock', 'diagnostic')
            AND jsonb_typeof(result -> 'score' -> 'total') = 'number'
          ORDER BY goal_id, submitted_at DESC`
      : none,
  ]);
  const grantOf = new Map<string, Date>();
  for (const g of grants) if (!grantOf.has(g.userId)) grantOf.set(g.userId, g.endsAt);
  const titles = new Map<string, string>();
  await Promise.all(goals.map(async (g) => titles.set(g.id, await subjectTitleOf(g))));
  const scoreOfGoal = new Map(goalScores.map((r) => [r.goal_id, scoreOf(r.result)]));

  return rows.map((m) => {
    const approved = m.status === 'approved';
    const u = m.user;
    const until = proUntilOf(u);
    const recent = approved
      ? recentRows
          .filter((a) => a.user_id === m.userId)
          .map((a) => {
            const exam = isExamCode(a.exam_code) ? a.exam_code : 'milliy';
            const s = scoreOf(a.result);
            return { test: a.title, kind: a.kind, score: s === null ? null : formatScore(exam, s), at: a.submitted_at.toISOString() };
          })
      : [];
    const goalRows = approved
      ? goals
          .filter((g) => g.userId === m.userId)
          .map((g) => {
            const exam = isExamCode(g.examCode) ? g.examCode : 'milliy';
            const s = scoreOfGoal.get(g.id) ?? null;
            return { exam: g.examCode, subject: titles.get(g.id) ?? g.examCode, target: g.target, examDate: g.examDate, lastScore: s === null ? null : formatScore(exam, s) };
          })
      : [];
    return {
      id: m.id,
      userId: m.userId,
      fullName: m.fullName,
      groupName: m.groupName,
      status: m.status as CenterMemberStatus,
      requestedAt: m.requestedAt.toISOString(),
      decidedAt: m.decidedAt?.toISOString() ?? null,
      tgName: u.fullName || u.firstName || (u.username ? `@${u.username}` : `#${u.telegramId}`),
      username: u.username,
      phone: maskPhone(u.phone),
      // umumiy Pro yoki birorta imtihon Pro'si
      isPro: anyProOf(u, u.examPasses, now),
      proUntil: until?.toISOString() ?? null,
      grantEndsAt: grantOf.get(m.userId)?.toISOString() ?? null,
      lastSeenAt: approved ? (u.lastSeenAt?.toISOString() ?? null) : null,
      goals: goalRows,
      recent,
    };
  });
}

export async function memberRow(memberId: string): Promise<AdminCenterMemberRow> {
  const m = await prisma.centerMember.findUniqueOrThrow({ where: { id: memberId }, include: memberInclude });
  return (await memberRows([m]))[0];
}

/**
 * O'quvchi maqsadlari markaz admini uchun: oxirgi ball va bashorat (o'quvchi tekin bo'lsa ham — markaz o'qituvchisi
 * natijalarni ko'rishi kerak; ilovadagi Pro cheklovi bu yerga taalluqli emas).
 */
export async function centerGoalProgress(userId: string, today = tashkentToday()): Promise<AdminCenterProgress['goals']> {
  const goals = await prisma.goal.findMany({ where: { userId, active: true }, orderBy: { createdAt: 'asc' } });
  return Promise.all(
    goals.map(async (g) => {
      const exam = isExamCode(g.examCode) ? g.examCode : 'milliy';
      const history = await prisma.attempt.findMany({
        where: { goalId: g.id, status: 'submitted', kind: { in: ['mock', 'diagnostic'] } },
        orderBy: { submittedAt: 'asc' },
        select: { result: true, submittedAt: true },
      });
      const scores = history.flatMap((a) => {
        const v = scoreOf(a.result);
        return v === null || !a.submittedAt ? [] : [{ date: tashkentToday(a.submittedAt), value: v }];
      });
      const last = scores.at(-1)?.value ?? null;
      const predicted = predictScore(exam, scores, g.examDate, today);
      return {
        id: g.id,
        exam: g.examCode,
        subject: await subjectTitleOf(g),
        target: g.target,
        examDate: g.examDate,
        daysLeft: Math.max(0, diffDays(today, g.examDate)),
        lastScore: last === null ? null : formatScore(exam, last),
        predicted: predicted === null ? null : formatScore(exam, predicted),
      };
    }),
  );
}

// ───────────── O'quvchi tomoni ─────────────

export async function listCenters(q?: string): Promise<CenterView[]> {
  const s = q?.trim();
  const rows = await prisma.learningCenter.findMany({
    where: { active: true, ...(s ? { OR: [{ name: { contains: s, mode: 'insensitive' } }, { city: { contains: s, mode: 'insensitive' } }] } : {}) },
    orderBy: { name: 'asc' },
    take: 50,
    select: { id: true, name: true, city: true },
  });
  return rows;
}

export async function centerMe(userId: string, now = new Date()): Promise<CenterMeRes> {
  const [m, grant] = await Promise.all([
    prisma.centerMember.findUnique({ where: { userId }, include: { center: { select: { name: true } } } }),
    prisma.centerProGrant.findFirst({ where: { userId, ...activeGrantWhere(now) }, orderBy: { endsAt: 'desc' }, select: { endsAt: true } }),
  ]);
  return {
    membership: m ? { centerId: m.centerId, centerName: m.center.name, status: m.status as CenterMemberStatus, fullName: m.fullName, groupName: m.groupName } : null,
    proGrant: grant ? { endsAt: grant.endsAt.toISOString() } : null,
  };
}

/** A'zolik so'rovi: bitta o'quvchi — bitta markaz; boshqa markazda tasdiqlangan bo'lsa 409 already_member. */
export async function joinCenter(userId: string, input: { centerId: string; fullName: string; groupName: string }): Promise<CenterMeRes> {
  const center = await prisma.learningCenter.findUnique({ where: { id: input.centerId }, select: { id: true, active: true } });
  if (!center || !center.active) throw notFound('Markaz topilmadi');
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const cur = await tx.centerMember.findUnique({ where: { userId } });
    if (cur?.status === 'approved') {
      if (cur.centerId !== input.centerId) throw new HttpError(409, 'already_member', "Siz boshqa markazda tasdiqlangansiz — avval undan chiqing");
      return; // o'sha markazda tasdiqlangan — o'zgarishsiz
    }
    const data = { centerId: input.centerId, fullName: input.fullName, groupName: input.groupName, status: 'pending', requestedAt: new Date(), decidedAt: null, decidedBy: null };
    await tx.centerMember.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  });
  return centerMe(userId);
}

export async function leaveCenter(userId: string): Promise<CenterMeRes> {
  await prisma.centerMember.deleteMany({ where: { userId } });
  return centerMe(userId);
}

// ───────────── Markaz admini ─────────────

/** Markaz adminining markazi: har doim bazadagi akkauntdan (klient yuborgan id ga ishonilmaydi). */
export async function centerOfAdmin(adminId: string): Promise<LearningCenter> {
  const a = await prisma.adminUser.findUnique({ where: { id: adminId }, select: { role: true, centerId: true } });
  if (!a || a.role !== 'center' || !a.centerId) throw forbidden('forbidden', 'Markaz biriktirilmagan');
  const c = await prisma.learningCenter.findUnique({ where: { id: a.centerId } });
  if (!c) throw forbidden('forbidden', 'Markaz topilmadi');
  return c;
}

/** Shu markazning a'zosi (boshqa markazniki — 404, IDOR'ga yo'l yo'q). */
export async function centerMemberOf(centerId: string, memberId: string): Promise<CenterMember> {
  const m = await prisma.centerMember.findFirst({ where: { id: memberId, centerId } });
  if (!m) throw notFound("O'quvchi topilmadi");
  return m;
}

const TRANSITIONS: Record<'approved' | 'rejected' | 'removed', CenterMemberStatus[]> = {
  approved: ['pending', 'rejected'],
  rejected: ['pending'],
  removed: ['pending', 'approved'],
};

export async function decideMember(centerId: string, memberId: string, status: 'approved' | 'rejected' | 'removed', adminEmail: string): Promise<{ before: string; center: LearningCenter }> {
  const m = await centerMemberOf(centerId, memberId);
  if (!TRANSITIONS[status].includes(m.status as CenterMemberStatus)) throw new HttpError(409, 'bad_status', "Bu holatdan o'zgartirib bo'lmaydi");
  // shart bilan yangilanadi: parallel so'rov holatni o'zgartirib ulgurgan bo'lsa — 409
  const r = await prisma.centerMember.updateMany({ where: { id: m.id, centerId, status: m.status }, data: { status, decidedAt: new Date(), decidedBy: adminEmail } });
  if (!r.count) throw new HttpError(409, 'bad_status', "Holat o'zgargan — sahifani yangilang");
  const center = await prisma.learningCenter.findUniqueOrThrow({ where: { id: centerId } });
  if (status === 'approved' || status === 'rejected') {
    const ok = status === 'approved';
    await notify({
      userId: m.userId,
      kind: 'admin_message',
      text: {
        i18n: ok
          ? { uz: '<b>{center}</b> o\'quv markazi sizni o\'quvchi sifatida tasdiqladi.', ru: 'Учебный центр <b>{center}</b> подтвердил вас как ученика.', en: '<b>{center}</b> learning centre has confirmed you as a student.' }
          : { uz: '<b>{center}</b> o\'quv markazi so\'rovingizni rad etdi. Markazni to\'g\'ri tanlaganingizni tekshiring.', ru: 'Учебный центр <b>{center}</b> отклонил ваш запрос. Проверьте, правильно ли выбран центр.', en: '<b>{center}</b> learning centre declined your request. Please check that you chose the right centre.' },
      },
      params: { center: center.name },
      openApp: { label: 'btn_open', startParam: CENTER_START_PARAM },
    });
  }
  return { before: m.status, center };
}

/**
 * Markaz 30 kunlik Pro beradi. Shartlar: o'quvchi tasdiqlangan, markaz faol, shartnoma muddati o'tmagan,
 * amaldagi Pro'lar `proSeats` dan kam, o'quvchida hozir amaldagi markaz Pro'si yo'q (tugagach — yana mumkin).
 * Markaz va o'quvchi qatorlari qulflanadi: parallel so'rovlar o'rinlar sonidan oshib keta olmaydi.
 */
export async function grantCenterPro(centerId: string, memberId: string, adminEmail: string): Promise<{ grantId: string; endsAt: Date; proUntil: Date; userId: string }> {
  const m = await centerMemberOf(centerId, memberId);
  const res = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM learning_centers WHERE id = ${centerId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${m.userId} FOR UPDATE`;
    const now = new Date();
    const [center, member] = await Promise.all([tx.learningCenter.findUniqueOrThrow({ where: { id: centerId } }), tx.centerMember.findUniqueOrThrow({ where: { id: m.id } })]);
    if (member.centerId !== centerId || member.status !== 'approved') throw new HttpError(409, 'not_approved', "O'quvchi tasdiqlanmagan");
    if (!center.active) throw forbidden('center_inactive', 'Markaz faol emas');
    if (contractExpired(center)) throw forbidden('contract_expired', 'Shartnoma muddati tugagan');
    const used = await tx.centerProGrant.count({ where: { centerId, ...activeGrantWhere(now) } });
    if (used >= center.proSeats) throw new HttpError(409, 'no_seats', `Pro o'rinlari tugagan (${used}/${center.proSeats})`);
    const active = await tx.centerProGrant.findFirst({ where: { userId: m.userId, ...activeGrantWhere(now) }, select: { endsAt: true } });
    if (active) throw new HttpError(409, 'already_granted', 'Amaldagi Pro tugagach yana berish mumkin', { endsAt: active.endsAt.toISOString() });
    const proUntil = await grantBonusDays(m.userId, CENTER_PRO_DAYS, 'admin', tx);
    const endsAt = addDays(now, CENTER_PRO_DAYS);
    const g = await tx.centerProGrant.create({ data: { centerId, userId: m.userId, days: CENTER_PRO_DAYS, grantedBy: adminEmail, startsAt: now, endsAt } });
    return { grantId: g.id, endsAt, proUntil, userId: m.userId, centerName: center.name };
  });
  await notify({
    userId: res.userId,
    kind: 'admin_message',
    text: {
      i18n: {
        uz: '<b>{center}</b> o\'quv markazi sizga {days} kunlik <b>Pro</b> berdi. Pro {until} gacha amal qiladi.',
        ru: 'Учебный центр <b>{center}</b> подарил вам <b>Pro</b> на {days} дней. Pro действует до {until}.',
        en: '<b>{center}</b> learning centre gave you <b>Pro</b> for {days} days. Pro is active until {until}.',
      },
    },
    params: { center: res.centerName, days: CENTER_PRO_DAYS, until: tashkentToday(res.proUntil) },
    openApp: { label: 'btn_open', startParam: CENTER_START_PARAM },
  });
  return { grantId: res.grantId, endsAt: res.endsAt, proUntil: res.proUntil, userId: res.userId };
}

// ───────────── Orqada qolganlar, eslatma, Telegram hisobot (AI reja nazorati) ─────────────

const NUDGE_TTL = 36 * 3600;
const LINK_TTL = 600;

/** Markazning tasdiqlangan a'zolari: faol Pro maqsadi bo'yicha sur'at; orqada yoki 2+ kun o'tkazganlar ro'yxati. */
export async function centerBehind(centerId: string, today = tashkentToday()): Promise<CenterBehindRes> {
  const members = await prisma.centerMember.findMany({
    where: { centerId, status: 'approved' },
    include: { user: { select: { id: true, firstName: true, goals: { where: { active: true, proSince: { not: null }, examDate: { gt: today } }, orderBy: { createdAt: 'asc' } } } } },
  });
  const rows: CenterBehindRes['rows'] = [];
  let active = 0;
  for (const m of members) {
    let worst: CenterBehindRes['rows'][number] | null = null;
    for (const goal of m.user.goals) {
      const items = await prisma.planItem.findMany({ where: { goalId: goal.id }, select: { date: true, status: true } });
      const streak = await goalStreak(goal, today);
      const donePct = planDonePct(items as PaceItem[], goal.proSince, today);
      const summary = await toGoalSummary(goal, today, true);
      const s = EXAMS.find((e) => e.code === goal.examCode)?.scale;
      const status = paceStatus({ donePct, streak, predicted: summary.predicted, target: goal.target, scaleSpan: s ? s.max - s.min : 1 });
      const lastDone = items.filter((i) => i.status === 'done').map((i) => i.date).sort().at(-1) ?? null;
      const row = {
        memberId: m.id,
        name: m.fullName.trim() || m.user.firstName?.trim() || "O'quvchi",
        group: m.groupName,
        exam: EXAMS.find((e) => e.code === goal.examCode)?.short ?? goal.examCode.toUpperCase(),
        donePct,
        lastActive: lastDone,
        missedStreak: streak,
        status,
        predicted: summary.predictedDisplay,
        target: goal.examCode === 'ielts' ? goal.target.toFixed(1) : String(goal.target),
      };
      if (!worst || row.missedStreak > worst.missedStreak) worst = row;
    }
    if (!worst) continue;
    active++;
    if (worst.status === 'behind' || worst.missedStreak >= 2) rows.push(worst);
  }
  rows.sort((a, b) => b.missedStreak - a.missedStreak || a.donePct - b.donePct);
  const behind = rows.length;
  return { stats: { active, onTrack: active - behind, behind, missed3: rows.filter((r) => r.missedStreak >= 3).length }, rows };
}

/** Markaz «Eslatma yuborish»i: o'quvchiga kuniga bir marta (shu kungi nazorat xabari o'rnida). */
export async function nudgeMember(centerId: string, memberId: string, send: ControlSender = botSender, today = tashkentToday()): Promise<void> {
  const m = await centerMemberOf(centerId, memberId);
  if (m.status !== 'approved') throw new HttpError(409, 'not_approved', "O'quvchi tasdiqlanmagan");
  const u = await prisma.user.findUniqueOrThrow({ where: { id: m.userId }, select: { settings: true } });
  if (!readSettings(u.settings).notifications.reminders) throw new HttpError(409, 'notifications_off', "O'quvchi eslatmalarni o'chirib qo'ygan");
  const fresh = (await redis().set(keys.remind('center-nudge', `${memberId}:${today}`), '1', 'EX', NUDGE_TTL, 'NX')) === 'OK';
  if (!fresh || !(await planMessageAllowed(m.userId, 'center', today))) throw new HttpError(429, 'rate_limited', "Bugun eslatma yuborilgan");
  const center = await prisma.learningCenter.findUniqueOrThrow({ where: { id: centerId }, select: { name: true } });
  await send({ userId: m.userId, kind: 'center', text: renderText('uz', 'ctl_center_nudge', { center: center.name }) });
}

/** Markaz admini Telegram'ini bog'lash havolasi (bir martalik, 10 daqiqa). */
export async function centerTelegramLink(adminId: string): Promise<{ url: string; expiresAt: string }> {
  const token = randomBytes(16).toString('hex');
  await redis().set(`cadm:${token}`, adminId, 'EX', LINK_TTL);
  return { url: `https://t.me/${botUsername()}?start=cadm_${token}`, expiresAt: new Date(Date.now() + LINK_TTL * 1000).toISOString() };
}

/**
 * Bot `start=cadm_<token>`: admin hisobiga Telegram ID yoziladi (boshqa admindagi shu ID olib tashlanadi).
 * Bog'langan adminning roli qaytadi (bot xabari shunga qarab), bo'lmasa — null.
 */
export async function bindCenterAdmin(token: string, telegramId: bigint): Promise<string | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const key = `cadm:${token}`;
  const adminId = await redis().get(key);
  if (!adminId) return null;
  await redis().del(key);
  const a = await prisma.adminUser.findUnique({ where: { id: adminId }, select: { isActive: true, role: true } });
  if (!a?.isActive) return null;
  await prisma.$transaction([
    prisma.adminUser.updateMany({ where: { telegramId, id: { not: adminId } }, data: { telegramId: null } }),
    prisma.adminUser.update({ where: { id: adminId }, data: { telegramId } }),
  ]);
  return a.role;
}

export type DigestSender = (chatId: string, text: string) => Promise<void>;
const botDigest: DigestSender = async (chat, text) => {
  const { getBot } = await import('../bot/bot');
  await getBot()?.api.sendMessage(chat, text, { parse_mode: 'HTML', link_preview_options: { is_disabled: true } }).catch((err) => log.warn({ err }, 'center digest failed'));
};

/** 07:00–07:59: 3+ kun dars qilmagan o'quvchilar bo'lsa — Telegram ulangan markaz adminlariga bitta xabar. */
export async function centerDigestTick(now = new Date(), send: DigestSender = botDigest): Promise<number> {
  if (Number(tashkentClock(now).slice(0, 2)) !== 7) return 0;
  const today = tashkentToday(now);
  const centers = await prisma.learningCenter.findMany({ where: { active: true }, select: { id: true, name: true } });
  let n = 0;
  for (const c of centers) {
    const admins = await prisma.adminUser.findMany({ where: { centerId: c.id, role: 'center', isActive: true, telegramId: { not: null } }, select: { telegramId: true } });
    if (!admins.length) continue;
    // markaz kuniga bir marta tekshiriladi (og'ir hisob har 5 daqiqada qaytarilmasin)
    if ((await redis().set(keys.remind('center-digest', `${c.id}:${today}`), '1', 'EX', NUDGE_TTL, 'NX')) !== 'OK') continue;
    const rows = (await centerBehind(c.id, today)).rows.filter((r) => r.missedStreak >= 3);
    if (!rows.length) continue;
    const list = rows.slice(0, 15).map((r) => `• ${escapeHtml(r.name)}${r.group ? ` (${escapeHtml(r.group)})` : ''} — ${r.missedStreak} kun`).join('\n');
    const more = rows.length > 15 ? `\n… va yana ${rows.length - 15} ta` : '';
    const text = `📋 <b>${escapeHtml(c.name)}</b>: 3 va undan ko'p kun dars qilmaganlar — ${rows.length}\n\n${list}${more}\n\nBatafsil: admin panel → «Orqada qolganlar».`;
    for (const a of admins) await send(a.telegramId!.toString(), text);
    n++;
  }
  return n;
}
