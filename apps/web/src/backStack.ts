/**
 * Telegram «Orqaga» tugmasi uchun stek: faqat eng ustidagi handler ulanadi. Sahifa o'z handlerini qo'yadi,
 * ustiga oyna (Sheet) ochilsa — o'zinikini; oyna yopilganda sahifaniki qaytadi. Ilgari handlerlar ustma-ust
 * qo'shilardi: oyna ochiq turganda bitta bosishda ham oyna yopilar, ham sahifa orqaga ketardi.
 * `null` — tugma yashirin (masalan, Bosh sahifa). Sof modul: Telegram adapteri tashqaridan beriladi (test uchun).
 */
export interface BackAdapter {
  onClick(f: () => void): void;
  offClick(f: () => void): void;
  show(): void;
  hide(): void;
}

export type BackLayer = 'page' | 'overlay';
interface Entry {
  fn: (() => void) | null;
  layer: BackLayer;
}

export function createBackStack(adapter: () => BackAdapter | null) {
  const stack: Entry[] = [];
  let attached: (() => void) | null = null;
  const sync = () => {
    const a = adapter();
    if (!a) return;
    // oyna (overlay) qavati doim ustun: sahifa effekti qayta ishga tushib keyin qo'shilsa ham oyna yopiladi
    const overlays = stack.filter((e) => e.layer === 'overlay');
    const top = (overlays.length ? overlays[overlays.length - 1] : stack[stack.length - 1])?.fn ?? null;
    if (attached && attached !== top) {
      a.offClick(attached);
      attached = null;
    }
    if (top && attached !== top) {
      a.onClick(top);
      attached = top;
    }
    if (top) a.show();
    else a.hide();
  };
  return {
    /** Qo'shadi va olib tashlash funksiyasini qaytaradi (useEffect cleanup uchun). */
    push(fn: (() => void) | null, layer: BackLayer = 'page'): () => void {
      const e: Entry = { fn, layer };
      stack.push(e);
      sync();
      return () => {
        const i = stack.indexOf(e);
        if (i >= 0) stack.splice(i, 1);
        sync();
      };
    },
  };
}
