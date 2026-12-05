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
  return (
    <div className="screen no-tab">
      <BackLink />
      {s.error && <ErrorBox error={s.error} />}
      {!s.data && !s.error && <Spinner />}
      {s.data && (
        <>
          <div className="title">{s.data.title}</div>
          <div className="card" style={{ whiteSpace: 'pre-wrap', fontSize: 15, lineHeight: 1.6 }}>{s.data.body}</div>
        </>
      )}
    </div>
  );
}
