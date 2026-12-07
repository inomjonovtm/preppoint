/**
 * Bosh sahifa — Pro (mockup 2-variant): ko'nikma ustunlari va sur'at, bugungi kun kartasi (halqa + bo'lim chiplari),
 * Ustoz Nur va Xatolarim plitkalari, keyingi bosqich. Tekin holat (daraja testi, to'lov) — Home.tsx da.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { tashkentToday, type PathRes, type Section, type SkillsRes, type TodayGoal } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { fmtDayStr } from '../components/ui';
import { SECTION_LABEL } from '../components/sections';
import { Nur } from '../components/nur';
import './home.css';

const PACE: Record<'ahead' | 'on_track' | 'behind', string> = { ahead: 'Oldinda', on_track: 'Rejada', behind: 'Orqada' };
const ORDER: Section[] = ['diag', 'vocab', 'listening', 'reading', 'writing', 'test', 'speaking', 'mock', 'review'];

function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 36;
  return (
    <svg className="hm-ring" width="96" height="96" viewBox="0 0 96 96" aria-hidden>
      <circle cx="48" cy="48" r="36" fill="none" stroke="#333" strokeWidth="10" />
      <circle cx="48" cy="48" r="36" fill="none" stroke="var(--ielts)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 48 48)" />
    </svg>
  );
}

export function HomePro({ tg, name, streak, reviewDue, switcher }: { tg: TodayGoal; name: string; streak: number | null; reviewDue: number; switcher?: ReactNode }) {
  const g = tg.goal;
  const skills = useLoad(() => api<SkillsRes>(`/skills?goalId=${encodeURIComponent(g.id)}`), [g.id]);
  const path = useLoad(() => api<PathRes>(`/path?goalId=${encodeURIComponent(g.id)}`), [g.id]);
  const today = tashkentToday();
  const total = tg.items.reduce((s, i) => s + i.minutes, 0);
  const done = tg.items.filter((i) => i.status === 'done').reduce((s, i) => s + i.minutes, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const sections = ORDER.filter((s) => tg.items.some((i) => i.section === s));
  const sectionDone = (s: Section) => tg.items.filter((i) => i.section === s).every((i) => i.status === 'done');
  const left = tg.items.filter((i) => i.status !== 'done').reduce((s, i) => s + i.minutes, 0);
  const next = path.data?.next;

  return (
    <div className="screen st s-wide hm">
      <div className="hm-head">
        <span className="hm-ava" aria-hidden>{(name || 'P').charAt(0).toUpperCase()}</span>
        <div className="hm-hi">
          <b>Salom, {name || "do'stim"}!</b>
          <small>{g.subjectTitle} · {g.daysLeft} kun qoldi</small>
        </div>
        {streak !== null && streak > 0 && <span className="hm-chip">{streak} kun</span>}
      </div>
      {switcher}

      <div className="hm-cols">
        <div className="hm-col">
          <Link to={`/day/${today}`} className="hm-today" onClick={() => haptic('tap')}>
            <Ring pct={pct} />
            <small>{path.data ? `${path.data.dayNo}-kun · ` : ''}{fmtDayStr(today)}</small>
            <b>Bugungi topshiriq</b>
            {sections.length > 0 ? (
              <span className="hm-sx">
                {sections.map((s) => (
                  <i key={s} className={sectionDone(s) ? 'on' : ''}>{SECTION_LABEL[s]}</i>
                ))}
              </span>
            ) : (
              <span className="hm-rest">Bugun dam olish kuni</span>
            )}
            {left > 0 && <span className="hm-go">Davom etish · {left} daq</span>}
            {left === 0 && total > 0 && <span className="hm-go done">Bajarildi — zo'r!</span>}
          </Link>

          <div className="hm-tiles">
            <Link to="/ustoz" className="hm-tile lime" onClick={() => haptic('tap')}>
              <b>Ustoz Nur</b>
              <span>{tg.coach?.text ?? 'Savolingiz bormi? Yozing.'}</span>
              <Nur size={56} />
            </Link>
            <Link to="/review" className="hm-tile coral" onClick={() => haptic('tap')}>
              <b>Xatolarim</b>
              <span>{reviewDue > 0 ? `${reviewDue} ta takrorlash vaqti keldi` : "Hozircha takrorlash yo'q"}</span>
              <b className="hm-big tnum">{reviewDue}</b>
            </Link>
          </div>
        </div>

        <div className="hm-col">
          <section className="hm-skills" aria-label="Ko'nikmalarim">
            <div className="between">
              <b>Ko'nikmalarim</b>
              <Link to="/plan?view=skills" className="mut small">batafsil</Link>
            </div>
            <div className="hm-bars" style={{ ['--n' as string]: skills.data?.skills.length ?? 5 }}>
              {(skills.data?.skills ?? []).map((k, i) => (
                <div key={k.key} className={`hm-bar c${i}`}>
                  <b className="tnum">{k.pct === null ? '—' : `${k.pct}%`}</b>
                  <span className="hm-track"><i style={{ height: `${k.pct ?? 0}%` }} /></span>
                  <small>{k.name}</small>
                </div>
              ))}
            </div>
          </section>
          {tg.pace && (
            <div className="hm-pace">
              <div><small>Reja</small><b className="tnum">{tg.pace.donePct}%</b></div>
              <div><small>Sur'at</small><b className={tg.pace.status === 'behind' ? 'bad' : undefined}>{PACE[tg.pace.status]}</b></div>
              <div><small>Bashorat</small><b className="tnum">{g.predictedDisplay ?? '—'}</b></div>
            </div>
          )}
          {next && (
            <Link to="/plan" className="hm-next" onClick={() => haptic('tap')}>
              <span>
                <b>Keyingi bosqich: {next.label}</b>
                <small>{fmtDayStr(next.date)}</small>
              </span>
              <span className="s-chev" aria-hidden>›</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
