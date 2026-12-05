import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AiReviewView, AttemptRes, ResultQuestion, ResultView } from '@marra/shared';
import { api } from '../api';
import { ErrorBox, Rich, Spinner, useBack, usePaywall } from '../components/ui';
import { useLoad } from '../hooks';
import './result.css';

const LETTERS = 'abcdefghij';
const CRIT: Record<string, string> = { ta: 'Task Response', cc: 'Coherence', lr: 'Lexical', gra: 'Grammar', fluency: 'Fluency', lexical: 'Lexical', grammar: 'Grammar', pronunciationEstimate: 'Talaffuz (taxminiy)' };
const REASON: Record<string, string> = { free: "AI baholash Pro'da", off: "AI baholash vaqtincha o'chirilgan", no_key: 'AI baholash hali sozlanmagan', daily: 'Bugungi AI baholash limiti tugadi', budget: 'AI baholash vaqtincha mavjud emas' };

function show(v: unknown, q: ResultQuestion): string {
  if (v === null || v === undefined || v === '') return '—';
  const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
  const letter = (x: string) => (opts[LETTERS.indexOf(x)] !== undefined ? `${x.toUpperCase()}) ${opts[LETTERS.indexOf(x)]}` : x);
  if (Array.isArray(v)) return v.map((x) => letter(String(x))).join(', ');
  if (typeof v === 'object') return Object.entries(v as Record<string, string>).map(([k, x]) => `${k}→${x}`).join(', ');
  if (q.type === 'tfng' || q.type === 'ynng') return String(v).replace('_', ' ');
  return q.type === 'single' ? letter(String(v)) : String(v);
}

function Ai({ ai }: { ai: AiReviewView }) {
  const paywall = usePaywall();
  if (ai.status === 'queued') return <div className="card mut">AI baholamoqda… bir-ikki daqiqada tayyor bo'ladi, botda ham xabar keladi.</div>;
  if (ai.status === 'failed') return <div className="card mut">AI baholay olmadi. Javobingiz saqlangan — keyinroq qayta urinib ko'ramiz.</div>;
  if (ai.status === 'unavailable')
    return (
      <div className="lock">
        <b>{REASON[ai.reason ?? ''] ?? 'AI baholash mavjud emas'}</b>
        <p>O'zingiz tekshiring: topshiriq to'liq bajarilganmi, paragraflar mantiqan bog'langanmi, so'z boyligi va grammatika xilma-xilmi.</p>
        {ai.reason === 'free' && <button className="btn btn-lime" onClick={() => paywall('ai')}>Pro bilan baholatish</button>}
      </div>
    );
  return (
    <div className="stack8">
      <div className="ai-card">
        <div className="small" style={{ fontWeight: 700 }}>AI bahosi</div>
        <div className="ai-band">{ai.band?.toFixed(1)}</div>
        <div className="crit">
          {Object.entries(ai.criteria ?? {}).map(([k, v]) => (
            <div key={k}><b>{v.toFixed(1)}</b>{CRIT[k] ?? k}</div>
          ))}
        </div>
      </div>
      {ai.summary && <div className="card">{ai.summary}</div>}
      {ai.tips.length > 0 && <div className="card"><div className="h" style={{ marginBottom: 6 }}>Maslahatlar</div>{ai.tips.map((t, i) => <div key={i}>{i + 1}. {t}</div>)}</div>}
      {ai.errors.length > 0 && <div className="card small"><div className="h" style={{ marginBottom: 6 }}>Xatolar</div>{ai.errors.map((e, i) => <div key={i}><s style={{ color: 'var(--milliy)' }}>{e.quote}</s> → {e.fix}</div>)}</div>}
      {ai.transcript && <div className="card small mut"><b>Matn (ovozdan):</b> {ai.transcript}</div>}
    </div>
  );
}

export function Result() {
  useBack('/');
  const { attemptId } = useParams();
  const paywall = usePaywall();
  const s = useLoad(() => api<AttemptRes>(`/attempts/${attemptId}`), [attemptId]);
  const r = s.data && s.data.status === 'submitted' ? (s.data as ResultView) : null;
  const pending = r?.questions.some((q) => q.ai?.status === 'queued');
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(s.reload, 5000);
    return () => clearTimeout(t);
  }, [pending, s.reload, s.data]);
  const examCode = r?.examCode;
  useEffect(() => {
    if (!examCode) return;
    const root = document.documentElement;
    const prev = root.dataset.exam;
    root.dataset.exam = examCode;
    return () => {
      if (prev) root.dataset.exam = prev;
    };
  }, [examCode]);
  if (s.error) return <div className="screen no-tab"><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!r) return <Spinner />;
  const gap = r.target !== null && r.score.total !== null ? r.target - r.score.total : null;
  const auto = r.questions.filter((q) => q.correct !== null);
  return (
    <div className="screen no-tab">
      <Link to="/" className="back">Bosh sahifa</Link>
      <div className="result">
        <small>{r.title}</small>
        <div className="n">
          <b>{r.score.display}</b>
          {r.grade && <span style={{ fontWeight: 700 }}>Daraja {r.grade}</span>}
        </div>
        {r.score.estimated && <div className="small">Taxminiy: Writing/Speaking bahosi hali tayyor emas</div>}
        {gap !== null && gap > 0 && r.kind !== 'practice' && <div className="small" style={{ fontWeight: 700 }}>Maqsadgacha {r.examCode === 'ielts' ? gap.toFixed(1) : Math.round(gap * 10) / 10}</div>}
        {gap !== null && gap <= 0 && r.kind !== 'practice' && <div className="small" style={{ fontWeight: 700 }}>Maqsadga yetdingiz</div>}
      </div>
      {auto.length > 0 && (
        <div className="kv">
          <div><b>{r.correctCount} / {r.questionCount}</b><span>to'g'ri</span></div>
          <div><b>{r.questionCount ? Math.round((r.correctCount / r.questionCount) * 100) : 0}%</b><span>aniqlik</span></div>
        </div>
      )}
      {r.score.sections.length > 1 && (
        <div className="card stack8">
          {r.score.sections.map((x) => <div key={x.key} className="between"><span>{x.title}</span><b>{x.display}</b></div>)}
        </div>
      )}
      {r.topics.length > 0 && (
        <>
          <div className="h">Mavzular</div>
          <div className="card stack8">
            {[...r.topics].sort((a, b) => a.correct / a.total - b.correct / b.total).map((t) => (
              <div key={t.topicId} className="between small">
                <span className="grow">{t.title}</span>
                <span className="mini"><i style={{ width: `${(t.correct / t.total) * 100}%` }} /></span>
                <b style={{ width: 40, textAlign: 'right' }}>{t.correct}/{t.total}</b>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="h">Javoblar</div>
      {r.questions.map((q) => (
        <div key={q.id} className="stack8">
          <div className="rq">
            {q.correct !== null && <span className={`mark ${q.correct ? 'ok' : 'no'}`}>{q.correct ? '✓' : '✕'}</span>}
            <div className="grow stack8" style={{ gap: 4 }}>
              <div className="small mut" style={{ fontWeight: 700 }}>{q.n}-savol</div>
              <Rich text={q.prompt.length > 400 ? `${q.prompt.slice(0, 400)}…` : q.prompt} />
              {q.type !== 'writing' && q.type !== 'speaking' && <div className="small">Sizning javobingiz: <b>{show(q.given, q)}</b></div>}
              {'right' in q && q.correct === false && <div className="small">To'g'ri javob: <b>{show(q.right, q)}</b></div>}
              {q.explanation && <Rich className="small mut" text={q.explanation} />}
            </div>
          </div>
          {q.ai && <Ai ai={q.ai} />}
        </div>
      ))}
      {r.proLocked && auto.some((q) => q.correct === false) && (
        <div className="lock">
          <b>To'g'ri javob va izohlar — Pro'da</b>
          <button className="btn btn-lime" onClick={() => paywall('explanations')}>Pro bilan ochish</button>
        </div>
      )}
      <Link to="/" className="btn btn-primary">Bosh sahifaga</Link>
    </div>
  );
}
