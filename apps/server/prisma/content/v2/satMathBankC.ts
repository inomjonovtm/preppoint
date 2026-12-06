/**
 * SAT Math v2 — «Ma'lumotlar tahlili: foiz, nisbat, statistika» (T4) va «Geometriya va trigonometriya» (T5) shablonlari.
 * Har mavzu × qiyinlik uchun 10 tadan shablon. Bu fayl test emas: default eksport — bo'sh ro'yxat.
 */
import type { SeedTest } from '../types';
import { NAMES, T4, T5, big, dec, eq, gcd, int, nz, num, pick, shuffle, tex, tpl, txt, usd, type Tpl } from './satMathKit';

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const sd = (xs: number[]) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
const pct = (v: number) => `${dec(v)}\\%`;
const piF = (v: number) => (v === 1 ? '\\pi' : `${tex(v)}\\pi`);
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const;
const table = (head: string[], rows: (string | number)[][]) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}`;

// ───────────────────────────── T4 · oson ─────────────────────────────

const t4e: Tpl[] = [
  tpl('t4e_discount', T4, 1, ['mc', 'spr'], (r) => {
    const d = pick(r, [10, 15, 20, 25, 30, 35, 40]);
    const P = pick(r, [40, 60, 80, 120, 140, 160, 180, 220]);
    const ans = P * (1 - d / 100);
    const item = pick(r, ['jacket', 'pair of headphones', 'backpack', 'desk lamp', 'pair of sneakers']);
    return num({
      prompt: `The original price of a ${item} is ${usd(P)}. During a sale, the price is reduced by ${d}%. What is the sale price, in dollars, of the ${item}?`,
      ans,
      wrong: [(P * d) / 100, P * (1 + d / 100), P - d, P - 2 * d],
      keepFrac: true,
      fmt: dec,
      step: 2,
      verify: eq(ans + (P * d) / 100, P),
      expl: `Chegirma miqdori: $${P}\\cdot ${dec(d / 100)} = ${dec((P * d) / 100)}$ dollar. Sotuv narxi: $${P} - ${dec((P * d) / 100)} = ${dec(ans)}$ dollar (yoki to'g'ridan-to'g'ri $${P}\\cdot ${dec(1 - d / 100)}$).`,
    });
  }),
  tpl('t4e_rate', T4, 1, ['spr', 'mc'], (r) => {
    const v = pick(r, [40, 45, 48, 50, 55, 60, 64, 72]);
    const t = pick(r, [2, 3, 4, 2.5, 1.5]);
    const D = v * t;
    const s = int(r, 3, 9);
    const ans = v * s;
    return num({
      prompt: `A train travels ${dec(D)} miles in ${dec(t)} hours. At this rate, how many miles will the train travel in ${s} hours?`,
      ans,
      wrong: [D * s, D + s * 10, v * (s - t), (D * t) / s],
      verify: eq((D / t) * s, ans),
      expl: `Tezlik: $\\frac{${dec(D)}}{${dec(t)}} = ${v}$ mil/soat. ${s} soatda: $${v}\\cdot ${s} = ${ans}$ mil.`,
    });
  }),
  tpl('t4e_mean', T4, 1, ['spr', 'mc'], (r) => {
    const n = int(r, 5, 7);
    const m = int(r, 8, 30);
    const xs = Array.from({ length: n - 1 }, () => int(r, m - 7, m + 7));
    xs.push(m * n - sum(xs));
    const data = shuffle(r, xs);
    const ctx = pick(r, ['The numbers of points scored by a basketball player in', 'The daily high temperatures, in degrees Celsius, recorded in a city over', 'The numbers of books borrowed from a classroom library on']);
    const unit = ctx.includes('scored') ? 'games' : 'days';
    return num({
      prompt: `${ctx} ${n} ${unit} were ${data.slice(0, -1).join(', ')}, and ${data[data.length - 1]}. What is the mean of these ${n} values?`,
      ans: m,
      wrong: [median(data), sum(data) / (n - 1), Math.max(...data) - Math.min(...data), m + 1],
      verify: eq(mean(data), m),
      expl: `O'rta qiymat — yig'indi bo'lingan soniga: $\\frac{${sum(data)}}{${n}} = ${m}$. Mediana yoki qiymatlar oralig'i (range) bilan adashtirmang.`,
    });
  }),
  tpl('t4e_median', T4, 1, ['mc', 'spr'], (r) => {
    const n = pick(r, [7, 9, 8, 6]);
    let xs = Array.from({ length: n }, () => int(r, 2, 40));
    if (n % 2 === 0) {
      const s = [...xs].sort((a, b) => a - b);
      if ((s[n / 2 - 1] + s[n / 2]) % 2) xs = xs.map((x, i) => (x === s[n / 2] && i === xs.indexOf(s[n / 2]) ? x + 1 : x));
    }
    const ans = median(xs);
    return num({
      prompt: `What is the median of the data set ${xs.join(', ')}?`,
      ans,
      wrong: [xs[Math.floor((n - 1) / 2)], Math.round(mean(xs)), Math.max(...xs) - Math.min(...xs), [...xs].sort((a, b) => a - b)[Math.floor(n / 2) + 1]],
      keepFrac: true,
      fmt: dec,
      verify: eq(ans, median([...xs].reverse())),
      expl: `Avval qiymatlarni tartiblaymiz: ${[...xs].sort((a, b) => a - b).join(', ')}. ${n % 2 ? `${n} ta qiymatning o'rtadagisi (${(n + 1) / 2}-qiymat) — $${ans}$.` : `Juft sondagi qiymatlarda mediana ikki o'rtadagisining o'rtachasi: $${dec(ans)}$.`} Tartiblamasdan o'rtadagi sonni olish — keng tarqalgan xato.`,
    });
  }),
  tpl('t4e_probTable', T4, 1, ['mc'], (r) => {
    const cells = [[int(r, 8, 30), int(r, 8, 30)], [int(r, 8, 30), int(r, 8, 30)]];
    const rowsN = ['10th grade', '11th grade'];
    const colsN = pick(r, [['Robotics club', 'Art club'], ['Chess', 'Volleyball'], ['Bus', 'Walk']]);
    const rows = cells.map((c, i) => [rowsN[i], c[0], c[1], c[0] + c[1]]);
    const tot = sum(cells.flat());
    rows.push(['Total', cells[0][0] + cells[1][0], cells[0][1] + cells[1][1], tot]);
    const i = int(r, 0, 1);
    const j = int(r, 0, 1);
    const ans = cells[i][j] / tot;
    return num({
      prompt: `The table shows the numbers of students in two grades who chose each of two activities.\n\n${table(['', ...colsN, 'Total'], rows)}\n\nIf one of these students is selected at random, what is the probability that the student is in ${rowsN[i]} and chose ${colsN[j]}?`,
      ans,
      wrong: [cells[i][j] / (cells[i][0] + cells[i][1]), cells[i][j] / (cells[0][j] + cells[1][j]), (cells[i][0] + cells[i][1]) / tot, cells[1 - i][j] / tot],
      keepFrac: true,
      verify: eq(cells[i][j] / sum(cells.flat()), ans),
      expl: `Mos katak — $${cells[i][j]}$ o'quvchi, jami o'quvchilar — $${tot}$. Ehtimol $\\frac{${cells[i][j]}}{${tot}}${gcd(cells[i][j], tot) > 1 ? ` = ${tex(ans)}` : ''}$. Maxraj butun jadval jami, faqat bitta qator yoki ustun emas.`,
    });
  }),
  tpl('t4e_recipe', T4, 1, ['spr', 'mc'], (r) => {
    const per = pick(r, [0.25, 0.5, 0.75, 1.5]);
    const s1 = pick(r, [4, 6, 8]);
    const s2 = pick(r, [10, 12, 14, 18, 20]);
    const c1 = per * s1;
    const ans = per * s2;
    const ing = pick(r, ['cups of flour', 'cups of milk', 'tablespoons of sugar']);
    return num({
      prompt: `A recipe uses ${dec(c1)} ${ing} to make ${s1} servings. At this rate, how many ${ing} are needed to make ${s2} servings?`,
      ans,
      wrong: [c1 + (s2 - s1), (c1 * s1) / s2, c1 * s2, ans + per],
      keepFrac: true,
      fmt: dec,
      step: 0.5,
      verify: eq(c1 / s1, ans / s2),
      expl: `Bir porsiyaga $\\frac{${dec(c1)}}{${s1}} = ${dec(per)}$ birlik kerak. ${s2} porsiya uchun: $${dec(per)}\\cdot ${s2} = ${dec(ans)}$. Proporsiya: $\\frac{${dec(c1)}}{${s1}} = \\frac{x}{${s2}}$.`,
    });
  }),
  tpl('t4e_ratio', T4, 1, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 5);
    let b = int(r, 2, 7);
    if (b === a) b += 1;
    const k = int(r, 3, 12);
    const N = (a + b) * k;
    return num({
      prompt: `In a chess club, the ratio of girls to boys is ${a} to ${b}. If there are ${N} members in the club, how many members are boys?`,
      ans: b * k,
      wrong: [a * k, Math.round((N * b) / a), N - b, (N / b) * a],
      verify: (b * k) / (a * k) === b / a && a * k + b * k === N,
      expl: `Jami ulushlar: $${a} + ${b} = ${a + b}$. Bir ulush $\\frac{${N}}{${a + b}} = ${k}$ kishi, demak o'g'il bolalar $${b}\\cdot ${k} = ${b * k}$.`,
    });
  }),
  tpl('t4e_pctChange', T4, 1, ['spr', 'mc'], (r) => {
    const A = pick(r, [20, 25, 40, 50, 60, 80, 120, 200]);
    const p = pick(r, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
    const up = r() < 0.6;
    const B = up ? A * (1 + p / 100) : A * (1 - p / 100);
    if (!Number.isInteger(B)) return txt({ prompt: '', correct: '', wrong: [], verify: false, expl: '' });
    return num({
      prompt: `The number of visitors to a website was ${A} on Monday and ${B} on Tuesday. By what percent did the number of visitors ${up ? 'increase' : 'decrease'} from Monday to Tuesday?`,
      ans: p,
      wrong: [Math.abs(B - A), Math.round((Math.abs(B - A) / B) * 100), 100 - p, p * 2],
      fmt: (v) => pct(v),
      verify: eq((Math.abs(B - A) / A) * 100, p),
      expl: `O'zgarish: $${Math.abs(B - A)}$. Foiz o'zgarish boshlang'ich qiymatga nisbatan: $\\frac{${Math.abs(B - A)}}{${A}}\\cdot 100\\% = ${p}\\%$. Yangi qiymatga ($${B}$) bo'lish xato.`,
    });
  }),
  tpl('t4e_range', T4, 1, ['mc', 'spr'], (r) => {
    const xs = Array.from({ length: int(r, 6, 8) }, () => int(r, 10, 95));
    const ans = Math.max(...xs) - Math.min(...xs);
    return num({
      prompt: `The list shows the scores of ${xs.length} students on a quiz: ${xs.join(', ')}. What is the range of the scores?`,
      ans,
      wrong: [Math.max(...xs), xs[xs.length - 1] - xs[0], Math.round(mean(xs)), median(xs)],
      keepFrac: true,
      fmt: dec,
      verify: ans === [...xs].sort((a, b) => b - a)[0] - [...xs].sort((a, b) => a - b)[0],
      expl: `Oraliq (range) — eng katta va eng kichik qiymat ayirmasi: $${Math.max(...xs)} - ${Math.min(...xs)} = ${ans}$. Ro'yxatdagi birinchi va oxirgi sonni ayirish xato, chunki ro'yxat tartiblanmagan.`,
    });
  }),
  tpl('t4e_freq', T4, 1, ['spr', 'mc'], (r) => {
    const counts = [int(r, 2, 9), int(r, 3, 12), int(r, 3, 12), int(r, 2, 9), int(r, 1, 6)];
    const k = int(r, 1, 3);
    const ans = sum(counts.slice(k + 1));
    const ge = r() < 0.5;
    const ans2 = ge ? sum(counts.slice(k)) : ans;
    return num({
      prompt: `The frequency table shows the numbers of pets owned by the students in a class.\n\n${table(['Number of pets', 'Number of students'], counts.map((c, i) => [i, c]))}\n\nHow many students in the class own ${ge ? `at least ${k}` : `more than ${k}`} pets?`,
      ans: ans2,
      wrong: [ge ? ans : sum(counts.slice(k)), sum(counts), counts[k], ans2 + counts[0]],
      verify: ans2 === counts.reduce((s, c, i) => s + (ge ? (i >= k ? c : 0) : i > k ? c : 0), 0),
      expl: `${ge ? `«Kamida ${k}» — ${k} va undan ko'p` : `«${k} dan ko'p» — ${k + 1} va undan ko'p`} uy hayvoni bor o'quvchilar: $${(ge ? counts.slice(k) : counts.slice(k + 1)).join(' + ')} = ${ans2}$. ${ge ? `${k} ning o'zi ham kiradi.` : `${k} ning o'zi kirmaydi.`}`,
    });
  }),
];

// ───────────────────────────── T4 · o'rta ─────────────────────────────

const t4m: Tpl[] = [
  tpl('t4m_successive', T4, 2, ['mc', 'spr'], (r) => {
    const p = pick(r, [10, 20, 25, 30, 40, 50]);
    let q = pick(r, [10, 20, 25, 30, 40]);
    if (q === p) q = p === 10 ? 20 : 10;
    const ans = (1 + p / 100) * (1 - q / 100) * 100;
    return num({
      prompt: `The price of a stock increased by ${p}% on Monday. On Tuesday, the new price decreased by ${q}%. The price at the end of Tuesday is what percent of the price at the start of Monday?`,
      ans,
      wrong: [100 + p - q, 100, 100 - p + q, (1 - p / 100) * (1 + q / 100) * 100],
      keepFrac: true,
      fmt: pct,
      verify: eq(100 * (1 + p / 100) * (1 - q / 100), ans),
      expl: `Boshlang'ich narx 100 deb olaylik. Dushanbadan keyin $100\\cdot ${dec(1 + p / 100)} = ${dec(100 + p)}$, seshanbadan keyin $${dec(100 + p)}\\cdot ${dec(1 - q / 100)} = ${dec(ans)}$. Demak $${dec(ans)}\\%$; foizlarni shunchaki qo'shib-ayirish ($${100 + p - q}\\%$) xato.`,
    });
  }),
  tpl('t4m_meanAdd', T4, 2, ['spr', 'mc'], (r) => {
    const n = int(r, 4, 9);
    const m1 = int(r, 10, 40);
    const m2 = m1 + nz(r, -3, 4);
    const x = (n + 1) * m2 - n * m1;
    return num({
      prompt: `The mean of ${n} numbers is ${m1}. When one more number is added to the list, the mean of the ${n + 1} numbers is ${m2}. What is the number that was added?`,
      ans: x,
      wrong: [m2, m2 + (m2 - m1), n * (m2 - m1), x + n],
      verify: eq((n * m1 + x) / (n + 1), m2),
      expl: `Avvalgi yig'indi: $${n}\\cdot ${m1} = ${n * m1}$. Yangi yig'indi: $${n + 1}\\cdot ${m2} = ${(n + 1) * m2}$. Qo'shilgan son — farq: $${(n + 1) * m2} - ${n * m1} = ${x}$.`,
    });
  }),
  tpl('t4m_condProb', T4, 2, ['mc'], (r) => {
    const cells = [[int(r, 10, 45), int(r, 10, 45)], [int(r, 10, 45), int(r, 10, 45)]];
    const rowsN = pick(r, [['Under 18', '18 or older'], ['Morning shift', 'Evening shift']]);
    const colsN = pick(r, [['Prefers tea', 'Prefers coffee'], ['Uses a bike', 'Uses a car']]);
    const rows = cells.map((c, i) => [rowsN[i], c[0], c[1], c[0] + c[1]]);
    const tot = sum(cells.flat());
    rows.push(['Total', cells[0][0] + cells[1][0], cells[0][1] + cells[1][1], tot]);
    const i = int(r, 0, 1);
    const j = int(r, 0, 1);
    const given = cells[0][j] + cells[1][j];
    const ans = cells[i][j] / given;
    return num({
      prompt: `The table summarizes the responses of ${tot} people in a survey.\n\n${table(['', ...colsN, 'Total'], rows)}\n\nIf a person is selected at random from those in the category "${colsN[j]}," what is the probability that the person is in the category "${rowsN[i]}"?`,
      ans,
      wrong: [cells[i][j] / tot, cells[i][j] / (cells[i][0] + cells[i][1]), given / tot, cells[1 - i][j] / given],
      keepFrac: true,
      verify: eq(cells[i][j] / (cells[0][j] + cells[1][j]), ans),
      expl: `Tanlov faqat «${colsN[j]}» ustunidagi $${given}$ kishi orasidan. Ulardan «${rowsN[i]}» — $${cells[i][j]}$ kishi. Ehtimol $\\frac{${cells[i][j]}}{${given}}${gcd(cells[i][j], given) > 1 ? ` = ${tex(ans)}` : ''}$; maxrajga jadval jamisini qo'yish xato.`,
    });
  }),
  tpl('t4m_sample', T4, 2, ['spr', 'mc'], (r) => {
    const s = pick(r, [50, 80, 120, 150, 200, 250]);
    const N = pick(r, [1200, 2400, 3000, 4500, 6000]);
    let k = int(r, Math.ceil(s * 0.1), Math.floor(s * 0.6));
    while (((N * k) / s) % 1) k++;
    const ans = (N * k) / s;
    const ctx = pick(r, [
      [`A random sample of ${s} students at a university with ${big(N)} students was surveyed.`, `${k} of the students in the sample said they walk to campus.`, `walk to campus`],
      [`A random sample of ${s} residents of a town with ${big(N)} adult residents was surveyed.`, `${k} of the residents in the sample said they use the public library.`, `use the public library`],
    ]);
    return num({
      prompt: `${ctx[0]} ${ctx[1]} Based on the sample, what is the best estimate of the number of ${ctx[0].includes('students') ? 'students at the university' : 'adult residents of the town'} who ${ctx[2]}?`,
      ans,
      wrong: [k, N - ans, (N * s) / k, ans + s],
      verify: eq(ans / N, k / s),
      expl: `Tanlamadagi ulush: $\\frac{${k}}{${s}} = ${dec(k / s)}$. Tasodifiy tanlama butun aholini aks ettiradi, shuning uchun baho: $${dec(k / s)}\\cdot ${N} = ${ans}$.`,
    });
  }),
  tpl('t4m_units', T4, 2, ['spr', 'mc'], (r) => {
    const c = pick(r, [
      () => {
        const v = int(r, 2, 12) * 5;
        return { p: `A cyclist rides at a constant speed of ${v} meters per second. What is this speed in kilometers per hour? (1 kilometer = 1,000 meters)`, ans: v * 3.6, w: [v * 60, v / 3.6, v * 0.36, v * 6], e: `1 soatda $3{,}600$ soniya bor: $${v}\\cdot 3600 = ${v * 3600}$ metr soatiga. Kilometrga o'tkazamiz: $\\frac{${v * 3600}}{1000} = ${dec(v * 3.6)}$ km/soat.` };
      },
      () => {
        const v = int(r, 2, 15) * 12;
        return { p: `A conveyor belt moves at a speed of ${v} inches per second. What is the speed of the belt in feet per minute? (1 foot = 12 inches)`, ans: (v / 12) * 60, w: [v * 60, v / 12, v * 5 * 12, (v * 12) / 60], e: `Fut/soniyaga o'tkazamiz: $\\frac{${v}}{12} = ${v / 12}$. Bir daqiqada 60 soniya: $${v / 12}\\cdot 60 = ${(v / 12) * 60}$ fut/daqiqa.` };
      },
      () => {
        const l = pick(r, [6, 7, 8, 5, 9]);
        const d = pick(r, [250, 350, 450, 150, 550]);
        return { p: `A car uses ${l} liters of fuel for every 100 kilometers it travels. At this rate, how many liters of fuel does the car use to travel ${d} kilometers?`, ans: (l * d) / 100, w: [(d / 100) * (l + 1), (100 * l) / d, l * d, d / l], e: `Har 100 km ga ${l} litr, ya'ni 1 km ga $${dec(l / 100)}$ litr. ${d} km uchun: $${dec(l / 100)}\\cdot ${d} = ${dec((l * d) / 100)}$ litr.` };
      },
    ])();
    return num({ prompt: c.p, ans: c.ans, wrong: c.w, keepFrac: true, fmt: dec, verify: c.ans > 0 && Number.isFinite(c.ans), expl: c.e });
  }),
  tpl('t4m_pctOfPct', T4, 2, ['spr', 'mc'], (r) => {
    const p = pick(r, [20, 25, 30, 40, 50, 60]);
    const q = pick(r, [10, 20, 25, 30, 40, 50, 75]);
    const ans = (p * q) / 100;
    return num({
      prompt: `At a high school, ${p}% of the students are seniors. Of the seniors, ${q}% play on a sports team. What percent of all the students at the school are seniors who play on a sports team?`,
      ans,
      wrong: [p + q, Math.abs(p - q), q, (p * q) / 10],
      keepFrac: true,
      fmt: pct,
      verify: eq(1000 * (p / 100) * (q / 100), (1000 * ans) / 100),
      expl: `Foizning foizi ko'paytiriladi: $${dec(p / 100)}\\cdot ${dec(q / 100)} = ${dec((p * q) / 10000)}$, ya'ni $${dec(ans)}\\%$. Masalan, 1000 o'quvchidan ${(10 * p)} nafari bitiruvchi, ulardan ${dec((10 * p * q) / 100)} nafari sportchi.`,
    });
  }),
  tpl('t4m_bestFit', T4, 2, ['mc', 'spr'], (r) => {
    const a = pick(r, [1.2, 2.5, 3.4, 0.8, 4.5, 1.5]);
    const b = int(r, 5, 40);
    const x0 = pick(r, [10, 20, 30, 40, 50]);
    const ans = a * x0 + b;
    return num({
      prompt: `A scatterplot shows the relationship between the number of hours $x$ a group of students spent studying for a test and their scores $y$ on a practice quiz. The line of best fit for the data is $y = ${dec(a)}x + ${b}$. Based on the line of best fit, what is the predicted quiz score for a student who studied for ${x0} hours?`,
      ans,
      wrong: [a * x0, a + b * x0, (x0 - b) / a, ans + a * 2],
      keepFrac: true,
      fmt: dec,
      verify: eq(ans, Number(dec(a)) * x0 + b),
      expl: `Eng yaxshi moslashuv chizig'iga $x = ${x0}$ ni qo'yamiz: $y = ${dec(a)}\\cdot ${x0} + ${b} = ${dec(a * x0)} + ${b} = ${dec(ans)}$. Bu bashorat, aniq qiymat emas.`,
    });
  }),
  tpl('t4m_weighted', T4, 2, ['spr', 'mc'], (r) => {
    const n1 = int(r, 10, 30);
    const n2 = int(r, 10, 30);
    const m1 = int(r, 60, 90);
    const m2 = int(r, 60, 90);
    const tot = n1 * m1 + n2 * m2;
    let N2 = n2;
    let T = tot;
    // butun yoki 2 xonali o'nli chiqsin
    while (((T * 100) / (n1 + N2)) % 1) {
      N2++;
      T = n1 * m1 + N2 * m2;
    }
    const ans = T / (n1 + N2);
    return num({
      prompt: `Class A has ${n1} students, and their mean score on a test was ${m1}. Class B has ${N2} students, and their mean score on the same test was ${m2}. What is the mean score of all ${n1 + N2} students in the two classes?`,
      ans,
      wrong: [(m1 + m2) / 2, ans + 1, (n1 * m2 + N2 * m1) / (n1 + N2), Math.max(m1, m2)],
      keepFrac: true,
      fmt: dec,
      verify: eq(mean([...Array(n1).fill(m1), ...Array(N2).fill(m2)]), ans),
      expl: `Jami ball: $${n1}\\cdot ${m1} + ${N2}\\cdot ${m2} = ${T}$. O'rtacha: $\\frac{${T}}{${n1 + N2}} = ${dec(ans)}$. Sinflar soni har xil, shuning uchun ikki o'rtachaning oddiy o'rtachasi noto'g'ri.`,
    });
  }),
  tpl('t4m_medianFreq', T4, 2, ['spr', 'mc'], (r) => {
    const vals = [1, 2, 3, 4, 5].map((v) => v + int(r, 0, 1) * 0);
    const base = int(r, 0, 3);
    const xs = vals.map((v) => v + base);
    const counts = xs.map(() => int(r, 1, 9));
    const data = xs.flatMap((x, i) => Array(counts[i]).fill(x));
    const ans = median(data);
    const modeV = xs[counts.indexOf(Math.max(...counts))];
    return num({
      prompt: `The frequency table shows the number of hours of sleep reported by each student in a group, rounded to the nearest hour.\n\n${table(['Hours of sleep', 'Frequency'], xs.map((x, i) => [x + 4, counts[i]]))}\n\nWhat is the median number of hours of sleep for the students in the group?`,
      ans: ans + 4,
      wrong: [modeV + 4, xs[2] + 4, Math.round(mean(data)) + 4, median(counts), xs[1] + 4, xs[3] + 4],
      keepFrac: true,
      fmt: dec,
      verify: eq(median(data.map((d) => d + 4)), ans + 4),
      expl: `Jami $${data.length}$ o'quvchi. Qiymatlarni tartib bilan joylashtirsak, ${data.length % 2 ? `$${(data.length + 1) / 2}$-o'rindagi` : `$${data.length / 2}$- va $${data.length / 2 + 1}$-o'rindagilarning o'rtachasi`} qiymat — $${dec(ans + 4)}$. Mediana chastotalar ustunining o'rtasi emas, qiymatlar ustunidan olinadi.`,
    });
  }),
  tpl('t4m_reverse', T4, 2, ['spr', 'mc'], (r) => {
    const p = pick(r, [10, 15, 20, 25, 30, 40]);
    const O = pick(r, [40, 60, 80, 120, 160, 200, 240]);
    const up = r() < 0.4;
    const S = up ? O * (1 + p / 100) : O * (1 - p / 100);
    return num({
      prompt: up
        ? `After a ${p}% increase, the price of a concert ticket is ${usd(S)}. What was the price, in dollars, of the ticket before the increase?`
        : `After a ${p}% discount, the sale price of a coat is ${usd(S)}. What was the original price, in dollars, of the coat?`,
      ans: O,
      wrong: up ? [S * (1 - p / 100), S - p, S / (1 - p / 100)] : [S * (1 + p / 100), S + p, S / (1 + p / 100)],
      keepFrac: true,
      fmt: dec,
      verify: eq(up ? O * (1 + p / 100) : O * (1 - p / 100), S),
      expl: up
        ? `Yangi narx asl narxning $${dec(1 + p / 100)}$ qismi: $${dec(1 + p / 100)}x = ${dec(S)}$, demak $x = ${O}$. Yangi narxdan $${p}\\%$ ni ayirish xato — foiz asl narxdan olingan.`
        : `Sotuv narxi asl narxning $${dec(1 - p / 100)}$ qismi: $${dec(1 - p / 100)}x = ${dec(S)}$, demak $x = ${O}$. Sotuv narxiga $${p}\\%$ qo'shish xato — chegirma asl narxdan olingan.`,
    });
  }),
];

// ───────────────────────────── T4 · qiyin ─────────────────────────────

const t4h: Tpl[] = [
  tpl('t4h_margin', T4, 3, ['mc'], (r) => {
    const p = int(r, 30, 70);
    const m = pick(r, [2, 3, 4, 5]);
    const c = pick(r, [
      { pop: 'all students at the high school', smp: 'students at a large city high school', what: 'support a later school start time', other: 'all high school students in the country' },
      { pop: 'all registered voters in a town', smp: 'registered voters in the town', what: 'favor building a new park', other: 'all registered voters in the state' },
      { pop: 'all customers of an online store', smp: 'customers of the store', what: 'are satisfied with delivery times', other: 'all online shoppers in the country' },
    ]);
    return txt({
      prompt: `A researcher selected a random sample of ${c.smp} and found that ${p}% of the people in the sample ${c.what}. The margin of error for this estimate is ${m}%. Which of the following is the most appropriate conclusion?`,
      correct: `It is plausible that between ${p - m}% and ${p + m}% of ${c.pop} ${c.what}.`,
      wrong: [`Exactly ${p}% of ${c.pop} ${c.what}.`, `It is plausible that between ${p - m}% and ${p + m}% of ${c.other} ${c.what}.`, `It is plausible that between ${p - 2 * m}% and ${p + 2 * m}% of ${c.pop} ${c.what}, but not between ${p - m}% and ${p + m}%.`],
      verify: p - m > 0 && p + m < 100,
      wrongOk: [true, true, true],
      expl: `Xato chegarasi bilan baho oraliq beradi: $${p} \\pm ${m}$, ya'ni $${p - m}\\%$ dan $${p + m}\\%$ gacha. Xulosa faqat tanlama olingan to'plamga (${c.pop}) tegishli; aniq $${p}\\%$ deyish yoki boshqa kengroq to'plamga umumlashtirish noto'g'ri.`,
    });
  }),
  tpl('t4h_sd', T4, 3, ['mc'], (r) => {
    const center = int(r, 20, 60);
    const kind = pick(r, ['A', 'B', 'same'] as const);
    const tight = [center - 2, center - 1, center, center, center + 1, center + 2];
    const wide = [center - 9, center - 5, center, center, center + 5, center + 9];
    const shift = int(r, 5, 15);
    const A = kind === 'A' ? wide : tight;
    const B = kind === 'B' ? wide : kind === 'same' ? tight.map((x) => x + shift) : tight;
    const label = { A: 'Data set A', B: 'Data set B', same: 'The standard deviations are equal.' } as const;
    const truth = Math.abs(sd(A) - sd(B)) < 1e-9 ? 'same' : sd(A) > sd(B) ? 'A' : 'B';
    return txt({
      prompt: `Data set A: ${A.join(', ')}\nData set B: ${B.join(', ')}\nWhich data set has the greater standard deviation?`,
      correct: label[kind],
      wrong: [...Object.entries(label).filter(([k]) => k !== kind).map(([, v]) => v), 'There is not enough information to compare the standard deviations.'],
      verify: truth === kind,
      wrongOk: [true, true, true],
      expl:
        kind === 'same'
          ? `B to'plam — A ning har bir qiymatiga $${shift}$ qo'shilgani. Hamma qiymatni bir xil songa siljitish tarqoqlikni o'zgartirmaydi, shuning uchun standart chetlanishlar teng.`
          : `Standart chetlanish qiymatlar o'rtachadan qanchalik tarqalganini o'lchaydi. Ikkala to'plamning o'rtachasi $${center}$, lekin ${kind} to'plam qiymatlari o'rtachadan uzoqroq (masalan, $${center - 9}$ va $${center + 9}$), shuning uchun uning standart chetlanishi katta.`,
    });
  }),
  tpl('t4h_outlier', T4, 3, ['mc'], (r) => {
    const xs = Array.from({ length: 6 }, () => int(r, 20, 40)).sort((a, b) => a - b);
    const low = r() < 0.5;
    const out = low ? int(r, 1, 6) : int(r, 80, 120);
    // mediana o'zgarmasligi uchun: chetlovchi qiymat qo'shilgan to'plamda 7 qiymat, olib tashlansa 6 — mediana o'zgarishi mumkin
    const withOut = [...xs, out];
    const dMean = mean(xs) - mean(withOut);
    const dMed = median(xs) - median(withOut);
    const word = (d: number) => (Math.abs(d) < 1e-9 ? 'stays the same' : d > 0 ? 'increases' : 'decreases');
    const correct = `The mean ${word(dMean)}, and the median ${word(dMed)}.`;
    const pool = ['increases', 'decreases', 'stays the same'].flatMap((a) => ['increases', 'decreases', 'stays the same'].map((b) => `The mean ${a}, and the median ${b}.`));
    const wr = shuffle(r, pool.filter((p) => p !== correct));
    const prefer = [`The mean ${word(dMean)}, and the median stays the same.`, `The mean stays the same, and the median ${word(dMed)}.`, `The mean ${word(-dMean)}, and the median ${word(-dMed)}.`].filter((p) => p !== correct);
    const wrong = [...new Set([...prefer, ...wr])].slice(0, 3);
    return txt({
      prompt: `The data set ${withOut.join(', ')} includes the value ${out}, which is an outlier. If the value ${out} is removed from the data set, which statement best describes how the mean and the median of the data set change?`,
      correct,
      wrong,
      verify: Math.abs(dMean) > 1e-9,
      wrongOk: wrong.map((w) => w !== correct),
      expl: `Chetlovchi qiymat ${low ? 'juda kichik' : 'juda katta'}, u o'rtachani ${low ? 'pastga' : 'yuqoriga'} tortadi: olib tashlansa, o'rtacha $${dec(mean(withOut))}$ dan $${dec(mean(xs))}$ ga ${dMean > 0 ? 'ortadi' : 'kamayadi'}. Mediana $${dec(median(withOut))}$ dan $${dec(median(xs))}$ ga o'tadi — ${Math.abs(dMed) < 1e-9 ? 'o\'zgarmaydi' : dMed > 0 ? 'biroz ortadi' : 'biroz kamayadi'}; mediana chetlovchi qiymatga kam sezgir.`,
    });
  }),
  tpl('t4h_pctChain', T4, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const p = pick(r, [20, 25, 50, 40, 60]);
      const q = pick(r, [10, 20, 25, 40]);
      const ans = (1 + p / 100) * (1 - q / 100) * 100;
      return num({
        prompt: `The value of $a$ is ${p}% greater than the value of $b$, and the value of $b$ is ${q}% less than the value of $c$. The value of $a$ is what percent of the value of $c$?`,
        ans,
        wrong: [100 + p - q, (1 - p / 100) * (1 + q / 100) * 100, p + q, 100 - q],
        keepFrac: true,
        fmt: pct,
        verify: eq((((c: number) => c * (1 - q / 100) * (1 + p / 100))(200) / 200) * 100, ans),
        expl: `$b = ${dec(1 - q / 100)}c$ va $a = ${dec(1 + p / 100)}b = ${dec(1 + p / 100)}\\cdot ${dec(1 - q / 100)}c = ${dec(ans / 100)}c$. Demak $a$ son $c$ ning $${dec(ans)}\\%$ i.`,
      });
    }
    const p = pick(r, [12, 15, 18, 24, 30, 36]);
    const q = pick(r, [8, 9, 10, 20, 40, 45]);
    const ans = (100 * p) / q;
    return num({
      prompt: `If ${p}% of $x$ is equal to ${q}% of $y$, where $x$ and $y$ are positive, then $y$ is what percent of $x$?`,
      ans,
      wrong: [(100 * q) / p, p + q, p - q + 100, (p * q) / 100],
      keepFrac: true,
      fmt: pct,
      verify: eq((((p / 100) * 50) / (q / 100) / 50) * 100, ans),
      expl: `$${dec(p / 100)}x = ${dec(q / 100)}y$ dan $y = \\frac{${p}}{${q}}x = ${dec(p / q)}x$. Demak $y$ son $x$ ning $${dec(ans)}\\%$ i.`,
    });
  }),
  tpl('t4h_convert', T4, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const A = pick(r, [1.5, 2, 2.4, 3.2, 4, 0.8]);
      const g = pick(r, [15, 20, 25, 30, 40]);
      const ans = (A * 10000 * g) / 1000;
      return num({
        prompt: `A farmer plans to plant wheat on a field with an area of ${dec(A)} hectares. The recommended amount of seed is ${g} grams per square meter. How many kilograms of seed does the farmer need for the whole field? (1 hectare = 10,000 square meters and 1 kilogram = 1,000 grams)`,
        ans,
        wrong: [A * g, (A * 10000 * g) / 100, (A * g * 1000) / 10000, ans * 10],
        keepFrac: true,
        fmt: dec,
        verify: eq(A * 1e4 * g * 1e-3, ans),
        expl: `Maydon: $${dec(A)}\\cdot 10{,}000 = ${big(A * 10000)}$ m². Urug': $${big(A * 10000)}\\cdot ${g} = ${big(A * 10000 * g)}$ g. Kilogrammga: $\\frac{${big(A * 10000 * g)}}{1000} = ${dec(ans)}$ kg.`,
      });
    }
    const R = pick(r, [12500, 12600, 12800, 13000]);
    const D = pick(r, [200, 250, 300, 400]);
    const T = pick(r, [60000, 75000, 90000, 120000]);
    const ans = Math.floor((D * R) / T);
    return num({
      prompt: `A tourist exchanged ${usd(D)} for Uzbek soum at a rate of ${big(R)} soum per dollar. A ticket to a museum in Samarkand costs ${big(T)} soum. What is the greatest number of tickets the tourist can buy with the exchanged money?`,
      ans,
      wrong: [ans + 1, Math.floor((D * T) / R), Math.floor(R / T) * D + 1, Math.round(D / (T / 1000))],
      verify: ans * T <= D * R && (ans + 1) * T > D * R,
      expl: `Almashtirilgan pul: $${D}\\cdot ${big(R).replace(/,/g, '{,}')} = ${big(D * R).replace(/,/g, '{,}')}$ so'm. Chiptalar soni: $\\frac{${big(D * R).replace(/,/g, '{,}')}}{${big(T).replace(/,/g, '{,}')}} = ${dec((D * R) / T)}$, butun qismi — $${ans}$ ta chipta.`,
    });
  }),
  tpl('t4h_condUnknown', T4, 3, ['spr', 'mc'], (r) => {
    const [num1, den] = pick(r, [[1, 4], [2, 5], [1, 3], [3, 8], [2, 3], [3, 5]] as const);
    const k = int(r, 3, 9);
    const a = num1 * k;
    const total = den * k;
    const b = total - a;
    const c = int(r, 10, 40);
    const d = int(r, 10, 40);
    return num({
      prompt: `A survey asked members of a gym which type of class they prefer. The table shows some of the results.\n\n${table(['', 'Yoga', 'Cycling'], [['Morning members', a, 'x'], ['Evening members', c, d]])}\n\nIf a morning member is selected at random, the probability that the member prefers yoga is $\\frac{${num1}}{${den}}$. What is the value of $x$?`,
      ans: b,
      wrong: [a, total, Math.round((a * den) / num1) + c, (a + c) * den - (a + c)],
      verify: eq(a / (a + b), num1 / den),
      expl: `Ertalabki a'zolar orasida yoga tanlaganlar ulushi: $\\frac{${a}}{${a} + x} = \\frac{${num1}}{${den}}$. Ko'paytirsak: $${den}\\cdot ${a} = ${num1}(${a} + x)$, ya'ni $${den * a} = ${num1 * a} + ${num1 === 1 ? '' : num1}x$. Demak $x = ${b}$.`,
    });
  }),
  tpl('t4h_ratioChain', T4, 3, ['spr', 'mc'], (r) => {
    const [a1, b1] = pick(r, [[3, 5], [2, 3], [4, 7], [5, 2], [3, 4]] as const);
    const [b2, c2] = pick(r, [[2, 7], [3, 4], [5, 6], [4, 9], [3, 2]] as const);
    // a : c = a1·b2 : b1·c2
    const A = a1 * b2;
    const C = b1 * c2;
    const g = gcd(A, C);
    const k = int(r, 2, 6);
    const c = (C / g) * k;
    const ans = (A / g) * k;
    return num({
      prompt: `In a garden, the ratio of tulips to roses is ${a1} to ${b1}, and the ratio of roses to lilies is ${b2} to ${c2}. If there are ${c} lilies in the garden, how many tulips are there?`,
      ans,
      wrong: [(c * a1) / c2, (c * c2) / a1, (c * b2) / c2, ans + k],
      verify: eq(ans / ((ans * b1) / a1), a1 / b1) && eq(((ans * b1) / a1) / c, b2 / c2),
      expl: `Atirgullar ikki nisbatda ham qatnashadi, shuning uchun ularni umumiy songa keltiramiz: lola : atirgul : liliya $= ${A} : ${b1 * b2} : ${C}$. Demak lola : liliya $= ${A / g} : ${C / g}$, bir ulush $\\frac{${c}}{${C / g}} = ${k}$ va lolalar $${A / g}\\cdot ${k} = ${ans}$.`,
    });
  }),
  tpl('t4h_study', T4, 3, ['mc'], (r) => {
    const c = pick(r, [
      {
        p: `A researcher wants to know whether a new study app improves test scores. She selects 200 volunteers from a large university and randomly assigns 100 of them to use the app and the other 100 not to use it. The group that used the app had a significantly higher mean test score. Which conclusion is best supported by the study?`,
        c: `Using the app is likely to cause higher test scores for volunteers similar to those in the study.`,
        w: [`Using the app is likely to cause higher test scores for all students in the country.`, `There is an association between using the app and test scores, but no conclusion about cause can be made.`, `No conclusion can be made because the volunteers were not selected at random.`],
        e: `Tasodifiy taqsimlash (random assignment) sabab-oqibat xulosasiga imkon beradi. Lekin ishtirokchilar ko'ngillilar, tasodifiy tanlanmagan — xulosani faqat shunga o'xshash talabalarga umumlashtirish mumkin.`,
      },
      {
        p: `A city randomly selected 500 adult residents and asked how many hours per week they exercise and how many hours they sleep per night. Residents who exercised more tended to sleep more. Which conclusion is best supported by the survey?`,
        c: `Among adult residents of the city, more exercise is associated with more sleep.`,
        w: [`Exercising more causes adult residents of the city to sleep more.`, `Among all adults in the world, more exercise is associated with more sleep.`, `No conclusion can be made about the residents of the city.`],
        e: `Aholi tasodifiy tanlangan, shuning uchun natijani shahar kattalariga umumlashtirish mumkin. Ammo bu kuzatuv tadqiqoti — tasodifiy taqsimlash yo'q, shuning uchun faqat bog'liqlik haqida gapirish mumkin, sabab haqida emas.`,
      },
      {
        p: `To study a new fertilizer, a farmer chose 40 plots of land at random from his farm and randomly assigned 20 plots to receive the fertilizer and 20 plots to receive no fertilizer. The fertilized plots produced significantly more corn on average. Which conclusion is best supported?`,
        c: `The fertilizer is likely to increase corn production on plots of land at this farm.`,
        w: [`The fertilizer is likely to increase corn production on all farms in the country.`, `The fertilizer and corn production are associated, but the fertilizer does not cause the increase.`, `The fertilizer will increase corn production on every plot at this farm.`],
        e: `Uchastkalar fermadan tasodifiy tanlangan va tasodifiy taqsimlangan — demak shu ferma uchastkalari uchun sabab-oqibat xulosasi o'rinli. Boshqa fermalarga umumlashtirib bo'lmaydi, «har bir uchastka» deyish ham haddan oshish.`,
      },
    ]);
    return txt({ prompt: c.p, correct: c.c, wrong: c.w, verify: true, wrongOk: [true, true, true], expl: c.e });
  }),
  tpl('t4h_meanUnknown', T4, 3, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, [[1, 2, 3], [2, 3, 5], [1, 3, 4], [2, 4, 6]] as const);
    const x = int(r, 2, 9);
    const N = int(r, 5, 30);
    const n = 4;
    const tot = (a + b + c) * x + N;
    let M = tot / n;
    let NN = N;
    while (!Number.isInteger(M)) {
      NN++;
      M = ((a + b + c) * x + NN) / n;
    }
    const term = (k: number) => (k === 1 ? 'x' : `${k}x`);
    return num({
      prompt: `The mean of the four numbers $${term(a)}$, $${term(b)}$, $${term(c)}$, and $${NN}$ is $${M}$. What is the value of $x$?`,
      ans: x,
      wrong: [(M - NN) / (a + b + c), (M * 3 - NN) / (a + b + c), (n * M + NN) / (a + b + c), x + 1],
      verify: eq((a * x + b * x + c * x + NN) / 4, M),
      expl: `Yig'indi $= 4\\cdot ${M} = ${4 * M}$. Shuning uchun $${a + b + c}x + ${NN} = ${4 * M}$, ya'ni $${a + b + c}x = ${4 * M - NN}$ va $x = ${x}$.`,
    });
  }),
  tpl('t4h_compound', T4, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const p = pick(r, [10, 20, 30, 50]);
      const n = p === 10 ? pick(r, [2, 3]) : 2;
      const ans = ((1 + p / 100) ** n - 1) * 100;
      return num({
        prompt: `The number of subscribers to a channel increased by ${p}% each year for ${n} consecutive years. By what percent did the number of subscribers increase over the ${n}-year period?`,
        ans: Number(dec(ans)),
        wrong: [p * n, p ** n / 100 + p, p * n + 1, (1 + p / 100) ** n * 100],
        keepFrac: true,
        fmt: pct,
        verify: eq(Number(dec(ans)), Math.round(((100 * (1 + p / 100) ** n) - 100) * 1e4) / 1e4),
        expl: `Har yili $${dec(1 + p / 100)}$ ga ko'paytiriladi: ${n} yilda $${dec(1 + p / 100)}^{${n}} = ${dec((1 + p / 100) ** n)}$. Demak o'sish $${dec(ans)}\\%$; foizlarni qo'shish ($${p * n}\\%$) xato, chunki har yilgi o'sish oldingi o'sgan qiymatdan olinadi.`,
      });
    }
    const p = pick(r, [20, 25, 50, 40, 60, 75]);
    const ans = (p / (100 - p)) * 100;
    return num({
      prompt: `The price of a product decreased by ${p}%. By what percent must the new price increase to return to the original price?`,
      ans,
      wrong: [p, 100 - p, p / 2 + p, (p / (100 + p)) * 100],
      keepFrac: true,
      fmt: pct,
      verify: eq(100 * (1 - p / 100) * (1 + ans / 100), 100),
      expl: `Asl narx 100 bo'lsa, yangi narx $${100 - p}$. Qaytish uchun $${p}$ ga oshish kerak: $\\frac{${p}}{${100 - p}}\\cdot 100\\% = ${dec(ans)}\\%$. Asos endi kichikroq, shuning uchun foiz $${p}\\%$ dan katta.`,
    });
  }),
];

// ───────────────────────────── T5 · oson ─────────────────────────────

const t5e: Tpl[] = [
  tpl('t5e_angleSum', T5, 1, ['spr', 'mc'], (r) => {
    const a = int(r, 25, 85);
    const b = int(r, 25, 150 - a);
    const ans = 180 - a - b;
    return num({
      prompt: `In triangle $ABC$, the measure of angle $A$ is $${a}^\\circ$ and the measure of angle $B$ is $${b}^\\circ$. What is the measure, in degrees, of angle $C$?`,
      ans,
      wrong: [360 - a - b, 90 - a + b, a + b, 180 - a],
      verify: a + b + ans === 180,
      expl: `Uchburchak ichki burchaklari yig'indisi $180^\\circ$. Demak $\\angle C = 180^\\circ - ${a}^\\circ - ${b}^\\circ = ${ans}^\\circ$.`,
    });
  }),
  tpl('t5e_rect', T5, 1, ['spr', 'mc'], (r) => {
    const w = int(r, 3, 15);
    const l = w + int(r, 1, 12);
    const P = 2 * (l + w);
    return num({
      prompt: `A rectangle has a perimeter of ${P} centimeters and a length of ${l} centimeters. What is the area, in square centimeters, of the rectangle?`,
      ans: l * w,
      wrong: [l * (P / 2), l * (P - 2 * l), P * l, w * w],
      verify: 2 * l + 2 * w === P,
      expl: `Perimetr $2(\\ell + w) = ${P}$, demak $\\ell + w = ${P / 2}$ va kenglik $w = ${P / 2} - ${l} = ${w}$. Yuza $= ${l}\\cdot ${w} = ${l * w}$ sm².`,
    });
  }),
  tpl('t5e_circle', T5, 1, ['mc'], (r) => {
    const rad = int(r, 2, 12);
    const area = r() < 0.5;
    const giveD = r() < 0.5;
    const ans = area ? rad * rad : 2 * rad;
    return num({
      prompt: `A circle has a ${giveD ? `diameter of ${2 * rad}` : `radius of ${rad}`} inches. What is the ${area ? 'area, in square inches,' : 'circumference, in inches,'} of the circle?`,
      ans,
      wrong: area ? [2 * rad, 4 * rad * rad, rad, 2 * rad * rad] : [rad * rad, rad, 4 * rad, rad / 2],
      fmt: piF,
      verify: eq(area ? Math.PI * rad ** 2 : Math.PI * 2 * rad, ans * Math.PI),
      expl: area
        ? `${giveD ? `Radius diametrning yarmi: $${rad}$. ` : ''}Doira yuzi $A = \\pi r^2 = \\pi\\cdot ${rad}^2 = ${rad * rad}\\pi$ kv. dyuym. $2\\pi r$ — aylana uzunligi, yuz emas.`
        : `${giveD ? `Radius diametrning yarmi: $${rad}$. ` : ''}Aylana uzunligi $C = 2\\pi r = 2\\pi\\cdot ${rad} = ${2 * rad}\\pi$ dyuym. $\\pi r^2$ — yuz formulasi.`,
    });
  }),
  tpl('t5e_pyth', T5, 1, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES.slice(0, 4));
    const k = a === 3 ? int(r, 1, 4) : 1;
    const askHyp = r() < 0.6;
    const ans = askHyp ? c * k : b * k;
    return num({
      prompt: askHyp
        ? `A right triangle has legs of lengths ${a * k} and ${b * k}. What is the length of the hypotenuse?`
        : `A right triangle has a hypotenuse of length ${c * k} and one leg of length ${a * k}. What is the length of the other leg?`,
      ans,
      wrong: askHyp ? [(a + b) * k, b * k + 1, (a * k) ** 2 + (b * k) ** 2] : [c * k - a * k, (c + a) * k, c * k + 1],
      verify: askHyp ? (a * k) ** 2 + (b * k) ** 2 === ans ** 2 : (c * k) ** 2 - (a * k) ** 2 === ans ** 2,
      expl: askHyp
        ? `Pifagor teoremasi: $c^2 = ${a * k}^2 + ${b * k}^2 = ${(a * k) ** 2} + ${(b * k) ** 2} = ${(c * k) ** 2}$. Demak $c = ${c * k}$.`
        : `Pifagor teoremasi: $b^2 = ${c * k}^2 - ${a * k}^2 = ${(c * k) ** 2} - ${(a * k) ** 2} = ${(b * k) ** 2}$. Demak $b = ${b * k}$.`,
    });
  }),
  tpl('t5e_box', T5, 1, ['spr', 'mc'], (r) => {
    const l = int(r, 3, 12);
    const w = int(r, 2, 9);
    const h = int(r, 2, 10);
    const V = l * w * h;
    const askH = r() < 0.5;
    return num({
      prompt: askH
        ? `A rectangular box has a volume of ${V} cubic inches. The length of the box is ${l} inches and the width is ${w} inches. What is the height, in inches, of the box?`
        : `A rectangular prism has a length of ${l} centimeters, a width of ${w} centimeters, and a height of ${h} centimeters. What is the volume, in cubic centimeters, of the prism?`,
      ans: askH ? h : V,
      wrong: askH ? [V / (l + w), V - l * w, l + w] : [l + w + h, 2 * (l * w + w * h + l * h), l * w],
      verify: l * w * h === V,
      expl: askH ? `Hajm $V = \\ell wh$: $${V} = ${l}\\cdot ${w}\\cdot h = ${l * w}h$. Demak $h = \\frac{${V}}{${l * w}} = ${h}$ dyuym.` : `To'g'ri burchakli parallelepiped hajmi $V = \\ell wh = ${l}\\cdot ${w}\\cdot ${h} = ${V}$ sm³. Sirt yuzi formulasi bilan adashtirmang.`,
    });
  }),
  tpl('t5e_parallel', T5, 1, ['mc', 'spr'], (r) => {
    const a = int(r, 35, 145);
    if (a === 90) return num({ prompt: '', ans: 0, wrong: [], verify: false, expl: '' });
    const kind = pick(r, ['same-side', 'alternate', 'corresponding'] as const);
    const ans = kind === 'same-side' ? 180 - a : a;
    const desc = {
      'same-side': 'same-side interior angles',
      alternate: 'alternate interior angles',
      corresponding: 'corresponding angles',
    }[kind];
    return num({
      prompt: `Two parallel lines are intersected by a transversal. Angles $P$ and $Q$ are ${desc} formed by the transversal. If the measure of angle $P$ is $${a}^\\circ$, what is the measure, in degrees, of angle $Q$?`,
      ans,
      wrong: kind === 'same-side' ? [a, 90 - a, 360 - a, 2 * a] : [180 - a, 90 + a, 360 - a, a / 2],
      verify: kind === 'same-side' ? a + ans === 180 : a === ans,
      expl: kind === 'same-side' ? `Parallel chiziqlarda bir tomonli ichki burchaklar yig'indisi $180^\\circ$. Demak $Q = 180^\\circ - ${a}^\\circ = ${ans}^\\circ$.` : `Parallel chiziqlarda ${kind === 'alternate' ? 'ichki almashinuvchi' : 'mos'} burchaklar teng. Demak $Q = ${a}^\\circ$.`,
    });
  }),
  tpl('t5e_sohcah', T5, 1, ['mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES.slice(0, 4));
    const fn = pick(r, ['sin', 'cos', 'tan'] as const);
    const val = { sin: a / c, cos: b / c, tan: a / b }[fn];
    const ws = { sin: [b / c, a / b, c / a], cos: [a / c, b / a, c / b], tan: [b / a, a / c, b / c] }[fn];
    return num({
      prompt: `In right triangle $ABC$, angle $C$ is a right angle, $BC = ${a}$, $AC = ${b}$, and $AB = ${c}$. What is the value of $\\${fn} A$?`,
      ans: val,
      wrong: ws,
      keepFrac: true,
      verify: eq(Math[fn](Math.atan2(a, b)), val),
      expl: `$A$ burchakka qarshi katet $BC = ${a}$, yopishgan katet $AC = ${b}$, gipotenuza $AB = ${c}$. ${fn === 'sin' ? `$\\sin A = \\frac{\\text{qarshi}}{\\text{gipotenuza}} = \\frac{${a}}{${c}}$.` : fn === 'cos' ? `$\\cos A = \\frac{\\text{yopishgan}}{\\text{gipotenuza}} = \\frac{${b}}{${c}}$.` : `$\\tan A = \\frac{\\text{qarshi}}{\\text{yopishgan}} = \\frac{${a}}{${b}}$.`}`,
    });
  }),
  tpl('t5e_similar', T5, 1, ['spr', 'mc'], (r) => {
    const k = pick(r, [2, 3, 1.5, 2.5, 4]);
    const a = 2 * int(r, 2, 8);
    const b = 2 * int(r, 2, 8);
    const ans = b * k;
    return num({
      prompt: `Triangle $ABC$ is similar to triangle $DEF$, where $A$ corresponds to $D$, $B$ corresponds to $E$, and $C$ corresponds to $F$. If $AB = ${a}$, $BC = ${b}$, and $DE = ${dec(a * k)}$, what is the length of $EF$?`,
      ans,
      wrong: [b + (a * k - a), (b * a) / (a * k), a * k, ans + k],
      keepFrac: true,
      fmt: dec,
      verify: eq((a * k) / a, ans / b),
      expl: `O'xshashlik koeffitsienti: $\\frac{DE}{AB} = \\frac{${dec(a * k)}}{${a}} = ${dec(k)}$. Demak $EF = ${dec(k)}\\cdot BC = ${dec(k)}\\cdot ${b} = ${dec(ans)}$. Tomonlar ko'paytiriladi, farq qo'shilmaydi.`,
    });
  }),
  tpl('t5e_iso', T5, 1, ['spr', 'mc'], (r) => {
    const v = 2 * int(r, 10, 70);
    const askBase = r() < 0.6;
    const base = (180 - v) / 2;
    return num({
      prompt: askBase
        ? `In isosceles triangle $PQR$, $PQ = PR$ and the measure of angle $P$ is $${v}^\\circ$. What is the measure, in degrees, of angle $Q$?`
        : `In isosceles triangle $PQR$, $PQ = PR$ and the measure of angle $Q$ is $${base}^\\circ$. What is the measure, in degrees, of angle $P$?`,
      ans: askBase ? base : v,
      wrong: askBase ? [180 - v, v, 90 - v / 4] : [base, 180 - base, 90 - base],
      verify: v + 2 * base === 180,
      expl: askBase ? `$PQ = PR$ bo'lgani uchun asosdagi burchaklar teng: $\\angle Q = \\angle R$. $2\\angle Q = 180^\\circ - ${v}^\\circ = ${180 - v}^\\circ$, demak $\\angle Q = ${base}^\\circ$.` : `Asosdagi burchaklar teng: $\\angle Q = \\angle R = ${base}^\\circ$. Demak $\\angle P = 180^\\circ - 2\\cdot ${base}^\\circ = ${v}^\\circ$.`,
    });
  }),
  tpl('t5e_cyl', T5, 1, ['mc'], (r) => {
    const rad = int(r, 2, 7);
    const h = int(r, 3, 12);
    const ans = rad * rad * h;
    return num({
      prompt: `A right circular cylinder has a radius of ${rad} centimeters and a height of ${h} centimeters. What is the volume, in cubic centimeters, of the cylinder?`,
      ans,
      wrong: [2 * rad * h, (rad * rad * h) / 3, 4 * rad * rad * h, rad * h],
      fmt: piF,
      verify: eq(Math.PI * rad ** 2 * h, ans * Math.PI),
      expl: `Silindr hajmi $V = \\pi r^2 h = \\pi\\cdot ${rad}^2\\cdot ${h} = ${ans}\\pi$ sm³. $\\frac{1}{3}$ ko'paytuvchi faqat konus hajmida bo'ladi.`,
    });
  }),
];

// ───────────────────────────── T5 · o'rta ─────────────────────────────

const t5m: Tpl[] = [
  tpl('t5m_cofunction', T5, 2, ['mc', 'spr'], (r) => {
    if (r() < 0.5) {
      const [a, b, c] = pick(r, TRIPLES);
      const ans = a / c;
      return num({
        prompt: `In right triangle $ABC$, angle $C$ is a right angle and $\\sin A = \\frac{${a}}{${c}}$. What is the value of $\\cos B$?`,
        ans,
        wrong: [b / c, c / a, b / a],
        keepFrac: true,
        verify: eq(Math.cos(Math.PI / 2 - Math.asin(a / c)), ans),
        expl: `To'g'ri burchakli uchburchakda $A + B = 90^\\circ$. $A$ ga qarshi katet $B$ ga yopishgan katet bo'ladi, shuning uchun $\\cos B = \\sin A = \\frac{${a}}{${c}}$.`,
      });
    }
    const x = int(r, 10, 80);
    const s = int(r, 2, 30);
    // sin(x°) = cos((s·?)) ... : sin(x) = cos(k)  =>  k = 90 - x
    const ans = 90 - x;
    return num({
      prompt: `In a right triangle, the measures of the two acute angles are $${x}^\\circ$ and $k^\\circ$. If $\\sin(${x}^\\circ) = \\cos(k^\\circ)$, what is the value of $k$?`,
      ans,
      wrong: [x, 180 - x, 90 + x, ans + s],
      verify: eq(Math.sin((x * Math.PI) / 180), Math.cos((ans * Math.PI) / 180)),
      expl: `Bir burchakning sinusi uni $90^\\circ$ gacha to'ldiruvchi burchakning kosinusiga teng: $\\sin x^\\circ = \\cos(90^\\circ - x^\\circ)$. Demak $k = 90 - ${x} = ${ans}$.`,
    });
  }),
  tpl('t5m_circleEq', T5, 2, ['mc', 'spr'], (r) => {
    const h = nz(r, -7, 7);
    const k = nz(r, -7, 7);
    const rad = int(r, 2, 11);
    const fx2 = (v: string, c: number) => `(${v} ${c > 0 ? '-' : '+'} ${Math.abs(c)})^2`;
    const askCenter = r() < 0.4;
    if (askCenter) {
      const show = (p: number, q: number) => `$(${p}, ${q})$`;
      const ws: [number, number][] = [[-h, -k], [h, -k], [-h, k]];
      return txt({
        prompt: `In the $xy$-plane, the graph of $${fx2('x', h)} + ${fx2('y', k)} = ${rad * rad}$ is a circle. What are the coordinates of the center of the circle?`,
        correct: show(h, k),
        wrong: ws.map(([p, q]) => show(p, q)),
        verify: eq((h - h) ** 2 + (k - k) ** 2, 0),
        wrongOk: ws.map(([p, q]) => p !== h || q !== k),
        expl: `Aylana tenglamasi $(x - h)^2 + (y - k)^2 = r^2$ ko'rinishida, markaz $(h, k)$. Qavs ichidagi ishoraga teskari olinadi: markaz $(${h}, ${k})$.`,
      });
    }
    return num({
      prompt: `In the $xy$-plane, the graph of $${fx2('x', h)} + ${fx2('y', k)} = ${rad * rad}$ is a circle. What is the radius of the circle?`,
      ans: rad,
      wrong: [rad * rad, (rad * rad) / 2, 2 * rad],
      verify: rad * rad === rad ** 2,
      expl: `Tenglamaning o'ng tomoni $r^2$ ga teng: $r^2 = ${rad * rad}$. Demak radius $r = ${rad}$; $${rad * rad}$ ning o'zi radius emas.`,
    });
  }),
  tpl('t5m_arc', T5, 2, ['mc', 'spr'], (r, mode) => {
    const theta = pick(r, [30, 40, 45, 60, 72, 90, 120, 135, 150]);
    const rad = pick(r, [3, 4, 5, 6, 8, 9, 10, 12, 15, 18]);
    const ans = (theta / 360) * 2 * rad;
    if (!Number.isInteger(ans * 2)) return num({ prompt: '', ans: 0, wrong: [], verify: false, expl: '' });
    return num({
      prompt: mode === 'spr'
        ? `A circle has a radius of ${rad} units. The length of an arc intercepted by a central angle of $${theta}^\\circ$ is $k\\pi$ units. What is the value of $k$?`
        : `A circle has a radius of ${rad} units. What is the length, in units, of an arc intercepted by a central angle of $${theta}^\\circ$?`,
      ans,
      wrong: [(theta / 360) * rad * rad, (theta / 360) * rad, (theta / 180) * 2 * rad, ans * 2],
      keepFrac: true,
      fmt: piF,
      verify: eq(((theta * Math.PI) / 180) * rad, ans * Math.PI),
      expl: `Yoy uzunligi butun aylananing $\\frac{${theta}}{360}$ qismi: $\\frac{${theta}}{360}\\cdot 2\\pi\\cdot ${rad} = ${piF(ans)}$. Yuz formulasi ($\\pi r^2$) ishlatilsa, sektor yuzi chiqadi.`,
    });
  }),
  tpl('t5m_special', T5, 2, ['mc'], (r) => {
    const k = int(r, 2, 9);
    const kind = pick(r, ['306090', '454590'] as const);
    if (kind === '454590') {
      const ans = { v: k * Math.SQRT2, t: `$${k}\\sqrt{2}$` };
      return num({
        prompt: `In isosceles right triangle $XYZ$, the length of each leg is ${k}. What is the length of the hypotenuse?`,
        ans,
        wrong: [{ v: 2 * k, t: `$${2 * k}$` }, { v: k * Math.sqrt(3), t: `$${k}\\sqrt{3}$` }, { v: k / Math.SQRT2, t: `$\\frac{${k}\\sqrt{2}}{2}$` }],
        verify: eq(ans.v ** 2, 2 * k * k),
        expl: `Teng yonli to'g'ri burchakli uchburchakda gipotenuza katetdan $\\sqrt{2}$ marta uzun: $${k}\\sqrt{2}$. Tekshiruv: $${k}^2 + ${k}^2 = ${2 * k * k} = (${k}\\sqrt{2})^2$.`,
      });
    }
    const hyp = 2 * k;
    const ans = { v: k * Math.sqrt(3), t: `$${k}\\sqrt{3}$` };
    return num({
      prompt: `In right triangle $JKL$, the measure of angle $J$ is $30^\\circ$, angle $K$ is a right angle, and the hypotenuse $JL$ has length ${hyp}. What is the length of side $JK$?`,
      ans,
      wrong: [{ v: k, t: `$${k}$` }, { v: hyp * Math.sqrt(3), t: `$${hyp}\\sqrt{3}$` }, { v: k * Math.SQRT2, t: `$${k}\\sqrt{2}$` }],
      verify: eq(hyp * Math.cos(Math.PI / 6), ans.v),
      expl: `$30^\\circ$-$60^\\circ$-$90^\\circ$ uchburchakda $30^\\circ$ ga qarshi katet gipotenuzaning yarmi: $KL = ${k}$. $JK$ esa $60^\\circ$ ga qarshi katet: $${k}\\sqrt{3}$.`,
    });
  }),
  tpl('t5m_sector', T5, 2, ['spr', 'mc'], (r) => {
    const theta = pick(r, [40, 45, 60, 72, 90, 120, 150, 30]);
    const rad = pick(r, [3, 4, 6, 8, 9, 10, 12]);
    const ans = (theta / 360) * rad * rad;
    if (!Number.isInteger(ans * 2)) return num({ prompt: '', ans: 0, wrong: [], verify: false, expl: '' });
    return num({
      prompt: `A circle has a radius of ${rad} meters. A sector of the circle has a central angle of $${theta}^\\circ$. The area of the sector is $k\\pi$ square meters. What is the value of $k$?`,
      ans,
      wrong: [(theta / 360) * 2 * rad, rad * rad, (theta / 180) * rad * rad, ans + 1],
      keepFrac: true,
      fmt: dec,
      verify: eq((((theta * Math.PI) / 180) * rad * rad) / 2, ans * Math.PI),
      expl: `Sektor yuzi doira yuzining $\\frac{${theta}}{360}$ qismi: $\\frac{${theta}}{360}\\cdot \\pi\\cdot ${rad}^2 = ${tex(ans)}\\pi$. Demak $k = ${tex(ans)}$.`,
    });
  }),
  tpl('t5m_solid', T5, 2, ['mc'], (r) => {
    if (r() < 0.5) {
      const rad = 3 * int(r, 1, 3);
      const ans = (4 / 3) * rad ** 3;
      return num({
        prompt: `A sphere has a radius of ${rad} inches. What is the volume, in cubic inches, of the sphere?`,
        ans,
        wrong: [4 * rad * rad, rad ** 3, (4 / 3) * rad * rad],
        fmt: piF,
        verify: eq((4 / 3) * Math.PI * rad ** 3, ans * Math.PI),
        expl: `Shar hajmi $V = \\frac{4}{3}\\pi r^3 = \\frac{4}{3}\\pi\\cdot ${rad ** 3} = ${ans}\\pi$ kub dyuym. $4\\pi r^2$ — sirt yuzi formulasi.`,
      });
    }
    const rad = int(r, 2, 6);
    const h = 3 * int(r, 1, 5);
    const ans = (rad * rad * h) / 3;
    return num({
      prompt: `A right circular cone has a base radius of ${rad} centimeters and a height of ${h} centimeters. What is the volume, in cubic centimeters, of the cone?`,
      ans,
      wrong: [rad * rad * h, (2 * rad * h) / 3, rad * h],
      fmt: piF,
      verify: eq((Math.PI * rad ** 2 * h) / 3, ans * Math.PI),
      expl: `Konus hajmi $V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi\\cdot ${rad * rad}\\cdot ${h} = ${ans}\\pi$ sm³. $\\frac{1}{3}$ ni unutsangiz, silindr hajmi chiqadi.`,
    });
  }),
  tpl('t5m_simArea', T5, 2, ['spr', 'mc'], (r) => {
    const [p, q] = pick(r, [[2, 3], [3, 4], [1, 2], [2, 5], [3, 5], [4, 5]] as const);
    const A1 = p * p * int(r, 2, 6);
    const ans = (A1 * q * q) / (p * p);
    return num({
      prompt: `Triangle $ABC$ is similar to triangle $DEF$. The ratio of the length of each side of triangle $ABC$ to the length of the corresponding side of triangle $DEF$ is ${p} to ${q}. If the area of triangle $ABC$ is ${A1} square units, what is the area, in square units, of triangle $DEF$?`,
      ans,
      wrong: [(A1 * q) / p, A1 + (q - p), (A1 * q ** 3) / p ** 3, ans + q],
      verify: eq(ans / A1, (q / p) ** 2),
      expl: `O'xshash shakllarda yuzalar nisbati tomonlar nisbatining kvadratiga teng: $\\left(\\frac{${q}}{${p}}\\right)^2 = \\frac{${q * q}}{${p * p}}$. Demak $DEF$ yuzi $${A1}\\cdot \\frac{${q * q}}{${p * p}} = ${ans}$.`,
    });
  }),
  tpl('t5m_polygon', T5, 2, ['spr', 'mc'], (r) => {
    const n = pick(r, [5, 6, 8, 9, 10, 12]);
    const each = r() < 0.6;
    const S = (n - 2) * 180;
    const ans = each ? S / n : S;
    const name = { 5: 'pentagon', 6: 'hexagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 12: 'dodecagon' }[n];
    return num({
      prompt: each ? `What is the measure, in degrees, of each interior angle of a regular ${name} (${n} sides)?` : `What is the sum of the measures, in degrees, of the interior angles of a ${name} (${n} sides)?`,
      ans,
      wrong: each ? [360 / n, 180 - 360 / n + 10, (n * 180) / n - 10] : [n * 180, (n - 1) * 180, 360],
      verify: each ? eq(180 - 360 / n, ans) : S === ans,
      expl: `$n$ burchakli ko'pburchak ichki burchaklari yig'indisi $(n - 2)\\cdot 180^\\circ = ${n - 2}\\cdot 180^\\circ = ${S}^\\circ$.${each ? ` Muntazam ko'pburchakda burchaklar teng: $\\frac{${S}}{${n}} = ${ans}^\\circ$.` : ` Formulani bitta uchdan chiquvchi diagonallar ko'pburchakni $${n - 2}$ ta uchburchakka bo'lishidan olamiz.`}`,
    });
  }),
  tpl('t5m_distance', T5, 2, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES.slice(0, 4));
    const k = a === 3 ? int(r, 1, 3) : 1;
    const x1 = int(r, -6, 4);
    const y1 = int(r, -6, 4);
    const sx = pick(r, [1, -1]);
    const sy = pick(r, [1, -1]);
    const x2 = x1 + sx * a * k;
    const y2 = y1 + sy * b * k;
    return num({
      prompt: `In the $xy$-plane, what is the distance between the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`,
      ans: c * k,
      wrong: [(a + b) * k, (c * k) ** 2, Math.abs(x2 + y2 - x1 - y1), c * k + 1],
      verify: eq(Math.hypot(x2 - x1, y2 - y1), c * k),
      expl: `Masofa formulasi: $d = \\sqrt{(${x2} - ${x1 < 0 ? `(${x1})` : x1})^2 + (${y2} - ${y1 < 0 ? `(${y1})` : y1})^2} = \\sqrt{${(a * k) ** 2} + ${(b * k) ** 2}} = \\sqrt{${(c * k) ** 2}} = ${c * k}$. Koordinatalar ayirmalari to'g'ri burchakli uchburchak katetlari, masofa esa uning gipotenuzasi.`,
    });
  }),
  tpl('t5m_radians', T5, 2, ['mc'], (r) => {
    const [n, d] = pick(r, [[5, 6], [2, 3], [3, 4], [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6]] as const);
    const deg = (180 * n) / d;
    const lab = (p: number, q: number) => ({ v: (p / q) * Math.PI, t: `$\\frac{${p === 1 ? '' : p}\\pi}{${q}}$` });
    const ans = lab(n, d);
    const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    const red = (p: number, q: number) => lab(p / g(p, q), q / g(p, q));
    return num({
      prompt: `What is the measure of an angle of $${deg}^\\circ$ in radians?`,
      ans,
      wrong: [red(d, n), red(n, 2 * d), red(2 * n, d)].filter((w) => !eq(w.v, ans.v)),
      verify: eq((deg * Math.PI) / 180, ans.v),
      expl: `Gradusni radianga o'tkazish uchun $\\frac{\\pi}{180}$ ga ko'paytiramiz: $${deg}\\cdot \\frac{\\pi}{180} = \\frac{${n}\\pi}{${d}}$. Eslatma: $180^\\circ = \\pi$ radian.`,
    });
  }),
];

// ───────────────────────────── T5 · qiyin ─────────────────────────────

const t5h: Tpl[] = [
  tpl('t5h_circleStd', T5, 3, ['spr', 'mc'], (r) => {
    const h = nz(r, -6, 6);
    const k = nz(r, -6, 6);
    const rad = int(r, 2, 9);
    const D = -2 * h;
    const E = -2 * k;
    const F = h * h + k * k - rad * rad;
    const t = (c: number, v: string) => (c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}${v}`);
    return num({
      prompt: `The equation $x^2 + y^2${t(D, 'x')}${t(E, 'y')}${t(F, '')} = 0$ defines a circle in the $xy$-plane. What is the radius of the circle?`,
      ans: rad,
      wrong: [rad * rad, Math.abs(F), Math.sqrt(Math.abs(F)), h * h + k * k],
      verify: [0, 1, 2].every((s) => {
        const ang = s + 0.3;
        const x = h + rad * Math.cos(ang);
        const y = k + rad * Math.sin(ang);
        return eq(x * x + y * y + D * x + E * y + F, 0);
      }),
      expl: `To'liq kvadratlar ajratamiz: $${fx2s('x', h)} + ${fx2s('y', k)} = ${-F} + ${h * h} + ${k * k} = ${rad * rad}$. Demak $r^2 = ${rad * rad}$ va radius $${rad}$.`,
    });
  }),
  tpl('t5h_trig', T5, 3, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES);
    const give = pick(r, ['tan', 'sin'] as const);
    const ans = b / c; // cos A = sin B
    const ask = pick(r, ['cos A', 'sin B'] as const);
    return num({
      prompt: `In right triangle $ABC$, angle $C$ is a right angle and $\\${give} A = \\frac{${a}}{${give === 'tan' ? b : c}}$. What is the value of $\\${ask.split(' ')[0]} ${ask.split(' ')[1]}$?`,
      ans,
      wrong: [a / c, a / b, c / b],
      keepFrac: true,
      verify: eq(give === 'tan' ? Math.cos(Math.atan(a / b)) : Math.cos(Math.asin(a / c)), ans),
      expl: `${give === 'tan' ? `$\\tan A = \\frac{${a}}{${b}}$ bo'lsa, katetlarni $${a}k$ va $${b}k$ deb olamiz; gipotenuza $\\sqrt{${a * a} + ${b * b}}\\,k = ${c}k$.` : `$\\sin A = \\frac{${a}}{${c}}$ bo'lsa, qarshi katet $${a}k$, gipotenuza $${c}k$, yopishgan katet $\\sqrt{${c * c} - ${a * a}}\\,k = ${b}k$.`} ${ask === 'cos A' ? `$\\cos A = \\frac{${b}}{${c}}$.` : `$B$ uchun qarshi katet — $A$ ga yopishgan katet, shuning uchun $\\sin B = \\frac{${b}}{${c}}$.`}`,
    });
  }),
  tpl('t5h_inscribed', T5, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const theta = 2 * int(r, 20, 80);
      return num({
        prompt: `Points $A$, $B$, and $C$ lie on a circle with center $O$. Point $C$ lies on the major arc $AB$, and the measure of central angle $AOB$ is $${theta}^\\circ$. What is the measure, in degrees, of inscribed angle $ACB$?`,
        ans: theta / 2,
        wrong: [theta, 180 - theta / 2, 360 - theta, 90 - theta / 2],
        verify: eq(theta / 2, ((theta / 180) * Math.PI * 90) / Math.PI),
        expl: `Ichki chizilgan burchak o'zi tiralgan yoyga mos markaziy burchakning yarmiga teng. $\\angle ACB$ kichik $AB$ yoyga tiraladi, demak $\\angle ACB = \\frac{${theta}^\\circ}{2} = ${theta / 2}^\\circ$.`,
      });
    }
    const rad = pick(r, [6, 9, 10, 12, 15, 18]);
    const theta = pick(r, [40, 60, 80, 100, 120, 140]);
    const L = (theta / 360) * 2 * rad;
    if (!Number.isInteger(L * 3)) return num({ prompt: '', ans: 0, wrong: [], verify: false, expl: '' });
    return num({
      prompt: `A circle has center $O$ and a radius of ${rad}. Points $P$ and $Q$ lie on the circle, and the length of minor arc $PQ$ is $${piF(L)}$. What is the measure, in degrees, of central angle $POQ$?`,
      ans: theta,
      wrong: [theta / 2, (L / rad) * 180 * 2, 360 - theta, (L * 360) / (rad * rad)],
      verify: eq((theta / 360) * 2 * Math.PI * rad, L * Math.PI),
      expl: `Yoy uzunligi $\\frac{\\theta}{360}\\cdot 2\\pi r$: $\\frac{\\theta}{360}\\cdot ${2 * rad}\\pi = ${piF(L)}$. Bundan $\\frac{\\theta}{360} = ${tex(L / (2 * rad))}$ va $\\theta = ${theta}^\\circ$.`,
    });
  }),
  tpl('t5h_parallelSeg', T5, 3, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 9);
    const b = int(r, 2, 9);
    const d = a * int(r, 1, 3);
    const ans = (d * (a + b)) / a;
    return num({
      prompt: `In triangle $ABC$, point $D$ lies on side $AB$ and point $E$ lies on side $AC$ such that $\\overline{DE}$ is parallel to $\\overline{BC}$. If $AD = ${a}$, $DB = ${b}$, and $DE = ${d}$, what is the length of $\\overline{BC}$?`,
      ans,
      wrong: [(d * b) / a, d + b, (d * a) / (a + b), (d * (a + b)) / b],
      keepFrac: true,
      fmt: dec,
      verify: eq(d / ans, a / (a + b)),
      expl: `$DE \\parallel BC$ bo'lgani uchun $\\triangle ADE \\sim \\triangle ABC$. Mos tomonlar: $\\frac{DE}{BC} = \\frac{AD}{AB} = \\frac{${a}}{${a + b}}$ ($AB = AD + DB$, $DB$ emas). Demak $BC = ${d}\\cdot \\frac{${a + b}}{${a}} = ${dec(ans)}$.`,
    });
  }),
  tpl('t5h_volChange', T5, 3, ['mc', 'spr'], (r) => {
    const k = pick(r, [2, 3]);
    const m = pick(r, [0.5, 2, 3, 4]);
    const shape = pick(r, ['cylinder', 'cone'] as const);
    const ans = k * k * m;
    const desc = m === 0.5 ? 'the height is halved' : `the height is multiplied by ${m}`;
    return num({
      prompt: `The radius of a right circular ${shape} is multiplied by ${k}, and ${desc}. The volume of the new ${shape} is how many times the volume of the original ${shape}?`,
      ans,
      wrong: [k * m, k * k, k + m, k ** 3 * m],
      keepFrac: true,
      fmt: dec,
      verify: eq(((shape === 'cone' ? 1 / 3 : 1) * Math.PI * (k * 2) ** 2 * (m * 5)) / ((shape === 'cone' ? 1 / 3 : 1) * Math.PI * 4 * 5), ans),
      expl: `Hajm $${shape === 'cone' ? '\\frac{1}{3}' : ''}\\pi r^2h$ — radiusning kvadratiga va balandlikka proporsional. Yangi hajm: $${k}^2\\cdot ${dec(m)} = ${dec(ans)}$ marta. Radius kvadratga ko'tarilishini unutmang.`,
    });
  }),
  tpl('t5h_chord', T5, 3, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES.slice(0, 4));
    const k = a === 3 ? int(r, 1, 3) : 1;
    const askChord = r() < 0.6;
    const R = c * k;
    const dist = a * k;
    const half = b * k;
    return num({
      prompt: askChord
        ? `A circle has a radius of ${R}. A chord of the circle is ${dist} units from the center of the circle. What is the length of the chord?`
        : `A chord of length ${2 * half} is ${dist} units from the center of a circle. What is the radius of the circle?`,
      ans: askChord ? 2 * half : R,
      wrong: askChord ? [half, 2 * (R - dist), R + dist] : [Math.sqrt(dist ** 2 + (2 * half) ** 2), half + dist, 2 * half],
      verify: askChord ? eq(2 * Math.sqrt(R * R - dist * dist), 2 * half) : eq(Math.hypot(half, dist), R),
      expl: askChord
        ? `Markazdan vatarga tushirilgan perpendikulyar vatarni teng ikkiga bo'ladi. Yarim vatar: $\\sqrt{${R}^2 - ${dist}^2} = \\sqrt{${R * R - dist * dist}} = ${half}$. Vatar uzunligi $2\\cdot ${half} = ${2 * half}$.`
        : `Perpendikulyar vatarni teng ikkiga bo'ladi: yarim vatar $${half}$. Radius $\\sqrt{${half}^2 + ${dist}^2} = \\sqrt{${half * half + dist * dist}} = ${R}$ (butun vatar emas, yarmi olinadi).`,
    });
  }),
  tpl('t5h_unitCircle', T5, 3, ['mc'], (r) => {
    const [n, d] = pick(r, [[5, 6], [2, 3], [3, 4], [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6]] as const);
    const fn = pick(r, ['sin', 'cos'] as const);
    const ang = (n / d) * Math.PI;
    const val = Math[fn](ang);
    const labelOf = (v: number) => {
      const s = v < 0 ? '-' : '';
      const a = Math.abs(v);
      if (eq(a, 0.5)) return `$${s}\\frac{1}{2}$`;
      if (eq(a, Math.SQRT2 / 2)) return `$${s}\\frac{\\sqrt{2}}{2}$`;
      if (eq(a, Math.sqrt(3) / 2)) return `$${s}\\frac{\\sqrt{3}}{2}$`;
      return `$${dec(v)}$`;
    };
    const other = fn === 'sin' ? Math.cos(ang) : Math.sin(ang);
    const cands = [-val, other, -other].filter((v, i, xs) => !eq(v, val) && xs.findIndex((y) => eq(y, v)) === i);
    const extra = [0.5, -0.5, Math.sqrt(3) / 2, -Math.sqrt(3) / 2, Math.SQRT2 / 2, -Math.SQRT2 / 2].filter((v) => !eq(v, val) && !cands.some((c) => eq(c, v)));
    const ws = [...cands, ...extra].slice(0, 3);
    const deg = (180 * n) / d;
    return num({
      prompt: `What is the value of $\\${fn}\\left(\\frac{${n}\\pi}{${d}}\\right)$?`,
      ans: { v: val, t: labelOf(val) },
      wrong: ws.map((v) => ({ v, t: labelOf(v) })),
      verify: eq(Math[fn]((deg * Math.PI) / 180), val),
      expl: `$\\frac{${n}\\pi}{${d}}$ radian $= ${deg}^\\circ$. Bu burchak ${deg < 180 ? 'II' : deg < 270 ? 'III' : 'IV'} chorakda, bog'liq o'tkir burchak $${deg < 180 ? 180 - deg : deg < 270 ? deg - 180 : 360 - deg}^\\circ$. Shu chorakdagi ishorani hisobga olsak, $\\${fn}\\left(\\frac{${n}\\pi}{${d}}\\right) = ${labelOf(val).slice(1, -1)}$.`,
    });
  }),
  tpl('t5h_shaded', T5, 3, ['mc'], (r) => {
    const s = 2 * int(r, 3, 8);
    const R = s / 2;
    const inside = r() < 0.5;
    if (inside) {
      // aylana ichiga chizilgan kvadrat: diagonal = 2R
      const Rr = int(r, 2, 9);
      const sq = 2 * Rr * Rr;
      const lab = (a: number, b: number) => ({ v: a * Math.PI - b, t: `$${a}\\pi - ${b}$` });
      return num({
        prompt: `A square is inscribed in a circle with radius ${Rr}. What is the area of the region inside the circle but outside the square?`,
        ans: lab(Rr * Rr, sq),
        wrong: [lab(Rr * Rr, 4 * Rr * Rr), lab(4 * Rr * Rr, sq), lab(Rr * Rr, Rr * Rr)],
        verify: eq(Math.PI * Rr * Rr - (Rr * Math.SQRT2) ** 2, Rr * Rr * Math.PI - sq),
        expl: `Kvadrat diagonali aylana diametriga teng: $${2 * Rr}$. Kvadrat yuzi $\\frac{d^2}{2} = \\frac{${4 * Rr * Rr}}{2} = ${sq}$. Doira yuzi $${Rr * Rr}\\pi$, demak izlangan yuz $${Rr * Rr}\\pi - ${sq}$.`,
      });
    }
    const lab = (a: number, b: number) => ({ v: a - b * Math.PI, t: `$${a} - ${b === 1 ? '' : b}\\pi$` });
    return num({
      prompt: `A circle is inscribed in a square with side length ${s}. What is the area of the region inside the square but outside the circle?`,
      ans: lab(s * s, R * R),
      wrong: [lab(s * s, s * s), lab(4 * s, R * R), lab(s * s, 2 * R)],
      verify: eq(s * s - Math.PI * R * R, s * s - R * R * Math.PI),
      expl: `Ichki chizilgan aylana radiusi kvadrat tomonining yarmi: $r = ${R}$. Kvadrat yuzi $${s}^2 = ${s * s}$, doira yuzi $${R * R}\\pi$. Izlangan yuz: $${s * s} - ${R * R}\\pi$.`,
    });
  }),
  tpl('t5h_triCoords', T5, 3, ['spr', 'mc'], (r) => {
    const x1 = int(r, -6, 2);
    const y1 = int(r, -6, 2);
    const base = int(r, 3, 10);
    const ht = int(r, 2, 9);
    const x3 = x1 + int(r, -2, base + 2);
    const pts: [number, number][] = [[x1, y1], [x1 + base, y1], [x3, y1 + ht]];
    const [[ax, ay], [bx, by], [cx, cy]] = pts;
    const shoelace = Math.abs(ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)) / 2;
    const ans = (base * ht) / 2;
    return num({
      prompt: `In the $xy$-plane, a triangle has vertices at $(${ax}, ${ay})$, $(${bx}, ${by})$, and $(${cx}, ${cy})$. What is the area of the triangle?`,
      ans,
      wrong: [base * ht, base + ht, (base * (ht + 1)) / 2, ans + base],
      keepFrac: true,
      fmt: dec,
      verify: eq(shoelace, ans),
      expl: `Birinchi ikki uchning $y$ koordinatasi bir xil, shuning uchun asos gorizontal: uzunligi $${bx} - ${ax < 0 ? `(${ax})` : ax} = ${base}$. Balandlik — uchinchi uchdan asos chizig'igacha: $${cy} - ${ay < 0 ? `(${ay})` : ay} = ${ht}$. Yuza $\\frac{1}{2}\\cdot ${base}\\cdot ${ht} = ${dec(ans)}$.`,
    });
  }),
  tpl('t5h_sideFromTrig', T5, 3, ['spr', 'mc'], (r) => {
    const [a, b, c] = pick(r, TRIPLES);
    const k = int(r, 1, 3);
    const hyp = c * k;
    const askOpp = r() < 0.5;
    const ans = askOpp ? a * k : b * k;
    return num({
      prompt: `In triangle $ABC$, angle $C$ is a right angle, $AB = ${hyp}$, and $\\cos A = \\frac{${b}}{${c}}$. What is the length of side ${askOpp ? '$BC$' : '$AC$'}?`,
      ans,
      wrong: askOpp ? [b * k, hyp - b * k, (a * c * k) / b] : [a * k, (b * c * k) / a, hyp - a * k],
      keepFrac: true,
      fmt: dec,
      verify: eq(askOpp ? hyp * Math.sin(Math.acos(b / c)) : hyp * (b / c), ans),
      expl: `$\\cos A = \\frac{AC}{AB}$, demak $AC = ${hyp}\\cdot \\frac{${b}}{${c}} = ${b * k}$. ${askOpp ? `Pifagor bo'yicha $BC = \\sqrt{${hyp}^2 - ${b * k}^2} = ${a * k}$ (yoki $\\sin A = \\frac{${a}}{${c}}$ dan).` : `$AC$ — $A$ burchakka yopishgan katet.`}`,
    });
  }),
];

function fx2s(v: string, c: number) {
  return `(${v} ${c > 0 ? '-' : '+'} ${Math.abs(c)})^2`;
}

export const BANK_C: Tpl[] = [...t4e, ...t4m, ...t4h, ...t5e, ...t5m, ...t5h];

const empty: SeedTest[] = [];
export default empty;
