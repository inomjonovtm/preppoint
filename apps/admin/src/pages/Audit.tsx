import { useEffect, useState } from 'react';
import type { AuditEntry, Paged } from '@marra/shared';
import { Select } from '../controls';
import { api } from '../api';
import { Card, Empty, Loadable, PageHead, Pager, SearchInput, Table, fmtDate, useLoad } from '../ui';

const ENTITIES: Record<string, string> = {
  user: 'Foydalanuvchi',
  payment: "To'lov",
  settings: 'Sozlamalar',
  test: 'Test',
  questions: 'Savollar',
  subject: 'Fan',
  topic: 'Mavzu',
  media: 'Media',
  broadcast: 'Xabar tarqatish',
  admin: 'Admin',
  exam_date: 'Imtihon sanasi',
  bot_text: 'Bot matni',
};

export function AuditPage() {
  const [input, setInput] = useState('');
  const [actor, setActor] = useState('');
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => (setActor(input), setPage(1)), 300);
    return () => clearTimeout(t);
  }, [input]);
  const s = useLoad(() => api<Paged<AuditEntry>>('/audit', { query: { actor, entity, page, pageSize: 50 } }), [actor, entity, page]);
  return (
    <>
      <PageHead title="Audit jurnali" sub="Adminlarning har bir yozuvchi amali" />
      <Card flush>
        <div className="filters">
          <SearchInput value={input} onChange={setInput} placeholder="Admin email" width={260} />
          <Select value={entity} onChange={(v) => (setEntity(v), setPage(1))} className="w220" aria-label="Obyekt" options={[{ value: '', label: 'Har qanday obyekt' }, ...Object.entries(ENTITIES).map(([value, label]) => ({ value, label, hint: value }))]} />
        </div>
        <Loadable state={s}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty hint="Filtrni o'zgartirib ko'ring.">Yozuv yo'q</Empty>
            ) : (
              <>
                <Table maxH="calc(100vh - 290px)">
                  <thead>
                    <tr>
                      <th>Vaqt</th>
                      <th>Kim</th>
                      <th>Amal</th>
                      <th>Obyekt</th>
                      <th>Ma'lumot</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((a) => {
                      const json = a.data === null || a.data === undefined ? '' : JSON.stringify(a.data);
                      const long = json.length > 90;
                      return (
                        <tr key={a.id}>
                          <td className="mut nowrap">{fmtDate(a.createdAt)}</td>
                          <td>{a.actor}</td>
                          <td>
                            <span className="badge badge-line">{a.action}</span>
                          </td>
                          <td>
                            {ENTITIES[a.entity] ?? a.entity} {a.entityId && <span className="small mut mono-n">{a.entityId}</span>}
                          </td>
                          <td>
                            {json &&
                              (long && open !== a.id ? (
                                <button type="button" className="code-b" onClick={() => setOpen(a.id)} aria-label="To'liq ko'rsatish">
                                  {json.slice(0, 90)}…
                                </button>
                              ) : (
                                <pre className="code" onClick={() => long && setOpen(null)}>
                                  {long ? JSON.stringify(a.data, null, 2) : json}
                                </pre>
                              ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )
          }
        </Loadable>
      </Card>
    </>
  );
}
