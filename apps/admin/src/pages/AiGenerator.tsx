import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { AdminExam, AdminTestFull, AdminTestRow, AiGenerateRes } from '@marra/shared';
import { Select } from '../controls';
import { api } from '../api';
import { Button, Card, EXAM_COLOR, Empty, Field, PageHead, Spinner, toast, useLoad } from '../ui';
import { AiBusy, AiErrorNote, AiFields, AiSubmit, aiDoneText, defaultAiForm, useAiRun, type AiForm } from './ai/AiForm';
import { KIND_LABEL } from './editor/model';

/** Alohida AI generator: avval test va blok tanlanadi, keyin savollar yaratiladi. */
export function AiGeneratorPage() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const testId = params.get('test') ?? '';
  const [sectionId, setSectionId] = useState('');
  const [form, setForm] = useState<AiForm>(() => defaultAiForm());
  const [done, setDone] = useState<(AiGenerateRes & { testId: string; block: string }) | null>(null);
  const { busy, error, setError, run } = useAiRun();

  const tests = useLoad(() => api<AdminTestRow[]>('/tests'));
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  const full = useLoad(() => (testId ? api<AdminTestFull>(`/tests/${testId}`) : Promise.resolve(null)), [testId]);
  const test = full.data && full.data.id === testId ? full.data : null;
  const subject = exams.data?.flatMap((e) => e.subjects).find((s) => s.id === test?.subjectId);
  const section = test?.sections.find((s) => s.id === sectionId);

  // Test almashganda: birinchi blok va imtihonga mos til tanlanadi.
  useEffect(() => {
    if (!test) return;
    setSectionId((cur) => (test.sections.some((s) => s.id === cur) ? cur : test.sections[0]?.id ?? ''));
    setForm((f) => ({ ...defaultAiForm(test.examCode, test.topicId), type: f.type, count: f.count, difficulty: f.difficulty, instructions: f.instructions }));
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test?.id]);

  const pickTest = (v: string) => {
    setDone(null);
    setParams(v ? { test: v } : {}, { replace: true });
  };

  const submit = async () => {
    if (!section?.id || !test) return;
    const r = await run(() => api<AiGenerateRes>('/ai/generate', { body: { ...form, instructions: form.instructions?.trim() || undefined, sectionId: section.id } }));
    if (!r) return;
    toast.ok(aiDoneText(r));
    setDone({ ...r, testId: test.id, block: section.title });
    full.reload();
  };

  const rows = tests.data ?? [];
  return (
    <>
      <PageHead
        title="AI generator"
        sub="Claude tanlangan test blokiga savollar yozadi — ular qoralama bo'lib qo'shiladi, nashrdan oldin tekshiring"
        actions={
          <Link className="btn btn-well" to="/tests">
            Testlar
          </Link>
        }
      />
      <div className="aig">
        <Card title="1. Qayerga qo'shiladi" className="aig-where">
          <div className="stack14">
            <Field label="Test" group>
              {tests.error ? (
                <div className="alert">{tests.error}</div>
              ) : (
                <Select
                  value={testId}
                  onChange={pickTest}
                  searchable
                  aria-label="Test"
                  placeholder={tests.loading ? 'Yuklanmoqda…' : 'Testni tanlang'}
                  options={rows.map((t) => ({ value: t.id, label: t.title, text: `${t.title} ${t.subjectTitle}`, hint: `${t.subjectTitle} · ${KIND_LABEL[t.kind] ?? t.kind} · ${t.questionCount} savol`, dot: EXAM_COLOR[t.examCode] }))}
                />
              )}
            </Field>
            {testId && !test && !full.error && <Spinner />}
            {full.error && <div className="alert">{full.error}</div>}
            {test && (
              <Field label="Blok" group hint={section?.passage?.body?.trim() ? 'Blokda matn bor — savollar shu matnga tayanadi.' : undefined}>
                <Select
                  value={sectionId}
                  onChange={(v) => (setSectionId(v), setDone(null))}
                  aria-label="Blok"
                  options={test.sections.map((s, i) => ({
                    value: s.id ?? '',
                    label: `Blok ${i + 1} · ${s.title || 'nomsiz'}`,
                    text: `${i + 1} ${s.title}`,
                    hint: [`${s.questions.length} savol`, s.passage?.body?.trim() && 'matn', s.audioMediaId && 'audio'].filter(Boolean).join(' · '),
                  }))}
                />
              </Field>
            )}
            {test && (
              <Link className="btn btn-well btn-sm" to={`/tests/${test.id}`}>
                Testni muharrirda ochish
              </Link>
            )}
          </div>
        </Card>

        <Card title="2. Savollar" className="aig-form">
          {!test || !section ? (
            <Empty hint="Chapda test va blokni tanlang — keyin savol turi, soni va qiyinligini belgilaysiz.">Avval test va blokni tanlang</Empty>
          ) : busy ? (
            <AiBusy count={form.count} />
          ) : (
            <AiFields
              form={form}
              set={(p) => setForm((f) => ({ ...f, ...p }))}
              topics={subject?.topics ?? []}
              passage={!!section.passage?.body?.trim()}
              footer={
                <>
                  {error ? <AiErrorNote error={error} onGo={(to) => nav(to)} /> : null}
                  {done && (
                    <div className="ai-done" role="status">
                      <div className="grow">
                        <b>{aiDoneText(done)}</b>
                        <span>«{done.block}» blokiga qoralama sifatida qo'shildi.</span>
                      </div>
                      <Link className="btn btn-ink btn-sm" to={`/tests/${done.testId}${done.questionIds[0] ? `?q=${encodeURIComponent(done.questionIds[0])}` : ''}`}>
                        Tekshirish
                      </Link>
                    </div>
                  )}
                  <div className="row gap8 aig-go">
                    <AiSubmit busy={busy} count={form.count} onClick={() => void submit()} />
                    <Button kind="well" onClick={() => setForm(defaultAiForm(test.examCode, test.topicId))}>
                      Tozalash
                    </Button>
                  </div>
                </>
              }
            />
          )}
        </Card>
      </div>
    </>
  );
}
