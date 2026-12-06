import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import katex from 'katex';
import { richToHtml, type ExamCode } from '@marra/shared';
import { backButton, haptic } from '../telegram';
import { ApiError, PaywallError } from '../api';
import { Sheet } from './controls';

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
export const EXAM_SHORT: Record<ExamCode, string> = { sat: 'SAT', ielts: 'IELTS', milliy: 'Milliy' };

/** Savol/izoh matni → HTML (KaTeX bilan). */
export const richHtml = (text: string) => richToHtml(text, (tex, display) => katex.renderToString(tex, { displayMode: display, throwOnError: false }));

export function Rich({ text, className }: { text: string; className?: string }) {
  return <div className={`rich ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: richHtml(text) }} />;
}

// ── Qulf oynasi (Pro) ──

export type PaywallReason = 'pro_required' | 'mock_limit' | 'plan_locked' | 'explanations' | 'ai' | 'stats' | 'tutor';
const PAYWALL: Record<PaywallReason, { title: string; text: string }> = {
  pro_required: { title: 'Bu test Pro uchun', text: "Pro bilan barcha testlar, to'liq reja, izohlar va AI baholash ochiladi." },
  mock_limit: { title: 'Bu oy uchun tekin mock tugadi', text: "Tekin rejada oyiga bitta to'liq mock. Pro bilan — cheksiz mock, izohlar va AI baholash." },
  plan_locked: { title: "Rejaning qolgan qismi — Pro'da", text: "Imtihon sanasigacha to'liq reja: har hafta mock va zaif mavzular bo'yicha mashqlar." },
  explanations: { title: "To'g'ri javob va izohlar — Pro'da", text: "Har bir savolning to'g'ri javobi va tushuntirishini ko'rib, xatolaringizdan o'rganing." },
  ai: { title: "AI baholash — Pro'da", text: "IELTS Writing va Speaking javoblaringiz band bo'yicha baholanadi, xatolar va maslahatlar bilan." },
  stats: { title: "To'liq statistika — Pro'da", text: "Mavzular bo'yicha aniqlik va zaif joylaringiz — rejani shular bo'yicha moslaymiz." },
  tutor: { title: "AI ustoz — Pro'da", text: "Xatoingiz nimada ekanini AI ustoz qadamma-qadam tushuntiradi va mashq uchun o'xshash savol beradi." },
};

const PaywallCtx = createContext<(r: PaywallReason) => void>(() => undefined);
export const usePaywall = () => useContext(PaywallCtx);

export function PaywallProvider({ children, priceLine }: { children: ReactNode; priceLine: string }) {
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const nav = useNavigate();
  const open = useCallback((r: PaywallReason) => {
    haptic('select');
    setReason(r);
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
            <button className="btn btn-primary btn-block" onClick={() => (setReason(null), nav('/pro'))}>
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
      if (e instanceof PaywallError) paywall(e.code === 'mock_limit' ? 'mock_limit' : 'pro_required');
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
