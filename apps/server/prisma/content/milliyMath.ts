/**
 * Milliy sertifikat — Matematika: generatsiya qilingan original savollar (javob hisoblab topiladi), o'zbekcha.
 */
import type { SeedQuestion, SeedTest } from './types';
import { build, int, mcq, nz, num, pick, rng, shortQ, type Rng } from './gen';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p: number, q: number) => {
  const d = gcd(p, q) * Math.sign(q);
  return q / d === 1 ? String(p / d) : `$\\frac{${p / d}}{${q / d}}$`;
};

const T = {
  son: 'Sonlar va hisoblash',
  ifoda: 'Algebraik ifodalar',
  teng: 'Tenglamalar',
  tengs: 'Tengsizliklar',
  func: 'Funksiyalar va grafiklar',
  prog: 'Progressiyalar',
  trig: 'Trigonometriya',
  log: "Ko'rsatkichli va logarifmik funksiyalar",
  hosila: 'Hosila va integral',
  plan: 'Planimetriya',
  stereo: 'Stereometriya',
  ehtimol: 'Ehtimollar va statistika',
};

const lcm = (r: Rng): SeedQuestion => {
  const a = pick(r, [6, 8, 9, 10, 12, 14, 15, 18]);
  let b = pick(r, [4, 6, 8, 10, 12, 15, 16, 20]);
  if (b === a) b += 2;
  const l = (a * b) / gcd(a, b);
  return mcq(r, { prompt: `${a} va ${b} sonlarining eng kichik umumiy karralisini (EKUK) toping.`, correct: String(l), distractors: [String(a * b), String(gcd(a, b)), String(l * 2)], fill: (k) => String(l + k * 2), explanation: `EKUK$(${a}, ${b}) = \\frac{${a}\\cdot${b}}{\\text{EKUB}} = \\frac{${a * b}}{${gcd(a, b)}} = ${l}$.`, topic: T.son });
};

const fracSum = (r: Rng): SeedQuestion => {
  const b = pick(r, [3, 4, 5, 6, 8]);
  let d = pick(r, [2, 3, 4, 6, 9]);
  if (d === b) d += 1;
  const a = int(r, 1, b - 1);
  const c = int(r, 1, d - 1);
  return mcq(r, { prompt: `Hisoblang: $\\frac{${a}}{${b}} + \\frac{${c}}{${d}}$`, correct: frac(a * d + c * b, b * d), distractors: [frac(a + c, b + d), frac(a * c, b * d), frac(a * d + c * b + 1, b * d)], fill: (k) => frac(a * d + c * b + k + 1, b * d), explanation: `Umumiy maxraj $${b * d}$: $\\frac{${a * d} + ${c * b}}{${b * d}} = \\frac{${a * d + c * b}}{${b * d}}$, so'ng qisqartiriladi.`, topic: T.son });
};

const square = (r: Rng): SeedQuestion => {
  const a = int(r, 2, 9);
  const b = int(r, 1, 7);
  return mcq(r, { prompt: `Agar $a - b = ${a - b}$ va $ab = ${a * b}$ bo'lsa, $a^2 + b^2$ ning qiymatini toping.`, correct: String(a * a + b * b), distractors: [String((a - b) ** 2), String((a - b) ** 2 - 2 * a * b), String(a * b * 2)], fill: (k) => String(a * a + b * b + k), explanation: `$a^2 + b^2 = (a - b)^2 + 2ab = ${(a - b) ** 2} + ${2 * a * b} = ${a * a + b * b}$.`, topic: T.ifoda });
};

const diffSq = (r: Rng): SeedQuestion => {
  const x = int(r, 21, 99);
  const y = int(r, 1, 19);
  return shortQ({ prompt: `Hisoblang: $${x}^2 - ${y}^2$`, answer: String(x * x - y * y), explanation: `Kvadratlar ayirmasi: $(${x} - ${y})(${x} + ${y}) = ${x - y} \\cdot ${x + y} = ${x * x - y * y}$.`, topic: T.ifoda });
};

const linEq = (r: Rng): SeedQuestion => {
  const a = nz(r, 2, 8);
  const x = int(r, -10, 12);
  let c = int(r, 1, 5);
  if (c === a) c = a + 1; // x koeffitsienti nolga teng bo'lmasin
  // a·x + b = c·(x + k)  →  k tanlanadi
  const k = int(r, -5, 5);
  const lhsConst = c * (x + k) - a * x;
  return mcq(r, { prompt: `Tenglamani yeching: $${a}x ${lhsConst >= 0 ? '+' : '-'} ${Math.abs(lhsConst)} = ${c}(x ${k >= 0 ? '+' : '-'} ${Math.abs(k)})$`, correct: String(x), distractors: [String(-x), String(x + 2), String(x - 1)], fill: (j) => String(x + 3 + j), explanation: `Qavsni ochamiz: $${a}x + (${lhsConst}) = ${c}x + (${c * k})$ ⇒ $${a - c}x = ${c * k - lhsConst}$ ⇒ $x = ${x}$.`, topic: T.teng });
};

const quadProd = (r: Rng): SeedQuestion => {
  const p = int(r, -8, 8);
  let q = int(r, -8, 8);
  if (q === p) q = -p + 1;
  const b = -(p + q);
  const c = p * q;
  return mcq(r, { prompt: `$x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = 0$ tenglama ildizlarining ko'paytmasini toping.`, correct: String(c), distractors: [String(-c), String(p + q), String(b)], fill: (k) => String(c + k + 1), explanation: `Viyet teoremasi: $x_1 x_2 = \\frac{c}{a} = ${c}$ (ildizlar $${p}$ va $${q}$).`, topic: T.teng });
};

const natIneq = (r: Rng): SeedQuestion => {
  const a = int(r, 2, 6);
  const b = int(r, 1, 10);
  const c = int(r, 15, 50);
  const max = Math.floor((c - b) / a);
  return shortQ({ prompt: `$${a}x + ${b} \\le ${c}$ tengsizlikni qanoatlantiruvchi natural sonlar nechta?`, answer: String(Math.max(0, max)), explanation: `$x \\le \\frac{${c - b}}{${a}} = ${num((c - b) / a)}$; natural yechimlar $1, 2, \\dots, ${max}$ — jami ${max} ta.`, topic: T.tengs });
};

const quadIneq = (r: Rng): SeedQuestion => {
  const p = int(r, -6, 2);
  const q = p + int(r, 2, 7);
  const b = -(p + q);
  const c = p * q;
  const count = q - p - 1;
  return mcq(r, { prompt: `$x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)} < 0$ tengsizlikning butun yechimlari nechta?`, correct: String(count), distractors: [String(count + 2), String(q - p), String(count + 1)], fill: (k) => String(count + 3 + k), explanation: `Ildizlar $${p}$ va $${q}$; yechim $(${p}; ${q})$ oralig'i. Undagi butun sonlar: ${count} ta (chegaralar kirmaydi).`, topic: T.tengs });
};

const compose = (r: Rng): SeedQuestion => {
  const a = nz(r, -3, 4);
  const b = int(r, -5, 5);
  const c = int(r, -4, 4);
  const x = int(r, -3, 3);
  const g = x * x + c;
  const v = a * g + b;
  return mcq(r, { prompt: `$f(x) = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$ va $g(x) = x^2 ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$ bo'lsa, $f(g(${x}))$ ni toping.`, correct: String(v), distractors: [String((a * x + b) ** 2 + c), String(a * x + b), String(v + a)], fill: (k) => String(v - k - 1), explanation: `Avval $g(${x}) = ${g}$, keyin $f(${g}) = ${a}\\cdot${g} + (${b}) = ${v}$.`, topic: T.func });
};

const domain = (r: Rng): SeedQuestion => {
  const a = int(r, 1, 9);
  return mcq(r, { prompt: `$y = \\sqrt{x - ${a}}$ funksiyaning aniqlanish sohasini toping.`, correct: `$[${a}; +\\infty)$`, distractors: [`$(${a}; +\\infty)$`, `$(-\\infty; ${a}]$`, `$[-${a}; +\\infty)$`], explanation: `Ildiz ostidagi ifoda manfiy bo'lmasligi kerak: $x - ${a} \\ge 0$ ⇒ $x \\ge ${a}$.`, topic: T.func });
};

const arith = (r: Rng): SeedQuestion => {
  const a1 = int(r, -10, 15);
  const d = nz(r, -4, 6);
  const n = int(r, 8, 30);
  return shortQ({ prompt: `Arifmetik progressiyada $a_1 = ${a1}$, $d = ${d}$. $a_{${n}}$ ni toping.`, answer: String(a1 + (n - 1) * d), explanation: `$a_n = a_1 + (n - 1)d = ${a1} + ${n - 1}\\cdot(${d}) = ${a1 + (n - 1) * d}$.`, topic: T.prog });
};

const geomSum = (r: Rng): SeedQuestion => {
  const b1 = int(r, 1, 5);
  const q = pick(r, [2, 3]);
  const n = int(r, 3, 6);
  const s = (b1 * (q ** n - 1)) / (q - 1);
  return mcq(r, { prompt: `Geometrik progressiyada $b_1 = ${b1}$, $q = ${q}$. Dastlabki ${n} ta hadi yig'indisini toping.`, correct: String(s), distractors: [String(b1 * q ** (n - 1)), String(b1 * q ** n), String(s - b1)], fill: (k) => String(s + k * b1 + 1), explanation: `$S_n = \\frac{b_1(q^n - 1)}{q - 1} = \\frac{${b1}(${q ** n} - 1)}{${q - 1}} = ${s}$.`, topic: T.prog });
};

const trigVal = (r: Rng): SeedQuestion => {
  const opts = [
    ['$\\sin 30^\\circ + \\cos 60^\\circ$', '1', ['$\\frac{1}{2}$', '$\\sqrt{3}$', '0'], '$\\frac{1}{2} + \\frac{1}{2} = 1$'],
    ['$2\\sin 45^\\circ \\cdot \\cos 45^\\circ$', '1', ['$\\sqrt{2}$', '$\\frac{1}{2}$', '2'], '$2 \\cdot \\frac{\\sqrt2}{2} \\cdot \\frac{\\sqrt2}{2} = 1$ (bu $\\sin 90^\\circ$)'],
    ['$\\text{tg}\\,45^\\circ + \\cos 0^\\circ$', '2', ['1', '0', '$\\sqrt{2}$'], '$1 + 1 = 2$'],
    ['$\\sin^2 37^\\circ + \\cos^2 37^\\circ$', '1', ['$\\frac{1}{2}$', '0', '2'], 'asosiy trigonometrik ayniyat: $\\sin^2\\alpha + \\cos^2\\alpha = 1$'],
    ['$\\cos 180^\\circ - \\sin 90^\\circ$', '-2', ['0', '-1', '2'], '$-1 - 1 = -2$'],
  ] as const;
  const [expr, ans, ds, why] = pick(r, opts);
  return mcq(r, { prompt: `Hisoblang: ${expr}`, correct: ans, distractors: [...ds], explanation: `${why}.`, topic: T.trig });
};

/** Gradus → π ko'rinishida: 90 → π/2, 270 → 3π/2. */
const toRad = (deg: number) => {
  const g = gcd(deg, 180);
  const n = deg / g;
  const d = 180 / g;
  const top = n === 1 ? '\\pi' : `${n}\\pi`;
  return d === 1 ? `$${top}$` : `$\\frac{${top}}{${d}}$`;
};

const radians = (r: Rng): SeedQuestion => {
  const deg = pick(r, [30, 45, 60, 90, 120, 135, 150, 270]);
  return mcq(r, { prompt: `$${deg}^\\circ$ ni radianlarda ifodalang.`, correct: toRad(deg), distractors: [`$\\frac{\\pi}{${deg}}$`, `$${deg}\\pi$`, `$\\frac{${deg}}{\\pi}$`], explanation: `$${deg}^\\circ = ${deg} \\cdot \\frac{\\pi}{180}$ va qisqartiriladi.`, topic: T.trig });
};

const expEq = (r: Rng): SeedQuestion => {
  const base = pick(r, [2, 3, 5]);
  const x = int(r, 1, 5);
  const k = int(r, 1, 3);
  return shortQ({ prompt: `Tenglamani yeching: $${base}^{x + ${k}} = ${base ** (x + k)}$`, answer: String(x), explanation: `$${base ** (x + k)} = ${base}^{${x + k}}$, demak $x + ${k} = ${x + k}$ ⇒ $x = ${x}$.`, topic: T.log });
};

const logVal = (r: Rng): SeedQuestion => {
  const b = pick(r, [2, 3, 5, 10]);
  const n = int(r, 2, 4);
  const m = int(r, 1, 3);
  return mcq(r, { prompt: `Hisoblang: $\\log_{${b}} ${b ** n} + \\log_{${b}} ${b ** m}$`, correct: String(n + m), distractors: [String(n * m), String(b ** (n + m)), String(n + m + 1)], fill: (k) => String(n + m + k + 1), explanation: `$\\log_b b^n = n$, shuning uchun $${n} + ${m} = ${n + m}$.`, topic: T.log });
};

const deriv = (r: Rng): SeedQuestion => {
  const a = nz(r, -3, 4);
  const b = int(r, -6, 6);
  const c = int(r, -9, 9);
  const x = int(r, -3, 3);
  const v = 2 * a * x + b;
  return mcq(r, { prompt: `$f(x) = ${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$ bo'lsa, $f'(${x})$ ni toping.`, correct: String(v), distractors: [String(a * x * x + b * x + c), String(a * x + b), String(v + c)], fill: (k) => String(v + k + 1), explanation: `$f'(x) = ${2 * a}x + (${b})$, demak $f'(${x}) = ${v}$.`, topic: T.hosila });
};

const integral = (r: Rng): SeedQuestion => {
  const k = int(r, 1, 4);
  const b = int(r, 0, 5);
  const t = int(r, 1, 4);
  const v = k * t * t + b * t;
  return shortQ({ prompt: `Hisoblang: $\\int_0^{${t}} (${2 * k}x + ${b})\\,dx$`, answer: String(v), explanation: `Boshlang'ich funksiya $${k}x^2 + ${b}x$; $${k}\\cdot${t * t} + ${b}\\cdot${t} = ${v}$.`, topic: T.hosila });
};

const trapezoid = (r: Rng): SeedQuestion => {
  const a = int(r, 4, 14);
  const b = a + 2 * int(r, 1, 5);
  const h = int(r, 2, 9);
  return shortQ({ prompt: `Trapetsiyaning asoslari ${a} va ${b}, balandligi ${h}. Uning yuzini toping.`, answer: String(((a + b) / 2) * h), explanation: `$S = \\frac{a + b}{2} \\cdot h = \\frac{${a} + ${b}}{2} \\cdot ${h} = ${((a + b) / 2) * h}$.`, topic: T.plan });
};

const circleLen = (r: Rng): SeedQuestion => {
  const d = 2 * int(r, 2, 9);
  return mcq(r, { prompt: `Diametri ${d} bo'lgan aylana uzunligini toping.`, correct: `$${d}\\pi$`, distractors: [`$${d / 2}\\pi$`, `$${(d / 2) ** 2}\\pi$`, `$${2 * d}\\pi$`], explanation: `$C = \\pi d = ${d}\\pi$.`, topic: T.plan });
};

const cube = (r: Rng): SeedQuestion => {
  const a = int(r, 2, 9);
  return mcq(r, { prompt: `Kubning to'liq sirti ${6 * a * a} ga teng. Uning hajmini toping.`, correct: String(a ** 3), distractors: [String(a * a), String(6 * a ** 3), String(a ** 3 + a)], fill: (k) => String(a ** 3 + k * a), explanation: `$6a^2 = ${6 * a * a}$ ⇒ $a = ${a}$; $V = a^3 = ${a ** 3}$.`, topic: T.stereo });
};

const cylinder = (r: Rng): SeedQuestion => {
  const rad = int(r, 2, 6);
  const h = int(r, 3, 10);
  return mcq(r, { prompt: `Silindrning asos radiusi ${rad}, balandligi ${h}. Hajmini toping.`, correct: `$${rad * rad * h}\\pi$`, distractors: [`$${2 * rad * h}\\pi$`, `$${rad * h}\\pi$`, `$${(rad * rad * h) / 3}\\pi$`.replace(/\.\d+/, '')], fill: (k) => `$${rad * rad * h + k}\\pi$`, explanation: `$V = \\pi r^2 h = \\pi \\cdot ${rad * rad} \\cdot ${h} = ${rad * rad * h}\\pi$.`, topic: T.stereo });
};

const dice = (r: Rng): SeedQuestion => {
  const s = int(r, 4, 10);
  let cnt = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) cnt++;
  return mcq(r, { prompt: `Ikkita o'yin kubigi tashlanganda tushgan ochkolar yig'indisi ${s} ga teng bo'lish ehtimolini toping.`, correct: frac(cnt, 36), distractors: [frac(1, 6), frac(cnt, 12), frac(cnt + 1, 36)], fill: (k) => frac(cnt + 1 + k, 36), explanation: `Jami $36$ ta teng imkoniyatli natija; yig'indi ${s} bo'ladigani ${cnt} ta, ehtimol $\\frac{${cnt}}{36}$.`, topic: T.ehtimol });
};

const median = (r: Rng): SeedQuestion => {
  const n = pick(r, [5, 7]);
  const vals = Array.from({ length: n }, () => int(r, 1, 30));
  const sorted = [...vals].sort((a, b) => a - b);
  const m = sorted[(n - 1) / 2];
  return shortQ({ prompt: `Sonlar qatorining medianasini toping: ${vals.join('; ')}`, answer: String(m), explanation: `Tartiblaymiz: ${sorted.join('; ')}. O'rtadagi son — $${m}$.`, topic: T.ehtimol });
};

export const MILLIY_MATH_GENS = [
  { topic: T.son, make: [lcm, fracSum] },
  { topic: T.ifoda, make: [square, diffSq] },
  { topic: T.teng, make: [linEq, quadProd] },
  { topic: T.tengs, make: [natIneq, quadIneq] },
  { topic: T.func, make: [compose, domain] },
  { topic: T.prog, make: [arith, geomSum] },
  { topic: T.trig, make: [trigVal, radians] },
  { topic: T.log, make: [expEq, logVal] },
  { topic: T.hosila, make: [deriv, integral] },
  { topic: T.plan, make: [trapezoid, circleLen] },
  { topic: T.stereo, make: [cube, cylinder] },
  { topic: T.ehtimol, make: [dice, median] },
];

export function milliyMathTests(): SeedTest[] {
  const r = rng(19911991);
  const sec = (questions: SeedQuestion[]) => [{ title: 'Test', questions }];
  const tests: SeedTest[] = [
    { exam: 'milliy', subject: 'matematika', kind: 'diagnostic', title: 'Matematika: daraja testi', minutes: 30, sections: sec(build(r, MILLIY_MATH_GENS, 20)) },
    { exam: 'milliy', subject: 'matematika', kind: 'mock', title: 'Matematika: mock #1 (qisqa)', minutes: 120, sections: sec(build(r, MILLIY_MATH_GENS, 40)) },
    { exam: 'milliy', subject: 'matematika', kind: 'mock', title: 'Matematika: mock #2 (qisqa)', minutes: 120, sections: sec(build(r, MILLIY_MATH_GENS, 40)) },
  ];
  for (const g of MILLIY_MATH_GENS) tests.push({ exam: 'milliy', subject: 'matematika', kind: 'practice', title: `Mashq: ${g.topic}`, minutes: 15, topic: g.topic, sections: sec(build(r, MILLIY_MATH_GENS, 10, g.topic)) });
  return tests;
}
