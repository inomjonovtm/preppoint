import { useState, type DragEvent } from 'react';
import type { QuestionType } from '@marra/shared';
import type { Ed } from './types';
import { VARIANT_LABEL, plain, stageGroups, stageRuns, type ES, TYPE_LABEL } from './model';

type Hint = { qk?: string; sk: string; pos: 'before' | 'after' | 'start' } | null;

/**
 * Chap panel: test → bosqichlar → bloklar → savollar. Ketma-ket formatda bloklar bosqich bo'yicha guruhlanadi,
 * SAT adaptiv 2-modulning oson / qiyin variantlari yonma-yon. Bosish — tanlash, sudrash — tartib, Alt+↑/↓ — surish.
 */
export function Outline({ ed }: { ed: Ed }) {
  const { t, sel } = ed;
  const [drag, setDrag] = useState<string | null>(null);
  const [hint, setHint] = useState<Hint>(null);
  const total = t.sections.reduce((s, x) => s + x.questions.length, 0);
  const bad = new Set(ed.issues.filter((i) => i.qk && !i.soft).map((i) => i.qk)).size;
  const curSi = sel.kind === 'block' ? t.sections.findIndex((s) => s._k === sel.k) : sel.kind === 'q' ? ed.findQ(sel.k)?.si ?? -1 : t.sections.length - 1;
  const cur = t.sections[curSi] ?? t.sections[t.sections.length - 1];
  const staged = t.format !== 'standard';
  const groups = stageGroups(t);
  const groupOf = (stage: number) => groups.find((g) => g.stage === stage);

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
  const dragProps = (qk: string, n: number, s: ES, horizontal = false) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      setDrag(qk);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `${n}`);
    },
    onDragEnd: end,
    onDragOver: (e: DragEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const first = horizontal ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
      over(e, { qk, sk: s._k, pos: first ? 'before' : 'after' });
    },
    onDrop: drop,
  });
  const range = (s: ES) => {
    const first = ed.numOf.get(s.questions[0]?._k ?? '') ?? 0;
    const last = ed.numOf.get(s.questions[s.questions.length - 1]?._k ?? '') ?? 0;
    return s.questions.length ? (first === last ? String(first) : `${first}–${last}`) : '—';
  };

  /** Oddiy blok: sarlavha + savollar qatori. */
  const block = (s: ES, si: number) => (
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
        <span className="blk-n">{range(s)}</span>
        {(s.passage?.body || s.audioMediaId || s.skill || s.minutes) && (
          <span className="blk-tags">
            {s.skill && <i>{s.skill}</i>}
            {s.passage?.body && <i>{s.skill === 'listening' ? 'transkript' : 'matn'}</i>}
            {s.audioMediaId && <i>audio</i>}
            {s.minutes ? <i>{s.minutes} daq</i> : null}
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
            className={`oq${sel.kind === 'q' && sel.k === q._k ? ' is-on' : ''}${drag === q._k ? ' is-drag' : ''}${h}`}
            aria-current={sel.kind === 'q' && sel.k === q._k ? 'true' : undefined}
            aria-label={`${n}-savol, ${TYPE_LABEL[q.type as QuestionType] ?? q.type}${q.scored ? '' : ', pretest'}${st === 'warn' ? ", to'ldirilmagan" : ''}. ${label}`}
            onClick={() => ed.select({ kind: 'q', k: q._k })}
            onKeyDown={(e) => keyNav(e, ed, q._k)}
            {...dragProps(q._k, n, s)}
          >
            <span className={`oq-n${q.scored ? '' : ' is-pre'}`}>{n}</span>
            <span className={`oq-t${label ? '' : ' mut'}`}>{label || "Bo'sh savol"}</span>
            <span className={`sdot sdot-${st}`} aria-hidden="true" />
          </button>
        );
      })}
      {s.questions.length === 0 && <div className={`oq-empty${hint && !hint.qk && hint.sk === s._k ? ' is-drop' : ''}`}>Savol yo'q — qo'shing yoki shu yerga sudrang</div>}
    </div>
  );

  /** Adaptiv variant ustuni: ixcham blok sarlavhasi + raqamli kataklar. */
  const variantCol = (items: { s: ES; si: number }[], v: 'easy' | 'hard') => (
    <div className={`vp-col vp-${v}`}>
      <span className="vp-l">{VARIANT_LABEL[v]}</span>
      {items.length === 0 && <span className="vp-none">Blok yo'q</span>}
      {items.map(({ s, si }) => (
        <div key={s._k} className="vp-b" onDragOver={(e) => over(e, { sk: s._k, pos: 'start' })} onDrop={drop}>
          <button type="button" className={`vp-h${sel.kind === 'block' && sel.k === s._k ? ' is-on' : ''}${hint && !hint.qk && hint.sk === s._k ? ' is-drop' : ''}`} onClick={() => ed.select({ kind: 'block', k: s._k })} title={`Blok ${si + 1} · ${s.title}`}>
            <span className="vp-t">{s.title || `Blok ${si + 1}`}</span>
            <span className="vp-m">
              {s.questions.length} savol{s.minutes ? ` · ${s.minutes} daq` : ''}
            </span>
          </button>
          <div className="vp-q">
            {s.questions.map((q) => {
              const n = ed.numOf.get(q._k) ?? 0;
              const st = ed.qStatus(q._k);
              const h = hint?.qk === q._k ? ` drop-${hint.pos}` : '';
              return (
                <button
                  key={q._k}
                  type="button"
                  className={`oqt oqt-${st}${sel.kind === 'q' && sel.k === q._k ? ' is-on' : ''}${q.scored ? '' : ' is-pre'}${drag === q._k ? ' is-drag' : ''}${h}`}
                  aria-current={sel.kind === 'q' && sel.k === q._k ? 'true' : undefined}
                  aria-label={`${n}-savol, ${VARIANT_LABEL[v].toLowerCase()} variant${q.scored ? '' : ', pretest'}${st === 'warn' ? ", to'ldirilmagan" : ''}`}
                  title={plain(q.prompt, 80) || "Bo'sh savol"}
                  onClick={() => ed.select({ kind: 'q', k: q._k })}
                  onKeyDown={(e) => keyNav(e, ed, q._k)}
                  {...dragProps(q._k, n, s, true)}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <nav className="ed-out" aria-label="Savollar ro'yxati">
      <button type="button" className={`ot${sel.kind === 'test' ? ' is-on' : ''}`} onClick={() => ed.select({ kind: 'test' })}>
        <span className="ot-t">{t.title || 'Nomsiz test'}</span>
        <span className="ot-m">
          {total} savol
          {bad > 0 ? (
            <>
              {' '}
              · <span className="txt-bad">{bad} tasi to'ldirilmagan</span>
            </>
          ) : total > 0 ? " · hammasi to'ldirilgan" : ''}
        </span>
      </button>

      {staged
        ? stageRuns(t).map((r) => {
            if (r.stage === null) return r.items.map(({ s, si }) => <div key={s._k} className="stg-g stg-solo">{block(s, si)}</div>);
            const g = groupOf(r.stage);
            const plainItems = r.items.filter(({ s }) => !s.variant || t.format !== 'sat_adaptive');
            const easy = t.format === 'sat_adaptive' ? r.items.filter(({ s }) => s.variant === 'easy') : [];
            const hard = t.format === 'sat_adaptive' ? r.items.filter(({ s }) => s.variant === 'hard') : [];
            return (
              <div key={`${r.stage}:${r.items[0].s._k}`} className="stg-g">
                <div className="stg-h">
                  <span className="stg-no">{r.stage}</span>
                  <span className="stg-tt">{g?.title ?? `${r.stage}-bosqich`}</span>
                  <span className="stg-mm">{g?.minutes ? `${g.minutes} daq` : 'vaqtsiz'}</span>
                </div>
                {plainItems.map(({ s, si }) => block(s, si))}
                {(easy.length > 0 || hard.length > 0) && (
                  <div className="vp" role="group" aria-label={`${r.stage}-bosqich: oson va qiyin variantlar`}>
                    {variantCol(easy, 'easy')}
                    {variantCol(hard, 'hard')}
                  </div>
                )}
                {g && g.breakAfter > 0 && <div className="stg-br">Tanaffus · {g.breakAfter} daqiqa</div>}
              </div>
            );
          })
        : t.sections.map((s, si) => block(s, si))}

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

function keyNav(e: React.KeyboardEvent<HTMLButtonElement>, ed: Ed, qk: string) {
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    ed.moveQ(qk, e.key === 'ArrowUp' ? -1 : 1);
    requestAnimationFrame(() => (document.querySelector('.ed-out [aria-current="true"]') as HTMLElement | null)?.focus());
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const all = Array.from(document.querySelectorAll<HTMLElement>('.ed-out .oq, .ed-out .oqt'));
    const i = all.indexOf(e.currentTarget);
    all[i + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
  }
}
