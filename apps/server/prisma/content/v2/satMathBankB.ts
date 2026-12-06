/**
 * SAT Math v2 — «Murakkab matematika: kvadrat va darajali funksiyalar» (T3) shablonlari: kvadrat tenglamalar,
 * parabola, ko'phadlar, darajalar va ildizlar, ko'rsatkichli modellar, funksiyalar kompozitsiyasi va siljishi.
 * Har qiyinlik uchun 10–11 shablon. Bu fayl test emas: default eksport — bo'sh ro'yxat.
 */
import type { SeedTest } from '../types';
import { T3, big, bigTex, dec, eq, fac, fx, int, lin, nz, num, par, pick, poly, pv, sgn, tex, tpl, txt, usd, type Tpl } from './satMathKit';

/** Ko'phad davomi: «+ 3x - 5» (birinchi ishora bilan). */
const tail = (cs: number[]) => {
  const s = poly(cs);
  return s.startsWith('-') ? `- ${s.slice(1)}` : `+ ${s}`;
};

const pos = [0.37, 1.21, 2.63, 4.07];
/** Musbat nuqtalarda tenglik (kasr darajalar uchun). */
const samePos = (f: (x: number) => number, g: (x: number) => number) => pos.every((x) => eq(f(x), g(x)));

// ───────────────────────────── T3 · oson ─────────────────────────────

const t3e: Tpl[] = [
  tpl('t3e_eval', T3, 1, ['mc', 'spr'], (r) => {
    const a = nz(r, -3, 4);
    const b = nz(r, -6, 6);
    const c = int(r, -9, 9);
    const k = nz(r, -4, 4);
    const ans = pv([a, b, c], k);
    return num({
      prompt: `The function $f$ is defined by $f(x) = ${poly([a, b, c])}$. What is the value of $f(${k})$?`,
      ans,
      wrong: [a * k * k - b * k + c, -a * k * k + b * k + c, (a * k) ** 2 + b * k + c, ans + 2 * b],
      verify: a * k ** 2 + b * k + c === ans,
      expl: `$x$ o'rniga $${k}$ ni qo'yamiz: $f(${k}) = ${a}\\cdot ${par(k)}^2 + ${par(b)}\\cdot ${par(k)} ${c ? sgn(c) : ''}$. $${par(k)}^2 = ${k * k}$ bo'lgani uchun natija $${a * k * k} ${sgn(b * k)}${c ? ` ${sgn(c)}` : ''} = ${ans}$.`,
    });
  }),
  tpl('t3e_factor', T3, 1, ['mc'], (r) => {
    const m = nz(r, -7, 7);
    let n = nz(r, -7, 7);
    if (n === m || n === -m) n = m > 0 ? -(m + 2) : -m + 1;
    const b = -(m + n);
    const c = m * n;
    const show = (p: number, q: number) => `$${fac(p)}${fac(q)}$`;
    const truth = (x: number) => x * x + b * x + c;
    const v = fx(truth, (x) => (x - m) * (x - n), [(x) => (x + m) * (x + n), (x) => (x - m) * (x + n), (x) => (x + m) * (x - n)]);
    return txt({
      prompt: `Which expression is equivalent to $${poly([1, b, c])}$?`,
      correct: show(m, n),
      wrong: [show(-m, -n), show(m, -n), show(-m, n)],
      ...v,
      expl: `Ko'paytmasi $${c}$ ga, yig'indisi $${b}$ ga teng ikki son kerak: bular $${-m}$ va $${-n}$. Demak $${poly([1, b, c])} = ${fac(m)}${fac(n)}$. Tekshiruv: qavslarni ochsak, o'rtadagi had $${poly([b, 0])}$ chiqadi.`,
    });
  }),
  tpl('t3e_power', T3, 1, ['mc'], (r) => {
    if (r() < 0.5) {
      const k = int(r, 2, 3);
      const a = k === 2 ? int(r, 3, 5) : int(r, 2, 4);
      const m = int(r, 3, 6);
      const truth = (x: number) => (a * x ** m) ** k;
      const v = fx(truth, (x) => a ** k * x ** (m * k), [(x) => a * x ** (m * k), (x) => a ** k * x ** (m + k), (x) => a * k * x ** (m * k)]);
      return txt({
        prompt: `Which expression is equivalent to $(${a}x^{${m}})^{${k}}$?`,
        correct: `$${a ** k}x^{${m * k}}$`,
        wrong: [`$${a}x^{${m * k}}$`, `$${a ** k}x^{${m + k}}$`, `$${a * k}x^{${m * k}}$`],
        ...v,
        expl: `Ko'paytmani darajaga ko'targanda har bir ko'paytuvchi darajaga ko'tariladi: $${a}^{${k}} = ${a ** k}$. Darajani darajaga ko'targanda ko'rsatkichlar ko'paytiriladi: $x^{${m}\\cdot ${k}} = x^{${m * k}}$.`,
      });
    }
    const a = int(r, 2, 6);
    const b = a === 2 ? int(r, 3, 5) : int(r, 2, 5);
    const m = int(r, 2, 6);
    const n = m === 2 ? pick(r, [1, 3, 4, 5]) : int(r, 1, 5);
    const truth = (x: number) => a * x ** m * b * x ** n;
    const v = fx(truth, (x) => a * b * x ** (m + n), [(x) => a * b * x ** (m * n), (x) => (a + b) * x ** (m + n), (x) => (a + b) * x ** (m * n)]);
    return txt({
      prompt: `Which expression is equivalent to $(${a}x^{${m}})(${b}x^{${n}})$?`,
      correct: `$${a * b}x^{${m + n}}$`,
      wrong: [`$${a * b}x^{${m * n}}$`, `$${a + b}x^{${m + n}}$`, `$${a + b}x^{${m * n}}$`],
      ...v,
      expl: `Koeffitsientlar ko'paytiriladi: $${a}\\cdot ${b} = ${a * b}$. Asoslari bir xil darajalar ko'paytirilganda ko'rsatkichlar qo'shiladi: $x^{${m} + ${n}} = x^{${m + n}}$.`,
    });
  }),
  tpl('t3e_sqroot', T3, 1, ['spr', 'mc'], (r) => {
    const h = nz(r, -5, 6);
    const k = Math.abs(h) + int(r, 1, 6);
    const ans = h + k;
    return num({
      prompt: `If $${fac(h)}^2 = ${k * k}$ and $x > 0$, what is the value of $x$?`,
      ans,
      wrong: [k, h - k, k - h, k * k + h],
      verify: (ans - h) ** 2 === k * k && ans > 0 && h - k < 0,
      expl: `Kvadrat ildiz olamiz: $${lin(1, -h)} = ${k}$ yoki $${lin(1, -h)} = ${-k}$. Bundan $x = ${h + k}$ yoki $x = ${h - k}$. Shart bo'yicha $x > 0$, demak $x = ${ans}$.`,
    });
  }),
  tpl('t3e_expEval', T3, 1, ['spr', 'mc'], (r) => {
    const b = pick(r, [2, 3]);
    const t = b === 2 ? int(r, 2, 5) : int(r, 2, 3);
    const A = pick(r, [50, 100, 120, 150, 200, 250]);
    const ans = A * b ** t;
    const what = b === 2 ? 'doubles' : 'triples';
    return num({
      prompt: `The number of bacteria in a sample ${what} every hour. The function $N(t) = ${A}(${b})^t$ gives the number of bacteria in the sample $t$ hours after the start of an experiment. How many bacteria are in the sample ${t} hours after the start of the experiment?`,
      ans,
      wrong: [A * b * t, A + b ** t, A * b ** (t - 1), (A * b) ** 2],
      verify: [...Array(t)].reduce((s) => s * b, A) === ans,
      expl: `$N(${t}) = ${A}\\cdot ${b}^{${t}} = ${A}\\cdot ${b ** t} = ${ans}$. Darajani avval hisoblash kerak; $${A}\\cdot ${b}\\cdot ${t}$ deb ko'paytirish chiziqli o'sishni bildiradi va xato.`,
    });
  }),
  tpl('t3e_expInterp', T3, 1, ['mc'], (r) => {
    const p = pick(r, [3, 4, 6, 8, 12, 15, 20, 25]);
    const grow = r() < 0.5;
    const f = dec(grow ? 1 + p / 100 : 1 - p / 100);
    const A = grow ? pick(r, [2400, 5000, 12000, 800]) : pick(r, [18000, 24000, 9500, 31000]);
    const ctx = grow
      ? { s: `The function $P(t) = ${bigTex(A)}(${f})^t$ models the population of a town $t$ years after 2020.`, q: 'population', c: `The population increases by ${p}% each year.`, w: [`The population increases by ${dec(1 + p / 100)}% each year.`, `The population decreases by ${p}% each year.`, `The population increases by ${p} people each year.`] }
      : { s: `The function $V(t) = ${bigTex(A)}(${f})^t$ models the value, in dollars, of a car $t$ years after it was purchased.`, q: 'value', c: `The value of the car decreases by ${p}% each year.`, w: [`The value of the car decreases by ${100 - p}% each year.`, `The value of the car increases by ${p}% each year.`, `The value of the car decreases by ${usd(p)} each year.`] };
    return txt({
      prompt: `${ctx.s} Which of the following is the best interpretation of the number ${f} in this context?`,
      correct: ctx.c,
      wrong: ctx.w,
      verify: eq(Number(f), grow ? 1 + p / 100 : 1 - p / 100),
      wrongOk: [true, true, true],
      expl: grow
        ? `Har yili ${ctx.q} $${f}$ ga ko'paytiriladi: $${f} = 1 + ${dec(p / 100)}$, ya'ni har yili $${p}\\%$ ga oshadi. O'sish foizda, sonda emas — model ko'rsatkichli.`
        : `Har yili qiymat $${f}$ ga ko'paytiriladi: $${f} = 1 - ${dec(p / 100)}$, ya'ni har yili $${p}\\%$ ga kamayadi. $${100 - p}\\%$ — kamayish emas, qolgan qism.`,
    });
  }),
  tpl('t3e_zeros', T3, 1, ['mc'], (r) => {
    const a = nz(r, -8, 8);
    let b = nz(r, -8, 8);
    if (b === -a || b === a) b = b > 0 ? b + 1 : b - 1;
    const roots = [a, -b];
    const ans = pick(r, roots);
    const other = roots.find((x) => x !== ans)!;
    const wrong = [-a, b, a * b, a + b, -ans].filter((w) => w !== other);
    return num({
      prompt: `Which of the following is a solution to the equation $${fac(a)}${fac(-b)} = 0$?`,
      ans,
      wrong,
      verify: (ans - a) * (ans + b) === 0,
      expl: `Ko'paytma nolga teng bo'lishi uchun ko'paytuvchilardan biri nol bo'lishi kerak: $${lin(1, -a)} = 0$ yoki $${lin(1, b)} = 0$. Bundan $x = ${a}$ yoki $x = ${-b}$; variantlardan faqat $${ans}$ mos keladi.`,
    });
  }),
  tpl('t3e_polyAdd', T3, 1, ['mc'], (r) => {
    const a1 = int(r, 2, 7);
    const b1 = nz(r, -8, 8);
    const c1 = nz(r, -9, 9);
    let a2 = int(r, 1, 5);
    if (a2 === a1) a2 += 1;
    const b2 = nz(r, -8, 8);
    const c2 = nz(r, -9, 9);
    const P = [a1 - a2, b1 - b2, c1 - c2];
    const W1 = [a1 - a2, b1 + b2, c1 + c2];
    const W2 = [a1 + a2, b1 + b2, c1 + c2];
    const W3 = [a1 - a2, b1 - b2, c1 + c2];
    const v = fx((x) => pv([a1, b1, c1], x) - pv([a2, b2, c2], x), (x) => pv(P, x), [W1, W2, W3].map((w) => (x: number) => pv(w, x)));
    return txt({
      prompt: `Which expression is equivalent to $(${poly([a1, b1, c1])}) - (${poly([a2, b2, c2])})$?`,
      correct: `$${poly(P)}$`,
      wrong: [W1, W2, W3].map((w) => `$${poly(w)}$`),
      ...v,
      expl: `Ikkinchi qavs oldidagi minus uning barcha hadlari ishorasini o'zgartiradi: $${poly([-a2, -b2, -c2])}$. O'xshash hadlarni qo'shsak: $${poly(P)}$.`,
    });
  }),
  tpl('t3e_radical', T3, 1, ['spr', 'mc'], (r) => {
    const b = int(r, 2, 9);
    const a = nz(r, -10, 12);
    const ans = b * b - a;
    return num({
      prompt: `What is the solution to the equation $\\sqrt{${lin(1, a)}} = ${b}$?`,
      ans,
      wrong: [b - a, b * b + a, (b - a) ** 2, 2 * b - a],
      verify: ans + a === b * b && ans + a >= 0,
      expl: `Ikkala tomonni kvadratga ko'taramiz: $${lin(1, a)} = ${b * b}$. Demak $x = ${b * b} ${sgn(-a)} = ${ans}$. Tekshiruv: $\\sqrt{${ans + a}} = ${b}$.`,
    });
  }),
  tpl('t3e_vertexForm', T3, 1, ['mc'], (r) => {
    const h = nz(r, -6, 6);
    let k = nz(r, -9, 9);
    if (Math.abs(k) === Math.abs(h)) k = k > 0 ? k + 1 : k - 1;
    const a = pick(r, [1, 2, 3, -1, -2]);
    const show = (p: number, q: number) => `$(${p}, ${q})$`;
    const f = (x: number) => a * (x - h) ** 2 + k;
    const isVertex = (p: number, q: number) => eq(f(p), q) && eq(f(p - 0.5), f(p + 0.5));
    const ws: [number, number][] = [[-h, k], [h, -k], [k, h]];
    return txt({
      prompt: `In the $xy$-plane, the graph of $y = ${a === 1 ? '' : a === -1 ? '-' : a}${fac(h)}^2 ${sgn(k)}$ is a parabola. What are the coordinates of the vertex of the parabola?`,
      correct: show(h, k),
      wrong: ws.map(([p, q]) => show(p, q)),
      verify: isVertex(h, k),
      wrongOk: ws.map(([p, q]) => !isVertex(p, q)),
      expl: `$y = a(x - h)^2 + k$ ko'rinishida uch $(h, k)$ nuqtada. Bu yerda $${fac(h)}$, demak $h = ${h}$ (ishora qavs ichidagisiga teskari), $k = ${k}$. Uch: $(${h}, ${k})$.`,
    });
  }),
];

// ───────────────────────────── T3 · o'rta ─────────────────────────────

const t3m: Tpl[] = [
  tpl('t3m_roots', T3, 2, ['spr', 'mc'], (r) => {
    const p = int(r, 1, 9);
    const q = -int(r, 1, 9);
    const a = pick(r, [1, 1, 2, 3]);
    const cs = [a, -a * (p + q), a * p * q];
    return num({
      prompt: `What is the positive solution to the equation $${poly(cs)} = 0$?`,
      ans: p,
      wrong: [-p, q, -q, p - q],
      verify: pv(cs, p) === 0 && pv(cs, q) === 0,
      expl: `${a > 1 ? `Avval ikkala tomonni $${a}$ ga bo'lamiz: $${poly([1, -(p + q), p * q])} = 0$. ` : ''}Ko'paytuvchilarga ajratamiz: $${fac(p)}${fac(q)} = 0$. Yechimlar $x = ${p}$ va $x = ${q}$; musbati — $${p}$.`,
    });
  }),
  tpl('t3m_vieta', T3, 2, ['mc'], (r) => {
    const a = int(r, 2, 6);
    const b = nz(r, -15, 15);
    let c = nz(r, -15, 15);
    if (Math.abs(c) === Math.abs(b)) c = c > 0 ? c + 1 : c - 1;
    const askSum = r() < 0.5;
    const ans = askSum ? -b / a : c / a;
    const D = b * b - 4 * a * c;
    const roots = D >= 0 ? [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)] : null;
    return num({
      prompt: `What is the ${askSum ? 'sum' : 'product'} of the solutions to the equation $${poly([a, b, c])} = 0$?`,
      ans,
      wrong: askSum ? [b / a, c / a, -c / a, -b] : [-c / a, -b / a, b / a, c],
      keepFrac: true,
      verify: roots ? eq(askSum ? roots[0] + roots[1] : roots[0] * roots[1], ans) : eq(askSum ? -b / a : c / a, ans),
      expl: `$ax^2 + bx + c = 0$ uchun Viyet teoremasi: yechimlar yig'indisi $-\\frac{b}{a}$, ko'paytmasi $\\frac{c}{a}$. Bu yerda $a = ${a}$, $b = ${b}$, $c = ${c}$, shuning uchun ${askSum ? 'yig\'indi' : 'ko\'paytma'} $${tex(ans)}$.${roots ? '' : ' (Yechimlar kompleks bo\'lsa ham formula o\'rinli.)'}`,
    });
  }),
  tpl('t3m_vertexStd', T3, 2, ['spr', 'mc'], (r) => {
    const h = nz(r, -6, 6);
    const k = nz(r, -12, 12);
    const a = pick(r, [1, 1, 2, -1]);
    const cs = [a, -2 * a * h, a * h * h + k];
    const askX = r() < 0.3;
    const ans = askX ? h : k;
    return num({
      prompt: askX
        ? `The function $f$ is defined by $f(x) = ${poly(cs)}$. For what value of $x$ does $f(x)$ reach its ${a > 0 ? 'minimum' : 'maximum'} value?`
        : `The function $f$ is defined by $f(x) = ${poly(cs)}$. What is the ${a > 0 ? 'minimum' : 'maximum'} value of $f(x)$?`,
      ans,
      wrong: askX ? [-h, k, cs[2], 2 * h] : [cs[2], h, -k, k + h],
      verify: eq(pv(cs, h), k) && eq(pv(cs, h + 0.5), pv(cs, h - 0.5)) && (a > 0 ? pv(cs, h + 1) > k : pv(cs, h + 1) < k),
      expl: `Uchining abssissasi $x = -\\frac{b}{2a} = -\\frac{${-2 * a * h}}{${2 * a}} = ${h}$. ${askX ? `Parabola shoxlari ${a > 0 ? 'yuqoriga' : 'pastga'} qaragani uchun eng ${a > 0 ? 'kichik' : 'katta'} qiymat shu nuqtada.` : `Unda $f(${h}) = ${k}$ — bu eng ${a > 0 ? 'kichik' : 'katta'} qiymat (shoxlar ${a > 0 ? 'yuqoriga' : 'pastga'}).`}`,
    });
  }),
  tpl('t3m_expModel', T3, 2, ['mc'], (r) => {
    const p = pick(r, [2, 3, 4, 5, 6, 8]);
    const grow = r() < 0.5;
    const A = pick(r, [1200, 3500, 800, 15000, 640]);
    const g = grow ? 1 + p / 100 : 1 - p / 100;
    const name = grow ? `The number of members of a sports club was ${big(A)} at the end of 2023 and has increased by ${p}% each year since then.` : `A lake contained ${big(A)} fish at the start of a study, and the number of fish decreased by ${p}% each year after that.`;
    const truth = (t: number) => A * g ** t;
    const opts = [
      { t: `$f(t) = ${bigTex(A)}(${dec(g)})^t$`, f: truth },
      { t: `$f(t) = ${bigTex(A)}(${dec(p / 100)})^t$`, f: (t: number) => A * (p / 100) ** t },
      { t: `$f(t) = ${bigTex(A)}(${dec(grow ? 1 - p / 100 : 1 + p / 100)})^t$`, f: (t: number) => A * (grow ? 1 - p / 100 : 1 + p / 100) ** t },
      { t: `$f(t) = ${bigTex(A)} ${grow ? '+' : '-'} ${dec(p / 100)}t$`, f: (t: number) => A + (grow ? 1 : -1) * (p / 100) * t },
    ];
    const v = fx(truth, opts[0].f, opts.slice(1).map((o) => o.f));
    return txt({
      prompt: `${name} Which function $f$ models the number ${grow ? 'of members' : 'of fish'} $t$ years ${grow ? 'after the end of 2023' : 'after the start of the study'}?`,
      correct: opts[0].t,
      wrong: opts.slice(1).map((o) => o.t),
      ...v,
      expl: `Har yili miqdor bir xil foizga ${grow ? 'oshgani' : 'kamaygani'} uchun model ko'rsatkichli: $f(t) = a\\cdot b^t$. Boshlang'ich qiymat $a = ${bigTex(A)}$, ko'paytuvchi esa $b = 1 ${grow ? '+' : '-'} ${dec(p / 100)} = ${dec(g)}$.`,
    });
  }),
  tpl('t3m_rational', T3, 2, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const k = pick(r, [2, 3, 4]);
      const m = k * int(r, 1, 5);
      const ans = (m * (k + 1)) / k;
      return num({
        prompt: `What is the solution to the equation $\\frac{1}{x} + \\frac{1}{${k}x} = \\frac{1}{${m}}$?`,
        ans,
        wrong: [(m * (k - 1)) / k, m * k, m / (k + 1), m * (k + 1)],
        verify: eq(1 / ans + 1 / (k * ans), 1 / m),
        expl: `Chap tomonni umumiy maxrajga keltiramiz: $\\frac{${k}}{${k}x} + \\frac{1}{${k}x} = \\frac{${k + 1}}{${k}x}$. $\\frac{${k + 1}}{${k}x} = \\frac{1}{${m}}$ dan $${k}x = ${m * (k + 1)}$, demak $x = ${ans}$.`,
      });
    }
    const p = int(r, 1, 6);
    const a = int(r, 2, 6);
    let b = int(r, 1, 7);
    if (b === a) b += 1;
    const x = (a * p) / (b - a);
    return num({
      prompt: `What value of $x$ satisfies the equation $\\frac{${a}}{x} = \\frac{${b}}{${lin(1, p)}}$?`,
      ans: x,
      wrong: [-x, (b * p) / (b - a), (a * p) / (a + b), (b * p) / (a - b)],
      keepFrac: true,
      verify: eq(a / x, b / (x + p)) && x !== 0 && x !== -p,
      expl: `Proporsiyadan: $${a}(${lin(1, p)}) = ${b}x$, ya'ni $${lin(a, a * p)} = ${b}x$. Bundan $${poly([b - a, 0])} = ${a * p}$ va $x = ${tex((a * p) / (b - a))}$. Bu qiymat maxrajni nolga aylantirmaydi.`,
    });
  }),
  tpl('t3m_comp', T3, 2, ['spr', 'mc'], (r) => {
    const m = nz(r, -4, 5);
    const c = nz(r, -7, 7);
    const d = nz(r, -9, 9);
    const k = nz(r, -3, 4);
    const f = (x: number) => m * x + c;
    const g = (x: number) => x * x + d;
    const fg = r() < 0.5;
    const ans = fg ? f(g(k)) : g(f(k));
    return num({
      prompt: `The functions $f$ and $g$ are defined by $f(x) = ${lin(m, c)}$ and $g(x) = ${poly([1, 0, d])}$. What is the value of $${fg ? `f(g(${k}))` : `g(f(${k}))`}$?`,
      ans,
      wrong: [fg ? g(f(k)) : f(g(k)), f(k) * g(k), f(k) + g(k), fg ? f(k) : g(k)],
      verify: ans === (fg ? m * (k * k + d) + c : (m * k + c) ** 2 + d),
      expl: fg
        ? `Avval ichki funksiya: $g(${k}) = ${par(k)}^2 ${sgn(d)} = ${g(k)}$. Keyin $f(${g(k)}) = ${m}\\cdot ${par(g(k))} ${sgn(c)} = ${ans}$.`
        : `Avval ichki funksiya: $f(${k}) = ${m}\\cdot ${par(k)} ${sgn(c)} = ${f(k)}$. Keyin $g(${f(k)}) = ${par(f(k))}^2 ${sgn(d)} = ${ans}$.`,
    });
  }),
  tpl('t3m_nonlinSys', T3, 2, ['spr', 'mc'], (r) => {
    const p = int(r, 1, 7);
    const q = -int(r, 1, 6);
    const m = nz(r, -4, 4);
    const n = nz(r, -8, 8);
    const b = m - (p + q);
    const c = n + p * q;
    const Y = m * p + n;
    const askY = r() < 0.4;
    return num({
      prompt: `${`$$y = ${poly([1, b, c])}$$`}\n${`$$y = ${lin(m, n)}$$`}\nThe graphs of the equations above intersect at two points in the $xy$-plane. One of the points is $(a, b)$, where $a > 0$. What is the value of $${askY ? 'b' : 'a'}$?`,
      ans: askY ? Y : p,
      wrong: askY ? [m * q + n, p, -Y, Y + m] : [q, -p, p - q, -q],
      verify: pv([1, b, c], p) === Y && pv([1, b, c], q) === m * q + n,
      expl: `$y$ larni tenglaymiz: $${poly([1, b, c])} = ${lin(m, n)}$, ya'ni $${poly([1, b - m, c - n])} = 0$. Ko'paytuvchilarga ajratsak: $${fac(p)}${fac(q)} = 0$, demak $x = ${p}$ yoki $x = ${q}$. Musbat $a = ${p}$${askY ? `, unda $b = ${m}\\cdot ${p} ${sgn(n)} = ${Y}$` : ''}.`,
    });
  }),
  tpl('t3m_ratExp', T3, 2, ['mc'], (r) => {
    const [a, b] = pick(r, [[3, 2], [2, 3], [5, 2], [3, 4], [4, 3], [2, 5], [5, 3], [7, 2]] as const);
    const root = (k: number) => (k === 2 ? '\\sqrt' : `\\sqrt[${k}]`);
    const xp = (k: number) => (k === 1 ? 'x' : `x^{${k}}`);
    const truth = (x: number) => x ** (a / b);
    const opts = [
      { t: `$${root(b)}{${xp(a)}}$`, f: truth },
      { t: `$${root(a)}{${xp(b)}}$`, f: (x: number) => x ** (b / a) },
      { t: `$\\frac{${xp(a)}}{${b}}$`, f: (x: number) => x ** a / b },
      { t: `$${xp(a)}\\cdot ${root(b)}{x}$`, f: (x: number) => x ** a * x ** (1 / b) },
    ];
    return txt({
      prompt: `Which expression is equivalent to $x^{\\frac{${a}}{${b}}}$, where $x > 0$?`,
      correct: opts[0].t,
      wrong: opts.slice(1).map((o) => o.t),
      verify: samePos(truth, opts[0].f),
      wrongOk: opts.slice(1).map((o) => !samePos(truth, o.f)),
      expl: `Kasr ko'rsatkichda maxraj — ildiz darajasi, surat — daraja: $x^{\\frac{m}{n}} = \\sqrt[n]{x^m}$. Demak $x^{\\frac{${a}}{${b}}} = ${root(b)}{${xp(a)}}$.`,
    });
  }),
  tpl('t3m_disc', T3, 2, ['mc'], (r) => {
    const kind = pick(r, ['two', 'one', 'none'] as const);
    let a = nz(r, -4, 5);
    let b: number;
    let c: number;
    if (kind === 'one') {
      const s = nz(r, -5, 5);
      a = pick(r, [1, 4, 9]);
      b = 2 * Math.sqrt(a) * s;
      c = s * s;
    } else {
      b = nz(r, -9, 9);
      if (kind === 'two') c = a > 0 ? -int(r, 1, 9) : int(r, 1, 9);
      else c = Math.sign(a) * (Math.floor((b * b) / (4 * Math.abs(a))) + int(r, 1, 5));
    }
    const D = b * b - 4 * a * c;
    const truth = D > 0 ? 'two' : D === 0 ? 'one' : 'none';
    const label = { two: 'Exactly two', one: 'Exactly one', none: 'Zero' } as const;
    const all = ['Zero', 'Exactly one', 'Exactly two', 'Infinitely many'];
    return txt({
      prompt: `How many distinct real solutions does the equation $${poly([a, b, c])} = 0$ have?`,
      correct: label[kind],
      wrong: all.filter((x) => x !== label[kind]),
      verify: truth === kind,
      wrongOk: [true, true, true],
      expl: `Diskriminant: $D = b^2 - 4ac = ${par(b)}^2 - 4\\cdot ${par(a)}\\cdot ${par(c)} = ${D}$. ${D > 0 ? '$D > 0$ — ikki xil haqiqiy yechim.' : D === 0 ? '$D = 0$ — bitta (karrali) yechim.' : '$D < 0$ — haqiqiy yechim yo\'q.'}`,
    });
  }),
  tpl('t3m_factorOf', T3, 2, ['mc'], (r) => {
    const a = pick(r, [2, 3, 5]);
    let b = nz(r, -7, 7);
    if (b % a === 0) b += 1;
    const c = nz(r, -6, 6);
    const P = [a, -(b + a * c), b * c];
    const isF = (k: number, l: number) => eq(pv(P, -l / k), 0);
    const useLin = r() < 0.5;
    const cor: [number, number] = useLin ? [1, -c] : [a, -b];
    const key = ([k, l]: [number, number]) => lin(k, l);
    const pool: [number, number][] = useLin ? [[1, c], [a, b], [1, b], [1, -b], [a, -c], [1, c + a]] : [[a, b], [1, c], [b, -a], [1, -b], [a, c], [a, -b + a]];
    const ws: [number, number][] = [];
    for (const w of pool) if (!isF(...w) && key(w) !== key(cor) && !ws.some((x) => key(x) === key(w)) && ws.length < 3) ws.push(w);
    const show = ([k, l]: [number, number]) => `$${lin(k, l)}$`;
    return txt({
      prompt: `Which of the following is a factor of $${poly(P)}$?`,
      correct: show(cor),
      wrong: ws.map(show),
      verify: isF(...cor),
      wrongOk: ws.map(([k, l]) => !isF(k, l)),
      expl: `Ifodani guruhlab ko'paytuvchilarga ajratamiz: $${poly(P)} = (${lin(a, -b)})(${lin(1, -c)})$. Tekshiruv: $x = ${tex(useLin ? c : b / a)}$ da ifoda nolga teng, demak $${lin(cor[0], cor[1])}$ ko'paytuvchi.`,
    });
  }),
  tpl('t3m_halfLife', T3, 2, ['spr', 'mc'], (r) => {
    const h = pick(r, [3, 4, 5, 6, 8, 12]);
    const n = int(r, 2, 4);
    const A = pick(r, [160, 320, 480, 640, 800, 960]);
    const ans = A / 2 ** n;
    return num({
      prompt: `A radioactive substance has a half-life of ${h} hours, which means the amount of the substance is reduced by half every ${h} hours. A sample initially contains ${A} milligrams of the substance. How many milligrams of the substance remain after ${n * h} hours?`,
      ans,
      wrong: [A / 2 ** (n + 1), A / 2 ** (n - 1), A - A / 2 ** n, A / 2, A / (2 * n)],
      keepFrac: true,
      verify: eq(A * 0.5 ** ((n * h) / h), ans),
      expl: `${n * h} soat — $\\frac{${n * h}}{${h}} = ${n}$ ta yarim yemirilish davri. Har davrda miqdor 2 marta kamayadi: $${A}\\cdot \\left(\\frac{1}{2}\\right)^{${n}} = \\frac{${A}}{${2 ** n}} = ${tex(ans)}$ mg.`,
    });
  }),
];

// ───────────────────────────── T3 · qiyin ─────────────────────────────

const t3h: Tpl[] = [
  tpl('t3h_oneSol', T3, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const [a, c] = pick(r, [[1, 9], [2, 8], [3, 12], [1, 16], [4, 9], [2, 18], [5, 5], [3, 27], [1, 25]] as const);
      const b = 2 * Math.sqrt(a * c);
      return num({
        prompt: `In the equation $${poly([a, 0, c]).replace(/ \+ /, ' + bx + ')} = 0$, $b$ is a positive constant. If the equation has exactly one real solution, what is the value of $b$?`,
        ans: b,
        wrong: [b / 2, b * b, 4 * a * c, Math.sqrt(a * c)],
        verify: b > 0 && b * b - 4 * a * c === 0,
        expl: `Kvadrat tenglama bitta yechimga ega bo'lishi uchun diskriminant nolga teng bo'lishi kerak: $b^2 - 4\\cdot ${a}\\cdot ${c} = 0$. Bundan $b^2 = ${4 * a * c}$, va $b > 0$ bo'lgani uchun $b = ${b}$.`,
      });
    }
    const a = pick(r, [1, 2, 3]);
    const s = nz(r, -6, 6);
    const b = 2 * a * s;
    const c = a * s * s;
    return num({
      prompt: `In the equation $${poly([a, b, 0])} + c = 0$, $c$ is a constant. If the equation has exactly one real solution, what is the value of $c$?`,
      ans: c,
      wrong: [-c, (b * b) / 4, b / 2, c * 4],
      verify: b * b - 4 * a * c === 0,
      expl: `Bitta yechim uchun $D = b^2 - 4ac = 0$: $${par(b)}^2 - 4\\cdot ${a}\\cdot c = 0$. Bundan $${4 * a}c = ${b * b}$ va $c = ${c}$.`,
    });
  }),
  tpl('t3h_complete', T3, 3, ['spr', 'mc'], (r) => {
    const h = nz(r, -7, 7);
    const k = nz(r, -15, 15);
    const c = h * h + k;
    if (r() < 0.5) {
      return num({
        prompt: `The function $f$ is defined by $f(x) = ${poly([1, -2 * h, 0])} + c$, where $c$ is a constant. The minimum value of $f(x)$ is $${k}$. What is the value of $c$?`,
        ans: c,
        wrong: [k - h * h, k, h * h, k + 2 * h],
        verify: eq(pv([1, -2 * h, c], h), k),
        expl: `Uchining abssissasi $x = -\\frac{${-2 * h}}{2} = ${h}$, eng kichik qiymat shu nuqtada: $f(${h}) = ${h * h} ${sgn(-2 * h * h)} + c = ${-h * h} + c$. $${-h * h} + c = ${k}$ dan $c = ${c}$.`,
      });
    }
    return num({
      prompt: `The expression $${poly([1, -2 * h, c])}$ can be written in the form $(x - p)^2 + q$, where $p$ and $q$ are constants. What is the value of $p + q$?`,
      ans: h + k,
      wrong: [-h + k, h - k, c + h, 2 * h + k],
      verify: [0, 1, 2].every((x) => pv([1, -2 * h, c], x) === (x - h) ** 2 + k),
      expl: `To'liq kvadrat ajratamiz: $${poly([1, -2 * h, 0])} = ${fac(h)}^2 - ${h * h}$. Demak ifoda $${fac(h)}^2 ${sgn(c - h * h)}$, ya'ni $p = ${h}$, $q = ${k}$ va $p + q = ${h + k}$.`,
    });
  }),
  tpl('t3h_factorK', T3, 3, ['spr', 'mc'], (r) => {
    const a = pick(r, [1, 2, 3]);
    const m = pick(r, [1, 2, 3, -1, -2]);
    let c = nz(r, -7, 7);
    const k = nz(r, -6, 6);
    // p(x) = a x^3 + k x^2 + c x + d,  p(m) = 0  ⇒  d = -(a m^3 + k m^2 + c m)
    let d = -(a * m ** 3 + k * m * m + c * m);
    if (d === 0) {
      c += 1;
      d = -(a * m ** 3 + k * m * m + c * m);
    }
    const P = [a, k, c, d];
    const rest = a * m ** 3 + c * m + d;
    return num({
      prompt: `The polynomial $p(x) = ${poly([a, 0, 0, 0])} + kx^{2} ${tail([c, d])}$, where $k$ is a constant, has $${lin(1, -m)}$ as a factor. What is the value of $k$?`,
      ans: k,
      wrong: [-k, -(a * m ** 3 - c * m + d) / (m * m), -(a * m ** 3 + c * m - d) / (m * m), k + m],
      verify: eq(pv(P, m), 0) && eq(-rest / (m * m), k),
      expl: `Ko'paytuvchilar teoremasi: $${lin(1, -m)}$ ko'paytuvchi bo'lsa, $p(${m}) = 0$. $${a}\\cdot ${par(m)}^3 + k\\cdot ${par(m)}^2 + ${par(c)}\\cdot ${par(m)} ${sgn(d)} = 0$, ya'ni $${m * m}k ${sgn(rest)} = 0$. Demak $k = ${k}$.`,
    });
  }),
  tpl('t3h_expData', T3, 3, ['spr', 'mc'], (r) => {
    const b = pick(r, [2, 3, 4, 5]);
    const a = pick(r, [2, 3, 4, 5, 6, 7, 10]);
    const f = (x: number) => a * b ** x;
    const ask = pick(r, [0, 4]);
    const ans = f(ask);
    return num({
      prompt: `For the exponential function $f$, $f(x) = a\\cdot b^x$, where $a$ and $b$ are positive constants. If $f(1) = ${f(1)}$ and $f(3) = ${f(3)}$, what is the value of $f(${ask})$?`,
      ans,
      wrong: ask === 0 ? [f(1) - (f(3) - f(1)) / 2, f(1) / (b * b), b, f(1) - b] : [f(3) + (f(3) - f(1)) / 2, f(3) * b * b, f(3) + f(1), f(3) * 2],
      verify: eq(Math.sqrt(f(3) / f(1)), b) && eq(f(1) / b, a),
      expl: `$\\frac{f(3)}{f(1)} = \\frac{ab^3}{ab} = b^2 = \\frac{${f(3)}}{${f(1)}} = ${b * b}$, demak $b = ${b}$ va $a = \\frac{${f(1)}}{${b}} = ${a}$. U holda $f(${ask}) = ${a}\\cdot ${b}^{${ask}} = ${ans}$. Chiziqli deb hisoblash (teng ayirmalar) xato — funksiya ko'rsatkichli.`,
    });
  }),
  tpl('t3h_extraneous', T3, 3, ['mc', 'spr'], (r, mode) => {
    const c = int(r, -2, 3);
    const x0 = int(r, Math.max(1, -c + 1), 8);
    const x1 = -c - int(r, 1, 4);
    const a = x0 + x1 + 2 * c;
    const b = c * c - x0 * x1;
    const ok = (x: number) => a * x + b >= 0 && x + c >= 0 && eq(Math.sqrt(a * x + b), x + c);
    const lhs = `\\sqrt{${lin(a, b)}} = ${lin(1, c)}`;
    if (mode === 'spr' || a === 0)
      return num({
        prompt: `What is the solution to the equation $${lhs}$?`,
        ans: x0,
        wrong: [x1, x0 + x1, -x0],
        verify: ok(x0) && !ok(x1),
        expl: `Kvadratga ko'taramiz: $${lin(a, b)} = (${lin(1, c)})^2$, ya'ni $${poly([1, 2 * c - a, c * c - b])} = 0$ va $x = ${x0}$ yoki $x = ${x1}$. Tekshiramiz: $x = ${x1}$ da o'ng tomon $${x1 + c} < 0$, ildiz esa manfiy bo'lmaydi — bu begona ildiz. Javob: $x = ${x0}$.`,
      });
    return txt({
      prompt: `Which of the following describes all solutions to the equation $${lhs}$?`,
      correct: `$x = ${x0}$ only`,
      wrong: [`$x = ${x1}$ only`, `$x = ${x0}$ and $x = ${x1}$`, `There are no solutions.`],
      verify: ok(x0) && !ok(x1),
      wrongOk: [true, true, true],
      expl: `Kvadratga ko'taramiz: $${lin(a, b)} = (${lin(1, c)})^2$, ya'ni $${poly([1, 2 * c - a, c * c - b])} = 0$, ildizlari $${x0}$ va $${x1}$. $x = ${x1}$ da o'ng tomon $${x1 + c}$ — manfiy, kvadrat ildiz esa manfiy bo'lmaydi. Demak faqat $x = ${x0}$ yechim.`,
    });
  }),
  tpl('t3h_projectile', T3, 3, ['spr', 'mc'], (r) => {
    if (r() < 0.5) {
      const T = int(r, 3, 6);
      const s = pick(r, [1, 2, 0.5]);
      const v = 16 * (T - s);
      const h0 = 16 * T * s;
      return num({
        prompt: `A ball is thrown upward from the top of a building. The function $h(t) = -16t^2 + ${v}t + ${h0}$ gives the height of the ball, in feet, $t$ seconds after it is thrown. How many seconds after it is thrown does the ball hit the ground?`,
        ans: T,
        wrong: [s, (T - s) / 2, T + s, h0 / v],
        keepFrac: false,
        verify: eq(-16 * T * T + v * T + h0, 0) && T > 0,
        expl: `Yerga tushganda $h(t) = 0$: $-16t^2 + ${v}t + ${h0} = 0$. $-16$ ga bo'lsak: $${poly([1, -v / 16, -h0 / 16], 't')} = 0$, ya'ni $(t - ${T})(t + ${dec(s)}) = 0$. Vaqt musbat, demak $t = ${T}$ soniya.`,
      });
    }
    const v = pick(r, [32, 48, 64, 80, 96]);
    const h0 = pick(r, [0, 6, 20, 48, 100]);
    const tt = v / 32;
    const ans = h0 + (v * v) / 64;
    return num({
      prompt: `The function $h(t) = -16t^2 + ${v}t${h0 ? ` + ${h0}` : ''}$ gives the height, in feet, of a ball $t$ seconds after it is launched. What is the maximum height, in feet, that the ball reaches?`,
      ans,
      wrong: [tt, h0 + v * tt, (v * v) / 64, h0 + v],
      verify: eq(-16 * tt * tt + v * tt + h0, ans) && -16 * (tt + 0.1) ** 2 + v * (tt + 0.1) + h0 < ans,
      expl: `Eng yuqori nuqta parabola uchida: $t = -\\frac{${v}}{2\\cdot (-16)} = ${dec(tt)}$ soniya. $h(${dec(tt)}) = -16\\cdot ${dec(tt)}^2 + ${v}\\cdot ${dec(tt)}${h0 ? ` + ${h0}` : ''} = ${ans}$ fut. Javob — vaqt emas, balandlik.`,
    });
  }),
  tpl('t3h_vertexRoots', T3, 3, ['spr', 'mc'], (r) => {
    const p = int(r, -6, 8);
    const q = p - 2 * int(r, 1, 6);
    const a = pick(r, [1, 2, -1, 3]);
    const hx = (p + q) / 2;
    const ans = a * (hx - p) * (hx - q);
    return num({
      prompt: `The function $f$ is defined by $f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}${fac(p)}${fac(q)}$. What is the ${a > 0 ? 'minimum' : 'maximum'} value of $f(x)$?`,
      ans,
      wrong: [hx, a * p * q, -ans, ans - a],
      verify: eq(a * (hx - p) * (hx - q), ans) && (a > 0 ? a * (hx + 1 - p) * (hx + 1 - q) > ans : a * (hx + 1 - p) * (hx + 1 - q) < ans),
      expl: `Nollar $x = ${p}$ va $x = ${q}$; parabola uchi ular o'rtasida: $x = \\frac{${p} + ${par(q)}}{2} = ${hx}$. $f(${hx}) = ${a === 1 ? '' : `${a}\\cdot `}(${hx} - ${par(p)})(${hx} - ${par(q)}) = ${ans}$ — bu eng ${a > 0 ? 'kichik' : 'katta'} qiymat.`,
    });
  }),
  tpl('t3h_shift', T3, 3, ['mc'], (r) => {
    const h = nz(r, -5, 5);
    const k = nz(r, -8, 8);
    const dx = nz(r, -4, 5);
    const dy = nz(r, -5, 5);
    const H = h + dx;
    const K = k + dy;
    const dirX = dx > 0 ? `${dx} unit${Math.abs(dx) > 1 ? 's' : ''} to the right` : `${-dx} unit${Math.abs(dx) > 1 ? 's' : ''} to the left`;
    const dirY = dy > 0 ? `${dy} unit${Math.abs(dy) > 1 ? 's' : ''} up` : `${-dy} unit${Math.abs(dy) > 1 ? 's' : ''} down`;
    const g = (x: number) => (x - h - dx) ** 2 + k + dy;
    const isV = ([p, q]: [number, number]) => eq(g(p), q) && eq(g(p - 1), g(p + 1));
    const ws: [number, number][] = [[h - dx, K], [H, k - dy], [h - dx, k - dy]];
    const show = ([p, q]: [number, number]) => `$(${p}, ${q})$`;
    return txt({
      prompt: `The function $f$ is defined by $f(x) = ${fac(h)}^2 ${sgn(k)}$. The graph of $y = g(x)$ is the result of shifting the graph of $y = f(x)$ ${dirX} and ${dirY}. What are the coordinates of the vertex of the graph of $y = g(x)$?`,
      correct: show([H, K]),
      wrong: ws.map(show),
      verify: isV([H, K]),
      wrongOk: ws.map((w) => !isV(w)),
      expl: `$f$ ning uchi $(${h}, ${k})$. Siljish uchni ham siljitadi: $x$ koordinata ${dx > 0 ? `$${dx}$ ga ortadi` : `$${-dx}$ ga kamayadi`}, $y$ koordinata ${dy > 0 ? `$${dy}$ ga ortadi` : `$${-dy}$ ga kamayadi`}. Yangi uch: $(${H}, ${K})$, ya'ni $g(x) = ${fac(H)}^2 ${sgn(K)}$.`,
    });
  }),
  tpl('t3h_expEq', T3, 3, ['spr', 'mc'], (r) => {
    const [base, pw] = pick(r, [[2, [2, 3, 4]], [3, [2, 3, 4]]] as const);
    const e1 = pick(r, pw);
    let e2 = pick(r, pw);
    if (e2 === e1) e2 = e1 === 2 ? 3 : 2;
    const p = nz(r, -4, 4);
    const q = nz(r, -4, 4);
    const ans = (e1 * p - e2 * q) / (e2 - e1);
    const B1 = base ** e1;
    const B2 = base ** e2;
    return num({
      prompt: `What value of $x$ satisfies the equation $${B1}^{${lin(1, p)}} = ${B2}^{${lin(1, q)}}$?`,
      ans,
      wrong: [-ans, (p - q) / (e2 - e1), q - p, (e2 * p - e1 * q) / (e1 - e2)],
      keepFrac: true,
      verify: eq(e1 * (ans + p), e2 * (ans + q)),
      expl: `Ikkala asosni $${base}$ ning darajasi sifatida yozamiz: $${B1} = ${base}^{${e1}}$, $${B2} = ${base}^{${e2}}$. U holda $${base}^{${e1}(${lin(1, p)})} = ${base}^{${e2}(${lin(1, q)})}$, ko'rsatkichlarni tenglaymiz: $${lin(e1, e1 * p)} = ${lin(e2, e2 * q)}$. Bundan $x = ${tex(ans)}$.`,
    });
  }),
  tpl('t3h_tangent', T3, 3, ['spr', 'mc'], (r) => {
    const d = int(r, 1, 6);
    const b0 = nz(r, -6, 6);
    const c = b0 + d * d;
    const m = 2 * d;
    return num({
      prompt: `In the $xy$-plane, the line $y = mx ${sgn(b0)}$, where $m$ is a positive constant, intersects the graph of $y = ${poly([1, 0, c])}$ at exactly one point. What is the value of $m$?`,
      ans: m,
      wrong: [d, m * m, 4 * d * d, c - b0],
      verify: m * m - 4 * (c - b0) === 0 && m > 0,
      expl: `Tenglaymiz: $${poly([1, 0, c])} = mx ${sgn(b0)}$, ya'ni $x^2 - mx ${sgn(c - b0)} = 0$. Bitta umumiy nuqta uchun diskriminant nol: $m^2 - 4\\cdot ${c - b0} = 0$, demak $m^2 = ${4 * d * d}$ va $m = ${m}$.`,
    });
  }),
  tpl('t3h_simplify', T3, 3, ['mc'], (r) => {
    const a = nz(r, -6, 6);
    let b = nz(r, -6, 6);
    if (b === a || b === -a) b = b > 0 ? b + 1 : b - 1;
    // (x^2 - a^2) / (x + a) * ... :  (x^2 + (b - a)x - ab) / (x - a)  =  x + b
    const N = [1, b - a, -a * b];
    const truth = (x: number) => pv(N, x) / (x - a);
    const ws = [(x: number) => x - b, (x: number) => x + a, (x: number) => x - a];
    const v = fx(truth, (x) => x + b, ws);
    return txt({
      prompt: `Which expression is equivalent to $\\frac{${poly(N)}}{${lin(1, -a)}}$, where $x \\neq ${a}$?`,
      correct: `$${lin(1, b)}$`,
      wrong: [`$${lin(1, -b)}$`, `$${lin(1, a)}$`, `$${lin(1, -a)}$`],
      ...v,
      expl: `Suratni ko'paytuvchilarga ajratamiz: $${poly(N)} = ${fac(a)}${fac(-b)}$. $${fac(a)}$ ga qisqartirsak, $${lin(1, b)}$ qoladi ($x \\neq ${a}$).`,
    });
  }),
];

export const BANK_B: Tpl[] = [...t3e, ...t3m, ...t3h];

const empty: SeedTest[] = [];
export default empty;

