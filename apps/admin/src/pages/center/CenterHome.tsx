import { Link } from 'react-router-dom';
import type { AdminCenterMemberRow, Paged } from '@marra/shared';
import { fmtYmd } from '../../controls';
import { api } from '../../api';
import { Card, Empty, PageHead, Spinner, fmtDate, fmtNum, useLoad } from '../../ui';
import { GoalChips, centerInactive, contractExpired, seatsLeft, useCenterHome } from './common';

const DAY = 86_400_000;

/** Markaz admini bosh sahifasi: o'quvchilar, kutayotgan so'rovlar, Pro o'rinlar va shartnoma. */
export function CenterHomePage() {
  const home = useCenterHome();
  const pending = useLoad(() => api<Paged<AdminCenterMemberRow>>('/center/members', { query: { status: 'pending', page: 1, pageSize: 5 } }));
  if (home.error && !home.data) return <div className="alert">{home.error}</div>;
  if (!home.data) return <Spinner />;
  const { center, stats } = home.data;
  const left = seatsLeft(home.data) ?? 0;
  const expired = contractExpired(home.data);
  const inactive = centerInactive(home.data);
  const until = stats.contractUntil ?? center.contractUntil;
  const days = until ? Math.floor((new Date(`${until}T23:59:59`).getTime() - Date.now()) / DAY) : null;
  return (
    <>
      <PageHead title={center.name} sub={[center.city, center.address].filter(Boolean).join(' · ') || "Hamkor o'quv markazi"} />
      {inactive && <div className="alert">Markaz hozir o'chirilgan: yangi so'rovlar kelmaydi va Pro berib bo'lmaydi. PrepPoint bilan bog'laning.</div>}
      <div className="grid4">
        <Link to="/center/members?tab=approved" className="stat stat-ink stat-link">
          <span>O'quvchilar</span>
          <b>{fmtNum(stats.members)}</b>
          <em>tasdiqlangan</em>
        </Link>
        <Link to="/center/members?tab=pending" className={`stat stat-link${stats.pending ? ' stat-warn' : ''}`}>
          <span>Kutilmoqda</span>
          <b>{fmtNum(stats.pending)}</b>
          <em>{stats.pending ? "so'rovlarni ko'rib chiqing" : "yangi so'rov yo'q"}</em>
        </Link>
        <div className={`stat${left === 0 && stats.seats > 0 ? ' stat-warn' : ''}`}>
          <span>Pro o'rinlar</span>
          <b>
            {stats.activeGrants}
            <small> / {stats.seats}</small>
          </b>
          <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={stats.seats} aria-valuenow={stats.activeGrants} aria-label="Band Pro o'rinlar">
            <i style={{ width: `${stats.seats ? Math.min(100, (stats.activeGrants / stats.seats) * 100) : 0}%` }} className={left === 0 ? 'is-hot' : ''} />
          </div>
          <em>{stats.seats ? `${left} o'rin bo'sh · har biri 30 kun` : "Shartnomada Pro o'rin yo'q"}</em>
        </div>
        <div className={`stat${expired || (days !== null && days <= 14) ? ' stat-warn' : ''}`}>
          <span>Shartnoma</span>
          <b className="stat-sm">{until ? fmtYmd(until) : 'muddatsiz'}</b>
          <em>{expired ? 'muddati tugagan — Pro berib bo\'lmaydi' : days !== null ? `${days} kun qoldi${center.contractNo ? ` · № ${center.contractNo}` : ''}` : center.contractNo ? `№ ${center.contractNo}` : ''}</em>
        </div>
      </div>
      <div className="grid-cd">
        <Card
          title="Kutayotgan so'rovlar"
          sub="Ilovada markazingizni tanlagan o'quvchilar"
          actions={
            <Link className="btn btn-well btn-sm" to="/center/members?tab=pending">
              Hammasi
            </Link>
          }
        >
          {pending.error ? (
            <div className="alert">{pending.error}</div>
          ) : !pending.data ? (
            <Spinner />
          ) : pending.data.items.length === 0 ? (
            <Empty hint="O'quvchi ilovada Profil → «O'quv markazi» bo'limidan markazingizni tanlaydi va ism, guruhini yozadi.">Yangi so'rov yo'q</Empty>
          ) : (
            <div className="pend">
              {pending.data.items.map((m) => (
                <Link key={m.id} to="/center/members?tab=pending" className="pend-r">
                  <span className="who-a" aria-hidden="true">
                    {(m.fullName || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <div className="grow">
                    <b>{m.fullName || 'Nomsiz'}</b>
                    <div className="small mut">
                      {[m.groupName, m.username ? `@${m.username}` : m.tgName].filter(Boolean).join(' · ') || '—'} · {fmtDate(m.requestedAt)}
                    </div>
                  </div>
                  <GoalChips goals={m.goals ?? []} />
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card title="Qanday ishlaydi">
          <ol className="howto">
            <li>
              <b>O'quvchi so'raydi.</b> Ilovada markazingizni tanlaydi, ismi va guruhini yozadi.
            </li>
            <li>
              <b>Siz tasdiqlaysiz.</b> «O'quvchilar» bo'limida tasdiqlang yoki rad eting — xato bosilsa, «Qaytarish» bor.
            </li>
            <li>
              <b>Pro berasiz.</b> Tasdiqlangan o'quvchiga 30 kunlik Pro — shartnomadagi o'rinlar doirasida. Muddat tugasa, o'rin bo'shaydi.
            </li>
            <li>
              <b>Natijani kuzatasiz.</b> O'quvchini bosing: maqsadlar, so'nggi natijalar va ketma-ket kunlar.
            </li>
          </ol>
        </Card>
      </div>
    </>
  );
}
