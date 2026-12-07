/**
 * O'quv markazi: markazni qidirib tanlash, ism va guruh, so'rov yuborish (onboarding va profil),
 * profildagi a'zolik kartasi (kutilmoqda / tasdiqlangan / rad etilgan) va markaz bergan Pro muddati.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { CenterJoinReq, CenterMeRes, CenterView } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { ConfirmSheet, Sheet } from './controls';
import { fmtDayStr, useApiErrorHandler } from './ui';
import { Portal } from './learn';
import './center.css';

export interface CenterDraft {
  center: CenterView | null;
  fullName: string;
  groupName: string;
}

export const centerDraftOk = (d: CenterDraft) => !!d.center && d.fullName.trim().length >= 2;

/** So'rov yuborish (boshqa markazda tasdiqlangan bo'lsa — 409 already_member, server matni ko'rsatiladi). */
export async function joinCenter(d: CenterDraft): Promise<CenterMeRes | null> {
  if (!d.center) return null;
  const body: CenterJoinReq = { centerId: d.center.id, fullName: d.fullName.trim().slice(0, 100), groupName: d.groupName.trim().slice(0, 60) };
  return api<CenterMeRes>('/center/join', { body });
}

function IcSearch() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden focusable="false">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}

/** Markaz qidiruvi (nomi yoki shahri) va tanlash. */
function CenterSearch({ onPick }: { onPick: (c: CenterView) => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<CenterView[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const seq = useRef(0);
  const id = useId();
  useEffect(() => {
    const n = ++seq.current;
    const t = setTimeout(
      () => {
        api<CenterView[]>(`/centers?q=${encodeURIComponent(q.trim())}`)
          .then((r) => n === seq.current && (setList(r), setErr(null)))
          .catch((e: Error) => n === seq.current && setErr(e.message));
      },
      q ? 250 : 0,
    );
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="cn-search">
      <label className="cn-q" htmlFor={id}>
        <IcSearch />
        <input id={id} type="search" placeholder="Markaz nomi yoki shahar" autoComplete="off" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="cn-list" role="listbox" aria-label="O'quv markazlari">
        {err ? (
          <div className="cn-empty">{err}</div>
        ) : !list ? (
          <div className="cn-empty"><span className="cn-spin" aria-hidden />Qidirilmoqda…</div>
        ) : list.length === 0 ? (
          <div className="cn-empty">
            {q ? "Bunday markaz topilmadi. Nomini boshqacha yozib ko'ring." : "Hozircha hamkor markazlar yo'q."}
          </div>
        ) : (
          list.slice(0, 30).map((c) => (
            <button key={c.id} type="button" role="option" aria-selected={false} className="cn-opt" onClick={() => (haptic('select'), onPick(c))}>
              <span className="cn-mono" aria-hidden>{c.name.trim().charAt(0).toUpperCase()}</span>
              <span className="cn-opt-t">
                <b>{c.name}</b>
                {c.city && <small>{c.city}</small>}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/** Markaz + ism + guruh maydonlari (yuborish tugmasi tashqarida). */
export function CenterFields({ draft, onChange }: { draft: CenterDraft; onChange: (d: CenterDraft) => void }) {
  const nameId = useId();
  const groupId = useId();
  if (!draft.center) return <CenterSearch onPick={(c) => onChange({ ...draft, center: c })} />;
  return (
    <div className="cn-fields">
      <div className="cn-picked">
        <span className="cn-mono" aria-hidden>{draft.center.name.trim().charAt(0).toUpperCase()}</span>
        <span className="cn-opt-t">
          <b>{draft.center.name}</b>
          {draft.center.city && <small>{draft.center.city}</small>}
        </span>
        <button type="button" className="cn-change" onClick={() => (haptic('select'), onChange({ ...draft, center: null }))}>O'zgartirish</button>
      </div>
      <label className="cn-l" htmlFor={nameId}>Ism va familiya</label>
      <input id={nameId} className="input" autoComplete="name" placeholder="Masalan: Aziza Karimova" maxLength={100} value={draft.fullName} onChange={(e) => onChange({ ...draft, fullName: e.target.value })} />
      <label className="cn-l" htmlFor={groupId}>Guruh yoki o'qituvchi <span>· ixtiyoriy</span></label>
      <input id={groupId} className="input" autoComplete="off" placeholder="Masalan: IELTS-7, kechki" maxLength={60} value={draft.groupName} onChange={(e) => onChange({ ...draft, groupName: e.target.value })} />
      <p className="cn-note">Markaz administratori so'rovingizni tasdiqlaydi. Tasdiqlagach, markaz reja bajarilishingiz va natijalaringizni ko'radi (dars qoldirsangiz — xabar oladi) va sizga 30 kunlik Pro berishi mumkin.</p>
    </div>
  );
}

export function useCenterDraft(prefill?: Partial<CenterDraft>) {
  const { me } = useSession();
  return useState<CenterDraft>(() => ({ center: null, fullName: me.fullName || me.firstName || '', groupName: '', ...prefill }));
}

/** Profildan: markaz tanlash / qayta yuborish oynasi. */
function JoinSheet({ prefill, onClose, onDone }: { prefill?: Partial<CenterDraft>; onClose: () => void; onDone: () => void }) {
  const [draft, setDraft] = useCenterDraft(prefill);
  const [busy, setBusy] = useState(false);
  const { handle, toast } = useApiErrorHandler();
  const send = async () => {
    setBusy(true);
    try {
      await joinCenter(draft);
      haptic('success');
      onDone();
    } catch (e) {
      handle(e);
      setBusy(false);
    }
  };
  return (
    <Sheet onClose={onClose} label="O'quv markazi" className="cn-sheet">
      <div className="title">O'quv markazi</div>
      <p className="mut cn-lead">PrepPoint bilan hamkor markazda o'qisangiz, markazingizni tanlang.</p>
      <CenterFields draft={draft} onChange={setDraft} />
      {draft.center && (
        <button type="button" className="btn btn-ink btn-block" disabled={!centerDraftOk(draft) || busy} onClick={send}>
          {busy ? 'Yuborilmoqda…' : "So'rov yuborish"}
        </button>
      )}
      <Portal>{toast}</Portal>
    </Sheet>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Tasdiqlash kutilmoqda', cls: 'wait' },
  approved: { label: "A'zo", cls: 'ok' },
  rejected: { label: 'Rad etildi', cls: 'bad' },
  removed: { label: "Ro'yxatdan chiqarilgan", cls: 'bad' },
};

/** Profil: o'quv markazi kartasi. */
export function CenterCard() {
  const [data, setData] = useState<CenterMeRes | null>(null);
  const [failed, setFailed] = useState(false);
  const [join, setJoin] = useState<null | Partial<CenterDraft>>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const { refresh } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const load = () =>
    api<CenterMeRes>('/center/me')
      .then((r) => (setData(r), setFailed(false)))
      .catch(() => setFailed(true));
  useEffect(() => {
    void load();
  }, []);
  const leave = async () => {
    setBusy(true);
    try {
      await api('/center/leave', { body: {} });
      haptic('success');
      setAsk(false);
      await load();
      await refresh();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  if (failed || !data) return null;
  const m = data.membership;
  const active = m && (m.status === 'pending' || m.status === 'approved') ? m : null;
  const st = m ? STATUS[m.status] ?? STATUS.pending : null;
  const grant = data.proGrant && data.proGrant.endsAt.slice(0, 10) >= new Date().toISOString().slice(0, 10) ? data.proGrant : null;

  return (
    <section className="cn-card" aria-labelledby="cn-card-t">
      <div className="cn-card-h">
        <h2 id="cn-card-t">O'quv markazi</h2>
        {st && <span className={`cn-st ${st.cls}`}>{st.label}</span>}
      </div>
      {!m || m.status === 'removed' ? (
        <>
          <p className="cn-card-p">
            {m?.status === 'removed'
              ? `«${m.centerName}» sizni o'quvchilar ro'yxatidan chiqargan. Boshqa markazda o'qisangiz — tanlang.`
              : "PrepPoint bilan hamkor markazda o'qiysizmi? Markazingizni tanlang — administrator tasdiqlagach, 30 kunlik Pro berishi mumkin."}
          </p>
          <button type="button" className="btn btn-ink btn-sm" onClick={() => (haptic('tap'), setJoin({}))}>Markazni tanlash</button>
        </>
      ) : (
        <>
          <div className="cn-who">
            <span className="cn-mono" aria-hidden>{m.centerName.trim().charAt(0).toUpperCase()}</span>
            <span className="cn-opt-t">
              <b>{m.centerName}</b>
              <small>{m.fullName}{m.groupName ? ` · ${m.groupName}` : ''}</small>
            </span>
          </div>
          {grant && (
            <div className="cn-grant">
              <b>Markaz Pro</b>
              <span>{fmtDayStr(grant.endsAt.slice(0, 10))}gacha</span>
            </div>
          )}
          {m.status === 'pending' && <p className="cn-card-p">So'rovingiz markaz administratoriga yuborildi. Tasdiqlansa, shu yerda ko'rinadi.</p>}
          {m.status === 'approved' && !grant && <p className="cn-card-p">Markaz administratori natijalaringizni ko'radi va Pro berishi mumkin.</p>}
          {m.status === 'rejected' && <p className="cn-card-p">Markaz so'rovni tasdiqlamadi. Ism va guruhni tekshirib, qayta yuboring yoki boshqa markazni tanlang.</p>}
          <div className="cn-actions">
            {m.status === 'rejected' && (
              <>
                <button type="button" className="btn btn-ink btn-sm" onClick={() => (haptic('tap'), setJoin({ center: { id: m.centerId, name: m.centerName, city: '' }, fullName: m.fullName, groupName: m.groupName }))}>Qayta yuborish</button>
                <button type="button" className="btn btn-well btn-sm" onClick={() => (haptic('tap'), setJoin({ fullName: m.fullName, groupName: m.groupName }))}>Boshqa markaz</button>
              </>
            )}
            {active && (
              <button type="button" className="btn btn-well btn-sm" onClick={() => (haptic('tap'), setAsk(true))}>
                {m.status === 'pending' ? "So'rovni bekor qilish" : 'Markazdan chiqish'}
              </button>
            )}
          </div>
        </>
      )}
      {join && <JoinSheet prefill={join} onClose={() => setJoin(null)} onDone={() => (setJoin(null), void load())} />}
      {ask && active && (
        <ConfirmSheet
          title={active.status === 'pending' ? "So'rov bekor qilinsinmi?" : 'Markazdan chiqasizmi?'}
          text={active.status === 'pending' ? `«${active.centerName}» ga yuborilgan so'rov bekor qilinadi.` : `«${active.centerName}» administratori natijalaringizni endi ko'rmaydi${grant ? ", markaz bergan Pro esa to'xtashi mumkin" : ''}.`}
          confirm={active.status === 'pending' ? 'Bekor qilish' : 'Chiqish'}
          cancel="Qolish"
          danger
          busy={busy}
          onConfirm={leave}
          onClose={() => setAsk(false)}
        />
      )}
      <Portal>{toast}</Portal>
    </section>
  );
}
