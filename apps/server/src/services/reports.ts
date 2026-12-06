import type { ReportReq } from '@marra/shared';

/** Savol shikoyati: bir foydalanuvchi bir savolga bir marta (qayta yuborsa yangilanadi). */
export async function reportQuestion(_userId: string, _questionId: string, _req: ReportReq): Promise<void> {
  throw new Error('not implemented');
}
