/**
 * Natija (minimal v2, 2026-12-07): ball → maqsad (bitta qora karta) → «AI tahlil» → bo'limlar qatorlarda →
 * savollar ro'yxati (raqam, ✓/✗/—, qisqa matn); xato va bo'sh savolda «Nega xato qildim?» darhol ko'rinadi.
 * Yopiq daraja testi natijasi (tekin) — taxminiy oraliq, eng zaif mavzu va bitta «ochish» tugmasi.
 */
import { useEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { cefrLevel, cefrLevelLabel, type AiReviewView, type AttemptAnalysis, type AttemptRes, type ExamCode, type ResultQuestion, type ResultView, type ScoreSection, type SkillReviewView } from '@marra/shared';
import { ApiError, PaywallError, api } from '../api';
import { haptic } from '../telegram';
import { BackLink, ErrorBox, Rich, Spinner, fmtUzs, useApiErrorHandler, useBack, usePaywall } from '../components/ui';
import { useLoad } from '../hooks';
import { useSession } from '../session';
import { ReportButton, TutorButton } from '../components/learn';
import { Nur } from '../components/nur';
import { ImageZoom } from './player/Media';
import { isAnswered } from './player/Question';
import './result.css';

const LETTERS = 'abcdefghij';
const CRIT: Record<string, string> = { ta: 'Task Response', cc: 'Coherence', lr: 'Lexical', gra: 'Grammar', fluency: 'Fluency', lexical: 'Lexical', grammar: 'Grammar', pronunciationEstimate: 'Talaffuz (taxminiy)' };
const REASON: Record<string, string> = { free: "AI baholash Pro'da", off: "AI baholash vaqtincha o'chirilgan", no_key: 'AI baholash hali sozlanmagan', daily: 'Bugungi AI baholash limiti tugadi', budget: 'AI baholash vaqtincha mavjud emas' };
const KIND: Record<ResultView['kind'], string> = { diagnostic: 'Daraja testi', mock: 'Mock', practice: 'Mashq' };
const TRI: Record<string, string> = { true: 'True', false: 'False', not_given: 'Not Given', yes: 'Yes', no: 'No' };
/** AI ustoz tushuntira oladigan savol turlari (server: services/tutor.ts AUTO). */
const TUTOR_TYPES = new Set(['single', 'multi', 'tfng', 'ynng', 'short', 'matching']);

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
const statusOf = (q: ResultQuestion): Status => (q.correct === null || q.correct === undefined ? 'manual' : q.correct ? 'ok' : isAnswered(q.given) ? 'no' : 'empty');

const isMilliyAi = (ai: AiReviewView | null | undefined) => ai?.rubric === 'milliy_written' || ai?.rubric === 'milliy_essay';
const fmtPts = (v: number) => String(Math.round(v * 10) / 10);

/** Milliy yozma ish: masala qismlari (M/A sxemasi) yoki insho mezonlari, rubrika shkalasidagi ball. */
function MilliyAi({ ai }: { ai: AiReviewView }) {
  const essay = ai.rubric === 'milliy_essay';
  const raw = ai.raw ?? ai.band ?? 0;
  const max = ai.max ?? 0;
  const scaled = typeof ai.points === 'number' && !!ai.pointsMax && ai.pointsMax !== max;
  return (
    <div className="stack8">
      <div className="sr-score">
        <b className="tnum">{fmtPts(raw)}</b>
        <span>{max} balldan · {essay ? 'insho, 12 mezon' : "baholash sxemasi bo'yicha"}</span>
        {scaled && <span className="mut">testda {fmtPts(ai.points!)}/{ai.pointsMax} ball</span>}
      </div>
      {(ai.parts ?? []).length > 0 && (
        <div className="sr-parts">
          {(ai.parts ?? []).map((p) => (
            <div key={p.key} className="sr-part">
              <div className="sr-ph">
                <span>{p.label}</span>
                <b className="tnum">{fmtPts(p.score)}<small> / {fmtPts(p.max)}</small></b>
              </div>
              <div className="rs-mini"><i style={{ width: `${p.max ? Math.min(100, (p.score / p.max) * 100) : 0}%` }} /></div>
              {p.feedback && <p>{p.feedback}</p>}
            </div>
          ))}
        </div>
      )}
      {ai.summary && <div className="rs-box">{ai.summary}</div>}
      {ai.tips.length > 0 && <div className="rs-box"><div className="h" style={{ marginBottom: 6 }}>Maslahatlar</div>{ai.tips.map((t, i) => <div key={i}>{i + 1}. {t}</div>)}</div>}
      {ai.errors.length > 0 && <div className="rs-box small"><div className="h" style={{ marginBottom: 6 }}>Xatolar</div>{ai.errors.map((e, i) => <div key={i} style={{ marginBottom: 4 }}><s>{e.quote}</s> → <b>{e.fix}</b></div>)}</div>}
    </div>
  );
}

const SELF_CHECK = {
  ielts: "O'zingiz tekshiring: topshiriq to'liq bajarilganmi, paragraflar mantiqan bog'langanmi, so'z boyligi va grammatika xilma-xilmi.",
  milliy_written: "O'zingiz tekshiring: yechimingizni izohdagi namunaviy yechim va baholash sxemasi bilan qism-qism solishtiring.",
  milliy_essay: "O'zingiz tekshiring: insho kirish, asosiy qism va xulosadan iboratmi, ikki nuqtai nazar dalillar bilan berilganmi, o'z fikringiz bormi, 100 so'zdan ko'pmi.",
};

function Ai({ ai }: { ai: AiReviewView }) {
  const paywall = usePaywall();
  if (ai.status === 'queued') return <div className="rs-note"><span className="spinner sm" />AI baholamoqda… bir-ikki daqiqada tayyor bo'ladi, botda ham xabar keladi.</div>;
  if (ai.status === 'failed') return <div className="rs-note">AI baholay olmadi. Javobingiz saqlangan — keyinroq qayta urinib ko'ramiz.</div>;
  if (ai.status === 'unavailable')
    return (
      <div className="lock">
        <b>{REASON[ai.reason ?? ''] ?? 'AI baholash mavjud emas'}</b>
        <p>{SELF_CHECK[ai.rubric === 'milliy_written' || ai.rubric === 'milliy_essay' ? ai.rubric : 'ielts']}</p>
        {ai.reason === 'free' && <button type="button" className="rs2-txt" onClick={() => paywall('ai')}>Pro bilan baholatish</button>}
      </div>
    );
  if (isMilliyAi(ai)) return <MilliyAi ai={ai} />;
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
            <span className={`bub l${ok ? ' ok' : mine && right ? ' bad' : mine ? ' on' : ''}`}>{L.toUpperCase()}</span>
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

/** Writing / Speaking qatori: so'z soni yoki yozuv davomiyligi; yaxlit baholangan bo'lsa — «umumiy baho yuqorida». */
function manualLine(q: ResultQuestion, holistic: boolean, exam: ExamCode): string {
  const name = q.type === 'writing' ? (exam === 'milliy' ? 'Yozma ish' : 'Writing') : 'Speaking';
  const g = q.given;
  const what =
    q.type === 'writing' && typeof g === 'string' && g.trim()
      ? `${g.trim().split(/\s+/).length} so'z`
      : q.type === 'speaking' && g && typeof g === 'object' && 'seconds' in (g as object)
        ? `ovozli javob · ${(g as { seconds: number }).seconds} soniya`
        : 'javob berilmagan';
  return `${name} · ${what}${holistic ? ' · baho yuqorida' : ' · AI baholaydi'}`;
}

function aiLine(ai: AiReviewView): string {
  return isMilliyAi(ai) ? `AI bahosi ${fmtPts(ai.raw ?? ai.band ?? 0)}/${ai.max ?? 0} ball` : `AI bahosi ${(ai.band ?? 0).toFixed(1)}`;
}

const MARK_LABEL: Record<Status, string> = { ok: "to'g'ri", no: 'xato', empty: "javob yo'q", manual: 'AI baholaydi' };

/** ✓ / ✗ / — belgisi (AI baholaydigan savolda — nuqta). */
function Mark({ st }: { st: Status }) {
  return (
    <span className={`rs2-mk ${st}`} aria-hidden>
      <svg width="12" height="12" viewBox="0 0 12 12">
        {st === 'ok' ? (
          <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : st === 'no' ? (
          <path d="M3 3l6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        ) : st === 'empty' ? (
          <path d="M3 6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <circle cx="6" cy="6" r="2.2" fill="currentColor" />
        )}
      </svg>
    </span>
  );
}

function ReviewItem({ q, open, onToggle, attemptId, holistic, exam }: { q: ResultQuestion; open: boolean; onToggle: () => void; attemptId: string; holistic: boolean; exam: ExamCode }) {
  const st = statusOf(q);
  const hasRight = 'right' in q;
  // xato yoki bo'sh savol — AI ustoz yopiq qatorda ham darhol ko'rinadi (ochish shart emas)
  const tutorable = TUTOR_TYPES.has(q.type) && (st === 'no' || st === 'empty');
  const tutorLabel = st === 'empty' ? 'Qanday yechiladi?' : 'Nega xato qildim?';
  const plain = (q.prompt ?? '').replace(/!\[[^\]]*\]\([^)]*\)/g, '[rasm]').replace(/\$\$?([^$]+)\$\$?/g, '$1').replace(/[*|]/g, '').replace(/\s+/g, ' ').trim();
  // ikkinchi qator faqat aniq ma'lumot bo'lsa: xato javob → to'g'risi, yoki Writing/Speaking holati
  const line =
    st === 'manual'
      ? q.ai?.status === 'done' && q.ai.band !== null ? aiLine(q.ai) : manualLine(q, holistic, exam)
      : st === 'no'
        ? `Javobingiz: ${show(q.given, q)}${hasRight ? ` · to'g'ri: ${show(q.right, q)}` : ''}`
        : null;
  return (
    <li className={`rs2-q ${st}${open ? ' open' : ''}`}>
      <button type="button" className="rs2-qh" onClick={onToggle} aria-expanded={open}>
        <span className="rs2-qn tnum">{q.n}</span>
        <Mark st={st} />
        <span className="rs2-qt">
          <span className="rs2-qp">{plain || `${q.n}-savol`}</span>
          {line && <small>{line}</small>}
          <span className="sr-only">{MARK_LABEL[st]}</span>
        </span>
        <span className="rs-chev" aria-hidden />
      </button>
      {!open && tutorable && (
        <div className="rs-quick">
          <TutorButton questionId={q.id} attemptId={attemptId} label={tutorLabel} />
        </div>
      )}
      {open && (
        <div className="rs-body">
          <Rich className="rs-prompt" text={q.prompt ?? ''} />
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
            {tutorable && <TutorButton questionId={q.id} attemptId={attemptId} label={tutorLabel} />}
            {st === 'ok' && TUTOR_TYPES.has(q.type) && <TutorButton questionId={q.id} attemptId={attemptId} label="Nega to'g'ri?" link className="rs-why" />}
            <ReportButton questionId={q.id} />
          </div>
        </div>
      )}
    </li>
  );
}

/** Eski Milliy natijalari — foizda (shkala 0–100). */
const legacyMilliy = (r: ResultView) => r.examCode === 'milliy' && (r.score.note === undefined || r.score.note === null) && (r.score.total ?? 0) <= 100 && !r.grade;
const fmtTarget = (exam: ExamCode, t: number) => (exam === 'ielts' ? t.toFixed(1) : exam === 'cefr' ? `${cefrLevelLabel(cefrLevel(t))} · ${t}` : String(t));
const ROUTE: Record<string, string> = { hard: 'qiyin', easy: 'oson' };

/** 1) Ball → maqsad: yagona qora karta (shkala chizig'i va nishonlar o'rniga bitta izoh qatori). */
function Hero({ r }: { r: ResultView }) {
  const total = r.score.total;
  const practice = r.kind === 'practice';
  const gap = r.target !== null && total !== null && !practice ? r.target - total : null;
  const fmtGap = (g: number) => (r.examCode === 'ielts' ? g.toFixed(1) : String(Math.round(g * 10) / 10));
  const acc = r.questionCount ? Math.round((r.correctCount / r.questionCount) * 100) : 0;
  const pctLike = legacyMilliy(r);
  const level = r.examCode === 'cefr' ? r.score.levelLabel ?? (r.score.level ? cefrLevelLabel(r.score.level) : null) : null;
  const grade = level ?? r.grade ?? null;
  const pending = r.score.sections.some((s) => s.status === 'pending');
  const written = r.examCode === 'milliy' ? r.score.sections.find((s) => s.key === 'written') : undefined;
  const unit = practice
    ? "to'g'ri javob"
    : r.examCode === 'sat'
      ? '400–1600 shkalasida'
      : r.examCode === 'ielts'
        ? 'Overall band'
        : pctLike
          ? 'umumiy natija'
          : '75 dan';
  const note = practice
    ? null
    : r.score.note && r.score.note !== 'taxminiy'
      ? r.score.note
      : r.examCode === 'milliy' && !pctLike
        ? written?.status === 'pending'
          ? 'Taxminiy: yozma ishlar hali baholanmoqda, ball yangilanadi'
          : written?.status === 'not_graded'
            ? 'Taxminiy: yozma ishlar bahosiz, ball faqat test qismidan'
            : 'Taxminiy ball: rasmiy imtihonda Rasch modeli ishlatiladi'
        : r.score.estimated && (r.examCode === 'ielts' || r.examCode === 'cefr')
          ? pending
            ? 'Taxminiy: Writing / Speaking hali baholanmoqda'
            : 'Taxminiy: Writing / Speaking bahosi hali tayyor emas'
          : r.score.estimated && !pctLike
            ? 'Taxminiy ball'
            : null;
  return (
    <section className="rs2-hero" aria-label="Natija">
      <small>{unit}</small>
      <div className="rs2-score">
        {practice ? (
          <b className="tnum">{r.correctCount}<span>/{r.questionCount}</span></b>
        ) : (
          <b className="tnum">{r.score.display || '—'}{pctLike && <span>%</span>}</b>
        )}
        {practice && <span className="rs2-to tnum">{acc}%</span>}
        {!practice && r.target !== null && <span className="rs2-to">→ {fmtTarget(r.examCode, r.target)}</span>}
        {!practice && grade && <em className="rs2-grade">{grade}</em>}
      </div>
      {gap !== null && <p className="rs2-gap">{gap > 0 ? `Maqsadgacha ${fmtGap(gap)}` : 'Maqsadga yetdingiz'}</p>}
      {note && <p className="rs2-note">{note}</p>}
    </section>
  );
}

/** 3) Bo'lim qatori: nom (SAT 2-modul yo'li yoki xom ball) — o'ngda ball / holat. */
function SectionRow({ x, r }: { x: ScoreSection; r: ResultView }) {
  const legacy = legacyMilliy(r);
  const v = x.value;
  const st = x.status ?? (v === null ? 'not_graded' : 'scored');
  const meta = x.route ? `2-modul: ${ROUTE[x.route] ?? x.route}` : st === 'scored' && x.raw != null && x.max ? `${x.raw}/${x.max}` : null;
  return (
    <li className="rs2-row">
      <span className="rs2-l">
        {x.title}
        {meta && <small>{meta}</small>}
      </span>
      <span className="rs2-v">
        {st === 'pending' ? (
          <span className="rs2-wait"><span className="spinner sm" />baholanmoqda</span>
        ) : st === 'not_graded' ? (
          <span className="rs2-wait">baholanmadi</span>
        ) : (
          <>
            {x.level && <em className="rs-lvl">{cefrLevelLabel(x.level)}</em>}
            <b className="tnum">{x.display}{legacy && v !== null ? '%' : ''}</b>
          </>
        )}
      </span>
    </li>
  );
}

const RUBRIC: Record<string, string> = { cefr_speaking: 'CEFR Speaking · bloklar', cefr_writing: 'CEFR Writing · vazifalar' };
const fmtPart = (v: number, max: number, band = false) => (band || (max <= 9 && !Number.isInteger(v)) ? v.toFixed(1) : String(Math.round(v * 10) / 10));

/** Yaxlit AI baho (ko'nikma bo'yicha): mezonlar / bloklar, izohlar, holat. */
function SkillReview({ rv, exam }: { rv: SkillReviewView; exam: ExamCode }) {
  const paywall = usePaywall();
  const title = rv.skill === 'writing' ? 'Writing' : 'Speaking';
  const cefr = rv.rubric !== 'ielts_speaking';
  const pill = rv.status === 'queued' ? 'baholanmoqda' : rv.status === 'done' ? 'baholandi' : 'baholanmadi';
  return (
    <div className={`sr-card ${rv.status}`}>
      <div className="sr-head">
        <div className="grow">
          <div className="h">{title} — AI bahosi</div>
          <div className="small mut">{cefr ? RUBRIC[rv.rubric] ?? 'Mezonlar' : `IELTS ${title} · 4 mezon`}</div>
        </div>
        <span className={`sr-pill ${rv.status}`}>{rv.status === 'queued' && <span className="spinner sm" />}{pill}</span>
      </div>
      {rv.status === 'queued' && <div className="rs-note">AI javoblaringizni imtihonchi kabi baholamoqda — bir-ikki daqiqada tayyor bo'ladi, sahifa o'zi yangilanadi.</div>}
      {rv.status === 'failed' && <div className="rs-note">AI baholay olmadi. Javobingiz saqlangan — keyinroq qayta urinib ko'ramiz.</div>}
      {rv.status === 'unavailable' && (
        <div className="lock">
          <b>{REASON[rv.reason ?? ''] ?? 'AI baholash mavjud emas'}</b>
          <p>{rv.skill === 'writing' ? "O'zingiz tekshiring: topshiriq to'liq bajarilganmi, uslub (rasmiy / norasmiy) to'g'rimi, so'z soni yetarlimi." : "Yozuvlaringizni qayta tinglang: savolga to'liq javob berdingizmi, fikrlar bog'langanmi, pauzalar ko'p emasmi."}</p>
          {rv.reason === 'free' && <button type="button" className="rs2-txt" onClick={() => paywall('ai')}>Pro bilan baholatish</button>}
        </div>
      )}
      {rv.status === 'done' && (
        <>
          <div className="sr-score">
            <b className="tnum">{cefr ? (rv.scaled ?? rv.band ?? 0).toString() : (rv.band ?? 0).toFixed(1)}</b>
            <span>{cefr ? `75 dan${rv.raw !== null && rv.max ? ` · xom ${fmtPart(rv.raw, rv.max)}/${rv.max}` : ''}` : 'band'}</span>
            {cefr && rv.level && <em className="rs-lvl">{cefrLevelLabel(rv.level)}</em>}
          </div>
          {rv.parts.length > 0 && (
            <div className="sr-parts">
              {rv.parts.map((p) => (
                <div key={p.key} className="sr-part">
                  <div className="sr-ph">
                    <span>{p.label}</span>
                    <b className="tnum">{fmtPart(p.score, p.max, !cefr)}{!cefr ? '' : <small> / {p.max}</small>}</b>
                  </div>
                  <div className="rs-mini"><i style={{ width: `${p.max ? Math.min(100, (p.score / p.max) * 100) : 0}%` }} /></div>
                  {p.feedback && <p>{p.feedback}</p>}
                </div>
              ))}
            </div>
          )}
          {rv.summary && <div className="rs-box">{rv.summary}</div>}
          {rv.tips.length > 0 && <div className="rs-box"><div className="h" style={{ marginBottom: 6 }}>Maslahatlar</div>{rv.tips.map((t, i) => <div key={i}>{i + 1}. {t}</div>)}</div>}
          {rv.errors.length > 0 && <div className="rs-box small"><div className="h" style={{ marginBottom: 6 }}>Xatolar</div>{rv.errors.map((e, i) => <div key={i} style={{ marginBottom: 4 }}><s>{e.quote}</s> → <b>{e.fix}</b></div>)}</div>}
          {rv.transcript && <div className="rs-box small mut"><b>Matn (ovozdan):</b> {rv.transcript}</div>}
        </>
      )}
    </div>
  );
}

/** Yangi natija (shu kunda yakunlangan) — tahlil sahifa ochilganda o'zi so'raladi; eskisi — tugma bilan. */
const FRESH_MS = 24 * 3600_000;

type AnalysisState = { s: 'idle' } | { s: 'loading' } | { s: 'done'; a: AttemptAnalysis } | { s: 'off' } | { s: 'wait' } | { s: 'limit'; msg: string } | { s: 'error'; msg: string } | { s: 'paywall' };

/**
 * «AI tahlil» (Ustoz Nur, Pro): umumiy xulosa, kuchli tomonlar, e'tibor beriladigan mavzular va keyingi qadamlar.
 * Keshdagisi natija bilan keladi (`r.analysis`); bo'lmasa POST /attempts/:id/analysis. AI o'chiq — qisqa izoh,
 * tekin — Pro taklifi, Writing/Speaking baholanayotganda — kutadi.
 */
function AnalysisCard({ r, pending, wrong, onShowWrong }: { r: ResultView; pending: boolean; wrong: number; onShowWrong: () => void }) {
  const paywall = usePaywall();
  const { config } = useSession();
  const aiOff = !!config.ai && !config.ai.writing;
  const fresh = Date.now() - Date.parse(r.submittedAt) < FRESH_MS;
  const [st, setSt] = useState<AnalysisState>(() => (r.analysis ? { s: 'done', a: r.analysis } : r.proLocked ? { s: 'paywall' } : aiOff ? { s: 'off' } : { s: 'idle' }));
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const run = () => {
    setSt({ s: 'loading' });
    api<AttemptAnalysis>(`/attempts/${r.attemptId}/analysis`, { method: 'POST' })
      .then((a) => live.current && (haptic('success'), setSt({ s: 'done', a })))
      .catch((e: unknown) => {
        if (!live.current) return;
        if (e instanceof PaywallError) setSt({ s: 'paywall' });
        else if (e instanceof ApiError && (e.status === 503 || e.code === 'ai_unavailable')) setSt({ s: 'off' });
        else if (e instanceof ApiError && e.status === 409) setSt({ s: 'wait' });
        else if (e instanceof ApiError && e.status === 429) setSt({ s: 'limit', msg: e.message });
        else setSt({ s: 'error', msg: e instanceof Error ? e.message : 'Aloqa xatosi' });
      });
  };
  // yangi natija: Writing/Speaking baholangach (pending tugagach) o'zi boshlanadi
  useEffect(() => {
    if (pending || !fresh) return;
    if (st.s === 'idle' || st.s === 'wait') run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  if (st.s === 'off')
    return (
      <div className="ra-calm">
        <Nur size={28} />
        <span>AI tahlil hozircha ishlamayapti. Xato savollarni izoh bilan ko'rib chiqing.</span>
      </div>
    );
  return (
    <section className={`ra ra-${st.s}`} aria-label="AI tahlil" aria-live="polite" aria-busy={st.s === 'loading'}>
      <div className="ra-head">
        <Nur size={36} />
        <div className="grow">
          <h2 className="ra-t">AI tahlil</h2>
          <small>Ustoz Nur · shu test bo'yicha</small>
        </div>
        {st.s === 'paywall' && <span className="pill ink">Pro</span>}
      </div>

      {st.s === 'paywall' && (
        <>
          <p className="ra-sum">Qaysi mavzu sizni ushlab turibdi, nega xato qildingiz va ertadan nima qilish kerak.</p>
          <button type="button" className="ra-go" onClick={() => paywall('tutor', r.examCode)}>Pro bilan tahlil olish</button>
        </>
      )}
      {(st.s === 'idle' || st.s === 'wait') && (pending || st.s === 'wait') && (
        <div className="ra-load"><span className="spinner sm" />Writing / Speaking baholangach Ustoz Nur natijani tahlil qiladi</div>
      )}
      {st.s === 'idle' && !pending && (
        <>
          <p className="ra-sum">Zaif tomonlaringiz, xatolar sababi va keyingi qadamlar — bir daqiqada.</p>
          <button type="button" className="ra-go" onClick={() => (haptic('tap'), run())}>Tahlil qilish</button>
        </>
      )}
      {st.s === 'loading' && (
        <div className="ra-load-wrap" role="status">
          <div className="ra-load"><span className="spinner sm" />Ustoz Nur natijangizni tahlil qilmoqda…</div>
          <i className="sk" style={{ width: '94%' }} />
          <i className="sk" style={{ width: '82%' }} />
          <i className="sk" style={{ width: '58%' }} />
        </div>
      )}
      {st.s === 'limit' && <div className="ra-load">{st.msg}</div>}
      {st.s === 'error' && (
        <div className="ra-err">
          <span>{st.msg}</span>
          <button type="button" className="ra-retry" onClick={run}>Qayta urinish</button>
        </div>
      )}
      {st.s === 'done' && (
        <>
          <p className="ra-sum">{st.a.summary}</p>
          {st.a.strengths.length > 0 && (
            <div className="ra-block">
              <h3 className="ra-bt"><i className="ok" aria-hidden />Kuchli tomonlar</h3>
              <ul className="ra-list">{st.a.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {st.a.weaknesses.length > 0 && (
            <div className="ra-block">
              <h3 className="ra-bt"><i className="no" aria-hidden />E'tibor bering</h3>
              <div className="ra-weak">
                {st.a.weaknesses.map((w, i) => (
                  <div key={i} className="ra-w">
                    <b>{w.topic}</b>
                    {w.why && <p>{w.why}</p>}
                    {w.action && <p className="ra-do"><span>Nima qilish kerak</span>{w.action}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
          {st.a.nextSteps.length > 0 && (
            <div className="ra-block">
              <h3 className="ra-bt"><i className="go" aria-hidden />Keyingi qadamlar</h3>
              <ol className="ra-steps">{st.a.nextSteps.map((x, i) => <li key={i}><span className="tnum">{i + 1}</span>{x}</li>)}</ol>
            </div>
          )}
        </>
      )}
      {wrong > 0 && st.s !== 'paywall' && (
        <button type="button" className="ra-wrong" onClick={() => (haptic('select'), onShowWrong())}>
          <span className="grow">Har bir xato savolga AI izoh</span>
          <b className="tnum">{wrong}</b>
          <Chev />
        </button>
      )}
    </section>
  );
}

const Chev = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Yopiq natija (tekin foydalanuvchining daraja testi): bepul xulosa va bitta «ochish» tugmasi. */
function LockedResult({ r }: { r: ResultView }) {
  const nav = useNavigate();
  const { config } = useSession();
  const price = config.plansUzs?.pro.monthly ? `${fmtUzs(config.plansUzs.pro.monthly)} / oy` : '';
  const answered = r.questions.length ? r.questions.filter((q) => q.answered).length : r.correctCount;
  const total = r.questionCount || r.questions.length;
  // bepul xulosa (sozlama paywall.freeSummary): taxminiy oraliq va eng zaif mavzu — aniq ball, tahlil va reja Pro'da
  const teaser = r.teaser && (r.teaser.range || r.teaser.weakTopic) ? r.teaser : null;
  return (
    <div className="screen no-tab rs st">
      <BackLink to="/" />
      <h1 className="page-t">
        <small>{KIND[r.kind]} · {r.title}</small>
        {teaser ? 'Darajangiz aniqlandi' : 'Natijangiz tayyor'}
      </h1>
      <section className="rs2-hero" aria-label="Qisqa natija">
        {teaser ? (
          <dl className="rs2-teaser">
            {teaser.range && (
              <div>
                <dt>Taxminiy daraja</dt>
                <dd>{teaser.range}</dd>
              </div>
            )}
            {teaser.weakTopic && (
              <div>
                <dt>Eng zaif mavzu</dt>
                <dd>{teaser.weakTopic}</dd>
              </div>
            )}
          </dl>
        ) : (
          <>
            <small>savolga javob berdingiz</small>
            <div className="rs2-score">
              <b className="tnum">{answered}<span>/{total}</span></b>
            </div>
          </>
        )}
        <p className="rs2-note">Aniq ball, bo'limlar, shaxsiy reja va har savol tahlili — Pro'da.</p>
        <button type="button" className="rs2-go" onClick={() => (haptic('tap'), nav(`/pro?exam=${r.examCode}`))}>
          Natijani ochish{price ? ` · ${price}` : ''}
        </button>
      </section>
      <p className="rs2-foot">To'lovdan so'ng shu natija darhol ochiladi — testni qayta yechish shart emas.</p>
    </div>
  );
}

type Filter = 'all' | 'no' | 'empty';
const FILTERS: [Filter, string][] = [
  ['all', 'Hammasi'],
  ['no', 'Xato'],
  ['empty', "Bo'sh"],
];

/** Natijadan to'g'ridan-to'g'ri eng zaif mavzu bo'yicha smart mashq (savollar darajaga moslashadi). */
function WeakDrill({ examCode, topicId, title }: { examCode: ExamCode; topicId: string; title: string }) {
  const { me } = useSession();
  const nav = useNavigate();
  const { handle, toast } = useApiErrorHandler();
  const [busy, setBusy] = useState(false);
  const goal = me.goals.find((g) => g.examCode === examCode) ?? null;
  if (!goal) return null;
  const go = async () => {
    if (busy) return;
    haptic('tap');
    setBusy(true);
    try {
      const d = await api<{ id: string }>('/drills', { body: { goalId: goal.id, topicId } });
      nav(`/drill/${d.id}`);
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rs2-drill">
      <button type="button" className="btn btn-primary" onClick={() => void go()} disabled={busy}>
        Shu mavzuni mashq qilish
      </button>
      <small>{title}: 8 ta savol, qiyinligi javoblaringizga moslashadi.</small>
      {toast}
    </div>
  );
}

export function Result() {
  useBack('/');
  const { attemptId } = useParams();
  const paywall = usePaywall();
  const s = useLoad(() => api<AttemptRes>(`/attempts/${attemptId}`), [attemptId]);
  const r = s.data && s.data.status === 'submitted' ? (s.data as ResultView) : null;
  // AI baholayotgan bo'lsa — 10 soniyada bir yangilanadi
  const pending = !!r && !r.locked && (r.questions.some((q) => q.ai?.status === 'queued') || (r.skillReviews ?? []).some((x) => x.status === 'queued') || r.score.sections.some((x) => x.status === 'pending'));
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const answersRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(s.reload, 10_000);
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
  if (r.locked) return <LockedResult r={r} />;
  const auto = r.questions.filter((q) => q.correct !== null && q.correct !== undefined);
  const list = r.questions.filter((q) => filter === 'all' || statusOf(q) === filter);
  // zaif mavzular: 70% dan past, eng zaif 3 tasi (to'liq ro'yxat — Natijalarim)
  const weakTopics = r.topics.filter((t) => t.total > 0 && t.correct / t.total < 0.7).sort((a, b) => a.correct / a.total - b.correct / b.total).slice(0, 3);
  const reviews = r.skillReviews ?? [];
  const holisticSkills = new Set(reviews.map((x) => x.skill));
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
  const secs = r.score.sections;
  const showSecs = r.kind !== 'practice' && (secs.length > 1 || (secs.length === 1 && secs[0].status !== 'scored'));
  // «AI tahlil» → xato (yoki bo'sh) savollar ro'yxati: har birida «Nega xato qildim?» darhol ko'rinadi
  const showWrong = () => {
    setFilter(counts.no > 0 ? 'no' : 'empty');
    setOpen(new Set());
    requestAnimationFrame(() => answersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const tutorWrong = r.questions.filter((q) => TUTOR_TYPES.has(q.type) && (statusOf(q) === 'no' || statusOf(q) === 'empty')).length;
  const filters = auto.length > 0 ? FILTERS.filter(([k]) => k === 'all' || counts[k] > 0) : [];
  const explLocked = r.proLocked && auto.some((q) => q.correct === false);

  return (
    <div className="screen no-tab rs st" onClickCapture={zoomImg}>
      <BackLink to="/" />
      <h1 className="page-t">
        <small>{KIND[r.kind]}</small>
        {r.title}
      </h1>

      <Hero r={r} />

      <AnalysisCard key={r.attemptId} r={r} pending={pending} wrong={tutorWrong} onShowWrong={showWrong} />

      {showSecs && (
        <ul className="rs2-list" aria-label="Bo'limlar">
          {secs.map((x) => <SectionRow key={x.key} x={x} r={r} />)}
        </ul>
      )}

      {weakTopics.length > 0 && (
        <section className="rs2-sec" aria-label="Zaif mavzular">
          <h2>Zaif mavzular</h2>
          <ul className="rs2-list">
            {weakTopics.map((t) => (
              <li key={t.topicId} className="rs2-row">
                <span className="rs2-l rs2-grow">{t.title}</span>
                <span className="rs2-v tnum">{t.correct}/{t.total}</span>
              </li>
            ))}
          </ul>
          <WeakDrill examCode={r.examCode} topicId={weakTopics[0].topicId} title={weakTopics[0].title} />
        </section>
      )}

      {explLocked && (
        <button type="button" className="rs2-row rs2-solo rs2-btn" onClick={() => paywall('explanations', r.examCode)}>
          <span className="rs2-l rs2-grow">To'g'ri javob va izohlar</span>
          <span className="pill ink">Pro</span>
          <Chev />
        </button>
      )}

      {reviews.length > 0 && (
        <section className="rs2-sec" aria-label="Writing va Speaking bahosi">
          <h2>Writing va Speaking</h2>
          {reviews.map((x) => <SkillReview key={`${x.skill}.${x.rubric}`} rv={x} exam={r.examCode} />)}
        </section>
      )}

      <section className="rs2-sec" ref={answersRef} aria-label="Javoblar">
        <div className="rs2-sh">
          <h2>Javoblar</h2>
          {filters.length > 1 && (
            <div className="rs2-seg" role="tablist" aria-label="Savollar filtri">
              {filters.map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => (haptic('select'), setFilter(k))}>
                  {label} <span className="tnum">{counts[k]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {list.length > 0 ? (
          <ul className="rs2-qs">
            {list.map((q) => <ReviewItem key={q.id} q={q} attemptId={r.attemptId} open={open.has(q.id)} onToggle={() => toggle(q.id)} holistic={(q.type === 'writing' || q.type === 'speaking') && holisticSkills.has(q.type)} exam={r.examCode} />)}
          </ul>
        ) : (
          <div className="empty-note">Bu bo'limda savol yo'q</div>
        )}
      </section>
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
    </div>
  );
}
