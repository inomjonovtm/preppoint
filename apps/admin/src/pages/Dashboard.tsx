import { Link } from 'react-router-dom';
import type { AdminDashboard, AdminReportRow, Paged } from '@marra/shared';
import { api } from '../api';
import { useAuth } from '../auth';
import type { ClientErrorRow } from '../quality';
import { Card, EXAM_COLOR, Empty, Loadable, PageHead, fmtDate, fmtNum, useLoad } from '../ui';

const DAY = 24 * 3600_000;

/** Sifat plitkalari: ochiq shikoyatlar va oxirgi 24 soatdagi ilova xatolari (xato bo'lsa — jim). */
function QualityTiles() {
  const { can } = useAuth();
  const canReports = can('content.write');
  const reports = useLoad(() => (canReports ? api<Paged<AdminReportRow>>('/reports', { query: { status: 'open', page: 1, pageSize: 1 } }) : Promise.resolve(null)), [canReports]);
  const errors = useLoad(() => api<Paged<ClientErrorRow>>('/client-errors', { query: { page: 1, pageSize: 100 } }));
  const since = Date.now() - DAY;
  const recent = errors.data?.items.filter((e) => new Date(e.createdAt).getTime() >= since) ?? [];
  // Sahifadagi hamma yozuv 24 soat ichida va yana bor — aniq son noma'lum.
  const more = !!errors.data && recent.length === errors.data.items.length && errors.data.total > errors.data.items.length;
  const last = errors.data?.items[0]?.createdAt;
  const val = (loading: boolean, err: string | null, v: string) => (err ? '—' : loading && v === '' ? '…' : v);
  return (
    <div className="grid2">
      {canReports && (
        <Link to="/reports" className={`stat stat-link${reports.data?.total ? ' stat-warn' : ''}`}>
          <span>Ochiq shikoyatlar</span>
          <b>{val(reports.loading, reports.error, reports.data ? fmtNum(reports.data.total) : '')}</b>
          <em>{reports.error ? "ma'lumot olinmadi" : reports.data?.total ? "o'quvchilar savollarda xato topgan — ko'rib chiqing" : "hammasi ko'rib chiqilgan"}</em>
        </Link>
      )}
      <Link to="/client-errors" className={`stat stat-link${recent.length ? ' stat-warn' : ''}`}>
        <span>Ilova xatolari, 24 soat</span>
        <b>{val(errors.loading, errors.error, errors.data ? `${fmtNum(recent.length)}${more ? '+' : ''}` : '')}</b>
        <em>{errors.error ? "ma'lumot olinmadi" : last ? `oxirgisi ${fmtDate(last)}` : "xato qayd etilmagan"}</em>
      </Link>
    </div>
  );
}

/** «Faol reja»: qo'llab-quvvatlash/owner uchun «AI reja» sahifasiga havola (u yerda ismlar bor — users.read). */
function PlanTile({ n }: { n: number }) {
  const { can } = useAuth();
  const body = (
    <>
      <span>Faol reja</span>
      <b>{fmtNum(n)}</b>
      <em>{can('users.read') ? "maqsad qo'ygan · Pro rejalar holati →" : "maqsad qo'ygan"}</em>
    </>
  );
  return can('users.read') ? <Link to="/plan-health" className="stat stat-link">{body}</Link> : <div className="stat">{body}</div>;
}

const MISSING: Record<string, string> = { diagnostic: 'daraja testi', mock: 'mock', practice: 'mashq' };

export function DashboardPage() {
  const s = useLoad(() => api<AdminDashboard>('/dashboard'));
  return (
    <>
      <PageHead title="Dashboard" sub="Bugungi holat va oxirgi 14 kun" />
      <Loadable state={s}>
        {(d) => {
          const max = Math.max(1, ...d.signups.map((x) => x.count));
          const sum = d.signups.reduce((a, x) => a + x.count, 0);
          const aiPct = d.aiBudget ? Math.min(100, (d.aiCostMonth / d.aiBudget) * 100) : 0;
          return (
            <>
              <div className="grid4">
                <div className="stat stat-ink">
                  <span>Foydalanuvchilar</span>
                  <b>{fmtNum(d.users)}</b>
                  <em>bugun +{d.newToday}</em>
                </div>
                <div className="stat stat-lime">
                  <span>Faol Pro</span>
                  <b>{fmtNum(d.activePro)}</b>
                  <em>{d.users ? ((d.activePro / d.users) * 100).toFixed(1) : 0}% foydalanuvchi</em>
                </div>
                <PlanTile n={d.activeGoals} />
                <div className="stat">
                  <span>7 kunda faol</span>
                  <b>{fmtNum(d.active7d)}</b>
                  <em>bugun {fmtNum(d.attemptsToday)} ta test yechildi</em>
                </div>
              </div>
              <div className="grid3">
                <div className="stat">
                  <span>Tushum bugun</span>
                  <b>{fmtNum(d.revenueToday.uzs)}</b>
                  <em>so'm · {fmtNum(d.revenueToday.stars)} Stars</em>
                </div>
                <div className="stat">
                  <span>Tushum shu oy</span>
                  <b>{fmtNum(d.revenueMonth.uzs)}</b>
                  <em>so'm · {fmtNum(d.revenueMonth.stars)} Stars</em>
                </div>
                <div className="stat">
                  <span>AI xarajati shu oy</span>
                  <b>${d.aiCostMonth.toFixed(2)}</b>
                  <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={d.aiBudget} aria-valuenow={d.aiCostMonth} aria-label="AI byudjeti">
                    <i style={{ width: `${aiPct}%` }} className={aiPct > 85 ? 'is-hot' : ''} />
                  </div>
                  <em>chegara ${d.aiBudget}</em>
                </div>
              </div>
              <QualityTiles />
              <div className="grid2">
                <Card title="Ro'yxatdan o'tganlar" sub={`14 kunda ${fmtNum(sum)} kishi`}>
                  <div className="bars" role="img" aria-label={`14 kunda ${sum} ro'yxatdan o'tish`}>
                    {d.signups.map((x) => (
                      <div key={x.date} className="bar" title={`${x.date}: ${x.count}`}>
                        <span className="bar-v">{x.count || ''}</span>
                        <span className="bar-c">
                          <i style={{ height: `${Math.max(3, (x.count / max) * 100)}%` }} />
                        </span>
                        <span className="bar-l">{x.date.slice(8, 10)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card
                  title="Kontent yetishmayapti"
                  sub="Har fanda daraja testi, mock va mashq bo'lishi kerak"
                  actions={
                    <Link className="btn btn-well btn-sm" to="/tests">
                      Testlar
                    </Link>
                  }
                >
                  {d.contentGaps.length === 0 ? (
                    <Empty hint="Har bir fanda daraja testi, mock va mashq bor.">Hammasi joyida</Empty>
                  ) : (
                    <div className="gaps">
                      {d.contentGaps.map((g) => (
                        <div key={`${g.examCode}:${g.subjectSlug}`} className="gap-r">
                          <i className="dot" style={{ background: EXAM_COLOR[g.examCode] }} />
                          <b>{g.subjectTitle}</b>
                          <span className="grow" />
                          {g.missing.map((m) => (
                            <span key={m} className="badge badge-line">
                              {MISSING[m]}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
