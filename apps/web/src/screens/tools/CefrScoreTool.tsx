/**
 * CEFR Multilevel ball kalkulyatori (/kalkulyator/cefr-ball, /ru/kalkulyator/cefr-ball): Listening / Reading
 * to'g'ri javoblari (cefrListeningReadingScore) + Writing / Speaking 0–75 → cefrOverall → cefrLevel, daraja chizig'i.
 */
import { useId, useState } from 'react';
import { CEFR_LEVELS, type CefrLevel } from '@marra/shared';
import { cefrBarPct, cefrCalc } from './calc';
import { Stepper, type Lang } from './ui';

type Key = 'listening' | 'reading' | 'writing' | 'speaking';
const NAME: Record<Key, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };

const LEVEL_LABEL: Record<Lang, Record<CefrLevel, string>> = {
  uz: { C1: 'C1', B2: 'B2', B1: 'B1', A2: 'B1 dan past' },
  ru: { C1: 'C1', B2: 'B2', B1: 'B1', A2: 'Ниже B1' },
};
/** Chiziq chapdan o'ngga: B1 dan past → C1. */
const BAR = [...CEFR_LEVELS].sort((a, b) => a.min - b.min);

const T = {
  uz: {
    inputs: "Bo'lim natijalari",
    rawHint: "To'g'ri javoblar, 35 dan",
    scoreHint: 'Ball, 0–75',
    result: 'Natija',
    overall: 'Umumiy ball',
    level: 'Daraja',
    levelBar: 'Daraja shkalasi',
    approx: 'Listening va Reading balli taxminiy: rasmiy test Rasch modelini ishlatadi va qat\'iy jadval yo\'q.',
    formula: "O'rtacha",
    noCert: "38 dan past natijada sertifikat berilmaydi.",
    toNext: (n: number, lvl: string) => `${lvl} darajasigacha yana ${n} ball.`,
  },
  ru: {
    inputs: 'Результаты по частям',
    rawHint: 'Правильные ответы из 35',
    scoreHint: 'Балл, 0–75',
    result: 'Результат',
    overall: 'Общий балл',
    level: 'Уровень',
    levelBar: 'Шкала уровней',
    approx: 'Баллы Listening и Reading примерные: официальный тест использует модель Раша, фиксированной таблицы нет.',
    formula: 'Среднее',
    noCert: 'При результате ниже 38 сертификат не выдаётся.',
    toNext: (n: number, lvl: string) => `До уровня ${lvl} не хватает ${n} балл${n % 10 === 1 && n % 100 !== 11 ? '' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'а' : 'ов'}.`,
  },
};

export function CefrScoreTool({ lang }: { lang: 'uz' | 'ru' }) {
  const t = T[lang];
  const uid = useId();
  const [lRaw, setL] = useState(22);
  const [rRaw, setR] = useState(22);
  const [w, setW] = useState(50);
  const [s, setS] = useState(50);
  const c = cefrCalc(lRaw, rRaw, w, s);
  const next = BAR.find((l) => l.min > c.overall);

  const rows: { k: Key; raw: boolean; value: number; set: (v: number) => void; score: number }[] = [
    { k: 'listening', raw: true, value: lRaw, set: setL, score: c.listening },
    { k: 'reading', raw: true, value: rRaw, set: setR, score: c.reading },
    { k: 'writing', raw: false, value: w, set: setW, score: c.writing },
    { k: 'speaking', raw: false, value: s, set: setS, score: c.speaking },
  ];

  return (
    <div className="tc" lang={lang}>
      <div className="tc-calc">
        <section className="tc-card" aria-labelledby={`${uid}-in`}>
          <h2 className="tc-card-h" id={`${uid}-in`}>{t.inputs}</h2>
          {rows.map((r) => {
            const id = `${uid}-${r.k}`;
            return (
              <div className="tc-row" key={r.k}>
                <div className="tc-row-h">
                  <label className="tc-name" htmlFor={id}>{NAME[r.k]}</label>
                  <span className="tc-sub" id={`${id}-h`}>
                    {r.raw ? (
                      <>
                        {t.rawHint} <span className="tc-mini">≈ {r.score}</span>
                      </>
                    ) : (
                      t.scoreHint
                    )}
                  </span>
                </div>
                <Stepper id={id} name={NAME[r.k]} lang={lang} value={r.value} min={0} max={r.raw ? 35 : 75} onChange={r.set} describedBy={`${id}-h`} />
              </div>
            );
          })}
        </section>

        <section className="tc-res" aria-labelledby={`${uid}-res`}>
          <h2 className="tc-card-h" id={`${uid}-res`}>{t.result}</h2>
          <div aria-live="polite" aria-atomic="true">
            <div className="tc-big">
              <span className="tc-big-l">
                {t.overall}
                <span className="tc-lvl-name">
                  {t.level}: <b>{LEVEL_LABEL[lang][c.level]}</b>
                </span>
              </span>
              <span className="tc-big-n mk-swipe">{c.overall}</span>
            </div>
            <p className="tc-formula">
              {t.formula}: ({c.listening} + {c.reading} + {c.writing} + {c.speaking}) / 4 = <b>{fmt1((c.listening + c.reading + c.writing + c.speaking) / 4)}</b> → <b>{c.overall}</b>
            </p>
            <p className="tc-note">{next ? t.toNext(next.min - c.overall, LEVEL_LABEL[lang][next.level]) : null}{c.level === 'A2' ? ` ${t.noCert}` : null}</p>
          </div>

          <div className="tc-lvl" role="img" aria-label={`${t.levelBar}: ${c.overall} / 75, ${LEVEL_LABEL[lang][c.level]}`}>
            <div className="tc-lvl-track">
              {BAR.map((l) => (
                <span key={l.level} className={`tc-lvl-seg${l.level === c.level ? ' on' : ''}`} style={{ flexGrow: (l.level === 'C1' ? 75 : l.max + 1) - l.min }} />
              ))}
              <span className="tc-lvl-mark" style={{ left: `${cefrBarPct(c.overall)}%` }} />
            </div>
            <div className="tc-lvl-lbl">
              {BAR.map((l) => (
                <span key={l.level} className={l.level === c.level ? 'on' : undefined} style={{ flexGrow: (l.level === 'C1' ? 75 : l.max + 1) - l.min }}>
                  <b>{LEVEL_LABEL[lang][l.level]}</b>
                  <small>
                    {l.min}–{l.max}
                  </small>
                </span>
              ))}
            </div>
          </div>

          <ul className="tc-chips tc-chips-4">
            {rows.map((r) => (
              <li className="tc-chip" key={r.k}>
                <span>{NAME[r.k]}</span>
                <b>{r.score}</b>
              </li>
            ))}
          </ul>
          <p className="tc-fine">{t.approx}</p>
        </section>
      </div>
      <CefrExplain lang={lang} />
    </div>
  );
}

/** 53.5 → «53.5», 54 → «54». */
const fmt1 = (n: number) => String(Math.round(n * 100) / 100);

// ───────────────────────────── izoh (SEO) ─────────────────────────────

/** Rasmiy hujjatdagi taxminiy to'g'ri javoblar oralig'i (35 dan). */
const RAW_RANGE: Record<CefrLevel, string> = { C1: '28–35', B2: '18–27', B1: '10–17', A2: '0–9' };

function LevelTable({ lang }: { lang: Lang }) {
  const ru = lang === 'ru';
  return (
    <div className="tc-tw">
      <table className="tc-tbl">
        <caption>{ru ? 'Уровни CEFR Multilevel' : 'CEFR Multilevel darajalari'}</caption>
        <thead>
          <tr>
            <th scope="col">{ru ? 'Уровень' : 'Daraja'}</th>
            <th scope="col">{ru ? 'Общий балл' : 'Umumiy ball'}</th>
            <th scope="col">{ru ? 'Верных в L/R из 35 (примерно)' : "L/R: to'g'ri javoblar, 35 dan (taxminan)"}</th>
          </tr>
        </thead>
        <tbody>
          {CEFR_LEVELS.map((l) => (
            <tr key={l.level}>
              <th scope="row">{LEVEL_LABEL[lang][l.level]}</th>
              <td>
                {l.min}–{l.max}
              </td>
              <td>{RAW_RANGE[l.level]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CefrExplain({ lang }: { lang: Lang }) {
  const ex = cefrCalc(22, 22, 50, 50);
  const sum = ex.listening + ex.reading + ex.writing + ex.speaking;
  if (lang === 'ru')
    return (
      <section className="tc-ex">
        <h2>Как считается</h2>
        <p>
          CEFR Multilevel («многоуровневый тест») — экзамен по английскому языку, который проводит Агентство по оценке знаний и навыков. Четыре навыка — Listening, Reading, Writing и Speaking —
          оцениваются каждый по шкале от 0 до 75. Общий результат — среднее четырёх баллов, и уровень определяется именно по нему.
        </p>
        <p>
          Listening (6 частей, 35 вопросов) и Reading (5 частей, 35 вопросов) оцениваются по модели Раша: балл зависит не только от числа правильных ответов, но и от сложности вопросов. Поэтому
          официальной таблицы «ответы → балл» нет, и она меняется от варианта к варианту. В официальном документе для каждого уровня указан примерный диапазон правильных ответов; калькулятор
          считает балл линейно внутри этих диапазонов. Результат Listening и Reading — оценочный.
        </p>
        <LevelTable lang={lang} />
        <p>
          Writing (3 задания) и Speaking (8 вопросов в 4 частях) оценивают экзаменаторы по критериям, затем балл переводится в шкалу 0–75. Если вы знаете эти баллы или получили их на пробном
          тесте, введите их напрямую.
        </p>
        <p>
          Шкала заканчивается на 75, потому что в тесте нет заданий уровня C2: 65 баллов и выше — это C1. При общем балле ниже 38 сертификат не выдаётся. Калькулятор округляет среднее до целого.
          Например: ({ex.listening} + {ex.reading} + {ex.writing} + {ex.speaking}) / 4 = {fmt1(sum / 4)} → {ex.overall}, это уровень {LEVEL_LABEL.ru[ex.level]}.
        </p>
      </section>
    );
  return (
    <section className="tc-ex">
      <h2>Qanday hisoblanadi</h2>
      <p>
        CEFR Multilevel (ko'p darajali test) — Bilim va malakalarni baholash agentligi o'tkazadigan ingliz tili imtihoni. To'rt ko'nikma — Listening, Reading, Writing va Speaking — har biri 0
        dan 75 gacha baholanadi. Umumiy natija — to'rt ballning o'rtachasi, daraja aynan shu o'rtacha bo'yicha beriladi.
      </p>
      <p>
        Listening (6 qism, 35 savol) va Reading (5 qism, 35 savol) Rasch modeli bilan baholanadi: ball faqat to'g'ri javoblar soniga emas, savollarning qiyinligiga ham bog'liq. Shuning uchun
        rasmiy «to'g'ri javob → ball» jadvali yo'q va u har variantda farq qiladi. Rasmiy hujjatda har daraja uchun taxminiy to'g'ri javoblar oralig'i berilgan; kalkulyator ballni shu oraliqlar
        ichida chiziqli hisoblaydi. Listening va Reading natijasi taxminiy.
      </p>
      <LevelTable lang={lang} />
      <p>
        Writing (3 topshiriq) va Speaking (4 qismda 8 savol) imtihonchilar tomonidan mezonlar bo'yicha baholanadi, so'ng 0–75 shkalaga o'tkaziladi. Bu ballarni bilsangiz yoki mock testda olgan
        bo'lsangiz, to'g'ridan-to'g'ri kiriting.
      </p>
      <p>
        Shkala 75 da tugaydi, chunki testda C2 darajadagi topshiriqlar yo'q: 65 va undan yuqori ball — C1. Umumiy ball 38 dan past bo'lsa, sertifikat berilmaydi. Kalkulyator o'rtachani butun
        songacha yaxlitlaydi. Masalan: ({ex.listening} + {ex.reading} + {ex.writing} + {ex.speaking}) / 4 = {fmt1(sum / 4)} → {ex.overall}, bu {LEVEL_LABEL.uz[ex.level]} darajasi.
      </p>
    </section>
  );
}
