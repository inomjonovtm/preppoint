/**
 * Imtihon almashtirgich — hamma joyda bitta: Bosh sahifa va Reja tepasida «IELTS ▾» tugmasi, kompyuterda chap menyu
 * tepasida. Bosilganda «Imtihonlarim» oynasi: har imtihonning holati ochiq yozilgan —
 *   • maqsadi bor → maqsad, sana, qolgan kun; bir bosishda o'tadi;
 *   • maqsadi yo'q, qo'shsa bo'ladi → «Qo'shish»: qisqa forma (/add-exam/:exam — maqsad va sana, xolos);
 *   • shu imtihon Pro'si kerak → «Pro kerak», to'lov oynasi.
 * Onboarding (hamma savollar) — faqat birinchi kirishda.
 */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cefrLevel, cefrLevelLabel, meHasExamPro, type ExamCode, type GoalSummary, type Me } from '@marra/shared';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { Sheet } from './controls';
import { EXAM_SHORT, fmtDayStr, usePaywall } from './ui';

export const SWITCH_EXAMS: ExamCode[] = ['sat', 'ielts', 'cefr'];
const EXAM_FULL: Record<ExamCode, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy sertifikat', cefr: 'CEFR Multilevel' };

const goalTarget = (g: GoalSummary) => (g.examCode === 'ielts' ? g.target.toFixed(1) : g.examCode === 'cefr' ? cefrLevelLabel(cefrLevel(g.target)) : String(g.target));

type Row = { exam: ExamCode; goal: GoalSummary | null; state: 'goal' | 'add' | 'pro' };

/** Har imtihon uchun holat (komponentdan tashqarida ham sinash oson). */
export function examRows(me: Me): Row[] {
  return SWITCH_EXAMS.map((exam) => {
    const goal = me.goals.find((g) => g.examCode === exam) ?? null;
    if (goal) return { exam, goal, state: 'goal' };
    // birinchi maqsad — tekin (daraja testi); keyingi imtihon — shu imtihon Pro'si bilan (server ham 402 qaytaradi)
    return { exam, goal: null, state: !me.goals.length || meHasExamPro(me, exam) ? 'add' : 'pro' };
  });
}

/** Imtihonni tanlash mantiqi — tugma, chap menyu va Profil uchun bitta. */
export function useExamPick() {
  const { me, setExam } = useSession();
  const nav = useNavigate();
  const loc = useLocation();
  const paywall = usePaywall();
  return (r: Row) => {
    haptic('select');
    if (r.goal) {
      setExam(r.exam);
      if (loc.pathname.startsWith('/plan/')) nav(`/plan/${r.goal.id}`, { replace: true });
      return;
    }
    if (r.state === 'pro') return paywall('direction_pro', r.exam);
    nav(!me.onboarded && !me.goals.length ? '/onboarding' : `/add-exam/${r.exam}`);
  };
}

export function ExamSheet({ onClose }: { onClose: () => void }) {
  const { me, exam } = useSession();
  const pick = useExamPick();
  return (
    <Sheet onClose={onClose} label="Imtihonlarim" className="xs-sheet">
      <div className="title">Imtihonlarim</div>
      <p className="xs-sub">Har imtihonning o'z rejasi bor. Tanlaganingizda Bosh sahifa va Reja shu imtihonga o'tadi.</p>
      <div className="xs-list">
        {examRows(me).map((r) => {
          const on = r.exam === exam && !!r.goal;
          return (
            <button
              key={r.exam}
              type="button"
              className={`xs-row ${r.exam}${on ? ' on' : ''}`}
              aria-current={on ? 'true' : undefined}
              onClick={() => (onClose(), pick(r))}
            >
              <i className="xs-dot" aria-hidden />
              <span className="xs-txt">
                <b>{EXAM_FULL[r.exam]}</b>
                <small>
                  {r.goal
                    ? `Maqsad ${goalTarget(r.goal)} · ${fmtDayStr(r.goal.examDate)} · ${r.goal.daysLeft} kun`
                    : r.state === 'add'
                      ? 'Maqsad va sanani tanlaysiz — 1 daqiqa'
                      : `Qo'shish uchun ${EXAM_SHORT[r.exam]} Pro kerak`}
                </small>
              </span>
              <span className={`xs-act ${on ? 'cur' : r.state}`}>{on ? 'Hozir' : r.goal ? "O'tish" : r.state === 'add' ? "+ Qo'shish" : 'Pro'}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

/** «IELTS ▾» — joriy imtihon; bosilganda «Imtihonlarim». */
export function ExamChip({ dark }: { dark?: boolean }) {
  const { me, exam } = useSession();
  const [open, setOpen] = useState(false);
  const goal = me.goals.find((g) => g.examCode === exam) ?? null;
  return (
    <>
      <button type="button" className={`xs-chip ${exam}${dark ? ' dark' : ''}`} aria-haspopup="dialog" onClick={() => (haptic('tap'), setOpen(true))}>
        <i className="xs-dot" aria-hidden />
        <span className="xs-chip-t">
          <small>Imtihon</small>
          <b>{goal ? `${EXAM_SHORT[exam]} · ${goalTarget(goal)}` : EXAM_SHORT[exam]}</b>
        </span>
        <svg className="xs-caret" width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <ExamSheet onClose={() => setOpen(false)} />}
    </>
  );
}
