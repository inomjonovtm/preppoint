import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEFAULT_MILLIY_GRADES, addDaysStr, milliyGrade, tashkentToday, type ExamDateView, type GoalSummary, type Me } from '@marra/shared';
import { api } from '../api';
import { useSession } from '../session';
import { haptic, openLink } from '../telegram';
import { EXAM_SHORT, TabBar, fmtDayStr, useApiErrorHandler, useBack, weekdayShort } from '../components/ui';
import { ConfirmSheet, DateField, Sheet, TimeField } from '../components/controls';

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

export function Profile() {
  useBack(null);
  const nav = useNavigate();
  const { me, config, refresh } = useSession();
  const { handle, toast, show } = useApiErrorHandler();
  const [edit, setEdit] = useState<GoalSummary | null>(null);
  const [promo, setPromo] = useState('');
  const toggle = async (key: 'reminders' | 'premium') => {
    try {
      await api<Me>('/me', { method: 'PATCH', body: { settings: { notifications: { [key]: !me.settings.notifications[key] } } } });
      await refresh();
      haptic('select');
    } catch (e) {
      handle(e);
    }
  };
  const redeem = async () => {
    try {
      const r = await api<{ reward: { days: number } }>('/promo', { body: { code: promo } });
      setPromo('');
      await refresh();
      show(`${r.reward.days} kun Pro qo'shildi`);
    } catch (e) {
      handle(e);
    }
  };
  const name = me.fullName || me.firstName || 'Profil';
  const bg = (e: string) => (e === 'sat' ? 'var(--sat)' : e === 'ielts' ? 'var(--ielts)' : 'var(--milliy)');
  return (
    <div className="screen">
      <div className="title">{name}</div>
      <div className="small mut" style={{ marginTop: -8 }}>
        {me.phone ?? "Telefon raqami yo'q"} · {me.isPro && me.proUntil ? `Pro ${fmtDayStr(me.proUntil.slice(0, 10))} gacha` : 'Tekin reja'}
      </div>
      {!me.phone && config.botUsername && (
        <button className="row-card" onClick={() => openLink(`https://t.me/${config.botUsername}?start=phone`)}>
          <span><b>Raqamni yuborish</b><span className="sub">Botda bitta tugma — eslatma va cheklar uchun</span></span>
          <span className="go">→</span>
        </button>
      )}
      <div className="h">Maqsadlarim</div>
      {me.goals.map((g) => (
        <button key={g.id} className="row-card" style={{ background: bg(g.examCode), color: g.examCode === 'sat' ? '#fff' : '#111' }} onClick={() => setEdit(g)}>
          <span>
            <b>{EXAM_SHORT[g.examCode]} · {g.examCode === 'milliy' ? `${g.subjectTitle} · ${milliyGrade(g.target, DEFAULT_MILLIY_GRADES) ?? g.target}` : g.examCode === 'ielts' ? g.target.toFixed(1) : g.target}</b>
            <span style={{ fontSize: 13 }}>{fmtDayStr(g.examDate)} · {g.daysLeft} kun · {g.minutesPerDay} daq/kun</span>
          </span>
          <span>Tahrirlash</span>
        </button>
      ))}
      <Link to="/onboarding" className="btn btn-outline">Maqsad qo'shish</Link>
      <div className="h">Pro</div>
      <button className="row-card" onClick={() => nav('/pro')}>
        <span><b>{me.isPro ? 'Marra Pro faol' : 'Marra Pro olish'}</b><span className="sub">{me.isPro && me.proUntil ? `${fmtDayStr(me.proUntil.slice(0, 10))} gacha · cheklar va boshqaruv` : "To'liq reja, cheksiz mock, izohlar, AI baholash"}</span></span>
        <span className="go">→</span>
      </button>
      <div className="row">
        <input className="input" placeholder="Promokod" value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} style={{ fontSize: 15 }} />
        <button className="btn btn-ink" disabled={promo.trim().length < 3} onClick={redeem}>Kiritish</button>
      </div>
      <div className="h">Eslatmalar</div>
      <button className="row-card" onClick={() => toggle('reminders')}>
        <span><b>Kunlik reja</b><span className="sub">Botda har kuni tanlagan soatingizda</span></span>
        <span className={`pill${me.settings.notifications.reminders ? ' ink' : ''}`}>{me.settings.notifications.reminders ? 'Yoqilgan' : "O'chirilgan"}</span>
      </button>
      <button className="row-card" onClick={() => toggle('premium')}>
        <span><b>Pro tugashi haqida</b><span className="sub">Muddat tugashidan oldin</span></span>
        <span className={`pill${me.settings.notifications.premium ? ' ink' : ''}`}>{me.settings.notifications.premium ? 'Yoqilgan' : "O'chirilgan"}</span>
      </button>
      <div className="h">Yordam</div>
      {config.supportUsername && (
        <button className="row-card" onClick={() => openLink(`https://t.me/${config.supportUsername}`)}>
          <span><b>Savol yoki taklif</b><span className="sub">@{config.supportUsername}</span></span>
          <span className="go">→</span>
        </button>
      )}
      <Link to="/legal/offer" className="row-card" style={{ textDecoration: 'none' }}><b>Ommaviy oferta</b><span className="go">→</span></Link>
      <Link to="/legal/privacy" className="row-card" style={{ textDecoration: 'none' }}><b>Maxfiylik siyosati</b><span className="go">→</span></Link>
      {edit && <GoalEditor g={edit} onClose={() => setEdit(null)} onSaved={() => (setEdit(null), refresh())} />}
      {toast}
      <TabBar />
    </div>
  );
}
