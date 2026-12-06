/**
 * «Bog'lanish» — foydalanuvchi murojaatlari. Bot va ilova shu funksiyalardan foydalanadi.
 * Admin javobi foydalanuvchiga bot orqali yetkaziladi (deliverReply).
 */
export type SupportTopic = 'general' | 'payment' | 'bug' | 'content' | 'suggestion';

/** Foydalanuvchining ochiq murojaatiga xabar qo'shadi yoki yangisini ochadi. */
export async function supportWrite(_userId: string, _text: string, _opts: { topic?: SupportTopic; mediaId?: string | null } = {}): Promise<{ ticketId: string; isNew: boolean }> {
  throw new Error('not implemented');
}

/** Foydalanuvchining so'nggi murojaatlari (bot va ilovada ko'rsatish uchun). */
export async function supportThreads(_userId: string): Promise<{ id: string; status: string; topic: string; lastMessageAt: string; messages: { author: 'user' | 'admin'; text: string; at: string }[] }[]> {
  throw new Error('not implemented');
}

/** Murojaatni yopish (foydalanuvchi «hal bo'ldi» desa). */
export async function supportClose(_userId: string, _ticketId: string): Promise<void> {
  throw new Error('not implemented');
}
