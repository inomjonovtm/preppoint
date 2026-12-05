import { useState } from 'react';
import type { AdminAccountRow } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Field, Loadable, act, fmtDate, useLoad } from '../ui';

const ROLES: Record<string, string> = { owner: "Egasi (to'liq)", content: 'Kontent', support: "Qo'llab-quvvatlash" };

export function AdminsPage() {
  const s = useLoad(() => api<AdminAccountRow[]>('/admins'));
  const [f, setF] = useState({ email: '', name: '', role: 'content', password: '' });
  return (
    <>
      <div className="page-h"><h1>Adminlar</h1></div>
      <Card title="Yangi admin">
        <div className="grid4">
          <Field label="Email"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Ism"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Rol"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Parol (kamida 10 belgi)"><input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        </div>
        <Button className="mt" kind="ink" disabled={!f.email || !f.name || f.password.length < 10} onClick={() => act(() => api('/admins', { body: f }), 'Admin qo\'shildi').then((ok) => ok && (setF({ email: '', name: '', role: 'content', password: '' }), s.reload()))}>Qo'shish</Button>
      </Card>
      <Card>
        <Loadable state={s}>
          {(rows) => (
            <table>
              <thead><tr><th>Admin</th><th>Rol</th><th>Oxirgi kirish</th><th /></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.name}</b><div className="small mut">{a.email}</div>{!a.isActive && <Badge tone="bad">o'chirilgan</Badge>}</td>
                    <td><select value={a.role} onChange={(e) => act(() => api(`/admins/${a.id}`, { method: 'PATCH', body: { role: e.target.value } }), 'Rol o\'zgardi').then(() => s.reload())} style={{ width: 200 }}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                    <td>{fmtDate(a.lastLoginAt)}</td>
                    <td><Button small kind={a.isActive ? 'danger' : 'ghost'} onClick={() => act(() => api(`/admins/${a.id}`, { method: 'PATCH', body: { isActive: !a.isActive } }), a.isActive ? "O'chirildi" : 'Yoqildi').then(() => s.reload())}>{a.isActive ? "O'chirish" : 'Yoqish'}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Loadable>
      </Card>
    </>
  );
}
