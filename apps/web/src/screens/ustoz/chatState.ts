/**
 * Ustoz Nur chati — ekrandagi ro'yxat va oqim hodisalari (sof mantiq, test qilinadi).
 *  - Yuborilgan xabar darhol `tmp-user` bilan ko'rinadi; server saqlagach (`user`) haqiqiysiga almashadi.
 *  - `delta` oxirgi «jonli» matn pufagiga qo'shiladi (yo'q bo'lsa — yangisi); `item` (karta) pufakni yopadi.
 *  - `done` — shu navbatning jonli qismlari server saqlagan xabarlar bilan almashadi (id lar bilan).
 *  - `error` — hech narsa chiqmagan bo'lsa vaqtinchalik xabar olib tashlanadi (matn qutiga qaytadi).
 */
import type { TutorChatMessage, TutorStreamEvent } from '@marra/shared';

export const TMP_USER = 'tmp-user';
const LIVE = 'live-';

export interface ChatList {
  msgs: TutorChatMessage[];
  /** Joriy navbat javoblari shu indeksdan boshlanadi (o'quvchi xabaridan keyin). */
  turnStart: number;
  left: number;
}

export const isLive = (m: TutorChatMessage) => m.id.startsWith(LIVE);

/** Navbat boshlanishi: matnli xabar — vaqtinchalik pufak; kartadagi javob — pufaksiz (server `user` yuboradi). */
export function beginTurn(s: ChatList, text: string | null, now = new Date().toISOString()): ChatList {
  const msgs = text ? [...s.msgs, { id: TMP_USER, role: 'user' as const, kind: 'text' as const, text, at: now }] : s.msgs;
  return { ...s, msgs, turnStart: msgs.length };
}

export function applyEvent(s: ChatList, ev: TutorStreamEvent, now = new Date().toISOString()): ChatList {
  switch (ev.type) {
    case 'user': {
      const i = s.msgs.findIndex((m) => m.id === TMP_USER);
      if (i >= 0) return { ...s, msgs: s.msgs.map((m, k) => (k === i ? ev.message : m)) };
      const msgs = [...s.msgs, ev.message];
      return { ...s, msgs, turnStart: msgs.length };
    }
    case 'card':
      return { ...s, msgs: s.msgs.map((m) => (m.id === ev.message.id ? ev.message : m)) };
    case 'delta': {
      const last = s.msgs[s.msgs.length - 1];
      if (last && isLive(last)) return { ...s, msgs: [...s.msgs.slice(0, -1), { ...last, text: last.text + ev.text }] };
      return { ...s, msgs: [...s.msgs, { id: `${LIVE}${s.msgs.length}`, role: 'assistant', kind: 'text', text: ev.text, at: now }] };
    }
    case 'item':
      return { ...s, msgs: [...s.msgs, ev.message] };
    case 'done':
      return { msgs: [...s.msgs.slice(0, s.turnStart), ...ev.messages], turnStart: s.turnStart, left: ev.left };
    case 'error': {
      if (s.msgs.length > s.turnStart) return s; // nimadir chiqdi — saqlangan
      // javobsiz matnli xabarni server o'chiradi: vaqtinchalik yoki saqlangan (id li) pufak ham ketadi; kartadagi javob qoladi
      const own = s.msgs[s.turnStart - 1];
      const drop = own && own.role === 'user' && own.kind === 'text' ? own.id : TMP_USER;
      return { ...s, msgs: s.msgs.filter((m) => m.id !== drop && m.id !== TMP_USER) };
    }
  }
}

/** Oxirgi javobsiz savol kartasi (pastdagi tez tugmalar shunga qarab). */
export function openQuiz(msgs: TutorChatMessage[]): TutorChatMessage | null {
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.kind === 'quiz') return m.quiz && !m.quiz.result ? m : null;
  }
  return null;
}
