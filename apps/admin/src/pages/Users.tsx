import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminUserRow, Paged } from '@marra/shared';
import { Segmented, Select } from '../controls';
import { api } from '../api';
import { Badge, Card, EXAM_COLOR, Empty, Loadable, PageHead, Pager, SearchInput, Table, examOptions, fmtDay, useLoad } from '../ui';

export function UsersPage() {
  const nav = useNavigate();
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [tier, setTier] = useState('');
  const [exam, setExam] = useState('');
  const [page, setPage] = useState(1);
  // Qidiruv yozib bo'lingach so'rov yuboriladi.
  useEffect(() => {
    const t = setTimeout(() => (setQ(input), setPage(1)), 300);
    return () => clearTimeout(t);
  }, [input]);
  const s = useLoad(() => api<Paged<AdminUserRow>>('/users', { query: { q, tier, exam, page, pageSize: 30 } }), [q, tier, exam, page]);
  return (
    <>
      <PageHead title="Foydalanuvchilar" sub={s.data ? `Jami ${s.data.total}` : undefined} />
      <Card flush>
        <div className="filters">
          <SearchInput value={input} onChange={setInput} placeholder="Ism, @username, telefon yoki Telegram ID" width={340} />
          <Segmented
            value={tier}
            onChange={(v) => (setTier(v), setPage(1))}
            aria-label="Obuna"
            options={[
              { value: '', label: 'Hamma' },
              { value: 'pro', label: 'Pro' },
              { value: 'free', label: 'Tekin' },
            ]}
          />
          <Select value={exam} onChange={(v) => (setExam(v), setPage(1))} options={examOptions('Har qanday imtihon')} className="w200" aria-label="Imtihon" />
        </div>
        <Loadable state={s}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty hint="Qidiruv yoki filtrni o'zgartirib ko'ring.">Foydalanuvchi topilmadi</Empty>
            ) : (
              <>
                <Table maxH="calc(100vh - 290px)">
                  <thead>
                    <tr>
                      <th>Foydalanuvchi</th>
                      <th>Telefon</th>
                      <th>Maqsadlar</th>
                      <th>Obuna</th>
                      <th>Ro'yxatdan</th>
                      <th>Oxirgi kirish</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((u) => (
                      <tr key={u.id} className="click" tabIndex={0} onClick={() => nav(`/users/${u.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/users/${u.id}`)}>
                        <td>
                          <div className="who">
                            <span className="who-a" aria-hidden="true">
                              {u.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <b>{u.name}</b>
                              {u.username && <div className="small mut">@{u.username}</div>}
                            </div>
                            {u.isBanned && <Badge tone="bad">bloklangan</Badge>}
                          </div>
                        </td>
                        <td className="mono-n">{u.phone ?? <span className="mut">—</span>}</td>
                        <td>
                          <div className="row gap6 wrap">
                            {u.goals.map((g) => (
                              <span key={g} className="cell-ex small">
                                <i className="dot" style={{ background: EXAM_COLOR[g.split(':')[0]] }} />
                                {g.replace(':', ' · ')}
                              </span>
                            ))}
                            {!u.goals.length && <span className="mut">—</span>}
                          </div>
                        </td>
                        <td>{u.isPro ? <Badge tone="ink">Pro · {fmtDay(u.proUntil)}</Badge> : <span className="mut">Tekin</span>}</td>
                        <td>{fmtDay(u.createdAt)}</td>
                        <td>{fmtDay(u.lastSeenAt)}</td>
                      </tr>
                    ))}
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
