import { useState } from 'react';
import type { AdminExam } from '@marra/shared';
import { Cross, Modal, Segmented } from '../controls';
import { api } from '../api';
import { Badge, Button, Card, EXAM_COLOR, Empty, Field, Loadable, PageHead, act, useLoad } from '../ui';

export function ExamsPage() {
  const s = useLoad(() => api<AdminExam[]>('/exams'));
  const [newTopic, setNewTopic] = useState<Record<string, string>>({});
  const [sub, setSub] = useState({ examCode: 'milliy', slug: '', title: '' });
  const [adding, setAdding] = useState(false);
  const [exam, setExam] = useState('');
  const addTopic = (sid: string) => act(() => api('/topics', { body: { subjectId: sid, title: newTopic[sid] } }), "Qo'shildi").then((ok) => ok && (setNewTopic({ ...newTopic, [sid]: '' }), s.reload()));
  return (
    <>
      <PageHead
        title="Fanlar va mavzular"
        sub="Mavzular savollarga va mashq testlariga bog'lanadi — reja shular bo'yicha tuziladi"
        actions={
          <Button kind="ink" onClick={() => setAdding(true)}>
            Yangi fan
          </Button>
        }
      />
      <Loadable state={s}>
        {(exams) => (
          <>
            <Segmented
              value={exam}
              onChange={setExam}
              aria-label="Imtihon"
              options={[{ value: '', label: 'Hammasi' }, ...exams.map((e) => ({ value: e.code, label: e.title, tone: (e.code === 'sat' ? 'sat' : e.code === 'ielts' ? 'ielts' : 'milliy') as 'sat' | 'ielts' | 'milliy' }))]}
            />
            {exams
              .filter((e) => !exam || e.code === exam)
              .map((e) => (
                <section key={e.code} className="ex-sec">
                  <h2 className="ex-h">
                    <i className="dot dot-lg" style={{ background: EXAM_COLOR[e.code] }} />
                    {e.title}
                    <span className="mut small">{e.subjects.length} fan</span>
                  </h2>
                  {e.subjects.length === 0 ? (
                    <Empty>Fan yo'q</Empty>
                  ) : (
                    <div className="subj-grid">
                      {e.subjects.map((x) => (
                        <Card key={x.id} className={`subj${x.active ? '' : ' is-off'}`}>
                          <div className="subj-h">
                            <div>
                              <h3>{x.title}</h3>
                              <span className="small mut">
                                {x.slug} · {x.tests.published} nashr · {x.tests.draft} qoralama
                              </span>
                            </div>
                            {!x.active && <Badge tone="line">yashirilgan</Badge>}
                            <Button small kind="well" onClick={() => act(() => api(`/subjects/${x.id}`, { method: 'PATCH', body: { active: !x.active } }), x.active ? 'Yashirildi' : "Ko'rsatildi").then((ok) => ok && s.reload())}>
                              {x.active ? 'Yashirish' : "Ko'rsatish"}
                            </Button>
                          </div>
                          <div className="topics">
                            {x.topics.length === 0 && <span className="small mut">Mavzu yo'q</span>}
                            {x.topics.map((t) => (
                              <span key={t.id} className="chip">
                                {t.title}
                                <button type="button" aria-label={`«${t.title}» mavzusini o'chirish`} onClick={() => act(() => api(`/topics/${t.id}`, { method: 'DELETE' }), "O'chirildi", `«${t.title}» o'chirilsinmi?`).then((ok) => ok && s.reload())}>
                                  <Cross size={9} />
                                </button>
                              </span>
                            ))}
                          </div>
                          <form
                            className="row gap8"
                            onSubmit={(ev) => {
                              ev.preventDefault();
                              if (newTopic[x.id]?.trim()) void addTopic(x.id);
                            }}
                          >
                            <input className="grow" placeholder="Yangi mavzu" aria-label={`${x.title}: yangi mavzu`} value={newTopic[x.id] ?? ''} onChange={(ev) => setNewTopic({ ...newTopic, [x.id]: ev.target.value })} />
                            <Button type="submit" small kind="ink" disabled={!newTopic[x.id]?.trim()}>
                              Qo'shish
                            </Button>
                          </form>
                        </Card>
                      ))}
                    </div>
                  )}
                </section>
              ))}
          </>
        )}
      </Loadable>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Yangi fan yoki bo'lim"
        footer={
          <>
            <Button kind="well" onClick={() => setAdding(false)}>
              Bekor qilish
            </Button>
            <Button kind="ink" disabled={!sub.slug || !sub.title} onClick={() => act(() => api('/subjects', { body: sub }), "Qo'shildi").then((ok) => ok && (setSub({ ...sub, slug: '', title: '' }), setAdding(false), s.reload()))}>
              Qo'shish
            </Button>
          </>
        }
      >
        <div className="stack14">
          <Field label="Imtihon" group>
            <Segmented
              value={sub.examCode}
              onChange={(v) => setSub({ ...sub, examCode: v })}
              aria-label="Imtihon"
              options={[
                { value: 'milliy', label: 'Milliy sertifikat', tone: 'milliy' },
                { value: 'sat', label: 'SAT', tone: 'sat' },
                { value: 'ielts', label: 'IELTS', tone: 'ielts' },
              ]}
            />
          </Field>
          <Field label="Nomi">
            <input data-autofocus value={sub.title} onChange={(e) => setSub({ ...sub, title: e.target.value })} placeholder="Informatika" />
          </Field>
          <Field label="Slug" hint="Kichik lotin harflari, raqam va «-»: informatika">
            <input value={sub.slug} onChange={(e) => setSub({ ...sub, slug: e.target.value.toLowerCase() })} placeholder="informatika" />
          </Field>
        </div>
      </Modal>
    </>
  );
}
