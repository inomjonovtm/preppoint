/**
 * «Mening so'zlarim»: foydalanuvchi ko'rgan barcha so'zlar — filtr (O'rganilgan / O'rganilmoqda / Qiyin), qidiruv,
 * so'z kartasi (talaffuz, ma'no, misol, quti) va shu tanlov bo'yicha mashq. O'rganilgan so'zlar o'chmaydi — faqat kamroq chiqadi.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { VocabMyRes, VocabMyWord, VocabSummary, VocabWordFilter } from '@marra/shared';
import { api } from '../../api';
import { haptic } from '../../telegram';
import { Sheet } from '../../components/controls';
import { ErrorBox, Spinner, fmtDayStr, useBack } from '../../components/ui';
import { IcCards } from '../../components/icons';
import { useLoad } from '../../hooks';
import { BoxMeter, Example, GoalRing, ListenButton, ModeSheet, backTarget, boxLabel, examLabel, ipaText, practiceHref, useKeys, useSpeech } from './kit';

const FILTERS: { key: VocabWordFilter; label: string }[] = [
  { key: 'all', label: 'Hammasi' },
  { key: 'learned', label: "O'rganilgan" },
  { key: 'learning', label: "O'rganilmoqda" },
  { key: 'difficult', label: 'Qiyin' },
];

export function MyWords() {
  const nav = useNavigate();
  const back = backTarget('/vocab');
  useBack(back);
  const speech = useSpeech();
  const [filter, setFilter] = useState<VocabWordFilter>('all');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<VocabMyWord[]>([]);
  const [open, setOpen] = useState<VocabMyWord | null>(null);
  const [sheet, setSheet] = useState(false);

  // qidiruv — yozib bo'lgach 250 ms
  useEffect(() => {
    const t = setTimeout(() => {
      const v = query.trim();
      setQ((old) => {
        if (old !== v) setPage(1);
        return v;
      });
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const sum = useLoad(() => api<VocabSummary>('/vocab/summary'), []);
  const res = useLoad(() => api<VocabMyRes>(`/vocab/my?${new URLSearchParams({ filter, page: String(page), ...(q ? { q } : {}) }).toString()}`), [filter, q, page]);
  useEffect(() => {
    const d = res.data;
    if (!d || !Array.isArray(d.items)) return;
    setItems((prev) => (d.page > 1 ? prev.concat(d.items.filter((x) => !prev.some((p) => p.wordId === x.wordId))) : d.items));
  }, [res.data]);

  const counts = res.data?.counts;
  const total = res.data?.total ?? 0;
  const more = items.length < total;
  const scope = useMemo(() => ({ filter, q }), [filter, q]);
  const scopeTitle = (q ? `«${q}» · ` : '') + (FILTERS.find((f) => f.key === filter)?.label ?? '');

  useKeys((e) => {
    if (e.key === '/' && !(e.target as HTMLElement)?.closest?.('input')) {
      e.preventDefault();
      document.querySelector<HTMLInputElement>('.vw-search input')?.focus();
    }
  });

  const s = sum.data;
  return (
    <div className="screen no-tab vc vw st">
      <button type="button" className="back" onClick={() => (typeof back === 'number' ? nav(back) : nav(back))}>
        <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 1L1 7l6 6" /></svg>
        Lug'at
      </button>
      <h1 className="page-t">
        <small>Saqlangan, istalgan payt takrorlang</small>
        Mening so'zlarim
      </h1>

      {s && s.seen > 0 && (
        <div className="vw-top">
          <div className="vg-panel">
            <GoalRing value={s.today} goal={s.goal} />
            <div className="vg-tx">
              <b>{s.today >= s.goal ? 'Bugungi maqsad bajarildi' : `Bugun ${s.today} / ${s.goal} so'z`}</b>
              <span>{s.streak > 0 ? `${s.streak} kun ketma-ket` : 'Bugun boshlang — ketma-ketlik shu yerdan'}</span>
            </div>
          </div>
          <div className="vw-acts">
            <button type="button" className="btn btn-primary" onClick={() => (haptic('tap'), setSheet(true))} disabled={!total}>
              Qayta takrorlash
            </button>
            <button type="button" className="btn btn-outline" disabled={!s.difficult} onClick={() => (haptic('tap'), nav(practiceHref('all', 'mixed', { filter: 'difficult' })))}>
              Qiyinlarini mashq qilish{s.difficult ? ` · ${s.difficult}` : ''}
            </button>
          </div>
        </div>
      )}

      <div className="vw-tools">
        <label className="vw-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <input value={query} onChange={(e) => setQuery(e.target.value.slice(0, 60))} placeholder="So'z yoki ma'no bo'yicha qidirish" aria-label="Qidirish" autoComplete="off" autoCapitalize="none" spellCheck={false} />
          {query && (
            <button type="button" className="vw-clear" aria-label="Tozalash" onClick={() => setQuery('')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          )}
        </label>
        <div className="chips vw-filters" role="group" aria-label="Filtr">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} className={`chip${filter === f.key ? ' on' : ''}`} onClick={() => (haptic('select'), setPage(1), setFilter(f.key))}>
              {f.label}
              {counts && <span className="vw-n tnum">{counts[f.key]}</span>}
            </button>
          ))}
        </div>
      </div>

      {res.error && <ErrorBox error={res.error} retry={res.reload} />}
      {!res.data && !res.error && <Spinner />}
      {res.data && items.length === 0 && (
        <div className="rv-empty">
          <span className="rv-empty-mark" aria-hidden><IcCards size={26} /></span>
          <h2 className="title">{counts && counts.all === 0 && !q ? "Hali so'z yo'q" : 'Hech narsa topilmadi'}</h2>
          <p>{counts && counts.all === 0 && !q ? "To'plamdan kartochka yoki mashqni boshlang — ko'rgan har bir so'zingiz shu yerda saqlanadi." : "Boshqa filtr yoki so'zni sinab ko'ring."}</p>
          {counts && counts.all === 0 && !q && <button type="button" className="btn btn-ink btn-sm" onClick={() => nav('/vocab')}>To'plamlarga</button>}
        </div>
      )}
      {items.length > 0 && (
        <div className="s-list vw-list" aria-live="polite">
          {items.map((w) => (
            <button key={w.wordId} type="button" className="s-row vw-row" onClick={() => (haptic('tap'), setOpen(w))}>
              <span className="s-rt vw-main">
                <b>{w.word}</b>
                <span>{w.meaningUz}</span>
              </span>
              <span className="vw-side">
                <BoxMeter box={w.box} />
                {w.misses > 0 && <span className="vw-miss tnum">{w.misses} xato</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      {more && (
        <button type="button" className="btn btn-well" disabled={res.loading} onClick={() => setPage((p) => p + 1)}>
          {res.loading ? 'Yuklanmoqda…' : `Yana ko'rsatish · ${total - items.length}`}
        </button>
      )}

      {open && <WordSheet w={open} speech={speech} onClose={() => setOpen(null)} />}
      {sheet && <ModeSheet deck="all" title="Qayta takrorlash" sub={`${scopeTitle} · ${total} ta so'z`} scope={scope} onClose={() => setSheet(false)} />}
    </div>
  );
}

function WordSheet({ w, speech, onClose }: { w: VocabMyWord; speech: ReturnType<typeof useSpeech>; onClose: () => void }) {
  const nav = useNavigate();
  const acc = w.seen ? Math.round((w.knew / w.seen) * 100) : 0;
  return (
    <Sheet onClose={onClose} label={w.word} className="vw-sheet">
      <div className="vw-sh">
        <span className="fc-row" style={{ justifyContent: 'flex-start' }}>
          {w.pos && <span className="pill">{w.pos}</span>}
          <span className="pill">{examLabel(w.examCode)} · {w.deckTitle}</span>
        </span>
        <div className="vw-shw">
          <b>{w.word}</b>
          <ListenButton text={w.word} speech={speech} />
        </div>
        {w.ipa && <span className="vp-ipa-s">{ipaText(w.ipa)}</span>}
        <b className="vw-shm">{w.meaningUz}</b>
        {w.meaningEn && <span className="vw-she">{w.meaningEn}</span>}
        {w.example && <Example text={w.example} word={w.word} className="vw-shx" />}
        <div className="vw-prog">
          <div>
            <BoxMeter box={w.box} />
            <span>{boxLabel(w.box)} · {w.box}/5</span>
          </div>
          <div>
            <b className="tnum">{acc}%</b>
            <span>{w.knew}/{w.seen} to'g'ri</span>
          </div>
          <div>
            <b className="tnum">{fmtDayStr(w.dueOn)}</b>
            <span>keyingi takrorlash</span>
          </div>
        </div>
      </div>
      <div className="rv-actions">
        <button type="button" className="btn btn-primary" onClick={() => (haptic('tap'), onClose(), nav(practiceHref('all', 'spell', { ids: [w.wordId] })))}>
          Yozib ko'rish
        </button>
        <button type="button" className="btn btn-outline" onClick={() => (haptic('tap'), onClose(), nav(practiceHref(w.deckId, 'cards')))}>
          To'plamni ochish
        </button>
      </div>
    </Sheet>
  );
}
