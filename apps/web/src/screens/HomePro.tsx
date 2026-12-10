/**
 * Bosh sahifa — Pro («Daftar» dizayni, 2026-12-11):
 *  1) salom, imtihongacha necha kun, ketma-ket kunlar;
 *  2) katakli «bugun» kartasi: kunlik XP halqasi, keyingi vazifa va bitta katta tugma;
 *  3) bugungi vazifalar — belgilash katakchalari bilan ro'yxat (to'liq reja — «Reja» bo'limida);
 *  4) Smart mashq (zaif mavzular bo'yicha moslashuvchan qisqa sessiya) va «Xatolarim»;
 *  5) Ustoz Nur'ning bir qatori va bashorat → maqsad.
 * Tekin holat (daraja testi, to'lov) — Home.tsx da.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { DrillHomeRes, DrillView, PlanItemView, TodayGoal } from '@marra/shared';
import { api } from '../api';
import { haptic } from '../telegram';
import { useLoad } from '../hooks';
import { useApiErrorHandler } from '../components/ui';
import { Nur } from '../components/nur';
import { ExamChip } from '../components/examSwitch';
import { useOpenItem } from './Home';
import { XpRing } from './Drill';
import './home.css';

const Chev = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const Flame = () => (
  <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden>
    <path d="M8 0c.6 3.2 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-1.7.7-3 1.7-4 .3 1.5 1 2.3 1.9 2.6C5.6 6 6.4 2.5 8 0z" fill="currentColor" />
  </svg>
);

const KIND_NOTE: Record<string, string> = { mock: "to'liq mock", diagnostic: 'daraja testi', review: 'takrorlash', vocab: "lug'at", speaking: 'speaking' };

function itemNote(i: PlanItemView): string {
  if (i.status === 'done') return 'bajarildi';
  return `${i.minutes} daqiqa, ${i.smart ? 'smart mashq' : KIND_NOTE[i.kind] ?? 'mashq'}`;
}

export function HomePro({ tg, name, streak, reviewDue }: { tg: TodayGoal; name: string; streak: number | null; reviewDue: number }) {
  const g = tg.goal;
  const nav = useNavigate();
  const { open, toast, busy } = useOpenItem();
  const err = useApiErrorHandler();
  const drill = useLoad(() => api<DrillHomeRes>(`/drills/home?goalId=${g.id}`).catch(() => null), [g.id]);
  const [starting, setStarting] = useState(false);

  const items = tg.items;
  const doneN = items.filter((i) => i.status === 'done').length;
  const current = items.find((i) => i.status !== 'done') ?? null;
  const score = g.predictedDisplay ?? g.lastScoreDisplay;
  const dh = drill.data;

  const startDrill = async () => {
    if (starting) return;
    haptic('tap');
    if (dh?.activeId) return nav(`/drill/${dh.activeId}`);
    setStarting(true);
    try {
      const d = await api<DrillView>('/drills', { body: { goalId: g.id } });
      nav(`/drill/${d.id}`);
    } catch (e) {
      err.handle(e);
    } finally {
      setStarting(false);
    }
  };

  const allDone = items.length > 0 && !current;
  const headline = current ? current.title : allDone ? 'Bugungi reja bajarildi' : 'Bugun dam olish kuni';
  const canDrill = !!dh?.available;

  return (
    <div className="screen st hm3">
      <header className="hm3-head">
        <div>
          <h1>Salom, {name || "do'stim"}</h1>
          <p>
            Imtihongacha <b className="tnum">{g.daysLeft}</b> kun
          </p>
        </div>
        <div className="hm3-head-r">
          <span className={`hm3-streak${streak ? ' on' : ''}`} aria-label={`${streak ?? 0} kun ketma-ket`}>
            <Flame />
            <b className="tnum">{streak ?? 0}</b>
          </span>
          <ExamChip />
        </div>
      </header>

      <div className="hm3-grid no-rise">
        <div className="hm3-col st">
          <section className="hm3-today" aria-label="Bugungi keyingi qadam">
            <div className="hm3-today-t">
              <div>
                <small>{items.length ? `Bugun ${doneN} / ${items.length} vazifa` : 'Bugun'}</small>
                <h2>{headline}</h2>
                {current && <p>{itemNote(current)}</p>}
                {!current && <p>{allDone ? "Zo'r. Xohlasangiz, zaif mavzularni yana bir mashq qiling." : "Rejada vazifa yo'q. Qisqa mashq bilan formani saqlang."}</p>}
              </div>
              {dh && <XpRing value={dh.xpToday} goal={dh.xpGoal} size={68} />}
            </div>
            {dh && (
              <p className="hm3-xp tnum">
                <span className="mk-swipe">{dh.xpToday} / {dh.xpGoal} XP</span> bugun
              </p>
            )}
            {current ? (
              <button type="button" className="btn btn-primary hm3-go" onClick={() => void open(current)} disabled={busy}>
                {doneN ? 'Davom etish' : 'Boshlash'}
              </button>
            ) : canDrill ? (
              <button type="button" className="btn btn-primary hm3-go" onClick={() => void startDrill()} disabled={starting}>
                {dh?.activeId ? 'Mashqni davom ettirish' : 'Smart mashq boshlash'}
              </button>
            ) : (
              <Link to="/plan" className="btn btn-outline hm3-go" onClick={() => haptic('tap')}>
                Rejani ko'rish
              </Link>
            )}
          </section>

          {items.length > 0 && (
            <>
              <div className="s-lh">
                <h2>Bugungi vazifalar</h2>
                <Link to="/plan" onClick={() => haptic('tap')}>
                  Butun reja
                </Link>
              </div>
              <ul className="hm3-tasks">
                {items.map((i) => {
                  const done = i.status === 'done';
                  return (
                    <li key={i.id}>
                      <button type="button" className={`hm3-task${done ? ' done' : ''}${i.id === current?.id ? ' cur' : ''}`} onClick={() => void open(i)} disabled={busy}>
                        <span className="hm3-box" aria-hidden>
                          {done && (
                            <svg width="14" height="14" viewBox="0 0 24 24">
                              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        <span className="hm3-task-t">
                          <b>{i.title}</b>
                          <small>{i.locked ? 'Pro bilan ochiladi' : itemNote(i)}</small>
                        </span>
                        {!done && <Chev />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="hm3-col st">
          <div className="hm3-tiles">
            {canDrill && dh && (
              <button type="button" className="hm3-tile drill" onClick={() => void startDrill()} disabled={starting}>
                <b>{dh.activeId ? 'Smart mashq davom etadi' : 'Smart mashq'}</b>
                <span>
                  {dh.focus.length
                    ? `Zaif joylaringiz: ${dh.focus
                        .slice(0, 2)
                        .map((f) => f.title)
                        .join(', ')}`
                    : 'Savollar sizning darajangizga moslashadi'}
                </span>
                <small className="tnum">
                  {dh.size} savol, ~{dh.minutes} daqiqa
                </small>
              </button>
            )}
            <Link to="/review" className={`hm3-tile review${reviewDue > 0 ? ' due' : ''}`} onClick={() => haptic('tap')}>
              <b>Xatolarim</b>
              <span>{reviewDue > 0 ? 'Takrorlash vaqti keldi' : "Bugun takrorlash yo'q"}</span>
              <small className="tnum">{reviewDue > 0 ? `${reviewDue} ta savol` : 'Daftar toza'}</small>
            </Link>
          </div>

          <Link to="/ustoz" className="hm3-nur" onClick={() => haptic('tap')}>
            <Nur size={46} />
            <span>
              <b>Ustoz Nur</b>
              <small>{tg.coach?.text ?? "Savolingiz bormi? Yozing yoki ovoz bilan so'rang."}</small>
            </span>
            <Chev />
          </Link>

          <Link to="/plan?view=skills" className="hm3-score" onClick={() => haptic('tap')}>
            <span>
              <small>{g.predicted !== null ? 'Bashorat' : 'Oxirgi natija'}</small>
              <b className="tnum">{score ?? '—'}</b>
            </span>
            <i aria-hidden />
            <span>
              <small>Maqsad</small>
              <b className="tnum">{g.target}</b>
            </span>
            <Chev />
          </Link>
        </div>
      </div>
      {toast}
      {err.toast}
    </div>
  );
}
