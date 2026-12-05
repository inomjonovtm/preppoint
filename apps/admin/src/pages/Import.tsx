import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminExam, AdminTestFull, AdminTestRow, ImportParseRes, ImportReport, ImportRow, QuestionType } from '@marra/shared';
import { Dropzone, Modal, Select, Tabs } from '../controls';
import { api } from '../api';
import { blobToBase64 } from '../media';
import { RichField } from '../RichField';
import { Badge, Button, Card, EXAM_COLOR, Empty, Field, PageHead, Rich, Spinner, toast, useLoad } from '../ui';
import { LETTERS, TYPE_LABEL, questionProblem } from './editor/model';

const HEADERS = ['turi', 'savol', 'A', 'B', 'C', 'D', 'E', "to'g'ri", 'izoh', 'mavzu'];
const TEMPLATE = [
  HEADERS,
  ['single', '2x + 3 = 11 tenglamaning ildizi?', '3', '4', '5', '7', '', 'b', '2x = 8, x = 4', 'Tenglamalar'],
  ['short', '$\\frac{1}{2} + \\frac{1}{4}$ ni hisoblang', '', '', '', '', '', '3/4', '', 'Sonlar va hisoblash'],
  ['tfng', 'The author visited Paris in 2010.', '', '', '', '', '', 'not_given', '', ''],
  ['multi', 'Tub sonlarni belgilang', '2', '4', '7', '9', '', 'a,c', '', ''],
];
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const MIMES: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
const ACCEPT = '.docx,.xlsx,.csv,.tsv,.txt';

/** Server bilan bir xil (services/content.ts → TYPE_ALIASES). */
const TYPE_ALIASES: Record<string, QuestionType> = { single: 'single', bitta: 'single', multi: 'multi', kop: 'multi', "ko'p": 'multi', tfng: 'tfng', ynng: 'ynng', short: 'short', qisqa: 'short', matching: 'matching', writing: 'writing', speaking: 'speaking' };

/** CSV yoki TSV (Excel'dan nusxa) — qo'shtirnoq ichidagi vergul va qator tashlashlar qo'llab-quvvatlanadi. */
function parseTable(text: string): string[][] {
  const delim = text.includes('\t') ? '\t' : text.split('\n')[0].includes(';') && !text.split('\n')[0].includes(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) row.push(cell), (cell = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      (row = []), (cell = '');
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function toRows(text: string): ImportRow[] {
  const t = parseTable(text.replace(/^﻿/, ''));
  const body = t.length && /^(turi|type)$/i.test(t[0][0]?.trim() ?? '') ? t.slice(1) : t;
  return body.map((r) => ({ type: (r[0] ?? '').trim(), prompt: r[1] ?? '', options: r.slice(2, 7).map((x) => x.trim()).filter(Boolean), correct: (r[7] ?? '').trim(), explanation: r[8] ?? '', topic: (r[9] ?? '').trim() }));
}

const toCsv = (rows: string[][]) => '﻿' + rows.map((r) => r.map((c) => (/[",\n;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');

/** Qator muammosi — server tekshiruvining aksi (importRows). `topics` — tanlangan fan mavzulari (null — tekshirilmaydi). */
function rowProblem(r: ImportRow, topics: Set<string> | null): string | null {
  const type = TYPE_ALIASES[String(r.type ?? '').trim().toLowerCase()];
  if (!type) return r.type.trim() ? `Savol turi noma'lum: «${r.type}»` : "Savol turi ko'rsatilmagan";
  if (!String(r.prompt ?? '').trim()) return "Savol matni bo'sh";
  const options = (r.options ?? []).map((o) => String(o).trim()).filter(Boolean);
  const raw = String(r.correct ?? '').trim();
  let correct: unknown = raw;
  if (type === 'multi') correct = raw.toLowerCase().split(/[\s,;]+/).filter(Boolean);
  else if (type === 'single') correct = raw.toLowerCase();
  else if (type === 'tfng' || type === 'ynng') correct = raw.toLowerCase().replace(/\s+/g, '_');
  else if (type === 'short') correct = raw.includes('|') ? raw.split('|').map((x) => x.trim()) : raw;
  else if (type === 'matching') {
    try {
      correct = JSON.parse(raw);
    } catch {
      return 'Moslashtirish javobi JSON bo\'lsin: {"1":"B"}';
    }
  } else correct = null;
  const p = questionProblem({ type, options, correct });
  if (p) return p.charAt(0).toUpperCase() + p.slice(1);
  const topic = String(r.topic ?? '').trim();
  if (topic && topics && !topics.has(topic.toLowerCase())) return `Mavzu topilmadi: «${topic}»`;
  return null;
}

const typeOf = (r: ImportRow) => TYPE_ALIASES[r.type.trim().toLowerCase()];

export function ImportPage() {
  const nav = useNavigate();
  const tests = useLoad(() => api<AdminTestRow[]>('/tests'));
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  const [testId, setTestId] = useState('');
  const full = useLoad(() => (testId ? api<AdminTestFull>(`/tests/${testId}`) : Promise.resolve(null)), [testId]);
  const [sectionId, setSectionId] = useState('');
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<{ name: string; size: number; rows: ImportRow[]; warnings: string[]; images: number } | null>(null);
  const [edits, setEdits] = useState<ImportRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [report, setReport] = useState<(ImportReport & { sent: number }) | null>(null);
  const [editing, setEditing] = useState<number | null>(null);

  const source = useMemo<ImportRow[]>(() => (mode === 'paste' ? (text.trim() ? toRows(text) : []) : parsed?.rows ?? []), [mode, text, parsed]);
  const rows = edits ?? source;
  const setRows = (r: ImportRow[]) => setEdits(r);

  const subject = exams.data?.flatMap((e) => e.subjects).find((s) => s.id === full.data?.subjectId);
  const topicSet = subject ? new Set(subject.topics.map((t) => t.title.trim().toLowerCase())) : null;
  const problems = rows.map((r) => rowProblem(r, topicSet));
  const valid = rows.filter((_, i) => !problems[i]);
  const bad = rows.length - valid.length;
  const test = tests.data?.find((t) => t.id === testId);

  const loadFile = async (f: File) => {
    setReport(null);
    setEdits(null);
    const ext = f.name.toLowerCase().split('.').pop() ?? '';
    setBusy(true);
    try {
      if (ext === 'docx' || ext === 'xlsx') {
        const r = await api<ImportParseRes>('/import/parse', { body: { filename: f.name, mime: f.type || MIMES[ext], data: await blobToBase64(f) } });
        setParsed({ name: f.name, size: f.size, rows: r.rows, warnings: r.warnings ?? [], images: r.images ?? 0 });
        if (!r.rows.length) toast.error("Fayldan savol topilmadi — namuna faylga qarang");
      } else {
        const rs = toRows(await f.text());
        setParsed({ name: f.name, size: f.size, rows: rs, warnings: [], images: 0 });
      }
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!sectionId || !valid.length) return;
    setSending(true);
    const idx = rows.map((_, i) => i).filter((i) => !problems[i]);
    const out: ImportReport = { created: 0, errors: [] };
    try {
      for (let off = 0; off < idx.length; off += 500) {
        const chunk = idx.slice(off, off + 500);
        const r = await api<ImportReport>('/import', { body: { sectionId, rows: chunk.map((i) => rows[i]) } });
        out.created += r.created;
        out.errors.push(...r.errors.map((e) => ({ row: chunk[e.row - 1] + 1, message: e.message })));
      }
      setReport({ ...out, sent: idx.length });
      toast.ok(`${out.created} ta savol qo'shildi`);
      full.reload();
    } catch (e) {
      toast.error(e);
    } finally {
      setSending(false);
    }
  };

  const downloadCsv = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(TEMPLATE)], { type: 'text/csv;charset=utf-8' }));
    a.download = 'marra_savollar_namuna.csv';
    a.click();
  };
  const reset = () => {
    setParsed(null);
    setEdits(null);
    setReport(null);
  };

  const testOpts = (tests.data ?? []).map((t) => ({ value: t.id, label: t.title, text: `${t.examCode} ${t.subjectTitle} ${t.title}`, dot: EXAM_COLOR[t.examCode], hint: `${t.subjectTitle} · ${t.questionCount} savol${t.status === 'published' ? ' · nashr' : ''}` }));
  const secOpts = (full.data?.sections ?? []).filter((s) => s.id).map((s, i) => ({ value: s.id!, label: `Blok ${i + 1} · ${s.title}`, hint: `${s.questions.length} savol` }));

  return (
    <>
      <PageHead title="Import" sub="Word, Excel yoki CSV fayldan savollarni bir yo'la qo'shish" />
      <div className="imp">
        <Card title="Fayldan yuklash" className="imp-src">
          <Tabs
            value={mode}
            onChange={(v) => (setMode(v), setEdits(null), setReport(null))}
            aria-label="Manba"
            items={[
              { value: 'file', label: 'Fayl' },
              { value: 'paste', label: "Excel'dan nusxa" },
            ]}
          />
          {mode === 'file' ? (
            parsed ? (
              <div className="file-card">
                <div className="file-ic">{parsed.name.split('.').pop()?.toUpperCase()}</div>
                <div className="grow">
                  <b>{parsed.name}</b>
                  <span className="small mut">
                    {(parsed.size / 1024).toFixed(0)} KB · {parsed.rows.length} savol{parsed.images ? ` · ${parsed.images} rasm` : ''}
                  </span>
                </div>
                <Button kind="well" small onClick={reset}>
                  Boshqa fayl
                </Button>
              </div>
            ) : (
              <Dropzone accept={ACCEPT} busy={busy} onFiles={([f]) => void loadFile(f)} onReject={() => toast.error('Faqat .docx, .xlsx, .csv yoki .tsv')} className="bigdrop" label="Import faylini tanlash">
                {busy ? (
                  <>
                    <Spinner inline />
                    <b>Fayl o'qilmoqda…</b>
                    <span>Rasmlar va formulalar ajratib olinmoqda</span>
                  </>
                ) : (
                  <>
                    <b>Faylni shu yerga tashlang</b>
                    <span>yoki kompyuterdan tanlang</span>
                  </>
                )}
              </Dropzone>
            )
          ) : (
            <textarea className="mono paste" value={text} onChange={(e) => (setText(e.target.value), setEdits(null))} placeholder={"Excel'da jadvalni belgilab nusxalang va shu yerga joylang (Ctrl+V).\nUstunlar: " + HEADERS.join(' · ')} aria-label="Jadval matni" />
          )}
          <div className="ftags">
            <span className="ftag">Word .docx</span>
            <span className="ftag">Excel .xlsx</span>
            <span className="ftag">CSV / TSV</span>
          </div>
          <p className="hint lh">
            Word'da savollar raqamlanadi, variantlar A) B) C) D) bilan, to'g'ri javob «Javob: B» qatorida yoki qalin harf bilan. Rasmlar va formulalar fayl ichidan olinadi. Excel/CSV ustunlari: {HEADERS.join(' · ')}.
          </p>
          <div className="row gap8 wrap">
            <a className="btn btn-ghost btn-sm" href={`${BASE}templates/marra-import.docx`} download>
              Namuna .docx
            </a>
            <a className="btn btn-ghost btn-sm" href={`${BASE}templates/marra-import.xlsx`} download>
              Namuna .xlsx
            </a>
            <Button kind="well" small onClick={downloadCsv}>
              Namuna .csv
            </Button>
          </div>
          <details className="legend-d">
            <summary>Turlar va javob yozilishi</summary>
            <ul>
              <li><b>single</b> — bitta javob: harf (b)</li>
              <li><b>multi</b> — bir nechta: a,c</li>
              <li><b>tfng</b> / <b>ynng</b> — true, false, not_given / yes, no, not_given</li>
              <li><b>short</b> — son yoki matn; bir nechta to'g'ri yozilish: colour|color</li>
              <li><b>matching</b> — JSON: {'{"1":"B","2":"A"}'}</li>
              <li><b>writing</b>, <b>speaking</b> — javob kerak emas</li>
            </ul>
          </details>
        </Card>

        <Card
          className="imp-pv"
          title="Oldindan ko'rish"
          actions={
            rows.length > 0 && (
              <>
                <Badge tone="ink">{rows.length} savol</Badge>
                {bad > 0 && <Badge tone="milliy">{bad} ta xato</Badge>}
                {parsed?.images ? <Badge>{parsed.images} rasm</Badge> : null}
              </>
            )
          }
        >
          {mode === 'file' && parsed && parsed.warnings.length > 0 && (
            <div className="warns">
              {parsed.warnings.slice(0, 6).map((w, i) => (
                <div key={i}>{w}</div>
              ))}
              {parsed.warnings.length > 6 && <div className="mut">yana {parsed.warnings.length - 6} ta ogohlantirish</div>}
            </div>
          )}
          {rows.length === 0 ? (
            <Empty hint="Fayl tanlang yoki jadvalni joylang — savollar shu yerda o'quvchi ko'radigan ko'rinishda chiqadi.">Hali savol yo'q</Empty>
          ) : (
            <div className="pq-list">
              {rows.slice(0, 300).map((r, i) => (
                <PreviewRow
                  key={i}
                  n={i + 1}
                  r={r}
                  problem={problems[i]}
                  failed={report?.errors.find((e) => e.row === i + 1)?.message}
                  onEdit={() => setEditing(i)}
                  onRemove={() => {
                    const before = rows;
                    setRows(rows.filter((_, j) => j !== i));
                    toast.undo(`${i + 1}-qator olib tashlandi`, () => setRows(before));
                  }}
                />
              ))}
              {rows.length > 300 && <div className="mut small">… yana {rows.length - 300} ta qator (hammasi import qilinadi)</div>}
            </div>
          )}

          <div className="imp-target">
            <div className="grid2">
              <Field label="Test" group>
                <Select value={testId} onChange={(v) => (setTestId(v), setSectionId(''), setReport(null))} options={testOpts} placeholder={tests.data ? 'Testni tanlang' : 'Yuklanmoqda…'} searchable aria-label="Test" />
              </Field>
              <Field label="Blok" group>
                <Select value={sectionId} onChange={setSectionId} options={secOpts} disabled={!full.data} placeholder={testId ? (full.data ? 'Blokni tanlang' : 'Yuklanmoqda…') : 'Avval testni tanlang'} aria-label="Blok" />
              </Field>
            </div>
            {!topicSet && rows.some((r) => r.topic.trim()) && <span className="hint">Mavzular test tanlangach tekshiriladi.</span>}
            <Button kind="ink" disabled={!sectionId || !valid.length || sending} onClick={() => void send()}>
              {sending ? 'Qo\'shilmoqda…' : valid.length ? `${valid.length} ta savolni ${test ? `«${test.title}» ga` : ''} qo'shish` : "Qo'shish"}
            </Button>
            {bad > 0 && valid.length > 0 && <span className="hint">Xato {bad} ta qator o'tkazib yuboriladi — «Tuzatish» bilan to'g'rilash mumkin.</span>}
          </div>

          {report && (
            <div className={`report${report.errors.length ? ' has-err' : ''}`}>
              <div className="row gap8 wrap">
                <b>Qo'shildi: {report.created} / {report.sent}</b>
                <span className="grow" />
                <Button kind="ghost" small onClick={() => nav(`/tests/${testId}`)}>
                  Testni ochish
                </Button>
              </div>
              {report.errors.length > 0 && (
                <ul>
                  {report.errors.slice(0, 20).map((e) => (
                    <li key={e.row}>
                      {e.row}-qator: {e.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>
      </div>
      <RowEditor
        row={editing !== null ? rows[editing] : null}
        n={(editing ?? 0) + 1}
        topics={subject?.topics.map((t) => t.title) ?? null}
        onClose={() => setEditing(null)}
        onSave={(r) => {
          setRows(rows.map((x, j) => (j === editing ? r : x)));
          setEditing(null);
        }}
      />
    </>
  );
}

function PreviewRow({ n, r, problem, failed, onEdit, onRemove }: { n: number; r: ImportRow; problem: string | null; failed?: string; onEdit: () => void; onRemove: () => void }) {
  const type = typeOf(r);
  const correct = r.correct.trim().toLowerCase();
  const isRight = (i: number) => (type === 'multi' ? correct.split(/[\s,;]+/).includes(LETTERS[i]) : correct === LETTERS[i]);
  const err = problem ?? failed;
  return (
    <div className={`pq${err ? ' is-bad' : ''}`}>
      <span className="pq-n">{n}</span>
      <div className="pq-b">
        <Rich className="pq-prompt" text={r.prompt || '—'} />
        {(type === 'single' || type === 'multi') && r.options.length > 0 && (
          <div className="pq-opts">
            {r.options.map((o, i) => (
              <span key={i} className={isRight(i) ? 'is-right' : ''}>
                <b>{LETTERS[i].toUpperCase()})</b> <Rich inline text={o} />
              </span>
            ))}
          </div>
        )}
        {type && type !== 'single' && type !== 'multi' && r.correct.trim() && <div className="small mut">Javob: {r.correct}</div>}
        {err && <div className="pq-err">{err}</div>}
      </div>
      <div className="pq-side">
        <Badge tone="line">{type ? TYPE_LABEL[type] : r.type || '?'}</Badge>
        {r.topic.trim() && <Badge>{r.topic}</Badge>}
        <div className="row gap6">
          <Button kind="well" small onClick={onEdit}>
            Tuzatish
          </Button>
          <button type="button" className="btn-ic" aria-label={`${n}-qatorni olib tashlash`} onClick={onRemove}>
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

function RowEditor({ row, n, topics, onClose, onSave }: { row: ImportRow | null; n: number; topics: string[] | null; onClose: () => void; onSave: (r: ImportRow) => void }) {
  const [r, setR] = useState<ImportRow | null>(null);
  const [lastRow, setLastRow] = useState<ImportRow | null>(null);
  if (row !== lastRow) {
    setLastRow(row);
    setR(row ? { ...row, type: typeOf(row) ?? row.type, options: [...row.options] } : null);
  }
  if (!r) return null;
  const set = (p: Partial<ImportRow>) => setR({ ...r, ...p });
  const type = typeOf(r);
  const choice = type === 'single' || type === 'multi';
  const problem = rowProblem(r, topics ? new Set(topics.map((t) => t.toLowerCase())) : null);
  const correctHint: Record<string, string> = { single: 'Harf: b', multi: 'Harflar: a,c', tfng: 'true, false yoki not_given', ynng: 'yes, no yoki not_given', short: "Son yoki matn; bir nechta: colour|color", matching: 'JSON: {"1":"B","2":"A"}', writing: 'Kerak emas', speaking: 'Kerak emas' };
  return (
    <Modal
      open
      onClose={onClose}
      title={`${n}-qatorni tuzatish`}
      size="lg"
      footer={
        <>
          {problem ? <span className="txt-bad small grow">{problem}</span> : <span className="small grow mut">Xato yo'q</span>}
          <Button kind="well" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="ink" onClick={() => onSave(r)}>
            Saqlash
          </Button>
        </>
      }
    >
      <div className="stack12">
        <div className="grid2">
          <Field label="Turi" group>
            <Select value={type ?? ''} onChange={(v) => set({ type: v })} options={(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))} placeholder={r.type || 'Tanlang'} aria-label="Turi" />
          </Field>
          <Field label="Mavzu" group={!!topics}>
            {topics ? (
              <Select value={r.topic} onChange={(v) => set({ topic: v })} options={[{ value: '', label: 'Mavzusiz', text: 'Mavzusiz' }, ...topics.map((t) => ({ value: t, label: t }))]} aria-label="Mavzu" />
            ) : (
              <input value={r.topic} onChange={(e) => set({ topic: e.target.value })} />
            )}
          </Field>
        </div>
        <div className="field">
          <span className="field-l">Savol matni</span>
          <RichField value={r.prompt} onChange={(v) => set({ prompt: v })} minRows={3} label="Savol matni" />
        </div>
        {choice && (
          <div className="field">
            <span className="field-l">Variantlar</span>
            <div className="stack8">
              {r.options.map((o, i) => (
                <div key={i} className="row gap8">
                  <span className="opt-l is-sm">{LETTERS[i].toUpperCase()}</span>
                  <input className="grow" value={o} aria-label={`${LETTERS[i].toUpperCase()} variant`} onChange={(e) => set({ options: r.options.map((x, j) => (j === i ? e.target.value : x)) })} />
                  <button type="button" className="btn-ic" aria-label="Variantni o'chirish" onClick={() => set({ options: r.options.filter((_, j) => j !== i) })}>
                    ×
                  </button>
                </div>
              ))}
              {r.options.length < 10 && (
                <Button kind="well" small onClick={() => set({ options: [...r.options, ''] })}>
                  Variant qo'shish
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="grid2">
          <Field label="To'g'ri javob" hint={correctHint[type ?? ''] ?? ''}>
            <input value={r.correct} onChange={(e) => set({ correct: e.target.value })} className={type === 'matching' ? 'mono' : undefined} />
          </Field>
          <Field label="Izoh">
            <input value={r.explanation} onChange={(e) => set({ explanation: e.target.value })} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
