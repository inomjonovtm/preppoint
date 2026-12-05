import { useEffect, useRef, useState } from 'react';
import type { QuestionPublic } from '@marra/shared';
import { api } from '../../api';
import { haptic } from '../../telegram';
import { Rich } from '../../components/ui';

const LETTERS = 'abcdefghij';
export const isAnswered = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : typeof v === 'string' ? v.trim().length > 0 : v !== undefined && v !== null);

function Choice({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void }) {
  const opts = (Array.isArray(q.options) ? q.options : []) as string[];
  const multi = q.type === 'multi';
  const sel = multi ? (Array.isArray(value) ? (value as string[]) : []) : value;
  return (
    <div className="stack8">
      {multi && <div className="small mut">Bir nechta to'g'ri javob bo'lishi mumkin</div>}
      {opts.map((o, i) => {
        const L = LETTERS[i];
        const on = multi ? (sel as string[]).includes(L) : sel === L;
        return (
          <button key={L} className={`p-opt${on ? ' on' : ''}`} onClick={() => (haptic('select'), onChange(multi ? (on ? (sel as string[]).filter((x) => x !== L) : [...(sel as string[]), L].sort()) : L))}>
            <span className="l">{L.toUpperCase()}</span>
            <Rich text={o} />
          </button>
        );
      })}
    </div>
  );
}

function Tri({ values, value, onChange }: { values: [string, string][]; value: unknown; onChange: (v: string) => void }) {
  return (
    <div className="chips">
      {values.map(([v, label]) => (
        <button key={v} className={`chip${value === v ? ' on' : ''}`} onClick={() => (haptic('select'), onChange(v))}>{label}</button>
      ))}
    </div>
  );
}

function Matching({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void }) {
  const o = (q.options ?? {}) as { left?: string[]; right?: string[] };
  const left = o.left ?? [];
  const right = o.right ?? [];
  const cur = (value && typeof value === 'object' ? value : {}) as Record<string, string>;
  return (
    <div className="stack8">
      <div className="card stack8" style={{ padding: '12px 16px' }}>
        {right.map((r, i) => <div key={i} className="small"><b>{String.fromCharCode(65 + i)}.</b> {r}</div>)}
      </div>
      {left.map((l, i) => (
        <label key={i} className="p-match">
          <span className="grow">{i + 1}. {l}</span>
          <select value={cur[String(i + 1)] ?? ''} onChange={(e) => onChange({ ...cur, [String(i + 1)]: e.target.value })}>
            <option value="">—</option>
            {right.map((_, j) => <option key={j} value={String.fromCharCode(65 + j)}>{String.fromCharCode(65 + j)}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}

function Writing({ q, value, onChange }: { q: QuestionPublic; value: unknown; onChange: (v: string) => void }) {
  const text = typeof value === 'string' ? value : '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const min = Number((q.options as { task?: number } | null)?.task) === 1 ? 150 : 250;
  return (
    <div className="stack8">
      <textarea className="p-write" value={text} onChange={(e) => onChange(e.target.value)} placeholder="Javobingizni shu yerga yozing (ingliz tilida)" spellCheck={false} />
      <div className="between small">
        <span className={words < min ? 'mut' : ''}>{words} so'z</span>
        <span className="mut">{words < min ? `kamida ${min} so'z` : 'yetarli'}</span>
      </div>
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
  return (
    <div className="card stack8 center">
      {state === 'rec' ? (
        <>
          <div className="big-timer">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</div>
          <button className="btn btn-ink" onClick={stop}>To'xtatish va yuborish</button>
        </>
      ) : state === 'up' ? (
        <div className="mut">Yuborilmoqda…</div>
      ) : (
        <>
          {saved && <div><b>Yozildi</b> · {saved.seconds} soniya</div>}
          {state === 'err' && <div className="small" style={{ color: 'var(--bad)' }}>Mikrofonga ruxsat bering yoki qayta urinib ko'ring</div>}
          <button className="btn btn-primary" onClick={start}>{saved ? 'Qayta yozish' : 'Javobni yozib olish'}</button>
          <div className="small mut">Savolga ingliz tilida 1–2 daqiqa javob bering.</div>
        </>
      )}
    </div>
  );
}

export function QuestionView({ q, value, onChange, attemptId, numeric }: { q: QuestionPublic; value: unknown; onChange: (v: unknown) => void; attemptId: string; numeric: boolean }) {
  return (
    <div className="stack">
      <Rich className="p-q" text={q.prompt} />
      {q.imageUrl && <img className="p-img" src={q.imageUrl} alt="" />}
      {(q.type === 'single' || q.type === 'multi') && <Choice q={q} value={value} onChange={onChange} />}
      {q.type === 'tfng' && <Tri values={[['true', 'True'], ['false', 'False'], ['not_given', 'Not Given']]} value={value} onChange={onChange} />}
      {q.type === 'ynng' && <Tri values={[['yes', 'Yes'], ['no', 'No'], ['not_given', 'Not Given']]} value={value} onChange={onChange} />}
      {q.type === 'short' && (
        <input className="input" inputMode={numeric ? 'decimal' : 'text'} autoComplete="off" value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} placeholder="Javob" />
      )}
      {q.type === 'matching' && <Matching q={q} value={value} onChange={onChange} />}
      {q.type === 'writing' && <Writing q={q} value={value} onChange={onChange} />}
      {q.type === 'speaking' && <Speaking attemptId={attemptId} q={q} value={value} onSaved={onChange} />}
    </div>
  );
}
