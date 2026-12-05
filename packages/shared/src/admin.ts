/**
 * Admin panel API shartnomasi. Barcha yo'llar `/api/admin` prefiksi bilan.
 * Kirish: email + parol (TOTP 2FA ixtiyoriy — serverda ADMIN_2FA=true). Ochiq ro'yxatdan o'tish yo'q.
 * Har bir yozuvchi admin harakati audit_log ga yoziladi.
 */

export type AdminRole = 'owner' | 'content' | 'support';

export type AdminPermission =
  | 'users.read'
  | 'users.ban'
  | 'users.premium'
  | 'payments.refund'
  | 'analytics.read'
  /** Imtihonlar, testlar, savollar, import, imtihon sanalari. */
  | 'content.write'
  | 'admins.manage'
  | 'settings.manage'
  | 'audit.read'
  /** Bot matnlari va xabar tarqatish. */
  | 'bot.manage';

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  owner: ['users.read', 'users.ban', 'users.premium', 'payments.refund', 'analytics.read', 'content.write', 'admins.manage', 'settings.manage', 'audit.read', 'bot.manage'],
  content: ['content.write', 'analytics.read'],
  support: ['users.read'],
};

export interface AdminMe {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminPermission[];
}
