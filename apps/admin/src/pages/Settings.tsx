import { useEffect, useState } from 'react';
import { SETTINGS, SETTING_GROUPS, type AdminSettingsRes, type SettingDef } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Field, Loadable, act, useLoad } from '../ui';

type Val = number | boolean | string | null;

/** Sozlamalar ro'yxatdan avtomatik quriladi (packages/shared/src/settings.ts). Sir maydonlar bo'sh qoldirilsa o'zgarmaydi. */
export function SettingsPage() {
  const s = useLoad(() => api<AdminSettingsRes>('/settings'));
  const [draft, setDraft] = useState<Record<string, Val>>({});
  useEffect(() => setDraft({}), [s.data]);
  const cur = (k: string) => s.data?.values.find((v) => v.key === k);
  const val = (k: string): Val => (k in draft ? draft[k] : cur(k)?.value ?? null);
  const dirty = Object.keys(draft).length > 0;

  const save = () =>
    act(async () => {
      const r = await api<AdminSettingsRes>('/settings', { method: 'PUT', body: { values: draft } });
      s.setData(r);
      setDraft({});
    }, 'Saqlandi');

  const input = (d: SettingDef) => {
    const v = val(d.key);
    const set = (x: Val) => setDraft((p) => ({ ...p, [d.key]: x }));
    if (d.type === 'boolean') return <input type="checkbox" checked={v === true} onChange={(e) => set(e.target.checked)} />;
    if (d.type === 'number') return <input type="number" min={d.min} max={d.max} value={String(v ?? '')} onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))} />;
    if (d.type === 'secret')
      return <input type="password" autoComplete="new-password" placeholder={cur(d.key)?.hasSecret ? `o'rnatilgan (${cur(d.key)?.value}) — o'zgartirish uchun yangisini yozing` : "o'rnatilmagan"} value={d.key in draft ? String(draft[d.key] ?? '') : ''} onChange={(e) => set(e.target.value)} />;
    if (d.type === 'json') return <textarea value={String(v ?? '')} onChange={(e) => set(e.target.value)} style={{ fontFamily: 'monospace', fontSize: 13 }} />;
    return <input type={d.type === 'date' ? 'date' : 'text'} value={String(v ?? '')} onChange={(e) => set(e.target.value)} />;
  };

  return (
    <>
      <div className="page-h">
        <h1>Sozlamalar</h1>
        <div className="row gap8">
          {dirty && <Button kind="ghost" onClick={() => setDraft({})}>Bekor qilish</Button>}
          <Button kind="ink" disabled={!dirty} onClick={save}>Saqlash</Button>
        </div>
      </div>
      <Loadable state={s}>
        {(d) => (
          <>
            {SETTING_GROUPS.map((g) => {
              const defs = SETTINGS.filter((x) => x.group === g.id);
              if (!defs.length) return null;
              const hook = g.id === 'payme' ? '/api/pay/payme' : g.id === 'click' ? '/api/pay/click/prepare · /complete' : g.id === 'uzum' ? '/api/pay/uzum/{check,create,confirm,reverse,status}' : null;
              return (
                <Card key={g.id} title={g.title} actions={g.id === 'bot' && d.bot ? <Badge tone={d.bot.error ? 'bad' : d.bot.configured ? 'ink' : 'neutral'}>{d.bot.error ? `xato: ${d.bot.error}` : d.bot.username ? `@${d.bot.username}` : "token yo'q"}</Badge> : undefined}>
                  {g.hint && <p className="mut small" style={{ marginTop: 0 }}>{g.hint}</p>}
                  {hook && (
                    <p className="small">
                      Webhook manzili: <code>{d.publicApiUrl}{hook}</code>
                    </p>
                  )}
                  <div className="grid2">
                    {defs.map((def) => (
                      <Field key={def.key} label={`${def.label}${cur(def.key)?.overridden ? '' : ' (standart)'}`} hint={def.help}>
                        <div className="row gap8">
                          <div className="grow">{input(def)}</div>
                          {cur(def.key)?.overridden && def.type !== 'secret' && (
                            <Button small kind="ghost" title="Standart qiymatga qaytarish" onClick={() => setDraft((p) => ({ ...p, [def.key]: null }))}>
                              Standart
                            </Button>
                          )}
                        </div>
                      </Field>
                    ))}
                  </div>
                </Card>
              );
            })}
          </>
        )}
      </Loadable>
    </>
  );
}
