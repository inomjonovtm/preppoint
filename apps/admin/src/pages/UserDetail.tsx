import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AdminUserDetail } from '@marra/shared';
import { Stepper } from '../controls';
import { api } from '../api';
import { useAuth } from '../auth';
import { Badge, Button, Card, EXAM_COLOR, Empty, Loadable, Status, Table, act, fmtDate, fmtDay, fmtMoney, useLoad } from '../ui';

const PRESETS = [7, 30, 90, 365];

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
          <div className="crumb">
            <Link to="/users">Foydalanuvchilar</Link>
            <span>/</span>
            {u.name}
          </div>
          <div className="page-h">
            <div className="who who-lg">
              <span className="who-a" aria-hidden="true">
                {u.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="page-h-t">
                <h1>{u.name}</h1>
                <div className="page-sub">
                  {u.username ? `@${u.username} · ` : ''}Telegram ID {u.telegramId} · {u.phone ?? "telefon yo'q"} · ro'yxatdan {fmtDay(u.createdAt)}
                </div>
              </div>
            </div>
            <div className="row gap6 wrap">
              {u.isPro ? <Badge tone="ink">Pro · {fmtDay(u.proUntil)} gacha</Badge> : <Badge>Tekin</Badge>}
              {u.isBanned && <Badge tone="bad">bloklangan</Badge>}
              {!u.botStarted && <Badge tone="line">botni ochmagan</Badge>}
              {u.botBlocked && <Badge tone="bad">botni bloklagan</Badge>}
            </div>
          </div>

          <div className="grid2">
            {can('users.premium') && (
              <Card title="Pro berish" sub={u.isPro ? `Hozir: ${fmtDay(u.proUntil)} gacha. Yangi muddat qo'shiladi.` : 'Muddat bugundan hisoblanadi.'}>
                <div className="stack12">
                  <div className="row gap8 wrap">
                    <Stepper value={days} onChange={setDays} min={1} max={3650} suffix="kun" aria-label="Necha kun" />
                    <div className="row gap6 wrap">
                      {PRESETS.map((p) => (
                        <button key={p} type="button" className={`chip-b${days === p ? ' is-on' : ''}`} onClick={() => setDays(p)}>
                          {p === 365 ? '1 yil' : `${p} kun`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="row gap8 wrap">
                    <Button kind="ink" onClick={() => act(() => api(`/users/${u.id}/premium`, { body: { days } }), `${days} kun Pro berildi`).then((ok) => ok && s.reload())}>
                      {days} kun Pro berish
                    </Button>
                    {u.isPro && (
                      <Button kind="danger" onClick={() => act(() => api(`/users/${u.id}/premium`, { method: 'DELETE' }), "Pro olib qo'yildi", "Pro to'liq bekor qilinsinmi? Stars avto-yangilanishi ham to'xtatiladi.").then((ok) => ok && s.reload())}>
                        Pro'ni bekor qilish
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )}
            <Card title="Bot orqali xabar" sub={u.botBlocked ? 'Foydalanuvchi botni bloklagan — xabar yetib bormaydi' : undefined}>
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Xabar matni" aria-label="Xabar matni" rows={3} />
              <div className="row gap8 mt">
                <Button disabled={!msg.trim() || !can('users.premium')} onClick={() => act(() => api(`/users/${u.id}/message`, { body: { text: msg } }), 'Yuborildi').then((ok) => ok && setMsg(''))}>
                  Yuborish
                </Button>
                <span className="grow" />
                {can('users.ban') &&
                  (u.isBanned ? (
                    <Button kind="ghost" onClick={() => act(() => api(`/users/${u.id}/unban`, { body: {} }), 'Blokdan chiqarildi').then((ok) => ok && s.reload())}>
                      Blokdan chiqarish
                    </Button>
                  ) : (
                    <Button kind="danger" onClick={() => act(() => api(`/users/${u.id}/ban`, { body: {} }), 'Bloklandi', 'Foydalanuvchi bloklansinmi?').then((ok) => ok && s.reload())}>
                      Bloklash
                    </Button>
                  ))}
              </div>
            </Card>
          </div>

          <Card title="Maqsadlar va reja" flush>
            {u.goalList.length === 0 ? (
              <Empty>Maqsad yo'q</Empty>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>Imtihon</th>
                    <th className="num">Maqsad</th>
                    <th>Sana</th>
                    <th>Reja</th>
                    <th>Holat</th>
                  </tr>
                </thead>
                <tbody>
                  {u.goalList.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <span className="cell-ex">
                          <i className="dot" style={{ background: EXAM_COLOR[g.exam] }} />
                          <b>{g.exam.toUpperCase()}</b> {g.subject ?? ''}
                        </span>
                      </td>
                      <td className="num">{g.target}</td>
                      <td>{g.examDate}</td>
                      <td>
                        <div className="prog-c">
                          <div className="meter">
                            <i style={{ width: `${g.progress.total ? (g.progress.done / g.progress.total) * 100 : 0}%` }} />
                          </div>
                          <span className="small mut">
                            {g.progress.done} / {g.progress.total}
                          </span>
                        </div>
                      </td>
                      <td>{g.active ? <Status s="active" /> : <Status s="expired" label="yopilgan" />}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card title="Testlar" flush>
            {u.attempts.length === 0 ? (
              <Empty>Hali test yechmagan</Empty>
            ) : (
              <Table maxH={420}>
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Turi</th>
                    <th className="num">Ball</th>
                    <th>Holat</th>
                    <th>Vaqt</th>
                  </tr>
                </thead>
                <tbody>
                  {u.attempts.map((a) => (
                    <tr key={a.id}>
                      <td>{a.test}</td>
                      <td>{a.kind}</td>
                      <td className="num">{a.score ?? '—'}</td>
                      <td>
                        <Status s={a.status === 'submitted' ? 'submitted' : 'in_progress'} />
                      </td>
                      <td className="mut">{fmtDate(a.startedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card title="To'lovlar" flush>
            {u.payments.length === 0 ? (
              <Empty>To'lov yo'q</Empty>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>Usul</th>
                    <th>Reja</th>
                    <th className="num">Summa</th>
                    <th>Holat</th>
                    <th>Tranzaksiya</th>
                    <th>Vaqt</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {u.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.provider}</td>
                      <td>{p.plan}</td>
                      <td className="num">{fmtMoney(p.amount, p.currency)}</td>
                      <td>
                        <Status s={p.status} />
                      </td>
                      <td className="small mut mono-n">{p.providerTxId}</td>
                      <td className="mut">{fmtDate(p.createdAt)}</td>
                      <td>
                        {p.provider === 'stars' && p.status === 'paid' && can('payments.refund') && (
                          <Button small kind="danger" onClick={() => act(() => api(`/payments/${p.id}/refund`, { body: {} }), 'Qaytarildi', `${p.amount} Stars qaytarilsinmi? Pro muddati qisqaradi.`).then((ok) => ok && s.reload())}>
                            Qaytarish
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <div className="grid2">
            <Card title="Buyurtmalar" sub="Click / Payme / Uzum" flush>
              {u.orders.length === 0 ? (
                <Empty>Buyurtma yo'q</Empty>
              ) : (
                <Table>
                  <tbody>
                    {u.orders.map((o) => (
                      <tr key={o.id}>
                        <td>{o.provider}</td>
                        <td className="num">{fmtMoney(o.amount, 'UZS')}</td>
                        <td>
                          <Status s={o.status} />
                        </td>
                        <td className="mut">{fmtDate(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
            <Card title="Obuna tarixi" flush>
              {u.subscriptions.length === 0 ? (
                <Empty>Obuna yo'q</Empty>
              ) : (
                <Table>
                  <tbody>
                    {u.subscriptions.map((x) => (
                      <tr key={x.id}>
                        <td>
                          {x.provider}
                          {x.source ? <span className="mut"> · {x.source}</span> : ''}
                        </td>
                        <td>{x.days} kun</td>
                        <td>
                          <Status s={x.status} />
                        </td>
                        <td className="mut">{fmtDay(x.expiresAt)} gacha</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </div>
        </>
      )}
    </Loadable>
  );
}
