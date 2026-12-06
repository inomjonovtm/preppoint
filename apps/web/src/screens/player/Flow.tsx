/**
 * Ketma-ket imtihon (format ≠ standard): bosqichlar chizig'i, tanaffus va keyingi bo'lim ekranlari.
 * SAT da 2-modul yo'nalishi (qiyin / oson) test davomida ko'rsatilmaydi — faqat natijada.
 */
import type { AttemptFlow, ExamCode, FlowStep } from '@marra/shared';

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

/** SAT: shu bo'limning nechanchi moduli (1 yoki 2); boshqalar — null. */
export function moduleNo(exam: ExamCode, flow: AttemptFlow, idx: number): number | null {
  if (exam !== 'sat') return null;
  const step = flow.steps[idx];
  if (!step?.scoreKey) return null;
  return flow.steps.slice(0, idx + 1).filter((s) => s.scoreKey === step.scoreKey).length;
}

/** «Modul 1» (SAT) yoki «Bo'lim 2 / 4». */
export function stepLabel(exam: ExamCode, flow: AttemptFlow, idx = flow.step): string {
  const m = moduleNo(exam, flow, idx);
  return m ? `Modul ${m}` : `Bo'lim ${Math.min(idx + 1, flow.stepCount)} / ${flow.stepCount}`;
}

/** SAT: «Reading and Writing · Modul 1»; boshqalar — bosqich nomi. */
export function stepTitle(exam: ExamCode, flow: AttemptFlow, idx = flow.step): string {
  const s = flow.steps[idx];
  if (!s) return '';
  const m = moduleNo(exam, flow, idx);
  return m && !/modul|module/i.test(s.title) ? `${s.title} · Modul ${m}` : s.title;
}

/** Bosqichlar chizig'i: yopilgan — qora, joriy — savollar bo'yicha to'ladi, keyingilari — kulrang. */
export function StepRail({ flow, progress, exam }: { flow: AttemptFlow; progress: number; exam: ExamCode }) {
  return (
    <div className="fl-rail" aria-label={`${stepLabel(exam, flow)}: ${stepTitle(exam, flow)}`}>
      {flow.steps.map((s) => (
        <span key={s.index} className={`fl-seg ${s.state}`} title={`${stepTitle(exam, flow, s.index)}${s.state === 'done' ? ' — yopilgan' : ''}`}>
          {s.state === 'current' && <i style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }} />}
        </span>
      ))}
    </div>
  );
}

/** Savollar oynasida: bosqichlar ro'yxati (oldingilari yopilgan). */
export function StepList({ flow, exam }: { flow: AttemptFlow; exam: ExamCode }) {
  return (
    <ol className="fl-list">
      {flow.steps.map((s) => (
        <li key={s.index} className={s.state}>
          <span className="fl-dot" aria-hidden>{s.state === 'done' ? <i className="lk" /> : s.index + 1}</span>
          <span className="grow">
            <b>{stepTitle(exam, flow, s.index)}</b>
            <span>{s.state === 'done' ? "Yopilgan — qaytib bo'lmaydi" : s.state === 'current' ? `Hozir · ${s.questionCount} savol` : `${s.minutes} daqiqa · ${s.questionCount} savol`}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const nextLine = (s: FlowStep | undefined) => (s ? `${s.minutes} daqiqa${s.questionCount ? `, ${s.questionCount} savol` : ''}` : '');

/** Tanaffus: katta taymer, «o'tkazib yuborish», 0 da o'zi davom etadi. */
export function BreakScreen({ flow, exam, leftMs, busy, onSkip, onExit }: { flow: AttemptFlow; exam: ExamCode; leftMs: number; busy: boolean; onSkip: () => void; onExit: () => void }) {
  const next = flow.steps[flow.step];
  const total = flow.steps[flow.step - 1]?.breakAfter ?? 10;
  const pct = total > 0 ? Math.min(100, Math.max(0, 100 - (leftMs / (total * 60_000)) * 100)) : 100;
  const done = leftMs <= 0;
  return (
    <div className="fl-screen fl-break">
      <div className="fl-top">
        <button className="pl-x" onClick={onExit} aria-label="Testdan chiqish"><span aria-hidden /></button>
        <span className="fl-kicker">Tanaffus</span>
      </div>
      <div className="fl-body">
        <div className="fl-card fl-ink">
          <span className="fl-k">Tanaffus · {total} daqiqa</span>
          <div className="fl-big tnum" role="timer" aria-live="off" aria-label={`Tanaffus tugashiga ${clock(leftMs)}`}>{clock(leftMs)}</div>
          <div className="fl-track" aria-hidden><i style={{ width: `${pct}%` }} /></div>
          <p>{done ? 'Tanaffus tugadi — keyingi bo\'lim ochilmoqda…' : "Dam oling, suv iching. Taymer tugaganda keyingi bo'lim o'zi boshlanadi."}</p>
        </div>
        {next && (
          <div className="fl-card">
            <span className="fl-k">Keyingi bo'lim · {stepLabel(exam, flow)}</span>
            <b className="fl-t">{stepTitle(exam, flow)}</b>
            <span className="mut">{nextLine(next)}</span>
          </div>
        )}
        <div className="fl-actions">
          <button className="btn btn-primary btn-block" disabled={busy || done || leftMs < 2000} onClick={onSkip}>{busy ? 'Ochilmoqda…' : "Tanaffusni o'tkazib yuborish"}</button>
          <span className="small mut">O'tkazib yuborsangiz, keyingi bo'lim taymeri darhol boshlanadi.</span>
        </div>
      </div>
    </div>
  );
}

/** Bosqichlar orasida: «Keyingi bo'lim: Math — 35 daqiqa, 22 savol» + «Boshlash» (taymer allaqachon yurmoqda). */
export function StepIntro({ flow, exam, leftMs, onStart, onExit }: { flow: AttemptFlow; exam: ExamCode; leftMs: number; onStart: () => void; onExit: () => void }) {
  const s = flow.steps[flow.step];
  const prev = flow.steps[flow.step - 1];
  return (
    <div className="fl-screen">
      <div className="fl-top">
        <button className="pl-x" onClick={onExit} aria-label="Testdan chiqish"><span aria-hidden /></button>
        <span className="fl-kicker">{stepLabel(exam, flow)}</span>
      </div>
      <div className="fl-body">
        {prev && (
          <div className="fl-done">
            <span className="okdot" aria-hidden />
            <span><b>{stepTitle(exam, flow, flow.step - 1)}</b> yakunlandi</span>
          </div>
        )}
        <div className="fl-card fl-accent">
          <span className="fl-k">Keyingi bo'lim</span>
          <b className="fl-title">{stepTitle(exam, flow)}</b>
          <span className="fl-sub">{nextLine(s)}</span>
          <div className="fl-meta">
            <div><b className="tnum">{clock(leftMs)}</b><span>vaqt ketmoqda</span></div>
            <div><b className="tnum">{flow.step + 1}<small> / {flow.stepCount}</small></b><span>bo'lim</span></div>
          </div>
        </div>
        <ul className="fl-rules">
          <li>Shu bo'lim ichida savollar orasida erkin o'ting va belgilang.</li>
          <li>Bo'limni yakunlagach yoki vaqt tugagach, unga qaytib bo'lmaydi.</li>
          {s?.skill === 'listening' && <li>Audio pauzasiz ijro etiladi — savollarni oldindan o'qib oling.</li>}
          {s?.skill === 'speaking' && <li>Har savoldan keyin signal chalinadi va yozish o'zi boshlanadi.</li>}
        </ul>
        <div className="fl-actions">
          <button className="btn btn-primary btn-block" onClick={onStart} autoFocus>Boshlash</button>
        </div>
      </div>
    </div>
  );
}
