/**
 * Milliy sertifikat — Matematika: 3 ta to'liq mock (#3, #4, #5; 45 topshiriq, PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Yopiq savollarda to'g'ri javob manbada birinchi yoziladi; `balance()` harflarni teng taqsimlab aralashtiradi.
 */
import type { SeedQuestion, SeedTest } from '../types';
import { rng } from '../gen';

type Diff = 1 | 2 | 3;
type Four = [string, string, string, string];
type Ans = string | string[];

/** Variantlari aralashtirilmaydigan savollar (masalan «I va II», «hammasi»). */
const FIXED = new WeakSet<SeedQuestion>();

/** Yopiq test (4 variant): options[0] — TO'G'RI javob, qolgan uchtasi chalg'ituvchi. */
const mc = (topic: string, difficulty: Diff, prompt: string, options: Four, explanation: string): SeedQuestion => ({
  type: 'single',
  topic,
  difficulty,
  prompt,
  options,
  correct: 'a',
  explanation,
});

/** Tartibi o'zgarmaydigan yopiq test: to'g'ri harf qo'lda beriladi. */
const mcFixed = (topic: string, difficulty: Diff, prompt: string, options: Four, correct: 'a' | 'b' | 'c' | 'd', explanation: string): SeedQuestion => {
  const q: SeedQuestion = { type: 'single', topic, difficulty, prompt, options, correct, explanation };
  FIXED.add(q);
  return q;
};

/** Qisqa javob: barcha qabul qilinadigan shakllar massivda (sonlarda 0.5 = 1/2 = ,5 avtomatik teng). */
const sh = (topic: string, difficulty: Diff, prompt: string, answer: Ans, explanation: string): SeedQuestion => ({
  type: 'short',
  topic,
  difficulty,
  prompt,
  correct: answer,
  explanation,
});

/** Moslashtirish: left — 1, 2, 3 …; right — A, B, C … (ortiqcha variant bo'lishi mumkin); correct { '1': 'B', … }. */
const match = (topic: string, difficulty: Diff, prompt: string, left: string[], right: string[], correct: Record<string, string>, explanation: string): SeedQuestion => ({
  type: 'matching',
  topic,
  difficulty,
  prompt,
  options: { left, right },
  correct,
  explanation,
});

/** Ochiq topshiriq (36–45): umumiy shart + a) va b) qismlar — ikkita short savol (sub 'a' / 'b'), bitta topshiriq. */
const ab = (
  topic: string,
  difficulty: Diff,
  cond: string,
  a: { q: string; ans: Ans; exp: string },
  b: { q: string; ans: Ans; exp: string; difficulty?: Diff },
): SeedQuestion[] => [
  { type: 'short', sub: 'a', topic, difficulty, prompt: `${cond}\n\n**a)** ${a.q}`, correct: a.ans, explanation: a.exp },
  { type: 'short', sub: 'b', topic, difficulty: b.difficulty ?? difficulty, prompt: `${cond}\n\n**b)** ${b.q}`, correct: b.ans, explanation: b.exp },
];

/** To'g'ri javob harflarini teng taqsimlaydi: har 4 ta yopiq savolga a, b, c, d dan bittadan (urug'li tasodifiy tartibda). */
function balance(qs: SeedQuestion[], seed: number): SeedQuestion[] {
  const r = rng(seed);
  const shuffle = <T>(xs: T[]): T[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }
    return xs;
  };
  let slots: number[] = [];
  return qs.map((q) => {
    if (q.type !== 'single' || FIXED.has(q) || !Array.isArray(q.options) || q.options.length !== 4) return q;
    if (!slots.length) slots = shuffle([0, 1, 2, 3]);
    const pos = slots.pop()!;
    const [right, ...wrong] = q.options as string[];
    const options = shuffle([...wrong]);
    options.splice(pos, 0, right);
    return { ...q, options, correct: 'abcd'[pos] };
  });
}

// mcFixed va sh bu faylda ishlatilmasa ham shablon bilan bir xil qoladi
void mcFixed;
void sh;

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

/** Milliy matematika mock testi: 45 topshiriq, 150 daqiqa. */
const mock = (title: string, questions: SeedQuestion[], seed: number): SeedTest => ({
  exam: 'milliy',
  subject: 'matematika',
  kind: 'mock',
  title,
  minutes: 150,
  format: 'standard',
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

// ───────────────────────────── Mock #3 ─────────────────────────────

const mock3: SeedQuestion[] = [
  // 1
  mc(
    T.son,
    1,
    "84 va 126 sonlarining eng katta umumiy bo'luvchisini (EKUB) toping.",
    ['42', '21', '14', '252'],
    "Tub ko'paytuvchilarga ajratamiz: $84 = 2^2 \\cdot 3 \\cdot 7$, $126 = 2 \\cdot 3^2 \\cdot 7$. EKUB umumiy tub ko'paytuvchilarning eng kichik darajalari ko'paytmasiga teng: $2 \\cdot 3 \\cdot 7 = 42$. 252 soni esa bu sonlarning EKUK idir.",
  ),
  // 2
  mc(
    T.son,
    2,
    "Mahsulot narxi avval 20% ga oshirildi, so'ngra yangi narx 20% ga kamaytirildi. Natijada mahsulot narxi dastlabki narxga nisbatan qanday o'zgardi?",
    ["4% ga kamaydi", "o'zgarmadi", '4% ga oshdi', '2% ga kamaydi'],
    "Dastlabki narxni $x$ deb olamiz. Oshirilgandan keyin $1{,}2x$, kamaytirilgandan keyin $1{,}2x \\cdot 0{,}8 = 0{,}96x$ bo'ladi. Demak, narx dastlabkisiga nisbatan 4% ga kamaydi: ikkinchi 20% kattaroq summadan olinadi.",
  ),
  // 3
  mc(
    T.ifoda,
    1,
    "Ifodani soddalashtiring: $(a + 3)^2 - (a - 3)^2$",
    ['$12a$', '$6a$', '$18$', '$2a^2 + 18$'],
    "Kvadratlar ayirmasi formulasidan foydalanamiz: $(a + 3 - a + 3)(a + 3 + a - 3) = 6 \\cdot 2a = 12a$. Qavslarni ochib ham tekshirish mumkin: $a^2 + 6a + 9 - a^2 + 6a - 9 = 12a$.",
  ),
  // 4
  mc(
    T.ifoda,
    1,
    "Hisoblang: $\\frac{2^{10} \\cdot 3^5}{6^5 \\cdot 2^3}$",
    ['4', '2', '8', '$\\frac{1}{4}$'],
    "$6^5 = 2^5 \\cdot 3^5$, shuning uchun maxraj $2^8 \\cdot 3^5$ ga teng. Kasr $\\frac{2^{10} \\cdot 3^5}{2^8 \\cdot 3^5} = 2^2 = 4$ bo'ladi.",
  ),
  // 5
  mc(
    T.ifoda,
    1,
    "Soddalashtiring: $\\sqrt{50} - \\sqrt{18} + \\sqrt{8}$",
    ['$4\\sqrt{2}$', '$\\sqrt{40}$', '$2\\sqrt{2}$', '$6\\sqrt{2}$'],
    "Har bir ildizdan ko'paytuvchini chiqaramiz: $\\sqrt{50} = 5\\sqrt{2}$, $\\sqrt{18} = 3\\sqrt{2}$, $\\sqrt{8} = 2\\sqrt{2}$. Yig'indi $5\\sqrt{2} - 3\\sqrt{2} + 2\\sqrt{2} = 4\\sqrt{2}$. Ildiz ostidagi sonlarni qo'shib-ayirish ($\\sqrt{40}$) xato.",
  ),
  // 6
  mc(
    T.prog,
    1,
    "Arifmetik progressiyada $a_1 = 7$, ayirma $d = -3$. Progressiyaning o'n ikkinchi hadini toping.",
    ['$-26$', '$-29$', '$-23$', '$40$'],
    "Arifmetik progressiyaning umumiy hadi formulasi: $a_n = a_1 + (n - 1)d$. $n = 12$ da birinchi hadga ayirma 11 marta qo'shiladi: $a_{12} = 7 + 11 \\cdot (-3) = 7 - 33$. Demak, o'n ikkinchi had $-26$ ga teng.",
  ),
  // 7
  mc(
    T.ifoda,
    2,
    "Ifodani soddalashtiring: $\\frac{x^2 - 9}{x^2 + 6x + 9} : \\frac{x - 3}{2x + 6}$",
    ['$2$', '$\\frac{1}{2}$', '$x + 3$', '$\\frac{2}{x + 3}$'],
    "Ko'paytuvchilarga ajratamiz: $x^2 - 9 = (x - 3)(x + 3)$, $x^2 + 6x + 9 = (x + 3)^2$, $2x + 6 = 2(x + 3)$. Bo'lishni ko'paytirishga almashtiramiz: $\\frac{(x - 3)(x + 3)}{(x + 3)^2} \\cdot \\frac{2(x + 3)}{x - 3} = 2$.",
  ),
  // 8
  mc(
    T.trig,
    1,
    "Hisoblang: $\\sin 150^\\circ + \\cos 120^\\circ + \\text{tg}\\,135^\\circ$",
    ['$-1$', '$0$', '$1$', '$-2$'],
    "Keltirish formulalari bo'yicha $\\sin 150^\\circ = \\sin 30^\\circ = \\frac{1}{2}$, $\\cos 120^\\circ = -\\cos 60^\\circ = -\\frac{1}{2}$, $\\text{tg}\\,135^\\circ = -\\text{tg}\\,45^\\circ = -1$. Yig'indi $\\frac{1}{2} - \\frac{1}{2} - 1 = -1$.",
  ),
  // 9
  mc(
    T.log,
    1,
    "Hisoblang: $\\log_3 54 - \\log_3 2$",
    ['3', '2', '$\\log_3 52$', '27'],
    "Bir xil asosli logarifmlar ayirmasi bo'linma logarifmiga teng: $\\log_3 54 - \\log_3 2 = \\log_3 \\frac{54}{2} = \\log_3 27$. $27 = 3^3$ bo'lgani uchun $\\log_3 27 = 3$. Demak, ifoda qiymati 3 ga teng.",
  ),
  // 10
  mc(
    T.ifoda,
    2,
    "Agar $x + \\frac{1}{x} = 5$ bo'lsa, $x^2 + \\frac{1}{x^2}$ ning qiymatini toping.",
    ['23', '25', '27', '21'],
    "Tenglikning ikkala tomonini kvadratga ko'taramiz: $x^2 + 2 \\cdot x \\cdot \\frac{1}{x} + \\frac{1}{x^2} = 25$. Bundan $x^2 + \\frac{1}{x^2} = 25 - 2 = 23$.",
  ),
  // 11
  mc(
    T.prog,
    2,
    "Geometrik progressiyada $b_2 = 6$, $b_5 = 162$. Progressiyaning dastlabki to'rtta hadi yig'indisini toping.",
    ['80', '242', '54', '26'],
    "$b_5 = b_2 q^3$, shuning uchun $q^3 = \\frac{162}{6} = 27$ va $q = 3$. U holda $b_1 = \\frac{6}{3} = 2$. Dastlabki to'rtta had: 2, 6, 18, 54, ularning yig'indisi $80$.",
  ),
  // 12
  mc(
    T.trig,
    2,
    "Ifodani soddalashtiring: $\\frac{\\sin 2\\alpha}{1 + \\cos 2\\alpha}$",
    ['$\\text{tg}\\,\\alpha$', '$\\text{ctg}\\,\\alpha$', '$\\sin \\alpha$', '$2\\,\\text{tg}\\,\\alpha$'],
    "Ikkilangan burchak formulalari: $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$, $1 + \\cos 2\\alpha = 2\\cos^2\\alpha$. Kasr $\\frac{2\\sin\\alpha\\cos\\alpha}{2\\cos^2\\alpha} = \\frac{\\sin\\alpha}{\\cos\\alpha} = \\text{tg}\\,\\alpha$ ga teng.",
  ),
  // 13
  mc(
    T.log,
    3,
    "Hisoblang: $\\frac{\\log_2 81}{\\log_2 3} + 25^{\\log_5 3}$",
    ['13', '7', '10', '12'],
    "Yangi asosga o'tish formulasi bo'yicha $\\frac{\\log_2 81}{\\log_2 3} = \\log_3 81 = 4$. Ikkinchi qo'shiluvchi: $25^{\\log_5 3} = (5^{\\log_5 3})^2 = 3^2 = 9$. Yig'indi $4 + 9 = 13$.",
  ),
  // 14
  mc(
    T.teng,
    1,
    "Tenglamani yeching: $3(x - 2) - 2(x + 1) = 4$",
    ['12', '4', '8', '$-4$'],
    "Qavslarni ochamiz: $3x - 6 - 2x - 2 = 4$, ya'ni $x - 8 = 4$. Bundan $x = 12$.",
  ),
  // 15
  mc(
    T.teng,
    2,
    "Tenglamani yeching: $\\sqrt{x + 7} = x - 5$",
    ['9', '2', '2; 9', "yechimi yo'q"],
    "Ikkala tomonni kvadratga ko'taramiz: $x + 7 = x^2 - 10x + 25$, ya'ni $x^2 - 11x + 18 = 0$, ildizlari $x = 2$ va $x = 9$. Tekshiramiz: $x = 9$ da $\\sqrt{16} = 4 = 9 - 5$ to'g'ri; $x = 2$ da o'ng tomon $-3 < 0$, bu chet ildiz. Javob: $x = 9$.",
  ),
  // 16
  mc(
    T.tengs,
    1,
    "Tengsizlikni yeching: $5 - 2x > 3x - 10$",
    ['$(-\\infty; 3)$', '$(3; +\\infty)$', '$(-\\infty; -3)$', '$(-\\infty; 3]$'],
    "Noma'lumli hadlarni bir tomonga o'tkazamiz: $15 > 5x$, ya'ni $x < 3$. Tengsizlik qat'iy, shuning uchun 3 yechimga kirmaydi: $(-\\infty; 3)$.",
  ),
  // 17
  mc(
    T.tengs,
    2,
    "Tengsizlikni yeching: $\\frac{(x - 2)(x + 5)}{x - 6} \\le 0$",
    ['$(-\\infty; -5] \\cup [2; 6)$', '$[-5; 2] \\cup (6; +\\infty)$', '$(-\\infty; -5] \\cup [2; 6]$', '$[-5; 6)$'],
    "Oraliqlar usuli: suratning nollari $-5$ va $2$ (yechimga kiradi), maxrajning noli $6$ (kirmaydi). Ishoralar o'ngdan chapga: $(6; +\\infty)$ da $+$, $(2; 6)$ da $-$, $(-5; 2)$ da $+$, $(-\\infty; -5)$ da $-$. Javob: $(-\\infty; -5] \\cup [2; 6)$.",
  ),
  // 18
  mc(
    T.teng,
    2,
    "Tenglama ildizlari yig'indisini toping: $4^x - 3 \\cdot 2^{x + 1} + 8 = 0$",
    ['3', '6', '2', '1'],
    "$2^x = t > 0$ belgilash kiritamiz: $4^x = t^2$, $3 \\cdot 2^{x + 1} = 6t$. Tenglama $t^2 - 6t + 8 = 0$ ko'rinishga keladi, $t = 2$ yoki $t = 4$. Bundan $x = 1$ yoki $x = 2$, ildizlar yig'indisi $3$.",
  ),
  // 19
  mc(
    T.teng,
    3,
    "Tenglamani yeching: $\\log_2(x - 1) + \\log_2(x + 1) = 3$",
    ['3', '$-3$ va $3$', '4', "yechimi yo'q"],
    "Aniqlanish sohasi: $x > 1$. Logarifmlar yig'indisini ko'paytma logarifmiga almashtiramiz: $\\log_2(x^2 - 1) = 3$, ya'ni $x^2 - 1 = 8$, $x = \\pm 3$. Sohaga faqat $x = 3$ tegishli.",
  ),
  // 20
  mc(
    T.func,
    2,
    "Funksiyaning aniqlanish sohasini toping: $y = \\sqrt{6 - x} + \\frac{1}{x + 2}$",
    ['$(-\\infty; -2) \\cup (-2; 6]$', '$(-\\infty; 6]$', '$(-2; 6]$', '$[6; +\\infty)$'],
    "Ildiz ostidagi ifoda manfiy bo'lmasligi kerak: $6 - x \\ge 0$, ya'ni $x \\le 6$. Kasr maxraji nolga teng bo'lmasligi kerak: $x \\ne -2$. Ikkala shartni birlashtirsak, $(-\\infty; -2) \\cup (-2; 6]$.",
  ),
  // 21
  mc(
    T.func,
    2,
    "$y = 2x^2 - 8x + 3$ parabola uchining koordinatalarini toping.",
    ['$(2; -5)$', '$(-2; 27)$', '$(2; 3)$', '$(4; 3)$'],
    "Parabola uchining abssissasi $x_0 = -\\frac{b}{2a} = \\frac{8}{4} = 2$. Ordinatasi $y_0 = 2 \\cdot 4 - 16 + 3 = -5$. Demak, uch $(2; -5)$ nuqtada.",
  ),
  // 22
  mc(
    T.hosila,
    1,
    "$f(x) = x^3 - 4x^2 + 5$ bo'lsa, $f'(2)$ ni toping.",
    ['$-4$', '$4$', '$-3$', '$12$'],
    "Hosilani topamiz: $f'(x) = 3x^2 - 8x$. U holda $f'(2) = 12 - 16 = -4$. $-3$ soni $f(2)$ ning qiymati, hosila emas.",
  ),
  // 23
  mc(
    T.hosila,
    3,
    "$y = x^2$ parabola va $y = 4$ to'g'ri chiziq bilan chegaralangan figura yuzini toping.",
    ['$\\frac{32}{3}$', '$\\frac{16}{3}$', '$16$', '$8$'],
    "Kesishish nuqtalari: $x^2 = 4$, $x = \\pm 2$. Yuza $S = \\int_{-2}^{2} (4 - x^2)\\,dx = \\left(4x - \\frac{x^3}{3}\\right)\\Big|_{-2}^{2} = \\left(8 - \\frac{8}{3}\\right) \\cdot 2 = \\frac{32}{3}$.",
  ),
  // 24
  mc(
    T.plan,
    2,
    "To'g'ri burchakli uchburchakning katetlari 9 va 12 ga teng. Gipotenuzaga tushirilgan balandlikni toping.",
    ['$7{,}2$', '$7{,}5$', '$5{,}4$', '$9{,}6$'],
    "Gipotenuza $\\sqrt{81 + 144} = 15$. Yuzani ikki usulda yozamiz: $\\frac{9 \\cdot 12}{2} = \\frac{15 \\cdot h}{2}$, bundan $h = \\frac{108}{15} = 7{,}2$.",
  ),
  // 25
  mc(
    T.plan,
    1,
    "Muntazam o'n ikkiburchakning ichki burchagini toping.",
    ['$150^\\circ$', '$144^\\circ$', '$135^\\circ$', '$30^\\circ$'],
    "Muntazam $n$-burchakning ichki burchagi $\\frac{180^\\circ(n - 2)}{n}$. $n = 12$ da $\\frac{180^\\circ \\cdot 10}{12} = 150^\\circ$. $30^\\circ$ esa tashqi burchak.",
  ),
  // 26
  mc(
    T.plan,
    2,
    "Radiusi 13 ga teng aylanada uzunligi 24 ga teng vatar o'tkazilgan. Aylana markazidan shu vatargacha bo'lgan masofani toping.",
    ['5', '1', '12', '25'],
    "Markazdan vatarga tushirilgan perpendikulyar vatarni teng ikkiga bo'ladi: yarmi 12 ga teng. Radius, vatar yarmi va masofa to'g'ri burchakli uchburchak hosil qiladi: $d = \\sqrt{13^2 - 12^2} = \\sqrt{25} = 5$.",
  ),
  // 27
  mc(
    T.plan,
    1,
    "$\\vec a(2; m)$ va $\\vec b(3; -6)$ vektorlar perpendikulyar bo'lsa, $m$ ni toping.",
    ['1', '$-1$', '$-4$', '4'],
    "Perpendikulyar vektorlarning skalyar ko'paytmasi nolga teng: $2 \\cdot 3 + m \\cdot (-6) = 0$, ya'ni $6 - 6m = 0$, $m = 1$. $m = -4$ vektorlarning kollinearlik shartidan chiqadi.",
  ),
  // 28
  mc(
    T.plan,
    2,
    "ABC uchburchakda $AB = 12$, $AC = 18$, $BC = 20$. A burchak bissektrisasi BC tomonni D nuqtada kesadi. BD kesma uzunligini toping.",
    ['8', '12', '10', '6'],
    "Bissektrisa xossasi: $\\frac{BD}{DC} = \\frac{AB}{AC} = \\frac{12}{18} = \\frac{2}{3}$. BC ni $2 : 3$ nisbatda bo'lamiz: $BD = \\frac{2}{5} \\cdot 20 = 8$, $DC = 12$.",
  ),
  // 29
  mc(
    T.stereo,
    2,
    "Silindrning asos radiusi 3 ga, balandligi 5 ga teng. Silindrning to'la sirtini toping.",
    ['$48\\pi$', '$30\\pi$', '$39\\pi$', '$45\\pi$'],
    "To'la sirt $S = 2\\pi r(r + h) = 2\\pi \\cdot 3 \\cdot (3 + 5) = 48\\pi$. Bunda yon sirt $30\\pi$, ikki asos yuzi esa $18\\pi$. $45\\pi$ silindrning hajmi.",
  ),
  // 30
  mc(
    T.stereo,
    3,
    "Muntazam to'rtburchakli piramidaning asos tomoni 6 ga, balandligi 4 ga teng. Piramidaning to'la sirtini toping.",
    ['96', '60', '84', '156'],
    "Apofema balandlik va asos markazidan tomongacha bo'lgan masofa (3) bo'yicha topiladi: $\\sqrt{4^2 + 3^2} = 5$. Yon sirt $4 \\cdot \\frac{1}{2} \\cdot 6 \\cdot 5 = 60$, asos yuzi $36$. To'la sirt $60 + 36 = 96$.",
  ),
  // 31
  mc(
    T.ehtimol,
    2,
    "Qutida 5 ta oq va 7 ta qora shar bor. Tavakkaliga 2 ta shar olinadi. Ikkala shar ham oq bo'lish ehtimolini toping.",
    ['$\\frac{5}{33}$', '$\\frac{25}{144}$', '$\\frac{5}{12}$', '$\\frac{10}{33}$'],
    "Barcha imkoniyatlar soni $C_{12}^2 = 66$, qulay imkoniyatlar $C_5^2 = 10$. Ehtimol $\\frac{10}{66} = \\frac{5}{33}$. $\\frac{25}{144}$ shar qaytarib solinganda hosil bo'lardi.",
  ),
  // 32
  mc(
    T.ehtimol,
    3,
    "Sinfda 10 ta o'g'il va 8 ta qiz bola bor. Ulardan 3 kishilik guruh tuzish kerak, guruhda kamida bitta qiz bola bo'lishi shart. Buni necha usulda amalga oshirish mumkin?",
    ['696', '816', '360', '1088'],
    "Barcha 3 kishilik guruhlar soni $C_{18}^3 = 816$. Ulardan faqat o'g'il bolalardan iborat guruhlarni ayiramiz: $C_{10}^3 = 120$. Natija $816 - 120 = 696$. 360 — aynan bitta qiz bo'lgan guruhlar soni.",
  ),
  // 33
  match(
    T.plan,
    2,
    "Shakllarni ularning yuzlari bilan moslashtiring.",
    [
      "Tomoni 6 ga teng teng tomonli uchburchak",
      "Diagonallari 10 va 8 ga teng romb",
      "Asoslari 7 va 13 ga, balandligi 6 ga teng trapetsiya",
      "Tomonlari 8 va 5 ga, ular orasidagi burchak $30^\\circ$ ga teng parallelogramm",
    ],
    ['40', '20', '$9\\sqrt{3}$', '60', '$18\\sqrt{3}$'],
    { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
    "Teng tomonli uchburchak: $\\frac{a^2\\sqrt{3}}{4} = \\frac{36\\sqrt{3}}{4} = 9\\sqrt{3}$. Romb: $\\frac{d_1 d_2}{2} = 40$. Trapetsiya: $\\frac{7 + 13}{2} \\cdot 6 = 60$. Parallelogramm: $ab\\sin\\alpha = 8 \\cdot 5 \\cdot \\frac{1}{2} = 20$. $18\\sqrt{3}$ ortiqcha.",
  ),
  // 34
  match(
    T.stereo,
    2,
    "Jismlarni ularning hajmlari bilan moslashtiring.",
    [
      "Qirrasi 4 ga teng kub",
      "Radiusi 3 ga teng shar",
      "Asos radiusi 3 ga, balandligi 4 ga teng konus",
      "Asos radiusi 2 ga, balandligi 5 ga teng silindr",
    ],
    ['$12\\pi$', '$36\\pi$', '$20\\pi$', '64', '$108\\pi$'],
    { '1': 'D', '2': 'B', '3': 'A', '4': 'C' },
    "Kub: $a^3 = 64$. Shar: $\\frac{4}{3}\\pi r^3 = \\frac{4}{3}\\pi \\cdot 27 = 36\\pi$. Konus: $\\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot 9 \\cdot 4 = 12\\pi$. Silindr: $\\pi r^2 h = \\pi \\cdot 4 \\cdot 5 = 20\\pi$. $108\\pi$ ortiqcha.",
  ),
  // 35
  match(
    T.plan,
    3,
    "Tomonlari 13, 14 va 15 ga teng uchburchak berilgan. Uning elementlarini qiymatlari bilan moslashtiring.",
    [
      "Uchburchak yuzi",
      "14 ga teng tomonga tushirilgan balandlik",
      "Tashqi chizilgan aylana radiusi",
      "Ichki chizilgan aylana radiusi",
    ],
    ['4', '84', '$8{,}125$', '12', '6'],
    { '1': 'B', '2': 'D', '3': 'C', '4': 'A' },
    "Geron formulasi: $p = 21$, $S = \\sqrt{21 \\cdot 8 \\cdot 7 \\cdot 6} = 84$. Balandlik $h = \\frac{2S}{14} = 12$. Tashqi radius $R = \\frac{abc}{4S} = \\frac{2730}{336} = 8{,}125$. Ichki radius $r = \\frac{S}{p} = \\frac{84}{21} = 4$.",
  ),
  // 36
  ...ab(
    T.teng,
    2,
    "$f(x) = \\sqrt{2x + 3} - \\sqrt{x + 1}$ funksiya berilgan.",
    {
      q: "$f(x) = 1$ tenglama ildizlari yig'indisini toping.",
      ans: '2',
      exp: "$\\sqrt{2x + 3} = 1 + \\sqrt{x + 1}$ ni kvadratga ko'taramiz: $2x + 3 = x + 2 + 2\\sqrt{x + 1}$, ya'ni $x + 1 = 2\\sqrt{x + 1}$. $t = \\sqrt{x + 1} \\ge 0$ desak, $t^2 = 2t$, $t = 0$ yoki $t = 2$, bundan $x = -1$ yoki $x = 3$. Ikkalasi ham tekshiruvdan o'tadi, yig'indi $2$.",
    },
    {
      q: "$f(x) > 1$ tengsizlikning eng kichik butun yechimini toping.",
      ans: '4',
      difficulty: 3,
      exp: "$t = \\sqrt{x + 1} \\ge 0$ belgilash bilan $2x + 3 = 2t^2 + 1$ va tengsizlik $\\sqrt{2t^2 + 1} > 1 + t$ ko'rinishga keladi. Ikkala tomon musbat, kvadratga ko'taramiz: $t^2 - 2t > 0$, $t \\ge 0$ da bu $t > 2$ ni beradi. Demak, $x + 1 > 4$, $x > 3$, eng kichik butun yechim $4$.",
    },
  ),
  // 37
  ...ab(
    T.tengs,
    2,
    "Tengsizlik berilgan: $\\log_{0{,}5}(x^2 - 5x + 6) \\ge -1$.",
    {
      q: "Tengsizlikning butun yechimlari yig'indisini toping.",
      ans: '5',
      exp: "Asos $0{,}5 < 1$, shuning uchun tengsizlik $0 < x^2 - 5x + 6 \\le 2$ ga teng kuchli. $x^2 - 5x + 6 > 0$ dan $x < 2$ yoki $x > 3$; $x^2 - 5x + 4 \\le 0$ dan $1 \\le x \\le 4$. Yechim $[1; 2) \\cup (3; 4]$, butun yechimlar 1 va 4, yig'indisi $5$.",
    },
    {
      q: "Tengsizlik yechimlari to'plami ikkita oraliqdan iborat. Shu oraliqlar uzunliklari yig'indisini toping.",
      ans: '2',
      difficulty: 3,
      exp: "Yechim $[1; 2) \\cup (3; 4]$ ekanini topamiz: aniqlanish sohasi $x < 2$ yoki $x > 3$, logarifmik tengsizlikdan esa $x^2 - 5x + 4 \\le 0$, ya'ni $[1; 4]$. Har bir oraliqning uzunligi 1 ga teng, yig'indi $2$.",
    },
  ),
  // 38
  ...ab(
    T.func,
    1,
    "$f(x) = \\frac{2x + 1}{x - 1}$ funksiya berilgan.",
    {
      q: "$f^{-1}(3)$ ni, ya'ni $f(x) = 3$ bo'ladigan $x$ ni toping.",
      ans: '4',
      exp: "$\\frac{2x + 1}{x - 1} = 3$ tenglamani yechamiz: $2x + 1 = 3x - 3$, $x = 4$. Demak, $f(4) = 3$ va $f^{-1}(3) = 4$.",
    },
    {
      q: "Funksiya qabul qilmaydigan yagona qiymatni toping.",
      ans: '2',
      difficulty: 3,
      exp: "$y = \\frac{2x + 1}{x - 1}$ dan $x$ ni ifodalaymiz: $yx - y = 2x + 1$, $x(y - 2) = y + 1$, $x = \\frac{y + 1}{y - 2}$. Bu ifoda $y = 2$ da ma'noga ega emas, demak funksiya 2 qiymatini qabul qilmaydi ($y = 2$ — gorizontal asimptota).",
    },
  ),
  // 39
  ...ab(
    T.hosila,
    1,
    "$f(x) = x^3 - 3x^2 - 9x + 4$ funksiya berilgan.",
    {
      q: "Funksiyaning minimum nuqtasini toping.",
      ans: '3',
      exp: "Hosilani topib, ko'paytuvchilarga ajratamiz: $f'(x) = 3x^2 - 6x - 9 = 3(x - 3)(x + 1)$, kritik nuqtalar $-1$ va $3$. Hosila $x = 3$ nuqtadan o'tishda ishorasini minusdan plyusga o'zgartiradi, ya'ni funksiya kamayishdan o'sishga o'tadi. Shuning uchun $x = 3$ minimum nuqta ($x = -1$ esa maksimum nuqta).",
    },
    {
      q: "Funksiyaning $[-2; 4]$ kesmadagi eng katta qiymatini toping.",
      ans: '9',
      difficulty: 3,
      exp: "Kritik nuqtalar $-1$ va $3$ kesmaga tegishli. Qiymatlarni hisoblaymiz: $f(-2) = 2$, $f(-1) = 9$, $f(3) = -23$, $f(4) = -16$. Eng katta qiymat $9$.",
    },
  ),
  // 40
  ...ab(
    T.hosila,
    2,
    "$y = x^2 - 2x + 3$ parabolaga abssissasi $x_0 = 2$ bo'lgan nuqtada urinma o'tkazilgan.",
    {
      q: "Urinmaning Oy o'qi bilan kesishish nuqtasi ordinatasini toping.",
      ans: '-1',
      exp: "$y(2) = 4 - 4 + 3 = 3$, $y'(x) = 2x - 2$, $y'(2) = 2$. Urinma tenglamasi $y = 3 + 2(x - 2) = 2x - 1$. $x = 0$ da $y = -1$.",
    },
    {
      q: "Parabola, urinma va Oy o'qi bilan chegaralangan figura yuzi $S$ ga teng. $3S$ ni toping.",
      ans: '8',
      difficulty: 3,
      exp: "Urinma $y = 2x - 1$, figura $x = 0$ dan $x = 2$ gacha. $S = \\int_0^2 \\big(x^2 - 2x + 3 - (2x - 1)\\big)dx = \\int_0^2 (x - 2)^2 dx = \\frac{(x - 2)^3}{3}\\Big|_0^2 = \\frac{8}{3}$. Demak, $3S = 8$.",
    },
  ),
  // 41
  ...ab(
    T.plan,
    1,
    "ABCD parallelogrammda $AB = 8$, $AD = 12$, $\\angle A = 60^\\circ$.",
    {
      q: "Parallelogramm yuzi $S$ ga teng. $\\frac{S}{\\sqrt{3}}$ ni toping.",
      ans: '48',
      exp: "Parallelogramm yuzi $S = AB \\cdot AD \\cdot \\sin A = 8 \\cdot 12 \\cdot \\frac{\\sqrt{3}}{2} = 48\\sqrt{3}$. Demak, $\\frac{S}{\\sqrt{3}} = 48$.",
    },
    {
      q: "BD diagonal kvadratini toping.",
      ans: '112',
      difficulty: 2,
      exp: "BD diagonal ABD uchburchakda A burchakka qarshi yotadi, shuning uchun kosinuslar teoremasini qo'llaymiz. $BD^2 = AB^2 + AD^2 - 2 \\cdot AB \\cdot AD \\cdot \\cos 60^\\circ = 64 + 144 - 2 \\cdot 8 \\cdot 12 \\cdot \\frac{1}{2}$. Hisoblasak, $BD^2 = 208 - 96 = 112$.",
    },
  ),
  // 42
  ...ab(
    T.plan,
    2,
    "Teng yonli uchburchakning asosi 24 ga, yon tomoni 13 ga teng.",
    {
      q: "Uchburchak yuzini toping.",
      ans: '60',
      exp: "Asosga tushirilgan balandlik asosni teng ikkiga bo'ladi: $h = \\sqrt{13^2 - 12^2} = 5$. Yuza $S = \\frac{24 \\cdot 5}{2} = 60$.",
    },
    {
      q: "Uchburchakka ichki chizilgan aylana radiusini toping.",
      ans: '2.4',
      difficulty: 3,
      exp: "Yarim perimetr $p = \\frac{13 + 13 + 24}{2} = 25$. Ichki chizilgan aylana radiusi $r = \\frac{S}{p} = \\frac{60}{25} = 2{,}4$.",
    },
  ),
  // 43
  ...ab(
    T.stereo,
    1,
    "Konusning yasovchisi 10 ga, asos radiusi 6 ga teng.",
    {
      q: "Konus balandligini toping.",
      ans: '8',
      exp: "Konusning balandligi, asos radiusi va yasovchisi to'g'ri burchakli uchburchak hosil qiladi, yasovchi — gipotenuza. Pifagor teoremasi bo'yicha $h = \\sqrt{10^2 - 6^2} = \\sqrt{64}$. Demak, konus balandligi 8 ga teng.",
    },
    {
      q: "Konus hajmi $V$ ga teng. $\\frac{V}{\\pi}$ ni toping.",
      ans: '96',
      difficulty: 3,
      exp: "Balandlik $h = 8$. Hajm $V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot 36 \\cdot 8 = 96\\pi$, demak $\\frac{V}{\\pi} = 96$.",
    },
  ),
  // 44
  ...ab(
    T.stereo,
    1,
    "To'g'ri burchakli parallelepipedning o'lchamlari 2, 3 va 6 ga teng.",
    {
      q: "Parallelepiped diagonalini toping.",
      ans: '7',
      exp: "To'g'ri burchakli parallelepiped diagonalining kvadrati uning uchta o'lchami kvadratlari yig'indisiga teng: $d^2 = a^2 + b^2 + c^2$. O'lchamlarni qo'yamiz: $d^2 = 4 + 9 + 36 = 49$. Demak, diagonal $d = 7$.",
    },
    {
      q: "Parallelepipedga tashqi chizilgan shar sirti $S$ ga teng. $\\frac{S}{\\pi}$ ni toping.",
      ans: '49',
      difficulty: 3,
      exp: "Tashqi chizilgan sharning diametri parallelepiped diagonaliga teng: $2R = 7$, $R = 3{,}5$. Shar sirti $S = 4\\pi R^2 = 4\\pi \\cdot 12{,}25 = 49\\pi$, demak $\\frac{S}{\\pi} = 49$.",
    },
  ),
  // 45
  ...ab(
    T.ehtimol,
    1,
    "Ikkita o'yin kubigi (oq va qora) bir vaqtda tashlandi.",
    {
      q: "Tushgan ochkolar yig'indisi 8 ga teng bo'ladigan natijalar sonini toping.",
      ans: '5',
      exp: "Yig'indi 8 ni beradigan juftliklar (oq; qora): (2; 6), (3; 5), (4; 4), (5; 3), (6; 2). Kubiklar farqlanadi, shuning uchun natijalar soni $5$.",
    },
    {
      q: "Tushgan ochkolar ko'paytmasi juft son bo'lish ehtimolini toping. Javobni o'nli kasr ko'rinishida yozing.",
      ans: '0.75',
      difficulty: 2,
      exp: "Ko'paytma toq bo'lishi uchun ikkala son toq bo'lishi kerak: $3 \\cdot 3 = 9$ ta natija, ehtimoli $\\frac{9}{36} = 0{,}25$. Qarama-qarshi hodisa ehtimoli $1 - 0{,}25 = 0{,}75$.",
    },
  ),
];

// ───────────────────────────── Mock #4 ─────────────────────────────

const mock4: SeedQuestion[] = [
  // 1
  mc(
    T.son,
    2,
    "Bekatdan uchta avtobus soat 7:00 da bir vaqtda jo'nadi. Birinchi avtobus bekatga har 18 daqiqada, ikkinchisi har 24 daqiqada, uchinchisi har 30 daqiqada qaytib keladi. Uchala avtobus bekatda eng kamida qancha vaqtdan keyin yana birga bo'ladi?",
    ['6 soatdan keyin', '3 soatdan keyin', '12 soatdan keyin', '72 daqiqadan keyin'],
    "Izlanayotgan vaqt 18, 24 va 30 sonlarining EKUK iga teng. $18 = 2 \\cdot 3^2$, $24 = 2^3 \\cdot 3$, $30 = 2 \\cdot 3 \\cdot 5$, demak EKUK $= 2^3 \\cdot 3^2 \\cdot 5 = 360$ daqiqa, ya'ni 6 soat.",
  ),
  // 2
  mc(
    T.son,
    2,
    "Hisoblang: $|3 - \\sqrt{10}| + |\\sqrt{10} - 4|$",
    ['1', '$2\\sqrt{10} - 7$', '7', '$7 - 2\\sqrt{10}$'],
    "$3 < \\sqrt{10} < 4$, chunki $9 < 10 < 16$. Shuning uchun $|3 - \\sqrt{10}| = \\sqrt{10} - 3$, $|\\sqrt{10} - 4| = 4 - \\sqrt{10}$. Yig'indi $\\sqrt{10} - 3 + 4 - \\sqrt{10} = 1$.",
  ),
  // 3
  mc(
    T.ifoda,
    1,
    "Ifodani soddalashtiring: $(2x - 3)(2x + 3) - 4x^2$",
    ['$-9$', '$9$', '$8x^2 - 9$', '$-12x$'],
    "Kvadratlar ayirmasi formulasi: $(2x - 3)(2x + 3) = 4x^2 - 9$. U holda $4x^2 - 9 - 4x^2 = -9$.",
  ),
  // 4
  mc(
    T.ifoda,
    1,
    "Ko'paytuvchilarga ajrating: $a^3 - 27$",
    ['$(a - 3)(a^2 + 3a + 9)$', '$(a - 3)(a^2 - 3a + 9)$', '$(a - 3)(a^2 + 6a + 9)$', '$(a + 3)(a^2 - 3a + 9)$'],
    "Kublar ayirmasi formulasi: $a^3 - b^3 = (a - b)(a^2 + ab + b^2)$. $b = 3$ da $a^3 - 27 = (a - 3)(a^2 + 3a + 9)$. Ikkinchi qavsdagi o'rta had «to'liq bo'lmagan kvadrat»: $3a$, $6a$ emas.",
  ),
  // 5
  mc(
    T.ifoda,
    1,
    "Soddalashtiring: $\\frac{(a^3)^4 \\cdot a^{-5}}{a^6}$",
    ['$a$', '$a^{-4}$', '$a^{11}$', '$a^2$'],
    "Darajani darajaga ko'tarishda ko'rsatkichlar ko'paytiriladi: $(a^3)^4 = a^{12}$. So'ng $a^{12} \\cdot a^{-5} : a^6 = a^{12 - 5 - 6} = a$.",
  ),
  // 6
  mc(
    T.ifoda,
    2,
    "Kasr maxrajini irratsionallikdan qutqaring: $\\frac{4}{\\sqrt{7} - \\sqrt{3}}$",
    ['$\\sqrt{7} + \\sqrt{3}$', '$\\sqrt{7} - \\sqrt{3}$', '$4(\\sqrt{7} + \\sqrt{3})$', '$\\frac{\\sqrt{7} + \\sqrt{3}}{2}$'],
    "Surat va maxrajni qo'shma ifoda $\\sqrt{7} + \\sqrt{3}$ ga ko'paytiramiz: maxraj $7 - 3 = 4$ bo'ladi. Natija $\\frac{4(\\sqrt{7} + \\sqrt{3})}{4} = \\sqrt{7} + \\sqrt{3}$.",
  ),
  // 7
  mc(
    T.prog,
    2,
    "Arifmetik progressiyada $a_3 + a_7 = 26$. Progressiyaning dastlabki to'qqizta hadi yig'indisini toping.",
    ['117', '234', '104', '130'],
    "Arifmetik progressiyada $a_3 + a_7 = 2a_5$, shuning uchun $a_5 = 13$. $S_9 = \\frac{a_1 + a_9}{2} \\cdot 9$ va $a_1 + a_9 = 2a_5 = 26$, demak $S_9 = 13 \\cdot 9 = 117$.",
  ),
  // 8
  mc(
    T.trig,
    2,
    "$\\cos\\alpha = -0{,}6$ va $\\frac{\\pi}{2} < \\alpha < \\pi$ bo'lsa, $\\text{tg}\\,\\alpha$ ni toping.",
    ['$-\\frac{4}{3}$', '$\\frac{4}{3}$', '$-\\frac{3}{4}$', '$\\frac{3}{4}$'],
    "Ikkinchi chorakda sinus musbat: $\\sin\\alpha = \\sqrt{1 - 0{,}36} = 0{,}8$. Tangens $\\text{tg}\\,\\alpha = \\frac{0{,}8}{-0{,}6} = -\\frac{4}{3}$; ikkinchi chorakda tangens manfiy.",
  ),
  // 9
  mc(
    T.log,
    1,
    "Hisoblang: $8^{\\frac{2}{3}} + 16^{-\\frac{1}{4}}$",
    ['$4{,}5$', '$6$', '$2{,}5$', '$3{,}5$'],
    "$8^{\\frac{2}{3}} = (\\sqrt[3]{8})^2 = 2^2 = 4$, $16^{-\\frac{1}{4}} = \\frac{1}{\\sqrt[4]{16}} = \\frac{1}{2}$. Yig'indi $4 + 0{,}5 = 4{,}5$.",
  ),
  // 10
  mc(
    T.ifoda,
    2,
    "Ifodani soddalashtiring: $\\frac{a}{a - b} - \\frac{b}{a + b} - \\frac{2ab}{a^2 - b^2}$",
    ['$\\frac{a - b}{a + b}$', '$\\frac{a + b}{a - b}$', '$1$', '$\\frac{a^2 + b^2}{a^2 - b^2}$'],
    "Umumiy maxraj $a^2 - b^2$: surat $a(a + b) - b(a - b) - 2ab = a^2 - 2ab + b^2 = (a - b)^2$. Kasr $\\frac{(a - b)^2}{(a - b)(a + b)} = \\frac{a - b}{a + b}$.",
  ),
  // 11
  mc(
    T.log,
    2,
    "Hisoblang: $\\log_6 2 + \\log_6 18 + \\log_2 \\log_3 81$",
    ['4', '2', '3', '6'],
    "$\\log_6 2 + \\log_6 18 = \\log_6 36 = 2$. Ichki logarifm $\\log_3 81 = 4$, so'ng $\\log_2 4 = 2$. Yig'indi $2 + 2 = 4$.",
  ),
  // 12
  mc(
    T.trig,
    2,
    "Hisoblang: $\\sin^2 75^\\circ - \\cos^2 75^\\circ$",
    ['$\\frac{\\sqrt{3}}{2}$', '$-\\frac{\\sqrt{3}}{2}$', '$\\frac{1}{2}$', '$1$'],
    "$\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$ formulasidan $\\sin^2 75^\\circ - \\cos^2 75^\\circ = -\\cos 150^\\circ$. $\\cos 150^\\circ = -\\frac{\\sqrt{3}}{2}$, demak ifoda $\\frac{\\sqrt{3}}{2}$ ga teng.",
  ),
  // 13
  mc(
    T.ifoda,
    3,
    "Agar $a - b = 3$ va $ab = 4$ bo'lsa, $a^3 - b^3$ ning qiymatini toping.",
    ['63', '51', '27', '$-9$'],
    "$a^3 - b^3 = (a - b)(a^2 + ab + b^2)$. $a^2 + b^2 = (a - b)^2 + 2ab = 9 + 8 = 17$, demak $a^2 + ab + b^2 = 21$. Natija $3 \\cdot 21 = 63$. Tekshiruv: $(a - b)^3 + 3ab(a - b) = 27 + 36 = 63$.",
  ),
  // 14
  mc(
    T.teng,
    1,
    "Tenglamani yeching: $\\frac{x - 1}{3} - \\frac{x + 2}{4} = 1$",
    ['22', '10', '14', '$-2$'],
    "Ikkala tomonni 12 ga ko'paytiramiz: $4(x - 1) - 3(x + 2) = 12$, ya'ni $4x - 4 - 3x - 6 = 12$. Bundan $x - 10 = 12$, $x = 22$.",
  ),
  // 15
  mc(
    T.teng,
    2,
    "Tenglama ildizlari ko'paytmasini toping: $|x - 3| + |x + 1| = 6$",
    ['$-8$', '$2$', '$8$', '$-6$'],
    "Uch oraliqni qaraymiz. $x \\ge 3$ da $2x - 2 = 6$, $x = 4$. $x \\le -1$ da $-2x + 2 = 6$, $x = -2$. $-1 < x < 3$ da chap tomon $4 \\ne 6$. Ildizlar $4$ va $-2$, ko'paytmasi $-8$.",
  ),
  // 16
  mc(
    T.tengs,
    1,
    "Tengsizlikning butun yechimlari sonini toping: $x^2 - 2x - 15 < 0$",
    ['7', '9', '8', '6'],
    "$x^2 - 2x - 15 = (x - 5)(x + 3)$, tengsizlik yechimi $(-3; 5)$. Bu oraliqdagi butun sonlar: $-2, -1, 0, 1, 2, 3, 4$, jami 7 ta. Uchlari qat'iy tengsizlik tufayli kirmaydi.",
  ),
  // 17
  mc(
    T.teng,
    2,
    "Tenglamani yeching: $\\frac{3}{x - 1} + \\frac{2}{x + 1} = \\frac{6}{x^2 - 1}$",
    ["yechimi yo'q", '1', '$-1$', '$\\frac{7}{5}$'],
    "Aniqlanish sohasi: $x \\ne \\pm 1$. Umumiy maxrajga ko'paytiramiz: $3(x + 1) + 2(x - 1) = 6$, ya'ni $5x + 1 = 6$, $x = 1$. Lekin $x = 1$ sohaga kirmaydi, shuning uchun tenglamaning yechimi yo'q.",
  ),
  // 18
  mc(
    T.tengs,
    2,
    "Tengsizlikni yeching: $\\left(\\frac{1}{2}\\right)^{x^2 - 2x} \\ge \\frac{1}{8}$",
    ['$[-1; 3]$', '$(-\\infty; -1] \\cup [3; +\\infty)$', '$[-3; 1]$', '$(-1; 3)$'],
    "$\\frac{1}{8} = \\left(\\frac{1}{2}\\right)^3$. Asos $\\frac{1}{2} < 1$, shuning uchun ishora almashadi: $x^2 - 2x \\le 3$, ya'ni $(x - 3)(x + 1) \\le 0$. Yechim $[-1; 3]$.",
  ),
  // 19
  mc(
    T.teng,
    3,
    "$2\\cos^2 x + 3\\sin x - 3 = 0$ tenglamaning $[0; 2\\pi]$ kesmadagi ildizlari sonini toping.",
    ['3', '2', '4', '1'],
    "$\\cos^2 x = 1 - \\sin^2 x$ almashtirish bilan $2\\sin^2 x - 3\\sin x + 1 = 0$, bundan $\\sin x = 1$ yoki $\\sin x = \\frac{1}{2}$. Kesmada $\\sin x = 1$ dan $x = \\frac{\\pi}{2}$, $\\sin x = \\frac{1}{2}$ dan $x = \\frac{\\pi}{6}$ va $x = \\frac{5\\pi}{6}$. Jami 3 ta ildiz.",
  ),
  // 20
  mc(
    T.func,
    1,
    "Quyidagi funksiyalardan qaysi biri toq?",
    ['$y = x^3 - \\sin x$', '$y = x^2 + \\cos x$', '$y = x^3 + 1$', '$y = |x| - x^2$'],
    "Toq funksiya uchun $f(-x) = -f(x)$. $(-x)^3 - \\sin(-x) = -x^3 + \\sin x = -(x^3 - \\sin x)$, demak $y = x^3 - \\sin x$ toq. $x^2 + \\cos x$ va $|x| - x^2$ juft, $x^3 + 1$ esa juft ham, toq ham emas.",
  ),
  // 21
  mc(
    T.func,
    1,
    "$y = 3 - 2\\sin x$ funksiyaning qiymatlar sohasini toping.",
    ['$[1; 5]$', '$[-2; 2]$', '$[3; 5]$', '$[-1; 5]$'],
    "$-1 \\le \\sin x \\le 1$, demak $-2 \\le -2\\sin x \\le 2$. Har tomonga 3 qo'shamiz: $1 \\le 3 - 2\\sin x \\le 5$. Qiymatlar sohasi $[1; 5]$.",
  ),
  // 22
  mc(
    T.hosila,
    2,
    "$f(x) = x^3 - 12x$ funksiyaning kamayish oralig'ini toping.",
    ['$[-2; 2]$', '$(-\\infty; -2]$', '$[2; +\\infty)$', '$[-2\\sqrt{3}; 2\\sqrt{3}]$'],
    "$f'(x) = 3x^2 - 12 = 3(x - 2)(x + 2)$. Funksiya $f'(x) \\le 0$ bo'lgan oraliqda kamayadi: $-2 \\le x \\le 2$. $\\pm 2\\sqrt{3}$ — funksiyaning nollari, hosilaniki emas.",
  ),
  // 23
  mc(
    T.hosila,
    2,
    "$f(x) = 6x^2 - 4x + 1$ funksiyaning grafigi $M(1; 5)$ nuqtadan o'tuvchi boshlang'ich funksiyasini toping.",
    ['$F(x) = 2x^3 - 2x^2 + x + 4$', '$F(x) = 2x^3 - 2x^2 + x + 5$', '$F(x) = 3x^3 - 2x^2 + x + 3$', '$F(x) = 2x^3 - 4x^2 + x + 6$'],
    "Boshlang'ich funksiyalarning umumiy ko'rinishi $F(x) = 2x^3 - 2x^2 + x + C$. $F(1) = 2 - 2 + 1 + C = 5$ shartidan $C = 4$. Boshqa variantlarning hosilasi $f(x)$ ga teng emas yoki ular M nuqtadan o'tmaydi.",
  ),
  // 24
  mc(
    T.plan,
    1,
    "Uchburchakning burchaklari $2 : 3 : 4$ kabi nisbatda. Uchburchakning eng katta burchagini toping.",
    ['$80^\\circ$', '$60^\\circ$', '$90^\\circ$', '$100^\\circ$'],
    "Burchaklarni $2k$, $3k$, $4k$ deb olamiz: $9k = 180^\\circ$, $k = 20^\\circ$. Eng katta burchak $4k = 80^\\circ$.",
  ),
  // 25
  mc(
    T.plan,
    2,
    "ABC uchburchakda D nuqta AB tomonda, E nuqta BC tomonda yotadi va $DE \\parallel AC$. $BD = 4$, $DA = 6$, $DE = 6$ bo'lsa, AC ni toping.",
    ['15', '9', '10', '12'],
    "$DE \\parallel AC$ bo'lgani uchun DBE va ABC uchburchaklar o'xshash: $\\frac{DE}{AC} = \\frac{BD}{BA} = \\frac{4}{10}$. Bundan $AC = \\frac{6 \\cdot 10}{4} = 15$.",
  ),
  // 26
  mc(
    T.plan,
    1,
    "Aylanadan tashqaridagi nuqtadan aylanaga urinma va kesuvchi o'tkazilgan. Urinma kesmasi 12 ga, kesuvchining tashqi qismi 8 ga teng. Kesuvchining aylana ichidagi qismini toping.",
    ['10', '18', '4', '6'],
    "Urinma va kesuvchi haqidagi teorema: $12^2 = 8 \\cdot (8 + x)$, bu yerda $x$ — ichki qism. $144 = 64 + 8x$, $x = 10$. 18 esa butun kesuvchining uzunligi.",
  ),
  // 27
  mc(
    T.plan,
    1,
    "$A(-1; 3)$ va $B(5; -5)$ nuqtalar berilgan. AB kesma o'rtasidan $C(6; 2)$ nuqtagacha bo'lgan masofani toping.",
    ['5', '10', '7', '$\\sqrt{13}$'],
    "AB kesma o'rtasi $M\\left(\\frac{-1 + 5}{2}; \\frac{3 - 5}{2}\\right) = M(2; -1)$. Masofa $MC = \\sqrt{(6 - 2)^2 + (2 + 1)^2} = \\sqrt{25} = 5$. 10 esa AB kesma uzunligi.",
  ),
  // 28
  mc(
    T.plan,
    3,
    "To'g'ri burchakli uchburchakka ichki chizilgan aylana gipotenuzaga urinish nuqtasida uni uzunliklari 4 va 6 ga teng kesmalarga ajratadi. Uchburchak yuzini toping.",
    ['24', '48', '20', '30'],
    "Ichki aylana radiusini $r$ desak, katetlar $4 + r$ va $6 + r$, gipotenuza 10. Pifagor teoremasi: $(4 + r)^2 + (6 + r)^2 = 100$, ya'ni $r^2 + 10r - 24 = 0$, $r = 2$. Katetlar 6 va 8, yuza $\\frac{6 \\cdot 8}{2} = 24$.",
  ),
  // 29
  mc(
    T.stereo,
    2,
    "To'g'ri prizmaning asosi katetlari 6 va 8 ga teng to'g'ri burchakli uchburchak, prizmaning balandligi 10 ga teng. Prizmaning to'la sirtini toping.",
    ['288', '240', '264', '336'],
    "Asos gipotenuzasi $\\sqrt{36 + 64} = 10$, asos perimetri $24$. Yon sirt $24 \\cdot 10 = 240$, bitta asos yuzi $\\frac{6 \\cdot 8}{2} = 24$. To'la sirt $240 + 2 \\cdot 24 = 288$.",
  ),
  // 30
  mc(
    T.stereo,
    3,
    "Shar markazidan 6 ga teng masofada o'tkazilgan tekislik bilan kesilgan. Kesim yuzi $64\\pi$ ga teng. Shar sirtini toping.",
    ['$400\\pi$', '$100\\pi$', '$\\frac{4000\\pi}{3}$', '$256\\pi$'],
    "Kesim — radiusi $r$ bo'lgan doira: $\\pi r^2 = 64\\pi$, $r = 8$. Shar radiusi $R = \\sqrt{r^2 + d^2} = \\sqrt{64 + 36} = 10$. Shar sirti $4\\pi R^2 = 400\\pi$.",
  ),
  // 31
  mc(
    T.ehtimol,
    2,
    "Ma'lumotlar qatori berilgan: 4, 7, 2, 9, 7, 3, 10, 6. Qatorning medianasi va modasi yig'indisini toping.",
    ['$13{,}5$', '$13$', '$14$', '$12{,}5$'],
    "Qatorni tartiblaymiz: 2, 3, 4, 6, 7, 7, 9, 10. Hadlar soni juft, mediana o'rtadagi ikki son o'rta arifmetigi: $\\frac{6 + 7}{2} = 6{,}5$. Moda — eng ko'p uchraydigan son, 7. Yig'indi $13{,}5$.",
  ),
  // 32
  mc(
    T.ehtimol,
    3,
    "Merganning bitta o'q uzishda nishonga tegish ehtimoli $0{,}8$ ga teng. U 3 marta o'q uzdi. Nishonga kamida 2 marta tegish ehtimolini toping.",
    ['$0{,}896$', '$0{,}384$', '$0{,}512$', '$0{,}64$'],
    "Aynan 2 marta tegish ehtimoli $C_3^2 \\cdot 0{,}8^2 \\cdot 0{,}2 = 3 \\cdot 0{,}64 \\cdot 0{,}2 = 0{,}384$. Uch marta tegish ehtimoli $0{,}8^3 = 0{,}512$. Kamida 2 marta: $0{,}384 + 0{,}512 = 0{,}896$.",
  ),
  // 33
  match(
    T.plan,
    2,
    "Shakllarni ularga tashqi chizilgan aylana radiuslari bilan moslashtiring.",
    [
      "Tomoni 6 ga teng kvadrat",
      "Katetlari 6 va 8 ga teng to'g'ri burchakli uchburchak",
      "Tomoni 6 ga teng muntazam oltiburchak",
      "Tomoni 6 ga teng teng tomonli uchburchak",
    ],
    ['5', '$2\\sqrt{3}$', '$3\\sqrt{2}$', '6', '$3\\sqrt{3}$'],
    { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
    "Kvadratda $R$ diagonalning yarmi: $\\frac{6\\sqrt{2}}{2} = 3\\sqrt{2}$. To'g'ri burchakli uchburchakda $R$ gipotenuzaning yarmi: $\\frac{10}{2} = 5$. Muntazam oltiburchakda $R$ tomonga teng: 6. Teng tomonli uchburchakda $R = \\frac{a}{\\sqrt{3}} = 2\\sqrt{3}$. $3\\sqrt{3}$ ortiqcha.",
  ),
  // 34
  match(
    T.stereo,
    2,
    "Jismlarni ko'rsatilgan sirtlarining yuzlari bilan moslashtiring.",
    [
      "Asos radiusi 4 ga, yasovchisi 5 ga teng konusning yon sirti",
      "Radiusi 3 ga teng sharning sirti",
      "Asos radiusi 2 ga, balandligi 6 ga teng silindrning yon sirti",
    ],
    ['$24\\pi$', '$20\\pi$', '$36\\pi$', '$12\\pi$', '$40\\pi$'],
    { '1': 'B', '2': 'C', '3': 'A' },
    "Konus yon sirti $\\pi r l = \\pi \\cdot 4 \\cdot 5 = 20\\pi$. Shar sirti $4\\pi R^2 = 36\\pi$. Silindr yon sirti $2\\pi r h = 2\\pi \\cdot 2 \\cdot 6 = 24\\pi$. $12\\pi$ va $40\\pi$ formulalardagi 2 ko'paytuvchini noto'g'ri olishdan hosil bo'ladi.",
  ),
  // 35
  match(
    T.plan,
    3,
    "To'g'ri burchakli uchburchakning katetlari 15 va 20 ga teng. Uning elementlarini qiymatlari bilan moslashtiring.",
    [
      "Gipotenuzaga tushirilgan balandlik",
      "Ichki chizilgan aylana radiusi",
      "Gipotenuzaga tushirilgan mediana",
      "Kichik katetning gipotenuzadagi proyeksiyasi",
    ],
    ['5', '9', '12', '$12{,}5$', '16'],
    { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
    "Gipotenuza $\\sqrt{225 + 400} = 25$. Balandlik $h = \\frac{15 \\cdot 20}{25} = 12$. Ichki radius $r = \\frac{15 + 20 - 25}{2} = 5$. Gipotenuzaga mediana uning yarmi: $12{,}5$. Kichik katet proyeksiyasi $\\frac{15^2}{25} = 9$ (katta katetniki 16 — ortiqcha).",
  ),
  // 36
  ...ab(
    T.teng,
    1,
    "$x^2 - 6x + a = 0$ tenglama berilgan, bu yerda $a$ — parametr.",
    {
      q: "Tenglamaning ildizlaridan biri 2 ga teng. Ikkinchi ildizini toping.",
      ans: '4',
      exp: "Viyet teoremasiga ko'ra $x_1 + x_2 = 6$. Bitta ildiz 2 bo'lsa, ikkinchisi $6 - 2 = 4$ (bunda $a = 8$).",
    },
    {
      q: "Tenglama ildizlari kvadratlarining yig'indisi 20 ga teng bo'ladigan $a$ ning qiymatini toping.",
      ans: '8',
      difficulty: 3,
      exp: "$x_1^2 + x_2^2 = (x_1 + x_2)^2 - 2x_1x_2 = 36 - 2a$. $36 - 2a = 20$ dan $a = 8$. Tekshiramiz: diskriminant $36 - 32 = 4 > 0$, ildizlar mavjud (2 va 4).",
    },
  ),
  // 37
  ...ab(
    T.tengs,
    2,
    "Tengsizlik berilgan: $\\frac{x^2 - 9}{x^2 - 4x} \\ge 0$.",
    {
      q: "Tengsizlikning $[-5; 5]$ kesmadagi butun yechimlari sonini toping.",
      ans: '7',
      exp: "$\\frac{(x - 3)(x + 3)}{x(x - 4)} \\ge 0$. Oraliqlar usuli: nollar $-3$ va $3$ (kiradi), $0$ va $4$ (kirmaydi). Yechim $(-\\infty; -3] \\cup (0; 3] \\cup (4; +\\infty)$. $[-5; 5]$ dagi butun yechimlar: $-5, -4, -3, 1, 2, 3, 5$ — jami 7 ta.",
    },
    {
      q: "Tengsizlikni qanoatlantirmaydigan barcha butun sonlar yig'indisini toping.",
      ans: '1',
      difficulty: 3,
      exp: "Yechim $(-\\infty; -3] \\cup (0; 3] \\cup (4; +\\infty)$, demak tengsizlikni qanoatlantirmaydigan sonlar $(-3; 0] \\cup (3; 4]$ ga tegishli (0 va 4 da kasr ma'noga ega emas). Bu yerdagi butun sonlar: $-2, -1, 0, 4$, yig'indisi $1$.",
    },
  ),
  // 38
  ...ab(
    T.func,
    1,
    "$y = -x^2 + 4x + 5$ funksiya berilgan.",
    {
      q: "Funksiyaning eng katta qiymatini toping.",
      ans: '9',
      exp: "Bosh koeffitsient manfiy, shuning uchun parabola tarmoqlari pastga yo'nalgan va eng katta qiymat parabola uchida erishiladi. Uchning abssissasi $x_0 = -\\frac{4}{2 \\cdot (-1)} = 2$. Funksiya qiymati $y(2) = -4 + 8 + 5 = 9$, bu eng katta qiymat.",
    },
    {
      q: "Parabolaning uchi va uning Ox o'qi bilan kesishish nuqtalari uchburchak hosil qiladi. Shu uchburchak yuzini toping.",
      ans: '27',
      difficulty: 3,
      exp: "$-x^2 + 4x + 5 = 0$ dan $x = -1$ va $x = 5$, asos uzunligi 6. Parabola uchi $(2; 9)$, balandlik 9. Uchburchak yuzi $\\frac{6 \\cdot 9}{2} = 27$.",
    },
  ),
  // 39
  ...ab(
    T.hosila,
    2,
    "Moddiy nuqta $s(t) = t^3 - 6t^2 + 15t$ qonuniyat bo'yicha to'g'ri chiziqli harakatlanmoqda ($s$ — metrlarda, $t$ — sekundlarda).",
    {
      q: "Nuqtaning $t = 3$ s paytdagi tezligini toping (m/s da).",
      ans: '6',
      exp: "Tezlik — yo'lning hosilasi: $v(t) = s'(t) = 3t^2 - 12t + 15$. $v(3) = 27 - 36 + 15 = 6$ m/s.",
    },
    {
      q: "Harakat davomida nuqta tezligining eng kichik qiymatini toping (m/s da).",
      ans: '3',
      difficulty: 2,
      exp: "$v(t) = 3t^2 - 12t + 15$ — tarmoqlari yuqoriga yo'nalgan parabola. $v'(t) = 6t - 12 = 0$ dan $t = 2$ s (tezlanish nolga teng). $v(2) = 12 - 24 + 15 = 3$ m/s.",
    },
  ),
  // 40
  ...ab(
    T.hosila,
    1,
    "$y = 4x - x^2$ parabola va $y = x$ to'g'ri chiziq berilgan.",
    {
      q: "Parabolaga abssissasi $x_0 = 1$ bo'lgan nuqtada o'tkazilgan urinmaning burchak koeffitsientini toping.",
      ans: '2',
      exp: "Hosilaning geometrik ma'nosi: urinmaning burchak koeffitsienti hosilaning urinish nuqtasidagi qiymatiga teng. Hosila $y' = 4 - 2x$. $x_0 = 1$ da $y'(1) = 4 - 2 = 2$, demak burchak koeffitsienti 2.",
    },
    {
      q: "Parabola va to'g'ri chiziq bilan chegaralangan figura yuzini toping.",
      ans: '4.5',
      difficulty: 3,
      exp: "Kesishish nuqtalari: $4x - x^2 = x$, $x(3 - x) = 0$, $x = 0$ va $x = 3$. Yuza $S = \\int_0^3 (3x - x^2)\\,dx = \\left(\\frac{3x^2}{2} - \\frac{x^3}{3}\\right)\\Big|_0^3 = 13{,}5 - 9 = 4{,}5$.",
    },
  ),
  // 41
  ...ab(
    T.plan,
    2,
    "ABC uchburchakda $AB = 5$, $AC = 8$, $\\angle A = 60^\\circ$.",
    {
      q: "BC tomonni toping.",
      ans: '7',
      exp: "BC tomon A burchakka qarshi yotadi, shuning uchun kosinuslar teoremasini qo'llaymiz: $BC^2 = AB^2 + AC^2 - 2 \\cdot AB \\cdot AC \\cdot \\cos 60^\\circ$. Qiymatlarni qo'yamiz: $BC^2 = 25 + 64 - 2 \\cdot 5 \\cdot 8 \\cdot \\frac{1}{2} = 49$. Demak, $BC = 7$.",
    },
    {
      q: "Uchburchakka ichki chizilgan aylana radiusi $r$ ga teng. $r^2$ ni toping.",
      ans: '3',
      difficulty: 3,
      exp: "Yuza $S = \\frac{1}{2} \\cdot 5 \\cdot 8 \\cdot \\sin 60^\\circ = 10\\sqrt{3}$. $BC = 7$, yarim perimetr $p = \\frac{5 + 8 + 7}{2} = 10$. $r = \\frac{S}{p} = \\sqrt{3}$, demak $r^2 = 3$.",
    },
  ),
  // 42
  ...ab(
    T.plan,
    2,
    "Teng yonli trapetsiyaning asoslari 7 va 25 ga teng, diagonali yon tomoniga perpendikulyar.",
    {
      q: "Trapetsiya balandligini toping.",
      ans: '12',
      exp: "Yon tomonning katta asosdagi proyeksiyasi $\\frac{25 - 7}{2} = 9$. Katta asos, diagonal va yon tomon to'g'ri burchakli uchburchak hosil qiladi, yon tomon — katet: $b^2 = 25 \\cdot 9 = 225$, $b = 15$. Balandlik $h = \\sqrt{15^2 - 9^2} = 12$.",
    },
    {
      q: "Trapetsiyaga tashqi chizilgan aylana radiusini toping.",
      ans: '12.5',
      difficulty: 3,
      exp: "Diagonal va yon tomon orasidagi burchak $90^\\circ$, u katta asosga tiralgan ichki chizilgan burchak. Demak, katta asos tashqi chizilgan aylananing diametri: $R = \\frac{25}{2} = 12{,}5$.",
    },
  ),
  // 43
  ...ab(
    T.stereo,
    1,
    "Silindrning o'q kesimi diagonali 10 ga teng to'g'ri to'rtburchak, silindrning balandligi 6 ga teng.",
    {
      q: "Silindr asosining radiusini toping.",
      ans: '4',
      exp: "O'q kesimning tomonlari — asos diametri va balandlik: $d = \\sqrt{10^2 - 6^2} = 8$. Radius $r = 4$.",
    },
    {
      q: "Silindrning to'la sirti $S$ ga teng. $\\frac{S}{\\pi}$ ni toping.",
      ans: '80',
      difficulty: 2,
      exp: "$r = 4$, $h = 6$. To'la sirt $S = 2\\pi r(r + h) = 2\\pi \\cdot 4 \\cdot 10 = 80\\pi$, demak $\\frac{S}{\\pi} = 80$.",
    },
  ),
  // 44
  ...ab(
    T.stereo,
    2,
    "Muntazam uchburchakli piramidaning asos tomoni $6\\sqrt{3}$ ga, yon qirrasi 10 ga teng.",
    {
      q: "Piramida balandligini toping.",
      ans: '8',
      exp: "Balandlik asosga tashqi chizilgan aylana markaziga tushadi: $R = \\frac{a}{\\sqrt{3}} = \\frac{6\\sqrt{3}}{\\sqrt{3}} = 6$. Balandlik $h = \\sqrt{10^2 - 6^2} = 8$.",
    },
    {
      q: "Piramida hajmi $V$ ga teng. $\\frac{V}{\\sqrt{3}}$ ni toping.",
      ans: '72',
      difficulty: 3,
      exp: "Asos yuzi $\\frac{a^2\\sqrt{3}}{4} = \\frac{108\\sqrt{3}}{4} = 27\\sqrt{3}$, balandlik 8. Hajm $V = \\frac{1}{3} \\cdot 27\\sqrt{3} \\cdot 8 = 72\\sqrt{3}$, demak $\\frac{V}{\\sqrt{3}} = 72$.",
    },
  ),
  // 45
  ...ab(
    T.ehtimol,
    1,
    "Omonatchi bankka 2 000 000 so'm qo'ydi. Bank har yil oxirida omonatdagi summaga 10% foiz qo'shadi (murakkab foiz), omonatchi pul yechmaydi.",
    {
      q: "1 yildan keyin omonatda qancha pul bo'ladi? Javobni ming so'mda yozing.",
      ans: '2200',
      exp: "Yil oxirida omonatga uning 10% i qo'shiladi, ya'ni summa 1,1 marta ortadi. $2\\,000\\,000 \\cdot 1{,}1 = 2\\,200\\,000$ so'm. Ming so'mda bu 2200 ga teng.",
    },
    {
      q: "3 yildan keyin omonatda qancha pul bo'ladi? Javobni ming so'mda yozing.",
      ans: '2662',
      difficulty: 2,
      exp: "Murakkab foizda har yili oldingi summaga foiz qo'shiladi: $2\\,000\\,000 \\cdot 1{,}1^3 = 2\\,000\\,000 \\cdot 1{,}331 = 2\\,662\\,000$ so'm, ya'ni 2662 ming so'm. Oddiy foiz bilan hisoblash (2600 ming) xato.",
    },
  ),
];

// ───────────────────────────── Mock #5 ─────────────────────────────

const mock5: SeedQuestion[] = [
  // 1
  mc(
    T.son,
    1,
    "Quyidagi sonlardan qaysi biri 36 ga qoldiqsiz bo'linadi?",
    ['5724', '5742', '5728', '2754'],
    "Son 36 ga bo'linishi uchun u ham 4 ga, ham 9 ga bo'linishi kerak. 5724 ning raqamlari yig'indisi 18 (9 ga bo'linadi), oxirgi ikki raqami 24 (4 ga bo'linadi), demak $5724 = 36 \\cdot 159$. 5742 va 2754 4 ga bo'linmaydi, 5728 esa 9 ga bo'linmaydi.",
  ),
  // 2
  mc(
    T.son,
    1,
    "12 nafar ishchi ishni 15 kunda bajaradi. Xuddi shunday unumdorlik bilan ishlaydigan 18 nafar ishchi shu ishni necha kunda bajaradi?",
    ['10', '$22{,}5$', '12', '9'],
    "Ishchilar soni va ish muddati teskari proporsional. Ish hajmi $12 \\cdot 15 = 180$ «ishchi-kun». 18 ishchi uchun $180 : 18 = 10$ kun. $22{,}5$ to'g'ri proporsiya deb noto'g'ri hisoblanganda chiqadi.",
  ),
  // 3
  mc(
    T.ifoda,
    1,
    "Hisoblang: $\\frac{0{,}8^2 - 0{,}2^2}{0{,}6}$",
    ['1', '$0{,}6$', '10', '$0{,}1$'],
    "Suratda kvadratlar ayirmasi: $0{,}8^2 - 0{,}2^2 = (0{,}8 - 0{,}2)(0{,}8 + 0{,}2) = 0{,}6 \\cdot 1$. Kasr $\\frac{0{,}6}{0{,}6} = 1$.",
  ),
  // 4
  mc(
    T.ifoda,
    1,
    "Hisoblang: $\\sqrt[3]{-27} + \\sqrt{0{,}49} \\cdot \\sqrt{100}$",
    ['4', '10', '$-2{,}3$', '$-10$'],
    "$\\sqrt[3]{-27} = -3$, $\\sqrt{0{,}49} = 0{,}7$, $\\sqrt{100} = 10$. Avval ko'paytirish: $0{,}7 \\cdot 10 = 7$, so'ng $-3 + 7 = 4$.",
  ),
  // 5
  mc(
    T.ifoda,
    2,
    "Kasrni qisqartiring: $\\frac{a^2 - 4ab + 4b^2}{a^2 - 4b^2}$",
    ['$\\frac{a - 2b}{a + 2b}$', '$\\frac{a + 2b}{a - 2b}$', '$1$', '$\\frac{a - 4b}{a - 2b}$'],
    "Surat to'liq kvadrat: $a^2 - 4ab + 4b^2 = (a - 2b)^2$. Maxraj kvadratlar ayirmasi: $(a - 2b)(a + 2b)$. Umumiy ko'paytuvchi $a - 2b$ ga qisqartirib, $\\frac{a - 2b}{a + 2b}$ ni olamiz.",
  ),
  // 6
  mc(
    T.prog,
    1,
    "Geometrik progressiyada $b_1 = 81$, maxraji $q = \\frac{1}{3}$. Progressiyaning beshinchi hadini toping.",
    ['1', '3', '$\\frac{1}{3}$', '27'],
    "Umumiy had formulasi: $b_n = b_1 q^{n - 1}$. $b_5 = 81 \\cdot \\left(\\frac{1}{3}\\right)^4 = \\frac{81}{81} = 1$. 3 soni to'rtinchi had.",
  ),
  // 7
  mc(
    T.ifoda,
    2,
    "Hisoblang: $(\\sqrt{5} - 2)^2 + 4\\sqrt{5}$",
    ['9', '1', '$1 + 4\\sqrt{5}$', '13'],
    "Ayirma kvadrati: $(\\sqrt{5} - 2)^2 = 5 - 4\\sqrt{5} + 4 = 9 - 4\\sqrt{5}$. Unga $4\\sqrt{5}$ ni qo'shsak, $9$ hosil bo'ladi.",
  ),
  // 8
  mc(
    T.trig,
    1,
    "Hisoblang: $2\\sin 15^\\circ \\cos 15^\\circ$",
    ['$\\frac{1}{2}$', '$\\frac{\\sqrt{3}}{2}$', '$\\frac{1}{4}$', '$1$'],
    "Ikkilangan burchak sinusi formulasi: $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$. Demak, ifoda $\\sin 30^\\circ = \\frac{1}{2}$ ga teng.",
  ),
  // 9
  mc(
    T.log,
    2,
    "$\\log_2 3 = a$ bo'lsa, $\\log_2 72$ ni $a$ orqali ifodalang.",
    ['$3 + 2a$', '$2 + 3a$', '$6a$', '$3 + a^2$'],
    "Avval 72 ni tub ko'paytuvchilarga ajratamiz: $72 = 8 \\cdot 9 = 2^3 \\cdot 3^2$. Ko'paytma logarifmi yig'indiga, daraja ko'rsatkichi esa logarifm oldiga chiqadi: $\\log_2 72 = \\log_2 2^3 + \\log_2 3^2 = 3 + 2\\log_2 3$. Shartga ko'ra $\\log_2 3 = a$, demak $\\log_2 72 = 3 + 2a$.",
  ),
  // 10
  mc(
    T.prog,
    2,
    "Cheksiz kamayuvchi geometrik progressiyaning yig'indisi 24 ga, birinchi hadi 18 ga teng. Progressiyaning ikkinchi hadini toping.",
    ['$4{,}5$', '$6$', '$13{,}5$', '$1{,}125$'],
    "Yig'indi formulasi: $S = \\frac{b_1}{1 - q}$, ya'ni $24 = \\frac{18}{1 - q}$, bundan $1 - q = 0{,}75$, $q = 0{,}25$. Ikkinchi had $b_2 = 18 \\cdot 0{,}25 = 4{,}5$.",
  ),
  // 11
  mc(
    T.ifoda,
    2,
    "$x = \\frac{1}{2 - \\sqrt{3}}$ bo'lsa, $x + \\frac{1}{x}$ ning qiymatini toping.",
    ['4', '$2\\sqrt{3}$', '2', '$4 + 2\\sqrt{3}$'],
    "Maxrajni irratsionallikdan qutqaramiz: $x = \\frac{2 + \\sqrt{3}}{(2 - \\sqrt{3})(2 + \\sqrt{3})} = 2 + \\sqrt{3}$. $\\frac{1}{x} = 2 - \\sqrt{3}$. Yig'indi $2 + \\sqrt{3} + 2 - \\sqrt{3} = 4$.",
  ),
  // 12
  mc(
    T.trig,
    2,
    "$\\text{tg}\\,\\alpha = 2$ bo'lsa, $\\frac{3\\sin\\alpha - \\cos\\alpha}{\\sin\\alpha + 2\\cos\\alpha}$ ning qiymatini toping.",
    ['$\\frac{5}{4}$', '$\\frac{7}{4}$', '$1$', '$\\frac{5}{3}$'],
    "$\\text{tg}\\,\\alpha = 2$ bo'lgani uchun $\\cos\\alpha \\ne 0$, shuning uchun surat va maxrajni $\\cos\\alpha$ ga bo'lish mumkin. Bunda $\\frac{\\sin\\alpha}{\\cos\\alpha} = \\text{tg}\\,\\alpha$ bo'lib, kasr $\\frac{3\\,\\text{tg}\\,\\alpha - 1}{\\text{tg}\\,\\alpha + 2}$ ko'rinishga keladi. Qiymatni qo'yamiz: $\\frac{6 - 1}{2 + 2} = \\frac{5}{4}$.",
  ),
  // 13
  mc(
    T.log,
    3,
    "Hisoblang: $(\\log_3 2 + \\log_2 3 + 2) \\cdot \\log_6 3 - \\log_2 3$",
    ['1', '0', '2', '$\\log_2 3$'],
    "$a = \\log_3 2$ desak, $\\log_2 3 = \\frac{1}{a}$ va $\\log_6 3 = \\frac{1}{\\log_3 6} = \\frac{1}{1 + a}$. Qavs ichi $a + \\frac{1}{a} + 2 = \\frac{(a + 1)^2}{a}$, ko'paytma $\\frac{a + 1}{a} = 1 + \\frac{1}{a} = 1 + \\log_2 3$. Undan $\\log_2 3$ ni ayirsak, $1$ qoladi.",
  ),
  // 14
  mc(
    T.teng,
    1,
    "$2x^2 - 5x - 3 = 0$ tenglamaning katta ildizini toping.",
    ['3', '$\\frac{1}{2}$', '$-\\frac{1}{2}$', '$-3$'],
    "Diskriminant $D = 25 + 24 = 49$. Ildizlar $x = \\frac{5 \\pm 7}{4}$: $x_1 = 3$, $x_2 = -\\frac{1}{2}$. Katta ildiz $3$.",
  ),
  // 15
  mc(
    T.tengs,
    2,
    "Tengsizlikning butun yechimlari yig'indisini toping: $|2x - 5| \\le 3$",
    ['10', '9', '6', '5'],
    "Modulli tengsizlik qo'sh tengsizlikka teng kuchli: $-3 \\le 2x - 5 \\le 3$, ya'ni $2 \\le 2x \\le 8$, $1 \\le x \\le 4$. Butun yechimlar 1, 2, 3, 4, yig'indisi $10$.",
  ),
  // 16
  mc(
    T.teng,
    1,
    "$\\begin{cases} 2x + 3y = 13 \\\\ 3x - y = 3 \\end{cases}$ sistemaning yechimi $(x_0; y_0)$ bo'lsa, $x_0 + y_0$ ni toping.",
    ['5', '1', '6', '4'],
    "Ikkinchi tenglamadan $y = 3x - 3$. Birinchisiga qo'yamiz: $2x + 9x - 9 = 13$, $11x = 22$, $x = 2$, $y = 3$. Demak, $x_0 + y_0 = 5$.",
  ),
  // 17
  mc(
    T.tengs,
    2,
    "Tengsizlikni yeching: $\\log_3(2x - 1) < 2$",
    ['$\\left(\\frac{1}{2}; 5\\right)$', '$(-\\infty; 5)$', '$\\left(\\frac{1}{2}; 3{,}5\\right)$', '$(0; 5)$'],
    "Aniqlanish sohasi: $2x - 1 > 0$, $x > \\frac{1}{2}$. Asos $3 > 1$, shuning uchun $2x - 1 < 3^2 = 9$, $x < 5$. Ikkala shartdan $\\left(\\frac{1}{2}; 5\\right)$.",
  ),
  // 18
  mc(
    T.teng,
    2,
    "$\\cos\\left(x + \\frac{\\pi}{6}\\right) = \\frac{1}{2}$ tenglamaning eng kichik musbat ildizini toping.",
    ['$\\frac{\\pi}{6}$', '$\\frac{\\pi}{3}$', '$\\frac{\\pi}{2}$', '$\\frac{3\\pi}{2}$'],
    "$x + \\frac{\\pi}{6} = \\pm\\frac{\\pi}{3} + 2\\pi k$, bundan $x = \\frac{\\pi}{6} + 2\\pi k$ yoki $x = -\\frac{\\pi}{2} + 2\\pi k$. Musbat ildizlarning eng kichigi $\\frac{\\pi}{6}$ (ikkinchi seriyadagi eng kichik musbat ildiz $\\frac{3\\pi}{2}$ undan katta).",
  ),
  // 19
  mc(
    T.tengs,
    3,
    "Tengsizlikning butun yechimlari sonini toping: $\\frac{(x + 1)^2(x - 4)}{x + 3} < 0$",
    ['5', '6', '4', '7'],
    "$(x + 1)^2 \\ge 0$ va $x = -1$ da kasr nolga teng, tengsizlik qat'iy bo'lgani uchun $x = -1$ yechim emas. Qolgan nuqtalarda $\\frac{x - 4}{x + 3} < 0$, ya'ni $-3 < x < 4$. Yechim $(-3; -1) \\cup (-1; 4)$, butun yechimlar: $-2, 0, 1, 2, 3$ — 5 ta.",
  ),
  // 20
  mc(
    T.func,
    1,
    "$y = \\frac{x + 3}{2}$ funksiyaga teskari funksiyani toping.",
    ['$y = 2x - 3$', '$y = 2x + 3$', '$y = \\frac{x - 3}{2}$', '$y = \\frac{2}{x + 3}$'],
    "$y = \\frac{x + 3}{2}$ dan $x$ ni ifodalaymiz: $x = 2y - 3$. O'zgaruvchilar nomini almashtirsak, teskari funksiya $y = 2x - 3$.",
  ),
  // 21
  mc(
    T.func,
    2,
    "$y = x^2$ funksiya grafigi Ox o'qi bo'ylab 3 birlik o'ngga va Oy o'qi bo'ylab 2 birlik pastga parallel ko'chirildi. Hosil bo'lgan grafik qaysi funksiyaga tegishli?",
    ['$y = (x - 3)^2 - 2$', '$y = (x + 3)^2 - 2$', '$y = (x - 3)^2 + 2$', '$y = (x - 2)^2 - 3$'],
    "Grafikni $a$ birlik o'ngga surish $x$ ni $x - a$ ga almashtiradi, $b$ birlik pastga surish funksiyadan $b$ ni ayiradi. Natija $y = (x - 3)^2 - 2$, uchi $(3; -2)$ nuqtada.",
  ),
  // 22
  mc(
    T.hosila,
    2,
    "$f(x) = \\sqrt{2x + 5}$ funksiya grafigiga abssissasi $x_0 = 2$ bo'lgan nuqtada o'tkazilgan urinmaning burchak koeffitsientini toping.",
    ['$\\frac{1}{3}$', '$\\frac{1}{6}$', '3', '$\\frac{2}{3}$'],
    "Murakkab funksiya hosilasi: $f'(x) = \\frac{1}{2\\sqrt{2x + 5}} \\cdot 2 = \\frac{1}{\\sqrt{2x + 5}}$. $f'(2) = \\frac{1}{\\sqrt{9}} = \\frac{1}{3}$. Ichki funksiya hosilasini (2) unutish $\\frac{1}{6}$ ni beradi.",
  ),
  // 23
  mc(
    T.hosila,
    2,
    "Hisoblang: $\\int_0^{\\frac{\\pi}{2}} \\cos x\\,dx + \\int_1^2 3x^2\\,dx$",
    ['8', '9', '7', '6'],
    "Har bir integralni Nyuton–Leybnits formulasi bilan hisoblaymiz. $\\cos x$ ning boshlang'ich funksiyasi $\\sin x$: $\\int_0^{\\frac{\\pi}{2}} \\cos x\\,dx = \\sin\\frac{\\pi}{2} - \\sin 0 = 1$. $3x^2$ ning boshlang'ich funksiyasi $x^3$: $\\int_1^2 3x^2\\,dx = 8 - 1 = 7$. Yig'indi $1 + 7 = 8$.",
  ),
  // 24
  mc(
    T.plan,
    1,
    "Parallelogrammning bir burchagi ikkinchisidan $40^\\circ$ ga katta. Parallelogrammning kichik burchagini toping.",
    ['$70^\\circ$', '$110^\\circ$', '$50^\\circ$', '$140^\\circ$'],
    "Parallelogrammning qo'shni burchaklari yig'indisi $180^\\circ$: $x + (x + 40^\\circ) = 180^\\circ$, $x = 70^\\circ$. Katta burchak $110^\\circ$.",
  ),
  // 25
  mc(
    T.plan,
    1,
    "Doiraning yuzi $49\\pi$ ga teng. Shu doirani chegaralovchi aylana uzunligini toping.",
    ['$14\\pi$', '$7\\pi$', '$28\\pi$', '$49\\pi$'],
    "$\\pi r^2 = 49\\pi$ dan $r = 7$. Aylana uzunligi $C = 2\\pi r = 14\\pi$.",
  ),
  // 26
  mc(
    T.plan,
    2,
    "Uchburchakning ikki tomoni 10 va 12 ga, ular orasidagi burchak $150^\\circ$ ga teng. Uchburchak yuzini toping.",
    ['30', '60', '$30\\sqrt{3}$', '15'],
    "Yuza formulasi: $S = \\frac{1}{2}ab\\sin\\gamma = \\frac{1}{2} \\cdot 10 \\cdot 12 \\cdot \\sin 150^\\circ$. $\\sin 150^\\circ = \\sin 30^\\circ = \\frac{1}{2}$, demak $S = 30$.",
  ),
  // 27
  mc(
    T.plan,
    2,
    "$|\\vec a| = 3$, $|\\vec b| = 5$, $\\vec a$ va $\\vec b$ vektorlar orasidagi burchak $60^\\circ$ ga teng. $|\\vec a + \\vec b|$ ni toping.",
    ['7', '8', '$\\sqrt{19}$', '$\\sqrt{34}$'],
    "$|\\vec a + \\vec b|^2 = |\\vec a|^2 + 2\\vec a \\cdot \\vec b + |\\vec b|^2 = 9 + 2 \\cdot 3 \\cdot 5 \\cdot \\frac{1}{2} + 25 = 49$. Demak, $|\\vec a + \\vec b| = 7$. $\\sqrt{19}$ vektorlar ayirmasining uzunligi.",
  ),
  // 28
  mc(
    T.plan,
    3,
    "Teng yonli trapetsiyaga aylana ichki chizilgan. Trapetsiyaning asoslari 4 va 16 ga teng. Aylana radiusini toping.",
    ['4', '8', '5', '6'],
    "Aylana ichki chizilgan to'rtburchakda qarama-qarshi tomonlar yig'indilari teng: yon tomonlar yig'indisi $4 + 16 = 20$, har biri 10. Yon tomon proyeksiyasi $\\frac{16 - 4}{2} = 6$, balandlik $\\sqrt{100 - 36} = 8$. Radius balandlikning yarmi: $r = 4$.",
  ),
  // 29
  mc(
    T.stereo,
    1,
    "Kubning to'la sirti 150 ga teng. Kubning hajmini toping.",
    ['125', '25', '150', '216'],
    "Kubning 6 ta yog'i bor: $6a^2 = 150$, $a^2 = 25$, $a = 5$. Hajm $a^3 = 125$.",
  ),
  // 30
  mc(
    T.stereo,
    3,
    "Silindrga shar ichki chizilgan (shar silindrning ikkala asosiga va yon sirtiga urinadi). Silindrning hajmi $54\\pi$ ga teng. Sharning hajmini toping.",
    ['$36\\pi$', '$27\\pi$', '$18\\pi$', '$108\\pi$'],
    "Shar silindrga ichki chizilgan bo'lsa, silindr radiusi shar radiusi $r$ ga, balandligi $2r$ ga teng. $V_{sil} = \\pi r^2 \\cdot 2r = 2\\pi r^3 = 54\\pi$, $r = 3$. Shar hajmi $\\frac{4}{3}\\pi \\cdot 27 = 36\\pi$ (silindr hajmining $\\frac{2}{3}$ qismi).",
  ),
  // 31
  mc(
    T.ehtimol,
    2,
    "Sinfdagi 30 nafar o'quvchidan 18 nafari shaxmat to'garagiga, 14 nafari futbol to'garagiga qatnashadi, 5 nafari esa hech qaysi to'garakka qatnashmaydi. Ikkala to'garakka ham qatnashadigan o'quvchilar soni nechta?",
    ['7', '2', '12', '9'],
    "Kamida bitta to'garakka qatnashadiganlar $30 - 5 = 25$ nafar. To'plamlar birlashmasi formulasi: $|A \\cup B| = |A| + |B| - |A \\cap B|$, ya'ni $25 = 18 + 14 - x$, $x = 7$.",
  ),
  // 32
  mc(
    T.ehtimol,
    3,
    "1 dan 30 gacha bo'lgan natural sonlardan biri tavakkaliga tanlandi. Tanlangan son 2 ga ham, 3 ga ham bo'linmaslik ehtimolini toping.",
    ['$\\frac{1}{3}$', '$\\frac{1}{6}$', '$\\frac{2}{3}$', '$\\frac{1}{2}$'],
    "2 ga bo'linadiganlar 15 ta, 3 ga bo'linadiganlar 10 ta, ikkalasiga (6 ga) bo'linadiganlar 5 ta. 2 yoki 3 ga bo'linadiganlar $15 + 10 - 5 = 20$ ta, qolgani $30 - 20 = 10$ ta. Ehtimol $\\frac{10}{30} = \\frac{1}{3}$.",
  ),
  // 33
  match(
    T.plan,
    2,
    "Muntazam ko'pburchaklarni ularning ichki burchaklari bilan moslashtiring.",
    ["Muntazam beshburchak", "Muntazam oltiburchak", "Muntazam sakkizburchak", "Muntazam o'nburchak"],
    ['$120^\\circ$', '$144^\\circ$', '$108^\\circ$', '$150^\\circ$', '$135^\\circ$'],
    { '1': 'C', '2': 'A', '3': 'E', '4': 'B' },
    "Muntazam $n$-burchakning ichki burchagi $\\frac{180^\\circ(n - 2)}{n}$. $n = 5$: $108^\\circ$; $n = 6$: $120^\\circ$; $n = 8$: $135^\\circ$; $n = 10$: $144^\\circ$. $150^\\circ$ muntazam o'n ikkiburchakka tegishli, ortiqcha.",
  ),
  // 34
  match(
    T.stereo,
    2,
    "Jismlarning ko'rsatilgan kattaliklarini ularning qiymatlari bilan moslashtiring.",
    [
      "Asos radiusi 3 ga, balandligi 5 ga teng silindrning hajmi",
      "Asos radiusi 6 ga, balandligi 5 ga teng konusning hajmi",
      "Radiusi 6 ga teng sharning sirti",
      "Diametri 6 ga teng sharning hajmi",
    ],
    ['$36\\pi$', '$144\\pi$', '$45\\pi$', '$288\\pi$', '$60\\pi$'],
    { '1': 'C', '2': 'E', '3': 'B', '4': 'A' },
    "Silindr: $\\pi r^2 h = 9 \\cdot 5\\pi = 45\\pi$. Konus: $\\frac{1}{3}\\pi r^2 h = \\frac{1}{3} \\cdot 36 \\cdot 5\\pi = 60\\pi$. Shar sirti: $4\\pi R^2 = 144\\pi$. Diametri 6 bo'lgan shar radiusi 3, hajmi $\\frac{4}{3}\\pi \\cdot 27 = 36\\pi$. $288\\pi$ — radiusi 6 bo'lgan shar hajmi, ortiqcha.",
  ),
  // 35
  match(
    T.plan,
    3,
    "Uchlari $A(1; 2)$, $B(7; 2)$, $C(4; 6)$ nuqtalarda bo'lgan ABC uchburchak berilgan. Uning elementlarini qiymatlari bilan moslashtiring.",
    ["AB tomon uzunligi", "AC tomon uzunligi", "Uchburchak yuzi", "Tashqi chizilgan aylana radiusi"],
    ['12', '5', '$3{,}125$', '6', '4'],
    { '1': 'D', '2': 'B', '3': 'A', '4': 'C' },
    "$AB = 7 - 1 = 6$, $AC = \\sqrt{3^2 + 4^2} = 5$ (BC ham 5 ga teng). C dan AB gacha balandlik $6 - 2 = 4$, yuza $\\frac{6 \\cdot 4}{2} = 12$. $R = \\frac{abc}{4S} = \\frac{5 \\cdot 5 \\cdot 6}{48} = 3{,}125$. 4 — balandlik, ortiqcha.",
  ),
  // 36
  ...ab(
    T.teng,
    2,
    "$f(x) = \\log_2^2 x - 3\\log_2 x - 4$ ifoda berilgan.",
    {
      q: "$f(x) = 0$ tenglama ildizlari ko'paytmasini toping.",
      ans: '8',
      exp: "$t = \\log_2 x$ belgilash bilan $t^2 - 3t - 4 = 0$, $t = 4$ yoki $t = -1$. Bundan $x = 16$ yoki $x = \\frac{1}{2}$, ildizlar ko'paytmasi $16 \\cdot \\frac{1}{2} = 8$.",
    },
    {
      q: "$f(x) < 0$ tengsizlikning butun yechimlari sonini toping.",
      ans: '15',
      difficulty: 3,
      exp: "$t^2 - 3t - 4 < 0$ dan $-1 < t < 4$, ya'ni $-1 < \\log_2 x < 4$. Asos $2 > 1$, demak $\\frac{1}{2} < x < 16$. Butun yechimlar $1, 2, \\ldots, 15$ — jami 15 ta.",
    },
  ),
  // 37
  ...ab(
    T.tengs,
    2,
    "Tengsizlik berilgan: $\\sqrt{x + 2} > x$.",
    {
      q: "Tengsizlikning eng kichik butun yechimini toping.",
      ans: '-2',
      exp: "Aniqlanish sohasi $x \\ge -2$. $-2 \\le x < 0$ da chap tomon manfiy emas, o'ng tomon manfiy, tengsizlik bajariladi. Xususan, $x = -2$ da $0 > -2$ to'g'ri, demak eng kichik butun yechim $-2$.",
    },
    {
      q: "Tengsizlikning butun yechimlari sonini toping.",
      ans: '4',
      difficulty: 2,
      exp: "$x < 0$ bo'lganda $[-2; 0)$ to'liq yechim. $x \\ge 0$ da kvadratga ko'taramiz: $x + 2 > x^2$, $(x - 2)(x + 1) < 0$, ya'ni $0 \\le x < 2$. Umumiy yechim $[-2; 2)$, butun yechimlar $-2, -1, 0, 1$ — 4 ta.",
    },
  ),
  // 38
  ...ab(
    T.func,
    1,
    "$f(x) = 2x - 1$ va $g(x) = x^2 + 1$ funksiyalar berilgan.",
    {
      q: "$f(g(2))$ ni toping.",
      ans: '9',
      exp: "Avval ichki funksiya: $g(2) = 4 + 1 = 5$. So'ng $f(5) = 2 \\cdot 5 - 1 = 9$.",
    },
    {
      q: "$f(g(x)) = g(f(x))$ tenglama ildizlari yig'indisini toping.",
      ans: '2',
      difficulty: 3,
      exp: "$f(g(x)) = 2(x^2 + 1) - 1 = 2x^2 + 1$, $g(f(x)) = (2x - 1)^2 + 1 = 4x^2 - 4x + 2$. Tenglama $2x^2 - 4x + 1 = 0$, diskriminant $16 - 8 = 8 > 0$. Viyet teoremasiga ko'ra ildizlar yig'indisi $\\frac{4}{2} = 2$.",
    },
  ),
  // 39
  ...ab(
    T.hosila,
    1,
    "Tomoni 12 sm bo'lgan kvadrat shaklidagi tunuka burchaklaridan tomoni $x$ sm bo'lgan teng kvadratlar qirqib olindi va qolgan qismdan usti ochiq quti yasaldi.",
    {
      q: "$x = 1$ bo'lganda qutining hajmini toping (sm³ da).",
      ans: '100',
      exp: "Quti asosi tomoni $12 - 2x$ bo'lgan kvadrat, balandligi $x$. $x = 1$ da asos tomoni 10, hajm $10^2 \\cdot 1 = 100$ sm³.",
    },
    {
      q: "Qutining eng katta hajmini toping (sm³ da).",
      ans: '128',
      difficulty: 3,
      exp: "$V(x) = x(12 - 2x)^2$, $0 < x < 6$. $V'(x) = (12 - 2x)^2 - 4x(12 - 2x) = (12 - 2x)(12 - 6x)$, oraliqda $V'(x) = 0$ faqat $x = 2$ da va bu maksimum nuqta. $V(2) = 2 \\cdot 8^2 = 128$ sm³.",
    },
  ),
  // 40
  ...ab(
    T.hosila,
    2,
    "$f(x) = 3x^2 - 2x$ funksiya berilgan.",
    {
      q: "$\\int_0^2 f(x)\\,dx$ ni hisoblang.",
      ans: '4',
      exp: "Boshlang'ich funksiya $x^3 - x^2$. Nyuton–Leybnits formulasi: $(8 - 4) - 0 = 4$.",
    },
    {
      q: "$F(x)$ — $f(x)$ ning boshlang'ich funksiyasi va $F(1) = 3$. $F(3)$ ni toping.",
      ans: '21',
      difficulty: 2,
      exp: "$F(x) = x^3 - x^2 + C$. $F(1) = 1 - 1 + C = 3$ dan $C = 3$. U holda $F(3) = 27 - 9 + 3 = 21$.",
    },
  ),
  // 41
  ...ab(
    T.plan,
    1,
    "Rombning tomoni 10 ga, diagonallaridan biri 12 ga teng.",
    {
      q: "Rombning ikkinchi diagonalini toping.",
      ans: '16',
      exp: "Romb diagonallari o'zaro perpendikulyar va kesishish nuqtasida teng ikkiga bo'linadi. Ikkinchi diagonal yarmi $\\sqrt{10^2 - 6^2} = 8$, diagonal 16.",
    },
    {
      q: "Rombga ichki chizilgan aylana radiusini toping.",
      ans: '4.8',
      difficulty: 3,
      exp: "Romb yuzi $S = \\frac{12 \\cdot 16}{2} = 96$. Shu bilan birga $S = a \\cdot h$, demak balandlik $h = \\frac{96}{10} = 9{,}6$. Ichki chizilgan aylana diametri balandlikka teng: $r = 4{,}8$.",
    },
  ),
  // 42
  ...ab(
    T.plan,
    2,
    "To'g'ri burchakli trapetsiyaning asoslari 9 va 15 ga, kichik yon tomoni 8 ga teng.",
    {
      q: "Trapetsiyaning katta yon tomonini toping.",
      ans: '10',
      exp: "Kichik yon tomon asoslarga perpendikulyar, ya'ni balandlik 8 ga teng. Katta yon tomon proyeksiyasi $15 - 9 = 6$, uzunligi $\\sqrt{6^2 + 8^2} = 10$.",
    },
    {
      q: "Trapetsiyaning katta diagonalini toping.",
      ans: '17',
      difficulty: 2,
      exp: "Diagonallar: $\\sqrt{15^2 + 8^2} = \\sqrt{289} = 17$ (to'g'ri burchak uchidan katta asos oxiriga) va $\\sqrt{9^2 + 8^2} = \\sqrt{145}$. Katta diagonal 17.",
    },
  ),
  // 43
  ...ab(
    T.stereo,
    1,
    "To'g'ri prizmaning asosi tomonlari 5, 5 va 6 ga teng uchburchak, prizmaning balandligi 10 ga teng.",
    {
      q: "Prizmaning yon sirtini toping.",
      ans: '160',
      exp: "To'g'ri prizmaning yon sirti asos perimetri va balandlik ko'paytmasiga teng. Asos perimetri $5 + 5 + 6 = 16$. Yon sirt $16 \\cdot 10 = 160$.",
    },
    {
      q: "Prizmaning hajmini toping.",
      ans: '120',
      difficulty: 2,
      exp: "Asos teng yonli uchburchak: 6 ga teng asosga tushirilgan balandlik $\\sqrt{25 - 9} = 4$, yuzi $\\frac{6 \\cdot 4}{2} = 12$. Hajm $V = S_{asos} \\cdot h = 12 \\cdot 10 = 120$.",
    },
  ),
  // 44
  ...ab(
    T.stereo,
    1,
    "Kesik konus asoslarining radiuslari 3 va 6 ga, balandligi 4 ga teng.",
    {
      q: "Kesik konusning yasovchisini toping.",
      ans: '5',
      exp: "Kesik konusning o'q kesimi teng yonli trapetsiya bo'ladi. Unda yasovchi, balandlik va radiuslar ayirmasi to'g'ri burchakli uchburchak hosil qiladi, yasovchi — gipotenuza. Pifagor teoremasi: $l = \\sqrt{4^2 + (6 - 3)^2} = \\sqrt{25} = 5$.",
    },
    {
      q: "Kesik konus hajmi $V$ ga teng. $\\frac{V}{\\pi}$ ni toping.",
      ans: '84',
      difficulty: 3,
      exp: "Kesik konus hajmi $V = \\frac{1}{3}\\pi h(R^2 + Rr + r^2) = \\frac{1}{3}\\pi \\cdot 4 \\cdot (36 + 18 + 9) = 84\\pi$. Demak, $\\frac{V}{\\pi} = 84$.",
    },
  ),
  // 45
  ...ab(
    T.ehtimol,
    2,
    "Imtihonda 5 nafar o'quvchi quyidagi ballarni oldi: 72, 85, 64, 91 va $x$. Ballarning o'rta arifmetigi 76 ga teng.",
    {
      q: "$x$ ni toping.",
      ans: '68',
      exp: "Ballar yig'indisi $76 \\cdot 5 = 380$. Ma'lum to'rt ball yig'indisi $72 + 85 + 64 + 91 = 312$, demak $x = 380 - 312 = 68$.",
    },
    {
      q: "Guruhga oltinchi o'quvchi qo'shildi, u 88 ball oldi. Endi oltita ballning medianasini toping.",
      ans: '78.5',
      difficulty: 3,
      exp: "$x = 68$. Oltita ballni tartiblaymiz: 64, 68, 72, 85, 88, 91. Hadlar soni juft, mediana o'rtadagi ikki son o'rta arifmetigi: $\\frac{72 + 85}{2} = 78{,}5$.",
    },
  ),
];

const tests: SeedTest[] = [
  mock('Matematika: mock #3', mock3, 3103),
  mock('Matematika: mock #4', mock4, 3104),
  mock('Matematika: mock #5', mock5, 3105),
];

export default tests;
