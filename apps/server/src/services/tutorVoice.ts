/**
 * Ustoz Nur ovozli rejimi va uslubi (persona).
 *  - Uslub: User.settings.tutorPersona ('friend' | 'strict' | 'coach'); javob matni (tutorChat.styleBlock) va ovozi
 *    shunga moslashadi.
 *  - STT: o'quvchi ovozi (xom audio tanasi) → matn. Til majburlanmaydi — o'zbekcha, ruscha yoki inglizcha bo'lishi
 *    mumkin (OpenAI o'zi aniqlaydi). Matnni ilova chatga oddiy xabar sifatida yuboradi (`voice: true`).
 *  - TTS: ustoz javobi → audio/mpeg. Ovoz — `tutor.voices[persona]`, gapirish uslubi — persona ko'rsatmasi
 *    (gpt-4o-* TTS). Bir xil (matn, uslub, ovoz, model) audio Redis'da ~1 soat (base64, ≤ 1 MB) — qayta tinglash bepul.
 *  - Shartlar: Pro (402), ustoz ishlay oladi + OpenAI kaliti (`ai.sttKey`) (503). Xarajat — aiUsage reviewId 'voice'
 *    (ustozning oylik budjetiga kiradi, tutorChat.TUTOR_USAGE).
 * Redis kaliti: tts:tutor:{sha256}  string+TTL  TTS audio keshi.
 */
import { createHash } from 'node:crypto';
import type { TutorPersona } from '@marra/shared';
import { prisma } from '../db';
import { HttpError } from '../lib/errors';
import { log } from '../lib/log';
import { redis } from '../redis';
import { sttModelName, ttsCost, ttsModel } from './ai/examiner';
import { sttCost, transcribe } from './ai/stt';
import { synthesize } from './ai/tts';
import { settingJson, settings } from './settings';
import { chatKey, tutorUser } from './tutorChat';

/** Ovozli xabar: ≤ 3 MB, ~60 soniya. */
export const STT_MAX_BYTES = 3 * 1024 * 1024;
/** Bundan kichik audio — yozuv bo'lmagan (OpenAI'ga yuborilmaydi). */
const STT_MIN_BYTES = 200;
export const TTS_MAX_CHARS = 1500;
const TTS_CACHE_SEC = 3600;
const TTS_CACHE_MAX_BYTES = 1024 * 1024;
const USAGE_ID = 'voice';

const DEFAULT_VOICES: Record<TutorPersona, string> = { friend: 'coral', strict: 'onyx', coach: 'nova' };

const LANG = 'Speak naturally in the language of the text — mostly Uzbek (Latin script), sometimes Russian or English; pronounce English words, exam terms and examples in English.';
/** gpt-4o-mini-tts gapirish uslubi (persona bo'yicha). */
const VOICE_INSTRUCTIONS: Record<TutorPersona, string> = {
  friend: `Voice: a warm, friendly and patient tutor. Tone: gentle, encouraging, smiling; relaxed, unhurried pace. ${LANG}`,
  strict: `Voice: a calm, demanding teacher. Tone: serious, measured and concise; steady pace, clear articulation, little emotion. ${LANG}`,
  coach: `Voice: an energetic, motivating coach. Tone: upbeat, confident and enthusiastic; lively pace with emphasis on key words. ${LANG}`,
};

/** STT uchun ishora: lotin yozuvi va imtihon atamalari (til majburlanmaydi). */
const STT_PROMPT = "O'quvchi Ustoz Nur bilan gaplashmoqda: o'zbekcha (lotin yozuvida), ruscha yoki inglizcha. IELTS, SAT, CEFR, grammar, vocabulary, reading, listening, writing, speaking.";

// ───────────────────────── Uslub ─────────────────────────

/** Uslubni saqlash: settings JSON'ning boshqa maydonlariga (notifications, profile) tegmaydi (atomik birlashtirish). */
export async function setPersona(userId: string, persona: TutorPersona): Promise<{ persona: TutorPersona }> {
  await prisma.$executeRaw`UPDATE users SET settings = (CASE WHEN jsonb_typeof(settings) = 'object' THEN settings ELSE '{}'::jsonb END) || ${JSON.stringify({ tutorPersona: persona })}::jsonb WHERE id = ${userId}`;
  return { persona };
}

// ───────────────────────── Shartlar ─────────────────────────

/** Pro va ovozli rejim tayyorligi; OpenAI kaliti va uslubni qaytaradi. */
async function voiceGate(userId: string): Promise<{ apiKey: string; persona: TutorPersona }> {
  const { pro, persona } = await tutorUser(userId);
  if (!pro) throw new HttpError(402, 'pro_required', 'Pro kerak');
  const apiKey = settings.str('ai.sttKey');
  if (!apiKey || !(await chatKey())) throw new HttpError(503, 'ai_unavailable', 'Ovozli rejim hozircha ishlamayapti');
  return { apiKey, persona };
}

async function recordUsage(userId: string, model: string, costUsd: number, sttSeconds = 0): Promise<void> {
  await prisma.aiUsage.create({ data: { userId, reviewId: USAGE_ID, model, sttSeconds, costUsd } }).catch((err) => log.warn({ err }, 'tutor voice usage failed'));
}

// ───────────────────────── STT ─────────────────────────

/** O'quvchi ovozi → matn. Bo'sh natija — 422. */
export async function voiceStt(userId: string, audio: Buffer, mime: string): Promise<{ text: string }> {
  const { apiKey } = await voiceGate(userId);
  if (audio.length > STT_MAX_BYTES) throw new HttpError(413, 'audio_too_large', 'Ovozli xabar juda uzun (≤ 60 soniya)');
  if (audio.length < STT_MIN_BYTES) throw new HttpError(422, 'no_speech', "Ovoz eshitilmadi, qayta urinib ko'ring");
  const model = sttModelName();
  let text: string;
  try {
    text = (await transcribe(apiKey, model, audio, mime, null, STT_PROMPT)).text.trim();
  } catch (err) {
    log.warn({ err, userId }, 'tutor stt failed');
    throw new HttpError(502, 'ai_failed', "Ovozni tanib bo'lmadi. Qayta urinib ko'ring");
  }
  // davomiylik noma'lum — hajmdan taxmin (~16 kbit/s, yuqoriroq baholanadi), ko'pi bilan 60 soniya
  const seconds = Math.min(60, Math.max(1, audio.length / 2000));
  await recordUsage(userId, model, sttCost(model, seconds), seconds);
  if (!text) throw new HttpError(422, 'no_speech', "Ovoz eshitilmadi, qayta urinib ko'ring");
  return { text };
}

// ───────────────────────── TTS ─────────────────────────

const TEX: Record<string, string> = {
  times: '×', cdot: '·', div: '÷', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', approx: '≈',
  pi: 'π', infty: '∞', circ: '°', degree: '°', alpha: 'α', beta: 'β', theta: 'θ', Delta: 'Δ', to: '→', rightarrow: '→',
};

/** Markdown va LaTeX belgilarini yengil tozalash — ovozda tabiiy o'qilsin («**», «$», «\frac» o'qilmasin). */
export function speakable(raw: string): string {
  let s = raw.replace(/\r\n?/g, '\n');
  s = s.replace(/```[a-z]*\n?/gi, '').replace(/`/g, '');
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  // LaTeX
  s = s.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2');
  s = s.replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
  s = s.replace(/\\(?:text|mathrm|mathbf|textbf|operatorname)\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\(?:left|right)\b/g, '').replace(/\\[,;:! ]|\\\\/g, ' ');
  s = s.replace(/\\([a-zA-Z]+)/g, (_m, w: string) => TEX[w] ?? w);
  s = s.replace(/\^\{([^{}]*)\}/g, '^$1').replace(/_\{([^{}]*)\}/g, '_$1');
  s = s.replace(/\$+/g, '').replace(/[{}]/g, '');
  // Markdown: sarlavha, iqtibos, ro'yxat belgisi, jadval chizig'i, qalin/kursiv
  s = s.replace(/^\s{0,3}#{1,6}\s+/gm, '').replace(/^\s{0,3}>\s?/gm, '').replace(/^\s*[-*+•]\s+/gm, '');
  s = s.replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/gm, '');
  s = s.replace(/\*\*|__|~~/g, '').replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,!?:;]|$)/gm, '$1$2');
  s = s.replace(/^\s*\|/gm, '').replace(/\|\s*$/gm, '').replace(/\s*\|\s*/g, ', ');
  s = s.replace(/\p{Extended_Pictographic}️?/gu, '');
  return s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Uslub ovozi: `tutor.voices` (noto'g'ri bo'lsa — standart). */
function personaVoice(persona: TutorPersona): string {
  const v = (settingJson<Record<string, unknown> | null>('tutor.voices') ?? {})[persona];
  return typeof v === 'string' && /^[a-z0-9_-]{2,24}$/i.test(v.trim()) ? v.trim() : DEFAULT_VOICES[persona];
}

/** Ustoz javobi → audio/mpeg (keshdan yoki OpenAI'dan). */
export async function voiceTts(userId: string, raw: string): Promise<{ audio: Buffer; cached: boolean }> {
  const { apiKey, persona } = await voiceGate(userId);
  const text = speakable(raw).slice(0, TTS_MAX_CHARS);
  if (!text) throw new HttpError(400, 'bad_request', "O'qiladigan matn yo'q");
  const model = ttsModel();
  const voice = personaVoice(persona);
  const instructions = VOICE_INSTRUCTIONS[persona];
  const key = `tts:tutor:${createHash('sha256').update(JSON.stringify(['v1', model, voice, instructions, text])).digest('hex')}`;
  const hit = await redis().get(key).catch(() => null);
  if (hit) return { audio: Buffer.from(hit, 'base64'), cached: true };
  const audio = await synthesize({ apiKey, model, voice, text, instructions }).catch((err) => {
    log.warn({ err, userId }, 'tutor tts failed');
    throw new HttpError(502, 'ai_failed', "Ovozni tayyorlab bo'lmadi. Qayta urinib ko'ring");
  });
  await recordUsage(userId, model, ttsCost(model, text.length));
  if (audio.length <= TTS_CACHE_MAX_BYTES) await redis().set(key, audio.toString('base64'), 'EX', TTS_CACHE_SEC).catch(() => undefined);
  return { audio, cached: false };
}
