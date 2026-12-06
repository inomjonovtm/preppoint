import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppConfig, ExamCode, Me } from '@marra/shared';
import { api, authInitData, getConfig, login, webSession } from './api';
import { startParam } from './telegram';

interface Session {
  me: Me;
  config: AppConfig;
  refresh: () => Promise<Me>;
  /** Bosh sahifadagi tanlangan imtihon — butun ilova urg'u rangi shundan. */
  exam: ExamCode;
  setExam: (e: ExamCode) => void;
  /** Ochilish parametri (bot havolasi): result_<id> va h.k. — bir marta o'qiladi. */
  takeStart: () => string | null;
}
const Ctx = createContext<Session | null>(null);

type Boot = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'ready'; me: Me; config: AppConfig };

export function useBoot(): [Boot, () => void] {
  const [boot, setBoot] = useState<Boot>({ state: 'loading' });
  const run = useCallback(() => {
    setBoot({ state: 'loading' });
    // Telegram ichida — initData bilan kirish; brauzerda — saqlangan sessiya tokeni (401 bo'lsa api.ts uni o'chiradi
    // va App landing sahifaga qaytadi)
    const me = authInitData() ? login().then((a) => a.user) : webSession();
    Promise.all([me, getConfig()])
      .then(([user, config]) => setBoot({ state: 'ready', me: user, config }))
      .catch((e: Error & { code?: string }) => setBoot({ state: 'error', message: e.message, code: e.code ?? 'error' }));
  }, []);
  useEffect(run, [run]);
  return [boot, run];
}

const EXAM_KEY = 'marra.exam';

export function SessionProvider({ me: initial, config, children }: { me: Me; config: AppConfig; children: ReactNode }) {
  const [me, setMe] = useState(initial);
  const [exam, setExamState] = useState<ExamCode>(() => {
    try {
      const v = localStorage.getItem(EXAM_KEY);
      if ((v === 'sat' || v === 'ielts' || v === 'milliy' || v === 'cefr') && initial.goals.some((g) => g.examCode === v)) return v;
    } catch {
      /* noop */
    }
    return initial.goals[0]?.examCode ?? 'sat';
  });
  const [start, setStart] = useState<string | null>(() => startParam());
  const setExam = (e: ExamCode) => {
    setExamState(e);
    try {
      localStorage.setItem(EXAM_KEY, e);
    } catch {
      /* noop */
    }
  };
  useEffect(() => {
    document.documentElement.dataset.exam = exam;
  }, [exam]);
  const refresh = useCallback(async () => {
    const m = await api<Me>('/me');
    setMe(m);
    return m;
  }, []);
  const takeStart = () => {
    const s = start;
    setStart(null);
    return s;
  };
  return <Ctx.Provider value={{ me, config, refresh, exam, setExam, takeStart }}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const c = useContext(Ctx);
  if (!c) throw new Error('SessionProvider yo\'q');
  return c;
}
