/**
 * Markaz admini: «Orqada qolganlar» (mockup 5) — rejadan orqada yoki 2+ kun dars qilmagan o'quvchilar, bot orqali
 * eslatma va har kuni 07:00 dagi Telegram hisobotini ulash.
 */
import { useMemo, useState } from 'react';
import type { CenterBehindRes } from '@marra/shared';
import { api } from '../../api';
import { Segmented, fmtYmd } from '../../controls';
import { Badge, Button, Card, Empty, PageHead, Spinner, Table, fmtNum, useLoad } from '../../ui';

type Filter = 'all' | 'missed3' | string;

export function CenterBehindPage() {
  const s = useLoad(() => api<CenterBehindRes>('/center/behind'));
  const [filter, setFilter] = useState<Filter>('all');
  const [sent, setSent] = useState<Record<string, 'ok' | 'limit' | 'busy'>>({});
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [linkErr, setLinkErr] = useState<string | null>(null);

  const groups = useMemo(() => [...new Set((s.data?.rows ?? []).map((r) => r.group).filter(Boolean))].slice(0, 6), [s.data]);
  const rows = (s.data?.rows ?? []).filter((r) => (filter === 'all' ? true : filter === 'missed3' ? r.missedStreak >= 3 : r.group === filter));

  const nudge = async (memberId: string) => {
    setSent((x) => ({ ...x, [memberId]: 'busy' }));
    try {
      await api(`/center/members/${memberId}/nudge`, { method: 'POST', body: {} });
      setSent((x) => ({ ...x, [memberId]: 'ok' }));
    } catch {
      setSent((x) => ({ ...x, [memberId]: 'limit' }));
    }
  };
  const connect = async () => {
    setLinkErr(null);
    try {
      setLink(await api<{ url: string; expiresAt: string }>('/me/telegram-link', { method: 'POST', body: {} }));
    } catch (e) {
      setLinkErr(e instanceof Error ? e.message : 'Xato');
    }
  };

  if (s.error && !s.data) return <div className="alert">{s.error}</div>;
  if (!s.data) return <Spinner />;
  const st = s.data.stats;
  return (
    <>
      <PageHead title="Orqada qolganlar" sub="Rejadan orqada yoki 2+ kun dars qilmagan o'quvchilar. Har kecha yangilanadi." />
      <div className="grid4">
        <div className="stat stat-ink">
          <span>Faol o'quvchilar</span>
          <b>{fmtNum(st.active)}</b>
          <em>Pro va faol reja bilan</em>
        </div>
        <div className="stat">
          <span>Rejada</span>
          <b>{fmtNum(st.onTrack)}</b>
          <em>reja bo'yicha ketmoqda</em>
        </div>
        <div className={`stat${st.behind ? ' stat-warn' : ''}`}>
          <span>Orqada</span>
          <b>{fmtNum(st.behind)}</b>
          <em>bajarilish past yoki 2+ kun</em>
        </div>
        <div className={`stat${st.missed3 ? ' stat-warn' : ''}`}>
          <span>3+ kun dars yo'q</span>
          <b>{fmtNum(st.missed3)}</b>
          <em>kunlik hisobotga kiradi</em>
        </div>
      </div>

      <Card
        title="O'quvchilar"
        flush
        actions={
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            size="sm"
            aria-label="Filtr"
            options={[{ value: 'all', label: 'Hammasi' }, { value: 'missed3', label: '3+ kun' }, ...groups.map((g) => ({ value: g, label: g }))]}
          />
        }
      >
        {rows.length === 0 ? (
          <Empty hint={filter === 'all' ? "Hamma o'quvchi reja bo'yicha ketmoqda." : "Bu filtrda o'quvchi yo'q."}>Orqada qolgan yo'q</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>O'quvchi</th>
                <th>Imtihon</th>
                <th className="num">Reja bajarilishi</th>
                <th>Oxirgi dars</th>
                <th className="num">Bashorat / maqsad</th>
                <th aria-label="Amal" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const state = sent[r.memberId];
                return (
                  <tr key={r.memberId}>
                    <td>
                      <b>{r.name}</b>
                      {r.group && <div className="mut small">{r.group}</div>}
                    </td>
                    <td>{r.exam}</td>
                    <td className="num"><b>{r.donePct}%</b></td>
                    <td>
                      <Badge tone={r.missedStreak >= 3 ? 'bad' : 'line'}>{r.missedStreak ? `${r.missedStreak} kun dars yo'q` : 'faol'}</Badge>
                      {r.lastActive && <div className="mut small">oxirgi: {fmtYmd(r.lastActive)}</div>}
                    </td>
                    <td className="num nowrap">{r.predicted ?? '—'} / {r.target}</td>
                    <td className="num">
                      <Button kind="ghost" small disabled={!!state} onClick={() => nudge(r.memberId)}>
                        {state === 'ok' ? 'Yuborildi' : state === 'limit' ? 'Bugun yuborilgan' : state === 'busy' ? 'Yuborilmoqda…' : 'Eslatma yuborish'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Card title="Har kuni ertalab Telegram'da qisqa hisobot" sub="Telegram'ni ulang — 07:00 da 3+ kun dars qilmaganlar haqida bitta xabar keladi.">
        {link ? (
          <p>
            Havolani 10 daqiqa ichida oching va botda «Start» ni bosing:{' '}
            <a href={link.url} target="_blank" rel="noreferrer">{link.url}</a>
          </p>
        ) : (
          <Button onClick={connect}>Telegram'ni ulash</Button>
        )}
        {linkErr && <div className="alert">{linkErr}</div>}
      </Card>
    </>
  );
}
