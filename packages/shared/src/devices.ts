/**
 * «Qurilmalar» — hisobga kirilgan joylar (kirish sessiyalari).
 *  GET    /api/me/sessions               → SessionsRes (oxirgi faollik bo'yicha, chiqarilganlar yo'q)
 *  DELETE /api/me/sessions/:id           → { ok: true } (joriy sessiya — 400)
 *  POST   /api/me/sessions/revoke-others → RevokeOthersRes
 */

export type SessionKind = 'telegram' | 'web';

export interface SessionView {
  id: string;
  kind: SessionKind;
  /** «Chrome · Windows», «Telegram · iOS» */
  label: string;
  /** Telegram platformasi (ios, android, tdesktop …) yoki null */
  platform: string | null;
  createdAt: string;
  lastSeenAt: string;
  /** So'rov yuborgan qurilmaning o'zi */
  current: boolean;
}

export interface SessionsRes {
  sessions: SessionView[];
}

export interface RevokeOthersRes {
  ok: true;
  /** Chiqarilgan sessiyalar soni */
  revoked: number;
  /**
   * Joriy token eski (sessiyasiz) bo'lsa — shu qurilma uchun yangi token: klient uni saqlaydi, aks holda eski
   * tokenlar chegarasi uni ham yopadi.
   */
  token?: string;
}
