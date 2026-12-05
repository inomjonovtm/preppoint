import { Link } from 'react-router-dom';
import type { AdminDashboard } from '@marra/shared';
import { api } from '../api';
import { Card, EXAM_COLOR, Empty, Loadable, PageHead, fmtNum, useLoad } from '../ui';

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
                <div className="stat">
                  <span>Faol reja</span>
                  <b>{fmtNum(d.activeGoals)}</b>
                  <em>maqsad qo'ygan</em>
                </div>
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
