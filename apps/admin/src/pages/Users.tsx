import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminUserRow, Paged } from '@marra/shared';
import { api } from '../api';
import { Badge, Card, Loadable, Pager, examTone, fmtDay, useLoad } from '../ui';

export function UsersPage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState('');
  const [exam, setExam] = useState('');
  const [page, setPage] = useState(1);
  const s = useLoad(() => api<Paged<AdminUserRow>>('/users', { query: { q, tier, exam, page, pageSize: 30 } }), [q, tier, exam, page]);
  return (
    <>
      <div className="page-h">
        <h1>Foydalanuvchilar</h1>
      </div>
      <Card>
        <div className="row gap8 wrap">
          <input className="grow" placeholder="Ism, @username, telefon yoki Telegram ID" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} style={{ maxWidth: 380 }} />
          <select value={tier} onChange={(e) => (setTier(e.target.value), setPage(1))} style={{ width: 150 }}>
            <option value="">Hamma</option>
            <option value="pro">Pro</option>
            <option value="free">Tekin</option>
          </select>
          <select value={exam} onChange={(e) => (setExam(e.target.value), setPage(1))} style={{ width: 170 }}>
            <option value="">Har qanday imtihon</option>
            <option value="sat">SAT</option>
            <option value="ielts">IELTS</option>
            <option value="milliy">Milliy sertifikat</option>
          </select>
        </div>
        <Loadable state={s}>
          {(d) => (
            <>
              <div className="table-wrap mt">
                <table>
                  <thead>
                    <tr><th>Foydalanuvchi</th><th>Telefon</th><th>Maqsadlar</th><th>Obuna</th><th>Ro'yxatdan</th><th>Oxirgi kirish</th></tr>
                  </thead>
                  <tbody>
                    {d.items.map((u) => (
                      <tr key={u.id} className="click" onClick={() => nav(`/users/${u.id}`)}>
                        <td><b>{u.name}</b>{u.username && <div className="small mut">@{u.username}</div>}{u.isBanned && <Badge tone="bad">bloklangan</Badge>}</td>
                        <td>{u.phone ?? '—'}</td>
                        <td>{u.goals.map((g) => <Badge key={g} tone={examTone(g.split(':')[0])}>{g.replace(':', ' · ')}</Badge>)}</td>
                        <td>{u.isPro ? <Badge tone="ink">Pro · {fmtDay(u.proUntil)}</Badge> : <span className="mut">Tekin</span>}</td>
                        <td>{fmtDay(u.createdAt)}</td>
                        <td>{fmtDay(u.lastSeenAt)}</td>
                      </tr>
                    ))}
                  </tbody>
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
