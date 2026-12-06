import type { ExamCode } from '@marra/shared';

/** Promptlar uchun umumiy yordamchilar: savolni (variantlar, to'g'ri javob) o'qiladigan matnga aylantirish. */

export const EXAM_NAMES: Record<ExamCode, string> = {
  sat: 'Digital SAT (College Board)',
  ielts: 'IELTS',
  milliy: "Uzbekistan National Certificate exam (Milliy sertifikat, DTM / Bilim va malakalarni baholash agentligi)",
  cefr: 'CEFR Multilevel English exam (Uzbekistan, Bilim va malakalarni baholash agentligi)',
};

const LETTERS = 'abcdefghij';
export const letter = (i: number) => LETTERS[i]?.toUpperCase() ?? String(i + 1);

/** Promptga qo'yiladigan uzun matnni qisqartirish. */
export const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max)}\n[…truncated]` : s);

const TFNG: Record<string, string> = { true: 'True', false: 'False', not_given: 'Not Given', yes: 'Yes', no: 'No' };

/** Variantlar ro'yxati (single/multi/matching). */
export function formatOptions(type: string, options: unknown): string {
  if ((type === 'single' || type === 'multi') && Array.isArray(options)) return options.map((o, i) => `${letter(i)}) ${String(o)}`).join('\n');
  if (type === 'matching' && options && typeof options === 'object') {
    const o = options as { left?: unknown[]; right?: unknown[] };
    const left = (o.left ?? []).map((x, i) => `${i + 1}. ${String(x)}`).join('\n');
    const right = (o.right ?? []).map((x, i) => `${letter(i)}) ${String(x)}`).join('\n');
    return `Items:\n${left}\nChoices:\n${right}`;
  }
  if (type === 'tfng') return 'Answer with True / False / Not Given';
  if (type === 'ynng') return 'Answer with Yes / No / Not Given';
  return '';
}

/** Javobni (to'g'ri yoki o'quvchiniki) o'qiladigan ko'rinishga keltiradi. */
export function formatAnswer(type: string, options: unknown, answer: unknown): string {
  if (answer === null || answer === undefined || answer === '' || (Array.isArray(answer) && !answer.length)) return '(no answer — left blank)';
  const opts = Array.isArray(options) ? options : [];
  const one = (v: unknown) => {
    const s = String(v ?? '').trim().toLowerCase();
    const i = LETTERS.indexOf(s);
    return s.length === 1 && i >= 0 ? `${letter(i)}) ${opts[i] !== undefined ? String(opts[i]) : ''}`.trim() : String(v);
  };
  switch (type) {
    case 'single':
      return one(answer);
    case 'multi':
      return (Array.isArray(answer) ? answer : [answer]).map(one).join('; ');
    case 'tfng':
    case 'ynng':
      return TFNG[String(answer).trim().toLowerCase()] ?? String(answer);
    case 'short':
      return Array.isArray(answer) ? answer.map(String).join(' / ') : String(answer);
    case 'matching':
      return answer && typeof answer === 'object'
        ? Object.entries(answer as Record<string, unknown>)
            .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
            .map(([k, v]) => `${k} → ${String(v).toUpperCase()}`)
            .join(', ')
        : String(answer);
    default:
      return typeof answer === 'string' ? answer : JSON.stringify(answer);
  }
}

export const TYPE_NAMES: Record<string, string> = {
  single: 'single choice (exactly one correct option)',
  multi: 'multiple choice (one or more correct options)',
  tfng: 'True / False / Not Given',
  ynng: 'Yes / No / Not Given',
  short: 'short answer (student types a number or a word)',
  matching: 'matching',
};
