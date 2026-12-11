/** AI ustoz bo'limi va chati uchun umumiy kichik qismlar: belgilar, ustoz uslublari, matnni qisqa ko'rinishga keltirish. */
import type { TutorPersona } from '@marra/shared';

export const PERSONAS: [TutorPersona, string, string][] = [
  ['friend', "Do'stona", "Iliq va sabrli: sodda tushuntiradi, ko'p rag'batlantiradi."],
  ['strict', 'Talabchan', "Qisqa va aniq: xatoni to'g'ridan-to'g'ri aytadi."],
  ['coach', 'Murabbiy', 'Maqsad va reja bilan: keyingi qadamni aniq beradi.'],
];

/** Markdown/KaTeX belgilarisiz bir qatorli matn (oxirgi suhbat ko'rinishi uchun). */
export const plain = (t: string) =>
  t
    .replace(/\$\$?([^$]*)\$\$?/g, '$1')
    .replace(/[*_`#>]+/g, '')
    .replace(/^[ \t]*[-•][ \t]+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

export function MicIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
      <path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
    </svg>
  );
}

export function SendIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function KeysIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M7 10h1M11 10h1M15 10h1M8 14h8" />
    </svg>
  );
}
