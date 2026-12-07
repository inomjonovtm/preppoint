/**
 * Testlar: «Mavzular | Mock testlar». Mavzular — bo'lim/fan bo'yicha guruhlangan mavzular (har biri: mashqlar soni,
 * bajarilgani va tavsiya etilgan daraja); mavzu ekrani (?topic=<id>) — 3 daraja × mashqlar va «Davom etish».
 * Mock testlar (?tab=mock) — daraja testi va to'liq mocklar. Takrorlash va AI Speaking — ixcham qatorlar.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { meHasExamPro, type AttemptView, type ExamCode, type StatsRes, type SubjectView, type TestCard } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, EXAM_SHORT, ErrorBox, ListRow, Seg, Spinner, levelName, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { Sheet } from '../components/controls';
import { CheckMark } from '../components/icons';
import { reviewMinutes, useReviewSummary } from '../components/learn';
import { useLoad } from '../hooks';

type Lvl = 1 | 2 | 3;
interface Topic {
  key: string;
  title: string;
  group: string;
  tests: TestCard[];
  done: number;
}

const ALL_EXAMS: ExamCode[] = ['sat', 'ielts', 'cefr'];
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

/** Mashq holati (o'ngda): Pro qulfi, davom etayotgan, bajarilgan (eng yaxshi natija) yoki o'q (undefined). */
function testEnd(t: TestCard, mock = false) {
  if (t.locked) return <span className="pill ink">Pro</span>;
  if (t.inProgressAttemptId) return <span className="pill accent">Davom etish</span>;
  if (isDone(t)) return t.best ? <span className="pill lime">{mock ? `Bajarilgan · ${t.best}` : t.best}</span> : mock ? <span className="pill lime">Bajarilgan</span> : <CheckMark on />;
  return undefined;
}

export function Tests() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const topicKey = sp.get('topic');
  const tab: 'topics' | 'mock' = sp.get('tab') === 'mock' ? 'mock' : 'topics';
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
  const recOf = (tp: Topic): { level: Lvl; fromAcc: boolean } | null => {
    const levels = [...new Set(tp.tests.map((t) => t.level).filter((l): l is Lvl => !!l))].sort();
    if (!levels.length) return null;
    const acc = accuracy.get(tp.title);
    if (typeof acc === 'number') {
      const want: Lvl = acc < 50 ? 1 : acc < 75 ? 2 : 3;
      const near = levels.reduce((b, l) => (Math.abs(l - want) < Math.abs(b - want) ? l : b), levels[0]);
      return { level: near, fromAcc: true };
    }
    const open = levels.find((l) => tp.tests.some((t) => t.level === l && !isDone(t)));
    return { level: open ?? levels[levels.length - 1], fromAcc: false };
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
      (rec ? curTopic.tests.find((t) => t.level === rec.level && open(t)) : undefined) ??
      curTopic.tests.find(open) ??
      (rec ? curTopic.tests.find((t) => t.level === rec.level && !t.locked) : undefined) ??
      null;
    const started = curTopic.done > 0 || curTopic.tests.some((t) => t.inProgressAttemptId);
    const allDone = curTopic.done === curTopic.tests.length;
    const back = () => {
      haptic('select');
      if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) nav(-1);
      else setParams({ topic: null });
    };
    return (
      <div className="screen st s-narrow">
        <button type="button" className="back" onClick={back}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
          Testlar
        </button>
        <div className="s-topic-h">
          <h1 className="page-t">{curTopic.title}</h1>
          <div className="row">
            <span>{curTopic.tests.length} mashq{curTopic.done ? ` · ${curTopic.done} tasi bajarilgan` : ''}</span>
            {rec && <span className={`pill${rec.fromAcc ? ' lime' : ''}`}>{rec.fromAcc ? 'Sizga: ' : ''}{levelName(rec.level, exam)}</span>}
          </div>
        </div>
        {next && (
          <button type="button" className="btn btn-ink s-cta" disabled={busy === next.id} onClick={() => start(next)}>
            {next.inProgressAttemptId || (started && !allDone) ? 'Davom etish' : allDone ? 'Yana mashq qilish' : 'Boshlash'}
          </button>
        )}
        {byLevel.map(({ l, tests: ts }) => (
          <section key={l} className="stack8" aria-label={levelName(l, exam)}>
            <div className="s-gh" style={{ marginBottom: 0 }}>{levelName(l, exam)}</div>
            <div className="s-list">
              {ts.map((t, n) => (
                <ListRow key={t.id} title={shortName(t, n + 1)} sub={`${t.questionCount} savol · ${t.minutes} daqiqa`} end={testEnd(t)} disabled={busy === t.id} onClick={() => start(t)} />
              ))}
            </div>
          </section>
        ))}
        {noLevel.length > 0 && (
          <div className="s-list">
            {noLevel.map((t, n) => (
              <ListRow key={t.id} title={shortName(t, n + 1)} sub={`${t.questionCount} savol · ${t.minutes} daqiqa`} end={testEnd(t)} disabled={busy === t.id} onClick={() => start(t)} />
            ))}
          </div>
        )}
        {toast}
      </div>
    );
  }

  // ── Ro'yxat ──
  const goalExams = [...new Set(me.goals.map((g) => g.examCode))];
  const switchExams = goalExams.length === 0 ? ALL_EXAMS : goalExams.indexOf(exam) >= 0 ? goalExams : [...goalExams, exam];
  const milliySubjects = (subjects.data ?? []).filter((s) => !s.hidden || s.slug === subject || s.slug === goalSubject);
  const curSubject = (subjects.data ?? []).find((s) => s.slug === subject) ?? null;
  const mocks = list.filter((t) => t.kind === 'diagnostic' || t.kind === 'mock');
  const extras = [
    reviewDue > 0 && <ListRow key="rv" to={`/review?exam=${exam}`} title={`Takrorlash · ${reviewDue} ta xato`} sub={`~${reviewMinutes(reviewDue)} daqiqa · xatolar daftari`} end={<span className="pill accent">{reviewDue}</span>} />,
    (exam === 'ielts' || exam === 'cefr') && (
      <ListRow key="sp" to={exam === 'cefr' ? '/speaking?exam=cefr' : '/speaking'} title="AI Speaking imtihoni" sub="Ovozli imtihonchi va batafsil baho" end={meHasExamPro(me, exam) ? undefined : <span className="pill lime">Pro</span>} />
    ),
  ].filter(Boolean);

  return (
    <div className="screen st s-narrow">
      <BackLink to="/plan" />
      <div className="page-h">
        <h1 className="page-t">
          <small>{exam === 'milliy' && curSubject ? `Milliy · ${curSubject.title}` : EXAM_SHORT[exam]}</small>
          Testlar
        </h1>
      </div>
      {switchExams.length > 1 && (
        <div className="s-switch" role="group" aria-label="Imtihon">
          {switchExams.map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} onClick={() => (haptic('select'), setExam(e), setParams({ topic: null }))}>
              <i className={e} aria-hidden />
              {EXAM_SHORT[e]}
            </button>
          ))}
        </div>
      )}
      {exam === 'milliy' && milliySubjects.length > 1 && (
        <div className="s-list">
          <ListRow title={curSubject?.title ?? 'Fan'} sub="Fanni almashtirish" onClick={() => (haptic('select'), setSubjSheet(true))} />
        </div>
      )}
      {exam === 'milliy' && curSubject?.steerTo === 'cefr' && (
        <div className="steer">
          <span>
            <b>Chet tili sertifikati — CEFR Multilevel</b>
            <span>Ingliz tili milliy sertifikati Multilevel formatida topshiriladi.</span>
          </span>
          <button type="button" className="btn btn-ink btn-sm" onClick={() => (haptic('select'), setExam('cefr'))}>CEFR testlari</button>
        </div>
      )}
      {extras.length > 0 && <div className="s-list">{extras}</div>}
      <Seg
        label="Testlar turi"
        value={tab}
        options={[
          { key: 'topics', label: 'Mavzular' },
          { key: 'mock', label: exam === 'cefr' ? "To'liq testlar" : 'Mock testlar' },
        ]}
        onChange={(v) => setParams({ tab: v === 'mock' ? 'mock' : null, topic: null })}
      />
      {tests.error && <ErrorBox error={tests.error} retry={tests.reload} />}
      {!tests.data && !tests.error && <Spinner />}
      {tests.data && (
        <div className="s-pane" key={`${q}-${tab}`}>
          {tab === 'topics' ? (
            topics.length === 0 ? (
              <div className="card mut">Bu bo'limda mavzu mashqlari tez orada qo'shiladi.</div>
            ) : (
              groups.map((g) => (
                <section key={g.name || 'all'} className="stack8" aria-label={g.name || 'Mavzular'}>
                  {groups.length > 1 && g.name && <div className="s-gh" style={{ marginBottom: 0 }}>{g.name}</div>}
                  <div className="s-list">
                    {g.topics.map((tp) => {
                      const rec = recOf(tp);
                      return (
                        <ListRow
                          key={tp.key}
                          title={tp.title}
                          sub={`${tp.tests.length} mashq${tp.done ? ` · ${tp.done} tasi bajarilgan` : ''}`}
                          end={rec ? <span className={`pill${rec.fromAcc ? ' lime' : ''}`}>{levelName(rec.level, exam)}</span> : undefined}
                          onClick={() => (haptic('tap'), setParams({ topic: tp.key }, true))}
                        />
                      );
                    })}
                  </div>
                </section>
              ))
            )
          ) : mocks.length === 0 ? (
            <div className="card mut">To'liq testlar tez orada qo'shiladi.</div>
          ) : (
            <div className="s-list">
              {mocks.map((t) => (
                <ListRow
                  key={t.id}
                  title={t.kind === 'diagnostic' ? 'Daraja testi' : t.title}
                  sub={`${t.minutes} daqiqa · ${t.questionCount} savol${t.kind === 'diagnostic' ? ' · bepul' : ''}`}
                  end={testEnd(t, true)}
                  disabled={busy === t.id}
                  onClick={() => start(t)}
                />
              ))}
            </div>
          )}
          {tab === 'topics' && reviewDue === 0 && review && review.total > 0 && (
            <div className="s-list">
              <ListRow to="/review" title="Xatolar daftari" sub={`${review.total} ta savol · bugun takrorlash yo'q`} />
            </div>
          )}
        </div>
      )}
      {subjSheet && (
        <Sheet onClose={() => setSubjSheet(false)} label="Fan">
          <div className="title">Fan</div>
          <div className="s-list s-sheet-list">
            {milliySubjects.map((s) => (
              <ListRow
                key={s.slug}
                title={s.title}
                sub={`${s.testCount} ta test`}
                end={s.slug === subject ? <CheckMark on /> : undefined}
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
