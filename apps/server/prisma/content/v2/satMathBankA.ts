/**
 * SAT Math v2 — Algebra shablonlari: «Algebra: chiziqli tenglamalar» (T1) va «Algebra: tengsizliklar va sistemalar» (T2).
 * Har mavzu × qiyinlik (1, 2, 3) uchun 10 tadan shablon. Javoblar `verify` bilan mustaqil tekshiriladi.
 * Bu fayl test emas: default eksport — bo'sh ro'yxat.
 */
import type { SeedTest } from '../types';
import { NAMES, T1, T2, big, dec, eq, fx, int, lin, nz, num, par, pick, poly, sgn, tex, tpl, txt, usd, type Tpl } from './satMathKit';

/** «ax + by = c» (a, b ≠ 0). */
const xy = (a: number, b: number, c: number | string) => `${poly([a, 0])} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : tex(Math.abs(b))}y = ${typeof c === 'number' ? tex(c) : c}`;
/** «+ 3x» / «- x» (birinchi bo'lmagan x hadi). */
const sx = (c: number, v = 'x') => `${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? '' : tex(Math.abs(c))}${v}`;
const sys = (...lines: string[]) => lines.map((l) => `$$${l}$$`).join('\n');
const brute = (lo: number, hi: number, f: (x: number) => boolean) => {
  let n = 0;
  for (let x = lo; x <= hi; x++) if (f(x)) n++;
  return n;
};

// ───────────────────────────── T1 · oson ─────────────────────────────

const t1e: Tpl[] = [
  tpl('t1e_solve', T1, 1, ['mc', 'spr'], (r) => {
    const a = int(r, 2, 9);
    const x = nz(r, -8, 12);
    const b = nz(r, -15, 15);
    const c = a * x + b;
    return num({
      prompt: `If $${lin(a, b)} = ${c}$, what is the value of $x$?`,
      ans: x,
      wrong: [(c + b) / a, c - b, -x, c / a - b, x + 1],
      verify: a * x + b === c,
      expl: `${b > 0 ? `Ikkala tomondan $${b}$ ni ayiramiz` : `Ikkala tomonga $${-b}$ ni qo'shamiz`}: $${a}x = ${c - b}$. Ikkala tomonni $${a}$ ga bo'lsak, $x = ${x}$ chiqadi. Tekshiruv: $${a}\\cdot ${par(x)} ${sgn(b)} = ${c}$.`,
    });
  }),
  tpl('t1e_dist', T1, 1, ['mc', 'spr'], (r) => {
    const a = int(r, 2, 6);
    const b = nz(r, -7, 7);
    let x = nz(r, -6, 9);
    if (x === -b) x += x > 0 ? 1 : -1;
    const c = a * (x + b);
    return num({
      prompt: `What value of $x$ is the solution to the equation $${a}(${lin(1, b)}) = ${c}$?`,
      ans: x,
      wrong: [(c - b) / a, c / a + b, c - b, -x, c / a],
      verify: a * (x + b) === c && c !== 0,
      expl: `Ikkala tomonni $${a}$ ga bo'lamiz: $${lin(1, b)} = ${c / a}$. Demak $x = ${c / a} ${sgn(-b)} = ${x}$. Qavsni ochib yechsangiz ham ($${lin(a, a * b)} = ${c}$) shu javob chiqadi.`,
    });
  }),
  tpl('t1e_eval', T1, 1, ['mc', 'spr'], (r) => {
    const m = nz(r, -6, 7);
    const b = nz(r, -12, 12);
    const k = nz(r, -5, 8);
    const ans = m * k + b;
    return num({
      prompt: `The function $f$ is defined by $f(x) = ${lin(m, b)}$. What is the value of $f(${k})$?`,
      ans,
      wrong: [m * k - b, -m * k + b, m + k + b, m * (k + b), ans + m],
      verify: [m, b].reduce((s, c) => s * k + c, 0) === ans,
      expl: `$x$ o'rniga $${k}$ ni qo'yamiz: $f(${k}) = ${m}\\cdot ${par(k)} ${sgn(b)}$. Bu $${m * k} ${sgn(b)} = ${ans}$ ga teng.`,
    });
  }),
  tpl('t1e_fee', T1, 1, ['spr', 'mc'], (r) => {
    const F = 5 * int(r, 1, 8);
    const R = int(r, 3, 15);
    const h = int(r, 2, 12);
    const T = F + R * h;
    const who = pick(r, NAMES);
    const ctx = pick(r, [
      `A bike rental company charges a flat fee of ${usd(F)} plus ${usd(R)} per hour. ${who} paid a total of ${usd(T)} to rent a bike. For how many hours was the bike rented?`,
      `An electrician charges ${usd(F)} for a home visit plus ${usd(R)} for each hour of work. The total charge for one job was ${usd(T)}. How many hours did the electrician work?`,
      `A taxi ride costs ${usd(F)} plus ${usd(R)} per mile. ${who} paid ${usd(T)} for a ride. How many miles long was the ride?`,
      `A climbing gym charges a one-time membership fee of ${usd(F)} plus ${usd(R)} per visit. ${who} has paid ${usd(T)} in total. How many visits has ${who} paid for?`,
    ]);
    return num({
      prompt: ctx,
      ans: h,
      wrong: [T / R, (T + F) / R, T - F, h + 2, h - 1],
      verify: F + R * h === T,
      expl: `Jami to'lov: $${F} + ${R}h = ${T}$. O'zgarmas to'lovni ayiramiz: $${R}h = ${T - F}$, demak $h = ${h}$. O'zgarmas to'lovni ayirmasdan bo'lish — eng ko'p uchraydigan xato.`,
    });
  }),
  tpl('t1e_slope', T1, 1, ['mc'], (r) => {
    const m = nz(r, -5, 5);
    const x1 = int(r, -6, 3);
    const y1 = int(r, -8, 8);
    const dx = int(r, 1, 4);
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    return num({
      prompt: `A line in the $xy$-plane passes through the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$. What is the slope of the line?`,
      ans: m,
      wrong: [-m, 1 / m, -1 / m, m + 1],
      keepFrac: Math.abs(m) !== 1,
      verify: y2 - y1 === m * (x2 - x1),
      expl: `Qiyalik $m = \\frac{y_2 - y_1}{x_2 - x_1} = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${dx}} = ${m}$. Surat va maxrajda nuqtalar bir xil tartibda olinishi kerak.`,
    });
  }),
  tpl('t1e_yint', T1, 1, ['mc'], (r) => {
    const b = int(r, 2, 6);
    const y0 = nz(r, -8, 8);
    const a = nz(r, -7, 7);
    const c = b * y0;
    const wr = [`$(${y0}, 0)$`, `$(0, ${c})$`, `$(0, ${-y0})$`];
    return txt({
      prompt: `What is the $y$-intercept of the graph of $${xy(a, b, c)}$ in the $xy$-plane?`,
      correct: `$(0, ${y0})$`,
      wrong: wr,
      verify: a * 0 + b * y0 === c,
      wrongOk: [y0 !== 0, c !== y0, -y0 !== y0],
      expl: `$y$-o'q bilan kesishish nuqtasida $x = 0$ bo'ladi. Unda $${b}y = ${c}$, ya'ni $y = ${y0}$, demak nuqta $(0, ${y0})$. $(${y0}, 0)$ esa $x$-o'qdagi nuqta — koordinatalar tartibini adashtirmang.`,
    });
  }),
  tpl('t1e_interp', T1, 1, ['mc'], (r) => {
    const R = int(r, 3, 14);
    const F = 5 * int(r, 2, 9);
    const c = pick(r, [
      { what: 'renting a kayak for $h$ hours', v: 'h', unit: 'hour', eqn: `C = ${R}h + ${F}` },
      { what: 'a gym membership for $m$ months', v: 'm', unit: 'month', eqn: `C = ${R}m + ${F}` },
      { what: 'printing $p$ posters at a print shop', v: 'p', unit: 'poster', eqn: `C = ${R}p + ${F}` },
    ]);
    const askSlope = r() < 0.6;
    const correct = askSlope ? `The cost increases by ${usd(R)} for each additional ${c.unit}.` : `There is a fixed charge of ${usd(F)} that does not depend on the number of ${c.unit}s.`;
    const wrong = askSlope
      ? [`The total cost for 1 ${c.unit} is ${usd(R)}.`, `There is a fixed charge of ${usd(R)}.`, `The cost decreases by ${usd(R)} for each additional ${c.unit}.`]
      : [`The cost increases by ${usd(F)} for each additional ${c.unit}.`, `The total cost for 1 ${c.unit} is ${usd(F)}.`, `The greatest possible total cost is ${usd(F)}.`];
    return txt({
      prompt: `The total cost $C$, in dollars, of ${c.what} is given by the equation $${c.eqn}$. What is the best interpretation of ${askSlope ? R : F} in this context?`,
      correct,
      wrong,
      verify: true,
      wrongOk: [true, true, true],
      expl: askSlope
        ? `$${R}$ — $${c.v}$ oldidagi koeffitsient (qiyalik): $${c.v}$ 1 ga oshsa, $C$ $${R}$ ga oshadi. 1 ${c.unit === 'hour' ? 'soat' : c.unit === 'month' ? 'oy' : 'plakat'} uchun jami narx esa $${R} + ${F} = ${R + F}$ dollar bo'lardi.`
        : `$${F}$ — ozod had: $${c.v} = 0$ bo'lganda ham to'lanadigan o'zgarmas summa. Har bir birlik uchun o'sish esa $${c.v}$ oldidagi koeffitsient, ya'ni $${R}$.`,
    });
  }),
  tpl('t1e_scale', T1, 1, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 6);
    const x = nz(r, -5, 9);
    const k = int(r, 2, 4);
    const d = nz(r, -9, 9);
    const ans = k * a * x + d;
    return num({
      prompt: `If $${a}x = ${a * x}$, what is the value of $${lin(k * a, d)}$?`,
      ans,
      wrong: [x + d, k * a * x - d, a * x + d, k * x + d],
      verify: k * a * x + d === ans && a * x === a * x,
      expl: `$${k * a}x = ${k}\\cdot ${a}x = ${k}\\cdot ${par(a * x)} = ${k * a * x}$. Demak ifoda $${k * a * x} ${sgn(d)} = ${ans}$ ga teng; $x$ ni alohida topish shart emas.`,
    });
  }),
  tpl('t1e_table', T1, 1, ['mc'], (r) => {
    const m = nz(r, -5, 6);
    let b = nz(r, -9, 9);
    if (b === m) b = m + (m > 0 ? 3 : -3);
    const xs = [1, 3, 5];
    const rows = xs.map((x) => `| ${x} | ${m * x + b} |`).join('\n');
    const truth = (x: number) => m * x + b;
    const ws = [(x: number) => b * x + m, (x: number) => m * x + (m + b), (x: number) => -m * x + b];
    const v = fx(truth, truth, ws);
    return txt({
      prompt: `The table shows three values of $x$ and their corresponding values of $y$. There is a linear relationship between $x$ and $y$.\n\n| $x$ | $y$ |\n|---|---|\n${rows}\n\nWhich equation represents this relationship?`,
      correct: `$y = ${lin(m, b)}$`,
      wrong: [`$y = ${lin(b, m)}$`, `$y = ${lin(m, m + b)}$`, `$y = ${lin(-m, b)}$`],
      ...v,
      expl: `$x$ 2 ga ortganda $y$ $${2 * m}$ ga o'zgaradi, demak qiyalik $\\frac{${2 * m}}{2} = ${m}$. $x = 1$ da $y = ${m + b}$, shuning uchun $${m + b} = ${m}\\cdot 1 + b$ va $b = ${b}$. Javob: $y = ${lin(m, b)}$.`,
    });
  }),
  tpl('t1e_fsolve', T1, 1, ['mc', 'spr'], (r) => {
    const m = nz(r, -6, 7);
    const a = nz(r, -6, 9);
    const b = nz(r, -10, 10);
    const v = m * a + b;
    return num({
      prompt: `For the linear function $f$, $f(x) = ${lin(m, b)}$. If $f(a) = ${v}$, what is the value of $a$?`,
      ans: a,
      wrong: [m * v + b, (v + b) / m, v - b, -a],
      verify: m * a + b === v,
      expl: `$f(a) = ${lin(m, b, 'a')} = ${v}$ tenglamani yechamiz: $${poly([m, 0], 'a')} = ${v - b}$, demak $a = ${a}$. $f(${v})$ ni hisoblash xato: $${v}$ — funksiyaning qiymati, argument emas.`,
    });
  }),
];

// ───────────────────────────── T1 · o'rta ─────────────────────────────

const t1m: Tpl[] = [
  tpl('t1m_frac', T1, 2, ['spr', 'mc'], (r) => {
    const [p, q] = pick(r, [[2, 3], [3, 2], [4, 6], [6, 4], [2, 6], [3, 4], [4, 3], [6, 2]] as const);
    const L = (p * q) / gcdN(p, q);
    let t = nz(r, -4, 6);
    const a = nz(r, -9, 9);
    let x = L * t;
    let b = a + x / p - x / q;
    if (b === 0) ((t += 1), (x = L * t), (b = a + x / p - x / q));
    return num({
      prompt: `What is the solution to the equation $\\frac{x}{${p}} ${sgn(a)} = \\frac{x}{${q}}${b ? ` ${sgn(b)}` : ''}$?`,
      ans: x,
      wrong: [(b - a) * (p - q), -x, (b - a) * p * q, (b - a) * L * 2],
      verify: eq(x / p + a, x / q + b),
      expl: `Maxrajlardan qutulish uchun ikkala tomonni $${L}$ ga ko'paytiramiz: $${lin(L / p, a * L)} = ${lin(L / q, b * L)}$. O'xshash hadlarni yig'sak, $${poly([L / p - L / q, 0])} = ${(b - a) * L}$, demak $x = ${x}$.`,
    });
  }),
  tpl('t1m_both', T1, 2, ['mc', 'spr'], (r) => {
    const a = int(r, 2, 5);
    const b = int(r, 1, 4);
    const c = nz(r, -6, 6);
    let d = nz(r, -5, 9);
    if (a * b - d === 0) d += 1;
    const x = nz(r, -7, 9);
    const e = a * (b * x + c) - d * x;
    return num({
      prompt: `What is the solution to the equation $${a}(${lin(b, c)}) = ${lin(d, e)}$?`,
      ans: x,
      wrong: [(e - c) / (a * b - d), (e - a * c) / (a * b + d), -x, (e + a * c) / (a * b - d)],
      verify: a * (b * x + c) === d * x + e,
      expl: `Qavsni ochamiz: $${lin(a * b, a * c)} = ${lin(d, e)}$. $x$ li hadlarni chapga, sonlarni o'ngga o'tkazamiz: $${poly([a * b - d, 0])} = ${e - a * c}$, demak $x = ${x}$. Qavs oldidagi $${a}$ ni ikkala hadga ko'paytirishni unutmang.`,
    });
  }),
  tpl('t1m_line2pts', T1, 2, ['spr', 'mc'], (r) => {
    const [mp, mq] = pick(r, [[1, 2], [3, 2], [-2, 3], [2, 3], [3, 4], [-1, 2], [-3, 4], [5, 2]] as const);
    const m = mp / mq;
    const b = nz(r, -9, 9);
    const s1 = int(r, -3, 1);
    const s2 = s1 + int(r, 1, 3);
    const x1 = mq * s1;
    const x2 = mq * s2;
    const y1 = m * x1 + b;
    const y2 = m * x2 + b;
    return num({
      prompt: `A line in the $xy$-plane passes through the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$. The line intersects the $y$-axis at $(0, b)$. What is the value of $b$?`,
      ans: b,
      wrong: [y1 + m * x1, y1 - x1 / m, y2 + m * x2, y1, b + 2 * m],
      verify: eq((y2 - y1) / (x2 - x1), m) && eq(y1 - m * x1, b),
      expl: `Qiyalik $m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = ${tex(m)}$. $y = ${tex(m)}x + b$ ga $(${x1}, ${y1})$ ni qo'yamiz: $${y1} = ${tex(m)}\\cdot ${par(x1)} + b$, demak $b = ${b}$.`,
    });
  }),
  tpl('t1m_parallel', T1, 2, ['spr', 'mc'], (r) => {
    const m = nz(r, -4, 5);
    const p = nz(r, -5, 6);
    const b = nz(r, -9, 9);
    let c = nz(r, -9, 9);
    if (c === b) c = b + 4;
    const q = m * p + b;
    return num({
      prompt: `In the $xy$-plane, line $\\ell$ is parallel to the line $y = ${lin(m, c)}$ and passes through the point $(${p}, ${q})$. Line $\\ell$ intersects the $y$-axis at $(0, b)$. What is the value of $b$?`,
      ans: b,
      wrong: [c, q + m * p, q, q + p / m],
      verify: q === m * p + b,
      expl: `Parallel to'g'ri chiziqlarning qiyaliklari teng, demak $\\ell$ ning qiyaligi $${m}$. $${q} = ${m}\\cdot ${par(p)} + b$ tenglamadan $b = ${q} ${sgn(-m * p)} = ${b}$.`,
    });
  }),
  tpl('t1m_perp', T1, 2, ['mc'], (r) => {
    const a = nz(r, -6, 6);
    let b = int(r, 2, 7);
    if (Math.abs(a) === b) b += 1;
    const c = nz(r, -12, 12);
    const ans = b / a;
    return num({
      prompt: `In the $xy$-plane, line $k$ is defined by $${xy(a, b, c)}$. Line $j$ is perpendicular to line $k$. What is the slope of line $j$?`,
      ans,
      wrong: [-a / b, a / b, -b / a],
      keepFrac: true,
      verify: eq((-a / b) * ans, -1),
      expl: `Tenglamani $y$ ga nisbatan yechsak: $y = ${tex(-a / b)}x ${sgn(c / b)}$, ya'ni $k$ ning qiyaligi $${tex(-a / b)}$. Perpendikulyar chiziqlar qiyaliklarining ko'paytmasi $-1$, shuning uchun $j$ ning qiyaligi $${tex(ans)}$.`,
    });
  }),
  tpl('t1m_model2', T1, 2, ['spr', 'mc'], (r) => {
    const rate = int(r, 1, 4);
    const t1 = int(r, 1, 3);
    const t2 = t1 + int(r, 2, 5);
    if (r() < 0.5) {
      const h0 = rate * t2 + int(r, 4, 16);
      const v1 = h0 - rate * t1;
      const v2 = h0 - rate * t2;
      return num({
        prompt: `A candle burns down at a constant rate. ${t1} hour${t1 > 1 ? 's' : ''} after it was lit, its height was ${v1} centimeters, and ${t2} hours after it was lit, its height was ${v2} centimeters. What was the height of the candle, in centimeters, at the moment it was lit?`,
        ans: h0,
        wrong: [v1 + rate, v1 + (v1 - v2), v1, h0 + rate],
        verify: eq(v1 - ((v2 - v1) / (t2 - t1)) * t1, h0),
        expl: `Har soatda balandlik $\\frac{${v1} - ${v2}}{${t2} - ${t1}} = ${rate}$ sm kamayadi. Yoqilgan paytda (${t1} soat oldin) balandlik $${v1} + ${rate}\\cdot ${t1} = ${h0}$ sm bo'lgan.`,
      });
    }
    const R = 5 * rate;
    const v0 = 10 * int(r, 2, 9);
    const v1 = v0 + R * t1;
    const v2 = v0 + R * t2;
    return num({
      prompt: `Water is pumped into a tank at a constant rate. ${t1} minute${t1 > 1 ? 's' : ''} after the pump was turned on, the tank held ${v1} liters of water, and ${t2} minutes after the pump was turned on, it held ${v2} liters. How many liters of water were in the tank when the pump was turned on?`,
      ans: v0,
      wrong: [v1 - R, v1 - (v2 - v1), v2 - v1, v0 - R],
      verify: eq(v1 - ((v2 - v1) / (t2 - t1)) * t1, v0),
      expl: `Har daqiqada $\\frac{${v2} - ${v1}}{${t2} - ${t1}} = ${R}$ litr suv qo'shiladi. Nasos yoqilganda bakda $${v1} - ${R}\\cdot ${t1} = ${v0}$ litr suv bo'lgan.`,
    });
  }),
  tpl('t1m_literal', T1, 2, ['mc'], (r) => {
    const cases = [
      {
        p: `The perimeter $P$ of a rectangle with length $\\ell$ and width $w$ is given by $P = 2\\ell + 2w$. Which equation correctly expresses $w$ in terms of $P$ and $\\ell$?`,
        c: `$w = \\frac{P - 2\\ell}{2}$`,
        w: [`$w = \\frac{P - \\ell}{2}$`, `$w = \\frac{P}{2} - 2\\ell$`, `$w = 2P - \\ell$`],
        fc: (P: number, l: number) => (P - 2 * l) / 2,
        fw: [(P: number, l: number) => (P - l) / 2, (P: number, l: number) => P / 2 - 2 * l, (P: number, l: number) => 2 * P - l],
        holds: (P: number, l: number, w: number) => eq(P, 2 * l + 2 * w),
        e: `$2w = P - 2\\ell$ bo'ladi, keyin ikkala tomonni 2 ga bo'lamiz: $w = \\frac{P - 2\\ell}{2}$. $\\frac{P}{2} - 2\\ell$ variantida faqat $P$ 2 ga bo'lingan — bu xato.`,
      },
      {
        p: `The formula $F = \\frac{9}{5}C + 32$ converts a temperature of $C$ degrees Celsius to $F$ degrees Fahrenheit. Which equation correctly expresses $C$ in terms of $F$?`,
        c: `$C = \\frac{5}{9}(F - 32)$`,
        w: [`$C = \\frac{5}{9}F - 32$`, `$C = \\frac{9}{5}(F - 32)$`, `$C = \\frac{5}{9}(F + 32)$`],
        fc: (F: number) => (5 / 9) * (F - 32),
        fw: [(F: number) => (5 / 9) * F - 32, (F: number) => (9 / 5) * (F - 32), (F: number) => (5 / 9) * (F + 32)],
        holds: (F: number, _l: number, C: number) => eq(F, (9 / 5) * C + 32),
        e: `Avval 32 ni ayiramiz: $F - 32 = \\frac{9}{5}C$. Keyin ikkala tomonni $\\frac{5}{9}$ ga ko'paytiramiz: $C = \\frac{5}{9}(F - 32)$.`,
      },
      {
        p: `The area $A$ of a triangle with base $b$ and height $h$ is given by $A = \\frac{1}{2}bh$. Which equation correctly expresses $h$ in terms of $A$ and $b$?`,
        c: `$h = \\frac{2A}{b}$`,
        w: [`$h = \\frac{A}{2b}$`, `$h = 2Ab$`, `$h = \\frac{b}{2A}$`],
        fc: (A: number, b: number) => (2 * A) / b,
        fw: [(A: number, b: number) => A / (2 * b), (A: number, b: number) => 2 * A * b, (A: number, b: number) => b / (2 * A)],
        holds: (A: number, b: number, h: number) => eq(A, 0.5 * b * h),
        e: `Ikkala tomonni 2 ga ko'paytiramiz: $2A = bh$. Endi $b$ ga bo'lamiz: $h = \\frac{2A}{b}$.`,
      },
      {
        p: `The equation $v = u + at$ gives the final velocity $v$ of an object with initial velocity $u$ and constant acceleration $a$ after time $t$. Which equation correctly expresses $t$ in terms of $v$, $u$, and $a$?`,
        c: `$t = \\frac{v - u}{a}$`,
        w: [`$t = \\frac{v}{a} - u$`, `$t = \\frac{v + u}{a}$`, `$t = a(v - u)$`],
        fc: (v: number, u: number) => (v - u) / 2.5,
        fw: [(v: number, u: number) => v / 2.5 - u, (v: number, u: number) => (v + u) / 2.5, (v: number, u: number) => 2.5 * (v - u)],
        holds: (v: number, u: number, t: number) => eq(v, u + 2.5 * t),
        e: `Avval $u$ ni o'ngdan chapga o'tkazamiz: $v - u = at$. Keyin $a$ ga bo'lamiz: $t = \\frac{v - u}{a}$. Bo'lish butun $v - u$ ayirmaga tegishli.`,
      },
      {
        p: `The simple interest $I$ earned on a principal $P$ at an annual interest rate $r$ for $t$ years is given by $I = Prt$. Which equation correctly expresses $r$ in terms of $I$, $P$, and $t$?`,
        c: `$r = \\frac{I}{Pt}$`,
        w: [`$r = IPt$`, `$r = \\frac{Pt}{I}$`, `$r = I - Pt$`],
        fc: (I: number, P: number) => I / (P * 3),
        fw: [(I: number, P: number) => I * P * 3, (I: number, P: number) => (P * 3) / I, (I: number, P: number) => I - P * 3],
        holds: (I: number, P: number, rr: number) => eq(I, P * rr * 3),
        e: `$I = Prt$ da $r$ ni $Pt$ ko'paytmasi bilan ko'paytirilgan. Ikkala tomonni $Pt$ ga bo'lamiz: $r = \\frac{I}{Pt}$.`,
      },
    ];
    const c = pick(r, cases);
    const pts = [[7.3, 1.9], [12.1, -2.4], [-3.7, 4.6]];
    const ok = (f: (a: number, b: number) => number) => pts.every(([a, b]) => c.holds(a, b, f(a, b)));
    return txt({ prompt: c.p, correct: c.c, wrong: c.w, verify: ok(c.fc), wrongOk: c.fw.map((f) => !ok(f)), expl: c.e });
  }),
  tpl('t1m_twoValues', T1, 2, ['spr', 'mc'], (r) => {
    const m = nz(r, -5, 6);
    const b = nz(r, -9, 9);
    const p = int(r, -3, 2);
    const q = p + int(r, 1, 4);
    const s = int(r, 6, 12);
    const u = m * p + b;
    const w = m * q + b;
    const ans = m * s + b;
    return num({
      prompt: `For the linear function $f$, $f(${p}) = ${u}$ and $f(${q}) = ${w}$. What is the value of $f(${s})$?`,
      ans,
      wrong: [m * s, (w - u) * s, m * s - b, u + w],
      verify: eq(u + ((s - p) * (w - u)) / (q - p), ans),
      expl: `Qiyalik $m = \\frac{${w} - ${par(u)}}{${q} - ${par(p)}} = ${m}$. $f(${p}) = ${u}$ dan $b = ${u} - ${par(m)}\\cdot ${par(p)} = ${b}$, ya'ni $f(x) = ${lin(m, b)}$. Demak $f(${s}) = ${m}\\cdot ${s} ${sgn(b)} = ${ans}$.`,
    });
  }),
  tpl('t1m_plans', T1, 2, ['spr', 'mc'], (r) => {
    const n = int(r, 3, 12);
    const R2 = int(r, 10, 30);
    const d = int(r, 2, 8);
    const R1 = R2 + d;
    const F1 = 5 * int(r, 4, 12);
    const F2 = F1 + d * n;
    const tot = F1 + R1 * n;
    const ctx = pick(r, [
      ['Gym A charges a joining fee of', 'per month', 'Gym B charges a joining fee of', 'months', 'the total cost of the two gyms'],
      ['Internet provider A charges an installation fee of', 'per month', 'Provider B charges an installation fee of', 'months', 'the total cost of the two providers'],
      ['Music school A charges a registration fee of', 'per lesson', 'Music school B charges a registration fee of', 'lessons', 'the total cost at the two schools'],
    ] as const);
    return num({
      prompt: `${ctx[0]} ${usd(F1)} plus ${usd(R1)} ${ctx[1]}. ${ctx[2]} ${usd(F2)} plus ${usd(R2)} ${ctx[1]}. After how many ${ctx[3]} will ${ctx[4]} be the same?`,
      ans: n,
      wrong: [(F2 - F1) / R1, F2 - F1, (F1 + F2) / (R1 + R2), n + 2],
      verify: F1 + R1 * n === F2 + R2 * n,
      expl: `$n$ ta davrdan keyingi narxlar: $${F1} + ${R1}n$ va $${F2} + ${R2}n$. Ularni tenglaymiz: $${R1 - R2}n = ${F2 - F1}$, demak $n = ${n}$. Tekshiruv: ikkala holatda ham ${usd(tot)}.`,
    });
  }),
  tpl('t1m_rate', T1, 2, ['mc', 'spr'], (r) => {
    const c = pick(r, [
      { k: 5 * int(r, 2, 8), p: 9, q: 5, e: (k: number) => `The equation $F = \\frac{9}{5}C + 32$ converts a temperature of $C$ degrees Celsius to $F$ degrees Fahrenheit. If a temperature increases by ${k} degrees Celsius, by how many degrees Fahrenheit does it increase?`, b: 32 },
      { k: 4 * int(r, 2, 9), p: 3, q: 4, e: (k: number) => `The height $h$, in centimeters, of a plant $t$ days after it was planted is modeled by $h = \\frac{3}{4}t + 6$. According to the model, by how many centimeters does the plant's height increase over a period of ${k} days?`, b: 6 },
      { k: 3 * int(r, 2, 9), p: 5, q: 3, e: (k: number) => `The cost $C$, in dollars, to ship a package that weighs $w$ pounds is given by $C = \\frac{5}{3}w + 7$. If the weight of a package increases by ${k} pounds, by how many dollars does the shipping cost increase?`, b: 7 },
    ]);
    const ans = (c.p * c.k) / c.q;
    return num({
      prompt: c.e(c.k),
      ans,
      wrong: [ans + c.b, c.k + c.b, (c.q * c.k) / c.p, c.k],
      verify: eq((c.p / c.q) * (10 + c.k) + c.b - ((c.p / c.q) * 10 + c.b), ans),
      expl: `Chiziqli modelda o'zgaruvchi 1 ga ortsa, natija qiyalikka, ya'ni $\\frac{${c.p}}{${c.q}}$ ga ortadi. ${c.k} ga ortganda o'sish $\\frac{${c.p}}{${c.q}}\\cdot ${c.k} = ${ans}$ bo'ladi. Ozod had ($${c.b}$) o'zgarishga ta'sir qilmaydi.`,
    });
  }),
];

// ───────────────────────────── T1 · qiyin ─────────────────────────────

const t1h: Tpl[] = [
  tpl('t1h_nosol', T1, 3, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 7);
    const b = nz(r, -6, 6);
    let c = nz(r, -5, 6);
    if (a + c === 0) c += 1;
    let d = nz(r, -9, 9);
    if (d === -a * b) d += 2;
    const k = a + c;
    return num({
      prompt: `In the equation $${a}(${lin(1, -b)}) ${sx(c)} = kx ${sgn(d)}$, $k$ is a constant. If the equation has no solution, what is the value of $k$?`,
      ans: k,
      wrong: [a, a - c, c, k + 1, -k],
      verify: a + c - k === 0 && d + a * b !== 0,
      expl: `Chap tomonni soddalashtiramiz: $${lin(a, -a * b)} ${sx(c)} = ${lin(a + c, -a * b)}$. Tenglama yechimga ega bo'lmasligi uchun $x$ oldidagi koeffitsientlar teng, ozod hadlar esa har xil bo'lishi kerak. Demak $k = ${k}$ (bunda $${-a * b} \\neq ${d}$).`,
    });
  }),
  tpl('t1h_infinite', T1, 3, ['spr', 'mc'], (r) => {
    const [p, q] = pick(r, [[2, 3], [3, 4], [1, 2], [3, 2], [2, 5], [5, 3]] as const);
    const A = q * int(r, 1, 4);
    const B = q * nz(r, -5, 5);
    const E = nz(r, -9, 9);
    const rr = (p * A) / q;
    const k = (p * B) / q + E;
    return num({
      prompt: `In the equation $\\frac{${p}}{${q}}(${lin(A, B)}) ${sgn(E)} = ${rr}x + k$, $k$ is a constant. If the equation has infinitely many solutions, what is the value of $k$?`,
      ans: k,
      wrong: [(p * B) / q, B + E, (p * B) / q - E, k + rr],
      verify: [0, 1, 5].every((x) => eq((p / q) * (A * x + B) + E, rr * x + k)),
      expl: `Chap tomonni ochamiz: $\\frac{${p}}{${q}}(${lin(A, B)}) ${sgn(E)} = ${lin(rr, (p * B) / q)} ${sgn(E)} = ${lin(rr, k)}$. Cheksiz ko'p yechim bo'lishi uchun ikkala tomon bir xil ifoda bo'lishi kerak. Demak $k = ${k}$.`,
    });
  }),
  tpl('t1h_unknownPoint', T1, 3, ['spr', 'mc'], (r) => {
    const m = pick(r, [2, 3, 4, -2, -3]);
    const a = nz(r, -4, 4);
    let k = nz(r, -6, 8);
    if (k === a) k += 3;
    const b = k + m * (k - a);
    return num({
      prompt: `In the $xy$-plane, a line with slope $${m}$ passes through the points $(${a}, k)$ and $(k, ${b})$, where $k$ is a constant. What is the value of $k$?`,
      ans: k,
      wrong: [(b - m * a) / (1 + m), (b + m * a) / (1 - m), b - m, (b - a) / m],
      verify: eq((b - k) / (k - a), m),
      expl: `Qiyalik formulasi: $\\frac{${b} - k}{k - ${par(a)}} = ${m}$. Ko'paytirsak: $${b} - k = ${lin(m, -m * a, 'k')}$, ya'ni $${poly([1 + m, 0], 'k')} = ${b + m * a}$. Demak $k = ${k}$.`,
    });
  }),
  tpl('t1h_interp2', T1, 3, ['spr', 'mc'], (r) => {
    const [a, b] = pick(r, [[3, 2], [2, 5], [4, 6], [3, 9], [5, 2], [6, 4]] as const);
    const d = a * int(r, 1, 4);
    const ans = (b * d) / a;
    const C = a * 40 + b * 30;
    return num({
      prompt: `A bakery uses ${a} kilograms of flour for each batch of bread and ${b} kilograms of flour for each batch of cookies. The equation $${a}x + ${b}y = ${C}$ represents the situation in which the bakery uses exactly ${C} kilograms of flour to make $x$ batches of bread and $y$ batches of cookies. If the bakery makes ${d} more batches of cookies and still uses exactly ${C} kilograms of flour, how many fewer batches of bread does it make?`,
      ans,
      wrong: [(a * d) / b, d, b * d, ans + a],
      verify: a * (40 - ans) + b * (30 + d) === C,
      expl: `${d} ta qo'shimcha pechenye partiyasi uchun $${b}\\cdot ${d} = ${b * d}$ kg un kerak. Jami un o'zgarmagani uchun bu un nondan tejaladi: $\\frac{${b * d}}{${a}} = ${ans}$ partiya kam non. Boshqacha aytganda, $y$ ${d} ga ortsa, $x$ $\\frac{${b}}{${a}}\\cdot ${d}$ ga kamayadi.`,
    });
  }),
  tpl('t1h_fc', T1, 3, ['spr', 'mc'], (r) => {
    const m = int(r, 2, 6);
    const c = nz(r, -6, 8);
    const v = (m + 1) * c;
    let s = nz(r, -4, 6);
    if (s === c) s += 1;
    const ans = m * s + c;
    return num({
      prompt: `The function $f$ is defined by $f(x) = ${m}x + c$, where $c$ is a constant. If $f(c) = ${v}$, what is the value of $f(${s})$?`,
      ans,
      wrong: [c, m * s + v, m * s, v / m + m * s],
      verify: m * c + c === v && ans === m * s + c,
      expl: `$f(c) = ${m}c + c = ${m + 1}c = ${v}$, demak $c = ${c}$. U holda $f(x) = ${lin(m, c)}$ va $f(${s}) = ${m}\\cdot ${par(s)} ${sgn(c)} = ${ans}$.`,
    });
  }),
  tpl('t1h_abs', T1, 3, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 5);
    const b = nz(r, -12, 12);
    const c = int(r, 1, 12);
    const s1 = (b + c) / a;
    const s2 = (b - c) / a;
    const ans = (2 * b) / a;
    return num({
      prompt: `What is the sum of the solutions to the equation $|${lin(a, -b)}| = ${c}$?`,
      ans,
      wrong: [(2 * c) / a, b / a, s1, 2 * b],
      keepFrac: true,
      verify: eq(Math.abs(a * s1 - b), c) && eq(Math.abs(a * s2 - b), c) && eq(s1 + s2, ans),
      expl: `Modul ta'rifiga ko'ra $${lin(a, -b)} = ${c}$ yoki $${lin(a, -b)} = ${-c}$. Bundan $x = ${tex(s1)}$ yoki $x = ${tex(s2)}$. Yechimlar yig'indisi $${tex(ans)}$.`,
    });
  }),
  tpl('t1h_fracEq', T1, 3, ['spr', 'mc'], (r) => {
    const b = int(r, 2, 7);
    let d = int(r, 2, 7);
    if (d === b) d += 1;
    const a = nz(r, -8, 8);
    const c = nz(r, -8, 8);
    const ans = -(b * c + d * a) / (d - b);
    return num({
      prompt: `What value of $x$ satisfies the equation $\\frac{${lin(1, a)}}{${b}} = \\frac{${lin(1, -c)}}{${d}}$?`,
      ans,
      wrong: [-ans, (b * c - d * a) / (d - b), -(b * c + d * a) / (d + b), (b * c + d * a) / (b + d)],
      keepFrac: true,
      verify: eq((ans + a) / b, (ans - c) / d),
      expl: `Proporsiya xossasidan: $${d}(${lin(1, a)}) = ${b}(${lin(1, -c)})$. Qavslarni ochamiz: $${lin(d, d * a)} = ${lin(b, -b * c)}$, ya'ni $${poly([d - b, 0])} = ${-b * c - d * a}$. Demak $x = ${tex(ans)}$.`,
    });
  }),
  tpl('t1h_perpInt', T1, 3, ['spr', 'mc'], (r) => {
    const a = pick(r, [2, 3, 4, -2, -3]);
    let b = nz(r, -6, 6);
    if (Math.abs(b) === Math.abs(a)) b = b > 0 ? b + 1 : b - 1;
    const c = nz(r, -12, 12);
    const p = a * nz(r, -3, 3);
    const q = nz(r, -8, 8);
    const ans = q - (b / a) * p;
    return num({
      prompt: `In the $xy$-plane, line $k$ has the equation $${xy(a, b, c)}$. Line $j$ is perpendicular to line $k$ and passes through the point $(${p}, ${q})$. If line $j$ intersects the $y$-axis at $(0, d)$, what is the value of $d$?`,
      ans,
      wrong: [q + (b / a) * p, q + (a / b) * p, q - (a / b) * p, q],
      keepFrac: true,
      verify: eq((-a / b) * (b / a), -1) && eq((b / a) * p + ans, q),
      expl: `$k$ ning qiyaligi $${tex(-a / b)}$, shuning uchun unga perpendikulyar $j$ ning qiyaligi $${tex(b / a)}$ (ko'paytmasi $-1$). $${q} = ${tex(b / a)}\\cdot ${par(p)} + d$ tenglamadan $d = ${tex(ans)}$.`,
    });
  }),
  tpl('t1h_tableK', T1, 3, ['spr', 'mc'], (r) => {
    const m = nz(r, -5, 6);
    const b = nz(r, -9, 9);
    const k = int(r, 6, 13);
    const v = m * k + b;
    return num({
      prompt: `The table shows some values of $x$ and their corresponding values of $f(x)$ for the linear function $f$.\n\n| $x$ | $f(x)$ |\n|---|---|\n| 1 | ${m + b} |\n| 3 | ${3 * m + b} |\n| $k$ | ${v} |\n\nWhat is the value of $k$?`,
      ans: k,
      wrong: [(v - (m + b)) / m, v / m, (v - b) / (2 * m), k + 1],
      verify: m * k + b === v,
      expl: `$x$ 2 ga ortganda $f(x)$ $${2 * m}$ ga o'zgaradi, demak qiyalik $${m}$. $f(1) = ${m + b}$ dan $b = ${b}$, ya'ni $f(x) = ${lin(m, b)}$. $${lin(m, b, 'k')} = ${v}$ tenglamadan $k = ${k}$.`,
    });
  }),
  tpl('t1h_commission', T1, 3, ['spr', 'mc'], (r) => {
    const B = pick(r, [300, 350, 400, 450]);
    const p = pick(r, [4, 5, 8, 10]);
    const T = pick(r, [1000, 2000, 2500]);
    const X = 500 * int(r, 1, 8);
    const E = B + (p * X) / 100;
    const S = T + X;
    return num({
      prompt: `A salesperson earns a weekly base pay of ${usd(B)} plus a commission of ${p}% on the amount of her weekly sales that is greater than ${usd(T)}. In one week she earned ${usd(E)} in total. What was the total amount of her sales, in dollars, that week?`,
      ans: S,
      wrong: [X, (E * 100) / p, T + (E * 100) / p, S + T],
      step: 500,
      verify: eq(B + (p / 100) * (S - T), E),
      expl: `Komissiya $${E} - ${B} = ${E - B}$ dollar. U ${usd(T)} dan oshgan qismning $${p}\\%$ i: $${dec(p / 100)}y = ${E - B}$, demak $y = ${X}$. Jami savdo $${T} + ${X} = ${S}$ dollar.`,
    });
  }),
];

// ───────────────────────────── T2 · oson ─────────────────────────────

const t2e: Tpl[] = [
  tpl('t2e_sysAdd', T2, 1, ['mc', 'spr'], (r) => {
    const x = nz(r, -6, 12);
    let y = nz(r, -6, 12);
    if (y === x) y += 1;
    const askX = r() < 0.5;
    return num({
      prompt: `${sys(`x + y = ${x + y}`, `x - y = ${x - y}`)}\nIf $(x, y)$ is the solution to the system of equations above, what is the value of $${askX ? 'x' : 'y'}$?`,
      ans: askX ? x : y,
      wrong: askX ? [y, x + y, x - y, -x] : [x, x + y, y - x, -y],
      verify: x + y === x + y && (x + y + (x - y)) / 2 === x,
      expl: `Tenglamalarni qo'shamiz: $2x = ${2 * x}$, demak $x = ${x}$. Birinchi tenglamadan $y = ${x + y} - ${par(x)} = ${y}$.`,
    });
  }),
  tpl('t2e_subst', T2, 1, ['mc', 'spr'], (r) => {
    const x = nz(r, -5, 9);
    const k = pick(r, [2, 3, 4, -2, -3]);
    let a = int(r, 1, 4);
    if (a + k === 0) a += 1;
    const c = (a + k) * x;
    const y = k * x;
    return num({
      prompt: `${sys(`y = ${poly([k, 0])}`, `${poly([a, 0])} + y = ${c}`)}\nThe solution to the system of equations above is $(x, y)$. What is the value of $y$?`,
      ans: y,
      wrong: [x, -y, c - x, y + k],
      verify: a * x + y === c && y === k * x && a + k !== 0,
      expl: `Birinchi tenglamadagi $y$ ni ikkinchisiga qo'yamiz: $${poly([a, 0])} ${sx(k)} = ${poly([a + k, 0])} = ${c}$, demak $x = ${x}$. U holda $y = ${k}\\cdot ${par(x)} = ${y}$.`,
    });
  }),
  tpl('t2e_ineqInt', T2, 1, ['spr'], (r) => {
    const a = int(r, 2, 7);
    const b = nz(r, -15, 15);
    const c = int(r, 10, 60);
    const B = (c - b) / a;
    const greater = r() < 0.5;
    const ans = greater ? Math.floor(B) + 1 : Math.ceil(B) - 1;
    const op = greater ? '>' : '<';
    return num({
      prompt: `What is the ${greater ? 'least' : 'greatest'} integer value of $x$ that satisfies the inequality $${lin(a, b)} ${op} ${c}$?`,
      ans,
      wrong: [],
      verify: (greater ? a * ans + b > c && !(a * (ans - 1) + b > c) : a * ans + b < c && !(a * (ans + 1) + b < c)),
      expl: `$${a}x ${op} ${c - b}$, ya'ni $x ${op} ${tex(B)}$. Bu shartni qanoatlantiruvchi eng ${greater ? 'kichik' : 'katta'} butun son — $${ans}$.${Number.isInteger(B) ? ` Tengsizlik qat'iy bo'lgani uchun $${B}$ ning o'zi kirmaydi.` : ''}`,
    });
  }),
  tpl('t2e_budget', T2, 1, ['spr', 'mc'], (r) => {
    const p = int(r, 3, 9);
    const F = int(r, 12, 40);
    let B = 10 * int(r, 6, 15);
    if ((B - F) % p === 0) B += 1 + int(r, 0, p - 2);
    const ans = Math.floor((B - F) / p);
    const who = pick(r, NAMES);
    return num({
      prompt: `${who} has ${usd(B)} to spend at a stationery store. ${who} buys a backpack for ${usd(F)} and some notebooks that cost ${usd(p)} each. Sales tax is included in the prices. What is the greatest number of notebooks ${who} can buy?`,
      ans,
      wrong: [ans + 1, Math.floor(B / p), Math.floor((B + F) / p), ans - 2],
      verify: F + p * ans <= B && F + p * (ans + 1) > B,
      expl: `$${F} + ${p}n \\le ${B}$ tengsizligidan $${p}n \\le ${B - F}$ va $n \\le ${tex((B - F) / p)}$. Daftarlar soni butun bo'lgani uchun eng kattasi $${ans}$ (yuqoriga yaxlitlash xato — pul yetmaydi).`,
    });
  }),
  tpl('t2e_point', T2, 1, ['mc'], (r) => {
    const m = nz(r, -3, 3);
    const b = nz(r, -5, 5);
    const ops = [
      { t: '>', f: (y: number, v: number) => y > v },
      { t: '<', f: (y: number, v: number) => y < v },
      { t: '\\ge', f: (y: number, v: number) => y >= v },
      { t: '\\le', f: (y: number, v: number) => y <= v },
    ];
    const op = pick(r, ops);
    const up = op.t === '>' || op.t === '\\ge';
    const strict = op.t === '>' || op.t === '<';
    const line = (x: number) => m * x + b;
    const xs = [int(r, -4, -1), int(r, 0, 2), int(r, 3, 5), int(r, 6, 7)];
    const d = int(r, 1, 3);
    const pts: [number, number][] = [];
    // to'g'ri: chiziqdan kerakli tomonda (yoki qat'iy bo'lmasa — chiziq ustida)
    const good: [number, number] = strict ? [xs[0], line(xs[0]) + (up ? d : -d)] : [xs[0], line(xs[0])];
    pts.push(good);
    pts.push([xs[1], line(xs[1]) + (up ? -d : d)]);
    pts.push(strict ? [xs[2], line(xs[2])] : [xs[2], line(xs[2]) + (up ? -1 : 1)]);
    pts.push([xs[3], line(xs[3]) + (up ? -d - 2 : d + 2)]);
    const sat = ([x, y]: [number, number]) => op.f(y, line(x));
    const show = ([x, y]: [number, number]) => `$(${x}, ${y})$`;
    return txt({
      prompt: `Which point $(x, y)$ is a solution to the inequality $y ${op.t} ${lin(m, b)}$?`,
      correct: show(good),
      wrong: pts.slice(1).map(show),
      verify: sat(good),
      wrongOk: pts.slice(1).map((p) => !sat(p)),
      expl: `Nuqtani tengsizlikka qo'yib tekshiramiz. $(${good[0]}, ${good[1]})$ uchun: $${good[1]} ${op.t} ${m}\\cdot ${par(good[0])} ${sgn(b)} = ${line(good[0])}$ — to'g'ri. Qolgan nuqtalarda tengsizlik bajarilmaydi${strict ? ` (chiziq ustidagi nuqta qat'iy tengsizlikni qanoatlantirmaydi)` : ''}.`,
    });
  }),
  tpl('t2e_tickets', T2, 1, ['spr', 'mc'], (r) => {
    const A = int(r, 8, 15);
    const C = int(r, 3, 7);
    const x = int(r, 12, 60);
    const y = int(r, 12, 60);
    const n = x + y;
    const R = A * x + C * y;
    return num({
      prompt: `A museum sold ${n} tickets on Saturday. Adult tickets cost ${usd(A)} each and child tickets cost ${usd(C)} each. The total revenue from these tickets was ${usd(R)}. How many adult tickets did the museum sell on Saturday?`,
      ans: x,
      wrong: [y, Math.round(R / (A + C)), Math.floor(R / A), x + 5],
      verify: x + y === n && A * x + C * y === R,
      expl: `Kattalar chiptalari sonini $a$, bolalarnikini $b$ deb olamiz: $a + b = ${n}$ va $${A}a + ${C}b = ${R}$. $b = ${n} - a$ ni qo'yamiz: $${A}a + ${C}(${n} - a) = ${R}$, ya'ni $${A - C}a = ${R - C * n}$. Demak $a = ${x}$.`,
    });
  }),
  tpl('t2e_translate', T2, 1, ['mc'], (r) => {
    const c = pick(r, [
      () => {
        const W = 100 * int(r, 10, 16);
        const p = int(r, 150, 210);
        const w = 5 * int(r, 6, 12);
        return {
          p: `An elevator can safely carry at most ${big(W)} pounds. A worker who weighs ${p} pounds is loading the elevator with boxes that each weigh ${w} pounds. Which inequality represents the possible numbers of boxes, $b$, the worker can load so that the worker and the boxes together do not exceed the elevator's limit?`,
          c: `$${p} + ${w}b \\le ${W}$`,
          w: [`$${p} + ${w}b \\ge ${W}$`, `$${w} + ${p}b \\le ${W}$`, `$${p}b + ${w} \\ge ${W}$`],
          t: (b: number) => p + w * b <= W,
          f: [(b: number) => p + w * b >= W, (b: number) => w + p * b <= W, (b: number) => p * b + w >= W],
          e: `Ishchi va qutilarning umumiy og'irligi $${p} + ${w}b$. «Ko'pi bilan» (at most) $\\le$ belgisini bildiradi, shuning uchun $${p} + ${w}b \\le ${W}$.`,
        };
      },
      () => {
        const G = 100 * int(r, 8, 20);
        const R0 = 10 * int(r, 15, 45);
        const p = int(r, 4, 12);
        return {
          p: `A school club has already raised ${usd(R0)} for a trip and plans to raise the rest by selling T-shirts for ${usd(p)} each. The club needs to raise at least ${usd(G)} in total. Which inequality represents the numbers of T-shirts, $t$, the club must sell to reach its goal?`,
          c: `$${R0} + ${p}t \\ge ${G}$`,
          w: [`$${R0} + ${p}t \\le ${G}$`, `$${p} + ${R0}t \\ge ${G}$`, `$${p}t \\ge ${G} + ${R0}$`],
          t: (t: number) => R0 + p * t >= G,
          f: [(t: number) => R0 + p * t <= G, (t: number) => p + R0 * t >= G, (t: number) => p * t >= G + R0],
          e: `Jami yig'ilgan pul — $${R0} + ${p}t$. «Kamida» (at least) $\\ge$ belgisini bildiradi: $${R0} + ${p}t \\ge ${G}$. Allaqachon yig'ilgan ${usd(R0)} ni maqsadga qo'shish emas, yig'indiga qo'shish kerak.`,
        };
      },
      () => {
        const M = 5 * int(r, 8, 20);
        const F = int(r, 5, 9);
        const k = pick(r, [2, 3, 4]);
        return {
          p: `A phone plan charges ${usd(F)} per month plus ${usd(k)} for each gigabyte of data used. ${pick(r, NAMES)} wants the monthly bill to be no more than ${usd(M)}. Which inequality represents the numbers of gigabytes, $g$, that can be used in a month?`,
          c: `$${F} + ${k}g \\le ${M}$`,
          w: [`$${F} + ${k}g < ${M} - ${F}$`, `$${k} + ${F}g \\le ${M}$`, `$${F} + ${k}g \\ge ${M}$`],
          t: (g: number) => F + k * g <= M,
          f: [(g: number) => F + k * g < M - F, (g: number) => k + F * g <= M, (g: number) => F + k * g >= M],
          e: `Oylik to'lov $${F} + ${k}g$ dollar. «Ko'pi bilan» (no more than) $\\le$ ni bildiradi, demak $${F} + ${k}g \\le ${M}$.`,
        };
      },
    ])();
    const xs = Array.from({ length: 1201 }, (_, i) => i);
    const same = (f: (x: number) => boolean) => xs.every((x) => f(x) === c.t(x));
    return txt({ prompt: c.p, correct: c.c, wrong: c.w, verify: same(c.t), wrongOk: c.f.map((f) => !same(f)), expl: c.e });
  }),
  tpl('t2e_sysCheck', T2, 1, ['mc'], (r) => {
    const x = nz(r, -5, 6);
    let y = nz(r, -5, 6);
    if (Math.abs(y) === Math.abs(x)) y = y > 0 ? y + 1 : y - 1;
    const a1 = int(r, 1, 4);
    const b1 = nz(r, -3, 3);
    const a2 = nz(r, -3, 3);
    let b2 = int(r, 1, 4);
    if (a1 * b2 - a2 * b1 === 0) b2 += 1;
    const c1 = a1 * x + b1 * y;
    const c2 = a2 * x + b2 * y;
    const ok = ([u, v]: [number, number]) => a1 * u + b1 * v === c1 && a2 * u + b2 * v === c2;
    const ws: [number, number][] = [];
    for (const w of [[y, x], [x + b1, y - a1], [-x, -y], [x, -y], [-x, y], [y, -x]] as [number, number][]) if (!ok(w) && !ws.some((u) => u[0] === w[0] && u[1] === w[1]) && ws.length < 3) ws.push(w);
    const show = ([u, v]: [number, number]) => `$(${u}, ${v})$`;
    return txt({
      prompt: `${sys(xy(a1, b1, c1), xy(a2, b2, c2))}\nWhich ordered pair $(x, y)$ is the solution to the system of equations above?`,
      correct: show([x, y]),
      wrong: ws.map(show),
      verify: ok([x, y]),
      wrongOk: ws.map((p) => !ok(p)),
      expl: `Juftlik ikkala tenglamani ham qanoatlantirishi kerak. $x = ${x}$, $y = ${y}$ bo'lsa: $${a1}\\cdot ${par(x)} + ${par(b1)}\\cdot ${par(y)} = ${c1}$ va $${a2}\\cdot ${par(x)} + ${par(b2)}\\cdot ${par(y)} = ${c2}$. $(${x + b1}, ${y - a1})$ faqat birinchi tenglamani qanoatlantiradi.`,
    });
  }),
  tpl('t2e_sum', T2, 1, ['spr', 'mc'], (r) => {
    const a = int(r, 1, 5);
    let b = int(r, 1, 5);
    if (b === a) b += 1;
    const x = nz(r, -4, 9);
    const y = nz(r, -4, 9);
    const p = a * x + b * y;
    const q = b * x + a * y;
    return num({
      prompt: `${sys(xy(a, b, p), xy(b, a, q))}\nIf $(x, y)$ is the solution to the system of equations above, what is the value of $x + y$?`,
      ans: x + y,
      wrong: [p + q, x - y, (p + q) / 2, x],
      verify: (p + q) / (a + b) === x + y,
      expl: `Tenglamalarni qo'shamiz: $${a + b}x + ${a + b}y = ${p + q}$. Ikkala tomonni $${a + b}$ ga bo'lsak, $x + y = ${x + y}$. Har bir o'zgaruvchini alohida topish shart emas.`,
    });
  }),
  tpl('t2e_flip', T2, 1, ['mc'], (r) => {
    const a = int(r, 2, 6);
    const B = nz(r, -8, 8);
    const b = nz(r, -10, 10);
    const c = -a * B + b;
    const ge = r() < 0.5;
    const op = ge ? '\\ge' : '\\le';
    const flip = ge ? '\\le' : '\\ge';
    const P = (o: string, k: number) => (x: number) => (o === '\\le' ? x <= k : x >= k);
    const truth = (x: number) => (ge ? -a * x + b >= c : -a * x + b <= c);
    const xs = Array.from({ length: 41 }, (_, i) => i - 20);
    const same = (f: (x: number) => boolean) => xs.every((x) => f(x) === truth(x));
    const ws = [[op, B], [flip, -B], [op, -B]] as const;
    return txt({
      prompt: `Which inequality is equivalent to $${lin(-a, b)} ${op} ${c}$?`,
      correct: `$x ${flip} ${B}$`,
      wrong: ws.map(([o, k]) => `$x ${o} ${k}$`),
      verify: same(P(flip, B)),
      wrongOk: ws.map(([o, k]) => !same(P(o, k))),
      expl: `${b > 0 ? `Ikkala tomondan $${b}$ ni ayiramiz` : `Ikkala tomonga $${-b}$ ni qo'shamiz`}: $${-a}x ${op} ${c - b}$. Manfiy songa ($${-a}$ ga) bo'lganda tengsizlik belgisi teskariga o'zgaradi: $x ${flip} ${B}$.`,
    });
  }),
];

// ───────────────────────────── T2 · o'rta ─────────────────────────────

const t2m: Tpl[] = [
  tpl('t2m_elim', T2, 2, ['spr', 'mc'], (r) => {
    const x = nz(r, -6, 8);
    const y = nz(r, -6, 8);
    const a1 = int(r, 2, 5);
    const b1 = nz(r, -4, 4);
    const a2 = nz(r, -5, 5);
    let b2 = nz(r, -5, 5);
    while (a1 * b2 - a2 * b1 === 0 || b2 === 0) b2 += 1;
    const c1 = a1 * x + b1 * y;
    const c2 = a2 * x + b2 * y;
    const det = a1 * b2 - a2 * b1;
    const askY = r() < 0.5;
    return num({
      prompt: `${sys(xy(a1, b1, c1), xy(a2, b2, c2))}\nIf $(x, y)$ is the solution to the system of equations above, what is the value of $${askY ? 'y' : 'x'}$?`,
      ans: askY ? y : x,
      wrong: askY ? [x, -y, x + y, y + 2] : [y, -x, x + y, x - 2],
      verify: a1 * x + b1 * y === c1 && a2 * x + b2 * y === c2 && det !== 0,
      expl: `$y$ ni yo'qotish uchun birinchi tenglamani $${b2}$ ga, ikkinchisini $${b1}$ ga ko'paytirib, ayiramiz: $${det}x = ${c1 * b2 - c2 * b1}$, demak $x = ${x}$. Birinchi tenglamaga qo'yib $y = ${y}$ ni topamiz${askY ? '' : ' (tekshiruv uchun)'}.`,
    });
  }),
  tpl('t2m_items', T2, 2, ['spr', 'mc'], (r) => {
    const p = pick(r, [1.5, 2, 2.5, 3, 3.5, 4, 1.25, 2.75]);
    let n = pick(r, [3, 4.5, 5, 6, 2.5, 3.5]);
    if (n === p) n += 1;
    const a1 = int(r, 3, 6);
    const b1 = int(r, 1, 3);
    const a2 = int(r, 1, 3);
    let b2 = int(r, 2, 5);
    if (a1 * b2 === a2 * b1) b2 += 1;
    const c1 = a1 * p + b1 * n;
    const c2 = a2 * p + b2 * n;
    const askN = r() < 0.5;
    const who = pick(r, NAMES);
    const who2 = pick(r, NAMES.filter((s) => s !== who));
    return num({
      prompt: `At a school store, ${who} paid ${usd(c1)} for ${a1} pens and ${b1} notebook${b1 > 1 ? 's' : ''}. ${who2} paid ${usd(c2)} for ${a2} pen${a2 > 1 ? 's' : ''} and ${b2} notebooks. Each pen has the same price and each notebook has the same price. What is the price, in dollars, of one ${askN ? 'notebook' : 'pen'}?`,
      ans: askN ? n : p,
      wrong: askN ? [p, n + 0.5, c1 / (a1 + b1), n - 0.5] : [n, p + 0.5, c2 / (a2 + b2), p - 0.5],
      keepFrac: true,
      step: 0.25,
      fmt: (v) => dec(v),
      verify: eq(a1 * p + b1 * n, c1) && eq(a2 * p + b2 * n, c2),
      expl: `Ruchka narxini $p$, daftarnikini $n$ deb olamiz: $${a1}p + ${b1}n = ${dec(c1)}$ va $${a2}p + ${b2}n = ${dec(c2)}$. Sistemani yechsak, $p = ${dec(p)}$ va $n = ${dec(n)}$. Demak bitta ${askN ? 'daftar' : 'ruchka'} ${usd(askN ? n : p)} turadi.`,
    });
  }),
  tpl('t2m_plan', T2, 2, ['spr', 'mc'], (r) => {
    const F = pick(r, [2.5, 3, 3.5, 4]);
    const rate = pick(r, [1.25, 1.5, 1.75, 2.25, 2.5]);
    const M = pick(r, [25, 30, 35, 40, 45, 50]);
    const ans = Math.floor((M - F) / rate + 1e-9);
    const who = pick(r, NAMES);
    return num({
      prompt: `A taxi company charges ${usd(F)} to start a ride plus ${usd(rate)} for each mile driven. ${who} has at most ${usd(M)} to spend on a ride. What is the greatest whole number of miles ${who} can ride?`,
      ans,
      wrong: [ans + 1, Math.floor(M / rate), Math.floor((M + F) / rate), ans - 1],
      verify: F + rate * ans <= M && F + rate * (ans + 1) > M,
      expl: `$${dec(F)} + ${dec(rate)}m \\le ${M}$ dan $${dec(rate)}m \\le ${dec(M - F)}$ va $m \\le ${dec((M - F) / rate)}$. Butun sonlar ichida eng kattasi — $${ans}$; yuqoriga yaxlitlash pul yetmasligiga olib keladi.`,
    });
  }),
  tpl('t2m_compound', T2, 2, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 5);
    const b = nz(r, -7, 7);
    const p = int(r, -15, 0);
    const q = p + int(r, 8, 25);
    const L = (p - b) / a;
    const U = (q - b) / a;
    const ans = brute(-200, 200, (x) => p < a * x + b && a * x + b <= q);
    const first = Math.floor(L) + 1;
    const last = Math.floor(U);
    return num({
      prompt: `How many integers $x$ satisfy the inequality $${p} < ${lin(a, b)} \\le ${q}$?`,
      ans,
      wrong: [ans + 1, ans - 1, q - p, Math.round(U - L)],
      verify: ans === last - first + 1,
      expl: `Uchala qismdan $${b}$ ni ayirib, $${a}$ ga bo'lamiz: $${tex(L)} < x \\le ${tex(U)}$. Bu oraliqdagi butun sonlar $${first}$ dan $${last}$ gacha — jami $${ans}$ ta.`,
    });
  }),
  tpl('t2m_region', T2, 2, ['mc'], (r) => {
    const m1 = nz(r, -3, -1);
    const c1 = int(r, 3, 9);
    const m2 = int(r, 1, 3);
    const c2 = nz(r, -6, -1);
    const in1 = (x: number, y: number) => y <= m1 * x + c1;
    const in2 = (x: number, y: number) => y > m2 * x + c2;
    const cand: [number, number][] = [];
    for (let x = -6; x <= 8; x++) for (let y = -10; y <= 14; y++) cand.push([x, y]);
    const sh = (xs: [number, number][]) => xs[Math.floor(r() * xs.length)];
    const both = sh(cand.filter(([x, y]) => in1(x, y) && in2(x, y) && y !== m1 * x + c1));
    const only1 = sh(cand.filter(([x, y]) => in1(x, y) && !in2(x, y)));
    const only2 = sh(cand.filter(([x, y]) => !in1(x, y) && in2(x, y)));
    const none = sh(cand.filter(([x, y]) => !in1(x, y) && !in2(x, y)) .concat(cand.filter(([x, y]) => in1(x, y) && y === m2 * x + c2)));
    const ok = ([x, y]: [number, number]) => in1(x, y) && in2(x, y);
    const show = ([x, y]: [number, number]) => `$(${x}, ${y})$`;
    const ws = [only1, only2, none];
    return txt({
      prompt: `${sys(`y \\le ${lin(m1, c1)}`, `y > ${lin(m2, c2)}`)}\nWhich point $(x, y)$ is a solution to the system of inequalities above?`,
      correct: show(both),
      wrong: ws.map(show),
      verify: ok(both),
      wrongOk: ws.map((p) => !ok(p)),
      expl: `Nuqta ikkala tengsizlikni ham qanoatlantirishi kerak. $(${both[0]}, ${both[1]})$ uchun: $${both[1]} \\le ${m1 * both[0] + c1}$ va $${both[1]} > ${m2 * both[0] + c2}$ — ikkalasi to'g'ri. $(${only1[0]}, ${only1[1]})$ faqat birinchisini, $(${only2[0]}, ${only2[1]})$ esa faqat ikkinchisini qanoatlantiradi.`,
    });
  }),
  tpl('t2m_combo', T2, 2, ['spr', 'mc'], (r) => {
    const x = nz(r, -5, 8);
    const y = nz(r, -5, 8);
    const a2 = int(r, 1, 4);
    const b2 = int(r, 1, 4);
    const da = int(r, 1, 4);
    let db = int(r, 1, 4);
    if (da === a2 && db === b2) db += 1;
    const a1 = a2 + da;
    const b1 = b2 + db;
    const c1 = a1 * x + b1 * y;
    const c2 = a2 * x + b2 * y;
    const ans = da * x + db * y;
    return num({
      prompt: `${sys(xy(a1, b1, c1), xy(a2, b2, c2))}\nIf $(x, y)$ satisfies the system of equations above, what is the value of $${poly([da, 0])} ${sx(db, 'y')}$?`,
      ans,
      wrong: [c1 + c2, x + y, c1, ans + da],
      verify: ans === c1 - c2,
      expl: `Birinchi tenglamadan ikkinchisini ayiramiz: $(${a1} - ${a2})x + (${b1} - ${b2})y = ${c1} - ${par(c2)}$, ya'ni $${xy(da, db, ans)}$. $x$ va $y$ ni alohida topish shart emas.`,
    });
  }),
  tpl('t2m_mix', T2, 2, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const [p1, p2, pt] = pick(r, [[20, 50, 30], [10, 40, 25], [15, 45, 35], [20, 60, 30], [10, 30, 15]] as const);
      const T = ((p2 - p1) / gcdN(p2 - p1, p2 - pt)) * int(r, 2, 8);
      const x = (T * (p2 - pt)) / (p2 - p1);
      return num({
        prompt: `A chemist mixes a ${p1}% saline solution with a ${p2}% saline solution to make ${T} liters of a ${pt}% saline solution. How many liters of the ${p1}% solution does the chemist use?`,
        ans: x,
        wrong: [T - x, T / 2, (T * pt) / p2, x + 5],
        keepFrac: true,
        step: 5,
        verify: eq(p1 * x + p2 * (T - x), pt * T),
        expl: `${p1}% li eritmadan $x$ litr olinsa, ${p2}% lisidan $${T} - x$ litr olinadi. Tuz miqdori bo'yicha: $${dec(p1 / 100)}x + ${dec(p2 / 100)}(${T} - x) = ${dec(pt / 100)}\\cdot ${T}$. Yechsak, $x = ${tex(x)}$ litr.`,
      });
    }
    const [c1, c2, ct] = pick(r, [[4, 10, 6], [6, 12, 8], [5, 11, 7], [3, 9, 5], [8, 14, 10]] as const);
    const T = 6 * int(r, 1, 4);
    const x = (T * (c2 - ct)) / (c2 - c1);
    return num({
      prompt: `A store mixes peanuts that cost ${usd(c1)} per kilogram with cashews that cost ${usd(c2)} per kilogram to make ${T} kilograms of a mix that costs ${usd(ct)} per kilogram. How many kilograms of peanuts are in the mix?`,
      ans: x,
      wrong: [T - x, T / 2, (T * ct) / c2, x + 2],
      keepFrac: true,
      verify: eq(c1 * x + c2 * (T - x), ct * T),
      expl: `Yeryong'oq $x$ kg bo'lsa, keshyu $${T} - x$ kg. Narx bo'yicha tenglama: $${c1}x + ${c2}(${T} - x) = ${ct}\\cdot ${T} = ${ct * T}$. Bundan $${c2 - c1}x = ${(c2 - ct) * T}$ va $x = ${tex(x)}$.`,
    });
  }),
  tpl('t2m_ceil', T2, 2, ['spr', 'mc'], (r) => {
    const bus = pick(r, [40, 44, 48, 52]);
    const van = pick(r, [10, 12, 14]);
    const v = int(r, 2, 4);
    let N = int(r, 180, 400);
    if ((N - v * van) % bus === 0) N += 3;
    const ans = Math.ceil((N - v * van) / bus);
    return num({
      prompt: `A school is taking ${N} students on a field trip. Each bus can hold at most ${bus} students, and each van can hold at most ${van} students. If the school uses ${v} vans, what is the minimum number of buses needed to transport all of the students?`,
      ans,
      wrong: [ans - 1, Math.ceil(N / bus), Math.ceil((N + v * van) / bus), Math.floor(N / bus), ans + v, ans + 1],
      verify: v * van + ans * bus >= N && v * van + (ans - 1) * bus < N,
      expl: `Furgonlar $${v}\\cdot ${van} = ${v * van}$ o'quvchini oladi, qolgan $${N - v * van}$ o'quvchi uchun $${bus}b \\ge ${N - v * van}$ bo'lishi kerak. $b \\ge ${dec((N - v * van) / bus)}$, demak eng kami $${ans}$ ta avtobus (pastga yaxlitlansa, kimdir qoladi).`,
    });
  }),
  tpl('t2m_intersect', T2, 2, ['mc', 'spr'], (r) => {
    const x0 = nz(r, -5, 6);
    const y0 = nz(r, -8, 10);
    const m1 = nz(r, -4, 5);
    let m2 = nz(r, -4, 5);
    if (m2 === m1) m2 = -m1 || 2;
    const b1 = y0 - m1 * x0;
    const b2 = y0 - m2 * x0;
    return num({
      prompt: `In the $xy$-plane, the graphs of $y = ${lin(m1, b1)}$ and $y = ${lin(m2, b2)}$ intersect at the point $(a, b)$. What is the value of $a + b$?`,
      ans: x0 + y0,
      wrong: [x0 - y0, x0, y0, b1 + b2],
      verify: m1 * x0 + b1 === y0 && m2 * x0 + b2 === y0 && m1 !== m2,
      expl: `Kesishish nuqtasida $y$ lar teng: $${lin(m1, b1)} = ${lin(m2, b2)}$. Bundan $${poly([m1 - m2, 0])} = ${b2 - b1}$, ya'ni $a = ${x0}$, $b = ${m1}\\cdot ${par(x0)} ${sgn(b1)} = ${y0}$. Demak $a + b = ${x0 + y0}$.`,
    });
  }),
  tpl('t2m_noSol', T2, 2, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 5);
    const b = nz(r, -6, 6);
    const p = nz(r, -10, 10);
    const k = pick(r, [2, 3, -2, 4]);
    let q = nz(r, -15, 15);
    if (q === k * p) q += 1;
    const c = k * b;
    return num({
      prompt: `${sys(xy(a, b, p), `${poly([k * a, 0])} + cy = ${q}`)}\nIn the system of equations above, $c$ is a constant. For what value of $c$ does the system have no solution?`,
      ans: c,
      wrong: [b, -c, k + b, c + k],
      verify: k * a * b - a * c === 0 && q !== k * p,
      expl: `Yechim bo'lmasligi uchun chiziqlar parallel bo'lishi kerak: $x$ va $y$ koeffitsientlari proporsional, ozod hadlar esa proporsional emas. $\\frac{${k * a}}{${a}} = ${k}$, demak $c = ${k}\\cdot ${par(b)} = ${c}$. Bunda $${q} \\neq ${k}\\cdot ${par(p)}$, shuning uchun chiziqlar ustma-ust tushmaydi.`,
    });
  }),
];

// ───────────────────────────── T2 · qiyin ─────────────────────────────

const t2h: Tpl[] = [
  tpl('t2h_noSolFrac', T2, 3, ['spr', 'mc'], (r) => {
    const [p1, q1, p2, q2] = pick(r, [[1, 2, -3, 4], [2, 3, 1, 2], [3, 4, -1, 6], [1, 3, 2, 5], [3, 2, -2, 3]] as const);
    const L = (q1 * q2) / gcdN(q1, q2);
    const k = L * pick(r, [1, 2, -1]);
    const a = (k * p1) / q1;
    const B = (k * p2) / q2;
    const rr = nz(r, -6, 6);
    let s = nz(r, -20, 20);
    if (s === k * rr) s += 1;
    return num({
      prompt: `${sys(`${poly([p1 / q1, 0])} ${p2 < 0 ? '-' : '+'} ${tex(Math.abs(p2 / q2))}y = ${rr}`, `ax ${sx(B, 'y')} = ${s}`)}\nIn the system of equations above, $a$ is a constant. If the system has no solution, what is the value of $a$?`,
      ans: a,
      wrong: [-a, k, B, (p1 / q1) * B],
      keepFrac: true,
      verify: eq(a * (p2 / q2) - B * (p1 / q1), 0) && !eq(s, k * rr),
      expl: `Yechim yo'q bo'lishi uchun chiziqlar parallel bo'lishi kerak: $\\frac{a}{${tex(p1 / q1)}} = \\frac{${B}}{${tex(p2 / q2)}} = ${k}$. Demak $a = ${k}\\cdot ${tex(p1 / q1)} = ${tex(a)}$. Ozod hadlar nisbati $\\frac{${s}}{${rr}} \\neq ${k}$, shuning uchun chiziqlar ustma-ust tushmaydi.`,
    });
  }),
  tpl('t2h_infinite', T2, 3, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 5);
    let b = nz(r, -4, 6);
    if (a + b === 0) b += 1;
    const c = nz(r, -9, 9);
    const k = pick(r, [2, 3, 4, -2, -3]);
    return num({
      prompt: `${sys(xy(a, b, c), `px + qy = ${k * c}`)}\nIn the system of equations above, $p$ and $q$ are constants. If the system has infinitely many solutions, what is the value of $p + q$?`,
      ans: k * (a + b),
      wrong: [a + b, k * a, k + a + b, -k * (a + b)],
      verify: [1, 2].every((x) => eq(k * a * x + k * b * ((c - a * x) / b), k * c)),
      expl: `Cheksiz ko'p yechim bo'lishi uchun ikkinchi tenglama birinchisining songa ko'paytmasi bo'lishi kerak. Ozod hadlar: $\\frac{${k * c}}{${c}} = ${k}$, demak $p = ${k}\\cdot ${a} = ${k * a}$ va $q = ${k}\\cdot ${par(b)} = ${k * b}$. $p + q = ${k * (a + b)}$.`,
    });
  }),
  tpl('t2h_maxY', T2, 3, ['spr', 'mc'], (r) => {
    const x0 = int(r, -3, 6);
    const y0 = nz(r, -4, 12);
    const m1 = pick(r, [-1, -2, -3]);
    const m2 = pick(r, [1, 2, 3]);
    const b1 = y0 - m1 * x0;
    const b2 = y0 - m2 * x0;
    let best = -Infinity;
    for (let x = -50; x <= 50; x += 0.01) best = Math.max(best, Math.min(m1 * x + b1, m2 * x + b2));
    return num({
      prompt: `In the $xy$-plane, the point $(a, b)$ lies in the solution region of the system of inequalities $y \\le ${lin(m1, b1)}$ and $y \\le ${lin(m2, b2)}$. What is the greatest possible value of $b$?`,
      ans: y0,
      wrong: [b1, b2, x0, y0 + 1],
      verify: Math.abs(best - y0) < 0.05,
      expl: `Ikkala chiziqdan ham pastda yotish kerak: bir chiziq o'sadi, ikkinchisi kamayadi, shuning uchun eng baland nuqta ular kesishgan joyda. $${lin(m1, b1)} = ${lin(m2, b2)}$ dan $x = ${x0}$ va $y = ${y0}$. Demak $b$ ning eng katta qiymati $${y0}$.`,
    });
  }),
  tpl('t2h_coins', T2, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const [d1, d2, n1, n2] = pick(r, [[5, 25, 'nickels', 'quarters'], [10, 25, 'dimes', 'quarters'], [5, 10, 'nickels', 'dimes']] as const);
      const x = int(r, 6, 30);
      const y = int(r, 6, 30);
      const cents = d1 * x + d2 * y;
      return num({
        prompt: `A jar contains only ${n1} and ${n2}. There are ${x + y} coins in the jar, and their total value is ${usd(cents / 100)}. How many ${n2} are in the jar?`,
        ans: y,
        wrong: [x, Math.round(cents / d2), y + 4, Math.round(cents / (d1 + d2))],
        verify: d1 * x + d2 * y === cents && (cents - d1 * (x + y)) / (d2 - d1) === y,
        expl: `Tangalar sonini $a$ (${d1} sentlik) va $b$ (${d2} sentlik) deb olamiz: $a + b = ${x + y}$ va $${d1}a + ${d2}b = ${cents}$ (sentlarda). $a = ${x + y} - b$ ni qo'ysak, $${d2 - d1}b = ${cents - d1 * (x + y)}$, demak $b = ${y}$.`,
      });
    }
    const [p1, p2] = pick(r, [[2, 4], [2, 5], [3, 5], [1, 3]] as const);
    const y = int(r, 6, 20);
    const x = int(r, 10, 30);
    const tot = p1 * x + p2 * y;
    return num({
      prompt: `A test has ${x + y} questions. Each question is worth either ${p1} points or ${p2} points, and the test is worth a total of ${tot} points. How many ${p2}-point questions are on the test?`,
      ans: y,
      wrong: [x, Math.round(tot / p2), Math.round(tot / (p1 + p2)), y + 2],
      verify: (tot - p1 * (x + y)) / (p2 - p1) === y,
      expl: `$${p1}$ ballik savollar $a$, $${p2}$ ballik savollar $b$ ta bo'lsin: $a + b = ${x + y}$ va $${p1}a + ${p2}b = ${tot}$. Birinchi tenglamani $${p1}$ ga ko'paytirib ayirsak, $${p2 - p1}b = ${tot - p1 * (x + y)}$, demak $b = ${y}$.`,
    });
  }),
  tpl('t2h_absIneq', T2, 3, ['spr', 'mc'], (r) => {
    const a = int(r, 2, 4);
    const b = nz(r, -9, 9);
    const c = int(r, 4, 15);
    const strict = r() < 0.5;
    const ans = brute(-300, 300, (x) => (strict ? Math.abs(a * x - b) < c : Math.abs(a * x - b) <= c));
    const lo = (b - c) / a;
    const hi = (b + c) / a;
    return num({
      prompt: `How many integer values of $x$ satisfy the inequality $|${lin(a, -b)}| ${strict ? '<' : '\\le'} ${c}$?`,
      ans,
      wrong: [ans + 1, ans - 1, 2 * c + 1, Math.floor(c / a)],
      verify: ans === brute(-300, 300, (x) => (strict ? lo < x && x < hi : lo <= x && x <= hi)),
      expl: `Modulli tengsizlik qo'sh tengsizlikka aylanadi: $${-c} ${strict ? '<' : '\\le'} ${lin(a, -b)} ${strict ? '<' : '\\le'} ${c}$. Bundan $${tex(lo)} ${strict ? '<' : '\\le'} x ${strict ? '<' : '\\le'} ${tex(hi)}$. Bu oraliqda $${ans}$ ta butun son bor.`,
    });
  }),
  tpl('t2h_param2', T2, 3, ['spr', 'mc'], (r) => {
    const x0 = pick(r, [1, 2, 3, -1, -2]);
    const c1 = nz(r, -6, 6);
    const a = nz(r, -4, 5);
    const m = nz(r, -3, 4);
    const Y = a * x0 + c1;
    const b = Y - m * x0;
    return num({
      prompt: `In the $xy$-plane, the graphs of $y = ax ${sgn(c1)}$ and $y = ${poly([m, 0])} + b$, where $a$ and $b$ are constants, intersect at the point $(${x0}, ${Y})$. What is the value of $a + b$?`,
      ans: a + b,
      wrong: [a - b, a * b, a, b],
      verify: a * x0 + c1 === Y && m * x0 + b === Y,
      expl: `Nuqta ikkala grafikda ham yotadi. Birinchisidan: $${Y} = ${x0}a ${sgn(c1)}$, demak $a = ${a}$. Ikkinchisidan: $${Y} = ${m === 1 ? '' : `${m}\\cdot `}${par(x0)} + b$, demak $b = ${b}$. Javob: $a + b = ${a + b}$.`,
    });
  }),
  tpl('t2h_truck', T2, 3, ['spr', 'mc'], (r) => {
    const [w1, w2] = pick(r, [[25, 40], [20, 35], [15, 30], [30, 45]] as const);
    const N = int(r, 50, 70);
    let W = 100 * Math.round((w1 * N + (w2 - w1) * int(r, 15, N - 10)) / 100) + 10 * int(r, 1, 9);
    if ((W - w1 * N) % (w2 - w1) === 0) W += 5;
    const ans = Math.floor((W - w1 * N) / (w2 - w1));
    return num({
      prompt: `A truck can carry at most ${N} boxes and at most ${big(W)} kilograms of cargo. Small boxes weigh ${w1} kilograms each and large boxes weigh ${w2} kilograms each. If the truck is loaded with exactly ${N} boxes, what is the greatest number of large boxes it can carry?`,
      ans,
      wrong: [Math.floor(W / w2), ans + 1, Math.floor((W - w1 * N) / w2), N - ans],
      verify: ans >= 0 && ans <= N && w1 * (N - ans) + w2 * ans <= W && w1 * (N - ans - 1) + w2 * (ans + 1) > W,
      expl: `Katta qutilar $y$ ta bo'lsa, kichiklari $${N} - y$ ta: $${w1}(${N} - y) + ${w2}y \\le ${W}$. Bundan $${w1 * N} + ${w2 - w1}y \\le ${W}$, ya'ni $y \\le ${dec((W - w1 * N) / (w2 - w1))}$. Eng katta butun qiymat — $${ans}$.`,
    });
  }),
  tpl('t2h_sysFrac', T2, 3, ['spr', 'mc'], (r) => {
    const [p, q, s, t] = pick(r, [[2, 3, 4, 6], [3, 2, 6, 4], [2, 5, 4, 10], [4, 3, 2, 6], [3, 4, 6, 2]] as const);
    const x = ((p * s) / gcdN(p, s)) * nz(r, -3, 4);
    const y = ((q * t) / gcdN(q, t)) * nz(r, -3, 4);
    const R = x / p + y / q;
    const U = x / s - y / t;
    const askX = r() < 0.5;
    return num({
      prompt: `${sys(`\\frac{x}{${p}} + \\frac{y}{${q}} = ${tex(R)}`, `\\frac{x}{${s}} - \\frac{y}{${t}} = ${tex(U)}`)}\nIf $(x, y)$ is the solution to the system of equations above, what is the value of $${askX ? 'x' : 'y'}$?`,
      ans: askX ? x : y,
      wrong: askX ? [y, -x, x / 2, x + p] : [x, -y, y / 2, y + q],
      verify: eq(x / p + y / q, R) && eq(x / s - y / t, U),
      expl: `Kasrlardan qutulamiz: birinchi tenglamani $${(p * q) / gcdN(p, q)}$ ga, ikkinchisini $${(s * t) / gcdN(s, t)}$ ga ko'paytiramiz. Hosil bo'lgan butun koeffitsientli sistemani yechsak, $x = ${x}$ va $y = ${y}$. Tekshiruv: $\\frac{${x}}{${p}} + \\frac{${y}}{${q}} = ${tex(R)}$.`,
    });
  }),
  tpl('t2h_profit', T2, 3, ['spr', 'mc'], (r) => {
    const p = int(r, 12, 30);
    const c = int(r, 4, p - 5);
    const F = 50 * int(r, 4, 16);
    let P = 50 * int(r, 4, 20);
    if ((P + F) % (p - c) === 0) P += 10;
    const ans = Math.ceil((P + F) / (p - c));
    return num({
      prompt: `A small business makes and sells handmade candles. Its fixed costs are ${usd(F)} per month, and each candle costs ${usd(c)} to make. Each candle sells for ${usd(p)}. What is the minimum number of candles the business must sell in a month for its profit to be at least ${usd(P)}?`,
      ans,
      wrong: [ans - 1, Math.ceil(P / (p - c)), Math.ceil((P + F) / p), ans + 1],
      verify: (p - c) * ans - F >= P && (p - c) * (ans - 1) - F < P,
      expl: `Har bir sham $${p} - ${c} = ${p - c}$ dollar foyda beradi, o'zgarmas xarajat ham qoplanishi kerak: $${p - c}n - ${F} \\ge ${P}$. Bundan $n \\ge ${dec((P + F) / (p - c))}$, demak eng kami $${ans}$ ta sham.`,
    });
  }),
  tpl('t2h_count', T2, 3, ['mc'], (r) => {
    const kind = pick(r, ['zero', 'one', 'inf'] as const);
    const m = nz(r, -4, 5);
    const b = nz(r, -6, 6);
    const k = pick(r, [2, 3, -2]);
    let a2 = k * -m;
    let b2 = k;
    let c2 = k * b;
    if (kind === 'zero') c2 += pick(r, [1, 2, -3]);
    if (kind === 'one') {
      a2 += pick(r, [1, -1, 2]);
      if (a2 === 0) a2 = -2 * k * m;
    }
    // ikkinchi tenglama: a2·x + b2·y = c2 ;  birinchisi: y = mx + b  (ya'ni -m·x + y = b)
    const det = -m * b2 - a2 * 1;
    const consistent = eq(c2, k * b);
    const truth = det !== 0 ? 'one' : consistent ? 'inf' : 'zero';
    const label = { zero: 'Zero', one: 'Exactly one', inf: 'Infinitely many' } as const;
    const all = ['Zero', 'Exactly one', 'Exactly two', 'Infinitely many'];
    return txt({
      prompt: `${sys(`y = ${lin(m, b)}`, xy(a2, b2, c2))}\nHow many solutions does the system of equations above have?`,
      correct: label[kind],
      wrong: all.filter((x) => x !== label[kind]),
      verify: a2 !== 0 && truth === kind,
      wrongOk: [true, true, true],
      expl:
        kind === 'one'
          ? `Ikkinchi tenglamani $y$ ga nisbatan yechsak, qiyalik $${tex(-a2 / b2)}$ chiqadi, birinchisiniki esa $${m}$. Qiyaliklar har xil bo'lgani uchun chiziqlar aynan bir nuqtada kesishadi.`
          : kind === 'inf'
            ? `Birinchi tenglamani $${k}$ ga ko'paytirib, hadlarni bir tomonga o'tkazsak, aynan ikkinchi tenglama hosil bo'ladi. Ikkala tenglama bitta chiziqni ifodalaydi, shuning uchun yechimlar cheksiz ko'p.`
            : `Ikkala chiziqning qiyaligi $${m}$, lekin $y$-o'qni kesish nuqtalari har xil ($${b}$ va $${tex(c2 / b2)}$). Parallel chiziqlar kesishmaydi, shuning uchun sistema yechimga ega emas.`,
    });
  }),
];

function gcdN(a: number, b: number): number {
  return b ? gcdN(b, a % b) : Math.abs(a);
}

export const BANK_A: Tpl[] = [...t1e, ...t1m, ...t1h, ...t2e, ...t2m, ...t2h];

const empty: SeedTest[] = [];
export default empty;
