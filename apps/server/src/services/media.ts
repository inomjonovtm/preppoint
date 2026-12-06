import { createHash } from 'node:crypto';
import { prisma } from '../db';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { saveAnswers } from './attempts';

/** Rasm va audio: turi baytlar bo'yicha tekshiriladi (nom va e'lon qilingan turga ishonilmaydi). Davra zakovat/media.ts dan. */
export const IMAGE_MAX = 700 * 1024;
export const AUDIO_MAX = 8 * 1024 * 1024;

const MIMES: Record<string, { kind: 'image' | 'audio'; mime: string; ok: (b: Buffer) => boolean }> = {
  'image/png': { kind: 'image', mime: 'image/png', ok: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/jpeg': { kind: 'image', mime: 'image/jpeg', ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/webp': { kind: 'image', mime: 'image/webp', ok: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
  'image/gif': { kind: 'image', mime: 'image/gif', ok: (b) => /^GIF8[79]a$/.test(b.toString('latin1', 0, 6)) },
  'audio/mpeg': { kind: 'audio', mime: 'audio/mpeg', ok: (b) => b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0) },
  'audio/ogg': { kind: 'audio', mime: 'audio/ogg', ok: (b) => b.toString('latin1', 0, 4) === 'OggS' },
  'audio/mp4': { kind: 'audio', mime: 'audio/mp4', ok: (b) => b.toString('latin1', 4, 8) === 'ftyp' },
  'audio/webm': { kind: 'audio', mime: 'audio/webm', ok: (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
};
MIMES['audio/mp3'] = MIMES['audio/mpeg'];
MIMES['audio/x-m4a'] = MIMES['audio/m4a'] = MIMES['audio/mp4'];

export function checkMedia(mime: string, bytes: Buffer, maxAudio = AUDIO_MAX): { kind: 'image' | 'audio'; mime: string } {
  const t = MIMES[mime.toLowerCase().split(';')[0].trim()];
  if (!t) throw badRequest('Faqat PNG, JPEG, WebP, GIF rasm yoki MP3, OGG, M4A, WebM audio');
  if (bytes.length < 16 || !t.ok(bytes)) throw badRequest('Fayl mazmuni turiga mos emas');
  const max = t.kind === 'image' ? IMAGE_MAX : maxAudio;
  if (bytes.length > max) throw badRequest(t.kind === 'image' ? 'Rasm 700 KB dan oshmasin' : `Audio ${Math.round(max / 1024 / 1024)} MB dan oshmasin`);
  return t;
}

export function decodeBase64(data: string): Buffer {
  const raw = data.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) throw badRequest("base64 noto'g'ri");
  return Buffer.from(raw, 'base64');
}

/** Bir xil fayl qayta saqlanmaydi (sha256). */
export async function storeMedia(mime: string, bytes: Buffer, ownerId: string | null = null, maxAudio = AUDIO_MAX) {
  const t = checkMedia(mime, bytes, maxAudio);
  const sha256 = createHash('sha256').update(bytes).update(ownerId ?? '').digest('hex');
  const found = await prisma.media.findUnique({ where: { sha256 } });
  if (found) return found;
  return prisma.media.create({ data: { kind: t.kind, mime: t.mime, bytes: new Uint8Array(bytes), sha256, ownerId } });
}

export async function saveSpeaking(userId: string, attemptId: string, questionId: string, b: { mime: string; data: string; seconds: number }): Promise<{ mediaId: string }> {
  const a = await prisma.attempt.findFirst({ where: { id: attemptId, userId }, select: { id: true, testId: true, status: true } });
  if (!a) throw notFound('Urinish topilmadi');
  // yakunlangan urinishga audio saqlanmaydi: aks holda javobga bog'lanmagan (yetim) 3 MB lik yozuvlar bazani to'ldirardi
  if (a.status !== 'in_progress') throw new HttpError(409, 'finished', 'Test yakunlangan', { attemptId: a.id });
  const q = await prisma.question.findFirst({ where: { id: questionId, type: 'speaking', section: { testId: a.testId } }, select: { id: true } });
  if (!q) throw notFound('Savol topilmadi');
  const m = await storeMedia(b.mime, decodeBase64(b.data), userId, 3 * 1024 * 1024);
  if (m.kind !== 'audio') throw badRequest('Audio kerak');
  await saveAnswers(attemptId, userId, { [questionId]: { mediaId: m.id, seconds: b.seconds } });
  return { mediaId: m.id };
}
