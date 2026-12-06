import type { AdminTtsRes } from '@marra/shared';
import { prisma } from '../../db';
import { HttpError, badRequest, notFound } from '../../lib/errors';
import { settingJson, settings } from '../settings';
import { AUDIO_MAX, storeMedia } from '../media';

/**
 * Listening audiosi: transkript → OpenAI matn → ovoz (POST https://api.openai.com/v1/audio/speech, REST, stt.ts kabi
 * `fetch`). Kalit — `ai.sttKey` (STT bilan bir xil OpenAI kaliti), model — `ai.ttsModel` (standart gpt-4o-mini-tts),
 * ovozlar — `ai.ttsVoices` (so'zlovchi → ovoz).
 *
 * Transkript formati (bo'lim matni / passage.body): har qator «SO'ZLOVCHI: matn», masalan
 *   NARRATOR: You will hear a conversation between a student and a librarian.
 *   A: Good morning. How can I help you?
 *   B: Hi, I'd like to renew these two books.
 * Belgisiz qator oldingi so'zlovchiga qo'shiladi (boshida — NARRATOR). Ketma-ket bir xil so'zlovchi qatorlari bitta
 * bo'lakka birlashadi; bo'lak 4000 belgidan oshsa gaplar bo'yicha bo'linadi. MP3 kadrlari ketma-ket ulanadi (ID3
 * sarlavhalari olib tashlanadi).
 */

export interface TtsSegment {
  speaker: string;
  text: string;
}

const SPEAKER_LINE = /^\s*\**\s*([A-Za-z][A-Za-z0-9 ._-]{0,19}?)\s*\**\s*:\s*(.+)$/;
const MAX_CHARS = 4000;
const FALLBACK_VOICES = ['coral', 'onyx', 'sage', 'ash', 'echo', 'nova', 'shimmer', 'verse', 'ballad', 'fable'];
export const DEFAULT_NARRATOR = 'NARRATOR';

/** Uzun matnni gaplar bo'yicha ≤ max belgili bo'laklarga bo'ladi. */
function chunk(text: string, max = MAX_CHARS): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let cur = '';
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    for (let s = sentence; s.length; ) {
      const piece = s.slice(0, max);
      s = s.slice(piece.length);
      if ((cur + ' ' + piece).trim().length > max && cur) {
        out.push(cur.trim());
        cur = piece;
      } else cur = `${cur} ${piece}`;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function parseTranscript(body: string): TtsSegment[] {
  const merged: TtsSegment[] = [];
  let speaker = DEFAULT_NARRATOR;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/^#+\s*/, '').trim();
    if (!line) continue;
    const m = SPEAKER_LINE.exec(line);
    let text = line;
    if (m && m[1].split(/\s+/).length <= 3) {
      speaker = m[1].trim().toUpperCase();
      text = m[2].trim();
    }
    const last = merged[merged.length - 1];
    if (last && last.speaker === speaker) last.text = `${last.text} ${text}`;
    else merged.push({ speaker, text });
  }
  return merged.flatMap((s) => chunk(s.text).map((text) => ({ speaker: s.speaker, text })));
}

/** ID3v2 sarlavhasini olib tashlaydi (MP3 kadrlari ulanganda o'rtada qolmasin). */
export function stripId3(buf: Buffer): Buffer {
  if (buf.length < 10 || buf.toString('latin1', 0, 3) !== 'ID3') return buf;
  const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
  const footer = buf[5] & 0x10 ? 10 : 0;
  return buf.subarray(Math.min(buf.length, 10 + size + footer));
}
export const concatMp3 = (parts: Buffer[]): Buffer => Buffer.concat(parts.map(stripId3));

/** So'zlovchi → ovoz: so'rovdagi, sozlamadagi, aks holda zaxira ro'yxatdan (ko'rinish tartibida). */
export function voiceMap(speakers: string[], fromSettings: Record<string, string>, fromRequest: Record<string, string> = {}): Record<string, string> {
  const up = (o: Record<string, string>) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k.trim().toUpperCase(), String(v).trim()]));
  const known = { ...up(fromSettings), ...up(fromRequest) };
  const used = new Set(Object.values(known));
  const pool = FALLBACK_VOICES.filter((v) => !used.has(v));
  const out: Record<string, string> = {};
  for (const s of speakers) out[s] = known[s] ?? (s === DEFAULT_NARRATOR ? 'alloy' : pool.shift() ?? 'alloy');
  return out;
}

export async function synthesize(o: { apiKey: string; model: string; voice: string; text: string; instructions?: string }): Promise<Buffer> {
  const body: Record<string, string> = { model: o.model, voice: o.voice, input: o.text, response_format: 'mp3' };
  // `instructions` faqat gpt-4o-* TTS modellarida (tts-1 / tts-1-hd rad etadi)
  if (o.instructions && o.model.startsWith('gpt-4o')) body.instructions = o.instructions;
  const res = await globalThis.fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { authorization: `Bearer ${o.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new HttpError(502, 'tts_failed', `OpenAI TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

const DEFAULT_INSTRUCTIONS = 'Speak naturally at a moderate, exam-recording pace with clear articulation, like a professionally recorded English listening test.';

export async function sectionTts(sectionId: string, opts: { voices?: Record<string, string>; instructions?: string } = {}): Promise<AdminTtsRes> {
  const apiKey = settings.str('ai.sttKey');
  if (!apiKey) throw new HttpError(503, 'ai_unavailable', "OpenAI kaliti yo'q (Sozlamalar → AI → «OpenAI API kaliti»)");
  const section = await prisma.testSection.findUnique({ where: { id: sectionId }, include: { passage: true } });
  if (!section) throw notFound("Bo'lim topilmadi");
  const body = section.passage?.body?.trim() ?? '';
  if (!body) throw badRequest("Bo'lim matni (transkript) bo'sh");
  const segments = parseTranscript(body);
  const speakers = [...new Set(segments.map((s) => s.speaker))];
  const voices = voiceMap(speakers, settingJson<Record<string, string>>('ai.ttsVoices') ?? {}, opts.voices);
  const warnings: string[] = [];
  if (speakers.length === 1 && speakers[0] === DEFAULT_NARRATOR && segments.length > 0 && !/^\s*NARRATOR\s*:/im.test(body)) warnings.push("Transkriptda so'zlovchi belgilari (A: / B: / NARRATOR:) yo'q — bitta ovoz bilan o'qildi");
  const model = settings.str('ai.ttsModel') || 'gpt-4o-mini-tts';
  const parts: Buffer[] = [];
  for (const s of segments) parts.push(await synthesize({ apiKey, model, voice: voices[s.speaker], text: s.text, instructions: opts.instructions ?? DEFAULT_INSTRUCTIONS }));
  const audio = concatMp3(parts);
  const mb = (audio.length / 1024 / 1024).toFixed(1);
  if (audio.length > AUDIO_MAX) throw new HttpError(413, 'audio_too_large', `Audio ${mb} MB — 8 MB dan katta. Transkriptni qisqartiring yoki bir necha bo'limga bo'ling`);
  if (audio.length > AUDIO_MAX * 0.75) warnings.push(`Audio ${mb} MB — 8 MB chegarasiga yaqin`);
  const media = await storeMedia('audio/mpeg', audio);
  await prisma.testSection.update({ where: { id: sectionId }, data: { audioMediaId: media.id, transcriptHidden: true } });
  return { mediaId: media.id, url: `/api/media/${media.id}`, bytes: audio.length, segments: segments.length, speakers, warnings };
}
