/**
 * AI ustoz (docs/mockups/ai-chat.html, 1-ekran): tepada Ustoz Nur bilan suhbat kartasi — oxirgi xabar va yozish
 * maydoni, bosilganda alohida chat oynasi (/ustoz/chat) ochiladi. Pastda tezkor vositalar.
 */
import { Link, useNavigate } from 'react-router-dom';
import type { TutorChatState } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { haptic } from '../telegram';
import { useSession } from '../session';
import { EXAM_SHORT } from '../components/ui';
import './ustoz.css';

interface Tool {
  to: string;
  title: string;
  sub: string;
  cls: string;
}

const chatWith = (q: string) => `/ustoz/chat?q=${encodeURIComponent(q)}`;

function toolsFor(exam: string): Tool[] {
  const test: Tool = { to: chatWith('Menga test ber'), title: 'Menga test ber', sub: 'Zaif mavzuingizdan savol, shu yerda yechasiz', cls: 'lime' };
  const mistakes: Tool = { to: '/review', title: 'Xatolarim', sub: 'Har birini qayta yechib, tushunib olasiz', cls: 'white' };
  const plan: Tool = { to: chatWith('Bugungi rejamni tushuntir'), title: 'Bugungi reja', sub: 'Nimadan boshlash kerak?', cls: 'white' };
  if (exam === 'sat') return [test, mistakes, plan, { to: chatWith("To'liq test"), title: "To'liq test", sub: "Mavzu bo'yicha vaqtli mashq", cls: 'coral' }];
  return [
    test,
    mistakes,
    { to: '/speaking', title: 'Speaking imtihon', sub: "Part 1–3, 4 mezon bo'yicha ball", cls: 'coral' },
    { to: exam === 'cefr' ? '/tests' : '/tests?subject=writing', title: 'Writing tekshiruv', sub: 'Band, xatolar va namuna', cls: 'white' },
  ];
}

const timeOf = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
};

export function Ustoz() {
  const { exam } = useSession();
  const nav = useNavigate();
  const s = useLoad(() => api<TutorChatState>('/tutor/chat'), []);
  const last = [...(s.data?.messages ?? [])].reverse().find((m) => m.role === 'assistant' && m.kind === 'text' && m.text);
  const open = () => {
    haptic('tap');
    nav('/ustoz/chat');
  };

  return (
    <div className="screen st us">
      <h1 className="page-t">AI ustoz</h1>

      <section className="us-open" aria-label="Ustoz Nur bilan suhbat">
        <button type="button" className="us-open-h" onClick={open}>
          <span className="us-av" aria-hidden>
            N
          </span>
          <span>
            <b>Ustoz Nur</b>
            <small>{EXAM_SHORT[exam]} rejangiz, xatolaringiz va natijalaringizni biladi</small>
          </span>
        </button>
        {last && (
          <button type="button" className="us-last" onClick={open}>
            <em>Oxirgi suhbat · {timeOf(last.at)}</em>
            <span>{last.text.replace(/[*$]/g, '').slice(0, 160)}</span>
          </button>
        )}
        <button type="button" className="us-fake" onClick={open}>
          <span>{s.data && !s.data.available ? 'Pro bilan ochiladi' : 'Ustozga yozing…'}</span>
          <i aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </i>
        </button>
      </section>

      <div className="us-tools">
        {toolsFor(exam).map((t) => (
          <Link key={t.title} to={t.to} className={`us-tool ${t.cls}`} onClick={() => haptic('tap')}>
            <b>{t.title}</b>
            <span>{t.sub}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
