/**
 * Milliy sertifikat — Matematika: mavzu mashqlari, 1-qism (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Mavzular: Sonlar va hisoblash, Algebraik ifodalar, Tenglamalar, Tengsizliklar, Funksiyalar va grafiklar, Progressiyalar;
 * har biri uchun oson / o'rta / qiyin — 10 tadan savol.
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

// ───────────────────────────── Mashq testi yasovchi ─────────────────────────────

void mcFixed;
void match;
void ab;

const LEVEL: Record<Diff, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const MINUTES: Record<Diff, number> = { 1: 15, 2: 20, 3: 25 };

function practice(topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest {
  return {
    exam: 'milliy',
    subject: 'matematika',
    kind: 'practice',
    topic,
    title: `Mashq: ${topic} (${LEVEL[d]})`,
    minutes: MINUTES[d],
    sections: [{ title: 'Test', questions: balance(questions, seed) }],
  };
}

const T1 = 'Sonlar va hisoblash';
const T2 = 'Algebraik ifodalar';
const T3 = 'Tenglamalar';
const T4 = 'Tengsizliklar';
const T5 = 'Funksiyalar va grafiklar';
const T6 = 'Progressiyalar';

// ───────────────────────────── 1. Sonlar va hisoblash ─────────────────────────────

const sonlar1: SeedQuestion[] = [
  mc(T1, 1, "90 va 150 sonlari uchun EKUB ni toping.", ['30', '15', '10', '450'],
    "Tub ko'paytuvchilarga ajratamiz: $90 = 2 \\cdot 3^2 \\cdot 5$, $150 = 2 \\cdot 3 \\cdot 5^2$. EKUB uchun umumiy tub ko'paytuvchilarning eng kichik darajalarini olamiz: $2 \\cdot 3 \\cdot 5 = 30$. 450 esa bu sonlarning EKUKi."),
  mc(T1, 1, "12 va 18 sonlarining eng kichik umumiy karralisini (EKUK) toping.", ['36', '6', '216', '72'],
    "$12 = 2^2 \\cdot 3$, $18 = 2 \\cdot 3^2$. EKUK uchun har bir tub ko'paytuvchining eng katta darajasini olamiz: $2^2 \\cdot 3^2 = 36$. 6 — EKUB, 216 esa shunchaki ko'paytma."),
  mc(T1, 1, "Quyidagi sonlardan qaysi biri 9 ga qoldiqsiz bo'linadi?", ['4 581', '5 312', '8 403', '2 960'],
    "Son 9 ga bo'linishi uchun raqamlari yig'indisi 9 ga bo'linishi kerak. $4 + 5 + 8 + 1 = 18$ — 9 ga bo'linadi. Qolganlarida yig'indi 11, 15 va 17; 8 403 faqat 3 ga bo'linadi."),
  mc(T1, 1, '240 ning 35 % ini toping.', ['84', '8,4', '156', '72'],
    "Sonning foizini topish uchun uni foizga ko'paytirib 100 ga bo'lamiz: $240 \\cdot 0{,}35 = 84$. 156 — bu 240 ning 65 % i."),
  mc(T1, 1, 'Hisoblang: $\\frac{2}{3} + \\frac{3}{4}$', ['$\\frac{17}{12}$', '$\\frac{5}{7}$', '$\\frac{1}{2}$', '$\\frac{11}{12}$'],
    "Umumiy maxraj 12: $\\frac{8}{12} + \\frac{9}{12} = \\frac{17}{12}$. Suratlarni suratga, maxrajlarni maxrajga qo'shish ($\\frac{5}{7}$) — keng tarqalgan xato."),
  mc(T1, 1, 'Hisoblang: $|-7| - |3 - 8|$', ['2', '12', '-2', '-12'],
    "Modul manfiy bo'lmagan qiymat beradi: $|-7| = 7$, $|3 - 8| = |-5| = 5$. Demak, $7 - 5 = 2$."),
  mc(T1, 1, 'Hisoblang: $\\sqrt{1{,}44} + \\sqrt{0{,}25}$', ['1,7', '1,3', '0,17', '12,5'],
    "$\\sqrt{1{,}44} = 1{,}2$, chunki $1{,}2^2 = 1{,}44$; $\\sqrt{0{,}25} = 0{,}5$. Yig'indi $1{,}2 + 0{,}5 = 1{,}7$. 1,3 esa $\\sqrt{1{,}44 + 0{,}25}$ ga teng — ildizlarni qo'shib bo'lmaydi."),
  mc(T1, 1, 'Quyidagi sonlardan qaysi biri irratsional son?', ['$\\sqrt{12}$', '$\\sqrt{0{,}49}$', '$0{,}(3)$', '$\\sqrt{\\frac{16}{9}}$'],
    "$\\sqrt{0{,}49} = 0{,}7$, $0{,}(3) = \\frac{1}{3}$, $\\sqrt{\\frac{16}{9}} = \\frac{4}{3}$ — bular ratsional sonlar. $\\sqrt{12} = 2\\sqrt{3}$ esa cheksiz davriy bo'lmagan kasr, ya'ni irratsional."),
  sh(T1, 1, "Hisoblang: $\\frac{2^5 \\cdot 2^3}{2^6}$. Javobni butun son ko'rinishida yozing.", '4',
    "Asoslari bir xil darajalarni ko'paytirganda ko'rsatkichlar qo'shiladi, bo'lganda ayriladi. Suratda $2^5 \\cdot 2^3 = 2^8$, so'ng $2^8 : 2^6 = 2^2$. Natija 4 ga teng."),
  sh(T1, 1, "Avtomobil 3 soatda 210 km yo'l bosdi. Xuddi shu tezlik bilan u 5 soatda necha kilometr yo'l bosadi? (km da)", '350',
    "Tezlik $210 : 3 = 70$ km/soat. 5 soatda $70 \\cdot 5 = 350$ km yo'l bosiladi (to'g'ri proporsionallik)."),
];

const sonlar2: SeedQuestion[] = [
  mc(T1, 2, "360 sonining nechta natural bo'luvchisi bor?", ['24', '20', '12', '18'],
    "Avval sonni tub ko'paytuvchilarga ajratamiz: $360 = 2^3 \\cdot 3^2 \\cdot 5$. Natural bo'luvchilar soni har bir ko'rsatkichga 1 qo'shib ko'paytirilganiga teng: $(3 + 1)(2 + 1)(1 + 1)$. Demak, 360 ning 24 ta natural bo'luvchisi bor."),
  mc(T1, 2, "50 dan katta bo'lmagan tub sonlar nechta?", ['15', '14', '16', '25'],
    "Tub sonlar: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47 — jami 15 ta. 1 tub son ham, murakkab son ham emas."),
  mc(T1, 2, "Mahsulot narxi avval 20 % ga oshirildi, so'ng yangi narx 20 % ga kamaytirildi. Natijada boshlang'ich narx qanday o'zgardi?",
    ['4 % ga kamaydi', "O'zgarmadi", '4 % ga oshdi', '2 % ga kamaydi'],
    "Boshlang'ich narx $x$ bo'lsin. Oshirilgandan keyin $1{,}2x$, kamaytirilgandan keyin $1{,}2x \\cdot 0{,}8 = 0{,}96x$. Demak, narx 4 % ga kamaydi: ikkinchi foiz kattaroq songa nisbatan olinadi."),
  mc(T1, 2, '$7^{2025}$ sonining oxirgi raqamini toping.', ['7', '9', '3', '1'],
    "7 ning darajalari oxirgi raqamlari 4 tadan takrorlanadi: 7, 9, 3, 1. $2025 = 4 \\cdot 506 + 1$, shuning uchun oxirgi raqam birinchi o'rindagi bilan bir xil — 7."),
  mc(T1, 2, 'Hisoblang: $(0{,}125 \\cdot 64 - 2{,}5) : 0{,}5$', ['11', '2,75', '3', '5,5'],
    "Avval qavs ichi: $0{,}125 \\cdot 64 = 8$, $8 - 2{,}5 = 5{,}5$. So'ng $5{,}5 : 0{,}5 = 11$. 0,5 ga bo'lish 2 ga ko'paytirish bilan teng."),
  mc(T1, 2, 'Proporsiyadan $x$ ni toping: $\\frac{x}{2{,}4} = \\frac{5}{6}$', ['2', '2,88', '0,5', '12'],
    "Proporsiyaning asosiy xossasidan $6x = 2{,}4 \\cdot 5 = 12$, demak $x = 2$. 2,88 nisbatni teskari olganda ($2{,}4 \\cdot \\frac{6}{5}$) chiqadi."),
  mc(T1, 2, "$0{,}(36)$ cheksiz davriy kasrni oddiy kasr ko'rinishida yozing.", ['$\\frac{4}{11}$', '$\\frac{9}{25}$', '$\\frac{11}{30}$', '$\\frac{2}{5}$'],
    "$x = 0{,}(36)$ bo'lsin. U holda $100x = 36{,}(36)$ va $99x = 36$, $x = \\frac{36}{99} = \\frac{4}{11}$. $\\frac{9}{25} = 0{,}36$ — davriy emas, $\\frac{11}{30} = 0{,}3(6)$."),
  mc(T1, 2, "200 g 15 % li tuz eritmasiga 100 g suv qo'shildi. Hosil bo'lgan eritmadagi tuzning foiz miqdorini toping.", ['10 %', '7,5 %', '12 %', '5 %'],
    "Eritmadagi tuz: $200 \\cdot 0{,}15 = 30$ g. Suv qo'shilgach massa $300$ g bo'ladi, tuz o'zgarmaydi. Konsentratsiya $\\frac{30}{300} = 0{,}1$, ya'ni 10 %."),
  sh(T1, 2, "Birinchi usta ishni 6 kunda, ikkinchisi 12 kunda bajaradi. Ikkalasi birga ishlasa, ishni necha kunda tugatadi?", '4',
    "Bir kunlik unumdorliklar: $\\frac{1}{6}$ va $\\frac{1}{12}$. Birgalikda $\\frac{1}{6} + \\frac{1}{12} = \\frac{3}{12} = \\frac{1}{4}$, ya'ni ish 4 kunda tugaydi."),
  sh(T1, 2, "Bankka yillik 10 % murakkab foiz bilan 500 000 so'm qo'yildi. 2 yildan keyin hisobda necha so'm bo'ladi? (so'mda)", '605000',
    "Murakkab foizda har yili summa 1,1 marta ortadi: $500\\,000 \\cdot 1{,}1^2 = 500\\,000 \\cdot 1{,}21 = 605\\,000$ so'm. Oddiy foizda 600 000 bo'lardi — farqi foizning foizida."),
];

const sonlar3: SeedQuestion[] = [
  mc(T1, 3, "Natural son 6 ga bo'linganda 5 qoldiq, 8 ga bo'linganda 7 qoldiq beradi. Shunday eng kichik uch xonali sonni toping.", ['119', '125', '143', '101'],
    "Ikkala holda ham qoldiq bo'luvchidan 1 ta kam, demak $n + 1$ son 6 ga ham, 8 ga ham bo'linadi, ya'ni EKUK$(6, 8) = 24$ ga karrali: $n = 24k - 1$. Eng kichik uch xonali qiymat $k = 5$ da: $n = 119$. 143 ham shartni qanoatlantiradi, lekin u eng kichigi emas."),
  mc(T1, 3, "$2^{2026}$ sonini 7 ga bo'lgandagi qoldiqni toping.", ['2', '4', '1', '6'],
    "$2^1, 2^2, 2^3$ ning 7 ga bo'lishdagi qoldiqlari 2, 4, 1 va keyin takrorlanadi (davr 3), chunki $2^3 = 8 = 7 + 1$. $2026 = 3 \\cdot 675 + 1$, shuning uchun qoldiq $2^1$ niki bilan bir xil — 2."),
  mc(T1, 3, "1 dan 100 gacha bo'lgan natural sonlar ichida 2 ga ham, 3 ga ham bo'linmaydiganlari nechta?", ['33', '17', '67', '34'],
    "2 ga bo'linadiganlar 50 ta, 3 ga bo'linadiganlar 33 ta, 6 ga bo'linadiganlar 16 ta. 2 yoki 3 ga bo'linadiganlar $50 + 33 - 16 = 67$ ta. Qolganlari $100 - 67 = 33$ ta."),
  mc(T1, 3, 'Hisoblang: $\\sqrt{7 + 4\\sqrt{3}} - \\sqrt{7 - 4\\sqrt{3}}$', ['$2\\sqrt{3}$', '4', '$\\sqrt{3}$', '2'],
    "$7 \\pm 4\\sqrt{3} = (2 \\pm \\sqrt{3})^2$, chunki $4 + 3 = 7$ va $2 \\cdot 2\\sqrt{3} = 4\\sqrt{3}$. $2 - \\sqrt{3} > 0$ bo'lgani uchun ifoda $(2 + \\sqrt{3}) - (2 - \\sqrt{3}) = 2\\sqrt{3}$. 4 esa ildizlar yig'indisi."),
  mc(T1, 3, "Mahsulot narxi ketma-ket ikki marta bir xil foizga oshirilgach, 2000 so'mdan 2880 so'mga yetdi. Har safar narx necha foizga oshirilgan?", ['20 %', '22 %', '44 %', '24 %'],
    "$2000(1 + p)^2 = 2880$ dan $(1 + p)^2 = 1{,}44$, $1 + p = 1{,}2$, ya'ni $p = 20$ %. Umumiy o'sish 44 % ni ikkiga bo'lish (22 %) noto'g'ri, chunki ikkinchi oshirish yangi narxdan hisoblanadi."),
  mc(T1, 3, "72 sonining barcha natural bo'luvchilari yig'indisini toping.", ['195', '123', '168', '210'],
    "$72 = 2^3 \\cdot 3^2$. Bo'luvchilar yig'indisi $(1 + 2 + 4 + 8)(1 + 3 + 9) = 15 \\cdot 13 = 195$. 72 ning o'zini hisobga olmasak, 123 chiqadi — bu xato, chunki son o'zi ham bo'luvchi."),
  mc(T1, 3, "Poyezd A shahardan B shaharga 60 km/soat, qaytishda esa 40 km/soat tezlik bilan yurdi. Butun yo'ldagi o'rtacha tezlikni toping (km/soat).", ['48', '50', '45', '52'],
    "Masofa $S$ bo'lsin. Umumiy vaqt $\\frac{S}{60} + \\frac{S}{40} = \\frac{5S}{120} = \\frac{S}{24}$, umumiy yo'l $2S$. O'rtacha tezlik $2S : \\frac{S}{24} = 48$ km/soat. Tezliklarning o'rta arifmetigi (50) noto'g'ri, chunki ikki qismda vaqt har xil."),
  mc(T1, 3, "30 % li va 50 % li kislota eritmalarini aralashtirib 600 g 45 % li eritma olindi. 30 % li eritmadan necha gramm olingan?", ['150', '450', '200', '300'],
    "30 % li eritma $x$ g bo'lsin: $0{,}3x + 0{,}5(600 - x) = 0{,}45 \\cdot 600 = 270$. Bundan $300 - 0{,}2x = 270$, $x = 150$ g. 450 g esa 50 % li eritmaning massasi."),
  sh(T1, 3, "Hisoblang: $\\frac{1}{\\sqrt{2} + 1} + \\frac{1}{\\sqrt{3} + \\sqrt{2}} + \\frac{1}{\\sqrt{4} + \\sqrt{3}} + \\dots + \\frac{1}{\\sqrt{100} + \\sqrt{99}}$. Javobni butun son ko'rinishida yozing.", '9',
    "Har bir qo'shiluvchi maxrajini irratsionallikdan qutqaramiz: $\\frac{1}{\\sqrt{k + 1} + \\sqrt{k}} = \\sqrt{k + 1} - \\sqrt{k}$. Yig'indida qo'shni hadlar qisqarib ketadi va $\\sqrt{100} - \\sqrt{1} = 10 - 1 = 9$ qoladi."),
  sh(T1, 3, "Birinchi quvur hovuzni 10 soatda, ikkinchisi 15 soatda to'ldiradi. Avval 3 soat faqat birinchi quvur ishladi, so'ng ikkinchisi ham ochildi. Hovuz jami necha soatda to'ladi? Javobni o'nli kasr ko'rinishida yozing.", '7.2',
    "3 soatda birinchi quvur hovuzning $\\frac{3}{10}$ qismini to'ldiradi, $\\frac{7}{10}$ qism qoladi. Birgalikdagi unumdorlik $\\frac{1}{10} + \\frac{1}{15} = \\frac{1}{6}$, qolgan qism $\\frac{7}{10} : \\frac{1}{6} = 4{,}2$ soatda to'ladi. Jami $3 + 4{,}2 = 7{,}2$ soat."),
];

// ───────────────────────────── 2. Algebraik ifodalar ─────────────────────────────

const ifoda1: SeedQuestion[] = [
  mc(T2, 1, "$(a + 3)^2$ ifodani ko'phad ko'rinishida yozing.", ['$a^2 + 6a + 9$', '$a^2 + 9$', '$a^2 + 3a + 9$', '$a^2 + 6a + 6$'],
    "Yig'indining kvadrati formulasi: $(a + b)^2 = a^2 + 2ab + b^2$. Demak, $(a + 3)^2 = a^2 + 2 \\cdot 3 \\cdot a + 9 = a^2 + 6a + 9$. Ikkilangan ko'paytmani unutish ($a^2 + 9$) — eng ko'p uchraydigan xato."),
  mc(T2, 1, "$x^2 - 49$ ni ko'paytuvchilarga ajrating.", ['$(x - 7)(x + 7)$', '$(x - 7)^2$', '$(x + 7)^2$', '$x(x - 49)$'],
    "Kvadratlar ayirmasi formulasi: $a^2 - b^2 = (a - b)(a + b)$. Bu yerda $49 = 7^2$, shuning uchun $x^2 - 49 = (x - 7)(x + 7)$."),
  mc(T2, 1, 'Hisoblang: $53^2 - 47^2$', ['600', '36', '60', '6000'],
    "Kvadratlar ayirmasi formulasidan foydalanamiz: $a^2 - b^2 = (a - b)(a + b)$. Bu yerda $53 - 47 = 6$ va $53 + 47 = 100$. Natija $6 \\cdot 100 = 600$."),
  mc(T2, 1, "Ifodani soddalashtiring: $3a(2a - 5) - 6a^2$", ['$-15a$', '$15a$', '$12a^2 - 15a$', '$-5a$'],
    "Qavsni ochamiz: $3a \\cdot 2a - 3a \\cdot 5 = 6a^2 - 15a$. So'ng $6a^2 - 15a - 6a^2 = -15a$."),
  mc(T2, 1, "$a = -2$ bo'lganda $2a^2 - 3a + 1$ ifodaning qiymatini toping.", ['15', '3', '23', '-1'],
    "$a^2 = (-2)^2 = 4$, shuning uchun $2a^2 = 8$; $-3a = -3 \\cdot (-2) = 6$. Natija $8 + 6 + 1 = 15$. $2a^2$ ni $(2a)^2 = 16$ deb olish 23 ga, ishorani adashtirish 3 ga olib keladi."),
  mc(T2, 1, 'Hisoblang: $16^{\\frac{3}{4}}$', ['8', '12', '64', '4'],
    "$16 = 2^4$, shuning uchun $16^{\\frac{3}{4}} = 2^{4 \\cdot \\frac{3}{4}} = 2^3 = 8$. Boshqacha: $\\sqrt[4]{16} = 2$, so'ng $2^3 = 8$."),
  mc(T2, 1, "Kasrni qisqartiring: $\\frac{x^2 - 9}{x^2 + 3x}$", ['$\\frac{x - 3}{x}$', '$\\frac{x + 3}{x}$', '$x - 3$', '$\\frac{x - 3}{x + 3}$'],
    "Surat: $x^2 - 9 = (x - 3)(x + 3)$, maxraj: $x^2 + 3x = x(x + 3)$. Umumiy ko'paytuvchi $x + 3$ ga qisqartirsak, $\\frac{x - 3}{x}$ qoladi."),
  mc(T2, 1, "Kasr maxrajini irratsionallikdan qutqaring: $\\frac{6}{\\sqrt{3}}$", ['$2\\sqrt{3}$', '$6\\sqrt{3}$', '$3\\sqrt{3}$', '$\\frac{\\sqrt{3}}{2}$'],
    "Maxrajdagi ildizdan qutulish uchun surat va maxrajni $\\sqrt{3}$ ga ko'paytiramiz. Maxraj $\\sqrt{3} \\cdot \\sqrt{3} = 3$ bo'ladi va kasr $\\frac{6\\sqrt{3}}{3}$ ko'rinishini oladi. Qisqartirsak, $2\\sqrt{3}$ hosil bo'ladi."),
  sh(T2, 1, "$a + b = 5$ va $ab = 6$ bo'lsa, $a^2 + b^2$ ning qiymatini toping.", '13',
    "Yig'indining kvadrati formulasidan foydalanamiz: $(a + b)^2 = a^2 + 2ab + b^2$. Bundan $a^2 + b^2 = (a + b)^2 - 2ab = 25 - 12$. Demak, $a^2 + b^2$ ning qiymati 13 ga teng."),
  sh(T2, 1, "Hisoblang: $(\\sqrt{7} - 2)(\\sqrt{7} + 2)$. Javobni butun son ko'rinishida yozing.", '3',
    "Ko'paytma kvadratlar ayirmasi formulasiga mos keladi: $(a - b)(a + b) = a^2 - b^2$. Bu yerda $(\\sqrt{7})^2 - 2^2 = 7 - 4$. Natija 3 ga teng."),
];

const ifoda2: SeedQuestion[] = [
  mc(T2, 2, "$a - b = 3$ va $ab = 10$ bo'lsa, $a^3 - b^3$ ning qiymatini toping.", ['117', '57', '27', '87'],
    "Kublar ayirmasini berilgan qiymatlar orqali ifodalaymiz: $a^3 - b^3 = (a - b)^3 + 3ab(a - b)$. Qiymatlarni qo'yamiz: $27 + 3 \\cdot 10 \\cdot 3 = 27 + 90 = 117$. Tekshiruv uchun $a = 5$, $b = 2$ ni olsak, $125 - 8 = 117$ chiqadi."),
  mc(T2, 2, "$x^2 - 5x + 6$ ko'phadni ko'paytuvchilarga ajrating.", ['$(x - 2)(x - 3)$', '$(x + 2)(x + 3)$', '$(x - 1)(x - 6)$', '$(x + 1)(x - 6)$'],
    "Yig'indisi 5, ko'paytmasi 6 bo'lgan sonlar 2 va 3 (bular $x^2 - 5x + 6 = 0$ ning ildizlari). Demak, $x^2 - 5x + 6 = (x - 2)(x - 3)$. $(x - 1)(x - 6)$ ochilsa $x^2 - 7x + 6$ chiqadi."),
  mc(T2, 2, "Ifodani soddalashtiring: $\\frac{a}{a - b} - \\frac{b}{a + b}$", ['$\\frac{a^2 + b^2}{a^2 - b^2}$', '$\\frac{a^2 - b^2}{a^2 + b^2}$', '1', '$\\frac{a + b}{a - b}$'],
    "Umumiy maxraj $(a - b)(a + b) = a^2 - b^2$. Surat: $a(a + b) - b(a - b) = a^2 + ab - ab + b^2 = a^2 + b^2$. Natija $\\frac{a^2 + b^2}{a^2 - b^2}$."),
  mc(T2, 2, "Kasr maxrajini irratsionallikdan qutqaring: $\\frac{1}{\\sqrt{5} - 2}$", ['$\\sqrt{5} + 2$', '$\\sqrt{5} - 2$', '$\\frac{\\sqrt{5} + 2}{3}$', '$-\\sqrt{5} - 2$'],
    "Surat va maxrajni qo'shma ifoda $\\sqrt{5} + 2$ ga ko'paytiramiz: maxraj $(\\sqrt{5})^2 - 2^2 = 5 - 4 = 1$ bo'ladi. Demak, kasr $\\sqrt{5} + 2$ ga teng."),
  mc(T2, 2, 'Hisoblang: $27^{\\frac{2}{3}} - 16^{0{,}75} + 32^{0{,}2}$', ['3', '5', '-3', '1'],
    "$27^{\\frac{2}{3}} = (\\sqrt[3]{27})^2 = 9$, $16^{0{,}75} = (\\sqrt[4]{16})^3 = 8$, $32^{0{,}2} = \\sqrt[5]{32} = 2$. Natija $9 - 8 + 2 = 3$."),
  mc(T2, 2, "Kasrni qisqartiring: $\\frac{a^3 - 8}{a^2 + 2a + 4}$", ['$a - 2$', '$a + 2$', '$a^2 - 4$', '$(a - 2)^2$'],
    "Kublar ayirmasi formulasi: $a^3 - 8 = (a - 2)(a^2 + 2a + 4)$. Maxraj bilan qisqartirilsa $a - 2$ qoladi (maxraj hech qachon nolga teng emas)."),
  mc(T2, 2, "$x + \\frac{1}{x} = 4$ bo'lsa, $x^2 + \\frac{1}{x^2}$ ning qiymatini toping.", ['14', '16', '18', '12'],
    "Tenglikni kvadratga ko'taramiz: $x^2 + 2 + \\frac{1}{x^2} = 16$. Bundan $x^2 + \\frac{1}{x^2} = 14$. O'rta had 2 ni unutish 16 javobiga olib keladi."),
  mc(T2, 2, "Soddalashtiring: $\\sqrt{12} + \\sqrt{27} - \\sqrt{48}$", ['$\\sqrt{3}$', '$2\\sqrt{3}$', '$3\\sqrt{3}$', '0'],
    "Ko'paytuvchini ildiz ostidan chiqaramiz: $\\sqrt{12} = 2\\sqrt{3}$, $\\sqrt{27} = 3\\sqrt{3}$, $\\sqrt{48} = 4\\sqrt{3}$. Natija $(2 + 3 - 4)\\sqrt{3} = \\sqrt{3}$."),
  sh(T2, 2, "$P(x) = x^3 - 4x^2 + 5x + 3$ ko'phadni $x - 2$ ga bo'lgandagi qoldiqni toping.", '5',
    "Bezu teoremasiga ko'ra $P(x)$ ni $x - a$ ga bo'lgandagi qoldiq $P(a)$ ga teng. Bizda $a = 2$, shuning uchun $P(2) = 8 - 16 + 10 + 3$ ni hisoblaymiz. Qoldiq 5 ga teng."),
  sh(T2, 2, "$\\frac{a}{b} = 3$ bo'lsa, $\\frac{2a + b}{a - b}$ ifodaning qiymatini toping. Javobni o'nli kasr ko'rinishida yozing.", '3.5',
    "Shartdan $a = 3b$ kelib chiqadi (bunda $b \\ne 0$). Uni ifodaga qo'yamiz: $\\frac{6b + b}{3b - b} = \\frac{7b}{2b}$. $b$ ga qisqartirsak, natija $3{,}5$ bo'ladi."),
];

const ifoda3: SeedQuestion[] = [
  mc(T2, 3, "Soddalashtiring: $\\sqrt{11 - 6\\sqrt{2}}$", ['$3 - \\sqrt{2}$', '$\\sqrt{2} - 3$', '$3 + \\sqrt{2}$', '$3 - 2\\sqrt{2}$'],
    "$11 - 6\\sqrt{2} = 9 - 2 \\cdot 3 \\cdot \\sqrt{2} + 2 = (3 - \\sqrt{2})^2$. $\\sqrt{t^2} = |t|$ va $3 - \\sqrt{2} > 0$ bo'lgani uchun natija $3 - \\sqrt{2}$. $\\sqrt{2} - 3$ manfiy son, u arifmetik ildiz bo'la olmaydi."),
  mc(T2, 3, "$a + b + c = 0$ va $abc \\ne 0$ bo'lsa, $\\frac{a^3 + b^3 + c^3}{abc}$ ning qiymatini toping.", ['3', '0', '1', '-3'],
    "Ayniyat: $a^3 + b^3 + c^3 - 3abc = (a + b + c)(a^2 + b^2 + c^2 - ab - bc - ca)$. $a + b + c = 0$ bo'lganda $a^3 + b^3 + c^3 = 3abc$, demak kasr 3 ga teng. Masalan, $a = 1$, $b = 1$, $c = -2$: $\\frac{1 + 1 - 8}{-2} = 3$."),
  mc(T2, 3, "$x - \\frac{1}{x} = 3$ bo'lsa, $x^3 - \\frac{1}{x^3}$ ning qiymatini toping.", ['36', '27', '18', '30'],
    "Kublar ayirmasini ifodalaymiz: $x^3 - \\frac{1}{x^3} = \\left(x - \\frac{1}{x}\\right)^3 + 3\\left(x - \\frac{1}{x}\\right)$. Demak, $27 + 3 \\cdot 3 = 36$."),
  mc(T2, 3, "Kasr maxrajini irratsionallikdan qutqaring: $\\frac{1}{1 + \\sqrt{2} + \\sqrt{3}}$",
    ['$\\frac{2 + \\sqrt{2} - \\sqrt{6}}{4}$', '$\\frac{2 + \\sqrt{2} + \\sqrt{6}}{4}$', '$\\frac{1 + \\sqrt{2} - \\sqrt{3}}{2}$', '$\\frac{2 - \\sqrt{2} + \\sqrt{6}}{4}$'],
    "Avval $1 + \\sqrt{2} - \\sqrt{3}$ ga ko'paytiramiz: maxraj $(1 + \\sqrt{2})^2 - 3 = 2\\sqrt{2}$. So'ng $\\sqrt{2}$ ga ko'paytiramiz: $\\frac{(1 + \\sqrt{2} - \\sqrt{3})\\sqrt{2}}{4} = \\frac{\\sqrt{2} + 2 - \\sqrt{6}}{4}$."),
  mc(T2, 3, "Soddalashtiring: $\\frac{1}{a(a + 1)} + \\frac{1}{(a + 1)(a + 2)} + \\frac{1}{(a + 2)(a + 3)}$",
    ['$\\frac{3}{a(a + 3)}$', '$\\frac{1}{a(a + 3)}$', '$\\frac{3}{(a + 1)(a + 2)}$', '$\\frac{3}{a + 3}$'],
    "Har bir kasrni ayirmaga yoyamiz: $\\frac{1}{k(k + 1)} = \\frac{1}{k} - \\frac{1}{k + 1}$. Yig'indida o'rtadagi hadlar qisqaradi: $\\frac{1}{a} - \\frac{1}{a + 3} = \\frac{3}{a(a + 3)}$."),
  mc(T2, 3, "$x^4 + 4$ ko'phadni ko'paytuvchilarga ajrating.",
    ['$(x^2 + 2x + 2)(x^2 - 2x + 2)$', '$(x^2 + 2)^2$', '$(x^2 + 2)(x^2 - 2)$', '$(x^2 + 2x + 2)(x^2 - 2x - 2)$'],
    "To'la kvadratgacha to'ldiramiz: $x^4 + 4 = x^4 + 4x^2 + 4 - 4x^2 = (x^2 + 2)^2 - (2x)^2$. Kvadratlar ayirmasi: $(x^2 + 2 - 2x)(x^2 + 2 + 2x)$."),
  mc(T2, 3, "$a > 0$, $b > 0$, $a \\ne b$ bo'lsa, ifodani soddalashtiring: $\\frac{a - b}{a^{\\frac12} - b^{\\frac12}} - \\frac{a^{\\frac32} - b^{\\frac32}}{a - b}$",
    ['$\\frac{\\sqrt{ab}}{\\sqrt{a} + \\sqrt{b}}$', '$\\frac{\\sqrt{ab}}{\\sqrt{a} - \\sqrt{b}}$', '1', '$\\frac{a + b}{\\sqrt{a} + \\sqrt{b}}$'],
    "Birinchi kasr: $\\frac{(\\sqrt{a} - \\sqrt{b})(\\sqrt{a} + \\sqrt{b})}{\\sqrt{a} - \\sqrt{b}} = \\sqrt{a} + \\sqrt{b}$. Ikkinchisi kublar ayirmasi bilan: $\\frac{a + \\sqrt{ab} + b}{\\sqrt{a} + \\sqrt{b}}$. Ayirma $\\frac{(\\sqrt{a} + \\sqrt{b})^2 - a - \\sqrt{ab} - b}{\\sqrt{a} + \\sqrt{b}} = \\frac{\\sqrt{ab}}{\\sqrt{a} + \\sqrt{b}}$."),
  mc(T2, 3, "$a + b = 5$ va $a^2 + b^2 = 13$ bo'lsa, $a^4 + b^4$ ning qiymatini toping.", ['97', '169', '133', '85'],
    "$2ab = (a + b)^2 - (a^2 + b^2) = 25 - 13 = 12$, ya'ni $ab = 6$. So'ng $a^4 + b^4 = (a^2 + b^2)^2 - 2a^2b^2 = 169 - 72 = 97$. Tekshiruv: $a = 3$, $b = 2$ uchun $81 + 16 = 97$."),
  sh(T2, 3, "$P(x)$ ko'phadni $x - 1$ ga bo'lganda qoldiq 3, $x - 2$ ga bo'lganda qoldiq 5 ga teng. $P(x)$ ni $(x - 1)(x - 2)$ ga bo'lgandagi qoldiq $R(x)$ bo'lsa, $R(10)$ ni toping.", '21',
    "Ikkinchi darajali ko'phadga bo'lishdagi qoldiq chiziqli: $R(x) = kx + m$. Bezu teoremasiga ko'ra $R(1) = P(1) = 3$ va $R(2) = P(2) = 5$, ya'ni $k + m = 3$, $2k + m = 5$. Bundan $k = 2$, $m = 1$, $R(x) = 2x + 1$ va $R(10) = 21$."),
  sh(T2, 3, "Hisoblang: $\\frac{2025^3 - 1}{2025^2 + 2025 + 1}$", '2024',
    "Kublar ayirmasi: $a^3 - 1 = (a - 1)(a^2 + a + 1)$. $a = 2025$ da kasr $a - 1 = 2024$ ga teng."),
];

// ───────────────────────────── 3. Tenglamalar ─────────────────────────────

const teng1: SeedQuestion[] = [
  mc(T3, 1, 'Tenglamani yeching: $3(x - 2) = x + 8$', ['7', '5', '1', '-7'],
    "Qavsni ochamiz: $3x - 6 = x + 8$. Noma'lumlarni bir tomonga yig'amiz: $2x = 14$, $x = 7$. Qavsni ochishda 2 ni 3 ga ko'paytirmaslik 5 javobiga olib keladi."),
  mc(T3, 1, 'Tenglamani yeching: $x^2 - 7x + 12 = 0$', ['3 va 4', '-3 va -4', '2 va 6', '1 va 12'],
    "Viyet teoremasi bo'yicha ildizlar yig'indisi 7, ko'paytmasi 12. Bunday sonlar 3 va 4: $9 - 21 + 12 = 0$ va $16 - 28 + 12 = 0$."),
  mc(T3, 1, "$2x^2 - 9x + 4 = 0$ tenglama ildizlarining yig'indisini toping.", ['$4{,}5$', '9', '$-4{,}5$', '2'],
    "Viyet teoremasi: $x_1 + x_2 = -\\frac{b}{a} = \\frac{9}{2} = 4{,}5$. Bosh koeffitsient 2 ga bo'lishni unutish 9 javobini beradi."),
  mc(T3, 1, 'Tenglamani yeching: $|x - 3| = 5$', ['-2 va 8', '8', '-8 va 2', '2 va 8'],
    "Modul ta'rifiga ko'ra $x - 3 = 5$ yoki $x - 3 = -5$. Bundan $x = 8$ yoki $x = -2$."),
  mc(T3, 1, 'Tenglamalar sistemasini yeching: $\\begin{cases} x + y = 10 \\\\ x - y = 4 \\end{cases}$', ['$(7; 3)$', '$(3; 7)$', '$(6; 4)$', '$(7; -3)$'],
    "Tenglamalarni qo'shamiz: $2x = 14$, $x = 7$. Birinchi tenglamadan $y = 10 - 7 = 3$. Javob $(7; 3)$."),
  mc(T3, 1, 'Tenglamani yeching: $\\frac{x + 4}{3} = \\frac{x - 1}{2}$', ['11', '-11', '5', '9'],
    "Proporsiya xossasi: $2(x + 4) = 3(x - 1)$, ya'ni $2x + 8 = 3x - 3$. Bundan $x = 11$. Tekshiruv: $\\frac{15}{3} = \\frac{10}{2} = 5$."),
  mc(T3, 1, 'Tenglamani yeching: $\\sqrt{x + 3} = 4$', ['13', '1', '19', '7'],
    "Ikkala tomonni kvadratga ko'taramiz: $x + 3 = 16$, $x = 13$. Tekshiruv: $\\sqrt{16} = 4$. 1 javobi kvadratga ko'tarmasdan $x + 3 = 4$ deb olinganda chiqadi."),
  mc(T3, 1, "$x^4 - 5x^2 + 4 = 0$ tenglama nechta haqiqiy ildizga ega?", ['4', '2', '3', '1'],
    "$t = x^2 \\ge 0$ belgilaymiz: $t^2 - 5t + 4 = 0$, $t = 1$ yoki $t = 4$. Ikkalasi ham musbat, shuning uchun $x = \\pm 1$ va $x = \\pm 2$ — jami 4 ta ildiz."),
  sh(T3, 1, "Ota o'g'lidan 4 marta katta. 5 yildan keyin ota o'g'lidan 3 marta katta bo'ladi. O'g'il hozir necha yoshda?", '10',
    "O'g'il $x$ yoshda, ota $4x$ yoshda bo'lsin. 5 yildan keyin: $4x + 5 = 3(x + 5)$, ya'ni $4x + 5 = 3x + 15$, $x = 10$. Tekshiruv: 40 va 10 yosh, 5 yildan keyin 45 va 15."),
  sh(T3, 1, "$x^2 = 2x + 15$ tenglamaning musbat ildizini toping.", '5',
    "Tenglamani $x^2 - 2x - 15 = 0$ ko'rinishiga keltiramiz. Ildizlar ko'paytmasi $-15$, yig'indisi 2: $x = 5$ va $x = -3$. Musbat ildiz 5."),
];

const teng2: SeedQuestion[] = [
  mc(T3, 2, 'Tenglamani yeching: $\\frac{x^2 - x - 6}{x - 3} = 2x$', ['2', '3', '2 va 3', '-2'],
    "Surat $x^2 - x - 6 = (x - 3)(x + 2)$. $x \\ne 3$ shartida kasr $x + 2$ ga teng: $x + 2 = 2x$, $x = 2$. Yechim $x = 2$ yagona (3 aniqlanish sohasiga kirmaydi)."),
  mc(T3, 2, 'Tenglamani yeching: $\\sqrt{2x + 7} = x + 2$', ['1', '1 va -3', '-3', '3'],
    "Kvadratga ko'taramiz: $2x + 7 = x^2 + 4x + 4$, ya'ni $x^2 + 2x - 3 = 0$, $x = 1$ yoki $x = -3$. O'ng tomon manfiy bo'lmasligi kerak: $x = -3$ da $x + 2 = -1 < 0$ — begona ildiz. Javob: $x = 1$."),
  mc(T3, 2, "$x^2 - 6x + 4 = 0$ tenglamaning ildizlari $x_1$ va $x_2$ bo'lsa, $x_1^2 + x_2^2$ ni toping.", ['28', '36', '44', '20'],
    "Viyet teoremasiga ko'ra $x_1 + x_2 = 6$ va $x_1 x_2 = 4$. Kvadratlar yig'indisini shu qiymatlar orqali ifodalaymiz: $x_1^2 + x_2^2 = (x_1 + x_2)^2 - 2x_1x_2 = 36 - 8$. Natija 28 ga teng."),
  mc(T3, 2, "$|2x - 1| = x + 4$ tenglama ildizlarining yig'indisini toping.", ['4', '5', '6', '-6'],
    "1-hol: $2x - 1 = x + 4$, $x = 5$. 2-hol: $2x - 1 = -(x + 4)$, $3x = -3$, $x = -1$. Ikkalasida ham $x + 4 \\ge 0$, demak ikkala ildiz to'g'ri. Yig'indi $5 + (-1) = 4$."),
  mc(T3, 2, "$\\begin{cases} 2x + 3y = 13 \\\\ 3x - y = 3 \\end{cases}$ sistemaning yechimi $(x; y)$ bo'lsa, $x + y$ ni toping.", ['5', '6', '4', '7'],
    "Ikkinchi tenglamadan $y = 3x - 3$. Birinchisiga qo'yamiz: $2x + 9x - 9 = 13$, $11x = 22$, $x = 2$, $y = 3$. Demak, $x + y = 5$."),
  mc(T3, 2, "$a$ ning qanday qiymatida $x^2 + 6x + a = 0$ tenglama yagona ildizga ega?", ['9', '36', '3', '-9'],
    "Kvadrat tenglama yagona ildizga ega bo'lishi uchun diskriminant nolga teng bo'lishi kerak: $D = 36 - 4a = 0$, $a = 9$. Bunda $x^2 + 6x + 9 = (x + 3)^2$, ildiz $x = -3$."),
  mc(T3, 2, "$x^4 - 13x^2 + 36 = 0$ tenglama barcha ildizlarining ko'paytmasini toping.", ['36', '-36', '13', '6'],
    "$t = x^2$: $t^2 - 13t + 36 = 0$, $t = 4$ yoki $t = 9$. Ildizlar $\\pm 2$, $\\pm 3$. Ko'paytma $(2)(-2)(3)(-3) = 36$."),
  mc(T3, 2, "Ikki natural sonning yig'indisi 20 ga, kvadratlarining ayirmasi 80 ga teng. Shu sonlarning kattasini toping.", ['12', '10', '16', '8'],
    "$a + b = 20$ va $a^2 - b^2 = (a - b)(a + b) = 80$, demak $a - b = 4$. Sistemadan $a = 12$, $b = 8$. Tekshiruv: $144 - 64 = 80$."),
  sh(T3, 2, "Motorli qayiq daryo oqimi bo'yicha 36 km ni 2 soatda, oqimga qarshi esa 3 soatda o'tdi. Daryo oqimining tezligini toping. (km/soat da)", '3',
    "Oqim bo'yicha tezlik $36 : 2 = 18$ km/soat, oqimga qarshi $36 : 3 = 12$ km/soat. Qayiqning o'z tezligi $v$, oqim $u$: $v + u = 18$, $v - u = 12$. Bundan $u = 3$ km/soat."),
  sh(T3, 2, "$\\frac{1}{x} + \\frac{1}{x + 2} = \\frac{4}{3}$ tenglama ildizlarining yig'indisini toping. Javobni o'nli kasr ko'rinishida yozing.", '-0.5',
    "Umumiy maxrajga keltiramiz: $3(2x + 2) = 4x(x + 2)$, ya'ni $4x^2 + 2x - 6 = 0$ yoki $2x^2 + x - 3 = 0$. Ildizlar $x = 1$ va $x = -1{,}5$; ikkalasi ham maxrajni nolga aylantirmaydi. Yig'indi $-0{,}5$."),
];

const teng3: SeedQuestion[] = [
  mc(T3, 3, "$a$ ning nechta butun qiymatida $x^2 - 2ax + a^2 - 1 = 0$ tenglamaning ikkala ildizi ham $(-2; 4)$ oraliqqa tegishli bo'ladi?", ['3', '4', '5', '2'],
    "Tenglama $(x - a)^2 = 1$ ko'rinishida, ildizlari $a - 1$ va $a + 1$. Shartlar: $a - 1 > -2$ va $a + 1 < 4$, ya'ni $-1 < a < 3$. Butun qiymatlar 0, 1, 2 — jami 3 ta."),
  mc(T3, 3, 'Tenglamani yeching: $\\sqrt{x + 5} + \\sqrt{x} = 5$', ['4', '2', '16', '9'],
    "$\\sqrt{x + 5} = 5 - \\sqrt{x}$ deb kvadratga ko'taramiz: $x + 5 = 25 - 10\\sqrt{x} + x$, bundan $10\\sqrt{x} = 20$, $\\sqrt{x} = 2$, $x = 4$. Tekshiruv: $\\sqrt{9} + \\sqrt{4} = 5$."),
  mc(T3, 3, "$|x - 1| + |x - 5| = 6$ tenglama ildizlarining yig'indisini toping.", ['6', '5', '12', '3'],
    "$x < 1$ da: $6 - 2x = 6$, $x = 0$. $1 \\le x \\le 5$ da chap tomon doim 4, yechim yo'q. $x > 5$ da: $2x - 6 = 6$, $x = 6$. Ildizlar 0 va 6, yig'indisi 6."),
  mc(T3, 3, "$(x^2 + x)^2 - 8(x^2 + x) + 12 = 0$ tenglama barcha ildizlarining yig'indisini toping.", ['-2', '8', '-1', '2'],
    "$t = x^2 + x$: $t^2 - 8t + 12 = 0$, $t = 2$ yoki $t = 6$. $x^2 + x - 2 = 0$ dan $x = 1, -2$; $x^2 + x - 6 = 0$ dan $x = 2, -3$. Yig'indi $1 - 2 + 2 - 3 = -2$."),
  mc(T3, 3, "$\\begin{cases} x^2 + y^2 = 25 \\\\ xy = 12 \\end{cases}$ sistema nechta yechimga ega?", ['4', '2', '1', '8'],
    "$(x + y)^2 = 25 + 24 = 49$, demak $x + y = 7$ yoki $x + y = -7$. Har bir holda $xy = 12$ bilan ikkita yechim: $(3; 4)$, $(4; 3)$, $(-3; -4)$, $(-4; -3)$. Jami 4 ta."),
  mc(T3, 3, "$a$ ning qanday qiymatida $(a - 2)x = a^2 - 4$ tenglama cheksiz ko'p yechimga ega?", ['2', '-2', '2 va -2', '0'],
    "$a = 2$ da tenglama $0 \\cdot x = 0$ ko'rinishiga keladi — har qanday $x$ yechim. $a = -2$ da $-4x = 0$, yagona yechim $x = 0$. Boshqa $a$ larda yagona yechim $x = a + 2$."),
  mc(T3, 3, "Ikki ishchi birgalikda ishni 12 kunda bajaradi. Birinchi ishchi yolg'iz o'zi ishni ikkinchisiga qaraganda 10 kun tezroq bajaradi. Ikkinchi ishchi ishni yolg'iz necha kunda bajaradi?", ['30', '20', '24', '36'],
    "Birinchi ishchi $x$ kunda, ikkinchisi $x + 10$ kunda bajarsin: $\\frac{1}{x} + \\frac{1}{x + 10} = \\frac{1}{12}$. Bundan $x^2 - 14x - 120 = 0$, $x = 20$ (manfiy ildiz yaramaydi). Ikkinchi ishchi $20 + 10 = 30$ kunda bajaradi."),
  mc(T3, 3, 'Tenglamani yeching: $\\frac{x}{x - 1} - \\frac{2}{x + 1} = \\frac{4}{x^2 - 1}$', ['2', '2 va -1', '-1', "Yechimi yo'q"],
    "Umumiy maxraj $x^2 - 1$, $x \\ne \\pm 1$. Suratlar: $x(x + 1) - 2(x - 1) = 4$, ya'ni $x^2 - x - 2 = 0$, $x = 2$ yoki $x = -1$. $x = -1$ maxrajni nolga aylantiradi, shuning uchun yechim faqat $x = 2$."),
  sh(T3, 3, "$x^2 - 5x + 2 = 0$ tenglamaning ildizlari $x_1$ va $x_2$ bo'lsa, $x_1^3 + x_2^3$ ni toping.", '95',
    "Viyet teoremasiga ko'ra $x_1 + x_2 = 5$ va $x_1 x_2 = 2$. Kublar yig'indisini shu qiymatlar orqali ifodalaymiz: $x_1^3 + x_2^3 = (x_1 + x_2)^3 - 3x_1x_2(x_1 + x_2) = 125 - 30$. Natija 95 ga teng."),
  sh(T3, 3, "Avtomobil 300 km masofani bosib o'tishi kerak. Agar u tezligini 10 km/soat oshirsa, manzilga 1 soat oldin yetib boradi. Avtomobilning dastlabki tezligini toping. (km/soat da)", '50',
    "Tezlik $v$ bo'lsin: $\\frac{300}{v} - \\frac{300}{v + 10} = 1$. Bundan $3000 = v^2 + 10v$, $v^2 + 10v - 3000 = 0$, $v = 50$ (ikkinchi ildiz $-60$ manfiy). Tekshiruv: $6 - 5 = 1$ soat."),
];

// ───────────────────────────── 4. Tengsizliklar ─────────────────────────────

const tengs1: SeedQuestion[] = [
  mc(T4, 1, 'Tengsizlikni yeching: $3x - 5 > 7$', ['$(4; +\\infty)$', '$(-\\infty; 4)$', '$[4; +\\infty)$', '$\\left(\\frac{2}{3}; +\\infty\\right)$'],
    "$3x > 12$, ikkala tomonni musbat 3 ga bo'lamiz: $x > 4$. Tengsizlik qat'iy, shuning uchun 4 yechimga kirmaydi: $(4; +\\infty)$."),
  mc(T4, 1, 'Tengsizlikni yeching: $-2x \\le 8$', ['$[-4; +\\infty)$', '$(-\\infty; -4]$', '$[4; +\\infty)$', '$(-\\infty; 4]$'],
    "Ikkala tomonni manfiy $-2$ ga bo'lamiz va tengsizlik belgisini teskarisiga o'zgartiramiz: $x \\ge -4$. Javob $[-4; +\\infty)$."),
  mc(T4, 1, 'Tengsizlikni yeching: $x^2 < 9$', ['$(-3; 3)$', '$(-\\infty; 3)$', '$(-\\infty; -3) \\cup (3; +\\infty)$', '$(-9; 9)$'],
    "$x^2 - 9 < 0$, ya'ni $(x - 3)(x + 3) < 0$. Parabola shoxlari yuqoriga qaragan, ildizlar orasida manfiy: $-3 < x < 3$. Faqat $x < 3$ deb yozish manfiy sonlarni ($x = -5$ ham) noto'g'ri qo'shib yuboradi."),
  mc(T4, 1, 'Tengsizlikni yeching: $(x - 1)(x + 4) \\ge 0$', ['$(-\\infty; -4] \\cup [1; +\\infty)$', '$[-4; 1]$', '$(-\\infty; -1] \\cup [4; +\\infty)$', '$[-1; 4]$'],
    "Ildizlar $-4$ va 1. Ko'paytma ildizlardan tashqarida musbat, ular orasida manfiy. Tengsizlik noqat'iy, ildizlar ham kiradi: $(-\\infty; -4] \\cup [1; +\\infty)$."),
  mc(T4, 1, 'Tengsizlikni yeching: $|x - 2| < 3$', ['$(-1; 5)$', '$(-5; 1)$', '$(-\\infty; -1) \\cup (5; +\\infty)$', '$(-1; 3)$'],
    "$|x - 2| < 3$ qo'sh tengsizlikka teng kuchli: $-3 < x - 2 < 3$. Har bir qismga 2 qo'shamiz: $-1 < x < 5$."),
  mc(T4, 1, "$\\begin{cases} 2x - 1 > 3 \\\\ x + 4 \\le 10 \\end{cases}$ tengsizliklar sistemasini qanoatlantiruvchi butun sonlar nechta?", ['4', '5', '3', '6'],
    "Birinchi tengsizlikdan $x > 2$, ikkinchisidan $x \\le 6$. Yechim $(2; 6]$, undagi butun sonlar 3, 4, 5, 6 — jami 4 ta."),
  mc(T4, 1, "Quyidagi sonlardan qaysi biri $x^2 - 5x + 4 < 0$ tengsizlikning yechimi bo'ladi?", ['2', '0', '4', '5'],
    "Ildizlar 1 va 4, yechim $(1; 4)$ oraliq. Bu oraliqqa faqat 2 tegishli: $4 - 10 + 4 = -2 < 0$. $x = 4$ da ifoda 0 ga teng, qat'iy tengsizlik bajarilmaydi."),
  mc(T4, 1, "$\\sqrt{x - 5}$ ifoda $x$ ning qanday qiymatlarida ma'noga ega?", ['$[5; +\\infty)$', '$(5; +\\infty)$', '$(-\\infty; 5]$', '$[-5; +\\infty)$'],
    "Juft darajali ildiz ostidagi ifoda manfiy bo'lmasligi kerak: $x - 5 \\ge 0$, $x \\ge 5$. $x = 5$ da $\\sqrt{0} = 0$ — ma'noga ega, shuning uchun 5 kiradi."),
  sh(T4, 1, "$5 - 2x > -9$ tengsizlikni qanoatlantiruvchi eng katta butun sonni toping.", '6',
    "$-2x > -14$, manfiy songa bo'lganda belgi o'zgaradi: $x < 7$. Qat'iy tengsizlik bo'lgani uchun eng katta butun yechim 6."),
  sh(T4, 1, "$x^2 \\le 20$ tengsizlikni qanoatlantiruvchi natural sonlar nechta?", '4',
    "$4^2 = 16 \\le 20$, $5^2 = 25 > 20$. Demak, natural yechimlar 1, 2, 3, 4 — jami 4 ta."),
];

const tengs2: SeedQuestion[] = [
  mc(T4, 2, 'Tengsizlikni yeching: $\\frac{(x + 2)(x - 3)}{x - 5} \\le 0$',
    ['$(-\\infty; -2] \\cup [3; 5)$', '$(-\\infty; -2] \\cup [3; 5]$', '$[-2; 3] \\cup (5; +\\infty)$', '$(-\\infty; -2) \\cup (3; 5)$'],
    "Intervallar usuli: kritik nuqtalar $-2$, 3 (kiradi) va 5 (maxrajni nolga aylantiradi, kirmaydi). Ishoralar o'ngdan chapga: $(5; +\\infty)$ da $+$, $(3; 5)$ da $-$, $(-2; 3)$ da $+$, $(-\\infty; -2)$ da $-$. Javob $(-\\infty; -2] \\cup [3; 5)$."),
  mc(T4, 2, 'Tengsizlikni yeching: $x^2 - 2x - 15 > 0$', ['$(-\\infty; -3) \\cup (5; +\\infty)$', '$(-3; 5)$', '$(-\\infty; -5) \\cup (3; +\\infty)$', '$(-5; 3)$'],
    "Ildizlar: $x^2 - 2x - 15 = (x - 5)(x + 3)$, ya'ni $-3$ va 5. Parabola shoxlari yuqoriga, ifoda ildizlardan tashqarida musbat: $(-\\infty; -3) \\cup (5; +\\infty)$."),
  mc(T4, 2, 'Tengsizlikni yeching: $|2x - 3| \\ge 5$', ['$(-\\infty; -1] \\cup [4; +\\infty)$', '$[-1; 4]$', '$(-\\infty; -4] \\cup [1; +\\infty)$', '$(-\\infty; -1) \\cup (4; +\\infty)$'],
    "$|t| \\ge 5$ bo'lsa, $t \\ge 5$ yoki $t \\le -5$. $2x - 3 \\ge 5$ dan $x \\ge 4$; $2x - 3 \\le -5$ dan $x \\le -1$. Tengsizlik noqat'iy, chegaralar kiradi."),
  mc(T4, 2, "$\\frac{x - 2}{x + 3} < 0$ tengsizlikning nechta butun yechimi bor?", ['4', '5', '6', '3'],
    "Kasr manfiy bo'lishi uchun surat va maxraj har xil ishorali bo'lishi kerak: $-3 < x < 2$. Butun yechimlar $-2, -1, 0, 1$ — jami 4 ta (chegaralar kirmaydi)."),
  mc(T4, 2, 'Tengsizlikni yeching: $\\sqrt{x + 3} < 2$', ['$[-3; 1)$', '$(-\\infty; 1)$', '$(-3; 1)$', '$[-3; 1]$'],
    "Ikkala tomon manfiy emas, kvadratga ko'taramiz va aniqlanish sohasini hisobga olamiz: $0 \\le x + 3 < 4$. Bundan $-3 \\le x < 1$. Sohani unutish $(-\\infty; 1)$ xatosiga olib keladi."),
  mc(T4, 2, "$y = \\sqrt{6 - x - x^2}$ funksiyaning aniqlanish sohasini toping.", ['$[-3; 2]$', '$[-2; 3]$', '$(-3; 2)$', '$(-\\infty; -3] \\cup [2; +\\infty)$'],
    "$6 - x - x^2 \\ge 0$, ya'ni $x^2 + x - 6 \\le 0$. Ildizlar $-3$ va 2, ifoda ular orasida manfiy emas: $[-3; 2]$."),
  mc(T4, 2, 'Quyidagi tengsizliklardan qaysi biri yechimga ega emas?', ['$x^2 + 2x + 3 < 0$', '$x^2 - 4 < 0$', '$x^2 + 2x + 1 \\le 0$', '$x^2 - x - 1 > 0$'],
    "$x^2 + 2x + 3 = (x + 1)^2 + 2 \\ge 2$ — har doim musbat, demak u manfiy bo'la olmaydi. $x^2 + 2x + 1 \\le 0$ esa $x = -1$ da bajariladi, qolgan ikkitasining yechimlari oraliqlardan iborat."),
  mc(T4, 2, 'Tengsizliklar sistemasini yeching: $\\begin{cases} x^2 - 9 < 0 \\\\ 2x + 1 > 0 \\end{cases}$',
    ['$\\left(-\\frac{1}{2}; 3\\right)$', '$\\left(-3; -\\frac{1}{2}\\right)$', '$(-3; 3)$', '$\\left(-\\frac{1}{2}; +\\infty\\right)$'],
    "Birinchi tengsizlik: $-3 < x < 3$. Ikkinchisi: $x > -\\frac{1}{2}$. Kesishmasi $\\left(-\\frac{1}{2}; 3\\right)$."),
  sh(T4, 2, "$x^2 - 3x - 10 \\le 0$ tengsizlikning butun yechimlari nechta?", '8',
    "$x^2 - 3x - 10 = (x - 5)(x + 2)$, yechim $[-2; 5]$. Butun sonlar $-2$ dan 5 gacha: $5 - (-2) + 1 = 8$ ta."),
  sh(T4, 2, "$\\frac{x - 6}{x + 1} \\le 0$ tengsizlikning barcha butun yechimlari yig'indisini toping.", '21',
    "Yechim $(-1; 6]$: $x = -1$ maxrajni nolga aylantiradi, $x = 6$ esa kiradi. Butun yechimlar 0, 1, 2, 3, 4, 5, 6, yig'indisi 21."),
];

const tengs3: SeedQuestion[] = [
  mc(T4, 3, "$\\frac{(x - 4)^2(x + 2)}{x - 3} \\le 0$ tengsizlikning nechta butun yechimi bor?", ['6', '5', '7', '4'],
    "Kritik nuqtalar: $-2$, 3 (kirmaydi) va 4 (juft karrali ildiz — ishora o'zgarmaydi). $(-2; 3)$ da kasr manfiy, $3$ dan o'ngda musbat, lekin $x = 4$ da kasr 0 ga teng va yechim bo'ladi. Yechim $[-2; 3) \\cup \\{4\\}$, butun sonlar $-2, -1, 0, 1, 2, 4$ — 6 ta. Alohida nuqta 4 ni unutish 5 javobini beradi."),
  mc(T4, 3, 'Tengsizlikni yeching: $|x^2 - 5x| < 6$', ['$(-1; 2) \\cup (3; 6)$', '$(-1; 6)$', '$(2; 3)$', '$(-6; -3) \\cup (-2; 1)$'],
    "Qo'sh tengsizlik: $-6 < x^2 - 5x < 6$. $x^2 - 5x - 6 < 0$ dan $(-1; 6)$; $x^2 - 5x + 6 > 0$ dan $x < 2$ yoki $x > 3$. Kesishma $(-1; 2) \\cup (3; 6)$."),
  mc(T4, 3, 'Tengsizlikni yeching: $\\sqrt{x + 7} > x + 1$', ['$[-7; 2)$', '$[-1; 2)$', '$(-3; 2)$', '$[-7; -1)$'],
    "1-hol: $x + 1 < 0$ va $x + 7 \\ge 0$ — chap tomon manfiy emas, tengsizlik bajariladi: $[-7; -1)$. 2-hol: $x \\ge -1$, kvadratga ko'taramiz: $x + 7 > x^2 + 2x + 1$, $x^2 + x - 6 < 0$, $(-3; 2)$, ya'ni $[-1; 2)$. Birlashma $[-7; 2)$."),
  mc(T4, 3, "$a$ ning nechta butun qiymatida $x^2 + 2ax + 9 > 0$ tengsizlik barcha haqiqiy $x$ lar uchun bajariladi?", ['5', '7', '6', '4'],
    "Shoxlari yuqoriga qaragan parabola hamma joyda musbat bo'lishi uchun $D < 0$: $4a^2 - 36 < 0$, ya'ni $-3 < a < 3$. Butun qiymatlar $-2, -1, 0, 1, 2$ — 5 ta. $a = \\pm 3$ da $D = 0$ va bitta nuqtada ifoda 0 ga teng."),
  mc(T4, 3, "$y = \\sqrt{\\frac{x + 3}{2 - x}} + \\sqrt{x}$ funksiyaning aniqlanish sohasini toping.", ['$[0; 2)$', '$[0; 2]$', '$[-3; 2)$', '$(0; 2)$'],
    "Birinchi ildiz uchun $\\frac{x + 3}{2 - x} \\ge 0$, ya'ni $[-3; 2)$ (2 maxrajni nolga aylantiradi). Ikkinchi ildiz uchun $x \\ge 0$. Kesishma $[0; 2)$."),
  mc(T4, 3, 'Tengsizlikni yeching: $\\frac{2}{x - 1} \\ge 1$', ['$(1; 3]$', '$(-\\infty; 3]$', '$[1; 3]$', '$(-\\infty; 1) \\cup [3; +\\infty)$'],
    "Maxrajga ko'paytirib bo'lmaydi (uning ishorasi noma'lum). $\\frac{2}{x - 1} - 1 \\ge 0$ dan $\\frac{3 - x}{x - 1} \\ge 0$. Intervallar usuli: yechim $1 < x \\le 3$."),
  mc(T4, 3, 'Tengsizlikni yeching: $|x - 1| + |x + 2| \\le 5$', ['$[-3; 2]$', '$[-2; 1]$', '$(-3; 2)$', '$[-2; 3]$'],
    "$-2 \\le x \\le 1$ da yig'indi doim 3 ga teng, tengsizlik bajariladi. $x > 1$ da $2x + 1 \\le 5$, $x \\le 2$. $x < -2$ da $-2x - 1 \\le 5$, $x \\ge -3$. Birlashma $[-3; 2]$."),
  mc(T4, 3, 'Tengsizliklar sistemasini yeching: $\\begin{cases} x^2 - 4x - 5 \\le 0 \\\\ x^2 > 4 \\end{cases}$', ['$(2; 5]$', '$[2; 5]$', '$[-1; 2)$', '$(-2; 5]$'],
    "Birinchi tengsizlik: $(x - 5)(x + 1) \\le 0$, $[-1; 5]$. Ikkinchisi: $x < -2$ yoki $x > 2$. $[-1; 5]$ ning $x < -2$ bilan kesishmasi bo'sh, $x > 2$ bilan kesishmasi $(2; 5]$."),
  sh(T4, 3, "$(x^2 - 1)(x^2 - 16) < 0$ tengsizlikning nechta butun yechimi bor?", '4',
    "$t = x^2$ uchun $(t - 1)(t - 16) < 0$, ya'ni $1 < x^2 < 16$, bu $1 < |x| < 4$ demakdir. Butun yechimlar $\\pm 2$, $\\pm 3$ — jami 4 ta."),
  sh(T4, 3, "$a$ ning qanday eng kichik butun qiymatida $x^2 - 6x + a > 0$ tengsizlik barcha haqiqiy $x$ lar uchun bajariladi?", '10',
    "Parabola hamma joyda musbat bo'lishi uchun $D = 36 - 4a < 0$, ya'ni $a > 9$. $a = 9$ da $(x - 3)^2 > 0$ tengsizlik $x = 3$ da bajarilmaydi. Eng kichik butun qiymat 10."),
];

// ───────────────────────────── 5. Funksiyalar va grafiklar ─────────────────────────────

const func1: SeedQuestion[] = [
  mc(T5, 1, "$y = \\frac{1}{x - 3}$ funksiyaning aniqlanish sohasini toping.",
    ['$(-\\infty; 3) \\cup (3; +\\infty)$', '$(3; +\\infty)$', '$(-\\infty; -3) \\cup (-3; +\\infty)$', '$[3; +\\infty)$'],
    "Kasrning maxraji nolga teng bo'lmasligi kerak: $x - 3 \\ne 0$, $x \\ne 3$. Qolgan barcha haqiqiy sonlar sohaga kiradi: $(-\\infty; 3) \\cup (3; +\\infty)$."),
  mc(T5, 1, "$f(x) = 2x^2 - 3$ bo'lsa, $f(-2)$ ni toping.", ['5', '-11', '13', '1'],
    "Formulaga $x = -2$ ni qo'yamiz: $f(-2) = 2 \\cdot (-2)^2 - 3 = 2 \\cdot 4 - 3 = 5$. Avval darajaga ko'tariladi, so'ng 2 ga ko'paytiriladi. $(2 \\cdot (-2))^2 - 3 = 13$ deb hisoblash amallar tartibini buzish bo'ladi."),
  mc(T5, 1, "$y = 3x - 6$ funksiya grafigi $Ox$ o'qini qaysi nuqtada kesib o'tadi?", ['$(2; 0)$', '$(0; -6)$', '$(-2; 0)$', '$(6; 0)$'],
    "$Ox$ o'qida $y = 0$: $3x - 6 = 0$, $x = 2$. Kesishish nuqtasi $(2; 0)$. $(0; -6)$ esa grafikning $Oy$ o'qi bilan kesishish nuqtasi."),
  mc(T5, 1, "$y = x^2 - 4x + 1$ parabola uchining koordinatalarini toping.", ['$(2; -3)$', '$(-2; 13)$', '$(2; 1)$', '$(4; 1)$'],
    "Uchining abssissasi $x_0 = -\\frac{b}{2a} = \\frac{4}{2} = 2$. Ordinatasi $y_0 = 4 - 8 + 1 = -3$. Uch $(2; -3)$."),
  mc(T5, 1, "Quyidagi funksiyalardan qaysi biri juft?", ['$y = x^2 + |x|$', '$y = x^3 + 1$', '$y = x^2 + x$', '$y = 2x$'],
    "Juft funksiya uchun $f(-x) = f(x)$. $(-x)^2 + |-x| = x^2 + |x|$ — shart bajariladi. $y = 2x$ toq, qolgan ikkitasi na juft, na toq."),
  mc(T5, 1, "$y = -2x + 5$ funksiya haqida qaysi tasdiq to'g'ri?",
    ["Butun sonlar o'qida kamayadi", "Butun sonlar o'qida o'sadi", "Grafigi koordinatalar boshidan o'tadi", 'Toq funksiya'],
    "Chiziqli funksiya $y = kx + b$ da $k < 0$ bo'lsa, u kamayuvchi bo'ladi; bu yerda $k = -2$. $x = 0$ da $y = 5 \\ne 0$, shuning uchun grafik koordinatalar boshidan o'tmaydi va funksiya toq emas."),
  mc(T5, 1, "$y = x^2 + 1$ funksiyaning qiymatlar sohasini toping.", ['$[1; +\\infty)$', '$(1; +\\infty)$', '$[0; +\\infty)$', '$(-\\infty; 1]$'],
    "$x^2 \\ge 0$, shuning uchun $x^2 + 1 \\ge 1$; eng kichik qiymat 1 ga $x = 0$ da erishiladi. Qiymatlar sohasi $[1; +\\infty)$."),
  mc(T5, 1, "$y = x^2$ parabolani 3 birlik o'ngga va 2 birlik yuqoriga parallel ko'chirishdan qaysi funksiya grafigi hosil bo'ladi?",
    ['$y = (x - 3)^2 + 2$', '$y = (x + 3)^2 + 2$', '$y = (x - 3)^2 - 2$', '$y = (x - 2)^2 + 3$'],
    "O'ngga $a$ birlik siljitishda $x$ o'rniga $x - a$ yoziladi, yuqoriga $b$ birlik siljitishda funksiyaga $b$ qo'shiladi. Natija $y = (x - 3)^2 + 2$, uchi $(3; 2)$ nuqtada."),
  sh(T5, 1, "$f(x) = 4x - 7$ va $g(x) = x^2$ bo'lsa, $f(g(2))$ ni toping.", '9',
    "Avval ichki funksiya: $g(2) = 4$. So'ng $f(4) = 16 - 7 = 9$."),
  sh(T5, 1, "$y = \\frac{k}{x}$ funksiya grafigi $A(2; -6)$ nuqtadan o'tadi. $k$ ni toping.", '-12',
    "Grafik nuqtadan o'tsa, nuqta koordinatalari funksiya formulasini qanoatlantiradi. $x = 2$, $y = -6$ ni qo'yamiz: $-6 = \\frac{k}{2}$. Bundan $k = -12$."),
];

const func2: SeedQuestion[] = [
  mc(T5, 2, "$y = \\frac{\\sqrt{x + 2}}{x - 1}$ funksiyaning aniqlanish sohasini toping.",
    ['$[-2; 1) \\cup (1; +\\infty)$', '$(-2; 1) \\cup (1; +\\infty)$', '$[-2; +\\infty)$', '$(-\\infty; -2] \\cup (1; +\\infty)$'],
    "Ikki shart: ildiz ostida $x + 2 \\ge 0$, ya'ni $x \\ge -2$; maxraj $x - 1 \\ne 0$, ya'ni $x \\ne 1$. Natija $[-2; 1) \\cup (1; +\\infty)$."),
  mc(T5, 2, "$y = x^2 - 6x + 10$ funksiyaning qiymatlar sohasini toping.", ['$[1; +\\infty)$', '$[3; +\\infty)$', '$[10; +\\infty)$', '$(-\\infty; 1]$'],
    "To'la kvadrat ajratamiz: $y = (x - 3)^2 + 1$. Eng kichik qiymat 1 ($x = 3$ da), yuqoridan chegaralanmagan. Qiymatlar sohasi $[1; +\\infty)$; 3 — uchining abssissasi, qiymat emas."),
  mc(T5, 2, "$f(x) = \\frac{2x + 1}{3}$ funksiyaga teskari funksiyani toping.", ['$f^{-1}(x) = \\frac{3x - 1}{2}$', '$f^{-1}(x) = \\frac{3x + 1}{2}$', '$f^{-1}(x) = \\frac{3}{2x + 1}$', '$f^{-1}(x) = \\frac{2x - 1}{3}$'],
    "$y = \\frac{2x + 1}{3}$ dan $x$ ni topamiz: $3y = 2x + 1$, $x = \\frac{3y - 1}{2}$. O'zgaruvchilarni almashtirib $f^{-1}(x) = \\frac{3x - 1}{2}$. Tekshiruv: $f(1) = 1$ va $f^{-1}(1) = 1$; $f(4) = 3$ va $f^{-1}(3) = 4$."),
  mc(T5, 2, "$f(x)$ — davri 5 ga teng bo'lgan toq funksiya va $f(2) = 4$. $f(13)$ ni toping.", ['-4', '4', '0', '8'],
    "Davriylik: $f(13) = f(13 - 15) = f(-2)$. Toqlik: $f(-2) = -f(2) = -4$."),
  mc(T5, 2, "$y = x^2$ va $y = x + 2$ funksiyalar grafiklarining kesishish nuqtalarini toping.",
    ['$(-1; 1)$ va $(2; 4)$', '$(1; 1)$ va $(-2; 4)$', '$(-1; 1)$ va $(2; 2)$', '$(1; 3)$ va $(-2; 0)$'],
    "$x^2 = x + 2$, ya'ni $x^2 - x - 2 = 0$, $x = -1$ yoki $x = 2$. Ordinatalar: $y = (-1)^2 = 1$ va $y = 2^2 = 4$. Nuqtalar $(-1; 1)$ va $(2; 4)$."),
  mc(T5, 2, "$f(x) = x + 2$ va $g(x) = x^2$ bo'lsa, $g(f(x))$ ni toping.", ['$x^2 + 4x + 4$', '$x^2 + 2$', '$x^2 + 4$', '$x^2 + 2x + 4$'],
    "Murakkab funksiyada avval ichki funksiya $f(x) = x + 2$ hisoblanadi, so'ng natija kvadratga ko'tariladi. Demak, $g(f(x)) = (x + 2)^2 = x^2 + 4x + 4$. $x^2 + 2$ esa teskari tartibdagi kompozitsiya, ya'ni $f(g(x))$."),
  mc(T5, 2, "$y = -x^2 + 4x + 1$ funksiyaning o'sish oralig'ini toping.", ['$(-\\infty; 2]$', '$[2; +\\infty)$', '$(-\\infty; -2]$', '$[-2; +\\infty)$'],
    "Shoxlari pastga qaragan parabola uchigacha o'sadi, keyin kamayadi. Uchining abssissasi $x_0 = -\\frac{4}{2 \\cdot (-1)} = 2$. O'sish oralig'i $(-\\infty; 2]$."),
  mc(T5, 2, "$y = \\frac{3}{x - 2} + 1$ funksiya grafigining asimptotalarini toping.",
    ['$x = 2$ va $y = 1$', '$x = -2$ va $y = 1$', '$x = 2$ va $y = 3$', '$x = 1$ va $y = 2$'],
    "Bu $y = \\frac{3}{x}$ giperbolani 2 birlik o'ngga va 1 birlik yuqoriga ko'chirishdan hosil bo'ladi. Vertikal asimptota $x = 2$ (maxraj nol), gorizontal asimptota $y = 1$."),
  sh(T5, 2, "$y = x^2 + bx + c$ parabola $(0; 3)$ nuqtadan o'tadi va uchining abssissasi 2 ga teng. $y(5)$ ni toping.", '8',
    "$x = 0$ da $y = c = 3$. Uchining abssissasi $-\\frac{b}{2} = 2$, demak $b = -4$. Funksiya $y = x^2 - 4x + 3$, $y(5) = 25 - 20 + 3 = 8$."),
  sh(T5, 2, "$y = \\frac{x^2 - 9}{x + 3}$ funksiyaning barcha nollari yig'indisini toping.", '3',
    "Surat nolga teng: $x = 3$ yoki $x = -3$. Lekin $x = -3$ da maxraj nolga aylanadi — u aniqlanish sohasiga kirmaydi. Yagona nol $x = 3$, yig'indi 3."),
];

const func3: SeedQuestion[] = [
  mc(T5, 3, "$y = \\frac{2x + 1}{x - 1}$ funksiyaning qiymatlar sohasini toping.",
    ['$(-\\infty; 2) \\cup (2; +\\infty)$', '$(-\\infty; 1) \\cup (1; +\\infty)$', '$\\left(-\\infty; -\\frac{1}{2}\\right) \\cup \\left(-\\frac{1}{2}; +\\infty\\right)$', '$(-\\infty; +\\infty)$'],
    "Butun qismini ajratamiz: $y = \\frac{2(x - 1) + 3}{x - 1} = 2 + \\frac{3}{x - 1}$. $\\frac{3}{x - 1}$ nolga teng bo'lmaydi, shuning uchun $y \\ne 2$, qolgan barcha qiymatlarni qabul qiladi. $x \\ne 1$ — bu aniqlanish sohasi, qiymatlar sohasi emas."),
  mc(T5, 3, "$y = x^2 - 4x + 7$ funksiyaning $[0; 3]$ kesmadagi qiymatlar to'plamini toping.", ['$[3; 7]$', '$[4; 7]$', '$[3; 4]$', '$[3; +\\infty)$'],
    "Uchi $x_0 = 2$ kesmaga tegishli, $y(2) = 3$ — eng kichik qiymat. Kesma uchlarida $y(0) = 7$, $y(3) = 4$; eng kattasi 7. Qiymatlar to'plami $[3; 7]$."),
  mc(T5, 3, "$f(x)$ — haqiqiy sonlar to'plamida aniqlangan toq funksiya va $x > 0$ da $f(x) = x^2 - 2x$. $f(-3)$ ni toping.", ['-3', '3', '15', '-15'],
    "Toq funksiya uchun $f(-3) = -f(3)$. $f(3) = 9 - 6 = 3$, demak $f(-3) = -3$. Formulaga to'g'ridan-to'g'ri $-3$ ni qo'yish (15) xato, chunki formula faqat $x > 0$ da o'rinli."),
  mc(T5, 3, "$f(x) = \\frac{3x - 2}{x + 1}$ bo'lsa, $f^{-1}(4)$ ni toping.", ['-6', '2', '6', '-2'],
    "$f^{-1}(4) = a$ degani $f(a) = 4$: $\\frac{3a - 2}{a + 1} = 4$, $3a - 2 = 4a + 4$, $a = -6$. Tekshiruv: $f(-6) = \\frac{-20}{-5} = 4$. $f(4) = 2$ esa boshqa qiymat."),
  mc(T5, 3, "$a$ ning qanday qiymatida $y = |x^2 - 4|$ funksiya grafigi va $y = a$ to'g'ri chiziq aynan 3 ta umumiy nuqtaga ega?", ['4', '0', '2', '8'],
    "$y = x^2 - 4$ parabolaning $Ox$ dan pastki qismi ($-2 < x < 2$) yuqoriga akslantiriladi va $(0; 4)$ da «do'nglik» hosil bo'ladi. $0 < a < 4$ da 4 ta, $a > 4$ da 2 ta, $a = 0$ da 2 ta umumiy nuqta bor. Aynan 3 ta nuqta faqat $a = 4$ da: $x = 0$ va $x = \\pm 2\\sqrt{2}$."),
  mc(T5, 3, "$f(x) = 2x - 1$ bo'lsa, $f(f(f(2)))$ ni toping.", ['9', '7', '5', '17'],
    "Ichkaridan boshlaymiz: $f(2) = 3$, $f(3) = 5$, $f(5) = 9$. Umumiy ko'rinishda $f(f(f(x))) = 8x - 7$, $x = 2$ da 9."),
  mc(T5, 3, "$y = ax^2 + bx + c$ parabola $Ox$ o'qini $x = -1$ va $x = 3$ nuqtalarda, $Oy$ o'qini $(0; -6)$ nuqtada kesadi. Parabola uchini toping.",
    ['$(1; -8)$', '$(1; -4)$', '$(-1; -8)$', '$(2; -6)$'],
    "Ildizlar ma'lum: $y = a(x + 1)(x - 3)$. $x = 0$ da $-3a = -6$, $a = 2$. Uchi ildizlar o'rtasida: $x_0 = 1$, $y_0 = 2 \\cdot 2 \\cdot (-2) = -8$."),
  mc(T5, 3, "$f(x + 1) = x^2 - 3x + 2$ bo'lsa, $f(x)$ ni toping.", ['$x^2 - 5x + 6$', '$x^2 - x$', '$x^2 - 3x + 3$', '$x^2 - x + 1$'],
    "$t = x + 1$, ya'ni $x = t - 1$ belgilaymiz: $f(t) = (t - 1)^2 - 3(t - 1) + 2 = t^2 - 5t + 6$. Tekshiruv: $x = 1$ da $f(2) = 0$, haqiqatan $4 - 10 + 6 = 0$."),
  sh(T5, 3, "$y = x^2 - 2x + 3$ parabola va $y = 2x + b$ to'g'ri chiziq yagona umumiy nuqtaga ega. $b$ ni toping.", '-1',
    "Tenglashtiramiz: $x^2 - 4x + 3 - b = 0$. Yagona yechim uchun $D = 16 - 4(3 - b) = 0$, $b = -1$. Bunda urinish nuqtasi $x = 2$, $y = 3$."),
  sh(T5, 3, "$f(x)$ — davri 3 ga teng funksiya va $[0; 3)$ oraliqda $f(x) = x^2 + x$. $f(2027) + f(-5)$ ni toping.", '8',
    "$2027 = 3 \\cdot 675 + 2$, shuning uchun $f(2027) = f(2) = 6$. $-5 + 6 = 1$, demak $f(-5) = f(1) = 2$. Yig'indi $6 + 2 = 8$."),
];

// ───────────────────────────── 6. Progressiyalar ─────────────────────────────

const prog1: SeedQuestion[] = [
  mc(T6, 1, "Arifmetik progressiyada $a_1 = 3$, $d = 4$. $a_{10}$ ni toping.", ['39', '43', '40', '35'],
    "Umumiy had formulasi: $a_n = a_1 + (n - 1)d$. $a_{10} = 3 + 9 \\cdot 4 = 39$. $n - 1$ o'rniga $n$ olish 43 xatosini beradi."),
  mc(T6, 1, "Geometrik progressiyada $b_1 = 2$, $q = 3$. $b_5$ ni toping.", ['162', '486', '54', '30'],
    "$b_n = b_1 q^{n - 1}$, demak $b_5 = 2 \\cdot 3^4 = 2 \\cdot 81 = 162$. 486 — bu $b_6$."),
  mc(T6, 1, "5, 9, 13, ... arifmetik progressiyaning dastlabki 10 ta hadi yig'indisini toping.", ['230', '41', '250', '205'],
    "$a_1 = 5$, $d = 4$. $S_{10} = \\frac{2a_1 + 9d}{2} \\cdot 10 = \\frac{10 + 36}{2} \\cdot 10 = 230$. 41 — bu yig'indi emas, $a_{10}$."),
  mc(T6, 1, "1, 2, 4, 8, ... geometrik progressiyaning dastlabki 8 ta hadi yig'indisini toping.", ['255', '256', '128', '511'],
    "Bu progressiyada $b_1 = 1$, $q = 2$. Yig'indi formulasi: $S_n = b_1 \\cdot \\frac{q^n - 1}{q - 1}$, demak $S_8 = \\frac{2^8 - 1}{2 - 1} = 255$. 128 esa yig'indi emas, 8-hadning o'zi."),
  mc(T6, 1, "$x - 2$, 6, $x + 4$ sonlar ko'rsatilgan tartibda arifmetik progressiya tashkil qiladi. $x$ ni toping.", ['5', '4', '6', '7'],
    "Arifmetik progressiyaning xarakteristik xossasi: o'rta had qo'shni hadlarning o'rta arifmetigi. $2 \\cdot 6 = (x - 2) + (x + 4)$, ya'ni $12 = 2x + 2$, $x = 5$. Progressiya: 3, 6, 9."),
  mc(T6, 1, "4, $x$, 9 musbat sonlar ko'rsatilgan tartibda geometrik progressiya tashkil qiladi. $x$ ni toping.", ['6', '$6{,}5$', '5', '13'],
    "Geometrik progressiyada $x^2 = 4 \\cdot 9 = 36$, musbat bo'lgani uchun $x = 6$ (maxraj $q = 1{,}5$). 6,5 — o'rta arifmetik, u arifmetik progressiyaga xos."),
  mc(T6, 1, "Arifmetik progressiyada $a_1 = 20$, $d = -3$. Progressiyaning nechanchi hadi $-1$ ga teng?", ['8', '7', '9', '6'],
    "$20 + (n - 1)(-3) = -1$ dan $(n - 1) \\cdot 3 = 21$, $n - 1 = 7$, $n = 8$. Tekshiruv: 20, 17, 14, 11, 8, 5, 2, $-1$ — sakkizinchi had."),
  mc(T6, 1, "Cheksiz kamayuvchi geometrik progressiyada $b_1 = 12$, $q = \\frac{1}{3}$. Uning yig'indisini toping.", ['18', '16', '36', '9'],
    "Cheksiz kamayuvchi geometrik progressiya yig'indisi formulasi: $S = \\frac{b_1}{1 - q}$. Qiymatlarni qo'yamiz: $\\frac{12}{1 - \\frac{1}{3}} = \\frac{12}{\\frac{2}{3}} = 12 \\cdot \\frac{3}{2}$. Yig'indi 18 ga teng."),
  sh(T6, 1, "1 dan 100 gacha bo'lgan barcha natural sonlar yig'indisini toping.", '5050',
    "1, 2, ..., 100 sonlari $a_1 = 1$, $d = 1$ bo'lgan arifmetik progressiya tashkil qiladi. Yig'indi formulasi: $S_n = \\frac{a_1 + a_n}{2} \\cdot n = \\frac{1 + 100}{2} \\cdot 100$. Natija 5050 ga teng."),
  sh(T6, 1, "Arifmetik progressiyada $a_3 = 7$ va $a_7 = 19$. $a_{10}$ ni toping.", '28',
    "Ikki had ayirmasi ular orasidagi qadamlar soniga ko'paytirilgan $d$ ga teng: $a_7 - a_3 = 4d = 12$, demak $d = 3$. So'ng $a_{10} = a_7 + 3d = 19 + 9$ ni hisoblaymiz. Natija 28 ga teng."),
];

const prog2: SeedQuestion[] = [
  mc(T6, 2, "Arifmetik progressiyada $a_2 + a_8 = 20$. Uning dastlabki 9 ta hadi yig'indisini toping.", ['90', '180', '100', '45'],
    "Arifmetik progressiyada indekslar yig'indisi teng bo'lgan hadlar yig'indisi ham teng, shuning uchun $a_1 + a_9 = a_2 + a_8 = 20$. Yig'indi formulasi: $S_9 = \\frac{a_1 + a_9}{2} \\cdot 9 = 10 \\cdot 9$. Natija 90 ga teng."),
  mc(T6, 2, "Geometrik progressiyada $b_2 = 6$, $b_5 = 162$. Dastlabki 4 ta hadi yig'indisini toping.", ['80', '26', '78', '240'],
    "$\\frac{b_5}{b_2} = q^3 = 27$, $q = 3$, $b_1 = 2$. Hadlar 2, 6, 18, 54; yig'indisi 80."),
  mc(T6, 2, "Ikki xonali sonlar ichida 7 ga karralilari nechta?", ['13', '14', '12', '15'],
    "Bu sonlar $a_1 = 14$, $d = 7$ bo'lgan arifmetik progressiya, oxirgisi 98. $98 = 14 + 7(n - 1)$ dan $n - 1 = 12$, $n = 13$."),
  mc(T6, 2, "Cheksiz kamayuvchi geometrik progressiyaning yig'indisi 24 ga, birinchi hadi 16 ga teng. Progressiya maxrajini toping.", ['$\\frac{1}{3}$', '$\\frac{2}{3}$', '$\\frac{1}{2}$', '$\\frac{1}{4}$'],
    "$\\frac{16}{1 - q} = 24$ dan $1 - q = \\frac{2}{3}$, $q = \\frac{1}{3}$. $\\frac{2}{3}$ — bu $1 - q$ ning qiymati, maxraj emas."),
  mc(T6, 2, "Zalning birinchi qatorida 20 ta o'rin bor, har bir keyingi qatorda oldingisidan 2 tadan ko'p. Zalda 15 qator bo'lsa, jami nechta o'rin bor?", ['510', '480', '540', '750'],
    "Qatorlar $a_1 = 20$, $d = 2$ bo'lgan arifmetik progressiya. $a_{15} = 20 + 14 \\cdot 2 = 48$, $S_{15} = \\frac{20 + 48}{2} \\cdot 15 = 34 \\cdot 15 = 510$."),
  mc(T6, 2, "Arifmetik progressiyaning dastlabki $n$ ta hadi yig'indisi $S_n = 3n^2 + 2n$ formula bilan berilgan. $a_5$ ni toping.", ['29', '85', '56', '35'],
    "$a_5 = S_5 - S_4 = (75 + 10) - (48 + 8) = 85 - 56 = 29$. Umumiy ko'rinishda $a_n = 6n - 1$. 85 — bu $S_5$, ya'ni beshta had yig'indisi."),
  mc(T6, 2, "Geometrik progressiyada $b_1 = 3$, $q = -2$. $b_6$ ni toping.", ['-96', '96', '-192', '192'],
    "Umumiy had formulasi: $b_n = b_1 q^{n - 1}$, demak $b_6 = 3 \\cdot (-2)^5$. Manfiy son toq darajada manfiy bo'lib qoladi: $(-2)^5 = -32$. Natija $3 \\cdot (-32) = -96$."),
  mc(T6, 2, "Arifmetik progressiyada $a_1 = -10$, $d = 3$. Progressiyaning birinchi musbat hadi nechanchi o'rinda turadi?", ['5', '4', '6', '3'],
    "$a_n = -10 + 3(n - 1) > 0$ dan $n - 1 > \\frac{10}{3}$, ya'ni $n > 4\\frac{1}{3}$. Eng kichik natural $n = 5$: hadlar $-10, -7, -4, -1, 2$."),
  sh(T6, 2, "2, 6, 18, ... geometrik progressiyaning dastlabki 5 ta hadi yig'indisini toping.", '242',
    "$b_1 = 2$, $q = 3$. $S_5 = \\frac{2(3^5 - 1)}{3 - 1} = 3^5 - 1 = 242$. Tekshiruv: $2 + 6 + 18 + 54 + 162 = 242$."),
  sh(T6, 2, "Sportchi birinchi kuni 3 km yugurdi, har keyingi kuni esa oldingisidan 0,5 km ko'p yugurdi. U 10 kunda jami necha km yuguradi? Javobni o'nli kasr ko'rinishida yozing.", '52.5',
    "Masofalar $a_1 = 3$, $d = 0{,}5$ bo'lgan arifmetik progressiya. $S_{10} = \\frac{2 \\cdot 3 + 9 \\cdot 0{,}5}{2} \\cdot 10 = \\frac{10{,}5}{2} \\cdot 10 = 52{,}5$ km."),
];

const prog3: SeedQuestion[] = [
  mc(T6, 3, "O'suvchi arifmetik progressiyada $a_4 + a_8 + a_{12} = 36$ va $a_3 \\cdot a_{13} = 119$. $a_1$ ni toping.", ['5', '19', '4', '12'],
    "$a_4 + a_{12} = 2a_8$, demak $3a_8 = 36$, $a_8 = 12$. $a_3 = 12 - 5d$, $a_{13} = 12 + 5d$: $144 - 25d^2 = 119$, $d^2 = 1$. O'suvchi bo'lgani uchun $d = 1$ va $a_1 = a_8 - 7d = 5$. $d = -1$ olinsa 19 chiqadi."),
  mc(T6, 3, "O'suvchi geometrik progressiyaning dastlabki uchta hadi yig'indisi 26 ga, ko'paytmasi 216 ga teng. $b_5$ ni toping.", ['162', '54', '486', '18'],
    "$b_1 b_2 b_3 = b_2^3 = 216$, $b_2 = 6$. $b_1 + b_3 = 20$ va $b_1 b_3 = b_2^2 = 36$, demak $b_1 = 2$, $b_3 = 18$ (o'suvchi), $q = 3$. $b_5 = 2 \\cdot 3^4 = 162$."),
  mc(T6, 3, "Cheksiz kamayuvchi geometrik progressiyaning yig'indisi 9 ga, hadlari kvadratlarining yig'indisi $40{,}5$ ga teng. Progressiyaning birinchi hadini toping.", ['6', '3', '$4{,}5$', '9'],
    "$\\frac{b_1}{1 - q} = 9$ va $\\frac{b_1^2}{1 - q^2} = 40{,}5$. Ikkinchisini birinchisiga bo'lamiz: $\\frac{b_1}{1 + q} = 4{,}5$. Bundan $9(1 - q) = 4{,}5(1 + q)$, $q = \\frac{1}{3}$, $b_1 = 9 \\cdot \\frac{2}{3} = 6$."),
  mc(T6, 3, "Uchta son o'suvchi arifmetik progressiya tashkil qiladi, ularning yig'indisi 15 ga teng. Agar bu sonlarga mos ravishda 1, 1 va 4 qo'shilsa, geometrik progressiya hosil bo'ladi. Berilgan sonlarning eng kattasini toping.", ['8', '11', '12', '5'],
    "Sonlar $5 - d$, 5, $5 + d$. Yangi sonlar $6 - d$, 6, $9 + d$: $36 = (6 - d)(9 + d)$, $d^2 + 3d - 18 = 0$, $d = 3$ yoki $d = -6$. O'suvchi bo'lgani uchun $d = 3$: sonlar 2, 5, 8 (yangi sonlar 3, 6, 12). Eng kattasi 8."),
  mc(T6, 3, "4 ga bo'lganda 3 qoldiq beradigan barcha uch xonali sonlar yig'indisini toping.", ['123 975', '123 750', '124 200', '112 500'],
    "Bunday sonlar 103, 107, ..., 999 — ayirmasi 4 bo'lgan arifmetik progressiya. Hadlar soni $\\frac{999 - 103}{4} + 1 = 225$. Yig'indi $\\frac{103 + 999}{2} \\cdot 225 = 551 \\cdot 225 = 123\\,975$."),
  mc(T6, 3, "Geometrik progressiyaning dastlabki 6 ta hadi yig'indisi dastlabki 3 ta hadi yig'indisidan 9 marta katta. Progressiya maxrajini toping.", ['2', '3', '-2', '8'],
    "$S_6 = S_3 + q^3 S_3 = S_3(1 + q^3)$. Shartga ko'ra $1 + q^3 = 9$, $q^3 = 8$, $q = 2$. 8 — bu $q^3$ qiymati, 3 esa $q^2 = 9$ deb adashganda chiqadi."),
  mc(T6, 3, "Cheksiz kamayuvchi geometrik progressiyaning har bir hadi o'zidan keyingi barcha hadlar yig'indisidan 2 marta katta. Progressiya maxrajini toping.", ['$\\frac{1}{3}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$', '$\\frac{1}{4}$'],
    "$b_n$ dan keyingi hadlar yig'indisi $\\frac{b_n q}{1 - q}$. Shart: $b_n = 2 \\cdot \\frac{b_n q}{1 - q}$, ya'ni $1 - q = 2q$, $q = \\frac{1}{3}$. Tekshiruv: $1 > \\frac{1}{3} + \\frac{1}{9} + \\dots = \\frac{1}{2}$, haqiqatan 2 marta."),
  mc(T6, 3, "Bakteriyalar soni har 20 daqiqada 2 baravar ortadi. Dastlab 500 ta bakteriya bo'lsa, 3 soatdan keyin nechta bo'ladi?", ['256 000', '128 000', '512 000', '4 500'],
    "3 soat = 180 daqiqa, ya'ni 9 ta 20 daqiqalik davr. Son geometrik progressiya bo'yicha o'sadi: $500 \\cdot 2^9 = 500 \\cdot 512 = 256\\,000$. 128 000 — davrlar sonini 8 deb olganda chiqadi."),
  sh(T6, 3, "Arifmetik progressiyada $S_{10} = 100$ va $S_{20} = 400$. $S_{30}$ ni toping.", '900',
    "$S_{10}$, $S_{20} - S_{10}$, $S_{30} - S_{20}$ ham arifmetik progressiya tashkil qiladi: 100, 300, 500 (ayirmasi $100d$). Demak, $S_{30} = 400 + 500 = 900$. Tekshiruv: $a_1 = 1$, $d = 2$ uchun $S_n = n^2$."),
  sh(T6, 3, "$|x| < 1$ bo'lsa, $2x + 1 + x^2 - x^3 + x^4 - x^5 + \\dots = \\frac{13}{6}$ tenglamaning musbat ildizini toping. Javobni o'nli kasr ko'rinishida yozing.", '0.5',
    "$x^2 - x^3 + x^4 - \\dots$ — maxraji $-x$ bo'lgan cheksiz kamayuvchi geometrik progressiya, yig'indisi $\\frac{x^2}{1 + x}$. Tenglama $2x + 1 + \\frac{x^2}{1 + x} = \\frac{13}{6}$ soddalashtirilsa $18x^2 + 5x - 7 = 0$ bo'ladi. Ildizlar $x = 0{,}5$ va $x = -\\frac{7}{9}$; musbati 0,5."),
];

// ───────────────────────────── Testlar ─────────────────────────────

const tests: SeedTest[] = [
  practice(T1, 1, 1101, sonlar1),
  practice(T1, 2, 1102, sonlar2),
  practice(T1, 3, 1103, sonlar3),
  practice(T2, 1, 1104, ifoda1),
  practice(T2, 2, 1105, ifoda2),
  practice(T2, 3, 1106, ifoda3),
  practice(T3, 1, 1107, teng1),
  practice(T3, 2, 1108, teng2),
  practice(T3, 3, 1109, teng3),
  practice(T4, 1, 1110, tengs1),
  practice(T4, 2, 1111, tengs2),
  practice(T4, 3, 1112, tengs3),
  practice(T5, 1, 1113, func1),
  practice(T5, 2, 1114, func2),
  practice(T5, 3, 1115, func3),
  practice(T6, 1, 1116, prog1),
  practice(T6, 2, 1117, prog2),
  practice(T6, 3, 1118, prog3),
];

export default tests;
