import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { AdminTopic, AiGenerateReq, AiGenerateRes } from '@marra/shared';
import { Segmented, Select, Stepper } from '../../controls';
import { ApiError } from '../../api';
import { useAuth } from '../../auth';
import { Button, Field, Spinner } from '../../ui';
import { TYPE_LABEL } from '../editor/model';

export type AiForm = Omit<AiGenerateReq, 'sectionId'>;
const TYPES: AiGenerateReq['type'][] = ['single', 'multi', 'tfng', 'ynng', 'short'];
const DIFF: { value: AiGenerateReq['difficulty']; label: string }[] = [
  { value: 'easy', label: 'Oson' },
  { value: 'medium', label: "O'rta" },
  { value: 'hard', label: 'Qiyin' },
];

export const defaultAiForm = (examCode?: string, topicId?: string | null): AiForm => ({
  type: 'single',
  count: 5,
  difficulty: 'medium',
  language: examCode === 'milliy' ? 'uz' : 'en',
  topicId: topicId ?? null,
  instructions: '',
});

/** Xato: 503 — Anthropic kaliti yo'q (Sozlamalar → AI ga havola), boshqasi — matn. */
export function AiErrorNote({ error, onGo }: { error: unknown; onGo?: (to: string) => void }) {
  const { can } = useAuth();
  if (error instanceof ApiError && error.status === 503)
    return (
      <div className="ai-err" role="alert">
        <b>AI ulanmagan: Anthropic API kaliti kiritilmagan.</b>
        {can('settings.manage') ? (
          <span>
            Kalitni{' '}
            <Link
              to="/settings#set-ai"
              onClick={(e) => {
                if (onGo) (e.preventDefault(), onGo('/settings#set-ai'));
              }}
            >
              Sozlamalar → AI
            </Link>{' '}
            bo'limida kiriting, keyin qayta urinib ko'ring.
          </span>
        ) : (
          <span>Kalitni platforma egasi Sozlamalar → AI bo'limida kiritishi kerak.</span>
        )}
      </div>
    );
  return (
    <div className="ai-err" role="alert">
      <b>Savollar yaratilmadi</b>
      <span>{error instanceof Error ? error.message : String(error)}</span>
    </div>
  );
}

/** Generatsiya davomidagi holat. */
export const AiBusy = ({ count }: { count: number }) => (
  <div className="ai-busy" role="status" aria-live="polite">
    <Spinner inline />
    <b>Claude {count} ta savol yozmoqda…</b>
    <span>Odatda 20–60 soniya davom etadi. Savollar qoralama sifatida blokka qo'shiladi — nashrdan oldin tekshiring.</span>
  </div>
);

/**
 * AI generator maydonlari: tur, soni, qiyinlik, til, mavzu, qo'shimcha ko'rsatma.
 * `passage` — blokda matn bor-yo'qligi (TFNG/YNNG uchun eslatma).
 */
export function AiFields({ form, set, topics, passage, footer }: { form: AiForm; set: (p: Partial<AiForm>) => void; topics: AdminTopic[]; passage: boolean; footer?: ReactNode }) {
  const reading = form.type === 'tfng' || form.type === 'ynng';
  return (
    <div className="stack14 ai-form">
      <Field label="Savol turi" group>
        <Segmented variant="grid" className="ai-types" value={form.type} onChange={(v) => set({ type: v })} aria-label="Savol turi" options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
        {reading && !passage && <span className="field-h">Blokda matn (passage) yo'q — tasdiqlar mavzu bo'yicha yoziladi. Odatda bu tur blok matniga tayanadi.</span>}
        {reading && passage && <span className="field-h">Tasdiqlar blok matniga tayanadi.</span>}
      </Field>
      <div className="ai-row">
        <Field label="Soni" group>
          <Stepper value={form.count} onChange={(v) => set({ count: v })} min={1} max={30} suffix="ta savol" aria-label="Savollar soni" />
        </Field>
        <Field label="Qiyinlik" group>
          <Segmented value={form.difficulty} onChange={(v) => set({ difficulty: v })} aria-label="Qiyinlik" options={DIFF} />
        </Field>
        <Field label="Til" group>
          <Segmented
            value={form.language}
            onChange={(v) => set({ language: v })}
            aria-label="Til"
            options={[
              { value: 'uz', label: "O'zbekcha" },
              { value: 'en', label: 'English' },
            ]}
          />
        </Field>
      </div>
      <Field label="Mavzu" group hint={topics.length ? "Ixtiyoriy. Savollar shu mavzuga bog'lanadi." : "Bu fanda mavzu yo'q — «Fanlar va mavzular» bo'limida qo'shish mumkin."}>
        <Select
          value={form.topicId ?? ''}
          onChange={(v) => set({ topicId: v || null })}
          aria-label="Mavzu"
          disabled={!topics.length}
          options={[{ value: '', label: 'Mavzusiz', text: 'Mavzusiz' }, ...topics.map((t) => ({ value: t.id, label: t.title }))]}
        />
      </Field>
      <Field label="Qo'shimcha ko'rsatma" hint="Ixtiyoriy. Masalan: «kasrli tenglamalar, javoblar butun son», «Cambridge IELTS uslubida».">
        <textarea rows={3} maxLength={1000} value={form.instructions ?? ''} onChange={(e) => set({ instructions: e.target.value })} placeholder="Nimaga e'tibor berish kerak…" />
      </Field>
      {footer}
    </div>
  );
}

/** Natija matni: «5 ta savol qo'shildi · $0.042». */
export const aiDoneText = (r: AiGenerateRes) => `${r.created} ta savol qo'shildi · $${r.costUsd < 0.01 ? r.costUsd.toFixed(4) : r.costUsd.toFixed(3)}`;

/** Forma holati + yuborish (modal va alohida sahifa uchun umumiy). */
export function useAiRun() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

export const AiSubmit = ({ busy, onClick, count, disabled }: { busy: boolean; onClick: () => void; count: number; disabled?: boolean }) => (
  <Button kind="ink" disabled={busy || disabled} onClick={onClick}>
    {busy ? 'Yaratilmoqda…' : `${count} ta savol yaratish`}
  </Button>
);
