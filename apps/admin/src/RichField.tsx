import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { Modal, Segmented, Stepper, pickFiles } from './controls';
import { IMAGE_ACCEPT, clipboardImages, imageMd, uploadImage } from './media';
import { Button, Rich, renderMath, toast } from './ui';

/**
 * Boy matn maydoni: manba (markdown + $formula$) va jonli ko'rinish. Asboblar: qalin, kursiv, formula, rasm, jadval.
 * Rasm: tugma, sudrab tashlash yoki Ctrl+V (skrinshot) — avtomatik kichraytirilib yuklanadi va kursor joyiga qo'yiladi.
 */

const RICH_RE = /\$|\*|!\[|^\s*\|/m;

export function useAutoGrow(ref: React.RefObject<HTMLTextAreaElement>, value: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [ref, value]);
}

export function RichField({ value, onChange, placeholder, minRows = 3, size = 'md', toolbar = true, preview = 'auto', label, onKeyDown, className, autoFocus, id, hint, invalid }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minRows?: number;
  size?: 'sm' | 'md' | 'lg';
  toolbar?: boolean | 'compact';
  /** auto — formula/rasm/jadval bo'lsa ko'rinish ostida chiqadi. */
  preview?: 'auto' | 'always' | 'never';
  label?: string;
  onKeyDown?: (e: RKeyboardEvent<HTMLTextAreaElement>) => void;
  className?: string;
  autoFocus?: boolean;
  id?: string;
  hint?: ReactNode;
  invalid?: boolean;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const latest = useRef(value);
  latest.current = value;
  const [mode, setMode] = useState<'edit' | 'view'>('edit');
  const [busy, setBusy] = useState(0);
  const [formula, setFormula] = useState<{ tex: string; display: boolean } | null>(null);
  const [table, setTable] = useState(false);
  const [over, setOver] = useState(false);
  useAutoGrow(ta, mode === 'edit' ? value : '');
  useEffect(() => {
    if (autoFocus) ta.current?.focus();
  }, [autoFocus]);

  /** Tanlangan joyga matn qo'yish (tanlov o'rnini bosadi). */
  const insert = (text: string, sel?: { start: number; end: number }, cursor?: [number, number]) => {
    const el = ta.current;
    const v = latest.current;
    const start = Math.min(sel?.start ?? el?.selectionStart ?? v.length, v.length);
    const end = Math.min(sel?.end ?? el?.selectionEnd ?? v.length, v.length);
    const next = v.slice(0, start) + text + v.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const a = start + (cursor ? cursor[0] : text.length);
      const b = start + (cursor ? cursor[1] : text.length);
      el.setSelectionRange(a, b);
    });
  };
  const wrap = (mark: string) => {
    const el = ta.current;
    if (!el) return;
    const v = latest.current;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const inner = v.slice(s, e) || 'matn';
    insert(`${mark}${inner}${mark}`, { start: s, end: e }, [mark.length, mark.length + inner.length]);
  };
  const block = (md: string, sel?: { start: number; end: number }) => {
    const v = latest.current;
    const at = Math.min(sel?.start ?? ta.current?.selectionStart ?? v.length, v.length);
    const before = v.slice(0, at);
    const pre = !before || before.endsWith('\n') ? '' : '\n';
    const after = v.slice(sel?.end ?? at);
    const post = after.startsWith('\n') || !after ? '' : '\n';
    insert(`${pre}${md}${post}`, sel ?? { start: at, end: at });
  };
  const uploadMany = async (files: File[], sel?: { start: number; end: number }) => {
    if (!files.length) return;
    setMode('edit');
    const pos = sel ?? { start: ta.current?.selectionStart ?? latest.current.length, end: ta.current?.selectionEnd ?? latest.current.length };
    setBusy((n) => n + files.length);
    const ids: string[] = [];
    for (const f of files) {
      try {
        ids.push((await uploadImage(f)).id);
      } catch (e) {
        toast.error(e);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (ids.length) block(ids.map((i) => imageMd(i)).join('\n'), pos);
  };
  const openFormula = () => {
    const el = ta.current;
    const sel = el ? latest.current.slice(el.selectionStart, el.selectionEnd) : '';
    const m = /^\$\$?([\s\S]*?)\$?\$$/.exec(sel.trim());
    setFormula({ tex: m ? m[1] : sel, display: sel.trim().startsWith('$$') });
  };
  const savedSel = useRef<{ start: number; end: number } | null>(null);
  const remember = () => {
    const el = ta.current;
    savedSel.current = el ? { start: el.selectionStart, end: el.selectionEnd } : null;
  };

  const showPreview = mode === 'edit' && preview !== 'never' && value.trim() && (preview === 'always' || RICH_RE.test(value));
  const compact = toolbar === 'compact';

  return (
    <div className={`rf rf-${size}${over ? ' is-over' : ''}${invalid ? ' is-invalid' : ''} ${className ?? ''}`}>
      {toolbar && (
        <div className="rf-bar" role="toolbar" aria-label={label ? `${label}: asboblar` : 'Matn asboblari'}>
          {!compact && (
            <>
              <Segmented
                size="sm"
                value={mode}
                onChange={setMode}
                aria-label="Rejim"
                options={[
                  { value: 'edit', label: 'Matn' },
                  { value: 'view', label: "Ko'rinish" },
                ]}
              />
              <span className="rf-sep" />
            </>
          )}
          <button type="button" className="rf-b" title="Qalin (Ctrl+B)" aria-label="Qalin" onMouseDown={(e) => e.preventDefault()} onClick={() => (setMode('edit'), wrap('**'))}>
            <b>B</b>
          </button>
          <button type="button" className="rf-b" title="Kursiv (Ctrl+I)" aria-label="Kursiv" onMouseDown={(e) => e.preventDefault()} onClick={() => (setMode('edit'), wrap('*'))}>
            <i>I</i>
          </button>
          <button type="button" className="rf-b" title="Formula (Ctrl+M)" onClick={() => (remember(), openFormula())}>
            Formula
          </button>
          <button type="button" className="rf-b" title="Rasm: tanlang, sudrab tashlang yoki Ctrl+V" onClick={async () => (remember(), uploadMany(await pickFiles(IMAGE_ACCEPT, true), savedSel.current ?? undefined))}>
            Rasm
          </button>
          {!compact && (
            <button type="button" className="rf-b" title="Jadval" onClick={() => (remember(), setTable(true))}>
              Jadval
            </button>
          )}
          {busy > 0 && <span className="rf-busy">Rasm yuklanmoqda…</span>}
        </div>
      )}
      {mode === 'edit' ? (
        <textarea
          ref={ta}
          id={id}
          className="rf-ta"
          value={value}
          rows={minRows}
          placeholder={placeholder}
          aria-label={label}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.key.toLowerCase() === 'b') (e.preventDefault(), wrap('**'));
            else if (mod && e.key.toLowerCase() === 'i') (e.preventDefault(), wrap('*'));
            else if (mod && e.key.toLowerCase() === 'm') (e.preventDefault(), remember(), openFormula());
            else onKeyDown?.(e);
          }}
          onPaste={(e) => {
            const imgs = clipboardImages(e.clipboardData);
            if (!imgs.length) return;
            e.preventDefault();
            void uploadMany(imgs);
          }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) (e.preventDefault(), setOver(true));
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            setOver(false);
            const imgs = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
            if (!imgs.length) return;
            e.preventDefault();
            void uploadMany(imgs);
          }}
        />
      ) : (
        <div className="rf-view" role="button" tabIndex={0} aria-label="Tahrirlash uchun bosing" onClick={() => setMode('edit')} onKeyDown={(e) => e.key === 'Enter' && setMode('edit')}>
          {value.trim() ? <Rich text={value} /> : <span className="mut">{placeholder ?? "Bo'sh"}</span>}
        </div>
      )}
      {showPreview && (
        <div className="rf-prev" aria-label="Ko'rinishi">
          <Rich text={value} />
        </div>
      )}
      {hint && <div className="rf-hint">{hint}</div>}
      <FormulaModal
        open={!!formula}
        init={formula}
        onClose={() => setFormula(null)}
        onInsert={(tex, display) => {
          setFormula(null);
          setMode('edit');
          const sel = savedSel.current ?? undefined;
          if (display) block(`$$${tex}$$`, sel);
          else insert(`$${tex}$`, sel);
        }}
      />
      <TableModal
        open={table}
        onClose={() => setTable(false)}
        onInsert={(md) => {
          setTable(false);
          setMode('edit');
          block(md, savedSel.current ?? undefined);
        }}
      />
    </div>
  );
}

// ───────────── Formula oynasi ─────────────
const SNIPS: { label: string; tex: string; cur?: number }[] = [
  { label: 'a/b', tex: '\\frac{}{}', cur: 6 },
  { label: '√', tex: '\\sqrt{}', cur: 6 },
  { label: 'ⁿ√', tex: '\\sqrt[n]{}', cur: 9 },
  { label: 'x²', tex: '^{2}' },
  { label: 'xⁿ', tex: '^{}', cur: 2 },
  { label: 'xₙ', tex: '_{}', cur: 2 },
  { label: '≤', tex: '\\le ' },
  { label: '≥', tex: '\\ge ' },
  { label: '≠', tex: '\\ne ' },
  { label: '±', tex: '\\pm ' },
  { label: '·', tex: '\\cdot ' },
  { label: '×', tex: '\\times ' },
  { label: '÷', tex: '\\div ' },
  { label: 'π', tex: '\\pi ' },
  { label: '∞', tex: '\\infty ' },
  { label: 'α', tex: '\\alpha ' },
  { label: 'β', tex: '\\beta ' },
  { label: '°', tex: '^\\circ ' },
  { label: '∠', tex: '\\angle ' },
  { label: '△', tex: '\\triangle ' },
  { label: 'log', tex: '\\log_{}', cur: 6 },
  { label: 'sin', tex: '\\sin ' },
  { label: 'cos', tex: '\\cos ' },
  { label: '∑', tex: '\\sum_{i=1}^{n} ' },
  { label: '∫', tex: '\\int_{a}^{b} ' },
  { label: '|x|', tex: '\\left| \\right|', cur: 7 },
  { label: '( )', tex: '\\left( \\right)', cur: 7 },
  { label: '{ tizim', tex: '\\begin{cases}  \\\\  \\end{cases}', cur: 14 },
];

function FormulaModal({ open, init, onClose, onInsert }: { open: boolean; init: { tex: string; display: boolean } | null; onClose: () => void; onInsert: (tex: string, display: boolean) => void }) {
  const [tex, setTex] = useState('');
  const [display, setDisplay] = useState<'inline' | 'display'>('inline');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (open) {
      setTex(init?.tex ?? '');
      setDisplay(init?.display ? 'display' : 'inline');
    }
  }, [open, init]);
  const snip = (s: (typeof SNIPS)[number]) => {
    const el = ref.current;
    const a = el?.selectionStart ?? tex.length;
    const b = el?.selectionEnd ?? tex.length;
    setTex(tex.slice(0, a) + s.tex + tex.slice(b));
    requestAnimationFrame(() => {
      el?.focus();
      const p = a + (s.cur ?? s.tex.length);
      el?.setSelectionRange(p, p);
    });
  };
  let html = '';
  try {
    html = tex.trim() ? renderMath(tex, display === 'display') : '';
  } catch {
    html = '';
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Formula"
      size="md"
      footer={
        <>
          <Button kind="well" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="ink" disabled={!tex.trim()} onClick={() => onInsert(tex.trim(), display === 'display')}>
            Qo'yish
          </Button>
        </>
      }
    >
      <div className="stack12">
        <Segmented
          value={display}
          onChange={setDisplay}
          aria-label="Joylashuv"
          options={[
            { value: 'inline', label: 'Matn ichida' },
            { value: 'display', label: 'Alohida qatorda' },
          ]}
        />
        <div className="snips" role="group" aria-label="Tez qo'shish">
          {SNIPS.map((s) => (
            <button key={s.label} type="button" className="snip" onClick={() => snip(s)} title={s.tex}>
              {s.label}
            </button>
          ))}
        </div>
        <textarea
          ref={ref}
          data-autofocus
          className="mono"
          value={tex}
          onChange={(e) => setTex(e.target.value)}
          placeholder="LaTeX: \frac{a}{b}, x^2, \sqrt{x}"
          aria-label="LaTeX"
          rows={3}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && tex.trim()) (e.preventDefault(), onInsert(tex.trim(), display === 'display'));
          }}
        />
        <div className="formula-prev" aria-live="polite">
          {html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <span className="mut">Formula shu yerda ko'rinadi</span>}
        </div>
        <p className="small mut">Ctrl+Enter — qo'yish. Matnda formula $…$ (matn ichida) yoki $$…$$ (alohida qatorda) ko'rinishida saqlanadi.</p>
      </div>
    </Modal>
  );
}

// ───────────── Jadval oynasi ─────────────
function TableModal({ open, onClose, onInsert }: { open: boolean; onClose: () => void; onInsert: (md: string) => void }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [cells, setCells] = useState<string[][]>([]);
  useEffect(() => {
    if (open) setCells([]);
  }, [open]);
  const get = (r: number, c: number) => cells[r]?.[c] ?? '';
  const set = (r: number, c: number, v: string) =>
    setCells((x) => {
      const n = x.map((row) => [...row]);
      while (n.length <= r) n.push([]);
      n[r][c] = v;
      return n;
    });
  const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const md = () => {
    const line = (r: number) => `| ${Array.from({ length: cols }, (_, c) => esc(get(r, c)) || ' ').join(' | ')} |`;
    return [line(0), `|${Array.from({ length: cols }, () => '---').join('|')}|`, ...Array.from({ length: rows - 1 }, (_, i) => line(i + 1))].join('\n');
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Jadval"
      size="lg"
      footer={
        <>
          <Button kind="well" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="ink" onClick={() => onInsert(md())}>
            Qo'yish
          </Button>
        </>
      }
    >
      <div className="stack12">
        <div className="row gap16 wrap">
          <div className="row gap8">
            <span className="field-l">Qatorlar</span>
            <Stepper value={rows} onChange={setRows} min={2} max={12} size="sm" aria-label="Qatorlar soni" />
          </div>
          <div className="row gap8">
            <span className="field-l">Ustunlar</span>
            <Stepper value={cols} onChange={setCols} min={1} max={8} size="sm" aria-label="Ustunlar soni" />
          </div>
        </div>
        <div className="tbl-ed" style={{ gridTemplateColumns: `repeat(${cols}, minmax(80px, 1fr))` }}>
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => (
              <input key={`${r}-${c}`} className={r === 0 ? 'is-head' : undefined} value={get(r, c)} onChange={(e) => set(r, c, e.target.value)} placeholder={r === 0 ? `Sarlavha ${c + 1}` : ''} aria-label={`${r + 1}-qator, ${c + 1}-ustun`} />
            )),
          )}
        </div>
        <p className="small mut">Birinchi qator — sarlavha. Katakda formula ham yozish mumkin: $x^2$. Keyin matnda tahrirlash mumkin.</p>
      </div>
    </Modal>
  );
}
