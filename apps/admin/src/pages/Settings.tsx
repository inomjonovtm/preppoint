import { Fragment, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SETTINGS, SETTING_GROUPS, type AdminSettingsRes, type SettingDef } from '@marra/shared';
import { DatePicker, Stepper, Toggle } from '../controls';
import { api } from '../api';
import { Badge, Button, Card, Loadable, PageHead, act, useLoad } from '../ui';

type Val = number | boolean | string | null;

/**
 * Guruh ichidagi kichik bo'limlar (faqat ko'rinish): kalitlar shu tartibda chiqadi, ro'yxatda yo'qlari — oxirida.
 * Yangi kalit qo'shilsa, u avtomatik guruh oxirida ko'rinadi.
 */
const SUBS: Partial<Record<string, { title: string; keys: string[] }[]>> = {
  ai: [
    { title: 'Ulanish va xarajat', keys: ['ai.enabled', 'ai.anthropicKey', 'ai.model', 'ai.sttKey', 'ai.sttModel', 'ai.monthlyBudgetUsd'] },
    { title: 'Kunlik limitlar', keys: ['ai.dailyLimit', 'ai.tutorDailyLimit'] },
  ],
  bot: [
    { title: 'Ulanish', keys: ['bot.token', 'bot.username', 'bot.miniAppShortName'] },
    { title: 'Foydalanuvchiga xabarlar', keys: ['bot.requirePhone', 'bot.reminderDefault', 'bot.weeklyReport'] },
    { title: 'Kunlik savol kanali', keys: ['bot.dailyChannel', 'bot.dailyTime'] },
  ],
  app: [
    { title: 'Texnik ishlar', keys: ['app.maintenance', 'app.maintenanceText', 'app.maintenanceExemptIds'] },
    { title: "Do'stni taklif qilish", keys: ['referral.enabled', 'referral.days'] },
    { title: "Qo'llab-quvvatlash", keys: ['app.supportUsername'] },
  ],
};
/** Guruh kartasi ostidagi qo'shimcha izoh. */
const NOTE: Partial<Record<string, string>> = {
  ai: "Anthropic kaliti AI ustoz (tushuntirishlar) va admin paneldagi AI generator uchun ham ishlatiladi.",
};
/** «HH:MM» formatidagi matn maydonlari. */
const isTimeKey = (d: SettingDef) => d.type === 'text' && /HH:MM/.test(d.label);
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function sectioned(group: string, defs: SettingDef[]): { title: string | null; defs: SettingDef[] }[] {
  const subs = SUBS[group];
  if (!subs) return [{ title: null, defs }];
  const used = new Set<string>();
  const out = subs
    .map((sb) => ({ title: sb.title as string | null, defs: sb.keys.map((k) => defs.find((d) => d.key === k)).filter((d): d is SettingDef => !!d && !used.has(d.key) && !!used.add(d.key)) }))
    .filter((x) => x.defs.length);
  const rest = defs.filter((d) => !used.has(d.key));
  if (rest.length) out.push({ title: out.length ? 'Boshqa' : null, defs: rest });
  return out;
}

/** Sozlamalar ro'yxatdan avtomatik quriladi (packages/shared/src/settings.ts). Sir maydonlar bo'sh qoldirilsa o'zgarmaydi. */
export function SettingsPage() {
  const s = useLoad(() => api<AdminSettingsRes>('/settings'));
  const [draft, setDraft] = useState<Record<string, Val>>({});
  useEffect(() => setDraft({}), [s.data]);
  const cur = (k: string) => s.data?.values.find((v) => v.key === k);
  const val = (k: string): Val => (k in draft ? draft[k] : cur(k)?.value ?? null);
  const changed = Object.keys(draft).length;
  const loc = useLocation();
  const loaded = !!s.data;
  // /settings#set-ai — kerakli bo'limga o'tish (masalan, AI generatordan).
  useEffect(() => {
    if (!loaded || !loc.hash) return;
    const el = document.getElementById(decodeURIComponent(loc.hash.slice(1)));
    if (el) requestAnimationFrame(() => el.closest('.set-card')?.scrollIntoView({ block: 'start' }));
  }, [loaded, loc.hash]);
  const badTime = SETTINGS.filter((d) => isTimeKey(d) && d.key in draft && draft[d.key] !== null && !TIME_RE.test(String(draft[d.key]).trim()));

  const save = () =>
    act(async () => {
      const r = await api<AdminSettingsRes>('/settings', { method: 'PUT', body: { values: draft } });
      s.setData(r);
      setDraft({});
    }, 'Saqlandi');

  const input = (d: SettingDef) => {
    const v = val(d.key);
    const set = (x: Val) => setDraft((p) => ({ ...p, [d.key]: x }));
    if (d.type === 'boolean') return <Toggle checked={v === true} onChange={set} label={v === true ? 'Yoqilgan' : "O'chirilgan"} />;
    if (d.type === 'number') return <Stepper value={Number(v ?? d.default ?? 0)} onChange={set} min={d.min ?? 0} max={d.max ?? 1_000_000_000} aria-label={d.label} />;
    if (d.type === 'secret')
      return <input type="password" autoComplete="new-password" aria-label={d.label} placeholder={cur(d.key)?.hasSecret ? `o'rnatilgan (${cur(d.key)?.value}) — o'zgartirish uchun yangisini yozing` : "o'rnatilmagan"} value={d.key in draft ? String(draft[d.key] ?? '') : ''} onChange={(e) => set(e.target.value)} />;
    if (d.type === 'json') return <textarea className="mono" aria-label={d.label} value={String(v ?? '')} onChange={(e) => set(e.target.value)} rows={4} />;
    if (d.type === 'date') return <DatePicker value={String(v ?? '')} onChange={set} clearable placeholder="Sana yo'q (cheklovsiz)" aria-label={d.label} />;
    if (isTimeKey(d)) {
      const bad = d.key in draft && draft[d.key] !== null && !TIME_RE.test(String(draft[d.key]).trim());
      return (
        <div className="set-time">
          <input className={`mono-n${bad ? ' is-bad' : ''}`} inputMode="numeric" maxLength={5} aria-label={d.label} aria-invalid={bad} placeholder={String(d.default || '09:00')} value={String(v ?? '')} onChange={(e) => set(e.target.value.replace(/[^\d:]/g, ''))} />
          {bad && <span className="field-e">Format: soat:daqiqa, masalan 09:00</span>}
        </div>
      );
    }
    return <input aria-label={d.label} value={String(v ?? '')} onChange={(e) => set(e.target.value)} />;
  };

  const groups = SETTING_GROUPS.filter((g) => SETTINGS.some((x) => x.group === g.id));

  return (
    <>
      <PageHead title="Sozlamalar" sub="Narxlar, limitlar, to'lov tizimlari va bot" />
      <Loadable state={s}>
        {(d) => (
          <div className="set-wrap">
            <nav className="set-nav" aria-label="Sozlamalar bo'limlari">
              {groups.map((g) => (
                <a key={g.id} href={`#set-${g.id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`set-${g.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))}>
                  {g.title}
                </a>
              ))}
            </nav>
            <div className="stack20">
              {groups.map((g) => {
                const defs = SETTINGS.filter((x) => x.group === g.id);
                const hook = g.id === 'payme' ? '/api/pay/payme' : g.id === 'click' ? '/api/pay/click/prepare · /complete' : g.id === 'uzum' ? '/api/pay/uzum/{check,create,confirm,reverse,status}' : null;
                return (
                  <Card
                    key={g.id}
                    className="set-card"
                    title={<span id={`set-${g.id}`}>{g.title}</span>}
                    sub={g.hint}
                    actions={g.id === 'bot' && d.bot ? <Badge tone={d.bot.error ? 'bad' : d.bot.configured ? 'ink' : 'neutral'}>{d.bot.error ? `xato: ${d.bot.error}` : d.bot.username ? `@${d.bot.username}` : "token yo'q"}</Badge> : undefined}
                  >
                    {hook && (
                      <p className="hook">
                        Webhook manzili: <code>{d.publicApiUrl}{hook}</code>
                      </p>
                    )}
                    {NOTE[g.id] && <p className="hook mut">{NOTE[g.id]}</p>}
                    <div className="set-list">
                      {sectioned(g.id, defs).map((sec) => (
                        <Fragment key={sec.title ?? '-'}>
                          {sec.title && <div className="set-sub">{sec.title}</div>}
                      {sec.defs.map((def) => {
                        const ov = cur(def.key)?.overridden;
                        return (
                          <div key={def.key} className={`set-r${def.key in draft ? ' is-changed' : ''}`}>
                            <div className="set-l">
                              <b>{def.label}</b>
                              {def.help && <span>{def.help}</span>}
                              {!ov && <span className="set-std">standart qiymat</span>}
                            </div>
                            <div className="set-c">
                              {input(def)}
                              {ov && def.type !== 'secret' && (
                                <Button small kind="well" title="Standart qiymatga qaytarish" onClick={() => setDraft((p) => ({ ...p, [def.key]: null }))}>
                                  Standart
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                        </Fragment>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </Loadable>
      {changed > 0 && (
        <div className="savebar" role="region" aria-label="Saqlanmagan o'zgarishlar">
          <span>
            <i className="sdot sdot-warn" /> {changed} ta o'zgarish saqlanmagan
          </span>
          <Button kind="well" onClick={() => setDraft({})}>
            Bekor qilish
          </Button>
          <Button kind="ink" onClick={save} disabled={badTime.length > 0} title={badTime.length ? `Vaqt formati noto'g'ri: ${badTime.map((x) => x.label).join(', ')}` : undefined}>
            Saqlash
          </Button>
        </div>
      )}
    </>
  );
}
