import { useState } from 'react';
import type { AdminExam, AdminExamDate } from '@marra/shared';
import { DatePicker, Segmented, Select, fmtYmd } from '../controls';
import { api } from '../api';
import { Button, Card, EXAM_COLOR, EXAM_TITLE, Empty, Field, Loadable, PageHead, Table, act, useLoad } from '../ui';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function ExamDatesPage() {
  const s = useLoad(() => api<AdminExamDate[]>('/exam-dates'));
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  const [f, setF] = useState({ examCode: 'sat', subjectSlug: '', date: '', note: '' });
  const subjects = exams.data?.find((e) => e.code === f.examCode)?.subjects ?? [];
  const now = today();
  return (
    <>
      <PageHead title="Imtihon sanalari" sub="Ro'yxatdan o'tishdagi kalendarda shu sanalar rangli belgilanadi" />
      <Card title="Rasmiy sana qo'shish">
        <div className="date-form">
          <Field label="Imtihon" group>
            <Segmented
              value={f.examCode}
              onChange={(v) => setF({ ...f, examCode: v, subjectSlug: '' })}
              aria-label="Imtihon"
              options={[
                { value: 'sat', label: 'SAT', tone: 'sat' },
                { value: 'ielts', label: 'IELTS', tone: 'ielts' },
                { value: 'milliy', label: 'Milliy', tone: 'milliy' },
                { value: 'cefr', label: 'CEFR', tone: 'cefr' },
              ]}
            />
          </Field>
          <Field label="Fan" group hint={f.examCode === 'milliy' ? "Bo'sh — barcha fanlar" : undefined}>
            <Select value={f.subjectSlug} onChange={(v) => setF({ ...f, subjectSlug: v })} aria-label="Fan" options={[{ value: '', label: 'Barcha fanlar' }, ...subjects.map((x) => ({ value: x.slug, label: x.title }))]} />
          </Field>
          <Field label="Sana" group>
            <DatePicker value={f.date} onChange={(v) => setF({ ...f, date: v })} aria-label="Sana" />
          </Field>
          <Field label="Izoh">
            <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="masalan: ro'yxat 1-dekabrgacha" />
          </Field>
          <Button kind="ink" disabled={!f.date} onClick={() => act(() => api('/exam-dates', { body: { ...f, subjectSlug: f.subjectSlug || null } }), "Qo'shildi").then((ok) => ok && (setF({ ...f, date: '', note: '' }), s.reload()))}>
            Qo'shish
          </Button>
        </div>
      </Card>
      <Card flush>
        <Loadable state={s}>
          {(rows) =>
            rows.length === 0 ? (
              <Empty hint="Yuqoridagi formadan birinchi sanani qo'shing.">Sana yo'q</Empty>
            ) : (
              <Table maxH="calc(100vh - 380px)">
                <thead>
                  <tr>
                    <th>Imtihon</th>
                    <th>Sana</th>
                    <th>Izoh</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={r.date < now ? 'is-past' : undefined}>
                      <td>
                        <span className="cell-ex">
                          <i className="dot" style={{ background: EXAM_COLOR[r.examCode] }} />
                          <b>{EXAM_TITLE[r.examCode] ?? r.examCode}</b>
                          {r.subjectSlug ? <span className="mut"> · {r.subjectSlug}</span> : ''}
                        </span>
                      </td>
                      <td>
                        {fmtYmd(r.date) || r.date}
                        {r.date < now && <span className="mut small"> · o'tgan</span>}
                      </td>
                      <td className="mut">{r.note}</td>
                      <td className="right">
                        <Button small kind="danger" onClick={() => act(() => api(`/exam-dates/${r.id}`, { method: 'DELETE' }), "O'chirildi", `${fmtYmd(r.date)} sanasi o'chirilsinmi?`).then((ok) => ok && s.reload())}>
                          O'chirish
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          }
        </Loadable>
      </Card>
    </>
  );
}
