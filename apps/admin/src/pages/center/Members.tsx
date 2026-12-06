import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { AdminCenterMemberRow, AdminCenterProgress, Paged } from '@marra/shared';
import { Modal, Tabs, confirmDialog } from '../../controls';
import { ApiError, api } from '../../api';
import { Badge, Button, Card, EXAM_COLOR, EXAM_SHORT, Empty, Loadable, PageHead, Pager, SearchInput, Spinner, Table, fmtDate, fmtDay, toast, useLoad } from '../../ui';
import { GoalChips, centerInactive, contractExpired, daysUntil, refreshCenterHome, seatsLeft, useCenterHome } from './common';

type CenterMemberStatus = AdminCenterMemberRow['status'];

type Tab = 'pending' | 'approved' | 'rejected';
const TABS: { value: Tab; label: string }[] = [
  { value: 'pending', label: 'Kutilmoqda' },
  { value: 'approved', label: 'Tasdiqlangan' },
  { value: 'rejected', label: 'Rad etilgan' },
];
const DONE: Record<string, string> = { approved: 'tasdiqlandi', rejected: 'rad etildi', removed: 'markazdan chiqarildi' };
/** Qaytarish oynasi ochiq turadigan vaqt; shundan keyin so'rov serverga yuboriladi. */
const UNDO_MS = 6000;

const hasGrant = (m: AdminCenterMemberRow) => !!m.grantEndsAt && new Date(m.grantEndsAt).getTime() > Date.now();

/** Pro berish xatolari (server kodlari: no_seats, contract_expired, center_inactive, already_granted, not_approved). */
const GRANT_ERR: Record<string, string> = {
  no_seats: "Bo'sh Pro o'rin qolmadi. Amaldagi Pro tugashini kuting yoki o'rinlar sonini oshirish haqida PrepPoint bilan gaplashing.",
  contract_expired: "Shartnoma muddati tugagan — Pro berib bo'lmaydi. Shartnomani yangilash uchun PrepPoint bilan bog'laning.",
  center_inactive: "Markaz hozir o'chirilgan — Pro berib bo'lmaydi. PrepPoint bilan bog'laning.",
  already_granted: "Bu o'quvchida markaz bergan amaldagi Pro bor. U tugagach qayta berish mumkin.",
  not_approved: "O'quvchi hali tasdiqlanmagan — avval tasdiqlang.",
};
function grantError(e: unknown): string {
  if (e instanceof ApiError) return GRANT_ERR[e.code] ?? e.message;
  return e instanceof Error ? e.message : String(e);
}

export function CenterMembersPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'pending') as Tab;
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<AdminCenterMemberRow | null>(null);
  const [granting, setGranting] = useState<string | null>(null);
  const [grantErr, setGrantErr] = useState<string | null>(null);
  const home = useCenterHome();
  useEffect(() => {
    const t = setTimeout(() => (setQ(input), setPage(1)), 300);
    return () => clearTimeout(t);
  }, [input]);
  const s = useLoad(() => api<Paged<AdminCenterMemberRow>>('/center/members', { query: { status: tab, q, page, pageSize: 30 } }), [tab, q, page]);

  // ── Tasdiqlash / rad etish: darhol yashiriladi, «Qaytarish» muddati o'tgach serverga yuboriladi ──
  const ops = useRef(new Map<string, { timer: number; run: () => void }>());
  const reload = s.reload;
  useEffect(
    () => () => {
      // Sahifadan chiqilsa — kutilayotgan qarorlar darhol yuboriladi.
      ops.current.forEach((o) => (clearTimeout(o.timer), o.run()));
      ops.current.clear();
    },
    [],
  );
  const unhide = (id: string) =>
    setHidden((h) => {
      const n = new Set(h);
      n.delete(id);
      return n;
    });
  const decide = (m: AdminCenterMemberRow, status: Exclude<CenterMemberStatus, 'pending'>) => {
    setHidden((h) => new Set(h).add(m.id));
    if (open?.id === m.id) setOpen(null);
    const run = () =>
      void api(`/center/members/${m.id}`, { method: 'PATCH', body: { status } })
        .then(() => {
          void refreshCenterHome();
          reload();
        })
        .catch((e) => {
          unhide(m.id);
          toast.error(e);
        });
    const timer = window.setTimeout(() => {
      ops.current.delete(m.id);
      run();
    }, UNDO_MS);
    ops.current.set(m.id, { timer, run });
    toast.undo(`${m.fullName || "O'quvchi"} ${DONE[status]}`, () => {
      const o = ops.current.get(m.id);
      if (o) clearTimeout(o.timer);
      ops.current.delete(m.id);
      unhide(m.id);
    });
  };

  const left = seatsLeft(home.data);
  const expired = contractExpired(home.data);
  const inactive = centerInactive(home.data);
  const grant = async (m: AdminCenterMemberRow) => {
    setGrantErr(null);
    if (
      !(await confirmDialog({
        title: `${m.fullName || "O'quvchi"}ga 30 kunlik Pro berilsinmi?`,
        text: left !== null ? `Bitta o'rin band bo'ladi: bo'sh o'rinlar ${left} → ${Math.max(0, left - 1)}. Pro 30 kundan keyin o'zi tugaydi va o'rin bo'shaydi.` : 'Bitta Pro o\'rin 30 kunga band bo\'ladi.',
        ok: 'Pro berish',
      }))
    )
      return;
    setGranting(m.id);
    try {
      await api(`/center/members/${m.id}/pro`, { body: {} });
      toast.ok(`${m.fullName || "O'quvchi"}ga 30 kunlik Pro berildi`);
      void refreshCenterHome();
      reload();
    } catch (e) {
      const msg = grantError(e);
      setGrantErr(msg);
      toast.error(msg);
      void refreshCenterHome();
    } finally {
      setGranting(null);
    }
  };

  const rows = (s.data?.items ?? []).filter((m) => !hidden.has(m.id));
  const proBtn = (m: AdminCenterMemberRow) => {
    if (hasGrant(m)) return <Badge tone="ink">Pro · {fmtDay(m.grantEndsAt)} gacha</Badge>;
    const why = inactive ? "Markaz o'chirilgan" : expired ? 'Shartnoma muddati tugagan' : left === 0 ? "Bo'sh o'rin yo'q" : null;
    return (
      <Button kind="well" small disabled={!!why || granting === m.id || left === null} title={why ?? undefined} onClick={(e) => (e.stopPropagation(), void grant(m))}>
        {granting === m.id ? 'Berilmoqda…' : 'Pro berish (30 kun)'}
      </Button>
    );
  };

  return (
    <>
      <PageHead
        title="O'quvchilar"
        sub="Ilovada markazingizni tanlagan o'quvchilar. Tasdiqlangandan keyin ularning natijalarini ko'rasiz va Pro bera olasiz."
        actions={
          <div className={`seats${left === 0 || expired || inactive ? ' is-bad' : ''}`} aria-live="polite">
            <span>Pro o'rinlar</span>
            <b>{home.data ? (inactive ? "markaz o'chirilgan" : expired ? 'shartnoma tugagan' : `${left} bo'sh / ${home.data.stats.seats}`) : '…'}</b>
          </div>
        }
      />
      {grantErr && (
        <div className="alert alert-row" role="alert">
          <span className="grow">Pro berilmadi: {grantErr}</span>
          <button type="button" className="btn-ic" aria-label="Yopish" onClick={() => setGrantErr(null)}>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
      <Card flush>
        <div className="filters">
          <Tabs
            value={tab}
            onChange={(v) => {
              setPage(1);
              setParams({ tab: v }, { replace: true });
            }}
            aria-label="Holat"
            items={TABS.map((t) => ({ ...t, count: t.value === 'pending' ? home.data?.stats.pending : t.value === tab && s.data ? s.data.total : undefined }))}
          />
          <SearchInput value={input} onChange={setInput} placeholder="Ism, guruh yoki @username" width={300} />
        </div>
        <Loadable state={s}>
          {(d) =>
            rows.length === 0 ? (
              <Empty
                hint={
                  q
                    ? "Qidiruvni o'zgartiring."
                    : tab === 'pending'
                      ? "Yangi so'rov yo'q. O'quvchi ilovada Profil → «O'quv markazi» bo'limidan markazingizni tanlaydi."
                      : tab === 'approved'
                        ? "Hali tasdiqlangan o'quvchi yo'q — «Kutilmoqda» bo'limini ko'ring."
                        : "Rad etilgan so'rov yo'q."
                }
              >
                {q ? 'Topilmadi' : tab === 'pending' ? "Kutayotgan so'rov yo'q" : "Ro'yxat bo'sh"}
              </Empty>
            ) : (
              <>
                <Table maxH="calc(100vh - 300px)">
                  <thead>
                    <tr>
                      <th>O'quvchi</th>
                      <th>Guruh</th>
                      <th>Maqsadlar</th>
                      {tab === 'approved' ? (
                        <>
                          <th>So'nggi natija</th>
                          <th>Oxirgi kirish</th>
                          <th>Pro</th>
                        </>
                      ) : (
                        <>
                          <th>Telefon</th>
                          <th>So'rov</th>
                        </>
                      )}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id} className="click" tabIndex={0} onClick={() => setOpen(m)} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && setOpen(m)}>
                        <td>
                          <div className="who">
                            <span className="who-a" aria-hidden="true">
                              {(m.fullName || '?').slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <b>{m.fullName || 'Nomsiz'}</b>
                              <div className="small mut">{m.username ? `@${m.username}` : m.tgName && m.tgName !== m.fullName ? `Telegram: ${m.tgName}` : ''}</div>
                            </div>
                          </div>
                        </td>
                        <td>{m.groupName || <span className="mut">—</span>}</td>
                        <td>
                          <GoalChips goals={m.goals ?? []} />
                        </td>
                        {tab === 'approved' ? (
                          <>
                            <td>
                              {m.recent?.[0] ? (
                                <span className="small">
                                  <b>{m.recent[0].score ?? '—'}</b> · <span className="mut">{m.recent[0].test}</span>
                                </span>
                              ) : (
                                <span className="mut">—</span>
                              )}
                            </td>
                            <td className="mut">{fmtDay(m.lastSeenAt)}</td>
                            <td>{proBtn(m)}</td>
                          </>
                        ) : (
                          <>
                            <td className="mono-n">{m.phone ?? <span className="mut">—</span>}</td>
                            <td className="mut">{fmtDate(m.requestedAt)}</td>
                          </>
                        )}
                        <td className="right" onClick={(e) => e.stopPropagation()}>
                          <div className="row gap6 row-end">
                            {tab === 'pending' && (
                              <>
                                <Button kind="ink" small onClick={() => decide(m, 'approved')}>
                                  Tasdiqlash
                                </Button>
                                <Button kind="danger" small onClick={() => decide(m, 'rejected')}>
                                  Rad etish
                                </Button>
                              </>
                            )}
                            {tab === 'rejected' && (
                              <Button kind="well" small onClick={() => decide(m, 'approved')}>
                                Tasdiqlash
                              </Button>
                            )}
                            {tab === 'approved' && (
                              <Button kind="danger" small onClick={() => decide(m, 'removed')}>
                                Chiqarish
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                {d.total > d.pageSize && <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />}
              </>
            )
          }
        </Loadable>
      </Card>
      <ProgressDrawer m={open} onClose={() => setOpen(null)} proButton={open && open.status === 'approved' ? proBtn(open) : null} />
    </>
  );
}

function ProgressDrawer({ m, onClose, proButton }: { m: AdminCenterMemberRow | null; onClose: () => void; proButton: React.ReactNode }) {
  return (
    <Modal open={!!m} onClose={onClose} side="right" title={m?.fullName || m?.tgName || "O'quvchi"} className="drawer-r">
      {m && <ProgressBody key={m.id} m={m} proButton={proButton} />}
    </Modal>
  );
}

const EXAM_OF = (title: string) => (/sat/i.test(title) ? 'sat' : /ielts/i.test(title) ? 'ielts' : /cefr|multilevel/i.test(title) ? 'cefr' : null);

function ProgressBody({ m, proButton }: { m: AdminCenterMemberRow; proButton: React.ReactNode }) {
  const approved = m.status === 'approved';
  const s = useLoad(() => (approved ? api<AdminCenterProgress>(`/center/members/${m.id}/progress`) : Promise.resolve(null)), [m.id, approved]);
  const grantDays = daysUntil(m.grantEndsAt);
  const d = s.data;
  // So'nggi 28 kun: faol kunlar to'plami.
  const days = Array.from({ length: 28 }, (_, i) => {
    const t = new Date(Date.now() - (27 - i) * 86_400_000);
    return t.toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
  });
  const active = new Set(d?.activeDays ?? []);
  return (
    <div className="pg">
      <div className="pg-meta">
        {[m.groupName && `Guruh: ${m.groupName}`, m.username && `@${m.username}`, m.tgName && m.tgName !== m.fullName && `Telegram: ${m.tgName}`, m.phone, (d?.lastSeenAt ?? m.lastSeenAt) && `oxirgi kirish ${fmtDay(d?.lastSeenAt ?? m.lastSeenAt)}`]
          .filter(Boolean)
          .join(' · ') || "Qo'shimcha ma'lumot yo'q"}
      </div>
      {approved && (
        <div className="pg-pro">
          <div>
            <b>Pro</b>
            <span className="small mut">{hasGrant(m) ? `Markaz bergan Pro: ${fmtDay(m.grantEndsAt)} gacha (${grantDays} kun)` : m.isPro ? `O'zi olgan Pro${m.proUntil ? `: ${fmtDay(m.proUntil)} gacha` : ''}` : "Pro yo'q"}</span>
          </div>
          {proButton}
        </div>
      )}
      {!approved && (
        <div className="note">
          <b>Natijalar tasdiqlangandan keyin</b>
          <p>O'quvchi markazga qabul qilinsa, maqsadlari va natijalari shu yerda ko'rinadi.</p>
        </div>
      )}
      {approved &&
        (s.error ? (
          <div className="alert">{s.error}</div>
        ) : !d ? (
          <Spinner />
        ) : (
          <>
            <div className="grid2">
              <div className="stat stat-ink">
                <span>Ketma-ket kunlar</span>
                <b>{d.streak}</b>
                <em>reja bajarilgan kunlar</em>
              </div>
              <div className="stat">
                <span>Yechilgan testlar</span>
                <b>{d.testsDone}</b>
                <em>28 kunda {active.size} faol kun</em>
              </div>
            </div>
            <section className="pg-sec">
              <h3>Maqsadlar</h3>
              {d.goals.length === 0 ? (
                <p className="mut small">Maqsad qo'yilmagan.</p>
              ) : (
                d.goals.map((g) => (
                  <div key={g.id} className="pg-goal">
                    <div className="row gap8">
                      <i className="dot" style={{ background: EXAM_COLOR[g.exam] ?? '#c9c3b6' }} />
                      <b className="grow">
                        {EXAM_SHORT[g.exam] ?? g.exam}
                        {g.subject ? ` · ${g.subject}` : ''}
                      </b>
                      <span className="small">maqsad {g.target}</span>
                    </div>
                    <div className="pg-gs">
                      <span>
                        So'nggi ball <b>{g.lastScore ?? '—'}</b>
                      </span>
                      <span>
                        Prognoz <b>{g.predicted ?? '—'}</b>
                      </span>
                      <span>
                        Imtihonga <b>{g.daysLeft >= 0 ? `${g.daysLeft} kun` : "o'tgan"}</b>
                      </span>
                    </div>
                  </div>
                ))
              )}
            </section>
            <section className="pg-sec">
              <h3>So'nggi natijalar</h3>
              {d.attempts.length === 0 ? (
                <p className="mut small">Hali test yechmagan.</p>
              ) : (
                <div className="pg-res">
                  {d.attempts.map((r) => {
                    const ex = EXAM_OF(r.test);
                    return (
                      <div key={r.id} className="pg-r">
                        {ex && <i className="dot" style={{ background: EXAM_COLOR[ex] }} />}
                        <span className="grow">
                          {r.test}
                          {r.status !== 'submitted' && <span className="mut small"> · davom etmoqda</span>}
                        </span>
                        <b>{r.score ?? '—'}</b>
                        <span className="small mut nowrap">{fmtDay(r.submittedAt ?? r.startedAt)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            <section className="pg-sec">
              <h3>Faollik, 28 kun</h3>
              <div className="pg-act" role="img" aria-label={`28 kunda ${active.size} faol kun`}>
                {days.map((day) => (
                  <i key={day} className={active.has(day) ? 'is-on' : ''} title={day} />
                ))}
              </div>
            </section>
          </>
        ))}
    </div>
  );
}
