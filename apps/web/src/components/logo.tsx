/** PrepPoint logosi: «P» va nuqta (docs/brand). `light` — qora fon uchun (oq kvadrat, qora P, ko'k nuqta). */
export function LogoMark({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" style={{ flex: 'none', display: 'block' }}>
      <rect width="120" height="120" rx="30" fill={light ? '#fff' : '#141a3c'} />
      <path d="M38 92V28h26a20 20 0 0 1 0 40H52" fill="none" stroke={light ? '#141a3c' : '#fff'} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="66" cy="48" r="7.5" fill={light ? '#2B4BFF' : '#C8F03C'} />
    </svg>
  );
}

export function Logo({ size = 28, light = false, className = '' }: { size?: number; light?: boolean; className?: string }) {
  return (
    <span className={`pp-logo ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.32) }}>
      <LogoMark size={size} light={light} />
      <b style={{ fontFamily: 'var(--head)', fontWeight: 800, fontSize: Math.round(size * 0.78), letterSpacing: '-0.03em', lineHeight: 1 }}>PrepPoint</b>
    </span>
  );
}
