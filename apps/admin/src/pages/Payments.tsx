import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminOrderRow, AdminPaymentsRes, Paged } from '@marra/shared';
import { api } from '../api';
import { Card, Loadable, Pager, fmtDate, fmtMoney, useLoad } from '../ui';

export function PaymentsPage() {
  const [tab, setTab] = useState<'payments' | 'orders'>('payments');
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const pays = useLoad(() => (tab === 'payments' ? api<AdminPaymentsRes>('/payments', { query: { provider, status, q, page, pageSize: 30 } }) : Promise.resolve(null as unknown as AdminPaymentsRes)), [tab, provider, status, q, page]);
  const orders = useLoad(() => (tab === 'orders' ? api<Paged<AdminOrderRow>>('/orders', { query: { provider: provider === 'stars' ? '' : provider, status, page, pageSize: 30 } }) : Promise.resolve(null as unknown as Paged<AdminOrderRow>)), [tab, provider, status, page]);
  const reset = () => setPage(1);
  return (
    <>
      <div className="page-h">
        <h1>To'lovlar</h1>
        <div className="tabs">
          <button className={`tab${tab === 'payments' ? ' on' : ''}`} onClick={() => (setTab('payments'), setStatus(''), reset())}>To'lovlar</button>
          <button className={`tab${tab === 'orders' ? ' on' : ''}`} onClick={() => (setTab('orders'), setStatus(''), reset())}>Buyurtmalar</button>
        </div>
      </div>
      <Card>
        <div className="row gap8 wrap">
          <select value={provider} onChange={(e) => (setProvider(e.target.value), reset())} style={{ width: 160 }}>
            <option value="">Barcha usullar</option>
            {tab === 'payments' && <option value="stars">Telegram Stars</option>}
            <option value="payme">Payme</option>
            <option value="click">Click</option>
            <option value="uzum">Uzum</option>
          </select>
          <select value={status} onChange={(e) => (setStatus(e.target.value), reset())} style={{ width: 160 }}>
            <option value="">Har qanday holat</option>
            {tab === 'orders' && <option value="pending">kutilmoqda</option>}
            <option value="paid">to'langan</option>
            {tab === 'orders' && <option value="cancelled">bekor</option>}
            <option value="refunded">qaytarilgan</option>
          </select>
          {tab === 'payments' && <input placeholder="Tranzaksiya, ism, telefon" value={q} onChange={(e) => (setQ(e.target.value), reset())} style={{ maxWidth: 280 }} />}
        </div>
        {tab === 'payments' ? (
          <Loadable state={pays}>
            {(d) => (
              <>
                <div className="row gap12 mt small">{d.totals.map((t) => <b key={t.currency}>{fmtMoney(t.amount, t.currency)} ({t.count} ta)</b>)}</div>
                <div className="table-wrap mt">
                  <table>
                    <thead><tr><th>Foydalanuvchi</th><th>Usul</th><th>Reja</th><th>Summa</th><th>Holat</th><th>Tranzaksiya</th><th>Vaqt</th></tr></thead>
                    <tbody>{d.items.map((p) => <tr key={p.id}><td><Link to={`/users/${p.user.id}`}>{p.user.name}</Link></td><td>{p.provider}</td><td>{p.plan}{p.isRecurring ? ' (avto)' : ''}</td><td>{fmtMoney(p.amount, p.currency)}</td><td>{p.status}</td><td className="small mut">{p.providerTxId}</td><td>{fmtDate(p.createdAt)}</td></tr>)}</tbody>
                  </table>
                </div>
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )}
          </Loadable>
        ) : (
          <Loadable state={orders}>
            {(d) => (
              <>
                <div className="table-wrap mt">
                  <table>
                    <thead><tr><th>Buyurtma</th><th>Foydalanuvchi</th><th>Usul</th><th>Summa</th><th>Holat</th><th>Tranzaksiya</th><th>Yaratilgan</th><th>To'langan</th></tr></thead>
                    <tbody>{d.items.map((o) => <tr key={o.id}><td className="small">{o.id}</td><td><Link to={`/users/${o.user.id}`}>{o.user.name}</Link></td><td>{o.provider}</td><td>{fmtMoney(o.amount, 'UZS')}</td><td>{o.status}</td><td className="small mut">{o.providerTxId ?? '—'}</td><td>{fmtDate(o.createdAt)}</td><td>{fmtDate(o.paidAt)}</td></tr>)}</tbody>
                  </table>
                </div>
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )}
          </Loadable>
        )}
      </Card>
    </>
  );
}
