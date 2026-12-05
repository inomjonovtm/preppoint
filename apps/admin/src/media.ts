import { api } from './api';

/**
 * Media yuklash: rasm brauzerda kichraytiriladi (uzun tomoni 1600 px, WebP/JPEG ~0.85; kichik chizmalar PNG qoladi),
 * server chegarasi — rasm 700 KB, audio 8 MB. POST /api/admin/media {mime, data: base64} → {id, kind, url}.
 */
export const IMAGE_MAX = 700 * 1024;
export const AUDIO_MAX = 8 * 1024 * 1024;
const LONG_SIDE = 1600;
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';
export const AUDIO_ACCEPT = 'audio/mpeg,audio/mp3,audio/ogg,audio/mp4,audio/x-m4a,audio/webm,.mp3,.m4a,.ogg,.webm';

export interface Uploaded {
  id: string;
  kind: string;
  url: string;
}

export function blobToBase64(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

async function decode(file: Blob): Promise<{ img: CanvasImageSource; w: number; h: number; done: () => void }> {
  if ('createImageBitmap' in window) {
    try {
      const b = await createImageBitmap(file);
      return { img: b, w: b.width, h: b.height, done: () => b.close() };
    } catch {
      /* pastdagi usul */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode().catch(() => {
    throw new Error("Rasmni o'qib bo'lmadi");
  });
  return { img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** Rasmni serverga mos holga keltiradi. Kichik va to'g'ri o'lchamdagi fayl o'zgarmaydi. */
export async function prepareImage(file: Blob): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Faqat rasm: PNG, JPEG, WebP yoki GIF');
  const known = IMAGE_ACCEPT.split(',').includes(file.type);
  const { img, w: w0, h: h0, done } = await decode(file);
  try {
    const fit = Math.min(1, LONG_SIDE / Math.max(w0, h0));
    if (known && fit === 1 && file.size <= IMAGE_MAX) return file;
    const lossless = file.type === 'image/png' || file.type === 'image/gif';
    let s = fit;
    for (let round = 0; round < 5; round++, s *= 0.75) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * s));
      c.height = Math.max(1, Math.round(h0 * s));
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('Brauzer rasmni qayta ishlay olmadi');
      ctx.imageSmoothingQuality = 'high';
      if (lossless) {
        // Chizma va skrinshotlar — avval PNG, sig'sa shu qoladi (chiziqlar tiniq).
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const png = await toBlob(c, 'image/png');
        if (png && png.size <= IMAGE_MAX) return png;
        ctx.clearRect(0, 0, c.width, c.height);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.85, 0.75, 0.65]) {
        const webp = await toBlob(c, 'image/webp', q);
        const out = webp && webp.type === 'image/webp' ? webp : await toBlob(c, 'image/jpeg', q);
        if (out && out.size <= IMAGE_MAX) return out;
      }
    }
    throw new Error("Rasmni 700 KB gacha kichraytirib bo'lmadi");
  } finally {
    done();
  }
}

export async function uploadImage(file: Blob): Promise<Uploaded> {
  const b = await prepareImage(file);
  return api<Uploaded>('/media', { body: { mime: b.type, data: await blobToBase64(b) } });
}

export async function uploadAudio(file: File): Promise<Uploaded> {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  const mime = file.type || ({ mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', webm: 'audio/webm' } as Record<string, string>)[ext] || '';
  if (!mime.startsWith('audio/')) throw new Error('Faqat audio: MP3, M4A, OGG yoki WebM');
  if (file.size > AUDIO_MAX) throw new Error(`Audio 8 MB dan oshmasin (bu fayl ${(file.size / 1024 / 1024).toFixed(1)} MB)`);
  return api<Uploaded>('/media', { body: { mime, data: await blobToBase64(file) } });
}

/** Clipboard'dagi rasm fayllari (Ctrl+V skrinshot). */
export const clipboardImages = (dt: DataTransfer | null): File[] =>
  Array.from(dt?.items ?? [])
    .filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
    .map((i) => i.getAsFile())
    .filter((f): f is File => !!f);

export const mediaUrl = (id: string) => `/api/media/${id}`;
export const imageMd = (id: string, alt = '') => `![${alt}](media:${id})`;
