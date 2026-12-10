/**
 * Testlar (/tests, minimal v2, 2026-12-07): yechsa bo'ladigan testlar — toza qatorlar, turlar bo'yicha:
 *  1) Mock testlar (birinchi — daraja testi), 2) Mashq — mavzular (bo'lim/fan bo'yicha), 3) xatolar daftari va AI Speaking.
 * Har qatorda: nom, daqiqa va holat (yechilgan / yangi / davom etish / Pro). Imtihon — sarlavhadagi ExamChip;
 * Milliy fani — bitta qator (oyna). Mavzu ekrani (?topic=<id>) — darajalar bo'yicha mashqlar va bitta asosiy tugma.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { meHasExamPro, type AttemptView, type DrillView, type StatsRes, type SubjectView, type TestCard } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, ErrorBox, Spinner, levelName, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { Sheet } from '../components/controls';
import { CheckMark, Chevron } from '../components/icons';
import { useReviewSummary } from '../components/learn';
import { ExamChip } from '../components/examSwitch';
import { useLoad } from '../hooks';
import './tests.css';

type Lvl = 1 | 2 | 3;
interface Topic {
  key: string;
  title: string;
  group: string;
  tests: TestCard[];
  done: number;
}

const CEFR_ORDER = ['Listening', 'Reading', 'Writing', 'Speaking'];
const isDone = (t: TestCard) => !!t.lastAttemptId;

/** Mashq nomi mavzu ichida: mavzu, «Mashq:» va daraja belgisisiz qolgan qism (IELTS — matn nomi), bo'lmasa «1-mashq». */
function shortName(t: TestCard, n: number): string {
  let r = t.title.replace(/^Mashq:\s*/i, '').replace(/^CEFR\s+/, '');
  if (t.topicTitle) r = r.split(t.topicTitle).join(' ');
  r = r
    .replace(/(^|[^A-Za-z'])(oson|o['‘’ʻ]rta|qiyin)(?=[^A-Za-z]|$)/gi, '$1')
    .replace(/(^|[^A-Za-z0-9])(B1|B2|C1)(?=[^A-Za-z0-9]|$)/g, '$1')
    .replace(/(^|\s)mashq(?=\s|$)/gi, '$1')
    .replace(/[()]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s·:–-]+|[\s·:–-]+$/g, '')
    .trim();
  if (!r || /^\d+$/.test(r) || (t.topicTitle && t.topicTitle.toLowerCase().indexOf(r.toLowerCase()) === 0)) return `${n}-mashq`;
  return r;
}

/** Test holati (o'ngda): Pro qulfi, davom etish, yechilgan (eng yaxshi natija bilan) yoki yangi. */
function testStatus(t: TestCard): ReactNode {
  if (t.locked) return <span className="tl-pro">Pro</span>;
  if (t.inProgressAttemptId) return <span className="tl-s now">davom etish</span>;
  if (isDone(t)) return <span className="tl-s">yechilgan{t.best ? ` · ${t.best}` : ''}</span>;
  return <span className="tl-s">yangi</span>;
}

/** Mavzu holati: hammasi qulf — Pro; boshlangan — davom etish; bajarilganlar soni yoki yangi. */
function topicStatus(tp: Topic): ReactNode {
  if (tp.tests.every((t) => t.locked)) return <span className="tl-pro">Pro</span>;
  if (tp.tests.some((t) => t.inProgressAttemptId && !t.locked)) return <span className="tl-s now">davom etish</span>;
  if (tp.done === tp.tests.length) return <span className="tl-s">yechilgan</span>;
  if (tp.done > 0) return <span className="tl-s tnum">{tp.done} / {tp.tests.length}</span>;
  return <span className="tl-s">yangi</span>;
}

/** Ro'yxat qatori: chapda nom va qisqa izoh, o'ngda holat va belgi (current: true — tanlangan, false — belgisiz). */
function Row({ title, sub, end, onClick, to, disabled, current }: { title: ReactNode; sub?: ReactNode; end?: ReactNode; onClick?: () => void; to?: string; disabled?: boolean; current?: boolean }) {
  const body = (
    <>
      <span className="tl-l">
        <b>{title}</b>
        {sub ? <small>{sub}</small> : null}
      </span>
      {end}
      {current ? <CheckMark on /> : current === undefined ? <Chevron /> : null}
    </>
  );
  if (to)
    return (
      <Link to={to} className="tl-row" onClick={() => haptic('tap')}>
        {body}
      </Link>
    );
  return (
    <button type="button" className="tl-row" onClick={onClick} disabled={disabled} aria-current={current ? 'true' : undefined}>
      {body}
    </button>
  );
}

export function Tests() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const topicKey = sp.get('topic');
  // menyuda yo'q (Reja → Qo'shimcha mashq): ildizdan orqaga — Reja
  useBack(topicKey ? '/tests' : '/plan');
  const { me, exam, setExam } = useSession();
  const paywall = usePaywall();
  const { handle, toast } = useApiErrorHandler();
  const goalSubject = me.goals.find((g) => g.examCode === exam)?.subjectSlug ?? null;
  const variant = me.goals.find((g) => g.examCode === 'ielts')?.variant ?? null;
  const subjects = useLoad(() => api<SubjectView[]>(`/subjects?exam=${exam}`), [exam]);
  // ?subject=writing — AI ustozdagi «Writing tekshiruv» shu fan bilan ochadi
  const [subject, setSubject] = useState<string | null>(sp.get('subject'));
  useEffect(() => setSubject(exam === 'milliy' ? goalSubject ?? 'matematika' : sp.get('subject')), [exam, goalSubject]); // eslint-disable-line react-hooks/exhaustive-deps
  const [subjSheet, setSubjSheet] = useState(false);
  const q = `/tests?exam=${exam}${subject ? `&subject=${subject}` : ''}${exam === 'ielts' && variant ? `&variant=${variant}` : ''}`;
  const tests = useLoad(() => (exam === 'milliy' && !subject ? Promise.resolve(null) : api<TestCard[]>(q)), [q]);
  const goal = me.goals.find((g) => g.examCode === exam && (exam !== 'milliy' || g.subjectSlug === subject)) ?? null;
  const goalPro = !!goal && meHasExamPro(me, goal.examCode);
  const stats = useLoad(() => (goalPro && goal ? api<StatsRes>(`/stats?goalId=${goal.id}`).catch(() => null) : Promise.resolve(null)), [goalPro, goal?.id]);
  const [busy, setBusy] = useState<string | null>(null);
  const review = useReviewSummary();
  const reviewDue = review ? review.byExam?.find((b) => b.examCode === exam)?.due ?? 0 : 0;

  const setParams = (p: Record<string, string | null>, push = false) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(p)) {
      if (v === null) n.delete(k);
      else n.set(k, v);
    }
    setSp(n, { replace: !push });
  };

  const start = async (t: TestCard) => {
    haptic('tap');
    if (t.locked) return paywall('pro_required');
    if (t.inProgressAttemptId) return nav(`/play/${t.inProgressAttemptId}`);
    if (busy) return;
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

  /** Mavzu bo'yicha smart mashq: savollar o'quvchi darajasiga moslashadi (Pro). */
  const startDrill = async (topicId: string) => {
    haptic('tap');
    if (!goal || busy) return;
    if (!goalPro) return paywall('pro_required');
    setBusy('drill');
    try {
      const d = await api<DrillView>('/drills', { body: { goalId: goal.id, topicId } });
      nav(`/drill/${d.id}`);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(null);
    }
  };

  const subjTitle = useMemo(() => new Map((subjects.data ?? []).map((s) => [s.id, s.title])), [subjects.data]);
  const list = useMemo(() => tests.data ?? [], [tests.data]);
  const accuracy = useMemo(() => new Map((stats.data?.topics ?? []).map((t) => [t.title, t.accuracy])), [stats.data]);

  // mavzular: bo'lim/fan → mavzu → mashqlar (server tartibida)
  const topics = useMemo(() => {
    const by = new Map<string, Topic>();
    for (const t of list) {
      if (t.kind !== 'practice') continue;
      const key = t.topicId ?? 'other';
      const title = t.topicTitle ?? 'Boshqa mashqlar';
      const group = exam === 'cefr' ? (t.topicTitle ?? '').split(/[\s:]/)[0] || 'Mashqlar' : subjTitle.get(t.subjectId) ?? '';
      const x = by.get(key) ?? { key, title, group, tests: [], done: 0 };
      x.tests.push(t);
      if (isDone(t)) x.done++;
      by.set(key, x);
    }
    return [...by.values()];
  }, [list, exam, subjTitle]);
  const groups = useMemo(() => {
    const g: { name: string; topics: Topic[] }[] = [];
    for (const t of topics) {
      const same = g.find((x) => x.name === t.group);
      if (same) same.topics.push(t);
      else g.push({ name: t.group, topics: [t] });
    }
    // bo'limlar tartibi: fanlar ro'yxatidagidek (SAT: Math, keyin Reading & Writing); CEFR — ko'nikmalar tartibi
    const order = exam === 'cefr' ? CEFR_ORDER : (subjects.data ?? []).map((x) => x.title);
    const rank = (n: string) => (order.indexOf(n) < 0 ? 99 : order.indexOf(n));
    return g.sort((a, b) => rank(a.name) - rank(b.name));
  }, [topics, exam, subjects.data]);

  /** Tavsiya etilgan daraja: mavzu aniqligidan (Pro), bo'lmasa birinchi bajarilmagan daraja. */
  const recOf = (tp: Topic): Lvl | null => {
    const levels = [...new Set(tp.tests.map((t) => t.level).filter((l): l is Lvl => !!l))].sort();
    if (!levels.length) return null;
    const acc = accuracy.get(tp.title);
    if (typeof acc === 'number') {
      const want: Lvl = acc < 50 ? 1 : acc < 75 ? 2 : 3;
      return levels.reduce((b, l) => (Math.abs(l - want) < Math.abs(b - want) ? l : b), levels[0]);
    }
    return levels.find((l) => tp.tests.some((t) => t.level === l && !isDone(t))) ?? levels[levels.length - 1];
  };

  const curTopic = topicKey ? topics.find((t) => t.key === topicKey) ?? null : null;
  useEffect(() => {
    if (topicKey && tests.data && !curTopic) setParams({ topic: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicKey, tests.data, curTopic]);

  // ── Mavzu ekrani ──
  if (curTopic) {
    const rec = recOf(curTopic);
    const byLevel = ([1, 2, 3] as Lvl[]).map((l) => ({ l, tests: curTopic.tests.filter((t) => t.level === l) })).filter((x) => x.tests.length);
    const noLevel = curTopic.tests.filter((t) => !t.level);
    const open = (t: TestCard) => !isDone(t) && !t.locked;
    const next =
      curTopic.tests.find((t) => t.inProgressAttemptId && !t.locked) ??
      (rec ? curTopic.tests.find((t) => t.level === rec && open(t)) : undefined) ??
      curTopic.tests.find(open) ??
      (rec ? curTopic.tests.find((t) => t.level === rec && !t.locked) : undefined) ??
      null;
    const started = curTopic.done > 0 || curTopic.tests.some((t) => t.inProgressAttemptId);
    const allDone = curTopic.done === curTopic.tests.length;
    const back = () => {
      haptic('select');
      if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) nav(-1);
      else setParams({ topic: null });
    };
    const rows = (ts: TestCard[]) => (
      <div className="tl-card">
        {ts.map((t, n) => (
          <Row key={t.id} title={shortName(t, n + 1)} sub={`${t.minutes} daq`} end={testStatus(t)} disabled={busy === t.id} onClick={() => void start(t)} />
        ))}
      </div>
    );
    return (
      <div className="screen no-tab st tl">
        <button type="button" className="back" onClick={back}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
          Testlar
        </button>
        <div className="tl-title">
          <h1 className="page-t">{curTopic.title}</h1>
          <small className="tnum">{curTopic.tests.length} mashq{curTopic.done ? ` · ${curTopic.done} yechilgan` : ''}</small>
        </div>
        {goal && curTopic.key !== 'other' && (
          <div className="tl-smart">
            <button type="button" className="btn btn-primary" disabled={busy === 'drill'} onClick={() => void startDrill(curTopic.key)}>
              Smart mashq
            </button>
            <small>8 ta savol. Har javobdan keyin qiyinlik sizga moslashadi.</small>
          </div>
        )}
        {next && (
          <button type="button" className={goal && curTopic.key !== 'other' ? 'btn btn-outline tl-go2' : 'tl-go'} disabled={busy === next.id} onClick={() => void start(next)}>
            {next.inProgressAttemptId || (started && !allDone) ? 'Testni davom ettirish' : allDone ? 'Testni qayta yechish' : "To'liq testni boshlash"}
          </button>
        )}
        {byLevel.map(({ l, tests: ts }) => (
          <section key={l} className="tl-sec" aria-label={levelName(l, exam)}>
            <h2 className="tl-h">
              {levelName(l, exam)}
              {byLevel.length > 1 && l === rec && <span className="rec">tavsiya</span>}
            </h2>
            {rows(ts)}
          </section>
        ))}
        {noLevel.length > 0 && rows(noLevel)}
        {toast}
      </div>
    );
  }

  // ── Ro'yxat ──
  const milliySubjects = (subjects.data ?? []).filter((s) => !s.hidden || s.slug === subject || s.slug === goalSubject);
  const curSubject = (subjects.data ?? []).find((s) => s.slug === subject) ?? null;
  // daraja testi birinchi, keyin mocklar (server tartibida)
  const mocks = [...list.filter((t) => t.kind === 'diagnostic'), ...list.filter((t) => t.kind === 'mock')];
  const showSubject = exam === 'milliy' && milliySubjects.length > 1;
  const steer = exam === 'milliy' && curSubject?.steerTo === 'cefr';
  const reviewTotal = review?.total ?? 0;
  const showReview = reviewDue > 0 || reviewTotal > 0;
  const showSpeaking = exam === 'ielts' || exam === 'cefr';

  return (
    <div className="screen no-tab st tl">
      <BackLink to="/plan" />
      <div className="tl-head">
        <h1 className="page-t">Testlar</h1>
        <ExamChip />
      </div>
      {(showSubject || steer) && (
        <div className="tl-card">
          {showSubject && (
            <button type="button" className="tl-row" aria-haspopup="dialog" onClick={() => (haptic('tap'), setSubjSheet(true))}>
              <span className="tl-l"><b>Fan</b></span>
              <span className="tl-s">{curSubject?.title ?? 'Tanlash'}</span>
              <Chevron />
            </button>
          )}
          {/* Ingliz tili milliy sertifikati Multilevel formatida — CEFR testlariga o'tish */}
          {steer && (
            <button type="button" className="tl-row" onClick={() => (haptic('select'), setExam('cefr'))}>
              <span className="tl-l">
                <b>CEFR Multilevel testlari</b>
                <small>Ingliz tili sertifikati shu formatda</small>
              </span>
              <Chevron />
            </button>
          )}
        </div>
      )}
      {tests.error && <ErrorBox error={tests.error} retry={tests.reload} />}
      {!tests.data && !tests.error && <Spinner />}
      {tests.data && mocks.length === 0 && topics.length === 0 && <p className="tl-note">Bu bo'limda testlar tez orada qo'shiladi.</p>}
      {tests.data && mocks.length > 0 && (
        <section className="tl-sec" aria-label={exam === 'cefr' ? "To'liq testlar" : 'Mock testlar'}>
          <h2 className="tl-h">{exam === 'cefr' ? "To'liq testlar" : 'Mock testlar'}</h2>
          <div className="tl-card">
            {mocks.map((t) => (
              <Row key={t.id} title={t.kind === 'diagnostic' ? 'Daraja testi' : t.title} sub={`${t.minutes} daq`} end={testStatus(t)} disabled={busy === t.id} onClick={() => void start(t)} />
            ))}
          </div>
        </section>
      )}
      {tests.data &&
        groups.map((g) => (
          <section key={g.name || 'all'} className="tl-sec" aria-label={groups.length > 1 && g.name ? `Mashq · ${g.name}` : 'Mashq'}>
            <h2 className="tl-h">
              Mashq
              {groups.length > 1 && g.name && <span>{g.name}</span>}
            </h2>
            <div className="tl-card">
              {g.topics.map((tp) => (
                <Row key={tp.key} title={tp.title} sub={`${tp.tests.length} mashq`} end={topicStatus(tp)} onClick={() => (haptic('tap'), setParams({ topic: tp.key }, true))} />
              ))}
            </div>
          </section>
        ))}
      {tests.data && (showReview || showSpeaking) && (
        <div className="tl-card">
          {showReview && (
            <Row
              to={reviewDue > 0 ? `/review?exam=${exam}` : '/review'}
              title="Xatolar daftari"
              end={<span className={`tl-s tnum${reviewDue > 0 ? ' now' : ''}`}>{reviewDue > 0 ? `${reviewDue} ta takrorlash` : `${reviewTotal} ta savol`}</span>}
            />
          )}
          {showSpeaking && (
            <Row to={exam === 'cefr' ? '/speaking?exam=cefr' : '/speaking'} title="AI Speaking imtihoni" end={meHasExamPro(me, exam) ? undefined : <span className="tl-pro">Pro</span>} />
          )}
        </div>
      )}
      {subjSheet && (
        <Sheet onClose={() => setSubjSheet(false)} label="Fan">
          <div className="title">Fan</div>
          <div className="tl-card tl-sheet">
            {milliySubjects.map((s) => (
              <Row
                key={s.slug}
                title={s.title}
                sub={`${s.testCount} ta test`}
                current={s.slug === subject}
                onClick={() => (haptic('select'), setSubject(s.slug), setParams({ topic: null }), setSubjSheet(false))}
              />
            ))}
          </div>
        </Sheet>
      )}
      {toast}
    </div>
  );
}
