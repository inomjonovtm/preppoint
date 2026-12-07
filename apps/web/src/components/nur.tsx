/** Ustoz Nur — AI ustozning SVG belgisi (AI ustoz ekrani, Bosh sahifa va landing). */
export function Nur({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 92 92" aria-hidden className="us-nur">
      <circle cx="46" cy="50" r="38" fill="var(--ielts-d)" />
      <rect x="18" y="26" width="56" height="44" rx="18" fill="#111" />
      <circle cx="36" cy="47" r="6" fill="var(--ielts)" />
      <circle cx="56" cy="47" r="6" fill="var(--ielts)" />
      <path d="M38 60q8 6 16 0" stroke="var(--ielts)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="42" y="12" width="8" height="16" rx="4" fill="#111" />
      <circle cx="46" cy="10" r="6" fill="var(--milliy)" />
    </svg>
  );
}
