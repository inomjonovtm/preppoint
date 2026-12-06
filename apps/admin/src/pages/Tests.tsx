import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminExam, AdminTestFull, AdminTestRow } from '@marra/shared';
import { Modal, Segmented, Select, Stepper, Toggle } from '../controls';
import { api } from '../api';
import { Badge, Button, Card, EXAM_COLOR, Empty, Field, Loadable, PageHead, SearchInput, Table, act, examTone, fmtDate, useLoad } from '../ui';

const KIND: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq' };

export function TestsPage() {
  const nav = useNavigate();
  const [exam, setExam] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const list = useLoad(() => api<AdminTestRow[]>('/tests', { query: { exam, kind, status } }), [exam, kind, status]);
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  return (
    <>
      <PageHead
        title="Testlar"
        sub="Daraja testlari, to'liq mocklar va mavzu bo'yicha mashqlar"
        actions={
          <>
            <Button kind="well" onClick={() => nav('/ai-generator')}>
              AI generator
            </Button>
            <Button kind="ink" onClick={() => setCreating(true)}>
              Yangi test
            </Button>
          </>
        }
      />
      <Card flush>
        <div className="filters">
          <Segmented
            value={exam}
            onChange={setExam}
            aria-label="Imtihon"
            options={[
              { value: '', label: 'Hammasi' },
              { value: 'sat', label: 'SAT', tone: 'sat' },
              { value: 'ielts', label: 'IELTS', tone: 'ielts' },
              { value: 'milliy', label: 'Milliy', tone: 'milliy' },
              { value: 'cefr', label: 'CEFR', tone: 'cefr' },
            ]}
          />
          <Select value={kind} onChange={setKind} className="w180" aria-label="Turi" options={[{ value: '', label: 'Barcha turlar' }, ...Object.entries(KIND).map(([value, label]) => ({ value, label }))]} />
          <Segmented
            value={status}
            onChange={setStatus}
            aria-label="Holat"
            options={[
              { value: '', label: 'Har qanday' },
              { value: 'published', label: 'Nashr' },
              { value: 'draft', label: 'Qoralama' },
            ]}
          />
          <span className="grow" />
          <SearchInput value={q} onChange={setQ} placeholder="Nomi yoki fan bo'yicha" width={260} />
        </div>
        <Loadable state={list}>
          {(rows) => {
            const s = q.trim().toLowerCase();
            const shown = s ? rows.filter((t) => `${t.title} ${t.subjectTitle}`.toLowerCase().includes(s)) : rows;
            return shown.length === 0 ? (
              <Empty
                hint={rows.length ? "Filtr yoki qidiruvni o'zgartirib ko'ring." : "Birinchi testni yarating yoki Word/Excel fayldan import qiling."}
                action={
                  !rows.length && (
                    <Button kind="ink" small onClick={() => setCreating(true)}>
                      Yangi test
                    </Button>
                  )
                }
              >
                {rows.length ? 'Hech narsa topilmadi' : "Hali test yo'q"}
              </Empty>
            ) : (
              <Table maxH="calc(100vh - 260px)">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Fan</th>
                    <th>Turi</th>
                    <th className="num">Savollar</th>
                    <th>Holat</th>
                    <th className="num">Yechilgan</th>
                    <th>O'zgargan</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t) => (
                    <tr key={t.id} className="click" tabIndex={0} onClick={() => nav(`/tests/${t.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/tests/${t.id}`)}>
                      <td>
                        <b>{t.title}</b> {t.pro && <Badge tone="ink">Pro</Badge>}
                      </td>
                      <td>
                        <span className="cell-ex">
                          <i className="dot" style={{ background: EXAM_COLOR[t.examCode] }} />
                          {t.subjectTitle}
                          {t.variant ? <span className="mut"> · {t.variant}</span> : ''}
                        </span>
                      </td>
                      <td>{KIND[t.kind]}</td>
                      <td className="num">
                        {t.questionCount} <span className="mut">· {t.minutes} daq</span>
                      </td>
                      <td>{t.status === 'published' ? <Badge tone="ink">nashr</Badge> : <Badge>qoralama</Badge>}</td>
                      <td className="num">{t.attempts}</td>
                      <td className="mut">{fmtDate(t.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            );
          }}
        </Loadable>
      </Card>
      <NewTest open={creating} onClose={() => setCreating(false)} exams={exams.data ?? []} onCreated={(id) => nav(`/tests/${id}`)} />
    </>
  );
}

function NewTest({ open, onClose, exams, onCreated }: { open: boolean; onClose: () => void; exams: AdminExam[]; onCreated: (id: string) => void }) {
  const [form, setForm] = useState({ subjectId: '', kind: 'practice', title: '', minutes: 20, pro: false, variant: '' });
  const subjects = exams.flatMap((e) => e.subjects.map((s) => ({ ...s, examTitle: e.title })));
  const subject = subjects.find((s) => s.id === form.subjectId);
  const ok = !!form.subjectId && !!form.title.trim();
  const create = () =>
    act(async () => {
      const t = await api<AdminTestFull>('/tests', { body: { ...form, variant: subject?.examCode === 'ielts' ? form.variant || null : null } });
      onCreated(t.id);
    });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Yangi test"
      footer={
        <>
          <Button kind="well" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="ink" disabled={!ok} onClick={() => void create()}>
            Yaratish va ochish
          </Button>
        </>
      }
    >
      <div className="stack14">
        <Field label="Fan / bo'lim" group>
          <Select
            value={form.subjectId}
            onChange={(v) => setForm({ ...form, subjectId: v })}
            searchable
            aria-label="Fan"
            options={subjects.map((s) => ({ value: s.id, label: s.title, text: `${s.examTitle} ${s.title}`, hint: s.examTitle, dot: EXAM_COLOR[s.examCode] }))}
            placeholder="Fanni tanlang"
          />
        </Field>
        <Field label="Nomi">
          <input data-autofocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Masalan: Algebra — mashq 1" />
        </Field>
        <Field label="Turi" group>
          <Segmented value={form.kind} onChange={(v) => setForm({ ...form, kind: v })} aria-label="Turi" options={Object.entries(KIND).map(([value, label]) => ({ value, label }))} />
        </Field>
        <div className="row gap16 wrap">
          <Field label="Vaqt" group>
            <Stepper value={form.minutes} onChange={(v) => setForm({ ...form, minutes: v })} min={1} max={600} suffix="daqiqa" aria-label="Vaqt, daqiqa" />
          </Field>
          {subject?.examCode === 'ielts' && (
            <Field label="IELTS turi" group>
              <Segmented
                value={form.variant}
                onChange={(v) => setForm({ ...form, variant: v })}
                aria-label="IELTS turi"
                options={[
                  { value: '', label: 'Ikkalasi' },
                  { value: 'academic', label: 'Academic' },
                  { value: 'general', label: 'General' },
                ]}
              />
            </Field>
          )}
        </div>
        <Toggle checked={form.pro} onChange={(v) => setForm({ ...form, pro: v })} label="Faqat Pro foydalanuvchilar uchun" />
      </div>
    </Modal>
  );
}
