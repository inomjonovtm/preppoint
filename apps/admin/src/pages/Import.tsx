import { useMemo, useState } from 'react';
import type { AdminTestFull, AdminTestRow, ImportReport, ImportRow } from '@marra/shared';
import { api } from '../api';
import { Button, Card, Field, act, useLoad } from '../ui';

const HEADERS = ['turi', 'savol', 'A', 'B', 'C', 'D', 'E', "to'g'ri", 'izoh', 'mavzu'];
const TEMPLATE = [
  HEADERS,
  ['single', '2x + 3 = 11 tenglamaning ildizi?', '3', '4', '5', '7', '', 'b', '2x = 8, x = 4', 'Tenglamalar'],
  ['short', '$\\frac{1}{2} + \\frac{1}{4}$ ni hisoblang', '', '', '', '', '', '3/4', '', 'Sonlar va hisoblash'],
  ['tfng', 'The author visited Paris in 2010.', '', '', '', '', '', 'not_given', '', ''],
  ['multi', 'Tub sonlarni belgilang', '2', '4', '7', '9', '', 'a,c', '', ''],
];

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
  const t = parseTable(text);
  const body = t.length && /^(turi|type)$/i.test(t[0][0]?.trim() ?? '') ? t.slice(1) : t;
  return body.map((r) => ({ type: r[0] ?? '', prompt: r[1] ?? '', options: r.slice(2, 7).map((x) => x.trim()).filter(Boolean), correct: r[7] ?? '', explanation: r[8] ?? '', topic: r[9] ?? '' }));
}

const toCsv = (rows: string[][]) => '﻿' + rows.map((r) => r.map((c) => (/[",\n;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');

export function ImportPage() {
  const tests = useLoad(() => api<AdminTestRow[]>('/tests'));
  const [testId, setTestId] = useState('');
  const full = useLoad(() => (testId ? api<AdminTestFull>(`/tests/${testId}`) : Promise.resolve(null)), [testId]);
  const [sectionId, setSectionId] = useState('');
  const [text, setText] = useState('');
  const [report, setReport] = useState<ImportReport | null>(null);
  const rows = useMemo(() => (text.trim() ? toRows(text) : []), [text]);
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(TEMPLATE)], { type: 'text/csv;charset=utf-8' }));
    a.download = 'marra_savollar_namuna.csv';
    a.click();
  };
  return (
    <>
      <div className="page-h">
        <h1>Import</h1>
        <Button kind="ghost" onClick={download}>Namuna CSV yuklab olish</Button>
      </div>
      <Card title="1. Qaysi testga">
        <div className="grid2">
          <Field label="Test">
            <select value={testId} onChange={(e) => (setTestId(e.target.value), setSectionId(''))}>
              <option value="">Tanlang</option>
              {tests.data?.map((t) => <option key={t.id} value={t.id}>{t.examCode.toUpperCase()} · {t.subjectTitle} · {t.title}</option>)}
            </select>
          </Field>
          <Field label="Bo'lim">
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} disabled={!full.data}>
              <option value="">Tanlang</option>
              {full.data?.sections.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.questions.length} savol)</option>)}
            </select>
          </Field>
        </div>
      </Card>
      <Card title="2. Jadval">
        <p className="mut small" style={{ marginTop: 0 }}>
          Ustunlar: {HEADERS.join(' · ')}. Excel'da jadvalni belgilab nusxalang va shu yerga joylang, yoki CSV faylni tanlang.
          Turlar: single, multi, tfng, ynng, short, matching, writing, speaking. To'g'ri javob: harf (b), bir nechta (a,c), true/false/not_given, son yoki matn (variantlar | bilan).
        </p>
        <input type="file" accept=".csv,.tsv,.txt" style={{ border: 0 }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
        <textarea className="mt" value={text} onChange={(e) => setText(e.target.value)} placeholder="Shu yerga joylang" style={{ minHeight: 160, fontFamily: 'monospace', fontSize: 12 }} />
        {rows.length > 0 && (
          <div className="table-wrap mt">
            <table>
              <thead><tr><th>#</th><th>Turi</th><th>Savol</th><th>Variantlar</th><th>Javob</th><th>Mavzu</th></tr></thead>
              <tbody>{rows.slice(0, 200).map((r, i) => <tr key={i}><td>{i + 1}</td><td>{r.type}</td><td>{r.prompt.slice(0, 120)}</td><td>{r.options.join(' / ')}</td><td>{r.correct}</td><td>{r.topic}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        <div className="row gap8 mt">
          <Button kind="ink" disabled={!sectionId || !rows.length} onClick={() => act(async () => setReport(await api<ImportReport>('/import', { body: { sectionId, rows } })))}>
            {rows.length} ta savolni import qilish
          </Button>
        </div>
        {report && (
          <div className="mt">
            <b>Qo'shildi: {report.created}</b>
            {report.errors.length > 0 && (
              <div className="alert mt">
                Xatolar ({report.errors.length}):
                <ul>{report.errors.map((e) => <li key={e.row}>{e.row}-qator: {e.message}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
