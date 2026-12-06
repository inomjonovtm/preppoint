import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { AdminExam, AdminTestAnalysis, AdminTestFull, AdminTtsReq, AdminTtsRes, AiGenerateRes, QuestionType } from '@marra/shared';
import { confirmDialog } from '../controls';
import { ApiError, api } from '../api';
import { leave } from '../guard';
import { Button, EXAM_TITLE, Spinner, toast, useLoad } from '../ui';
import { aiDoneText, type AiForm } from './ai/AiForm';
import { AiModal } from './editor/AiModal';
import { AnalysisCanvas } from './editor/Analysis';
import { BlockCanvas, QuestionCanvas, TestCanvas } from './editor/Canvas';
import { blankQuestion, blankSection, changeType, cloneQuestion, keyed, qIssues, strip, testIssues, TYPE_LABEL, type EQ, type ES, type ET } from './editor/model';
import { Outline } from './editor/Outline';
import { Side } from './editor/Side';
import { TtsModal } from './editor/TtsModal';
import type { DropTarget, Ed, Mode, Sel } from './editor/types';

/** Taqqoslash uchun: holat (nashr) maydoni hisobga olinmaydi. */
const snap = (t: ET) => {
  const { status: _s, ...rest } = strip(t);
  return JSON.stringify(rest);
};

/** Serverdan kelgan daraxtga kalit: id bo'yicha eski _k saqlanadi (tanlov yo'qolmaydi), yangilariga yangi kalit. */
const rekey = (full: AdminTestFull, prev: ET | null): ET => {
  const sk = new Map<string, string>();
  const qk = new Map<string, string>();
  prev?.sections.forEach((s) => {
    if (s.id) sk.set(s.id, s._k);
    s.questions.forEach((q) => q.id && qk.set(q.id, q._k));
  });
  const k = keyed(full);
  return { ...k, sections: k.sections.map((s) => ({ ...s, _k: (s.id && sk.get(s.id)) || s._k, questions: s.questions.map((q) => ({ ...q, _k: (q.id && qk.get(q.id)) || q._k })) })) };
};

const findById = (t: ET, id: string) => t.sections.flatMap((s) => s.questions).find((q) => q.id === id);
const scrollOutline = () => requestAnimationFrame(() => document.querySelector('.ed-out .oq.is-on')?.scrollIntoView({ block: 'center' }));

/**
 * Test muharriri — uch panel: chapda savollar (bloklar bo'yicha, holat nuqtasi bilan), o'rtada savolning o'zi,
 * o'ngda sozlamalar va nashrga tayyorlik. Butun daraxt PUT /tests/:id bilan saqlanadi.
 */
export function TestEditorPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [t, setT] = useState<ET | null>(null);
  const [saved, setSaved] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [serverErrs, setServerErrs] = useState<string[]>([]);
  const [sel, setSel] = useState<Sel>({ kind: 'test' });
  const [mode, setMode] = useState<Mode>(() => (params.get('view') === 'analysis' ? 'analysis' : 'edit'));
  const [an, setAn] = useState<{ data: AdminTestAnalysis | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: false });
  const [aiSk, setAiSk] = useState<string | null>(null);
  const [ttsSk, setTtsSk] = useState<string | null>(null);
  const exams = useLoad(() => api<AdminExam[]>('/exams'));
  const wantQ = params.get('q');

  useEffect(() => {
    api<AdminTestFull>(`/tests/${id}`)
      .then((full) => {
        const k = keyed(full);
        setT(k);
        setSaved(snap(k));
        const first = k.sections.find((s) => s.questions.length)?.questions[0];
        setSel(first ? { kind: 'q', k: first._k } : { kind: 'test' });
      })
      .catch((e: Error) => setLoadErr(e.message));
  }, [id]);

  // ?q=<savol id> — shu savol tanlangan holda ochiladi (shikoyatlar sahifasidan).
  const loaded = !!t;
  useEffect(() => {
    if (!loaded || !wantQ || !tRef.current) return;
    const q = findById(tRef.current, wantQ);
    if (q) {
      setMode('edit');
      setSel({ kind: 'q', k: q._k });
      scrollOutline();
    } else toast.error("Savol bu testda topilmadi — o'chirilgan yoki boshqa testga ko'chirilgan bo'lishi mumkin");
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.delete('q');
        return n;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, wantQ]);

  const loadAnalysis = useCallback(() => {
    setAn((a) => ({ ...a, loading: true, error: null }));
    api<AdminTestAnalysis>(`/tests/${id}/analysis`)
      .then((d) => setAn({ data: d, error: null, loading: false }))
      .catch((e: Error) => setAn((a) => ({ ...a, error: e.message, loading: false })));
  }, [id]);
  useEffect(() => {
    if (mode === 'analysis' && !an.data && !an.loading && !an.error) loadAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const cur = useMemo(() => (t ? snap(t) : ''), [t]);
  const dirty = !!t && cur !== saved;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const tRef = useRef(t);
  tRef.current = t;

  // Chiqishdan oldin ogohlantirish.
  useEffect(() => {
    leave.dirty = () => dirtyRef.current;
    const before = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', before);
    return () => {
      leave.dirty = () => false;
      window.removeEventListener('beforeunload', before);
    };
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    const sent = tRef.current;
    if (!sent) return false;
    setSaving(true);
    try {
      const res = await api<AdminTestFull>(`/tests/${sent.id}`, { method: 'PUT', body: strip(sent) });
      const fresh = keyed(res, sent);
      const now = tRef.current;
      if (!now || snap(now) === snap(sent)) {
        const next = { ...fresh, status: now?.status ?? fresh.status };
        tRef.current = next;
        setT(next);
        setSaved(snap(fresh));
      } else {
        // Saqlash davomida o'zgartirildi: yangi id'lar qo'shiladi, keyingi o'zgarishlar «saqlanmagan» bo'lib qoladi.
        const ids = new Map<string, string>();
        fresh.sections.forEach((s) => {
          if (s.id) ids.set(s._k, s.id);
          s.questions.forEach((q) => q.id && ids.set(q._k, q.id));
        });
        const merged = { ...now, sections: now.sections.map((s) => ({ ...s, id: s.id ?? ids.get(s._k), questions: s.questions.map((q) => ({ ...q, id: q.id ?? ids.get(q._k) })) })) };
        tRef.current = merged;
        setT(merged);
        setSaved(snap(fresh));
      }
      setSavedAt(Date.now());
      setServerErrs([]);
      toast.ok('Saqlandi');
      return true;
    } catch (e) {
      toast.error(e);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  // Ctrl+S
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirtyRef.current) void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  /** AI generator: avval saqlanadi (blokka id kerak), so'ng savollar yaratiladi va daraxt qayta yuklanadi. */
  const generate = useCallback(
    async (sk: string, f: AiForm): Promise<AiGenerateRes> => {
      if (dirtyRef.current && !(await save())) throw new Error("O'zgarishlar saqlanmadi — avval xatoni tuzating");
      const sec = tRef.current?.sections.find((x) => x._k === sk);
      if (!sec?.id) throw new Error('Blok hali saqlanmagan — avval testni saqlang');
      const res = await api<AiGenerateRes>('/ai/generate', { body: { ...f, sectionId: sec.id } });
      try {
        const full = await api<AdminTestFull>(`/tests/${id}`);
        const k = rekey(full, tRef.current);
        tRef.current = k;
        setT(k);
        setSaved(snap(k));
        const first = res.questionIds[0] ? findById(k, res.questionIds[0]) : undefined;
        setMode('edit');
        if (first) {
          setSel({ kind: 'q', k: first._k });
          scrollOutline();
        } else setSel({ kind: 'block', k: sk });
      } catch (e) {
        toast.error(`Savollar qo'shildi, lekin test qayta yuklanmadi: ${(e as Error).message}. Sahifani yangilang.`);
      }
      toast.ok(aiDoneText(res));
      return res;
    },
    [id, save],
  );

  /** TTS: server bazadagi transkriptdan o'qiydi — avval saqlanadi; tayyor audio blokka server tomonidan yoziladi. */
  const tts = useCallback(
    async (sk: string, body: AdminTtsReq): Promise<AdminTtsRes> => {
      if (dirtyRef.current && !(await save())) throw new Error("O'zgarishlar saqlanmadi — avval xatoni tuzating");
      const sec = tRef.current?.sections.find((x) => x._k === sk);
      if (!sec?.id) throw new Error('Blok hali saqlanmagan — avval testni saqlang');
      const res = await api<AdminTtsRes>(`/sections/${sec.id}/tts`, { body });
      const now = tRef.current;
      if (now) {
        const clean = !dirtyRef.current;
        const next = { ...now, sections: now.sections.map((s) => (s._k === sk ? { ...s, audioMediaId: res.mediaId, transcriptHidden: true } : s)) };
        tRef.current = next;
        setT(next);
        if (clean) setSaved(snap(next));
      }
      toast.ok("Audio yaratildi va blokka qo'yildi");
      return res;
    },
    [save],
  );

  const issues = useMemo(() => (t ? testIssues(t) : []), [t]);
  const numOf = useMemo(() => {
    const m = new Map<string, number>();
    let n = 0;
    t?.sections.forEach((s) => s.questions.forEach((q) => m.set(q._k, ++n)));
    return m;
  }, [t]);

  if (loadErr)
    return (
      <div className="main-pad">
        <div className="alert">{loadErr}</div>
        <Button kind="ghost" className="mt" onClick={() => nav('/tests')}>
          Testlarga qaytish
        </Button>
      </div>
    );
  if (!t) return <Spinner />;

  const subject = exams.data?.flatMap((e) => e.subjects).find((s) => s.id === t.subjectId);
  const topics = subject?.topics ?? [];

  // ── Holatni o'zgartirish yordamchilari ──
  const mut = (fn: (t: ET) => ET) => setT((x) => (x ? fn(x) : x));
  const mapSecs = (fn: (s: ES, si: number) => ES) => mut((x) => ({ ...x, sections: x.sections.map(fn) }));
  const findQ = (k: string, x: ET = t) => {
    for (const [si, s] of x.sections.entries()) {
      const qi = s.questions.findIndex((q) => q._k === k);
      if (qi >= 0) return { si, qi, s, q: s.questions[qi] };
    }
    return null;
  };
  const setQ = (k: string, p: Partial<EQ>) => mapSecs((s) => (s.questions.some((q) => q._k === k) ? { ...s, questions: s.questions.map((q) => (q._k === k ? { ...q, ...p } : q)) } : s));
  const insertQ = (sk: string, at: number, q: EQ) => mapSecs((s) => (s._k === sk ? { ...s, questions: [...s.questions.slice(0, at), q, ...s.questions.slice(at)] } : s));
  const removeQ = (x: ET, k: string): ET => ({ ...x, sections: x.sections.map((s) => ({ ...s, questions: s.questions.filter((q) => q._k !== k) })) });
  const select = (s: Sel) => {
    setMode('edit');
    setSel(s);
    requestAnimationFrame(() => document.querySelector('.ed-cv')?.scrollTo({ top: 0 }));
  };

  const currentSk = () => {
    if (sel.kind === 'block') return sel.k;
    if (sel.kind === 'q') return findQ(sel.k)?.s._k;
    return t.sections[t.sections.length - 1]?._k;
  };

  const ed: Ed = {
    t,
    topics,
    examTitle: EXAM_TITLE[t.examCode] ?? t.examCode,
    subjectTitle: subject?.title ?? '…',
    subjectSlug: subject?.slug,
    sel,
    select,
    numOf,
    issues,
    serverErrs,
    qStatus: (k) => {
      const q = findQ(k)?.q;
      if (!q) return 'ok';
      const i = qIssues(q);
      return i.block.length ? 'warn' : i.soft.length ? 'soft' : 'ok';
    },
    findQ: (k) => findQ(k),
    setTest: (p) => mut((x) => ({ ...x, ...p })),
    setSec: (k, p) => mapSecs((s) => (s._k === k ? { ...s, ...p } : s)),
    setQ,
    setType: (k, type) => {
      const f = findQ(k);
      if (!f || f.q.type === type) return;
      const before = f.q;
      const next = changeType(before, type);
      setQ(k, next);
      const had = Array.isArray(before.options) ? (before.options as unknown[]).some((o) => String(o).trim()) : !!before.options && JSON.stringify(before.options) !== '{}';
      if (had && JSON.stringify(before.options) !== JSON.stringify(next.options)) toast.undo(`Turi «${TYPE_LABEL[type]}» ga o'zgardi`, () => setQ(k, before));
    },
    addQ: (sk, type: QuestionType = 'single') => {
      const target = sk ?? currentSk() ?? t.sections[0]._k;
      const s = t.sections.find((x) => x._k === target)!;
      const after = sel.kind === 'q' && !sk ? findQ(sel.k) : null;
      const at = after && after.s._k === target ? after.qi + 1 : s.questions.length;
      const prevQ = after?.q ?? s.questions[s.questions.length - 1];
      const q = blankQuestion(type, prevQ?.topicId ?? t.topicId);
      if (prevQ && prevQ.type === type && (type === 'single' || type === 'multi') && Array.isArray(prevQ.options)) q.options = Array.from({ length: Math.max(2, prevQ.options.length) }, () => '');
      insertQ(target, at, q);
      select({ kind: 'q', k: q._k });
      setTimeout(() => (document.querySelector('.cv-body .rf-ta') as HTMLTextAreaElement | null)?.focus(), 30);
    },
    dupQ: (k) => {
      const f = findQ(k);
      if (!f) return;
      const c = cloneQuestion(f.q);
      insertQ(f.s._k, f.qi + 1, c);
      select({ kind: 'q', k: c._k });
      toast.ok(`${numOf.get(k)}-savol nusxalandi`);
    },
    delQ: (k) => {
      const f = findQ(k);
      if (!f) return;
      const n = numOf.get(k);
      const neighbour = f.s.questions[f.qi + 1] ?? f.s.questions[f.qi - 1];
      mut((x) => removeQ(x, k));
      setSel(neighbour ? { kind: 'q', k: neighbour._k } : { kind: 'block', k: f.s._k });
      toast.undo(`${n}-savol o'chirildi`, () => {
        mut((x) => ({ ...x, sections: x.sections.map((s) => (s._k === f.s._k ? { ...s, questions: [...s.questions.slice(0, f.qi), f.q, ...s.questions.slice(f.qi)] } : s)) }));
        setSel({ kind: 'q', k });
      });
    },
    moveQ: (k, d) =>
      mut((x) => {
        const f = findQ(k, x);
        if (!f) return x;
        const secs = x.sections.map((s) => ({ ...s, questions: [...s.questions] }));
        const arr = secs[f.si].questions;
        const j = f.qi + d;
        if (j >= 0 && j < arr.length) {
          [arr[f.qi], arr[j]] = [arr[j], arr[f.qi]];
        } else {
          // Blok chegarasida — qo'shni blokka o'tadi.
          const ns = f.si + d;
          if (ns < 0 || ns >= secs.length) return x;
          arr.splice(f.qi, 1);
          if (d < 0) secs[ns].questions.push(f.q);
          else secs[ns].questions.unshift(f.q);
        }
        return { ...x, sections: secs };
      }),
    dropQ: (k, to: DropTarget) =>
      mut((x) => {
        const f = findQ(k, x);
        if (!f || to.qk === k) return x;
        const without = removeQ(x, k);
        return {
          ...without,
          sections: without.sections.map((s) => {
            if (s._k !== to.sk) return s;
            const i = to.qk ? s.questions.findIndex((q) => q._k === to.qk) : -1;
            const at = to.pos === 'start' || i < 0 ? 0 : to.pos === 'before' ? i : i + 1;
            return { ...s, questions: [...s.questions.slice(0, at), f.q, ...s.questions.slice(at)] };
          }),
        };
      }),
    addS: () => {
      const s = blankSection(t.sections.length + 1);
      mut((x) => ({ ...x, sections: [...x.sections, s] }));
      select({ kind: 'block', k: s._k });
    },
    delS: (k) => {
      const si = t.sections.findIndex((s) => s._k === k);
      if (si < 0) return;
      if (t.sections.length <= 1) return toast.error("Testda kamida bitta blok bo'lishi kerak");
      const s = t.sections[si];
      mut((x) => ({ ...x, sections: x.sections.filter((y) => y._k !== k) }));
      setSel({ kind: 'test' });
      toast.undo(`«${s.title}» bloki${s.questions.length ? ` (${s.questions.length} savol)` : ''} o'chirildi`, () => {
        mut((x) => ({ ...x, sections: [...x.sections.slice(0, si), s, ...x.sections.slice(si)] }));
        setSel({ kind: 'block', k });
      });
    },
    moveS: (k, d) =>
      mut((x) => {
        const i = x.sections.findIndex((s) => s._k === k);
        const j = i + d;
        if (i < 0 || j < 0 || j >= x.sections.length) return x;
        const secs = [...x.sections];
        [secs[i], secs[j]] = [secs[j], secs[i]];
        return { ...x, sections: secs };
      }),
    save,
    publish: async () => {
      if (dirtyRef.current && !(await save())) return;
      try {
        await api(`/tests/${t.id}/publish`, { body: {} });
        setServerErrs([]);
        mut((x) => ({ ...x, status: 'published' }));
        toast.ok('Nashr qilindi');
      } catch (e) {
        setServerErrs(e instanceof ApiError && Array.isArray(e.details) ? (e.details as string[]) : [(e as Error).message]);
        toast.error(e);
      }
    },
    unpublish: async () => {
      try {
        await api(`/tests/${t.id}/unpublish`, { body: {} });
        mut((x) => ({ ...x, status: 'draft' }));
        toast.ok("Nashrdan olindi — o'quvchilarga ko'rinmaydi");
      } catch (e) {
        toast.error(e);
      }
    },
    remove: async () => {
      if (!(await confirmDialog({ title: `«${t.title}» o'chirilsinmi?`, text: "Test, uning bloklari va savollari butunlay o'chadi. Buni qaytarib bo'lmaydi.", ok: "O'chirish", danger: true }))) return;
      try {
        await api(`/tests/${t.id}`, { method: 'DELETE' });
        leave.dirty = () => false;
        dirtyRef.current = false;
        toast.ok("Test o'chirildi");
        nav('/tests');
      } catch (e) {
        toast.error(e);
      }
    },
    saving,
    dirty,
    savedAt,
    mode,
    setMode,
    analysis: { ...an, reload: loadAnalysis },
    selectById: (qid) => {
      const q = findById(t, qid);
      if (!q) return false;
      select({ kind: 'q', k: q._k });
      scrollOutline();
      return true;
    },
    openAi: (sk) => setAiSk(sk),
    openTts: (sk) => setTtsSk(sk),
  };

  // Tanlangan savol/blok yo'qolgan bo'lsa — test sozlamalari ko'rsatiladi.
  const selValid = sel.kind === 'test' || (sel.kind === 'q' ? !!findQ(sel.k) : t.sections.some((s) => s._k === sel.k));
  const view: Ed = selValid ? ed : { ...ed, sel: { kind: 'test' } };

  return (
    <>
      <div className={`ed${mode === 'analysis' ? ' ed-an' : ''}`}>
        <Outline ed={view} />
        <div className="ed-cv">
          {mode === 'analysis' ? (
            <AnalysisCanvas ed={view} />
          ) : view.sel.kind === 'q' ? (
            <QuestionCanvas key={view.sel.k} ed={view} k={view.sel.k} />
          ) : view.sel.kind === 'block' ? (
            <BlockCanvas key={view.sel.k} ed={view} k={view.sel.k} />
          ) : (
            <TestCanvas ed={view} />
          )}
        </div>
        {mode !== 'analysis' && <Side ed={view} />}
      </div>
      <AiModal ed={view} sk={aiSk} onClose={() => setAiSk(null)} generate={generate} />
      <TtsModal ed={view} sk={ttsSk} onClose={() => setTtsSk(null)} run={tts} />
    </>
  );
}
