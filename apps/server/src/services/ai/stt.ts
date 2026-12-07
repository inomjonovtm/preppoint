/**
 * Nutqni matnga o'girish (Speaking). Claude audio qabul qilmaydi — alohida provayder: OpenAI transcription API.
 * Kalit va model — admin sozlamalari (`ai.sttKey`, `ai.sttModel`).
 */

/** $ / daqiqa (taxminiy, xarajat chegarasi uchun). */
const STT_PER_MIN: Record<string, number> = { 'gpt-4o-mini-transcribe': 0.003, 'gpt-4o-transcribe': 0.006, 'whisper-1': 0.006 };
export const sttCost = (model: string, seconds: number) => ((STT_PER_MIN[model] ?? 0.006) * seconds) / 60;

/**
 * `language` — standart 'en' (Speaking ingliz tilida); `null` — OpenAI tilni o'zi aniqlaydi (Ustoz Nur ovozli rejimi:
 * o'zbekcha, ruscha yoki inglizcha). `prompt` — imlo/uslub uchun ishora (masalan, lotin yozuvi).
 */
export async function transcribe(apiKey: string, model: string, audio: Buffer, mime: string, language: string | null = 'en', prompt?: string): Promise<{ text: string }> {
  const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') || mime.includes('m4a') ? 'm4a' : mime.includes('mpeg') ? 'mp3' : 'webm';
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: mime }), `answer.${ext}`);
  form.append('model', model);
  if (language) form.append('language', language);
  if (prompt) form.append('prompt', prompt);
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { authorization: `Bearer ${apiKey}` }, body: form, signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`STT ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = (await res.json()) as { text?: string };
  return { text: String(j.text ?? '').trim() };
}
