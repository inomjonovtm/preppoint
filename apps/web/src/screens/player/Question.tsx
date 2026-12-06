import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import type { ExamCode, QuestionPublic, WritingOptions } from '@marra/shared';
import { closeMic, micProblem, openMic, startRecording, uploadSpeaking, type MicProblem, type Recording } from './recorder';
import { haptic } from '../../telegram';
import { Rich } from '../../components/ui';
import { PopSelect } from '../../components/controls';

const LETTERS = 'abcdefghij';
export const isAnswered = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : typeof v === 'string' ? v.trim().length > 0 : v !== undefined && v !== null);

const TRI: Record<'tfng' | 'ynng', [string, string][]> = {
  tfng: [['true', 'True'], ['false', 'False'], ['not_given', 'Not Given']],
  ynng: [['yes', 'Yes'], ['no', 'No'], ['not_given', 'Not Given']],
};

const NUM: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, ikki: 2, ikkita: 2, uch: 3, uchta: 3, "to'rt": 4, "to'rtta": 4, besh: 5, beshta: 5 };
/** «Choose TWO letters», «2 ta javobni tanlang» → 2; topilmasa null. */
export function needCount(prompt: string): number | null {
  const m =
    /choose\s+(two|three|four|five|\d)\b/i.exec(prompt) ??
    /(?:^|\s)(\d|ikki(?:ta)?|uch(?:ta)?|to'rt(?:ta)?|besh(?:ta)?)\s*(?:ta\s*)?(?:to'g'ri\s*)?(?:javob(?:ni)?\s*|variant(?:ni)?\s*)?tanlang/i.exec(prompt);
  if (!m) return null;
  const v = m[1].toLowerCase();
  const n = /^\d$/.test(v) ? Number(v) : NUM[v];
  return n && n > 1 ? n : null;
}

const optsOf = (q: QuestionPublic) => (Array.isArray(q.options) ? (q.options as string[]) : []);

/**
 * Klaviatura bilan javob (kompyuter): A–J yoki 1–9 — variant; True/False/Not Given uchun 1–3 yoki A–C.
 * Yangi qiymat yoki undefined (bu tugma bu savolga tegishli emas).
 */
export function keyAnswer(q: QuestionPublic, value: unknown, key: string): unknown {
  const k = key.toLowerCase();
  const idx = /^[1-9]$/.test(k) ? Number(k) - 1 : k.length === 1 && LETTERS.includes(k) ? LETTERS.indexOf(k) : -1;
  if (idx < 0) return undefined;
  if (q.type === 'single' || q.type === 'multi') {
    const opts = optsOf(q);
    if (idx >= opts.length) return undefined;
    const L = LETTERS[idx];
    if (q.type === 'single') return L;
    const sel = Array.isArray(value) ? (value as string[]) : [];
    if (sel.includes(L)) return sel.filter((x) => x !== L);
    const need = needCount(q.prompt);
    if (need && sel.length >= need) return undefined;
    return [...sel, L].sort();
  }
  if (q.type === 'tfng' || q.type === 'ynng') {
    const v = TRI[q.type][idx];
    return v ? v[0] : undefined;
  }
  return undefined;
}

function Choice({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void }) {
  const opts = optsOf(q);
  const multi = q.type === 'multi';
  const sel = multi ? (Array.isArray(value) ? (value as string[]) : []) : value;
  const need = multi ? needCount(q.prompt) : null;
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const t = setTimeout(() => setFull(false), 1800);
    return () => clearTimeout(t);
  }, [full]);
  const count = multi ? (sel as string[]).length : 0;
  return (
    <div className="stack8" role={multi ? 'group' : 'radiogroup'} aria-label="Javob variantlari">
      {multi && (
        <div className={`pl-need${full ? ' warn' : ''}`}>
          <span>{need ? `${need} ta tanlang` : 'Bir nechta javobni tanlang'}</span>
          <b>{full ? 'Avval bittasini olib tashlang' : need ? `${count} / ${need}` : `${count} ta tanlandi`}</b>
        </div>
      )}
      {opts.map((o, i) => {
        const L = LETTERS[i];
        const on = multi ? (sel as string[]).includes(L) : sel === L;
        const pick = () => {
          if (multi) {
            const cur = sel as string[];
            if (!on && need && cur.length >= need) {
              haptic('error');
              setFull(true);
              return;
            }
            onChange(on ? cur.filter((x) => x !== L) : [...cur, L].sort());
          } else onChange(L);
          haptic('select');
        };
        return (
          <button key={L} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} className={`pl-opt${on ? ' on' : ''}${multi ? ' multi' : ''}`} onClick={pick}>
            <span className="l" aria-hidden>{L.toUpperCase()}</span>
            <Rich className="pl-otext" text={o} />
            {multi && <span className="ck" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

function Tri({ type, value, onChange }: { type: 'tfng' | 'ynng'; value: unknown; onChange: (v: string) => void }) {
  return (
    <div className="pl-tri" role="radiogroup" aria-label="Javob">
      {TRI[type].map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => (haptic('select'), onChange(v))}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Short({ value, onChange, numeric }: { value: unknown; onChange: (v: string) => void; numeric: boolean }) {
  const v = typeof value === 'string' ? value : '';
  return (
    <label className="pl-short">
      <span className="pl-flabel">Javobingiz</span>
      <input
        className="pl-input"
        inputMode={numeric ? 'decimal' : 'text'}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        value={v}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        placeholder={numeric ? 'Masalan: 12, 3/4, -0.5' : 'Javobni yozing'}
      />
      <span className="small mut">{numeric ? "Son, o'nli kasr (0.75) yoki oddiy kasr (3/4) ko'rinishida yozing." : "Bir yoki bir necha so'z. Katta-kichik harf farq qilmaydi."}</span>
    </label>
  );
}

function Matching({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void }) {
  const o = (q.options ?? {}) as { left?: string[]; right?: string[] };
  const left = o.left ?? [];
  const right = o.right ?? [];
  const cur = (value && typeof value === 'object' ? value : {}) as Record<string, string>;
  const options = right.map((r, j) => ({ value: String.fromCharCode(65 + j), label: String.fromCharCode(65 + j), hint: r.replace(/[*$|]/g, '').slice(0, 90) }));
  const used = new Set(Object.values(cur));
  return (
    <div className="stack8">
      <div className="pl-mright">
        {right.map((r, j) => {
          const L = String.fromCharCode(65 + j);
          return (
            <div key={j} className={`pl-mr${used.has(L) ? ' used' : ''}`}>
              <b>{L}</b>
              <Rich text={r} />
            </div>
          );
        })}
      </div>
      {left.map((l, i) => {
        const k = String(i + 1);
        return (
          <div key={i} className={`pl-match${cur[k] ? ' set' : ''}`}>
            <span className="pl-mn">{i + 1}</span>
            <Rich className="grow pl-mtext" text={l} />
            <PopSelect
              value={cur[k] ?? null}
              options={options}
              clearable
              ariaLabel={`${i + 1}-band uchun javob`}
              placeholder="Tanlang"
              onChange={(v) => {
                const next = { ...cur };
                if (v) next[k] = v;
                else delete next[k];
                onChange(next);
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

/** So'z chegarasi: «142 / 120–150», «38 / ~50», «160 / 150». */
export interface WordGoal {
  label: string;
  hint: string;
  /** Yetarli deb hisoblanadigan pastki chegara. */
  min: number;
  /** Yuqori chegara (bo'lsa) — oshsa ogohlantirish. */
  max: number | null;
  approx: boolean;
}
export function wordGoal(q: QuestionPublic, exam?: ExamCode): WordGoal {
  const o = (q.options && typeof q.options === 'object' && !Array.isArray(q.options) ? q.options : {}) as Partial<WritingOptions>;
  const task = String(o.task ?? '');
  const min = typeof o.minWords === 'number' ? o.minWords : null;
  const max = typeof o.maxWords === 'number' ? o.maxWords : null;
  if (min !== null && max !== null && min !== max) return { label: `${min}–${max}`, hint: `${min}–${max} so'z`, min, max, approx: false };
  const one = min ?? max;
  if (one !== null && (min === max || exam === 'cefr'))
    return { label: `~${one}`, hint: `~${one} so'z`, min: Math.round(one * 0.8), max: Math.round(one * 1.4), approx: true };
  if (min !== null) return { label: String(min), hint: `kamida ${min} so'z`, min, max: null, approx: false };
  if (max !== null) return { label: `≤${max}`, hint: `${max} so'zgacha`, min: 1, max, approx: false };
  // eski testlar: IELTS Task 1 — 150, Task 2 — 250
  const legacy = task === '1' ? 150 : 250;
  return { label: String(legacy), hint: `kamida ${legacy} so'z`, min: legacy, max: null, approx: false };
}
const TASK_KIND: Record<string, string> = { '1.1': 'Norasmiy xat', '1.2': 'Rasmiy xat', '2': 'Onlayn post' };
export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** CEFR Writing: vaqt bo'yicha yumshoq tavsiya (Part 1 ~25, Part 2 ~35 daqiqa). */
export interface WritingGuide {
  exam: ExamCode;
  /** Bosqich boshidan o'tgan daqiqa. */
  elapsedMin: number;
}

function Writing({ q, value, onChange, guide }: { q: QuestionPublic; value: unknown; onChange: (v: string) => void; guide?: WritingGuide }) {
  const text = typeof value === 'string' ? value : '';
  const words = countWords(text);
  const exam = guide?.exam;
  const g = wordGoal(q, exam);
  const task = String((q.options as { task?: unknown } | null)?.task ?? '');
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 4}px`;
  }, [text]);
  const over = g.max !== null && words > g.max;
  const ok = words >= g.min && !over;
  const target = g.max ?? g.min;
  const part1 = task === '1.1' || task === '1.2';
  const cefr = exam === 'cefr' && (part1 || task === '2');
  const late = cefr && part1 && (guide?.elapsedMin ?? 0) >= 25;
  return (
    <div className="pl-write">
      {cefr && (
        <div className={`pl-guide${late ? ' late' : ''}`}>
          <b>{part1 ? 'Part 1 uchun ~25 daqiqa' : 'Part 2 uchun ~35 daqiqa'}</b>
          <span>{late ? `${guide!.elapsedMin} daqiqa o'tdi — Part 2 ga o'tishni tavsiya qilamiz` : part1 ? 'Task 1.1 va 1.2 birga · keyin Part 2 ga ~35 daqiqa qoldiring' : 'Umumiy vaqt 60 daqiqa · tavsiya, majburiy emas'}</span>
        </div>
      )}
      <div className="pl-wbar">
        <span className="small"><b>{task ? `Task ${task}` : 'Writing'}</b>{TASK_KIND[task] && exam === 'cefr' ? ` · ${TASK_KIND[task]}` : ''} · {g.hint}</span>
        <span className={`pl-wc tnum${ok ? ' ok' : over ? ' over' : ''}`} aria-live="polite">{words} / {g.label}</span>
      </div>
      <div className="pl-wtrack"><i className={over ? 'over' : ''} style={{ width: `${Math.min(100, (words / Math.max(1, target)) * 100)}%` }} /></div>
      <textarea ref={ref} className="pl-ta" value={text} onChange={(e) => onChange(e.target.value)} placeholder="Javobingizni shu yerga yozing (ingliz tilida)" spellCheck={false} autoCorrect="off" autoCapitalize="sentences" aria-label="Writing javobi" />
      <div className="small mut">
        {over ? `Tavsiya etilgan hajmdan ${words - g.max!} so'z ko'p — qisqartirishni o'ylab ko'ring.` : ok ? "So'z soni yetarli — qayta o'qib, xatolarni tekshiring." : `Yana ${g.min - words} so'z kerak.`} Javob avtomatik saqlanadi.
      </div>
    </div>
  );
}

const MIC_ERR: Record<MicProblem, string> = {
  denied: "Mikrofonga ruxsat berilmagan — Telegram sozlamalarida mikrofonni yoqing va qayta urinib ko'ring",
  insecure: 'Mikrofonga ruxsat berilmagan — sozlamalarda ruxsat bering',
  nomic: 'Mikrofon topilmadi — quloqchin yoki mikrofonni ulang',
  busy: 'Mikrofon boshqa ilovada band — uni yoping va qayta urining',
  unsupported: "Bu qurilmada ovoz yozib bo'lmaydi — Telegram'ni yangilang yoki boshqa qurilmada yeching",
  other: "Mikrofonni yoqib bo'lmadi — qayta urinib ko'ring",
};

/** Oddiy (standart) testdagi Speaking: bosib yozish, bosib to'xtatish. `speakSec` bo'lsa — o'sha vaqtda o'zi to'xtaydi. */
function Speaking({ attemptId, q, value, onSaved }: { attemptId: string; q: QuestionPublic; value: unknown; onSaved: (v: unknown) => void }) {
  const [state, setState] = useState<'idle' | 'rec' | 'up' | 'err'>('idle');
  const [errText, setErrText] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const rec = useRef<Recording | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const limit = Number((q.options as { speakSec?: unknown } | null)?.speakSec) || 0;
  const saved = value && typeof value === 'object' && 'mediaId' in (value as object) ? (value as { seconds: number }) : null;
  useEffect(() => () => (rec.current?.cancel(), closeMic(stream.current)), []);
  const stop = async () => {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    setState('up');
    try {
      const { blob, seconds } = await r.stop();
      closeMic(stream.current);
      stream.current = null;
      await uploadSpeaking(attemptId, q.id, blob, seconds);
      onSaved({ mediaId: 'saved', seconds });
      haptic('success');
      setState('idle');
    } catch (e) {
      closeMic(stream.current);
      stream.current = null;
      setErrText(e instanceof Error && e.message ? e.message : "Yuborib bo'lmadi — qayta urinib ko'ring");
      setState('err');
    }
  };
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => {
    if (state !== 'rec') return;
    const t = setInterval(() => {
      const s = Math.round((Date.now() - (rec.current?.startedAt ?? Date.now())) / 1000);
      setSecs(s);
      if (limit && s >= limit) void stopRef.current();
    }, 500);
    return () => clearInterval(t);
  }, [state, limit]);
  const start = async () => {
    setErrText(null);
    try {
      stream.current = await openMic();
      rec.current = startRecording(stream.current);
      setSecs(0);
      setState('rec');
      haptic('tap');
    } catch (e) {
      closeMic(stream.current);
      stream.current = null;
      setErrText(MIC_ERR[micProblem(e)]);
      setState('err');
    }
  };
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <div className={`pl-speak ${state}`}>
      {state === 'rec' ? (
        <>
          <div className="pl-rtime tnum">{mmss(limit ? Math.max(0, limit - secs) : secs)}</div>
          <button type="button" className="pl-rec on" onClick={() => void stop()} aria-label="To'xtatish va yuborish"><span className="sq" aria-hidden /></button>
          <b>Yozilmoqda — to'xtatish uchun bosing</b>
          <span className="small mut">{limit ? 'Vaqt tugaganda yozish o\'zi to\'xtaydi va yuboriladi.' : "To'xtatganingizda javob darhol yuboriladi."}</span>
        </>
      ) : state === 'up' ? (
        <>
          <div className="spinner" style={{ margin: '12px auto' }} />
          <b>Yuborilmoqda…</b>
        </>
      ) : (
        <>
          {saved ? <div className="pl-saved"><span className="okdot" aria-hidden />Yozildi · {saved.seconds} soniya</div> : <div className="pl-rtime mut tnum">{limit ? mmss(limit) : '0:00'}</div>}
          <button type="button" className="pl-rec" onClick={start} aria-label={saved ? 'Qayta yozish' : 'Javobni yozib olish'}><span className="dotrec" aria-hidden /></button>
          <b>{saved ? 'Qayta yozish' : 'Javobni yozib olish'}</b>
          {state === 'err' ? <span className="small" style={{ color: 'var(--bad)', fontWeight: 600 }}>{errText ?? "Mikrofonga ruxsat bering yoki qayta urinib ko'ring"}</span> : <span className="small mut">{limit ? `Savolga ingliz tilida ${limit < 90 ? `${limit} soniya` : `${Math.round(limit / 60)} daqiqa`}gacha javob bering.` : 'Savolga ingliz tilida 1–2 daqiqa javob bering.'}</span>}
        </>
      )}
    </div>
  );
}

export function QuestionView({ q, value, onChange, attemptId, numeric, onImage, guide }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void; attemptId: string; numeric: boolean; onImage: (src: string, alt: string) => void; guide?: WritingGuide }) {
  // savol matnidagi va alohida rasm — bosilganda to'liq ekranda ochiladi (variant ichidagi rasm esa variantni tanlaydi)
  const zoom = (e: RMouseEvent) => {
    const t = e.target as HTMLElement;
    const img = t.tagName === 'IMG' ? (t as HTMLImageElement) : t.closest('.pl-figure')?.querySelector('img');
    if (img) onImage(img.src, img.alt);
  };
  return (
    <div className="stack pl-qv">
      <div className={`pl-zoomable${q.type === 'writing' ? ' pl-taskcard' : ''}`} onClick={zoom}>
        <Rich className="pl-prompt" text={q.prompt} />
      </div>
      {q.imageUrl && (
        <button type="button" className="pl-figure" onClick={zoom} aria-label="Rasmni kattalashtirish">
          <img src={q.imageUrl} alt="" />
          <span className="pl-zoomhint">Kattalashtirish</span>
        </button>
      )}
      {(q.type === 'single' || q.type === 'multi') && <Choice q={q} value={value} onChange={onChange} />}
      {(q.type === 'tfng' || q.type === 'ynng') && <Tri type={q.type} value={value} onChange={onChange} />}
      {q.type === 'short' && <Short value={value} onChange={onChange} numeric={numeric} />}
      {q.type === 'matching' && <Matching q={q} value={value} onChange={onChange} />}
      {q.type === 'writing' && <Writing q={q} value={value} onChange={onChange} guide={guide} />}
      {q.type === 'speaking' && <Speaking attemptId={attemptId} q={q} value={value} onSaved={onChange} />}
    </div>
  );
}
