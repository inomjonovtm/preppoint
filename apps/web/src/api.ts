import type { AppConfig, AuthTelegramRes, Me, WebLoginPollRes, WebLoginStartRes } from '@marra/shared';
import { initData, tg } from './telegram';

/**
 * API mijozi. Ikki rejim:
 *  - Telegram (initData bor): token sessionStorage'da, WebView qayta ochilganda yangidan kiriladi;
 *    401 — bir marta qayta kirib so'rov takrorlanadi.
 *  - Brauzer: bot orqali kirishdan olingan 30 kunlik token localStorage'da (`pp.webToken`); 401 — token o'chiriladi
 *    va `pp:auth` hodisasi (ilova landing sahifaga qaytadi).
 * 402 — Pro kerak (PaywallError).
 */

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
export class PaywallError extends ApiError {}

const KEY = 'marra.token';
const WEB_KEY = 'pp.webToken';
let token: string | null = (() => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
})();
const saveToken = (t: string | null) => {
  token = t;
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
};

/** Brauzer sessiyasi tokeni (bot orqali kirish). Telegram ichida ishlatilmaydi. */
export function webToken(): string | null {
  try {
    const t = localStorage.getItem(WEB_KEY);
    // muddati o'tgan tokenni so'rovsiz tashlab yuborish (JWT `exp`)
    if (t && jwtExpired(t)) {
      localStorage.removeItem(WEB_KEY);
      return null;
    }
    return t;
  } catch {
    return null;
  }
}
function jwtExpired(t: string): boolean {
  try {
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return typeof p.exp === 'number' && p.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
/** Kirish holati o'zgardi (brauzerda kirildi / chiqildi) — App qayta tanlaydi: landing yoki ilova. */
export const AUTH_EVENT = 'pp:auth';
export function setWebToken(t: string | null): void {
  try {
    if (t) localStorage.setItem(WEB_KEY, t);
    else localStorage.removeItem(WEB_KEY);
  } catch {
    /* noop */
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}
/** Hozirgi rejim: Telegram (initData yoki dev), brauzer sessiyasi yoki mehmon. */
export function authMode(): 'telegram' | 'web' | 'anon' {
  if (authInitData()) return 'telegram';
  return webToken() ? 'web' : 'anon';
}

/** Dev rejim: brauzerda ?dev=<telegramId> (serverda DEV_AUTH=true bo'lsagina ishlaydi). */
export function devId(): string | null {
  const q = new URLSearchParams(location.search).get('dev');
  if (q && /^\d{1,15}$/.test(q)) {
    try {
      sessionStorage.setItem('marra.dev', q);
    } catch {
      /* noop */
    }
    return q;
  }
  try {
    return sessionStorage.getItem('marra.dev');
  } catch {
    return null;
  }
}

export function authInitData(): string | null {
  const real = initData();
  if (real) return real;
  const d = devId();
  return d ? `dev:${d}:Umid` : null;
}

/** Brauzerda: saqlangan token bilan joriy foydalanuvchi. */
export async function webSession(): Promise<Me> {
  const t = webToken();
  if (!t) throw new ApiError(401, 'unauthorized', 'Kirish kerak');
  return api<Me>('/me');
}

export const webLoginStart = () => raw<WebLoginStartRes>('/auth/web/start', { method: 'POST', body: {} }, false);
export const webLoginPoll = (t: string, signal?: AbortSignal) => raw<WebLoginPollRes>(`/auth/web/poll?token=${encodeURIComponent(t)}`, { signal }, false);

/**
 * Chiqish (brauzer): server shu sessiyani yopadi («Qurilmalar»dan yo'qoladi); token klientda o'chiriladi va sahifa
 * landing'ga qayta yuklanadi (xotiradagi barcha ma'lumot tozalanadi).
 */
export async function logout(): Promise<void> {
  await raw('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
  try {
    localStorage.removeItem(WEB_KEY);
  } catch {
    /* noop */
  }
  window.location.replace('/');
}

export async function login(): Promise<AuthTelegramRes> {
  const data = authInitData();
  if (!data) throw new ApiError(401, 'no_telegram', 'Telegram orqali oching');
  // platform — «Qurilmalar»dagi nom uchun (Telegram · iOS)
  const r = await raw<AuthTelegramRes>('/auth/telegram', { method: 'POST', body: { initData: data, platform: tg()?.platform } }, false);
  saveToken(r.token);
  return r;
}

/**
 * Server shu qurilma uchun yangi token berdi («boshqa qurilmalardan chiqish» eski sessiyasiz tokenni almashtiradi):
 * joriy rejimdagi joyga yoziladi, ilova qayta yuklanmaydi.
 */
export function adoptToken(t: string): void {
  if (authInitData()) return saveToken(t);
  try {
    localStorage.setItem(WEB_KEY, t);
  } catch {
    /* noop */
  }
}

/** So'rov tokeni: Telegram ichida — initData bilan olingan; brauzerda — bot orqali kirish tokeni. */
const bearer = (): string | null => (authInitData() ? token : webToken());

async function raw<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}, auth = true): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
    headers: { ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(auth && bearer() ? { authorization: `Bearer ${bearer()}` } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });
  const text = await res.text();
  let data: { error?: string; message?: string; details?: unknown } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const Cls = res.status === 402 ? PaywallError : ApiError;
    throw new Cls(res.status, data?.error ?? 'error', data?.message ?? "Aloqa xatosi. Qayta urinib ko'ring", data?.details);
  }
  return data as T;
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  try {
    return await raw<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && authInitData()) {
      await login();
      return raw<T>(path, init);
    }
    // brauzer sessiyasi tugagan / bekor — landing sahifaga
    if (e instanceof ApiError && e.status === 401 && !authInitData() && webToken()) setWebToken(null);
    throw e;
  }
}

/**
 * Oqimli so'rov (SSE, `data: <json>` qatorlari): har hodisa `onEvent` ga. Oqim boshlanmasdan kelgan xato (402, 429,
 * 503 …) — ApiError / PaywallError; 401 da Telegram ichida bir marta qayta kiriladi.
 */
export async function apiStream<E>(path: string, body: unknown, onEvent: (e: E) => void, signal?: AbortSignal): Promise<void> {
  const open = () =>
    fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/event-stream', ...(bearer() ? { authorization: `Bearer ${bearer()}` } : {}) },
      body: JSON.stringify(body),
      signal,
    });
  let res = await open();
  if (res.status === 401 && authInitData()) {
    await login();
    res = await open();
  }
  if (!res.ok || !res.body) {
    let data: { error?: string; message?: string; details?: unknown } | null = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (res.status === 401 && !authInitData() && webToken()) setWebToken(null);
    const Cls = res.status === 402 ? PaywallError : ApiError;
    throw new Cls(res.status, data?.error ?? 'error', data?.message ?? "Aloqa xatosi. Qayta urinib ko'ring", data?.details);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const data = chunk
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trimStart())
        .join('\n');
      if (!data) continue; // «: ping»
      let ev: E;
      try {
        ev = JSON.parse(data) as E;
      } catch {
        continue; // buzuq bo'lak — o'tkazib yuboriladi
      }
      onEvent(ev);
    }
  }
}

/**
 * Ikkilik so'rov yoki javob (ovozli ustoz: audio yuklash — STT, audio olish — TTS). Javob `Response` qaytadi
 * (`.json()` yoki `.blob()`); xato — ApiError / PaywallError; 401 da Telegram ichida bir marta qayta kiriladi.
 */
export async function apiFetch(path: string, init: { body: BodyInit; contentType: string; signal?: AbortSignal }): Promise<Response> {
  const open = () =>
    fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'content-type': init.contentType, ...(bearer() ? { authorization: `Bearer ${bearer()}` } : {}) },
      body: init.body,
      signal: init.signal,
    });
  let res = await open();
  if (res.status === 401 && authInitData()) {
    await login();
    res = await open();
  }
  if (!res.ok) {
    let data: { error?: string; message?: string; details?: unknown } | null = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (res.status === 401 && !authInitData() && webToken()) setWebToken(null);
    const Cls = res.status === 402 ? PaywallError : ApiError;
    throw new Cls(res.status, data?.error ?? 'error', data?.message ?? "Aloqa xatosi. Qayta urinib ko'ring", data?.details);
  }
  return res;
}

export const getConfig = () => raw<AppConfig>('/config', {}, false);
