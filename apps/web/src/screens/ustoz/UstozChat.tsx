/**
 * Ustoz Nur bilan suhbat — alohida, butun ekranli oyna (docs/mockups/ai-chat.html, 2–3-ekranlar).
 *  - Javob real vaqtda (POST /tutor/chat/stream, SSE): harfma-harf chiqadi, «To'xtatish» tugmasi.
 *  - Ustoz chat ichida savol kartasi yuboradi: shu yerda yechiladi, javob tekshiriladi, izoh ko'rinadi, ustoz
 *    natijani izohlaydi. To'liq test kartasi — mavjud test oynasini ochadi.
 *  - Katta, o'zi kattalashadigan yozish maydoni; kompyuterda Enter — yuborish, Shift+Enter — yangi qator.
 *  - Ovozli rejim (VoiceStage): jonli Nuqta, mikrofon, ustoz ovozi; rejim va ustoz xarakteri saqlanadi.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { AttemptView, ResultQuestion, TutorChatMessage, TutorChatState, TutorPersona, TutorStreamEvent } from '@marra/shared';
import { api, apiStream } from '../../api';
import { useLoad } from '../../hooks';
import { useSession } from '../../session';
import { haptic } from '../../telegram';
import { EXAM_SHORT, ErrorBox, Rich, Spinner, useApiErrorHandler, useBack, usePaywall } from '../../components/ui';
import { QuestionView, isAnswered } from '../player/Question';
import { ImageZoom } from '../player/Media';
import { Options as AnswerOptions, show as showAnswer } from '../Result';
import { backTarget } from '../vocab/kit';
import { applyEvent, beginTurn, isLive, openQuiz, type ChatList } from './chatState';
import { Nur } from '../../components/nur';
import { VoiceStage } from './VoiceStage';
import '../player/player.css';
import './ustozChat.css';

const CHIPS = ['Menga test ber', 'Zaif joyim qayer?', 'Bugungi rejamni tushuntir', "To'liq test"];
const AFTER_QUIZ = ['Yana savol', 'Osonroq savol', 'Qiyinroq savol', 'Batafsil tushuntir'];
/** Ustoz ro'yxatlari («- …», «* …») — nuqtali qatorlar (rich formati ro'yxatni bilmaydi). */
const bullets = (t: string) => t.replace(/^[ \t]*[-*][ \t]+/gm, '• ');
const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

function Avatar() {
  return (
    <span className="uc-av" aria-hidden>
      <Nur size={40} />
    </span>
  );
}

type ChatMode = 'voice' | 'text';
const MODE_KEY = 'pp.ustozMode';
const savedMode = (): ChatMode | null => {
  try {
    const v = localStorage.getItem(MODE_KEY);
    return v === 'voice' || v === 'text' ? v : null;
  } catch {
    return null;
  }
};

function SendIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Savol kartasi: yechish (variant tanlash → «Tekshirish») yoki tekshirilgan holat (to'g'ri javob va izoh). */
function QuizCard({ m, busy, onAnswer, onZoom }: { m: TutorChatMessage; busy: boolean; onAnswer: (quizId: string, value: unknown) => void; onZoom: (src: string, alt: string) => void }) {
  const card = m.quiz!;
  const q = card.question;
  const [value, setValue] = useState<unknown>(undefined);
  const r = card.result;
  const [showPass, setShowPass] = useState(!r);
  const head = (
    <>
      <div className="uc-q-head">
        <span>{card.subject}</span>
        {card.topic && <span className="uc-q-tag">{card.topic}</span>}
      </div>
      {card.passage && (
        <div className={`uc-pass${showPass ? ' open' : ''}`}>
          <button type="button" className="uc-pass-h" aria-expanded={showPass} onClick={() => (haptic('select'), setShowPass((x) => !x))}>
            <span>
              <small>Matn</small>
              <b>{card.passage.title}</b>
            </span>
            <em>{showPass ? 'Yopish' : "O'qish"}</em>
          </button>
          {showPass && <Rich className="uc-pass-b pl-ptext" text={card.passage.body} />}
        </div>
      )}
    </>
  );
  if (!r) {
    return (
      <div className="uc-quiz">
        {head}
        <QuestionView q={q} value={value} onChange={setValue} attemptId="" numeric={card.examCode === 'sat' && q.type === 'short'} onImage={onZoom} />
        <div className="uc-q-foot">
          <button type="button" className="uc-pill ink" disabled={busy || !isAnswered(value)} onClick={() => onAnswer(m.id, value)}>
            Tekshirish
          </button>
        </div>
      </div>
    );
  }
  const rq: ResultQuestion = { id: q.id, sectionId: '', answered: true, n: q.n, type: q.type, prompt: q.prompt, options: q.options, correct: r.correct, given: r.given, right: r.right };
  return (
    <div className={`uc-quiz done ${r.correct ? 'ok' : 'no'}`}>
      {head}
      <div className="stack pl-qv">
        <Rich className="pl-prompt" text={q.prompt} />
        {q.imageUrl && <img className="rv-img" src={q.imageUrl} alt="" />}
        {q.type === 'single' || q.type === 'multi' ? (
          <AnswerOptions q={rq} />
        ) : (
          <div className="rs-ans">
            <div className={r.correct ? 'ok' : 'no'}>
              <span>Sizning javobingiz</span>
              <b>{showAnswer(r.given, q)}</b>
            </div>
            {!r.correct && (
              <div className="ok">
                <span>To'g'ri javob</span>
                <b>{showAnswer(r.right, q)}</b>
              </div>
            )}
          </div>
        )}
      </div>
      <div className={`uc-q-verdict ${r.correct ? 'ok' : 'no'}`}>{r.correct ? "To'g'ri" : "Noto'g'ri — Xatolarim'ga qo'shildi"}</div>
      {r.explanation && (
        <div className="uc-q-why">
          <b>Izoh</b>
          <Rich text={r.explanation} />
        </div>
      )}
    </div>
  );
}

function TestCard({ m, onStart, busy }: { m: TutorChatMessage; onStart: (testId: string) => void; busy: boolean }) {
  const t = m.test!;
  return (
    <div className="uc-test">
      <div>
        <b>{t.title}</b>
        <small>
          {t.questions} savol · ~{t.minutes} daqiqa · natija rejaga yoziladi
        </small>
      </div>
      <button type="button" className="uc-pill white" disabled={busy} onClick={() => onStart(t.testId)}>
        Boshlash
      </button>
    </div>
  );
}

export function UstozChat() {
  const { exam } = useSession();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const paywall = usePaywall();
  const err = useApiErrorHandler();
  const back = backTarget('/ustoz');
  useBack(back);

  const s = useLoad(() => api<TutorChatState>('/tutor/chat'), []);
  const [list, setList] = useState<ChatList | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const ta = useRef<HTMLTextAreaElement>(null);
  const [mode, setModeState] = useState<ChatMode | null>(savedMode);
  const [persona, setPersona] = useState<TutorPersona>('friend');
  const setMode = (m: ChatMode) => {
    haptic('tap');
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* saqlash yopiq — faqat shu ochilishga */
    }
  };

  useEffect(() => {
    if (!s.data) return;
    setList({ msgs: s.data.messages, turnStart: s.data.messages.length, left: s.data.left });
    if (s.data.persona) setPersona(s.data.persona);
    // birinchi ochilish: ovoz ishlasa — ovozli rejim
    setModeState((m) => m ?? (s.data?.voice?.stt ? 'voice' : 'text'));
  }, [s.data]);

  const changePersona = (p: TutorPersona) => {
    if (p === persona) return;
    const prev = persona;
    setPersona(p);
    api('/tutor/persona', { method: 'PUT', body: { persona: p } }).catch((e) => {
      setPersona(prev);
      err.handle(e);
    });
  };
  useEffect(() => () => abort.current?.abort(), []);

  // pastga yopishish: o'quvchi yuqoriga aylantirmagan bo'lsa, yangi matn ko'rinib tursin
  const onScroll = () => {
    const el = scroller.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [list]);

  // yozish maydoni o'zi kattalashadi (6 qatorgacha)
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const left = list?.left ?? 0;
  const run = useCallback(
    async (body: { text?: string; answer?: { quizId: string; value: unknown }; voice?: boolean }) => {
      if (busy) return;
      haptic('tap');
      setBusy(true);
      stick.current = true;
      const ac = new AbortController();
      abort.current = ac;
      setList((l) => (l ? beginTurn(l, body.text ?? null) : l));
      let failed = false;
      try {
        await apiStream<TutorStreamEvent>('/tutor/chat/stream', { exam, ...body }, (ev) => {
          if (ev.type === 'error') {
            failed = true;
            err.show(ev.message);
          }
          // qisman javob ham saqlangan (error, keyin done) — matn qutiga qaytmaydi
          if (ev.type === 'done') failed = false;
          setList((l) => (l ? applyEvent(l, ev) : l));
        }, ac.signal);
      } catch (e) {
        if (!ac.signal.aborted) {
          failed = true;
          setList((l) => (l ? applyEvent(l, { type: 'error', code: 'net', message: '' }) : l));
          err.handle(e);
        }
      } finally {
        setBusy(false);
        abort.current = null;
        if (failed && body.text) setText((t) => t || body.text!);
        if (ac.signal.aborted) s.reload(); // to'xtatildi — server saqlagan holatni olamiz
      }
    },
    [busy, exam, err, s],
  );

  const send = (t: string) => {
    const body = t.trim();
    if (!body || busy || left <= 0) return;
    setText('');
    void run({ text: body });
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isTouch() && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(text);
    }
  };

  // /ustoz dan tayyor savol bilan ochilganda (?q=…) — bir marta yuboriladi
  const preset = sp.get('q');
  useEffect(() => {
    if (!preset || !list || !s.data?.available || busy) return;
    setSp({}, { replace: true });
    send(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, list, s.data?.available]);

  const startTest = async (testId: string) => {
    if (starting) return;
    haptic('tap');
    setStarting(testId);
    try {
      const a = await api<AttemptView>(`/tests/${testId}/start`, { body: {} });
      nav(`/play/${a.id}`);
    } catch (e) {
      err.handle(e);
    } finally {
      setStarting(null);
    }
  };

  const msgs = list?.msgs ?? [];
  const pendingQuiz = openQuiz(msgs);
  const lastIsQuizDone = (() => {
    for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].kind === 'quiz') return !!msgs[i].quiz?.result;
    return false;
  })();
  const chips = lastIsQuizDone ? AFTER_QUIZ : CHIPS;
  const streamingText = busy && msgs.length > 0 && isLive(msgs[msgs.length - 1]);

  let body;
  if (s.error) body = <div className="uc-center"><ErrorBox error={s.error} retry={s.reload} /></div>;
  else if (!s.data || !list) body = <div className="uc-center"><Spinner /></div>;
  else if (!s.data.available)
    body = (
      <div className="uc-center">
        <div className="uc-off">
          <Avatar />
          <b>Ustoz Nur — Pro bilan</b>
          <p>Agar Pro'ingiz bo'lsa, ustoz hozircha dam olmoqda — birozdan keyin qayta oching.</p>
          <button type="button" className="uc-pill ink" onClick={() => paywall('tutor')}>
            Pro haqida
          </button>
        </div>
      </div>
    );
  else
    body = (
      <div className="uc-msgs" ref={scroller} onScroll={onScroll} aria-live="polite">
        <div className="uc-col">
          {msgs.length === 0 && (
            <div className="uc-m a">
              Salom! Men <b>Ustoz Nur</b> — {EXAM_SHORT[exam]} rejangizni, xatolaringizni va natijalaringizni bilaman. Savol bering yoki «Menga test ber» deb yozing — savolni shu yerda yechasiz.
            </div>
          )}
          {msgs.map((m, i) => {
            if (m.kind === 'quiz' && m.quiz) return <QuizCard key={m.id} m={m} busy={busy} onAnswer={(quizId, value) => void run({ answer: { quizId, value } })} onZoom={(src, alt) => setZoom({ src, alt })} />;
            if (m.kind === 'test' && m.test) return <TestCard key={m.id} m={m} busy={!!starting} onStart={(id) => void startTest(id)} />;
            if (m.kind === 'answer') return <div key={m.id} className="uc-m u ans">{m.text}</div>;
            if (m.role === 'user') return <div key={m.id} className="uc-m u">{m.text}</div>;
            const live = streamingText && i === msgs.length - 1;
            return (
              <div key={m.id} className={`uc-m a${live ? ' live' : ''}`}>
                <Rich text={bullets(m.text)} />
              </div>
            );
          })}
          {busy && !streamingText && (
            <div className="uc-m a typing" aria-label="Ustoz yozmoqda">
              <i />
              <i />
              <i />
            </div>
          )}
        </div>
      </div>
    );

  const ready = !!s.data?.available && !!list;
  const voiceView = ready && mode === 'voice';
  const renderCard = (m: TutorChatMessage) =>
    m.kind === 'quiz' && m.quiz ? (
      <QuizCard m={m} busy={busy} onAnswer={(quizId, value) => void run({ answer: { quizId, value } })} onZoom={(src, alt) => setZoom({ src, alt })} />
    ) : m.kind === 'test' && m.test ? (
      <TestCard m={m} busy={!!starting} onStart={(id) => void startTest(id)} />
    ) : null;
  return (
    <div className="uc">
      <header className="uc-top">
        <div className="uc-col uc-bar">
          <button type="button" className="uc-back" aria-label="Orqaga" onClick={() => (typeof back === 'number' ? nav(back) : nav(back))}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <Avatar />
          <div className="uc-who">
            <b>Ustoz Nur</b>
            <small>
              <i className={busy ? 'on' : ''} />
              {busy ? 'yozmoqda…' : 'onlayn'}
            </small>
          </div>
          {ready && (
            <button type="button" className="uc-mode" aria-label={mode === 'voice' ? 'Matnli suhbatga o\'tish' : 'Ovozli suhbatga o\'tish'} onClick={() => setMode(mode === 'voice' ? 'text' : 'voice')}>
              {mode === 'voice' ? 'Matn' : 'Ovoz'}
            </button>
          )}
          <span className="uc-exam">{EXAM_SHORT[exam]}</span>
        </div>
      </header>

      {voiceView ? (
        <VoiceStage
          msgs={msgs}
          busy={busy}
          streaming={streamingText}
          left={left}
          voice={s.data?.voice ?? { stt: false, tts: false }}
          persona={persona}
          chips={chips}
          onPersona={changePersona}
          onAsk={(t) => {
            if (!t.trim() || busy || left <= 0) return;
            // ovoz ekranidan (mikrofon yoki tugma) — qisqa, og'zaki javob
            void run({ text: t.trim(), voice: true });
          }}
          onStop={() => abort.current?.abort()}
          onTyping={() => setMode('text')}
          onError={(e) => err.handle(e)}
          renderCard={renderCard}
        />
      ) : (
        body
      )}

      {ready && !voiceView && (
        <footer className="uc-bottom">
          <div className="uc-col">
            {!busy && !pendingQuiz && left > 0 && (
              <div className="uc-chips">
                {chips.map((c) => (
                  <button key={c} type="button" onClick={() => send(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}
            <form className="uc-form" onSubmit={onSubmit}>
              <label htmlFor="uc-input" className="sr-only">
                Savolingiz
              </label>
              <textarea
                id="uc-input"
                ref={ta}
                rows={1}
                value={text}
                maxLength={2000}
                placeholder={left > 0 ? (pendingQuiz ? 'Yoki savol bering…' : 'Savolingizni yozing…') : 'Bugungi xabarlar tugadi — ertaga davom etamiz'}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKey}
                disabled={left <= 0}
                enterKeyHint={isTouch() ? 'enter' : 'send'}
              />
              {busy ? (
                <button type="button" className="uc-send stop" aria-label="To'xtatish" onClick={() => abort.current?.abort()}>
                  <span aria-hidden />
                </button>
              ) : (
                <button type="submit" className="uc-send" aria-label="Yuborish" disabled={!text.trim() || left <= 0}>
                  <SendIcon />
                </button>
              )}
            </form>
            <div className="uc-left">bugun {left} ta xabar qoldi</div>
          </div>
        </footer>
      )}
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
      {err.toast}
    </div>
  );
}
