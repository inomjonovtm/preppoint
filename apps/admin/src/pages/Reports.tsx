import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminReportRow, Paged } from '@marra/shared';
import { Tabs } from '../controls';
import { api } from '../api';
import { useAuth } from '../auth';
import { REASON_LABEL, refreshOpenReports, useOpenReports } from '../quality';
import { Badge, Button, Card, Empty, Loadable, PageHead, Pager, Rich, Table, fmtDate, toast, useLoad } from '../ui';

type St = AdminReportRow['status'];
const TABS: { value: St; label: string }[] = [
  { value: 'open', label: 'Ochiq' },
  { value: 'resolved', label: 'Hal qilingan' },
  { value: 'rejected', label: 'Rad etilgan' },
];
const DONE: Record<St, string> = { open: 'Shikoyat qayta ochildi', resolved: 'Hal qilindi', rejected: 'Shikoyat rad etildi' };

/** O'quvchilar savollarga yuborgan shikoyatlar: savolni ochib tuzatish, hal qilindi / rad etish (qaytarish mumkin). */
export function ReportsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<St>('open');
  const [page, setPage] = useState(1);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const open = useOpenReports(can('content.write'));
  const s = useLoad(() => api<Paged<AdminReportRow>>('/reports', { query: { status: tab, page } }), [tab, page]);
  useEffect(() => setHidden(new Set()), [s.data]);

  const hide = (id: string, on: boolean) =>
    setHidden((h) => {
      const n = new Set(h);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  const patch = (id: string, status: St) => api(`/reports/${id}`, { method: 'PATCH', body: { status } });

  const move = async (r: AdminReportRow, to: St) => {
    hide(r.id, true);
    try {
      await patch(r.id, to);
    } catch (e) {
      hide(r.id, false);
      toast.error(e);
      return;
    }
    void refreshOpenReports();
    toast.undo(DONE[to], async () => {
      try {
        await patch(r.id, r.status);
        hide(r.id, false);
        void refreshOpenReports();
      } catch (e) {
        toast.error(e);
      }
    });
  };

  return (
    <>
      <PageHead title="Shikoyatlar" sub="O'quvchilar savol ostidagi «Xato bor» tugmasi orqali yuborgan xabarlar" />
      <Card flush>
        <div className="filters">
          <Tabs
            value={tab}
            onChange={(v) => (setTab(v), setPage(1))}
            aria-label="Holat"
            items={TABS.map((t) => ({ ...t, count: t.value === 'open' && open !== null ? open : undefined }))}
          />
          <span className="grow" />
          <Button kind="well" small onClick={s.reload}>
            Yangilash
          </Button>
        </div>
        <Loadable state={s}>
          {(d) => {
            const rows = d.items.filter((r) => !hidden.has(r.id));
            if (!rows.length)
              return d.items.length ? (
                <Empty hint="Ro'yxatni yangilab, keyingilarini ko'ring." action={<Button kind="ink" small onClick={s.reload}>Yangilash</Button>}>
                  Bu sahifada shikoyat qolmadi
                </Empty>
              ) : (
                <Empty hint={tab === 'open' ? "O'quvchilar savolda xato topsa, shu yerda paydo bo'ladi." : "Bu holatda hali shikoyat yo'q."}>{tab === 'open' ? "Ochiq shikoyat yo'q" : "Ro'yxat bo'sh"}</Empty>
              );
            return (
              <>
                <Table maxH="calc(100vh - 290px)" className="rep-t">
                  <thead>
                    <tr>
                      <th>Savol</th>
                      <th>Sabab va izoh</th>
                      <th className="num" title="Shu savolga jami ochiq shikoyatlar">
                        Shu savolga
                      </th>
                      <th>Sana</th>
                      <th className="right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div className="rep-q">
                            <Rich inline text={r.prompt || '—'} className="clamp2" />
                            <span className="small mut">{r.testTitle}</span>
                          </div>
                        </td>
                        <td>
                          <div className="rep-why">
                            <Badge tone={r.reason === 'wrong_answer' ? 'ink' : 'line'}>{REASON_LABEL[r.reason] ?? r.reason}</Badge>
                            {r.text ? <span className="rep-txt">{r.text}</span> : <span className="small mut">izohsiz</span>}
                          </div>
                        </td>
                        <td className="num">
                          <span className={`cnt${r.openForQuestion > 1 ? ' cnt-hot' : ''}`} title={`Shu savolga ${r.openForQuestion} ta ochiq shikoyat`}>
                            {r.openForQuestion}
                          </span>
                        </td>
                        <td className="mut nowrap">{fmtDate(r.createdAt)}</td>
                        <td>
                          <div className="row gap6 rep-a">
                            <Link className="btn btn-well btn-sm" to={`/tests/${r.testId}?q=${encodeURIComponent(r.questionId)}`}>
                              Savolni ochish
                            </Link>
                            {r.status === 'open' ? (
                              <>
                                <Button kind="ink" small onClick={() => void move(r, 'resolved')}>
                                  Hal qilindi
                                </Button>
                                <Button kind="ghost" small onClick={() => void move(r, 'rejected')}>
                                  Rad etish
                                </Button>
                              </>
                            ) : (
                              <Button kind="ghost" small onClick={() => void move(r, 'open')}>
                                Qayta ochish
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                <Pager page={d.page} pageSize={d.pageSize} total={Math.max(0, d.total - hidden.size)} onPage={setPage} />
              </>
            );
          }}
        </Loadable>
      </Card>
    </>
  );
}
