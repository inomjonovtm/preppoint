/**
 * Kunlik topshiriq bo'limlari: nom, rang klassi (`sx-*`, screens/path.css) va belgi. Rang imtihon accent'idan
 * mustaqil — bo'limni rang bilan tanish uchun.
 */
import type { Section } from '@marra/shared';

export const SECTION_LABEL: Record<Section, string> = {
  vocab: "Lug'at",
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
  test: 'Test',
  mock: 'Mock',
  review: 'Takrorlash',
  diag: 'Daraja testi',
};

const PATHS: Record<Section, string> = {
  vocab: 'M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zM8 7h6M8 11h8',
  listening: 'M4 14v-2a8 8 0 0 1 16 0v2M3 14h4v6H3zM17 14h4v6h-4z',
  reading: 'M3 5h7a3 3 0 0 1 2 1 3 3 0 0 1 2-1h7v14h-7a2 2 0 0 0-2 2 2 2 0 0 0-2-2H3z',
  writing: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  speaking: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  test: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
  mock: 'M5 21V4h11l-1.5 4L16 12H5',
  review: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
  diag: 'M4 18a9 9 0 1 1 16 0M12 14l4-5',
};

export function SectionIcon({ section, size = 22 }: { section: Section; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[section]} />
    </svg>
  );
}
