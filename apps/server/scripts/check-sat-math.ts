/**
 * SAT Math v2 (prisma/content/v2/satMockMath.ts, satPracticeMath.ts) — javoblarni qayta tekshirish:
 *   npx tsx scripts/check-sat-math.ts              — fayllardagi barcha savollar + har shablonni 120 marta sinash
 *   npx tsx scripts/check-sat-math.ts --stress 500 — shablon sinovlari soni
 *
 * Tekshiriladi:
 *  - har savolning mustaqil tekshiruvi (shablondagi `verify`: javob tenglamaga qo'yib / boshqa usulda tasdiqlangan);
 *  - MC: to'g'ri harfdagi variant qiymati javobga teng, qolganlari teng emas, son variantlar o'sish tartibida;
 *  - SPR: har qabul qilinadigan ko'rinish gradeAnswer bilan qabul qilinadi, aniq yoki 4-xonada kesilgan/yaxlitlangan,
 *    musbat — 5, manfiy — 6 belgigacha; javobning kasr ko'rinishi ham qabul qilinadi;
 *  - tuzilma: modul / mashq savollari soni, pretest, domenlar ulushi, SPR ulushi, qiyinlik, A–D muvozanati;
 *  - takrorlanmas savol matnlari (v2 va eski satMath.ts bilan);
 *  - mock RW bilan birlashtirilganda (satMockRw.ts bo'lsa — u bilan, bo'lmasa — RW o'rinbosari bilan) blueprint OK.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gradeAnswer } from '@marra/shared';
import type { SeedQuestion, SeedTest } from '../prisma/content/types';
import { CHECKS, TOPICS, assemble, draw, newCount, plainFrac, rng, type Tpl } from '../prisma/content/v2/satMathKit';
import { BANK_A } from '../prisma/content/v2/satMathBankA';
import mocks from '../prisma/content/v2/satMockMath';
import practice from '../prisma/content/v2/satPracticeMath';
import { BANK_B } from '../prisma/content/v2/satMathBankB';
import { BANK_C } from '../prisma/content/v2/satMathBankC';
import { satMathTests } from '../prisma/content/satMath';
import { checkSeedTest } from './check-content';

const errs: string[] = [];
const warns: string[] = [];
const BANK: Tpl[] = [...BANK_A, ...BANK_B, ...BANK_C];
const LET = ['a', 'b', 'c', 'd'];

/** Ko'rinish to'g'rimi: aniq qiymat yoki o'z xonalarida kesilgan / yaxlitlangan. */
function formOk(form: string, truth: number): boolean {
  const s = form.trim();
  const v = s.includes('/') ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s);
  if (!Number.isFinite(v)) return false;
  if (Math.abs(v - truth) < 1e-9) return true;
  if (s.includes('/')) return false;
  const d = (s.split('.')[1] ?? '').length;
  const k = 10 ** d;
  const a = Math.abs(truth);
  const cands = [Math.floor(a * k + 1e-9) / k, Math.round(a * k) / k].map((x) => (truth < 0 ? -x : x));
  return cands.some((c) => Math.abs(c - v) < 1e-9);
}

/** Bitta savolni qayta tekshiradi. */
function checkQuestion(q: SeedQuestion, where: string) {
  const rec = CHECKS.get(q.prompt);
  if (!rec) return void errs.push(`${where}: tekshiruv yozuvi yo'q`);
  for (const p of rec.problems) errs.push(`${where} [${rec.id}]: ${p}`);
  if (!q.difficulty || !q.domain || !q.topic) errs.push(`${where}: difficulty / domain / topic yo'q`);
  const sentences = q.explanation.replace(/\$[^$]*\$/g, 'FORMULA').split(/[.!?](?:\s|$)/).filter((x) => x.trim().length > 2).length;
  if (sentences < 2 || sentences > 6) warns.push(`${where} [${rec.id}]: izohda ${sentences} gap`);
  if (q.type === 'short') {
    const forms = q.correct as string[];
    if (rec.truth === null) return void errs.push(`${where}: SPR javobi son emas`);
    const truth = rec.truth;
    forms.forEach((f) => {
      if (!formOk(f, truth)) errs.push(`${where} [${rec.id}]: «${f}» javob ${truth} ga mos emas`);
      if (f.length > (f.startsWith('-') ? 6 : 5)) errs.push(`${where} [${rec.id}]: «${f}» juda uzun`);
      if (!gradeAnswer('short', forms, f)) errs.push(`${where}: gradeAnswer «${f}» ni qabul qilmadi`);
    });
    if (!gradeAnswer('short', forms, plainFrac(truth))) errs.push(`${where} [${rec.id}]: aniq javob ${plainFrac(truth)} qabul qilinmaydi`);
    if (gradeAnswer('short', forms, String(truth + 0.01))) errs.push(`${where} [${rec.id}]: noto'g'ri javob qabul qilindi`);
  } else if (q.type === 'single') {
    const opts = q.options as string[];
    if (opts.length !== 4 || new Set(opts).size !== 4) errs.push(`${where}: 4 ta turli variant kerak`);
    const idx = LET.indexOf(String(q.correct));
    if (idx < 0) errs.push(`${where}: to'g'ri harf yo'q`);
    if (rec.values && rec.truth !== null) {
      if (Math.abs(rec.values[idx] - rec.truth) > 1e-9) errs.push(`${where} [${rec.id}]: to'g'ri harfdagi qiymat ${rec.values[idx]} ≠ ${rec.truth}`);
      rec.values.forEach((v, i) => i !== idx && Math.abs(v - rec.truth!) < 1e-9 && errs.push(`${where} [${rec.id}]: chalg'ituvchi ham to'g'ri`));
      if (rec.values.some((v, i) => i && v <= rec.values![i - 1])) errs.push(`${where} [${rec.id}]: son variantlar o'sish tartibida emas`);
    }
  } else errs.push(`${where}: kutilmagan tur ${q.type}`);
}

function letters(qs: SeedQuestion[]) {
  const c: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
  qs.filter((q) => q.type === 'single').forEach((q) => c[String(q.correct)]++);
  return c;
}

async function main() {
  const stressN = Number(process.argv[process.argv.indexOf('--stress') + 1]) || 120;
  const all: SeedQuestion[] = [];

  // ── Mocklar ──
  if (mocks.length !== 2) errs.push(`Mocklar soni 2 bo'lsin (bor: ${mocks.length})`);
  for (const t of mocks) {
    if (t.format !== 'sat_adaptive' || t.kind !== 'mock' || t.subject !== 'math' || t.minutes !== 70) errs.push(`«${t.title}»: format / kind / subject / minutes`);
    const mods = [
      t.sections.filter((s) => s.stage === 3 && !s.variant),
      t.sections.filter((s) => s.stage === 4 && s.variant === 'easy'),
      t.sections.filter((s) => s.stage === 4 && s.variant === 'hard'),
    ];
    mods.forEach((ss, mi) => {
      const qs = ss.flatMap((s) => s.questions);
      const where = `«${t.title}» ${['M1', 'M2 easy', 'M2 hard'][mi]}`;
      if (ss.length !== 1 || ss[0].minutes !== 35 || ss[0].scoreKey !== 'math') errs.push(`${where}: bitta 35 daqiqalik math bo'limi bo'lsin`);
      if (qs.length !== 22) errs.push(`${where}: 22 savol kerak (${qs.length})`);
      if (qs.filter((q) => q.scored === false).length !== 2) errs.push(`${where}: 2 ta pretest kerak`);
      const dom = (d: string) => qs.filter((q) => q.domain === d).length;
      const spr = qs.filter((q) => q.type === 'short').length;
      const diffs = [1, 2, 3].map((d) => qs.filter((q) => q.difficulty === d).length);
      const avg = qs.reduce((s, q) => s + (q.difficulty ?? 2), 0) / qs.length;
      console.log(`${where}: algebra ${dom('algebra')}, advanced ${dom('advanced_math')}, PSDA ${dom('problem_solving')}, geo ${dom('geometry_trig')} | SPR ${spr} | qiyinlik ${diffs.join('/')} (o'rt. ${avg.toFixed(2)}) | harflar ${JSON.stringify(letters(qs))}`);
      qs.forEach((q, i) => checkQuestion(q, `${where} ${i + 1}`));
      all.push(...qs);
    });
  }

  // ── Mashqlar ──
  const cells = new Map<string, number>();
  for (const t of practice) {
    const qs = t.sections.flatMap((s) => s.questions);
    if (t.kind !== 'practice' || t.minutes !== 15 || !t.topic || !TOPICS.includes(t.topic as never)) errs.push(`«${t.title}»: kind / minutes / topic`);
    if (qs.length !== 10) errs.push(`«${t.title}»: 10 savol kerak (${qs.length})`);
    const m = /^Mashq: (.+) · (Oson|O'rta|Qiyin) ([12])$/.exec(t.title);
    if (!m || m[1] !== t.topic) errs.push(`«${t.title}»: nom ko'rinishi`);
    const d = m ? { Oson: 1, "O'rta": 2, Qiyin: 3 }[m[2]] : 0;
    if (qs.some((q) => q.difficulty !== d || q.topic !== t.topic)) errs.push(`«${t.title}»: savol qiyinligi / mavzusi testga mos emas`);
    cells.set(`${t.topic}|${d}`, (cells.get(`${t.topic}|${d}`) ?? 0) + 1);
    qs.forEach((q, i) => checkQuestion(q, `«${t.title}» ${i + 1}`));
    all.push(...qs);
  }
  if (practice.length !== 30 || [...cells.values()].some((n) => n !== 2) || cells.size !== 15) errs.push(`Mashqlar: 5 mavzu × 3 qiyinlik × 2 test bo'lsin`);
  const pq = practice.flatMap((t) => t.sections.flatMap((s) => s.questions));
  console.log(`Mashqlar: ${practice.length} test, ${pq.length} savol, SPR ${pq.filter((q) => q.type === 'short').length}, harflar ${JSON.stringify(letters(pq))}`);
  console.log(`Jami: ${all.length} savol, SPR ${all.filter((q) => q.type === 'short').length} (${Math.round((100 * all.filter((q) => q.type === 'short').length) / all.length)}%), harflar ${JSON.stringify(letters(all))}`);

  // ── Takrorlanmas matnlar ──
  const seen = new Map<string, number>();
  for (const q of all) seen.set(q.prompt, (seen.get(q.prompt) ?? 0) + 1);
  for (const [p, n] of seen) if (n > 1) errs.push(`Takror savol (${n}): ${p.slice(0, 80)}`);
  const old = new Set(satMathTests().flatMap((t) => t.sections.flatMap((s) => s.questions.map((q) => q.prompt))));
  for (const q of all) if (old.has(q.prompt)) errs.push(`Eski satMath.ts dagi savol: ${q.prompt.slice(0, 80)}`);

  // ── Mock + RW birlashmasi blueprint bo'yicha ──
  const rwPath = resolve('prisma/content/v2/satMockRw.ts');
  let rw: SeedTest[] = [];
  if (existsSync(rwPath)) {
    try {
      rw = ((await import(pathToFileURL(rwPath).href)) as { default?: SeedTest[] }).default ?? [];
    } catch (e) {
      warns.push(`satMockRw.ts yuklanmadi: ${(e as Error).message.split('\n')[0]}`);
    }
  }
  for (const m of mocks) {
    const real = rw.find((t) => t.title === m.title && t.kind === 'mock');
    const stubQ = (): SeedQuestion => ({ type: 'single', prompt: Array(40).fill('word').join(' '), options: ['a', 'b', 'c', 'd'], correct: 'a', explanation: 'x', domain: 'craft_structure' });
    const stubMod = (n: number, extra: object) => ({ title: 'RW', minutes: 32, scoreKey: 'rw', ...extra, questions: Array.from({ length: 27 }, (_, i) => ({ ...stubQ(), ...(i < 2 ? { scored: false } : {}), prompt: `${n}-${i} ${stubQ().prompt}` })) });
    const rwT: SeedTest = real ?? {
      exam: 'sat', subject: 'rw', kind: 'mock', title: m.title, minutes: 64, format: 'sat_adaptive',
      sections: [stubMod(1, { stage: 1 }), stubMod(2, { stage: 2, variant: 'easy', breakAfter: 10 }), stubMod(3, { stage: 2, variant: 'hard', breakAfter: 10 })],
    };
    // content/index.ts mergeSat bilan bir xil: RW bo'limlari oldinda, vaqtlar qo'shiladi
    const merged: SeedTest = { ...rwT, subject: 'math', sections: [...rwT.sections, ...m.sections], minutes: rwT.minutes + m.minutes };
    const r = checkSeedTest(merged);
    const src = real ? 'satMockRw.ts' : "RW o'rinbosari";
    if (r.errors.length) errs.push(...r.errors.map((e) => `Birlashma (${src}): ${e}`));
    warns.push(...r.warnings.map((e) => `Birlashma (${src}): ${e}`));
    console.log(`Birlashma «${m.title}» (${src}): ${r.errors.length ? `${r.errors.length} xato` : 'OK'}`);
  }

  // ── Shablon sinovlari ──
  let stress = 0;
  const count = newCount();
  /** Shablon xatolari: «id (tur): xato» → [soni, misol]. */
  const tplErr = new Map<string, [number, string]>();
  const fill = new Map<string, [number, number]>();
  const note = (k: string, ex: string) => tplErr.set(k, [(tplErr.get(k)?.[0] ?? 0) + 1, tplErr.get(k)?.[1] ?? ex]);
  for (const t of BANK) {
    for (const mode of t.modes) {
      const r = rng(97 + stress);
      for (let i = 0; i < stressN; i++) {
        let p;
        try {
          p = draw(t, r, mode);
        } catch {
          break; // takrorlanmas variantlar tugadi
        }
        const [q] = assemble([p], count);
        stress++;
        const rec = CHECKS.get(q.prompt)!;
        for (const e of rec.problems) note(`Sinov ${t.id} (${mode}): ${e}`, q.prompt.slice(0, 90));
        if (q.type === 'short') (q.correct as string[]).forEach((f) => !formOk(f, rec.truth!) && note(`Sinov ${t.id}: SPR ko'rinishi javobga mos emas`, `${f} ≠ ${rec.truth}`));
        if (q.type === 'single') {
          const f = fill.get(t.id) ?? [0, 0];
          fill.set(t.id, [f[0] + 1, f[1] + (rec.fillers > 0 ? 1 : 0)]);
        }
      }
    }
  }
  for (const [k, [n, ex]] of tplErr) errs.push(`${k} — ${n} marta, masalan: ${ex}`);
  const heavy = [...fill].filter(([, [n, f]]) => f / n > 0.35).map(([id, [n, f]]) => `${id} ${Math.round((100 * f) / n)}%`);
  if (heavy.length) warns.push(`To'ldiruvchi (xatodan kelib chiqmagan) chalg'ituvchili MC ulushi > 35%: ${heavy.join(', ')}`);
  console.log(`Shablonlar: ${BANK.length}, sinovlar: ${stress}`);

  const uniqWarn = [...new Set(warns)];
  if (uniqWarn.length) console.log(`Ogohlantirishlar (${uniqWarn.length}):\n${uniqWarn.slice(0, 30).join('\n')}`);
  if (errs.length) {
    console.log([...new Set(errs)].slice(0, 60).join('\n'));
    console.log(`XATOLAR: ${errs.length}`);
    process.exit(1);
  }
  console.log('OK');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
