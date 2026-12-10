/**
 * Lokal ishlab chiqish: dev foydalanuvchini (brauzerda `?dev=<telegramId>`) Pro qilib, SAT maqsadi va rejasini tayyorlaydi —
 * 13 qadamli tanishuvni har safar bosib o'tmaslik uchun. Faqat lokal bazada ishlating.
 *   npx tsx --env-file=../../.env scripts/dev-pro-user.ts [telegramId=1001] [exam=sat] [free]
 * "free": Pro'siz (tekin) foydalanuvchi, paywall va tekin bosh sahifani ko'rish uchun.
 */
import { addDaysStr, tashkentToday } from '@marra/shared';
import { prisma } from '../src/db';
import { regeneratePlan } from '../src/services/plans';

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('dev-pro-user faqat lokal ishlab chiqish uchun');
  const tg = BigInt(process.argv[2] ?? '1001');
  const exam = process.argv[3] ?? 'sat';
  const today = tashkentToday();
  const free = process.argv[4] === 'free';
  const until = free ? null : new Date(Date.now() + 30 * 86400_000);
  const user = await prisma.user.upsert({
    where: { telegramId: tg },
    create: { telegramId: tg, firstName: 'Umid', premiumUntil: until, proUntil: until, onboardedAt: new Date() },
    update: { premiumUntil: until, proUntil: until, onboardedAt: new Date() },
  });
  let goal = await prisma.goal.findFirst({ where: { userId: user.id, examCode: exam, active: true } });
  if (!goal)
    goal = await prisma.goal.create({
      data: { userId: user.id, examCode: exam, target: exam === 'ielts' ? 7 : exam === 'cefr' ? 60 : 1400, examDate: addDaysStr(today, 45), minutesPerDay: 40, studyDays: [1, 2, 3, 4, 5, 6, 7], reminderAt: '08:00', baseline: {}, proSince: free ? null : addDaysStr(today, -3) },
    });
  if (free) await prisma.goal.update({ where: { id: goal.id }, data: { proSince: null } });
  await regeneratePlan(goal.id, today);
  const items = await prisma.planItem.count({ where: { goalId: goal.id } });
  console.log(`Tayyor: foydalanuvchi ${user.id} (tg ${tg}), maqsad ${goal.id} (${exam}), rejada ${items} ta vazifa.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
