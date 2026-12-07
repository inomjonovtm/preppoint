/**
 * Reja (mockup 2-variant): «Yo'l» — imtihongacha bo'lgan kunlar ilon izida, har kun plitkasi bajarilish foizi bilan
 * to'ladi; «Ko'nikmalar» — maqsad → ko'nikma shoxlari → mavzu tugunlari va reja o'zgarishlari.
 */
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { isoWeekday, tashkentToday, type PathDay, type PathRes, type SkillsRes } from '@marra/shared';
import { api } from '../api';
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

function Stages({ p }: { p: PathRes }) {
  const at = p.stages.findIndex((s) => s.name === p.stage);
  return (
    <div className="pa-stage">
      <div className="between">
        <b>{p.dayNo}-kun · {p.stage}</b>
        <span className="pa-pct">{p.progressPct}%</span>
      </div>
      <div className="pa-seg" aria-hidden>
        {p.stages.map((s, i) => <i key={s.name} className={i < at ? 'on' : i === at ? 'now' : ''} />)}
      </div>
      <div className="pa-seg-l">{p.stages.map((s) => <span key={s.name}>{s.name}</span>)}</div>
    </div>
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
  const view = sp.get('view') === 'skills' ? 'skills' : 'path';
  const p = useLoad(() => (goal ? api<PathRes>(`/path?goalId=${encodeURIComponent(goal.id)}`) : Promise.resolve(null)), [goal?.id]);
  return (
    <div className="screen st pa">
      <div className="pa-head">
        <h1 className="page-t">Rejam</h1>
        <div className="pa-toggle" role="tablist" aria-label="Ko'rinish">
          <button type="button" role="tab" aria-selected={view === 'path'} onClick={() => setSp({}, { replace: true })}>Yo'l</button>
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
      {p.data && <Stages p={p.data} />}
      {p.data && view === 'path' && <Trail days={p.data.days} />}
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
