import { useState } from 'react';
import type { AdminBroadcast } from '@marra/shared';
import { Segmented, Tabs } from '../controls';
import { api } from '../api';
import { Badge, Button, Card, Empty, Field, Loadable, PageHead, SearchInput, Status, Table, act, fmtDate, useLoad } from '../ui';

interface TextDef { key: string; default: string; value: string | null; max: number }

function TextRow({ d, onSaved }: { d: TextDef; onSaved: (rows: TextDef[]) => void }) {
  const [v, setV] = useState(d.value ?? d.default);
  const changed = v !== (d.value ?? d.default);
  return (
    <div className={`btxt${changed ? ' is-changed' : ''}`}>
      <div className="btxt-h">
        <code>{d.key}</code>
        {d.value !== null && <Badge tone="ink">o'zgartirilgan</Badge>}
        <span className="grow" />
        <span className={`small ${v.length > d.max ? 'txt-bad' : 'mut'}`}>
          {v.length}/{d.max}
        </span>
      </div>
      <textarea value={v} onChange={(e) => setV(e.target.value)} rows={2} aria-label={d.key} />
      <div className="row gap6">
        <Button small kind="ink" disabled={!changed} onClick={() => act(async () => onSaved(await api<TextDef[]>('/bot/texts', { method: 'PUT', body: { key: d.key, value: v } })), 'Saqlandi')}>
          Saqlash
        </Button>
        {changed && (
          <Button small kind="well" onClick={() => setV(d.value ?? d.default)}>
            Bekor
          </Button>
        )}
        {d.value !== null && (
          <Button
            small
            kind="well"
            onClick={() =>
              act(async () => {
                const r = await api<TextDef[]>('/bot/texts', { method: 'PUT', body: { key: d.key, value: null } });
                setV(d.default);
                onSaved(r);
              }, 'Standartga qaytarildi')
            }
          >
            Standart
          </Button>
        )}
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
  const setSegment = (p: typeof seg) => (setSeg(p), setCount(null));
  return (
    <>
      <PageHead
        title="Bot"
        actions={
          <>
            <Tabs
              value={tab}
              onChange={setTab}
              aria-label="Bo'lim"
              items={[
                { value: 'broadcast', label: 'Xabar tarqatish' },
                { value: 'texts', label: 'Matnlar' },
              ]}
            />
            <Button kind="ghost" onClick={() => act(() => api('/bot/sync', { body: {} }), 'Telegram bilan sinxronlandi')}>
              Telegram bilan sinxronlash
            </Button>
          </>
        }
      />
      {tab === 'broadcast' ? (
        <>
          <Card title="Yangi xabar" sub="Oddiy matn; ostida «PrepPoint'ni ochish» tugmasi bo'ladi">
            <div className="stack14">
              <Field label="Matn" hint={`${text.length} / 3500`}>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={3500} rows={5} placeholder="Xabar matni" />
              </Field>
              <div className="grid3">
                <Field label="Faollik" group>
                  <Segmented
                    value={String(seg.activeDays ?? '')}
                    onChange={(v) => setSegment({ ...seg, activeDays: v ? Number(v) : undefined })}
                    aria-label="Faollik"
                    options={[
                      { value: '', label: 'Hamma' },
                      { value: '7', label: '7 kunda' },
                      { value: '30', label: '30 kunda' },
                    ]}
                  />
                </Field>
                <Field label="Obuna" group>
                  <Segmented
                    value={seg.tier ?? ''}
                    onChange={(v) => setSegment({ ...seg, tier: v || undefined })}
                    aria-label="Obuna"
                    options={[
                      { value: '', label: 'Hamma' },
                      { value: 'free', label: 'Tekin' },
                      { value: 'pro', label: 'Pro' },
                    ]}
                  />
                </Field>
                <Field label="Imtihon" group>
                  <Segmented
                    value={seg.exam ?? ''}
                    onChange={(v) => setSegment({ ...seg, exam: v || undefined })}
                    aria-label="Imtihon"
                    options={[
                      { value: '', label: 'Hamma' },
                      { value: 'sat', label: 'SAT', tone: 'sat' },
                      { value: 'ielts', label: 'IELTS', tone: 'ielts' },
                      { value: 'milliy', label: 'Milliy', tone: 'milliy' },
                      { value: 'cefr', label: 'CEFR', tone: 'cefr' },
                    ]}
                  />
                </Field>
              </div>
              <div className="row gap8 wrap">
                <Button kind="well" onClick={() => act(async () => setCount((await api<{ count: number }>('/bot/broadcasts/estimate', { body: seg })).count))}>
                  Nechta odamga?
                </Button>
                {count !== null && <b>{count} ta foydalanuvchi</b>}
                <div className="grow" />
                <Button kind="ink" disabled={!text.trim()} onClick={() => act(() => api('/bot/broadcasts', { body: { text, segment: seg } }), "Navbatga qo'yildi", 'Xabar hozir yuborilsinmi?', false).then((ok) => ok && (setText(''), list.reload()))}>
                  Yuborish
                </Button>
              </div>
            </div>
          </Card>
          <Card title="Tarix" flush>
            <Loadable state={list}>
              {(rows) =>
                rows.length === 0 ? (
                  <Empty>Hali xabar yuborilmagan</Empty>
                ) : (
                  <Table maxH={520}>
                    <thead>
                      <tr>
                        <th>Matn</th>
                        <th>Holat</th>
                        <th className="num">Yuborildi</th>
                        <th>Vaqt</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((b) => (
                        <tr key={b.id}>
                          <td className="cell-clip">{b.text.slice(0, 160)}</td>
                          <td>
                            <Status s={b.status} />
                          </td>
                          <td className="num">
                            {b.sent} / {b.total}
                            {b.failed ? <span className="txt-bad"> · xato {b.failed}</span> : ''}
                          </td>
                          <td className="mut">{fmtDate(b.scheduledAt)}</td>
                          <td className="right">
                            {(b.status === 'scheduled' || b.status === 'sending') && (
                              <Button small kind="danger" onClick={() => act(() => api(`/bot/broadcasts/${b.id}/cancel`, { body: {} }), 'Bekor qilindi').then((ok) => ok && list.reload())}>
                                To'xtatish
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )
              }
            </Loadable>
          </Card>
        </>
      ) : (
        <Card title="Bot matnlari" sub="{name}, {until} kabi joylar saqlanishi kerak — ular avtomatik to'ldiriladi. Telegram HTML: faqat <b>." actions={<SearchInput value={filter} onChange={setFilter} placeholder="Qidirish" width={240} />}>
          <Loadable state={texts}>
            {(rows) => {
              const shown = rows.filter((d) => !filter || d.key.includes(filter) || (d.value ?? d.default).toLowerCase().includes(filter.toLowerCase()));
              return shown.length === 0 ? (
                <Empty>Hech narsa topilmadi</Empty>
              ) : (
                <div className="btxt-list">
                  {shown.map((d) => (
                    <TextRow key={d.key} d={d} onSaved={(r) => texts.setData(r)} />
                  ))}
                </div>
              );
            }}
          </Loadable>
        </Card>
      )}
    </>
  );
}
