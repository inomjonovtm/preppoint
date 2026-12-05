import type { StatsRes } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useBack, usePaywall } from '../components/ui';
import { useLoad } from '../hooks';
import './result.css';

function Chart({ points, target }: { points: { value: number; date: string }[]; target: number | null }) {
  if (points.length < 2) return <div className="mut small">Grafik uchun kamida 2 ta mock yoki daraja testi kerak.</div>;
  const vals = points.map((p) => p.value).concat(target ?? []);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || 1;
  const W = 300;
  const H = 120;
  const y = (v: number) => H - ((v - (lo - pad)) / (hi + pad - (lo - pad))) * H;
  const x = (i: number) => (i / (points.length - 1)) * (W - 16) + 8;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 140 }} role="img" aria-label="Ballar o'zgarishi">
      {target !== null && <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke="#EDEAE2" strokeWidth={3} strokeDasharray="6 6" />}
      <polyline fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={5} fill="var(--accent)" stroke="var(--ink)" strokeWidth={2} />)}
    </svg>
  );
}

export function Stats() {
  useBack(-1);
  const { me, exam } = useSession();
  const paywall = usePaywall();
  const goal = me.goals.find((g) => g.examCode === exam) ?? me.goals[0];
  const s = useLoad(() => api<StatsRes>(`/stats${goal ? `?goalId=${goal.id}` : ''}`), [goal?.id]);
  if (s.error) return <div className="screen no-tab"><BackLink /><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!s.data) return <Spinner />;
  const d = s.data;
  return (
    <div className="screen no-tab">
      <BackLink />
      <div className="title">Statistika{goal ? ` · ${goal.subjectTitle}` : ''}</div>
      <div className="kv">
        <div><b>{d.testsDone}</b><span>test yechildi</span></div>
        <div><b>{d.streak} kun</b><span>ketma-ket</span></div>
      </div>
      <div className="card stack8">
        <div className="h">Ballar</div>
        <Chart points={d.scores} target={goal?.target ?? null} />
        {d.scores.slice(-5).reverse().map((p, i) => <div key={i} className="between small"><span>{fmtDayStr(p.date)} · {p.kind === 'mock' ? 'mock' : 'daraja testi'}</span><b>{p.display}</b></div>)}
      </div>
      {d.topics ? (
        <div className="card stack8">
          <div className="h">Mavzular (zaifdan kuchliga)</div>
          {d.topics.length === 0 && <div className="mut small">Hali ma'lumot yo'q</div>}
          {d.topics.map((t) => (
            <div key={t.title} className="between small">
              <span className="grow">{t.title}</span>
              <span className="mini"><i style={{ width: `${t.accuracy}%` }} /></span>
              <b style={{ width: 44, textAlign: 'right' }}>{t.accuracy}%</b>
            </div>
          ))}
        </div>
      ) : (
        <div className="lock">
          <b>Mavzular bo'yicha tahlil — Pro'da</b>
          <p>Qaysi mavzularda ko'p xato qilayotganingizni ko'ring — reja shu bo'yicha moslashadi.</p>
          <button className="btn btn-lime" onClick={() => paywall('stats')}>Pro bilan ochish</button>
        </div>
      )}
    </div>
  );
}
