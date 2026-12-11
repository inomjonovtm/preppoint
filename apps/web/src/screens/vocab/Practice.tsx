/**
 * Lug'at mashqi: juftlash, tarjimasini top (EN→UZ), inglizchasini top (UZ→EN), yozib ko'r, gapni to'ldir, aralash.
 * Savollar va to'g'ri javob serverda (shifrlangan belgi); har javob Leitner holatini yangilaydi.
 * Klaviatura: 1–4 — variant, Enter — tekshirish/davom; juftlashda 1–5 chap ustun, A–E o'ng ustun.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { VocabCard, VocabPracticeAnswerRes, VocabPracticeItem, VocabPracticeMode, VocabPracticeRes, VocabSummary } from '@marra/shared';
import { api } from '../../api';
import { haptic } from '../../telegram';
import { ErrorBox, Spinner, useApiErrorHandler, useBack } from '../../components/ui';
import { IcCards } from '../../components/icons';
import { reducedMotion } from '../../components/motion';
import { Bubble } from '../../components/bubble';
import { useLoad, useMedia } from '../../hooks';
import { Example, GoalRing, KIND_TITLE, LEARNED_BOX, ListenButton, ModeSheet, backTarget, decodeSay, examLabel, ipaText, typingIn, useKeys, useSpeech, type PracticeScope } from './kit';

const LIMIT = 10;
type Speech = ReturnType<typeof useSpeech>;

interface Result {
  token: string;
  word: VocabCard;
  correct: boolean;
  box: number;
}
type Step = { kind: 'match'; items: VocabPracticeItem[] } | { kind: 'one'; item: VocabPracticeItem };

function toSteps(items: VocabPracticeItem[]): Step[] {
  const out: Step[] = [];
  for (const it of items) {
    if (!it || !it.token) continue;
    const last = out[out.length - 1];
    if (it.kind === 'match') {
      if (last && last.kind === 'match' && last.items[0].group === it.group) last.items.push(it);
      else out.push({ kind: 'match', items: [it] });
    } else out.push({ kind: 'one', item: it });
  }
  return out;
}

/** Javob yuborish: tarmoq xatosida null (qadam qayta urinishga ruxsat beradi). */
function useSubmit() {
  const { show, toast } = useApiErrorHandler();
  const submit = useCallback(
    async (token: string, answer: string, hints?: number): Promise<VocabPracticeAnswerRes | null> => {
      try {
        return await api<VocabPracticeAnswerRes>('/vocab/practice/answer', { body: { token, answer, ...(hints ? { hints } : {}) } });
      } catch (e) {
        show(e instanceof Error && e.message ? e.message : "Javob yuborilmadi — internetni tekshiring");
        return null;
      }
    },
    [show],
  );
  return { submit, toast };
}

const fmtTime = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ── Sessiya ──

export function VocabPractice({ deckId, mode, scope }: { deckId: string; mode: VocabPracticeMode; scope: PracticeScope }) {
  const nav = useNavigate();
  const fallback = scope.filter || scope.q || scope.ids ? '/vocab/my' : '/vocab';
  const back = backTarget(fallback);
  useBack(back);
  const wide = useMedia('(min-width: 1024px)');
  const speech = useSpeech();
  const { submit, toast } = useSubmit();
  const [round, setRound] = useState(0);
  const qs = useMemo(() => {
    const p = new URLSearchParams({ deck: deckId, mode, limit: String(LIMIT) });
    if (scope.filter) p.set('filter', scope.filter);
    if (scope.q) p.set('q', scope.q);
    if (scope.ids && scope.ids.length) p.set('ids', scope.ids.join(','));
    return p.toString();
  }, [deckId, mode, scope.filter, scope.q, scope.ids]);
  const s = useLoad(() => api<VocabPracticeRes>(`/vocab/practice?${qs}`), [qs, round]);
  const steps = useMemo(() => toSteps(Array.isArray(s.data?.items) ? s.data!.items : []), [s.data]);
  const total = steps.reduce((n, st) => n + (st.kind === 'match' ? st.items.length : 1), 0);
  const deck = s.data?.deck ?? null;

  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [sheet, setSheet] = useState(false);
  const started = useRef(Date.now());
  const [ended, setEnded] = useState(0);
  useEffect(() => {
    setI(0);
    setResults([]);
    setEnded(0);
    started.current = Date.now();
  }, [s.data]);

  // urg'u rangi — to'plam imtihoni
  const deckExam = deck?.examCode;
  useEffect(() => {
    if (!deckExam) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = deckExam;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [deckExam]);

  const record = useCallback((r: Result) => setResults((x) => (x.some((y) => y.token === r.token) ? x : [...x, r])), []);
  const next = useCallback(() => {
    setI((x) => {
      const n = x + 1;
      if (n >= steps.length) setEnded(Date.now());
      return n;
    });
  }, [steps.length]);

  const title = deck?.title ?? (scope.filter === 'difficult' ? "Qiyin so'zlar" : "Mening so'zlarim");
  const head = (
    <>
      <button type="button" className="back" onClick={() => (typeof back === 'number' ? nav(back) : nav(back))}>
        <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
        {fallback === '/vocab/my' ? "Mening so'zlarim" : "Lug'at"}
      </button>
      <h1 className="page-t vc-h">
        {KIND_TITLE[mode]}
        <small className="vc-lvl">{title}{deck ? ` · ${examLabel(deck.examCode)} · ${deck.level}` : ''}</small>
      </h1>
    </>
  );

  let body: ReactNode;
  if (s.error) body = <ErrorBox error={s.error} retry={s.reload} />;
  else if (!s.data) body = <Spinner />;
  else if (!steps.length)
    body = (
      <div className="rv-empty">
        <span className="rv-empty-mark" aria-hidden><IcCards size={26} /></span>
        <h2 className="title">{deckId === 'all' ? "Hali so'zlar yo'q" : "Hozircha mashq uchun so'z yo'q"}</h2>
        <p>{deckId === 'all' ? "Avval biror to'plamdan so'z o'rganing — keyin ular shu yerda mashq uchun to'planadi." : "Bugungi yangi so'zlar chegarasi tugagan bo'lishi mumkin. Ertaga yangi so'zlar qo'shiladi."}</p>
        <Link to="/vocab" className="btn btn-ink btn-sm">To'plamlarga</Link>
      </div>
    );
  else if (i >= steps.length)
    body = <PracticeDone results={results} total={total} ms={(ended || Date.now()) - started.current} onAgain={() => (haptic('tap'), setRound((x) => x + 1))} onOther={() => setSheet(true)} />;
  else {
    const st = steps[i];
    const done = results.length;
    body = (
      <div className="vp-session">
        <div className="fc-prog">
          <span className="tnum"><b>{Math.min(done + 1, total)}</b> / {total}</span>
          <span className="vc-bar"><i className="fill" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} /></span>
          {mode === 'mixed' && <span className="pill vp-kind">{KIND_TITLE[st.kind === 'match' ? 'match' : st.item.kind]}</span>}
        </div>
        {st.kind === 'match' ? (
          <MatchStep key={`m${i}-${round}`} items={st.items} submit={submit} onResult={record} onDone={next} wide={wide} speech={speech} />
        ) : st.item.kind === 'spell' ? (
          <SpellStep key={st.item.token} item={st.item} submit={submit} onResult={record} onNext={next} wide={wide} speech={speech} />
        ) : (
          <OptionStep key={st.item.token} item={st.item} submit={submit} onResult={record} onNext={next} wide={wide} speech={speech} />
        )}
      </div>
    );
  }

  return (
    <div className="screen no-tab vc vp st">
      {head}
      {body}
      {sheet && <ModeSheet deck={deckId} title="Boshqa mashq" sub={title} scope={scope} onClose={() => setSheet(false)} />}
      {toast}
    </div>
  );
}

// ── Variantli savol (EN→UZ, UZ→EN, gap) ──

interface StepProps {
  item: VocabPracticeItem;
  submit: (token: string, answer: string, hints?: number) => Promise<VocabPracticeAnswerRes | null>;
  onResult: (r: Result) => void;
  onNext: () => void;
  wide: boolean;
  speech: Speech;
}

function GapText({ text, fill }: { text: string; fill?: string }) {
  const parts = text.split('_____');
  return (
    <>
      {parts.map((p, k) => (
        <span key={k}>
          {p}
          {k < parts.length - 1 && <span className={`vp-blank${fill ? ' on' : ''}`}>{fill && k === 0 ? fill : ' '}</span>}
        </span>
      ))}
    </>
  );
}

function OptionStep({ item, submit, onResult, onNext, wide, speech }: StepProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [res, setRes] = useState<VocabPracticeAnswerRes | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const choose = async (key: string) => {
    if (res || pending) return;
    setPicked(key);
    setPending(true);
    haptic('select');
    const r = await submit(item.token, key);
    setPending(false);
    if (!r) {
      setPicked(null);
      return;
    }
    setRes(r);
    haptic(r.correct ? 'success' : 'error');
    onResult({ token: item.token, word: r.word, correct: r.correct, box: r.box });
    if (item.kind !== 'en_uz' && r.correct) speech.say(r.word.word);
    if (r.correct) timer.current = setTimeout(onNext, reducedMotion() ? 500 : 900);
  };
  const go = () => {
    if (timer.current) clearTimeout(timer.current);
    onNext();
  };

  useKeys((e) => {
    if (typingIn(e)) return;
    const n = Number(e.key);
    const l = e.key.length === 1 ? LETTERS.indexOf(e.key.toUpperCase()) : -1;
    if (!res && n >= 1 && n <= item.options.length) {
      e.preventDefault();
      void choose(item.options[n - 1].key);
    } else if (!res && l >= 0 && l < item.options.length) {
      e.preventDefault();
      void choose(item.options[l].key);
    } else if (res && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      go();
    }
  });

  const ask = item.kind === 'en_uz' ? "Ma'nosini toping" : item.kind === 'uz_en' ? "Inglizcha so'zni toping" : "Bo'sh joyga mos so'z";
  return (
    <div className="vp-step">
      <div className={`vp-q ${item.kind}`}>
        <span className="vp-ask">
          {ask}
          {item.pos && <span className="pill">{item.pos}</span>}
        </span>
        {item.kind === 'gap' ? (
          <p className="vp-sent"><GapText text={item.prompt} fill={res ? res.word.word : undefined} /></p>
        ) : (
          <b className={item.kind === 'en_uz' ? 'vp-word' : 'vp-mean'}>{item.prompt}</b>
        )}
        {item.kind === 'en_uz' && (
          <span className="vp-ipa">
            {item.ipa && <span>{ipaText(item.ipa)}</span>}
            <ListenButton text={item.prompt} speech={speech} />
          </span>
        )}
      </div>
      <div className="vp-opts" role="group" aria-label="Variantlar">
        {item.options.map((o, k) => {
          const isRight = !!res && o.key === res.right;
          const isWrong = !!res && o.key === picked && !res.correct;
          return (
            <button
              key={o.key}
              type="button"
              disabled={!!res || pending}
              className={`vp-opt${isRight ? ' ok' : ''}${isWrong ? ' no' : ''}${res && !isRight && !isWrong ? ' dim' : ''}${pending && picked === o.key ? ' wait' : ''}`}
              onClick={() => void choose(o.key)}
            >
              <Bubble on={picked === o.key} fill tone={isRight ? 'ok' : isWrong ? 'bad' : undefined}>{LETTERS.charAt(k)}</Bubble>
              <span className="t">{o.text}</span>
            </button>
          );
        })}
      </div>
      {res && <Reveal res={res} speech={speech} onNext={go} wide={wide} auto={res.correct} />}
    </div>
  );
}

function Reveal({ res, speech, onNext, wide, auto, children }: { res: VocabPracticeAnswerRes; speech: Speech; onNext: () => void; wide: boolean; auto?: boolean; children?: ReactNode }) {
  const w = res.word;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const t = setTimeout(() => {
      const r = el.getBoundingClientRect();
      if (r.bottom > window.innerHeight) el.scrollIntoView({ block: 'end', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }, 60);
    return () => clearTimeout(t);
  }, []);
  return (
    <div ref={box} className={`vp-reveal ${res.correct ? 'ok' : res.near ? 'near' : 'no'}`} role="status">
      <div className="vp-rh">
        <b>{res.correct ? "To'g'ri" : res.near ? 'Juda yaqin — bitta harf' : "To'g'ri javob"}</b>
        {res.correct && res.box >= LEARNED_BOX && <span className="pill ink">O'rganilgan</span>}
      </div>
      <div className="vp-rw">
        <b>{w.word}</b>
        {w.ipa && <span className="vp-ipa-s">{ipaText(w.ipa)}</span>}
        <ListenButton text={w.word} speech={speech} className="sm" />
      </div>
      <span className="vp-rm">{w.meaningUz}</span>
      {children}
      {w.example && <Example text={w.example} word={w.word} className="vp-rex" />}
      <button type="button" className={`btn ${res.correct ? 'btn-ink' : 'btn-primary'} btn-block`} onClick={() => (haptic('tap'), onNext())}>
        {wide && <kbd>Enter</kbd>}
        {auto ? 'Keyingisi' : 'Davom etish'}
      </button>
    </div>
  );
}

// ── Yozib ko'r ──

type Op = { t: 'eq' | 'sub' | 'ins' | 'del'; a?: string; b?: string };

/** Yozilgan (a) va to'g'ri (b) so'z orasidagi harfma-harf moslik. */
function align(a: string, b: string): Op[] {
  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d.push([]);
    for (let j = 0; j <= b.length; j++) d[i][j] = i === 0 ? j : j === 0 ? i : 0;
  }
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
  const ops: Op[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1)) {
      ops.push({ t: a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 'eq' : 'sub', a: a[i - 1], b: b[j - 1] });
      i--;
      j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ops.push({ t: 'ins', a: a[i - 1] });
      i--;
    } else {
      ops.push({ t: 'del', b: b[j - 1] });
      j--;
    }
  }
  return ops.reverse();
}

function SpellDiff({ typed, right }: { typed: string; right: string }) {
  const ops = align(typed.trim().replace(/\s+/g, ' '), right);
  return (
    <div className="vp-diff" aria-label={`Siz: ${typed}. To'g'ri: ${right}`}>
      <div>
        <span className="k">Siz</span>
        <span className="w">
          {ops.map((o, k) =>
            o.t === 'del' ? <i key={k} className="miss">_</i> : <i key={k} className={o.t === 'eq' ? '' : 'bad'}>{o.a === ' ' ? ' ' : o.a}</i>,
          )}
        </span>
      </div>
      <div>
        <span className="k">To'g'ri</span>
        <span className="w">
          {ops.filter((o) => o.t !== 'ins').map((o, k) => (
            <i key={k} className={o.t === 'eq' ? '' : 'fix'}>{o.b === ' ' ? ' ' : o.b}</i>
          ))}
        </span>
      </div>
    </div>
  );
}

function SpellStep({ item, submit, onResult, onNext, wide, speech }: StepProps) {
  const word = useMemo(() => decodeSay(item.say), [item.say]);
  const shape = item.shape ?? '';
  const [value, setValue] = useState('');
  const [hints, setHints] = useState(0);
  const [pending, setPending] = useState(false);
  const [res, setRes] = useState<VocabPracticeAnswerRes | null>(null);
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const letters = shape.replace(/[^•]/g, '').length || word.replace(/[^A-Za-z]/g, '').length;
  /** Ochilgan harflar qamrab olgan belgilar soni (bo'sh joy va defis bilan). */
  const revealedLen = useMemo(() => {
    if (!hints) return 0;
    let n = 0;
    let k = 0;
    while (k < word.length && n < hints) {
      if (/[A-Za-z]/.test(word.charAt(k))) n++;
      k++;
    }
    return k;
  }, [hints, word]);

  useEffect(() => {
    if (!wide) return;
    const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 80);
    return () => clearTimeout(t);
  }, [wide]);

  const reveal = () => {
    if (res || !word || hints >= letters - 1) return;
    haptic('select');
    const h = hints + 1;
    let n = 0;
    let k = 0;
    while (k < word.length && n < h) {
      if (/[A-Za-z]/.test(word.charAt(k))) n++;
      k++;
    }
    setHints(h);
    // ochilgan qism + foydalanuvchi yozgan davomi (agar mos kelsa)
    const head = word.slice(0, k);
    setValue((v) => (v.toLowerCase().indexOf(head.toLowerCase()) === 0 ? v : head));
    input.current?.focus({ preventScroll: true });
  };

  const check = async () => {
    if (res || pending || !value.trim()) return;
    setPending(true);
    const r = await submit(item.token, value, hints);
    setPending(false);
    if (!r) return;
    setTyped(value);
    setRes(r);
    haptic(r.correct ? 'success' : 'error');
    onResult({ token: item.token, word: r.word, correct: r.correct, box: r.box });
    input.current?.blur();
  };

  useKeys((e) => {
    if (e.key !== 'Enter') return;
    if (res) {
      e.preventDefault();
      onNext();
    } else if (typingIn(e)) {
      e.preventDefault();
      void check();
    }
  });

  // harf kataklari: yozilgan harflar shakl bo'yicha joylashadi
  const v = value.replace(/^\s+/, '');
  let vi = 0;
  const cells = shape.split('').map((ch, k) => {
    if (ch !== '•') {
      if (v.charAt(vi) === ch) vi++;
      return <span key={k} className="vs-gap" aria-hidden>{ch === ' ' ? '' : ch}</span>;
    }
    const c = v.charAt(vi);
    vi++;
    return (
      <span key={k} className={`vs-cell${c ? ' on' : ''}${k < revealedLen ? ' hint' : ''}`} aria-hidden>
        {c}
      </span>
    );
  });
  const over = v.length > shape.length;

  return (
    <div className="vp-step">
      <div className="vp-q spell">
        <span className="vp-ask">
          Inglizchasini yozing
          {item.pos && <span className="pill">{item.pos}</span>}
        </span>
        <b className="vp-mean">{item.prompt}</b>
        <span className="vp-ipa">
          {item.ipa && <span>{ipaText(item.ipa)}</span>}
          <ListenButton text={word} speech={speech} label="So'zni tinglash" />
        </span>
        {item.context && <p className="vp-sent sm"><GapText text={item.context} fill={res ? res.word.word : undefined} /></p>}
      </div>
      <div className={`vs-cells${over ? ' over' : ''}${res ? (res.correct ? ' ok' : ' no') : ''}`} onClick={() => input.current?.focus()}>
        {cells}
      </div>
      <span className="small mut vs-count">{letters} ta harf{hints > 0 ? ` · ${hints} ta ochildi` : ''}</span>
      <form
        className="vs-form"
        onSubmit={(e) => {
          e.preventDefault();
          void check();
        }}
      >
        <input
          ref={input}
          className="input vs-input"
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 60))}
          disabled={!!res}
          placeholder="So'zni yozing"
          aria-label="So'zni yozing"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          inputMode="text"
        />
        {!res && (
          <div className="vs-btns">
            <button type="button" className="btn btn-well" onClick={reveal} disabled={!word || hints >= letters - 1}>
              Harf ochish
            </button>
            <button type="submit" className="btn btn-primary" disabled={!value.trim() || pending}>
              {wide && <kbd>Enter</kbd>}Tekshirish
            </button>
          </div>
        )}
      </form>
      {res && (
        <Reveal res={res} speech={speech} onNext={onNext} wide={wide}>
          {!res.correct && <SpellDiff typed={typed} right={res.right} />}
        </Reveal>
      )}
    </div>
  );
}

// ── Juftlash ──

const LETTERS = 'ABCDEF';

function MatchStep({ items, submit, onResult, onDone, wide, speech }: { items: VocabPracticeItem[]; submit: StepProps['submit']; onResult: (r: Result) => void; onDone: () => void; wide: boolean; speech: Speech }) {
  const options = items[0]?.options ?? [];
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<string | null>(null);
  const [solved, setSolved] = useState<Record<string, string>>({});
  const [shake, setShake] = useState<{ l: number; r: string; n: number } | null>(null);
  /** Javobi kutilayotgan juftlar: chap indeks va o'ng kalit (boshqa kataklar bosilaveradi). */
  const [busy, setBusy] = useState<{ l: number[]; r: string[] }>({ l: [], r: [] });
  const [misses, setMisses] = useState(0);
  const graded = useRef(new Set<string>());
  const t0 = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  const doneCount = Object.keys(solved).length;
  const finished = doneCount >= items.length;

  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [finished]);
  useEffect(() => {
    if (!shake) return;
    const t = setTimeout(() => setShake(null), 450);
    return () => clearTimeout(t);
  }, [shake]);
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(onDone, reducedMotion() ? 300 : 700);
    return () => clearTimeout(t);
  }, [finished, onDone]);

  const tryPair = async (l: number, r: string) => {
    const it = items[l];
    if (!it || busy.l.indexOf(l) >= 0 || busy.r.indexOf(r) >= 0) return;
    setSelL(null);
    setSelR(null);
    setBusy((b) => ({ l: b.l.concat(l), r: b.r.concat(r) }));
    const res = await submit(it.token, r);
    setBusy((b) => ({ l: b.l.filter((x) => x !== l), r: b.r.filter((x) => x !== r) }));
    if (!res) return;
    if (!graded.current.has(it.token)) {
      graded.current.add(it.token);
      onResult({ token: it.token, word: res.word, correct: res.correct, box: res.box });
    }
    if (res.correct) {
      haptic('success');
      speech.say(res.word.word);
      setSolved((s) => ({ ...s, [it.token]: r }));
    } else {
      haptic('error');
      setMisses((m) => m + 1);
      setShake({ l, r, n: Date.now() });
    }
  };

  const pickL = (l: number) => {
    if (solved[items[l].token] || busy.l.indexOf(l) >= 0) return;
    haptic('select');
    if (selR) void tryPair(l, selR);
    else setSelL((x) => (x === l ? null : l));
  };
  const pickR = (key: string) => {
    if (Object.values(solved).indexOf(key) >= 0 || busy.r.indexOf(key) >= 0) return;
    haptic('select');
    if (selL !== null) void tryPair(selL, key);
    else setSelR((x) => (x === key ? null : key));
  };

  useKeys((e) => {
    if (typingIn(e)) return;
    const n = Number(e.key);
    if (n >= 1 && n <= items.length) {
      e.preventDefault();
      pickL(n - 1);
      return;
    }
    const k = LETTERS.indexOf(e.key.toUpperCase());
    if (e.key.length === 1 && k >= 0 && k < options.length) {
      e.preventDefault();
      pickR(options[k].key);
    }
  });

  const shaking = (fn: () => boolean) => (shake && fn() ? ' shake' : '');
  return (
    <div className="vp-step">
      <div className="vm-bar">
        <span className="vp-ask">Juftini toping</span>
        <span className="vm-stat tnum">
          <span>{doneCount}/{items.length}</span>
          <span>{misses} xato</span>
          <span>{fmtTime(now - t0.current)}</span>
        </span>
      </div>
      <div className="vm-grid">
        <div className="vm-col">
          {items.map((it, l) => (
            <button
              key={it.token}
              type="button"
              className={`vm-cell en${selL === l || busy.l.indexOf(l) >= 0 ? ' sel' : ''}${solved[it.token] ? ' done' : ''}${shaking(() => shake!.l === l)}`}
              disabled={!!solved[it.token]}
              onClick={() => pickL(l)}
            >
              {wide && <kbd aria-hidden>{l + 1}</kbd>}
              <span>{it.prompt}</span>
            </button>
          ))}
        </div>
        <div className="vm-col">
          {options.map((o, k) => {
            const used = Object.values(solved).indexOf(o.key) >= 0;
            return (
              <button
                key={o.key}
                type="button"
                className={`vm-cell uz${selR === o.key || busy.r.indexOf(o.key) >= 0 ? ' sel' : ''}${used ? ' done' : ''}${shaking(() => shake!.r === o.key)}`}
                disabled={used}
                onClick={() => pickR(o.key)}
              >
                {wide && <kbd aria-hidden>{LETTERS.charAt(k)}</kbd>}
                <span>{o.text}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="small mut center">{wide ? "Chapdan so'z (1–5), o'ngdan ma'no (A–E)" : "So'zni, keyin uning ma'nosini bosing"}</div>
    </div>
  );
}

// ── Yakun ──

function PracticeDone({ results, total, ms, onAgain, onOther }: { results: Result[]; total: number; ms: number; onAgain: () => void; onOther: () => void }) {
  const nav = useNavigate();
  const right = results.filter((r) => r.correct).length;
  const n = Math.max(results.length, 1);
  const pct = Math.round((right / n) * 100);
  const mastered = results.filter((r) => r.correct && r.box >= LEARNED_BOX).length;
  const misses = results.filter((r) => !r.correct);
  const sum = useLoad(() => api<VocabSummary>('/vocab/summary'), []);
  useEffect(() => {
    haptic(pct >= 70 ? 'success' : 'tap');
  }, [pct]);
  useKeys((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onAgain();
    }
  });
  const msg = pct === 100 ? 'Hammasi to\'g\'ri — zo\'r!' : pct >= 80 ? 'Ajoyib natija' : pct >= 50 ? 'Yaxshi, yana bir aylanish' : 'Qiyin so\'zlar — takrorlash foydali';
  return (
    <div className="rv-done st">
      <div className="rv-done-hero vp-hero">
        <span className="k">Mashq tugadi · {results.length || total} ta savol</span>
        <b className="tnum">{pct}<small>%</small></b>
        <span>{msg}</span>
      </div>
      <div className="rv-done-kv">
        <div><b className="tnum">{right}/{results.length}</b><span>to'g'ri javob</span></div>
        <div><b className="tnum">{mastered}</b><span>o'rganilgan so'z</span></div>
        <div><b className="tnum">{fmtTime(ms)}</b><span>vaqt</span></div>
      </div>
      {sum.data && (
        <div className="vg-panel sm">
          <GoalRing value={sum.data.today} goal={sum.data.goal} size={64} />
          <div className="vg-tx">
            <b>{sum.data.today >= sum.data.goal ? 'Bugungi maqsad bajarildi' : `Bugun ${sum.data.today} / ${sum.data.goal} so'z`}</b>
            <span>{sum.data.streak > 0 ? `${sum.data.streak} kun ketma-ket lug'at bilan` : "Ertaga ham qaytsangiz — ketma-ketlik boshlanadi"}</span>
          </div>
        </div>
      )}
      {misses.length > 0 && (
        <div className="card">
          <h2 className="card-t">Takrorlash kerak · {misses.length} ta</h2>
          <div className="vc-miss">
            {misses.map((g) => (
              <div key={g.token}>
                <b>{g.word.word}</b>
                <span>{g.word.meaningUz}</span>
              </div>
            ))}
          </div>
          <p className="small mut" style={{ margin: '10px 0 0' }}>Bu so'zlar ertaga yana chiqadi.</p>
        </div>
      )}
      <div className="rv-actions">
        <button type="button" className="btn btn-primary" onClick={onAgain}>Yana bir marta</button>
        <button type="button" className="btn btn-outline" onClick={() => (haptic('tap'), onOther())}>Boshqa mashq</button>
      </div>
      <button type="button" className="txt-btn center" onClick={() => nav('/vocab')}>Lug'atga qaytish</button>
    </div>
  );
}
