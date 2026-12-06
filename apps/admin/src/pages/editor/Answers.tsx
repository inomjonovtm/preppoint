import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SpeakingOptions } from '@marra/shared';
import { Cross, Dropzone, Segmented, Select, Stepper, Toggle, pickFiles } from '../../controls';
import { IMAGE_ACCEPT, clipboardImages, mediaUrl, uploadImage } from '../../media';
import { useAutoGrow } from '../../RichField';
import { Button, Rich, toast } from '../../ui';
import { speakingDefaults, writingDefaults } from './blueprint';
import { L, LETTERS, isImageOnly, joinOption, splitOption, type EQ } from './model';

type Change = (p: Partial<EQ>) => void;
const RICH = /\$|\*\*|\*[^*]|\|/;

/** Javob qismi savol turiga qarab. */
export function AnswerEditor({ q, onChange, exam = 'ielts' }: { q: EQ; onChange: Change; exam?: string }) {
  switch (q.type) {
    case 'single':
    case 'multi':
      return <ChoiceEditor q={q} onChange={onChange} />;
    case 'tfng':
      return <TriEditor q={q} onChange={onChange} values={[['true', 'True'], ['false', 'False'], ['not_given', 'Not Given']]} />;
    case 'ynng':
      return <TriEditor q={q} onChange={onChange} values={[['yes', 'Yes'], ['no', 'No'], ['not_given', 'Not Given']]} />;
    case 'short':
      return <ShortEditor q={q} onChange={onChange} />;
    case 'matching':
      return <MatchingEditor q={q} onChange={onChange} />;
    case 'writing':
      return <WritingEditor q={q} onChange={onChange} exam={exam} />;
    case 'speaking':
      return <SpeakingEditor q={q} onChange={onChange} exam={exam} />;
    default:
      return null;
  }
}

const Note = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="note">
    <b>{title}</b>
    <p>{children}</p>
  </div>
);

// ───────────── Bitta / bir nechta javob ─────────────
/** O'chirilgan variantdan keyingi harflar bittaga suriladi. */
function remap(correct: unknown, removed: number): unknown {
  const fix = (c: string) => {
    const i = LETTERS.indexOf(c);
    return i === removed ? null : i > removed ? LETTERS[i - 1] : c;
  };
  if (typeof correct === 'string') return fix(correct);
  if (Array.isArray(correct)) return correct.map((c) => fix(String(c))).filter(Boolean);
  return correct;
}
/** Variant qo'shilgan joydan keyingi harflar bittaga suriladi. */
function remapInsert(correct: unknown, at: number): unknown {
  const fix = (c: string) => {
    const i = LETTERS.indexOf(c);
    return i >= at ? LETTERS[i + 1] : c;
  };
  if (typeof correct === 'string') return fix(correct);
  if (Array.isArray(correct)) return correct.map((c) => fix(String(c)));
  return correct;
}

function ChoiceEditor({ q, onChange }: { q: EQ; onChange: Change }) {
  const opts = Array.isArray(q.options) ? (q.options as string[]).map(String) : [];
  const multi = q.type === 'multi';
  const isOn = (i: number) => (multi ? Array.isArray(q.correct) && (q.correct as string[]).includes(LETTERS[i]) : q.correct === LETTERS[i]);
  const [layout, setLayout] = useState<'list' | 'grid'>(() => (opts.length && opts.every(isImageOnly) ? 'grid' : 'list'));
  const refs = useRef<(HTMLTextAreaElement | HTMLInputElement | null)[]>([]);
  const focusAt = (i: number) => requestAnimationFrame(() => refs.current[i]?.focus());

  const toggle = (i: number) => {
    const l = LETTERS[i];
    if (!multi) return onChange({ correct: q.correct === l ? null : l });
    const cur = Array.isArray(q.correct) ? (q.correct as string[]) : [];
    onChange({ correct: cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l].sort() });
  };
  const setOpt = (i: number, v: string) => onChange({ options: opts.map((x, j) => (j === i ? v : x)) });
  const add = (at = opts.length) => {
    if (opts.length >= 10) return;
    onChange({ options: [...opts.slice(0, at), '', ...opts.slice(at)], correct: remapInsert(q.correct, at) });
    focusAt(at);
  };
  const remove = (i: number) => {
    if (opts.length <= 2) return;
    onChange({ options: opts.filter((_, j) => j !== i), correct: remap(q.correct, i) });
    focusAt(Math.max(0, i - 1));
  };
  const setImage = async (i: number, file: File) => {
    try {
      const up = await uploadImage(file);
      onChange({ options: opts.map((x, j) => (j === i ? joinOption(splitOption(x).text, up.id) : x)) });
    } catch (e) {
      toast.error(e);
    }
  };
  /** Bir nechta rasmni birdaniga tashlash — har biri alohida variant. */
  const addImages = async (files: File[]) => {
    const ids: string[] = [];
    for (const f of files.slice(0, 10)) {
      try {
        ids.push((await uploadImage(f)).id);
      } catch (e) {
        toast.error(e);
      }
    }
    if (!ids.length) return;
    const filled = opts.filter((o) => o.trim());
    const next = [...filled, ...ids.map((id) => joinOption('', id))].slice(0, 10);
    while (next.length < 2) next.push('');
    onChange({ options: next, correct: filled.length === opts.length ? q.correct : null });
  };

  return (
    <div className="ans">
      <div className="ans-h">
        <span className="lbl">
          Javob variantlari <span className="mut">· {multi ? "to'g'rilarini" : "to'g'risini"} belgilash uchun harfni bosing</span>
        </span>
        <Segmented
          size="sm"
          value={layout}
          onChange={setLayout}
          aria-label="Variantlar ko'rinishi"
          options={[
            { value: 'list', label: "Ro'yxat" },
            { value: 'grid', label: 'Rasmlar' },
          ]}
        />
      </div>
      {layout === 'list' ? (
        <div className="opts">
          {opts.map((o, i) => {
            const { text, image } = splitOption(o);
            return (
              <div key={i} className={`opt${isOn(i) ? ' is-right' : ''}`}>
                <button type="button" className="opt-l" aria-pressed={isOn(i)} aria-label={`${L(i)} variant: to'g'ri javob${isOn(i) ? ' (belgilangan)' : ''}`} title="To'g'ri javob deb belgilash" onClick={() => toggle(i)}>
                  {L(i)}
                </button>
                <div className="opt-tx">
                  <OptText
                    inputRef={(el) => (refs.current[i] = el)}
                    value={text}
                    placeholder={image ? 'Rasm izohi (ixtiyoriy)' : `${L(i)} variant`}
                    onChange={(v) => setOpt(i, joinOption(v, image))}
                    onEnter={() => add(i + 1)}
                    onBackspaceEmpty={() => !image && remove(i)}
                    onPasteImage={(f) => setImage(i, f)}
                  />
                  {RICH.test(text) && <Rich className="opt-prev" text={text} />}
                </div>
                <OptImage id={image} onFile={(f) => setImage(i, f)} onRemove={() => setOpt(i, joinOption(text, null))} />
                <button type="button" className="btn-ic opt-x" aria-label={`${L(i)} variantni o'chirish`} disabled={opts.length <= 2} onClick={() => remove(i)}>
                  <Cross />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="optg-grid">
          {opts.map((o, i) => {
            const { text, image } = splitOption(o);
            return (
              <div key={i} className={`optg${isOn(i) ? ' is-right' : ''}`}>
                <div className="optg-h">
                  <button type="button" className="opt-l" aria-pressed={isOn(i)} aria-label={`${L(i)} variant: to'g'ri javob`} onClick={() => toggle(i)}>
                    {L(i)}
                  </button>
                  <span className="grow" />
                  <button type="button" className="btn-ic" aria-label={`${L(i)} variantni o'chirish`} disabled={opts.length <= 2} onClick={() => remove(i)}>
                    <Cross />
                  </button>
                </div>
                {image ? (
                  <div className="optg-img">
                    <img src={mediaUrl(image)} alt={`${L(i)} variant rasmi`} />
                    <div className="optg-act">
                      <button type="button" className="chip-b" onClick={async () => { const [f] = await pickFiles(IMAGE_ACCEPT); if (f) void setImage(i, f); }}>
                        Almashtirish
                      </button>
                      <button type="button" className="chip-b" onClick={() => setOpt(i, joinOption(text, null))}>
                        Olib tashlash
                      </button>
                    </div>
                  </div>
                ) : (
                  <UploadDrop onFile={(f) => setImage(i, f)} label={`${L(i)} variant rasmi`} />
                )}
                <input ref={(el) => (refs.current[i] = el)} className="optg-cap" value={text} placeholder="Izoh (ixtiyoriy)" aria-label={`${L(i)} variant izohi`} onChange={(e) => setOpt(i, joinOption(e.target.value, image))} />
              </div>
            );
          })}
          {opts.length < 10 && (
            <Dropzone accept={IMAGE_ACCEPT} multiple onFiles={(f) => void addImages(f)} className="optg optg-add" label="Rasm variantlar qo'shish">
              <b>Rasmlarni tashlang</b>
              <span>har biri yangi variant bo'ladi</span>
            </Dropzone>
          )}
        </div>
      )}
      <div className="row gap8 wrap">
        <Button kind="well" small disabled={opts.length >= 10} onClick={() => add()}>
          Variant qo'shish
        </Button>
        <span className="hint">Enter — yangi variant · Ctrl+V — variantga rasm · formula: $x^2$</span>
      </div>
    </div>
  );
}

function OptText({ value, onChange, placeholder, onEnter, onBackspaceEmpty, onPasteImage, inputRef }: { value: string; onChange: (v: string) => void; placeholder: string; onEnter: () => void; onBackspaceEmpty: () => void; onPasteImage: (f: File) => void; inputRef: (el: HTMLTextAreaElement | null) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(ref, value);
  return (
    <textarea
      ref={(el) => {
        (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = el;
        inputRef(el);
      }}
      rows={1}
      className="opt-in"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), onEnter());
        else if (e.key === 'Backspace' && !value) (e.preventDefault(), onBackspaceEmpty());
      }}
      onPaste={(e) => {
        const [img] = clipboardImages(e.clipboardData);
        if (img) (e.preventDefault(), onPasteImage(img));
      }}
    />
  );
}

/** Variant yonidagi kichik rasm joyi. */
function OptImage({ id, onFile, onRemove }: { id: string | null; onFile: (f: File) => Promise<void>; onRemove: () => void }) {
  const [busy, setBusy] = useState(false);
  const run = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    await onFile(f);
    setBusy(false);
  };
  if (id)
    return (
      <div className="opt-img has">
        <button type="button" className="opt-img-b" title="Rasmni almashtirish" aria-label="Rasmni almashtirish" onClick={async () => run((await pickFiles(IMAGE_ACCEPT))[0])}>
          <img src={mediaUrl(id)} alt="" />
        </button>
        <button type="button" className="opt-img-x" aria-label="Rasmni olib tashlash" onClick={onRemove}>
          <Cross size={9} />
        </button>
      </div>
    );
  return (
    <Dropzone accept={IMAGE_ACCEPT} onFiles={([f]) => void run(f)} className="opt-img" busy={busy} label="Variantga rasm qo'shish" compact>
      {busy ? '…' : 'Rasm'}
    </Dropzone>
  );
}

function UploadDrop({ onFile, label }: { onFile: (f: File) => Promise<void>; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dropzone
      accept={IMAGE_ACCEPT}
      busy={busy}
      label={label}
      className="optg-drop"
      onFiles={async ([f]) => {
        setBusy(true);
        await onFile(f);
        setBusy(false);
      }}
    >
      {busy ? <span>Yuklanmoqda…</span> : <span>Rasm tanlang yoki tashlang</span>}
    </Dropzone>
  );
}

// ───────────── True / False / Not Given ─────────────
function TriEditor({ q, onChange, values }: { q: EQ; onChange: Change; values: [string, string][] }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const cur = String(q.correct ?? '');
  return (
    <div className="ans">
      <span className="lbl">To'g'ri javob</span>
      <div className="tri" role="radiogroup" aria-label="To'g'ri javob">
        {values.map(([v, label], i) => (
          <button
            key={v}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={cur === v}
            tabIndex={cur === v || (!values.some((x) => x[0] === cur) && i === 0) ? 0 : -1}
            className={`tri-b${cur === v ? ' is-right' : ''}`}
            onClick={() => onChange({ correct: v })}
            onKeyDown={(e) => {
              const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const n = (i + d + values.length) % values.length;
              onChange({ correct: values[n][0] });
              refs.current[n]?.focus();
            }}
          >
            <span className="tri-c" />
            {label}
          </button>
        ))}
      </div>
      <span className="hint">Savol matniga tasdiqni yozing; matn (passage) blokda turadi.</span>
    </div>
  );
}

// ───────────── Qisqa javob ─────────────
function ShortEditor({ q, onChange }: { q: EQ; onChange: Change }) {
  const list = (Array.isArray(q.correct) ? (q.correct as unknown[]) : q.correct === null || q.correct === undefined || q.correct === '' ? [] : [q.correct]).map(String);
  const [draft, setDraft] = useState('');
  const set = (l: string[]) => onChange({ correct: l.length === 0 ? '' : l.length === 1 ? l[0] : l });
  const add = () => {
    const parts = draft.split('|').map((x) => x.trim()).filter(Boolean).filter((x) => !list.includes(x));
    if (parts.length) set([...list, ...parts]);
    setDraft('');
  };
  return (
    <div className="ans">
      <span className="lbl">Qabul qilinadigan javoblar</span>
      <div className="chips-in" onClick={(e) => (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.focus()}>
        {list.map((c, i) => (
          <span key={`${c}${i}`} className="chip chip-lime">
            {c}
            <button type="button" aria-label={`«${c}» javobini olib tashlash`} onClick={() => set(list.filter((_, j) => j !== i))}>
              <Cross size={9} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          placeholder={list.length ? 'Yana bir variant…' : "To'g'ri javobni yozing va Enter bosing"}
          aria-label="To'g'ri javob qo'shish"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') (e.preventDefault(), add());
            else if (e.key === 'Backspace' && !draft && list.length) set(list.slice(0, -1));
          }}
        />
      </div>
      <span className="hint">Bir nechta to'g'ri yozilish bo'lsa, har birini alohida qo'shing (colour, color). Sonlarda 0.5 = 1/2 = .5 teng hisoblanadi; katta-kichik harf farq qilmaydi.</span>
    </div>
  );
}

// ───────────── Moslashtirish ─────────────
function MatchingEditor({ q, onChange }: { q: EQ; onChange: Change }) {
  const o = (q.options && typeof q.options === 'object' && !Array.isArray(q.options) ? q.options : {}) as { left?: string[]; right?: string[] };
  const left = o.left ?? [];
  const right = o.right ?? [];
  const correct = (q.correct && typeof q.correct === 'object' && !Array.isArray(q.correct) ? q.correct : {}) as Record<string, string>;
  const setOpts = (l: string[], r: string[], c = correct) => onChange({ options: { left: l, right: r }, correct: c });
  const letters = right.map((_, j) => String.fromCharCode(65 + j));
  const removeLeft = (i: number) => {
    const c: Record<string, string> = {};
    left.forEach((_, k) => {
      if (k === i) return;
      const v = correct[String(k + 1)];
      if (v) c[String(k < i ? k + 1 : k)] = v;
    });
    setOpts(left.filter((_, k) => k !== i), right, c);
  };
  const removeRight = (j: number) => {
    const gone = String.fromCharCode(65 + j);
    const c: Record<string, string> = {};
    for (const [k, v] of Object.entries(correct)) {
      if (v === gone) continue;
      const idx = v.charCodeAt(0) - 65;
      c[k] = idx > j ? String.fromCharCode(64 + idx) : v;
    }
    setOpts(left, right.filter((_, k) => k !== j), c);
  };
  return (
    <div className="ans">
      <div className="match">
        <div className="match-col">
          <span className="lbl">Bandlar · har biriga to'g'ri harfni tanlang</span>
          {left.map((l, i) => (
            <div key={i} className={`match-row${correct[String(i + 1)] ? ' is-right' : ''}`}>
              <span className="opt-l is-num">{i + 1}</span>
              <input value={l} placeholder={`${i + 1}-band`} aria-label={`${i + 1}-band matni`} onChange={(e) => setOpts(left.map((x, k) => (k === i ? e.target.value : x)), right)} />
              <Select
                size="sm"
                className="match-sel"
                value={correct[String(i + 1)] ?? ''}
                placeholder="—"
                aria-label={`${i + 1}-band javobi`}
                popWidth={220}
                options={letters.map((x, j) => ({ value: x, label: x, hint: right[j] ? right[j].slice(0, 60) : undefined, text: `${x} ${right[j] ?? ''}` }))}
                onChange={(v) => onChange({ correct: { ...correct, [String(i + 1)]: v } })}
              />
              <button type="button" className="btn-ic" aria-label={`${i + 1}-bandni o'chirish`} disabled={left.length <= 1} onClick={() => removeLeft(i)}>
                <Cross />
              </button>
            </div>
          ))}
          <Button kind="well" small disabled={left.length >= 20} onClick={() => setOpts([...left, ''], right)}>
            Band qo'shish
          </Button>
        </div>
        <div className="match-col">
          <span className="lbl">Variantlar (A, B, C…)</span>
          {right.map((r, j) => (
            <div key={j} className="match-row">
              <span className="opt-l">{letters[j]}</span>
              <input value={r} placeholder={`${letters[j]} variant`} aria-label={`${letters[j]} variant matni`} onChange={(e) => setOpts(left, right.map((x, k) => (k === j ? e.target.value : x)))} />
              <button type="button" className="btn-ic" aria-label={`${letters[j]} variantni o'chirish`} disabled={right.length <= 1} onClick={() => removeRight(j)}>
                <Cross />
              </button>
            </div>
          ))}
          <Button kind="well" small disabled={right.length >= 26} onClick={() => setOpts(left, [...right, ''])}>
            Variant qo'shish
          </Button>
        </div>
      </div>
      <span className="hint">Variantlar bandlardan ko'p bo'lishi mumkin (ortiqcha variant chalg'itadi). O'quvchi har band uchun harf tanlaydi.</span>
    </div>
  );
}

// ───────────── Writing ─────────────
type WOpts = { task: string; minWords?: number; maxWords?: number };
const W_TASKS: Record<string, { value: string; title: string; sub: string }[]> = {
  ielts: [
    { value: '1', title: 'Task 1', sub: 'grafik, jadval yoki xat' },
    { value: '2', title: 'Task 2', sub: 'insho' },
  ],
  cefr: [
    { value: '1.1', title: '1.1', sub: "do'stga xat, ~50 so'z" },
    { value: '1.2', title: '1.2', sub: "rasmiy xat, 120–150" },
    { value: '2', title: '2', sub: "blog / maqola, 180–200" },
  ],
  other: [
    { value: '1', title: '1-topshiriq', sub: 'qisqa yozma javob' },
    { value: '2', title: '2-topshiriq', sub: 'insho' },
  ],
};
function readW(o: unknown, exam: string): WOpts {
  const x = (o && typeof o === 'object' && !Array.isArray(o) ? o : {}) as Record<string, unknown>;
  const task = x.task === undefined || x.task === null ? (exam === 'cefr' ? '1.1' : '2') : String(x.task);
  return { task, ...(typeof x.minWords === 'number' ? { minWords: x.minWords } : {}), ...(typeof x.maxWords === 'number' ? { maxWords: x.maxWords } : {}) };
}

function WritingEditor({ q, onChange, exam }: { q: EQ; onChange: Change; exam: string }) {
  const w = readW(q.options, exam);
  const tasks = W_TASKS[exam] ?? W_TASKS.other;
  const opts = tasks.some((t) => t.value === w.task) ? tasks : [...tasks, { value: w.task, title: w.task, sub: 'eski qiymat' }];
  const put = (p: Partial<WOpts>) => {
    const next: WOpts = { ...w, ...p };
    if (next.minWords === undefined) delete next.minWords;
    if (next.maxWords === undefined) delete next.maxWords;
    onChange({ options: next });
  };
  const def = writingDefaults(exam, w.task);
  const lo = w.minWords !== undefined && w.maxWords !== undefined && w.minWords > w.maxWords;
  return (
    <div className="ans">
      <span className="lbl">Topshiriq</span>
      <Segmented
        variant="grid"
        cols={opts.length}
        value={w.task}
        onChange={(v) => put({ task: v, ...writingDefaults(exam, v), ...(writingDefaults(exam, v).maxWords === undefined ? { maxWords: undefined } : {}) })}
        aria-label="Writing topshirig'i"
        options={opts.map((t) => ({
          value: t.value,
          label: (
            <span className="seg-2l">
              <b>{t.title}</b>
              <small>{t.sub}</small>
            </span>
          ),
        }))}
      />
      <div className="wlim">
        <div className="wlim-c">
          <Toggle checked={w.minWords !== undefined} onChange={(v) => put({ minWords: v ? def.minWords ?? 150 : undefined })} label="Eng kam so'z" />
          {w.minWords !== undefined && <Stepper value={w.minWords} onChange={(v) => put({ minWords: v })} min={1} max={2000} step={10} suffix="so'z" size="sm" aria-label="Eng kam so'z" />}
        </div>
        <div className="wlim-c">
          <Toggle checked={w.maxWords !== undefined} onChange={(v) => put({ maxWords: v ? def.maxWords ?? Math.max(w.minWords ?? 0, 200) : undefined })} label="Eng ko'p so'z" />
          {w.maxWords !== undefined && <Stepper value={w.maxWords} onChange={(v) => put({ maxWords: v })} min={1} max={2000} step={10} suffix="so'z" size="sm" aria-label="Eng ko'p so'z" />}
        </div>
      </div>
      {lo && <div className="qwarn">Eng kam so'z eng ko'pidan katta bo'lmasin.</div>}
      <Note title="AI baholaydi">
        {exam === 'cefr'
          ? "Javob CEFR Multilevel mezonlari bo'yicha (1.1 va 1.2 — 0–5, 2-topshiriq — 0–6) baholanadi. Kiruvchi xat yoki mavzuni savol matniga yozing."
          : "Javob IELTS Writing mezonlari bo'yicha (Task Achievement, Coherence, Lexical Resource, Grammar) baholanadi. Task 1 uchun grafik yoki jadvalni «Savol rasmi»ga qo'ying."}
        {' '}O'quvchi so'z hisoblagichini ko'radi.
      </Note>
    </div>
  );
}

// ───────────── Speaking ─────────────
const S_PARTS: Record<string, { value: string; label: string }[]> = {
  ielts: [
    { value: '1', label: 'Part 1' },
    { value: '2', label: 'Part 2' },
    { value: '3', label: 'Part 3' },
  ],
  cefr: [
    { value: '1.1', label: '1.1' },
    { value: '1.2', label: '1.2' },
    { value: '2', label: '2' },
    { value: '3', label: '3' },
  ],
};
const PART_HINT: Record<string, Record<string, string>> = {
  ielts: { '1': "Shaxsiy savollar, tayyorlanishsiz", '2': 'Kartochka: 1 daqiqa tayyorlanish, 2 daqiqagacha nutq', '3': 'Part 2 mavzusida munozara' },
  cefr: { '1.1': '3 ta shaxsiy savol, 30 s', '1.2': 'Ikki rasm: 4-savol 45 s, 5–6 — 30 s', '2': 'Rasm + 3 savol: 60 s tayyorlanish, 120 s nutq', '3': 'FOR / AGAINST jadvali: 60 s + 120 s' },
};
const MAX_IMAGES = 4;
const MAX_ROWS = 6;
const MAX_CUE = 10;

function readS(o: unknown, exam: string): SpeakingOptions {
  const x = (o && typeof o === 'object' && !Array.isArray(o) ? o : {}) as Partial<SpeakingOptions>;
  const part = typeof x.part === 'string' && x.part ? x.part : exam === 'cefr' ? '1.1' : '1';
  const d = speakingDefaults(exam, part);
  return {
    part,
    prepSec: typeof x.prepSec === 'number' ? x.prepSec : d.prepSec,
    speakSec: typeof x.speakSec === 'number' ? x.speakSec : d.speakSec,
    ...(Array.isArray(x.images) ? { images: x.images } : {}),
    ...(x.table && typeof x.table === 'object' ? { table: { for: x.table.for ?? [], against: x.table.against ?? [] } } : {}),
    ...(Array.isArray(x.cue) ? { cue: x.cue } : {}),
  };
}

function SpeakingEditor({ q, onChange, exam }: { q: EQ; onChange: Change; exam: string }) {
  const o = readS(q.options, exam);
  const parts = S_PARTS[exam] ?? S_PARTS.ielts;
  const partOpts = parts.some((p) => p.value === o.part) ? parts : [...parts, { value: o.part, label: o.part }];
  const put = (p: Partial<SpeakingOptions>) => {
    const next: SpeakingOptions = { ...o, ...p };
    if (!next.images?.length) delete next.images;
    if (!next.cue?.length) delete next.cue;
    if (!next.table) delete next.table;
    onChange({ options: next });
  };
  const d = speakingDefaults(exam, o.part);
  const offDefault = d.prepSec !== o.prepSec || d.speakSec !== o.speakSec;
  return (
    <div className="ans">
      <div className="sp-grid">
        <div className="field" role="group" aria-label="Qism">
          <span className="lbl">Qism</span>
          <Segmented value={o.part} onChange={(v) => put({ part: v, ...speakingDefaults(exam, v) })} aria-label="Speaking qismi" options={partOpts} />
          <span className="hint">{PART_HINT[exam]?.[o.part] ?? "Qism almashtirilsa, andoza vaqtlari qo'yiladi"}</span>
        </div>
        <div className="sp-times">
          <div className="field" role="group" aria-label="Tayyorlanish">
            <span className="lbl">Tayyorlanish</span>
            <Stepper value={o.prepSec} onChange={(v) => put({ prepSec: v })} min={0} max={600} step={5} suffix="s" size="sm" aria-label="Tayyorlanish, soniya" />
          </div>
          <div className="field" role="group" aria-label="Gapirish">
            <span className="lbl">Gapirish</span>
            <Stepper value={o.speakSec} onChange={(v) => put({ speakSec: v })} min={5} max={900} step={5} suffix="s" size="sm" aria-label="Gapirish, soniya" />
          </div>
        </div>
      </div>
      {offDefault && (
        <div className="sp-def">
          <span>
            Andoza: {d.prepSec ? `${d.prepSec} s tayyorlanish, ` : 'tayyorlanishsiz, '}
            {d.speakSec} s gapirish
          </span>
          <button type="button" className="chip-b" onClick={() => put(d)}>
            Andozani qo'yish
          </button>
        </div>
      )}

      <div className="sp-sec">
        <div className="lbl-row">
          <span className="lbl">Rasmlar</span>
          <span className="hint">{exam === 'cefr' ? '1.2 (4-savol) — ikki rasm, 2-qism — bitta rasm.' : "Ixtiyoriy. O'quvchi savol bilan birga ko'radi."} {MAX_IMAGES} tagacha, avtomatik kichraytiriladi.</span>
        </div>
        <SpeakImages ids={o.images ?? []} onChange={(images) => put({ images })} />
      </div>

      <div className="sp-sec">
        <Toggle
          checked={!!o.table}
          onChange={(v) => put({ table: v ? { for: ['', '', ''], against: ['', '', ''] } : undefined })}
          label="FOR / AGAINST jadvali"
          hint={exam === 'cefr' ? '3-qism: har ustunda 3 band, o\'quvchi har biridan 2 tasini tanlaydi' : 'Munozara uchun ikki tomon dalillari'}
        />
        {o.table && (
          <div className="fa">
            <LineList title="FOR" values={o.table.for} max={MAX_ROWS} onChange={(v) => put({ table: { ...o.table!, for: v } })} placeholder="Dalil: masalan, saves time" />
            <LineList title="AGAINST" values={o.table.against} max={MAX_ROWS} onChange={(v) => put({ table: { ...o.table!, against: v } })} placeholder="Qarshi dalil" />
          </div>
        )}
      </div>

      <div className="sp-sec">
        <div className="lbl-row">
          <span className="lbl">Kartochka bandlari (cue)</span>
          <span className="hint">{exam === 'ielts' ? "Part 2 kartochkasi: «You should say: …» bandlari." : 'Ixtiyoriy: savolga qo\'shimcha bandlar, har biri alohida qator.'}</span>
        </div>
        <LineList values={o.cue ?? []} max={MAX_CUE} onChange={(cue) => put({ cue })} placeholder="Masalan: where it is" addLabel="Band qo'shish" />
      </div>
    </div>
  );
}

/** Qatorlar ro'yxati: matn maydonlari, qo'shish / o'chirish, Enter — keyingi qator. */
function LineList({ title, values, onChange, max, placeholder, addLabel = "Qator qo'shish" }: { title?: string; values: string[]; onChange: (v: string[]) => void; max: number; placeholder: string; addLabel?: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const add = () => {
    if (values.length >= max) return;
    onChange([...values, '']);
    setTimeout(() => refs.current[values.length]?.focus(), 20);
  };
  return (
    <div className="ll">
      {title && <b className="ll-t">{title}</b>}
      {values.map((v, i) => (
        <div key={i} className="ll-r">
          <span className="ll-n">{i + 1}</span>
          <input
            ref={(el) => (refs.current[i] = el)}
            value={v}
            onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.preventDefault(), i === values.length - 1 ? add() : refs.current[i + 1]?.focus());
              if (e.key === 'Backspace' && !v && values.length > 0) {
                e.preventDefault();
                onChange(values.filter((_, j) => j !== i));
                setTimeout(() => refs.current[Math.max(0, i - 1)]?.focus(), 20);
              }
            }}
            placeholder={placeholder}
            aria-label={`${title ? `${title}: ` : ''}${i + 1}-qator`}
            className={v.trim() ? undefined : 'is-empty'}
          />
          <button type="button" className="btn-ic" aria-label={`${i + 1}-qatorni o'chirish`} onClick={() => onChange(values.filter((_, j) => j !== i))}>
            <Cross />
          </button>
        </div>
      ))}
      {values.length < max && (
        <button type="button" className="ll-add" onClick={add}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

function SpeakImages({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const idsRef = useRef(ids);
  idsRef.current = ids;
  const up = async (files: File[]) => {
    const room = MAX_IMAGES - idsRef.current.length;
    if (room <= 0) return toast.error(`Ko'pi bilan ${MAX_IMAGES} ta rasm`);
    setBusy(true);
    try {
      for (const f of files.slice(0, room)) {
        const r = await uploadImage(f);
        onChange([...idsRef.current, r.id]);
        idsRef.current = [...idsRef.current, r.id];
      }
      if (files.length > room) toast.error(`Faqat ${room} tasi qo'shildi — ko'pi bilan ${MAX_IMAGES} ta rasm`);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div
      className="spi"
      onPaste={(e) => {
        const imgs = clipboardImages(e.clipboardData);
        if (imgs.length) (e.preventDefault(), void up(imgs));
      }}
    >
      {ids.map((id, i) => (
        <figure key={id} className="spi-t">
          <img src={mediaUrl(id)} alt={`${i + 1}-rasm`} />
          <figcaption>
            <span>{i + 1}-rasm</span>
            <span className="row gap6">
              {ids.length > 1 && (
                <button type="button" className="chip-b" onClick={() => move(i, i === ids.length - 1 ? -1 : 1)} aria-label={`${i + 1}-rasmni ${i === ids.length - 1 ? 'chapga' : "o'ngga"} surish`}>
                  {i === ids.length - 1 ? 'Chapga' : "O'ngga"}
                </button>
              )}
              <button type="button" className="chip-b" onClick={() => onChange(ids.filter((x) => x !== id))}>
                Olib tashlash
              </button>
            </span>
          </figcaption>
        </figure>
      ))}
      {ids.length < MAX_IMAGES && (
        <Dropzone accept={IMAGE_ACCEPT} multiple onFiles={(f) => void up(f)} busy={busy} className="spi-add" label="Rasm qo'shish" onReject={() => toast.error('Faqat rasm: PNG, JPEG, WebP, GIF')}>
          <b>{busy ? 'Yuklanmoqda…' : "Rasm qo'shish"}</b>
          <span>tashlang, tanlang yoki Ctrl+V</span>
        </Dropzone>
      )}
    </div>
  );
}
