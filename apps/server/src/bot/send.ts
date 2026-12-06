import { GrammyError, InlineKeyboard, InputFile, type Bot, type Context } from 'grammy';
import type { Message } from 'grammy/types';
import { prisma } from '../db';
import { log } from '../lib/log';
import { getFileId, setFileId, LETTERS } from '../services/botQuiz';
import { cardKey, questionCardParts, renderCard, type CardImage, type CardPart } from '../services/mathImage';
import { isStaleEdit } from './common';
import { splitHtml, truncateHtml } from './html';
import { blocksToHtml, mediaIdsOf, needsRender, parseRich, richToHtml } from './rich';

/**
 * Bot xabarlarini yuborish yordamchilari (test yechish, takrorlash, kunlik savol uchun umumiy):
 * HTML bo'lish, rasm/audio file_id keshi, formula kartasi (kerak bo'lgandagina chiziladi), savol ko'rinishi.
 */

export type Api = Bot['api'];
export type ChatId = number | string;

export const HTML = { parse_mode: 'HTML' as const, link_preview_options: { is_disabled: true } };
/** Telegram: matn ≤ 4096, izoh (caption) ≤ 1024 — zaxira bilan. */
export const MAX_TEXT = 3800;
export const MAX_CAPTION = 1000;

export const optionsOf = (q: { options: unknown }): string[] => (Array.isArray(q.options) ? q.options.map((o) => String(o ?? '')) : []);
export const isChoice = (type: string) => type === 'single' || type === 'multi';

/** Callback javobi bir marta (Telegram «soat» belgisini o'chiradi). */
export function toaster(ctx: Context) {
  let done = false;
  return async (text?: string, alert = false) => {
    if (done || !ctx.callbackQuery) return;
    done = true;
    await ctx.answerCallbackQuery(text ? { text, show_alert: alert } : undefined).catch(() => undefined);
  };
}
export type Toast = ReturnType<typeof toaster>;

/** Tahrirlash: «o'zgarmagan / topilmadi» xatolari e'tiborsiz. */
export async function quiet<T>(p: Promise<T>): Promise<T | undefined> {
  try {
    return await p;
  } catch (err) {
    if (!isStaleEdit(err)) throw err;
    return undefined;
  }
}

/** Uzun HTML — bir nechta xabar (teglar buzilmaydi). Tugmalar oxirgi xabarga qo'yiladi. */
export async function sendLongHtml(api: Api, chat: ChatId, html: string, other: Parameters<Api['sendMessage']>[2] = {}): Promise<Message.TextMessage> {
  const parts = splitHtml(html, MAX_TEXT);
  let last: Message.TextMessage | undefined;
  for (const [k, part] of parts.entries()) last = await api.sendMessage(chat, part, { ...HTML, ...(k === parts.length - 1 ? other : {}) });
  return last!;
}

/** Rasm: avval keshdagi Telegram file_id, bo'lmasa yuklanadi va file_id saqlanadi. `bytes` null — yuborilmaydi. */
export async function sendPhotoCached(api: Api, chat: ChatId, key: string, bytes: () => Promise<Buffer | null> | Buffer | null, other: Parameters<Api['sendPhoto']>[2] = {}) {
  const fid = await getFileId(key);
  if (fid) {
    try {
      return await api.sendPhoto(chat, fid, other);
    } catch (err) {
      // file_id boshqa bot tokeniga tegishli yoki eskirgan — qayta yuklanadi
      if (!(err instanceof GrammyError && err.error_code === 400 && /file|wrong|identifier/i.test(err.description))) throw err;
    }
  }
  const data = await bytes();
  if (!data) return null;
  const msg = await api.sendPhoto(chat, new InputFile(data, 'marra.png'), other);
  const big = msg.photo?.at(-1)?.file_id;
  if (big) await setFileId(key, big);
  return msg;
}

/** Formula kartasi: kalit darhol, rasm faqat kerak bo'lganda (file_id keshda bo'lmasa) chiziladi. */
export interface CardSpec {
  key: string;
  render: () => CardImage | null;
}
export const cardSpec = (parts: CardPart[]): CardSpec => ({ key: cardKey(parts), render: () => renderCard(parts) });

export function sendCard(api: Api, chat: ChatId, spec: CardSpec, other: Parameters<Api['sendPhoto']>[2] = {}) {
  return sendPhotoCached(api, chat, `c:${spec.key}`, () => spec.render()?.png ?? null, other);
}

/** Keyingi savol kartasini oldindan chizib qo'yadi (foydalanuvchi bosganda kutmasin). Faqat fon ishi. */
export function prewarmCard(spec: CardSpec | null): void {
  if (!spec) return;
  setImmediate(() => {
    void getFileId(`c:${spec.key}`)
      .then((fid) => (fid ? null : spec.render()))
      .catch(() => undefined);
  });
}

export const mediaBytes = async (id: string, kind: 'image' | 'audio') => {
  const m = await prisma.media.findUnique({ where: { id }, select: { bytes: true, kind: true, ownerId: true } });
  return m && m.kind === kind && !m.ownerId ? Buffer.from(m.bytes) : null;
};

/** `/api/media/<id>` → id. */
export const mediaIdOfUrl = (url: string | null | undefined): string | null => (url ? /\/api\/media\/([A-Za-z0-9_-]{1,64})/.exec(url)?.[1] ?? null : null);

export async function sendImages(api: Api, chat: ChatId, ids: string[]): Promise<void> {
  for (const id of [...new Set(ids)].slice(0, 5)) {
    await sendPhotoCached(api, chat, `m:${id}`, () => mediaBytes(id, 'image')).catch((err) => log.warn({ err, media: id }, 'bot image send failed'));
  }
}

export async function sendAudioCached(api: Api, chat: ChatId, id: string, title: string): Promise<void> {
  const fid = await getFileId(`a:${id}`);
  try {
    const msg = fid
      ? await api.sendAudio(chat, fid, { title })
      : await (async () => {
          const data = await mediaBytes(id, 'audio');
          return data ? api.sendAudio(chat, new InputFile(data, 'audio.mp3'), { title }) : null;
        })();
    if (msg?.audio?.file_id && !fid) await setFileId(`a:${id}`, msg.audio.file_id);
  } catch (err) {
    log.warn({ err, media: id }, 'bot audio send failed');
  }
}

// ── Savol ko'rinishi ──

export interface PromptView {
  header: string;
  /** Matnli ko'rinish (karta chizilmasa ham shu): asosiy xabar va (juda uzun bo'lsa) alohida yuboriladigan savol matni. */
  textBase: string;
  textPrompt: string | null;
  /** Formula/jadval bo'lsa — rasm-karta (kerak bo'lganda chiziladi). */
  card: CardSpec | null;
  media: string[];
}

/** Savol (sarlavha, matn, variantlar) → bot ko'rinishi. Rasm chizilmaydi — faqat kartaning kaliti hisoblanadi. */
export function promptView(header: string, prompt: string, type: string, options: string[], mediaId?: string | null): PromptView {
  const blocks = parseRich(prompt);
  const opts = isChoice(type) ? options : [];
  const media = [...(mediaId ? [mediaId] : []), ...mediaIdsOf(blocks)];
  const visual = needsRender(blocks) || opts.some((o) => needsRender(parseRich(o)));
  const promptHtml = blocksToHtml(blocks);
  const optsHtml = opts.map((o, k) => `<b>${LETTERS[k].toUpperCase()}.</b> ${richToHtml(o)}`).join('\n');
  const full = `${header}\n\n${promptHtml}${optsHtml ? `\n\n${optsHtml}` : ''}`;
  const card = visual ? cardSpec(questionCardParts(prompt, opts)) : null;
  // juda uzun savol: matni alohida xabar(lar)da, tugmali xabarda — sarlavha va variantlar
  if (full.length > MAX_TEXT - 300) return { header, textBase: `${header}${optsHtml ? `\n\n${optsHtml}` : ''}`, textPrompt: promptHtml, card, media };
  return { header, textBase: full, textPrompt: null, card, media };
}

/** Tugmali savol xabari va uni keyin tahrirlash uchun ma'lumot. */
export interface SentPrompt {
  msg: number;
  mk: 't' | 'p';
  base: string;
}

/** Savolni yuboradi: rasmlar, so'ng karta (izohda sarlavha) yoki matn. `tail` — izoh/maslahat qatori. */
export async function sendPrompt(api: Api, chat: ChatId, v: PromptView, tail: string, kb: InlineKeyboard | undefined, opts: { images?: boolean } = {}): Promise<SentPrompt> {
  if (opts.images !== false) await sendImages(api, chat, v.media);
  if (v.card) {
    const msg = await sendCard(api, chat, v.card, { caption: truncateHtml(v.header + tail, MAX_CAPTION), parse_mode: 'HTML', reply_markup: kb });
    if (msg) return { msg: msg.message_id, mk: 'p', base: v.header };
  }
  if (v.textPrompt) for (const part of splitHtml(v.textPrompt, MAX_TEXT)) await api.sendMessage(chat, part, HTML);
  const msg = await api.sendMessage(chat, truncateHtml(v.textBase + tail, MAX_TEXT), { ...HTML, reply_markup: kb });
  return { msg: msg.message_id, mk: 't', base: v.textBase };
}

/** Javobdan keyin savol xabari: tugmalar olinadi, `mark` qo'shiladi. Xato bo'lsa — faqat log (asosiy oqim to'xtamaydi). */
export async function markPrompt(api: Api, chat: ChatId, p: Partial<SentPrompt>, mark: string): Promise<void> {
  if (!p.msg || !p.base) return;
  const text = `${p.base}\n\n${mark}`;
  try {
    if (p.mk === 'p') await api.editMessageCaption(chat, p.msg, { caption: truncateHtml(text, MAX_CAPTION), parse_mode: 'HTML' });
    else await api.editMessageText(chat, p.msg, truncateHtml(text, MAX_TEXT), HTML);
  } catch (err) {
    if (!isStaleEdit(err)) log.warn({ err }, 'bot mark message failed');
  }
}

export async function stripKeyboard(api: Api, chat: ChatId, msg: number | undefined): Promise<void> {
  if (!msg) return;
  await api.editMessageReplyMarkup(chat, msg, { reply_markup: undefined }).catch(() => undefined);
}

/** Callback'dan kelgan bo'lsa — shu xabarni tahrirlaydi, aks holda yangi xabar. */
export async function respond(ctx: Context, html: string, kb?: InlineKeyboard): Promise<void> {
  const m = ctx.callbackQuery?.message;
  const text = truncateHtml(html, MAX_TEXT);
  if (m && 'text' in m && m.text !== undefined) {
    try {
      await ctx.api.editMessageText(m.chat.id, m.message_id, text, { ...HTML, reply_markup: kb });
      return;
    } catch (err) {
      if (err instanceof GrammyError && /not modified/i.test(err.description)) return;
      if (!isStaleEdit(err)) throw err;
    }
  }
  await ctx.reply(text, { ...HTML, reply_markup: kb });
}
