import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { AdminAccountRow, AdminCenterDetail, AdminCenterInput, AdminCenterRow, Paged } from '@marra/shared';
import { DatePicker, Modal, Stepper, Toggle, fmtYmd } from '../controls';
import { api } from '../api';
import { copyText } from '../quality';
import { Badge, Button, Card, Empty, Field, Loadable, PageHead, Pager, SearchInput, Table, fmtDate, fmtDay, fmtNum, toast, useLoad } from '../ui';

const DAY = 86_400_000;
/** Shartnoma muddati: necha kun qoldi (null — muddatsiz). Kun oxirigacha amal qiladi. */
export function contractLeft(until: string | null | undefined): number | null {
  if (!until) return null;
  const end = new Date(`${until}T23:59:59`).getTime();
  return Math.floor((end - Date.now()) / DAY);
}
export function ContractState({ until }: { until: string | null | undefined }) {
  const d = contractLeft(until);
  if (d === null)
    return (
      <span className="st st-off">
        <i />
        muddatsiz
      </span>
    );
  if (d < 0)
    return (
      <span className="st st-bad">
        <i />
        tugagan · {fmtYmd(until)}
      </span>
    );
  return (
    <span className={`st ${d <= 30 ? 'st-wait' : 'st-ok'}`}>
      <i />
      {fmtYmd(until)} · {d === 0 ? 'bugun tugaydi' : `${d} kun`}
    </span>
  );
}

type Form = Required<AdminCenterInput>;
const EMPTY: Form = { name: '', city: '', address: '', phone: '', contractNo: '', contractUntil: null, proSeats: 10, active: true };

// ───────────── Ro'yxat ─────────────
export function CentersPage() {
  const nav = useNavigate();
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => (setQ(input), setPage(1)), 300);
    return () => clearTimeout(t);
  }, [input]);
  const s = useLoad(() => api<Paged<AdminCenterRow>>('/centers', { query: { q, page, pageSize: 50 } }), [q, page]);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHead
        title="O'quv markazlari"
        sub="Hamkor markazlar o'quvchilarini tasdiqlaydi va shartnomadagi o'rinlar doirasida 30 kunlik Pro beradi."
        actions={
          <Button kind="ink" onClick={() => setAdding(true)}>
            Yangi markaz
          </Button>
        }
      />
      <Card flush>
        <div className="filters">
          <SearchInput value={input} onChange={setInput} placeholder="Nom, shahar yoki shartnoma raqami" width={320} />
          {s.data && <span className="small mut">{s.data.total} ta markaz</span>}
        </div>
        <Loadable state={s}>
          {(d) =>
            d.items.length === 0 ? (
              <Empty
                hint={q ? "Qidiruvni o'zgartiring." : "Birinchi hamkor markazni qo'shing — shartnoma, Pro o'rinlar va markaz admini."}
                action={
                  !q && (
                    <Button kind="ink" onClick={() => setAdding(true)}>
                      Markaz qo'shish
                    </Button>
                  )
                }
              >
                {q ? 'Topilmadi' : "Markaz yo'q"}
              </Empty>
            ) : (
              <>
                <Table>
                  <thead>
                    <tr>
                      <th>Markaz</th>
                      <th>Shartnoma</th>
                      <th>Muddati</th>
                      <th className="num">O'quvchilar</th>
                      <th className="num">Pro o'rinlar</th>
                      <th>Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((c) => (
                      <tr key={c.id} className={`click${c.active ? '' : ' is-past'}`} tabIndex={0} onClick={() => nav(`/centers/${c.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/centers/${c.id}`)}>
                        <td>
                          <div className="who">
                            <span className="who-a who-sq" aria-hidden="true">
                              {c.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <b>{c.name}</b>
                              <div className="small mut">{[c.city, c.phone].filter(Boolean).join(' · ') || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="mono-n">{c.contractNo || <span className="mut">—</span>}</td>
                        <td>
                          <ContractState until={c.contractUntil} />
                        </td>
                        <td className="num">
                          {fmtNum(c.members)}
                          {c.pending > 0 && (
                            <span className="cnt cnt-hot ml6" title={`${c.pending} ta so'rov kutilmoqda`}>
                              +{c.pending}
                            </span>
                          )}
                        </td>
                        <td className="num">
                          {c.activeGrants} / {c.proSeats}
                        </td>
                        <td>
                          {c.active ? (
                            <span className="st st-ok">
                              <i />
                              faol
                            </span>
                          ) : (
                            <span className="st st-off">
                              <i />
                              o'chirilgan
                            </span>
                          )}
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
      <CenterForm
        open={adding}
        initial={null}
        onClose={() => setAdding(false)}
        onSaved={(c) => {
          setAdding(false);
          s.reload();
          nav(`/centers/${c.id}`);
        }}
      />
    </>
  );
}

// ───────────── Forma (qo'shish va tahrirlash) ─────────────
export function CenterForm({ open, initial, onClose, onSaved }: { open: boolean; initial: AdminCenterRow | null; onClose: () => void; onSaved: (c: AdminCenterRow) => void }) {
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setF(initial ? { name: initial.name, city: initial.city, address: initial.address, phone: initial.phone, contractNo: initial.contractNo, contractUntil: initial.contractUntil, proSeats: initial.proSeats, active: initial.active } : EMPTY);
  }, [open, initial]);
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));
  const left = contractLeft(f.contractUntil);
  const save = async () => {
    setBusy(true);
    try {
      const body: AdminCenterInput = { ...f, name: f.name.trim(), city: f.city.trim(), address: f.address.trim(), phone: f.phone.trim(), contractNo: f.contractNo.trim() };
      const r = initial ? await api<AdminCenterRow>(`/centers/${initial.id}`, { method: 'PATCH', body }) : await api<AdminCenterRow>('/centers', { body });
      toast.ok(initial ? 'Saqlandi' : "Markaz qo'shildi — endi markaz adminini yarating");
      onSaved(r);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `«${initial.name}» — tahrirlash` : "Yangi o'quv markazi"}
      footer={
        <>
          <Button kind="well" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button kind="ink" disabled={!f.name.trim() || busy} onClick={() => void save()}>
            {busy ? 'Saqlanmoqda…' : initial ? 'Saqlash' : "Qo'shish"}
          </Button>
        </>
      }
    >
      <div className="stack14">
        <Field label="Markaz nomi">
          <input data-autofocus value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Masalan: Cambridge Learning Centre" maxLength={120} />
        </Field>
        <div className="grid2">
          <Field label="Shahar">
            <input value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="Toshkent" maxLength={80} />
          </Field>
          <Field label="Telefon">
            <input value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+998 90 123 45 67" inputMode="tel" maxLength={40} />
          </Field>
        </div>
        <Field label="Manzil">
          <input value={f.address} onChange={(e) => set({ address: e.target.value })} placeholder="Ko'cha, uy, mo'ljal" maxLength={200} />
        </Field>
        <div className="grid2">
          <Field label="Shartnoma raqami">
            <input className="mono-n" value={f.contractNo} onChange={(e) => set({ contractNo: e.target.value })} placeholder="M-2026/014" maxLength={60} />
          </Field>
          <Field label="Shartnoma muddati" group hint={f.contractUntil ? (left !== null && left < 0 ? "Muddat o'tgan — Pro berish to'xtaydi" : `${left} kun qoldi (shu kun ham kiradi)`) : "Bo'sh — muddatsiz"}>
            <DatePicker value={f.contractUntil} onChange={(v) => set({ contractUntil: v || null })} clearable placeholder="Muddatsiz" aria-label="Shartnoma muddati" />
          </Field>
        </div>
        <Field label="Pro o'rinlar" group hint="Bir vaqtda amalda bo'ladigan 30 kunlik Pro soni. 0 — markaz Pro bera olmaydi.">
          <Stepper value={f.proSeats} onChange={(v) => set({ proSeats: v })} min={0} max={10000} suffix="o'rin" aria-label="Pro o'rinlar" />
        </Field>
        <Toggle checked={f.active} onChange={(v) => set({ active: v })} label="Faol" hint={f.active ? "O'quvchilar markazni tanlay oladi, admin Pro bera oladi" : "Markaz ro'yxatda ko'rinmaydi, yangi so'rov va Pro berilmaydi"} />
      </div>
    </Modal>
  );
}

// ───────────── Tafsilot ─────────────
const MEMBER_STATUS: Record<string, [string, string]> = { pending: ['kutilmoqda', 'wait'], approved: ['tasdiqlangan', 'ok'], rejected: ['rad etilgan', 'bad'], removed: ['chiqarilgan', 'off'] };

export function CenterDetailPage() {
  const { id } = useParams();
  const s = useLoad(() => api<AdminCenterDetail>(`/centers/${id}`), [id]);
  const [edit, setEdit] = useState(false);
  return (
    <Loadable state={s}>
      {(c) => {
        const free = Math.max(0, c.proSeats - c.activeGrants);
        return (
          <>
            <div className="crumb">
              <Link to="/centers">O'quv markazlari</Link>
              <span>/</span>
              {c.name}
            </div>
            <div className="page-h">
              <div className="who who-lg">
                <span className="who-a who-sq" aria-hidden="true">
                  {c.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="page-h-t">
                  <h1>{c.name}</h1>
                  <div className="page-sub">{[c.city, c.address, c.phone].filter(Boolean).join(' · ') || "Manzil ko'rsatilmagan"}</div>
                </div>
              </div>
              <div className="row gap8 wrap">
                {c.active ? <Badge tone="lime">faol</Badge> : <Badge tone="bad">o'chirilgan</Badge>}
                <Button kind="well" onClick={() => setEdit(true)}>
                  Tahrirlash
                </Button>
              </div>
            </div>
            <div className="grid4">
              <div className="stat stat-ink">
                <span>O'quvchilar</span>
                <b>{fmtNum(c.members)}</b>
                <em>tasdiqlangan a'zolar</em>
              </div>
              <div className={`stat${c.pending ? ' stat-warn' : ''}`}>
                <span>Kutilmoqda</span>
                <b>{fmtNum(c.pending)}</b>
                <em>markaz admini tasdiqlashi kerak</em>
              </div>
              <div className="stat">
                <span>Amaldagi Pro</span>
                <b>
                  {c.activeGrants}
                  <small> / {c.proSeats}</small>
                </b>
                <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={c.proSeats} aria-valuenow={c.activeGrants} aria-label="Band Pro o'rinlar">
                  <i style={{ width: `${c.proSeats ? Math.min(100, (c.activeGrants / c.proSeats) * 100) : 0}%` }} className={free === 0 && c.proSeats > 0 ? 'is-hot' : ''} />
                </div>
                <em>{c.proSeats ? `${free} o'rin bo'sh` : "Pro o'rin berilmagan"}</em>
              </div>
              <div className="stat">
                <span>Shartnoma</span>
                <b className="stat-sm">{c.contractNo || '—'}</b>
                <em>
                  <ContractState until={c.contractUntil} />
                </em>
              </div>
            </div>
            <div className="grid-cd">
              <div className="stack12">
                <Card title="O'quvchilar" sub={`Markazga qo'shilish so'ragan va tasdiqlangan o'quvchilar · ${c.memberList.length} ta`} flush>
                  {c.memberList.length === 0 ? (
                    <Empty hint="O'quvchi ilovada «O'quv markazi» bo'limidan shu markazni tanlaydi.">Hali o'quvchi yo'q</Empty>
                  ) : (
                    <Table maxH={480}>
                      <thead>
                        <tr>
                          <th>O'quvchi</th>
                          <th>Guruh</th>
                          <th>Holat</th>
                          <th>Markaz Pro'si</th>
                          <th>So'rov</th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.memberList.map((m) => {
                          const [l, tone] = MEMBER_STATUS[m.status] ?? [m.status, 'off'];
                          return (
                            <tr key={m.id}>
                              <td>
                                <Link to={`/users/${m.userId}`}>{m.fullName || m.tgName || 'Nomsiz'}</Link>
                                <div className="small mut">{[m.username && `@${m.username}`, m.fullName && m.tgName && m.tgName !== m.fullName && `Telegram: ${m.tgName}`].filter(Boolean).join(' · ')}</div>
                              </td>
                              <td>{m.groupName || <span className="mut">—</span>}</td>
                              <td>
                                <span className={`st st-${tone}`}>
                                  <i />
                                  {l}
                                </span>
                              </td>
                              <td>{m.grantEndsAt ? <Badge tone="ink">{fmtDay(m.grantEndsAt)} gacha</Badge> : <span className="mut">—</span>}</td>
                              <td className="mut">{fmtDay(m.requestedAt)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  )}
                </Card>
                <Card title="Amaldagi Pro'lar" sub="Markaz bergan, hali tugamagan 30 kunlik Pro'lar" flush>
                  {c.grants.length === 0 ? (
                    <Empty>Amaldagi Pro yo'q</Empty>
                  ) : (
                    <Table maxH={320}>
                      <thead>
                        <tr>
                          <th>O'quvchi</th>
                          <th>Bergan</th>
                          <th>Boshlangan</th>
                          <th>Tugaydi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {c.grants.map((g) => (
                          <tr key={g.id}>
                            <td>
                              <Link to={`/users/${g.userId}`}>{g.memberName || 'Nomsiz'}</Link>
                            </td>
                            <td className="mut">{g.grantedBy}</td>
                            <td>{fmtDay(g.startsAt)}</td>
                            <td>{fmtDay(g.endsAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card>
              </div>
              <CenterAdmins centerId={c.id} centerName={c.name} initial={c.admins} />
            </div>
            <CenterForm
              open={edit}
              initial={c}
              onClose={() => setEdit(false)}
              onSaved={() => {
                setEdit(false);
                s.reload();
              }}
            />
          </>
        );
      }}
    </Loadable>
  );
}

interface CreatedAdmin {
  admin: AdminAccountRow;
  twoFactor?: boolean;
  totpSecret?: string;
  otpauthUrl?: string;
}

function CenterAdmins({ centerId, centerName, initial }: { centerId: string; centerName: string; initial: AdminAccountRow[] }) {
  const [rows, setRows] = useState<AdminAccountRow[]>(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<CreatedAdmin | null>(null);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  useEffect(() => setRows(initial), [initial]);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());
  const reload = () => api<AdminAccountRow[]>(`/centers/${centerId}/admins`).then(setRows, toast.error);
  const create = async () => {
    setBusy(true);
    try {
      const r = await api<CreatedAdmin>(`/centers/${centerId}/admins`, { body: { name: f.name.trim(), email: f.email.trim(), password: f.password } });
      setF({ name: '', email: '', password: '' });
      setOpen(false);
      toast.ok('Markaz admini yaratildi');
      if (r?.totpSecret) setCreated(r);
      void reload();
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card
      title="Markaz adminlari"
      sub="Shu markaz o'quvchilarini tasdiqlaydi va Pro beradi, boshqa bo'limlarni ko'rmaydi. O'chirish yoki parol tiklash — «Adminlar» bo'limida."
      actions={
        <Button kind="ink" small onClick={() => setOpen(true)}>
          Admin qo'shish
        </Button>
      }
    >
      {rows.length === 0 ? (
        <Empty hint="Markaz xodimi uchun kirish yarating — email va parolni unga xavfsiz yo'l bilan bering.">Admin yo'q</Empty>
      ) : (
        <div className="adm-list">
          {rows.map((a) => (
            <div key={a.id} className={`adm-r${a.isActive ? '' : ' is-off'}`}>
              <span className="who-a" aria-hidden="true">
                {a.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="grow">
                <b>{a.name}</b>
                <div className="small mut">{a.email}</div>
              </div>
              <span className="small mut right">{!a.isActive ? "o'chirilgan" : a.lastLoginAt ? `kirgan ${fmtDate(a.lastLoginAt)}` : 'hali kirmagan'}</span>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`${centerName}: yangi admin`}
        footer={
          <>
            <Button kind="well" onClick={() => setOpen(false)}>
              Bekor qilish
            </Button>
            <Button kind="ink" disabled={!f.name.trim() || !emailOk || f.password.length < 10 || busy} onClick={() => void create()}>
              {busy ? 'Yaratilmoqda…' : 'Yaratish'}
            </Button>
          </>
        }
      >
        <div className="stack14">
          <div className="grid2">
            <Field label="Ism">
              <input data-autofocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} />
            </Field>
            <Field label="Email" error={f.email && !emailOk ? "Email noto'g'ri" : undefined}>
              <input type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </Field>
          </div>
          <Field label="Parol" hint={f.password && f.password.length < 10 ? `Yana ${10 - f.password.length} belgi` : "Kamida 10 belgi. Admin kirgach «Hisob» bo'limida almashtira oladi."}>
            <input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          </Field>
        </div>
      </Modal>
      <Modal
        open={!!created}
        onClose={() => setCreated(null)}
        title="Ikki bosqichli kirish kaliti"
        footer={
          <Button kind="ink" onClick={() => setCreated(null)}>
            Saqladim
          </Button>
        }
      >
        <div className="stack12">
          <p className="modal-text">
            {created?.admin.name} kirishda autentifikator ilovasidagi 6 raqamli kodni ham kiritadi. Kalitni unga parol bilan birga xavfsiz yo'l bilan bering — bu oyna yopilgach qayta ko'rsatilmaydi.
          </p>
          <code className="totp-k">{created?.totpSecret}</code>
          <div className="row gap6">
            <Button kind="well" small onClick={() => void copyText(created?.totpSecret ?? '').then((ok) => (ok ? toast.ok('Nusxalandi') : toast.error("Nusxalab bo'lmadi")))}>
              Kalitni nusxalash
            </Button>
            {created?.otpauthUrl && (
              <Button kind="well" small onClick={() => void copyText(created.otpauthUrl!).then((ok) => (ok ? toast.ok('Havola nusxalandi') : toast.error("Nusxalab bo'lmadi")))}>
                otpauth havolasini nusxalash
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </Card>
  );
}
