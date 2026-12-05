import { useState } from 'react';
import type { AdminAiUsage } from '@marra/shared';
import { api } from '../api';
import { Card, Loadable, fmtDate, useLoad } from '../ui';

export function AiUsagePage() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const s = useLoad(() => api<AdminAiUsage>('/ai/usage', { query: { month } }), [month]);
  return (
    <>
      <div className="page-h">
        <h1>AI baholash</h1>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: 180 }} />
      </div>
      <Loadable state={s}>
        {(d) => (
          <>
            <div className="grid4">
              <div className="stat sat"><b>${d.total.toFixed(2)}</b><span>xarajat (chegara ${d.budget})</span></div>
              <div className="stat"><b>{d.reviews.done}</b><span>baholandi</span></div>
              <div className="stat"><b>{d.reviews.unavailable}</b><span>baholanmadi (tekin, limit, kalit)</span></div>
              <div className="stat"><b>{d.reviews.failed}</b><span>xato · navbatda {d.reviews.queued}</span></div>
            </div>
            <Card title="Kunlar bo'yicha">
              {d.byDay.length === 0 ? <div className="empty">Ma'lumot yo'q</div> : <table><tbody>{d.byDay.map((x) => <tr key={x.date}><td>{x.date}</td><td>{x.count} ta</td><td>${x.cost.toFixed(4)}</td></tr>)}</tbody></table>}
            </Card>
            <Card title="Oxirgi so'rovlar">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Vaqt</th><th>Model</th><th>Token (kirish / chiqish)</th><th>Ovoz, s</th><th>Narx</th></tr></thead>
                  <tbody>{d.rows.map((r) => <tr key={r.id}><td>{fmtDate(r.createdAt)}</td><td>{r.model}</td><td>{r.inputTokens} / {r.outputTokens}</td><td>{Math.round(r.sttSeconds)}</td><td>${r.costUsd.toFixed(4)}</td></tr>)}</tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </Loadable>
    </>
  );
}
