/**
 * «Darajangiz» (mockup 3): mavzular bo'yicha o'zlashtirish va 14 kunlik o'zgarish, joriy hafta kalendari va
 * AI rejada nima o'zgartirgani.
 */
import { useParams } from 'react-router-dom';
import { isoWeekday, tashkentToday, type ProgressRes } from '@marra/shared';
import { api } from '../api';
import { useLoad } from '../hooks';
import { BackLink, ErrorBox, Spinner, fmtDayStr, useBack, weekdayShort } from '../components/ui';
import './coach.css';

const WEEK_LABEL: Record<ProgressRes['week'][number]['state'], string> = { done: 'bajarildi', partial: 'qisman', missed: "o'tkazildi", todo: 'reja', mock: 'mock', rest: 'dam' };
const WEEK_MARK: Record<ProgressRes['week'][number]['state'], string> = { done: '✓', partial: '•', missed: '–', todo: '', mock: 'M', rest: '' };
const CHANGE: Record<'less' | 'more', (topic: string, pct: number) => string> = {
  less: (t, p) => `${t} ulushi kamaytirildi — hozir ${p}%.`,
  more: (t, p) => `${t}ga ko'proq mashq qo'shildi — hozir ${p}%.`,
};

const level = (pct: number) => (pct >= 70 ? 'hi' : pct >= 50 ? 'mid' : 'lo');
const trend = (v: number | null) => (v === null ? '' : v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');

export function Progress() {
  useBack('/');
  const { goalId = '' } = useParams();
  const s = useLoad(() => api<ProgressRes>(`/goals/${encodeURIComponent(goalId)}/progress`), [goalId]);
  const today = tashkentToday();
  return (
    <div className="screen st dz">
      <div className="page-h">
        <BackLink to="/" />
        <h1 className="page-t">Darajangiz</h1>
      </div>
      {s.error && <ErrorBox error={s.error} retry={s.reload} />}
      {!s.data && !s.error && <Spinner />}
      {s.data && (
        <div className="dz-grid">
          <section className="dz-card" aria-labelledby="dz-topics">
            <div className="between">
              <h2 id="dz-topics" className="h">Mavzular bo'yicha</h2>
              <span className="mut small">oxirgi 14 kun</span>
            </div>
            <ul className="dz-topics">
              {s.data.topics.map((t) => (
                <li key={t.topicId}>
                  <div className="dz-row">
                    <span>{t.title}</span>
                    {t.pct === null ? (
                      <span className="mut small">Baho yo'q</span>
                    ) : (
                      <b className="tnum">
                        {t.pct}% <span className="mut">{trend(t.trend14)}</span>
                      </b>
                    )}
                  </div>
                  <div className="dz-bar" aria-hidden>
                    {t.pct !== null && <i className={level(t.pct)} style={{ width: `${t.pct}%` }} />}
                  </div>
                </li>
              ))}
            </ul>
            <span className="mut small">Ko'k — 70% dan yuqori, qora — 50–70%, qizil — 50% dan past. «Baho yo'q» — Writing / Speaking AI bahosi kutilmoqda.</span>
          </section>

          <section className="dz-card" aria-labelledby="dz-week">
            <h2 id="dz-week" className="h">Bu hafta</h2>
            <ol className="dz-week">
              {s.data.week.map((d) => (
                <li key={d.date} className={`${d.state}${d.date === today ? ' now' : ''}`} aria-label={`${fmtDayStr(d.date)}: ${WEEK_LABEL[d.state]}`}>
                  <span className="mut">{weekdayShort(isoWeekday(d.date))}</span>
                  <b aria-hidden>{WEEK_MARK[d.state]}</b>
                </li>
              ))}
            </ol>
          </section>

          <section className="dz-card" aria-labelledby="dz-changes">
            <h2 id="dz-changes" className="h">Reja qanday o'zgardi</h2>
            {s.data.changes.length === 0 ? (
              <p className="mut small">Hali o'zgarish yo'q — reja har kecha natijalaringizga qarab yangilanadi.</p>
            ) : (
              <ul className="dz-changes">
                {s.data.changes.map((c, i) => (
                  <li key={`${c.date}-${i}`}>
                    <span className="mut small">{weekdayShort(isoWeekday(c.date))}</span>
                    <span>{CHANGE[c.code](c.topic, c.pct)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
