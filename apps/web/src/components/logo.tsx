/**
 * PrepPoint logosi («Qalam», docs/DESIGN.md): grafit bilan to'ldirilgan javob doirachasi, ichida «P»,
 * uning nuqtasi — sariq qalam izi. `light` — grafit fon uchun (oq doiracha, grafit P).
 */
export function LogoMark({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" style={{ flex: 'none', display: 'block' }}>
      <circle cx="60" cy="60" r="60" fill={light ? '#fff' : '#1C1D21'} />
      <path d="M44 90V32h20a18 18 0 0 1 0 36H56" fill="none" stroke={light ? '#1C1D21' : '#fff'} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="64" cy="50" r="7" fill="#FFCB2E" />
    </svg>
  );
}

export function Logo({ size = 28, light = false, className = '' }: { size?: number; light?: boolean; className?: string }) {
  return (
    <span className={`pp-logo ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.3) }}>
      <LogoMark size={size} light={light} />
      <b style={{ fontFamily: 'var(--head)', fontWeight: 600, fontSize: Math.round(size * 0.62), letterSpacing: '-0.03em', lineHeight: 1 }}>PrepPoint</b>
    </span>
  );
}
