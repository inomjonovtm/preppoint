import { speakingOptionsProblem, writingOptionsProblem, type AdminQuestion, type AdminSection, type AdminTestFull, type QuestionType } from '@marra/shared';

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
  cefr: [],
};

export const FORMAT_LABEL: Record<string, string> = { standard: 'Oddiy', sequential: 'Ketma-ket', sat_adaptive: 'SAT adaptiv' };
export const SKILL_LABEL: Record<string, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
export const DIFF_LABEL: Record<number, string> = { 1: 'Oson', 2: "O'rta", 3: 'Qiyin' };
export const VARIANT_LABEL: Record<string, string> = { easy: 'Oson', hard: 'Qiyin' };

/** Server (yoki eski javob) yangi maydonlarni bermasa — standart qiymatlar. */
function normQ(q: AdminQuestion): AdminQuestion {
  return { ...q, scored: q.scored ?? true, domain: q.domain ?? null, difficulty: typeof q.difficulty === 'number' ? q.difficulty : 2 };
}
function normS(s: AdminSection): AdminSection {
  return {
    ...s,
    stage: s.stage ?? null,
    variant: s.variant ?? null,
    audioPlays: s.audioPlays ?? 1,
    breakAfter: s.breakAfter ?? 0,
    skill: s.skill ?? null,
    transcriptHidden: s.transcriptHidden ?? false,
    questions: s.questions.map(normQ),
  };
}

export function keyed(t0: AdminTestFull, prev?: ET | null): ET {
  const t = { ...t0, format: t0.format || 'standard', meta: t0.meta && typeof t0.meta === 'object' && !Array.isArray(t0.meta) ? t0.meta : {}, sections: t0.sections.map(normS) };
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

const emptyOpts = (o: unknown) => o === null || o === undefined || (Array.isArray(o) && o.length === 0);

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
    // eski testlarda variantlar bo'sh ([] yoki null) — server ham shunday qabul qiladi
    case 'writing':
      return emptyOpts(q.options) ? null : writingOptionsProblem(q.options);
    case 'speaking':
      return emptyOpts(q.options) ? null : speakingOptionsProblem(q.options);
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
    if ((s.scoreKey === 'listening' || s.skill === 'listening') && !s.audioMediaId) out.push({ text: `«${s.title}» blokida audio yo'q`, sk: s._k });
    for (const q of s.questions) {
      n++;
      const { block, soft } = qIssues(q);
      for (const b of block) out.push({ text: `${n}-savol: ${b}`, qk: q._k });
      for (const b of soft) out.push({ text: `${n}-savol: ${b}`, qk: q._k, soft: true });
    }
  }
  out.push(...formatIssues(t));
  const scaled = t.examCode === 'sat' || t.examCode === 'ielts';
  if (t.kind === 'mock' && scaled && t.format === 'standard') {
    const auto = t.sections.filter((s) => s.scoreKey !== 'writing' && s.scoreKey !== 'speaking' && s.questions.length);
    if (auto.some((s) => !s.scoreTable.length) && !t.scoreTable.length) out.push({ text: "Mock uchun ball jadvali (xom ball → shkala) to'ldirilmagan", test: true });
  }
  if (t.kind === 'practice' && !t.topicId) out.push({ text: "Mashq testi mavzuga bog'lanmagan", test: true });
  return out;
}

// ───────────── Bosqichlar (server: services/examFlow.ts → groups / buildSteps) ─────────────
const VARIANT_SUFFIX = /\s*[([]?\s*(easy|hard|oson|qiyin)\s*[)\]]?\s*$/i;
const sumMin = (xs: ES[]) => xs.reduce((a, s) => a + (s.minutes ?? 0), 0);
export const stageTitles = (t: ET): Record<string, string> => {
  const st = (t.meta as { stageTitles?: unknown }).stageTitles;
  return st && typeof st === 'object' && !Array.isArray(st) ? (st as Record<string, string>) : {};
};

export interface StageGroup {
  stage: number | null;
  sections: ES[];
  /** sat_adaptive va guruhda oson / qiyin variant bor. */
  adaptive: boolean;
  title: string;
  minutes: number;
  breakAfter: number;
}

/** O'quvchi ko'radigan bosqichlar: bir xil stage — bitta guruh (birinchi uchragan joyida), stage yo'q — alohida. */
export function stageGroups(t: ET): StageGroup[] {
  const map = new Map<string, ES[]>();
  for (const s of t.sections) {
    const k = s.stage === null ? `x:${s._k}` : `s:${s.stage}`;
    map.set(k, [...(map.get(k) ?? []), s]);
  }
  const titles = stageTitles(t);
  return [...map.values()].map((g) => {
    const first = g[0];
    const adaptive = t.format === 'sat_adaptive' && g.some((s) => s.variant);
    const metaTitle = first.stage !== null ? titles[String(first.stage)]?.trim() : '';
    const title = metaTitle || (g.length > 1 && first.skill && !adaptive ? SKILL_LABEL[first.skill] : adaptive ? first.title.replace(VARIANT_SUFFIX, '') : first.title);
    const minutes = adaptive ? Math.max(sumMin(g.filter((s) => s.variant === 'easy')), sumMin(g.filter((s) => s.variant === 'hard'))) : sumMin(g);
    return { stage: first.stage, sections: g, adaptive, title, minutes, breakAfter: Math.max(0, ...g.map((s) => s.breakAfter)) };
  });
}

/** Chap panel uchun: ketma-ket turgan bir xil bosqichli bloklar (tartib o'zgarmaydi). */
export function stageRuns(t: ET): { stage: number | null; items: { s: ES; si: number }[] }[] {
  const runs: { stage: number | null; items: { s: ES; si: number }[] }[] = [];
  t.sections.forEach((s, si) => {
    const last = runs[runs.length - 1];
    if (last && s.stage !== null && last.stage === s.stage) last.items.push({ s, si });
    else runs.push({ stage: s.stage, items: [{ s, si }] });
  });
  return runs;
}

/** Format qoidalari (serverdagi formatProblems bilan bir xil) — nashrni to'xtatadi. */
export function formatIssues(t: ET): Issue[] {
  const out: Issue[] = [];
  if (t.format === 'standard') return out;
  const withVariant = t.sections.filter((s) => s.variant);
  if (t.format === 'sequential') for (const s of withVariant) out.push({ text: `«${s.title}»: oson / qiyin varianti faqat «SAT adaptiv» formatida`, sk: s._k });
  if (t.format === 'sat_adaptive') {
    const stages = new Map<number, Set<string>>();
    for (const s of withVariant) {
      if (s.stage === null) {
        out.push({ text: `«${s.title}»: adaptiv variantga bosqich raqami kerak`, sk: s._k });
        continue;
      }
      stages.set(s.stage, (stages.get(s.stage) ?? new Set()).add(s.variant!));
    }
    if (!stages.size) out.push({ text: "SAT adaptiv: 2-modulning oson va qiyin variantlari yo'q", test: true });
    for (const [stage, vs] of stages) {
      const sk = t.sections.find((s) => s.stage === stage)?._k;
      if (!vs.has('easy') || !vs.has('hard')) out.push({ text: `${stage}-bosqich: oson va qiyin variantlarining ikkalasi kerak`, sk });
      const key = t.sections.find((s) => s.stage === stage)?.scoreKey;
      const vi = t.sections.findIndex((s) => s.stage === stage);
      const fi = t.sections.findIndex((s) => s.scoreKey === key && !s.variant);
      if (fi < 0 || fi > vi) out.push({ text: `${stage}-bosqich: undan oldin shu ball kalitli (${key ?? '—'}) 1-modul bo'lsin`, sk });
    }
  }
  stageGroups(t).forEach((g, i) => {
    if (!g.sections.some((s) => (s.minutes ?? 0) > 0)) out.push({ text: `${i + 1}-bosqich («${g.title}»): vaqt (daqiqa) berilmagan`, sk: g.sections[0]._k });
  });
  // Bir bosqich bloklari orasida boshqa blok — o'quvchi uchun ular baribir birga ochiladi.
  const seen = new Set<number>();
  stageRuns(t).forEach((r) => {
    if (r.stage === null) return;
    if (seen.has(r.stage)) out.push({ text: `${r.stage}-bosqich bloklari ketma-ket turmaydi`, sk: r.items[0].s._k, soft: true });
    seen.add(r.stage);
  });
  return out;
}

// ───────────── Savol yaratish va turini almashtirish ─────────────
export const blankQuestion = (type: QuestionType = 'single', topicId: string | null = null): EQ => ({
  ...convertOptions({ type: 'single', options: [], correct: null } as unknown as EQ, type),
  _k: newKey(),
  prompt: '',
  explanation: '',
  topicId,
  mediaId: null,
  points: 1,
  scored: true,
  domain: null,
  difficulty: 2,
});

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
  if (type === 'writing') return { type, options: { task: '2' }, correct: null };
  if (type === 'speaking') return { type, options: { part: '1', prepSec: 0, speakSec: 30 }, correct: null };
  return { type, options: [], correct: null };
}
export const changeType = (q: EQ, type: QuestionType): EQ => (q.type === type ? q : { ...q, ...convertOptions(q, type) });

export const cloneQuestion = (q: EQ): EQ => ({ ...(JSON.parse(JSON.stringify(q)) as EQ), id: undefined, _k: newKey() });

export const blankSection = (n: number, p: Partial<ES> = {}): ES => ({
  _k: newKey(),
  title: `${n}-blok`,
  minutes: null,
  scoreKey: null,
  scoreTable: [],
  audioMediaId: null,
  passage: null,
  stage: null,
  variant: null,
  audioPlays: 1,
  breakAfter: 0,
  skill: null,
  transcriptHidden: false,
  questions: [],
  ...p,
});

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
