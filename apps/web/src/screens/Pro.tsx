import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PRO_EXAMS, PRO_EXAM_TITLE, discountedPrice, isProExam, type CheckoutRes, type CreateInvoiceRes, type ExamProStatus, type OrderStatusRes, type PayProvider, type PlanId, type PremiumPlansRes, type ProExam } from '@marra/shared';
import './pro.css';
import { api } from '../api';
import { useSession } from '../session';
import { haptic, inTelegram, openInvoice, openLink } from '../telegram';
import { BackLink, ErrorBox, SecHead, Spinner, fmtDayStr, fmtUzs, useApiErrorHandler, useBack } from '../components/ui';
import { useLoad } from '../hooks';
import { readyToAdd } from '../components/examRows';

const PROVIDER: Record<PayProvider, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
const FEATURES: Record<string, string> = {
  diagnostic: 'Daraja testi',
  plan_week: 'Rejaning birinchi haftasi',
  mock_month: "Oyiga 1 ta to'liq mock",
  plan_full: "Imtihon sanasigacha to'liq reja",
  mock_unlimited: 'Cheksiz mock testlar',
  explanations: "Har bir javobga to'g'ri javob va izoh",
  ai_review: 'IELTS Writing / Speaking — AI bahosi',
  stats_full: "Mavzular bo'yicha to'liq statistika",
};
const EXAM_SHORT_PRO: Record<ProExam, string> = { sat: 'SAT', ielts: 'IELTS', cefr: 'CEFR' };
const PENDING = 'marra.pendingOrder';
const readPending = () => {
  try {
    return localStorage.getItem(PENDING);
  } catch {
    return null;
  }
};
const writePending = (id: string | null) => {
  try {
    if (id) localStorage.setItem(PENDING, id);
    else localStorage.removeItem(PENDING);
  } catch {
    /* noop */
  }
};

export function Pro() {
  useBack(-1);
  const { me, refresh, exam: curExam } = useSession();
  const nav = useNavigate();
  const fromAdd = (useLocation().state as { fromAdd?: string } | null)?.fromAdd ?? null;
  const { handle, toast, show } = useApiErrorHandler();
  // Pro imtihon bo'yicha sotiladi: ?exam= (402 dan kelganda) yoki joriy maqsad imtihoni
  const [params] = useSearchParams();
  const [exam, setExam] = useState<ProExam>(() => {
    const q = params.get('exam');
    if (isProExam(q)) return q;
    return isProExam(curExam) ? curExam : 'sat';
  });
  // Telegram Stars faqat Telegram ichida ishlaydi — brauzerda usullar ro'yxatidan olinadi
  const s = useLoad(() => api<PremiumPlansRes>('/premium/plans').then((r) => (inTelegram() ? r : { ...r, providers: r.providers.filter((p) => p !== 'stars') })), []);
  const [plan, setPlan] = useState<PlanId>('yearly');
  const [provider, setProvider] = useState<PayProvider | null>(null);
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<string | null>(readPending());
  const [, setPaid] = useState(false);

  useEffect(() => {
    if (s.data && !provider) setProvider(s.data.providers.find((p) => p !== 'stars') ?? s.data.providers[0] ?? null);
  }, [s.data, provider]);

  const success = useCallback(async () => {
    writePending(null);
    setOrder(null);
    setPaid(true);
    haptic('success');
    await refresh();
    s.reload();
  }, [refresh, s]);

  // To'lov sahifasidan qaytganda buyurtma holati tekshiriladi (webhook bir necha soniyada keladi)
  useEffect(() => {
    if (!order) return;
    let stop = false;
    const started = Date.now();
    const tick = async () => {
      if (stop) return;
      try {
        const r = await api<OrderStatusRes>(`/premium/orders/${order}`);
        if (r.status === 'paid') return void success();
        if (r.status !== 'pending') {
          writePending(null);
          setOrder(null);
          return;
        }
      } catch {
        /* tarmoq — keyingi urinish */
      }
      if (Date.now() - started < 15 * 60_000) setTimeout(tick, 3000);
    };
    void tick();
    return () => {
      stop = true;
    };
  }, [order, success]);

  const pay = async () => {
    if (!s.data || !provider) return;
    setBusy(true);
    haptic('tap');
    try {
      if (provider === 'stars') {
        const r = await api<CreateInvoiceRes>('/premium/invoice', { body: { plan, tier: 'pro', exam } });
        const st = await openInvoice(r.invoiceLink);
        if (st === 'paid') {
          show("To'lov qabul qilindi — Pro bir necha soniyada faollashadi");
          setTimeout(() => void success(), 2500);
        }
      } else {
        const r = await api<CheckoutRes>('/premium/checkout', { body: { plan, provider, tier: 'pro', exam } });
        writePending(r.orderId);
        setOrder(r.orderId);
        openLink(r.payUrl);
      }
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };

  const toggleRenew = async (st: ExamProStatus) => {
    const on = !!st.stars?.autoRenew;
    try {
      await api(on ? '/premium/cancel' : '/premium/resume', { body: { exam: st.exam } });
      s.reload();
      show(on ? "Avtomatik uzaytirish o'chirildi" : 'Avtomatik uzaytirish yoqildi');
    } catch (e) {
      handle(e);
    }
  };

  /** Eski umumiy (barcha imtihonlar) Stars oylik obunasi. */
  const toggleRenewAll = async () => {
    const on = !!s.data?.subscription.autoRenew;
    try {
      await api(on ? '/premium/cancel' : '/premium/resume', { body: {} });
      s.reload();
      show(on ? "Avtomatik uzaytirish o'chirildi" : 'Avtomatik uzaytirish yoqildi');
    } catch (e) {
      handle(e);
    }
  };

  if (s.error) return <div className="screen no-tab"><BackLink /><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!s.data) return <Spinner />;
  const d = s.data;
  const cur = d.plans.find((p) => p.id === plan)!;
  const st = d.exams.find((x) => x.exam === exam) ?? { exam, until: null, discountPct: 0, stars: null };
  const pct = st.discountPct;
  // narx serverdagi bilan bir xil hisoblanadi (summa baribir serverda: /premium/checkout, /premium/invoice)
  const priceOf = (prices: Record<PayProvider, number>, p: PayProvider) => discountedPrice(prices[p], pct, p === 'stars');
  const fmtPrice = (prices: Record<PayProvider, number>, p: PayProvider | null) => (p === 'stars' ? `${priceOf(prices, 'stars')} Stars` : p ? fmtUzs(priceOf(prices, p)) : '');
  const fmtFull = (prices: Record<PayProvider, number>, p: PayProvider | null) => (p === 'stars' ? `${prices.stars} Stars` : p ? fmtUzs(prices[p]) : '');
  const price = fmtPrice(cur.prices, provider);
  // tejash tanlangan usul narxlaridan: yillik / (oylik × 365 / 30)
  const monthly = d.plans.find((p) => p.id === 'monthly')?.prices;
  const saving = (y: Record<PayProvider, number>) => (provider && monthly ? Math.max(0, Math.round((1 - y[provider] / ((monthly[provider] * 365) / 30)) * 100)) : 0);
  const title = PRO_EXAM_TITLE[exam];
  return (
    <div className="screen no-tab st">
      <BackLink />
      <div className="pro-grid no-rise">
        <div className="pro-col st">
          {/* to'lovdan keyin (yoki keyinroq kirganda): shu imtihon Pro'si bor, maqsadi yo'q — keyingi qadam */}
          {readyToAdd(me, exam) && (
            <div className="pro-next">
              <b>{title} Pro faol</b>
              <span>Endi {title}'ni qo'shing — maqsad va sanani tanlaysiz, 1 daqiqa.</span>
              {/* formadan kelgan bo'lsa — orqaga, o'sha formaga (tarixda takror yozuv qolmaydi); aks holda — yangi sahifa */}
              {fromAdd === exam ? (
                <button type="button" className="btn btn-ink" onClick={() => (haptic('tap'), nav(-1))}>
                  {title}'ni qo'shish
                </button>
              ) : (
                <Link className="btn btn-ink" to={`/add-exam/${exam}`} onClick={() => haptic('tap')}>
                  {title}'ni qo'shish
                </Link>
              )}
            </div>
          )}
          <div className="pro-hero">
            <h1 className="t">PrepPoint <i>Pro</i></h1>
            <p>Imtihon sanasigacha to'liq reja, cheksiz mock testlar, har bir javobga izoh va AI baholash.</p>
          </div>
          {d.allExamsUntil && (
            <div className="pro-on">
              <span className="small" style={{ fontWeight: 700 }}>Pro faol — barcha imtihonlar</span>
              <div className="title">{fmtDayStr(d.allExamsUntil.slice(0, 10))} gacha</div>
              {d.subscription.hasStarsSubscription && !d.exams.some((x) => x.stars) && (
                <button className="btn btn-ink" onClick={() => toggleRenewAll()}>
                  {d.subscription.autoRenew ? "Avtomatik uzaytirishni o'chirish" : 'Avtomatik uzaytirishni yoqish'}
                </button>
              )}
            </div>
          )}
          <div className="card">
            <h2 className="card-t">Imkoniyatlar</h2>
            {d.features.map((f) => (
              <div key={f.key} className="feat">
                <span>{FEATURES[f.key] ?? f.key}</span>
                <span className={`pill${f.min === 'pro' ? ' ink' : ''}`}>{f.min === 'pro' ? 'Pro' : 'Tekin'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="pro-col st">
          <SecHead title="Imtihon" />
          <div className="chips pro-exams" role="group" aria-label="Qaysi imtihon uchun Pro">
            {PRO_EXAMS.map((e) => {
              const x = d.exams.find((y) => y.exam === e);
              return (
                <button key={e} aria-pressed={exam === e} className={`chip ${e}${exam === e ? ' on' : ''}`} onClick={() => (haptic('select'), setExam(e))}>
                  {EXAM_SHORT_PRO[e]}
                  {x?.until && <span className="pe-dot" aria-label="faol" />}
                </button>
              );
            })}
          </div>
          <div className={`pe-status${st.until || d.allExamsUntil ? ' on' : ''}`} aria-live="polite">
            {st.until ? (
              <>
                <b>{title} — Faol</b>
                <span>{fmtDayStr(st.until.slice(0, 10))}gacha · uzaytirsangiz, muddat shu sanadan davom etadi</span>
                {st.stars && (
                  <button type="button" className="pe-renew" onClick={() => toggleRenew(st)}>
                    {st.stars.autoRenew ? "Avtomatik uzaytirishni o'chirish" : 'Avtomatik uzaytirishni yoqish'}
                  </button>
                )}
              </>
            ) : d.allExamsUntil ? (
              <>
                <b>{title} — umumiy Pro bilan ochiq</b>
                <span>{fmtDayStr(d.allExamsUntil.slice(0, 10))}gacha barcha imtihonlar ochiq</span>
              </>
            ) : (
              <>
                <b>{title} uchun Pro</b>
                <span>Pro har bir imtihonga alohida: {title} rejasi, mocklari, izohlar va AI baholash</span>
              </>
            )}
          </div>
          {pct > 0 && (
            <div className="pe-disc">
              <span className="pe-pct">−{pct}%</span>
              <span>
                <b>Ikkinchi imtihon uchun chegirma</b>
                <small>Boshqa imtihon uchun Pro olgansiz — {title} arzonroq</small>
              </span>
            </div>
          )}
          {d.providers.length === 0 ? (
            <div className="card mut">To'lov hozircha mavjud emas. Birozdan so'ng qayta urinib ko'ring.</div>
          ) : (
            <>
              <SecHead title="Muddat" />
              {d.plans.map((p) => (
                <button key={p.id} className={`plan${plan === p.id ? ' on' : ''}`} aria-pressed={plan === p.id} onClick={() => (haptic('select'), setPlan(p.id))}>
                  <span className="between">
                    <b>{p.id === 'yearly' ? '1 yil' : '1 oy'}</b>
                    <span className="plan-p">
                      {pct > 0 && provider && <s className="pe-old">{fmtFull(p.prices, provider)}</s>}
                      {fmtPrice(p.prices, provider)}
                    </span>
                  </span>
                  <small>{p.id === 'monthly' ? (provider === 'stars' ? 'Har oy avtomatik uzaytiriladi' : '30 kun') : `365 kun${saving(p.prices) > 0 ? ` · ${saving(p.prices)}% tejaysiz` : ''}`}</small>
                </button>
              ))}
              <SecHead title="To'lov usuli" />
              <div className="chips" role="group" aria-label="To'lov usuli">
                {d.providers.map((p) => (
                  <button key={p} aria-pressed={provider === p} className={`chip${provider === p ? ' on' : ''}`} onClick={() => (haptic('select'), setProvider(p))}>{PROVIDER[p]}</button>
                ))}
              </div>
              <button className="btn btn-primary btn-block" disabled={busy || !provider} onClick={pay}>
                {busy ? 'Ochilmoqda…' : `${title} · ${price} to'lash`}
              </button>
              {order && <div className="card small">To'lov sahifasi ochildi. To'lovni tugatib, shu yerga qayting — Pro o'zi yoqiladi. <button className="back" onClick={() => (writePending(null), setOrder(null))}>Bekor qilish</button></div>}
              <div className="small mut center">To'lov <a href="/legal/offer">ommaviy oferta</a> shartlari asosida.</div>
            </>
          )}
          {d.receipts.length > 0 && (
            <>
              <SecHead title="Cheklar" />
              {d.receipts.map((r) => (
                <div key={r.id} className="row-card" style={{ cursor: 'default' }}>
                  <span>
                    <b>{r.exam ? EXAM_SHORT_PRO[r.exam] : 'Barcha imtihonlar'} · {r.plan === 'yearly' ? '1 yil' : r.plan === 'monthly' ? '1 oy' : r.plan} · {r.currency === 'XTR' ? `${r.amount} Stars` : fmtUzs(r.amount)}</b>
                    <span className="sub">№ {r.number} · {PROVIDER[r.provider]} · {fmtDayStr(r.createdAt.slice(0, 10))}</span>
                  </span>
                  <span className={`pill${r.status === 'paid' ? ' lime' : ''}`}>{r.status === 'paid' ? "to'langan" : 'qaytarilgan'}</span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      {toast}
    </div>
  );
}
