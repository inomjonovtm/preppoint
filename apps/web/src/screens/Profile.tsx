import type { CenterMeRes, ReferralRes } from '@marra/shared';
import { meHasAnyPro } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { EXAM_SHORT, fmtDayStr, useBack } from '../components/ui';
import { useLoad } from '../hooks';
import { useSupportUnread } from './Support';
import { PfRow, goalShort } from './profile/Pages';
import './profile.css';

/**
 * «Profil» (tab): faqat ism va ikki ro'yxat. Har bo'lim o'z sahifasida — /profile/exams, /profile/reminders,
 * /profile/center, /profile/invite, /profile/help (Pages.tsx); Natijalar, Qurilmalar va Pro — mavjud sahifalar.
 */
export function Profile() {
  useBack(null);
  const { me, exam } = useSession();
  const unread = useSupportUnread();
  // qiymatlar uchun ikki yengil so'rov; xato bo'lsa qiymat ko'rsatilmaydi
  const center = useLoad(() => api<CenterMeRes>('/center/me').catch(() => null), []);
  const ref = useLoad(() => api<ReferralRes>('/referral').catch(() => null), []);

  const name = me.fullName || me.firstName || 'Profil';
  const anyPro = meHasAnyPro(me);
  const exams = [...new Set(me.goals.map((g) => EXAM_SHORT[g.examCode] ?? g.examCode.toUpperCase()))];
  const sub = [anyPro ? 'Pro' : 'Tekin', exams.join(', ')].filter(Boolean).join(' · ');

  const activeGoal = me.goals.find((g) => g.examCode === exam) ?? me.goals[0] ?? null;
  const reminder = !me.settings.notifications.reminders ? "o'chiq" : activeGoal ? activeGoal.reminderAt : 'yoqilgan';

  const m = center.data?.membership;
  const centerVal = center.loading && !center.data ? '' : m && (m.status === 'pending' || m.status === 'approved') ? m.centerName : "Qo'shilish";

  const proVal = me.isPro && me.proUntil ? `${fmtDayStr(me.proUntil.slice(0, 10))}gacha` : anyPro ? 'Faol' : 'Olish';
  const r = ref.data;
  const showInvite = ref.loading || !!(r && r.enabled && r.link);

  return (
    <div className="screen st pf">
      <h1 className="page-t">Profil</h1>
      <div className="pf-id">
        <span className="ava pf-ava" aria-hidden>{name.trim().charAt(0).toUpperCase()}</span>
        <span className="pf-who">
          <b>{name}</b>
          <span>{sub}</span>
        </span>
      </div>
      <nav className="pf-list" aria-label="Profil bo'limlari">
        <PfRow to="/profile/exams" label="Imtihonlarim" value={me.goals.length ? me.goals.map(goalShort).join(' · ') : "Qo'shish"} />
        <PfRow to="/profile/reminders" label="Eslatma" value={<span className="tnum">{reminder}</span>} />
        <PfRow to="/stats" label="Natijalarim" />
        <PfRow to="/profile/center" label="O'quv markazi" value={centerVal} />
        <PfRow to="/devices" label="Qurilmalar" />
      </nav>
      <nav className="pf-list" aria-label="Pro va yordam">
        <PfRow to="/pro" label="Pro" value={proVal} />
        {showInvite && <PfRow to="/profile/invite" label="Do'stni taklif qilish" value={r?.rewardDays ? `+${r.rewardDays} kun Pro` : ''} />}
        <PfRow
          to="/profile/help"
          label="Yordam"
          badge={unread > 0 ? <em className="pf-badge">{unread > 9 ? '9+' : unread}</em> : undefined}
          aria={unread ? `Yordam — ${unread} ta yangi javob` : undefined}
        />
      </nav>
    </div>
  );
}
