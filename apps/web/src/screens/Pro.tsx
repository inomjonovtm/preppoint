/**
 * Pro (minimal v2, 2026-12-07): imtihon tanlash (segment) → bitta narx bloki (muddat, narx, 3–4 qator, bitta to'lov
 * tugmasi, boshqa usul — matnli tugma) → cheklar. To'lov mantig'i (Payme/Click/Uzum checkout, Stars invoice,
 * ikkinchi imtihon chegirmasi, buyurtma holatini kuzatish) o'zgarmagan.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PRO_EXAMS, PRO_EXAM_TITLE, discountedPrice, isProExam, type CheckoutRes, type CreateInvoiceRes, type ExamProStatus, type OrderStatusRes, type PayProvider, type PlanId, type PremiumPlansRes, type ProExam } from '@marra/shared';
import './pro.css';
import { api } from '../api';
import { useSession } from '../session';
import { haptic, inTelegram, openInvoice, openLink } from '../telegram';
import { BackLink, ErrorBox, Spinner, fmtDayStr, fmtUzs, useApiErrorHandler, useBack } from '../components/ui';
import { useLoad } from '../hooks';
import { readyToAdd } from '../components/examRows';
import { Bubble } from '../components/bubble';

const PROVIDER: Record<PayProvider, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
/** Narx blokidagi qisqa afzalliklar (faqat Pro qatorlari, ko'pi bilan 4 ta). */
const FEATURES: Record<string, string> = {
  plan_full: "Imtihon sanasigacha to'liq reja",
  mock_unlimited: 'Cheksiz mock testlar',
  explanations: "Har javobga izoh va AI ustoz",
  ai_review: 'Writing / Speaking — AI bahosi',
  stats_full: "Mavzular bo'yicha statistika",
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
  // shu imtihon allaqachon ochiq — to'lov faqat uzaytirish, shuning uchun tugma ikkinchi darajali (qora)
  const active = !!(st.until || d.allExamsUntil);
  const perks = d.features.filter((f) => f.min === 'pro' && FEATURES[f.key] && !(exam === 'sat' && f.key === 'ai_review')).slice(0, 4);
  const others = d.providers.filter((p) => p !== provider);
  const status = st.until ? `Faol · ${fmtDayStr(st.until.slice(0, 10))}gacha` : d.allExamsUntil ? 'Umumiy Pro bilan ochiq' : '';
  return (
    <div className="screen no-tab st pro2">
      <BackLink />
      {/* grafit qahramon karta: imtihon nomi va sariq «Pro», holat */}
      <section className="pro2-hero" aria-live="polite">
        <h1 className="pro2-ht">
          {title} <i>Pro</i>
        </h1>
        <p>Imtihon kunigacha shaxsiy reja, cheksiz mock testlar va har javobga izoh.</p>
        {status && (
          <span className="pro2-st">
            <i aria-hidden />
            {status}
          </span>
        )}
      </section>

      {/* to'lovdan keyin (yoki keyinroq kirganda): shu imtihon Pro'si bor, maqsadi yo'q — keyingi qadam */}
      {readyToAdd(me, exam) && (
        <section className="pro2-next" aria-label="Keyingi qadam">
          <small>{title} Pro faol</small>
          <b>Maqsad va imtihon sanasini tanlang</b>
          {/* formadan kelgan bo'lsa — orqaga, o'sha formaga (tarixda takror yozuv qolmaydi); aks holda — yangi sahifa */}
          {fromAdd === exam ? (
            <button type="button" className="btn btn-primary btn-block pro2-go" onClick={() => (haptic('tap'), nav(-1))}>
              {title}'ni qo'shish
            </button>
          ) : (
            <Link className="btn btn-primary btn-block pro2-go" to={`/add-exam/${exam}`} onClick={() => haptic('tap')}>
              {title}'ni qo'shish
            </Link>
          )}
        </section>
      )}

      <div className="pro2-seg" role="radiogroup" aria-label="Qaysi imtihon uchun Pro">
        {PRO_EXAMS.map((e) => {
          const on = !!d.exams.find((y) => y.exam === e)?.until;
          return (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={exam === e}
              aria-label={on ? `${EXAM_SHORT_PRO[e]} — Pro faol` : EXAM_SHORT_PRO[e]}
              className={exam === e ? 'on' : ''}
              onClick={() => (haptic('select'), setExam(e))}
            >
              {EXAM_SHORT_PRO[e]}
              {on && <i className="pro2-dot" aria-hidden />}
            </button>
          );
        })}
      </div>

      {d.allExamsUntil && (
        <div className="pro2-list">
          <div className="pro2-row">
            <span className="pro2-l">Barcha imtihonlar</span>
            <span className="pro2-v">{fmtDayStr(d.allExamsUntil.slice(0, 10))}gacha</span>
          </div>
          {d.subscription.hasStarsSubscription && !d.exams.some((x) => x.stars) && (
            <button type="button" role="switch" aria-checked={d.subscription.autoRenew} className="pro2-row pro2-btn" onClick={() => toggleRenewAll()}>
              <span className="pro2-l">Avtomatik uzaytirish</span>
              <span className="pro2-v">{d.subscription.autoRenew ? "Yoqilgan · o'chirish" : "O'chiq · yoqish"}</span>
            </button>
          )}
        </div>
      )}

      <section className="pro2-card" aria-label={`${title} Pro`}>
        {st.stars && (
          <button type="button" role="switch" aria-checked={st.stars.autoRenew} className="pro2-renew" onClick={() => toggleRenew(st)}>
            <span>Avtomatik uzaytirish</span>
            <span className="pro2-v">{st.stars.autoRenew ? "Yoqilgan · o'chirish" : "O'chiq · yoqish"}</span>
          </button>
        )}
        {d.providers.length === 0 ? (
          <p className="pro2-muted">To'lov hozircha mavjud emas. Birozdan so'ng qayta urinib ko'ring.</p>
        ) : (
          <>
            <div className="pro2-plans" role="radiogroup" aria-label="Muddat">
              {d.plans.map((p) => {
                const on = plan === p.id;
                const save = p.id === 'yearly' ? saving(p.prices) : 0;
                return (
                  <button key={p.id} type="button" role="radio" aria-checked={on} className={`plan pro2-pl${on ? ' on' : ''}`} onClick={() => (haptic('select'), setPlan(p.id))}>
                    <Bubble on={on} />
                    <span className="pro2-pl-h">
                      <b>{p.id === 'yearly' ? '1 yil' : '1 oy'}</b>
                      {save > 0 && <span className="pill">−{save}%</span>}
                      <small>{p.id === 'monthly' ? (provider === 'stars' ? 'har oy uzaytiriladi' : '30 kun') : '365 kun'}</small>
                    </span>
                    <span className="pro2-pl-p">
                      {pct > 0 && provider && <s>{fmtFull(p.prices, provider)}</s>}
                      <b className="tnum">{fmtPrice(p.prices, provider)}</b>
                    </span>
                  </button>
                );
              })}
            </div>
            {pct > 0 && (
              <p className="pro2-disc">
                <em>−{pct}%</em> ikkinchi imtihon uchun chegirma
              </p>
            )}
            {perks.length > 0 && (
              <ul className="pro2-perks">
                {perks.map((f) => <li key={f.key}>{FEATURES[f.key]}</li>)}
              </ul>
            )}
            <button type="button" className={`btn btn-block pro2-pay ${active ? 'btn-ink' : 'btn-primary'}`} disabled={busy || !provider} onClick={pay}>
              {busy ? 'Ochilmoqda…' : `${active ? 'Uzaytirish' : "To'lash"} · ${price}`}
            </button>
            {provider && (
              <p className="pro2-alt">
                <span>{PROVIDER[provider]} orqali</span>
                {others.map((p) => (
                  <button key={p} type="button" className="pro2-txt" aria-label={`To'lov usulini ${PROVIDER[p]} ga o'zgartirish`} onClick={() => (haptic('select'), setProvider(p))}>
                    {PROVIDER[p]}
                  </button>
                ))}
              </p>
            )}
            {order && (
              <p className="pro2-muted">
                To'lov sahifasi ochildi. To'lovni tugatib, shu yerga qayting — Pro o'zi yoqiladi.{' '}
                <button type="button" className="pro2-txt" onClick={() => (writePending(null), setOrder(null))}>Bekor qilish</button>
              </p>
            )}
          </>
        )}
      </section>
      {d.providers.length > 0 && (
        <p className="pro2-legal">
          To'lov <a href="/legal/offer">ommaviy oferta</a> shartlari asosida.
        </p>
      )}

      {d.receipts.length > 0 && (
        <section className="pro2-sec" aria-label="Cheklar">
          <h2>Cheklar</h2>
          <ul className="pro2-list">
            {d.receipts.map((r) => (
              <li key={r.id} className="pro2-row pro2-rec">
                <span className="pro2-rl">
                  <b>{r.exam ? EXAM_SHORT_PRO[r.exam] : 'Barcha imtihonlar'} · {r.plan === 'yearly' ? '1 yil' : r.plan === 'monthly' ? '1 oy' : r.plan}</b>
                  <small>№ {r.number} · {PROVIDER[r.provider]} · {fmtDayStr(r.createdAt.slice(0, 10))}</small>
                </span>
                <span className="pro2-rv">
                  <b className="tnum">{r.currency === 'XTR' ? `${r.amount} Stars` : fmtUzs(r.amount)}</b>
                  <small className={r.status === 'paid' ? '' : 'bad'}>{r.status === 'paid' ? "to'langan" : 'qaytarilgan'}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {toast}
    </div>
  );
}
