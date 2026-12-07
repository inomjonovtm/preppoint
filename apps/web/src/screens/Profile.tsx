import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_MILLIY_GRADES, addDaysStr, cefrLevel, cefrLevelLabel, meHasAnyPro, milliyGrade, tashkentToday, type ExamDateView, type GoalSummary, type Me, type ReferralRes, type UserSettings } from '@marra/shared';
import { api, authMode, logout } from '../api';
import { useSession } from '../session';
import { haptic, openLink, openTelegramLink } from '../telegram';
import { EXAM_SHORT, SecHead, fmtDayStr, useApiErrorHandler, useBack, weekdayShort } from '../components/ui';
import { ConfirmSheet, DateField, Sheet, TimeField, TimePicker } from '../components/controls';
import { Chevron, IcBell, IcChat, IcClock, IcCopy, IcDoc, IcLock, IcMonitor, IcPhone, IcPlus, IcShare, IcStar, IcStats } from '../components/icons';
import { useLoad, useMedia } from '../hooks';
import { Portal } from '../components/learn';
import { CenterCard } from '../components/center';
import { ExamSheet } from '../components/examSwitch';
import { useSupportUnread } from './Support';
import { ProSubscription } from './profile/Subscription';
import './profile.css';

const VERSION = '2.0';

/** Maqsad ko'rinishi: Milliy — fan va daraja, IELTS — band, CEFR — daraja, SAT — ball. */
function goalTarget(g: GoalSummary): string {
  if (g.examCode === 'milliy') return `${g.subjectTitle} · ${milliyGrade(g.target, DEFAULT_MILLIY_GRADES) ?? g.target}`;
  if (g.examCode === 'ielts') return g.target.toFixed(1);
  if (g.examCode === 'cefr') return cefrLevelLabel(cefrLevel(g.target));
  return String(g.target);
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
      <div className="small" style={{ fontWeight: 700 }}>Kuniga</div>
      <div className="seg-ctl" role="radiogroup" aria-label="Kuniga necha daqiqa">
        {([20, 40, 60, 90] as const).map((m) => <button key={m} role="radio" aria-checked={minutes === m} className={minutes === m ? 'on' : ''} onClick={() => (haptic('select'), setMinutes(m))}>{m} daq</button>)}
      </div>
      <div className="small" style={{ fontWeight: 700 }}>Kunlar</div>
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

/** «+998901234567» → «+998 90 *** 45 67». */
function maskPhone(p: string): string {
  const d = p.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('998')) return `+998 ${d.slice(3, 5)} *** ${d.slice(8, 10)} ${d.slice(10)}`;
  if (d.length > 6) return `+${d.slice(0, 3)} *** ${d.slice(-4)}`;
  return p;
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
  if (!d || !d.enabled || !d.link) return null;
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

const TAB_KEY = 'marra.profileTab';
const TABS = ['Maqsadlar', 'Sozlamalar', 'Yordam'];
const readTab = () => {
  try {
    const v = Number(sessionStorage.getItem(TAB_KEY));
    return v >= 0 && v <= 2 ? v : 0;
  } catch {
    return 0;
  }
};

export function Profile() {
  useBack(null);
  const { me, config, refresh, exam } = useSession();
  const wide = useMedia('(min-width: 1024px)');
  const { handle, toast, show } = useApiErrorHandler();
  const [examSheet, setExamSheet] = useState(false);
  const unread = useSupportUnread();
  const [edit, setEdit] = useState<GoalSummary | null>(null);
  const [promo, setPromo] = useState('');
  const [busyPromo, setBusyPromo] = useState(false);
  const [notif, setNotif] = useState<UserSettings['notifications']>(me.settings.notifications);
  useEffect(() => setNotif(me.settings.notifications), [me.settings.notifications]);
  const [tab, setTabState] = useState(readTab);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const setTab = (i: number) => {
    setTabState(i);
    haptic('select');
    try {
      sessionStorage.setItem(TAB_KEY, String(i));
    } catch {
      /* noop */
    }
  };
  const onTabKey = (e: RKeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (tab + d + 3) % 3;
    setTab(n);
    tabsRef.current[n]?.focus();
  };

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

  const name = me.fullName || me.firstName || 'Profil';
  const activeGoal = me.goals.find((g) => g.examCode === exam) ?? me.goals[0] ?? null;
  const proDate = me.isPro && me.proUntil ? fmtDayStr(me.proUntil.slice(0, 10)) : null;

  const header = (
    <div className="me-card">
      <div className="ava" aria-hidden>{name.trim().charAt(0).toUpperCase()}</div>
      <div style={{ minWidth: 0 }}>
        <b>{name}</b>
        <span>{me.phone ? maskPhone(me.phone) : "Telefon raqami ulanmagan"}</span>
      </div>
      <span className={`badge${meHasAnyPro(me) ? '' : ' free'}`}>{meHasAnyPro(me) ? 'Pro' : 'Tekin'}</span>
    </div>
  );

  const results = (
    <div className="group">
      <Link to="/stats" className="rowi" onClick={() => haptic('tap')}>
        <span className="ii acc" aria-hidden><IcStats /></span>
        <span>
          <span className="tt">Natijalarim</span>
          <span className="ss">Ballar, faollik va zaif mavzular</span>
        </span>
        <span className="val"><Chevron /></span>
      </Link>
    </div>
  );

  const goals = (
    <>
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
      <CenterCard />
      <ReferralCard />
    </>
  );

  const settings = (
    <>
      <ProSubscription />
      <div className="group">
        <SwitchRow icon={<IcBell />} title="Kunlik eslatma" sub="Botda, har kuni tanlagan soatingizda" on={notif.reminders} onToggle={() => toggle('reminders')} />
        {activeGoal && <ReminderRow key={activeGoal.id} goal={activeGoal} multi={me.goals.length > 1} onSaved={refresh} />}
        <SwitchRow icon={<IcStar />} title="Pro tugashi haqida" sub="Muddat tugashidan oldin" on={notif.premium} onToggle={() => toggle('premium')} />
      </div>
      <div className="group">
        <Link to="/pro" className="rowi">
          <span className="ii lime" aria-hidden><IcStar /></span>
          <span>
            <span className="tt">{meHasAnyPro(me) ? 'PrepPoint Pro' : 'PrepPoint Pro olish'}</span>
            <span className="ss">{proDate ? `${proDate}gacha · cheklar va boshqaruv` : "To'liq reja, cheksiz mock, izohlar"}</span>
          </span>
          <span className="val"><Chevron /></span>
        </Link>
        <form className="promo" onSubmit={(e) => (e.preventDefault(), promo.trim().length >= 3 && !busyPromo && void redeem())}>
          <label className="sr-only" htmlFor="promo">Promokod</label>
          <input id="promo" placeholder="Promokod" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} />
          <button type="submit" className="btn btn-ink btn-sm" disabled={promo.trim().length < 3 || busyPromo}>Kiritish</button>
        </form>
      </div>
      <div className="group">
        {me.phone ? (
          <div className="rowi">
            <span className="ii" aria-hidden><IcPhone /></span>
            <span className="tt">Telefon raqam</span>
            <span className="val">Ulangan</span>
          </div>
        ) : config.botUsername ? (
          <button type="button" className="rowi" onClick={() => openLink(`https://t.me/${config.botUsername}?start=phone`)}>
            <span className="ii" aria-hidden><IcPhone /></span>
            <span>
              <span className="tt">Telefon raqam</span>
              <span className="ss">Botda bitta tugma — eslatma va cheklar uchun</span>
            </span>
            <span className="val">Ulash<Chevron /></span>
          </button>
        ) : (
          <div className="rowi">
            <span className="ii" aria-hidden><IcPhone /></span>
            <span className="tt">Telefon raqam</span>
            <span className="val">Ulanmagan</span>
          </div>
        )}
        <Link to="/devices" className="rowi" onClick={() => haptic('tap')}>
          <span className="ii" aria-hidden><IcMonitor /></span>
          <span>
            <span className="tt">Qurilmalar</span>
            <span className="ss">Hisobingizga kirilgan joylar</span>
          </span>
          <span className="val"><Chevron /></span>
        </Link>
      </div>
    </>
  );

  const help = (
    <>
      <div className="group">
        <Link to="/support" className="rowi" aria-label={unread ? `Bog'lanish — ${unread} ta yangi javob` : undefined}>
          <span className="ii" aria-hidden><IcChat /></span>
          <span>
            <span className="tt">Bog'lanish</span>
            <span className="ss">{unread ? 'Murojaatingizga javob keldi' : "Savol, muammo yoki taklif — shu yerda yozing"}</span>
          </span>
          <span className="val">
            {unread > 0 && <em className="pf-badge">{unread > 9 ? '9+' : unread}</em>}
            <Chevron />
          </span>
        </Link>
        <Link to="/legal/offer" className="rowi">
          <span className="ii" aria-hidden><IcDoc /></span>
          <span className="tt">Ommaviy oferta</span>
          <span className="val"><Chevron /></span>
        </Link>
        <Link to="/legal/privacy" className="rowi">
          <span className="ii" aria-hidden><IcLock /></span>
          <span className="tt">Maxfiylik siyosati</span>
          <span className="val"><Chevron /></span>
        </Link>
        {authMode() === 'web' && (
          <button type="button" className="rowi" onClick={() => void logout()}>
            <span className="ii" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H10" /></svg></span>
            <span><span className="tt">Chiqish</span><span className="ss">Shu brauzerdagi sessiyani yopish</span></span>
          </button>
        )}
      </div>
      <p className="ver">PrepPoint · v{VERSION}</p>
    </>
  );

  return (
    <div className="screen st prof">
      <h1 className={wide ? 'page-t' : 'sr-only'}>Profil</h1>
      {wide ? (
        <div className="prof-grid no-rise">
          <div className="prof-col st">
            {header}
            {results}
            <SecHead title="Maqsadlar" />
            {goals}
          </div>
          <div className="prof-col st">
            <SecHead title="Sozlamalar" />
            {settings}
            <SecHead title="Yordam" />
            {help}
          </div>
        </div>
      ) : (
        <>
          {header}
          {results}
          <div className="seg" role="tablist" aria-label="Profil bo'limlari" onKeyDown={onTabKey}>
            <span className="knob" style={{ transform: `translateX(${tab * 100}%)` }} aria-hidden />
            {TABS.map((t, i) => (
              <button
                key={t}
                ref={(el) => (tabsRef.current[i] = el)}
                type="button"
                role="tab"
                id={`pt-${i}`}
                aria-selected={tab === i}
                aria-controls={`pp-${i}`}
                tabIndex={tab === i ? 0 : -1}
                onClick={() => setTab(i)}
              >
                {t}
                {i === 2 && unread > 0 && <span className="pf-dot" aria-label="yangi javob" />}
              </button>
            ))}
          </div>
          <div key={tab} className="pane" role="tabpanel" id={`pp-${tab}`} aria-labelledby={`pt-${tab}`}>
            {tab === 0 ? goals : tab === 1 ? settings : help}
          </div>
        </>
      )}
      {edit && <GoalEditor g={edit} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), refresh())} />}
      {toast}
    </div>
  );
}
