/**
 * Reja — «Yo'l» («Qalam» dizayni, 2026-12-11; kunlar — javoblar varag'i doirachalari, path.css):
 *  1) sarlavha: imtihon va necha kun qolgani; bosqichlar chizig'i (Asos → … → Imtihon);
 *  2) «Bugun» — vazifalar ro'yxati (katakchalar) va bitta asosiy tugma;
 *  3) yo'l: ilon izi bo'ylab kunlar (o'tgan 3 kun, bugun, keyingi kunlar), oxirida marra bayrog'i — imtihon kuni.
 *     Kunlar faqat ko'rsatiladi: vazifalar faqat bugun uchun ochiladi (foydalanuvchi talabi).
 */
import { Navigate } from 'react-router-dom';
import { isoWeekday, tashkentToday, type PathDay, type PathRes, type PlanItemView, type TodayRes } from '@marra/shared';
import { api } from '../api';
import { useOpenItem } from './Home';
import { useLoad } from '../hooks';
import { useActiveGoal } from '../components/shell';
import { EXAM_SHORT, ErrorBox, Spinner, fmtDayStr, weekdayShort } from '../components/ui';
import './home.css';
import './path.css';

const WEEKDAY_FULL = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const STATE_LABEL: Record<PathDay['state'], string> = { done: 'bajarildi', partial: 'qisman bajarildi', missed: "o'tkazib yuborildi", today: 'bugun', todo: 'rejada', mock: "to'liq mock kuni", locked: 'rejada' };

const ROW = 78;
const AMP = 58;
/** Tugunning markazdan gorizontal siljishi (ilon izi). */
const offsetOf = (i: number) => Math.round(AMP * Math.sin(i * 0.95));

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
    <path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
const Flag = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
    <path d="M6 21V4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M6 4.5h11.5l-2.6 4 2.6 4H6z" fill="currentColor" />
  </svg>
);

/** Ilon izi yo'l: kunlar tugunlari va marra. */
function Journey({ p, examDate, daysLeft }: { p: PathRes; examDate: string; daysLeft: number }) {
  const today = tashkentToday();
  const past = p.days.filter((d) => d.date < today).slice(-3);
  const rest = p.days.filter((d) => d.date >= today).slice(0, 8);
  const days = [...past, ...rest];
  if (!days.length) return null;
  const more = p.days.filter((d) => d.date >= today).length > rest.length || (days.length > 0 && days[days.length - 1].date < examDate);
  const n = days.length + 1; // + marra
  const pts = Array.from({ length: n }, (_, i) => ({ x: offsetOf(i), y: i * ROW + ROW / 2 }));
  const line = pts.map((q, i) => (i === 0 ? `M${q.x} ${q.y}` : `C${pts[i - 1].x} ${pts[i - 1].y + ROW / 2} ${q.x} ${q.y - ROW / 2} ${q.x} ${q.y}`)).join(' ');
  const doneUntil = Math.max(0, days.findIndex((d) => d.date >= today));
  const doneLine = pts
    .slice(0, doneUntil + 1)
    .map((q, i) => (i === 0 ? `M${q.x} ${q.y}` : `C${pts[i - 1].x} ${pts[i - 1].y + ROW / 2} ${q.x} ${q.y - ROW / 2} ${q.x} ${q.y}`))
    .join(' ');
  return (
    <section className="jr" aria-label="Imtihongacha yo'l">
      <div className="s-lh">
        <h2>Yo'l</h2>
        <span className="jr-count tnum">
          {p.dayNo}-kun / {p.totalDays}
        </span>
      </div>
      <ol className="jr-trail" style={{ height: n * ROW }}>
        <svg className="jr-line" aria-hidden>
          <path className="all" d={line} />
          {doneUntil > 0 && <path className="done" d={doneLine} />}
        </svg>
        {days.map((d, i) => {
          const isToday = d.date === today;
          const state = isToday ? 'today' : d.state;
          const x = pts[i].x;
          const side = x > 0 ? 'l' : 'r';
          const wd = WEEKDAY_FULL[isoWeekday(d.date)];
          return (
            <li key={d.date} className={`jr-row s-${state} ${side}`} style={{ top: i * ROW, ['--x' as string]: `${x}px` }} aria-current={isToday ? 'date' : undefined} aria-label={`${wd}, ${fmtDayStr(d.date)}: ${isToday ? 'bugun' : STATE_LABEL[d.state]}`}>
              <span className="jr-node" aria-hidden>
                {state === 'done' ? <Check /> : state === 'missed' ? <Cross /> : state === 'mock' ? 'M' : Number(d.date.slice(8, 10))}
              </span>
              <span className="jr-cap" aria-hidden>
                <b>{isToday ? 'Bugun' : `${weekdayShort(isoWeekday(d.date))}, ${fmtDayStr(d.date)}`}</b>
                <small>{isToday ? `${d.minutes} daqiqa` : d.state === 'todo' || d.state === 'locked' ? `${d.minutes} daqiqa` : STATE_LABEL[d.state]}</small>
              </span>
            </li>
          );
        })}
        <li className={`jr-row s-finish ${pts[n - 1].x > 0 ? 'l' : 'r'}`} style={{ top: (n - 1) * ROW, ['--x' as string]: `${pts[n - 1].x}px` }} aria-label={`Imtihon kuni: ${fmtDayStr(examDate)}`}>
          <span className="jr-node" aria-hidden>
            <Flag />
          </span>
          <span className="jr-cap" aria-hidden>
            <b>Imtihon kuni</b>
            <small>
              {fmtDayStr(examDate)}
              {more ? `, yana ${daysLeft} kun` : ''}
            </small>
          </span>
        </li>
      </ol>
    </section>
  );
}

/** Bosqichlar: Asos → Kuchaytirish → Qiyin bosqich → Imtihon. */
function Stages({ p }: { p: PathRes }) {
  const cur = Math.max(0, p.stages.findIndex((s) => s.name === p.stage));
  return (
    <ol className="jr-stages" aria-label={`Bosqich: ${p.stage}`}>
      {p.stages.map((s, i) => (
        <li key={s.name} className={i < cur ? 'past' : i === cur ? 'now' : ''} aria-current={i === cur ? 'step' : undefined}>
          <i aria-hidden />
          <span>{s.name}</span>
        </li>
      ))}
    </ol>
  );
}

/** Bugungi vazifalar — katakchali ro'yxat va bitta asosiy tugma. */
function TodayTasks({ items }: { items: PlanItemView[] }) {
  const { open, toast, busy } = useOpenItem();
  const current = items.find((i) => i.status !== 'done') ?? null;
  const doneN = items.filter((i) => i.status === 'done').length;
  const total = items.reduce((a, i) => a + i.minutes, 0);
  return (
    <section className="jr-today" aria-label="Bugun">
      <div className="s-lh">
        <h2>Bugun</h2>
        {items.length > 0 && (
          <span className="jr-count tnum">
            {doneN} / {items.length}, {total} daqiqa
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="jr-rest">Bugun dam olish kuni. Ertangi vazifalar ertalab tayyor bo'ladi.</p>
      ) : (
        <ul className="hm3-tasks">
          {items.map((it) => {
            const done = it.status === 'done';
            return (
              <li key={it.id}>
                <button type="button" className={`hm3-task${done ? ' done' : ''}${it === current ? ' cur' : ''}`} onClick={() => void open(it)} disabled={busy} aria-label={`${it.title}, ${it.minutes} daqiqa${done ? ', bajarildi' : ''}`}>
                  <span className="hm3-box" aria-hidden>
                    {done && <Check />}
                  </span>
                  <span className="hm3-task-t">
                    <b>{it.title}</b>
                    <small>{done ? 'bajarildi' : `${it.minutes} daqiqa${it.smart ? ', smart mashq' : ''}`}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {current && (
        <button type="button" className="btn btn-primary jr-go" onClick={() => void open(current)} disabled={busy}>
          {doneN ? 'Davom etish' : 'Boshlash'}
        </button>
      )}
      {items.length > 0 && !current && <p className="jr-rest">Bugungi reja bajarildi.</p>}
      {toast}
    </section>
  );
}

export function Path() {
  const goal = useActiveGoal();
  const p = useLoad(() => (goal ? api<PathRes>(`/path?goalId=${encodeURIComponent(goal.id)}`) : Promise.resolve(null)), [goal?.id]);
  const t = useLoad(() => (goal ? api<TodayRes>('/today') : Promise.resolve(null)), [goal?.id]);
  const tg = t.data?.goals.find((x) => x.goal.id === goal?.id) ?? null;
  return (
    <div className="screen st pa jr-screen">
      <div className="jr-head">
        <h1 className="page-t">Reja</h1>
        {goal && (
          <span className="jr-meta">
            {EXAM_SHORT[goal.examCode]}, <b className="tnum">{goal.daysLeft}</b> kun qoldi
          </span>
        )}
      </div>
      {!goal && <p className="mut">Bu imtihon uchun maqsad yo'q. Bosh sahifadagi imtihon tugmasidan qo'shing.</p>}
      {/* shu imtihon Pro'si yo'q (boshqa imtihon Pro'si bor) — to'lov oynasi */}
      {p.paywall && goal && <Navigate to={`/unlock/${goal.id}`} replace />}
      {(p.error || t.error) && !p.paywall && <ErrorBox error={(p.error ?? t.error)!} retry={() => (p.reload(), t.reload())} />}
      {goal && (!p.data || !t.data) && !p.error && !t.error && <Spinner />}
      {p.data && p.data.stages.length > 0 && <Stages p={p.data} />}
      {p.data && t.data && (
        <div className="jr-grid no-rise">
          {tg && !tg.locked && <TodayTasks items={tg.items} />}
          {goal && <Journey p={p.data} examDate={goal.examDate} daysLeft={goal.daysLeft} />}
        </div>
      )}
    </div>
  );
}
