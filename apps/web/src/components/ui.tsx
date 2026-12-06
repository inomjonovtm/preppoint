import { createContext, useCallback, useContext, useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import katex from 'katex';
import { richToHtml, type ExamCode } from '@marra/shared';
import { backButton, haptic } from '../telegram';
import { ApiError, PaywallError } from '../api';
import { Sheet } from './controls';
import { Chevron } from './icons';
import './paywall.css';

export const Spinner = () => <div className="spinner" role="status" aria-label="Yuklanmoqda" />;

export function ErrorBox({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="stack8">
      <div className="alert">{error}</div>
      {retry && (
        <button className="btn btn-outline" onClick={retry}>
          Qayta urinish
        </button>
      )}
    </div>
  );
}

/** Telegram «Orqaga» tugmasi (brauzerda — sahifadagi tugma). */
export function useBack(to: string | number | null = -1) {
  const nav = useNavigate();
  useEffect(() => {
    if (to === null) return backButton(null);
    return backButton(() => (typeof to === 'number' ? nav(to) : nav(to)));
  }, [to, nav]);
}

export function BackLink({ to = -1 }: { to?: string | number }) {
  const nav = useNavigate();
  return (
    <button className="back" onClick={() => (typeof to === 'number' ? nav(to) : nav(to))}>
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
      Orqaga
    </button>
  );
}

export const examChip = (code: ExamCode) => code;

/** Bo'lim sarlavhasi: chapda nom, o'ngda ixtiyoriy havola/tugma. */
export function SecHead({ title, children, id }: { title: ReactNode; children?: ReactNode; id?: string }) {
  return (
    <div className="sec-h">
      <h2 id={id}>{title}</h2>
      {children}
    </div>
  );
}
export const EXAM_SHORT: Record<ExamCode, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy', cefr: 'CEFR' };

/** Savol/izoh matni → HTML (KaTeX bilan). */
export const richHtml = (text: string) => richToHtml(text, (tex, display) => katex.renderToString(tex, { displayMode: display, throwOnError: false }));

export function Rich({ text, className }: { text: string; className?: string }) {
  return <div className={`rich ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: richHtml(text) }} />;
}

// ── Qulf oynasi (Pro) ──

export type PaywallReason =
  | 'pro_required'
  | 'mock_limit'
  | 'practice_limit'
  | 'plan_locked'
  | 'placement_result'
  | 'direction_pro'
  | 'explanations'
  | 'ai'
  | 'stats'
  | 'tutor';
/** Qulf oynasi matni: nima yopiq va Pro aynan nimani ochadi (`points` — qisqa ro'yxat). */
const PAYWALL: Record<PaywallReason, { title: string; text: string; points?: string[] }> = {
  pro_required: {
    title: 'Bu test Pro uchun',
    text: "Pro bilan barcha mashq va mock testlar ochiladi — har biridan keyin ball, to'g'ri javoblar va izohlar bilan.",
    points: ['Barcha testlar, cheklovsiz', "To'g'ri javob va izoh har savolda", 'Imtihongacha shaxsiy reja'],
  },
  mock_limit: {
    title: 'Tekin mock tugadi',
    text: "Tekin rejada to'liq mock soni cheklangan. Pro bilan haqiqiy imtihon sharoitida xohlagancha mock yechasiz.",
    points: ["Cheksiz to'liq mock", "Ball va har bo'lim bo'yicha tahlil", 'Writing va Speaking uchun AI baholash'],
  },
  practice_limit: {
    title: 'Bugungi tekin mashqlar tugadi',
    text: "Tekin rejada kuniga bir nechta mashq, natijada faqat to'g'ri yoki noto'g'ri ko'rinadi. Ertaga yana ochiladi — yoki Pro bilan hozir davom eting.",
    points: ['Cheksiz mashq', "To'g'ri javob va tushuntirish", 'Zaif mavzular statistikasi'],
  },
  plan_locked: {
    title: "Shaxsiy reja — Pro'da",
    text: "Imtihon sanangizgacha kunma-kun reja: daraja testingiz natijasiga qarab mavzular, har hafta mock va zaif joylar bo'yicha mashq.",
    points: ['Har kuni aniq vazifalar, tanlagan vaqtingizga', 'Haftalik mock va ball dinamikasi', 'Botda kunlik eslatma'],
  },
  placement_result: {
    title: "Daraja testi natijasi — Pro'da",
    text: "Test bepul edi, javoblaringiz saqlandi. Pro bilan ballingiz, bo'limlar bo'yicha darajangiz va har savol izohi ochiladi — shu asosida shaxsiy reja tuziladi.",
    points: ["Ball va bo'limlar bo'yicha daraja", 'Xatolar izohi bilan', 'Natijaga mos shaxsiy reja'],
  },
  direction_pro: {
    title: "Yangi yo'nalish — Pro",
    text: "Tekin rejada bitta yo'nalish. Pro bilan bir nechta imtihon yoki fanga parallel tayyorlanasiz — har biriga alohida daraja testi va reja.",
    points: ['SAT, IELTS va CEFR — har biriga alohida Pro', 'Har biriga daraja testi va shaxsiy reja', 'Ikkinchi imtihonga chegirma'],
  },
  explanations: { title: "To'g'ri javob va izohlar — Pro'da", text: "Har bir savolning to'g'ri javobi va tushuntirishini ko'rib, xatolaringizdan o'rganing." },
  ai: { title: "AI baholash — Pro'da", text: "IELTS va CEFR Writing hamda Speaking javoblaringiz rasmiy mezonlar bo'yicha baholanadi, xatolar va maslahatlar bilan." },
  stats: { title: "To'liq statistika — Pro'da", text: "Mavzular bo'yicha aniqlik va zaif joylaringiz — rejani shular bo'yicha moslaymiz." },
  tutor: { title: "AI ustoz — Pro'da", text: "Xatoingiz nimada ekanini AI ustoz qadamma-qadam tushuntiradi va mashq uchun o'xshash savol beradi." },
};
const isPaywallReason = (v: string): v is PaywallReason => Object.prototype.hasOwnProperty.call(PAYWALL, v);

/** `exam` — qaysi imtihon uchun Pro kerak: «Pro olish» /pro?exam=<kod> ga olib boradi (Pro imtihon bo'yicha sotiladi). */
const PaywallCtx = createContext<(r: PaywallReason, exam?: string | null) => void>(() => undefined);
export const usePaywall = () => useContext(PaywallCtx);

export function PaywallProvider({ children, priceLine }: { children: ReactNode; priceLine: string }) {
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const [exam, setExam] = useState<string | null>(null);
  const nav = useNavigate();
  const open = useCallback((r: PaywallReason, e?: string | null) => {
    haptic('select');
    setReason(r);
    setExam(e ?? null);
  }, []);
  return (
    <PaywallCtx.Provider value={open}>
      {children}
      {reason && (
        <Sheet onClose={() => setReason(null)} label={PAYWALL[reason].title}>
            <div className="title">{PAYWALL[reason].title}</div>
            <div className="mut" style={{ fontSize: 15, lineHeight: 1.5 }}>
              {PAYWALL[reason].text}
            </div>
            {PAYWALL[reason].points && (
              <ul className="pw-points">
                {PAYWALL[reason].points!.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <button className="btn btn-primary btn-block" onClick={() => (setReason(null), nav(exam ? `/pro?exam=${encodeURIComponent(exam)}` : '/pro'))}>
              Pro olish{priceLine ? ` · ${priceLine}` : ''}
            </button>
            <button className="btn btn-outline btn-block" onClick={() => setReason(null)}>
              Keyinroq
            </button>
        </Sheet>
      )}
    </PaywallCtx.Provider>
  );
}

/** 402 xatolarini qulf oynasiga, boshqasini matnga aylantiradi. */
export function useApiErrorHandler() {
  const paywall = usePaywall();
  const [toastText, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toastText) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toastText]);
  const handle = useCallback(
    (e: unknown) => {
      if (e instanceof PaywallError) {
        // server 402 da imtihonni yuboradi (direction_pro, pro_required) — Pro sahifasi shu imtihon bilan ochiladi
        const exam = (e.details as { exam?: unknown } | undefined)?.exam;
        paywall(isPaywallReason(e.code) ? e.code : 'pro_required', typeof exam === 'string' ? exam : null);
      }
      else setToast(e instanceof ApiError || e instanceof Error ? e.message : String(e));
    },
    [paywall],
  );
  const node = toastText ? <div className="toast">{toastText}</div> : null;
  return { handle, toast: node, show: setToast };
}

export const fmtUzs = (n: number) => `${n.toLocaleString('ru-RU').replace(/ /g, ' ')} so'm`;
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WEEK = ['', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
/** «2027-01-23» → «23-yanvar». */
export const fmtDayStr = (d: string) => `${Number(d.slice(8, 10))}-${MONTHS[Number(d.slice(5, 7)) - 1]}`;
export const weekdayShort = (iso: number) => WEEK[iso];
export const MONTH_NAMES = MONTHS;

// ── Sodda ro'yxat va bo'limlar (docs/mockups/simple-v3.html) ──

/** Ro'yxat qatori: sarlavha, izoh, o'ngda pill yoki o'q. `to` — havola, aks holda tugma. */
export function ListRow({ to, onClick, title, sub, end, done, disabled, label }: { to?: string; onClick?: () => void; title: ReactNode; sub?: ReactNode; end?: ReactNode; done?: boolean; disabled?: boolean; label?: string }) {
  const body = (
    <>
      <span className="s-rt">
        <b>{title}</b>
        {sub ? <span>{sub}</span> : null}
      </span>
      {end === undefined ? <span className="s-chev" aria-hidden><Chevron /></span> : end}
    </>
  );
  const cls = `s-row${done ? ' done' : ''}`;
  if (to)
    return (
      <Link to={to} className={cls} aria-label={label} onClick={() => haptic('tap')}>
        {body}
      </Link>
    );
  return (
    <button type="button" className={cls} onClick={onClick} disabled={disabled} aria-label={label}>
      {body}
    </button>
  );
}

/** Segment tugmalari (2–3 ta bo'lim): tanlangan — oq «tugma» suriladi; ← → bilan almashadi. */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const i = Math.max(0, options.findIndex((o) => o.key === value));
  const n = options.length;
  const onKey = (e: RKeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (i + d + n) % n;
    onChange(options[k].key);
    refs.current[k]?.focus();
  };
  return (
    <div className="s-seg" role="tablist" aria-label={label} onKeyDown={onKey}>
      <span className="s-knob" style={{ width: `calc((100% - 8px) / ${n})`, transform: `translateX(${i * 100}%)` }} aria-hidden />
      {options.map((o, k) => (
        <button
          key={o.key}
          ref={(el) => (refs.current[k] = el)}
          type="button"
          role="tab"
          aria-selected={k === i}
          tabIndex={k === i ? 0 : -1}
          onClick={() => (haptic('select'), onChange(o.key))}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Mashq darajasi nomi: 1 oson, 2 o'rta, 3 qiyin (CEFR — B1 / B2 / C1). */
export const levelName = (l: 1 | 2 | 3, exam?: ExamCode) => (exam === 'cefr' ? (['B1', 'B2', 'C1'] as const)[l - 1] : (['Oson', "O'rta", 'Qiyin'] as const)[l - 1]);
