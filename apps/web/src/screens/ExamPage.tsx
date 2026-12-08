import { TgIcon } from './WebLogin';
import { UZ, type AiKey } from './landing/copy';
import { ROUTE_META } from '../seo';
import { FinalCta, Faq, LandingShell, Pricing, SecHead, ToolCard, aiOff, type V } from './landing/shell';

/**
 * Imtihon sahifalari (`/sat`, `/ielts`, `/cefr`, o'zbekcha): qidiruvdan «SAT tayyorgarlik» kabi so'rov bilan
 * keladiganlar uchun — rasmiy format (docs/EXAM_FORMATS.md), shu imtihon uchun AI reja bosqichlari, rejadagi
 * mavzular (prisma/catalog.ts), narxlar va savollar. Umumiy qobiq va bo'limlar — landing/shell.tsx.
 */
export type ExamSlug = 'sat' | 'ielts' | 'cefr';

interface ExamInfo {
  short: string;
  tag: string;
  head: { w: string; mark?: boolean }[];
  lead: string;
  total: string;
  parts: [string, string, string][];
  scale: string;
  note: string;
  targets: string[];
  stages: [string, string][];
  topics: [string, string[]][];
  tools: [string, string, string, AiKey?][];
  faq: [string, string][];
  final: string;
}

export const EXAM_PAGES: Record<ExamSlug, ExamInfo> = {
  sat: {
    short: 'SAT',
    tag: 'Digital SAT',
    head: [{ w: "SAT'ga" }, { w: 'AI', mark: true }, { w: 'reja', mark: true }, { w: 'bilan' }, { w: 'tayyorlan.' }],
    lead: "Reading & Writing va Math, 400–1600 ball. Daraja testi bepul — keyin AI imtihon kunigacha kunlik reja tuzadi va har kecha natijangizga qarab yangilaydi.",
    total: '2 soat 14 daqiqa',
    parts: [
      ['Reading & Writing · 1-modul', '32 daq', '27 savol'],
      ['Reading & Writing · 2-modul', '32 daq', '27 savol'],
      ['Math · 1-modul', '35 daq', '22 savol'],
      ['Math · 2-modul', '35 daq', '22 savol'],
    ],
    scale: '400–1600',
    note: "Ikkinchi modul qiyinligi birinchisidagi natijaga bog'liq — PrepPoint mocklari ham shunday.",
    targets: ['1200', '1350', '1450', '1500+'],
    stages: [
      ['Asos', "Chiziqli tenglamalar, grammatika va tinish belgilari — eng ko'p uchraydigan mavzulardan boshlanadi."],
      ['Kuchaytirish', "Zaif mavzularga ko'proq mashq; yaxshi bajarsangiz, keyingisi darhol qiyinlashadi."],
      ['Qiyin bosqich', "Murakkab funksiyalar, ma'lumotlar tahlili va qiyin matnlar; to'liq mocklar vaqt bilan."],
      ['Imtihon', 'Oxirgi kunlar: xatolarni takrorlash va yengil mock — imtihonga dam olib kirasiz.'],
    ],
    topics: [
      ['Math', ['Algebra: chiziqli tenglamalar', 'Algebra: tengsizliklar va sistemalar', 'Kvadrat va darajali funksiyalar', "Ma'lumotlar tahlili: foiz, nisbat, statistika", 'Geometriya va trigonometriya']],
      ['Reading & Writing', ["So'z ma'nosi va matn tuzilishi", "Asosiy fikr va dalil", 'Grammatika va tinish belgilari', "Bog'lovchilar va matnni jamlash"]],
    ],
    tools: [
      ['ink', 'Mock 1:1', '4 modul, vaqt va adaptiv ikkinchi modul'],
      ['lime', 'Ball bashorati', "Har kecha 400–1600 shkalada yangilanadi"],
      ['coral', 'Xatolar daftari', 'Xato savollar 1, 3, 7, 14, 30 kundan keyin qaytadi'],
      ['blue', 'Ustoz Nur', 'Har yechimni qadamma-qadam tushuntiradi', 'tutor'],
    ],
    faq: [
      ['Digital SAT formati qanday?', "Ikki bo'lim: Reading & Writing (2 modul, 64 daqiqa, 54 savol) va Math (2 modul, 70 daqiqa, 44 savol). Ikkinchi modul qiyinligi birinchisidagi natijaga bog'liq. Natija 400–1600 ball."],
      ['Reja qancha vaqtga tuziladi?', "Siz tanlagan imtihon sanasigacha. Kuniga 20, 40, 60 yoki 90 daqiqa tanlaysiz; har kecha AI keyingi kunlarni natijangizga qarab qayta tuzadi."],
      ["SAT'ga qayerda ro'yxatdan o'tiladi?", "Imtihonga College Board saytida yoziladi. PrepPoint — tayyorgarlik platformasi, rasmiy imtihon tashkilotchisi emas."],
      ['Bepul nima bor?', 'Daraja testi va uning xulosasi. AI reja, kunlik topshiriqlar, mock testlar va Ustoz Nur — Pro bilan.'],
    ],
    final: "SAT'ga bugun boshlang — daraja testi bepul.",
  },
  ielts: {
    short: 'IELTS',
    tag: 'IELTS Academic · General Training',
    head: [{ w: "IELTS'ga" }, { w: 'AI', mark: true }, { w: 'reja', mark: true }, { w: 'bilan' }, { w: 'tayyorlan.' }],
    lead: "Listening, Reading, Writing va Speaking — band 0–9. Daraja testi bepul; keyin AI har kuni nima qilishni aytadi, Speaking'ni ovoz bilan so'raydi va Writing'ni baholaydi.",
    total: '2 soat 30 daqiqa + Speaking',
    parts: [
      ['Listening', '30 daq', '40 savol'],
      ['Reading', '60 daq', '40 savol'],
      ['Writing', '60 daq', '2 topshiriq'],
      ['Speaking', '11–14 daq', '3 qism'],
    ],
    scale: 'Band 0–9',
    note: "Academic va General Training — Reading va Writing Task 1 farq qiladi; reja tanlaganingizga moslanadi.",
    targets: ['6.0', '6.5', '7.0', '7.5+'],
    stages: [
      ['Asos', "Savol turlari bilan tanishuv: True / False / Not Given, forma to'ldirish, sarlavhalarni moslash."],
      ['Kuchaytirish', "Zaif savol turlariga ko'proq mashq; Speaking va Writing kunlari rejaga o'zi qo'shiladi."],
      ['Qiyin bosqich', "To'liq Listening va Reading bo'limlari vaqt bilan, Task 2 insholar, Part 2–3 monologlar."],
      ['Imtihon', 'Oxirgi kunlar: xatolarni takrorlash va yengil mock.'],
    ],
    topics: [
      ['Listening', ["Forma va jadval to'ldirish", 'Variantli savollar', 'Xarita va diagramma', "Ma'ruza: gap to'ldirish"]],
      ['Reading', ['True / False / Not Given', 'Yes / No / Not Given', 'Sarlavhalarni moslash', "Gap va xulosa to'ldirish"]],
      ['Writing', ['Task 1: grafik va diagramma', 'Task 1: xat (General)', 'Task 2: insho']],
      ['Speaking', ["Part 1: o'zingiz haqingizda", 'Part 2: monolog (kartochka)', 'Part 3: muhokama']],
    ],
    tools: [
      ['ink', 'AI Speaking imtihonchi', "Ovozli Part 1–3, 4 mezon bo'yicha band", 'speaking'],
      ['lime', 'Writing tekshiruvi', 'Task 1 va Task 2: band, xatolar, yaxshilangan variant', 'writing'],
      ['coral', 'Band bashorati', "Har kecha ko'nikmalar bo'yicha yangilanadi"],
      ['blue', 'Ustoz Nur', "Not Given va False farqi kabi savollarga javob", 'tutor'],
    ],
    faq: [
      ['Speaking\'ni AI qanday baholaydi?', "Imtihonchi savolni ovoz bilan beradi, javobingiz matnga o'giriladi va to'rt mezon — Fluency & Coherence, Lexical Resource, Grammar, Pronunciation — bo'yicha taxminiy band beriladi. AI bahosi rasmiy natija o'rnini bosmaydi."],
      ["Writing'ni kim tekshiradi?", "AI Task 1 va Task 2 ni rasmiy mezonlar bo'yicha baholaydi, xatolar va yaxshilangan variantni ko'rsatadi. Umumiy Writing bandida Task 2 ikki barobar og'ir."],
      ['Academic yoki General Training?', "Ikkalasi ham bor. Maqsad qo'yganingizda variantni tanlaysiz — Reading jadvali va Writing Task 1 shunga moslanadi."],
      ["IELTS'ga qayerda ro'yxatdan o'tiladi?", "Imtihonga British Council yoki IDP orqali yoziladi. PrepPoint — tayyorgarlik platformasi, rasmiy tashkilotchi emas."],
    ],
    final: "IELTS'ga bugun boshlang — daraja testi bepul.",
  },
  cefr: {
    short: 'CEFR Multilevel',
    tag: 'CEFR Multilevel · milliy sertifikat',
    head: [{ w: 'Milliy' }, { w: 'sertifikatga' }, { w: 'AI', mark: true }, { w: 'reja', mark: true }, { w: 'bilan.' }],
    lead: "Ingliz tili CEFR Multilevel: Listening, Reading, Writing va Speaking, 0–75 ball. Daraja testi bepul — keyin AI B2 yoki C1 uchun kunlik reja tuzadi.",
    total: '2 soat 45 daqiqa + Speaking',
    parts: [
      ['Listening · 6 qism', '45 daq', '35 savol'],
      ['Reading · 5 qism', '60 daq', '35 savol'],
      ['Writing · 2 qism', '60 daq', '3 topshiriq'],
      ['Speaking', 'alohida', '8 savol'],
    ],
    scale: '0–75 · B1 38+ · B2 51+ · C1 65+',
    note: "Yozma qism bir kunda, Speaking alohida o'tadi.",
    targets: ['B1', 'B2', 'C1'],
    stages: [
      ['Asos', "Har bo'lim savol turlari: qisqa dialoglar, gap to'ldirish, moslash."],
      ['Kuchaytirish', "Zaif qismlarga ko'proq mashq; Speaking kunlari rejaga o'zi qo'shiladi."],
      ['Qiyin bosqich', "To'liq bo'limlar vaqt bilan, uchala Writing topshirig'i, rasm va jadval bo'yicha Speaking."],
      ['Imtihon', 'Oxirgi kunlar: xatolarni takrorlash va yengil mock.'],
    ],
    topics: [
      ['Listening', ['Qisqa dialoglar', "Monolog: gap to'ldirish", 'Moslash', "Ma'ruza"]],
      ['Reading', ["Gap to'ldirish", "E'lonlarni moslash", 'Sarlavhalar', 'True / False / Not Given']],
      ['Writing', ['Xat (≈ 50 so\'z)', 'Xat (120–150 so\'z)', 'Insho (180–200 so\'z)']],
      ['Speaking', ['Qisqa javoblar', "Rasmlar bo'yicha", 'FOR / AGAINST jadvali']],
    ],
    tools: [
      ['ink', 'AI Speaking imtihonchi', "8 savol, rasmiy format va vaqt", 'speaking'],
      ['lime', 'Writing bahosi', "3 topshiriq, rasmiy mezonlar bo'yicha", 'writing'],
      ['coral', 'Daraja bashorati', 'B1 / B2 / C1 — har kecha yangilanadi'],
      ['blue', 'Ustoz Nur', "Qoida va xatolarni o'zbekcha tushuntiradi", 'tutor'],
    ],
    faq: [
      ['CEFR Multilevel nima?', "Chet tilidan milliy sertifikat imtihoni: Listening, Reading, Writing va Speaking. Natija 0–75 ball: B1 — 38 dan, B2 — 51 dan, C1 — 65 dan."],
      ['Speaking qanday o\'tadi?', "8 savol: qisqa javoblar, rasmlar bo'yicha savollar va FOR / AGAINST jadvali bo'yicha fikr; oxirgi ikkitasiga tayyorlanish uchun 1 daqiqadan beriladi. PrepPoint'da Speaking shu formatda mashq qilinadi."],
      ["Imtihonga qayerda ro'yxatdan o'tiladi?", "Bilim va malakalarni baholash agentligi orqali. PrepPoint — tayyorgarlik platformasi, rasmiy tashkilotchi emas."],
      ['Bepul nima bor?', 'Daraja testi va uning xulosasi. AI reja, kunlik topshiriqlar, mock testlar va Ustoz Nur — Pro bilan.'],
    ],
    final: "Milliy sertifikatga bugun boshlang — daraja testi bepul.",
  },
};

/** Shu imtihon bo'yicha qo'llanma va kalkulyatorlar (ichki havolalar; test/guides.test.ts mavjudligini tekshiradi). */
export const EXAM_GUIDES: Record<ExamSlug, [string, string, string][]> = {
  sat: [
    ['/qollanma/sat-ga-qanday-tayyorlanish', "SAT'ga qanday tayyorlanish", 'Format, strategiya va oylik reja'],
    ['/qollanma/sat-ball-tizimi', 'SAT ball tizimi', "400–1600: qaysi ball yaxshi va qanday hisoblanadi"],
    ['/qollanma/sat-math-mavzulari', 'SAT Math mavzulari', "4 bo'lim, savol turlari va maslahatlar"],
    ['/kalkulyator/sat-ball', 'SAT ball kalkulyatori', "To'g'ri javoblardan taxminiy ball"],
  ],
  ielts: [
    ['/qollanma/ielts-ga-qanday-tayyorlanish', "IELTS'ga qanday tayyorlanish", "Noldan imtihongacha reja"],
    ['/qollanma/ielts-band-qanday-hisoblanadi', 'IELTS band qanday hisoblanadi', 'Yaxlitlash qoidasi va jadvallar'],
    ['/qollanma/ielts-writing-task-2', 'IELTS Writing Task 2', 'Insho turlari, tuzilma va mezonlar'],
    ['/kalkulyator/ielts-band', 'IELTS band kalkulyatori', 'Overall bandni darhol hisoblang'],
  ],
  cefr: [
    ['/qollanma/cefr-multilevel-nima', 'CEFR Multilevel nima', "4 bo'lim, vaqt va darajalar"],
    ['/qollanma/cefr-multilevel-ball-tizimi', 'CEFR Multilevel ball tizimi', 'B1, B2, C1 uchun necha ball kerak'],
    ['/qollanma/ielts-yoki-cefr-multilevel', 'IELTS yoki CEFR Multilevel', 'Qaysi birini tanlash kerak'],
    ['/kalkulyator/cefr-ball', 'CEFR ball kalkulyatori', "Umumiy ball va darajangiz"],
  ],
};

const NAV: [string, string][] = [
  ['format', 'Format'],
  ['reja', 'Reja'],
  ['mavzular', 'Mavzular'],
  ['narxlar', 'Narxlar'],
  ['savollar', 'Savollar'],
];

export function ExamPage({ exam }: { exam: ExamSlug }) {
  const e = EXAM_PAGES[exam];
  const meta = ROUTE_META[`/${exam}`];
  return (
    <LandingShell t={UZ} path={`/${exam}`} description={meta.description} home={false} nav={NAV} title={meta.title}>
      {(s) => (
        <>
          <section id="format" className="lp-hero lp-wrap lp-xhero" aria-labelledby="lp-h1">
            <div className="lp-hero-copy">
              <span className="lp-tag ld" style={{ '--d': '0.05s' } as V}>{e.tag}</span>
              <h1 id="lp-h1" className="lp-h1">
                {e.head.map((w, i) => (
                  <span key={w.w} className={`lp-wm${w.mark ? ' lp-mark' : ''}`} style={{ '--d': `${0.12 + i * 0.07}s` } as V}>
                    <span className="lp-w">{w.w}</span>
                  </span>
                ))}
              </h1>
              <p className="lp-lead ld" style={{ '--d': '0.5s' } as V}>{e.lead}</p>
              <div className="lp-cta ld" style={{ '--d': '0.6s' } as V}>
                <a className="lp-btn ink" href={s.tgStart} target="_blank" rel="noopener noreferrer"><TgIcon />{UZ.hero.tg}</a>
                <button type="button" className="lp-btn ghost" onClick={s.openLogin}>Daraja testini boshlash</button>
              </div>
            </div>
            <div className={`lp-xfmt ld-pop ${exam}`} style={{ '--d': '0.4s' } as V}>
              <div className="lp-xfmt-h">
                <b>Imtihon formati</b>
                <span>{e.total}</span>
              </div>
              {e.parts.map(([name, time, qs]) => (
                <div key={name} className="lp-xfmt-r">
                  <span>{name}</span>
                  <small>{time}</small>
                  <b>{qs}</b>
                </div>
              ))}
              <div className="lp-xfmt-f">
                <em>{e.scale}</em>
                <p>{e.note}</p>
              </div>
            </div>
          </section>

          <section id="reja" className="lp-sec lp-wrap" aria-labelledby="lp-xplan-t">
            <SecHead id="lp-xplan-t" kicker="AI reja" title={`${e.short}: imtihon kunigacha to'rt bosqich`}>
              Maqsad ballni tanlaysiz — reja shunga qarab tuziladi va har kecha natijangizga qarab qayta hisoblanadi.
            </SecHead>
            <div className="lp-targets lp-rv" data-rv="up" role="list" aria-label="Maqsad misollari">
              {e.targets.map((x) => <span key={x} role="listitem">{x}</span>)}
            </div>
            <ol className="lp-xstages">
              {e.stages.map(([h, p], i) => (
                <li key={h} className="lp-rv" data-rv="up" style={{ '--i': i } as V}>
                  <i>{i + 1}</i>
                  <b>{h}</b>
                  <p>{p}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="mavzular" className="lp-sec lp-wrap" aria-labelledby="lp-xtop-t">
            <SecHead id="lp-xtop-t" kicker="Rejaning ichida" title="Mavzular va vositalar">
              Har kunlik topshiriq shu mavzulardan tuziladi: qaysi biri zaif bo'lsa, unga ko'proq vaqt ajratiladi.
            </SecHead>
            <div className="lp-topics">
              {e.topics.map(([group, items], i) => (
                <div key={group} className="lp-topic lp-rv" data-rv="up" style={{ '--i': i } as V}>
                  <b>{group}</b>
                  <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}
            </div>
            <div className="lp-tools lp-tools-4">
              {e.tools.map(([c, name, sub, k], i) => (
                <ToolCard key={name} c={c} name={name} sub={sub} i={i} off={aiOff(s.cfg, k)} />
              ))}
            </div>
          </section>

          <Pricing cfg={s.cfg} pay={s.pay} onLogin={s.openLogin} />
          <section className="lp-sec lp-wrap" aria-labelledby="lp-xguide-t">
            <SecHead id="lp-xguide-t" kicker="Bepul" title={`${e.short} bo'yicha qo'llanmalar`}>
              Format, ball tizimi va tayyorgarlik — sodda tilda. <a className="lp-ulink" href="/qollanma">Hamma qo'llanmalar →</a>
            </SecHead>
            <div className="gd-cards">
              {EXAM_GUIDES[exam].map(([href, name, sub]) => (
                <a key={href} className={`gd-card${href.startsWith('/kalkulyator') ? ` tool ${exam}` : ''}`} href={href}>
                  <span className={`gd-tag${href.startsWith('/kalkulyator') ? '' : ` ${exam}`}`}>{href.startsWith('/kalkulyator') ? 'Kalkulyator' : "Qo'llanma"}</span>
                  <b>{name}</b>
                  <small>{sub}</small>
                </a>
              ))}
            </div>
          </section>
          <Faq kicker="Savollar" title={`${e.short} bo'yicha savollar`} items={e.faq} />
          <FinalCta title={e.final} p="25–30 daqiqada darajangizni bilib olasiz. Pro bilan AI imtihoningizgacha yo'l tuzadi." tgStart={s.tgStart} onLogin={s.openLogin} />
        </>
      )}
    </LandingShell>
  );
}
