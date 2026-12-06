import type { PrismaClient, Prisma } from '@prisma/client';
import type { SeedTest } from './types';
import { satMathTests } from './satMath';
import { milliyMathTests } from './milliyMath';
import satRw from './satRw';
import ielts from './ielts';
import milliyOnaTili from './milliyOnaTili';
import milliyTarix from './milliyTarix';
import milliyIngliz from './milliyIngliz';
import { V2_TESTS } from './v2';
export { satTable, ieltsTable } from './tables';

/**
 * SAT daraja testi va mocklar: Reading & Writing (satRw.ts) va Math (satMath.ts) bo'limlari bitta testga
 * qo'shiladi — umumiy ball 400–1600 shunda hisoblanadi. Test Math faniga biriktiriladi.
 */
function mergeSat(tests: SeedTest[]): SeedTest[] {
  const out: SeedTest[] = [];
  const full = new Map<string, SeedTest>();
  for (const t of tests) {
    if (t.exam !== 'sat' || t.kind === 'practice') {
      out.push(t);
      continue;
    }
    const cur = full.get(t.title);
    if (!cur) {
      const copy = { ...t, subject: 'math', sections: [...t.sections] };
      full.set(t.title, copy);
      out.push(copy);
      continue;
    }
    const rwFirst = t.subject === 'rw';
    cur.sections = rwFirst ? [...t.sections, ...cur.sections] : [...cur.sections, ...t.sections];
    cur.minutes += t.minutes;
  }
  return out;
}

/** Barcha boshlang'ich testlar. */
export function allSeedTests(): SeedTest[] {
  return mergeSat([...satRw, ...satMathTests(), ...ielts, ...milliyMathTests(), ...milliyOnaTili, ...milliyTarix, ...milliyIngliz, ...V2_TESTS]);
}

/** Kontentni bazaga yozadi: shu fanda shu nomli test bo'lsa — o'tkazib yuboriladi. */
export async function seedContent(db: PrismaClient, tests: SeedTest[]): Promise<{ created: number; skipped: number }> {
  let created = 0;
  let skipped = 0;
  for (const [ti, t] of tests.entries()) {
    const subject = await db.subject.findUnique({ where: { examCode_slug: { examCode: t.exam, slug: t.subject } }, include: { topics: true } });
    if (!subject) throw new Error(`Fan topilmadi: ${t.exam}/${t.subject} («${t.title}»)`);
    if (await db.test.findFirst({ where: { subjectId: subject.id, title: t.title }, select: { id: true } })) {
      skipped++;
      continue;
    }
    // SAT daraja/mock testlarida RW bo'limi Math fanidagi testga qo'shilgan — mavzu imtihon bo'yicha qidiriladi
    const examTopics = await db.topic.findMany({ where: { subject: { examCode: t.exam } }, select: { id: true, title: true, subjectId: true } });
    const topicId = (title?: string) => {
      if (!title) return null;
      const tp = subject.topics.find((x) => x.title === title) ?? examTopics.find((x) => x.title === title);
      if (!tp) throw new Error(`Mavzu topilmadi: «${title}» (${t.exam}/${t.subject}, «${t.title}»)`);
      return tp.id;
    };
    const sections: Prisma.TestSectionCreateWithoutTestInput[] = t.sections.map((s, si) => ({
      title: s.title,
      sort: si,
      minutes: s.minutes ?? null,
      scoreKey: s.scoreKey ?? null,
      scoreTable: s.scoreTable ?? [],
      stage: s.stage ?? null,
      variant: s.variant ?? null,
      skill: s.skill ?? null,
      audioPlays: s.audioPlays ?? 1,
      breakAfter: s.breakAfter ?? 0,
      // Listening transkripti — bo'lim matni sifatida, o'quvchidan yashirin (TTS shundan audio yasaydi)
      transcriptHidden: !!s.transcript,
      ...(s.transcript ? { passage: { create: { title: s.title, body: s.transcript } } } : s.passage ? { passage: { create: s.passage } } : {}),
      questions: {
        create: s.questions.map((q, qi) => ({
          sort: qi,
          type: q.type,
          prompt: q.prompt,
          options: (q.options ?? []) as Prisma.InputJsonValue,
          correct: (q.correct ?? 'null') as Prisma.InputJsonValue,
          explanation: q.explanation,
          points: q.points ?? 1,
          scored: q.scored ?? true,
          domain: q.domain ?? null,
          difficulty: q.difficulty ?? 2,
          topicId: topicId(q.topic ?? t.topic),
        })),
      },
    }));
    await db.test.create({
      data: {
        subjectId: subject.id,
        kind: t.kind,
        title: t.title,
        minutes: t.minutes,
        pro: t.pro ?? false,
        variant: t.variant ?? null,
        topicId: t.kind === 'practice' ? topicId(t.topic) : null,
        scoreTable: t.scoreTable ?? [],
        format: t.format ?? 'standard',
        meta: (t.meta ?? {}) as Prisma.InputJsonValue,
        status: t.draft ? 'draft' : 'published',
        sort: ti,
        sections: { create: sections },
      },
    });
    created++;
  }
  return { created, skipped };
}

