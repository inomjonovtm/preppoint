import { GrammyError } from 'grammy';
import { config } from '../config';
import { botUsername, miniAppShortName } from '../services/settings';

/** Mini App havolasi: t.me/<bot>/<qisqa nom>?startapp=<parametr>. Bot nomi bo'lmasa — sayt manzili. */
export function appLink(startParam?: string): string {
  const u = botUsername();
  const sp = startParam && /^[A-Za-z0-9_-]{1,64}$/.test(startParam) ? startParam : '';
  if (!u) return config.PUBLIC_URL;
  return `https://t.me/${u}/${miniAppShortName()}${sp ? `?startapp=${sp}` : ''}`;
}

/** Telefon raqamini +998XXXXXXXXX ko'rinishiga keltiradi; tanilmasa — null. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (/^998\d{9}$/.test(d)) return `+${d}`;
  if (/^\d{9}$/.test(d)) return `+998${d}`;
  if (d.length >= 7 && d.length <= 15 && !d.startsWith('0')) return `+${d}`;
  return null;
}

/** Foydalanuvchi botni bloklagan, akkauntini o'chirgan yoki chat yo'q — unga boshqa yozib bo'lmaydi. */
export function isGone(err: unknown): boolean {
  return err instanceof GrammyError && (err.error_code === 403 || /chat not found|user is deactivated|bot was blocked|PEER_ID_INVALID|bot can't initiate/i.test(err.description));
}

export function escapeName(s: string | null | undefined): string {
  return (s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!).slice(0, 64);
}
