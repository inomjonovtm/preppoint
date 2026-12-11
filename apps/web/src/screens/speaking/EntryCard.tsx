import { Link } from 'react-router-dom';
import { meHasExamPro } from '@marra/shared';
import { useSession } from '../../session';
import { haptic } from '../../telegram';
import { Chevron } from '../../components/icons';
import './speaking.css';

export const IcMic = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

/** «Testlar» ekrani uchun kirish kartasi: AI Speaking imtihoni (IELTS / CEFR). */
export function SpeakingEntryCard({ exam = 'ielts' }: { exam?: 'ielts' | 'cefr' }) {
  const { me } = useSession();
  return (
    <Link to={exam === 'cefr' ? '/speaking?exam=cefr' : '/speaking'} className="spk-entry" onClick={() => haptic('tap')}>
      <span className="spk-entry-ic" aria-hidden><IcMic /></span>
      <span className="tc-body">
        <span className="tc-t">AI Speaking imtihoni — IELTS / CEFR</span>
        <span className="tc-s">Ovozli imtihonchi, rasmiy vaqtlar va batafsil baho</span>
      </span>
      {meHasExamPro(me, exam) ? <span className="spk-entry-go" aria-hidden><Chevron /></span> : <span className="pill accent">Pro</span>}
    </Link>
  );
}
