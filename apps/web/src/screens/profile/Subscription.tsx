import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { MyPaymentsRes, MyProRow, MyReceipt, PayProvider, ProSource } from '@marra/shared';
import { api } from '../../api';
import { useSession } from '../../session';
import { haptic } from '../../telegram';
import { MONTH_NAMES, SecHead, fmtUzs } from '../../components/ui';
import { Sheet } from '../../components/controls';
import { Chevron, IcCopy } from '../../components/icons';
import { useLoad } from '../../hooks';
import './subscription.css';

/**
 * Profil → «Obuna»: faol Pro'lar (imtihon bo'yicha yoki «Barcha imtihonlar») va to'lovlar tarixi (cheklar).
 * Ma'lumot: GET /me/payments (faqat o'z to'lovlari; tranzaksiya raqami niqoblangan).
 */

const PROVIDER: Record<PayProvider, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
const SOURCE: Record<ProSource, string> = {
  payme: 'Payme',
  click: 'Click',
  uzum: 'Uzum',
  stars: 'Telegram Stars',
  bonus: 'Bonus',
  center: "O'quv markaz",
  admin: "PrepPoint sovg'asi",
  referral: 'Taklif bonusi',
  promo: 'Promokod',
  welcome: "Sovg'a Pro",
};
const PLAN: Record<string, string> = { monthly: '1 oy', yearly: '1 yil' };

/** ISO → Toshkent vaqti (UTC+5). */
const tashkent = (iso: string) => new Date(new Date(iso).getTime() + 5 * 3600_000);
const fmtDate = (iso: string) => {
  const d = tashkent(iso);
  return `${d.getUTCDate()}-${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const fmtDateTime = (iso: string) => {
  const d = tashkent(iso);
  return `${fmtDate(iso)}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
// ilovada emoji ishlatilmaydi (styles.css) — Stars matn bilan
const fmtAmount = (r: MyReceipt) => (r.currency === 'XTR' ? `${r.amount.toLocaleString('ru-RU')} Stars` : fmtUzs(r.amount));
const examKey = (exam: string | null) => exam ?? 'all';
/** Ro'yxatda qisqa nom (CEFR Multilevel → CEFR). */
const SHORT: Record<string, string> = { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR' };
const shortTitle = (r: { exam: string | null; examTitle: string }) => (r.exam ? SHORT[r.exam] ?? r.examTitle : r.examTitle);

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* pastdagi usul */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function ActiveRow({ p }: { p: MyProRow }) {
  return (
    <div className="sub-row">
      <span className={`sub-dot ${examKey(p.exam)}`} aria-hidden />
      <span className="sub-main">
        <b>{p.examTitle}</b>
        <small>
          {fmtDate(p.until)} gacha · {SOURCE[p.source] ?? p.source}
        </small>
      </span>
      <span className="sub-left">
        <b>{p.daysLeft}</b>
        <small>kun qoldi</small>
      </span>
    </div>
  );
}

function ReceiptSheet({ r, onClose }: { r: MyReceipt; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    haptic('tap');
    if (await copyText(r.number)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };
  const rows: [string, string][] = [
    ['Mahsulot', 'PrepPoint Pro'],
    ['Imtihon', r.examTitle],
    ['Muddat', PLAN[r.plan] ?? r.plan],
    ...(r.periodFrom && r.periodTo ? ([['Davr', `${fmtDate(r.periodFrom)} → ${fmtDate(r.periodTo)}`]] as [string, string][]) : []),
    ['Sana', fmtDateTime(r.createdAt)],
    ["To'lov usuli", PROVIDER[r.provider] ?? r.provider],
    ...(r.discountPct > 0 ? ([['Chegirma', `−${r.discountPct}% · ikkinchi imtihon`]] as [string, string][]) : []),
    ...(r.txMasked ? ([['Tranzaksiya', r.txMasked]] as [string, string][]) : []),
    ...(r.refundedAt ? ([['Qaytarilgan', fmtDateTime(r.refundedAt)]] as [string, string][]) : []),
  ];
  return (
    <Sheet onClose={onClose} label="Chek">
      <div className="rc">
        <div className="rc-head">
          <span className="small mut">Chek</span>
          <span className={`rc-st${r.status === 'refunded' ? ' back' : ''}`}>{r.status === 'paid' ? "To'langan" : 'Qaytarilgan'}</span>
        </div>
        <div className="rc-sum">{fmtAmount(r)}</div>
        <dl className="rc-list">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="rc-num" onClick={copy} aria-label={`Chek raqamini nusxa olish: ${r.number}`}>
          <span>
            <small>Chek raqami</small>
            <b>№ {r.number}</b>
          </span>
          <span className="rc-copy">
            <IcCopy size={16} />
            {copied ? 'Nusxa olindi' : 'Nusxa olish'}
          </span>
        </button>
      </div>
      <button type="button" className="btn btn-outline btn-block" onClick={onClose}>
        Yopish
      </button>
    </Sheet>
  );
}

/** `empty` — to'lov ham, faol Pro ham bo'lmasa ko'rsatiladigan matn (alohida sahifada bo'sh qolmasin). */
export function ProSubscription({ empty = null }: { empty?: ReactNode } = {}) {
  const { me } = useSession();
  const s = useLoad(() => api<MyPaymentsRes>('/me/payments').catch(() => null), [me.isPro, me.proExams.length]);
  const [more, setMore] = useState<MyReceipt[]>([]);
  const [cursor, setCursor] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<MyReceipt | null>(null);
  const d = s.data;
  if (s.loading && !d) return null;
  if (!d || (!d.active.length && !d.items.length)) return <>{empty}</>;
  const next = cursor === undefined ? d.nextCursor : cursor;
  const items = [...d.items, ...more];

  const loadMore = async () => {
    if (!next || busy) return;
    setBusy(true);
    try {
      const r = await api<MyPaymentsRes>(`/me/payments?cursor=${encodeURIComponent(next)}`);
      setMore((m) => [...m, ...r.items]);
      setCursor(r.nextCursor);
    } catch {
      /* tarmoq — tugma qoladi */
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sub" aria-labelledby="sub-h">
      <SecHead title="Obuna" id="sub-h">
        <Link to="/pro" className="lnk" onClick={() => haptic('tap')}>
          {d.active.length ? 'Boshqarish' : 'Pro olish'}
        </Link>
      </SecHead>
      <div className="group">
        {d.active.length ? (
          d.active.map((p) => <ActiveRow key={examKey(p.exam)} p={p} />)
        ) : (
          <div className="sub-row">
            <span className="sub-dot off" aria-hidden />
            <span className="sub-main">
              <b>Faol Pro yo'q</b>
              <small>Muddat tugagan — cheklar quyida saqlanadi</small>
            </span>
          </div>
        )}
      </div>
      {items.length > 0 && (
        <div className="group">
          <div className="group-h">To'lovlar tarixi</div>
          {items.map((r) => (
            <button key={r.id} type="button" className="rowi sub-rc" onClick={() => (haptic('tap'), setOpen(r))} aria-label={`Chek № ${r.number}, ${fmtAmount(r)}`}>
              <span className={`sub-dot ${examKey(r.exam)}`} aria-hidden />
              <span>
                <span className="tt">
                  {shortTitle(r)} · {PLAN[r.plan] ?? r.plan}
                  {r.discountPct > 0 && <em className="sub-off">−{r.discountPct}%</em>}
                </span>
                <span className="ss">
                  {fmtDateTime(r.createdAt)} · {PROVIDER[r.provider] ?? r.provider} · № {r.number}
                </span>
              </span>
              <span className="val">
                <span className="sub-amt">
                  <b className={r.status === 'refunded' ? 'struck' : ''}>{fmtAmount(r)}</b>
                  <small className={r.status === 'refunded' ? 'back' : ''}>{r.status === 'paid' ? "To'langan" : 'Qaytarilgan'}</small>
                </span>
                <Chevron />
              </span>
            </button>
          ))}
          {next && (
            <button type="button" className="rowi sub-more" onClick={loadMore} disabled={busy}>
              <span />
              <span className="tt">{busy ? 'Yuklanmoqda…' : "Yana ko'rsatish"}</span>
              <span />
            </button>
          )}
        </div>
      )}
      {open && <ReceiptSheet r={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
