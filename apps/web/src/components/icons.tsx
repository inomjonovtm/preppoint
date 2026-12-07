/** Chiziqli belgilar (navigatsiya va ro'yxat qatorlari uchun). Rang — currentColor. */
import type { ReactNode } from 'react';

function Svg({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {children}
    </svg>
  );
}

type P = { size?: number };

export const IcHome = ({ size }: P) => <Svg size={size}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Svg>;
export const IcPlan = ({ size }: P) => <Svg size={size}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></Svg>;
export const IcTests = ({ size }: P) => <Svg size={size}><path d="M5 4h11l3 3v13H5z" /><path d="M9 11h6M9 15h6" /></Svg>;
export const IcStats = ({ size }: P) => <Svg size={size}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Svg>;
export const IcUser = ({ size }: P) => <Svg size={size}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Svg>;
export const IcBell = ({ size }: P) => <Svg size={size}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" /></Svg>;
export const IcClock = ({ size }: P) => <Svg size={size}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
export const IcStar = ({ size }: P) => <Svg size={size}><path d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6L12 16.8 6.6 19.6l1-6L3.3 9.4l6-.9z" /></Svg>;
export const IcPhone = ({ size }: P) => <Svg size={size}><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></Svg>;
export const IcChat = ({ size }: P) => <Svg size={size}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Svg>;
export const IcDoc = ({ size }: P) => <Svg size={size}><path d="M14 3H6v18h12V7z" /><path d="M14 3v4h4" /></Svg>;
export const IcLock = ({ size }: P) => <Svg size={size}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>;
export const IcTicket = ({ size }: P) => <Svg size={size}><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" strokeDasharray="2 2" /></Svg>;
export const IcPencil = ({ size }: P) => <Svg size={size}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></Svg>;
export const IcTimer = ({ size }: P) => <Svg size={size}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></Svg>;
export const IcGauge = ({ size }: P) => <Svg size={size}><path d="M4 18a9 9 0 1 1 16 0" /><path d="M12 14l4-5" /></Svg>;
export const IcRepeat = ({ size }: P) => <Svg size={size}><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" /></Svg>;
export const IcPlus = ({ size }: P) => <Svg size={size}><path d="M12 5v14M5 12h14" /></Svg>;
export const IcFlame = ({ size }: P) => <Svg size={size}><path d="M12 21c-4 0-7-2.7-7-6.5 0-3.5 3-5.5 4-9 2 1.5 3 3.5 3 5.5 1-1 1.5-2 1.5-3 2.5 2 4.5 4.3 4.5 6.5 0 3.8-2.6 6.5-6 6.5z" /></Svg>;
export const IcCheckDoc = ({ size }: P) => <Svg size={size}><path d="M5 4h11l3 3v13H5z" /><path d="M9 13l2 2 4-4" /></Svg>;
export const IcTrophy = ({ size }: P) => <Svg size={size}><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6" /></Svg>;

export const IcCards = ({ size }: P) => <Svg size={size}><rect x="7" y="3" width="13" height="16" rx="2.5" /><path d="M4 7v12a2 2 0 0 0 2 2h9" /></Svg>;
export const IcShare = ({ size }: P) => <Svg size={size}><path d="M21 3L10 14" /><path d="M21 3l-7 18-4-7-7-4z" /></Svg>;
export const IcCopy = ({ size }: P) => <Svg size={size}><rect x="8" y="8" width="13" height="13" rx="2.5" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></Svg>;
export const IcMobile = ({ size }: P) => <Svg size={size}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18.5h2" /></Svg>;
export const IcMonitor = ({ size }: P) => <Svg size={size}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></Svg>;

export function Chevron() {
  return (
    <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M1 1l6 6-6 6" />
    </svg>
  );
}

/** Belgi doirasi: chiziladigan galochka (bajarilgan vazifa). */
export function CheckMark({ on }: { on: boolean }) {
  return (
    <span className={`chk${on ? ' on' : ''}`} aria-hidden>
      {on && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5 9-10" />
        </svg>
      )}
    </span>
  );
}
