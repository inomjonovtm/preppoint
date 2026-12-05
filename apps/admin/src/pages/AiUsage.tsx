import { useState } from 'react';
import type { AdminAiUsage } from '@marra/shared';
import { MonthPicker } from '../controls';
import { api } from '../api';
import { Card, Empty, Loadable, PageHead, Table, fmtDate, useLoad } from '../ui';

export function AiUsagePage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const s = useLoad(() => api<AdminAiUsage>('/ai/usage', { query: { month } }), [month]);
  return (
    <>
      <PageHead title="AI baholash" sub="Writing va Speaking baholash xarajati" actions={<MonthPicker value={month} onChange={setMonth} aria-label="Oy" />} />
      <Loadable state={s}>
        {(d) => {
          const pct = d.budget ? Math.min(100, (d.total / d.budget) * 100) : 0;
          const maxDay = Math.max(0.0001, ...d.byDay.map((x) => x.cost));
          return (
            <>
              <div className="grid4">
                <div className="stat stat-ink">
                  <span>Xarajat</span>
                  <b>${d.total.toFixed(2)}</b>
                  <div className="meter meter-dark" role="meter" aria-valuemin={0} aria-valuemax={d.budget} aria-valuenow={d.total} aria-label="Byudjet">
                    <i style={{ width: `${pct}%` }} className={pct > 85 ? 'is-hot' : ''} />
                  </div>
                  <em>chegara ${d.budget}</em>
                </div>
                <div className="stat">
                  <span>Baholandi</span>
                  <b>{d.reviews.done}</b>
                </div>
                <div className="stat">
                  <span>Baholanmadi</span>
                  <b>{d.reviews.unavailable}</b>
                  <em>tekin, limit yoki kalit yo'q</em>
                </div>
                <div className="stat">
                  <span>Xato</span>
                  <b>{d.reviews.failed}</b>
                  <em>navbatda {d.reviews.queued}</em>
                </div>
              </div>
              <div className="grid2">
                <Card title="Kunlar bo'yicha" flush>
                  {d.byDay.length === 0 ? (
                    <Empty>Bu oyda so'rov yo'q</Empty>
                  ) : (
                    <Table maxH={420}>
                      <thead>
                        <tr>
                          <th>Kun</th>
                          <th className="num">So'rov</th>
                          <th>Narx</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.byDay.map((x) => (
                          <tr key={x.date}>
                            <td>{x.date}</td>
                            <td className="num">{x.count}</td>
                            <td>
                              <div className="prog-c">
                                <div className="meter">
                                  <i style={{ width: `${(x.cost / maxDay) * 100}%` }} />
                                </div>
                                <span className="small">${x.cost.toFixed(4)}</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card>
                <Card title="Oxirgi so'rovlar" flush>
                  {d.rows.length === 0 ? (
                    <Empty>So'rov yo'q</Empty>
                  ) : (
                    <Table maxH={420}>
                      <thead>
                        <tr>
                          <th>Vaqt</th>
                          <th>Model</th>
                          <th className="num">Token</th>
                          <th className="num">Ovoz</th>
                          <th className="num">Narx</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.rows.map((r) => (
                          <tr key={r.id}>
                            <td className="mut">{fmtDate(r.createdAt)}</td>
                            <td className="small">{r.model}</td>
                            <td className="num small">
                              {r.inputTokens} / {r.outputTokens}
                            </td>
                            <td className="num">{Math.round(r.sttSeconds)} s</td>
                            <td className="num">${r.costUsd.toFixed(4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card>
              </div>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
