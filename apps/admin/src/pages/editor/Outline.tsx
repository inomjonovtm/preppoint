import { useState, type DragEvent } from 'react';
import type { Ed } from './types';
import { plain, TYPE_LABEL } from './model';
import type { QuestionType } from '@marra/shared';

type Hint = { qk?: string; sk: string; pos: 'before' | 'after' | 'start' } | null;

/** Chap panel: test → bloklar → savollar. Bosish — tanlash, sudrash — tartib, Alt+↑/↓ — surish. */
export function Outline({ ed }: { ed: Ed }) {
  const { t, sel } = ed;
  const [drag, setDrag] = useState<string | null>(null);
  const [hint, setHint] = useState<Hint>(null);
  const total = t.sections.reduce((s, x) => s + x.questions.length, 0);
  const bad = new Set(ed.issues.filter((i) => i.qk && !i.soft).map((i) => i.qk)).size;
  const curSi = sel.kind === 'block' ? t.sections.findIndex((s) => s._k === sel.k) : sel.kind === 'q' ? ed.findQ(sel.k)?.si ?? -1 : t.sections.length - 1;
  const cur = t.sections[curSi] ?? t.sections[t.sections.length - 1];

  const over = (e: DragEvent, h: NonNullable<Hint>) => {
    if (!drag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (hint?.qk !== h.qk || hint?.pos !== h.pos || hint?.sk !== h.sk) setHint(h);
  };
  const drop = (e: DragEvent) => {
    if (!drag || !hint) return;
    e.preventDefault();
    e.stopPropagation();
    ed.dropQ(drag, hint);
    setDrag(null);
    setHint(null);
  };
  const end = () => {
    setDrag(null);
    setHint(null);
  };

  return (
    <nav className="ed-out" aria-label="Savollar ro'yxati">
      <button type="button" className={`ot${sel.kind === 'test' ? ' is-on' : ''}`} onClick={() => ed.select({ kind: 'test' })}>
        <span className="ot-t">{t.title || 'Nomsiz test'}</span>
        <span className="ot-m">
          {total} savol
          {bad > 0 ? <> · <span className="txt-bad">{bad} tasi to'ldirilmagan</span></> : total > 0 ? " · hammasi to'ldirilgan" : ''}
        </span>
      </button>

      {t.sections.map((s, si) => {
        const first = ed.numOf.get(s.questions[0]?._k ?? '') ?? 0;
        const last = ed.numOf.get(s.questions[s.questions.length - 1]?._k ?? '') ?? 0;
        return (
          <div key={s._k} className="blk-g" onDragOver={(e) => !s.questions.length && over(e, { sk: s._k, pos: 'start' })} onDrop={drop}>
            <button
              type="button"
              className={`blk${sel.kind === 'block' && sel.k === s._k ? ' is-on' : ''}${hint && !hint.qk && hint.sk === s._k ? ' is-drop' : ''}`}
              onClick={() => ed.select({ kind: 'block', k: s._k })}
              onDragOver={(e) => over(e, { sk: s._k, pos: 'start' })}
              onDrop={drop}
            >
              <span className="blk-t">
                Blok {si + 1} · {s.title || 'nomsiz'}
              </span>
              <span className="blk-n">{s.questions.length ? (first === last ? first : `${first}–${last}`) : '—'}</span>
              {(s.passage?.body || s.audioMediaId) && (
                <span className="blk-tags">
                  {s.passage?.body && <i>matn</i>}
                  {s.audioMediaId && <i>audio</i>}
                </span>
              )}
            </button>
            {s.questions.map((q) => {
              const n = ed.numOf.get(q._k) ?? 0;
              const st = ed.qStatus(q._k);
              const label = plain(q.prompt, 46);
              const h = hint?.qk === q._k ? ` drop-${hint.pos}` : '';
              return (
                <button
                  key={q._k}
                  type="button"
                  draggable
                  className={`oq${sel.kind === 'q' && sel.k === q._k ? ' is-on' : ''}${drag === q._k ? ' is-drag' : ''}${h}`}
                  aria-current={sel.kind === 'q' && sel.k === q._k ? 'true' : undefined}
                  aria-label={`${n}-savol, ${TYPE_LABEL[q.type as QuestionType] ?? q.type}${st === 'warn' ? ", to'ldirilmagan" : ''}. ${label}`}
                  onClick={() => ed.select({ kind: 'q', k: q._k })}
                  onKeyDown={(e) => {
                    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                      e.preventDefault();
                      ed.moveQ(q._k, e.key === 'ArrowUp' ? -1 : 1);
                      requestAnimationFrame(() => (document.querySelector('.oq.is-on') as HTMLElement | null)?.focus());
                    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      const all = Array.from(document.querySelectorAll<HTMLElement>('.ed-out .oq'));
                      const i = all.indexOf(e.currentTarget);
                      all[i + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
                    }
                  }}
                  onDragStart={(e) => {
                    setDrag(q._k);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', `${n}`);
                  }}
                  onDragEnd={end}
                  onDragOver={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    over(e, { qk: q._k, sk: s._k, pos: e.clientY < r.top + r.height / 2 ? 'before' : 'after' });
                  }}
                  onDrop={drop}
                >
                  <span className="oq-n">{n}</span>
                  <span className={`oq-t${label ? '' : ' mut'}`}>{label || "Bo'sh savol"}</span>
                  <span className={`sdot sdot-${st}`} aria-hidden="true" />
                </button>
              );
            })}
            {s.questions.length === 0 && <div className={`oq-empty${hint && !hint.qk && hint.sk === s._k ? ' is-drop' : ''}`}>Savol yo'q — qo'shing yoki shu yerga sudrang</div>}
          </div>
        );
      })}

      <div className="ot-add">
        <button type="button" className="addq" onClick={() => ed.addQ()}>
          Savol qo'shish
        </button>
        <button type="button" className="addq addq-soft" onClick={ed.addS}>
          Blok qo'shish
          <small>matn, rasm yoki audio atrofida</small>
        </button>
        {cur && (
          <button type="button" className="addq addq-soft" onClick={() => ed.openAi(cur._k)}>
            AI bilan yaratish
            <small>Blok {t.sections.indexOf(cur) + 1} ga savollar</small>
          </button>
        )}
      </div>
      <p className="ot-help">Sudrab tartiblang · Alt+↑/↓ — surish · Ctrl+S — saqlash</p>
    </nav>
  );
}
