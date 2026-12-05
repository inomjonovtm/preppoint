import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import type { QuestionPublic } from '@marra/shared';
import { api } from '../../api';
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

function Writing({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: string) => void }) {
  const text = typeof value === 'string' ? value : '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const task = Number((q.options as { task?: number } | null)?.task);
  const min = task === 1 ? 150 : 250;
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 4}px`;
  }, [text]);
  const ok = words >= min;
  return (
    <div className="pl-write">
      <div className="pl-wbar">
        <span className="small"><b>{task === 1 ? 'Task 1' : task === 2 ? 'Task 2' : 'Writing'}</b> · kamida {min} so'z</span>
        <span className={`pl-wc tnum${ok ? ' ok' : ''}`} aria-live="polite">{words} / {min}</span>
      </div>
      <div className="pl-wtrack"><i style={{ width: `${Math.min(100, (words / min) * 100)}%` }} /></div>
      <textarea ref={ref} className="pl-ta" value={text} onChange={(e) => onChange(e.target.value)} placeholder="Javobingizni shu yerga yozing (ingliz tilida)" spellCheck={false} autoCorrect="off" autoCapitalize="sentences" aria-label="Writing javobi" />
      <div className="small mut">{ok ? "So'z soni yetarli — qayta o'qib, xatolarni tekshiring." : `Yana ${min - words} so'z kerak.`} Javob avtomatik saqlanadi.</div>
    </div>
  );
}

function Speaking({ attemptId, q, value, onSaved }: { attemptId: string; q: QuestionPublic; value: unknown; onSaved: (v: unknown) => void }) {
  const [state, setState] = useState<'idle' | 'rec' | 'up' | 'err'>('idle');
  const [secs, setSecs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const started = useRef(0);
  const saved = value && typeof value === 'object' && 'mediaId' in (value as object) ? (value as { seconds: number }) : null;
  useEffect(() => {
    if (state !== 'rec') return;
    const t = setInterval(() => setSecs(Math.round((Date.now() - started.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [state]);
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const seconds = Math.max(1, Math.round((Date.now() - started.current) / 1000));
        const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
        setState('up');
        try {
          const data = await new Promise<string>((res, rej) => {
            const fr = new FileReader();
            fr.onload = () => res(String(fr.result).replace(/^data:[^,]*,/, ''));
            fr.onerror = () => rej(fr.error);
            fr.readAsDataURL(blob);
          });
          await api(`/attempts/${attemptId}/speaking/${q.id}`, { body: { mime: blob.type.split(';')[0], data, seconds } });
          onSaved({ mediaId: 'saved', seconds });
          haptic('success');
          setState('idle');
        } catch {
          setState('err');
        }
      };
      rec.current = r;
      started.current = Date.now();
      setSecs(0);
      r.start(1000);
      setState('rec');
      haptic('tap');
    } catch {
      setState('err');
    }
  };
  const stop = () => rec.current?.state === 'recording' && rec.current.stop();
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <div className={`pl-speak ${state}`}>
      {state === 'rec' ? (
        <>
          <div className="pl-rtime tnum">{mmss(secs)}</div>
          <button type="button" className="pl-rec on" onClick={stop} aria-label="To'xtatish va yuborish"><span className="sq" aria-hidden /></button>
          <b>Yozilmoqda — to'xtatish uchun bosing</b>
          <span className="small mut">To'xtatganingizda javob darhol yuboriladi.</span>
        </>
      ) : state === 'up' ? (
        <>
          <div className="spinner" style={{ margin: '12px auto' }} />
          <b>Yuborilmoqda…</b>
        </>
      ) : (
        <>
          {saved ? <div className="pl-saved"><span className="okdot" aria-hidden />Yozildi · {saved.seconds} soniya</div> : <div className="pl-rtime mut tnum">0:00</div>}
          <button type="button" className="pl-rec" onClick={start} aria-label={saved ? 'Qayta yozish' : 'Javobni yozib olish'}><span className="dotrec" aria-hidden /></button>
          <b>{saved ? 'Qayta yozish' : 'Javobni yozib olish'}</b>
          {state === 'err' ? <span className="small" style={{ color: 'var(--bad)', fontWeight: 600 }}>Mikrofonga ruxsat bering yoki qayta urinib ko'ring</span> : <span className="small mut">Savolga ingliz tilida 1–2 daqiqa javob bering.</span>}
        </>
      )}
    </div>
  );
}

export function QuestionView({ q, value, onChange, attemptId, numeric, onImage }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void; attemptId: string; numeric: boolean; onImage: (src: string, alt: string) => void }) {
  // savol matnidagi va alohida rasm — bosilganda to'liq ekranda ochiladi (variant ichidagi rasm esa variantni tanlaydi)
  const zoom = (e: RMouseEvent) => {
    const t = e.target as HTMLElement;
    const img = t.tagName === 'IMG' ? (t as HTMLImageElement) : t.closest('.pl-figure')?.querySelector('img');
    if (img) onImage(img.src, img.alt);
  };
  return (
    <div className="stack pl-qv">
      <div className="pl-zoomable" onClick={zoom}>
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
      {q.type === 'writing' && <Writing q={q} value={value} onChange={onChange} />}
      {q.type === 'speaking' && <Speaking attemptId={attemptId} q={q} value={value} onSaved={onChange} />}
    </div>
  );
}
