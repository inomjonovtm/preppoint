/**
 * Bog'lanish: foydalanuvchi — PrepPoint jamoasi yozishmasi (chat ko'rinishida).
 * Yangi murojaat mavzu bilan ochiladi; ochiq murojaatga yozilgan xabar shu murojaatga qo'shiladi.
 * Javoblar o'qilganini localStorage'da saqlaymiz — profildagi «Bog'lanish» belgisi shundan.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent } from 'react';
import { TASHKENT_OFFSET_MS, addDaysStr, tashkentToday, type SupportThread, type SupportTopic, type SupportWriteReq } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic, openTelegramLink } from '../telegram';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useApiErrorHandler, useBack } from '../components/ui';
import { ConfirmSheet } from '../components/controls';
import { Portal } from '../components/learn';
import { readStore, writeStore } from '../hooks';
import './support.css';

const SEEN_KEY = 'marra.support.seen';
const TOPICS: { v: SupportTopic; label: string }[] = [
  { v: 'general', label: 'Umumiy savol' },
  { v: 'payment', label: "To'lov" },
  { v: 'bug', label: 'Xatolik' },
  { v: 'content', label: 'Test va savollar' },
  { v: 'suggestion', label: 'Taklif' },
];
const topicLabel = (t: string) => TOPICS.find((x) => x.v === t)?.label ?? 'Murojaat';
const isClosed = (t: SupportThread) => t.status === 'closed';
const MAX = 2000;

/** Javoblar ichida oxirgi ko'rilgandan keyin kelganlari soni. */
export function supportUnread(threads: SupportThread[]): number {
  const seen = readStore<string>(SEEN_KEY, '');
  let n = 0;
  for (const t of threads) for (const m of t.messages) if (m.author === 'admin' && m.at > seen) n++;
  return n;
}
function markSeen(threads: SupportThread[]) {
  let last = readStore<string>(SEEN_KEY, '');
  for (const t of threads) for (const m of t.messages) if (m.author === 'admin' && m.at > last) last = m.at;
  if (last) writeStore(SEEN_KEY, last);
}

/** Profil uchun: o'qilmagan javoblar soni (xato bo'lsa 0). */
export function useSupportUnread(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    api<SupportThread[]>('/support')
      .then((r) => live && setN(supportUnread(r)))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return n;
}

const pad = (n: number) => String(n).padStart(2, '0');
const local = (iso: string) => new Date(new Date(iso).getTime() + TASHKENT_OFFSET_MS);
const clock = (iso: string) => {
  const d = local(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
const dayOf = (iso: string) => local(iso).toISOString().slice(0, 10);
function dayLabel(day: string): string {
  const today = tashkentToday();
  if (day === today) return 'Bugun';
  if (day === addDaysStr(today, -1)) return 'Kecha';
  return day.slice(0, 4) === today.slice(0, 4) ? fmtDayStr(day) : `${fmtDayStr(day)} ${day.slice(0, 4)}`;
}

function IcSend() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  );
}

function Thread({ t, showHead }: { t: SupportThread; showHead: boolean }) {
  let lastDay = '';
  return (
    <section className={`su-thread${isClosed(t) ? ' closed' : ''}`} aria-label={`${topicLabel(t.topic)} murojaati`}>
      {showHead && (
        <div className="su-th-h">
          <span>{topicLabel(t.topic)}</span>
          {isClosed(t) && <em>yopilgan</em>}
        </div>
      )}
      {t.messages.map((m, i) => {
        const day = dayOf(m.at);
        const sep = day !== lastDay;
        lastDay = day;
        return (
          <Fragment key={`${m.at}-${i}`}>
            {sep && <div className="su-day"><span>{dayLabel(day)}</span></div>}
            <div className={`su-msg ${m.author}`}>
              {m.author === 'admin' && <b className="su-who">PrepPoint jamoasi</b>}
              <p>{m.text}</p>
              <time dateTime={m.at}>{clock(m.at)}</time>
            </div>
          </Fragment>
        );
      })}
    </section>
  );
}

export function Support() {
  useBack(-1);
  const { config } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const [threads, setThreads] = useState<SupportThread[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [topic, setTopic] = useState<SupportTopic>('general');
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [older, setOlder] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    try {
      const r = await api<SupportThread[]>('/support');
      const sorted = [...r].sort((a, b) => (a.lastMessageAt < b.lastMessageAt ? -1 : a.lastMessageAt > b.lastMessageAt ? 1 : 0));
      setThreads(sorted);
      setError(null);
      markSeen(sorted);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void load();
    // javob kelsa — sahifa ochiq turganda ham ko'rinsin
    const id = setInterval(() => document.visibilityState === 'visible' && void load(), 30_000);
    return () => clearInterval(id);
  }, [load]);

  // birinchi yuklanganda oxirgi xabarga
  useLayoutEffect(() => {
    if (!threads || !firstLoad.current) return;
    firstLoad.current = false;
    if (threads.length) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [threads]);

  // matn maydoni o'z balandligini oladi (5 qatorgacha)
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const open = threads ? [...threads].reverse().find((t) => !isClosed(t)) ?? null : null;

  const send = async () => {
    const body: SupportWriteReq = { text: text.trim().slice(0, MAX) };
    if (!body.text || busy) return;
    if (!open) body.topic = topic;
    setBusy(true);
    try {
      await api('/support', { body });
      haptic('success');
      setText('');
      await load();
      requestAnimationFrame(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }));
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  const close = async () => {
    if (!open) return;
    setBusy(true);
    try {
      await api(`/support/${open.id}/close`, { body: {} });
      haptic('success');
      setAsk(false);
      await load();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  const onKey = (e: RKeyboardEvent<HTMLTextAreaElement>) => {
    // kompyuterda Enter — yuborish, Shift+Enter — yangi qator
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
      e.preventDefault();
      void send();
    }
  };
  const tgLink = config.botUsername ? `https://t.me/${config.botUsername}` : config.supportUsername ? `https://t.me/${config.supportUsername}` : null;

  const shown = threads ? (older ? threads : threads.slice(-3)) : [];
  const hidden = threads ? threads.length - shown.length : 0;

  return (
    <div className="screen no-tab su">
      <BackLink />
      <header className="su-h">
        <h1 className="page-t">
          <small>PrepPoint jamoasi</small>
          Bog'lanish
        </h1>
        {tgLink && (
          <button type="button" className="su-tg" onClick={() => (haptic('tap'), openTelegramLink(tgLink))}>
            Telegram orqali yozish
          </button>
        )}
      </header>

      {error && !threads ? (
        <ErrorBox error={error} retry={() => void load()} />
      ) : !threads ? (
        <Spinner />
      ) : threads.length === 0 ? (
        <div className="su-empty">
          <span className="su-empty-mark" aria-hidden>?</span>
          <b>Savol, muammo yoki taklif?</b>
          <p>To'lov, testlar yoki ilova haqida shu yerga yozing. Javobimiz shu sahifada ko'rinadi.</p>
        </div>
      ) : (
        <div className="su-feed">
          {hidden > 0 && (
            <button type="button" className="su-older" onClick={() => (haptic('select'), setOlder(true))}>
              Oldingi murojaatlar · {hidden}
            </button>
          )}
          {shown.map((t) => (
            <Thread key={t.id} t={t} showHead={threads.length > 1 || isClosed(t) || t.topic !== 'general'} />
          ))}
          {open && (
            <div className="su-open">
              <span>{open.messages.some((m) => m.author === 'admin') ? "Savolingiz hal bo'ldimi?" : 'Murojaatingiz ochiq — javob shu yerda chiqadi.'}</span>
              <button type="button" className="su-close" onClick={() => (haptic('tap'), setAsk(true))}>Murojaatni yopish</button>
            </div>
          )}
        </div>
      )}

      {threads && (
        <form className="su-compose" onSubmit={(e) => (e.preventDefault(), void send())}>
          {!open && (
            <div className="su-topics" role="radiogroup" aria-label="Murojaat mavzusi">
              {TOPICS.map((t) => (
                <button key={t.v} type="button" role="radio" aria-checked={topic === t.v} className={`su-topic${topic === t.v ? ' on' : ''}`} onClick={() => (haptic('select'), setTopic(t.v))}>
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <div className="su-box">
            <label className="sr-only" htmlFor="su-text">Xabar</label>
            <textarea
              id="su-text"
              ref={area}
              rows={1}
              maxLength={MAX}
              placeholder={open ? 'Xabar yozing…' : 'Savolingizni batafsil yozing…'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
            />
            <button type="submit" className="su-send" disabled={!text.trim() || busy} aria-label="Yuborish">
              {busy ? <span className="su-spin" aria-hidden /> : <IcSend />}
            </button>
          </div>
          {text.length > MAX - 200 && <div className="su-count">{text.length} / {MAX}</div>}
        </form>
      )}

      {ask && open && (
        <ConfirmSheet
          title="Murojaat yopilsinmi?"
          text="Savolingiz hal bo'lgan bo'lsa yoping. Keyin istalgan vaqt yangi murojaat yozishingiz mumkin."
          confirm="Yopish"
          cancel="Ochiq qolsin"
          busy={busy}
          onConfirm={close}
          onClose={() => setAsk(false)}
        />
      )}
      <Portal>{toast}</Portal>
    </div>
  );
}
