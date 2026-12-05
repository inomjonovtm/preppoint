import { prisma } from '../db';
import { log } from '../lib/log';

/**
 * Mahsulot analitikasi hodisalari (events jadvali). Asosiy nomlar:
 *  session, signup, onboarded, test_started, test_submitted, ai_review, reminder_sent,
 *  premium_page_opened, payment_started, payment_completed, payment_refunded + klient hodisalari.
 * Yozish asinxron, xato asosiy oqimni (test, to'lov) to'xtatmaydi.
 */
export function track(userId: string | null, name: string, props: Record<string, unknown> = {}): void {
  prisma.event
    .create({ data: { userId, name, props: props as object } })
    .catch((err) => log.warn({ err, name }, 'event track failed'));
}
