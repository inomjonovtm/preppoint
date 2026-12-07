import { useState } from 'react';
import { tashkentToday, type RevokeOthersRes, type SessionView, type SessionsRes } from '@marra/shared';
import { ApiError, adoptToken, api } from '../api';
import { haptic } from '../telegram';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useApiErrorHandler, useBack } from '../components/ui';
import { ConfirmSheet } from '../components/controls';
import { IcMobile, IcMonitor } from '../components/icons';
import { useLoad } from '../hooks';
import './devices.css';

const DAY = 86400_000;
/** Toshkent kalendar kuni (UTC+5) — «kecha» kun chegarasi bo'yicha. */
const tkDay = (ms: number) => Math.floor((ms + 5 * 3600_000) / DAY);

/** «hozir», «5 daqiqa oldin», «2 soat oldin», «kecha», «3 kun oldin», eskirog'i — «12-noyabr». */
export function agoUz(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  const min = Math.floor((now - t) / 60_000);
  if (min < 1) return 'hozir';
  if (min < 60) return `${min} daqiqa oldin`;
  const days = tkDay(now) - tkDay(t);
  if (days <= 0) return `${Math.floor(min / 60)} soat oldin`;
  if (days === 1) return 'kecha';
  if (days < 30) return `${days} kun oldin`;
  return fmtDayStr(tashkentToday(new Date(t)));
}

function Row({ s, busy, onOut }: { s: SessionView; busy: boolean; onOut: () => void }) {
  const sub = `${s.kind === 'web' ? 'Brauzer' : 'Mini App'} · ${s.current ? 'hozir' : agoUz(s.lastSeenAt)}`;
  return (
    <li className="dv-row">
      <span className="dv-ic" aria-hidden>{s.kind === 'web' ? <IcMonitor /> : <IcMobile />}</span>
      <span className="dv-txt">
        <b>{s.label}</b>
        <small>{sub}</small>
      </span>
      {s.current ? (
        <span className="dv-cur">shu qurilma</span>
      ) : (
        <button type="button" className="dv-out" disabled={busy} onClick={onOut} aria-label={`${s.label} — chiqish`}>
          Chiqish
        </button>
      )}
    </li>
  );
}

/** «Qurilmalar»: hisobga kirilgan joylar, bittasidan yoki joriydan boshqa hammasidan chiqish. */
export function Devices() {
  const back: string | number = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/profile';
  useBack(back);
  const r = useLoad(() => api<SessionsRes>('/me/sessions'), []);
  const { handle, toast, show } = useApiErrorHandler();
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const list = r.data?.sessions ?? null;
  const others = list?.filter((s) => !s.current) ?? [];
  // eski (sessiyasiz) token bilan kirilgan bo'lsa joriy qurilma ro'yxatda yo'q — tugma baribir kerak
  const canRevokeAll = !!list && (others.length > 0 || !list.some((s) => s.current));

  const out = async (s: SessionView) => {
    setBusy(s.id);
    haptic('tap');
    try {
      await api(`/me/sessions/${s.id}`, { method: 'DELETE' });
      haptic('success');
      r.setData((d) => (d ? { sessions: d.sessions.filter((x) => x.id !== s.id) } : d));
      show(`${s.label} — chiqildi`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) r.reload();
      else handle(e);
    } finally {
      setBusy(null);
    }
  };

  const outAll = async () => {
    setBusy('all');
    try {
      const res = await api<RevokeOthersRes>('/me/sessions/revoke-others', { method: 'POST', body: {} });
      if (res.token) adoptToken(res.token);
      haptic('success');
      setAsk(false);
      show(res.revoked ? `${res.revoked} ta qurilmadan chiqildi` : 'Boshqa qurilmalar yopildi');
      r.reload();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="screen no-tab dv">
      <BackLink to={back} />
      <h1 className="page-t">Qurilmalar</h1>
      <p className="dv-lead">Hisobingizga kirilgan joylar. Tanimagan qurilmangiz bo'lsa — undan chiqing.</p>
      {r.error && !list ? (
        <ErrorBox error={r.error} retry={r.reload} />
      ) : !list ? (
        <Spinner />
      ) : list.length === 0 ? (
        <div className="dv-card dv-empty">Faol qurilma topilmadi.</div>
      ) : (
        <ul className="dv-card" aria-label="Kirilgan qurilmalar">
          {list.map((s) => <Row key={s.id} s={s} busy={busy !== null} onOut={() => void out(s)} />)}
        </ul>
      )}
      {canRevokeAll && (
        <button type="button" className="btn btn-ink btn-block dv-all" disabled={busy !== null} onClick={() => (haptic('tap'), setAsk(true))}>
          Boshqa barcha qurilmalardan chiqish
        </button>
      )}
      <p className="dv-note">Brauzerda kirish 30 kun amal qiladi va botda tasdiqlanadi.</p>
      {ask && (
        <ConfirmSheet
          title="Boshqa qurilmalardan chiqilsinmi?"
          text="Shu qurilmadan tashqari barcha brauzer va Telegram sessiyalari yopiladi. Ularda qayta kirish kerak bo'ladi."
          confirm="Chiqish"
          danger
          busy={busy === 'all'}
          onConfirm={() => void outAll()}
          onClose={() => setAsk(false)}
        />
      )}
      {toast}
    </div>
  );
}
