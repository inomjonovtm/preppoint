import { useState } from 'react';
import type { AdminBroadcast } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Field, Loadable, act, fmtDate, useLoad } from '../ui';

interface TextDef { key: string; default: string; value: string | null; max: number }

function TextRow({ d, onSaved }: { d: TextDef; onSaved: (rows: TextDef[]) => void }) {
  const [v, setV] = useState(d.value ?? d.default);
  const changed = v !== (d.value ?? d.default);
  return (
    <div className="q">
      <div className="q-h">
        <b className="grow">{d.key}</b>
        {d.value !== null && <Badge tone="ink">o'zgartirilgan</Badge>}
        <span className="small mut">{v.length}/{d.max}</span>
      </div>
      <textarea value={v} onChange={(e) => setV(e.target.value)} style={{ minHeight: 60 }} />
      <div className="row gap8">
        <Button small kind="ink" disabled={!changed} onClick={() => act(async () => onSaved(await api<TextDef[]>('/bot/texts', { method: 'PUT', body: { key: d.key, value: v } })), 'Saqlandi')}>Saqlash</Button>
        {d.value !== null && <Button small kind="ghost" onClick={() => act(async () => { const r = await api<TextDef[]>('/bot/texts', { method: 'PUT', body: { key: d.key, value: null } }); setV(d.default); onSaved(r); }, 'Standartga qaytarildi')}>Standart</Button>}
      </div>
    </div>
  );
}

export function BotPage() {
  const [tab, setTab] = useState<'broadcast' | 'texts'>('broadcast');
  const texts = useLoad(() => api<TextDef[]>('/bot/texts'));
  const list = useLoad(() => api<AdminBroadcast[]>('/bot/broadcasts'));
  const [text, setText] = useState('');
  const [seg, setSeg] = useState<{ activeDays?: number; tier?: string; exam?: string }>({});
  const [count, setCount] = useState<number | null>(null);
  const [filter, setFilter] = useState('');
  return (
    <>
      <div className="page-h">
        <h1>Bot</h1>
        <div className="row gap8">
          <div className="tabs">
            <button className={`tab${tab === 'broadcast' ? ' on' : ''}`} onClick={() => setTab('broadcast')}>Xabar tarqatish</button>
            <button className={`tab${tab === 'texts' ? ' on' : ''}`} onClick={() => setTab('texts')}>Matnlar</button>
          </div>
          <Button kind="ghost" onClick={() => act(() => api('/bot/sync', { body: {} }), 'Telegram bilan sinxronlandi')}>Telegram bilan sinxronlash</Button>
        </div>
      </div>
      {tab === 'broadcast' ? (
        <>
          <Card title="Yangi xabar">
            <Field label="Matn" hint="Oddiy matn; ostida «Marra'ni ochish» tugmasi bo'ladi">
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={3500} />
            </Field>
            <div className="grid3 mt">
              <Field label="Faollik">
                <select value={seg.activeDays ?? ''} onChange={(e) => setSeg({ ...seg, activeDays: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">Hamma</option><option value="7">7 kunda kirganlar</option><option value="30">30 kunda kirganlar</option>
                </select>
              </Field>
              <Field label="Obuna">
                <select value={seg.tier ?? ''} onChange={(e) => setSeg({ ...seg, tier: e.target.value || undefined })}>
                  <option value="">Hamma</option><option value="free">Tekin</option><option value="pro">Pro</option>
                </select>
              </Field>
              <Field label="Imtihon">
                <select value={seg.exam ?? ''} onChange={(e) => setSeg({ ...seg, exam: e.target.value || undefined })}>
                  <option value="">Hamma</option><option value="sat">SAT</option><option value="ielts">IELTS</option><option value="milliy">Milliy</option>
                </select>
              </Field>
            </div>
            <div className="row gap8 mt">
              <Button kind="ghost" onClick={() => act(async () => setCount((await api<{ count: number }>('/bot/broadcasts/estimate', { body: seg })).count))}>Nechta odamga?</Button>
              {count !== null && <b>{count} ta foydalanuvchi</b>}
              <div className="grow" />
              <Button kind="ink" disabled={!text.trim()} onClick={() => act(() => api('/bot/broadcasts', { body: { text, segment: seg } }), 'Navbatga qo\'yildi', 'Xabar hozir yuborilsinmi?').then((ok) => ok && (setText(''), list.reload()))}>Yuborish</Button>
            </div>
          </Card>
          <Card title="Tarix">
            <Loadable state={list}>
              {(rows) => rows.length === 0 ? <div className="empty">Hali xabar yuborilmagan</div> : (
                <table>
                  <thead><tr><th>Matn</th><th>Holat</th><th>Yuborildi</th><th>Vaqt</th><th /></tr></thead>
                  <tbody>{rows.map((b) => <tr key={b.id}><td>{b.text.slice(0, 120)}</td><td>{b.status}</td><td>{b.sent} / {b.total}{b.failed ? ` · xato ${b.failed}` : ''}</td><td>{fmtDate(b.scheduledAt)}</td><td>{(b.status === 'scheduled' || b.status === 'sending') && <Button small kind="danger" onClick={() => act(() => api(`/bot/broadcasts/${b.id}/cancel`, { body: {} }), 'Bekor qilindi').then((ok) => ok && list.reload())}>To'xtatish</Button>}</td></tr>)}</tbody>
                </table>
              )}
            </Loadable>
          </Card>
        </>
      ) : (
        <Card title="Bot matnlari" actions={<input placeholder="Qidirish" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: 220 }} />}>
          <p className="mut small" style={{ marginTop: 0 }}>{'{name}'}, {'{until}'} kabi joylar saqlanishi kerak — ular avtomatik to'ldiriladi. Telegram HTML: faqat &lt;b&gt;.</p>
          <Loadable state={texts}>
            {(rows) => (
              <div className="stack">
                {rows.filter((d) => !filter || d.key.includes(filter) || (d.value ?? d.default).toLowerCase().includes(filter.toLowerCase())).map((d) => (
                  <TextRow key={d.key} d={d} onSaved={(r) => texts.setData(r)} />
                ))}
              </div>
            )}
          </Loadable>
        </Card>
      )}
    </>
  );
}
