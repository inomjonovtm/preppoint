import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminOrderRow, AdminPaymentsRes, Paged } from '@marra/shared';
import { Select, Tabs } from '../controls';
import { api } from '../api';
import { Card, Empty, Loadable, PageHead, Pager, SearchInput, Status, Table, fmtDate, fmtMoney, useLoad } from '../ui';

const PROVIDERS = [
  { value: 'stars', label: 'Telegram Stars' },
  { value: 'payme', label: 'Payme' },
  { value: 'click', label: 'Click' },
  { value: 'uzum', label: 'Uzum' },
];

export function PaymentsPage() {
  const [tab, setTab] = useState<'payments' | 'orders'>('payments');
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState('');
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => (setQ(input), setPage(1)), 300);
    return () => clearTimeout(t);
  }, [input]);
  const pays = useLoad(() => (tab === 'payments' ? api<AdminPaymentsRes>('/payments', { query: { provider, status, q, page, pageSize: 30 } }) : Promise.resolve(null as unknown as AdminPaymentsRes)), [tab, provider, status, q, page]);
  const orders = useLoad(() => (tab === 'orders' ? api<Paged<AdminOrderRow>>('/orders', { query: { provider: provider === 'stars' ? '' : provider, status, page, pageSize: 30 } }) : Promise.resolve(null as unknown as Paged<AdminOrderRow>)), [tab, provider, status, page]);
  const reset = () => setPage(1);
  const provOpts = [{ value: '', label: 'Barcha usullar' }, ...PROVIDERS.filter((p) => tab === 'payments' || p.value !== 'stars')];
  const statusOpts = [
    { value: '', label: 'Har qanday holat' },
    ...(tab === 'orders' ? [{ value: 'pending', label: 'kutilmoqda' }] : []),
    { value: 'paid', label: "to'langan" },
    ...(tab === 'orders' ? [{ value: 'cancelled', label: 'bekor' }] : []),
    { value: 'refunded', label: 'qaytarilgan' },
  ];
  return (
    <>
      <PageHead
        title="To'lovlar"
        actions={
          <Tabs
            value={tab}
            onChange={(v) => (setTab(v), setStatus(''), setProvider(v === 'orders' && provider === 'stars' ? '' : provider), reset())}
            aria-label="Bo'lim"
            items={[
              { value: 'payments', label: "To'lovlar" },
              { value: 'orders', label: 'Buyurtmalar' },
            ]}
          />
        }
      />
      <Card flush>
        <div className="filters">
          <Select value={provider} onChange={(v) => (setProvider(v), reset())} options={provOpts} className="w200" aria-label="To'lov usuli" />
          <Select value={status} onChange={(v) => (setStatus(v), reset())} options={statusOpts} className="w200" aria-label="Holat" />
          {tab === 'payments' && <SearchInput value={input} onChange={setInput} placeholder="Tranzaksiya, ism, telefon" width={280} />}
        </div>
        {tab === 'payments' ? (
          <Loadable state={pays}>
            {(d) => (
              <>
                {d.totals.length > 0 && (
                  <div className="totals">
                    {d.totals.map((t) => (
                      <div key={t.currency}>
                        <b>{fmtMoney(t.amount, t.currency)}</b>
                        <span>{t.count} ta to'lov</span>
                      </div>
                    ))}
                  </div>
                )}
                {d.items.length === 0 ? (
                  <Empty hint="Filtrni o'zgartirib ko'ring.">To'lov topilmadi</Empty>
                ) : (
                  <Table maxH="calc(100vh - 330px)">
                    <thead>
                      <tr>
                        <th>Foydalanuvchi</th>
                        <th>Usul</th>
                        <th>Reja</th>
                        <th className="num">Summa</th>
                        <th>Holat</th>
                        <th>Tranzaksiya</th>
                        <th>Vaqt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <Link to={`/users/${p.user.id}`}>{p.user.name}</Link>
                          </td>
                          <td>{p.provider}</td>
                          <td>
                            {p.plan}
                            {p.isRecurring ? <span className="mut"> · avto</span> : ''}
                          </td>
                          <td className="num">{fmtMoney(p.amount, p.currency)}</td>
                          <td>
                            <Status s={p.status} />
                          </td>
                          <td className="small mut mono-n">{p.providerTxId}</td>
                          <td className="mut">{fmtDate(p.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )}
          </Loadable>
        ) : (
          <Loadable state={orders}>
            {(d) => (
              <>
                {d.items.length === 0 ? (
                  <Empty hint="Filtrni o'zgartirib ko'ring.">Buyurtma topilmadi</Empty>
                ) : (
                  <Table maxH="calc(100vh - 290px)">
                    <thead>
                      <tr>
                        <th>Buyurtma</th>
                        <th>Foydalanuvchi</th>
                        <th>Usul</th>
                        <th className="num">Summa</th>
                        <th>Holat</th>
                        <th>Tranzaksiya</th>
                        <th>Yaratilgan</th>
                        <th>To'langan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((o) => (
                        <tr key={o.id}>
                          <td className="small mono-n">{o.id}</td>
                          <td>
                            <Link to={`/users/${o.user.id}`}>{o.user.name}</Link>
                          </td>
                          <td>{o.provider}</td>
                          <td className="num">{fmtMoney(o.amount, 'UZS')}</td>
                          <td>
                            <Status s={o.status} />
                          </td>
                          <td className="small mut mono-n">{o.providerTxId ?? '—'}</td>
                          <td className="mut">{fmtDate(o.createdAt)}</td>
                          <td className="mut">{fmtDate(o.paidAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
              </>
            )}
          </Loadable>
        )}
      </Card>
    </>
  );
}
