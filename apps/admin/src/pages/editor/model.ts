import type { AdminQuestion, AdminSection, AdminTestFull, QuestionType } from '@marra/shared';

/** Muharrir holati: har bir savol va blokka mijoz kaliti (_k) — tanlov va React kalitlari uchun. Saqlashda olib tashlanadi. */
export type EQ = AdminQuestion & { _k: string };
export type ES = Omit<AdminSection, 'questions'> & { _k: string; questions: EQ[] };
export type ET = Omit<AdminTestFull, 'sections'> & { sections: ES[] };

let seq = 0;
export const newKey = () => `k${Date.now().toString(36)}${++seq}`;

export const LETTERS = 'abcdefghij';
export const L = (i: number) => LETTERS[i]?.toUpperCase() ?? '?';

export const TYPE_LABEL: Record<QuestionType, string> = {
  single: 'Bitta javob',
  multi: 'Bir nechta',
  tfng: 'True / False / NG',
  ynng: 'Yes / No / NG',
  short: 'Qisqa javob',
  matching: 'Moslashtirish',
  writing: 'Writing',
  speaking: 'Speaking',
};
export const TYPE_HINT: Record<QuestionType, string> = {
  single: "Bitta to'g'ri variant",
  multi: "Bir nechta to'g'ri variant — hammasi belgilanishi kerak",
  tfng: 'Reading: True / False / Not Given',
  ynng: 'Reading: Yes / No / Not Given',
  short: "O'quvchi javobni yozadi: son yoki so'z",
  matching: "Chap ro'yxatdagi har bandga o'ngdagi harf mos keladi",
  writing: "Insho — AI baholaydi, to'g'ri javob kerak emas",
  speaking: "Og'zaki javob yozib olinadi — AI baholaydi",
};
export const KIND_LABEL: Record<string, string> = { diagnostic: 'Daraja testi', mock: "To'liq mock", practice: 'Mashq' };
export const SCORE_KEYS: Record<string, { value: string; label: string }[]> = {
  sat: [
    { value: 'math', label: 'Math' },
    { value: 'rw', label: 'Reading & Writing' },
  ],
  ielts: [
    { value: 'listening', label: 'Listening' },
    { value: 'reading', label: 'Reading' },
    { value: 'writing', label: 'Writing' },
    { value: 'speaking', label: 'Speaking' },
  ],
  milliy: [],
};

export function keyed(t: AdminTestFull, prev?: ET | null): ET {
  return {
    ...t,
    sections: t.sections.map((s, si) => {
      const ps = prev?.sections[si];
      return {
        ...s,
        _k: (s.id && prev?.sections.find((x) => x.id === s.id)?._k) || ps?._k || newKey(),
        questions: s.questions.map((q, qi) => ({ ...q, _k: (q.id && ps?.questions.find((x) => x.id === q.id)?._k) || ps?.questions[qi]?._k || newKey() })),
      };
    }),
  };
}

export function strip(t: ET): AdminTestFull {
  return {
    ...t,
    sections: t.sections.map(({ _k, questions, ...s }) => ({ ...s, questions: questions.map(({ _k: _q, ...q }) => q) })),
  };
}

// ───────────── Tekshiruv (server: services/content.ts → questionProblem / publishProblems) ─────────────
const letterOk = (v: unknown, n: number) => typeof v === 'string' && v.length === 1 && LETTERS.indexOf(v) >= 0 && LETTERS.indexOf(v) < n;

export function questionProblem(q: { type: string; options: unknown; correct: unknown }): string | null {
  const opts = Array.isArray(q.options) ? q.options : [];
  switch (q.type as QuestionType) {
    case 'single':
      if (opts.length < 2) return 'kamida 2 ta variant kerak';
      return letterOk(q.correct, opts.length) ? null : "to'g'ri javob belgilanmagan";
    case 'multi':
      if (opts.length < 2) return 'kamida 2 ta variant kerak';
      return Array.isArray(q.correct) && q.correct.length > 0 && q.correct.every((c) => letterOk(c, opts.length)) ? null : "to'g'ri javoblar belgilanmagan";
    case 'tfng':
      return ['true', 'false', 'not_given'].includes(String(q.correct)) ? null : "True / False / Not Given tanlanmagan";
    case 'ynng':
      return ['yes', 'no', 'not_given'].includes(String(q.correct)) ? null : 'Yes / No / Not Given tanlanmagan';
    case 'short':
      return (typeof q.correct === 'string' && q.correct.trim()) || (Array.isArray(q.correct) && q.correct.some((c) => String(c).trim())) ? null : "to'g'ri javob yozilmagan";
    case 'matching':
      return q.correct && typeof q.correct === 'object' && !Array.isArray(q.correct) && Object.keys(q.correct).length > 0 ? null : 'juftliklar belgilanmagan';
    case 'writing':
    case 'speaking':
      return null;
    default:
      return "noma'lum savol turi";
  }
}

/** Nashrni to'xtatadigan muammolar (serverdagi bilan bir xil) + nashrga to'sqinlik qilmaydigan eslatmalar. */
export function qIssues(q: EQ): { block: string[]; soft: string[] } {
  const block: string[] = [];
  const soft: string[] = [];
  if (!q.prompt.trim()) block.push("matn bo'sh");
  const p = questionProblem(q);
  if (p) block.push(p);
  if ((q.type === 'single' || q.type === 'multi') && Array.isArray(q.options) && (q.options as string[]).some((o) => !String(o).trim())) soft.push("bo'sh variant bor");
  if (q.type === 'matching') {
    const o = (q.options ?? {}) as { left?: string[]; right?: string[] };
    const c = (q.correct ?? {}) as Record<string, string>;
    const missing = (o.left ?? []).filter((_, i) => !c[String(i + 1)]).length;
    if (missing && !p) soft.push(`${missing} ta bandga javob tanlanmagan`);
  }
  return { block, soft };
}

export interface Issue {
  text: string;
  /** Savol kaliti — bosilganda shu savolga o'tadi. */
  qk?: string;
  /** Blok kaliti. */
  sk?: string;
  test?: boolean;
  soft?: boolean;
}

export function testIssues(t: ET): Issue[] {
  const out: Issue[] = [];
  let n = 0;
  const total = t.sections.reduce((s, x) => s + x.questions.length, 0);
  if (!total) out.push({ text: "Testda savol yo'q" });
  for (const s of t.sections) {
    if (s.scoreKey === 'listening' && !s.audioMediaId) out.push({ text: `«${s.title}» blokida audio yo'q`, sk: s._k });
    for (const q of s.questions) {
      n++;
      const { block, soft } = qIssues(q);
      for (const b of block) out.push({ text: `${n}-savol: ${b}`, qk: q._k });
      for (const b of soft) out.push({ text: `${n}-savol: ${b}`, qk: q._k, soft: true });
    }
  }
  const scaled = t.examCode === 'sat' || t.examCode === 'ielts';
  if (t.kind === 'mock' && scaled) {
    const auto = t.sections.filter((s) => s.scoreKey !== 'writing' && s.scoreKey !== 'speaking' && s.questions.length);
    if (auto.some((s) => !s.scoreTable.length) && !t.scoreTable.length) out.push({ text: "Mock uchun ball jadvali (xom ball → shkala) to'ldirilmagan", test: true });
  }
  if (t.kind === 'practice' && !t.topicId) out.push({ text: "Mashq testi mavzuga bog'lanmagan", test: true });
  return out;
}

// ───────────── Savol yaratish va turini almashtirish ─────────────
export const blankQuestion = (type: QuestionType = 'single', topicId: string | null = null): EQ => ({ ...convertOptions({ type: 'single', options: [], correct: null } as unknown as EQ, type), _k: newKey(), prompt: '', explanation: '', topicId, mediaId: null, points: 1 });

function convertOptions(q: EQ, type: QuestionType): Pick<EQ, 'type' | 'options' | 'correct'> {
  const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
  const choice = (t: string) => t === 'single' || t === 'multi';
  if (choice(type)) {
    const options = choice(q.type) && opts.length ? opts : ['', '', '', ''];
    let correct: unknown = null;
    if (q.type === 'single' && type === 'multi' && typeof q.correct === 'string') correct = [q.correct];
    else if (q.type === 'multi' && type === 'single' && Array.isArray(q.correct) && q.correct.length) correct = q.correct[0];
    else if (q.type === type) correct = q.correct;
    return { type, options, correct };
  }
  if (type === 'tfng' || type === 'ynng') return { type, options: [], correct: null };
  if (type === 'short') return { type, options: [], correct: q.type === 'short' ? q.correct : '' };
  if (type === 'matching') return { type, options: { left: ['', ''], right: ['', '', ''] }, correct: {} };
  if (type === 'writing') return { type, options: { task: 2 }, correct: null };
  return { type, options: [], correct: null };
}
export const changeType = (q: EQ, type: QuestionType): EQ => (q.type === type ? q : { ...q, ...convertOptions(q, type) });

export const cloneQuestion = (q: EQ): EQ => ({ ...(JSON.parse(JSON.stringify(q)) as EQ), id: undefined, _k: newKey() });

export const blankSection = (n: number): ES => ({ _k: newKey(), title: `${n}-blok`, minutes: null, scoreKey: null, scoreTable: [], audioMediaId: null, passage: null, questions: [] });

// ───────────── Matndan qisqa ko'rinish (ro'yxat uchun) ─────────────
export function plain(md: string, max = 60): string {
  const s = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' [rasm] ')
    .replace(/\$\$([^$]+)\$\$/g, ' $1 ')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√$1')
    .replace(/\\(cdot|times)/g, '·')
    .replace(/\\pi/g, 'π')
    .replace(/\\(leq?)\b/g, '≤')
    .replace(/\\(geq?)\b/g, '≥')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '')
    .replace(/[*|]+/g, ' ')
    .replace(/-{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// ───────────── Variant: matn + rasm ─────────────
const IMG_TAIL = /(?:^|\n)!\[[^\]]*\]\(media:([A-Za-z0-9_-]{1,64})\)\s*$/;
/** Variant matni oxiridagi rasm alohida ajratiladi: «matn\n![](media:ID)». */
export function splitOption(s: string): { text: string; image: string | null } {
  const m = IMG_TAIL.exec(s);
  return m ? { text: s.slice(0, m.index).trim(), image: m[1] } : { text: s, image: null };
}
export const joinOption = (text: string, image: string | null) => (image ? `${text.trim() ? `${text.trim()}\n` : ''}![](media:${image})` : text);
export const isImageOnly = (s: string) => {
  const o = splitOption(s);
  return !!o.image && !o.text;
};

// ───────────── Ball jadvali ─────────────
export const tableToText = (t: { raw: number; scaled: number }[]) => t.map((r) => `${r.raw}:${r.scaled}`).join('\n');
export function textToTable(s: string): { raw: number; scaled: number }[] | null {
  const rows = s.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const out: { raw: number; scaled: number }[] = [];
  for (const l of rows) {
    const m = /^(\d+)\s*[:=,;\t ]\s*(\d+(?:[.,]\d+)?)$/.exec(l);
    if (!m) return null;
    out.push({ raw: Number(m[1]), scaled: Number(m[2].replace(',', '.')) });
  }
  return out.sort((a, b) => a.raw - b.raw);
}
