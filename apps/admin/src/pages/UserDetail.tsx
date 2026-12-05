import { useState } from 'react';
import { useParams } from 'react-router-dom';
import type { AdminUserDetail } from '@marra/shared';
import { api } from '../api';
import { useAuth } from '../auth';
import { Badge, Button, Card, Field, Loadable, act, examTone, fmtDate, fmtDay, fmtMoney, useLoad } from '../ui';

export function UserDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const s = useLoad(() => api<AdminUserDetail>(`/users/${id}`), [id]);
  const [days, setDays] = useState(30);
  const [msg, setMsg] = useState('');
  return (
    <Loadable state={s}>
      {(u) => (
        <>
          <div className="page-h">
            <div>
              <h1>{u.name}</h1>
              <div className="mut small">
                {u.username ? `@${u.username} · ` : ''}Telegram ID {u.telegramId} · {u.phone ?? "telefon yo'q"} · ro'yxatdan {fmtDay(u.createdAt)}
              </div>
            </div>
            <div className="row gap8">
              {u.isPro ? <Badge tone="ink">Pro · {fmtDay(u.proUntil)} gacha</Badge> : <Badge>Tekin</Badge>}
              {u.isBanned && <Badge tone="bad">bloklangan</Badge>}
              {!u.botStarted && <Badge>botni ochmagan</Badge>}
              {u.botBlocked && <Badge tone="bad">botni bloklagan</Badge>}
            </div>
          </div>

          <div className="grid2">
            {can('users.premium') && (
              <Card title="Pro">
                <div className="row gap8 wrap">
                  <Field label="Necha kun">
                    <input type="number" min={1} max={3650} value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ width: 120 }} />
                  </Field>
                  <Button kind="ink" onClick={() => act(() => api(`/users/${u.id}/premium`, { body: { days } }), `${days} kun Pro berildi`).then((ok) => ok && s.reload())}>
                    Pro berish
                  </Button>
                  {u.isPro && (
                    <Button kind="danger" onClick={() => act(() => api(`/users/${u.id}/premium`, { method: 'DELETE' }), 'Pro olib qo\'yildi', "Pro to'liq bekor qilinsinmi? Stars avto-yangilanishi ham to'xtatiladi.").then((ok) => ok && s.reload())}>
                      Pro'ni bekor qilish
                    </Button>
                  )}
                </div>
              </Card>
            )}
            <Card title="Bot orqali xabar">
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Xabar matni" />
              <div className="row gap8 mt">
                <Button disabled={!msg.trim() || !can('users.premium')} onClick={() => act(() => api(`/users/${u.id}/message`, { body: { text: msg } }), 'Yuborildi').then((ok) => ok && setMsg(''))}>
                  Yuborish
                </Button>
                {can('users.ban') &&
                  (u.isBanned ? (
                    <Button kind="ghost" onClick={() => act(() => api(`/users/${u.id}/unban`, { body: {} }), 'Blokdan chiqarildi').then((ok) => ok && s.reload())}>Blokdan chiqarish</Button>
                  ) : (
                    <Button kind="danger" onClick={() => act(() => api(`/users/${u.id}/ban`, { body: {} }), 'Bloklandi', 'Foydalanuvchi bloklansinmi?').then((ok) => ok && s.reload())}>Bloklash</Button>
                  ))}
              </div>
            </Card>
          </div>

          <Card title="Maqsadlar va reja">
            {u.goalList.length === 0 ? <div className="empty">Maqsad yo'q</div> : (
              <table>
                <thead><tr><th>Imtihon</th><th>Maqsad</th><th>Sana</th><th>Reja</th><th>Holat</th></tr></thead>
                <tbody>
                  {u.goalList.map((g) => (
                    <tr key={g.id}>
                      <td><Badge tone={examTone(g.exam)}>{g.exam.toUpperCase()}</Badge> {g.subject ?? ''}</td>
                      <td>{g.target}</td>
                      <td>{g.examDate}</td>
                      <td>{g.progress.done} / {g.progress.total}</td>
                      <td>{g.active ? 'faol' : 'yopilgan'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <Card title="Testlar">
            {u.attempts.length === 0 ? <div className="empty">Hali test yechmagan</div> : (
              <table>
                <thead><tr><th>Test</th><th>Turi</th><th>Ball</th><th>Holat</th><th>Vaqt</th></tr></thead>
                <tbody>{u.attempts.map((a) => <tr key={a.id}><td>{a.test}</td><td>{a.kind}</td><td>{a.score ?? '—'}</td><td>{a.status === 'submitted' ? 'yakunlangan' : 'davom etmoqda'}</td><td>{fmtDate(a.startedAt)}</td></tr>)}</tbody>
              </table>
            )}
          </Card>

          <Card title="To'lovlar">
            {u.payments.length === 0 ? <div className="empty">To'lov yo'q</div> : (
              <table>
                <thead><tr><th>Usul</th><th>Reja</th><th>Summa</th><th>Holat</th><th>Tranzaksiya</th><th>Vaqt</th><th /></tr></thead>
                <tbody>
                  {u.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.provider}</td><td>{p.plan}</td><td>{fmtMoney(p.amount, p.currency)}</td><td>{p.status}</td><td className="small mut">{p.providerTxId}</td><td>{fmtDate(p.createdAt)}</td>
                      <td>{p.provider === 'stars' && p.status === 'paid' && can('payments.refund') && <Button small kind="danger" onClick={() => act(() => api(`/payments/${p.id}/refund`, { body: {} }), 'Qaytarildi', `${p.amount} Stars qaytarilsinmi? Pro muddati qisqaradi.`).then((ok) => ok && s.reload())}>Qaytarish</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <div className="grid2">
            <Card title="Buyurtmalar (Click / Payme / Uzum)">
              {u.orders.length === 0 ? <div className="empty">Buyurtma yo'q</div> : (
                <table><tbody>{u.orders.map((o) => <tr key={o.id}><td>{o.provider}</td><td>{fmtMoney(o.amount, 'UZS')}</td><td>{o.status}</td><td>{fmtDate(o.createdAt)}</td></tr>)}</tbody></table>
              )}
            </Card>
            <Card title="Obuna tarixi">
              {u.subscriptions.length === 0 ? <div className="empty">Yo'q</div> : (
                <table><tbody>{u.subscriptions.map((x) => <tr key={x.id}><td>{x.provider}{x.source ? ` · ${x.source}` : ''}</td><td>{x.days} kun</td><td>{x.status}</td><td>{fmtDay(x.expiresAt)} gacha</td></tr>)}</tbody></table>
              )}
            </Card>
          </div>
        </>
      )}
    </Loadable>
  );
}
