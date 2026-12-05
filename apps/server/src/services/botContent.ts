import type { Lang } from '@marra/shared';
import { prisma } from '../db';
import { log } from '../lib/log';
import { badRequest } from '../lib/errors';
import { botTexts, type BotTextKey } from '../bot/texts';

/**
 * Bot matnlari: standartlar `bot/texts.ts` da, admin panel (Bot → Matnlar) ularni almashtira oladi.
 * O'zgartirilganlari `bot_contents` jadvalida (`text:<kalit>`), xotirada 30 soniya keshlanadi.
 */

const TTL_MS = 30_000;
let overrides = new Map<string, string>();
let loadedAt = 0;
let loading: Promise<void> | null = null;

export async function loadBotContent(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < TTL_MS) return;
  if (loading) return loading;
  loading = (async () => {
    try {
      const rows = await prisma.botContent.findMany({ where: { key: { startsWith: 'text:' } } });
      const next = new Map<string, string>();
      for (const r of rows) if (typeof r.value === 'string') next.set(r.key.slice(5), r.value);
      overrides = next;
      loadedAt = Date.now();
    } catch (err) {
      log.warn({ err }, 'bot content load failed');
      loadedAt = Date.now() - TTL_MS + 5000;
    } finally {
      loading = null;
    }
  })();
  return loading;
}

export function botText(_lang: Lang, key: BotTextKey): string {
  if (Date.now() - loadedAt >= TTL_MS) void loadBotContent();
  return overrides.get(key) ?? botTexts.uz[key];
}

/** `{name}` kabi joylarni to'ldiradi (qiymatlar ekranlanmaydi — chaqiruvchi HTML xavfsizligini ta'minlaydi). */
export function fillText(tpl: string, params: Record<string, string | number> = {}): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
}

const LIMITS: Partial<Record<BotTextKey, number>> = { bot_description: 512, bot_short_description: 120, invoice_title_monthly: 32, invoice_title_yearly: 32, invoice_desc_pro: 255 };
const limitOf = (key: BotTextKey) => LIMITS[key] ?? (key.startsWith('cmd_') ? 256 : key.startsWith('btn_') ? 64 : 4000);

export interface BotTextDef {
  key: BotTextKey;
  default: string;
  value: string | null;
  max: number;
}

export async function textDefs(): Promise<BotTextDef[]> {
  await loadBotContent(true);
  return (Object.keys(botTexts.uz) as BotTextKey[]).map((key) => ({ key, default: botTexts.uz[key], value: overrides.get(key) ?? null, max: limitOf(key) }));
}

/** Matnni saqlaydi; `null` — standartga qaytaradi. Standartdagi `{...}` o'rinlari saqlanishi shart. */
export async function saveBotText(key: string, value: string | null): Promise<void> {
  if (!(key in botTexts.uz)) throw badRequest(`Noma'lum matn: ${key}`);
  const k = key as BotTextKey;
  if (value === null) {
    await prisma.botContent.deleteMany({ where: { key: `text:${k}` } });
  } else {
    const v = value.trim();
    if (!v) throw badRequest("Matn bo'sh bo'lmasin");
    if (v.length > limitOf(k)) throw badRequest(`Matn ${limitOf(k)} belgidan oshmasin`);
    const need = new Set(botTexts.uz[k].match(/\{\w+\}/g) ?? []);
    for (const p of need) if (!v.includes(p)) throw badRequest(`Matnda ${p} qolishi kerak`);
    await prisma.botContent.upsert({ where: { key: `text:${k}` }, create: { key: `text:${k}`, value: v }, update: { value: v } });
  }
  await loadBotContent(true);
}

export function __setBotTextForTests(key: BotTextKey, value: string | null): void {
  if (value === null) overrides.delete(key);
  else overrides.set(key, value);
  loadedAt = Date.now();
}
