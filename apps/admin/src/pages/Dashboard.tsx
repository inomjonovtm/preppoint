import { Link } from 'react-router-dom';
import type { AdminDashboard } from '@marra/shared';
import { api } from '../api';
import { Badge, Card, Loadable, examTone, fmtNum, useLoad } from '../ui';

export function DashboardPage() {
  const s = useLoad(() => api<AdminDashboard>('/dashboard'));
  return (
    <>
      <div className="page-h">
        <h1>Dashboard</h1>
      </div>
      <Loadable state={s}>
        {(d) => {
          const max = Math.max(1, ...d.signups.map((x) => x.count));
          return (
            <>
              <div className="grid4">
                <div className="stat sat"><b>{fmtNum(d.users)}</b><span>foydalanuvchi · bugun +{d.newToday}</span></div>
                <div className="stat ielts"><b>{fmtNum(d.activePro)}</b><span>faol Pro</span></div>
                <div className="stat milliy"><b>{fmtNum(d.activeGoals)}</b><span>faol reja</span></div>
                <div className="stat"><b>{fmtNum(d.active7d)}</b><span>7 kunda faol</span></div>
              </div>
              <div className="grid3">
                <div className="stat"><b>{fmtNum(d.revenueToday.uzs)}</b><span>bugun, so'm · {d.revenueToday.stars} Stars</span></div>
                <div className="stat"><b>{fmtNum(d.revenueMonth.uzs)}</b><span>shu oy, so'm · {d.revenueMonth.stars} Stars</span></div>
                <div className="stat"><b>${d.aiCostMonth.toFixed(2)}</b><span>AI xarajati shu oy (chegara ${d.aiBudget})</span></div>
              </div>
              <div className="grid2">
                <Card title="Ro'yxatdan o'tganlar (14 kun)">
                  <div className="bars">
                    {d.signups.map((x) => (
                      <div key={x.date} title={`${x.date}: ${x.count}`} style={{ height: `${(x.count / max) * 100}%` }} />
                    ))}
                  </div>
                  <div className="small mut mt">Bugun yechilgan testlar: {d.attemptsToday}</div>
                </Card>
                <Card title="Kontent yetishmayapti" actions={<Link to="/tests">Testlar</Link>}>
                  {d.contentGaps.length === 0 ? (
                    <div className="empty">Hamma fanda daraja testi, mock va mashq bor</div>
                  ) : (
                    <table>
                      <tbody>
                        {d.contentGaps.map((g) => (
                          <tr key={`${g.examCode}:${g.subjectSlug}`}>
                            <td><Badge tone={examTone(g.examCode)}>{g.examCode.toUpperCase()}</Badge> {g.subjectTitle}</td>
                            <td className="mut small">{g.missing.map((m) => (m === 'diagnostic' ? 'daraja testi' : m === 'mock' ? 'mock' : 'mashq')).join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
