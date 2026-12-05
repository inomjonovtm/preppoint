import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { richHtml } from '../../components/ui';
import { readStore, writeStore } from '../../hooks';
import { haptic } from '../../telegram';

/**
 * Reading matni: belgilash (sariq), localStorage'da urinish + bo'lim bo'yicha saqlanadi.
 * Belgi — matndagi belgilar o'rni [boshi, oxiri) (barcha matn tugunlari bo'yicha), shuning uchun
 * HTML qayta chizilganda ham o'sha joyga tushadi. Belgini bosish — olib tashlash.
 */
type Mark = [number, number];

function merge(list: Mark[]): Mark[] {
  const s = [...list].sort((a, b) => a[0] - b[0]);
  const out: Mark[] = [];
  for (const m of s) {
    const last = out[out.length - 1];
    if (last && m[0] <= last[1]) last[1] = Math.max(last[1], m[1]);
    else out.push([m[0], m[1]]);
  }
  return out;
}

function applyMarks(root: HTMLElement, marks: Mark[]) {
  if (!marks.length) return;
  const nodes: { n: Text; s: number }[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos = 0;
  for (let t = w.nextNode() as Text | null; t; t = w.nextNode() as Text | null) {
    nodes.push({ n: t, s: pos });
    pos += t.data.length;
  }
  for (const { n, s } of nodes) {
    // KaTeX'ning yashirin MathML qismi sanaladi, lekin o'ralmaydi
    if (n.parentElement?.closest('.katex-mathml')) continue;
    const e = s + n.data.length;
    const segs = marks
      .map((m, i) => [Math.max(m[0], s) - s, Math.min(m[1], e) - s, i] as const)
      .filter(([a, b]) => b > a);
    for (let k = segs.length - 1; k >= 0; k--) {
      const [a, b, idx] = segs[k];
      const mid = n.splitText(a);
      mid.splitText(b - a);
      const mk = document.createElement('mark');
      mk.className = 'hl';
      mk.dataset.i = String(idx);
      mid.parentNode!.insertBefore(mk, mid);
      mk.appendChild(mid);
    }
  }
}

const offsetOf = (root: Node, node: Node, off: number) => {
  const r = document.createRange();
  r.setStart(root, 0);
  r.setEnd(node, off);
  return r.toString().length;
};

export function HighlightText({ text, storageKey, onImage }: { text: string; storageKey: string; onImage: (src: string, alt: string) => void }) {
  const html = useMemo(() => richHtml(text), [text]);
  const ref = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>(() => readStore<Mark[]>(storageKey, []));
  const [tool, setTool] = useState<{ x: number; y: number; below: boolean; range: Mark } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = html;
    applyMarks(el, marks);
  }, [html, marks]);

  const save = (next: Mark[]) => {
    setMarks(next);
    writeStore(storageKey, next.length ? next : null);
  };

  const check = useCallback(() => {
    const el = ref.current;
    const sel = document.getSelection();
    if (!el || !sel || sel.isCollapsed || !sel.rangeCount) return setTool(null);
    const r = sel.getRangeAt(0);
    if (!el.contains(r.commonAncestorContainer)) return setTool(null);
    if (!r.toString().trim()) return setTool(null);
    const a = offsetOf(el, r.startContainer, r.startOffset);
    const b = offsetOf(el, r.endContainer, r.endOffset);
    if (b <= a) return setTool(null);
    const rect = r.getBoundingClientRect();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    // telefonda tizim menyusi tepada chiqadi — tugma pastda; kompyuterda — tepada
    const below = coarse || rect.top < 90;
    const x = Math.min(window.innerWidth - 70, Math.max(70, rect.left + rect.width / 2));
    setTool({ x, y: below ? Math.min(window.innerHeight - 120, rect.bottom + 10) : rect.top - 10, below, range: [a, b] });
  }, []);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const onSel = () => {
      clearTimeout(t);
      t = setTimeout(check, 120);
    };
    document.addEventListener('selectionchange', onSel);
    const pane = ref.current?.closest('.pl-pane');
    pane?.addEventListener('scroll', onSel, { passive: true });
    return () => {
      clearTimeout(t);
      document.removeEventListener('selectionchange', onSel);
      pane?.removeEventListener('scroll', onSel);
    };
  }, [check]);

  const add = () => {
    if (!tool) return;
    save(merge([...marks, tool.range]));
    document.getSelection()?.removeAllRanges();
    setTool(null);
    haptic('select');
  };

  const click = (e: React.MouseEvent) => {
    const tg = e.target as HTMLElement;
    if (tg.tagName === 'IMG') return onImage((tg as HTMLImageElement).src, (tg as HTMLImageElement).alt);
    const mk = tg.closest('mark.hl') as HTMLElement | null;
    const sel = document.getSelection();
    if (mk && (!sel || sel.isCollapsed)) {
      const i = Number(mk.dataset.i);
      save(marks.filter((_, k) => k !== i));
      haptic('tap');
    }
  };

  return (
    <>
      <div ref={ref} className="rich pl-ptext" onClick={click} />
      {tool &&
        createPortal(
          <button
            className={`hl-tool${tool.below ? ' below' : ''}`}
            style={{ left: tool.x, top: tool.y }}
            onPointerDown={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={add}
          >
            <span className="hl-sw" aria-hidden />
            Belgilash
          </button>,
          document.body,
        )}
      {marks.length > 0 && (
        <div className="pl-hlbar">
          <span className="small mut">{marks.length} ta belgi · olib tashlash uchun belgini bosing</span>
          <button className="pl-link" onClick={() => (save([]), haptic('tap'))}>Hammasini tozalash</button>
        </div>
      )}
    </>
  );
}
