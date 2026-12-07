import { SETTINGS, SETTING_BY_KEY, tashkentDayStart, type AdminSettingValue, type SettingDef } from '@marra/shared';
import { config } from '../config';
import { prisma } from '../db';
import { log } from '../lib/log';
import { badRequest } from '../lib/errors';

/**
 * Platforma sozlamalari: bazadagi `settings` jadvali + xotiradagi kesh.
 * O'qish sinxron (kesh), yozish — admin API. Kesh har 10 soniyada yangilanadi, shuning uchun
 * alohida jarayonlar (api / worker) ham o'zgarishni tez ko'radi.
 */

type Value = number | boolean | string;

const cache = new Map<string, Value>();
let loadedAt = 0;
let loading: Promise<void> | null = null;
const TTL_MS = 10_000;

/** .env dagi eski o'zgaruvchilar — bazada qiymat bo'lmasa standart sifatida. */
function envDefault(key: string): Value | undefined {
  switch (key) {
    case 'app.supportUsername':
      return config.SUPPORT_USERNAME;
    default:
      return undefined;
  }
}

function defaultOf(def: SettingDef): Value {
  return envDefault(def.key) ?? def.default;
}

export async function loadSettings(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < TTL_MS) return;
  if (loading) {
    if (!force) return loading;
    // majburiy yuklash: davom etayotgan yuklash yangi yozuvdan oldin o'qigan bo'lishi mumkin — tugashini kutib,
    // qaytadan o'qiymiz (kutish paytida boshqa majburiy yuklash boshlangan bo'lsa — u allaqachon yangi)
    await loading;
    if (loading) return loading;
  }
  loading = (async () => {
    try {
      const rows = await prisma.setting.findMany();
      cache.clear();
      for (const r of rows) {
        const def = SETTING_BY_KEY[r.key];
        if (def && typeof r.value === (def.type === 'number' ? 'number' : def.type === 'boolean' ? 'boolean' : 'string')) cache.set(r.key, r.value as Value);
      }
      loadedAt = Date.now();
    } catch (err) {
      // baza vaqtincha yo'q bo'lsa eski kesh bilan davom etamiz
      log.warn({ err }, 'settings load failed');
      loadedAt = Date.now() - TTL_MS + 2000;
    } finally {
      loading = null;
    }
  })();
  return loading;
}

function raw(key: string): Value {
  const def = SETTING_BY_KEY[key];
  if (!def) throw new Error(`Noma'lum sozlama: ${key}`);
  // kesh eskirgan bo'lsa fon rejimida yangilaymiz (o'qish bloklanmaydi)
  if (Date.now() - loadedAt >= TTL_MS) void loadSettings();
  return cache.has(key) ? cache.get(key)! : defaultOf(def);
}

export const settings = {
  num: (key: string): number => Number(raw(key)),
  bool: (key: string): boolean => raw(key) === true,
  str: (key: string): string => String(raw(key) ?? ''),
  /** Admin panelda o'rnatilganmi (aks holda standart / .env qiymati). */
  isSet: (key: string): boolean => {
    raw(key);
    return cache.has(key);
  },
};

/** Bot sozlamalari: admin paneldagi qiymat bo'lmasa .env dagi ishlatiladi. */
export const botToken = (): string => settings.str('bot.token') || config.BOT_TOKEN;
export const botUsername = (): string => settings.str('bot.username') || config.BOT_USERNAME;
export const miniAppShortName = (): string => settings.str('bot.miniAppShortName') || config.MINI_APP_SHORT_NAME;

/** Texnik ishlar paytida ham kira oladiganlar (admin panel → Sozlamalar → Ilova → istisno ID lar). */
export function maintenanceExempt(telegramId: string): boolean {
  const list = settings.str('app.maintenanceExemptIds');
  return !!list && list.split(/[\s,;]+/).includes(telegramId);
}

/** JSON turidagi sozlamalar: tuzilishi ham tekshiriladi. */
function validJson(key: string, s: string): boolean {
  try {
    const v = JSON.parse(s) as unknown;
    if (key === 'ai.ttsVoices') return !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v as object).every(([k, x]) => k.trim().length > 0 && typeof x === 'string' && x.trim().length > 0);
    if (key === 'milliy.grades') return Array.isArray(v) && v.length > 0 && v.every((g) => !!g && typeof (g as { grade?: unknown }).grade === 'string' && typeof (g as { min?: unknown }).min === 'number');
    return true;
  } catch {
    return false;
  }
}

/** JSON sozlamani o'qish (noto'g'ri bo'lsa standart qiymat). */
export function settingJson<T>(key: string): T {
  const def = SETTING_BY_KEY[key];
  try {
    return JSON.parse(settings.str(key)) as T;
  } catch {
    return JSON.parse(String(def.default)) as T;
  }
}

const mask = (s: string) => (s ? `••••${s.slice(-4)}` : '');

export async function adminSettingValues(): Promise<AdminSettingValue[]> {
  await loadSettings(true);
  return SETTINGS.map((def) => {
    const overridden = cache.has(def.key);
    const value = overridden ? cache.get(def.key)! : defaultOf(def);
    if (def.type === 'secret') return { key: def.key, value: mask(String(value)), overridden, hasSecret: !!value };
    return { key: def.key, value, overridden };
  });
}

/** Qiymatlarni tekshirib saqlaydi. Qaytaradi: o'zgargan kalitlar (audit uchun; sirlar qiymatsiz). */
export async function updateSettings(values: Record<string, Value | null>): Promise<string[]> {
  const changed: string[] = [];
  const ops: (() => Promise<unknown>)[] = [];
  for (const [key, v] of Object.entries(values)) {
    const def = SETTING_BY_KEY[key];
    if (!def) throw badRequest(`Noma'lum sozlama: ${key}`);
    if (v === null) {
      ops.push(() => prisma.setting.deleteMany({ where: { key } }));
      changed.push(key);
      continue;
    }
    let val: Value;
    if (def.type === 'number') {
      const n = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(n) || !Number.isInteger(n)) throw badRequest(`${def.label}: butun son kerak`);
      if (def.min !== undefined && n < def.min) throw badRequest(`${def.label}: kamida ${def.min}`);
      if (def.max !== undefined && n > def.max) throw badRequest(`${def.label}: ko'pi bilan ${def.max}`);
      val = n;
    } else if (def.type === 'boolean') {
      if (typeof v !== 'boolean') throw badRequest(`${def.label}: ha/yo'q kerak`);
      val = v;
    } else {
      const s = String(v).trim();
      if (s.length > 500) throw badRequest(`${def.label}: 500 belgidan oshmasin`);
      // sir maydoni bo'sh yoki niqoblangan holda kelsa — o'zgarmaydi
      if (def.type === 'secret' && (s === '' || s.startsWith('••••'))) continue;
      if ((key === 'app.supportUsername' || key === 'bot.username') && s && !/^[A-Za-z0-9_]{4,32}$/.test(s)) throw badRequest(`${def.label}: faqat lotin harflari, raqam va _`);
      if (key === 'bot.miniAppShortName' && s && !/^[A-Za-z0-9_]{3,30}$/.test(s)) throw badRequest(`${def.label}: faqat lotin harflari, raqam va _`);
      if (key === 'app.maintenanceExemptIds' && s && !/^\d{3,15}([\s,;]+\d{3,15})*$/.test(s)) throw badRequest(`${def.label}: faqat raqamli Telegram ID lar, vergul bilan`);
      if (def.type === 'date' && s && !tashkentDayStart(s)) throw badRequest(`${def.label}: sana «YYYY-MM-DD» ko'rinishida bo'lsin`);
      if (def.type === 'json' && !validJson(key, s)) throw badRequest(`${def.label}: JSON noto'g'ri`);
      if ((key === 'bot.reminderDefault' || key === 'bot.dailyTime') && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw badRequest(`${def.label}: HH:MM ko'rinishida (masalan 19:00)`);
      if (key === 'bot.dailyChannel' && s && !/^(@[A-Za-z][A-Za-z0-9_]{3,31}|-100\d{5,15})$/.test(s)) throw badRequest(`${def.label}: @kanal_nomi yoki -100… raqamli id`);
      // murojaatlar chati: guruh (-…, superguruh -100…), shaxsiy chat (musbat id) yoki ochiq guruh @username
      if (key === 'bot.supportChatId' && s && !/^(@[A-Za-z][A-Za-z0-9_]{3,31}|-?\d{5,16})$/.test(s)) throw badRequest(`${def.label}: -100… / -… raqamli id yoki @guruh_nomi`);
      if (key === 'bot.token' &&!/^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(s)) throw badRequest(`${def.label}: token formati noto'g'ri (123456:ABC...)`);
      val = s;
    }
    ops.push(() => prisma.setting.upsert({ where: { key }, create: { key, value: val }, update: { value: val } }));
    changed.push(key);
  }
  for (const op of ops) await op();
  await loadSettings(true);
  return changed;
}
