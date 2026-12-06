/**
 * Lug'at bo'limi uchun umumiy qismlar: mashq turlari, tanlash oynasi, ovoz (speechSynthesis), kunlik maqsad halqasi,
 * quti o'lchagichi, klaviatura ilgagi.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ExamCode, VocabPracticeKind, VocabPracticeMode, VocabWordFilter } from '@marra/shared';
import { haptic } from '../../telegram';
import { Sheet } from '../../components/controls';
import { IcCards, IcPencil } from '../../components/icons';
import './vocab.css';

/** Imtihon qisqa nomi (CEFR bilan). */
export const EXAM_LABEL: Record<string, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy', cefr: 'CEFR' };
export const examLabel = (e: ExamCode | string) => EXAM_LABEL[e] ?? String(e).toUpperCase();

/** «O'rganilgan» chegarasi (serverdagi VOCAB_LEARNED_BOX bilan bir xil). */
export const LEARNED_BOX = 3;

export const backTarget = (fallback: string): string | number => (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : fallback);

// ── Mashq turlari ──

const Ico = ({ children }: { children: ReactNode }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
    {children}
  </svg>
);
const IcMatch = () => <Ico><path d="M4 6h3M4 12h3M4 18h3M17 6h3M17 12h3M17 18h3M7 6l10 6M7 12l10 6M7 18l10-12" /></Ico>;
const IcRight = () => <Ico><path d="M4 12h15M14 6l6 6-6 6" /></Ico>;
const IcLeft = () => <Ico><path d="M20 12H5M10 6l-6 6 6 6" /></Ico>;
const IcGap = () => <Ico><path d="M3 15h4M17 15h4" /><rect x="9" y="11" width="6" height="6" rx="1.5" /></Ico>;
const IcMix = () => <Ico><path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3" /></Ico>;

export type ModeKey = VocabPracticeMode | 'cards';
export const MODES: { key: ModeKey; title: string; sub: string; icon: ReactNode }[] = [
  { key: 'cards', title: 'Kartochkalar', sub: "Ko'ring, aylantiring, bilganingizni belgilang", icon: <IcCards /> },
  { key: 'match', title: 'Juftlash', sub: "So'zlarni ma'nosi bilan tez juftlang", icon: <IcMatch /> },
  { key: 'en_uz', title: 'Tarjimasini top', sub: "Inglizcha so'z — to'g'ri o'zbekcha ma'no", icon: <IcRight /> },
  { key: 'uz_en', title: 'Inglizchasini top', sub: "O'zbekcha ma'no — inglizcha so'z", icon: <IcLeft /> },
  { key: 'spell', title: "Yozib ko'r", sub: "Ma'nosiga qarab so'zni harfma-harf yozing", icon: <IcPencil /> },
  { key: 'gap', title: "Gapni to'ldir", sub: "Gapdagi bo'sh joyga mos so'zni tanlang", icon: <IcGap /> },
  { key: 'mixed', title: 'Aralash', sub: 'Hamma turdan bir sessiyada', icon: <IcMix /> },
];
export const KIND_TITLE: Record<VocabPracticeKind | 'mixed', string> = {
  match: 'Juftlash',
  en_uz: 'Tarjimasini top',
  uz_en: 'Inglizchasini top',
  spell: "Yozib ko'r",
  gap: "Gapni to'ldir",
  mixed: 'Aralash',
};
export const isPracticeMode = (m: string | null): m is VocabPracticeMode => !!m && ['match', 'en_uz', 'uz_en', 'spell', 'gap', 'mixed'].indexOf(m) >= 0;

export interface PracticeScope {
  filter?: VocabWordFilter;
  q?: string;
  ids?: string[];
}

export function practiceHref(deck: string, mode: ModeKey, scope: PracticeScope = {}): string {
  if (mode === 'cards') return `/vocab/${deck}?mode=cards`;
  const p = new URLSearchParams({ mode });
  if (scope.filter && scope.filter !== 'all') p.set('filter', scope.filter);
  if (scope.q && scope.q.trim()) p.set('q', scope.q.trim());
  if (scope.ids && scope.ids.length) p.set('ids', scope.ids.join(','));
  return `/vocab/${deck}?${p.toString()}`;
}

/** Mashq turini tanlash oynasi. `cards` — faqat bitta to'plam uchun (kartochkalar to'plam bo'yicha). */
export function ModeSheet({ deck, title, sub, scope, onClose, cards = deck !== 'all' }: { deck: string; title: string; sub?: ReactNode; scope?: PracticeScope; onClose: () => void; cards?: boolean }) {
  const nav = useNavigate();
  const list = MODES.filter((m) => cards || m.key !== 'cards');
  return (
    <Sheet onClose={onClose} label={title} className="vm-sheet">
      <div className="vm-head">
        <div className="title">{title}</div>
        {sub && <div className="small mut">{sub}</div>}
      </div>
      <div className="vm-list">
        {list.map((m, i) => (
          <button
            key={m.key}
            type="button"
            className={`vm-mode${m.key === 'mixed' ? ' hot' : ''}`}
            onClick={() => {
              haptic('tap');
              onClose();
              nav(practiceHref(deck, m.key, scope));
            }}
          >
            <span className="vm-ic">{m.icon}</span>
            <span className="vm-tx">
              <b>{m.title}</b>
              <span>{m.sub}</span>
            </span>
            <kbd className="vm-k" aria-hidden>{i + 1}</kbd>
          </button>
        ))}
      </div>
      <ModeKeys count={list.length} onPick={(i) => (haptic('tap'), onClose(), nav(practiceHref(deck, list[i].key, scope)))} />
    </Sheet>
  );
}

function ModeKeys({ count, onPick }: { count: number; onPick: (i: number) => void }) {
  useKeys((e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= count) {
      e.preventDefault();
      onPick(n - 1);
    }
  }, true);
  return null;
}

// ── Klaviatura ──

/** Oynaga keydown tinglovchisi (eng so'nggi handler ishlatiladi). `inSheet` — ochiq oyna ustida ham ishlaydi. */
export function useKeys(handler: (e: KeyboardEvent) => void, inSheet = false): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (!inSheet && document.querySelector('.sh-panel')) return;
      ref.current(e);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [inSheet]);
}

/** Matn kiritish maydonida turibmizmi (raqam tugmalari harf sifatida yozilishi kerak). */
export const typingIn = (e: KeyboardEvent): boolean => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
};

// ── Ovoz ──

let voiceCache: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  const ss = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!ss || typeof window.SpeechSynthesisUtterance === 'undefined') return null;
  let vs: SpeechSynthesisVoice[] = [];
  try {
    vs = ss.getVoices() || [];
  } catch {
    vs = [];
  }
  const en = vs.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
  return en.filter((v) => /^en[-_]gb$/i.test(v.lang)).sort((a, b) => Number(b.localService) - Number(a.localService))[0] ?? en.filter((v) => /^en[-_]gb/i.test(v.lang))[0] ?? en[0] ?? null;
}

/**
 * Brauzer ovozi (en-GB bo'lsa — shu). Telegram WebView'larda ko'pincha yo'q — unda `ok` false va tugma ko'rinmaydi.
 */
export function useSpeech(): { ok: boolean; say: (text: string) => void } {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(() => (voiceCache === undefined ? null : voiceCache));
  useEffect(() => {
    const ss = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!ss) return;
    const upd = () => {
      voiceCache = pickVoice();
      setVoice(voiceCache);
    };
    upd();
    try {
      ss.addEventListener('voiceschanged', upd);
    } catch {
      /* eski brauzer */
    }
    return () => {
      try {
        ss.removeEventListener('voiceschanged', upd);
      } catch {
        /* noop */
      }
    };
  }, []);
  const say = useCallback(
    (text: string) => {
      const ss = window.speechSynthesis;
      if (!ss || !voice || !text) return;
      try {
        ss.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = 0.9;
        ss.speak(u);
      } catch {
        /* noop */
      }
    },
    [voice],
  );
  return { ok: !!voice, say };
}

export function ListenButton({ text, speech, className, label = 'Tinglash' }: { text: string; speech: { ok: boolean; say: (t: string) => void }; className?: string; label?: string }) {
  if (!speech.ok || !text) return null;
  return (
    <button
      type="button"
      className={`vp-listen${className ? ` ${className}` : ''}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        haptic('tap');
        speech.say(text);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9v6h4l5 4V5L8 9z" />
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
      </svg>
    </button>
  );
}

/** «say» maydoni: base64(teskari satr). */
export function decodeSay(s: string | undefined): string {
  if (!s) return '';
  try {
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes).split('').reverse().join('');
  } catch {
    return '';
  }
}

export const ipaText = (ipa: string) => (!ipa ? '' : ipa.charAt(0) === '/' || ipa.charAt(0) === '[' ? ipa : `/${ipa}/`);

// ── Kunlik maqsad halqasi ──

export function GoalRing({ value, goal, size = 76 }: { value: number; goal: number; size?: number }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <span className={`vg-ring${pct >= 1 ? ' done' : ''}`} style={{ width: size, height: size }} role="img" aria-label={`Bugun ${value} / ${goal} so'z`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} className="vg-track" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={10}
          strokeLinecap="round"
          className="vg-fill"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <b className="tnum">{Math.min(value, 999)}</b>
    </span>
  );
}

// ── Quti o'lchagichi (0..5) ──

export function BoxMeter({ box }: { box: number }) {
  return (
    <span className={`vb-meter${box >= LEARNED_BOX ? ' ok' : ''}`} role="img" aria-label={`${box}/5-quti`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= box ? 'on' : ''} />
      ))}
    </span>
  );
}

export const boxLabel = (box: number) => (box >= LEARNED_BOX ? "O'rganilgan" : box === 0 ? 'Yangi boshlangan' : "O'rganilmoqda");

/** Misolda so'zni qalin ko'rsatish (shakli o'zgargan bo'lsa ham boshlanishi bo'yicha). */
export function Example({ text, word, className = 'fc-ex' }: { text: string; word: string; className?: string }) {
  if (!text) return null;
  const low = text.toLowerCase();
  const w = word.toLowerCase();
  let k = low.indexOf(w);
  let len = w.length;
  if (k < 0 && w.length > 4) {
    k = low.indexOf(w.slice(0, -1));
    len = w.length - 1;
  }
  if (!word || k < 0) return <p className={className}>{text}</p>;
  // so'z oxirigacha (qo'shimchasi bilan)
  let end = k + len;
  while (end < text.length && /[A-Za-z]/.test(text.charAt(end))) end++;
  return (
    <p className={className}>
      {text.slice(0, k)}
      <b>{text.slice(k, end)}</b>
      {text.slice(end)}
    </p>
  );
}
