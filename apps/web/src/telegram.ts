/**
 * Telegram Mini App ko'prigi (telegram-web-app.js). Brauzerda (Telegram'siz) ham xatosiz ishlaydi:
 * hamma chaqiruvlar mavjudligini tekshiradi.
 */
import { createBackStack } from './backStack';

interface TgButton {
  show(): void;
  hide(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}
interface TgInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
interface TgWebApp {
  initData: string;
  initDataUnsafe: { start_param?: string; user?: { first_name?: string } };
  version: string;
  platform: string;
  ready(): void;
  expand(): void;
  close(): void;
  isVersionAtLeast(v: string): boolean;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  setBottomBarColor?(c: string): void;
  disableVerticalSwipes?(): void;
  enableClosingConfirmation?(): void;
  disableClosingConfirmation?(): void;
  openLink(url: string, opts?: { try_instant_view?: boolean }): void;
  openTelegramLink(url: string): void;
  openInvoice(url: string, cb: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void): void;
  BackButton: TgButton;
  HapticFeedback?: { impactOccurred(s: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void; notificationOccurred(t: 'error' | 'success' | 'warning'): void; selectionChanged(): void };
  safeAreaInset?: TgInsets;
  contentSafeAreaInset?: TgInsets;
  isFullscreen?: boolean;
  requestFullscreen?(): void;
  onEvent(ev: string, cb: () => void): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

/**
 * Telegram ichidami. telegram-web-app.js oddiy brauzerda ham `Telegram.WebApp` obyektini yaratadi (initData bo'sh,
 * platform 'unknown') — shunda null: BackButton, tebranish, Stars, to'liq ekran chaqirilmaydi, sahifadagi
 * o'rinbosarlar ishlatiladi.
 */
export const tg = (): TgWebApp | null => {
  const w = window.Telegram?.WebApp;
  if (!w) return null;
  return w.initData || (w.platform && w.platform !== 'unknown') ? w : null;
};
export const initData = (): string => tg()?.initData ?? '';
export const inTelegram = (): boolean => !!initData();
export const startParam = (): string | null => tg()?.initDataUnsafe.start_param ?? null;

const BG = '#F0F1F3';

/** Kompyuter va veb Telegram — bu yerda ilova to'liq ekranda ochiladi (telefonda emas). */
const DESKTOP = ['tdesktop', 'macos', 'weba', 'webk', 'web', 'unigram'];
export const isDesktopTelegram = (): boolean => DESKTOP.includes(tg()?.platform ?? '');

/** Kompyuterdagi Telegram to'liq ekranni qo'llaydimi (Bot API 8.0+). */
export const canFullscreen = (): boolean => {
  const w = tg();
  return !!w && isDesktopTelegram() && w.isVersionAtLeast('8.0') && typeof w.requestFullscreen === 'function';
};
export const isFullscreen = (): boolean => !!tg()?.isFullscreen;

/** To'liq ekranga o'tish (xato bo'lsa jim — Telegram `fullscreenFailed` hodisasini yuboradi). */
export function enterFullscreen(): void {
  try {
    tg()?.requestFullscreen?.();
  } catch {
    /* qo'llab-quvvatlanmaydi */
  }
}
export function exitFullscreen(): void {
  try {
    (tg() as unknown as { exitFullscreen?: () => void } | undefined)?.exitFullscreen?.();
  } catch {
    /* qo'llab-quvvatlanmaydi */
  }
}

/** To'liq ekran ishlamasa — sababini serverdagi ilova xatolari jurnaliga (bir marta). */
let fsReported = false;
function reportFullscreenFail(error: string, platform: string, version: string): void {
  if (fsReported) return;
  fsReported = true;
  void fetch('/api/client-error', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: `fullscreenFailed: ${error} (${platform} ${version})`, url: location.origin + location.pathname }) }).catch(() => undefined);
}

/** Ilova ochilganda bir marta: ranglar, to'liq balandlik/ekran, xavfsiz hududlar (CSS o'zgaruvchilari). */
export function setupTelegram(): void {
  const w = tg();
  if (!w) return;
  w.ready();
  w.expand();
  try {
    w.setHeaderColor?.(BG);
    w.setBackgroundColor?.(BG);
    w.setBottomBarColor?.(BG);
    if (w.isVersionAtLeast('7.7')) w.disableVerticalSwipes?.();
  } catch {
    /* eski Telegram versiyasi */
  }
  // Kompyuterda katta, to'liq ekran; telefonda — oddiy kengaytirilgan oyna.
  // Ba'zi Telegram Desktop versiyalari so'rovni faqat foydalanuvchi harakatidan keyin bajaradi — shuning uchun
  // ochilganda bir marta, so'ng birinchi bosish/tugmada yana bir marta (agar hali to'liq ekran bo'lmasa).
  // eski Telegram Desktop (Bot API < 8.0) to'liq ekranni bilmaydi — jurnalga, sababini bilish uchun
  if (isDesktopTelegram() && !w.isVersionAtLeast('8.0')) reportFullscreenFail('OLD_TELEGRAM_VERSION', w.platform, w.version);
  if (canFullscreen()) {
    enterFullscreen();
    const onFirst = () => {
      if (!w.isFullscreen) enterFullscreen();
      window.removeEventListener('pointerdown', onFirst, true);
      window.removeEventListener('keydown', onFirst, true);
    };
    window.addEventListener('pointerdown', onFirst, true);
    window.addEventListener('keydown', onFirst, true);
    w.onEvent('fullscreenFailed', ((e: { error?: string }) => {
      if (e?.error !== 'ALREADY_FULLSCREEN') reportFullscreenFail(e?.error ?? 'unknown', w.platform, w.version);
    }) as never);
  }
  const zero = { top: 0, bottom: 0, left: 0, right: 0 };
  const apply = () => {
    const s = w.safeAreaInset ?? zero;
    const c = w.contentSafeAreaInset ?? zero;
    const root = document.documentElement;
    // to'liq ekran rejimida Telegram tugmalari (Yopish, ···) kontent ustida turadi — ularning ostidan boshlanadi
    root.style.setProperty('--tg-top', `${(s.top || 0) + (c.top || 0)}px`);
    root.style.setProperty('--tg-bottom', `${(s.bottom || 0) + (c.bottom || 0)}px`);
    root.style.setProperty('--tg-left', `${(s.left || 0) + (c.left || 0)}px`);
    root.style.setProperty('--tg-right', `${(s.right || 0) + (c.right || 0)}px`);
    root.classList.toggle('tg-full', !!w.isFullscreen);
  };
  apply();
  w.onEvent('safeAreaChanged', apply);
  w.onEvent('contentSafeAreaChanged', apply);
  w.onEvent('fullscreenChanged', apply);
  w.onEvent('viewportChanged', apply);
}

/** Telegram «Orqaga» tugmasi; brauzerda — hech narsa (sahifadagi tugma ishlatiladi). */
// eng ustidagi handler ishlaydi: sahifa → ustidagi oyna (backStack.ts)
const backStack = createBackStack(() => {
  const w = tg();
  return w && w.isVersionAtLeast('6.1') ? w.BackButton : null;
});

/** Telegram «Orqaga»: handler (yoki null — yashirin) qo'yadi; qaytgan funksiya olib tashlaydi. */
export function backButton(onBack: (() => void) | null, layer: 'page' | 'overlay' = 'page'): () => void {
  return backStack.push(onBack, layer);
}

export function haptic(kind: 'tap' | 'success' | 'error' | 'select' = 'tap'): void {
  const h = tg()?.HapticFeedback;
  if (!h) return;
  try {
    if (kind === 'tap') h.impactOccurred('light');
    else if (kind === 'select') h.selectionChanged();
    else h.notificationOccurred(kind);
  } catch {
    /* noop */
  }
}

export function openLink(url: string): void {
  const w = tg();
  if (w) w.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

/** t.me havolasi (ulashish oynasi va h.k.) — Telegram ichida o'zi ochadi; brauzerda yangi oynada. */
export function openTelegramLink(url: string): void {
  const w = tg();
  if (w && w.isVersionAtLeast('6.1')) {
    try {
      w.openTelegramLink(url);
      return;
    } catch {
      /* eski versiya — pastda */
    }
  }
  window.open(url, '_blank', 'noopener');
}

export function openInvoice(url: string): Promise<'paid' | 'cancelled' | 'failed' | 'pending'> {
  const w = tg();
  if (!w || !w.isVersionAtLeast('6.1')) {
    window.open(url, '_blank', 'noopener');
    return Promise.resolve('pending');
  }
  return new Promise((resolve) => w.openInvoice(url, resolve));
}

/** Test yechilayotganda tasodifan yopib yuborishdan himoya. */
export function closingConfirmation(on: boolean): void {
  const w = tg();
  if (!w || !w.isVersionAtLeast('6.2')) return;
  if (on) w.enableClosingConfirmation?.();
  else w.disableClosingConfirmation?.();
}
