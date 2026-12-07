import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { BackLink, ErrorBox, Spinner, useBack } from '../components/ui';
import { useLoad } from '../hooks';

export function Legal() {
  useBack(-1);
  const { doc } = useParams();
  const s = useLoad(async () => {
    const r = await fetch(`/api/legal/${doc}`);
    if (!r.ok) throw new Error('Hujjat topilmadi');
    return (await r.json()) as { title: string; body: string };
  }, [doc]);
  // Qidiruv tizimlari uchun: har hujjatning o'z kanonik manzili va sarlavhasi (index.html'dagi `/` emas)
  const title = s.data?.title;
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const prevHref = link?.href;
    const prevTitle = document.title;
    if (link && doc) link.href = `${location.origin}/legal/${doc}`;
    if (title) document.title = `${title} — PrepPoint`;
    return () => {
      if (link && prevHref) link.href = prevHref;
      document.title = prevTitle;
    };
  }, [doc, title]);
  return (
    <div className="screen no-tab">
      <BackLink />
      {s.error && <ErrorBox error={s.error} />}
      {!s.data && !s.error && <Spinner />}
      {s.data && (
        <>
          <div className="title" role="heading" aria-level={1}>{s.data.title}</div>
          <div className="card" style={{ whiteSpace: 'pre-wrap', fontSize: 15, lineHeight: 1.6 }}>{s.data.body}</div>
        </>
      )}
    </div>
  );
}
