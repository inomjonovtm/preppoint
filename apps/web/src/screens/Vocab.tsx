/**
 * Lug'at: bitta «Bugungi so'zlar» kartasi (mashq turini ilova o'zi tanlaydi), to'plamlar ro'yxati, «Mening so'zlarim».
 * Marshrutlar (App.tsx): /vocab va /vocab/:deckId. Shu ikkisi ichida:
 *   /vocab/my — Mening so'zlarim; /vocab/:deck — to'plam ekrani («Boshlash», «Boshqa mashq turlari»);
 *   /vocab/:deck?mode=cards — kartochkalar; /vocab/:deck?mode=match|en_uz|uz_en|spell|gap|mixed[&filter=&q=&ids=] — mashq
 *   (deck=all — barcha so'zlarim).
 * Kartochka: «Bilardim» / «Bilmasdim»: telefonda chapga-o'ngga surish, kompyuterda 1 va 2 tugmalari.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { ExamCode, VocabCard, VocabDeckView, VocabGradeRes, VocabNextRes, VocabSummary, VocabWordFilter } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { BackLink, ErrorBox, ListRow, Spinner, useApiErrorHandler, useBack } from '../components/ui';
import { IcCards } from '../components/icons';
import { Fill, reducedMotion } from '../components/motion';
import { useLoad, useMedia } from '../hooks';
import { ModeSheet, backTarget, examLabel, isPracticeMode, practiceHref } from './vocab/kit';
import { VocabPractice } from './vocab/Practice';
import { MyWords } from './vocab/MyWords';

const LIMIT = 20;
const SWIPE = 90;
const EXAM_ORDER: ExamCode[] = ['sat', 'ielts', 'cefr'];

/**
 * «Aqlli» sessiya — mashq turini ilova tanlaydi: takrorlash kutayotgan so'zlar bo'lsa — aralash mashq (juftlash,
 * tarjima, yozish, gap); bugungi maqsad bajarilgan bo'lsa — aralash mashq; yangi so'zlar qolgan bo'lsa — kartochkalar.
 */
function smartHref(d: VocabDeckView, s: VocabSummary | null): string {
  const seen = (d.learned || 0) + (d.learning || 0);
  if (d.due > 0 && seen >= 2) return practiceHref(d.id, 'mixed');
  if (s && s.today >= s.goal && seen >= 2) return practiceHref(d.id, 'mixed');
  if (seen < d.total) return practiceHref(d.id, 'cards');
  return practiceHref(d.id, 'mixed');
}

/** Bugungi to'plam: takrorlash kutayotgani, bo'lmasa tugallanmagani, bo'lmasa birinchisi. */
const pickDeck = (list: VocabDeckView[]) => list.find((d) => d.due > 0) ?? list.find((d) => d.learned < d.total) ?? list[0] ?? null;

function Ring({ value, goal }: { value: number; goal: number }) {
  const size = 140;
  const r = 60;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  const [shown, setShown] = useState(reducedMotion() ? pct : 0);
  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 60);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <span className="s-ring" role="img" aria-label={`Bugun ${value} / ${goal} so'z`}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={12} className="tr" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={12} strokeLinecap="round" className="fl" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <b>
        {Math.min(value, 999)}
        <small>/{goal}</small>
      </b>
    </span>
  );
}

// ── Lug'at: bugungi so'zlar va to'plamlar ──

export function Vocab() {
  useBack('/plan');
  const nav = useNavigate();
  const { me, exam, setExam } = useSession();
  const decks = useLoad(() => api<VocabDeckView[]>('/vocab/decks'), []);
  const sum = useLoad(() => api<VocabSummary>('/vocab/summary'), []);
  const all = Array.isArray(decks.data) ? decks.data : [];
  const exams = EXAM_ORDER.filter((e) => e === exam || all.some((d) => d.examCode === e));
  const list = all.filter((d) => d.examCode === exam);
  const s = sum.data;
  const deck = pickDeck(list);
  const goalExams = me.goals.map((g) => g.examCode).filter((e, i, a) => a.indexOf(e) === i && exams.indexOf(e) >= 0);
  const showSwitch = exams.length > 1 && (list.length === 0 || goalExams.length !== 1);
  const goal = s?.goal ?? 20;
  const today = s?.today ?? 0;
  const left = Math.max(0, goal - today);
  const done = !!s && today >= goal;

  const go = () => {
    if (!deck) return;
    haptic('tap');
    nav(smartHref(deck, s ?? null));
  };

  return (
    <div className="screen st s-wide">
      <BackLink to="/plan" />
      <div className="page-h">
        <h1 className="page-t">
          <small>{examLabel(exam)}</small>
          Lug'at
        </h1>
      </div>
      {showSwitch && (
        <div className="s-switch" role="group" aria-label="Imtihon">
          {exams.map((e) => (
            <button key={e} type="button" aria-pressed={exam === e} onClick={() => (haptic('select'), setExam(e))}>
              <i className={e} aria-hidden />
              {examLabel(e)}
            </button>
          ))}
        </div>
      )}
      {decks.error && <ErrorBox error={decks.error} retry={decks.reload} />}
      {!decks.data && !decks.error && <Spinner />}
      {decks.data && list.length === 0 && (
        <div className="rv-empty">
          <span className="rv-empty-mark" aria-hidden><IcCards size={26} /></span>
          <h2 className="title">{examLabel(exam)} uchun lug'at tez orada</h2>
          <p>{all.length ? "Hozircha boshqa imtihon to'plamlarini ko'rishingiz mumkin." : "So'z to'plamlari tayyorlanmoqda — tez orada shu yerda paydo bo'ladi."}</p>
        </div>
      )}
      {decks.data && list.length > 0 && (
        <div className="s-vocab no-rise">
          <div className="s-big">
            <Ring value={today} goal={goal} />
            <h2>{done ? 'Bugungi maqsad bajarildi' : "Bugungi so'zlar"}</h2>
            <p>{!s ? '' : done ? (s.streak > 1 ? `${s.streak} kun ketma-ket — zo'r` : 'Yana mashq qilsangiz, yaxshi mustahkamlanadi') : `${left} ta so'z qoldi · ~${Math.max(2, Math.round(left * 0.6))} daqiqa`}</p>
            <button type="button" className="btn" onClick={go} disabled={!deck}>
              {done ? 'Yana mashq qilish' : today > 0 ? 'Davom etish' : 'Boshlash'}
            </button>
          </div>
          <div className="s-col st">
            <div className="s-gh">To'plamlar</div>
            <div className="s-list">
              {list.map((d) => (
                <ListRow
                  key={d.id}
                  to={`/vocab/${d.id}`}
                  title={d.title}
                  sub={`${d.learned} / ${d.total} o'rganildi${d.due ? ` · ${d.due} ta takrorlash` : ''}`}
                />
              ))}
              <ListRow
                to="/vocab/my"
                title="Mening so'zlarim"
                sub={s && s.seen ? `${s.seen} so'z${s.difficult ? ` · ${s.difficult} tasi qiyin` : ''}` : "Ko'rgan so'zlaringiz shu yerda saqlanadi"}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── To'plam ekrani: bitta «Boshlash», boshqa mashq turlari — ichkarida ──

function DeckScreen({ deckId }: { deckId: string }) {
  const back = backTarget('/vocab');
  useBack(back);
  const nav = useNavigate();
  const decks = useLoad(() => api<VocabDeckView[]>('/vocab/decks'), []);
  const sum = useLoad(() => api<VocabSummary>('/vocab/summary'), []);
  const [sheet, setSheet] = useState(false);
  const d = (Array.isArray(decks.data) ? decks.data : []).find((x) => x.id === deckId) ?? null;

  // Urg'u rangi — to'plam imtihoni
  const deckExam = d?.examCode;
  useEffect(() => {
    if (!deckExam) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = deckExam;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [deckExam]);

  const backBtn = (
    <button type="button" className="back" onClick={() => (typeof back === 'number' ? nav(back) : nav(back))}>
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
      Lug'at
    </button>
  );
  if (decks.error) return <div className="screen no-tab s-narrow">{backBtn}<ErrorBox error={decks.error} retry={decks.reload} /></div>;
  if (!decks.data) return <div className="screen no-tab s-narrow">{backBtn}<Spinner /></div>;
  if (!d) return <Navigate to="/vocab" replace />;
  const pct = d.total ? Math.round((d.learned / d.total) * 100) : 0;
  const lpct = d.total ? Math.round(((d.learning || 0) / d.total) * 100) : 0;
  const fresh = Math.max(0, d.total - d.learned - (d.learning || 0));
  const seen = d.learned + (d.learning || 0);
  return (
    <div className="screen no-tab st s-narrow">
      {backBtn}
      <div className="s-deck">
        <span className="k">{examLabel(d.examCode)} · {d.level}</span>
        <h1>{d.title}</h1>
        <span className="vc-bar vc-bar2" aria-hidden>
          <i className="lrn" style={{ width: `${Math.min(100, pct + lpct)}%` }} />
          <Fill pct={pct} delay={0.2} />
        </span>
        <div className="s-kv">
          <div><b>{d.learned}</b><span>o'rganildi</span></div>
          <div><b>{d.due}</b><span>takrorlash</span></div>
          <div><b>{fresh}</b><span>yangi so'z</span></div>
        </div>
        <button type="button" className={`btn ${seen > 0 ? 'btn-ink' : 'btn-accent'}`} onClick={() => (haptic('tap'), nav(smartHref(d, sum.data ?? null)))}>
          {seen > 0 ? 'Davom etish' : 'Boshlash'}
        </button>
      </div>
      <button type="button" className="s-quiet" onClick={() => (haptic('select'), setSheet(true))}>Boshqa mashq turlari</button>
      {sheet && (
        <ModeSheet
          deck={d.id}
          title={d.title}
          sub={`${examLabel(d.examCode)} · ${d.level} · ${d.learned}/${d.total} o'rganildi`}
          onClose={() => setSheet(false)}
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
  if (mode === 'cards') return <VocabCards key={deckId} deckId={deckId} />;
  if (deckId === 'all') return <Navigate to="/vocab/my" replace />;
  return <DeckScreen key={deckId} deckId={deckId} />;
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
  const backTo = backTarget(`/vocab/${deckId}`);
  useBack(backTo);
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
    <Link to={typeof backTo === 'number' ? `/vocab/${deckId}` : backTo} className="back" onClick={(e) => (typeof backTo === 'number' ? (e.preventDefault(), nav(-1)) : undefined)}>
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
      Orqaga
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
