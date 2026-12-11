/**
 * SAT ball kalkulyatori (/kalkulyator/sat-ball, /ru/kalkulyator/sat-ball): modullar bo'yicha to'g'ri javoblar →
 * 2-modul yo'li (satRoute, SAT_ROUTING_DEFAULT) → yo'l jadvali (satPathTable, scaleScore) → satTotal. Taxminiy.
 */
import { useId, useState } from 'react';
import { SAT_ROUTING_DEFAULT, type ModuleVariant } from '@marra/shared';
import { SAT_MODULE_Q, satCalc, satNeeded, satSectionScore, satSplitTarget, type SatSection, type SatSectionCalc } from './calc';
import { Stepper, type Lang } from './ui';

const SEC_NAME: Record<SatSection, string> = { rw: 'Reading & Writing', math: 'Math' };

const T = {
  uz: {
    m1: '1-modul',
    m2: '2-modul',
    correctOf: (q: number) => `To'g'ri javoblar: 0–${q}`,
    path: (p: ModuleVariant) => (p === 'hard' ? 'qiyin' : 'oson'),
    routeNote: (p: ModuleVariant, thr: number) =>
      p === 'hard' ? `1-modulda ${thr}+ to'g'ri — 2-modul qiyin deb olindi` : `1-modulda ${thr} dan kam — 2-modul oson deb olindi (bu yo'lda ball 600 atrofida to'xtaydi)`,
    pathLabel: '2-modul',
    result: 'Natija',
    total: 'Umumiy ball',
    est: 'taxminiy',
    estNote: "Rasmiy jadval yo'q: Digital SAT ballni IRT modeli bilan chiqaradi, shuning uchun natija taxminiy.",
    paths: (rw: string, m: string) => `Faraz qilingan yo'l: RW — ${rw}, Math — ${m}`,
    target: 'Maqsad ball',
    need: (rw: number, m: number) => `Taxminan: RW'da ${rw} ta (54 dan) va Math'da ${m} ta (44 dan) to'g'ri javob, bo'limlarga teng bo'lganda.`,
  },
  ru: {
    m1: 'Модуль 1',
    m2: 'Модуль 2',
    correctOf: (q: number) => `Верных ответов: 0–${q}`,
    path: (p: ModuleVariant) => (p === 'hard' ? 'сложный' : 'лёгкий'),
    routeNote: (p: ModuleVariant, thr: number) =>
      p === 'hard' ? `В модуле 1 ${thr}+ верных — считаем, что модуль 2 сложный` : `В модуле 1 меньше ${thr} — считаем, что модуль 2 лёгкий (здесь балл останавливается около 600)`,
    pathLabel: 'Модуль 2',
    result: 'Результат',
    total: 'Общий балл',
    est: 'примерно',
    estNote: 'Официальной таблицы нет: Digital SAT считает балл по модели IRT, поэтому результат примерный.',
    paths: (rw: string, m: string) => `Предполагаемый путь: RW — ${rw}, Math — ${m}`,
    target: 'Целевой балл',
    need: (rw: number, m: number) => `Примерно: ${rw} верных в RW (из 54) и ${m} в Math (из 44), если поровну между разделами.`,
  },
};

export function SatScoreTool({ lang }: { lang: 'uz' | 'ru' }) {
  const t = T[lang];
  const uid = useId();
  const [rw1, setRw1] = useState(18);
  const [rw2, setRw2] = useState(15);
  const [m1, setM1] = useState(14);
  const [m2, setM2] = useState(12);
  const [target, setTarget] = useState(1400);
  const calc = satCalc(rw1, rw2, m1, m2);
  const split = satSplitTarget(target);
  const needRw = satNeeded('rw', split.rw);
  const needM = satNeeded('math', split.math);

  const section = (key: SatSection, c: SatSectionCalc, a: number, setA: (v: number) => void, b: number, setB: (v: number) => void) => {
    const q = SAT_MODULE_Q[key];
    const id = `${uid}-${key}`;
    return (
      <section className="tc-card" aria-labelledby={`${id}-h`} key={key}>
        <div className="tc-card-top">
          <h2 className="tc-card-h" id={`${id}-h`}>{SEC_NAME[key]}</h2>
          <span className="tc-score-pill">{c.score}</span>
        </div>
        <div className="tc-row">
          <div className="tc-row-h">
            <label className="tc-name" htmlFor={`${id}-1`}>{t.m1}</label>
            <span className="tc-sub" id={`${id}-1h`}>{t.correctOf(q)}</span>
          </div>
          <Stepper id={`${id}-1`} name={`${SEC_NAME[key]}, ${t.m1}`} lang={lang} value={a} min={0} max={q} onChange={setA} describedBy={`${id}-1h`} />
        </div>
        <div className="tc-row">
          <div className="tc-row-h">
            <label className="tc-name" htmlFor={`${id}-2`}>
              {t.m2} <span className={`tc-path ${c.route}`}>{t.path(c.route)}</span>
            </label>
            <span className="tc-sub" id={`${id}-2h`}>{t.correctOf(q)}</span>
          </div>
          <Stepper id={`${id}-2`} name={`${SEC_NAME[key]}, ${t.m2}`} lang={lang} value={b} min={0} max={q} onChange={setB} describedBy={`${id}-2h`} />
        </div>
        <p className="tc-route">{t.routeNote(c.route, c.threshold)}</p>
      </section>
    );
  };

  return (
    <div className="tc" lang={lang}>
      <div className="tc-calc">
        <div className="tc-stack">
          {section('rw', calc.rw, rw1, setRw1, rw2, setRw2)}
          {section('math', calc.math, m1, setM1, m2, setM2)}
        </div>

        <section className="tc-res" aria-labelledby={`${uid}-res`}>
          <h2 className="tc-card-h" id={`${uid}-res`}>{t.result}</h2>
          <div aria-live="polite" aria-atomic="true">
            <div className="tc-big">
              <span className="tc-big-l">
                {t.total} <span className="tc-pill">{t.est}</span>
              </span>
              <span className="tc-big-n mk-swipe">{calc.total}</span>
            </div>
            <ul className="tc-chips tc-chips-2">
              <li className="tc-chip">
                <span>Reading & Writing</span>
                <b>{calc.rw.score}</b>
                <small>200–800</small>
              </li>
              <li className="tc-chip">
                <span>Math</span>
                <b>{calc.math.score}</b>
                <small>200–800</small>
              </li>
            </ul>
            <p className="tc-note">{t.paths(t.path(calc.rw.route), t.path(calc.math.route))}</p>
          </div>
          <div className="tc-target">
            <div className="tc-row tc-row-flat">
              <div className="tc-row-h">
                <label className="tc-name" htmlFor={`${uid}-t`}>{t.target}</label>
                <span className="tc-sub">400–1600</span>
              </div>
              <Stepper id={`${uid}-t`} name={t.target} lang={lang} value={target} min={400} max={1600} step={10} onChange={setTarget} describedBy={`${uid}-tn`} />
            </div>
            <p className="tc-note" id={`${uid}-tn`} aria-live="polite">
              {needRw && needM ? t.need(needRw.raw, needM.raw) : null}
            </p>
          </div>
          <p className="tc-fine">{t.estNote}</p>
        </section>
      </div>
      <SatExplain lang={lang} />
    </div>
  );
}

// ───────────────────────────── izoh (SEO) ─────────────────────────────

const ANCHOR_RAW = [18, 27, 36, 44, 50, 54];
/** Oson yo'l faqat 1-modul chegaradan past bo'lganda: jami ≤ chegara − 1 + 27. */
const easyMax = (s: SatSection) => SAT_ROUTING_DEFAULT[s] - 1 + SAT_MODULE_Q[s];

function StructureTable({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  const rows: [string, string, number, number][] = [
    ['Reading & Writing', ru ? 'Модуль 1' : '1-modul', 27, 32],
    ['Reading & Writing', ru ? 'Модуль 2' : '2-modul', 27, 32],
    ['Math', ru ? 'Модуль 1' : '1-modul', 22, 35],
    ['Math', ru ? 'Модуль 2' : '2-modul', 22, 35],
  ];
  return (
    <div className="tc-tw">
      <table className="tc-tbl">
        <caption>{ru ? 'Структура Digital SAT' : 'Digital SAT tuzilishi'}</caption>
        <thead>
          <tr>
            <th scope="col">{ru ? 'Раздел' : "Bo'lim"}</th>
            <th scope="col">{ru ? 'Модуль' : 'Modul'}</th>
            <th scope="col">{ru ? 'Вопросы' : 'Savollar'}</th>
            <th scope="col">{ru ? 'Время' : 'Vaqt'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([s, m, q, min]) => (
            <tr key={s + m}>
              <td>{s}</td>
              <td>{m}</td>
              <td>{q}</td>
              <td>{ru ? `${min} мин` : `${min} daqiqa`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AnchorTable({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  return (
    <div className="tc-tw">
      <table className="tc-tbl">
        <caption>{ru ? 'Reading & Writing: правильные ответы → примерный балл в нашей модели' : "Reading & Writing: to'g'ri javoblar → bizning modeldagi taxminiy ball"}</caption>
        <thead>
          <tr>
            <th scope="col">{ru ? 'Верных из 54' : "To'g'ri (54 dan)"}</th>
            <th scope="col">{ru ? 'Сложный модуль 2' : 'Qiyin 2-modul'}</th>
            <th scope="col">{ru ? 'Лёгкий модуль 2' : 'Oson 2-modul'}</th>
          </tr>
        </thead>
        <tbody>
          {ANCHOR_RAW.map((r) => (
            <tr key={r}>
              <th scope="row">{r}</th>
              <td>{r >= SAT_ROUTING_DEFAULT.rw ? satSectionScore('rw', r, 'hard') : '—'}</td>
              <td>{r <= easyMax('rw') ? satSectionScore('rw', r, 'easy') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SatExplain({ lang }: { lang: Lang }) {
  if (lang === 'ru')
    return (
      <section className="tc-ex">
        <h2>Как считается</h2>
        <p>
          Digital SAT состоит из двух разделов: Reading and Writing (RW) и Math. Каждый раздел — это два модуля: в модуле RW 27 вопросов на 32 минуты, в модуле Math — 22 вопроса на 35 минут. В
          каждом модуле 2 вопроса пробные: они не влияют на балл и никак не отмечены.
        </p>
        <StructureTable lang={lang} />
        <p>
          Тест адаптивный. Модуль 1 одинаковый для всех, а модуль 2 становится сложнее или легче в зависимости от результата модуля 1. Разделы маршрутизируются отдельно: результат RW не влияет на
          Math. Каждый раздел оценивается от 200 до 800, общий балл — их сумма, от 400 до 1600, с шагом 10.
        </p>
        <p>
          College Board не публикует таблицу перевода правильных ответов в баллы. Балл считается по модели IRT с учётом сложности каждого вопроса, поэтому одинаковое число верных ответов может дать
          разный результат. Калькулятор использует примерную модель: если в модуле 1 не меньше {SAT_ROUTING_DEFAULT.rw} верных в RW или {SAT_ROUTING_DEFAULT.math} в Math, считаем модуль 2 сложным
          (официальный порог не опубликован). На сложном пути раздел может дойти до 800, на лёгком в нашей модели останавливается около 600 — оценки этого потолка в разных источниках расходятся.
        </p>
        <AnchorTable lang={lang} />
        <p>
          Для Math используется та же шкала, пересчитанная на 44 вопроса. Ориентиры College Board для готовности к колледжу — 480 в RW и 530 в Math. Самую точную оценку дают официальные пробные
          тесты в приложении Bluebook: там применяется настоящая IRT-модель.
        </p>
      </section>
    );
  return (
    <section className="tc-ex">
      <h2>Qanday hisoblanadi</h2>
      <p>
        Digital SAT ikki bo'limdan iborat: Reading and Writing (RW) va Math. Har bo'lim ikki moduldan tuzilgan: RW modulida 27 ta savol (32 daqiqa), Math modulida 22 ta savol (35 daqiqa). Har
        modulda 2 ta savol sinov savoli — ular ballga kirmaydi va qaysi ekani ko'rsatilmaydi.
      </p>
      <StructureTable lang={lang} />
      <p>
        Test adaptiv. 1-modul hamma uchun bir xil, 2-modul esa 1-moduldagi natijaga qarab qiyinroq yoki osonroq bo'ladi. Bo'limlar alohida yo'naltiriladi: RW natijasi Math'ga ta'sir qilmaydi. Har
        bo'lim 200 dan 800 gacha baholanadi, umumiy ball — ularning yig'indisi, 400 dan 1600 gacha, 10 ball qadam bilan.
      </p>
      <p>
        College Board to'g'ri javoblarni ballga o'tkazish jadvalini e'lon qilmaydi. Ball IRT modeli bilan, har bir savolning qiyinligini hisobga olib chiqariladi, shuning uchun bir xil sondagi
        to'g'ri javob turli ball berishi mumkin. Kalkulyator taxminiy model ishlatadi: 1-modulda RW'da kamida {SAT_ROUTING_DEFAULT.rw} ta yoki Math'da kamida {SAT_ROUTING_DEFAULT.math} ta to'g'ri
        bo'lsa, 2-modulni qiyin deb olamiz (rasmiy chegara e'lon qilinmagan). Qiyin yo'lda bo'lim 800 gacha chiqishi mumkin, oson yo'lda bizning modelda 600 atrofida to'xtaydi — bu chegarani turli
        manbalar turlicha baholaydi.
      </p>
      <AnchorTable lang={lang} />
      <p>
        Math uchun ham xuddi shu shkala 44 savolga moslab ishlatiladi. College Board'ning kollejga tayyorlik ko'rsatkichlari — RW'da 480, Math'da 530. Eng aniq bahoni Bluebook ilovasidagi rasmiy
        mashq testlari beradi: ularda haqiqiy IRT modeli qo'llanadi.
      </p>
    </section>
  );
}
