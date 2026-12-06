import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { QuestionType } from '@marra/shared';
import { Modal, Segmented, Select, Stepper, Toggle } from '../../controls';
import { leaveTo } from '../../guard';
import { mediaUrl } from '../../media';
import { RichField } from '../../RichField';
import { SAT_ROUTING_DEFAULT } from '@marra/shared';
import { Badge, Button, EXAM_SHORT, Rich, examTone } from '../../ui';
import { AnswerEditor } from './Answers';
import { DIFF_LABEL, FORMAT_LABEL, KIND_LABEL, L, LETTERS, SKILL_LABEL, TYPE_LABEL, VARIANT_LABEL, plain, qIssues, splitOption, stageGroups, stageTitles, type EQ, type ES } from './model';
import { AudioSlot, ImageSlot, ScoreTable } from './Parts';
import type { Ed } from './types';

// ───────────── Yuqori panel ─────────────
export function TopBar({ ed, title, onPreview, extra }: { ed: Ed; title: ReactNode; onPreview?: () => void; extra?: ReactNode }) {
  const nav = useNavigate();
  const { t } = ed;
  return (
    <div className="cv-top">
      <div className="cv-top-t">
        <div className="crumb">
          <a
            href="/admin/tests"
            onClick={(e) => {
              e.preventDefault();
              void leaveTo(nav, '/tests');
            }}
          >
            Testlar
          </a>
          <span>/</span>
          {ed.examTitle}
          <span>/</span>
          {ed.subjectTitle}
        </div>
        <div className="cv-title-row">
          <div className="cv-title">{title}</div>
          <Segmented
            size="sm"
            className="cv-mode"
            value={ed.mode}
            onChange={ed.setMode}
            aria-label="Ko'rinish"
            options={[
              { value: 'edit', label: 'Tahrir' },
              { value: 'analysis', label: 'Tahlil' },
            ]}
          />
        </div>
      </div>
      <div className="cv-top-a">
        <Badge tone={examTone(t.examCode)}>{EXAM_SHORT[t.examCode] ?? t.examCode.toUpperCase()}</Badge>
        {t.status === 'published' ? <Badge tone="ink">nashr qilingan</Badge> : <Badge>qoralama</Badge>}
        {extra}
        <span className={`savest${ed.dirty ? ' is-dirty' : ''}`} aria-live="polite">
          <i />
          {ed.saving ? 'Saqlanmoqda…' : ed.dirty ? 'Saqlanmagan' : ed.savedAt ? 'Saqlandi' : 'Saqlangan'}
        </span>
        {onPreview && (
          <Button kind="well" onClick={onPreview}>
            Ko'rinishi
          </Button>
        )}
        <Button kind="ink" disabled={ed.saving || !ed.dirty} onClick={() => void ed.save()} title="Ctrl+S">
          Saqlash
        </Button>
      </div>
    </div>
  );
}

// ───────────── Savol ─────────────
export function QuestionCanvas({ ed, k }: { ed: Ed; k: string }) {
  const f = ed.findQ(k);
  const [prev, setPrev] = useState(false);
  if (!f) return null;
  const { q, s, si, qi } = f;
  const n = ed.numOf.get(k) ?? 0;
  const set = (p: Partial<EQ>) => ed.setQ(k, p);
  const iss = qIssues(q);
  const isFirst = si === 0 && qi === 0;
  const isLast = si === ed.t.sections.length - 1 && qi === s.questions.length - 1;
  return (
    <>
      <TopBar
        ed={ed}
        title={`${n}-savol`}
        onPreview={() => setPrev(true)}
        extra={
          <>
            <Badge tone="line">{TYPE_LABEL[q.type as QuestionType] ?? q.type}</Badge>
            {!q.scored && <Badge tone="line">pretest</Badge>}
            {(q.difficulty ?? 2) !== 2 && <Badge tone="line">{DIFF_LABEL[q.difficulty ?? 2].toLowerCase()}</Badge>}
          </>
        }
      />
      <div className="cv-body">
        {(s.passage?.body?.trim() || s.audioMediaId) && <BlockContext ed={ed} s={s} si={si} />}
        <section className="paper" aria-label={`${n}-savol`}>
          <div className="paper-h">
            <span className="lbl">Savol matni</span>
            <div className="row gap6 wrap">
              <Button kind="well" small disabled={isFirst} onClick={() => ed.moveQ(k, -1)} title="Alt+↑ ro'yxatda">
                Yuqoriga
              </Button>
              <Button kind="well" small disabled={isLast} onClick={() => ed.moveQ(k, 1)} title="Alt+↓ ro'yxatda">
                Pastga
              </Button>
              <Button kind="well" small onClick={() => ed.dupQ(k)}>
                Nusxa
              </Button>
              <Button kind="danger" small onClick={() => ed.delQ(k)}>
                O'chirish
              </Button>
            </div>
          </div>
          <RichField
            key={`p${k}`}
            value={q.prompt}
            onChange={(v) => set({ prompt: v })}
            size="lg"
            minRows={3}
            label="Savol matni"
            placeholder={q.type === 'tfng' || q.type === 'ynng' ? 'Tasdiq: The author visited Paris in 2010.' : 'Savol matnini yozing. Formula: $x^2 - 7x + 12 = 0$'}
          />
          <ImageSlot id={q.mediaId} onChange={(id) => set({ mediaId: id })} />
          <AnswerEditor key={`a${k}${q.type}`} q={q} onChange={set} exam={ed.t.examCode} />
          {iss.block.length > 0 && (
            <div className="qwarn" role="note">
              <i className="sdot sdot-warn" />
              Nashr uchun: {iss.block.join('; ')}
            </div>
          )}
        </section>
      </div>
      <PreviewModal open={prev} onClose={() => setPrev(false)} q={q} s={s} n={n} topic={ed.topics.find((x) => x.id === q.topicId)?.title} />
    </>
  );
}

function BlockContext({ ed, s, si }: { ed: Ed; s: ES; si: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ctx">
      <div className="ctx-h">
        <div>
          <b>
            Blok {si + 1} · {s.passage?.title || s.title}
          </b>
          <span className="mut small">
            {[s.passage?.body?.trim() && `matn, ${s.passage.body.length} belgi`, s.audioMediaId && 'audio', `${s.questions.length} savol`].filter(Boolean).join(' · ')}
          </span>
        </div>
        <div className="row gap6">
          {s.passage?.body?.trim() && (
            <Button kind="well" small onClick={() => setOpen(!open)} aria-expanded={open}>
              {open ? 'Matnni yopish' : "Matnni ko'rsatish"}
            </Button>
          )}
          <Button kind="ghost" small onClick={() => ed.select({ kind: 'block', k: s._k })}>
            Blokni tahrirlash
          </Button>
        </div>
      </div>
      {s.audioMediaId && open && <AudioSlotView id={s.audioMediaId} />}
      {open && s.passage?.body && (
        <div className="ctx-body">
          <Rich text={s.passage.body} />
        </div>
      )}
    </div>
  );
}
const AudioSlotView = ({ id }: { id: string }) => <AudioSlot id={id} onChange={() => undefined} />;

// ───────────── Blok ─────────────
const QUICK: QuestionType[] = ['single', 'multi', 'tfng', 'ynng', 'short', 'matching', 'writing', 'speaking'];

export function BlockCanvas({ ed, k }: { ed: Ed; k: string }) {
  const si = ed.t.sections.findIndex((s) => s._k === k);
  const s = ed.t.sections[si];
  if (!s) return null;
  const set = (p: Partial<ES>) => ed.setSec(k, p);
  const passage = s.passage ?? { title: '', body: '' };
  const setP = (p: Partial<{ title: string; body: string }>) => {
    const next = { ...passage, ...p };
    set({ passage: next.title || next.body ? next : null });
  };
  const listening = s.skill === 'listening' || s.scoreKey === 'listening';
  const tags = [
    s.stage !== null && ed.t.format !== 'standard' && `${s.stage}-bosqich`,
    s.variant && `${VARIANT_LABEL[s.variant].toLowerCase()} variant`,
    s.skill && SKILL_LABEL[s.skill],
  ].filter(Boolean) as string[];
  return (
    <>
      <TopBar
        ed={ed}
        title={`Blok ${si + 1}`}
        extra={tags.map((x) => (
          <Badge key={x} tone="line">
            {x}
          </Badge>
        ))}
      />
      <div className="cv-body">
        <section className="paper">
          <label className="field">
            <span className="field-l">Blok nomi</span>
            <input className="in-lg" value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder="Masalan: Reading Passage 1 yoki Chizma asosida" />
          </label>
          {listening ? (
            <>
              <div className="lbl-row">
                <span className="lbl">Transkript (audio matni)</span>
                <span className="hint">
                  O'quvchiga ko'rinmaydi. Har replika alohida qatorda, so'zlovchi belgisi bilan: <code>NARRATOR: You will hear…</code>, <code>A: Hello</code>, <code>B: Hi</code>. «Ovoz yaratish» shu matndan audio yasaydi.
                </span>
              </div>
              <textarea className="mono tts-ta" rows={12} value={passage.body} onChange={(e) => setP({ body: e.target.value, title: passage.title || s.title })} placeholder={'NARRATOR: You will hear a conversation between a student and a librarian.\nA: Good morning. I would like to renew these books.\nB: Of course. Can I see your card?'} aria-label="Transkript" />
            </>
          ) : (
            <>
              <div className="lbl-row">
                <span className="lbl">Umumiy matn (passage)</span>
                <span className="hint">Blokdagi barcha savollar shu matn, chizma yoki jadvalga tayanadi. {s.transcriptHidden ? "Bu blokda matn o'quvchidan yashirilgan." : "O'quvchi uni savollar yonida ko'radi."}</span>
              </div>
              <input value={passage.title} onChange={(e) => setP({ title: e.target.value })} placeholder="Matn sarlavhasi (masalan: The history of glass)" aria-label="Matn sarlavhasi" />
              <RichField key={`b${k}`} value={passage.body} onChange={(v) => setP({ body: v })} size="lg" minRows={8} label="Matn" placeholder="Matnni yozing yoki joylang. Rasm (chizma) — «Rasm» tugmasi yoki Ctrl+V." />
            </>
          )}
        </section>
        <section className="paper">
          <div className="paper-h">
            <div className="lbl-row">
              <span className="lbl">Audio (Listening)</span>
              <span className="hint">
                {listening ? `Listening bloki — audiosiz nashr qilinmaydi. ${s.audioPlays} marta eshittiriladi.` : 'Ixtiyoriy. Listening bloklari uchun majburiy.'}
              </span>
            </div>
            {listening && (
              <Button kind="ink" small onClick={() => ed.openTts(k)} disabled={!passage.body.trim()} title={passage.body.trim() ? undefined : 'Avval transkriptni yozing'}>
                Ovoz yaratish (TTS)
              </Button>
            )}
          </div>
          <AudioSlot id={s.audioMediaId} onChange={(id) => set({ audioMediaId: id })} />
        </section>
        <section className="paper">
          <div className="lbl-row">
            <span className="lbl">Blokdagi savollar</span>
            <span className="hint">{s.questions.length ? `${s.questions.length} ta${s.questions.some((q) => !q.scored) ? `, shundan ${s.questions.filter((q) => !q.scored).length} ta pretest` : ''}` : "Hali savol yo'q"}</span>
          </div>
          {s.questions.length > 0 && (
            <div className="bq-list">
              {s.questions.map((q) => (
                <button key={q._k} type="button" className="bq" onClick={() => ed.select({ kind: 'q', k: q._k })}>
                  <span className="oq-n">{ed.numOf.get(q._k)}</span>
                  <span className="grow">{plain(q.prompt, 90) || <span className="mut">Bo'sh savol</span>}</span>
                  {!q.scored && <span className="mut small">pretest</span>}
                  <span className="mut small">{TYPE_LABEL[q.type as QuestionType]}</span>
                  <i className={`sdot sdot-${ed.qStatus(q._k)}`} />
                </button>
              ))}
            </div>
          )}
          <div className="quick">
            <span className="small mut">Savol qo'shish:</span>
            {QUICK.map((ty) => (
              <button key={ty} type="button" className="chip-b" onClick={() => ed.addQ(k, ty)}>
                {TYPE_LABEL[ty]}
              </button>
            ))}
          </div>
          <div className="ai-cta">
            <div className="lbl-row">
              <b>AI bilan yaratish</b>
              <span className="hint">Claude shu blok uchun savollar yozadi{s.passage?.body?.trim() ? ' (blok matni asosida)' : ''} — qoralama sifatida qo'shiladi.</span>
            </div>
            <Button kind="ink" small onClick={() => ed.openAi(k)}>
              AI bilan yaratish
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}

// ───────────── Test sozlamalari ─────────────
const FORMAT_HELP: Record<string, string> = {
  standard: "Barcha bloklar birga, bitta umumiy taymer. O'quvchi istalgan savolga qaytishi mumkin. Milliy sertifikat va qisqa mashqlar uchun.",
  sequential: "Bosqichlar ketma-ket: har birining o'z taymeri, tugagan bosqichga qaytib bo'lmaydi, oraliqda tanaffus. IELTS, CEFR, ikki blokli Milliy fanlar.",
  sat_adaptive: "Ketma-ket + SAT adaptivligi: 1-modul natijasiga ko'ra o'quvchi 2-modulning oson yoki qiyin variantini oladi. Faqat Digital SAT uchun.",
};

export function TestCanvas({ ed }: { ed: Ed }) {
  const { t } = ed;
  const meta = t.meta as { routing?: Record<string, number>; delivery?: string; stageTitles?: Record<string, string> };
  const setMeta = (p: Record<string, unknown>) => {
    const next: Record<string, unknown> = { ...t.meta, ...p };
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    ed.setTest({ meta: next });
  };
  const routing = { ...SAT_ROUTING_DEFAULT, ...(meta.routing ?? {}) };
  const titles = stageTitles(t);
  const groups = stageGroups(t);
  const staged = groups.filter((g) => g.stage !== null);
  const setTitle = (stage: number, v: string) => {
    const next = { ...titles, [String(stage)]: v };
    if (!v.trim()) delete next[String(stage)];
    setMeta({ stageTitles: Object.keys(next).length ? next : undefined });
  };
  const autoTitle = (g: (typeof groups)[number]) => {
    const { [String(g.stage)]: _drop, ...rest } = titles;
    return stageGroups({ ...t, meta: { ...t.meta, stageTitles: rest } }).find((x) => x.stage === g.stage)?.title ?? '';
  };
  const sectionCount = (g: (typeof groups)[number]) => g.sections.reduce((a, s) => a + s.questions.length, 0);
  return (
    <>
      <TopBar ed={ed} title="Test sozlamalari" />
      <div className="cv-body">
        <section className="paper">
          <label className="field">
            <span className="field-l">Nomi</span>
            <input className="in-lg" value={t.title} onChange={(e) => ed.setTest({ title: e.target.value })} placeholder="Masalan: Matematika — mock #1" />
          </label>
          <div className="grid2">
            <div className="field" role="group" aria-label="Test turi">
              <span className="field-l">Turi</span>
              <Segmented value={t.kind} onChange={(v) => ed.setTest({ kind: v })} options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))} aria-label="Test turi" />
            </div>
            <div className="field" role="group" aria-label="Vaqt">
              <span className="field-l">Vaqt</span>
              <Stepper value={t.minutes} onChange={(v) => ed.setTest({ minutes: v })} min={1} max={600} step={1} suffix="daqiqa" aria-label="Vaqt, daqiqa" />
            </div>
          </div>
          <div className="grid2">
            <div className="field">
              <span className="field-l">Mashq mavzusi</span>
              <Select
                value={t.topicId ?? ''}
                onChange={(v) => ed.setTest({ topicId: v || null })}
                aria-label="Mashq mavzusi"
                options={[{ value: '', label: 'Mavzusiz', text: 'Mavzusiz' }, ...ed.topics.map((x) => ({ value: x.id, label: x.title }))]}
              />
              <span className="field-h">{t.kind === 'practice' ? "Mashq uchun majburiy — reja shu mavzu bo'yicha tuziladi" : 'Ixtiyoriy'}</span>
            </div>
            {t.examCode === 'ielts' && (
              <div className="field" role="group" aria-label="IELTS turi">
                <span className="field-l">IELTS turi</span>
                <Segmented
                  value={t.variant ?? ''}
                  onChange={(v) => ed.setTest({ variant: v || null })}
                  aria-label="IELTS turi"
                  options={[
                    { value: '', label: 'Ikkalasi' },
                    { value: 'academic', label: 'Academic' },
                    { value: 'general', label: 'General' },
                  ]}
                />
              </div>
            )}
          </div>
          <Toggle checked={t.pro} onChange={(v) => ed.setTest({ pro: v })} label="Faqat Pro foydalanuvchilar uchun" hint="Tekin foydalanuvchi testni ko'radi, lekin ocha olmaydi" />
        </section>

        <section className="paper">
          <div className="lbl-row">
            <span className="lbl">Imtihon formati</span>
            <span className="hint">O'quvchi testni qanday topshirishi: taymerlar, bosqichlar va SAT adaptiv modullari.</span>
          </div>
          <Segmented
            className="seg-fill"
            value={t.format}
            onChange={(v) => ed.setTest({ format: v })}
            aria-label="Imtihon formati"
            options={(['standard', 'sequential', 'sat_adaptive'] as const).map((v) => ({ value: v, label: FORMAT_LABEL[v] }))}
          />
          <p className="fmt-help">{FORMAT_HELP[t.format] ?? ''}</p>
          {t.format === 'sat_adaptive' && t.examCode !== 'sat' && <div className="qwarn">SAT adaptiv formati faqat SAT testlari uchun mo'ljallangan.</div>}
          {t.format === 'sat_adaptive' && (
            <div className="route">
              <div className="lbl-row">
                <b>Adaptiv marshrut</b>
                <span className="hint">1-modulda shuncha yoki ko'proq to'g'ri (baholanadigan) javob bergan o'quvchi qiyin 2-modulga o'tadi, qolganlar — osonga.</span>
              </div>
              <div className="grid2">
                <div className="route-c">
                  <span className="field-l">Reading & Writing</span>
                  <Stepper value={routing.rw} onChange={(v) => setMeta({ routing: { ...meta.routing, rw: v } })} min={0} max={100} suffix="/ 25 to'g'ri" aria-label="Reading and Writing chegarasi" />
                  <span className="field-h">Standart {SAT_ROUTING_DEFAULT.rw} — 27 savoldan 2 tasi pretest</span>
                </div>
                <div className="route-c">
                  <span className="field-l">Math</span>
                  <Stepper value={routing.math} onChange={(v) => setMeta({ routing: { ...meta.routing, math: v } })} min={0} max={100} suffix="/ 20 to'g'ri" aria-label="Math chegarasi" />
                  <span className="field-h">Standart {SAT_ROUTING_DEFAULT.math} — 22 savoldan 2 tasi pretest</span>
                </div>
              </div>
            </div>
          )}
          {t.format !== 'standard' && (t.examCode === 'ielts' || t.examCode === 'cefr') && (
            <div className="field" role="group" aria-label="Topshirish usuli">
              <span className="field-l">Topshirish usuli</span>
              <Segmented
                size="sm"
                value={meta.delivery ?? ''}
                onChange={(v) => setMeta({ delivery: v || undefined })}
                aria-label="Topshirish usuli"
                options={[
                  { value: '', label: 'Belgilanmagan' },
                  { value: 'computer', label: 'Kompyuterda' },
                  { value: 'paper', label: "Qog'ozda" },
                ]}
              />
              <span className="field-h">IELTS Listening: kompyuterda oxirida 2 daqiqa tekshirish, qog'ozda 10 daqiqa ko'chirish.</span>
            </div>
          )}
        </section>

        {t.format !== 'standard' && (
          <section className="paper">
            <div className="lbl-row">
              <span className="lbl">Bosqichlar</span>
              <span className="hint">O'quvchi ko'radigan tartib. Bosqich raqami va tanaffus blok sozlamalarida (o'ng panel) beriladi; nomini shu yerda o'zgartiring.</span>
            </div>
            <ol className="stg-list">
              {groups.map((g, i) => (
                <li key={g.stage ?? g.sections[0]._k} className="stg">
                  <span className="stg-n">{i + 1}</span>
                  <div className="stg-b">
                    {g.stage !== null ? (
                      <input value={titles[String(g.stage)] ?? ''} onChange={(e) => setTitle(g.stage!, e.target.value)} placeholder={autoTitle(g)} aria-label={`${g.stage}-bosqich nomi`} maxLength={200} />
                    ) : (
                      <button type="button" className="stg-t" onClick={() => ed.select({ kind: 'block', k: g.sections[0]._k })}>
                        {g.title} <span className="mut small">· bosqich raqamisiz blok</span>
                      </button>
                    )}
                    <span className="small mut">
                      {[
                        g.stage !== null && `${g.stage}-bosqich`,
                        g.adaptive ? 'oson / qiyin variantli' : `${g.sections.length} blok`,
                        `${sectionCount(g)} savol`,
                        g.minutes ? `${g.minutes} daqiqa` : 'vaqt berilmagan',
                        g.breakAfter ? `keyin ${g.breakAfter} daqiqa tanaffus` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            {staged.length === 0 && <span className="hint">Hali bosqich raqami berilgan blok yo'q — har blok alohida bosqich bo'ladi.</span>}
          </section>
        )}

        <section className="paper">
          <div className="lbl-row">
            <span className="lbl">Umumiy ball jadvali</span>
            <span className="hint">Xom ball → shkala. Blokda alohida jadval bo'lmasa shu ishlatiladi. Bo'sh — foiz (Milliy) yoki chiziqli shkala.</span>
          </div>
          <ScoreTable value={t.scoreTable} onChange={(v) => ed.setTest({ scoreTable: v })} empty={t.kind === 'mock' && t.examCode !== 'milliy' && t.format === 'standard' ? 'Mock uchun kerak: blok jadvallari yoki shu umumiy jadval' : "Jadval yo'q"} />
        </section>
        <section className="paper paper-danger">
          <div className="lbl-row">
            <span className="lbl">Test bilan amallar</span>
          </div>
          <div className="row gap8 wrap">
            {t.status === 'published' && (
              <Button kind="ghost" onClick={() => void ed.unpublish()}>
                Nashrdan olish
              </Button>
            )}
            <Button kind="danger" onClick={() => void ed.remove()}>
              Testni o'chirish
            </Button>
          </div>
          <span className="hint">Testni yechganlar bo'lsa, o'chirib bo'lmaydi — nashrdan oling.</span>
        </section>
      </div>
    </>
  );
}

// ───────────── O'quvchi ko'rinishi ─────────────
function PreviewModal({ open, onClose, q, s, n, topic }: { open: boolean; onClose: () => void; q: EQ; s: ES; n: number; topic?: string }) {
  const hasPassage = !!s.passage?.body?.trim();
  return (
    <Modal open={open} onClose={onClose} title="O'quvchi ko'rinishi" size="lg" footer={<span className="small mut grow">Laym rang — to'g'ri javob (o'quvchiga ko'rinmaydi).</span>}>
      <div className={`pv-wrap${hasPassage ? ' pv-split' : ''}`}>
        {hasPassage && (
          <div className="pv-pass">
            {s.passage?.title && <b>{s.passage.title}</b>}
            <Rich text={s.passage!.body} />
          </div>
        )}
        <div className="pv-q">
          <div className="qmeta">
            <span>
              {n}-savol{topic ? ` · ${topic}` : ''}
            </span>
            <span>{q.points} ball</span>
          </div>
          {s.audioMediaId && <AudioSlotView id={s.audioMediaId} />}
          <Rich className="pv-prompt" text={q.prompt || '—'} />
          {q.mediaId && <img className="pv-img" src={mediaUrl(q.mediaId)} alt="" />}
          <PreviewAnswer q={q} />
        </div>
      </div>
    </Modal>
  );
}

function PreviewAnswer({ q }: { q: EQ }) {
  if (q.type === 'single' || q.type === 'multi') {
    const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
    const on = (i: number) => (Array.isArray(q.correct) ? (q.correct as string[]).includes(LETTERS[i]) : q.correct === LETTERS[i]);
    const grid = opts.length > 0 && opts.every((o) => splitOption(o).image && !splitOption(o).text);
    return (
      <div className={grid ? 'pv-grid' : 'pv-opts'}>
        {opts.map((o, i) => (
          <div key={i} className={`pv-ans${on(i) ? ' is-right' : ''}`}>
            <span className="pv-L">{L(i)}</span>
            <Rich text={o || '—'} />
          </div>
        ))}
      </div>
    );
  }
  if (q.type === 'tfng' || q.type === 'ynng') {
    const vals = q.type === 'tfng' ? [['true', 'True'], ['false', 'False'], ['not_given', 'Not Given']] : [['yes', 'Yes'], ['no', 'No'], ['not_given', 'Not Given']];
    return (
      <div className="pv-tri">
        {vals.map(([v, l]) => (
          <span key={v} className={q.correct === v ? 'is-right' : ''}>
            {l}
          </span>
        ))}
      </div>
    );
  }
  if (q.type === 'short') {
    const list = Array.isArray(q.correct) ? (q.correct as string[]) : q.correct ? [String(q.correct)] : [];
    return (
      <div className="pv-short">
        <span className="pv-input">Javob…</span>
        <span className="small mut">To'g'ri: {list.join(' / ') || '—'}</span>
      </div>
    );
  }
  if (q.type === 'matching') {
    const o = (q.options ?? {}) as { left?: string[]; right?: string[] };
    const c = (q.correct ?? {}) as Record<string, string>;
    return (
      <div className="pv-match">
        <div className="pv-right">
          {(o.right ?? []).map((r, j) => (
            <div key={j}>
              <b>{String.fromCharCode(65 + j)}.</b> {r}
            </div>
          ))}
        </div>
        {(o.left ?? []).map((l, i) => (
          <div key={i} className="pv-mrow">
            <span className="grow">
              {i + 1}. {l}
            </span>
            <span className={`pv-L${c[String(i + 1)] ? ' is-right' : ''}`}>{c[String(i + 1)] ?? '—'}</span>
          </div>
        ))}
      </div>
    );
  }
  if (q.type === 'writing') {
    const o = (q.options ?? {}) as { task?: unknown; minWords?: number; maxWords?: number };
    const min = o.minWords ?? (String(o.task) === '1' ? 150 : String(o.task) === '2' ? 250 : undefined);
    const words = min && o.maxWords ? `${min}–${o.maxWords} so'z` : min ? `kamida ${min} so'z` : o.maxWords ? `ko'pi bilan ${o.maxWords} so'z` : '';
    return <div className="pv-input pv-area">Javobingizni shu yerga yozing{words ? ` (${words})` : ''}</div>;
  }
  if (q.type === 'speaking') {
    const o = (q.options ?? {}) as { part?: string; prepSec?: number; speakSec?: number; images?: string[]; table?: { for: string[]; against: string[] }; cue?: string[] };
    return (
      <div className="stack12">
        {!!o.images?.length && (
          <div className="pv-sp-img">
            {o.images.map((id) => (
              <img key={id} src={mediaUrl(id)} alt="" />
            ))}
          </div>
        )}
        {!!o.cue?.length && (
          <ul className="pv-cue">
            {o.cue.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        )}
        {o.table && (
          <div className="pv-fa">
            <div>
              <b>FOR</b>
              {o.table.for.map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
            <div>
              <b>AGAINST</b>
              {o.table.against.map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
          </div>
        )}
        <div className="pv-input">
          {o.prepSec ? `Tayyorlanish ${o.prepSec} s, so'ng ` : ''}gapirish {o.speakSec ?? '—'} s — mikrofon avtomatik yoqiladi
        </div>
      </div>
    );
  }
  return null;
}
