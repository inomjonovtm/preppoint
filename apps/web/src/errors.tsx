import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { ClientErrorReq } from '@marra/shared';

/**
 * Ilovadagi JS xatolari serverga (POST /api/client-error, kirishsiz).
 * Bir sessiyada ko'pi bilan 5 ta, bir xil matnli xato bir marta.
 * Manzil faqat origin + yo'l: so'rov qatori va # (Telegram initData) yuborilmaydi.
 */

const MAX = 5;
const seen = new Set<string>();
let sent = 0;

export function reportClientError(message: string, stack?: string): void {
  const msg = String(message || "Noma'lum xato").slice(0, 500);
  // brauzer kengaytmalari va boshqa domen skriptlari — foydasiz
  if (msg === 'Script error.' || /ResizeObserver loop/i.test(msg)) return;
  if (sent >= MAX || seen.has(msg)) return;
  seen.add(msg);
  sent++;
  const body: ClientErrorReq = { message: msg, url: `${location.origin}${location.pathname}` };
  if (stack) body.stack = String(stack).slice(0, 4000);
  try {
    void fetch('/api/client-error', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => undefined);
  } catch {
    /* noop */
  }
}

export function installErrorReporting(): void {
  window.addEventListener('error', (e: ErrorEvent) => {
    const err = e.error as Error | undefined;
    reportClientError(err?.message || e.message, err?.stack);
  });
  window.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
    const r = e.reason as unknown;
    if (r instanceof Error) reportClientError(r.message, r.stack);
    else reportClientError(typeof r === 'string' ? r : 'Unhandled rejection');
  });
}

/** Ilova ildizida: chizishda xato bo'lsa — oq ekran o'rniga tushunarli sahifa. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    reportClientError(error?.message ?? String(error), `${error?.stack ?? ''}\n--- component stack ---${info.componentStack ?? ''}`);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="screen no-tab crash">
        <div className="crash-card">
          <span className="crash-mark" aria-hidden>!</span>
          <h1 className="title">Nimadir xato ketdi</h1>
          <p className="mut">Xatolik haqida xabar oldik. Sahifani qayta yuklang — odatda shu yordam beradi.</p>
          <button type="button" className="btn btn-primary btn-block" onClick={() => location.reload()}>
            Qayta yuklash
          </button>
          <button type="button" className="btn btn-outline btn-block" onClick={() => location.assign('/support')}>
            Bog'lanish — muammoni yozish
          </button>
        </div>
      </div>
    );
  }
}
