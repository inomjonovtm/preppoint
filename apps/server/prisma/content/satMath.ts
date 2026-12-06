/**
 * SAT Math — generatsiya qilingan original savollar (javoblar hisoblab topiladi). Savollar inglizcha (imtihon kabi),
 * izohlar o'zbekcha. Testlar «SAT daraja testi», «SAT mock #1/#2» nomlari bilan — Reading & Writing bo'limi bilan
 * (satRw.ts) bitta testga qo'shiladi (content/index.ts).
 */
import type { SeedQuestion, SeedTest } from './types';
import { build, int, mcq, nz, num, pick, rng, shortQ, type Rng } from './gen';
import { satTable } from './tables';

const T1 = 'Algebra: chiziqli tenglamalar';
const T2 = 'Algebra: tengsizliklar va sistemalar';
const T3 = 'Murakkab matematika: kvadrat va darajali funksiyalar';
const T4 = "Ma'lumotlar tahlili: foiz, nisbat, statistika";
const T5 = 'Geometriya va trigonometriya';

const linear = (r: Rng): SeedQuestion => {
  const a = nz(r, 2, 9);
  const x = int(r, -9, 12);
  const b = int(r, -20, 20);
  const c = a * x + b;
  return mcq(r, {
    prompt: `If $${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}$, what is the value of $x$?`,
    correct: String(x),
    distractors: [String(x + 1), String(-x), String((c + b) / a === x ? x - 2 : num((c + b) / a))],
    fill: (k) => String(x + 2 + k),
    explanation: `$${a}x = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${a * x}$, demak $x = ${x}$. Ozod hadni o'tkazishda ishorani almashtirishni unutmang.`,
    topic: T1,
  });
};

const slope = (r: Rng): SeedQuestion => {
  const x1 = int(r, -5, 3);
  const y1 = int(r, -6, 6);
  const m = pick(r, [-3, -2, -1, 1, 2, 3, 4]);
  const dx = int(r, 1, 5);
  const x2 = x1 + dx;
  const y2 = y1 + m * dx;
  return mcq(r, {
    prompt: `A line in the $xy$-plane passes through the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the slope of the line?`,
    correct: String(m),
    distractors: [String(-m), num(1 / m), String(m + 1)],
    fill: (k) => String(m - 1 - k),
    explanation: `Qiyalik $= \\frac{${y2} - (${y1})}{${x2} - (${x1})} = \\frac{${y2 - y1}}{${dx}} = ${m}$. Ayirmalar bir xil tartibda olinadi.`,
    topic: T1,
  });
};

const wordLinear = (r: Rng): SeedQuestion => {
  const fee = pick(r, [15, 20, 25, 30, 40]);
  const rate = pick(r, [6, 8, 10, 12, 15]);
  const h = int(r, 3, 12);
  const total = fee + rate * h;
  return shortQ({
    prompt: `A plumber charges a fixed fee of $\\$${fee}$ plus $\\$${rate}$ per hour of work. A customer paid $\\$${total}$ in total. For how many hours did the plumber work?`,
    answer: String(h),
    explanation: `$${fee} + ${rate}h = ${total}$ ⇒ $${rate}h = ${total - fee}$ ⇒ $h = ${h}$. Avval o'zgarmas to'lovni ayiring.`,
    topic: T1,
  });
};

const system = (r: Rng): SeedQuestion => {
  const x = int(r, -6, 8);
  const y = int(r, -6, 8);
  const a = nz(r, 1, 4);
  const b = nz(r, 1, 4);
  const c = nz(r, 1, 5);
  const d = -nz(r, 1, 4);
  return mcq(r, {
    prompt: `$$${a}x + ${b}y = ${a * x + b * y}$$ $$${c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)}y = ${c * x + d * y}$$ If $(x, y)$ is the solution to the system of equations above, what is the value of $x + y$?`,
    correct: String(x + y),
    distractors: [String(x - y), String(x), String(y)],
    fill: (k) => String(x + y + k),
    explanation: `Sistemani yechsak $x = ${x}$, $y = ${y}$ chiqadi, demak $x + y = ${x + y}$. Ikkinchi tenglamani ko'paytirib, bitta o'zgaruvchini yo'qotish qulay.`,
    topic: T2,
  });
};

const ineq = (r: Rng): SeedQuestion => {
  const a = int(r, 2, 7);
  const b = int(r, 1, 20);
  const c = int(r, 20, 70);
  const bound = (c - b) / a;
  const least = Math.floor(bound) + 1;
  return shortQ({
    prompt: `What is the least integer value of $x$ that satisfies $${a}x + ${b} > ${c}$?`,
    answer: String(least),
    explanation: `$${a}x > ${c - b}$ ⇒ $x > ${num(bound)}$. Undan katta eng kichik butun son — $${least}$. Tengsizlik qat'iy, shuning uchun chegara kirmaydi.`,
    topic: T2,
  });
};

const roots = (r: Rng): SeedQuestion => {
  const p = int(r, -7, 7);
  let q = int(r, -7, 7);
  if (q === p) q = p + 2;
  const b = -(p + q);
  const c = p * q;
  return mcq(r, {
    prompt: `What is the sum of the solutions to $x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = 0$?`,
    correct: String(p + q),
    distractors: [String(-(p + q)), String(p * q), String(p - q)],
    fill: (k) => String(p + q + k + 1),
    explanation: `Viyet teoremasi: ildizlar yig'indisi $-\\frac{b}{a} = ${p + q}$ (ildizlar $${p}$ va $${q}$).`,
    topic: T3,
  });
};

const evalQuad = (r: Rng): SeedQuestion => {
  const a = nz(r, -3, 4);
  const b = int(r, -6, 6);
  const c = int(r, -9, 9);
  const x = int(r, -4, 4);
  const v = a * x * x + b * x + c;
  return mcq(r, {
    prompt: `The function $f$ is defined by $f(x) = ${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$. What is the value of $f(${x})$?`,
    correct: String(v),
    distractors: [String(a * x * x - b * x + c), String(-a * x * x + b * x + c), String(v + a)],
    fill: (k) => String(v - k - 1),
    explanation: `$f(${x}) = ${a}\\cdot(${x})^2 + (${b})\\cdot(${x}) + (${c}) = ${v}$. Manfiy sonni kvadratga qavs bilan ko'taring.`,
    topic: T3,
  });
};

const vertex = (r: Rng): SeedQuestion => {
  const h = int(r, -5, 6);
  const k = int(r, -9, 9);
  const a = pick(r, [1, 2, -1, 3]);
  const b = -2 * a * h;
  const c = a * h * h + k;
  return shortQ({
    prompt: `The graph of $y = ${a === 1 ? '' : a === -1 ? '-' : a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$ is a parabola. What is the $x$-coordinate of its vertex?`,
    answer: String(h),
    explanation: `Uchining abssissasi $x = -\\frac{b}{2a} = -\\frac{${b}}{${2 * a}} = ${h}$.`,
    topic: T3,
  });
};

const expo = (r: Rng): SeedQuestion => {
  const m = int(r, 2, 7);
  const n = int(r, 2, 6);
  const k = int(r, 1, 4);
  const res = m + n - k;
  return mcq(r, {
    prompt: `Which expression is equivalent to $\\dfrac{x^{${m}} \\cdot x^{${n}}}{x^{${k}}}$, where $x \\neq 0$?`,
    correct: `$x^{${res}}$`,
    distractors: [`$x^{${m * n - k}}$`, `$x^{${m * n / k === Math.floor((m * n) / k) ? (m * n) / k : m + n + k}}$`, `$x^{${m + n + k}}$`],
    fill: (j) => `$x^{${res + j + 1}}$`,
    explanation: `Ko'paytirishda darajalar qo'shiladi, bo'lishda ayiriladi: $${m} + ${n} - ${k} = ${res}$.`,
    topic: T3,
  });
};

const percent = (r: Rng): SeedQuestion => {
  const p = pick(r, [10, 15, 20, 25, 30, 40]);
  const base = pick(r, [40, 60, 80, 120, 150, 200, 250]);
  const v = base * (1 + p / 100);
  return mcq(r, {
    prompt: `The price of a backpack was $\\$${base}$. The price increased by ${p}%. What is the new price, in dollars?`,
    correct: num(v),
    distractors: [num(base + p), num(base * (1 - p / 100)), num(base * p / 100)],
    fill: (k) => num(v + 5 * k),
    explanation: `Yangi narx $= ${base} \\cdot (1 + 0{,}${String(p).padStart(2, '0')}) = ${num(v)}$. Foiz asl narxdan hisoblanadi.`,
    topic: T4,
  });
};

const mean = (r: Rng): SeedQuestion => {
  const n = int(r, 4, 6);
  const avg = int(r, 6, 20);
  const vals = Array.from({ length: n - 1 }, () => int(r, avg - 5, avg + 5));
  const last = avg * n - vals.reduce((s, v) => s + v, 0);
  return shortQ({
    prompt: `The mean of ${n} numbers is ${avg}. If ${n - 1} of the numbers are ${vals.join(', ')}, what is the remaining number?`,
    answer: String(last),
    explanation: `Yig'indi $= ${avg} \\cdot ${n} = ${avg * n}$; ma'lum sonlar yig'indisi ${vals.reduce((s, v) => s + v, 0)}; qolgani $${last}$.`,
    topic: T4,
  });
};

const ratio = (r: Rng): SeedQuestion => {
  const a = int(r, 2, 5);
  const b = int(r, 3, 9);
  const k = int(r, 3, 12);
  return mcq(r, {
    prompt: `In a school club, the ratio of juniors to seniors is ${a} to ${b}. If there are ${b * k} seniors, how many juniors are in the club?`,
    correct: String(a * k),
    distractors: [String(b * k - a), String((a + b) * k), String(Math.round((b * k * b) / a))],
    fill: (j) => String(a * k + j * a),
    explanation: `Bir «ulush» $= ${b * k} : ${b} = ${k}$; juniorlar $= ${a} \\cdot ${k} = ${a * k}$.`,
    topic: T4,
  });
};

const prob = (r: Rng): SeedQuestion => {
  const red = int(r, 2, 9);
  const blue = int(r, 2, 9);
  const green = int(r, 1, 6);
  const total = red + blue + green;
  const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
  const d = g(blue, total);
  return mcq(r, {
    prompt: `A bag contains ${red} red, ${blue} blue, and ${green} green marbles. If one marble is chosen at random, what is the probability that it is blue?`,
    correct: `$\\frac{${blue / d}}{${total / d}}$`,
    distractors: [`$\\frac{${blue}}{${red + green}}$`, `$\\frac{${red}}{${total}}$`, `$\\frac{1}{3}$`],
    fill: (k) => `$\\frac{${blue + k}}{${total}}$`,
    explanation: `Ehtimol $= \\frac{\\text{ko'k}}{\\text{jami}} = \\frac{${blue}}{${total}}$${d > 1 ? ` $= \\frac{${blue / d}}{${total / d}}$` : ''}.`,
    topic: T4,
  });
};

const triangle = (r: Rng): SeedQuestion => {
  const a = int(r, 30, 80);
  const b = int(r, 30, 150 - a);
  return shortQ({
    prompt: `In triangle $ABC$, the measure of angle $A$ is $${a}^\\circ$ and the measure of angle $B$ is $${b}^\\circ$. What is the measure, in degrees, of angle $C$?`,
    answer: String(180 - a - b),
    explanation: `Uchburchak burchaklari yig'indisi $180^\\circ$: $180 - ${a} - ${b} = ${180 - a - b}$.`,
    topic: T5,
  });
};

const pyth = (r: Rng): SeedQuestion => {
  const [p, q, h] = pick(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]] as const);
  const k = int(r, 1, 3);
  return mcq(r, {
    prompt: `A right triangle has legs of length ${p * k} and ${q * k}. What is the length of the hypotenuse?`,
    correct: String(h * k),
    distractors: [String((p + q) * k), String(q * k + 1), String(Math.round(Math.sqrt((q * k) ** 2 - (p * k) ** 2)))],
    fill: (j) => String(h * k + j),
    explanation: `Pifagor: $\\sqrt{${p * k}^2 + ${q * k}^2} = \\sqrt{${(p * k) ** 2 + (q * k) ** 2}} = ${h * k}$.`,
    topic: T5,
  });
};

const circle = (r: Rng): SeedQuestion => {
  const rad = int(r, 2, 9);
  return mcq(r, {
    prompt: `A circle has a radius of ${rad}. What is the area of the circle?`,
    correct: `$${rad * rad}\\pi$`,
    distractors: [`$${2 * rad}\\pi$`, `$${rad}\\pi$`, `$${4 * rad * rad}\\pi$`],
    fill: (k) => `$${rad * rad + k}\\pi$`,
    explanation: `Doira yuzi $S = \\pi r^2 = ${rad * rad}\\pi$. Uzunlik formulasi ($2\\pi r$) bilan adashtirmang.`,
    topic: T5,
  });
};

const sine = (r: Rng): SeedQuestion => {
  const [p, q, h] = pick(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as const);
  return mcq(r, {
    prompt: `In right triangle $PQR$, angle $R$ is a right angle, $PR = ${q}$, $QR = ${p}$, and $PQ = ${h}$. What is the value of $\\sin P$?`,
    correct: `$\\frac{${p}}{${h}}$`,
    distractors: [`$\\frac{${q}}{${h}}$`, `$\\frac{${p}}{${q}}$`, `$\\frac{${h}}{${p}}$`],
    explanation: `$\\sin P = \\frac{\\text{qarshi katet}}{\\text{gipotenuza}} = \\frac{QR}{PQ} = \\frac{${p}}{${h}}$.`,
    topic: T5,
  });
};

const rect = (r: Rng): SeedQuestion => {
  const w = int(r, 3, 12);
  const l = w + int(r, 2, 10);
  return shortQ({
    prompt: `The length of a rectangle is ${l - w} more than its width. The perimeter of the rectangle is ${2 * (l + w)}. What is the area of the rectangle?`,
    answer: String(l * w),
    explanation: `$2(w + w + ${l - w}) = ${2 * (l + w)}$ ⇒ $w = ${w}$, uzunlik $${l}$; yuz $= ${w} \\cdot ${l} = ${l * w}$.`,
    topic: T5,
  });
};

export const SAT_GENS = [
  { topic: T1, make: [linear, slope, wordLinear] },
  { topic: T2, make: [system, ineq] },
  { topic: T3, make: [roots, evalQuad, vertex, expo] },
  { topic: T4, make: [percent, mean, ratio, prob] },
  { topic: T5, make: [triangle, pyth, circle, sine, rect] },
];

const mathSection = (questions: SeedQuestion[], minutes: number) => ({ title: 'Math', minutes, scoreKey: 'math', scoreTable: satTable(questions.length), questions });

export function satMathTests(): SeedTest[] {
  const r = rng(20261205);
  const tests: SeedTest[] = [
    { exam: 'sat', subject: 'math', kind: 'diagnostic', title: 'SAT daraja testi', minutes: 35, sections: [mathSection(build(r, SAT_GENS, 22), 35)] },
    { exam: 'sat', subject: 'math', kind: 'mock', title: 'SAT mock #1 (qisqa)', minutes: 70, sections: [mathSection(build(r, SAT_GENS, 44), 70)] },
    { exam: 'sat', subject: 'math', kind: 'mock', title: 'SAT mock #2 (qisqa)', minutes: 70, sections: [mathSection(build(r, SAT_GENS, 44), 70)] },
  ];
  for (const g of SAT_GENS) {
    tests.push({ exam: 'sat', subject: 'math', kind: 'practice', title: `Mashq: ${g.topic}`, minutes: 15, topic: g.topic, sections: [{ title: 'Math', scoreKey: 'math', questions: build(r, SAT_GENS, 10, g.topic) }] });
  }
  return tests;
}
