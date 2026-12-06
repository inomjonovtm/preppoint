import { useState } from 'react';
import { api, token } from '../api';
import { useAuth } from '../auth';
import { Badge, Button, Card, Field, PageHead, toast } from '../ui';

const ROLE: Record<string, string> = { owner: 'Egasi', content: 'Kontent', support: "Qo'llab-quvvatlash", center: "O'quv markazi admini" };

/** «Hisob» — o'z ma'lumotlari va parolni almashtirish (har qanday rol). */
export function AccountPage() {
  const { me } = useAuth();
  const [f, setF] = useState({ current: '', next: '', repeat: '' });
  const [busy, setBusy] = useState(false);
  const mismatch = !!f.repeat && f.next !== f.repeat;
  const ok = f.current && f.next.length >= 10 && f.next === f.repeat && f.next !== f.current;
  const save = async () => {
    setBusy(true);
    try {
      const r = await api<{ ok: boolean; token?: string }>('/me/password', { body: { currentPassword: f.current, newPassword: f.next } });
      if (r?.token) token.set(r.token);
      setF({ current: '', next: '', repeat: '' });
      toast.ok("Parol almashtirildi. Boshqa qurilmalardagi kirishlar yopildi.");
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHead title="Hisob" sub="Kirish ma'lumotlari va xavfsizlik" />
      <div className="grid-acc">
        <Card title="Siz">
          <div className="who who-lg">
            <span className="who-a" aria-hidden="true">
              {(me?.name ?? '?').slice(0, 1).toUpperCase()}
            </span>
            <div className="stack8">
              <b className="acc-n">{me?.name}</b>
              <span className="mut">{me?.email}</span>
              <div className="row gap6 wrap">
                <Badge tone="ink">{ROLE[me?.role ?? ''] ?? me?.role}</Badge>
                {me?.centerName && <Badge>{me.centerName}</Badge>}
              </div>
            </div>
          </div>
        </Card>
        <Card title="Parolni almashtirish" sub="Yangi parol kamida 10 belgi. Almashtirilgach, boshqa qurilmalardagi sessiyalar yopiladi.">
          <form
            className="stack14"
            onSubmit={(e) => {
              e.preventDefault();
              if (ok && !busy) void save();
            }}
          >
            <Field label="Joriy parol">
              <input type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} />
            </Field>
            <div className="grid2">
              <Field label="Yangi parol" hint={f.next && f.next.length < 10 ? `Yana ${10 - f.next.length} belgi` : 'Kamida 10 belgi'} error={f.next && f.current && f.next === f.current ? 'Eskisidan farq qilsin' : undefined}>
                <input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
              </Field>
              <Field label="Yangi parol (takror)" error={mismatch ? 'Parollar mos emas' : undefined}>
                <input type="password" autoComplete="new-password" value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })} />
              </Field>
            </div>
            <Button kind="ink" type="submit" disabled={!ok || busy}>
              {busy ? 'Saqlanmoqda…' : 'Parolni almashtirish'}
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
