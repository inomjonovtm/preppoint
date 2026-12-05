import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AdminExam, AdminQuestion, AdminSection, AdminTestFull } from '@marra/shared';
import { ApiError, api, fileToBase64 } from '../api';
import { Badge, Button, Card, Field, Rich, Spinner, act, examTone, toast, useLoad } from '../ui';

const TYPES: Record<string, string> = { single: 'Bitta javob', multi: "Bir nechta javob", tfng: 'True / False / Not Given', ynng: 'Yes / No / Not Given', short: 'Qisqa javob (matn yoki son)', matching: 'Moslashtirish', writing: 'Writing (AI baholaydi)', speaking: 'Speaking (AI baholaydi)' };
const LETTERS = 'abcdefghij';
const SCORE_KEYS: Record<string, string[]> = { sat: ['math', 'rw'], ielts: ['listening', 'reading', 'writing', 'speaking'], milliy: [] };

const tableToText = (t: { raw: number; scaled: number }[]) => t.map((r) => `${r.raw}:${r.scaled}`).join('\n');
function textToTable(s: string): { raw: number; scaled: number }[] | null {
  const rows = s.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const out: { raw: number; scaled: number }[] = [];
  for (const l of rows) {
    const m = /^(\d+)\s*[:=,;\t ]\s*(\d+(?:\.\d+)?)$/.exec(l);
    if (!m) return null;
    out.push({ raw: Number(m[1]), scaled: Number(m[2]) });
  }
  return out;
}

async function upload(file: File): Promise<string> {
  const r = await api<{ id: string }>('/media', { body: { mime: file.type, data: await fileToBase64(file) } });
  return r.id;
}

function QuestionEditor({ q, n, topics, onChange, onRemove, onMove }: { q: AdminQuestion; n: number; topics: { id: string; title: string }[]; onChange: (q: AdminQuestion) => void; onRemove: () => void; onMove: (d: -1 | 1) => void }) {
  const set = (p: Partial<AdminQuestion>) => onChange({ ...q, ...p });
  const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
  const choice = q.type === 'single' || q.type === 'multi';
  return (
    <div className="q">
      <div className="q-h">
        <span className="q-n">{n}</span>
        <select value={q.type} onChange={(e) => set({ type: e.target.value, correct: null, options: ['single', 'multi'].includes(e.target.value) ? (opts.length ? opts : ['', '']) : e.target.value === 'matching' ? { left: [''], right: [''] } : e.target.value === 'writing' ? { task: 2 } : [] })} style={{ width: 240 }}>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={q.topicId ?? ''} onChange={(e) => set({ topicId: e.target.value || null })} style={{ width: 240 }}>
          <option value="">Mavzu: —</option>
          {topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <input type="number" min={1} max={10} value={q.points} onChange={(e) => set({ points: Number(e.target.value) || 1 })} style={{ width: 70 }} title="Ball" />
        <div className="grow" />
        <Button small kind="ghost" onClick={() => onMove(-1)}>Yuqoriga</Button>
        <Button small kind="ghost" onClick={() => onMove(1)}>Pastga</Button>
        <Button small kind="danger" onClick={onRemove}>O'chirish</Button>
      </div>
      <Field label="Savol matni" hint="**qalin**, *kursiv*, formula: $x^2+1$ yoki $$\frac{a}{b}$$">
        <textarea value={q.prompt} onChange={(e) => set({ prompt: e.target.value })} />
      </Field>
      {q.prompt && <div className="preview"><Rich text={q.prompt} /></div>}
      <div className="row gap8">
        <label className="small">
          Rasm: <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style={{ width: 'auto', border: 0 }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await act(async () => set({ mediaId: await upload(f) }), 'Rasm yuklandi'); }} />
        </label>
        {q.mediaId && (<><img src={`/api/media/${q.mediaId}`} alt="" style={{ maxHeight: 60, borderRadius: 8 }} /><Button small kind="ghost" onClick={() => set({ mediaId: null })}>Rasmni olib tashlash</Button></>)}
      </div>

      {choice && (
        <div className="stack" style={{ gap: 8 }}>
          {opts.map((o, i) => {
            const L = LETTERS[i];
            const checked = q.type === 'single' ? q.correct === L : Array.isArray(q.correct) && (q.correct as string[]).includes(L);
            return (
              <div key={i} className="opt">
                <input type={q.type === 'single' ? 'radio' : 'checkbox'} checked={checked} onChange={() => set({ correct: q.type === 'single' ? L : checked ? ((q.correct as string[]) ?? []).filter((x) => x !== L) : [...(Array.isArray(q.correct) ? (q.correct as string[]) : []), L].sort() })} title="To'g'ri javob" />
                <span className="l">{L.toUpperCase()}</span>
                <input value={o} onChange={(e) => set({ options: opts.map((x, j) => (j === i ? e.target.value : x)) })} />
                <Button small kind="ghost" disabled={opts.length <= 2} onClick={() => set({ options: opts.filter((_, j) => j !== i), correct: null })}>×</Button>
              </div>
            );
          })}
          {opts.length < 10 && <Button small kind="ghost" onClick={() => set({ options: [...opts, ''] })}>Variant qo'shish</Button>}
        </div>
      )}
      {q.type === 'tfng' && (
        <select value={String(q.correct ?? '')} onChange={(e) => set({ correct: e.target.value })} style={{ width: 240 }}>
          <option value="">To'g'ri javob…</option><option value="true">True</option><option value="false">False</option><option value="not_given">Not Given</option>
        </select>
      )}
      {q.type === 'ynng' && (
        <select value={String(q.correct ?? '')} onChange={(e) => set({ correct: e.target.value })} style={{ width: 240 }}>
          <option value="">To'g'ri javob…</option><option value="yes">Yes</option><option value="no">No</option><option value="not_given">Not Given</option>
        </select>
      )}
      {q.type === 'short' && (
        <Field label="To'g'ri javob" hint="Bir nechta to'g'ri variant bo'lsa | bilan: colour|color. Son javoblarda 0.5 = 1/2 = .5 teng hisoblanadi">
          <input value={Array.isArray(q.correct) ? (q.correct as string[]).join('|') : String(q.correct ?? '')} onChange={(e) => set({ correct: e.target.value.includes('|') ? e.target.value.split('|').map((x) => x.trim()) : e.target.value })} />
        </Field>
      )}
      {q.type === 'matching' && (
        <Field label="Moslashtirish (JSON)" hint='Variantlar: {"left":["1. …","2. …"],"right":["A …","B …"]}; javob: {"1":"B","2":"A"}'>
          <div className="grid2">
            <textarea defaultValue={JSON.stringify(q.options ?? { left: [], right: [] }, null, 1)} onBlur={(e) => { try { set({ options: JSON.parse(e.target.value) }); } catch { toast.error("Variantlar JSON noto'g'ri"); } }} style={{ fontFamily: 'monospace', fontSize: 12 }} />
            <textarea defaultValue={JSON.stringify(q.correct ?? {}, null, 1)} onBlur={(e) => { try { set({ correct: JSON.parse(e.target.value) }); } catch { toast.error("Javob JSON noto'g'ri"); } }} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </div>
        </Field>
      )}
      {q.type === 'writing' && (
        <select value={String((q.options as { task?: number })?.task ?? 2)} onChange={(e) => set({ options: { task: Number(e.target.value) } })} style={{ width: 240 }}>
          <option value="1">Task 1 (kamida 150 so'z)</option><option value="2">Task 2 (kamida 250 so'z)</option>
        </select>
      )}
      <Field label="Izoh (Pro foydalanuvchilarga natijada ko'rinadi)">
        <textarea value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} style={{ minHeight: 60 }} />
      </Field>
    </div>
  );
}

export function TestEditorPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [t, setT] = useState<AdminTestFull | null>(null);
  const [errs, setErrs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  useEffect(() => {
    api<AdminTestFull>(`/tests/${id}`).then(setT).catch((e) => toast.error(e));
  }, [id]);
  if (!t) return <Spinner />;
  const subject = exams.data?.flatMap((e) => e.subjects).find((s) => s.id === t.subjectId);
  const topics = subject?.topics ?? [];
  const setSec = (i: number, p: Partial<AdminSection>) => setT({ ...t, sections: t.sections.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const count = t.sections.reduce((s, x) => s + x.questions.length, 0);

  const save = async () => {
    setSaving(true);
    try {
      setT(await api<AdminTestFull>(`/tests/${t.id}`, { method: 'PUT', body: t }));
      toast.ok('Saqlandi');
      return true;
    } catch (e) {
      toast.error(e);
      return false;
    } finally {
      setSaving(false);
    }
  };
  const publish = async () => {
    if (!(await save())) return;
    try {
      await api(`/tests/${t.id}/publish`, { body: {} });
      setErrs([]);
      setT({ ...t, status: 'published' });
      toast.ok('Nashr qilindi');
    } catch (e) {
      setErrs(e instanceof ApiError && Array.isArray(e.details) ? (e.details as string[]) : [(e as Error).message]);
    }
  };

  let n = 0;
  return (
    <>
      <div className="page-h">
        <div>
          <h1>{t.title || 'Test'}</h1>
          <div className="row gap8 mt">
            <Badge tone={examTone(t.examCode)}>{t.examCode.toUpperCase()}</Badge>
            <span className="mut small">{subject?.title} · {count} savol</span>
            {t.status === 'published' ? <Badge tone="ink">nashr qilingan</Badge> : <Badge>qoralama</Badge>}
          </div>
        </div>
        <div className="row gap8">
          <Button kind="danger" onClick={() => act(() => api(`/tests/${t.id}`, { method: 'DELETE' }), "O'chirildi", "Test o'chirilsinmi?").then((ok) => ok && nav('/tests'))}>O'chirish</Button>
          {t.status === 'published' && <Button kind="ghost" onClick={() => act(() => api(`/tests/${t.id}/unpublish`, { body: {} }), 'Nashrdan olindi').then((ok) => ok && setT({ ...t, status: 'draft' }))}>Nashrdan olish</Button>}
          <Button kind="ghost" disabled={saving} onClick={save}>Saqlash</Button>
          <Button kind="ink" disabled={saving} onClick={publish}>Saqlash va nashr qilish</Button>
        </div>
      </div>
      {errs.length > 0 && (
        <div className="alert">
          Nashr qilib bo'lmaydi:
          <ul>{errs.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <Card title="Asosiy">
        <div className="grid4">
          <Field label="Nomi"><input value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} /></Field>
          <Field label="Turi">
            <select value={t.kind} onChange={(e) => setT({ ...t, kind: e.target.value })}>
              <option value="diagnostic">Daraja testi</option><option value="mock">To'liq mock</option><option value="practice">Mashq</option>
            </select>
          </Field>
          <Field label="Vaqt (daqiqa)" hint="Bo'limlarga vaqt berilsa — ularning yig'indisi"><input type="number" min={1} max={600} value={t.minutes} onChange={(e) => setT({ ...t, minutes: Number(e.target.value) })} /></Field>
          <Field label="Mashq mavzusi" hint="Reja mashqlari shu bo'yicha tanlanadi">
            <select value={t.topicId ?? ''} onChange={(e) => setT({ ...t, topicId: e.target.value || null })}>
              <option value="">—</option>
              {topics.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </Field>
        </div>
        <div className="row gap12 mt">
          <label className="row gap8"><input type="checkbox" checked={t.pro} onChange={(e) => setT({ ...t, pro: e.target.checked })} /> Faqat Pro</label>
          {t.examCode === 'ielts' && (
            <select value={t.variant ?? ''} onChange={(e) => setT({ ...t, variant: e.target.value || null })} style={{ width: 220 }}>
              <option value="">Academic va General</option><option value="academic">Academic</option><option value="general">General</option>
            </select>
          )}
        </div>
        <Field label="Umumiy ball jadvali (xom ball:shkala, har qatorda)" hint="Bo'limda alohida jadval bo'lmasa shu ishlatiladi. Bo'sh — foiz (Milliy) yoki chiziqli shkala">
          <textarea defaultValue={tableToText(t.scoreTable)} onBlur={(e) => { const v = textToTable(e.target.value); if (v) setT({ ...t, scoreTable: v }); else toast.error("Jadval: har qatorda «xom:shkala», masalan 20:560"); }} style={{ fontFamily: 'monospace', fontSize: 13 }} />
        </Field>
      </Card>

      {t.sections.map((s, si) => (
        <Card key={s.id ?? `new${si}`} title={`${si + 1}-bo'lim`} actions={t.sections.length > 1 ? <Button small kind="danger" onClick={() => setT({ ...t, sections: t.sections.filter((_, j) => j !== si) })}>Bo'limni o'chirish</Button> : undefined}>
          <div className="grid3">
            <Field label="Nomi"><input value={s.title} onChange={(e) => setSec(si, { title: e.target.value })} /></Field>
            <Field label="Vaqt (daqiqa, ixtiyoriy)"><input type="number" min={1} value={s.minutes ?? ''} onChange={(e) => setSec(si, { minutes: e.target.value ? Number(e.target.value) : null })} /></Field>
            <Field label="Ball kaliti">
              <select value={s.scoreKey ?? ''} onChange={(e) => setSec(si, { scoreKey: e.target.value || null })}>
                <option value="">—</option>
                {SCORE_KEYS[t.examCode]?.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid2 mt">
            <Field label="Matn (Reading passage) sarlavhasi"><input value={s.passage?.title ?? ''} onChange={(e) => setSec(si, { passage: { title: e.target.value, body: s.passage?.body ?? '' } })} /></Field>
            <Field label="Bo'lim ball jadvali (xom:shkala)">
              <textarea defaultValue={tableToText(s.scoreTable)} onBlur={(e) => { const v = textToTable(e.target.value); if (v) setSec(si, { scoreTable: v }); else toast.error("Jadval formati noto'g'ri"); }} style={{ fontFamily: 'monospace', fontSize: 13, minHeight: 60 }} />
            </Field>
          </div>
          <Field label="Matn (passage)"><textarea value={s.passage?.body ?? ''} onChange={(e) => setSec(si, { passage: { title: s.passage?.title ?? '', body: e.target.value } })} style={{ minHeight: s.passage?.body ? 180 : 60 }} /></Field>
          <div className="row gap8 mt">
            <label className="small">Audio (Listening): <input type="file" accept="audio/mpeg,audio/ogg,audio/mp4,audio/webm" style={{ width: 'auto', border: 0 }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await act(async () => setSec(si, { audioMediaId: await upload(f) }), 'Audio yuklandi'); }} /></label>
            {s.audioMediaId && (<><audio controls src={`/api/media/${s.audioMediaId}`} /><Button small kind="ghost" onClick={() => setSec(si, { audioMediaId: null })}>Olib tashlash</Button></>)}
          </div>
          <div className="stack mt">
            {s.questions.map((q, qi) => (
              <QuestionEditor
                key={q.id ?? `n${si}-${qi}`}
                q={q}
                n={++n}
                topics={topics}
                onChange={(nq) => setSec(si, { questions: s.questions.map((x, j) => (j === qi ? nq : x)) })}
                onRemove={() => setSec(si, { questions: s.questions.filter((_, j) => j !== qi) })}
                onMove={(d) => {
                  const arr = [...s.questions];
                  const k = qi + d;
                  if (k < 0 || k >= arr.length) return;
                  [arr[qi], arr[k]] = [arr[k], arr[qi]];
                  setSec(si, { questions: arr });
                }}
              />
            ))}
            <div className="row gap8">
              <Button kind="ghost" onClick={() => setSec(si, { questions: [...s.questions, { type: 'single', prompt: '', options: ['', '', '', ''], correct: null, explanation: '', topicId: t.topicId, mediaId: null, points: 1 }] })}>Savol qo'shish</Button>
            </div>
          </div>
        </Card>
      ))}
      <Button kind="ghost" onClick={() => setT({ ...t, sections: [...t.sections, { title: `${t.sections.length + 1}-bo'lim`, minutes: null, scoreKey: null, scoreTable: [], audioMediaId: null, passage: null, questions: [] }] })}>Bo'lim qo'shish</Button>
    </>
  );
}
