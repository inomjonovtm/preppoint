/**
 * Harakat: ballar sanab chiqadi, progress chiziqlari ochilganda to'ladi.
 * «Harakatni kamaytirish» yoqilgan qurilmada — darhol yakuniy holat.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';

export const reducedMotion = (): boolean => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** «1180», «6.5», «72» — sonni sanab chiqadi; son bo'lmasa (masalan «B+») — o'zgarishsiz. */
export function CountUp({ value, ms = 1100 }: { value: string; ms?: number }) {
  const num = /^\d+(\.\d+)?$/.test(value) ? Number(value) : null;
  const dec = num === null ? 0 : (value.split('.')[1] ?? '').length;
  const [shown, setShown] = useState(() => (num === null || reducedMotion() ? value : (num * 0.78).toFixed(dec)));
  const raf = useRef(0);
  useEffect(() => {
    if (num === null || reducedMotion()) {
      setShown(value);
      return;
    }
    const from = num * 0.78;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const k = 1 - Math.pow(1 - p, 3);
      setShown((from + (num - from) * k).toFixed(dec));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, num, dec, ms]);
  return <>{shown}</>;
}

/** Ochilganda 0 dan foizgacha to'ladigan chiziq ichi (<i>). */
export function Fill({ pct, delay = 0, style, className }: { pct: number; delay?: number; style?: CSSProperties; className?: string }) {
  const [w, setW] = useState(() => (reducedMotion() ? pct : 0));
  useEffect(() => {
    if (reducedMotion()) {
      setW(pct);
      return;
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setW(pct)));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  return <i className={`fill${className ? ` ${className}` : ''}`} style={{ ...style, width: `${Math.max(0, Math.min(100, w))}%`, transitionDelay: `${delay}s` }} />;
}
