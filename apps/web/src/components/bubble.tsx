import type { CSSProperties, ReactNode } from 'react';

/**
 * Javoblar varag'i doirachasi («Qalam», docs/DESIGN.md). `on` — grafit bilan to'lgan; `fill` bilan — to'lish qalam
 * chizig'i bilan chiziladi (ekrandagi yagona o'z-o'zidan animatsiya). Uslub — styles.css `.bub`.
 */
export function Scrib() {
  return (
    <svg className="scrib" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4.5 9.5 12 3.5M3.5 14 17.5 3.8M4.2 18.2 20.5 6.5M6.5 21 21 10.5M10.5 21.5 20.5 14.5" />
    </svg>
  );
}

export function Bubble({ children, on = false, fill = false, tone, size, className = '' }: { children?: ReactNode; on?: boolean; fill?: boolean; tone?: 'ok' | 'bad'; size?: number; className?: string }) {
  const cls = `bub${on && !fill ? ' on' : ''}${tone ? ` ${tone}` : ''}${className ? ` ${className}` : ''}`;
  return (
    <span className={cls} style={size ? ({ '--s': `${size}px` } as CSSProperties) : undefined} aria-hidden="true">
      {fill && on && !tone ? <Scrib /> : children}
    </span>
  );
}
