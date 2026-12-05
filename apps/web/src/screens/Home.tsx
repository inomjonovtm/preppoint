import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AttemptView, ExamCode, PlanItemView, TodayGoal, TodayRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, Spinner, TabBar, fmtDayStr, useApiErrorHandler, usePaywall, useBack } from '../components/ui';
import { useLoad } from '../hooks';

const KIND_LABEL: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq', review: 'Takrorlash' };

export function TaskRow({ item, first, onOpen }: { item: PlanItemView; first?: boolean; onOpen: (i: PlanItemView) => void }) {
  const done = item.status === 'done';
  return (
    <button className="row-card" style={done ? { opacity: 0.5 } : undefined} onClick={() => onOpen(item)}>
      <span>
        <b>{item.title}</b>
        <span className="sub">{done ? 'Bajarildi' : item.locked ? `Pro · ${item.minutes} daqiqa` : `${item.minutes} daqiqa${item.kind === 'mock' ? " · to'liq mock" : ''}`}</span>
      </span>
      <span className={`go${done ? ' done' : first ? ' on' : ''}`}>{done ? '✓' : '→'}</span>
    </button>
  );
}

/** Reja elementini ochish: test boshlanadi (yoki natija ko'rsatiladi); qulf bo'lsa — Pro oynasi. */
export function useOpenItem() {
  const nav = useNavigate();
  const paywall = usePaywall();
  const { handle, toast } = useApiErrorHandler();
  const [busy, setBusy] = useState(false);
  const open = async (i: PlanItemView) => {
    if (busy) return;
    haptic('tap');
    if (i.status === 'done' && i.attemptId) return nav(`/result/${i.attemptId}`);
    if (i.locked) return paywall('plan_locked');
    if (!i.testId) return nav('/tests');
    setBusy(true);
    try {
      const a = await api<AttemptView>(`/tests/${i.testId}/start`, { body: { planItemId: i.id } });
      nav(`/play/${a.id}`);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  return { open, toast };
}

function ResultCard({ g }: { g: TodayGoal }) {
  const goal = g.goal;
  const scale = goal.examCode === 'sat' ? [400, 1600] : goal.examCode === 'ielts' ? [0, 9] : [0, 100];
  const pct = goal.lastScore === null ? 0 : Math.min(100, Math.max(4, ((goal.lastScore - scale[0]) / (goal.target - scale[0])) * 100));
  const targetLabel = goal.examCode === 'ielts' ? goal.target.toFixed(1) : String(goal.target);
  return (
    <Link to={`/plan/${goal.id}`} className="result" style={{ textDecoration: 'none', display: 'block' }}>
      <small>{goal.lastScore === null ? goal.subjectTitle : `Oxirgi natija · ${goal.subjectTitle}`}</small>
      <div className="n">
        {goal.lastScoreDisplay ? <b>{goal.lastScoreDisplay}</b> : <b style={{ fontSize: 30, letterSpacing: -1 }}>Hali natija yo'q</b>}
        <span>maqsad {targetLabel}</span>
      </div>
      <div className="track"><i style={{ width: `${pct}%` }} /></div>
      <div className="between small" style={{ marginTop: 10, fontWeight: 500 }}>
        <span>Imtihongacha {goal.daysLeft} kun</span>
        <span>{g.nextMock ? `Keyingi mock: ${fmtDayStr(g.nextMock)}` : 'Butun reja →'}</span>
      </div>
    </Link>
  );
}

export function Home() {
  useBack(null);
  const { me, exam, setExam } = useSession();
  const s = useLoad(() => api<TodayRes>('/today'), []);
  const { open, toast } = useOpenItem();
  const nav = useNavigate();
  const exams = [...new Set(me.goals.map((g) => g.examCode))] as ExamCode[];
  return (
    <div className="screen">
      <div className="hi">Salom, {me.firstName ?? "do'stim"}</div>
      {exams.length > 0 && (
        <div className="chips">
          {(['sat', 'ielts', 'milliy'] as ExamCode[]).map((e) => (
            <button key={e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), exams.includes(e) ? setExam(e) : nav('/onboarding'))}>
              {EXAM_SHORT[e]}
            </button>
          ))}
        </div>
      )}
      {s.error && <ErrorBox error={s.error} retry={s.reload} />}
      {!s.data && !s.error && <Spinner />}
      {s.data && (() => {
        const goals = s.data.goals.filter((g) => g.goal.examCode === exam);
        if (!s.data.goals.length)
          return (
            <div className="card stack8">
              <div className="h">Reja yo'q</div>
              <p className="mut" style={{ margin: 0 }}>Imtihon va sanani tanlang — 2 daqiqada reja tuzamiz.</p>
              <Link className="btn btn-primary" to="/onboarding">Reja tuzish</Link>
            </div>
          );
        return goals.map((g) => {
          const items = [...g.items].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done'));
          const firstTodo = items.findIndex((i) => i.status === 'todo');
          return (
            <div key={g.goal.id} className="stack">
              <ResultCard g={g} />
              <div className="between">
                <div className="h">Bugun{goals.length > 1 ? ` · ${g.goal.subjectTitle}` : ''}</div>
                <Link to={`/plan/${g.goal.id}`} className="small" style={{ fontWeight: 700 }}>Butun reja</Link>
              </div>
              {items.length === 0 ? (
                <div className="card mut">Bugun reja bo'yicha vazifa yo'q. Dam oling yoki <Link to="/tests">mashq qiling</Link>.</div>
              ) : (
                items.map((i, n) => <TaskRow key={i.id} item={i} first={n === firstTodo} onOpen={open} />)
              )}
            </div>
          );
        });
      })()}
      {toast}
      <TabBar />
    </div>
  );
}

export { KIND_LABEL };
