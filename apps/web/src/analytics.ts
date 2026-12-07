/**
 * Ochiq sahifalar analitikasi: Yandex Metrica (ID admin sozlamasidan — /api/config). ID yo'q bo'lsa hech narsa
 * yuklanmaydi. Telegram ilovasi ichida chaqirilmaydi. Webvisor (sessiya yozuvi) o'chiq.
 */
type Ym = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window {
    ym?: Ym;
  }
}

let started: number | null = null;

export function trackPublicPage(id: number | null | undefined, url: string): void {
  if (!id || typeof window === 'undefined') return;
  if (started !== id) {
    started = id;
    if (!window.ym) {
      const q: Ym = (...args: unknown[]) => {
        (q.a = q.a || []).push(args);
      };
      q.l = Date.now();
      window.ym = q;
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://mc.yandex.ru/metrika/tag.js';
      document.head.appendChild(s);
    }
    window.ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false, defer: true });
  }
  window.ym?.(id, 'hit', url, { title: document.title });
}
