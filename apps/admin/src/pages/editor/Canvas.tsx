import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { QuestionType } from '@marra/shared';
import { Modal, Segmented, Select, Stepper, Toggle } from '../../controls';
import { leaveTo } from '../../guard';
import { mediaUrl } from '../../media';
import { RichField } from '../../RichField';
import { Badge, Button, Rich, examTone } from '../../ui';
import { AnswerEditor } from './Answers';
import { KIND_LABEL, L, LETTERS, TYPE_LABEL, plain, qIssues, splitOption, type EQ, type ES } from './model';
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
        <Badge tone={examTone(t.examCode)}>{t.examCode === 'milliy' ? 'Milliy' : t.examCode.toUpperCase()}</Badge>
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
      <TopBar ed={ed} title={`${n}-savol`} onPreview={() => setPrev(true)} extra={<Badge tone="line">{TYPE_LABEL[q.type as QuestionType] ?? q.type}</Badge>} />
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
          <AnswerEditor key={`a${k}${q.type}`} q={q} onChange={set} />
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
  return (
    <>
      <TopBar ed={ed} title={`Blok ${si + 1}`} />
      <div className="cv-body">
        <section className="paper">
          <label className="field">
            <span className="field-l">Blok nomi</span>
            <input className="in-lg" value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder="Masalan: Reading Passage 1 yoki Chizma asosida" />
          </label>
          <div className="lbl-row">
            <span className="lbl">Umumiy matn (passage)</span>
            <span className="hint">Blokdagi barcha savollar shu matn, chizma yoki jadvalga tayanadi. O'quvchi uni savollar yonida ko'radi.</span>
          </div>
          <input value={passage.title} onChange={(e) => setP({ title: e.target.value })} placeholder="Matn sarlavhasi (masalan: The history of glass)" aria-label="Matn sarlavhasi" />
          <RichField key={`b${k}`} value={passage.body} onChange={(v) => setP({ body: v })} size="lg" minRows={8} label="Matn" placeholder="Matnni yozing yoki joylang. Rasm (chizma) — «Rasm» tugmasi yoki Ctrl+V." />
        </section>
        <section className="paper">
          <div className="lbl-row">
            <span className="lbl">Audio (Listening)</span>
            <span className="hint">{s.scoreKey === 'listening' ? "Listening bloki — audiosiz nashr qilinmaydi." : 'Ixtiyoriy. Listening bloklari uchun majburiy.'}</span>
          </div>
          <AudioSlot id={s.audioMediaId} onChange={(id) => set({ audioMediaId: id })} />
        </section>
        <section className="paper">
          <div className="lbl-row">
            <span className="lbl">Blokdagi savollar</span>
            <span className="hint">{s.questions.length ? `${s.questions.length} ta` : "Hali savol yo'q"}</span>
          </div>
          {s.questions.length > 0 && (
            <div className="bq-list">
              {s.questions.map((q) => (
                <button key={q._k} type="button" className="bq" onClick={() => ed.select({ kind: 'q', k: q._k })}>
                  <span className="oq-n">{ed.numOf.get(q._k)}</span>
                  <span className="grow">{plain(q.prompt, 90) || <span className="mut">Bo'sh savol</span>}</span>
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
export function TestCanvas({ ed }: { ed: Ed }) {
  const { t } = ed;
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
            <span className="lbl">Umumiy ball jadvali</span>
            <span className="hint">Xom ball → shkala. Blokda alohida jadval bo'lmasa shu ishlatiladi. Bo'sh — foiz (Milliy) yoki chiziqli shkala.</span>
          </div>
          <ScoreTable value={t.scoreTable} onChange={(v) => ed.setTest({ scoreTable: v })} empty={t.kind === 'mock' && t.examCode !== 'milliy' ? "Mock uchun kerak: blok jadvallari yoki shu umumiy jadval" : "Jadval yo'q"} />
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
    const min = Number((q.options as { task?: number } | null)?.task) === 1 ? 150 : 250;
    return <div className="pv-input pv-area">Javobingizni shu yerga yozing (kamida {min} so'z)</div>;
  }
  if (q.type === 'speaking') return <div className="pv-input">Mikrofon tugmasi — javobni yozib yuborish</div>;
  return null;
}
