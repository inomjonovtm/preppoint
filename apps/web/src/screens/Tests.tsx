import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AttemptView, ExamCode, SubjectView, TestCard } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, Spinner, TabBar, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { useLoad } from '../hooks';

const KIND_TITLE: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock testlar", practice: "Mavzu bo'yicha mashqlar" };

export function Tests() {
  useBack(null);
  const nav = useNavigate();
  const { me, exam, setExam } = useSession();
  const paywall = usePaywall();
  const { handle, toast } = useApiErrorHandler();
  const goalSubject = me.goals.find((g) => g.examCode === exam)?.subjectSlug ?? null;
  const variant = me.goals.find((g) => g.examCode === 'ielts')?.variant ?? null;
  const subjects = useLoad(() => api<SubjectView[]>(`/subjects?exam=${exam}`), [exam]);
  const [subject, setSubject] = useState<string | null>(null);
  useEffect(() => setSubject(exam === 'milliy' ? goalSubject ?? 'matematika' : null), [exam, goalSubject]);
  const q = `/tests?exam=${exam}${subject ? `&subject=${subject}` : ''}${exam === 'ielts' && variant ? `&variant=${variant}` : ''}`;
  const tests = useLoad(() => api<TestCard[]>(q), [q]);
  const [busy, setBusy] = useState<string | null>(null);

  const start = async (t: TestCard) => {
    haptic('tap');
    if (t.locked) return paywall('pro_required');
    if (t.inProgressAttemptId) return nav(`/play/${t.inProgressAttemptId}`);
    setBusy(t.id);
    try {
      const a = await api<AttemptView>(`/tests/${t.id}/start`, { body: {} });
      nav(`/play/${a.id}`);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(null);
    }
  };

  const groups = (['diagnostic', 'mock', 'practice'] as const).map((k) => ({ k, list: (tests.data ?? []).filter((t) => t.kind === k) }));
  return (
    <div className="screen">
      <div className="title">Testlar</div>
      <div className="chips">
        {(['sat', 'ielts', 'milliy'] as ExamCode[]).map((e) => (
          <button key={e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), setExam(e))}>{EXAM_SHORT[e]}</button>
        ))}
      </div>
      {exam === 'milliy' && subjects.data && (
        <div className="chips">
          {subjects.data.map((s) => (
            <button key={s.slug} className={`chip${subject === s.slug ? ' on' : ''}`} onClick={() => (haptic('select'), setSubject(s.slug))}>{s.title}</button>
          ))}
        </div>
      )}
      {tests.error && <ErrorBox error={tests.error} retry={tests.reload} />}
      {!tests.data && !tests.error && <Spinner />}
      {tests.data && tests.data.length === 0 && <div className="card mut">Bu bo'limda testlar tez orada qo'shiladi.</div>}
      {groups.filter((g) => g.list.length).map((g) => (
        <div key={g.k} className="stack8">
          <div className="h" style={{ fontSize: 15 }}>{KIND_TITLE[g.k]}</div>
          {g.list.map((t) => (
            <button key={t.id} className="row-card" onClick={() => start(t)} disabled={busy === t.id}>
              <span>
                <b>{t.title}</b>
                <span className="sub">{t.questionCount} savol · {t.minutes} daqiqa{t.inProgressAttemptId ? ' · davom etmoqda' : ''}</span>
              </span>
              {t.locked ? <span className="pill ink">Pro</span> : t.best ? <span className="pill lime">{t.best}</span> : t.inProgressAttemptId ? <span className="pill accent">Davom etish</span> : <span className="go">→</span>}
            </button>
          ))}
        </div>
      ))}
      {me.goals.length > 0 && (
        <button className="btn btn-outline" onClick={() => nav('/stats')}>Statistika</button>
      )}
      {toast}
      <TabBar />
    </div>
  );
}
