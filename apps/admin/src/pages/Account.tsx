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
  const [link, setLink] = useState<string | null>(null);
  const connect = async () => {
    try {
      setLink((await api<{ url: string; expiresAt: string }>('/me/telegram-link', { method: 'POST', body: {} })).url);
    } catch (e) {
      toast.error(e);
    }
  };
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
        <Card
          title="Telegram"
          sub={me?.role === 'center' ? "Har kuni 07:00 da dars qoldirgan o'quvchilar haqida hisobot shu Telegram'ga keladi." : "Botga kelgan yangi murojaatlar (qo'llab-quvvatlash, markazlar bilan hamkorlik) shu Telegram'ga keladi."}
        >
          <div className="stack8">
            <div className="row gap6 wrap">
              <Badge tone={me?.telegramLinked ? 'lime' : 'line'}>{me?.telegramLinked ? "Bog'langan" : "Bog'lanmagan"}</Badge>
            </div>
            {link ? (
              <p>
                Havolani 10 daqiqa ichida oching va botda «Start» ni bosing:{' '}
                <a href={link} target="_blank" rel="noreferrer">{link}</a>
              </p>
            ) : (
              <Button kind={me?.telegramLinked ? 'ghost' : 'ink'} onClick={() => void connect()}>
                {me?.telegramLinked ? "Boshqa Telegram'ni bog'lash" : "Telegram'ni bog'lash"}
              </Button>
            )}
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
