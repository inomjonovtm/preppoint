import { useEffect, useRef } from 'react';
import type { AppConfig } from '@marra/shared';
import { Nur } from '../components/nur';
import { ROUTE_META } from '../seo';
import { TgIcon } from './WebLogin';
import { RU, UZ, type Lang } from './landing/copy';
import { Check, CountUp, FinalCta, Faq, LandingShell, Pricing, SecHead, Soon, ToolCard, aiOff, useInView, useLoop, useT, type V } from './landing/shell';

/**
 * PrepPoint bosh sahifasi (brauzerda, kirmagan foydalanuvchi): `/` — o'zbekcha, `/ru` — ruscha. Mahsulot: bepul daraja
 * testi → Pro → AI reja (imtihon sanasigacha yo'l, har kecha qayta tuziladi) → kunlik topshiriq va Ustoz Nur.
 * Bo'limlar: hero, lenta, qanday ishlaydi, AI reja yo'li, AI ustoz, mock 1:1, AI Speaking, lug'at va xatolar,
 * raqamlar, o'quv markazlari, narxlar, savollar, yakuniy chaqiriq. Matnlar — landing/copy.ts.
 */
export function Landing({ lang = 'uz' }: { lang?: Lang }) {
  const t = lang === 'ru' ? RU : UZ;
  const meta = ROUTE_META[lang === 'ru' ? '/ru' : '/'];
  return (
    <LandingShell t={t} path={lang === 'ru' ? '/ru' : '/'} description={meta.description} home nav={t.nav} title={meta.title}>
      {(s) => (
        <>
          <Hero tgStart={s.tgStart} onLogin={s.openLogin} reduced={s.reduced} />
          <ExamStrip />
          <Steps />
          <PlanPath reduced={s.reduced} />
          <Tutor reduced={s.reduced} cfg={s.cfg} />
          <Mocks reduced={s.reduced} />
          <Speaking reduced={s.reduced} cfg={s.cfg} />
          <Memory reduced={s.reduced} />
          <Numbers />
          <Centers href={s.partner} />
          <Pricing cfg={s.cfg} pay={s.pay} onLogin={s.openLogin} />
          <Faq kicker={t.faq.kicker} title={t.faq.title} items={t.faq.items({ ...s.pay, bot: s.bot })} />
          <FinalCta title={t.final.title} p={t.final.p} tgStart={s.tgStart} onLogin={s.openLogin} />
        </>
      )}
    </LandingShell>
  );
}

// ── Hero ──

function Hero({ tgStart, onLogin, reduced }: { tgStart: string; onLogin: () => void; reduced: boolean }) {
  const t = useT().hero;
  const stack = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const visible = useInView(hero, 0.1);

  // parallaks: sichqoncha (faqat aniq ko'rsatkichli qurilmada) va aylantirish — CSS o'zgaruvchilari, rAF bilan
  useEffect(() => {
    const el = stack.current;
    if (!el || reduced) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
      el.style.setProperty('--sy', Math.min(1.5, window.scrollY / 600).toFixed(3));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      ask();
    };
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', ask, { passive: true });
    return () => {
      if (fine) window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', ask);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  // kunlik topshiriq kartasi: bo'limlar navbat bilan bajariladi, so'ng qaytadan
  const p = useLoop(visible, 7600, reduced);
  const done = reduced ? 2 : p < 0.14 ? 0 : p < 0.32 ? 1 : p < 0.5 ? 2 : p < 0.68 ? 3 : 4;
  const n = t.today.length;

  return (
    <section className="lp-hero lp-wrap" ref={hero} aria-labelledby="lp-h1">
      <div className="lp-hero-copy">
        <span className="lp-tag ld" style={{ '--d': '0.05s' } as V}>{t.tag}</span>
        <h1 id="lp-h1" className="lp-h1">
          {t.head.map((w, i) => (
            <span key={w.w} className={`lp-wm${w.mark ? ' lp-mark' : ''}`} style={{ '--d': `${0.12 + i * 0.07}s` } as V}>
              <span className="lp-w">{w.w}</span>
            </span>
          ))}
        </h1>
        <p className="lp-lead ld" style={{ '--d': '0.5s' } as V}>{t.lead}</p>
        <div className="lp-cta ld" style={{ '--d': '0.6s' } as V}>
          <a className="lp-btn ink" href={tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />{t.tg}</a>
          <button type="button" className="lp-btn ghost" onClick={onLogin}>{t.browser}</button>
        </div>
        <div className="lp-small ld" style={{ '--d': '0.7s' } as V}>{t.small}</div>
      </div>

      <div className="lp-stack" ref={stack} aria-hidden="true">
        <ExCard cls="s" k={1.2} d={0.35} t="SAT" sub="400–1600" />
        <ExCard cls="i" k={0.7} d={0.45} t="IELTS" sub="Band 0–9" />
        <ExCard cls="m" k={1} d={0.55} t={t.cards.ai} sub={t.cards.aiSub} />
        <ExCard cls="c" k={0.5} d={0.65} t="CEFR" sub="B1 · B2 · C1" />
        <div className="lp-px lp-plan-px" style={{ '--k': 1.6 } as V}>
          <div className="lp-plan ld-pop" style={{ '--d': '0.85s' } as V}>
            <div className="lp-plan-h">
              <b>{t.planTitle}</b>
              <span>{t.planDay}</span>
            </div>
            {t.today.map(([k, label, m], i) => (
              <div key={label} className={`lp-pc${i < done ? ' done' : ''}`}>
                <i className="lp-dot"><Check /></i>
                <span>{label}</span>
                <em className={`lp-sx ${k}`}>{m}</em>
              </div>
            ))}
            <div className="lp-plan-bar"><i style={{ transform: `scaleX(${done / n})` }} /></div>
            <small>{done === n ? t.doneAll : t.doneSome(done, n)}</small>
          </div>
        </div>
      </div>
    </section>
  );
}

function ExCard({ cls, k, d, t, sub }: { cls: string; k: number; d: number; t: string; sub: string }) {
  return (
    <div className={`lp-px lp-px-${cls}`} style={{ '--k': k } as V}>
      <div className="ld-drop" style={{ '--d': `${d}s` } as V}>
        <div className={`lp-ex ${cls}`}>
          {t}
          <small>{sub}</small>
        </div>
      </div>
    </div>
  );
}

// ── Lenta ──

const DOTS = ['sat', 'ielts', 'cefr', 'milliy'];

function ExamStrip() {
  const strip = useT().strip;
  const group = (n: number) => (
    <ul className="lp-mq-g" aria-hidden={n > 0 || undefined} key={n}>
      {strip.map((x, i) => (
        <li key={x}>
          <i className={`lp-mq-dot ${DOTS[i]}`} />
          {x}
        </li>
      ))}
    </ul>
  );
  return (
    <section className="lp-mq" aria-label={strip.slice(0, 3).join(', ')}>
      <div className="lp-mq-track">{[0, 1, 2, 3].map(group)}</div>
    </section>
  );
}

// ── Qanday ishlaydi ──

function Steps() {
  const t = useT().steps;
  return (
    <section id="qanday" className="lp-sec lp-wrap" aria-labelledby="lp-steps-t">
      <SecHead id="lp-steps-t" kicker={t.kicker} title={t.title} />
      <div className="lp-steps lp-rv" data-rv="line">
        {t.items.map(([h, p], i) => (
          <article key={h} className="lp-step" style={{ '--i': i } as V}>
            <div className="lp-n">{i + 1}</div>
            <h3>{h}</h3>
            <p>{p}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

// ── AI reja: yo'l (telefon) ──

const STAGE_FILL = [1, 0.45, 0, 0];

function PlanPath({ reduced }: { reduced: boolean }) {
  const t = useT().plan;
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 8000, reduced);
  // bugungi kun to'ladi → «yangilandi» chiplari chiqadi → qaytadan
  const fill = reduced ? 0.6 : Math.min(1, p / 0.62);
  const today = Math.round(fill * 100);
  return (
    <section id="reja" className="lp-sec lp-wrap lp-demo" aria-labelledby="lp-plan-t">
      <div className="lp-demo-copy">
        <SecHead id="lp-plan-t" kicker={t.kicker} title={t.title}>{t.p}</SecHead>
        <ol className="lp-stages lp-rv" data-rv="up" aria-label={t.stagesAria}>
          {t.stages.map((s, i) => (
            <li key={s} style={{ '--i': i, '--w': STAGE_FILL[i] } as V}>
              <i><b /></i>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <ul className="lp-ticks lp-rv" data-rv="left">
          {t.ticks.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </div>
      <div className="lp-phone-wrap lp-rv" data-rv="zoom" ref={ref}>
        <div className="lp-phone" role="img" aria-label={t.phoneAria}>
          <div className="lp-ph-top">
            <span>
              <small>{t.left}</small>
              <b>{t.myPlan}</b>
            </span>
            <em className="lp-ph-seg"><i className="on">{t.seg[0]}</i><i>{t.seg[1]}</i></em>
          </div>
          <div className="lp-ph-stage">
            <span><b>{t.stage}</b><b className="lime">36%</b></span>
            <i><u /></i>
          </div>
          <div className="lp-trail">
            <svg viewBox="0 0 252 300" aria-hidden="true">
              <path d="M126 34 C126 70, 190 68, 190 110 C190 150, 126 146, 126 186 C126 226, 62 222, 62 262" />
            </svg>
            <span className="lp-node done" style={{ left: 94, top: 0 }}><small>{t.nodes.done}</small><b>100%</b></span>
            <span className="lp-node today" style={{ left: 158, top: 76 }}>
              <u style={{ transform: `scaleY(${fill.toFixed(3)})` }} />
              <small>{t.nodes.today}</small>
              <b>{today}%</b>
            </span>
            <span className="lp-node" style={{ left: 94, top: 152 }}><small>{t.nodes.next}</small><b>0%</b></span>
            <span className="lp-node mock" style={{ left: 30, top: 228 }}><small>{t.nodes.mock}</small><b>Mock</b></span>
          </div>
          <div className="lp-ph-tab">{t.tabs.map((x, i) => <i key={x} className={i === 1 ? 'on' : undefined}>{x}</i>)}</div>
        </div>
        <div className={`lp-chip lp-chip-a${fill >= 1 ? ' on' : ''}`} aria-hidden="true">{t.chipA}</div>
        <div className={`lp-chip lp-chip-b${fill >= 1 ? ' on' : ''}`} aria-hidden="true">{t.chipB}</div>
      </div>
    </section>
  );
}

// ── AI ustoz: Ustoz Nur chati ──

// birinchi ikki xabar doim ko'rinadi (quti bo'sh turmaydi); keyingilari navbat bilan, Nur oldidan «yozmoqda»
const TYPING: [number, number][] = [[0.26, 0.46]];

function Tutor({ reduced, cfg }: { reduced: boolean; cfg: AppConfig | null }) {
  const t = useT().tutor;
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.35);
  const p = useLoop(on, 13000, reduced);
  const shown = reduced ? t.chat.length : t.chat.filter((m) => p >= m.at).length;
  const typing = !reduced && TYPING.some(([a, b]) => p >= a && p < b);
  return (
    <section id="ustoz" className="lp-sec lp-wrap lp-demo lp-tutor" aria-labelledby="lp-tutor-t">
      <div className="lp-chat lp-rv" data-rv="left" ref={ref} aria-hidden="true">
        <div className="lp-chat-h">
          <Nur size={44} />
          <span>
            <b>{t.name}</b>
            <small>{t.sub}</small>
          </span>
        </div>
        <div className="lp-chat-body">
          {/* hamma xabar joyi oldindan band — sikl qaytganda bo'lim balandligi o'zgarmaydi (pastdagilar sakramaydi) */}
          {t.chat.map((m, i) => (
            <div key={m.text} className="lp-slot">
              <p className={`lp-msg ${m.who}${i < shown ? '' : ' wait'}`}>{m.text}</p>
              {typing && i === shown && (
                <p className="lp-msg nur lp-typing">
                  <i />
                  <i />
                  <i />
                </p>
              )}
            </div>
          ))}
        </div>
        <div className="lp-chat-sug">
          <i>{t.sugg[0]}</i>
          <i>{t.sugg[1]}</i>
        </div>
        <div className="lp-chat-in">
          <span>{t.input}</span>
          <i>
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </i>
        </div>
      </div>
      <div className="lp-demo-copy">
        <SecHead id="lp-tutor-t" kicker={t.kicker} title={t.title} badge={aiOff(cfg, 'tutor') ? <Soon /> : undefined}>{t.p}</SecHead>
        <div className="lp-tools">
          {t.tools.map(([c, name, s, k], i) => (
            <ToolCard key={name} c={c} name={name} sub={s} i={i} off={aiOff(cfg, k)} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Mock testlar 1:1 ──

const SIM: Record<'sat' | 'ielts', { label: string; steps: [string, number, number][] }> = {
  // [nom, daqiqa, savollar soni] — docs/EXAM_FORMATS.md
  sat: { label: 'SAT', steps: [['Reading & Writing · Module 1', 32, 27], ['Reading & Writing · Module 2', 32, 27], ['Math · Module 1', 35, 22], ['Math · Module 2', 35, 22]] },
  ielts: { label: 'IELTS', steps: [['Listening', 30, 40], ['Reading', 60, 40], ['Writing', 60, 2], ['Speaking', 14, 3]] },
};

function Mocks({ reduced }: { reduced: boolean }) {
  const t = useT().mocks;
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 16000, reduced);
  const exam: 'sat' | 'ielts' = p < 0.5 ? 'sat' : 'ielts';
  const local = reduced ? 0.4 : (p % 0.5) * 2;
  const sim = SIM[exam];
  const n = sim.steps.length;
  const idx = Math.min(n - 1, Math.floor(local * n));
  const stepP = Math.min(1, local * n - idx);
  const [name, min, qs] = sim.steps[idx];
  const left = Math.round(min * 60 * (1 - stepP));
  const answered = Math.min(qs, Math.floor(stepP * qs));
  const shown = Math.min(qs, 27);
  const lit = Math.round((answered / qs) * shown);
  return (
    <section id="imtihonlar" className="lp-sec lp-wrap" aria-labelledby="lp-mock-t">
      <div className="lp-dark">
        <div className="lp-dark-copy">
          <SecHead id="lp-mock-t" kicker={t.kicker} title={t.title} light>{t.p}</SecHead>
          <div className="lp-exgrid">
            <div className="lp-exi sat lp-rv" data-rv="up" style={{ '--i': 0 } as V}><b>SAT</b><span>{t.sat}</span></div>
            <div className="lp-exi ielts lp-rv" data-rv="up" style={{ '--i': 1 } as V}><b>IELTS</b><span>{t.ielts}</span></div>
            <div className="lp-exi cefr lp-rv" data-rv="up" style={{ '--i': 2 } as V}><b>CEFR Multilevel</b><span>{t.cefr}</span></div>
          </div>
        </div>
        <div className="lp-sim lp-rv" data-rv="right" ref={ref} aria-hidden="true">
          <div className="lp-sim-tabs">
            {(['sat', 'ielts'] as const).map((e) => (
              <i key={e} className={exam === e ? `on ${e}` : ''}>{SIM[e].label}</i>
            ))}
          </div>
          <div className="lp-sim-head">
            <span>{name}</span>
            <b className="lp-timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</b>
          </div>
          <div className="lp-sim-bar"><i className={exam} style={{ transform: `scaleX(${stepP.toFixed(3)})` }} /></div>
          <ol className="lp-sim-steps">
            {sim.steps.map(([s, m], i) => (
              <li key={s} className={i < idx ? 'past' : i === idx ? 'cur' : ''}>
                <i>{i < idx ? <Check /> : i + 1}</i>
                <span>{s}</span>
                <small>{m} {t.min}</small>
              </li>
            ))}
          </ol>
          <div className="lp-sim-q">
            <small>{t.question} {Math.max(1, answered)} / {qs}</small>
            <div className="lp-qdots">
              {Array.from({ length: shown }, (_, i) => (
                <i key={i} className={i < lit ? `on ${exam}` : ''} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── AI Speaking ──

const BARS = 36;
const CRIT: [string, number][] = [
  ['Fluency & Coherence', 6.5],
  ['Lexical Resource', 6],
  ['Grammar', 6.5],
  ['Pronunciation', 7],
];

function Speaking({ reduced, cfg }: { reduced: boolean; cfg: AppConfig | null }) {
  const t = useT().speaking;
  return (
    <section id="imkoniyatlar" className="lp-sec lp-wrap" aria-labelledby="lp-ai-t">
      <div className="lp-lime">
        <div className="lp-lime-copy">
          <SecHead id="lp-ai-t" kicker={t.kicker} title={t.title} badge={aiOff(cfg, 'speaking') ? <Soon /> : undefined}>{t.p}</SecHead>
          <ul className="lp-ticks dark lp-rv" data-rv="left">
            {t.ticks.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
        <div className="lp-ai">
          <div className="lp-cue lp-rv" data-rv="tilt">
            <div className="lp-cue-h"><span className="lp-rec" aria-hidden="true" />Part 2 · Cue card<span className="lp-cue-t">01:24</span></div>
            <p>Describe a place you visited that you would like to return to.</p>
            <div className={`lp-wave${reduced ? ' still' : ''}`} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <i key={i} style={{ '--h': (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))).toFixed(2), '--t': `${(0.7 + (i % 5) * 0.13).toFixed(2)}s`, '--dl': `${(-(i % 7) * 0.11).toFixed(2)}s` } as V} />
              ))}
            </div>
          </div>
          <div className="lp-band lp-rv" data-rv="up" style={{ '--i': 2 } as V}>
            <div className="lp-band-h">
              <span>{t.sample}</span>
              <b><CountUp to={6.5} decimals={1} dur={1600} /></b>
              <small>IELTS band · CEFR B2</small>
            </div>
            {CRIT.map(([c, v], i) => (
              <div key={c} className="lp-crit" style={{ '--i': i } as V}>
                <span>{c}</span>
                <div className="lp-crit-bar"><i style={{ '--w': (v / 9).toFixed(3) } as V} /></div>
                <b>{v.toFixed(1)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Xatolar daftari va lug'at ──

function Memory({ reduced }: { reduced: boolean }) {
  const t = useT().memory;
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, 0.3);
  const p = useLoop(on, 9000, reduced);
  const w = Math.floor(p * t.words.length) % t.words.length;
  const flipped = !reduced && (p * t.words.length) % 1 > 0.45;
  const [word, pos, tr, ex] = t.words[w];
  return (
    <section className="lp-sec lp-wrap" aria-labelledby="lp-mem-t">
      <SecHead id="lp-mem-t" kicker={t.kicker} title={t.title} />
      <div className="lp-mem" ref={ref}>
        <article className="lp-mcard lp-rv" data-rv="left">
          <h3>{t.mistakes}</h3>
          <p>{t.mistakesP}</p>
          <ul className="lp-mist">
            {t.mist.map(([c, pill, q, when], i) => (
              <li key={q} className="lp-rv" data-rv="up" style={{ '--i': i + 1 } as V}><span className={`lp-pill ${c}`}>{pill}</span><b>{q}</b><small>{when}</small></li>
            ))}
          </ul>
          <div className="lp-srs" aria-hidden="true">
            {[1, 3, 7, 14, 30].map((d) => (
              <span key={d}><i />{t.days(d)}</span>
            ))}
            <b className="lp-srs-run" />
          </div>
        </article>
        <article className="lp-mcard coral lp-rv" data-rv="right">
          <h3>{t.vocab}</h3>
          <p>{t.vocabP}</p>
          <div className="lp-flip-box" aria-hidden="true">
            <div className={`lp-flip${flipped ? ' lp-flipped' : ''}`}>
              <div className="lp-face front">
                <small>{pos}</small>
                <b>{word}</b>
                <span>{t.recall}</span>
              </div>
              <div className="lp-face rear">
                <small>{word}</small>
                <b>{tr}</b>
                <span>{ex}</span>
              </div>
            </div>
          </div>
          <div className="lp-vprog"><span>{t.todayWords}</span><b>{12 + w * 3} / 20</b></div>
        </article>
      </div>
    </section>
  );
}

// ── Raqamlar ──

function Numbers() {
  const t = useT().numbers;
  const vals: [number, string, number?][] = [
    [2200, '+'],
    [170, '+'],
    [1890, ''],
    [3, '', 900],
  ];
  return (
    <section className="lp-sec lp-wrap" aria-label={t.aria}>
      <div className="lp-nums">
        {vals.map(([to, suffix, dur], i) => (
          <div key={t.labels[i]} className="lp-rv" data-rv="up" style={{ '--i': i } as V}>
            <CountUp to={to} suffix={suffix} dur={dur} />
            <span>{t.labels[i]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── O'quv markazlari ──

const CTR_ROWS: [string, string, number, number][] = [
  ['Aziza K.', '11-A', 3, 35],
  ['Jasur T.', '10-B', 2, 48],
  ['Malika R.', '11-A', 0, 52],
];

function Centers({ href }: { href: string }) {
  const t = useT().centers;
  return (
    <section id="markazlar" className="lp-sec lp-wrap" aria-labelledby="lp-ctr-t">
      <div className="lp-ctr">
        <div>
          <SecHead id="lp-ctr-t" kicker={t.kicker} title={t.title}>{t.p}</SecHead>
          <ul className="lp-ticks lp-rv" data-rv="left">
            {t.ticks.map((x) => <li key={x}>{x}</li>)}
          </ul>
          <a className="lp-btn ink lp-ctr-btn" href={href} target="_blank" rel="noopener noreferrer">{t.cta}</a>
        </div>
        <div className="lp-panel lp-rv" data-rv="right" aria-hidden="true">
          <div className="lp-panel-h">
            <b>{t.panel}</b>
            <em className="lp-sample">{t.sample}</em>
            <span>{t.panelSub}</span>
          </div>
          <div className="lp-panel-kpi">
            <span><b>48</b>{t.kpi[0]}</span>
            <span><b>42</b>{t.kpi[1]}</span>
            <span className="warn"><b>6</b>{t.kpi[2]}</span>
          </div>
          {CTR_ROWS.map(([n, g, miss, pct]) => (
            <div key={n} className="lp-panel-r">
              <span><b>{n}</b><small>{g}</small></span>
              <em className={miss >= 3 ? 'bad' : ''}>{miss ? t.missed(miss) : t.slow}</em>
              <b className="lp-panel-pct">{pct}%</b>
              <i>{t.nudge}</i>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
