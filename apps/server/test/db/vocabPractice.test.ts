import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { addDaysStr, tashkentToday, type VocabPracticeItem } from '@marra/shared';
import { buildApp } from '../../src/api/app';
import { prisma } from '../../src/db';
import { blankExample, normSpell, practiceSchedule } from '../../src/services/vocab';
import { api, makeUser, resetDb, softPaywall } from './helpers';

/** Lug'at mashqlari: variantlar, bir martalik belgi, Leitner, «Mening so'zlarim». */

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(async () => {
  await app.close();
});
beforeEach(async () => {
  await resetDb();
  // funksiyalarning o'zi sinovda (tekin oqim bilan) — yumshoq paywall rejimi
  await softPaywall();
  await prisma.$executeRawUnsafe('TRUNCATE vocab_progress, vocab_words, vocab_decks RESTART IDENTITY CASCADE');
});

const today = () => tashkentToday();

const WORDS: [string, string, string, string][] = [
  ['abandon', 'verb', 'tashlab ketmoq', 'They had to abandon the car in the snow.'],
  ['acquire', 'verb', "qo'lga kiritmoq, egallamoq", 'She acquired a good knowledge of French.'],
  ['assess', 'verb', 'baholamoq', 'Teachers assess students every term.'],
  ['achieve', 'verb', 'erishmoq', 'He achieved his goal last year.'],
  ['allocate', 'verb', 'ajratmoq', 'The city allocated money for parks.'],
  ['anticipate', 'verb', 'oldindan sezmoq', 'We anticipate a lot of visitors.'],
  ['benefit', 'noun', 'foyda', 'One benefit of cycling is fitness.'],
  ['concept', 'noun', 'tushuncha', 'The concept is simple.'],
  ['evidence', 'noun', 'dalil', 'There is no evidence of that.'],
  ['factor', 'noun', 'omil', 'Price is an important factor.'],
  ['income', 'noun', 'daromad', 'Their income rose last year.'],
  ['policy', 'noun', 'siyosat', 'The new policy starts in May.'],
  // ma'nosi «achieve» bilan kesishadi — achieve uchun variant bo'lmasligi kerak
  ['attain', 'verb', 'erishmoq, yetmoq', 'Few students attain such high scores.'],
  // takroriy ma'no matni
  ['gain', 'verb', 'foyda', 'You can gain a lot from reading.'],
];

async function deck(slug = 'ielts-core', words = WORDS) {
  return prisma.vocabDeck.create({
    data: { examCode: 'ielts', slug, title: 'IELTS Core', level: 'B2', words: { create: words.map(([word, pos, meaningUz, example], i) => ({ word, pos, meaningUz, example, sort: i })) } },
    include: { words: { orderBy: { sort: 'asc' } } },
  });
}

type D = Awaited<ReturnType<typeof deck>>;
const byWord = (d: D, w: string) => d.words.find((x) => x.word === w)!;

async function seedProgress(userId: string, d: D, rows: { word: string; box: number; dueOn?: string; seen?: number; knew?: number }[]) {
  for (const r of rows) {
    await prisma.vocabProgress.create({ data: { userId, wordId: byWord(d, r.word).id, box: r.box, dueOn: r.dueOn ?? today(), seen: r.seen ?? 1, knew: r.knew ?? 1 } });
  }
}

async function practice(auth: Record<string, string>, qs: string) {
  const r = await api(app, 'GET', `/api/vocab/practice?${qs}`, auth);
  expect(r.status).toBe(200);
  return r.body as { deck: unknown; mode: string; items: VocabPracticeItem[] };
}

const answer = (auth: Record<string, string>, token: string, a: string, hints?: number) => api(app, 'POST', '/api/vocab/practice/answer', auth, { token, answer: a, ...(hints !== undefined ? { hints } : {}) });

/** Variant matnidan to'g'ri kalitni topish (test ma'lumoti bo'yicha). */
function keyFor(d: D, it: VocabPracticeItem, wantWord: string): string {
  const w = byWord(d, wantWord);
  const text = it.kind === 'en_uz' || it.kind === 'match' ? w.meaningUz : w.word;
  return it.options.find((o) => o.text === text)!.key;
}
function wordOf(d: D, it: VocabPracticeItem): string {
  if (it.kind === 'en_uz' || it.kind === 'match') return it.prompt;
  // «foyda» ikki so'zda bor (benefit, gain) — variantlar ichidagisi (ikkinchisi chalg'ituvchi bo'la olmaydi)
  if (it.kind === 'uz_en') return d.words.find((w) => w.meaningUz === it.prompt && it.options.some((o) => o.text === w.word))!.word;
  if (it.kind === 'spell') return d.words.find((w) => w.meaningUz === it.prompt && it.shape === '•'.repeat(w.word.length))!.word;
  return d.words.find((w) => blankExample(w.example, w.word) === it.prompt)!.word;
}

describe('sof yordamchilar', () => {
  it("misolda so'zni (shakli bilan) yashiradi", () => {
    expect(blankExample('She acquired a good knowledge.', 'acquire')).toBe('She _____ a good knowledge.');
    expect(blankExample('The researchers carried out a survey.', 'carry out')).toBe('The researchers _____ _____ a survey.');
    expect(blankExample('Our economy relies on tourism.', 'rely')).toBe('Our economy _____ on tourism.');
    expect(blankExample('Nothing here.', 'abandon')).toBeNull();
    expect(normSpell('  Well’s   Being ')).toBe("well's being");
  });

  it('Leitner: mashq qoidasi', () => {
    const t = today();
    // yangi so'z: to'g'ri — 1-quti, yozib (harfsiz) — 2-quti, xato — 0
    expect(practiceSchedule(null, { correct: true, strong: false, near: false }, t)).toEqual({ box: 1, dueOn: addDaysStr(t, 2) });
    expect(practiceSchedule(null, { correct: true, strong: true, near: false }, t)).toEqual({ box: 2, dueOn: addDaysStr(t, 4) });
    expect(practiceSchedule(null, { correct: false, strong: false, near: false }, t)).toEqual({ box: 0, dueOn: addDaysStr(t, 1) });
    // muddati kelgan: +1 / +2 (5 dan oshmaydi)
    expect(practiceSchedule({ box: 2, dueOn: t }, { correct: true, strong: false, near: false }, t)).toEqual({ box: 3, dueOn: addDaysStr(t, 7) });
    expect(practiceSchedule({ box: 4, dueOn: t }, { correct: true, strong: true, near: false }, t)).toEqual({ box: 5, dueOn: addDaysStr(t, 30) });
    // muddati kelmagan: to'g'ri javob jadvalni o'zgartirmaydi
    const later = addDaysStr(t, 5);
    expect(practiceSchedule({ box: 3, dueOn: later }, { correct: true, strong: true, near: false }, t)).toEqual({ box: 3, dueOn: later });
    // xato — 0-quti ertaga; yozishda bitta harf — bir quti pastga
    expect(practiceSchedule({ box: 4, dueOn: later }, { correct: false, strong: false, near: false }, t)).toEqual({ box: 0, dueOn: addDaysStr(t, 1) });
    expect(practiceSchedule({ box: 4, dueOn: later }, { correct: false, strong: false, near: true }, t)).toEqual({ box: 3, dueOn: addDaysStr(t, 1) });
  });
});

describe("mashq: variantlar sifati", () => {
  it("takrorsiz, to'g'ri javob bitta, ma'nosi kesishadigan so'z variant emas; bir xil turkum", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, d.words.map((w) => ({ word: w.word, box: 1 })));
    for (const mode of ['en_uz', 'uz_en', 'gap'] as const) {
      for (let round = 0; round < 4; round++) {
        const p = await practice(auth, `deck=${d.id}&mode=${mode}&limit=14`);
        expect(p.items.length).toBe(14);
        for (const it of p.items) {
          expect(it.kind).toBe(mode);
          expect(it.options).toHaveLength(4);
          const texts = it.options.map((o) => normSpell(o.text));
          expect(new Set(texts).size).toBe(4);
          expect(new Set(it.options.map((o) => o.key)).size).toBe(4);
          const w = wordOf(d, it);
          const right = mode === 'en_uz' ? byWord(d, w).meaningUz : w;
          expect(it.options.filter((o) => o.text === right)).toHaveLength(1);
          if (w === 'achieve') expect(texts).not.toContain(mode === 'en_uz' ? "erishmoq, yetmoq" : 'attain');
          if (w === 'attain') expect(texts).not.toContain(mode === 'en_uz' ? 'erishmoq' : 'achieve');
          // turkum: 7 fe'l va 7 ot bor — chalg'ituvchilar ham shu turkumdan
          const pos = byWord(d, w).pos;
          const others = it.options.filter((o) => o.text !== right).map((o) => d.words.find((x) => (mode === 'en_uz' ? x.meaningUz : x.word) === o.text && x.pos === pos));
          expect(others.every(Boolean)).toBe(true);
          // javob va so'z identifikatori oshkor qilinmaydi
          expect(JSON.stringify(it)).not.toContain(byWord(d, w).id);
          if (mode !== 'en_uz') expect(it.ipa).toBe('');
          if (mode === 'gap') expect(it.prompt).toContain('_____');
        }
      }
    }
  });

  it("to'g'ri variant o'rni tasodifiy (tartibdan bilinmaydi)", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, d.words.map((w) => ({ word: w.word, box: 1 })));
    const positions = new Set<number>();
    for (let r = 0; r < 6; r++) {
      const p = await practice(auth, `deck=${d.id}&mode=en_uz&limit=10`);
      for (const it of p.items) positions.add(it.options.findIndex((o) => o.text === byWord(d, it.prompt).meaningUz));
    }
    expect(positions.size).toBe(4);
  });

  it("juftlash: 3–5 so'zli guruhlar, guruhda bir xil ma'nolar ro'yxati, ma'nolar kesishmaydi", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, d.words.map((w) => ({ word: w.word, box: 1 })));
    const p = await practice(auth, `deck=${d.id}&mode=match&limit=10`);
    const groups = new Map<number, VocabPracticeItem[]>();
    for (const it of p.items) if (it.kind === 'match') groups.set(it.group!, [...(groups.get(it.group!) ?? []), it]);
    expect(groups.size).toBeGreaterThanOrEqual(2);
    for (const g of groups.values()) {
      expect(g.length).toBeGreaterThanOrEqual(3);
      expect(g.length).toBeLessThanOrEqual(5);
      expect(g.every((x) => JSON.stringify(x.options) === JSON.stringify(g[0].options))).toBe(true);
      expect(g[0].options).toHaveLength(g.length);
      const words = g.map((x) => x.prompt);
      expect(words.includes('achieve') && words.includes('attain')).toBe(false);
    }
  });

  it("yozib ko'r: ma'no, misol bo'sh joy bilan, harflar shakli; aralash — bir nechta tur", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, d.words.map((w) => ({ word: w.word, box: 1 })));
    const s = await practice(auth, `deck=${d.id}&mode=spell&limit=5`);
    for (const it of s.items) {
      const w = byWord(d, wordOf(d, it));
      expect(it.options).toEqual([]);
      expect(it.shape).toBe('•'.repeat(w.word.length));
      expect(it.context).toContain('_____');
      expect(it.context.toLowerCase()).not.toContain(w.word.toLowerCase());
    }
    const m = await practice(auth, `deck=${d.id}&mode=mixed&limit=12`);
    expect(m.items).toHaveLength(12);
    expect(new Set(m.items.map((x) => x.kind)).size).toBeGreaterThanOrEqual(4);
  });
});

describe('mashq: belgi va Leitner', () => {
  it("javob serverda tekshiriladi, belgi bir martalik, boshqa foydalanuvchi va soxta belgi o'tmaydi", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    const other = await makeUser();
    await seedProgress(user.id, d, [{ word: 'abandon', box: 2, dueOn: today() }]);
    const p = await practice(auth, 'deck=all&mode=en_uz&limit=5');
    expect(p.items).toHaveLength(1);
    const it = p.items[0];
    const wrong = it.options.find((o) => o.text !== 'tashlab ketmoq')!.key;
    const right = keyFor(d, it, 'abandon');

    // boshqa foydalanuvchi, buzilgan va soxta belgi
    expect((await answer(other.auth, it.token, right)).status).toBe(400);
    const t = it.token;
    const flipped = t.slice(0, 30) + (t[30] === 'A' ? 'B' : 'A') + t.slice(31);
    expect((await answer(auth, flipped, right)).status).toBe(400);
    expect((await answer(auth, 'x'.repeat(40), right)).status).toBe(400);
    expect((await prisma.vocabProgress.findFirstOrThrow({ where: { userId: user.id } })).box).toBe(2);

    // xato javob: 0-quti, ertaga; to'g'ri javob ko'rsatiladi
    const r1 = await answer(auth, it.token, wrong);
    expect(r1.status).toBe(200);
    expect(r1.body).toMatchObject({ correct: false, right, box: 0, nextDue: addDaysStr(today(), 1), graded: true, word: { word: 'abandon' } });
    // xuddi shu belgi bilan qayta (to'g'ri) — tekshiriladi, lekin baholanmaydi
    const r2 = await answer(auth, it.token, right);
    expect(r2.body).toMatchObject({ correct: true, graded: false, box: 0 });
    const prog = await prisma.vocabProgress.findFirstOrThrow({ where: { userId: user.id } });
    expect(prog).toMatchObject({ box: 0, seen: 2, knew: 1 });
    expect(await prisma.event.count({ where: { userId: user.id, name: 'vocab_answer' } })).toBe(1);
  });

  it("parallel takror yuborishda ham bir marta baholanadi", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, [{ word: 'abandon', box: 1, dueOn: today() }]);
    const it = (await practice(auth, 'deck=all&mode=en_uz')).items[0];
    const key = keyFor(d, it, 'abandon');
    const rs = await Promise.all([answer(auth, it.token, key), answer(auth, it.token, key), answer(auth, it.token, key)]);
    expect(rs.filter((r) => r.body.graded)).toHaveLength(1);
    expect(await prisma.vocabProgress.findFirstOrThrow({ where: { userId: user.id } })).toMatchObject({ box: 2, seen: 2 });
  });

  it("to'g'ri javob: muddati kelgan +1, yozish +2, harf ochilsa +1, oldindan mashq — jadval o'zgarmaydi; yangi so'z yaratiladi", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    const later = addDaysStr(today(), 3);
    await seedProgress(user.id, d, [
      { word: 'abandon', box: 1, dueOn: today() },
      { word: 'acquire', box: 1, dueOn: today() },
      { word: 'assess', box: 1, dueOn: today() },
      { word: 'achieve', box: 3, dueOn: later },
    ]);
    const box = async (w: string) => (await prisma.vocabProgress.findUniqueOrThrow({ where: { userId_wordId: { userId: user.id, wordId: byWord(d, w).id } } })).box;

    const sp = await practice(auth, `deck=all&mode=spell&ids=${['abandon', 'acquire', 'assess', 'achieve'].map((w) => byWord(d, w).id).join(',')}`);
    expect(sp.items).toHaveLength(4);
    for (const it of sp.items) {
      const w = wordOf(d, it);
      // katta harf va bo'sh joylar kechiriladi
      const typed = `  ${w.toUpperCase()} `;
      const r = await answer(auth, it.token, typed, w === 'acquire' ? 2 : 0);
      expect(r.body.correct).toBe(true);
      expect(r.body.right).toBe(w);
    }
    expect(await box('abandon')).toBe(3); // +2
    expect(await box('acquire')).toBe(2); // harf ochilgan — +1
    expect(await box('assess')).toBe(3);
    expect(await box('achieve')).toBe(3); // muddati kelmagan — o'zgarmaydi
    expect((await prisma.vocabProgress.findUniqueOrThrow({ where: { userId_wordId: { userId: user.id, wordId: byWord(d, 'achieve').id } } })).dueOn).toBe(later);

    // bitta harf xato — near, bir quti pastga
    const one = (await practice(auth, `deck=all&mode=spell&ids=${byWord(d, 'achieve').id}`)).items[0];
    const near = await answer(auth, one.token, 'acheive');
    expect(near.body).toMatchObject({ correct: false, near: true, right: 'achieve', box: 2, nextDue: addDaysStr(today(), 1) });

    // yangi so'z (to'plamdan) — progress yaratiladi, vocab_new hodisasi
    const fresh = await practice(auth, `deck=${d.id}&mode=en_uz&limit=12`);
    const newItem = fresh.items.find((x) => x.prompt === 'policy');
    expect(newItem).toBeTruthy();
    const r = await answer(auth, newItem!.token, keyFor(d, newItem!, 'policy'));
    expect(r.body).toMatchObject({ correct: true, box: 1, nextDue: addDaysStr(today(), 2), word: { isNew: true } });
    expect(await prisma.event.count({ where: { userId: user.id, name: 'vocab_new' } })).toBe(1);
  });

  it("sessiya: avval muddati kelganlar, keyin yaqinda o'rganilganlar; deck=all yangi so'z bermaydi; kunlik maqsad va ketma-ketlik", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    expect((await practice(auth, 'deck=all&mode=mixed')).items).toEqual([]);
    await seedProgress(user.id, d, [
      { word: 'abandon', box: 1, dueOn: addDaysStr(today(), -1) },
      { word: 'acquire', box: 4, dueOn: addDaysStr(today(), 10) },
    ]);
    const p = await practice(auth, 'deck=all&mode=uz_en&limit=10');
    expect(p.items.map((x) => wordOf(d, x)).sort()).toEqual(['abandon', 'acquire']);
    expect(p.deck).toBeNull();

    for (const it of p.items) await answer(auth, it.token, keyFor(d, it, wordOf(d, it)));
    const s = await api(app, 'GET', '/api/vocab/summary', auth);
    expect(s.body).toMatchObject({ goal: 20, today: 2, streak: 1, seen: 2, learned: 1, learning: 1 });

    expect((await api(app, 'GET', '/api/vocab/practice?deck=nope&mode=en_uz', auth)).status).toBe(404);
    expect((await api(app, 'GET', `/api/vocab/practice?deck=${d.id}&mode=bad`, auth)).status).toBe(400);
  });
});

describe("Mening so'zlarim", () => {
  it("filtrlar, qidiruv, sahifalash va qiyinlarini mashq qilish", async () => {
    const d = await deck();
    const { user, auth } = await makeUser();
    await seedProgress(user.id, d, [
      { word: 'abandon', box: 4, seen: 4, knew: 4 },
      { word: 'acquire', box: 3, seen: 5, knew: 3 }, // o'rganilgan, lekin 2 xato — qiyin
      { word: 'assess', box: 0, seen: 2, knew: 1 }, // 0-quti va xato — qiyin
      { word: 'achieve', box: 1, seen: 1, knew: 1 },
      { word: 'benefit', box: 2, seen: 6, knew: 2 }, // 4 xato — eng qiyin
    ]);
    const my = (qs: string) => api(app, 'GET', `/api/vocab/my?${qs}`, auth).then((r) => r.body);

    const all = await my('');
    expect(all.total).toBe(5);
    expect(all.counts).toEqual({ all: 5, learned: 2, learning: 3, difficult: 3 });
    expect(all.items[0]).toMatchObject({ deckTitle: 'IELTS Core', examCode: 'ielts' });

    expect((await my('filter=learned')).items.map((x: { word: string }) => x.word)).toEqual(['abandon', 'acquire']);
    expect((await my('filter=learning')).items.map((x: { word: string }) => x.word).sort()).toEqual(['achieve', 'assess', 'benefit']);
    const diff = await my('filter=difficult');
    expect(diff.items.map((x: { word: string; misses: number }) => [x.word, x.misses])).toEqual([['benefit', 4], ['acquire', 2], ['assess', 1]]);

    // qidiruv: so'z yoki o'zbekcha ma'no bo'yicha; LIKE belgilari xavfsiz
    expect((await my('q=ACQ')).items.map((x: { word: string }) => x.word)).toEqual(['acquire']);
    expect((await my('q=baholamoq')).items.map((x: { word: string }) => x.word)).toEqual(['assess']);
    expect((await my('q=%25')).total).toBe(0);
    expect((await my('q=a&filter=difficult')).counts.difficult).toBe(3);

    // boshqa foydalanuvchining so'zlari ko'rinmaydi
    const other = await makeUser();
    expect((await api(app, 'GET', '/api/vocab/my', other.auth)).body.total).toBe(0);

    // sahifalash: 30 tadan
    const big = await deck('big', Array.from({ length: 35 }, (_, i) => [`w${i}`, 'noun', `ma'no ${i}`, `Use w${i} here.`] as [string, string, string, string]));
    await seedProgress(user.id, big, big.words.map((w) => ({ word: w.word, box: 1 })));
    const p1 = await my('page=1');
    const p2 = await my('page=2');
    expect([p1.items.length, p2.items.length, p2.total, p2.pageSize]).toEqual([30, 10, 40, 30]);

    // «Qiyinlarini mashq qilish» — faqat qiyin so'zlar
    const pr = await practice(auth, 'deck=all&mode=uz_en&filter=difficult&limit=10');
    expect(pr.items.map((x) => wordOf(d, x)).sort()).toEqual(['acquire', 'assess', 'benefit']);

    // deck kartalarida learning soni
    const decks = await api(app, 'GET', '/api/vocab/decks', auth);
    expect(decks.body.find((x: { id: string }) => x.id === d.id)).toMatchObject({ learned: 2, learning: 3 });
  });
});
