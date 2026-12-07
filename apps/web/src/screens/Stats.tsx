/**
 * Natijalarim (/stats, minimal v2, 2026-12-07): faqat talaba amal qiladigan raqamlar.
 *  1) hozirgi ball → maqsad (Reja'dagi maqsad chizig'i kabi);
 *  2) so'nggi natijalar — sana, test, ball (qolgani «Barchasi» bilan);
 *  3) eng zaif 5 mavzu — %, ingichka chiziq (qolgani «Barchasi» bilan); tekin — bitta Pro qatori;
 *  4) ketma-ket va faol kunlar — bitta kichik qator.
 * Grafik, faollik jadvali, muzlatish izohi va KPI kartalari olib tashlandi.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDaysStr, tashkentToday, type ExamCode, type GoalSummary, type StatsRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useBack, usePaywall } from '../components/ui';
import { Sheet } from '../components/controls';
import { CheckMark, Chevron } from '../components/icons';
import { ExamChip } from '../components/examSwitch';
import { useLoad } from '../hooks';
import './path.css';
import './stats.css';

/** Imtihon shkalasi (ball → maqsad chizig'i) — Reja bilan bir xil. */
const SCALE: Partial<Record<ExamCode, [number, number]>> = { sat: [400, 1600], ielts: [0, 9], cefr: [0, 75] };
const SHOW = 5;

type Score = StatsRes['scores'][number];

const targetLabel = (g: GoalSummary) => (g.examCode === 'ielts' ? g.target.toFixed(1) : String(g.target));

/** 1) Hozirgi ball → maqsad (bashorat bo'lsa — bashorat, bo'lmasa oxirgi natija). */
function GoalLine({ g, last }: { g: GoalSummary; last: Score | null }) {
  const sc = SCALE[g.examCode];
  const value = g.predicted ?? g.lastScore ?? last?.value ?? null;
  const shown = g.predictedDisplay ?? g.lastScoreDisplay ?? last?.display ?? null;
  const pos = (v: number) => (sc ? Math.max(0, Math.min(100, ((v - sc[0]) / (sc[1] - sc[0])) * 100)) : 0);
  return (
    <section className="pv-goal" aria-label="Ball va maqsad">
      <div className="pv-goal-t">
        <span>
          <b className="tnum">{shown ?? '—'}</b> <span className="mut">→ {targetLabel(g)}</span>
        </span>
        <span className="mut pv-days">{g.predicted !== null ? 'bashorat' : shown ? 'oxirgi natija' : 'maqsad'}</span>
      </div>
      {sc && (
        <div className="pv-goal-bar" aria-hidden>
          <i style={{ width: `${value !== null ? pos(value) : 0}%` }} />
          <u style={{ left: `${pos(g.target)}%` }} />
        </div>
      )}
    </section>
  );
}

/** Bo'lim sarlavhasi va ixtiyoriy «Barchasi / Kamroq». */
function Head({ title, total, open, onToggle }: { title: string; total: number; open: boolean; onToggle: () => void }) {
  return (
    <div className="ns-h">
      <h2>{title}</h2>
      {total > SHOW && (
        <button type="button" className="ns-more" aria-expanded={open} onClick={() => (haptic('select'), onToggle())}>
          {open ? 'Kamroq' : `Barchasi · ${total}`}
        </button>
      )}
    </div>
  );
}

/** 2) So'nggi natijalar: yangisi tepada. */
function Scores({ scores }: { scores: Score[] }) {
  const [all, setAll] = useState(false);
  const rows = [...scores].reverse();
  return (
    <section className="ns-sec" aria-label="Natijalar">
      <Head title="Natijalar" total={rows.length} open={all} onToggle={() => setAll((x) => !x)} />
      <div className="ns-card">
        {rows.length === 0 ? (
          <Link to="/tests" className="ns-row" onClick={() => haptic('tap')}>
            <span className="ns-l">Hali natija yo'q</span>
            <span className="ns-v">Test tanlash</span>
            <Chevron />
          </Link>
        ) : (
          (all ? rows : rows.slice(0, SHOW)).map((p, i) => (
            <div key={`${p.date}-${i}`} className="ns-row">
              <span className="ns-l2">
                <b>{p.kind === 'mock' ? 'Mock' : 'Daraja testi'}</b>
                <small>{fmtDayStr(p.date)}</small>
              </span>
              <b className="ns-score tnum">{p.display}</b>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/** 3) Mavzular: zaifdan kuchliga, avval 5 tasi. */
function Topics({ topics }: { topics: NonNullable<StatsRes['topics']> }) {
  const [all, setAll] = useState(false);
  const sorted = [...topics].sort((a, b) => a.accuracy - b.accuracy);
  return (
    <section className="ns-sec" aria-label="Zaif mavzular">
      <Head title="Zaif mavzular" total={sorted.length} open={all} onToggle={() => setAll((x) => !x)} />
      <div className="ns-card">
        {sorted.length === 0 ? (
          <div className="ns-row">
            <span className="ns-l">Hali ma'lumot yo'q</span>
          </div>
        ) : (
          (all ? sorted : sorted.slice(0, SHOW)).map((t) => (
            <div key={t.title} className="ns-topic">
              <div className="ns-topic-t">
                <span>{t.title}</span>
                <b className="tnum">{t.accuracy}%</b>
              </div>
              <span className="ns-bar" aria-hidden>
                <i className={t.accuracy < 50 ? 'lo' : t.accuracy < 75 ? 'mid' : 'hi'} style={{ width: `${Math.max(2, Math.min(100, t.accuracy))}%` }} />
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/** Natijalarim: Profil ichidan ochiladi (/stats). */
export function Stats() {
  const back: string | number = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/profile';
  useBack(back);
  const { me, exam } = useSession();
  const paywall = usePaywall();
  const examGoals = me.goals.filter((g) => g.examCode === exam);
  const [pick, setPick] = useState<string | null>(null);
  const [subjSheet, setSubjSheet] = useState(false);
  const goal = examGoals.find((g) => g.id === pick) ?? examGoals[0] ?? me.goals[0] ?? null;
  const s = useLoad(() => api<StatsRes>(`/stats${goal ? `?goalId=${goal.id}` : ''}`), [goal?.id]);
  const d = s.data;
  const last = d && d.scores.length ? d.scores[d.scores.length - 1] : null;

  // so'nggi 4 hafta faol kunlari
  const today = tashkentToday();
  const from = addDaysStr(today, -27);
  const activeN = d && Array.isArray(d.activeDays) ? d.activeDays.filter((x) => x >= from && x <= today).length : null;

  return (
    <div className="screen no-tab st ns">
      <BackLink to={back} />
      <div className="ns-head">
        <h1 className="page-t">Natijalarim</h1>
        <ExamChip />
      </div>
      {examGoals.length > 1 && goal && (
        <div className="ns-card">
          <button type="button" className="ns-row" aria-haspopup="dialog" onClick={() => (haptic('tap'), setSubjSheet(true))}>
            <span className="ns-l">Fan</span>
            <span className="ns-v">{goal.subjectTitle}</span>
            <Chevron />
          </button>
        </div>
      )}
      {s.error && <ErrorBox error={s.error} retry={s.reload} />}
      {!d && !s.error && <Spinner />}
      {d && goal && <GoalLine g={goal} last={last} />}
      {d &&
        (d.topics ? (
          <>
            <Scores key={`s-${goal?.id ?? ''}`} scores={d.scores} />
            <Topics key={`t-${goal?.id ?? ''}`} topics={d.topics} />
          </>
        ) : (
          <div className="ns-card">
            <button type="button" className="ns-row" onClick={() => (haptic('tap'), paywall('stats'))}>
              <span className="ns-l">Natijalar va zaif mavzular</span>
              <span className="ns-v">Pro</span>
              <Chevron />
            </button>
          </div>
        ))}
      {d && (
        <p className="ns-note tnum">
          {d.streak} kun ketma-ket{activeN !== null ? ` · 4 haftada ${activeN} faol kun` : ''}
        </p>
      )}
      {subjSheet && (
        <Sheet onClose={() => setSubjSheet(false)} label="Fan">
          <div className="title">Fan</div>
          <div className="ns-card ns-sheet">
            {examGoals.map((g) => (
              <button
                key={g.id}
                type="button"
                className="ns-row"
                aria-current={g === goal ? 'true' : undefined}
                onClick={() => (haptic('select'), setPick(g.id), setSubjSheet(false))}
              >
                <span className="ns-l">{g.subjectTitle}</span>
                <span className="ns-v" />
                {g === goal && <CheckMark on />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
