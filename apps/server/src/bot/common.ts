import { GrammyError, type Transformer } from 'grammy';
import { config } from '../config';
import { botUsername, miniAppShortName } from '../services/settings';

const START_PARAM = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Ilovaga havola (URL tugmalar, Payme qaytish manzili, bildirishnomalar):
 *  - Mini App qisqa nomi ro'yxatdan o'tgan bo'lsa — t.me/<bot>/<qisqa nom>?startapp=<parametr>;
 *  - qisqa nom yo'q bo'lsa — t.me/<bot>?start=<parametr> (bot /start da parametrni o'zi ochadi);
 *  - bot nomi ham yo'q bo'lsa — sayt manzili.
 */
export function appLink(startParam?: string): string {
  const u = botUsername();
  const sp = startParam && START_PARAM.test(startParam) ? startParam : '';
  if (!u) return config.PUBLIC_URL;
  const short = (miniAppShortName() ?? '').trim();
  if (short) return `https://t.me/${u}/${short}${sp ? `?startapp=${sp}` : ''}`;
  return `https://t.me/${u}${sp ? `?start=${sp}` : ''}`;
}

/** Mini App sayti (web_app tugmalar uchun): faqat HTTPS. PUBLIC_URL, bo'lmasa DOMAIN. Yo'q bo'lsa — null. */
export function siteUrl(): string | null {
  const pub = config.PUBLIC_URL.replace(/\/$/, '');
  if (pub.startsWith('https://')) return pub;
  const domain = (process.env.DOMAIN ?? '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  return domain && !/^localhost\b/.test(domain) ? `https://${domain}` : null;
}

type MenuButtonLike = { type: string; text?: string; web_app?: { url: string } } | null;

/**
 * Mini App menyu tugmasi qayta o'rnatilishi kerakmi (setup-bot / admin «Sinxronlash»):
 *  - tugma yo'q yoki web_app emas — standart matn bilan o'rnatiladi;
 *  - web_app, lekin boshqa manzilga (domen almashgan) — egasining matni saqlanib, manzil yangilanadi;
 *  - `force` — standart matn bilan majburan.
 * Qaytaradi: o'rnatiladigan tugma yoki null (o'zgarish kerak emas).
 */
export function menuButtonUpdate(cur: MenuButtonLike, site: string, defaultText: string, force = false): { type: 'web_app'; text: string; web_app: { url: string } } | null {
  const isWebApp = !!cur && cur.type === 'web_app' && !!cur.web_app;
  if (!force && isWebApp && cur!.web_app!.url === site) return null;
  const text = !force && isWebApp && cur!.text ? cur!.text : defaultText;
  return { type: 'web_app', text: text.slice(0, 20) || defaultText.slice(0, 20), web_app: { url: site } };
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

/** Xabar o'zgarmagan / o'chirilgan / juda eski — tahrirlash xatosini e'tiborsiz qoldirsa bo'ladi. */
export function isStaleEdit(err: unknown): boolean {
  return (
    err instanceof GrammyError &&
    err.error_code === 400 &&
    /message is not modified|message to edit not found|message can't be edited|message to delete not found|message can't be deleted|MESSAGE_ID_INVALID|there is no (text|caption) in the message/i.test(err.description)
  );
}

/** Ism (HTML uchun). Avval qisqartiriladi, keyin ekranlanadi — `&amp;` o'rtasidan kesilmasin. */
export function escapeName(s: string | null | undefined): string {
  return [...(s ?? '')].slice(0, 64).join('').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}

/** 429 da shu muddatgacha kutib qayta yuboriladi; uzunroq bo'lsa xato qaytadi (navbat o'zi keyinroq urinadi). */
export const MAX_RETRY_AFTER_SEC = 10;

/**
 * Bot API transformeri: «Too Many Requests» (429) — Telegram so'rovni bajarmagan, demak qayta yuborish xavfsiz
 * (takror xabar bo'lmaydi). `retry_after` qisqa bo'lsa kutib, ko'pi bilan 2 marta qayta urinadi. Boshqa xatolar
 * (5xx, tarmoq) qayta yuborilmaydi: xabar aslida yetib borgan bo'lishi mumkin.
 */
export const retryOn429: Transformer = async (prev, method, payload, signal) => {
  let res = await prev(method, payload, signal);
  for (let k = 0; k < 2 && !res.ok && res.error_code === 429; k++) {
    const wait = res.parameters?.retry_after ?? 1;
    if (wait > MAX_RETRY_AFTER_SEC) break;
    await new Promise((r) => setTimeout(r, wait * 1000));
    res = await prev(method, payload, signal);
  }
  return res;
};
