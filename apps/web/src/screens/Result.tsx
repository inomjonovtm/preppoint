import { useEffect, useMemo, useState, type MouseEvent as RMouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { AiReviewView, AttemptRes, ResultQuestion, ResultView } from '@marra/shared';
import { api } from '../api';
import { haptic } from '../telegram';
import { ErrorBox, Rich, Spinner, useBack, usePaywall } from '../components/ui';
import { useLoad } from '../hooks';
import { ReportButton, TutorButton } from '../components/learn';
import { ImageZoom } from './player/Media';
import { isAnswered } from './player/Question';
import './result.css';

const LETTERS = 'abcdefghij';
const CRIT: Record<string, string> = { ta: 'Task Response', cc: 'Coherence', lr: 'Lexical', gra: 'Grammar', fluency: 'Fluency', lexical: 'Lexical', grammar: 'Grammar', pronunciationEstimate: 'Talaffuz (taxminiy)' };
const REASON: Record<string, string> = { free: "AI baholash Pro'da", off: "AI baholash vaqtincha o'chirilgan", no_key: 'AI baholash hali sozlanmagan', daily: 'Bugungi AI baholash limiti tugadi', budget: 'AI baholash vaqtincha mavjud emas' };
const KIND: Record<ResultView['kind'], string> = { diagnostic: 'Daraja testi', mock: 'Mock', practice: 'Mashq' };
const TRI: Record<string, string> = { true: 'True', false: 'False', not_given: 'Not Given', yes: 'Yes', no: 'No' };

/** Javobni qisqa matnga aylantirish (variant harfi, juftliklar, True/False…). */
export function show(v: unknown, q: Pick<ResultQuestion, 'type'>): string {
  if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return '—';
  if (Array.isArray(v)) return v.map((x) => String(x).toUpperCase()).join(', ');
  if (typeof v === 'object') {
    const e = Object.entries(v as Record<string, string>).sort(([a], [b]) => Number(a) - Number(b));
    return e.length ? e.map(([k, x]) => `${k}→${x}`).join(', ') : '—';
  }
  if (q.type === 'tfng' || q.type === 'ynng') return TRI[String(v)] ?? String(v);
  if (q.type === 'single') return String(v).toUpperCase();
  if (q.type === 'short' && Array.isArray(v)) return (v as unknown[]).join(' / ');
  return String(v);
}

type Status = 'ok' | 'no' | 'empty' | 'manual';
const statusOf = (q: ResultQuestion): Status => (q.correct === null ? 'manual' : q.correct ? 'ok' : isAnswered(q.given) ? 'no' : 'empty');

function Ai({ ai }: { ai: AiReviewView }) {
  const paywall = usePaywall();
  if (ai.status === 'queued') return <div className="rs-note"><span className="spinner sm" />AI baholamoqda… bir-ikki daqiqada tayyor bo'ladi, botda ham xabar keladi.</div>;
  if (ai.status === 'failed') return <div className="rs-note">AI baholay olmadi. Javobingiz saqlangan — keyinroq qayta urinib ko'ramiz.</div>;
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
      {ai.summary && <div className="rs-box">{ai.summary}</div>}
      {ai.tips.length > 0 && <div className="rs-box"><div className="h" style={{ marginBottom: 6 }}>Maslahatlar</div>{ai.tips.map((t, i) => <div key={i}>{i + 1}. {t}</div>)}</div>}
      {ai.errors.length > 0 && <div className="rs-box small"><div className="h" style={{ marginBottom: 6 }}>Xatolar</div>{ai.errors.map((e, i) => <div key={i} style={{ marginBottom: 4 }}><s>{e.quote}</s> → <b>{e.fix}</b></div>)}</div>}
      {ai.transcript && <div className="rs-box small mut"><b>Matn (ovozdan):</b> {ai.transcript}</div>}
    </div>
  );
}

/** Variantli savol: har bir variant — siz tanlagan va (Pro) to'g'risi belgilangan. */
export function Options({ q }: { q: ResultQuestion }) {
  const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
  const given = new Set((Array.isArray(q.given) ? q.given : [q.given]).map((x) => String(x)));
  const right = 'right' in q ? new Set((Array.isArray(q.right) ? q.right : [q.right]).map((x) => String(x))) : null;
  return (
    <div className="stack8" style={{ gap: 6 }}>
      {opts.map((o, i) => {
        const L = LETTERS[i];
        const mine = given.has(L);
        const ok = right?.has(L) ?? false;
        return (
          <div key={L} className={`rs-opt${ok ? ' ok' : mine && right ? ' no' : mine ? ' mine' : ''}`}>
            <span className="l">{L.toUpperCase()}</span>
            <Rich className="grow" text={o} />
            {(mine || ok) && <span className="rs-tag">{ok && mine ? 'siz · to\'g\'ri' : ok ? "to'g'ri" : 'siz'}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function Matching({ q }: { q: ResultQuestion }) {
  const o = (q.options ?? {}) as { left?: string[] };
  const given = (q.given && typeof q.given === 'object' ? q.given : {}) as Record<string, string>;
  const right = 'right' in q && q.right && typeof q.right === 'object' ? (q.right as Record<string, string>) : null;
  return (
    <div className="rs-match">
      {(o.left ?? []).map((l, i) => {
        const k = String(i + 1);
        const g = given[k];
        const r = right?.[k];
        const ok = r !== undefined && String(g ?? '').toUpperCase() === String(r).toUpperCase();
        return (
          <div key={k} className="rs-mrow">
            <span className="n">{k}</span>
            <Rich className="grow" text={l} />
            <span className={`rs-pair${r === undefined ? '' : ok ? ' ok' : ' no'}`}>{g ?? '—'}</span>
            {r !== undefined && !ok && <span className="rs-pair ok">{r}</span>}
          </div>
        );
      })}
    </div>
  );
}

function ReviewItem({ q, open, onToggle, attemptId }: { q: ResultQuestion; open: boolean; onToggle: () => void; attemptId: string }) {
  const st = statusOf(q);
  const hasRight = 'right' in q;
  const plain = q.prompt.replace(/!\[[^\]]*\]\([^)]*\)/g, '[rasm]').replace(/\$\$?([^$]+)\$\$?/g, '$1').replace(/[*|]/g, '').replace(/\s+/g, ' ').trim();
  return (
    <div className={`rs-item ${st}${open ? ' open' : ''}`}>
      <button className="rs-head" onClick={onToggle} aria-expanded={open}>
        <span className={`rs-n ${st}`}>{q.n}</span>
        <span className="grow rs-sum">
          <span className="rs-prev">{plain || `${q.n}-savol`}</span>
          <span className="small mut">
            {st === 'manual' ? (q.ai?.status === 'done' && q.ai.band !== null ? `AI bahosi ${q.ai.band.toFixed(1)}` : q.type === 'writing' ? 'Writing · AI baholaydi' : 'Speaking · AI baholaydi') : st === 'empty' ? 'Javob berilmagan' : `Sizning javobingiz: ${show(q.given, q)}`}
            {st === 'no' && hasRight ? ` · to'g'ri: ${show(q.right, q)}` : ''}
          </span>
        </span>
        <span className="rs-chev" aria-hidden />
      </button>
      {open && (
        <div className="rs-body">
          <Rich className="rs-prompt" text={q.prompt} />
          {(q.type === 'single' || q.type === 'multi') && <Options q={q} />}
          {q.type === 'matching' && <Matching q={q} />}
          {(q.type === 'tfng' || q.type === 'ynng' || q.type === 'short') && (
            <div className="rs-ans">
              <div className={st === 'ok' ? 'ok' : st === 'no' ? 'no' : ''}><span>Sizning javobingiz</span><b>{show(q.given, q)}</b></div>
              {hasRight && st !== 'ok' && <div className="ok"><span>To'g'ri javob</span><b>{show(q.right, q)}</b></div>}
            </div>
          )}
          {q.type === 'writing' && typeof q.given === 'string' && q.given.trim() && (
            <div className="rs-essay"><div className="small mut" style={{ fontWeight: 700, marginBottom: 6 }}>Sizning javobingiz · {q.given.trim().split(/\s+/).length} so'z</div>{q.given}</div>
          )}
          {q.explanation && (
            <div className="rs-expl">
              <div className="small" style={{ fontWeight: 700 }}>Izoh</div>
              <Rich text={q.explanation} />
            </div>
          )}
          {q.ai && <Ai ai={q.ai} />}
          <div className="rs-tools">
            {st === 'no' && <TutorButton questionId={q.id} attemptId={attemptId} />}
            <ReportButton questionId={q.id} />
          </div>
        </div>
      )}
    </div>
  );
}

function Hero({ r }: { r: ResultView }) {
  const total = r.score.total;
  const practice = r.kind === 'practice';
  const scale = r.examCode === 'sat' ? [400, 1600] : r.examCode === 'ielts' ? [0, 9] : [0, 100];
  const pos = (v: number) => Math.min(100, Math.max(0, ((v - scale[0]) / (scale[1] - scale[0])) * 100));
  const gap = r.target !== null && total !== null && !practice ? r.target - total : null;
  const fmtGap = (g: number) => (r.examCode === 'ielts' ? g.toFixed(1) : String(Math.round(g * 10) / 10));
  const acc = r.questionCount ? Math.round((r.correctCount / r.questionCount) * 100) : 0;
  const pctLike = r.examCode === 'milliy' && total !== null && total <= 100;
  return (
    <div className={`rs-hero ${r.examCode}`}>
      <div className="rs-kicker">{KIND[r.kind]} · {r.title}</div>
      {practice ? (
        <div className="rs-big">
          <b className="tnum">{r.correctCount}<span>/{r.questionCount}</span></b>
          <span className="rs-unit">to'g'ri javob · {acc}%</span>
        </div>
      ) : (
        <div className="rs-big">
          <b className="tnum">{r.score.display}{pctLike && <span>%</span>}</b>
          <span className="rs-unit">
            {r.examCode === 'sat' ? '400–1600 shkalasida' : r.examCode === 'ielts' ? 'Overall band' : 'umumiy natija'}
          </span>
          {r.grade && <span className="rs-grade">{r.grade}<small>daraja</small></span>}
        </div>
      )}
      {!practice && total !== null && (
        <div className="rs-scale">
          <div className="rs-track"><i style={{ width: `${pos(total)}%` }} />{r.target !== null && <em style={{ left: `${pos(r.target)}%` }} title="Maqsad" />}</div>
          <div className="rs-scale-l"><span>{scale[0]}</span>{r.target !== null && <span>maqsad {r.examCode === 'ielts' ? r.target.toFixed(1) : r.target}</span>}<span>{scale[1]}</span></div>
        </div>
      )}
      {practice && <div className="rs-track"><i style={{ width: `${acc}%` }} /></div>}
      {r.score.estimated && <div className="rs-line">Taxminiy: Writing / Speaking bahosi hali tayyor emas</div>}
      {gap !== null && <div className="rs-line"><b>{gap > 0 ? `Maqsadgacha ${fmtGap(gap)}` : 'Maqsadga yetdingiz'}</b></div>}
    </div>
  );
}

export function Result() {
  useBack('/');
  const { attemptId } = useParams();
  const nav = useNavigate();
  const paywall = usePaywall();
  const s = useLoad(() => api<AttemptRes>(`/attempts/${attemptId}`), [attemptId]);
  const r = s.data && s.data.status === 'submitted' ? (s.data as ResultView) : null;
  const pending = r?.questions.some((q) => q.ai?.status === 'queued');
  const [filter, setFilter] = useState<'all' | 'no' | 'ok' | 'empty'>('all');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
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
  const counts = useMemo(() => {
    const c = { all: 0, ok: 0, no: 0, empty: 0 };
    for (const q of r?.questions ?? []) {
      c.all++;
      const st = statusOf(q);
      if (st === 'ok' || st === 'no' || st === 'empty') c[st]++;
    }
    return c;
  }, [r]);

  if (s.error) return <div className="screen no-tab"><ErrorBox error={s.error} retry={s.reload} /></div>;
  if (!r) return <Spinner />;
  const auto = r.questions.filter((q) => q.correct !== null);
  const list = r.questions.filter((q) => filter === 'all' || statusOf(q) === filter);
  const topics = [...r.topics].filter((t) => t.total > 0).sort((a, b) => a.correct / a.total - b.correct / b.total);
  const sectionMax = r.examCode === 'sat' ? 800 : r.examCode === 'ielts' ? 9 : 100;
  const zoomImg = (e: RMouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'IMG' && t.classList.contains('rich-img')) {
      e.stopPropagation();
      setZoom({ src: (t as HTMLImageElement).src, alt: (t as HTMLImageElement).alt });
    }
  };
  const toggle = (id: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="screen no-tab rs st" onClickCapture={zoomImg}>
      <Link to="/" className="back">Bosh sahifa</Link>
      <div className="rs-grid no-rise">
      <div className="rs-side st">
      <Hero r={r} />

      {r.kind !== 'practice' && r.score.sections.length > 1 && (
        <div className={`rs-secs n${Math.min(4, r.score.sections.length)}`}>
          {r.score.sections.map((x) => (
            <div key={x.key} className="rs-sec">
              <span className="rs-sect">{x.title}</span>
              <b className="tnum">{x.display}{r.examCode === 'milliy' && x.value !== null && x.value <= 100 ? '%' : ''}</b>
              <div className="rs-mini"><i style={{ width: `${x.value === null ? 0 : Math.min(100, ((x.value - (r.examCode === 'sat' ? 200 : 0)) / (sectionMax - (r.examCode === 'sat' ? 200 : 0))) * 100)}%` }} /></div>
              <span className="small mut">{r.examCode === 'sat' ? '200–800' : r.examCode === 'ielts' ? (x.value === null ? 'kutilmoqda' : 'band') : "100 dan"}</span>
            </div>
          ))}
        </div>
      )}

      {auto.length > 0 && (
        <div className="kv kv3">
          <div><b className="tnum">{r.correctCount}<small>/{r.questionCount}</small></b><span>to'g'ri</span></div>
          <div><b className="tnum">{r.questionCount ? Math.round((r.correctCount / r.questionCount) * 100) : 0}%</b><span>aniqlik</span></div>
          <div><b className="tnum">{counts.empty}</b><span>javobsiz</span></div>
        </div>
      )}

      {topics.length > 0 && (
        <div className="card stack8 rs-topics">
          <div className="between"><div className="h">Mavzular bo'yicha</div><span className="small mut">zaifdan kuchliga</span></div>
          {topics.map((t) => {
            const p = Math.round((t.correct / t.total) * 100);
            return (
              <div key={t.topicId} className="rs-topic">
                <span className={`rs-tdot${p < 50 ? ' weak' : p >= 80 ? ' strong' : ''}`} aria-hidden />
                <span className="grow rs-tname">{t.title}</span>
                <span className="mini"><i style={{ width: `${p}%` }} /></span>
                <b className="tnum">{t.correct}/{t.total}</b>
              </div>
            );
          })}
          <div className="rs-tlegend small mut"><span><i className="weak" />50% dan past</span><span><i className="strong" />80% va yuqori</span></div>
        </div>
      )}

      {r.proLocked && auto.some((q) => q.correct === false) && (
        <div className="lock">
          <b>To'g'ri javob va izohlar — Pro'da</b>
          <p>Har bir xato savolning to'g'ri javobi va tushuntirishini ko'rib, xatolaringizdan o'rganing.</p>
          <button className="btn btn-lime" onClick={() => paywall('explanations')}>Pro bilan ochish</button>
        </div>
      )}

      </div>
      <div className="rs-main st">
      <div className="between" style={{ marginTop: 4 }}>
        <div className="h">Javoblar</div>
        {list.length > 0 && (
          <button className="pl-link rs-all" onClick={() => setOpen((o) => (o.size ? new Set() : new Set(list.map((q) => q.id))))}>{open.size ? 'Hammasini yopish' : 'Hammasini ochish'}</button>
        )}
      </div>
      {auto.length > 0 && (
        <div className="rs-filter" role="tablist">
          {(
            [
              ['all', 'Hammasi'],
              ['no', 'Xato'],
              ['empty', "Bo'sh"],
              ['ok', "To'g'ri"],
            ] as const
          )
            .filter(([k]) => k === 'all' || counts[k] > 0)
            .map(([k, label]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={`${filter === k ? 'on' : ''} ${k}`} onClick={() => (haptic('select'), setFilter(k))}>
                {label} <span className="tnum">{counts[k]}</span>
              </button>
            ))}
        </div>
      )}
      <div className="stack8">
        {list.map((q) => <ReviewItem key={q.id} q={q} attemptId={r.attemptId} open={open.has(q.id)} onToggle={() => toggle(q.id)} />)}
        {list.length === 0 && <div className="empty-note">Bu bo'limda savol yo'q</div>}
      </div>

      <div className="rs-actions">
        <button className="btn btn-outline" onClick={() => nav('/tests')}>Testlar</button>
        <Link to="/" className="btn btn-primary">Bosh sahifaga</Link>
      </div>
      </div>
      </div>
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
    </div>
  );
}
