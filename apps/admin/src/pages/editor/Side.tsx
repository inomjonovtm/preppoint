import type { QuestionType } from '@marra/shared';
import { Segmented, Select, Stepper, Toggle } from '../../controls';
import { RichField } from '../../RichField';
import { Button } from '../../ui';
import { SCORE_KEYS, TYPE_HINT, TYPE_LABEL } from './model';
import { ScoreTable } from './Parts';
import type { Ed } from './types';

const TYPES = Object.keys(TYPE_LABEL) as QuestionType[];

export function Side({ ed }: { ed: Ed }) {
  return (
    <aside className="ed-side" aria-label="Sozlamalar">
      {ed.sel.kind === 'q' && <QuestionSide ed={ed} k={ed.sel.k} />}
      {ed.sel.kind === 'block' && <BlockSide ed={ed} k={ed.sel.k} />}
      {ed.sel.kind === 'test' && <TestSide ed={ed} />}
      <Readiness ed={ed} />
    </aside>
  );
}

function QuestionSide({ ed, k }: { ed: Ed; k: string }) {
  const f = ed.findQ(k);
  if (!f) return null;
  const { q } = f;
  return (
    <>
      <div className="sd">
        <div className="lbl" id="sd-type">
          Savol turi
        </div>
        <Segmented variant="grid" cols={2} value={q.type as QuestionType} onChange={(v) => ed.setType(k, v)} options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} aria-labelledby="sd-type" />
        <span className="hint">{TYPE_HINT[q.type as QuestionType]}</span>
      </div>
      <div className="sd">
        <div className="lbl" id="sd-topic">
          Mavzu
        </div>
        <Select
          value={q.topicId ?? ''}
          onChange={(v) => ed.setQ(k, { topicId: v || null })}
          aria-labelledby="sd-topic"
          options={[{ value: '', label: 'Mavzusiz', text: 'Mavzusiz' }, ...ed.topics.map((x) => ({ value: x.id, label: x.title }))]}
        />
        {ed.topics.length === 0 && <span className="hint">Bu fanda mavzu yo'q — «Fanlar va mavzular» bo'limida qo'shing.</span>}
      </div>
      <div className="sd">
        <div className="lbl">Ball</div>
        <Stepper value={q.points} onChange={(v) => ed.setQ(k, { points: v })} min={1} max={10} aria-label="Ball" />
      </div>
      <div className="sd">
        <div className="lbl">Izoh (Pro foydalanuvchiga)</div>
        <RichField key={`e${k}`} value={q.explanation} onChange={(v) => ed.setQ(k, { explanation: v })} size="sm" minRows={3} toolbar="compact" label="Izoh" placeholder="Yechim yoki qoida: natijada ko'rinadi" />
      </div>
    </>
  );
}

function BlockSide({ ed, k }: { ed: Ed; k: string }) {
  const si = ed.t.sections.findIndex((s) => s._k === k);
  const s = ed.t.sections[si];
  if (!s) return null;
  const keys = SCORE_KEYS[ed.t.examCode] ?? [];
  return (
    <>
      <div className="sd">
        <div className="lbl">Blok vaqti</div>
        <Toggle checked={s.minutes !== null} onChange={(v) => ed.setSec(k, { minutes: v ? s.minutes ?? 20 : null })} label="Alohida vaqt" hint={s.minutes === null ? 'Testning umumiy vaqti ichida' : undefined} />
        {s.minutes !== null && <Stepper value={s.minutes} onChange={(v) => ed.setSec(k, { minutes: v })} min={1} max={600} suffix="daqiqa" aria-label="Blok vaqti" />}
      </div>
      {keys.length > 0 && (
        <div className="sd">
          <div className="lbl" id="sd-key">
            Ball kaliti
          </div>
          <Select value={s.scoreKey ?? ''} onChange={(v) => ed.setSec(k, { scoreKey: v || null })} aria-labelledby="sd-key" options={[{ value: '', label: 'Yo\'q', text: "Yo'q" }, ...keys]} />
          <span className="hint">Blok balli shu bo'lim bo'yicha jamlanadi (SAT: Math / R&W; IELTS: modul).</span>
        </div>
      )}
      <div className="sd">
        <div className="lbl">Blok ball jadvali</div>
        <ScoreTable value={s.scoreTable} onChange={(v) => ed.setSec(k, { scoreTable: v })} empty="Yo'q — umumiy jadval ishlatiladi" />
      </div>
      <div className="sd">
        <div className="lbl">Blok</div>
        <div className="row gap6 wrap">
          <Button kind="well" small disabled={si === 0} onClick={() => ed.moveS(k, -1)}>
            Yuqoriga
          </Button>
          <Button kind="well" small disabled={si === ed.t.sections.length - 1} onClick={() => ed.moveS(k, 1)}>
            Pastga
          </Button>
          <Button kind="danger" small disabled={ed.t.sections.length <= 1} onClick={() => ed.delS(k)}>
            O'chirish
          </Button>
        </div>
      </div>
    </>
  );
}

function TestSide({ ed }: { ed: Ed }) {
  const all = ed.t.sections.flatMap((s) => s.questions);
  const byType = TYPES.map((t) => [t, all.filter((q) => q.type === t).length] as const).filter(([, n]) => n);
  const points = all.reduce((s, q) => s + q.points, 0);
  return (
    <div className="sd">
      <div className="lbl">Umumiy</div>
      <div className="sum">
        <div>
          <b>{ed.t.sections.length}</b>
          <span>blok</span>
        </div>
        <div>
          <b>{all.length}</b>
          <span>savol</span>
        </div>
        <div>
          <b>{points}</b>
          <span>ball</span>
        </div>
      </div>
      {byType.length > 0 && (
        <div className="sum-types">
          {byType.map(([t, n]) => (
            <span key={t}>
              {TYPE_LABEL[t]} <b>{n}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Readiness({ ed }: { ed: Ed }) {
  const block = ed.issues.filter((i) => !i.soft);
  const soft = ed.issues.filter((i) => i.soft);
  const total = ed.t.sections.reduce((s, x) => s + x.questions.length, 0);
  const badQ = new Set(block.filter((i) => i.qk).map((i) => i.qk)).size;
  const go = (i: (typeof ed.issues)[number]) => (i.qk ? ed.select({ kind: 'q', k: i.qk }) : i.sk ? ed.select({ kind: 'block', k: i.sk }) : i.test ? ed.select({ kind: 'test' }) : undefined);
  const list = [...block, ...soft].slice(0, 8);
  const extra = block.length + soft.length - list.length;
  const published = ed.t.status === 'published';
  return (
    <div className="check" aria-live="polite">
      <b>Nashrga tayyorlik</b>
      {total > 0 && (
        <div className="check-i">
          <i className="sdot sdot-ok" />
          {total - badQ} savol tayyor
        </div>
      )}
      {list.map((i, n) => (
        <button key={n} type="button" className="check-i check-go" onClick={() => go(i)} disabled={!i.qk && !i.sk && !i.test}>
          <i className={`sdot ${i.soft ? 'sdot-soft' : 'sdot-warn'}`} />
          <span>
            {i.text}
            {i.soft && <span className="mut"> · eslatma</span>}
          </span>
        </button>
      ))}
      {extra > 0 && <div className="check-i mut">yana {extra} ta…</div>}
      {ed.serverErrs.length > 0 && block.length === 0 && (
        <div className="check-srv">
          Server rad etdi: {ed.serverErrs.slice(0, 4).join('; ')}
        </div>
      )}
      {published ? (
        <div className="row gap6 wrap">
          <span className="pub-on">Nashr qilingan</span>
          <Button kind="ghost" small onClick={() => void ed.unpublish()}>
            Nashrdan olish
          </Button>
        </div>
      ) : (
        <Button kind="ink" disabled={block.length > 0 || ed.saving} onClick={() => void ed.publish()} title={block.length ? 'Avval yuqoridagi muammolarni tuzating' : undefined}>
          {ed.dirty ? 'Saqlash va nashr qilish' : 'Nashr qilish'}
        </Button>
      )}
    </div>
  );
}
