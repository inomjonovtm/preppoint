import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AttemptView, ExamCode, SubjectView, TestCard } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, SecHead, Spinner, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { KindIcon } from './Home';
import { Chevron, IcCards, IcRepeat } from '../components/icons';
import { reviewMinutes, useReviewSummary } from '../components/learn';
import { useLoad } from '../hooks';
import { SpeakingEntryCard } from './speaking/EntryCard';

const KIND_TITLE: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock testlar", practice: "Mavzu bo'yicha mashqlar" };
/** CEFR Multilevel: to'liq test — 4 ko'nikma, mashqlar — ko'nikma bo'yicha. */
const KIND_TITLE_CEFR: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq Multilevel testlar", practice: "Ko'nikma bo'yicha mashqlar" };

function Status({ t }: { t: TestCard }) {
  if (t.locked) return <span className="pill ink">Pro</span>;
  if (t.inProgressAttemptId) return <span className="pill accent">Davom etish</span>;
  if (t.best) return <span className="pill lime">Eng yaxshi: {t.best}</span>;
  return <span className="go" aria-label="Boshlash"><Chevron /></span>;
}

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
  const review = useReviewSummary();
  const reviewDue = review ? review.byExam?.find((b) => b.examCode === exam)?.due ?? 0 : 0;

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
    <div className="screen st">
      <div className="page-h">
        <h1 className="page-t">Testlar</h1>
        <div className="chips" role="group" aria-label="Imtihon">
          {(['sat', 'ielts', 'milliy', 'cefr'] as ExamCode[]).map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), setExam(e))}>{EXAM_SHORT[e]}</button>
          ))}
        </div>
      </div>
      {exam === 'milliy' && subjects.data && (
        <div className="chips" role="group" aria-label="Fan">
          {subjects.data.filter((s) => !s.hidden || s.slug === subject || s.slug === goalSubject).map((s) => (
            <button key={s.slug} type="button" aria-pressed={subject === s.slug} className={`chip${subject === s.slug ? ' on' : ''}`} onClick={() => (haptic('select'), setSubject(s.slug))}>{s.title}</button>
          ))}
        </div>
      )}
      {exam === 'milliy' && subjects.data?.find((s) => s.slug === subject)?.steerTo === 'cefr' && (
        <div className="steer">
          <span>
            <b>Chet tili sertifikati — CEFR Multilevel</b>
            <span>Ingliz tili milliy sertifikati Multilevel formatida topshiriladi: Listening, Reading, Writing va Speaking.</span>
          </span>
          <button type="button" className="btn btn-ink btn-sm" onClick={() => (haptic('select'), setExam('cefr'))}>CEFR testlari</button>
        </div>
      )}
      {(exam === 'ielts' || exam === 'cefr') && <SpeakingEntryCard exam={exam} />}
      <div className="learn-rows" aria-label="Takrorlash va lug'at">
        <Link to={reviewDue ? `/review?exam=${exam}` : '/review'} className="learn-row" onClick={() => haptic('tap')}>
          <span className={`ic${reviewDue ? '' : ' plain'}`} aria-hidden><IcRepeat /></span>
          <span className="tc-body">
            <span className="tc-t">Xatolar daftari</span>
            <span className="tc-s">{review === null ? "Xato qilgan savollaringizni qayta yeching" : reviewDue ? `Bugun ${reviewDue} ta savol · ~${reviewMinutes(reviewDue)} daqiqa` : review.total ? `Bugun takrorlash yo'q · ${review.total} ta savol daftarda` : "Testdagi xatolar shu yerga tushadi"}</span>
          </span>
          {reviewDue ? <span className="pill accent">{reviewDue}</span> : <span className="go" aria-hidden><Chevron /></span>}
        </Link>
        <Link to="/vocab" className="learn-row" onClick={() => haptic('tap')}>
          <span className="ic plain" aria-hidden><IcCards /></span>
          <span className="tc-body">
            <span className="tc-t">Lug'at kartochkalari</span>
            <span className="tc-s">{EXAM_SHORT[exam]} so'zlari · kuniga 10 daqiqa</span>
          </span>
          <span className="go" aria-hidden><Chevron /></span>
        </Link>
        <Link to="/vocab/my" className="learn-row" onClick={() => haptic('tap')}>
          <span className="ic plain" aria-hidden><IcRepeat /></span>
          <span className="tc-body">
            <span className="tc-t">Mening so'zlarim</span>
            <span className="tc-s">O'rgangan so'zlaringiz — qayta takrorlash va mashq</span>
          </span>
          <span className="go" aria-hidden><Chevron /></span>
        </Link>
      </div>
      {tests.error && <ErrorBox error={tests.error} retry={tests.reload} />}
      {!tests.data && !tests.error && <Spinner />}
      {tests.data && tests.data.length === 0 && <div className="card mut">Bu bo'limda testlar tez orada qo'shiladi.</div>}
      {groups.filter((g) => g.list.length).map((g) => (
        <section key={`${q}-${g.k}`} className="stack8" aria-labelledby={`tg-${g.k}`}>
          <SecHead id={`tg-${g.k}`} title={(exam === 'cefr' ? KIND_TITLE_CEFR : KIND_TITLE)[g.k]}>
            <span className="small mut">{g.list.length} ta</span>
          </SecHead>
          <div className="tgrid">
            {g.list.map((t) => (
              <button key={t.id} type="button" className="tcard" onClick={() => start(t)} disabled={busy === t.id}>
                <span className={`ic${t.kind === 'practice' ? ' plain' : ''}`} aria-hidden><KindIcon kind={t.kind} /></span>
                <span className="tc-body">
                  <span className="tc-t">{t.title}</span>
                  <span className="tc-s">{t.questionCount} savol · {t.minutes} daqiqa{t.inProgressAttemptId ? ' · davom etmoqda' : ''}</span>
                </span>
                <span className="tc-end"><Status t={t} /></span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {toast}
    </div>
  );
}
