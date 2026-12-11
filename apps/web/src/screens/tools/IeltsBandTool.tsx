/**
 * IELTS band kalkulyatori (/kalkulyator/ielts-band, /ru/kalkulyator/ielts-band): to'rt bo'lim bandi yoki
 * Listening / Reading uchun to'g'ri javoblar soni → overall band (ieltsOverall, ieltsBandFromRaw — @marra/shared).
 */
import { useId, useState } from 'react';
import { fmtBand, fmtMean, ieltsCalc, ieltsRawBand, ieltsRawForBand, type IeltsSkill, type ReadingVariant, type RoundingCase } from './calc';
import { Seg, Stepper, type Lang } from './ui';

const SKILLS: IeltsSkill[] = ['listening', 'reading', 'writing', 'speaking'];
const NAME: Record<IeltsSkill, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const SHORT: Record<IeltsSkill, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };

const T = {
  uz: {
    inputs: 'Bo\'lim ballari',
    bandHint: 'Band 0–9, qadam 0.5',
    rawHint: 'To\'g\'ri javoblar, 40 dan',
    mode: 'Kiritish usuli',
    modeBand: 'Band',
    modeRaw: 'To\'g\'ri javoblar',
    variant: 'Reading turi',
    academic: 'Academic',
    general: 'General',
    examiner: 'Imtihonchi baholaydi',
    result: 'Natija',
    overall: 'Overall band',
    mean: 'O\'rtacha',
    approx: 'Listening va Reading uchun to\'g\'ri javoblardan chiqqan band taxminiy: jadval test variantiga qarab biroz o\'zgaradi.',
    round: (c: RoundingCase, m: string, o: string) =>
      c === 'exact'
        ? `O'rtacha ${m} — yaxlitlash shart emas.`
        : c === 'q25'
          ? `O'rtacha ${m} → ${o}: .25 bilan tugagani uchun yuqoriga, yarim bandga yaxlitlanadi.`
          : c === 'q75'
            ? `O'rtacha ${m} → ${o}: .75 bilan tugagani uchun keyingi butun bandga yaxlitlanadi.`
            : `O'rtacha ${m} → ${o}: eng yaqin yarim bandga ${c === 'up' ? 'yuqoriga' : 'pastga'} yaxlitlanadi.`,
  },
  ru: {
    inputs: 'Баллы по частям',
    bandHint: 'Band 0–9, шаг 0.5',
    rawHint: 'Правильные ответы из 40',
    mode: 'Способ ввода',
    modeBand: 'Band',
    modeRaw: 'Правильные ответы',
    variant: 'Тип Reading',
    academic: 'Academic',
    general: 'General',
    examiner: 'Оценивает экзаменатор',
    result: 'Результат',
    overall: 'Overall band',
    mean: 'Среднее',
    approx: 'Band по числу правильных ответов в Listening и Reading примерный: таблица немного меняется от версии теста.',
    round: (c: RoundingCase, m: string, o: string) =>
      c === 'exact'
        ? `Среднее ${m} — округлять не нужно.`
        : c === 'q25'
          ? `Среднее ${m} → ${o}: оканчивается на .25, поэтому округляется вверх до половины балла.`
          : c === 'q75'
            ? `Среднее ${m} → ${o}: оканчивается на .75, поэтому округляется вверх до целого балла.`
            : `Среднее ${m} → ${o}: округляется до ближайшей половины балла ${c === 'up' ? 'вверх' : 'вниз'}.`,
  },
};

type Mode = 'band' | 'raw';
type RawSkill = 'listening' | 'reading';

export function IeltsBandTool({ lang }: { lang: 'uz' | 'ru' }) {
  const t = T[lang];
  const uid = useId();
  const [bands, setBands] = useState<Record<IeltsSkill, number>>({ listening: 6.5, reading: 6.5, writing: 6.5, speaking: 6.5 });
  const [mode, setMode] = useState<Record<RawSkill, Mode>>({ listening: 'band', reading: 'band' });
  const [raw, setRaw] = useState<Record<RawSkill, number>>({ listening: 26, reading: 27 });
  const [variant, setVariant] = useState<ReadingVariant>('academic');

  const bandOf = (s: IeltsSkill): number => (s === 'listening' || s === 'reading') && mode[s] === 'raw' ? ieltsRawBand(s, raw[s], variant) : bands[s];
  const eff = SKILLS.map(bandOf);
  const calc = ieltsCalc(eff);

  // usulni almashtirganda qiymat sakramasin: band ↔ shu bandga yetadigan eng kam to'g'ri javob
  const switchMode = (s: RawSkill, m: Mode) => {
    if (m === mode[s]) return;
    if (m === 'raw') setRaw((r) => ({ ...r, [s]: ieltsRawForBand(s, bands[s], variant) }));
    else setBands((b) => ({ ...b, [s]: ieltsRawBand(s, raw[s], variant) }));
    setMode((x) => ({ ...x, [s]: m }));
  };

  return (
    <div className="tc" lang={lang}>
      <div className="tc-calc">
        <section className="tc-card" aria-labelledby={`${uid}-in`}>
          <h2 className="tc-card-h" id={`${uid}-in`}>{t.inputs}</h2>
          {SKILLS.map((s) => {
            const id = `${uid}-${s}`;
            const canRaw = s === 'listening' || s === 'reading';
            const isRaw = canRaw && mode[s as RawSkill] === 'raw';
            return (
              <div className="tc-row" key={s}>
                <div className="tc-row-h">
                  <label className="tc-name" htmlFor={id}>{NAME[s]}</label>
                  <span className="tc-sub" id={`${id}-h`}>
                    {isRaw ? (
                      <>
                        {t.rawHint} <span className="tc-mini">= {fmtBand(bandOf(s))}</span>
                      </>
                    ) : canRaw ? (
                      t.bandHint
                    ) : (
                      `${t.bandHint} · ${t.examiner}`
                    )}
                  </span>
                </div>
                {isRaw ? (
                  <Stepper id={id} name={NAME[s]} lang={lang} value={raw[s as RawSkill]} min={0} max={40} onChange={(v) => setRaw((r) => ({ ...r, [s]: v }))} describedBy={`${id}-h`} />
                ) : (
                  <Stepper id={id} name={NAME[s]} lang={lang} value={bands[s]} min={0} max={9} step={0.5} onChange={(v) => setBands((b) => ({ ...b, [s]: v }))} describedBy={`${id}-h`} />
                )}
                {canRaw && (
                  <div className="tc-row-o">
                    <Seg
                      label={`${NAME[s]}: ${t.mode}`}
                      value={mode[s as RawSkill]}
                      options={[
                        { v: 'band', t: t.modeBand },
                        { v: 'raw', t: t.modeRaw },
                      ]}
                      onChange={(m) => switchMode(s as RawSkill, m)}
                    />
                    {s === 'reading' && isRaw && (
                      <Seg
                        label={t.variant}
                        value={variant}
                        options={[
                          { v: 'academic', t: t.academic },
                          { v: 'general', t: t.general },
                        ]}
                        onChange={setVariant}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section className="tc-res" aria-labelledby={`${uid}-res`}>
          <h2 className="tc-card-h" id={`${uid}-res`}>{t.result}</h2>
          <div aria-live="polite" aria-atomic="true">
            <div className="tc-big">
              <span className="tc-big-l">{t.overall}</span>
              <span className="tc-big-n mk-swipe">{fmtBand(calc.overall)}</span>
            </div>
            <p className="tc-formula">
              ({eff.map(fmtBand).join(' + ')}) / 4 = <b>{fmtMean(calc.mean)}</b> → <b>{fmtBand(calc.overall)}</b>
            </p>
            <p className="tc-note">{t.round(calc.rounding, fmtMean(calc.mean), fmtBand(calc.overall))}</p>
          </div>
          <ul className="tc-chips tc-chips-4">
            {SKILLS.map((s, i) => (
              <li className="tc-chip" key={s}>
                <span>{NAME[s]}</span>
                <b>{fmtBand(eff[i])}</b>
              </li>
            ))}
          </ul>
          {(mode.listening === 'raw' || mode.reading === 'raw') && <p className="tc-fine">{t.approx}</p>}
        </section>
      </div>
      <IeltsExplain lang={lang} />
    </div>
  );
}

// ───────────────────────────── izoh (SEO) ─────────────────────────────

/** IELTS rasmiy saytidagi uchta misol + bitta qo'shimcha (.375). */
const EXAMPLES: number[][] = [
  [6.5, 6.5, 5, 7],
  [4, 3.5, 4, 4],
  [6.5, 6.5, 5.5, 6],
  [7, 6.5, 6, 6],
];
const ANCHOR_BANDS = [4, 5, 6, 7, 8, 9];

function ExampleTable({ lang }: { lang: Lang }) {
  return (
    <div className="tc-tw">
      <table className="tc-tbl">
        <caption>{lang === 'ru' ? 'Примеры округления overall band' : 'Overall band yaxlitlash misollari'}</caption>
        <thead>
          <tr>
            {SKILLS.map((s) => (
              <th scope="col" key={s}>
                <abbr title={NAME[s]}>{SHORT[s]}</abbr>
              </th>
            ))}
            <th scope="col">{lang === 'ru' ? 'Среднее' : "O'rtacha"}</th>
            <th scope="col">Overall</th>
          </tr>
        </thead>
        <tbody>
          {EXAMPLES.map((row) => {
            const c = ieltsCalc(row);
            return (
              <tr key={row.join('-')}>
                {row.map((b, i) => (
                  <td key={i}>{fmtBand(b)}</td>
                ))}
                <td>{fmtMean(c.mean)}</td>
                <td>
                  <b>{fmtBand(c.overall)}</b>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AnchorTable({ lang }: { lang: Lang }) {
  return (
    <div className="tc-tw">
      <table className="tc-tbl">
        <caption>{lang === 'ru' ? 'Минимум правильных ответов из 40 для балла' : 'Band uchun kamida nechta to\'g\'ri javob kerak (40 dan)'}</caption>
        <thead>
          <tr>
            <th scope="col">Band</th>
            <th scope="col">Listening</th>
            <th scope="col">Academic Reading</th>
            <th scope="col">General Reading</th>
          </tr>
        </thead>
        <tbody>
          {ANCHOR_BANDS.map((b) => (
            <tr key={b}>
              <th scope="row">{fmtBand(b)}</th>
              <td>{ieltsRawForBand('listening', b, 'academic')}</td>
              <td>{ieltsRawForBand('reading', b, 'academic')}</td>
              <td>{ieltsRawForBand('reading', b, 'general')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IeltsExplain({ lang }: { lang: Lang }) {
  if (lang === 'ru')
    return (
      <section className="tc-ex">
        <h2>Как считается</h2>
        <p>
          В IELTS четыре части — Listening, Reading, Writing и Speaking. Каждая оценивается отдельно по шкале от 0 до 9 с шагом 0.5. Overall band — это среднее арифметическое четырёх баллов,
          округлённое до ближайшей половины балла.
        </p>
        <p>
          Официальное правило округления: если среднее оканчивается на <b>.25</b>, оно округляется вверх до половины балла (6.25 → 6.5), если на <b>.75</b> — вверх до следующего целого (6.75 → 7.0).
          Значения вроде .125 и .625 округляются вниз, а .375 и .875 — вверх, потому что так ближе к соседней половине. Поэтому прибавка в полбалла в одной части иногда не меняет overall, а иногда
          поднимает его сразу на полбалла.
        </p>
        <ExampleTable lang={lang} />
        <p>Первые три строки — примеры с официального сайта IELTS, четвёртая посчитана по тому же правилу.</p>
        <h3>Как правильные ответы переводятся в band</h3>
        <p>
          В Listening и Reading по 40 вопросов, каждый правильный ответ — один «сырой» балл. Сырой балл переводится в band по таблице. Таблицы Academic и General Training Reading разные: тексты в
          General Training проще, поэтому для того же балла нужно больше правильных ответов. IELTS называет эти значения средними — они немного меняются от версии к версии теста, поэтому band в
          калькуляторе примерный.
        </p>
        <AnchorTable lang={lang} />
        <p>
          Writing и Speaking оценивает экзаменатор по четырём критериям, поэтому их нельзя посчитать по числу ответов. Введите балл, который вы ожидаете или получили на пробном тесте. Учтите, что
          для многих университетов и виз важен не только overall, но и минимальный балл в каждой части.
        </p>
      </section>
    );
  return (
    <section className="tc-ex">
      <h2>Qanday hisoblanadi</h2>
      <p>
        IELTS'da to'rt bo'lim bor — Listening, Reading, Writing va Speaking. Har biri alohida 0 dan 9 gacha, 0.5 qadam bilan baholanadi. Overall band — shu to'rt ballning o'rtacha arifmetigi,
        eng yaqin yarim bandga yaxlitlangan holda.
      </p>
      <p>
        Rasmiy yaxlitlash qoidasi: o'rtacha <b>.25</b> bilan tugasa, yuqoriga — yarim bandga (6.25 → 6.5), <b>.75</b> bilan tugasa — keyingi butun bandga (6.75 → 7.0) yaxlitlanadi. .125 va .625
        kabi qiymatlar pastga, .375 va .875 esa yuqoriga yaxlitlanadi, chunki ular shu tomondagi yarim bandga yaqinroq. Shuning uchun bitta bo'limda yarim bandga oshish ba'zan overall'ni
        o'zgartirmaydi, ba'zan esa uni darhol yarim bandga ko'taradi.
      </p>
      <ExampleTable lang={lang} />
      <p>Dastlabki uch qator — IELTS rasmiy saytidagi misollar, to'rtinchisi shu qoida bo'yicha hisoblangan.</p>
      <h3>To'g'ri javoblar bandga qanday o'tkaziladi</h3>
      <p>
        Listening va Reading'da 40 tadan savol bor, har bir to'g'ri javob — bitta xom ball. Xom ball jadval bo'yicha bandga o'tkaziladi. Academic va General Training Reading jadvallari farq
        qiladi: General Training matnlari osonroq, shuning uchun bir xil band uchun ko'proq to'g'ri javob kerak. IELTS bu raqamlarni o'rtacha deb ataydi — ular test variantiga qarab biroz
        o'zgaradi, shuning uchun kalkulyatordagi band taxminiy.
      </p>
      <AnchorTable lang={lang} />
      <p>
        Writing va Speaking'ni imtihonchi to'rt mezon bo'yicha baholaydi, shuning uchun ularni javoblar sonidan hisoblab bo'lmaydi. Kutayotgan yoki mock testda olgan bandingizni kiriting. Ko'p
        universitet va vizalar uchun faqat overall emas, har bir bo'limdagi eng kam ball ham muhim ekanini unutmang.
      </p>
    </section>
  );
}
