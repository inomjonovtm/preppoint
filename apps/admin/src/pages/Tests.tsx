import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminExam, AdminTestFull, AdminTestRow } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Field, Loadable, act, examTone, fmtDate, useLoad } from '../ui';

const KIND: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq' };

export function TestsPage() {
  const nav = useNavigate();
  const [exam, setExam] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const list = useLoad(() => api<AdminTestRow[]>('/tests', { query: { exam, kind, status } }), [exam, kind, status]);
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  const [form, setForm] = useState({ subjectId: '', kind: 'practice', title: '', minutes: 20, pro: false, variant: '' });
  const subjects = exams.data?.flatMap((e) => e.subjects.map((s) => ({ ...s, examTitle: e.title }))) ?? [];
  const create = () =>
    act(async () => {
      const t = await api<AdminTestFull>('/tests', { body: { ...form, variant: form.variant || null } });
      nav(`/tests/${t.id}`);
    });
  return (
    <>
      <div className="page-h">
        <h1>Testlar</h1>
      </div>
      <Card title="Yangi test">
        <div className="grid4">
          <Field label="Fan / bo'lim">
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              <option value="">Tanlang</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.examTitle} · {s.title}</option>)}
            </select>
          </Field>
          <Field label="Turi">
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Nomi"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Vaqt (daqiqa)"><input type="number" min={1} max={600} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} /></Field>
        </div>
        <div className="row gap12 mt">
          <label className="row gap8"><input type="checkbox" checked={form.pro} onChange={(e) => setForm({ ...form, pro: e.target.checked })} /> Faqat Pro</label>
          <select value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} style={{ width: 200 }}>
            <option value="">IELTS turi: har ikkisi</option>
            <option value="academic">Academic</option>
            <option value="general">General</option>
          </select>
          <div className="grow" />
          <Button kind="ink" disabled={!form.subjectId || !form.title.trim()} onClick={create}>Yaratish</Button>
        </div>
      </Card>
      <Card>
        <div className="row gap8 wrap">
          <select value={exam} onChange={(e) => setExam(e.target.value)} style={{ width: 170 }}>
            <option value="">Barcha imtihonlar</option>
            <option value="sat">SAT</option>
            <option value="ielts">IELTS</option>
            <option value="milliy">Milliy sertifikat</option>
          </select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: 170 }}>
            <option value="">Barcha turlar</option>
            {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 170 }}>
            <option value="">Har qanday holat</option>
            <option value="published">Nashr qilingan</option>
            <option value="draft">Qoralama</option>
          </select>
        </div>
        <Loadable state={list}>
          {(rows) =>
            rows.length === 0 ? <div className="empty">Test yo'q</div> : (
              <div className="table-wrap mt">
                <table>
                  <thead><tr><th>Test</th><th>Fan</th><th>Turi</th><th>Savollar</th><th>Holat</th><th>Yechilgan</th><th>O'zgargan</th></tr></thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={t.id} className="click" onClick={() => nav(`/tests/${t.id}`)}>
                        <td><b>{t.title}</b> {t.pro && <Badge tone="ink">Pro</Badge>}</td>
                        <td><Badge tone={examTone(t.examCode)}>{t.examCode.toUpperCase()}</Badge> {t.subjectTitle}{t.variant ? ` · ${t.variant}` : ''}</td>
                        <td>{KIND[t.kind]}</td>
                        <td>{t.questionCount} · {t.minutes} daq</td>
                        <td>{t.status === 'published' ? <Badge tone="ink">nashr</Badge> : <Badge>qoralama</Badge>}</td>
                        <td>{t.attempts}</td>
                        <td>{fmtDate(t.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loadable>
      </Card>
    </>
  );
}
