import { useMemo, useState } from 'react';
import type { QuestionType } from '@marra/shared';
import { Segmented, Select, Stepper, Toggle } from '../../controls';
import { RichField } from '../../RichField';
import { Button } from '../../ui';
import { DOMAIN_LABEL, SAT_DOMAINS, checkBlueprint, type BpIssue } from './blueprint';
import { DIFF_LABEL, SCORE_KEYS, SKILL_LABEL, TYPE_HINT, TYPE_LABEL } from './model';
import { ScoreTable } from './Parts';
import type { Ed } from './types';

const TYPES = Object.keys(TYPE_LABEL) as QuestionType[];

export function Side({ ed }: { ed: Ed }) {
  return (
    <aside className="ed-side" aria-label="Sozlamalar">
      {ed.sel.kind === 'q' && <QuestionSide ed={ed} k={ed.sel.k} />}
      {ed.sel.kind === 'block' && <BlockSide ed={ed} k={ed.sel.k} />}
      {ed.sel.kind === 'test' && <TestSide ed={ed} />}
      <div className="sd-foot">
        <BlueprintCheck ed={ed} />
        <Readiness ed={ed} />
      </div>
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
        <div className="lbl" id="sd-diff">
          Qiyinlik
        </div>
        <Segmented
          className="seg-fill"
          value={String(q.difficulty ?? 2) as '1' | '2' | '3'}
          onChange={(v) => ed.setQ(k, { difficulty: Number(v) })}
          aria-labelledby="sd-diff"
          options={(['1', '2', '3'] as const).map((v) => ({ value: v, label: DIFF_LABEL[Number(v)] }))}
        />
        <span className="hint">Reja o'quvchiga savollarni osondan qiyinga qarab beradi.</span>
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
      <DomainField ed={ed} k={k} />
      <div className="sd">
        <div className="lbl">Ball</div>
        <Stepper value={q.points} onChange={(v) => ed.setQ(k, { points: v })} min={1} max={100} aria-label="Ball" />
      </div>
      <div className="sd">
        <Toggle
          checked={!q.scored}
          onChange={(v) => ed.setQ(k, { scored: !v })}
          label="Pretest — baholanmaydi"
          hint={q.scored ? "Sinov savoli ballga kirmaydi va o'quvchiga belgilanmaydi" : 'Ballga kirmaydi. SAT: har modulda 2 ta'}
        />
      </div>
      <div className="sd">
        <div className="lbl">Izoh (Pro foydalanuvchiga)</div>
        <RichField key={`e${k}`} value={q.explanation} onChange={(v) => ed.setQ(k, { explanation: v })} size="sm" minRows={3} toolbar="compact" label="Izoh" placeholder="Yechim yoki qoida: natijada ko'rinadi" />
      </div>
    </>
  );
}

/** Domen: SAT — ro'yxatdan (blok ball kalitiga qarab), boshqa imtihonlar — erkin yorliq. */
function DomainField({ ed, k }: { ed: Ed; k: string }) {
  const f = ed.findQ(k);
  if (!f) return null;
  const { q, s } = f;
  if (ed.t.examCode === 'sat') {
    const keys: readonly string[] = s.scoreKey === 'rw' ? SAT_DOMAINS.rw : s.scoreKey === 'math' ? SAT_DOMAINS.math : [...SAT_DOMAINS.rw, ...SAT_DOMAINS.math];
    const known = !q.domain || keys.includes(q.domain);
    return (
      <div className="sd">
        <div className="lbl" id="sd-dom">
          Domen
        </div>
        <Select
          value={q.domain ?? ''}
          onChange={(v) => ed.setQ(k, { domain: v || null })}
          aria-labelledby="sd-dom"
          invalid={!known}
          options={[
            { value: '', label: 'Belgilanmagan', text: 'Belgilanmagan' },
            ...keys.map((d) => ({ value: d, label: DOMAIN_LABEL[d] ?? d })),
            ...(!known && q.domain ? [{ value: q.domain, label: q.domain, hint: "boshqa bo'lim domeni" }] : []),
          ]}
        />
        <span className="hint">{s.scoreKey ? `${s.scoreKey === 'rw' ? 'Reading & Writing' : 'Math'} domenlari — andoza har modulda tekshiradi.` : "Blokda ball kaliti (Math yoki R&W) tanlansa, ro'yxat qisqaradi."}</span>
      </div>
    );
  }
  return (
    <label className="sd">
      <span className="lbl">Domen yoki ko'nikma</span>
      <input className="sd-in" value={q.domain ?? ''} onChange={(e) => ed.setQ(k, { domain: e.target.value.trim() ? e.target.value : null })} placeholder="Ixtiyoriy: masalan, inference" maxLength={60} />
    </label>
  );
}

const SKILL_OPTS = [{ value: '', label: "Yo'q", text: "Yo'q" }, ...Object.entries(SKILL_LABEL).map(([value, label]) => ({ value, label }))];

function BlockSide({ ed, k }: { ed: Ed; k: string }) {
  const si = ed.t.sections.findIndex((s) => s._k === k);
  const s = ed.t.sections[si];
  if (!s) return null;
  const keys = SCORE_KEYS[ed.t.examCode] ?? [];
  const staged = ed.t.format !== 'standard';
  const listening = s.skill === 'listening' || s.scoreKey === 'listening';
  const nextStage = Math.max(0, ...ed.t.sections.map((x) => x.stage ?? 0)) + 1;
  return (
    <>
      <div className="sd">
        <div className="lbl">Blok vaqti</div>
        <Toggle
          checked={s.minutes !== null}
          onChange={(v) => ed.setSec(k, { minutes: v ? s.minutes ?? 20 : null })}
          label="Alohida vaqt"
          hint={s.minutes === null ? (staged ? "Bosqich vaqti bloklar vaqtidan yig'iladi" : 'Testning umumiy vaqti ichida') : undefined}
        />
        {s.minutes !== null && <Stepper value={s.minutes} onChange={(v) => ed.setSec(k, { minutes: v })} min={1} max={600} suffix="daqiqa" aria-label="Blok vaqti" />}
      </div>
      {staged && (
        <div className="sd">
          <div className="lbl">Bosqich</div>
          <Toggle
            checked={s.stage !== null}
            onChange={(v) => ed.setSec(k, { stage: v ? (si > 0 ? ed.t.sections[si - 1].stage ?? nextStage : 1) : null })}
            label="Bosqichga biriktirish"
            hint={s.stage === null ? "O'zi alohida bosqich bo'ladi" : 'Bir xil raqamli bloklar bitta taymer ostida'}
          />
          {s.stage !== null && <Stepper value={s.stage} onChange={(v) => ed.setSec(k, { stage: v })} min={0} max={100} aria-label="Bosqich raqami" suffix="-bosqich" />}
        </div>
      )}
      {ed.t.format === 'sat_adaptive' && (
        <div className="sd">
          <div className="lbl" id="sd-var">
            Adaptiv modul
          </div>
          <Segmented
            className="seg-fill"
            value={s.variant ?? ''}
            onChange={(v) => ed.setSec(k, { variant: (v || null) as 'easy' | 'hard' | null })}
            aria-labelledby="sd-var"
            options={[
              { value: '', label: '1-modul' },
              { value: 'easy', label: 'Oson' },
              { value: 'hard', label: 'Qiyin' },
            ]}
          />
          <span className="hint">2-modul: o'quvchi 1-modul natijasiga ko'ra oson yoki qiyin variantni oladi. Ikkalasi bir bosqich raqamida bo'lsin.</span>
        </div>
      )}
      <div className="sd">
        <div className="lbl" id="sd-skill">
          Ko'nikma
        </div>
        <Select
          value={s.skill ?? ''}
          onChange={(v) => ed.setSec(k, { skill: (v || null) as typeof s.skill, ...(v === 'listening' && ed.t.examCode === 'cefr' && s.audioPlays === 1 ? { audioPlays: 2 } : {}) })}
          aria-labelledby="sd-skill"
          options={SKILL_OPTS}
        />
        <span className="hint">IELTS va CEFR bo'limlari uchun. Listening blokida audio majburiy.</span>
      </div>
      {keys.length > 0 && (
        <div className="sd">
          <div className="lbl" id="sd-key">
            Ball kaliti
          </div>
          <Select value={s.scoreKey ?? ''} onChange={(v) => ed.setSec(k, { scoreKey: v || null })} aria-labelledby="sd-key" options={[{ value: '', label: "Yo'q", text: "Yo'q" }, ...keys]} />
          <span className="hint">Blok balli shu bo'lim bo'yicha jamlanadi (SAT: Math / R&W; IELTS: modul).</span>
        </div>
      )}
      {(listening || s.audioMediaId) && (
        <div className="sd">
          <div className="lbl">Audio necha marta eshittiriladi</div>
          <Stepper value={s.audioPlays} onChange={(v) => ed.setSec(k, { audioPlays: v })} min={1} max={5} suffix="marta" aria-label="Audio necha marta" />
          <span className="hint">IELTS — 1 marta, CEFR — 2 marta.</span>
        </div>
      )}
      <div className="sd">
        <Toggle
          checked={s.transcriptHidden || listening}
          disabled={listening}
          onChange={(v) => ed.setSec(k, { transcriptHidden: v })}
          label="Matnni o'quvchidan yashirish"
          hint={listening ? 'Listening blokida transkript doim yashirin' : s.transcriptHidden ? 'Matn faqat admin va TTS uchun' : "O'quvchi matnni savollar yonida ko'radi"}
        />
      </div>
      {staged && (
        <div className="sd">
          <div className="lbl">Keyin tanaffus</div>
          <Stepper value={s.breakAfter} onChange={(v) => ed.setSec(k, { breakAfter: v })} min={0} max={60} suffix="daqiqa" aria-label="Tanaffus, daqiqa" />
          <span className="hint">{s.breakAfter ? 'Bosqich tugagach tanaffus ekrani chiqadi' : "0 — tanaffus yo'q. SAT: RW dan keyin 10 daqiqa."}</span>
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
  const pretest = all.filter((q) => !q.scored).length;
  const diff = [1, 2, 3].map((d) => all.filter((q) => (q.difficulty ?? 2) === d).length);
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
          {pretest > 0 && (
            <span>
              pretest <b>{pretest}</b>
            </span>
          )}
        </div>
      )}
      {all.length > 0 && (
        <>
          <div className="diffbar" role="img" aria-label={`Qiyinlik: oson ${diff[0]}, o'rta ${diff[1]}, qiyin ${diff[2]}`}>
            {diff.map((n, i) => (n > 0 ? <i key={i} className={`diff-${i + 1}`} style={{ flexGrow: n }} /> : null))}
          </div>
          <div className="diff-l">
            {diff.map((n, i) => (
              <span key={i}>
                <i className={`diff-${i + 1}`} />
                {DIFF_LABEL[i + 1]} {n}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const goTo = (ed: Ed, i: { qk?: string; sk?: string; test?: boolean }) => (i.qk ? ed.select({ kind: 'q', k: i.qk }) : i.sk ? ed.select({ kind: 'block', k: i.sk }) : i.test ? ed.select({ kind: 'test' }) : undefined);

/** Imtihon andozasiga moslik (faqat to'liq mock). Nashrni to'xtatmaydi. */
function BlueprintCheck({ ed }: { ed: Ed }) {
  const [all, setAll] = useState(false);
  const r = useMemo(() => checkBlueprint(ed.t, ed.subjectSlug), [ed.t, ed.subjectSlug]);
  if (!r.name) return ed.t.kind === 'mock' && r.skip ? <div className="bp bp-skip">{r.skip}</div> : null;
  const errs = r.issues.filter((i) => !i.soft);
  const warns = r.issues.filter((i) => i.soft);
  const list: BpIssue[] = [...errs, ...warns];
  const shown = all ? list : list.slice(0, 6);
  return (
    <div className={`bp${errs.length ? '' : ' bp-ok'}`} aria-live="polite">
      <div className="bp-h">
        <b>{r.name} andozasi</b>
        <span className={`bp-n${errs.length ? ' is-bad' : ''}`}>{errs.length ? `${errs.length} ta farq` : 'mos'}</span>
      </div>
      {list.length === 0 && <p className="bp-t">Bosqichlar, savollar soni, vaqt va turlar haqiqiy imtihonga mos.</p>}
      {shown.map((i, n) => (
        <button key={n} type="button" className="check-i check-go" onClick={() => goTo(ed, i)} disabled={!i.qk && !i.sk && !i.test}>
          <i className={`sdot ${i.soft ? 'sdot-soft' : 'sdot-warn'}`} />
          <span>
            {i.text}
            {i.soft && <span className="mut"> · eslatma</span>}
          </span>
        </button>
      ))}
      {list.length > 6 && (
        <button type="button" className="bp-more" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? 'Qisqartirish' : `Yana ${list.length - 6} ta`}
        </button>
      )}
      {errs.length > 0 && <p className="bp-t">Nashrga to'sqinlik qilmaydi, lekin mock haqiqiy imtihondan farq qiladi.</p>}
    </div>
  );
}

function Readiness({ ed }: { ed: Ed }) {
  const block = ed.issues.filter((i) => !i.soft);
  const soft = ed.issues.filter((i) => i.soft);
  const total = ed.t.sections.reduce((s, x) => s + x.questions.length, 0);
  const badQ = new Set(block.filter((i) => i.qk).map((i) => i.qk)).size;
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
        <button key={n} type="button" className="check-i check-go" onClick={() => goTo(ed, i)} disabled={!i.qk && !i.sk && !i.test}>
          <i className={`sdot ${i.soft ? 'sdot-soft' : 'sdot-warn'}`} />
          <span>
            {i.text}
            {i.soft && <span className="mut"> · eslatma</span>}
          </span>
        </button>
      ))}
      {extra > 0 && <div className="check-i mut">yana {extra} ta…</div>}
      {ed.serverErrs.length > 0 && block.length === 0 && <div className="check-srv">Server rad etdi: {ed.serverErrs.slice(0, 4).join('; ')}</div>}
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
