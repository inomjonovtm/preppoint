/**
 * Landing hero'sidagi jonli «smart mashq» namunasi: mehmon uchta savolga javob beradi. Har javobdan keyin — yashil yoki
 * qizil varaq (bir qatorli izoh), XP sanaladi, daraja nuqtalari to'g'ri javobda ko'tariladi, xatoda tushadi va keyingi
 * savol AYNAN shu darajadan olinadi (shuning uchun 2- va 3-savolning bir nechta varianti bor). Oxirida — natija va
 * daraja testiga chaqiriq.
 * Tayyor HTML (prerender) — birinchi savolning boshlang'ich holati; hamma o'zgarish faqat foydalanuvchi amalidan.
 * Klaviatura: variantlar oddiy tugmalar (Tab / Enter / Space), fokus namuna ichida bo'lsa 1–4 yoki A–D ham ishlaydi.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Scrib } from '../../components/bubble';
import { Nur } from '../../components/nur';
import type { Lang } from './copy';
import { useT } from './shell';

type Band = 1 | 2 | 3;

interface DemoQ {
  topic: string;
  passage?: string;
  q: string;
  opts: string[];
  ok: number;
  why: Record<Lang, string>;
}

// 1-savol doim o'rta darajada: undan keyin daraja ham ko'tarilishi, ham tushishi mumkin.
const MATH: DemoQ = {
  topic: 'SAT Math',
  q: 'If 3x + 5 = 20, what is the value of 6x − 4?',
  opts: ['22', '26', '30', '34'],
  ok: 1,
  why: { uz: '3x = 15, demak x = 5. Keyin 6 · 5 − 4 = 26.', ru: '3x = 15, значит x = 5. Тогда 6 · 5 − 4 = 26.' },
};

// 2-savol: 1-savoldan keyin daraja yo oson (xato), yo qiyin (to'g'ri).
const GRAMMAR_EASY: DemoQ = {
  topic: 'Grammar',
  q: 'She ___ to school every day.',
  opts: ['go', 'going', 'goes', 'gone'],
  ok: 2,
  why: { uz: "Present Simple'da she, he, it bilan fe'lga -s yoki -es qo'shiladi.", ru: 'В Present Simple с she, he, it к глаголу добавляется -s или -es.' },
};
const GRAMMAR_HARD: DemoQ = {
  topic: 'Grammar',
  q: 'By the time we arrived, the film ___.',
  opts: ['has already started', 'already starts', 'will already start', 'had already started'],
  ok: 3,
  why: { uz: "O'tgan ikki ishdan oldinroq bo'lgani Past Perfect'da turadi: had + V3.", ru: 'Из двух прошедших действий более раннее стоит в Past Perfect: had + V3.' },
};

// 3-savol: uchala daraja ham bo'lishi mumkin.
const READING: Record<Band, DemoQ> = {
  1: {
    topic: 'Reading',
    passage: 'Dilnoza studies English for twenty minutes every morning before school.',
    q: 'When does Dilnoza study English?',
    opts: ['After school', 'In the morning', 'At night', 'On weekends'],
    ok: 1,
    why: { uz: 'Matnda «every morning before school» deyilgan.', ru: 'В тексте сказано: «every morning before school».' },
  },
  2: {
    topic: 'Reading',
    passage: 'The city library opens at 9 a.m. on weekdays and is closed on Sundays.',
    q: 'True, False or Not Given: “The library is open on Saturdays.”',
    opts: ['True', 'False', 'Not Given'],
    ok: 2,
    why: { uz: 'Matnda shanba haqida hech narsa aytilmagan, shuning uchun Not Given.', ru: 'О субботе в тексте ничего не сказано, поэтому Not Given.' },
  },
  3: {
    topic: 'Reading',
    passage: 'The new bridge halved travel time, yet many residents still take the old ferry, calling it part of the town’s character.',
    q: 'What does this suggest about these residents?',
    opts: ['They value tradition over speed.', 'They think the bridge is unsafe.', 'They cannot afford the bridge toll.', 'They want a second bridge.'],
    ok: 0,
    why: { uz: "Ko'prik tezroq, lekin ular paromni «shahar xarakterining bir qismi» deb tanlaydi: an'ana tezlikdan muhimroq.", ru: 'Мост быстрее, но они выбирают паром как «часть характера города»: традиция для них важнее скорости.' },
  },
};

const TOTAL = 3;
const LETTERS = 'ABCD';

const questionFor = (i: number, band: Band): DemoQ => (i === 0 ? MATH : i === 1 ? (band >= 2 ? GRAMMAR_HARD : GRAMMAR_EASY) : READING[band]);
const clampBand = (n: number): Band => (n <= 1 ? 1 : n >= 3 ? 3 : 2);
/** Ilovadagi smart mashq bilan bir xil hisob (packages/shared/src/adaptive.ts → drillXp): 10 / 15 / 20 + ketma-ketlik bonusi. */
const xpFor = (band: Band, correct: boolean, run: number): number => (correct ? 10 + 5 * (band - 1) + Math.min(10, Math.max(0, (run - 2) * 2)) : 0);

interface St {
  i: number;
  /** Ko'rsatilayotgan savolning darajasi (savol shu bo'yicha tanlangan). */
  qBand: Band;
  /** Joriy daraja: javobdan keyin darhol o'zgaradi (nuqtalar), keyingi savol shundan olinadi. */
  band: Band;
  picked: number | null;
  gain: number;
  xp: number;
  run: number;
  right: number;
  done: boolean;
}

const START: St = { i: 0, qBand: 2, band: 2, picked: null, gain: 0, xp: 0, run: 0, right: 0, done: false };

/** Javob: XP, ketma-ketlik va daraja yangilanadi (savol o'zgarmaydi — varaq ko'rsatiladi). Javob berilgan bo'lsa — o'zgarishsiz. */
function answerOf(s: St, k: number): St {
  if (s.picked !== null || s.done) return s;
  const ok = k === questionFor(s.i, s.qBand).ok;
  const run = ok ? s.run + 1 : 0;
  const gain = xpFor(s.qBand, ok, run);
  return { ...s, picked: k, gain, xp: s.xp + gain, run, right: s.right + (ok ? 1 : 0), band: clampBand(s.band + (ok ? 1 : -1)) };
}

/** «Davom etish»: keyingi savol joriy darajadan; oxirgi savoldan keyin — natija. */
function nextOf(s: St): St {
  if (s.picked === null || s.done) return s;
  return s.i === TOTAL - 1 ? { ...s, done: true } : { ...s, i: s.i + 1, qBand: s.band, picked: null, gain: 0 };
}

/** Sof mantiq (sinov uchun): boshlang'ich holat, javob, davom etish va holatga mos savol. */
export const demoLogic = { start: START, answer: answerOf, next: nextOf, question: (s: St) => questionFor(s.i, s.qBand) };

/** Son o'sganda qisqa sanash (faqat foydalanuvchi amalidan keyin); kamayganda yoki kamaytirilgan harakatda — darhol. */
function useCount(target: number, reduced: boolean): number {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    const from = cur.current;
    if (reduced || target <= from) {
      cur.current = target;
      setV(target);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const f = (now: number) => {
      const k = Math.min(1, (now - t0) / 450);
      cur.current = Math.round(from + (target - from) * k);
      setV(cur.current);
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);
  return v;
}

const Sun = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <circle cx="10" cy="10" r="4.2" fill="currentColor" />
    <path d="M10 1.5v2.6M10 15.9v2.6M1.5 10h2.6M15.9 10h2.6M4 4l1.8 1.8M14.2 14.2 16 16M4 16l1.8-1.8M14.2 5.8 16 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

function Level({ band, names, label }: { band: Band; names: [string, string, string]; label: (name: string) => string }) {
  return (
    <span className="sd-lvl" role="img" aria-label={label(names[band - 1])}>
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= band ? 'on' : undefined} />
      ))}
      <em>{names[band - 1]}</em>
    </span>
  );
}

export function SmartDemo({ onStart, reduced }: { onStart: () => void; reduced: boolean }) {
  const all = useT();
  const t = all.demo;
  const [st, setSt] = useState<St>(START);
  const xp = useCount(st.xp, reduced);
  const sheetId = useId();
  const qRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resRef = useRef<HTMLDivElement>(null);
  // fokus faqat foydalanuvchi amalidan keyin ko'chiriladi (sahifa ochilganda namuna fokusni tortib olmaydi)
  const touched = useRef(false);

  const q = questionFor(st.i, st.qBand);
  const answered = st.picked !== null;
  const correct = st.picked === q.ok;
  const last = st.i === TOTAL - 1;

  // amaldan keyin fokus: javobdan so'ng — «Davom etish», keyingi savolda — savol matni, oxirida — natija.
  // Element ekrandan tashqarida bo'lsa (past ekran, telefon) — eng kam masofaga aylantiriladi.
  useEffect(() => {
    if (!touched.current) return;
    const el = st.done ? resRef.current : answered ? nextRef.current : qRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [st.i, answered, st.done, reduced]);

  const answer = (k: number) => {
    touched.current = true;
    setSt((s) => answerOf(s, k));
  };
  const next = () => {
    touched.current = true;
    setSt(nextOf);
  };
  const reset = () => {
    touched.current = true;
    setSt(START);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (st.done || answered || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    const idx = k >= '1' && k <= '4' ? Number(k) - 1 : k.length === 1 && k >= 'a' && k <= 'd' ? k.charCodeAt(0) - 97 : -1;
    if (idx < 0 || idx >= q.opts.length) return;
    e.preventDefault();
    answer(idx);
  };

  // keyingi savol haqida bir qator: daraja qayoqqa o'zgardi (oxirgi savolda — yo'q)
  const move = st.band - st.qBand;
  const note = last ? null : move > 0 ? t.harder : move < 0 ? t.easier : correct ? t.stayTop : t.stayLow;

  return (
    <div className="sd-wrap">
      <p className="sd-note">
        {t.note}
        <svg viewBox="0 0 44 36" width="40" height="32" aria-hidden="true">
          <path d="M3 5c14-3 28 4 31 22" />
          <path d="M26 21l8 7 5-9" />
        </svg>
      </p>
      <div className="sd ld-pop" role="group" aria-label={t.aria} onKeyDown={onKey}>
        <div className="sd-top">
          <div className="sd-prog" role="img" aria-label={t.progress(Math.min(TOTAL, st.i + 1), TOTAL)}>
            {Array.from({ length: TOTAL }, (_, j) => (
              <i key={j} className={st.done || j < st.i || (j === st.i && answered) ? 'done' : j === st.i ? 'cur' : undefined} />
            ))}
          </div>
          <span className="sd-xp">
            <Sun />
            <b>{xp}</b> XP
          </span>
        </div>

        {st.done ? (
          <div className="sd-result" ref={resRef} tabIndex={-1}>
            <Nur size={64} />
            <p className="sd-res-t">{t.result(st.right, TOTAL)}</p>
            <p className="sd-res-l">
              {t.reached}
              <Level band={st.band} names={t.levels} label={t.levelAria} />
            </p>
            <p className="sd-res-p">{t.resultP}</p>
            <button type="button" className="btn btn-primary btn-block" onClick={onStart}>{t.cta}</button>
            <button type="button" className="sd-again" onClick={reset}>{t.again}</button>
          </div>
        ) : (
          <>
            <div className="sd-meta">
              <span className="sd-topic">{q.topic}</span>
              <Level band={st.band} names={t.levels} label={t.levelAria} />
            </div>
            <div className="sd-ask" ref={qRef} tabIndex={-1} lang="en">
              {q.passage && <p className="sd-pass">{q.passage}</p>}
              <p className="sd-q">{q.q}</p>
            </div>
            <div className="sd-opts" lang="en">
              {q.opts.map((o, k) => {
                const cls = !answered ? '' : k === q.ok ? ' ok' : k === st.picked ? ' bad' : ' dim';
                const picked = st.picked === k;
                return (
                  <button key={o} type="button" className={`sd-opt${cls}`} disabled={answered} aria-keyshortcuts={`${k + 1} ${LETTERS[k]}`} onClick={() => answer(k)}>
                    {/* tanlangan doiracha qalam chizig'i bilan to'ladi; xato bo'lsa to'g'risi darhol yashil */}
                    <i className={`bub${picked ? ' pk' : ''}`} aria-hidden="true">{picked ? <Scrib /> : LETTERS[k]}</i>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
            <div className="sd-foot" aria-live="polite">
              {answered ? (
                <div className={`sd-sheet ${correct ? 'ok' : 'bad'}`}>
                  <div id={sheetId}>
                    <div className="sd-sheet-h">
                      <b>{correct ? t.right : t.wrong}</b>
                      {st.gain > 0 && <span className="sd-gain">+{st.gain} XP</span>}
                    </div>
                    <p>
                      {!correct && <strong>{t.answerIs(LETTERS[q.ok])} </strong>}
                      {q.why[all.lang]}
                    </p>
                    {note && <small>{note}</small>}
                  </div>
                  <button type="button" className="btn btn-primary btn-block" ref={nextRef} aria-describedby={sheetId} onClick={next}>{last ? t.finish : t.next}</button>
                </div>
              ) : (
                <p className="sd-idle">
                  <Nur size={44} />
                  <span>{t.idle}</span>
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
