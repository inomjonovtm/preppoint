/**
 * Lug'at: to'plamlar (kunlik maqsad halqasi, mashq turini tanlash), kartochkalar, mashqlar va «Mening so'zlarim».
 * Marshrutlar (App.tsx): /vocab va /vocab/:deckId. Shu ikkisi ichida:
 *   /vocab/my — Mening so'zlarim; /vocab/:deck?mode=match|en_uz|uz_en|spell|gap|mixed[&filter=&q=&ids=] — mashq
 *   (deck=all — barcha so'zlarim); /vocab/:deck — kartochkalar.
 * Kartochka: «Bilardim» / «Bilmasdim»: telefonda chapga-o'ngga surish, kompyuterda 1 va 2 tugmalari.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { ExamCode, VocabCard, VocabDeckView, VocabGradeRes, VocabNextRes, VocabSummary, VocabWordFilter } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { ErrorBox, Spinner, useApiErrorHandler, useBack } from '../components/ui';
import { IcCards } from '../components/icons';
import { Fill, reducedMotion } from '../components/motion';
import { useLoad, useMedia } from '../hooks';
import { GoalRing, ModeSheet, backTarget, examLabel, isPracticeMode, practiceHref } from './vocab/kit';
import { VocabPractice } from './vocab/Practice';
import { MyWords } from './vocab/MyWords';

const LIMIT = 20;
const SWIPE = 90;
const EXAM_ORDER: ExamCode[] = ['sat', 'ielts', 'cefr', 'milliy'];

// ── To'plamlar ──

export function Vocab() {
  const back = backTarget('/tests');
  useBack(back);
  const nav = useNavigate();
  const { exam, setExam } = useSession();
  const decks = useLoad(() => api<VocabDeckView[]>('/vocab/decks'), []);
  const sum = useLoad(() => api<VocabSummary>('/vocab/summary'), []);
  const [pick, setPick] = useState<VocabDeckView | null>(null);
  const all = Array.isArray(decks.data) ? decks.data : [];
  const exams = EXAM_ORDER.filter((e) => e === exam || all.some((d) => d.examCode === e));
  const list = all.filter((d) => d.examCode === exam);
  const due = list.reduce((s, d) => s + (d.due || 0), 0);
  const learned = list.reduce((s, d) => s + (d.learned || 0), 0);
  const learning = list.reduce((s, d) => s + (d.learning || 0), 0);
  const s = sum.data;
  return (
    <div className="screen no-tab st vc vc-list">
      <button type="button" className="back" onClick={() => (typeof back === 'number' ? nav(back) : nav(back))}>
        <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
        Orqaga
      </button>
      <div className="page-h">
        <h1 className="page-t">
          <small>Kuniga 10 daqiqa</small>
          Lug'at
        </h1>
        <div className="chips" role="group" aria-label="Imtihon">
          {exams.map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), setExam(e))}>
              {examLabel(e)}
            </button>
          ))}
        </div>
      </div>

      <div className="vg-head">
        <div className="vg-panel">
          <GoalRing value={s?.today ?? 0} goal={s?.goal ?? 20} />
          <div className="vg-tx">
            <b>{!s ? 'Kunlik maqsad' : s.today >= s.goal ? 'Bugungi maqsad bajarildi' : `Bugun ${s.today} / ${s.goal} so'z`}</b>
            <span>{s && s.streak > 0 ? `${s.streak} kun ketma-ket lug'at bilan` : "Kuniga 20 so'z — ketma-ketlikni boshlang"}</span>
          </div>
        </div>
        <button type="button" className="vg-my" onClick={() => (haptic('tap'), nav('/vocab/my'))}>
          <span className="vg-my-t">
            <b>Mening so'zlarim</b>
            <span>{s && s.seen ? `${s.learned} o'rganilgan · ${s.learning} jarayonda${s.difficult ? ` · ${s.difficult} qiyin` : ''}` : "Ko'rgan so'zlaringiz shu yerda saqlanadi"}</span>
          </span>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M1 1l6 6-6 6" /></svg>
        </button>
        {s && s.seen >= 4 && (
          <button type="button" className="vg-mix" onClick={() => (haptic('tap'), nav(practiceHref('all', 'mixed')))}>
            <b>Aralash mashq</b>
            <span>{s.due > 0 ? `${s.due} ta so'z takrorlashni kutyapti` : "Barcha so'zlaringizdan 10 ta savol"}</span>
          </button>
        )}
      </div>

      {decks.error && <ErrorBox error={decks.error} retry={decks.reload} />}
      {!decks.data && !decks.error && <Spinner />}
      {decks.data && list.length > 0 && (
        <div className="vc-sum three">
          <div><b className="tnum">{due}</b><span>bugun takrorlash</span></div>
          <div><b className="tnum">{learning}</b><span>o'rganilmoqda</span></div>
          <div><b className="tnum">{learned}</b><span>o'rganildi</span></div>
        </div>
      )}
      {decks.data && list.length === 0 && (
        <div className="rv-empty">
          <span className="rv-empty-mark" aria-hidden><IcCards size={26} /></span>
          <h2 className="title">{examLabel(exam)} uchun lug'at tez orada</h2>
          <p>{all.length ? "Hozircha boshqa imtihon to'plamlarini ko'rishingiz mumkin." : "So'z to'plamlari tayyorlanmoqda — tez orada shu yerda paydo bo'ladi."}</p>
        </div>
      )}
      {list.length > 0 && (
        <div className="vc-grid">
          {list.map((d, n) => {
            const pct = d.total ? Math.round((d.learned / d.total) * 100) : 0;
            const lpct = d.total ? Math.round(((d.learning || 0) / d.total) * 100) : 0;
            return (
              <button key={d.id} type="button" className="vc-deck" onClick={() => (haptic('tap'), setPick(d))} aria-haspopup="dialog">
                <span className="vc-top">
                  <span className="pill">{d.level}</span>
                  {d.due > 0 ? <span className="pill accent">{d.due} ta takrorlash</span> : d.learned < d.total ? <span className="pill">Yangi so'zlar</span> : <span className="pill lime">O'rganildi</span>}
                </span>
                <span className="vc-t">{d.title}</span>
                <span className="vc-bar vc-bar2">
                  <i className="lrn" style={{ width: `${Math.min(100, pct + lpct)}%` }} />
                  <Fill pct={pct} delay={0.2 + Math.min(n, 6) * 0.05} />
                </span>
                <span className="vc-nums">
                  <span><b className="tnum">{d.learned}</b> o'rganildi</span>
                  <span><b className="tnum">{d.learning || 0}</b> jarayonda</span>
                  <span><b className="tnum">{d.total}</b> so'z</span>
                </span>
                <span className="vc-go">
                  Mashq turini tanlang
                  <svg width="7" height="12" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M1 1l6 6-6 6" /></svg>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {pick && (
        <ModeSheet
          deck={pick.id}
          title={pick.title}
          sub={`${examLabel(pick.examCode)} · ${pick.level} · ${pick.learned}/${pick.total} o'rganildi${pick.due ? ` · ${pick.due} ta takrorlash` : ''}`}
          onClose={() => setPick(null)}
        />
      )}
    </div>
  );
}

// ── Marshrut: /vocab/:deckId ──

const FILTER_KEYS: VocabWordFilter[] = ['all', 'learned', 'learning', 'difficult'];

export function VocabSession() {
  const { deckId = '' } = useParams();
  const [sp] = useSearchParams();
  const mode = sp.get('mode');
  const f = sp.get('filter');
  const filter = f && (FILTER_KEYS as string[]).indexOf(f) >= 0 ? (f as VocabWordFilter) : undefined;
  const q = sp.get('q') || undefined;
  const idsStr = sp.get('ids') || '';
  const scope = useMemo(() => ({ filter, q, ids: idsStr ? idsStr.split(',').filter(Boolean).slice(0, 50) : undefined }), [filter, q, idsStr]);
  if (deckId === 'my') return <MyWords />;
  if (isPracticeMode(mode)) return <VocabPractice key={`${deckId}?${sp.toString()}`} deckId={deckId} mode={mode} scope={scope} />;
  return <VocabCards key={deckId} deckId={deckId} />;
}

// ── Kartochka ──

function Example({ text, word }: { text: string; word: string }) {
  if (!text) return null;
  const k = text.toLowerCase().indexOf(word.toLowerCase());
  if (!word || k < 0) return <p className="fc-ex">{text}</p>;
  return (
    <p className="fc-ex">
      {text.slice(0, k)}
      <b>{text.slice(k, k + word.length)}</b>
      {text.slice(k + word.length)}
    </p>
  );
}

function Flashcard({ card, flipped, onFlip, onGrade, leaving }: { card: VocabCard; flipped: boolean; onFlip: () => void; onGrade: (knew: boolean) => void; leaving: 'l' | 'r' | null }) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (leaving) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    moved.current = false;
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const x = e.clientX - s.x;
    const y = e.clientY - s.y;
    if (!moved.current && Math.abs(x) > 8 && Math.abs(x) > Math.abs(y)) {
      moved.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
    }
    if (moved.current) setDx(x);
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    if (moved.current) {
      if (Math.abs(dx) > SWIPE) onGrade(dx > 0);
      setDx(0);
    } else onFlip();
  };
  const cancel = () => {
    start.current = null;
    setDx(0);
  };
  const p = Math.min(1, Math.abs(dx) / SWIPE);
  const style = leaving ? undefined : dx ? { transform: `translateX(${dx}px) rotate(${dx / 24}deg)`, transition: 'none' } : undefined;
  return (
    <div
      className={`fc${flipped ? ' flip' : ''}${leaving ? ` out-${leaving}` : ''}`}
      style={style}
      role="button"
      tabIndex={0}
      aria-label={flipped ? `${card.word}: ${card.meaningUz}. Old tomoniga qaytarish` : `${card.word}. Ma'nosini ko'rish uchun aylantiring`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFlip();
        }
      }}
    >
      <div className="fc-in">
        <div className="fc-face fc-front" aria-hidden={flipped}>
          <span className="fc-row">
            {card.pos && <span className="pill">{card.pos}</span>}
            {card.isNew && <span className="pill accent">Yangi</span>}
          </span>
          <b className="fc-word">{card.word}</b>
          {card.ipa && <span className="fc-ipa">{card.ipa.startsWith('/') || card.ipa.startsWith('[') ? card.ipa : `/${card.ipa}/`}</span>}
          <span className="fc-hint">Ma'nosi uchun bosing</span>
        </div>
        <div className="fc-face fc-back" aria-hidden={!flipped}>
          <span className="fc-row"><b className="fc-small">{card.word}</b>{card.pos && <span className="pill">{card.pos}</span>}</span>
          <b className="fc-mean">{card.meaningUz}</b>
          {card.meaningEn && <span className="fc-en">{card.meaningEn}</span>}
          <Example text={card.example} word={card.word} />
        </div>
      </div>
      <span className="fc-tag yes" style={{ opacity: dx > 0 ? p : 0 }} aria-hidden>Bilardim</span>
      <span className="fc-tag no" style={{ opacity: dx < 0 ? p : 0 }} aria-hidden>Bilmasdim</span>
    </div>
  );
}

type Graded = { card: VocabCard; knew: boolean };

function VocabCards({ deckId }: { deckId: string }) {
  useBack('/vocab');
  const nav = useNavigate();
  const wide = useMedia('(min-width: 1024px)');
  const { show, toast } = useApiErrorHandler();
  const [round, setRound] = useState(0);
  const s = useLoad(() => api<VocabNextRes>(`/vocab/decks/${deckId}/next?limit=${LIMIT}`), [deckId, round]);
  const cards = Array.isArray(s.data?.cards) ? s.data!.cards.filter((c) => c && c.wordId && c.word) : [];
  const deck = s.data?.deck ?? null;
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState<'l' | 'r' | null>(null);
  const [graded, setGraded] = useState<Graded[]>([]);
  const failed = useRef(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    setI(0);
    setFlipped(false);
    setGraded([]);
    setLeaving(null);
  }, [deckId, round]);

  // Urg'u rangi — to'plam imtihoni
  const deckExam = deck?.examCode;
  useEffect(() => {
    if (!deckExam) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = deckExam;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [deckExam]);

  const card = cards[i] ?? null;
  const grade = useCallback(
    (knew: boolean) => {
      if (!card || leaving) return;
      haptic(knew ? 'success' : 'tap');
      api<VocabGradeRes>(`/vocab/words/${card.wordId}/grade`, { body: { knew } }).catch(() => {
        if (!failed.current) {
          failed.current = true;
          show("Natija saqlanmadi — internetni tekshiring");
        }
      });
      setGraded((g) => [...g, { card, knew }]);
      const go = () => {
        setLeaving(null);
        setFlipped(false);
        setI((x) => x + 1);
      };
      if (reducedMotion()) go();
      else {
        setLeaving(knew ? 'r' : 'l');
        setTimeout(go, 220);
      }
    },
    [card, leaving, show],
  );
  const flip = useCallback(() => {
    haptic('select');
    setFlipped((f) => !f);
  }, []);

  // Klaviatura: 1 — Bilmasdim, 2 — Bilardim, Probel — aylantirish
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyRef.current = (e) => {
    if (!card || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (document.querySelector('.sh-panel')) return;
    if (e.key === '1' || e.key === 'ArrowLeft') (e.preventDefault(), grade(false));
    else if (e.key === '2' || e.key === 'ArrowRight') (e.preventDefault(), grade(true));
    else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement)?.closest?.('button, [role="button"]')) (e.preventDefault(), flip());
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const back = (
    <Link to="/vocab" className="back">
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
      Lug'at
    </Link>
  );

  let body: ReactNode;
  if (s.error) body = <ErrorBox error={s.error} retry={s.reload} />;
  else if (!s.data) body = <Spinner />;
  else if (cards.length === 0)
    body = (
      <div className="rv-empty">
        <span className="rv-empty-mark" aria-hidden><IcCards size={26} /></span>
        <h2 className="title">Bugungi so'zlar tugadi</h2>
        <p>Bu to'plamda hozir takrorlanadigan so'z yo'q. O'rganganlaringizni mashq bilan mustahkamlang — ertaga yangi so'zlar va takrorlash bo'ladi.</p>
        <div className="row">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => (haptic('tap'), setSheet(true))}>Mashq qilish</button>
          <Link to="/vocab" className="btn btn-outline btn-sm">Boshqa to'plam</Link>
        </div>
      </div>
    );
  else if (i >= cards.length) {
    const knew = graded.filter((g) => g.knew).length;
    const miss = graded.filter((g) => !g.knew);
    body = (
      <div className="rv-done st">
        <div className="rv-done-hero">
          <span className="k">{deck?.title ?? "Lug'at"} · sessiya tugadi</span>
          <b className="tnum">{knew}<small>/{graded.length}</small></b>
          <span>so'zni bilardingiz</span>
        </div>
        {miss.length > 0 && (
          <div className="card">
            <h2 className="card-t">Takrorlash kerak · {miss.length} ta</h2>
            <div className="vc-miss">
              {miss.map((g) => (
                <div key={g.card.wordId}>
                  <b>{g.card.word}</b>
                  <span>{g.card.meaningUz}</span>
                </div>
              ))}
            </div>
            <p className="small mut" style={{ margin: '10px 0 0' }}>Bu so'zlar ertaga yana chiqadi.</p>
          </div>
        )}
        <button type="button" className="vg-mix" onClick={() => (haptic('tap'), setSheet(true))}>
          <b>Endi mashq qiling</b>
          <span>Juftlash, tarjima, yozib ko'rish — shu so'zlar bilan</span>
        </button>
        <div className="rv-actions">
          <button type="button" className="btn btn-primary" onClick={() => (haptic('tap'), setRound((x) => x + 1))}>Yana so'zlar</button>
          <button type="button" className="btn btn-outline" onClick={() => nav('/vocab')}>To'plamlarga</button>
        </div>
      </div>
    );
  } else if (card) {
    body = (
      <div className="fc-session">
        <div className="fc-prog">
          <span className="tnum"><b>{i + 1}</b> / {cards.length}</span>
          <span className="vc-bar"><i className="fill" style={{ width: `${(i / cards.length) * 100}%` }} /></span>
        </div>
        <div className="fc-stage">
          <Flashcard key={card.wordId} card={card} flipped={flipped} onFlip={flip} onGrade={grade} leaving={leaving} />
        </div>
        <div className="fc-btns">
          <button type="button" className="btn fc-no" onClick={() => grade(false)}>
            {wide && <kbd>1</kbd>}Bilmasdim
          </button>
          <button type="button" className="btn fc-yes" onClick={() => grade(true)}>
            {wide && <kbd>2</kbd>}Bilardim
          </button>
        </div>
        <div className="small mut center">{wide ? 'Probel — aylantirish · 1 / 2 — baholash' : 'Chapga surish — bilmasdim · o\'ngga — bilardim'}</div>
      </div>
    );
  }

  return (
    <div className="screen no-tab vc st">
      {back}
      <h1 className="page-t vc-h">{deck?.title ?? "Lug'at"}{deck && <small className="vc-lvl">{examLabel(deck.examCode)} · {deck.level}</small>}</h1>
      {body}
      {sheet && <ModeSheet deck={deckId} cards={false} title="Mashq turi" sub={deck?.title} onClose={() => setSheet(false)} />}
      {toast}
    </div>
  );
}
