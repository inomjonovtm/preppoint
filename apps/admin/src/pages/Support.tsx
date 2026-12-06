import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { AdminSupportListRes, AdminSupportRow, AdminSupportThread } from '@marra/shared';
import { Modal, Tabs } from '../controls';
import { api } from '../api';
import { useAuth } from '../auth';
import { useAutoGrow } from '../RichField';
import { refreshOpenSupport, setOpenSupport } from '../supportStore';
import { Badge, Button, Empty, PageHead, Pager, Spinner, fmtDate, toast, useLoad } from '../ui';

type SupportStatus = AdminSupportRow['status'];
const STATUS_TABS: { value: SupportStatus; label: string }[] = [
  { value: 'open', label: 'Ochiq' },
  { value: 'answered', label: 'Javob berilgan' },
  { value: 'closed', label: 'Yopilgan' },
];
const STATUS_LABEL: Record<SupportStatus, string> = { open: 'ochiq', answered: 'javob berilgan', closed: 'yopilgan' };
export const TOPIC_LABEL: Record<string, string> = { general: 'Umumiy', payment: "To'lov", bug: 'Xatolik', content: 'Kontent', suggestion: 'Taklif' };

// ── Tayyor javoblar (shu brauzerda saqlanadi) ──
const CANNED_KEY = 'marra.admin.canned';
const CANNED_DEFAULT = [
  'Assalomu alaykum! Murojaatingiz uchun rahmat — ko\'rib chiqyapmiz, tez orada javob beramiz.',
  "To'lov sanasi, summasi va chek rasmini yuboring — tekshirib, Pro'ni faollashtiramiz.",
  'Xatolik tuzatildi. Ilovani yopib, qayta oching va yana urinib ko\'ring.',
  'Taklifingiz uchun rahmat! Jamoaga yetkazdik.',
];
function loadCanned(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CANNED_KEY) ?? 'null');
    return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : CANNED_DEFAULT;
  } catch {
    return CANNED_DEFAULT;
  }
}
function saveCanned(list: string[]) {
  try {
    localStorage.setItem(CANNED_KEY, JSON.stringify(list));
  } catch {
    /* private rejim */
  }
}

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'hozir';
  if (m < 60) return `${m} daq`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} soat`;
  const d = Math.round(h / 24);
  return d < 8 ? `${d} kun` : fmtDate(iso).split(' ')[0];
};

/** «Murojaatlar» — chapda ro'yxat (holat bo'yicha), o'ngda yozishma va javob maydoni. */
export function SupportPage() {
  const [params, setParams] = useSearchParams();
  const status = (STATUS_TABS.some((t) => t.value === params.get('s')) ? params.get('s') : 'open') as SupportStatus;
  const openId = params.get('t');
  const [page, setPage] = useState(1);
  const list = useLoad(() => api<AdminSupportListRes>('/support', { query: { status, page, pageSize: 30 } }), [status, page]);
  const counts = list.data?.counts;
  useEffect(() => {
    if (counts) setOpenSupport(counts.open);
  }, [counts]);
  const setQuery = (p: Record<string, string | null>) =>
    setParams(
      (cur) => {
        const n = new URLSearchParams(cur);
        for (const [k, v] of Object.entries(p)) v === null ? n.delete(k) : n.set(k, v);
        return n;
      },
      { replace: true },
    );
  const reloadList = list.reload;
  const onChanged = useCallback(() => {
    reloadList();
    void refreshOpenSupport();
  }, [reloadList]);

  return (
    <>
      <PageHead
        title="Murojaatlar"
        sub="Bot va ilovadagi «Bog'lanish» orqali kelgan savollar. Javobingiz foydalanuvchiga bot orqali yetadi."
        actions={
          <Tabs
            value={status}
            onChange={(v) => (setPage(1), setQuery({ s: v, t: null }))}
            aria-label="Holat"
            items={STATUS_TABS.map((t) => ({ ...t, count: counts ? counts[t.value] : t.value === status && list.data ? list.data.total : undefined }))}
          />
        }
      />
      <div className="inbox">
        <section className="inbox-list" aria-label="Murojaatlar ro'yxati">
          {list.error ? (
            <div className="alert">{list.error}</div>
          ) : !list.data ? (
            <Spinner />
          ) : list.data.items.length === 0 ? (
            <Empty hint={status === 'open' ? "Hamma murojaatlarga javob berilgan." : "Bu bo'limda hozircha murojaat yo'q."}>{status === 'open' ? 'Ochiq murojaat yo\'q' : "Bo'sh"}</Empty>
          ) : (
            <>
              <div className="ib-rows">
                {list.data.items.map((r) => (
                  <button key={r.id} type="button" className={`ib-r${r.id === openId ? ' is-on' : ''}${r.unread ? ' is-new' : ''}`} onClick={() => setQuery({ t: r.id })} aria-current={r.id === openId ? 'true' : undefined}>
                    <span className="who-a" aria-hidden="true">
                      {(r.user.name || '?').slice(0, 1).toUpperCase()}
                    </span>
                    <span className="ib-b">
                      <span className="ib-top">
                        <b>{r.user.name || 'Nomsiz'}</b>
                        <span className="ib-t">{ago(r.lastMessageAt)}</span>
                      </span>
                      <span className="ib-msg">
                        {r.lastMessage ? (
                          <>
                            {r.lastMessage.author === 'admin' && <span className="ib-you">Siz: </span>}
                            {r.lastMessage.text}
                          </>
                        ) : (
                          '—'
                        )}
                      </span>
                      <span className="ib-tags">
                        <i>{TOPIC_LABEL[r.topic] ?? r.topic}</i>
                        {r.user.isPro && <i className="is-pro">Pro</i>}
                        {r.user.username && <span className="mut">@{r.user.username}</span>}
                      </span>
                    </span>
                    {r.unread > 0 && (
                      <span className="nav-n ib-n" aria-label={`${r.unread} ta yangi xabar`}>
                        {r.unread > 9 ? '9+' : r.unread}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {list.data.total > list.data.pageSize && <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />}
            </>
          )}
        </section>
        <section className="inbox-thread" aria-label="Yozishma">
          {openId ? <Thread key={openId} id={openId} onChanged={onChanged} onClose={() => setQuery({ t: null })} /> : <Empty hint="Chapdagi ro'yxatdan murojaatni tanlang. Ctrl+Enter — javob yuborish.">Murojaat tanlanmagan</Empty>}
        </section>
      </div>
    </>
  );
}

function Thread({ id, onChanged, onClose }: { id: string; onChanged: () => void; onClose: () => void }) {
  const { can } = useAuth();
  const s = useLoad(() => api<AdminSupportThread>(`/support/${id}`), [id]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [canned, setCanned] = useState<string[]>(loadCanned);
  const [manage, setManage] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, text);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [s.data?.messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending || !s.data) return;
    setSending(true);
    try {
      const next = await api<AdminSupportThread>(`/support/${id}/reply`, { body: { text: body } });
      s.setData(next);
      setText('');
      if (next.user.botBlocked) toast.error("Javob saqlandi, lekin foydalanuvchi botni bloklagan — xabar yetib bormadi");
      else toast.ok('Javob yuborildi');
      onChanged();
    } catch (e) {
      toast.error(e);
    } finally {
      setSending(false);
    }
  };
  const setStatus = async (st: SupportStatus) => {
    if (!s.data) return;
    const before = s.data.status;
    s.setData({ ...s.data, status: st });
    try {
      s.setData(await api<AdminSupportThread>(`/support/${id}`, { method: 'PATCH', body: { status: st } }));
      onChanged();
      toast.undo(st === 'closed' ? 'Murojaat yopildi' : st === 'open' ? 'Qayta ochildi' : 'Javob berilgan deb belgilandi', () => {
        void api<AdminSupportThread>(`/support/${id}`, { method: 'PATCH', body: { status: before } }).then((d) => {
          s.setData(d);
          onChanged();
        }, toast.error);
      });
    } catch (e) {
      s.setData((d) => (d ? { ...d, status: before } : d));
      toast.error(e);
    }
  };
  const insert = (c: string) => {
    setText((t) => (t.trim() ? `${t.trimEnd()}\n${c}` : c));
    requestAnimationFrame(() => ta.current?.focus());
  };
  const updateCanned = (list: string[]) => {
    setCanned(list);
    saveCanned(list);
  };

  if (s.error) return <div className="alert">{s.error}</div>;
  if (!s.data) return <Spinner />;
  const t = s.data;
  return (
    <>
      <header className="th-h">
        <div className="who">
          <span className="who-a" aria-hidden="true">
            {(t.user.name || '?').slice(0, 1).toUpperCase()}
          </span>
          <div>
            <b className="th-name">{can('users.read') ? <Link to={`/users/${t.user.id}`}>{t.user.name || 'Nomsiz'}</Link> : t.user.name}</b>
            <div className="small mut">
              {t.user.username ? `@${t.user.username} · ` : ''}Telegram {t.user.telegramId} · {TOPIC_LABEL[t.topic] ?? t.topic}
            </div>
          </div>
          {t.user.isPro && <Badge tone="ink">Pro</Badge>}
          {t.user.botBlocked && <Badge tone="bad">botni bloklagan</Badge>}
          {!t.user.botStarted && !t.user.botBlocked && <Badge tone="line">botni ochmagan</Badge>}
          <Badge tone={t.status === 'open' ? 'milliy' : t.status === 'answered' ? 'lime' : 'neutral'}>{STATUS_LABEL[t.status]}</Badge>
        </div>
        <div className="row gap6 wrap">
          {t.status !== 'closed' ? (
            <>
              {t.status === 'open' && (
                <Button kind="well" small onClick={() => void setStatus('answered')}>
                  Javob berildi
                </Button>
              )}
              <Button kind="ghost" small onClick={() => void setStatus('closed')}>
                Yopish
              </Button>
            </>
          ) : (
            <Button kind="well" small onClick={() => void setStatus('open')}>
              Qayta ochish
            </Button>
          )}
          <button type="button" className="btn-ic btn-ic-well th-x" aria-label="Yozishmani yopish" onClick={onClose}>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>
      <div className="th-msgs" aria-live="polite">
        <div className="th-day">Murojaat ochildi · {fmtDate(t.createdAt)}</div>
        {t.messages.map((m, i) => (
          <div key={m.id ?? i} className={`msg msg-${m.author}`}>
            <div className="msg-b">{m.text}</div>
            <span className="msg-m">
              {m.author === 'admin' ? `${m.adminName || 'Admin'} · ` : ''}
              {fmtDate(m.at)}
            </span>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="composer">
        <div className="canned" role="group" aria-label="Tayyor javoblar">
          {canned.map((c, i) => (
            <button key={i} type="button" className="chip-b canned-b" onClick={() => insert(c)} title={c}>
              {c.length > 38 ? `${c.slice(0, 37)}…` : c}
            </button>
          ))}
          <button type="button" className="chip-b canned-m" onClick={() => setManage(true)}>
            Shablonlar
          </button>
        </div>
        <textarea
          ref={ta}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={t.status === 'closed' ? 'Murojaat yopilgan — yozsangiz, foydalanuvchiga baribir yetadi' : 'Javob yozing… Ctrl+Enter — yuborish'}
          aria-label="Javob matni"
          maxLength={4000}
        />
        <div className="composer-f">
          <span className="small mut">{text.length > 3500 ? `${text.length} / 4000` : t.user.botBlocked ? "Foydalanuvchi botni bloklagan — javob yetib bormaydi" : 'Bot orqali yuboriladi'}</span>
          <Button kind="ink" disabled={!text.trim() || sending} onClick={() => void send()} title="Ctrl+Enter">
            {sending ? 'Yuborilmoqda…' : 'Yuborish'}
          </Button>
        </div>
      </div>
      <CannedModal open={manage} onClose={() => setManage(false)} list={canned} onChange={updateCanned} draft={text} />
    </>
  );
}

function CannedModal({ open, onClose, list, onChange, draft }: { open: boolean; onClose: () => void; list: string[]; onChange: (l: string[]) => void; draft: string }) {
  const [add, setAdd] = useState('');
  useEffect(() => {
    if (open) setAdd(draft.trim());
  }, [open, draft]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tayyor javoblar"
      footer={
        <>
          <Button kind="well" onClick={() => onChange(CANNED_DEFAULT)}>
            Standartga qaytarish
          </Button>
          <Button kind="ink" onClick={onClose}>
            Tayyor
          </Button>
        </>
      }
    >
      <div className="stack12">
        <p className="modal-text">Shablonlar shu brauzerda saqlanadi. Bosilganda javob maydoniga qo'shiladi.</p>
        <div className="cn-list">
          {list.length === 0 && <span className="mut small">Shablon yo'q</span>}
          {list.map((c, i) => (
            <div key={i} className="cn-r">
              <span className="grow">{c}</span>
              <button type="button" className="chip-b" onClick={() => onChange(list.filter((_, j) => j !== i))}>
                O'chirish
              </button>
            </div>
          ))}
        </div>
        <label className="field">
          <span className="field-l">Yangi shablon</span>
          <textarea rows={3} value={add} onChange={(e) => setAdd(e.target.value)} placeholder="Masalan: Pro faollashtirildi, ilovani qayta oching." maxLength={1000} />
        </label>
        <Button kind="well" disabled={!add.trim() || list.length >= 20} onClick={() => (onChange([...list, add.trim()]), setAdd(''))}>
          Qo'shish
        </Button>
      </div>
    </Modal>
  );
}
