import { useState } from 'react';
import type { AdminExamDate } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Field, Loadable, act, examTone, useLoad } from '../ui';

export function ExamDatesPage() {
  const s = useLoad(() => api<AdminExamDate[]>('/exam-dates'));
  const [f, setF] = useState({ examCode: 'sat', subjectSlug: '', date: '', note: '' });
  return (
    <>
      <div className="page-h"><h1>Imtihon sanalari</h1></div>
      <Card title="Rasmiy sana qo'shish">
        <p className="mut small" style={{ marginTop: 0 }}>Ro'yxatdan o'tishdagi kalendarda shu sanalar rangli belgilanadi. Milliy sertifikat uchun fan slug'ini yozing yoki bo'sh qoldiring (barcha fanlar).</p>
        <div className="grid4">
          <Field label="Imtihon">
            <select value={f.examCode} onChange={(e) => setF({ ...f, examCode: e.target.value })}>
              <option value="sat">SAT</option><option value="ielts">IELTS</option><option value="milliy">Milliy sertifikat</option>
            </select>
          </Field>
          <Field label="Fan (ixtiyoriy)"><input value={f.subjectSlug} onChange={(e) => setF({ ...f, subjectSlug: e.target.value })} placeholder="matematika" /></Field>
          <Field label="Sana"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Izoh"><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="masalan: ro'yxat 1-dekabrgacha" /></Field>
        </div>
        <Button className="mt" kind="ink" disabled={!f.date} onClick={() => act(() => api('/exam-dates', { body: { ...f, subjectSlug: f.subjectSlug || null } }), "Qo'shildi").then((ok) => ok && (setF({ ...f, date: '', note: '' }), s.reload()))}>Qo'shish</Button>
      </Card>
      <Card>
        <Loadable state={s}>
          {(rows) => rows.length === 0 ? <div className="empty">Sana yo'q</div> : (
            <table>
              <tbody>{rows.map((r) => <tr key={r.id}><td><Badge tone={examTone(r.examCode)}>{r.examCode.toUpperCase()}</Badge> {r.subjectSlug ?? ''}</td><td>{r.date}</td><td className="mut">{r.note}</td><td><Button small kind="danger" onClick={() => act(() => api(`/exam-dates/${r.id}`, { method: 'DELETE' }), "O'chirildi").then((ok) => ok && s.reload())}>O'chirish</Button></td></tr>)}</tbody>
            </table>
          )}
        </Loadable>
      </Card>
    </>
  );
}
