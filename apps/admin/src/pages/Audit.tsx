import { useState } from 'react';
import type { AuditEntry, Paged } from '@marra/shared';
import { api } from '../api';
import { Card, Loadable, Pager, fmtDate, useLoad } from '../ui';

export function AuditPage() {
  const [actor, setActor] = useState('');
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const s = useLoad(() => api<Paged<AuditEntry>>('/audit', { query: { actor, entity, page, pageSize: 50 } }), [actor, entity, page]);
  return (
    <>
      <div className="page-h"><h1>Audit jurnali</h1></div>
      <Card>
        <div className="row gap8">
          <input placeholder="Admin email" value={actor} onChange={(e) => (setActor(e.target.value), setPage(1))} style={{ maxWidth: 260 }} />
          <select value={entity} onChange={(e) => (setEntity(e.target.value), setPage(1))} style={{ width: 200 }}>
            <option value="">Har qanday obyekt</option>
            {['user', 'payment', 'settings', 'test', 'questions', 'subject', 'topic', 'broadcast', 'admin', 'exam_date', 'bot_text'].map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <Loadable state={s}>
          {(d) => (
            <>
              <div className="table-wrap mt">
                <table>
                  <thead><tr><th>Vaqt</th><th>Kim</th><th>Amal</th><th>Obyekt</th><th>Ma'lumot</th></tr></thead>
                  <tbody>{d.items.map((a) => <tr key={a.id}><td>{fmtDate(a.createdAt)}</td><td>{a.actor}</td><td>{a.action}</td><td>{a.entity} <span className="small mut">{a.entityId}</span></td><td><pre className="code" style={{ margin: 0, maxWidth: 420 }}>{JSON.stringify(a.data)}</pre></td></tr>)}</tbody>
                </table>
              </div>
              <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
            </>
          )}
        </Loadable>
      </Card>
    </>
  );
}
