import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AiGenerateRes } from '@marra/shared';
import { Modal } from '../../controls';
import { leaveTo } from '../../guard';
import { Button } from '../../ui';
import { AiBusy, AiErrorNote, AiFields, AiSubmit, defaultAiForm, useAiRun, type AiForm } from '../ai/AiForm';
import type { Ed } from './types';

/** «AI bilan yaratish» — tanlangan blokka Claude yozgan savollar qo'shiladi (qoralama). */
export function AiModal({ ed, sk, onClose, generate }: { ed: Ed; sk: string | null; onClose: () => void; generate: (sk: string, f: AiForm) => Promise<AiGenerateRes> }) {
  const nav = useNavigate();
  const s = ed.t.sections.find((x) => x._k === sk);
  const si = ed.t.sections.findIndex((x) => x._k === sk);
  const [form, setForm] = useState<AiForm>(() => defaultAiForm(ed.t.examCode, ed.t.topicId));
  const { busy, error, setError, run } = useAiRun();
  useEffect(() => {
    if (!sk) return;
    setError(null);
    // Blokdagi oxirgi savol mavzusi — standart mavzu.
    const last = s?.questions[s.questions.length - 1];
    setForm((f) => ({ ...f, topicId: last?.topicId ?? ed.t.topicId ?? f.topicId ?? null }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sk]);
  const close = () => !busy && onClose();
  const submit = async () => {
    if (!sk) return;
    const r = await run(() => generate(sk, { ...form, instructions: form.instructions?.trim() || undefined }));
    if (r) onClose();
  };
  return (
    <Modal
      open={!!sk && !!s}
      onClose={close}
      title={busy ? 'AI savol yozmoqda' : `AI bilan yaratish · Blok ${si + 1}`}
      size="md"
      footer={
        busy ? undefined : (
          <>
            {ed.dirty && <span className="small mut grow">Avval o'zgarishlar saqlanadi.</span>}
            <Button kind="well" onClick={close}>
              Bekor qilish
            </Button>
            <AiSubmit busy={busy} count={form.count} onClick={() => void submit()} />
          </>
        )
      }
    >
      {busy ? (
        <AiBusy count={form.count} />
      ) : (
        <>
          <p className="modal-text ai-lead">
            «{s?.title || 'nomsiz'}» blokiga qo'shiladi{s?.passage?.body?.trim() ? ', blok matni hisobga olinadi' : ''}. Yaratilgan savollar qoralama — tekshirib, keyin nashr qiling.
          </p>
          <AiFields
            form={form}
            set={(p) => setForm((f) => ({ ...f, ...p }))}
            topics={ed.topics}
            passage={!!s?.passage?.body?.trim()}
            footer={error ? <AiErrorNote error={error} onGo={(to) => (onClose(), void leaveTo(nav, to))} /> : undefined}
          />
        </>
      )}
    </Modal>
  );
}
