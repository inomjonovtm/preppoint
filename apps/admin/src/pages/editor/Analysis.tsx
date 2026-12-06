import { useMemo, useState } from 'react';
import type { AdminQuestionStat, QuestionType } from '@marra/shared';
import { Segmented } from '../../controls';
import { Button, Spinner, fmtNum } from '../../ui';
import { TopBar } from './Canvas';
import { TYPE_LABEL, plain, type EQ } from './model';
import type { Ed } from './types';

type Sort = 'worst' | 'disc' | 'reports' | 'order';
const LOW_DISC = 0.2;
const GREYS = ['#d6d0c3', '#bfb8a9', '#e4e0d6', '#a9a293', '#cfc9bc'];
const TRI: Record<string, string> = { true: 'T', false: 'F', yes: 'Y', no: 'N', not_given: 'NG' };
const TRI_ORDER = ['true', 'yes', 'false', 'no', 'not_given'];
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

function isRight(q: EQ | undefined, key: string): boolean {
  if (!q) return false;
  const c = q.correct;
  if (q.type === 'multi' && Array.isArray(c)) {
    const parts = key.split(/[,|; ]+/).filter(Boolean).sort();
    return parts.length === 1 ? (c as string[]).includes(parts[0]) : parts.join(',') === [...(c as string[])].sort().join(',');
  }
  if (q.type === 'matching' && c && typeof c === 'object' && !Array.isArray(c)) {
    // Server kaliti: «1:a,2:b» (raqam bo'yicha tartiblangan).
    const want = Object.entries(c as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
      .map(([k, x]) => `${k}:${norm(String(x ?? ''))}`)
      .join(',');
    return want === key;
  }
  if (q.type === 'short') {
    const list = Array.isArray(c) ? (c as unknown[]).map(String) : c ? [String(c)] : [];
    return list.some((x) => norm(x) === norm(key));
  }
  return typeof c === 'string' && c === key;
}

/** Tanlovlar taqsimoti: kichik ustma-ust chiziq, to'g'ri javob — laym. */
function ChoiceBar({ st, q }: { st: AdminQuestionStat; q?: EQ }) {
  // «…» — server qolganlarini bitta guruhga yig'adi.
  const other = st.choices?.['…'] ?? 0;
  const entries = Object.entries(st.choices ?? {}).filter(([k, n]) => n > 0 && k !== '…');
  const total = entries.reduce((a, [, n]) => a + n, 0) + other;
  if (!total) return <span className="mut small">—</span>;
  let list: { key: string; label: string; n: number; right: boolean }[];
  const type = q?.type ?? st.type;
  if (type === 'short' || type === 'matching') {
    const sorted = [...entries].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 3).map(([k, n]) => ({ key: k, label: k.length > 8 ? `${k.slice(0, 7)}…` : k, n, right: isRight(q, k) }));
    const rest = sorted.slice(3).reduce((a, [, n]) => a + n, 0) + other;
    const restRight = sorted.slice(3).some(([k]) => isRight(q, k));
    list = rest ? [...top, { key: '…', label: 'boshqa', n: rest, right: restRight }] : top;
  } else if (type === 'tfng' || type === 'ynng') {
    list = entries.sort((a, b) => TRI_ORDER.indexOf(a[0]) - TRI_ORDER.indexOf(b[0])).map(([k, n]) => ({ key: k, label: TRI[k] ?? k, n, right: isRight(q, k) }));
  } else {
    list = entries.sort((a, b) => a[0].localeCompare(b[0])).map(([k, n]) => ({ key: k, label: k.length <= 2 ? k.toUpperCase() : k.toUpperCase().replace(/,/g, ''), n, right: isRight(q, k) }));
  }
  if (other && type !== 'short' && type !== 'matching') list.push({ key: '…', label: 'boshqa', n: other, right: false });
  let g = 0;
  return (
    <div className="chb" role="img" aria-label={list.map((x) => `${x.label}${x.right ? " (to'g'ri)" : ''}: ${Math.round((x.n / total) * 100)}%`).join(', ')}>
      {list.map((x) => {
        const pct = (x.n / total) * 100;
        const bg = x.right ? undefined : GREYS[g++ % GREYS.length];
        return (
          <span key={x.key} className={`chb-s${x.right ? ' is-right' : ''}`} style={{ flexGrow: x.n, background: bg }} title={`${x.key}${x.right ? " — to'g'ri" : ''}: ${Math.round(pct)}% (${x.n})`}>
            {pct >= 11 ? x.label : ''}
          </span>
        );
      })}
    </div>
  );
}

const Pct = ({ v, answered }: { v: number | null; answered: number }) =>
  v === null ? (
    <span className="mut small">{answered ? "baholanmaydi" : "javob yo'q"}</span>
  ) : (
    <div className="an-pct">
      <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-label="To'g'ri javoblar ulushi">
        <i style={{ width: `${Math.max(2, Math.min(100, v))}%` }} className={v < 30 ? 'is-hot' : ''} />
      </div>
      <b>{Math.round(v)}%</b>
    </div>
  );

/** Test tahlili: savol bo'yicha to'g'ri javob ulushi, tanlovlar, ajratish kuchi va shikoyatlar. Qator — savolni ochadi. */
export function AnalysisCanvas({ ed }: { ed: Ed }) {
  const { data, error, loading, reload } = ed.analysis;
  const [sort, setSort] = useState<Sort>('worst');
  const byId = useMemo(() => new Map(ed.t.sections.flatMap((s) => s.questions).filter((q) => q.id).map((q) => [q.id!, q] as const)), [ed.t]);

  const rows = useMemo(() => {
    const list = [...(data?.questions ?? [])];
    const num = (st: AdminQuestionStat) => {
      const q = byId.get(st.questionId);
      return (q && ed.numOf.get(q._k)) || st.n;
    };
    const pct = (st: AdminQuestionStat) => st.correctPct ?? Number.POSITIVE_INFINITY;
    const disc = (st: AdminQuestionStat) => st.discrimination ?? Number.POSITIVE_INFINITY;
    const cmp: Record<Sort, (a: AdminQuestionStat, b: AdminQuestionStat) => number> = {
      worst: (a, b) => pct(a) - pct(b) || disc(a) - disc(b) || b.reports - a.reports || num(a) - num(b),
      disc: (a, b) => disc(a) - disc(b) || pct(a) - pct(b) || num(a) - num(b),
      reports: (a, b) => b.reports - a.reports || pct(a) - pct(b) || num(a) - num(b),
      order: (a, b) => num(a) - num(b),
    };
    return list.sort(cmp[sort]).map((st) => ({ st, q: byId.get(st.questionId), n: num(st) }));
  }, [data, sort, byId, ed.numOf]);

  const flagged = data?.questions.filter((x) => x.discrimination !== null && x.discrimination < LOW_DISC).length ?? 0;
  const reported = data?.questions.filter((x) => x.reports > 0).length ?? 0;

  return (
    <>
      <TopBar ed={ed} title="Savollar tahlili" />
      <div className="cv-body cv-wide">
        {error ? (
          <div className="paper">
            <div className="alert">{error}</div>
            <Button kind="ghost" onClick={reload}>
              Qayta urinish
            </Button>
          </div>
        ) : !data ? (
          <Spinner />
        ) : (
          <>
            <div className="grid4">
              <div className="stat stat-ink">
                <span>Yakunlangan urinishlar</span>
                <b>{fmtNum(data.attempts)}</b>
                <em>{data.questions.length} savol tahlil qilindi</em>
              </div>
              <div className="stat">
                <span>O'rtacha natija</span>
                <b>{data.avgPct === null ? '—' : `${Math.round(data.avgPct)}%`}</b>
                <em>to'g'ri javoblar ulushi</em>
              </div>
              <div className="stat">
                <span>Ajrata olmaydi</span>
                <b className={flagged ? 'txt-bad' : ''}>{flagged}</b>
                <em>ajratish {LOW_DISC} dan past</em>
              </div>
              <div className="stat">
                <span>Shikoyatli savollar</span>
                <b>{reported}</b>
                <em>{data.questions.reduce((a, x) => a + x.reports, 0)} ta ochiq shikoyat</em>
              </div>
            </div>
            <section className="paper paper-flush">
              <div className="an-h">
                <div className="lbl-row">
                  <span className="lbl">Savollar</span>
                  <span className="hint">Qatorni bosing — savol muharrirda ochiladi.{loading ? ' Yangilanmoqda…' : ''}</span>
                </div>
                <div className="row gap8">
                  <Segmented
                    size="sm"
                    value={sort}
                    onChange={setSort}
                    aria-label="Saralash"
                    options={[
                      { value: 'worst', label: 'Eng yomoni' },
                      { value: 'disc', label: 'Ajratish' },
                      { value: 'reports', label: 'Shikoyatlar' },
                      { value: 'order', label: 'Tartib' },
                    ]}
                  />
                  <Button kind="well" small onClick={reload} disabled={loading}>
                    Yangilash
                  </Button>
                </div>
              </div>
              {data.attempts === 0 || !rows.length ? (
                <div className="empty">
                  <b>Hali ma'lumot yo'q</b>
                  <span>Test yechila boshlagach, har bir savol bo'yicha statistika shu yerda chiqadi.</span>
                </div>
              ) : (
                <div className="table-wrap an-t">
                  <table>
                    <thead>
                      <tr>
                        <th className="num">№</th>
                        <th>Savol</th>
                        <th>To'g'ri javob</th>
                        <th>Tanlovlar</th>
                        <th title="Kuchli va kuchsiz o'quvchilar orasidagi farq (−1…1)">Ajratish</th>
                        <th className="num">Shikoyat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ st, q, n }) => {
                        const low = st.discrimination !== null && st.discrimination < LOW_DISC;
                        const go = () => q && ed.selectById(st.questionId);
                        return (
                          <tr
                            key={st.questionId}
                            className={q ? 'click' : 'is-past'}
                            tabIndex={q ? 0 : undefined}
                            onClick={go}
                            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go())}
                            title={q ? undefined : "Bu savol muharrirda yo'q (o'chirilgan yoki saqlanmagan)"}
                          >
                            <td className="num">
                              <span className="oq-n">{n}</span>
                            </td>
                            <td>
                              <div className="an-q">
                                <span className="an-qt">{plain(q?.prompt ?? st.prompt, 80) || <span className="mut">Bo'sh savol</span>}</span>
                                <span className="small mut">
                                  {TYPE_LABEL[(q?.type ?? st.type) as QuestionType] ?? st.type} · {fmtNum(st.answered)} javob
                                </span>
                              </div>
                            </td>
                            <td>
                              <Pct v={st.correctPct} answered={st.answered} />
                            </td>
                            <td>
                              <ChoiceBar st={st} q={q} />
                            </td>
                            <td className="nowrap">
                              {st.discrimination === null ? (
                                <span className="mut small">kam ma'lumot</span>
                              ) : (
                                <div className="an-disc">
                                  <b className="mono-n">{st.discrimination.toFixed(2)}</b>
                                  {low && (
                                    <span className="st st-bad" title={st.discrimination < 0 ? "Kuchli o'quvchilar ko'proq xato qilgan — javob kalitini tekshiring" : "Kuchli va kuchsiz o'quvchilar deyarli bir xil javob bergan"}>
                                      <i />
                                      Ajrata olmaydi
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="num">{st.reports > 0 ? <span className="cnt cnt-hot">{st.reports}</span> : <span className="mut">0</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="an-foot hint">
                Ajratish — natijasi eng yuqori va eng past 27% o'quvchilar orasidagi to'g'ri javob ulushi farqi. {LOW_DISC} dan past bo'lsa savol bilimni yaxshi ajratmaydi: kalit, variantlar va matnni tekshiring. Manfiy qiymat ko'pincha noto'g'ri belgilangan javobni bildiradi.
              </p>
            </section>
          </>
        )}
      </div>
    </>
  );
}
