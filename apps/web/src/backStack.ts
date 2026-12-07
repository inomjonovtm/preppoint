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

interface Entry {
  fn: (() => void) | null;
}

export function createBackStack(adapter: () => BackAdapter | null) {
  const stack: Entry[] = [];
  let attached: (() => void) | null = null;
  const sync = () => {
    const a = adapter();
    if (!a) return;
    const top = stack[stack.length - 1]?.fn ?? null;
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
    push(fn: (() => void) | null): () => void {
      const e: Entry = { fn };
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
