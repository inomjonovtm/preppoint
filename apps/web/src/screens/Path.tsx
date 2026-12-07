/**
 * Reja (maket «Reja — bugun, yo'l, ustoz», 2026-12-07): eng muhim ekran.
 *  1) Ustoz Nur bugungi rejani tushuntiradi (kechki AI yozuvi — coach) va «Ovozda tushuntir» — chatga savol;
 *  2) «Bugun» — vazifalar tartib bilan (bajarildi → hozir → keyingi) va bitta katta «Davom etish»;
 *  3) «Maqsadgacha» — bashorat va maqsad bir shkalada, necha kun qoldi, sur'at;
 *  4) «Yo'l» — bosqichlar, «siz shu yerdasiz», shu hafta kunlari; barcha kunlar (ilon izi) — tugma bilan.
 * «Ko'nikmalar» ko'rinishi — maqsad → ko'nikma shoxlari → mavzu tugunlari va reja o'zgarishlari.
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { addDaysStr, isoWeekday, tashkentToday, type ExamCode, type GoalSummary, type PathDay, type PathRes, type PlanItemView, type PlanReason, type SkillsRes, type TodayGoal, type TodayRes } from '@marra/shared';
import { api } from '../api';
import { Nur } from '../components/nur';
import { useOpenItem } from './Home';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { useActiveGoal } from '../components/shell';
import { ExamChip } from '../components/examSwitch';
import { ErrorBox, ListRow, Spinner, fmtDayStr, weekdayShort } from '../components/ui';
import { SECTION_LABEL } from '../components/sections';
import './path.css';

const COLS = [16, 50, 84];
const ROW = 128;
const STATE_LABEL: Record<PathDay['state'], string> = { done: 'bajarildi', partial: 'qisman', missed: "o'tkazildi", today: 'bugun', todo: 'reja', mock: 'mock kuni', locked: 'hali ochilmagan' };

/** Ilon izi: 1-0-1-2-1-0… ustunlar ketma-ketligi. */
const colOf = (i: number) => [1, 2, 1, 0][i % 4];

function Trail({ days }: { days: PathDay[] }) {
  const today = tashkentToday();
  const h = days.length * ROW;
  const pts = days.map((_, i) => ({ x: COLS[colOf(i)], y: i * ROW + 56 }));
  const d = pts.map((p, i) => (i === 0 ? `M${p.x} ${p.y}` : `C${pts[i - 1].x} ${p.y - ROW / 2}, ${p.x} ${pts[i - 1].y + ROW / 2}, ${p.x} ${p.y}`)).join(' ');
  return (
    <div className="pa-trail" style={{ height: h }}>
      <svg className="pa-line" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden>
        <path d={d} vectorEffect="non-scaling-stroke" />
      </svg>
      {days.map((day, i) => {
        const col = colOf(i);
        const weekStart = i > 0 && isoWeekday(day.date) < isoWeekday(days[i - 1].date);
        const locked = day.state === 'locked';
        const tile = (
          <>
            <span className="pa-fill" style={{ height: `${day.state === 'done' ? 100 : day.pct}%` }} aria-hidden />
            <small>{day.date === today ? 'Bugun' : weekdayShort(isoWeekday(day.date))}</small>
            <b>{day.state === 'mock' ? 'Mock' : day.state === 'locked' ? fmtDayStr(day.date).split('-')[0] : `${day.pct}%`}</b>
          </>
        );
        return (
          <div key={day.date} className="pa-row" style={{ top: i * ROW }}>
            {weekStart && <span className="pa-week">Yangi hafta · {fmtDayStr(day.date)}</span>}
            {locked ? (
              <span className={`pa-tile s-${day.state}`} style={{ left: `${COLS[col]}%` }} aria-label={`${fmtDayStr(day.date)}: ${STATE_LABEL[day.state]}`}>
                {tile}
              </span>
            ) : (
              <Link to={`/day/${day.date}`} className={`pa-tile s-${day.state}`} style={{ left: `${COLS[col]}%` }} aria-label={`${fmtDayStr(day.date)}: ${STATE_LABEL[day.state]}`} onClick={() => haptic('tap')}>
                {tile}
              </Link>
            )}
            <span className={`pa-cap ${col === 2 ? 'left' : 'right'}`} style={col === 2 ? { right: `${100 - COLS[col] + 16}%` } : { left: `${COLS[col] + 16}%` }}>
              {day.sections.length ? day.sections.map((s) => SECTION_LABEL[s]).join(' · ') : STATE_LABEL[day.state]}
              {day.minutes > 0 && <em>{day.minutes} daqiqa</em>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const STAGE_NOTE: Record<string, string> = {
  Asos: "eng ko'p uchraydigan mavzular va savol turlari bilan tanishuv.",
  Kuchaytirish: "zaif mavzularga ko'proq mashq; mavzu yaxshi chiqsa, keyingisi qiyinlashadi.",
  'Qiyin bosqich': "murakkab savollar va vaqt bilan to'liq bo'limlar.",
  Imtihon: 'xatolarni takrorlash va yengil mock — imtihonga dam olib kirasiz.',
};
/** Imtihon shkalasi (bashorat va maqsad chizig'i uchun). */
const SCALE: Partial<Record<ExamCode, [number, number]>> = { sat: [400, 1600], ielts: [0, 9], cefr: [0, 75] };

/** Vazifa sababi (AI reja) — qisqa yorliq (Home bilan bir xil). */
function reasonLabel(r: PlanReason | null): string | null {
  if (!r) return null;
  if (r.code === 'weak') return r.pct !== undefined ? `zaif mavzu ${r.pct}%` : 'zaif mavzu';
  if (r.code === 'stretch') return 'qiyinlik oshdi';
  if (r.code === 'due') return 'takrorlash vaqti';
  if (r.code === 'quota') return 'haftalik mashq';
  return null;
}

const Tick = ({ dark }: { dark?: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden>
    <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke={dark ? '#111' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 1) Ustoz Nur: bugungi reja nega shunday (kechki AI yozuvi). */
function CoachCard({ coach, nextMock }: { coach: string | null; nextMock: string | null }) {
  const nav = useNavigate();
  const text = coach ?? (nextMock ? `Bugungi rejani bajaring — keyingi to'liq mock ${WEEKDAY_FULL[isoWeekday(nextMock)].toLowerCase()} kuni.` : 'Bugungi rejani bajaring — har kecha natijangizga qarab ertangi kunni moslab qo\'yaman.');
  return (
    <section className="pa-coach" aria-label="Ustoz Nur">
      <Nur size={52} onLime />
      <div className="pa-coach-b">
        <b>Ustoz Nur · bugungi reja haqida</b>
        <p>{text}</p>
        <div className="pa-coach-a">
          <button type="button" className="pa-pill ink" onClick={() => (haptic('tap'), nav(`/ustoz/chat?q=${encodeURIComponent('Bugungi rejamni tushuntir')}`))}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              <path d="M16 8.5a5 5 0 010 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
            Ustozdan so'rash
          </button>
          <Link to="/profile" className="pa-pill soft" onClick={() => haptic('tap')}>Rejani o'zgartirish</Link>
        </div>
      </div>
    </section>
  );
}

/** 2) Bugun: vazifalar tartib bilan va bitta asosiy tugma. */
function TodayCard({ items }: { items: PlanItemView[] }) {
  const { open, toast, busy } = useOpenItem();
  const done = items.filter((i) => i.status === 'done');
  const total = items.reduce((a, i) => a + i.minutes, 0);
  const doneMin = done.reduce((a, i) => a + i.minutes, 0);
  const current = items.find((i) => i.status !== 'done');
  if (!items.length)
    return (
      <section className="pa-today">
        <h2>Bugun</h2>
        <p className="pa-today-rest">Bugun dam olish kuni. Xohlasangiz, xatolarni takrorlang yoki lug'at mashq qiling.</p>
        <Link to="/review" className="pa-go">Xatolarni takrorlash</Link>
      </section>
    );
  return (
    <section className="pa-today" aria-label="Bugungi vazifalar">
      <div className="between">
        <h2>Bugun</h2>
        <span className="pa-today-n">{done.length} / {items.length} · {doneMin} / {total} daq</span>
      </div>
      <div className="pa-bar" aria-hidden>
        <i style={{ width: `${total ? Math.round((doneMin / total) * 100) : 0}%` }} />
      </div>
      <ol className="pa-steps">
        {items.map((it, n) => {
          const st = it.status === 'done' ? 'done' : it === current ? 'now' : 'next';
          const why = reasonLabel(it.reason);
          return (
            <li key={it.id}>
              <button type="button" className={`pa-step ${st}`} onClick={() => void open(it)} disabled={busy}>
                <span className="pa-step-n" aria-hidden>{st === 'done' ? <Tick dark /> : n + 1}</span>
                <span className="pa-step-t">
                  <b>{it.title}</b>
                  <small>
                    {st === 'done' ? 'bajarildi' : it.status === 'missed' ? "o'tkazildi" : `${it.minutes} daq`}
                    {why && st !== 'done' ? ` · ${why}` : ''}
                  </small>
                </span>
                {st === 'now' && <em>hozir</em>}
              </button>
            </li>
          );
        })}
      </ol>
      {current ? (
        <button type="button" className="pa-go" onClick={() => void open(current)} disabled={busy}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <path d="M7 4l13 8-13 8z" fill="currentColor" />
          </svg>
          {done.length ? 'Davom etish' : 'Boshlash'}: {current.title}
        </button>
      ) : (
        <p className="pa-today-rest">Bugungi reja bajarildi. Ertangi kunni kechasi natijangizga qarab tuzib qo'yaman.</p>
      )}
      {toast}
    </section>
  );
}

/** 3) Maqsadgacha: bashorat va maqsad bitta shkalada. */
function GoalCard({ g, pace }: { g: GoalSummary; pace: TodayGoal['pace'] }) {
  const sc = SCALE[g.examCode];
  const pos = (v: number) => (sc ? Math.max(0, Math.min(100, ((v - sc[0]) / (sc[1] - sc[0])) * 100)) : 0);
  const value = g.predicted ?? g.lastScore;
  const shown = g.predictedDisplay ?? g.lastScoreDisplay;
  const paceText = !pace ? null : pace.status === 'behind' ? `Rejadan biroz orqadasiz (${pace.donePct}% bajarildi) — kuniga ${g.minutesPerDay} daqiqani saqlang.` : pace.status === 'ahead' ? `Rejadan oldindasiz (${pace.donePct}%) — zo'r sur'at.` : `Reja bo'yicha ketyapsiz (${pace.donePct}%). Shu sur'atda maqsadga yetasiz.`;
  return (
    <section className="pa-card" aria-label="Maqsadgacha">
      <div className="between">
        <h2>Maqsadgacha</h2>
        <span className="mut pa-small">{g.daysLeft} kun qoldi</span>
      </div>
      <div className="pa-goal-v">
        <b className="tnum">{shown ?? '—'}</b>
        <span>
          {g.predicted !== null ? 'bashorat' : g.lastScore !== null ? 'oxirgi natija' : 'hali natija yo\'q'} · maqsad <b>{g.target}</b>
        </span>
      </div>
      {sc && (
        <>
          <div className="pa-goal-bar" aria-hidden>
            <i style={{ width: `${value !== null ? pos(value) : 0}%` }} />
            <u style={{ left: `${pos(g.target)}%` }} />
          </div>
          <div className="pa-goal-l mut">
            <span>{sc[0]}</span>
            <span>{g.target} maqsad</span>
            <span>{sc[1]}</span>
          </div>
        </>
      )}
      {paceText && <p className="pa-note">{paceText}</p>}
    </section>
  );
}

const DAY_MARK: Record<PathDay['state'], string> = { done: '✓', partial: '', missed: '–', today: '', todo: '', mock: 'Mock', locked: '' };

/** 4) Yo'l: bosqichlar, «siz shu yerdasiz», shu hafta. */
function RoadCard({ p, missed, showAll, onAll }: { p: PathRes; missed: number; showAll: boolean; onAll: () => void }) {
  const at = p.stages.findIndex((s) => s.name === p.stage);
  const today = tashkentToday();
  // kalendar haftasi (Du–Ya): ro'yxatda faqat o'qish kunlari bor — yo'q kun dam olish kuni
  const monday = addDaysStr(today, 1 - isoWeekday(today));
  const byDate = new Map(p.days.map((d) => [d.date, d]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysStr(monday, i);
    return byDate.get(date) ?? { date, state: 'rest' as const, pct: 0, minutes: 0, sections: [] };
  });
  const weekNo = Math.max(1, Math.ceil(p.dayNo / 7));
  const weeks = Math.max(weekNo, Math.ceil(p.totalDays / 7));
  return (
    <section className="pa-card" aria-label="Yo'l">
      <div className="between">
        <h2>Yo'l</h2>
        <span className="mut pa-small">{weekNo}-hafta / {weeks}</span>
      </div>
      <div className="pa-stages">
        {p.stages.map((s, i) => (
          <div key={s.name} className={i < at ? 'past' : i === at ? 'now' : ''}>
            <i>{i === at && <u style={{ width: `${Math.max(8, Math.min(100, p.progressPct))}%` }} />}</i>
            <span>{s.name}</span>
          </div>
        ))}
      </div>
      <div className="pa-here">
        <i aria-hidden />
        <span>
          Siz shu yerdasiz: <b>{p.stage}</b> — {STAGE_NOTE[p.stage] ?? `${p.dayNo}-kun.`}
        </span>
      </div>
      {week.length > 0 && (
        <div className="pa-week7" role="list" aria-label="Shu hafta">
          {week.map((d) => {
            const isToday = d.date === today;
            const name = WEEKDAY_FULL[isoWeekday(d.date)];
            if (d.state === 'rest')
              return (
                <span key={d.date} role="listitem" className={`pa-d s-rest${isToday ? ' is-today' : ''}`} aria-label={`${name}: dam olish`}>
                  <small>{weekdayShort(isoWeekday(d.date))}</small>
                  <span>dam</span>
                </span>
              );
            const st = isToday && d.state !== 'done' ? 'today' : d.state;
            const label = st === 'today' ? `${d.pct}%` : DAY_MARK[d.state] || (d.minutes ? String(d.minutes) : '');
            return (
              <Link key={d.date} to={d.state === 'locked' ? '/plan' : `/day/${d.date}`} role="listitem" className={`pa-d s-${st}`} aria-label={`${name}: ${STATE_LABEL[d.state]}`} onClick={() => haptic('tap')}>
                <small>{weekdayShort(isoWeekday(d.date))}</small>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      )}
      {missed > 0 && <p className="pa-note">{missed} kun o'tkazib yuborildi — vazifalari keyingi kunlarga taqsimlandi.</p>}
      {p.next && <p className="pa-note">Keyingi: <b>{p.next.label}</b> · {fmtDayStr(p.next.date)}</p>}
      <button type="button" className="pa-all" aria-expanded={showAll} onClick={onAll}>
        {showAll ? 'Kunlarni yopish' : 'Barcha kunlar'}
      </button>
    </section>
  );
}

function Skills({ goalId }: { goalId: string }) {
  const s = useLoad(() => api<SkillsRes>(`/skills?goalId=${encodeURIComponent(goalId)}`), [goalId]);
  if (s.error) return <ErrorBox error={s.error} retry={s.reload} />;
  if (!s.data) return <Spinner />;
  return (
    <div className="pa-skills">
      {s.data.skills.map((k) => (
        <section key={k.key} className="pa-branch">
          <div className="between">
            <b>{k.name}</b>
            <span className="tnum">{k.pct === null ? 'baho yo\'q' : `${k.pct}%`}</span>
          </div>
          {k.nodes.length > 0 && (
            <ol className="pa-nodes">
              {k.nodes.map((n) => (
                <li key={n.topicId} className={n.state} title={n.title}>
                  <span>{n.pct === null ? '·' : n.pct}</span>
                </li>
              ))}
            </ol>
          )}
          {k.nodes.length > 0 && <small className="mut">{k.nodes.find((n) => n.state === 'today')?.title ?? k.nodes.find((n) => n.state === 'ahead')?.title ?? 'Hammasi o\'zlashtirildi'}</small>}
        </section>
      ))}
      {s.data.changes.length > 0 && (
        <section className="pa-branch">
          <b>Reja qanday o'zgardi</b>
          <ul className="pa-changes">
            {s.data.changes.map((c, i) => (
              <li key={`${c.date}-${i}`}>
                <span className="mut">{weekdayShort(isoWeekday(c.date))}</span>
                {c.code === 'more' ? `${c.topic}ga ko'proq mashq — ${c.pct}%` : `${c.topic} ulushi kamaydi — ${c.pct}%`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function Path() {
  const goal = useActiveGoal();
  const [sp, setSp] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const view = sp.get('view') === 'skills' ? 'skills' : 'path';
  const p = useLoad(() => (goal ? api<PathRes>(`/path?goalId=${encodeURIComponent(goal.id)}`) : Promise.resolve(null)), [goal?.id]);
  const t = useLoad(() => (goal ? api<TodayRes>('/today') : Promise.resolve(null)), [goal?.id]);
  const tg = t.data?.goals.find((x) => x.goal.id === goal?.id) ?? null;
  const today = tashkentToday();
  const missed = p.data ? p.data.days.filter((d) => d.date < today && d.state === 'missed').length : 0;
  return (
    <div className="screen st pa">
      <div className="pa-head">
        <div className="pa-title">
          <small className="mut">{WEEKDAY_FULL[isoWeekday(today)]} · {fmtDayStr(today)}</small>
          <h1 className="page-t">Rejam</h1>
        </div>
        <div className="pa-toggle" role="tablist" aria-label="Ko'rinish">
          <button type="button" role="tab" aria-selected={view === 'path'} onClick={() => setSp({}, { replace: true })}>Bugun</button>
          <button type="button" role="tab" aria-selected={view === 'skills'} onClick={() => setSp({ view: 'skills' }, { replace: true })}>Ko'nikmalar</button>
        </div>
      </div>
      <div className="pa-exam">
        <ExamChip />
      </div>
      {!goal && <p className="mut">Bu imtihon uchun maqsad yo'q — yuqoridagi tugmadan qo'shing.</p>}
      {/* shu imtihon Pro'si yo'q (boshqa imtihon Pro'si bor) — to'lov oynasi */}
      {p.paywall && goal && <Navigate to={`/unlock/${goal.id}`} replace />}
      {p.error && !p.paywall && <ErrorBox error={p.error} retry={p.reload} />}
      {goal && !p.data && !p.error && <Spinner />}
      {view === 'path' && tg && !tg.locked && <CoachCard coach={tg.coach?.text ?? null} nextMock={tg.nextMock} />}
      {view === 'path' && tg && !tg.locked && <TodayCard items={tg.items} />}
      {view === 'path' && goal && t.data && <GoalCard g={tg?.goal ?? goal} pace={tg?.pace ?? null} />}
      {p.data && view === 'path' && <RoadCard p={p.data} missed={missed} showAll={showAll} onAll={() => (haptic('tap'), setShowAll((x) => !x))} />}
      {p.data && view === 'path' && showAll && <Trail days={p.data.days} />}
      {goal && view === 'skills' && <Skills goalId={goal.id} />}
      {p.data && (
        <div className="pa-extra">
          <h2 className="h">Qo'shimcha mashq</h2>
          <div className="s-list">
            <ListRow to="/tests" title="Barcha testlar va mocklar" sub="Mavzular bo'yicha, qiyinlik bilan" />
            <ListRow to="/vocab" title="Lug'at to'plami" sub="Kartochkalar va mashqlar" />
          </div>
        </div>
      )}
    </div>
  );
}
