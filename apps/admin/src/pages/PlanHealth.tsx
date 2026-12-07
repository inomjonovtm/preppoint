/**
 * Owner: «AI reja» — har kecha (00:30) yoziladigan kechki hisobotlar bo'yicha barcha Pro o'quvchilar holati,
 * orqada qolganlar (markazi bilan), 30 kunlik voronka va shu oydagi AI xarajati turlari.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminPlanHealth } from '@marra/shared';
import { api } from '../api';
import { useAuth } from '../auth';
import { Segmented, fmtYmd } from '../controls';
import { Badge, Card, Empty, Loadable, PageHead, Table, fmtDate, fmtNum, useLoad } from '../ui';

type Filter = 'all' | 'missed3' | 'center';

const AI_KINDS: [keyof AdminPlanHealth['ai']['month'], string][] = [
  ['chat', 'Ustoz Nur chati'],
  ['coach', 'Murabbiy matni (kechki)'],
  ['speaking', 'Speaking imtihonchi'],
  ['grading', 'Writing / Speaking bahosi'],
  ['tutor', 'Savolga izoh'],
  ['generator', 'AI generator (admin)'],
];

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const usd = (n: number) => `$${n.toFixed(2)}`;

function Funnel({ f }: { f: AdminPlanHealth['funnel'] }) {
  const steps: [string, number, string][] = [
    ["Ro'yxatdan o'tdi", f.signups, ''],
    ['Daraja testini topshirdi', f.diagnostics, `${pct(f.diagnostics, f.signups)}%`],
    ["To'lov qildi", f.paid, `${pct(f.paid, f.diagnostics)}% testdan keyin`],
  ];
  return (
    <div className="ph-funnel">
      {steps.map(([label, n, note], i) => (
        <div key={label} className="ph-step">
          <div className="ph-step-h">
            <span>{label}</span>
            <b>{fmtNum(n)}</b>
          </div>
          <div className="ph-track" aria-hidden="true">
            <i className={`c${i}`} style={{ width: `${Math.max(n ? 3 : 0, pct(n, f.signups))}%` }} />
          </div>
          {note && <em>{note}</em>}
        </div>
      ))}
    </div>
  );
}

function Spend({ ai }: { ai: AdminPlanHealth['ai'] }) {
  const limit: Partial<Record<string, number>> = { chat: ai.budget.chat, coach: ai.budget.coach };
  return (
    <div className="ph-spend">
      {AI_KINDS.map(([k, label]) => {
        const v = ai.month[k];
        const cap = limit[k];
        return (
          <div key={k} className="ph-sp-r">
            <span>{label}</span>
            <b>{usd(v)}</b>
            {cap ? (
              <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={cap} aria-valuenow={v} aria-label={`${label}: chegara`}>
                <i style={{ width: `${Math.min(100, pct(v, cap))}%` }} className={v / cap > 0.85 ? 'is-hot' : ''} />
              </div>
            ) : (
              <span className="ph-sp-share">{pct(v, ai.month.total)}%</span>
            )}
            {cap ? <em>chegara {usd(cap)}</em> : <em />}
          </div>
        );
      })}
      <div className="ph-sp-total">
        <span>Jami shu oy</span>
        <b>{usd(ai.month.total)}</b>
        <em>umumiy chegara {usd(ai.budget.total)}</em>
      </div>
    </div>
  );
}

export function PlanHealthPage() {
  const s = useLoad(() => api<AdminPlanHealth>('/plan-health'));
  const { can } = useAuth();
  const [filter, setFilter] = useState<Filter>('all');
  return (
    <>
      <PageHead title="AI reja" sub="Har kecha 00:30 da AI har bir Pro o'quvchining rejasini qayta tuzadi. Bu yerda — o'sha kechki hisobotlar." />
      <Loadable state={s}>
        {(d) => {
          const st = d.stats;
          const rows = d.rows.filter((r) => (filter === 'missed3' ? r.missedStreak >= 3 : filter === 'center' ? !!r.center : true));
          const covered = pct(st.nightlyDone, st.activePro);
          return (
            <>
              <div className="grid4">
                <div className="stat stat-ink">
                  <span>Faol Pro rejalar</span>
                  <b>{fmtNum(st.activePro)}</b>
                  <em>{fmtNum(st.reported)} tasida hisobot bor</em>
                </div>
                <div className="stat stat-lime">
                  <span>Reja bo'yicha</span>
                  <b>{fmtNum(st.onTrack)}</b>
                  <em>{pct(st.onTrack, st.reported)}% hisobotli o'quvchi</em>
                </div>
                <div className={`stat${st.behind ? ' stat-warn' : ''}`}>
                  <span>Orqada</span>
                  <b>{fmtNum(st.behind)}</b>
                  <em>bajarilish past yoki 2+ kun dars yo'q</em>
                </div>
                <div className={`stat${st.missed3 ? ' stat-warn' : ''}`}>
                  <span>3+ kun dars yo'q</span>
                  <b>{fmtNum(st.missed3)}</b>
                  <em>bot va markazga ogohlantirish ketadi</em>
                </div>
              </div>

              <div className="grid3">
                <div className="stat">
                  <span>Bugungi kechki hisobot</span>
                  <b>{covered}%</b>
                  <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={covered} aria-label="Bugungi hisobot qamrovi">
                    <i style={{ width: `${covered}%` }} />
                  </div>
                  <em>
                    {st.nightlyDone} / {st.activePro} reja · {st.nightlyAt ? `oxirgisi ${fmtDate(st.nightlyAt)}` : 'bugun hali yozilmagan'}
                    {st.failedTonight > 0 && <span className="txt-bad"> · {st.failedTonight} tasi xato (ertaga qayta)</span>}
                  </em>
                </div>
                <div className="stat">
                  <span>Murabbiy matni bugun</span>
                  <b>{fmtNum(d.coach.ai)} <small className="ph-of">AI</small></b>
                  <em>{fmtNum(d.coach.template)} tasi shablon (AI o'chiq yoki budjet tugagan)</em>
                </div>
                <div className="stat">
                  <span>Daraja testidan to'lovga</span>
                  <b>{pct(d.funnel.paid, d.funnel.diagnostics)}%</b>
                  <em>oxirgi {d.funnel.days} kunda ro'yxatdan o'tganlar</em>
                </div>
              </div>

              <div className="grid2">
                <Card title="Voronka" sub={`Oxirgi ${d.funnel.days} kunda ro'yxatdan o'tganlar: nechtasi daraja testini topshirdi va to'ladi`}>
                  <Funnel f={d.funnel} />
                </Card>
                <Card
                  title="AI xarajati shu oy"
                  sub="Chat va murabbiy matnining o'z chegarasi bor; qolganlari umumiy budjetdan"
                  actions={can('analytics.read') ? <Link className="btn btn-well btn-sm" to="/ai">Batafsil</Link> : undefined}
                >
                  <Spend ai={d.ai} />
                </Card>
              </div>

              <Card
                title="Orqada qolganlar"
                sub={`Kechki hisobot bo'yicha: rejadan orqada yoki 2+ kun dars qilmagan. Markaz a'zolari markaz panelida ham ko'rinadi.${d.rowsTotal > d.rows.length ? ` Eng og'ir ${d.rows.length} tasi ko'rsatilgan (jami ${d.rowsTotal}).` : ''}`}
                flush
                actions={
                  <Segmented<Filter>
                    value={filter}
                    onChange={setFilter}
                    size="sm"
                    aria-label="Filtr"
                    options={[{ value: 'all', label: 'Hammasi' }, { value: 'missed3', label: '3+ kun' }, { value: 'center', label: 'Markazdagilar' }]}
                  />
                }
              >
                {rows.length === 0 ? (
                  <Empty hint={filter === 'all' ? "Hamma o'quvchi reja bo'yicha ketmoqda." : "Bu filtrda o'quvchi yo'q."}>Orqada qolgan yo'q</Empty>
                ) : (
                  <Table maxH={560}>
                    <thead>
                      <tr>
                        <th>O'quvchi</th>
                        <th>Markaz</th>
                        <th>Imtihon</th>
                        <th className="num">Bajarilish</th>
                        <th>Dars</th>
                        <th className="num">Bashorat / maqsad</th>
                        <th>Imtihon sanasi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.goalId}>
                          <td>
                            <Link to={`/users/${r.userId}`}><b>{r.name}</b></Link>
                            {r.username && <div className="mut small">@{r.username}</div>}
                          </td>
                          <td>
                            {r.center ?? <span className="mut">—</span>}
                            {r.group && <div className="mut small">{r.group}</div>}
                          </td>
                          <td>{r.exam}</td>
                          <td className="num"><b>{r.donePct}%</b></td>
                          <td>
                            <Badge tone={r.missedStreak >= 3 ? 'bad' : r.missedStreak ? 'line' : 'neutral'}>{r.missedStreak ? `${r.missedStreak} kun yo'q` : 'sur\'at past'}</Badge>
                            {r.asOf !== d.today && <div className="mut small">hisobot: {fmtYmd(r.asOf)}</div>}
                          </td>
                          <td className="num nowrap">{r.predicted ?? '—'} / {r.target}</td>
                          <td className="nowrap">{fmtYmd(r.examDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
