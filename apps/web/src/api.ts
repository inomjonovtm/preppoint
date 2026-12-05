import type { AppConfig, AuthTelegramRes } from '@marra/shared';
import { initData } from './telegram';

/**
 * API mijozi. Token sessionStorage'da (Telegram WebView qayta ochilganda yangidan kiriladi).
 * 401 — bir marta qayta kirib so'rov takrorlanadi; 402 — Pro kerak (PaywallError).
 */

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
export class PaywallError extends ApiError {}

const KEY = 'marra.token';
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

export async function login(): Promise<AuthTelegramRes> {
  const data = authInitData();
  if (!data) throw new ApiError(401, 'no_telegram', 'Telegram orqali oching');
  const r = await raw<AuthTelegramRes>('/auth/telegram', { method: 'POST', body: { initData: data } }, false);
  saveToken(r.token);
  return r;
}

async function raw<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}, auth = true): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
    headers: { ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(auth && token ? { authorization: `Bearer ${token}` } : {}) },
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
    throw e;
  }
}

export const getConfig = () => raw<AppConfig>('/config', {}, false);
