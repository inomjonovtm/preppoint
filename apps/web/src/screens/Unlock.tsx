/**
 * To'lov oynasi (qattiq paywall, mockup 1): daraja testidan keyin — xira ball (haqiqiy qiymat serverdan kelmaydi),
 * AI xulosasidan 2 qator, qulfli birinchi hafta, narxlar va «O'quv markazim orqali kirish».
 */
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { PaywallRes, PremiumPlansRes } from '@marra/shared';
import { api } from '../api';
import { haptic } from '../telegram';
import { useLoad } from '../hooks';
import { EXAM_SHORT, ErrorBox, Spinner, fmtUzs, useBack } from '../components/ui';
import './coach.css';

const PROVIDERS: Record<string, string> = { payme: 'Payme', click: 'Click', uzum: 'Uzum', stars: 'Telegram Stars' };
const PLACEHOLDER_ROWS = ['Dush · Mavzu mashqi', 'Sesh · Zaif mavzu', 'Chor · Takrorlash'];

export function Unlock() {
  useBack('/');
  const { goalId = '' } = useParams();
  const nav = useNavigate();
  const s = useLoad(() => api<PaywallRes>(`/paywall/${encodeURIComponent(goalId)}`), [goalId]);
  const plans = useLoad(() => api<PremiumPlansRes>('/premium/plans'), []);
  if (s.error) return <div className="screen no-tab"><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!s.data) return <div className="screen no-tab"><Spinner /></div>;
  const d = s.data;
  const exam = EXAM_SHORT[d.examCode];
  const monthly = plans.data?.plans.find((p) => p.id === 'monthly');
  const yearly = plans.data?.plans.find((p) => p.id === 'yearly');
  const saving = monthly && yearly ? monthly.uzs * 12 - yearly.uzs : 0;
  const providers = plans.data?.providers ?? [];
  const go = () => (haptic('tap'), nav(`/pro?exam=${d.examCode}`));
  const target = d.examCode === 'ielts' ? d.target.toFixed(1) : String(d.target);

  return (
    <div className="screen no-tab st ul">
      <div className="ul-top">
        <span className="mut small">{exam} · {d.diagnosticDone ? 'daraja testi tugadi' : 'daraja testi'}</span>
        <span className="ul-days">{d.daysLeft} kun qoldi</span>
      </div>
      <h1 className="hi">{d.diagnosticDone ? 'Natijangiz va shaxsiy rejangiz tayyor' : 'Shaxsiy reja Pro bilan ochiladi'}</h1>

      <section className="ul-card" aria-label="Natija">
        <div className="between">
          <div className="ul-score">
            <span className="mut small">Hozirgi darajangiz</span>
            <b aria-label="Pro bilan ochiladi">0000</b>
          </div>
          <div className="ul-target">
            <span className="mut small">Maqsad</span>
            <b>{target}</b>
          </div>
        </div>
        <div className="ul-bar" aria-hidden><i /></div>
        {(d.teaser.strong || d.teaser.gain.length > 0) && (
          <p className="ul-ai">
            <Spark />
            <span>
              <b>AI xulosasi:</b>
              {d.teaser.strong && <> {d.teaser.strong} mavzusida kuchlisiz.</>}
              {d.teaser.gain.length > 0 && (
                <>
                  {' '}Eng ko'p ball beradigan joy —{' '}
                  {d.teaser.gain.map((g, i) => (
                    <span key={g}>
                      {i ? ' va ' : ''}
                      <b>{g}</b>
                    </span>
                  ))}
                  .
                </>
              )}
            </span>
          </p>
        )}
      </section>

      <section className="ul-card" aria-label="Birinchi hafta">
        <div className="between">
          <h2 className="h">Birinchi hafta rejangiz</h2>
          <Lock />
        </div>
        <div className="ul-rows" aria-hidden>
          {PLACEHOLDER_ROWS.map((r) => (
            <div key={r}><span>{r}</span><span>·· daq</span></div>
          ))}
        </div>
        <span className="mut small">{d.firstWeek.count} ta vazifa · {d.firstWeek.minutes} daqiqa · har kecha natijangizga qarab yangilanadi</span>
      </section>

      <section className="ul-buy" aria-label="Pro">
        <span className="ul-buy-cap">{exam} Pro — reja, natija, mocklar, AI murabbiy</span>
        {plans.data ? (
          <div className="ul-plans">
            {yearly && (
              <button type="button" className="ul-plan on" onClick={go}>
                <small>Yillik{saving > 0 ? ` · ${fmtUzs(saving)} tejaysiz` : ''}</small>
                <b>{fmtUzs(yearly.uzs)}</b>
                <span>yiliga</span>
              </button>
            )}
            {monthly && (
              <button type="button" className="ul-plan" onClick={go}>
                <small>Oylik</small>
                <b>{fmtUzs(monthly.uzs)}</b>
                <span>oyiga</span>
              </button>
            )}
          </div>
        ) : (
          <Spinner />
        )}
        <button type="button" className="btn btn-primary btn-block" onClick={go}>Natija va rejani ochish</button>
        {providers.length > 0 && (
          <div className="ul-providers">
            {providers.map((p) => <span key={p}>{PROVIDERS[p] ?? p}</span>)}
          </div>
        )}
      </section>

      <Link to="/profile/center" className="btn btn-well btn-block" onClick={() => haptic('tap')}>O'quv markazim orqali kirish</Link>
      <p className="mut small center">Ilovaning qolgan qismi Pro bilan ochiladi. Profil, to'lovlar va yordam doim ochiq.</p>
    </div>
  );
}

function Spark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l2.2 5.6L20 10l-5.8 1.4L12 17l-2.2-5.6L4 10l5.8-1.4z" />
    </svg>
  );
}

function Lock() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" role="img" aria-label="Qulflangan">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </svg>
  );
}
