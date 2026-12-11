/**
 * AI ustoz bo'limi (/ustoz, pastki menyu bilan) — «Qalam». Bitta asosiy harakat: savol yozish (yoki ovoz bilan so'rash).
 *  - savol varag'i: tepasida Ustoz Nur «mo'ralab» turadi; yozilgan savol /ustoz/chat da darhol yuboriladi (?q=);
 *  - «Nimadan boshlaymiz?» — A/B/C qatorlar (javoblar varag'idagidek);
 *  - oxirgi suhbat, AI tahlillar (test, xatolar, Speaking), ustoz uslubi.
 * Suhbatning o'zi va ovozli rejim — ustoz/UstozChat.tsx.
 */
import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tashkentToday, type RecentAttempt, type TutorChatState, type TutorPersona } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { EXAM_SHORT, ErrorBox, Seg, Spinner, fmtDayStr, useApiErrorHandler, usePaywall } from '../components/ui';
import { useReviewSummary } from '../components/learn';
import { Nur } from '../components/nur';
import { Starters, starters } from './ustoz/Starters';
import { MicIcon, PERSONAS, SendIcon, plain } from './ustoz/kit';
import './ustoz/hub.css';

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

function Row({ to, title, sub, icon }: { to: string; title: string; sub: string; icon: ReactNode }) {
  return (
    <Link to={to} className="s-row ai-row" onClick={() => haptic('tap')}>
      <span className="ai-row-i" aria-hidden>
        {icon}
      </span>
      <span className="s-rt">
        <b>{title}</b>
        <span>{sub}</span>
      </span>
      <svg className="ai-chev" width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </Link>
  );
}

const IcSheet = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <rect x="5" y="3" width="14" height="18" rx="3" />
    <circle cx="9.5" cy="9" r="1.6" fill="currentColor" stroke="none" />
    <path d="M13 9h3M9 15h7" />
  </svg>
);
const IcEraser = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14.5 4.5l5 5-9 9H6l-2.5-2.5a1.5 1.5 0 010-2.1z" />
    <path d="M10 9l5 5M11 19h9" />
  </svg>
);

export function Ustoz() {
  const { exam, me } = useSession();
  const nav = useNavigate();
  const paywall = usePaywall();
  const err = useApiErrorHandler();
  const s = useLoad(() => api<TutorChatState>('/tutor/chat'), []);
  const recent = useLoad(() => api<RecentAttempt[]>('/attempts/recent'), []);
  const review = useReviewSummary();
  const [text, setText] = useState('');
  const [persona, setPersona] = useState<TutorPersona | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  // savol maydoni o'zi kattalashadi (5 qatorgacha)
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const examName = EXAM_SHORT[exam];
  const mistakes = review?.total ?? 0;
  const data = s.data;
  const left = data?.left ?? 0;
  const ready = !!data?.available;
  const pp = persona ?? data?.persona ?? 'friend';

  const ask = (q: string) => {
    const body = q.trim();
    if (!body || !ready || left <= 0) return;
    haptic('tap');
    nav(`/ustoz/chat?mode=text&q=${encodeURIComponent(body)}`);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isTouch() && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(text);
    }
  };
  const changePersona = (p: TutorPersona) => {
    if (p === pp) return;
    const prev = pp;
    setPersona(p);
    api('/tutor/persona', { method: 'PUT', body: { persona: p } }).catch((e) => {
      setPersona(prev);
      err.handle(e);
    });
  };

  // oxirgi suhbat: ustozning so'nggi matnli javobi
  const lastAnswer = data ? [...data.messages].reverse().find((m) => m.role === 'assistant' && m.kind === 'text' && m.text.trim()) : undefined;
  const lastTest = recent.data?.[0] ?? null;
  const today = tashkentToday();
  const day = (iso: string) => (iso.slice(0, 10) === today ? 'bugun' : fmtDayStr(iso.slice(0, 10)));
  const speaking = exam === 'ielts' || exam === 'cefr';
  const first = me.firstName?.trim();

  let sheet: ReactNode;
  if (s.error) sheet = <ErrorBox error={s.error} retry={s.reload} />;
  else if (!data) sheet = <div className="ai-load"><Spinner /></div>;
  else if (!ready)
    sheet = (
      <section className="ai-sheet off">
        <span className="ai-peek" aria-hidden>
          <Nur size={64} />
        </span>
        <h2 className="ai-hello">Ustoz Nur Pro bilan ishlaydi</h2>
        <p className="ai-note">Pro'ingiz bo'lsa, ustoz hozir dam olmoqda. Birozdan keyin qayta oching.</p>
        <button type="button" className="btn btn-primary" onClick={() => paywall('tutor')}>
          Pro haqida
        </button>
      </section>
    );
  else
    sheet = (
      <form className="ai-sheet" onSubmit={onSubmit}>
        <span className="ai-peek" aria-hidden>
          <Nur size={64} />
        </span>
        <p className="ai-hi">{first ? `Salom, ${first}` : 'Salom'}</p>
        <h2 className="ai-hello">{examName} bo'yicha nimani tushuntiray?</h2>
        <label htmlFor="ai-q" className="sr-only">
          Savolingiz
        </label>
        <textarea
          id="ai-q"
          ref={ta}
          className="ai-field"
          rows={2}
          value={text}
          maxLength={2000}
          placeholder={left > 0 ? 'Masalan: kvadrat tenglamani qanday yechaman?' : 'Bugungi savollar tugadi. Ertaga davom etamiz'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          disabled={left <= 0}
          enterKeyHint={isTouch() ? 'enter' : 'send'}
        />
        <div className="ai-act">
          {data.voice.stt && (
            <button type="button" className="btn btn-outline btn-sm ai-voice" disabled={left <= 0} onClick={() => (haptic('tap'), nav('/ustoz/chat?mode=voice'))}>
              <MicIcon size={18} />
              Ovoz bilan
            </button>
          )}
          <span className="ai-left tnum">{left > 0 && left <= 5 ? `${left} ta savol qoldi` : ''}</span>
          <button type="submit" className="btn btn-primary btn-sm ai-send" disabled={!text.trim() || left <= 0}>
            So'rash
            <SendIcon size={18} />
          </button>
        </div>
      </form>
    );

  return (
    <div className="screen st ai">
      <h1 className="page-t">AI ustoz</h1>
      {sheet}

      {ready && left > 0 && (
        <section className="ai-sec" aria-labelledby="ai-st-h">
          <h2 id="ai-st-h" className="ai-h">
            Nimadan boshlaymiz?
          </h2>
          <Starters items={starters(exam, examName, mistakes)} onPick={ask} />
        </section>
      )}

      {ready && lastAnswer && (
        <section className="ai-sec" aria-labelledby="ai-last-h">
          <h2 id="ai-last-h" className="ai-h">
            Oxirgi suhbat
          </h2>
          <Link to="/ustoz/chat?mode=text" className="ai-last" onClick={() => haptic('tap')}>
            <Nur size={30} />
            <span>
              <q>{plain(lastAnswer.text)}</q>
              <small>Davom ettirish</small>
            </span>
          </Link>
        </section>
      )}

      {(lastTest || mistakes > 0 || speaking) && (
        <section className="ai-sec" aria-labelledby="ai-an-h">
          <h2 id="ai-an-h" className="ai-h">
            AI tahlillar
          </h2>
          <div className="s-list">
            {lastTest && <Row to={`/result/${lastTest.id}`} title="Test tahlili" sub={`${lastTest.title}, ${day(lastTest.submittedAt)}`} icon={IcSheet} />}
            {mistakes > 0 && <Row to="/review" title="Xatolar tahlili" sub={`${mistakes} ta savol, har biriga izoh`} icon={IcEraser} />}
            {speaking && <Row to={exam === 'cefr' ? '/speaking?exam=cefr' : '/speaking'} title="Speaking imtihoni" sub="Ovozli suhbat va AI baho" icon={<MicIcon size={20} />} />}
          </div>
        </section>
      )}

      {ready && (
        <section className="ai-sec" aria-labelledby="ai-pp-h">
          <h2 id="ai-pp-h" className="ai-h">
            Ustoz uslubi
          </h2>
          <Seg label="Ustoz uslubi" value={pp} options={PERSONAS.map(([key, label]) => ({ key, label }))} onChange={changePersona} />
          <p className="ai-pp-d">{PERSONAS.find(([k]) => k === pp)?.[2]}</p>
        </section>
      )}
      {err.toast}
    </div>
  );
}
