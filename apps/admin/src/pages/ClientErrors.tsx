import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Paged } from '@marra/shared';
import { Chevron } from '../controls';
import { api } from '../api';
import { useAuth } from '../auth';
import { copyText, shortUA, type ClientErrorRow } from '../quality';
import { Button, Card, Empty, Loadable, PageHead, Pager, Table, fmtDate, toast, useLoad } from '../ui';

const firstLine = (s: string) => (s || '').split('\n')[0].trim();
const path = (u: string) => {
  try {
    const x = new URL(u);
    return `${x.pathname}${x.search}${x.hash}` || '/';
  } catch {
    return u || '—';
  }
};
/** Xabar + stek (stek odatda xabardan boshlanadi — takrorlanmaydi). */
const detail = (e: ClientErrorRow) => (e.stack?.trim() ? (e.stack.startsWith(e.message) ? e.stack : `${e.message}\n\n${e.stack}`) : e.message || '—');
const report = (e: ClientErrorRow) => [`Vaqt: ${e.createdAt}`, `Sahifa: ${e.url}`, `Foydalanuvchi: ${e.userId ?? '—'}`, `Brauzer: ${e.userAgent}`, '', detail(e)].join('\n');

/** Mini App va veb ilovada yuz bergan JavaScript xatolari (eng yangisi tepada). */
export function ClientErrorsPage() {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const s = useLoad(() => api<Paged<ClientErrorRow>>('/client-errors', { query: { page } }), [page]);
  const copy = async (e: ClientErrorRow) => ((await copyText(report(e))) ? toast.ok('Nusxalandi') : toast.error('Nusxalab bo\'lmadi'));
  return (
    <>
      <PageHead
        title="Ilova xatolari"
        sub="O'quvchilar qurilmasida yuz bergan JavaScript xatolari — Mini App va veb"
        actions={
          <Button kind="well" onClick={s.reload}>
            Yangilash
          </Button>
        }
      />
      <Card flush>
        <Loadable state={s}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty hint="Ilovada xato yuz bersa, shu yerda paydo bo'ladi.">Xato yo'q</Empty>
            ) : (
              <>
                <Table maxH="calc(100vh - 230px)" className="err-t">
                  <thead>
                    <tr>
                      <th aria-label="Ochish" />
                      <th>Xato</th>
                      <th>Sahifa</th>
                      <th>Qurilma</th>
                      <th>Foydalanuvchi</th>
                      <th>Vaqt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((e) => {
                      const on = open === e.id;
                      const toggle = () => setOpen(on ? null : e.id);
                      return (
                        <Fragment key={e.id}>
                          <tr className={`click${on ? ' is-open' : ''}`} onClick={toggle}>
                            <td className="err-tg">
                              <button
                                type="button"
                                className="btn-ic"
                                aria-expanded={on}
                                aria-label={on ? 'Yopish' : 'Batafsil'}
                                onClick={(ev) => (ev.stopPropagation(), toggle())}
                              >
                                <Chevron dir={on ? 'up' : 'down'} />
                              </button>
                            </td>
                            <td>
                              <span className="err-msg">{firstLine(e.message) || 'Xabarsiz xato'}</span>
                            </td>
                            <td>
                              <span className="err-url small" title={e.url}>
                                {path(e.url)}
                              </span>
                            </td>
                            <td className="small nowrap" title={e.userAgent}>
                              {shortUA(e.userAgent)}
                            </td>
                            <td className="small">
                              {e.userId ? (
                                can('users.read') ? (
                                  <Link to={`/users/${e.userId}`} onClick={(ev) => ev.stopPropagation()} className="mono-n">
                                    {e.userId.slice(0, 10)}
                                  </Link>
                                ) : (
                                  <span className="mono-n">{e.userId.slice(0, 10)}</span>
                                )
                              ) : (
                                <span className="mut">mehmon</span>
                              )}
                            </td>
                            <td className="mut nowrap">{fmtDate(e.createdAt)}</td>
                          </tr>
                          {on && (
                            <tr className="err-x">
                              <td />
                              <td colSpan={5}>
                                <div className="err-box">
                                  <div className="row gap8 wrap">
                                    <span className="small mut grow">
                                      <b className="ink">Sahifa:</b> {e.url || '—'}
                                    </span>
                                    <Button kind="ink" small onClick={() => void copy(e)}>
                                      Nusxalash
                                    </Button>
                                  </div>
                                  <pre className="err-stack">{detail(e)}</pre>
                                  <span className="small mut">
                                    <b className="ink">Brauzer:</b> {e.userAgent || '—'}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </Table>
                <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={(p) => (setPage(p), setOpen(null))} />
              </>
            )
          }
        </Loadable>
      </Card>
    </>
  );
}
