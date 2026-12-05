import { useState } from 'react';
import type { AdminExam } from '@marra/shared';
import { api } from '../api';
import { Badge, Button, Card, Loadable, act, examTone, useLoad } from '../ui';

export function ExamsPage() {
  const s = useLoad(() => api<AdminExam[]>('/exams'));
  const [newTopic, setNewTopic] = useState<Record<string, string>>({});
  const [sub, setSub] = useState({ examCode: 'milliy', slug: '', title: '' });
  return (
    <>
      <div className="page-h">
        <h1>Fanlar va mavzular</h1>
      </div>
      <Card title="Yangi fan / bo'lim">
        <div className="row gap8 wrap">
          <select value={sub.examCode} onChange={(e) => setSub({ ...sub, examCode: e.target.value })} style={{ width: 170 }}>
            <option value="milliy">Milliy sertifikat</option>
            <option value="sat">SAT</option>
            <option value="ielts">IELTS</option>
          </select>
          <input placeholder="slug (masalan: informatika)" value={sub.slug} onChange={(e) => setSub({ ...sub, slug: e.target.value })} style={{ maxWidth: 240 }} />
          <input placeholder="Nomi" value={sub.title} onChange={(e) => setSub({ ...sub, title: e.target.value })} style={{ maxWidth: 260 }} />
          <Button disabled={!sub.slug || !sub.title} onClick={() => act(() => api('/subjects', { body: sub }), "Qo'shildi").then((ok) => ok && (setSub({ ...sub, slug: '', title: '' }), s.reload()))}>Qo'shish</Button>
        </div>
      </Card>
      <Loadable state={s}>
        {(exams) => (
          <>
            {exams.map((e) => (
              <Card key={e.code} title={<><Badge tone={examTone(e.code)}>{e.title}</Badge></>}>
                <div className="stack">
                  {e.subjects.map((x) => (
                    <div key={x.id} className="q">
                      <div className="q-h">
                        <h3 className="grow">{x.title} <span className="mut small">({x.slug})</span></h3>
                        <span className="small mut">{x.tests.published} nashr · {x.tests.draft} qoralama</span>
                        <Button small kind="ghost" onClick={() => act(() => api(`/subjects/${x.id}`, { method: 'PATCH', body: { active: !x.active } }), x.active ? "O'chirildi" : 'Yoqildi').then((ok) => ok && s.reload())}>
                          {x.active ? 'Yashirish' : "Ko'rsatish"}
                        </Button>
                      </div>
                      <div className="row gap8 wrap">
                        {x.topics.map((t) => (
                          <span key={t.id} className="badge">
                            {t.title}{' '}
                            <a href="#" onClick={(ev) => (ev.preventDefault(), act(() => api(`/topics/${t.id}`, { method: 'DELETE' }), "O'chirildi", `«${t.title}» o'chirilsinmi?`).then((ok) => ok && s.reload()))}>×</a>
                          </span>
                        ))}
                      </div>
                      <div className="row gap8">
                        <input placeholder="Yangi mavzu" value={newTopic[x.id] ?? ''} onChange={(ev) => setNewTopic({ ...newTopic, [x.id]: ev.target.value })} style={{ maxWidth: 360 }} />
                        <Button small kind="ink" disabled={!newTopic[x.id]?.trim()} onClick={() => act(() => api('/topics', { body: { subjectId: x.id, title: newTopic[x.id] } }), "Qo'shildi").then((ok) => ok && (setNewTopic({ ...newTopic, [x.id]: '' }), s.reload()))}>Qo'shish</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </>
        )}
      </Loadable>
    </>
  );
}
