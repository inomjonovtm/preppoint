import { useState } from 'react';
import type { AdminAccountRow } from '@marra/shared';
import { Modal, Segmented, Select } from '../controls';
import { api } from '../api';
import { useAuth } from '../auth';
import { Badge, Button, Card, Empty, Field, Loadable, PageHead, Table, act, fmtDate, useLoad } from '../ui';

const ROLES: Record<string, string> = { owner: "Egasi (to'liq)", content: 'Kontent', support: "Qo'llab-quvvatlash" };
const ROLE_HINT: Record<string, string> = { owner: 'Hamma narsa, adminlar va sozlamalar', content: 'Testlar, savollar, import, statistika', support: "Foydalanuvchilarni ko'rish" };
const roleOpts = Object.entries(ROLES).map(([value, label]) => ({ value, label, hint: ROLE_HINT[value] }));

export function AdminsPage() {
  const { me } = useAuth();
  const s = useLoad(() => api<AdminAccountRow[]>('/admins'));
  const [f, setF] = useState({ email: '', name: '', role: 'content', password: '' });
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHead
        title="Adminlar"
        sub="Panelga kirish huquqi bor xodimlar"
        actions={
          <Button kind="ink" onClick={() => setAdding(true)}>
            Yangi admin
          </Button>
        }
      />
      <Card flush>
        <Loadable state={s}>
          {(rows) =>
            rows.length === 0 ? (
              <Empty>Admin yo'q</Empty>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>Admin</th>
                    <th>Rol</th>
                    <th>Oxirgi kirish</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id} className={a.isActive ? undefined : 'is-past'}>
                      <td>
                        <div className="who">
                          <span className="who-a" aria-hidden="true">
                            {a.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <b>{a.name}</b>
                            {a.id === me?.id && <span className="mut small"> · siz</span>}
                            <div className="small mut">{a.email}</div>
                          </div>
                          {!a.isActive && <Badge tone="bad">o'chirilgan</Badge>}
                        </div>
                      </td>
                      <td className="w240">
                        {a.role === 'center' ? (
                          <Badge tone="line">O'quv markazi admini</Badge>
                        ) : (
                        <Select size="sm" value={a.role} onChange={(v) => v !== a.role && act(() => api(`/admins/${a.id}`, { method: 'PATCH', body: { role: v } }), "Rol o'zgardi").then(() => s.reload())} options={roleOpts} aria-label={`${a.name}: rol`} popWidth={280} />
                        )}
                      </td>
                      <td className="mut">{fmtDate(a.lastLoginAt)}</td>
                      <td className="right">
                        <Button small kind={a.isActive ? 'danger' : 'ghost'} onClick={() => act(() => api(`/admins/${a.id}`, { method: 'PATCH', body: { isActive: !a.isActive } }), a.isActive ? "O'chirildi" : 'Yoqildi', a.isActive ? `${a.name} panelga kira olmaydi. Davom etilsinmi?` : undefined).then(() => s.reload())}>
                          {a.isActive ? "O'chirish" : 'Yoqish'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          }
        </Loadable>
      </Card>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Yangi admin"
        footer={
          <>
            <Button kind="well" onClick={() => setAdding(false)}>
              Bekor qilish
            </Button>
            <Button kind="ink" disabled={!f.email || !f.name || f.password.length < 10} onClick={() => act(() => api('/admins', { body: f }), "Admin qo'shildi").then((ok) => ok && (setF({ email: '', name: '', role: 'content', password: '' }), setAdding(false), s.reload()))}>
              Qo'shish
            </Button>
          </>
        }
      >
        <div className="stack14">
          <div className="grid2">
            <Field label="Ism">
              <input data-autofocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </Field>
          </div>
          <Field label="Rol" group hint={ROLE_HINT[f.role]}>
            <Segmented value={f.role} onChange={(v) => setF({ ...f, role: v })} aria-label="Rol" options={Object.entries(ROLES).map(([value, label]) => ({ value, label }))} />
          </Field>
          <Field label="Parol" hint={f.password && f.password.length < 10 ? `Yana ${10 - f.password.length} belgi` : 'Kamida 10 belgi'}>
            <input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </>
  );
}
