/**
 * Bosh sahifa — Pro (minimal v2, 2026-12-07): faqat eng kerakli.
 *  1) salom, necha kun qoldi, imtihon;
 *  2) bugungi KEYINGI qadam — bitta katta karta va bitta tugma (to'liq ro'yxat — Reja);
 *  3) Ustoz Nur'ning bir qatori (kechki AI yozuvi) → AI bo'limi;
 *  4) ikki raqam: ketma-ket kunlar va bashorat → maqsad;
 *  5) takrorlash vaqti kelgan xatolar bo'lsa — bitta qator.
 * Tekin holat (daraja testi, to'lov) — Home.tsx da.
 */
import { Link } from 'react-router-dom';
import type { TodayGoal } from '@marra/shared';
import { haptic } from '../telegram';
import { Nur } from '../components/nur';
import { ExamChip } from '../components/examSwitch';
import { useOpenItem } from './Home';
import './home.css';

const Chev = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export function HomePro({ tg, name, streak, reviewDue }: { tg: TodayGoal; name: string; streak: number | null; reviewDue: number }) {
  const g = tg.goal;
  const { open, toast, busy } = useOpenItem();
  const items = tg.items;
  const doneN = items.filter((i) => i.status === 'done').length;
  const total = items.reduce((s, i) => s + i.minutes, 0);
  const current = items.find((i) => i.status !== 'done') ?? null;
  const score = g.predictedDisplay ?? g.lastScoreDisplay;

  return (
    <div className="screen st hm2">
      <div className="hm2-head">
        <div>
          <h1>Salom, {name || "do'stim"}!</h1>
          <small>{g.daysLeft} kun qoldi</small>
        </div>
        <ExamChip />
      </div>

      <section className="hm2-next" aria-label="Bugungi keyingi qadam">
        <small>{items.length ? `Bugun · ${doneN} / ${items.length} · ${total} daq` : 'Bugun'}</small>
        {current ? (
          <>
            <b>{current.title}</b>
            <button type="button" className="hm2-go" onClick={() => void open(current)} disabled={busy}>
              {doneN ? 'Davom etish' : 'Boshlash'} · {current.minutes} daq
            </button>
          </>
        ) : (
          <b>{items.length ? 'Bugungi reja bajarildi' : 'Bugun dam olish kuni'}</b>
        )}
        <Link to="/plan" className="hm2-all" onClick={() => haptic('tap')}>Butun reja</Link>
      </section>

      <Link to="/ustoz" className="hm2-nur" onClick={() => haptic('tap')}>
        <Nur size={44} />
        <span>{tg.coach?.text ?? 'Savolingiz bormi? Ustoz Nur ovoz bilan tushuntiradi.'}</span>
        <Chev />
      </Link>

      <div className="hm2-nums">
        <div>
          <b className="tnum">{streak ?? 0}</b>
          <small>kun ketma-ket</small>
        </div>
        <div>
          <b className="tnum">
            {score ?? '—'}
            <span> → {g.target}</span>
          </b>
          <small>{g.predicted !== null ? 'bashorat' : 'oxirgi natija'}</small>
        </div>
      </div>

      {reviewDue > 0 && (
        <Link to="/review" className="hm2-row" onClick={() => haptic('tap')}>
          <span>
            <b>Xatolarni takrorlash</b>
            <small>{reviewDue} ta savol vaqti keldi</small>
          </span>
          <Chev />
        </Link>
      )}
      {toast}
    </div>
  );
}
