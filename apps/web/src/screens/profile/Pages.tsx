/**
 * Profil ichki sahifalari: /profile/exams, /profile/reminders, /profile/center, /profile/invite, /profile/help,
 * /profile/payments. Bosh «Profil» faqat ro'yxat; har bo'lim o'z sahifasida (avvalgi tablar o'rniga).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_MILLIY_GRADES, addDaysStr, cefrLevel, cefrLevelLabel, milliyGrade, tashkentToday, type ExamDateView, type GoalSummary, type Me, type ReferralRes, type UserSettings } from '@marra/shared';
import { api, authMode, logout } from '../../api';
import { useSession } from '../../session';
import { haptic, openLink, openTelegramLink } from '../../telegram';
import { BackLink, EXAM_SHORT, fmtDayStr, useApiErrorHandler, useBack, weekdayShort } from '../../components/ui';
import { ConfirmSheet, DateField, Sheet, TimeField, TimePicker } from '../../components/controls';
import { Chevron, IcBell, IcClock, IcCopy, IcPlus, IcShare, IcStar } from '../../components/icons';
import { useLoad } from '../../hooks';
import { Portal } from '../../components/learn';
import { CenterCard } from '../../components/center';
import { ExamSheet } from '../../components/examSwitch';
import { useSupportUnread } from '../Support';
import { ProSubscription } from './Subscription';
import '../profile.css';

const VERSION = '2.0';

/** Maqsad ko'rinishi: Milliy — fan va daraja, IELTS — band, CEFR — daraja, SAT — ball. */
export function goalTarget(g: GoalSummary): string {
  if (g.examCode === 'milliy') return `${g.subjectTitle} · ${milliyGrade(g.target, DEFAULT_MILLIY_GRADES) ?? g.target}`;
  if (g.examCode === 'ielts') return g.target.toFixed(1);
  if (g.examCode === 'cefr') return cefrLevelLabel(cefrLevel(g.target));
  return String(g.target);
}

/** Ro'yxatdagi qisqa ko'rinish: «SAT 1400», «IELTS 6.5», «CEFR B2», «Matematika A». */
export function goalShort(g: GoalSummary): string {
  if (g.examCode === 'milliy') return `${g.subjectTitle} ${milliyGrade(g.target, DEFAULT_MILLIY_GRADES) ?? g.target}`;
  if (g.examCode === 'cefr') return `CEFR ${cefrLevel(g.target)}`;
  return `${EXAM_SHORT[g.examCode] ?? g.examCode.toUpperCase()} ${g.examCode === 'ielts' ? g.target.toFixed(1) : g.target}`;
}

/** Ichki sahifa qobig'i: «Orqaga» (tarix bo'lmasa — /profile), Telegram BackButton, sarlavha. */
function SubPage({ title, children }: { title: string; children: ReactNode }) {
  const back: string | number = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? -1 : '/profile';
  useBack(back);
  return (
    <div className="screen no-tab st pf pf-sub">
      <BackLink to={back} />
      <h1 className="page-t">{title}</h1>
      {children}
    </div>
  );
}

/** Ichki sahifalardagi oddiy qator: chapda nom, o'ngda qisqa qiymat va kulrang belgi. */
export function PfRow({ to, label, value, badge, aria }: { to: string; label: string; value?: ReactNode; badge?: ReactNode; aria?: string }) {
  return (
    <Link to={to} className="pf-row" aria-label={aria} onClick={() => haptic('tap')}>
      <span className="pf-l">{label}</span>
      <span className="pf-v">{value}</span>
      {badge}
      <Chevron />
    </Link>
  );
}

function GoalEditor({ g, onClose, onSaved }: { g: GoalSummary; onClose: () => void; onSaved: () => void }) {
  const { handle, toast } = useApiErrorHandler();
  const [examDate, setDate] = useState(g.examDate);
  const [minutes, setMinutes] = useState(g.minutesPerDay);
  const [days, setDays] = useState(g.studyDays);
  const [reminderAt, setReminder] = useState(g.reminderAt);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [dates, setDates] = useState<ExamDateView[]>([]);
  const today = tashkentToday();
  useEffect(() => {
    api<ExamDateView[]>(`/exam-dates?exam=${g.examCode}${g.subjectSlug ? `&subject=${g.subjectSlug}` : ''}`).then(setDates).catch(() => setDates([]));
  }, [g.examCode, g.subjectSlug]);
  const marks = useMemo(() => new Map(dates.map((x) => [x.date, x.note || 'Rasmiy sana'])), [dates]);
  const save = async () => {
    setBusy(true);
    try {
      await api(`/goals/${g.id}`, { method: 'PATCH', body: { examDate, minutesPerDay: minutes, studyDays: days, reminderAt } });
      haptic('success');
      onSaved();
    } catch (e) {
      handle(e);
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api(`/goals/${g.id}`, { method: 'DELETE' });
      onSaved();
    } catch (e) {
      handle(e);
      setBusy(false);
      setAsk(false);
    }
  };
  return (
    <Sheet onClose={onClose} label={g.subjectTitle}>
      <div className="title">{g.subjectTitle}</div>
      <DateField label="Imtihon sanasi" value={examDate} onChange={setDate} marks={marks} min={addDaysStr(today, 1)} max={addDaysStr(today, 400)} />
      <div className="small" style={{ fontWeight: 600 }}>Kuniga</div>
      <div className="seg-ctl" role="radiogroup" aria-label="Kuniga necha daqiqa">
        {([20, 40, 60, 90] as const).map((m) => <button key={m} role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => (haptic('select'), setMinutes(m))}>{m} daq</button>)}
      </div>
      <div className="small" style={{ fontWeight: 600 }}>Kunlar</div>
      <div className="chips">{[1, 2, 3, 4, 5, 6, 7].map((w) => <button key={w} aria-pressed={days.includes(w)} className={`chip${days.includes(w) ? ' on' : ''}`} style={{ background: days.includes(w) ? undefined : 'var(--neu)' }} onClick={() => (haptic('select'), setDays((d) => (d.includes(w) ? d.filter((x) => x !== w) : [...d, w].sort())))}>{weekdayShort(w)}</button>)}</div>
      <TimeField label="Eslatma soati" value={reminderAt} onChange={setReminder} />
      <button className="btn btn-primary btn-block" disabled={busy || !days.length} onClick={save}>Saqlash va rejani yangilash</button>
      <button className="btn btn-outline btn-block" disabled={busy} onClick={() => setAsk(true)}>Maqsadni o'chirish</button>
      {ask && (
        <ConfirmSheet title="Maqsad o'chirilsinmi?" text={`«${g.subjectTitle}» maqsadi va uning rejasi o'chiriladi. Buni qaytarib bo'lmaydi.`} confirm="O'chirish" danger busy={busy} onConfirm={remove} onClose={() => setAsk(false)} />
      )}
      {toast}
    </Sheet>
  );
}

/** /profile/exams — maqsad kartalari (Tahrirlash) va «Imtihon qo'shish». */
export function ProfileExams() {
  const { me, refresh } = useSession();
  const [edit, setEdit] = useState<GoalSummary | null>(null);
  const [examSheet, setExamSheet] = useState(false);
  return (
    <SubPage title="Imtihonlarim">
      {me.goals.map((g) => (
        <button key={g.id} type="button" className={`goal-c ${g.examCode}`} onClick={() => (haptic('tap'), setEdit(g))} aria-label={`${g.subjectTitle} maqsadini tahrirlash`}>
          <b>{EXAM_SHORT[g.examCode] ?? g.examCode.toUpperCase()} · {goalTarget(g)}</b>
          <small>{g.examCode === 'ielts' && g.variant ? `${g.variant === 'general' ? 'General' : 'Academic'} · ` : ''}{fmtDayStr(g.examDate)} · {g.daysLeft} kun · {g.minutesPerDay} daq/kun</small>
          <span className="edit">Tahrirlash</span>
        </button>
      ))}
      {/* «Imtihonlarim» oynasi: har imtihon holati (o'tish / qo'shish / Pro kerak) bir joyda */}
      <button type="button" className="add-goal" onClick={() => (haptic('tap'), setExamSheet(true))}>
        <IcPlus size={18} />Imtihon qo'shish
      </button>
      {examSheet && <ExamSheet onClose={() => setExamSheet(false)} />}
      {edit && <GoalEditor g={edit} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), refresh())} />}
    </SubPage>
  );
}

function SwitchRow({ icon, title, sub, on, onToggle }: { icon: ReactNode; title: string; sub: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="rowi" onClick={onToggle}>
      <span className="ii" aria-hidden>{icon}</span>
      <span>
        <span className="tt">{title}</span>
        <span className="ss">{sub}</span>
      </span>
      <span className={`sw${on ? ' on' : ''}`} aria-hidden />
    </button>
  );
}

/** Eslatma vaqti: tanlangan imtihon maqsadining reminderAt'i (soat tanlagich oynada). */
function ReminderRow({ goal, multi, onSaved }: { goal: GoalSummary; multi: boolean; onSaved: () => Promise<unknown> }) {
  const { handle, toast } = useApiErrorHandler();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(goal.reminderAt);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await api(`/goals/${goal.id}`, { method: 'PATCH', body: { reminderAt: draft } });
      haptic('success');
      await onSaved();
      setOpen(false);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="rowi" aria-label={`Eslatma vaqti: ${goal.reminderAt}`} onClick={() => (setDraft(goal.reminderAt), setOpen(true), haptic('select'))}>
        <span className="ii" aria-hidden><IcClock /></span>
        <span>
          <span className="tt">Eslatma vaqti</span>
          {multi && <span className="ss">{goal.examCode === 'milliy' ? goal.subjectTitle : EXAM_SHORT[goal.examCode]} maqsadi uchun</span>}
        </span>
        <span className="val"><span className="tnum">{goal.reminderAt}</span><Chevron /></span>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} label="Eslatma vaqti">
          <div className="title">Eslatma vaqti</div>
          <TimePicker value={draft} onChange={setDraft} />
          <button className="btn btn-ink btn-block" disabled={busy} onClick={save}>{draft} — saqlash</button>
        </Sheet>
      )}
      {toast}
    </>
  );
}

/** /profile/reminders — kunlik eslatma, eslatma soati, Pro tugashi haqida. */
export function ProfileReminders() {
  const { me, refresh, exam } = useSession();
  const { handle, toast } = useApiErrorHandler();
  const [notif, setNotif] = useState<UserSettings['notifications']>(me.settings.notifications);
  useEffect(() => setNotif(me.settings.notifications), [me.settings.notifications]);
  const activeGoal = me.goals.find((g) => g.examCode === exam) ?? me.goals[0] ?? null;
  const toggle = async (key: 'reminders' | 'premium') => {
    const next = { ...notif, [key]: !notif[key] };
    setNotif(next);
    haptic('select');
    try {
      await api<Me>('/me', { method: 'PATCH', body: { settings: { notifications: { [key]: next[key] } } } });
      await refresh();
    } catch (e) {
      setNotif(notif);
      handle(e);
    }
  };
  return (
    <SubPage title="Eslatma">
      <div className="group">
        <SwitchRow icon={<IcBell />} title="Kunlik eslatma" sub="Botda, har kuni tanlagan soatingizda" on={notif.reminders} onToggle={() => toggle('reminders')} />
        {activeGoal && <ReminderRow key={activeGoal.id} goal={activeGoal} multi={me.goals.length > 1} onSaved={refresh} />}
        <SwitchRow icon={<IcStar />} title="Pro tugashi haqida" sub="Muddat tugashidan oldin" on={notif.premium} onToggle={() => toggle('premium')} />
      </div>
      {toast}
    </SubPage>
  );
}

/** /profile/center — o'quv markazi kartasi. */
export function ProfileCenter() {
  return (
    <SubPage title="O'quv markazi">
      <CenterCard />
    </SubPage>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* pastdagi usul */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Do'stni taklif qilish: Telegram ulashish oynasi, havolani nusxalash, hisoblagichlar. */
function ReferralCard() {
  const r = useLoad(() => api<ReferralRes>('/referral'), []);
  const { show, toast } = useApiErrorHandler();
  const d = r.data;
  if (r.loading && !d) return null;
  if (!d || !d.enabled || !d.link) return <p className="pf-note">Taklif dasturi hozircha yopiq. Keyinroq qayta kiring.</p>;
  const days = d.rewardDays || 0;
  const text = `PrepPoint'da imtihonga birga tayyorlanaylik — shu havola orqali kirsangiz, ikkalamizga ${days} kun Pro sovg'a.`;
  const share = () => {
    haptic('tap');
    openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(d.link)}&text=${encodeURIComponent(text)}`);
  };
  const copy = async () => {
    const ok = await copyText(d.link);
    haptic(ok ? 'success' : 'error');
    show(ok ? 'Havola nusxalandi' : "Nusxalab bo'lmadi — havolani bosib turing");
  };
  return (
    <section className="ref" aria-labelledby="ref-t">
      <h2 id="ref-t" className="ref-t">Do'stni taklif qiling — ikkalangizga {days} kun Pro</h2>
      <p>Do'stingiz havolangiz orqali PrepPoint'ga qo'shilsa, sizga ham, unga ham {days} kun Pro beriladi.</p>
      <div className="ref-link">
        <span aria-label="Taklif havolasi">{d.link.replace(/^https?:\/\//, '')}</span>
        <button type="button" className="ref-copy" onClick={copy}><IcCopy size={16} />Nusxalash</button>
      </div>
      <button type="button" className="btn btn-ink btn-block" onClick={share}><IcShare size={18} />Telegramda ulashish</button>
      <div className="ref-kv">
        <div><b className="tnum">{d.invited}</b><span>do'st qo'shildi</span></div>
        <div><b className="tnum">{d.rewarded}</b><span>marta Pro olindi</span></div>
      </div>
      <Portal>{toast}</Portal>
    </section>
  );
}

/** /profile/invite — do'stni taklif qilish. */
export function ProfileInvite() {
  return (
    <SubPage title="Do'stni taklif qilish">
      <ReferralCard />
    </SubPage>
  );
}

/** /profile/payments — faol Pro'lar va to'lovlar tarixi (cheklar). */
export function ProfilePayments() {
  return (
    <SubPage title="Obuna va cheklar">
      <ProSubscription empty={<p className="pf-note">Hozircha to'lov yo'q. Pro olsangiz, cheklar shu yerda saqlanadi.</p>} />
    </SubPage>
  );
}

/** /profile/help — bog'lanish, telefon, obuna/cheklar, promokod, hujjatlar, chiqish. */
export function ProfileHelp() {
  const { me, config, refresh } = useSession();
  const unread = useSupportUnread();
  const { handle, toast, show } = useApiErrorHandler();
  const [promo, setPromo] = useState('');
  const [busyPromo, setBusyPromo] = useState(false);
  const redeem = async () => {
    setBusyPromo(true);
    try {
      const r = await api<{ reward: { days: number } }>('/promo', { body: { code: promo } });
      setPromo('');
      await refresh();
      haptic('success');
      show(`${r.reward.days} kun Pro qo'shildi`);
    } catch (e) {
      handle(e);
    } finally {
      setBusyPromo(false);
    }
  };
  return (
    <SubPage title="Yordam">
      <div className="pf-list">
        <PfRow
          to="/support"
          label="Bog'lanish"
          value={unread ? 'Javob keldi' : 'Savol yoki taklif'}
          badge={unread > 0 ? <em className="pf-badge">{unread > 9 ? '9+' : unread}</em> : undefined}
          aria={unread ? `Bog'lanish — ${unread} ta yangi javob` : undefined}
        />
        {me.phone ? (
          <div className="pf-row pf-static">
            <span className="pf-l">Telefon raqam</span>
            <span className="pf-v">Ulangan</span>
          </div>
        ) : config.botUsername ? (
          <button type="button" className="pf-row" onClick={() => openLink(`https://t.me/${config.botUsername}?start=phone`)}>
            <span className="pf-l">Telefon raqam</span>
            <span className="pf-v">Botda ulash</span>
            <Chevron />
          </button>
        ) : (
          <div className="pf-row pf-static">
            <span className="pf-l">Telefon raqam</span>
            <span className="pf-v">Ulanmagan</span>
          </div>
        )}
        <PfRow to="/profile/payments" label="Obuna va cheklar" />
      </div>
      <form className="pf-list promo pf-promo" onSubmit={(e) => (e.preventDefault(), promo.trim().length >= 3 && !busyPromo && void redeem())}>
        <label className="sr-only" htmlFor="promo">Promokod</label>
        <input id="promo" placeholder="Promokod" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} />
        <button type="submit" className="btn btn-ink btn-sm" disabled={promo.trim().length < 3 || busyPromo}>Kiritish</button>
      </form>
      <div className="pf-list">
        <PfRow to="/legal/offer" label="Ommaviy oferta" />
        <PfRow to="/legal/privacy" label="Maxfiylik siyosati" />
        {authMode() === 'web' && (
          <button type="button" className="pf-row" onClick={() => void logout()}>
            <span className="pf-l">Chiqish</span>
            <span className="pf-v">Shu brauzerda</span>
          </button>
        )}
      </div>
      <p className="ver">PrepPoint · v{VERSION}</p>
      {toast}
    </SubPage>
  );
}
