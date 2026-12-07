/**
 * O'rganish vositalari: xatolar daftari xulosasi (umumiy kesh), «Nega xato qildim?» (AI ustoz)
 * va «Savolda xato bor» (shikoyat) oynalari. Natija ro'yxati va takrorlash sessiyasida ishlatiladi.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { addDaysStr, meHasAnyPro, tashkentToday, type ReportReason, type ReviewSummary, type TutorRes } from '@marra/shared';
import { ApiError, PaywallError, api } from '../api';
import { useSession } from '../session';
import { haptic } from '../telegram';
import { Rich, fmtDayStr, useApiErrorHandler, usePaywall } from './ui';
import { Sheet } from './controls';
import './learn.css';

// ── Xatolar daftari xulosasi: bir marta yuklanadi, bir nechta joyda (menyu, Bosh sahifa, Testlar) ──

let cache: { at: number; data: ReviewSummary | null } | null = null;
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();
const TTL = 30_000;

function loadSummary(): Promise<void> {
  if (inflight) return inflight;
  inflight = api<ReviewSummary>('/review/summary')
    .then((d) => {
      cache = { at: Date.now(), data: d && typeof d.due === 'number' ? d : null };
    })
    .catch(() => {
      // server hali tayyor bo'lmasa — jim; kartalar ko'rinmaydi
      cache = { at: Date.now(), data: null };
    })
    .finally(() => {
      inflight = null;
      subs.forEach((f) => f());
    });
  return inflight;
}

export function useReviewSummary(): ReviewSummary | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((x) => x + 1);
    subs.add(f);
    if (!cache || Date.now() - cache.at > TTL) void loadSummary();
    return () => {
      subs.delete(f);
    };
  }, []);
  return cache?.data ?? null;
}

/** Javobdan keyin xulosani yangilash (menyu va Bosh sahifa sanog'i). */
export function refreshReviewSummary(): void {
  cache = null;
  void loadSummary();
}

/** Taxminiy vaqt: bir savolga ~1.3 daqiqa. */
export const reviewMinutes = (n: number) => Math.max(1, Math.round(n * 1.3));

/** ISO vaqt → «bugun», «ertaga», «9-dekabr» (Toshkent sanasi bo'yicha). */
export function whenLabel(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const d = tashkentToday(new Date(t));
  const today = tashkentToday();
  if (d <= today) return 'bugun';
  if (d === addDaysStr(today, 1)) return 'ertaga';
  return fmtDayStr(d);
}

/** Bildirishnoma: oynalar yopilgandan keyin ham ko'rinsin (body'ga). */
export function Portal({ children }: { children: ReactNode }) {
  return children ? createPortal(children, document.body) : null;
}

// ── Savol shikoyati ──

const REASONS: { v: ReportReason; label: string; hint: string }[] = [
  { v: 'wrong_answer', label: "Javob noto'g'ri", hint: "Belgilangan to'g'ri javob xato" },
  { v: 'typo', label: 'Matnda xato', hint: "Imlo, raqam yoki formula noto'g'ri" },
  { v: 'unclear', label: 'Tushunarsiz', hint: "Savol yoki variantlar noaniq" },
  { v: 'other', label: 'Boshqa', hint: 'Izohda yozing' },
];

function ReportSheet({ questionId, onClose, onSent }: { questionId: string; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    if (!reason || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const t = text.trim();
      await api(`/questions/${questionId}/report`, { body: t ? { reason, text: t.slice(0, 1000) } : { reason } });
      haptic('success');
      onSent();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Yuborib bo'lmadi");
      setBusy(false);
    }
  };
  return (
    <Sheet onClose={onClose} label="Savolda xato bor">
      <div className="title">Savolda xato bormi?</div>
      <div className="mut sh-text">Nima noto'g'ri ekanini tanlang — tekshirib, tuzatamiz.</div>
      <div className="rp-list" role="radiogroup" aria-label="Sabab">
        {REASONS.map((r) => (
          <button key={r.v} type="button" role="radio" aria-checked={reason === r.v} className={`rp-opt${reason === r.v ? ' on' : ''}`} onClick={() => (haptic('select'), setReason(r.v))}>
            <span className="rp-dot" aria-hidden />
            <span className="grow">
              <b>{r.label}</b>
              <small>{r.hint}</small>
            </span>
          </button>
        ))}
      </div>
      <label className="rp-field">
        <span>Izoh {reason === 'other' ? '' : '(ixtiyoriy)'}</span>
        <textarea className="rp-ta" value={text} maxLength={1000} rows={3} placeholder="Masalan: to'g'ri javob C bo'lishi kerak, chunki…" onChange={(e) => setText(e.target.value)} />
      </label>
      {err && <div className="alert">{err}</div>}
      <button type="button" className="btn btn-ink btn-block" disabled={!reason || busy} onClick={send}>{busy ? 'Yuborilmoqda…' : 'Yuborish'}</button>
      <button type="button" className="btn btn-outline btn-block" onClick={onClose}>Bekor qilish</button>
    </Sheet>
  );
}

/** «Savolda xato bor» — kichik matn tugmasi + oyna + «Rahmat» bildirishnomasi. */
export function ReportButton({ questionId, className }: { questionId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const { toast, show } = useApiErrorHandler();
  return (
    <>
      <button type="button" className={`txt-btn${className ? ` ${className}` : ''}`} onClick={() => (haptic('tap'), setOpen(true))}>
        Savolda xato bor
      </button>
      {open && <ReportSheet questionId={questionId} onClose={() => setOpen(false)} onSent={() => (setOpen(false), show('Rahmat, tekshiramiz'))} />}
      <Portal>{toast}</Portal>
    </>
  );
}

// ── AI ustoz ──

const LETTERS = 'abcdefghij';

function Similar({ s }: { s: NonNullable<TutorRes['similar']> }) {
  const [pick, setPick] = useState<number | null>(null);
  const c = String(s.correct ?? '').trim().toLowerCase();
  const isRight = (i: number) => c === LETTERS[i] || c === String(i + 1) || c === String(s.options[i] ?? '').trim().toLowerCase();
  const done = pick !== null;
  return (
    <div className="tu-sim">
      <div className="tu-simh">
        <span className="tu-tag">Mashq</span>
        <b>O'xshash savol</b>
      </div>
      <Rich className="tu-simq" text={s.prompt} />
      <div className="stack8" role="radiogroup" aria-label="O'xshash savol variantlari">
        {s.options.map((o, i) => {
          const ok = done && isRight(i);
          const no = done && pick === i && !isRight(i);
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={pick === i}
              disabled={done}
              className={`tu-opt${ok ? ' ok' : ''}${no ? ' no' : ''}${done && !ok && !no ? ' dim' : ''}`}
              onClick={() => {
                setPick(i);
                haptic(isRight(i) ? 'success' : 'error');
              }}
            >
              <span className="l" aria-hidden>{LETTERS[i].toUpperCase()}</span>
              <Rich className="grow" text={o} />
              {ok && <span className="rs-tag">to'g'ri</span>}
              {no && <span className="rs-tag">siz</span>}
            </button>
          );
        })}
      </div>
      {done && (
        <div className={`tu-verdict ${isRight(pick) ? 'ok' : 'no'}`} aria-live="polite">
          <b>{isRight(pick) ? "To'g'ri — mavzuni tushundingiz" : "Bu safar noto'g'ri"}</b>
          {s.explanation && <Rich text={s.explanation} />}
        </div>
      )}
    </div>
  );
}

type TutorState = { s: 'loading' } | { s: 'done'; r: TutorRes } | { s: 'off' } | { s: 'error'; msg: string };

function TutorSheet({ req, onClose, title = 'Nega xato qildim?' }: { req: { questionId: string; attemptId?: string; cardId?: string; answer?: unknown }; onClose: () => void; title?: string }) {
  const paywall = usePaywall();
  const [st, setSt] = useState<TutorState>({ s: 'loading' });
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    setSt({ s: 'loading' });
    api<TutorRes>('/tutor', { body: req })
      .then((r) => live && setSt({ s: 'done', r }))
      .catch((e: unknown) => {
        if (!live) return;
        if (e instanceof PaywallError) {
          onClose();
          paywall('tutor');
        } else if (e instanceof ApiError && (e.status === 503 || e.code === 'ai_unavailable')) setSt({ s: 'off' });
        else setSt({ s: 'error', msg: e instanceof Error ? e.message : "Aloqa xatosi" });
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);
  return (
    <Sheet onClose={onClose} label={title} wide>
      <div className="tu-head">
        <span className="tu-tag ink">AI ustoz</span>
        <div className="title">{title}</div>
      </div>
      {st.s === 'loading' && (
        <div className="tu-load" role="status">
          <div className="tu-loadl"><span className="spinner sm" />Javobingizni tahlil qilyapman…</div>
          <i className="sk" style={{ width: '92%' }} />
          <i className="sk" style={{ width: '78%' }} />
          <i className="sk" style={{ width: '85%' }} />
          <i className="sk" style={{ width: '40%' }} />
        </div>
      )}
      {st.s === 'off' && (
        <div className="tu-calm">
          <b>AI ustoz hozircha ishlamayapti</b>
          <p>Tez orada yoqiladi. Hozircha savol ostidagi izohni o'qib chiqing yoki keyinroq qayta urinib ko'ring.</p>
        </div>
      )}
      {st.s === 'error' && (
        <div className="stack8">
          <div className="alert">{st.msg}</div>
          <button type="button" className="btn btn-outline btn-block" onClick={() => setRound((x) => x + 1)}>Qayta urinish</button>
        </div>
      )}
      {st.s === 'done' && (
        <>
          <Rich className="tu-text" text={st.r.explanation} />
          {st.r.similar && st.r.similar.options?.length > 0 && <Similar s={st.r.similar} />}
        </>
      )}
      <button type="button" className="btn btn-outline btn-block" onClick={onClose}>Yopish</button>
    </Sheet>
  );
}

/**
 * «Nega xato qildim?» — Pro bo'lmasa qulf oynasi, aks holda AI ustoz oynasi. `label` — tugma va oyna sarlavhasi
 * (bo'sh javob: «Qanday yechiladi?», to'g'ri javob: «Nega to'g'ri?»); `link` — kichik matn tugmasi (to'g'ri javoblar uchun).
 */
export function TutorButton({ questionId, attemptId, cardId, answer, className, label = 'Nega xato qildim?', link = false }: { questionId: string; attemptId?: string; cardId?: string; answer?: unknown; className?: string; label?: string; link?: boolean }) {
  const { me } = useSession();
  const paywall = usePaywall();
  const [open, setOpen] = useState(false);
  const req = { questionId, ...(attemptId ? { attemptId } : {}), ...(cardId ? { cardId } : {}), ...(answer !== undefined ? { answer } : {}) };
  return (
    <>
      <button
        type="button"
        className={`${link ? 'txt-btn' : 'tutor-btn'}${className ? ` ${className}` : ''}`}
        onClick={() => {
          haptic('tap');
          // imtihon bu yerda noma'lum: server savol imtihoni bo'yicha tekshiradi (402 → Pro sahifasi shu imtihon bilan)
          if (!meHasAnyPro(me)) paywall('tutor');
          else setOpen(true);
        }}
      >
        {!link && <span className="tu-spark" aria-hidden />}
        {label}
        {!link && !meHasAnyPro(me) && <span className="pill ink">Pro</span>}
      </button>
      {open && <TutorSheet req={req} title={label} onClose={() => setOpen(false)} />}
    </>
  );
}
