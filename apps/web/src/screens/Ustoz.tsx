/**
 * AI ustoz (mockup 2-variant): «Ustoz Nur» bilan chat va AI vositalari — Speaking imtihon, Writing tekshiruv,
 * Xatolarim. Kalit yoki budjet yo'q — chat o'rnida «Ustoz hozircha dam olmoqda».
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { useSession } from '../session';
import { ErrorBox, Spinner, useApiErrorHandler } from '../components/ui';
import './ustoz.css';
import { Nur } from '../components/nur';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  at: string;
}
interface ChatState {
  messages: ChatMsg[];
  left: number;
  available: boolean;
}

const SUGGEST = ['Bugungi rejamni tushuntir', 'Zaif joyim qayer?', '3 ta mashq ber'];

export { Nur };

const TOOLS = [
  { to: '/speaking', title: 'Speaking imtihon', sub: "Part 1–3, ball 4 mezon bo'yicha", cls: 'ink', d: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3' },
  { to: '/tests?subject=writing', title: 'Writing tekshiruv', sub: 'Band, xatolar va namuna', cls: 'white', d: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4' },
  { to: '/review', title: 'Xatolarim', sub: 'AI har birini tushuntiradi', cls: 'coral', d: 'M12 8v5M12 16v.5M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z' },
];

export function Ustoz() {
  const { exam } = useSession();
  // SAT'da Speaking va Writing (insho) yo'q; CEFR'da bitta fan — umumiy testlar ro'yxati
  const tools = TOOLS.filter((t) => exam !== 'sat' || t.to === '/review').map((t) => (exam === 'cefr' && t.to.includes('subject=writing') ? { ...t, to: '/tests' } : t));
  const s = useLoad(() => api<ChatState>('/tutor/chat'), []);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [left, setLeft] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const err = useApiErrorHandler();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!s.data) return;
    setMsgs(s.data.messages);
    setLeft(s.data.left);
  }, [s.data]);
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [msgs.length]);

  const send = async (t: string) => {
    const body = t.trim();
    if (!body || busy) return;
    haptic('tap');
    setBusy(true);
    setText('');
    setMsgs((m) => [...m, { role: 'user', text: body, at: new Date().toISOString() }]);
    try {
      const r = await api<{ reply: string; left: number }>('/tutor/chat', { body: { text: body } });
      setMsgs((m) => [...m, { role: 'assistant', text: r.reply, at: new Date().toISOString() }]);
      setLeft(r.left);
    } catch (e) {
      setMsgs((m) => m.slice(0, -1));
      setText(body);
      err.handle(e);
    } finally {
      setBusy(false);
    }
  };
  const onSubmit = (e: FormEvent) => (e.preventDefault(), void send(text));

  return (
    <div className="screen st us">
      <h1 className="page-t">AI ustoz</h1>

      <div className="us-hero">
        <div className="us-hero-t">
          <b>Ustoz Nur</b>
          <span>Rejangizni, xatolaringizni va natijalaringizni biladi. Istalgan savolni bering.</span>
          {s.data?.available && <small>bugun {left} ta xabar qoldi</small>}
        </div>
        <Nur size={84} />
      </div>

      <div className="us-tools">
        {tools.map((t) => (
          <Link key={t.to} to={t.to} className={`us-tool ${t.cls}`} onClick={() => haptic('tap')}>
            <b>{t.title}</b>
            <span>{t.sub}</span>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={t.d} />
            </svg>
          </Link>
        ))}
      </div>

      <section className="us-chat" aria-label="Ustoz Nur bilan suhbat">
        {s.error && <ErrorBox error={s.error} retry={s.reload} />}
        {!s.data && !s.error && <Spinner />}
        {s.data && !s.data.available && (
          <p className="us-off">Ustoz hozircha dam olmoqda — chat tez orada ishga tushadi. Yuqoridagi vositalar ishlayveradi.</p>
        )}
        {s.data?.available && (
          <>
            <div className="us-msgs" aria-live="polite">
              {msgs.length === 0 && <p className="us-hint">Masalan: «Present Perfect qachon ishlatiladi?» yoki «Bugun nimaga e'tibor beray?»</p>}
              {msgs.map((m, i) => (
                <div key={i} className={`us-msg ${m.role}`}>
                  {m.text}
                </div>
              ))}
              {busy && <div className="us-msg assistant typing" aria-label="Ustoz yozmoqda">…</div>}
              <div ref={end} />
            </div>
            <div className="us-suggest">
              {SUGGEST.map((q) => (
                <button key={q} type="button" onClick={() => void send(q)} disabled={busy || left <= 0}>
                  {q}
                </button>
              ))}
            </div>
            <form className="us-form" onSubmit={onSubmit}>
              <label htmlFor="us-input" className="sr-only">Savolingiz</label>
              <input id="us-input" value={text} maxLength={1000} placeholder={left > 0 ? 'Ustozga yozing…' : 'Bugungi xabarlar tugadi'} onChange={(e) => setText(e.target.value)} disabled={left <= 0} autoComplete="off" />
              <button type="submit" aria-label="Yuborish" disabled={busy || !text.trim() || left <= 0}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
          </>
        )}
      </section>
      {err.toast}
    </div>
  );
}
