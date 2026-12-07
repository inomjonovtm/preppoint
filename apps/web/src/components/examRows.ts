/**
 * Imtihon almashtirgichning sof mantiqi (DOM'siz — test qilish oson):
 *   examRows — har imtihon holati: maqsadi bor / qo'shsa bo'ladi / shu imtihon Pro'si kerak;
 *   scheduleFrom — yangi imtihon uchun kunlik vaqt, kunlar va eslatma joriy rejadan;
 *   daysLabel — «Du–Sha» yoki «Du, Ch, Ju».
 */
import { meHasExamPro, type ExamCode, type GoalSummary, type Me } from '@marra/shared';

export const SWITCH_EXAMS: ExamCode[] = ['sat', 'ielts', 'cefr'];

export type ExamRowState = 'goal' | 'add' | 'pro';
export interface ExamRow {
  exam: ExamCode;
  goal: GoalSummary | null;
  state: ExamRowState;
}

export function examRows(me: Pick<Me, 'goals' | 'isPro' | 'proExams'>): ExamRow[] {
  return SWITCH_EXAMS.map((exam) => {
    const goal = me.goals.find((g) => g.examCode === exam) ?? null;
    if (goal) return { exam, goal, state: 'goal' };
    // birinchi maqsad — tekin (daraja testi); keyingi imtihon — shu imtihon Pro'si bilan (server ham 402 qaytaradi)
    return { exam, goal: null, state: !me.goals.length || meHasExamPro(me, exam) ? 'add' : 'pro' };
  });
}

/** To'lovdan keyin: shu imtihon Pro'si bor, maqsadi hali yo'q — «X'ni qo'shish» qadamini ko'rsatish. */
export function readyToAdd(me: Pick<Me, 'goals' | 'isPro' | 'proExams'>, exam: ExamCode): boolean {
  return meHasExamPro(me, exam) && !me.goals.some((g) => g.examCode === exam);
}

export type Minutes = 20 | 40 | 60 | 90;
export interface Schedule {
  minutesPerDay: Minutes;
  studyDays: number[];
  reminderAt: string;
}
const MINUTES: Minutes[] = [20, 40, 60, 90];
export const DEFAULT_SCHEDULE: Schedule = { minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6], reminderAt: '19:00' };

/** Yangi imtihon jadvali: tanlangan imtihonning maqsadidan, bo'lmasa birinchi maqsaddan, bo'lmasa standart. */
export function scheduleFrom(goals: GoalSummary[], current: ExamCode): Schedule {
  const src = goals.find((g) => g.examCode === current) ?? goals[0];
  if (!src) return DEFAULT_SCHEDULE;
  const minutesPerDay = MINUTES.includes(src.minutesPerDay as Minutes) ? (src.minutesPerDay as Minutes) : DEFAULT_SCHEDULE.minutesPerDay;
  const studyDays = src.studyDays?.length ? [...src.studyDays].sort((a, b) => a - b) : DEFAULT_SCHEDULE.studyDays;
  const reminderAt = /^\d{2}:\d{2}$/.test(src.reminderAt ?? '') ? src.reminderAt : DEFAULT_SCHEDULE.reminderAt;
  return { minutesPerDay, studyDays, reminderAt };
}

const WEEK = ['', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

/** Ketma-ket kunlar — oraliq («Du–Sha»), har kuni — «har kuni», aks holda ro'yxat. */
export function daysLabel(days: number[]): string {
  const d = [...new Set(days)].filter((x) => x >= 1 && x <= 7).sort((a, b) => a - b);
  if (d.length === 7) return 'har kuni';
  if (!d.length) return '—';
  const contiguous = d.length >= 3 && d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  return contiguous ? `${WEEK[d[0]]}–${WEEK[d[d.length - 1]]}` : d.map((x) => WEEK[x]).join(', ');
}
