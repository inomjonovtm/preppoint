import { useState, type ReactNode } from 'react';
import type { SpeakingResult, SpeakingSessionView, SpeakingTranscriptItem } from '@marra/shared';
import { haptic } from '../../telegram';
import { Fill } from '../../components/motion';

const EXAM_TITLE = { ielts: 'IELTS Speaking', cefr: 'CEFR Multilevel Speaking' } as const;

/** Javob matnida xatoli bo'laklarni ajratadi (katta-kichik harfdan qat'i nazar; topilmasa — ajratilmaydi). */
export function highlight(text: string, quotes: string[]): ReactNode[] {
  const low = text.toLowerCase();
  const ranges: [number, number][] = [];
  for (const q of quotes) {
    const k = q.trim().toLowerCase();
    if (!k) continue;
    const i = low.indexOf(k);
    if (i >= 0) ranges.push([i, i + k.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  const out: ReactNode[] = [];
  let at = 0;
  merged.forEach(([a, b], i) => {
    if (a > at) out.push(text.slice(at, a));
    out.push(<mark key={i} className="spk-mark">{text.slice(a, b)}</mark>);
    at = b;
  });
  if (at < text.length) out.push(text.slice(at));
  return out;
}

const partLabel = (exam: 'ielts' | 'cefr', it: SpeakingTranscriptItem) => (exam === 'cefr' ? `${it.n}-savol` : `${it.part}-qism`);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function Transcript({ v }: { v: SpeakingSessionView }) {
  const [open, setOpen] = useState(false);
  const marks = v.transcript.reduce((s, t) => s + t.marks.length, 0);
  return (
    <section className="spk-sec" aria-labelledby="spk-tr-h">
      <button type="button" className="spk-fold" aria-expanded={open} onClick={() => (haptic('select'), setOpen((o) => !o))}>
        <span>
          <b id="spk-tr-h">Transkript va tuzatishlar</b>
          <span className="small mut">{v.transcript.length} ta javob{marks ? ` · ${marks} ta tuzatish` : ''}</span>
        </span>
        <span className={`spk-fold-ic${open ? ' on' : ''}`} aria-hidden>+</span>
      </button>
      {open && (
        <ol className="spk-tr">
          {v.transcript.map((t, i) => (
            <li key={i}>
              <div className="spk-tr-h">
                <span className="pill">{partLabel(v.exam, t)}</span>
                <span className="small mut tnum">{mmss(t.seconds)} / {mmss(t.speakSec)}</span>
              </div>
              <p className="spk-tr-q">{t.question}</p>
              <p className="spk-tr-a">{t.answer ? highlight(t.answer, t.marks.map((m) => m.quote)) : <span className="mut">Nutq aniqlanmadi</span>}</p>
              {t.marks.length > 0 && (
                <ul className="spk-fixes">
                  {t.marks.map((m, k) => (
                    <li key={k}>
                      <s>{m.quote}</s>
                      <span aria-hidden>→</span>
                      <b>{m.fix}</b>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function SpeakingResultView({ v, r, onRetake }: { v: SpeakingSessionView; r: SpeakingResult; onRetake: () => void }) {
  const cefr = r.exam === 'cefr';
  return (
    <div className={`spk-res ${r.exam}`}>
      <section className="spk-score" aria-label="Umumiy natija">
        <span className="spk-score-k">{EXAM_TITLE[r.exam]} · AI imtihonchi</span>
        <div className="spk-score-n">
          <b className="tnum">{cefr ? Math.round(r.score) : r.score.toFixed(1)}</b>
          <span>{cefr ? '/ 75 ball' : 'umumiy band'}</span>
          {r.level && <span className="spk-level">{r.level}</span>}
        </div>
        {r.summary && <p className="spk-score-p">{r.summary}</p>}
      </section>

      <section className="spk-crit" aria-label="Mezonlar">
        {r.criteria.map((c, i) => (
          <div key={c.key} className="spk-c">
            <div className="spk-c-h">
              <span>{c.label}</span>
              <b className="tnum">{cefr ? `${c.score} / ${c.max}` : c.score.toFixed(1)}</b>
            </div>
            <div className="track dark"><Fill pct={(c.score / c.max) * 100} delay={i * 80} /></div>
            {c.feedback && <p>{c.feedback}</p>}
          </div>
        ))}
      </section>

      {r.strengths.length > 0 && (
        <section className="spk-sec">
          <h2 className="spk-h">Kuchli tomonlar</h2>
          <ul className="spk-list">
            {r.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </section>
      )}

      {r.improvements.length > 0 && (
        <section className="spk-sec">
          <h2 className="spk-h">Ustuvor 3 ta yaxshilash</h2>
          <ol className="spk-imp">
            {r.improvements.map((m, i) => (
              <li key={i}>
                <span className="spk-imp-n" aria-hidden>{i + 1}</span>
                <div className="stack8">
                  <b>{m.title}</b>
                  {m.why && <p>{m.why}</p>}
                  {m.examples.map((x, k) => (
                    <div key={k} className="spk-ex">
                      <span><em>Siz:</em> {x.quote}</span>
                      <span><em>Yaxshiroq:</em> <b>{x.fix}</b></span>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {r.vocabulary.length > 0 && (
        <section className="spk-sec">
          <h2 className="spk-h">Ballni oshiradigan iboralar</h2>
          <ul className="spk-vocab">
            {r.vocabulary.map((w, i) => (
              <li key={i}>
                <b>{w.phrase}</b>
                <span className="mut">{w.meaning}</span>
                <i>{w.example}</i>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.pronunciation.length > 0 && (
        <section className="spk-sec">
          <div className="between">
            <h2 className="spk-h">Talaffuz</h2>
            <span className="pill">Taxminiy</span>
          </div>
          <p className="small mut">Imtihonchi ovozni eshitmaydi — izohlar transkriptdan chiqarilgan taxmin.</p>
          <ul className="spk-list">
            {r.pronunciation.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </section>
      )}

      <Transcript v={v} />

      <button type="button" className="btn btn-ink btn-block spk-retake" onClick={onRetake}>Qayta topshirish</button>
    </div>
  );
}
