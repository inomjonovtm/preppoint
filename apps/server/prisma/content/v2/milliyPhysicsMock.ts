/**
 * Milliy sertifikat — Fizika: 2 ta to'liq mock (45 topshiriq, PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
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
  kin: 'Kinematika',
  din: 'Dinamika',
  saq: 'Saqlanish qonunlari',
  mol: 'Molekulyar fizika va termodinamika',
  est: 'Elektrostatika',
  tok: 'Elektr toki',
  mag: 'Magnetizm',
  teb: "Tebranish va to'lqinlar",
  opt: 'Optika',
  atom: 'Atom va yadro fizikasi',
};

// ───────────────────────────── Mock #1 ─────────────────────────────

const mock1: SeedQuestion[] = [
  // 1–10: mexanika
  mc(
    T.kin,
    1,
    "Avtomobil 72 km/soat tezlik bilan 15 s davomida to'g'ri chiziqli tekis harakatlandi. U shu vaqtda qancha yo'l bosib o'tgan?",
    ['300 m', '1080 m', '150 m', '600 m'],
    "Avval tezlikni SI ga o'tkazamiz: 72 km/soat = 72 000 m / 3600 s = 20 m/s. Tekis harakatda $s = vt = 20 \\cdot 15 = 300$ m. 1080 m tezlikni km/soatda qoldirib ko'paytirilganda chiqadigan xato natija.",
  ),
  mc(
    T.kin,
    1,
    "Jism tinch holatdan erkin tusha boshladi. U dastlabki 3 s da qancha balandlikni o'tadi? (g = 10 m/s², havo qarshiligi hisobga olinmasin)",
    ['45 m', '90 m', '30 m', '15 m'],
    "Boshlang'ich tezliksiz erkin tushishda $h = \\frac{gt^2}{2} = \\frac{10 \\cdot 3^2}{2} = 45$ m. 90 m — formuladagi $\\frac{1}{2}$ unutilganda, 30 m esa $gt$ (tezlik qiymati) bilan adashtirilganda chiqadi.",
  ),
  mc(
    T.kin,
    2,
    "Tinch holatdan tekis tezlanuvchan harakat boshlagan jism to'rtinchi sekundda 14 m yo'l o'tdi. Jismning tezlanishini toping.",
    ['4 m/s²', '3,5 m/s²', '1,75 m/s²', '2 m/s²'],
    "Tinch holatdan boshlangan harakatda $n$-sekundda o'tilgan yo'l $s_n = \\frac{a(2n - 1)}{2}$. $n = 4$ da $s_4 = \\frac{7a}{2} = 14$, bundan $a = 4$ m/s². 1,75 m/s² — 14 m ni 4 s dagi umumiy yo'l deb olinganda chiqadigan xato.",
  ),
  mc(
    T.din,
    2,
    "Massasi 2 kg bo'lgan jismga o'zaro perpendikulyar yo'nalgan 6 N va 8 N kuchlar ta'sir qiladi. Jismning tezlanishini toping.",
    ['5 m/s²', '7 m/s²', '1 m/s²', '10 m/s²'],
    "Perpendikulyar kuchlarning teng ta'sir etuvchisi Pifagor teoremasi bilan topiladi: $F = \\sqrt{6^2 + 8^2} = 10$ N. Nyutonning ikkinchi qonuniga ko'ra $a = \\frac{F}{m} = \\frac{10}{2} = 5$ m/s². Kuchlarni oddiy qo'shish (14 N) yoki ayirish (2 N) noto'g'ri.",
  ),
  mc(
    T.din,
    2,
    "Massasi 4 kg bo'lgan brusok gorizontal sirt bo'ylab 20 N gorizontal kuch bilan tortilmoqda. Ishqalanish koeffitsiyenti 0,25 ga teng. Brusokning tezlanishini toping (g = 10 m/s²).",
    ['2,5 m/s²', '5 m/s²', '7,5 m/s²', '1,25 m/s²'],
    "Sirpanish ishqalanish kuchi $F_{ish} = \\mu mg = 0{,}25 \\cdot 4 \\cdot 10 = 10$ N. Teng ta'sir etuvchi kuch $20 - 10 = 10$ N, demak $a = \\frac{10}{4} = 2{,}5$ m/s². 5 m/s² ishqalanish hisobga olinmaganda chiqadi.",
  ),
  mc(
    T.din,
    2,
    "Jismning havodagi og'irligi 30 N, suvga to'liq botirilgandagi og'irligi 20 N. Jism moddasining zichligini toping (suvning zichligi 1000 kg/m³, g = 10 m/s²).",
    ['3000 kg/m³', '1500 kg/m³', '2000 kg/m³', '2500 kg/m³'],
    "Arximed kuchi og'irliklar farqiga teng: $F_A = 30 - 20 = 10$ N. $F_A = \\rho_s g V$ dan $V = \\frac{10}{1000 \\cdot 10} = 10^{-3}$ m³. Jism massasi $m = 3$ kg, demak $\\rho = \\frac{m}{V} = 3000$ kg/m³.",
  ),
  mc(
    T.saq,
    1,
    "Massasi 2 kg bo'lgan jism 3 m/s tezlik bilan harakatlanmoqda. Uning kinetik energiyasini toping.",
    ['9 J', '18 J', '6 J', '3 J'],
    "Kinetik energiya $E_k = \\frac{mv^2}{2} = \\frac{2 \\cdot 3^2}{2} = 9$ J. 18 J — $\\frac{1}{2}$ ko'paytuvchisi unutilganda, 6 J esa impuls ($mv$) hisoblanganda chiqadi.",
  ),
  mc(
    T.saq,
    2,
    "Massasi 3 kg bo'lgan aravacha 4 m/s tezlik bilan harakatlanib, tinch turgan 1 kg massali aravachaga urildi va ular birga harakatlana boshladi. Urilishdan keyingi tezlikni toping.",
    ['3 m/s', '4 m/s', '2 m/s', '1 m/s'],
    "Noelastik urilishda impulsning saqlanish qonuni: $m_1 v_1 = (m_1 + m_2)u$. Bundan $u = \\frac{3 \\cdot 4}{3 + 1} = 3$ m/s. Kinetik energiya bu urilishda saqlanmaydi, shuning uchun energiyadan foydalanib bo'lmaydi.",
  ),
  mc(
    T.saq,
    3,
    "Jism yerdan vertikal yuqoriga 20 m/s tezlik bilan otildi. Qanday balandlikda uning kinetik energiyasi potensial energiyasiga teng bo'ladi? (g = 10 m/s², potensial energiya yer sirtidan hisoblanadi)",
    ['10 m', '20 m', '5 m', '40 m'],
    "To'liq mexanik energiya $\\frac{mv_0^2}{2}$ saqlanadi. $E_k = E_p$ bo'lganda $2mgh = \\frac{mv_0^2}{2}$, ya'ni $h = \\frac{v_0^2}{4g} = \\frac{400}{40} = 10$ m. 20 m — bu ko'tarilishning maksimal balandligi, unda kinetik energiya nolga teng.",
  ),
  mc(
    T.teb,
    1,
    "Matematik mayatnik ipining uzunligi 4 marta orttirilsa, uning tebranish chastotasi qanday o'zgaradi?",
    ['2 marta kamayadi', '2 marta ortadi', '4 marta kamayadi', '4 marta ortadi'],
    "Matematik mayatnik davri $T = 2\\pi\\sqrt{\\frac{l}{g}}$, chastotasi esa $\\nu = \\frac{1}{T}$. Uzunlik 4 marta ortsa, davr $\\sqrt{4} = 2$ marta ortadi, chastota esa 2 marta kamayadi.",
  ),

  // 11–15: molekulyar fizika va termodinamika
  mc(
    T.mol,
    1,
    "Ideal gazning absolyut temperaturasi 2 marta orttirilsa, molekulalar ilgarilanma harakatining o'rtacha kinetik energiyasi qanday o'zgaradi?",
    ['2 marta ortadi', '4 marta ortadi', '$\\sqrt{2}$ marta ortadi', "O'zgarmaydi"],
    "Molekulalarning o'rtacha kinetik energiyasi $\\bar{E} = \\frac{3}{2}kT$, ya'ni absolyut temperaturaga to'g'ri proporsional. Shuning uchun $T$ 2 marta ortsa, $\\bar{E}$ ham 2 marta ortadi. $\\sqrt{2}$ marta o'rtacha kvadratik tezlik ortadi, energiya emas.",
  ),
  mc(
    T.mol,
    2,
    "27 °C temperaturada gazning hajmi 6 L edi. O'zgarmas bosimda gaz 177 °C gacha qizdirildi. Gazning yangi hajmini toping.",
    ['9 L', '4 L', '39,3 L', '12 L'],
    "Izobarik jarayonda Gey-Lyussak qonuni: $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$, bunda temperatura kelvinda olinadi: $T_1 = 300$ K, $T_2 = 450$ K. $V_2 = 6 \\cdot \\frac{450}{300} = 9$ L. 39,3 L — temperaturani Selsiy shkalasida qoldirish xatosi.",
  ),
  mc(
    T.mol,
    2,
    "Hajmi 30 L bo'lgan ballondagi gazning bosimi 166,2 kPa, temperaturasi 300 K. Ballonda necha mol gaz bor? (R = 8,31 J/(mol·K))",
    ['2 mol', '2000 mol', '0,002 mol', '4 mol'],
    "Mendeleyev-Klapeyron tenglamasi: $pV = \\nu RT$. SI da: $p = 166\\,200$ Pa, $V = 0{,}03$ m³. $\\nu = \\frac{pV}{RT} = \\frac{166\\,200 \\cdot 0{,}03}{8{,}31 \\cdot 300} = \\frac{4986}{2493} = 2$ mol. 2000 mol hajmni litrda qoldirganda chiqadi.",
  ),
  mc(
    T.mol,
    1,
    "Gazga 500 J issiqlik miqdori berildi, gaz esa 200 J ish bajardi. Gaz ichki energiyasining o'zgarishini toping.",
    ['300 J ga ortdi', '700 J ga ortdi', '300 J ga kamaydi', '500 J ga ortdi'],
    "Termodinamikaning birinchi qonuni: $Q = \\Delta U + A$, bunda $A$ — gaz bajargan ish. $\\Delta U = Q - A = 500 - 200 = 300$ J, ya'ni ichki energiya 300 J ga ortdi.",
  ),
  mc(
    T.mol,
    3,
    "Ideal issiqlik mashinasi isitkichining temperaturasi 527 °C, sovitkichiniki 127 °C. Mashina har siklda isitkichdan 3 kJ issiqlik oladi. U har siklda sovitkichga qancha issiqlik beradi?",
    ['1,5 kJ', '0,72 kJ', '2,28 kJ', '6 kJ'],
    "Temperaturalarni kelvinga o'tkazamiz: $T_1 = 800$ K, $T_2 = 400$ K. Karno sikli uchun $\\frac{Q_2}{Q_1} = \\frac{T_2}{T_1} = \\frac{1}{2}$, demak $Q_2 = 1{,}5$ kJ (FIK 50%, foydali ish ham 1,5 kJ). 0,72 kJ va 2,28 kJ temperaturalarni Selsiyda olish xatosidan kelib chiqadi.",
  ),

  // 16–25: elektr va magnetizm
  mc(
    T.est,
    1,
    "Ikki nuqtaviy zaryad orasidagi masofa 3 marta orttirilsa, ularning o'zaro ta'sir kuchi qanday o'zgaradi?",
    ['9 marta kamayadi', '3 marta kamayadi', '9 marta ortadi', '3 marta ortadi'],
    "Kulon qonuni: $F = k\\frac{|q_1 q_2|}{r^2}$. Kuch masofa kvadratiga teskari proporsional, shuning uchun $r$ 3 marta ortsa, $F$ $3^2 = 9$ marta kamayadi.",
  ),
  mc(
    T.est,
    2,
    "Sig'imi 4 mkF bo'lgan kondensator 50 V kuchlanishgacha zaryadlandi. Kondensator elektr maydonining energiyasini toping.",
    ['5 mJ', '10 mJ', '0,1 mJ', '2,5 mJ'],
    "Kondensator energiyasi $W = \\frac{CU^2}{2} = \\frac{4 \\cdot 10^{-6} \\cdot 50^2}{2} = 5 \\cdot 10^{-3}$ J = 5 mJ. 10 mJ — $\\frac{1}{2}$ unutilganda, 0,1 mJ esa $\\frac{CU}{2}$ (kuchlanish kvadratga oshirilmasa) chiqadi.",
  ),
  mc(
    T.est,
    1,
    "4 nKl nuqtaviy zaryaddan 20 sm masofadagi elektr maydon kuchlanganligini toping ($k = 9\\cdot10^{9}$ N·m²/Kl²).",
    ['900 N/Kl', '180 N/Kl', '450 N/Kl', '1800 N/Kl'],
    "Nuqtaviy zaryad maydoni: $E = k\\frac{q}{r^2} = 9\\cdot10^{9} \\cdot \\frac{4\\cdot10^{-9}}{0{,}2^2} = \\frac{36}{0{,}04} = 900$ N/Kl. 180 N/Kl masofa kvadratga ko'tarilmaganda chiqadi.",
  ),
  mc(
    T.tok,
    1,
    "Qarshiliklari 6 Om va 3 Om bo'lgan ikki rezistor parallel ulangan. Ularning umumiy qarshiligini toping.",
    ['2 Om', '9 Om', '4,5 Om', '0,5 Om'],
    "Parallel ulanishda $\\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2} = \\frac{1}{6} + \\frac{1}{3} = \\frac{1}{2}$, demak $R = 2$ Om. Yoki $R = \\frac{R_1 R_2}{R_1 + R_2} = \\frac{18}{9} = 2$ Om. 9 Om — ketma-ket ulanish uchun javob.",
  ),
  mc(
    T.tok,
    2,
    "EYK 12 V, ichki qarshiligi 1 Om bo'lgan tok manbaiga 5 Om qarshilikli rezistor ulangan. Rezistordagi kuchlanishni toping.",
    ['10 V', '12 V', '2 V', '11 V'],
    "To'la zanjir uchun Om qonuni: $I = \\frac{\\mathcal{E}}{R + r} = \\frac{12}{5 + 1} = 2$ A. Tashqi qarshilikdagi kuchlanish $U = IR = 2 \\cdot 5 = 10$ V. 2 V — bu manba ichidagi kuchlanish tushuvi.",
  ),
  mc(
    T.tok,
    2,
    "Quvvati 2 kVt bo'lgan elektr choynak 2 kg suvni 3,5 min davomida isitdi. Issiqlik isrofi bo'lmasa, suvning temperaturasi necha gradusga ko'tarilgan? (suvning solishtirma issiqlik sig'imi 4200 J/(kg·°C))",
    ['50 °C', '100 °C', '25 °C', '12,5 °C'],
    "Choynak bergan issiqlik $Q = Pt = 2000 \\cdot 210 = 420\\,000$ J (vaqt sekundda: 3,5 min = 210 s). $Q = cm\\Delta t$ dan $\\Delta t = \\frac{420\\,000}{4200 \\cdot 2} = 50$ °C. 100 °C massani hisobga olmaganda chiqadi.",
  ),
  mc(
    T.mag,
    1,
    "Uzunligi 20 sm bo'lgan to'g'ri o'tkazgichdan 4 A tok o'tmoqda. O'tkazgich induksiyasi 0,5 Tl bo'lgan bir jinsli magnit maydonida induksiya chiziqlariga 30° burchak ostida joylashgan. O'tkazgichga ta'sir qiluvchi Amper kuchini toping.",
    ['0,2 N', '0,4 N', '0,35 N', '0,1 N'],
    "Amper kuchi $F = BIl\\sin\\alpha = 0{,}5 \\cdot 4 \\cdot 0{,}2 \\cdot \\sin 30^\\circ = 0{,}4 \\cdot 0{,}5 = 0{,}2$ N. 0,4 N — $\\sin\\alpha$ hisobga olinmaganda, 0,35 N esa sinus o'rniga kosinus olinganda chiqadi.",
  ),
  mc(
    T.mag,
    2,
    "Zaryadli zarra bir jinsli magnit maydonida induksiya chiziqlariga perpendikulyar tekislikda aylana bo'ylab harakatlanmoqda. Zarra tezligi 2 marta orttirilsa, uning aylanish davri qanday o'zgaradi?",
    ["O'zgarmaydi", '2 marta ortadi', '2 marta kamayadi', '4 marta kamayadi'],
    "Lorens kuchi markazga intilma kuch vazifasini bajaradi: $qvB = \\frac{mv^2}{r}$, bundan $r = \\frac{mv}{qB}$. Davr $T = \\frac{2\\pi r}{v} = \\frac{2\\pi m}{qB}$ tezlikka bog'liq emas. Tezlik oshsa, radius ortadi, lekin davr o'zgarmaydi.",
  ),
  mc(
    T.mag,
    1,
    "50 o'ramli g'altakni kesib o'tuvchi magnit oqimi 0,3 s davomida 0,8 Vb dan 0,2 Vb gacha tekis kamaydi. G'altakda hosil bo'lgan induksiya EYK ini toping.",
    ['100 V', '2 V', '9 V', '50 V'],
    "Faradeyning elektromagnit induksiya qonuni: $|\\mathcal{E}| = N\\frac{|\\Delta\\Phi|}{\\Delta t} = 50 \\cdot \\frac{0{,}8 - 0{,}2}{0{,}3} = 50 \\cdot 2 = 100$ V. 2 V — o'ramlar soni hisobga olinmaganda chiqadi.",
  ),
  mc(
    T.teb,
    3,
    "Ideal transformatorning birlamchi chulg'amida 1000 o'ram, ikkilamchi chulg'amida 200 o'ram bor. Birlamchi chulg'am 220 V kuchlanishli tarmoqqa ulangan, ikkilamchi chulg'amga 11 Om qarshilikli iste'molchi ulangan. Birlamchi chulg'amdagi tok kuchini toping.",
    ['0,8 A', '4 A', '20 A', '0,16 A'],
    "Ikkilamchi kuchlanish $U_2 = U_1 \\frac{N_2}{N_1} = 220 \\cdot \\frac{200}{1000} = 44$ V, tok $I_2 = \\frac{44}{11} = 4$ A. Ideal transformatorda quvvatlar teng: $U_1 I_1 = U_2 I_2$, demak $I_1 = \\frac{44 \\cdot 4}{220} = 0{,}8$ A. 20 A — transformatsiya koeffitsiyentini teskari qo'llash xatosi.",
  ),

  // 26–28: optika va nisbiylik nazariyasi
  mc(
    T.opt,
    1,
    "Yorug'lik nuri yassi ko'zguga ko'zgu sirti bilan 30° burchak hosil qilib tushmoqda. Tushgan va qaytgan nurlar orasidagi burchakni toping.",
    ['120°', '60°', '30°', '90°'],
    "Tushish burchagi nur va ko'zguga o'tkazilgan perpendikulyar (normal) orasida o'lchanadi: $90^\\circ - 30^\\circ = 60^\\circ$. Qaytish burchagi ham $60^\\circ$, shuning uchun tushgan va qaytgan nurlar orasidagi burchak $60^\\circ + 60^\\circ = 120^\\circ$.",
  ),
  mc(
    T.opt,
    2,
    "Fokus masofasi 20 sm bo'lgan yig'uvchi linzadan 30 sm masofada buyum turibdi. Buyumning tasviri linzadan qanday masofada hosil bo'ladi?",
    ['60 sm', '12 sm', '10 sm', '50 sm'],
    "Yupqa linza formulasi: $\\frac{1}{F} = \\frac{1}{d} + \\frac{1}{f}$. $\\frac{1}{f} = \\frac{1}{20} - \\frac{1}{30} = \\frac{1}{60}$, demak $f = 60$ sm (haqiqiy, 2 marta kattalashgan tasvir). 12 sm kasrlarni ayirish o'rniga qo'shganda chiqadi.",
  ),
  mc(
    T.opt,
    2,
    "Tinch holatdagi uzunligi 5 m bo'lgan sterjen o'z uzunligi bo'ylab $0{,}6c$ tezlik bilan harakatlanmoqda ($c$ — yorug'likning vakuumdagi tezligi). Qo'zg'almas kuzatuvchi uchun sterjenning uzunligi qancha?",
    ['4 m', '3 m', '6,25 m', '5 m'],
    "Nisbiylik nazariyasiga ko'ra harakat yo'nalishida uzunlik qisqaradi: $l = l_0\\sqrt{1 - \\frac{v^2}{c^2}} = 5\\sqrt{1 - 0{,}36} = 5 \\cdot 0{,}8 = 4$ m. 6,25 m — ildizga ko'paytirish o'rniga bo'lish xatosi.",
  ),

  // 29–31: kvant, atom va yadro fizikasi
  mc(
    T.atom,
    1,
    "Uran izotopi $^{238}_{92}\\text{U}$ yadrosida nechta neytron bor?",
    ['146', '92', '238', '330'],
    "Yadrodagi nuklonlar soni (massa soni) $A = 238$, protonlar soni (zaryad soni) $Z = 92$. Neytronlar soni $N = A - Z = 238 - 92 = 146$.",
  ),
  mc(
    T.atom,
    2,
    "Metalldan elektronlarning chiqish ishi 2 eV. Metall sirtiga energiyasi 5 eV bo'lgan fotonlar tushmoqda. Fotoelektronlarni to'liq to'xtatish uchun qanday tutuvchi kuchlanish kerak?",
    ['3 V', '7 V', '5 V', '2,5 V'],
    "Fotoeffekt uchun Eynshteyn tenglamasi: $h\\nu = A + E_{k\\,max}$, demak $E_{k\\,max} = 5 - 2 = 3$ eV. Tutuvchi kuchlanish $eU = E_{k\\,max}$ shartidan topiladi: $U = 3$ V. 7 V energiyalarni qo'shish xatosidan kelib chiqadi.",
  ),
  mc(
    T.atom,
    3,
    "$^{238}_{92}\\text{U}$ yadrosi ketma-ket uchta $\\alpha$-yemirilish va ikkita $\\beta^-$-yemirilishga uchradi. Hosil bo'lgan yadroning zaryad soni $Z$ va massa soni $A$ ni toping.",
    ['Z = 88, A = 226', 'Z = 84, A = 226', 'Z = 86, A = 226', 'Z = 88, A = 232'],
    "Har bir $\\alpha$-yemirilishda $A$ 4 ga, $Z$ 2 ga kamayadi; $\\beta^-$-yemirilishda $A$ o'zgarmaydi, $Z$ esa 1 ga ortadi. $A = 238 - 3 \\cdot 4 = 226$, $Z = 92 - 3 \\cdot 2 + 2 = 88$ (bu radiy yadrosi). $Z = 84$ — $\\beta^-$-yemirilishda zaryad kamayadi deb xato hisoblanganda chiqadi.",
  ),

  // 32: amaliy (hayotiy) masala
  mc(
    T.tok,
    3,
    "Xonadonda quvvati 1,5 kVt bo'lgan konditsioner kuniga 6 soat, har birining quvvati 60 Vt bo'lgan 4 ta lampa kuniga 5 soatdan ishlaydi. 1 kVt·soat elektr energiyasining narxi 800 so'm bo'lsa, 30 kunlik to'lov qancha bo'ladi?",
    ["244 800 so'm", "223 200 so'm", "216 000 so'm", "8 160 so'm"],
    "Konditsioner sarfi: $1{,}5 \\cdot 6 \\cdot 30 = 270$ kVt·soat. Lampalar sarfi: $4 \\cdot 0{,}06 \\cdot 5 \\cdot 30 = 36$ kVt·soat. Jami 306 kVt·soat, to'lov $306 \\cdot 800 = 244\\,800$ so'm. 223 200 so'm lampalardan faqat bittasi hisobga olinganda, 8 160 so'm esa bir kunlik to'lov.",
  ),

  // 33–35: moslashtirish
  match(
    T.saq,
    1,
    "Fizik kattaliklarni ularning formulalari bilan moslashtiring.",
    ['Jismning kinetik energiyasi', 'Jismning impulsi', "Deformatsiyalangan prujinaning potensial energiyasi", 'Quvvat'],
    ['$mv$', '$\\frac{A}{t}$', '$\\frac{mv^2}{2}$', '$mgh$', '$\\frac{kx^2}{2}$'],
    { '1': 'C', '2': 'A', '3': 'E', '4': 'B' },
    "Kinetik energiya $E_k = \\frac{mv^2}{2}$, impuls $p = mv$, prujinaning potensial energiyasi $E_p = \\frac{kx^2}{2}$, quvvat esa vaqt birligida bajarilgan ish: $N = \\frac{A}{t}$. $mgh$ — yerdan ko'tarilgan jismning potensial energiyasi, u bu yerda ortiqcha.",
  ),
  match(
    T.mag,
    2,
    "Qurilmalarni ularning ishlashi asoslangan fizik hodisalar bilan moslashtiring.",
    ['Transformator', 'Elektr dvigatel', 'Elektr isitgich', "Yuk ko'taruvchi elektromagnit"],
    ["Tokning magnit ta'siri", 'Fotoeffekt', 'Elektromagnit induksiya hodisasi', "Tokning issiqlik ta'siri", "Magnit maydonining tokli ramkaga ta'siri"],
    { '1': 'C', '2': 'E', '3': 'D', '4': 'A' },
    "Transformatorda o'zgaruvchan magnit oqimi ikkilamchi chulg'amda induksiya EYK ini hosil qiladi. Elektr dvigatel magnit maydonining tokli ramkaga ta'siri (Amper kuchi) tufayli aylanadi. Isitgich tokning issiqlik ta'siriga (Joul-Lens qonuni), elektromagnit esa tokning magnit ta'siriga asoslangan. Fotoeffekt bu qurilmalarga tegishli emas.",
  ),
  match(
    T.mol,
    2,
    "Ideal gazdagi jarayonlarni ularning termodinamik tavsifi bilan moslashtiring.",
    ['Izotermik', 'Izoxorik', 'Adiabatik', 'Izobarik'],
    ['Gaz ish bajarmaydi: $Q = \\Delta U$', 'Bosim o\'zgarmaydi: $A = p\\Delta V$', "Ichki energiya o'zgarmaydi: $Q = A$", "Issiqlik almashinuvi yo'q: $A = -\\Delta U$", "Gazning bosimi va hajmi o'zgarmaydi, temperaturasi ortadi"],
    { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
    "Izotermik jarayonda $T$ o'zgarmas, demak $\\Delta U = 0$ va $Q = A$. Izoxorik jarayonda hajm o'zgarmaydi, ish nolga teng, shuning uchun $Q = \\Delta U$. Adiabatik jarayonda $Q = 0$, ish ichki energiya hisobiga bajariladi. Izobarik jarayonda ish $A = p\\Delta V$. Oxirgi tavsif ideal gazning o'zgarmas miqdori uchun mumkin emas.",
  ),

  // 36–45: ochiq topshiriqlar (a / b)
  ...ab(
    T.kin,
    2,
    "Jism 45 m balandlikdan gorizontal yo'nalishda 40 m/s tezlik bilan otildi. Havo qarshiligini hisobga olmang, g = 10 m/s².",
    {
      q: "Jismning uchish uzoqligini (gorizontal bo'yicha ko'chishini) toping (m da).",
      ans: '120',
      exp: "Vertikal bo'yicha harakat erkin tushishdir: $h = \\frac{gt^2}{2}$, bundan $t = \\sqrt{\\frac{2 \\cdot 45}{10}} = 3$ s. Gorizontal bo'yicha tezlik o'zgarmaydi: $l = v_0 t = 40 \\cdot 3 = 120$ m.",
    },
    {
      q: 'Jismning yerga tushish paytidagi tezligini toping (m/s da).',
      ans: '50',
      exp: "Tushish paytida vertikal tezlik $v_y = gt = 10 \\cdot 3 = 30$ m/s, gorizontal tezlik $v_x = 40$ m/s. To'liq tezlik $v = \\sqrt{v_x^2 + v_y^2} = \\sqrt{1600 + 900} = 50$ m/s. Buni energiyaning saqlanishi bilan ham tekshirish mumkin: $v^2 = v_0^2 + 2gh = 1600 + 900$.",
    },
  ),
  ...ab(
    T.din,
    2,
    "Massalari $m_1 = 3$ kg va $m_2 = 2$ kg bo'lgan yuklar qo'zg'almas blok orqali o'tkazilgan vaznsiz cho'zilmas ip bilan bog'langan va vertikal osilib turibdi. Ishqalanish va blok massasini hisobga olmang, g = 10 m/s².",
    {
      q: "Yuklarning tezlanishini toping (m/s² da).",
      ans: '2',
      exp: "Sistema uchun Nyutonning ikkinchi qonuni: $(m_1 - m_2)g = (m_1 + m_2)a$. Bundan $a = \\frac{(3 - 2) \\cdot 10}{3 + 2} = 2$ m/s². Og'irroq yuk pastga, yengilrog'i yuqoriga harakatlanadi.",
    },
    {
      q: "Ipning taranglik kuchini toping (N da).",
      ans: '24',
      exp: "Yengil yuk uchun: $T - m_2 g = m_2 a$, demak $T = m_2(g + a) = 2 \\cdot 12 = 24$ N. Tekshiruv: og'ir yuk uchun $m_1 g - T = 30 - 24 = 6 = m_1 a$. Taranglik kuchi 20 N va 30 N oralig'ida bo'lishi kerak, 24 N shu shartni qanoatlantiradi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.saq,
    2,
    "Massasi 10 g bo'lgan o'q 500 m/s tezlik bilan gorizontal uchib, uzun ipga osilgan massasi 2,49 kg bo'lgan yog'och brusokka tegdi va unda tiqilib qoldi.",
    {
      q: "Brusokning o'q bilan birgalikdagi boshlang'ich tezligini toping (m/s da).",
      ans: '2',
      exp: "Urilish juda qisqa vaqtda ro'y beradi, gorizontal bo'yicha impuls saqlanadi: $mv = (m + M)u$. $u = \\frac{0{,}01 \\cdot 500}{0{,}01 + 2{,}49} = \\frac{5}{2{,}5} = 2$ m/s.",
    },
    {
      q: "Urilishda qancha mexanik energiya issiqlikka aylangan? (J da)",
      ans: '1245',
      exp: "O'qning boshlang'ich kinetik energiyasi $\\frac{0{,}01 \\cdot 500^2}{2} = 1250$ J. Urilishdan keyingi kinetik energiya $\\frac{2{,}5 \\cdot 2^2}{2} = 5$ J. Farq $1250 - 5 = 1245$ J ichki energiyaga (issiqlikka) aylangan. Noelastik urilishda mexanik energiya saqlanmaydi, faqat impuls saqlanadi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.mol,
    1,
    "2 mol bir atomli ideal gaz o'zgarmas bosimda 100 K ga qizdirildi (R = 8,31 J/(mol·K)).",
    {
      q: 'Gaz bajargan ishni toping (J da).',
      ans: '1662',
      exp: "Izobarik jarayonda gaz bajargan ish $A = p\\Delta V$ ga teng. Mendeleyev-Klapeyron tenglamasidan $p\\Delta V = \\nu R\\Delta T$, shuning uchun bosim va hajmni alohida bilish shart emas. $A = 2 \\cdot 8{,}31 \\cdot 100 = 1662$ J.",
    },
    {
      q: 'Gazga berilgan issiqlik miqdorini toping (J da).',
      ans: '4155',
      exp: "Bir atomli gazning ichki energiyasi o'zgarishi $\\Delta U = \\frac{3}{2}\\nu R\\Delta T = 2493$ J. Termodinamikaning birinchi qonuniga ko'ra $Q = \\Delta U + A = 2493 + 1662 = 4155$ J, ya'ni $Q = \\frac{5}{2}\\nu R\\Delta T$.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.mol,
    2,
    "40 °C temperaturali 1 kg suvga 0 °C temperaturali 200 g muz solindi. Suvning solishtirma issiqlik sig'imi 4200 J/(kg·°C), muzning solishtirma erish issiqligi $3{,}36\\cdot10^{5}$ J/kg. Idish bilan issiqlik almashinuvini hisobga olmang.",
    {
      q: "Muzni to'liq eritish uchun qancha issiqlik kerak? (kJ da)",
      ans: '67.2',
      exp: "Erish uchun kerak bo'lgan issiqlik $Q = \\lambda m = 3{,}36\\cdot10^{5} \\cdot 0{,}2 = 67\\,200$ J = 67,2 kJ. Suv 0 °C gacha sovib $4200 \\cdot 1 \\cdot 40 = 168$ kJ berishi mumkin, demak muz to'liq eriydi.",
    },
    {
      q: "Issiqlik muvozanati qaror topgandagi temperaturani toping (°C da).",
      ans: '20',
      exp: "Issiqlik balansi: $cM(t_1 - \\theta) = \\lambda m + cm\\theta$, ya'ni $4200 \\cdot 1 \\cdot (40 - \\theta) = 67\\,200 + 4200 \\cdot 0{,}2 \\cdot \\theta$. Bundan $168\\,000 - 4200\\theta = 67\\,200 + 840\\theta$, $5040\\theta = 100\\,800$, $\\theta = 20$ °C. Muzdan hosil bo'lgan suvni ham isitish kerakligini unutmaslik lozim.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.tok,
    2,
    "EYK 30 V, ichki qarshiligi 2 Om bo'lgan manbaga quyidagi zanjir ulangan: o'zaro parallel ulangan $R_1 = 6$ Om va $R_2 = 12$ Om rezistorlar bilan ketma-ket $R_3 = 4$ Om rezistor ulangan.",
    {
      q: "Manbadan o'tayotgan tok kuchini toping (A da).",
      ans: '3',
      exp: "Parallel qism qarshiligi $R_{12} = \\frac{6 \\cdot 12}{6 + 12} = 4$ Om, tashqi zanjir qarshiligi $R = 4 + 4 = 8$ Om. To'la zanjir uchun Om qonuni: $I = \\frac{\\mathcal{E}}{R + r} = \\frac{30}{8 + 2} = 3$ A.",
    },
    {
      q: "$R_2$ rezistorda ajralayotgan quvvatni toping (Vt da).",
      ans: '12',
      exp: "Parallel qismdagi kuchlanish $U_{12} = IR_{12} = 3 \\cdot 4 = 12$ V. $R_2$ dagi quvvat $P_2 = \\frac{U_{12}^2}{R_2} = \\frac{144}{12} = 12$ Vt (tok $I_2 = 1$ A). Butun tok $R_2$ dan o'tadi deb hisoblash xato: tok shoxlarga qarshilikka teskari proporsional taqsimlanadi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.mag,
    2,
    "Gorizontal parallel relslar orasidagi masofa 0,5 m. Relslar ustida o'tkazgich sterjen 10 m/s o'zgarmas tezlik bilan sirpanmoqda. Relslar tekisligiga perpendikulyar magnit maydon induksiyasi 0,4 Tl. Relslar uchlari 0,5 Om qarshilikli rezistor bilan tutashtirilgan; sterjen va relslar qarshiligini, ishqalanishni hisobga olmang.",
    {
      q: 'Sterjenda hosil bo\'ladigan induksiya EYK ini toping (V da).',
      ans: '2',
      exp: "Magnit maydonida harakatlanayotgan o'tkazgichdagi induksiya EYK i $\\mathcal{E} = Blv$ formula bilan topiladi, bunda $l$ — relslar orasidagi masofa (sterjenning faol uzunligi). Tezlik induksiya chiziqlariga perpendikulyar, shuning uchun $\\mathcal{E} = 0{,}4 \\cdot 0{,}5 \\cdot 10 = 2$ V.",
    },
    {
      q: "Sterjenni o'zgarmas tezlikda harakatlantirish uchun unga qanday tashqi kuch qo'yish kerak? (N da)",
      ans: '0.8',
      exp: "Zanjirdagi tok $I = \\frac{\\mathcal{E}}{R} = \\frac{2}{0{,}5} = 4$ A. Tokli sterjenga harakatga qarshi Amper kuchi ta'sir qiladi: $F_A = BIl = 0{,}4 \\cdot 4 \\cdot 0{,}5 = 0{,}8$ N. Tezlik o'zgarmas bo'lishi uchun tashqi kuch shu kuchni muvozanatlashi kerak: 0,8 N.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.opt,
    2,
    "Yig'uvchi linzadan 15 sm masofada joylashgan buyumning linza yordamida ekranda 2 marta kattalashgan haqiqiy tasviri olindi.",
    {
      q: "Tasvir linzadan qanday masofada joylashgan? (sm da)",
      ans: '30',
      exp: "Linzaning chiziqli kattalashtirishi $\\Gamma = \\frac{f}{d}$. Haqiqiy tasvir uchun $f = \\Gamma d = 2 \\cdot 15 = 30$ sm.",
    },
    {
      q: "Linzaning optik kuchini toping (dioptriyada).",
      ans: '10',
      exp: "Yupqa linza formulasi: $D = \\frac{1}{F} = \\frac{1}{d} + \\frac{1}{f} = \\frac{1}{0{,}15} + \\frac{1}{0{,}3}$ m⁻¹. Bu $\\frac{20}{3} + \\frac{10}{3} = 10$ dptr ga teng ($F = 10$ sm). Optik kuchni hisoblashda masofalar metrda olinishi shart.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.opt,
    2,
    "Har millimetrida 200 ta shtrix bo'lgan difraksion panjaraga to'lqin uzunligi 600 nm bo'lgan monoxromatik yorug'lik perpendikulyar tushmoqda.",
    {
      q: 'Ikkinchi tartibli maksimum kuzatiladigan burchak sinusini toping.',
      ans: '0.24',
      exp: "Panjara davri $d = \\frac{1 \\text{ mm}}{200} = 5\\cdot10^{-6}$ m. Maksimum sharti $d\\sin\\varphi = k\\lambda$, demak $\\sin\\varphi = \\frac{2 \\cdot 6\\cdot10^{-7}}{5\\cdot10^{-6}} = 0{,}24$.",
    },
    {
      q: "Bu panjarada kuzatiladigan maksimumlarning eng katta tartibini toping. Javobni butun son ko'rinishida yozing.",
      ans: '8',
      exp: "$\\sin\\varphi \\le 1$ bo'lgani uchun $k \\le \\frac{d}{\\lambda} = \\frac{5\\cdot10^{-6}}{6\\cdot10^{-7}} \\approx 8{,}33$. Tartib butun son, demak eng katta tartib $k = 8$ (jami $2 \\cdot 8 + 1 = 17$ ta maksimum).",
      difficulty: 3,
    },
  ),
  ...ab(
    T.atom,
    1,
    "Radioaktiv izotopning yarim yemirilish davri 8 sutka. Dastlab namunada shu izotopdan 64 mg bor edi.",
    {
      q: "24 sutkadan keyin namunada yemirilmagan izotopdan qancha qoladi? (mg da)",
      ans: '8',
      exp: "24 sutka $\\frac{24}{8} = 3$ ta yarim yemirilish davriga teng. Har bir davrda yemirilmagan yadrolar soni (va massasi) 2 marta kamayadi: $m = m_0 \\cdot 2^{-t/T} = \\frac{64}{2^3} = 8$ mg.",
    },
    {
      q: "Necha sutkadan keyin yemirilgan izotop massasi 60 mg ga yetadi?",
      ans: '32',
      exp: "60 mg yemirilsa, $64 - 60 = 4$ mg qoladi, ya'ni massa $\\frac{64}{4} = 16 = 2^4$ marta kamayadi. Bu 4 ta yarim yemirilish davri: $t = 4 \\cdot 8 = 32$ sutka. Yemirilgan va qolgan massani adashtirmaslik kerak.",
      difficulty: 3,
    },
  ),
];

// ───────────────────────────── Mock #2 ─────────────────────────────

const mock2: SeedQuestion[] = [
  // 1–10: mexanika
  mc(
    T.kin,
    1,
    "Orasidagi masofa 150 km bo'lgan ikki shahardan bir vaqtda bir-biriga qarab ikki avtomobil yo'lga chiqdi. Ularning tezliklari 60 km/soat va 40 km/soat. Avtomobillar qancha vaqtdan keyin uchrashadi?",
    ['1,5 soat', '7,5 soat', '2,5 soat', '3 soat'],
    "Qarama-qarshi harakatda yaqinlashish tezligi tezliklar yig'indisiga teng: $60 + 40 = 100$ km/soat. Uchrashish vaqti $t = \\frac{150}{100} = 1{,}5$ soat. 7,5 soat tezliklar ayirmasi olinganda chiqadi (bu bir yo'nalishdagi harakat uchun to'g'ri bo'lardi).",
  ),
  mc(
    T.kin,
    1,
    "Avtomobil radiusi 20 m bo'lgan aylana shaklidagi burilishdan 10 m/s o'zgarmas tezlik bilan o'tmoqda. Uning markazga intilma tezlanishini toping.",
    ['5 m/s²', '2 m/s²', '200 m/s²', '0,5 m/s²'],
    "Tekis aylanma harakatda markazga intilma tezlanish $a = \\frac{v^2}{R} = \\frac{10^2}{20} = 5$ m/s². 0,5 m/s² — tezlik kvadratga ko'tarilmaganda ($\\frac{v}{R}$) chiqadi.",
  ),
  mc(
    T.kin,
    2,
    "Jismning koordinatasi vaqtga $x = 4 + 3t + 2t^2$ (m) qonun bo'yicha bog'liq. Jismning $t = 2$ s paytdagi tezligini toping.",
    ['11 m/s', '7 m/s', '18 m/s', '8 m/s'],
    "Tenglamani $x = x_0 + v_0 t + \\frac{at^2}{2}$ bilan solishtiramiz: $v_0 = 3$ m/s, $\\frac{a}{2} = 2$, ya'ni $a = 4$ m/s². Tezlik $v = v_0 + at = 3 + 4 \\cdot 2 = 11$ m/s. 7 m/s tezlanishni 2 m/s² deb olinganda, 18 esa koordinata $x(2)$ hisoblanganda chiqadi.",
  ),
  mc(
    T.din,
    1,
    "Bikrligi 200 N/m bo'lgan prujina 5 sm ga cho'zildi. Prujinaning elastiklik kuchini toping.",
    ['10 N', '1000 N', '100 N', '1 N'],
    "Guk qonuni: $F = kx = 200 \\cdot 0{,}05 = 10$ N. 1000 N — cho'zilishni santimetrdan metrga o'tkazmaslik xatosi.",
  ),
  mc(
    T.din,
    2,
    "Massasi 60 kg bo'lgan odam liftda turibdi. Lift yuqoriga 2 m/s² tezlanish bilan tezlanib harakatlana boshladi. Odamning og'irligini toping (g = 10 m/s²).",
    ['720 N', '480 N', '600 N', '120 N'],
    "Odamga og'irlik kuchi $mg$ va tayanchning reaksiya kuchi $N$ ta'sir qiladi: $N - mg = ma$. $N = m(g + a) = 60 \\cdot 12 = 720$ N; og'irlik (polga bosim kuchi) shunga teng. 480 N lift pastga tezlanganda bo'lardi.",
  ),
  mc(
    T.din,
    2,
    "Uzunligi 1,2 m, massasi 4 kg bo'lgan bir jinsli sterjenning bir uchiga 2 kg massali yuk osilgan. Sterjen gorizontal holatda muvozanatda bo'lishi uchun tayanchni yuk osilgan uchidan qanday masofaga qo'yish kerak?",
    ['0,4 m', '0,6 m', '0,3 m', '0,8 m'],
    "Sterjenning og'irlik kuchi (40 N) uning o'rtasiga, ya'ni yuk osilgan uchdan 0,6 m masofaga qo'yilgan. Tayanch yuk osilgan uchdan $x$ masofada bo'lsin; momentlar qoidasi: $20 \\cdot x = 40 \\cdot (0{,}6 - x)$. Bundan $60x = 24$, $x = 0{,}4$ m. 0,8 m — tayanchning ikkinchi uchdan masofasi.",
  ),
  mc(
    T.din,
    1,
    "Ko'lda 15 m chuqurlikdagi suvning gidrostatik bosimini toping (suvning zichligi 1000 kg/m³, g = 10 m/s²; atmosfera bosimini hisobga olmang).",
    ['150 kPa', '15 kPa', '1500 kPa', '1,5 kPa'],
    "Suyuqlik ustunining bosimi $p = \\rho gh = 1000 \\cdot 10 \\cdot 15 = 150\\,000$ Pa = 150 kPa. Bosim faqat chuqurlik va zichlikka bog'liq, idish shakliga bog'liq emas.",
  ),
  mc(
    T.saq,
    2,
    "Massasi 5 kg bo'lgan yuk arqon yordamida 2 m/s² tezlanish bilan vertikal yuqoriga 4 m balandlikka ko'tarildi. Arqonning taranglik kuchi bajargan ishni toping (g = 10 m/s²).",
    ['240 J', '200 J', '40 J', '160 J'],
    "Taranglik kuchi $T = m(g + a) = 5 \\cdot 12 = 60$ N. U bajargan ish $A = Th = 60 \\cdot 4 = 240$ J. 200 J — faqat potensial energiya o'zgarishi ($mgh$); qolgan 40 J kinetik energiyaga aylangan.",
  ),
  mc(
    T.saq,
    2,
    "Bikrligi 400 N/m bo'lgan prujinali to'pponcha prujinasi 5 sm ga siqildi. Undan massasi 10 g bo'lgan sharcha gorizontal otildi. Sharchaning uchib chiqish tezligini toping (ishqalanishni hisobga olmang).",
    ['10 m/s', '100 m/s', '20 m/s', '1 m/s'],
    "Prujinaning potensial energiyasi sharchaning kinetik energiyasiga aylanadi: $\\frac{kx^2}{2} = \\frac{mv^2}{2}$. $v = x\\sqrt{\\frac{k}{m}} = 0{,}05 \\cdot \\sqrt{\\frac{400}{0{,}01}} = 0{,}05 \\cdot 200 = 10$ m/s. 100 m/s — bu $v^2$ ning qiymati.",
  ),
  mc(
    T.teb,
    1,
    "Havoda tovush tezligi 340 m/s. Chastotasi 680 Gs bo'lgan tovush to'lqinining uzunligini toping.",
    ['0,5 m', '2 m', '1 m', '0,25 m'],
    "To'lqin uzunligi $\\lambda = \\frac{v}{\\nu} = \\frac{340}{680} = 0{,}5$ m. 2 m — formula teskari ($\\frac{\\nu}{v}$) qo'llanganda chiqadi.",
  ),

  // 11–15: molekulyar fizika va termodinamika
  mc(
    T.mol,
    1,
    "64 g kislorodda ($\\text{O}_2$, M = 32 g/mol) nechta molekula bor? ($N_A = 6\\cdot10^{23}$ mol⁻¹)",
    ['$1{,}2\\cdot10^{24}$', '$6\\cdot10^{23}$', '$2{,}4\\cdot10^{24}$', '$3{,}84\\cdot10^{25}$'],
    "Modda miqdori $\\nu = \\frac{m}{M} = \\frac{64}{32} = 2$ mol. Molekulalar soni $N = \\nu N_A = 2 \\cdot 6\\cdot10^{23} = 1{,}2\\cdot10^{24}$. $2{,}4\\cdot10^{24}$ — kislorod atomlari soni (har molekulada 2 ta atom).",
  ),
  mc(
    T.mol,
    2,
    "Suvning molyar massasi 18 g/mol. Bitta suv molekulasining massasini toping ($N_A = 6\\cdot10^{23}$ mol⁻¹).",
    ['$3\\cdot10^{-26}$ kg', '$3\\cdot10^{-23}$ kg', '$3{,}3\\cdot10^{25}$ kg', '$1{,}08\\cdot10^{22}$ kg'],
    "Bitta molekula massasi $m_0 = \\frac{M}{N_A} = \\frac{0{,}018}{6\\cdot10^{23}} = 3\\cdot10^{-26}$ kg. $3\\cdot10^{-23}$ — molyar massa g/mol da qoldirilganda (bu grammdagi qiymat) chiqadi.",
  ),
  mc(
    T.mol,
    2,
    "Yopiq idishdagi gazning 27 °C dagi bosimi 150 kPa. Gaz 127 °C gacha qizdirilsa, uning bosimi qanday bo'ladi? (idish hajmi o'zgarmaydi)",
    ['200 kPa', '112,5 kPa', '250 kPa', '150 kPa'],
    "Izoxorik jarayonda Sharl qonuni: $\\frac{p_1}{T_1} = \\frac{p_2}{T_2}$; $T_1 = 300$ K, $T_2 = 400$ K. $p_2 = 150 \\cdot \\frac{400}{300} = 200$ kPa. 112,5 kPa nisbat teskari olinganda chiqadi.",
  ),
  mc(
    T.mol,
    2,
    "−10 °C temperaturali 2 kg muzni 0 °C li suvga aylantirish uchun qancha issiqlik miqdori kerak? (muzning solishtirma issiqlik sig'imi 2100 J/(kg·°C), solishtirma erish issiqligi $3{,}3\\cdot10^{5}$ J/kg)",
    ['702 kJ', '660 kJ', '42 kJ', '744 kJ'],
    "Avval muzni 0 °C gacha isitamiz: $Q_1 = c_m m\\Delta t = 2100 \\cdot 2 \\cdot 10 = 42$ kJ. So'ng eritamiz: $Q_2 = \\lambda m = 3{,}3\\cdot10^{5} \\cdot 2 = 660$ kJ. Jami $Q = 702$ kJ. 744 kJ muz uchun suvning issiqlik sig'imi (4200) olinganda chiqadi.",
  ),
  mc(
    T.mol,
    3,
    "Ideal gaz $p-V$ diagrammada to'g'ri to'rtburchak shaklidagi siklni bajaradi: bosim 100 kPa va 300 kPa, hajm 2 L va 5 L oralig'ida o'zgaradi. Har siklda gaz isitkichdan 3 kJ issiqlik oladi. Siklning FIK ini toping.",
    ['20%', '30%', '10%', '67%'],
    "Sikl davomida bajarilgan foydali ish diagrammadagi to'rtburchak yuziga teng: $A = \\Delta p \\cdot \\Delta V = 200\\cdot10^{3} \\cdot 3\\cdot10^{-3} = 600$ J. FIK $\\eta = \\frac{A}{Q_1} = \\frac{600}{3000} = 0{,}2 = 20\\%$. 30% — faqat kengayishdagi ish ($300 \\text{ kPa} \\cdot 3 \\text{ L}$) olinganda chiqadi.",
  ),

  // 16–25: elektr va magnetizm
  mc(
    T.est,
    1,
    "2 mkKl va 5 mkKl nuqtaviy zaryadlar vakuumda bir-biridan 30 sm masofada joylashgan. Ularning o'zaro ta'sir kuchini toping ($k = 9\\cdot10^{9}$ N·m²/Kl²).",
    ['1 N', '0,3 N', '10 N', '3 N'],
    "Kulon qonuni: $F = k\\frac{q_1 q_2}{r^2} = 9\\cdot10^{9} \\cdot \\frac{2\\cdot10^{-6} \\cdot 5\\cdot10^{-6}}{0{,}3^2} = \\frac{0{,}09}{0{,}09} = 1$ N. 0,3 N masofa kvadratga ko'tarilmaganda chiqadi.",
  ),
  mc(
    T.est,
    2,
    "Havo bilan to'ldirilgan yassi kondensator qoplamalari orasidagi masofa 2 marta kamaytirildi va oraliq dielektrik singdiruvchanligi 2 ga teng dielektrik bilan to'ldirildi. Kondensator sig'imi qanday o'zgaradi?",
    ['4 marta ortadi', "O'zgarmaydi", '4 marta kamayadi', '2 marta ortadi'],
    "Yassi kondensator sig'imi $C = \\frac{\\varepsilon\\varepsilon_0 S}{d}$. Dielektrik sig'imni 2 marta, masofaning 2 marta kamayishi ham 2 marta oshiradi. Natijada sig'im $2 \\cdot 2 = 4$ marta ortadi.",
  ),
  mc(
    T.est,
    3,
    "Sig'imlari 3 mkF va 6 mkF bo'lgan ikki kondensator ketma-ket ulanib, 12 V kuchlanishli manbaga ulandi. 3 mkF li kondensatordagi kuchlanishni toping.",
    ['8 V', '4 V', '6 V', '12 V'],
    "Ketma-ket ulanishda umumiy sig'im $C = \\frac{3 \\cdot 6}{3 + 6} = 2$ mkF, har bir kondensatordagi zaryad bir xil: $q = CU = 2 \\cdot 12 = 24$ mkKl. 3 mkF li kondensatordagi kuchlanish $U_1 = \\frac{q}{C_1} = \\frac{24}{3} = 8$ V (ikkinchisida 4 V). Kichik sig'imli kondensatorga kattaroq kuchlanish to'g'ri keladi.",
  ),
  mc(
    T.tok,
    1,
    "Uzunligi 100 m, ko'ndalang kesim yuzi 1 mm² bo'lgan mis simning qarshiligini toping (misning solishtirma qarshiligi $1{,}7\\cdot10^{-8}$ Om·m).",
    ['1,7 Om', '0,17 Om', '17 Om', '$1{,}7\\cdot10^{-6}$ Om'],
    "O'tkazgich qarshiligi $R = \\rho\\frac{l}{S}$, bunda $S = 1$ mm² $= 10^{-6}$ m². $R = 1{,}7\\cdot10^{-8} \\cdot \\frac{100}{10^{-6}} = 1{,}7$ Om. $1{,}7\\cdot10^{-6}$ Om yuzani m² ga o'tkazmaslik xatosidan kelib chiqadi.",
  ),
  mc(
    T.tok,
    2,
    "220 V, 100 Vt deb yozilgan cho'g'lanma lampa 110 V kuchlanishli tarmoqqa ulandi. Lampaning qarshiligi o'zgarmaydi deb hisoblab, uning iste'mol qiladigan quvvatini toping.",
    ['25 Vt', '50 Vt', '100 Vt', '12,5 Vt'],
    "Lampaning qarshiligi $R = \\frac{U_n^2}{P_n} = \\frac{220^2}{100} = 484$ Om. 110 V da quvvat $P = \\frac{U^2}{R} = \\frac{110^2}{484} = 25$ Vt. Kuchlanish 2 marta kamayganda quvvat $2^2 = 4$ marta kamayadi, 2 marta emas.",
  ),
  mc(
    T.tok,
    2,
    "Mis kuporosi eritmasidan 16 min 40 s davomida 2 A tok o'tkazildi. Katodda qancha mis ajralib chiqadi? (misning elektrokimyoviy ekvivalenti $3{,}3\\cdot10^{-7}$ kg/Kl)",
    ['0,66 g', '0,33 g', '660 g', '1,32 g'],
    "Faradeyning elektroliz qonuni: $m = kIt$, bunda $t = 16 \\cdot 60 + 40 = 1000$ s. $m = 3{,}3\\cdot10^{-7} \\cdot 2 \\cdot 1000 = 6{,}6\\cdot10^{-4}$ kg = 0,66 g. 660 g — kilogrammdan grammga o'tkazishdagi xato.",
  ),
  mc(
    T.mag,
    1,
    "Magnit maydonida harakatlanayotgan zaryadli zarraga maydon tomonidan ta'sir qiluvchi kuch qanday ataladi?",
    ['Lorens kuchi', 'Amper kuchi', 'Kulon kuchi', 'Arximed kuchi'],
    "Magnit maydonining harakatlanayotgan zaryadga ta'sir kuchi Lorens kuchi deyiladi: $F = qvB\\sin\\alpha$. Amper kuchi esa tokli o'tkazgichga ta'sir qiladi, Kulon kuchi — qo'zg'almas zaryadlarning o'zaro ta'siri.",
  ),
  mc(
    T.mag,
    1,
    "Proton ($q = 1{,}6\\cdot10^{-19}$ Kl) induksiyasi 0,5 Tl bo'lgan bir jinsli magnit maydoniga induksiya chiziqlariga perpendikulyar ravishda $2\\cdot10^{6}$ m/s tezlik bilan uchib kirdi. Protonga ta'sir qiluvchi Lorens kuchini toping.",
    ['$1{,}6\\cdot10^{-13}$ N', '$3{,}2\\cdot10^{-13}$ N', '$6{,}4\\cdot10^{-13}$ N', '$8\\cdot10^{-13}$ N'],
    "Lorens kuchi $F = qvB\\sin\\alpha$, bunda $\\alpha = 90^\\circ$: $F = 1{,}6\\cdot10^{-19} \\cdot 2\\cdot10^{6} \\cdot 0{,}5 = 1{,}6\\cdot10^{-13}$ N. $3{,}2\\cdot10^{-13}$ N induksiya hisobga olinmaganda chiqadi.",
  ),
  mc(
    T.mag,
    2,
    "Induktivligi 0,2 Gn bo'lgan g'altakdagi tok kuchi 0,1 s davomida 5 A dan 1 A gacha tekis kamaydi. G'altakda hosil bo'lgan o'zinduksiya EYK ini toping.",
    ['8 V', '2 V', '12 V', '0,08 V'],
    "O'zinduksiya EYK i $|\\mathcal{E}| = L\\frac{|\\Delta I|}{\\Delta t} = 0{,}2 \\cdot \\frac{5 - 1}{0{,}1} = 8$ V. 12 V tok qiymatlarini qo'shish (6 A) xatosidan, 2 V esa faqat oxirgi qiymat (1 A) olinganda chiqadi.",
  ),
  mc(
    T.teb,
    3,
    "Tebranish konturi induktivligi 0,1 Gn bo'lgan g'altak va sig'imi 10 mkF bo'lgan kondensatordan iborat. Kondensator zaryadining amplitudasi $2\\cdot10^{-4}$ Kl. Konturdagi tok kuchining amplitudasini toping (qarshilik yo'q).",
    ['0,2 A', '200 A', '0,02 A', '2 A'],
    "Energiyaning saqlanishi: $\\frac{q_m^2}{2C} = \\frac{LI_m^2}{2}$, demak $I_m = \\frac{q_m}{\\sqrt{LC}}$. $\\sqrt{LC} = \\sqrt{0{,}1 \\cdot 10^{-5}} = 10^{-3}$ s, shuning uchun $I_m = \\frac{2\\cdot10^{-4}}{10^{-3}} = 0{,}2$ A (siklik chastota $\\omega = 1000$ rad/s). 200 A ildiz olinmaganda chiqadi.",
  ),

  // 26–28: optika va nisbiylik nazariyasi
  mc(
    T.opt,
    1,
    "Bola yassi ko'zguga perpendikulyar ravishda 1,5 m/s tezlik bilan yaqinlashmoqda. U o'z tasviriga qanday tezlik bilan yaqinlashadi?",
    ['3 m/s', '1,5 m/s', '0', '0,75 m/s'],
    "Yassi ko'zguda tasvir ko'zguga nisbatan simmetrik joylashadi, shuning uchun u ham ko'zguga qarama-qarshi tomondan 1,5 m/s tezlik bilan yaqinlashadi. Shuning uchun bola va tasvir orasidagi masofa $2 \\cdot 1{,}5 = 3$ m/s tezlik bilan qisqaradi.",
  ),
  mc(
    T.opt,
    2,
    "Shishaning sindirish ko'rsatkichi $\\sqrt{2}$ ga teng. Shishadan havoga o'tayotgan yorug'lik uchun to'la ichki qaytishning chegaraviy burchagini toping.",
    ['45°', '30°', '60°', '90°'],
    "To'la ichki qaytishning chegaraviy burchagi $\\sin\\alpha_0 = \\frac{1}{n} = \\frac{1}{\\sqrt{2}} = \\frac{\\sqrt{2}}{2}$, demak $\\alpha_0 = 45^\\circ$. Tushish burchagi $45^\\circ$ dan katta bo'lsa, nur havoga chiqmaydi va to'liq qaytadi.",
  ),
  mc(
    T.opt,
    2,
    "Tinch holatda o'rtacha yashash vaqti 3 mks bo'lgan beqaror zarra laboratoriyaga nisbatan $0{,}8c$ tezlik bilan harakatlanmoqda. Laboratoriyadagi kuzatuvchi uchun zarraning yashash vaqti qancha?",
    ['5 mks', '1,8 mks', '3 mks', '3,75 mks'],
    "Nisbiylik nazariyasiga ko'ra harakatdagi soat sekin yuradi: $\\tau = \\frac{\\tau_0}{\\sqrt{1 - v^2/c^2}} = \\frac{3}{\\sqrt{1 - 0{,}64}} = \\frac{3}{0{,}6} = 5$ mks. 1,8 mks — ildizga bo'lish o'rniga ko'paytirish xatosi.",
  ),

  // 29–31: kvant, atom va yadro fizikasi
  mc(
    T.atom,
    1,
    "Bir kimyoviy elementning izotoplari yadrolari bir-biridan nimasi bilan farq qiladi?",
    ['Neytronlar soni bilan', 'Protonlar soni bilan', 'Elektronlar soni bilan', 'Yadro zaryadi bilan'],
    "Izotoplar — davriy sistemada bir katakni egallovchi, yadro zaryadi (protonlar soni) bir xil, lekin massa soni turlicha bo'lgan atomlar. Massa sonidagi farq neytronlar soni turlicha bo'lgani bilan bog'liq.",
  ),
  mc(
    T.atom,
    2,
    "To'lqin uzunligi 495 nm bo'lgan yorug'lik fotonining energiyasini toping ($h = 6{,}6\\cdot10^{-34}$ J·s, $c = 3\\cdot10^{8}$ m/s).",
    ['$4\\cdot10^{-19}$ J', '$4\\cdot10^{-28}$ J', '$2\\cdot10^{-19}$ J', '$8\\cdot10^{-19}$ J'],
    "Foton energiyasi $E = \\frac{hc}{\\lambda} = \\frac{6{,}6\\cdot10^{-34} \\cdot 3\\cdot10^{8}}{4{,}95\\cdot10^{-7}} = \\frac{1{,}98\\cdot10^{-25}}{4{,}95\\cdot10^{-7}} = 4\\cdot10^{-19}$ J (taxminan 2,5 eV). $4\\cdot10^{-28}$ J nanometrni metrga o'tkazmaslik xatosidan chiqadi.",
  ),
  mc(
    T.atom,
    3,
    "Radioaktiv preparatning faolligi 16 soatda 4 marta kamaydi. Yana 24 soat o'tgandan keyin uning faolligi dastlabki qiymatga nisbatan necha marta kamaygan bo'ladi?",
    ['32 marta', '10 marta', '64 marta', '16 marta'],
    "4 marta kamayish 2 ta yarim yemirilish davriga mos keladi, demak $T = 8$ soat. Jami vaqt $16 + 24 = 40$ soat $= 5T$, faollik $2^5 = 32$ marta kamayadi. 10 marta — yemirilishni chiziqli deb hisoblash xatosi.",
  ),

  // 32: amaliy (hayotiy) masala
  mc(
    T.kin,
    3,
    "Avtomobil 72 km/soat tezlik bilan ketayotganda haydovchi yo'lda to'siqni ko'rdi. Haydovchining reaksiya vaqti 1 s (bu vaqtda avtomobil tezligi o'zgarmaydi), tormozlanishdagi tezlanish moduli 5 m/s². Haydovchi to'siqni ko'rgan paytdan avtomobil to'xtaguncha qancha masofa o'tadi?",
    ['60 m', '40 m', '20 m', '80 m'],
    "Tezlik $72$ km/soat $= 20$ m/s. Reaksiya vaqtida avtomobil $20 \\cdot 1 = 20$ m o'tadi. Tormoz yo'li $s = \\frac{v^2}{2a} = \\frac{400}{10} = 40$ m. To'xtash yo'li $20 + 40 = 60$ m; 40 m reaksiya vaqti unutilganda chiqadi.",
  ),

  // 33–35: moslashtirish
  match(
    T.opt,
    1,
    "Optik kattaliklar va qonuniyatlarni ularning formulalari bilan moslashtiring.",
    ['Linzaning optik kuchi', 'Muhitning absolyut sindirish ko\'rsatkichi', 'Linzaning chiziqli kattalashtirishi', 'Difraksion panjarada maksimumlar sharti'],
    ['$d\\sin\\varphi = k\\lambda$', '$n = \\frac{c}{v}$', '$E = h\\nu$', '$D = \\frac{1}{F}$', '$\\Gamma = \\frac{f}{d}$'],
    { '1': 'D', '2': 'B', '3': 'E', '4': 'A' },
    "Optik kuch fokus masofasiga teskari kattalik: $D = \\frac{1}{F}$. Absolyut sindirish ko'rsatkichi yorug'likning vakuumdagi va muhitdagi tezliklari nisbati: $n = \\frac{c}{v}$. Kattalashtirish $\\Gamma = \\frac{f}{d}$, panjara maksimumlari sharti $d\\sin\\varphi = k\\lambda$. $E = h\\nu$ — foton energiyasi, u ortiqcha.",
  ),
  match(
    T.atom,
    1,
    "Radioaktiv nurlanish turlarini ularning tabiati bilan moslashtiring.",
    ['$\\alpha$-nurlanish', '$\\beta^-$-nurlanish', '$\\gamma$-nurlanish'],
    ['Elektronlar oqimi', 'Geliy atomi yadrolari oqimi', 'Neytronlar oqimi', 'Qisqa to\'lqinli elektromagnit nurlanish', 'Protonlar oqimi'],
    { '1': 'B', '2': 'A', '3': 'D' },
    "$\\alpha$-zarralar — geliy atomlarining yadrolari ($^{4}_{2}\\text{He}$), $\\beta^-$-zarralar — tez elektronlar. $\\gamma$-nurlanish zaryadsiz, juda qisqa to'lqinli elektromagnit nurlanish (yuqori energiyali fotonlar) bo'lib, magnit maydonida og'maydi.",
  ),
  match(
    T.teb,
    2,
    "O'zgaruvchan tok va elektromagnit tebranishlarga oid kattaliklarni ularning formulalari bilan moslashtiring.",
    ['Tebranish konturining xususiy tebranish davri', 'G\'altakning induktiv qarshiligi', 'Kondensatorning sig\'im qarshiligi', "Kuchlanishning ta'sir etuvchi qiymati"],
    ['$\\frac{1}{\\omega C}$', '$2\\pi\\sqrt{\\frac{m}{k}}$', '$\\frac{U_m}{\\sqrt{2}}$', '$2\\pi\\sqrt{LC}$', '$\\omega L$'],
    { '1': 'D', '2': 'E', '3': 'A', '4': 'C' },
    "Tomson formulasi: $T = 2\\pi\\sqrt{LC}$. Induktiv qarshilik $X_L = \\omega L$, sig'im qarshilik $X_C = \\frac{1}{\\omega C}$; ular chastotaga teskari bog'langan. Sinusoidal kuchlanishning ta'sir etuvchi qiymati $U = \\frac{U_m}{\\sqrt{2}}$. $2\\pi\\sqrt{\\frac{m}{k}}$ — prujinali mayatnik davri, u ortiqcha.",
  ),

  // 36–45: ochiq topshiriqlar (a / b)
  ...ab(
    T.kin,
    2,
    "Jism yer sirtidan vertikal yuqoriga 30 m/s boshlang'ich tezlik bilan otildi. Havo qarshiligini hisobga olmang, g = 10 m/s².",
    {
      q: "Jism ko'tarilgan eng katta balandlikni toping (m da).",
      ans: '45',
      exp: "Eng yuqori nuqtada tezlik nolga teng: $h_{max} = \\frac{v_0^2}{2g} = \\frac{900}{20} = 45$ m. Ko'tarilish vaqti $t = \\frac{v_0}{g} = 3$ s.",
    },
    {
      q: "Otilgandan necha sekund o'tgach jism pastga tushayotib 25 m balandlikdan o'tadi?",
      ans: '5',
      exp: "Harakat tenglamasi: $h = v_0 t - \\frac{gt^2}{2}$, ya'ni $25 = 30t - 5t^2$ yoki $t^2 - 6t + 5 = 0$. Ildizlari $t_1 = 1$ s (ko'tarilayotganda) va $t_2 = 5$ s (tushayotganda). Savol tushish haqida, shuning uchun javob 5 s.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.din,
    2,
    "Jism qiyalik burchagi $\\alpha$ bo'lgan ($\\sin\\alpha = 0{,}6$, $\\cos\\alpha = 0{,}8$) qiya tekislikning yuqori uchidan boshlang'ich tezliksiz sirpana boshladi. Ishqalanish koeffitsiyenti 0,25, qiya tekislik uzunligi 8 m, g = 10 m/s².",
    {
      q: 'Jismning tezlanishini toping (m/s² da).',
      ans: '4',
      exp: "Qiya tekislik bo'ylab: $ma = mg\\sin\\alpha - \\mu mg\\cos\\alpha$. Bundan $a = g(\\sin\\alpha - \\mu\\cos\\alpha) = 10(0{,}6 - 0{,}25 \\cdot 0{,}8) = 10 \\cdot 0{,}4 = 4$ m/s².",
    },
    {
      q: "Jismning qiya tekislik pastki uchidagi tezligini toping (m/s da).",
      ans: '8',
      exp: "Tekis tezlanuvchan harakatda $v^2 = 2as$ (boshlang'ich tezlik nol). $v = \\sqrt{2 \\cdot 4 \\cdot 8} = \\sqrt{64} = 8$ m/s. Ishqalanish bo'lmaganda tezlanish 6 m/s² bo'lib, tezlik kattaroq chiqardi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.saq,
    2,
    "Massasi 2 kg bo'lgan chana balandligi 5 m bo'lgan tepalikdan boshlang'ich tezliksiz sirpanib tushdi va tepalik etagida 8 m/s tezlikka erishdi. So'ng chana gorizontal yo'lda sirpanib, to'xtadi. Gorizontal yo'ldagi ishqalanish koeffitsiyenti 0,2, g = 10 m/s².",
    {
      q: "Tepalikdan tushishda ishqalanish kuchi bajargan ishning modulini toping (J da).",
      ans: '36',
      exp: "Tepalik cho'qqisida chananing potensial energiyasi $mgh = 2 \\cdot 10 \\cdot 5 = 100$ J. Etakda kinetik energiya $\\frac{mv^2}{2} = \\frac{2 \\cdot 64}{2} = 64$ J. Farq $100 - 64 = 36$ J ishqalanishga sarflangan, ya'ni ishqalanish ishining moduli 36 J.",
    },
    {
      q: "Chana gorizontal yo'lda to'xtaguncha qancha masofani o'tadi? (m da)",
      ans: '16',
      exp: "Gorizontal yo'lda kinetik energiya ishqalanish ishiga sarflanadi: $\\frac{mv^2}{2} = \\mu mg s$. Bundan $s = \\frac{v^2}{2\\mu g} = \\frac{64}{2 \\cdot 0{,}2 \\cdot 10} = 16$ m. Natija chana massasiga bog'liq emas.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.mol,
    1,
    "Porshen ostidagi bir atomli ideal gaz 200 kPa o'zgarmas bosimda kengayib, uning hajmi 3 L dan 8 L gacha ortdi.",
    {
      q: 'Gaz bajargan ishni toping (J da).',
      ans: '1000',
      exp: "Izobarik jarayonda ish $A = p\\Delta V = 200\\cdot10^{3} \\cdot (8 - 3)\\cdot10^{-3} = 1000$ J. Hajmni litrdan m³ ga o'tkazish shart: 1 L $= 10^{-3}$ m³.",
    },
    {
      q: 'Gazga berilgan issiqlik miqdorini toping (J da).',
      ans: '2500',
      exp: "Bir atomli gaz uchun $\\Delta U = \\frac{3}{2}\\nu R\\Delta T = \\frac{3}{2}p\\Delta V = 1500$ J. Birinchi qonun bo'yicha $Q = \\Delta U + A = 1500 + 1000 = 2500$ J. Issiqlikning 40% i ishga, 60% i ichki energiyani oshirishga sarflangan.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.mol,
    2,
    "Avtomobil 100 km yo'lda 8 kg benzin sarflaydi. Benzinning solishtirma yonish issiqligi $4{,}6\\cdot10^{7}$ J/kg, dvigatelning FIK i 25%. Avtomobil tekis harakatlanadi.",
    {
      q: "100 km yo'lda benzin yonganda ajralgan issiqlik miqdorini toping (MJ da).",
      ans: '368',
      exp: "Yoqilg'i to'liq yonganda ajralgan issiqlik $Q = qm$ formula bilan topiladi. $Q = 4{,}6\\cdot10^{7} \\cdot 8 = 3{,}68\\cdot10^{8}$ J. 1 MJ $= 10^{6}$ J bo'lgani uchun bu 368 MJ ga teng.",
    },
    {
      q: "Dvigatelning o'rtacha tortish kuchini toping (N da).",
      ans: '920',
      exp: "Foydali ish $A = \\eta Q = 0{,}25 \\cdot 3{,}68\\cdot10^{8} = 9{,}2\\cdot10^{7}$ J. Tekis harakatda $A = Fs$, $s = 100$ km $= 10^{5}$ m, demak $F = \\frac{9{,}2\\cdot10^{7}}{10^{5}} = 920$ N.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.est,
    1,
    "Sig'imi 10 mkF bo'lgan kondensator 200 V kuchlanishgacha zaryadlanib, manbadan uzildi. So'ng u sig'imi 30 mkF bo'lgan zaryadsiz kondensatorga parallel ulandi.",
    {
      q: "Birinchi kondensatorning dastlabki zaryadini toping (mKl da).",
      ans: '2',
      exp: "Kondensator zaryadi sig'im va kuchlanish ko'paytmasiga teng: $q = CU$. Sig'imni faradga o'tkazamiz: 10 mkF $= 10^{-5}$ F. $q = 10^{-5} \\cdot 200 = 2\\cdot10^{-3}$ Kl, ya'ni 2 mKl.",
    },
    {
      q: 'Ulangandan keyin kondensatorlardagi kuchlanishni toping (V da).',
      ans: '50',
      exp: "Manbadan uzilgan sistemada zaryad saqlanadi va ikki kondensatorga taqsimlanadi. Parallel ulanishda sig'imlar qo'shiladi: $C = 10 + 30 = 40$ mkF. Umumiy kuchlanish $U = \\frac{q}{C} = \\frac{2\\cdot10^{-3}}{40\\cdot10^{-6}} = 50$ V.",
      difficulty: 2,
    },
  ),
  ...ab(
    T.mag,
    2,
    "Massasi 20 g, uzunligi 0,5 m bo'lgan to'g'ri o'tkazgich ikkita vertikal yengil ipga gorizontal osilgan. O'tkazgich induksiyasi 0,4 Tl bo'lgan, gorizontal yo'nalgan va o'tkazgichga perpendikulyar bir jinsli magnit maydonida joylashgan. g = 10 m/s².",
    {
      q: "O'tkazgichdan qanday tok o'tkazilganda iplarning taranglik kuchi nolga teng bo'ladi? (A da)",
      ans: '1',
      exp: "Iplar tarang bo'lmasligi uchun yuqoriga yo'nalgan Amper kuchi og'irlik kuchini muvozanatlashi kerak: $BIl = mg$. $I = \\frac{mg}{Bl} = \\frac{0{,}02 \\cdot 10}{0{,}4 \\cdot 0{,}5} = \\frac{0{,}2}{0{,}2} = 1$ A.",
    },
    {
      q: "Shu tok kuchida tok yo'nalishi teskarisiga o'zgartirilsa, har bir ipning taranglik kuchi qanday bo'ladi? (N da)",
      ans: '0.2',
      exp: "Tok yo'nalishi o'zgarganda Amper kuchi (0,2 N) pastga yo'naladi. Ikki ipning umumiy taranglik kuchi $mg + BIl = 0{,}2 + 0{,}2 = 0{,}4$ N. Har bir ipga $\\frac{0{,}4}{2} = 0{,}2$ N to'g'ri keladi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.opt,
    2,
    "Fokus masofasi 20 sm bo'lgan sochuvchi linzadan 30 sm masofada balandligi 5 sm bo'lgan buyum turibdi.",
    {
      q: "Buyumning tasviri linzadan qanday masofada hosil bo'ladi? (sm da, masofaning modulini yozing)",
      ans: ['12', '-12'],
      exp: "Sochuvchi linza uchun fokus masofasi manfiy: $\\frac{1}{f} = -\\frac{1}{20} - \\frac{1}{30} = -\\frac{5}{60} = -\\frac{1}{12}$. Demak $f = -12$ sm: tasvir mavhum, buyum bilan bir tomonda, linzadan 12 sm masofada.",
    },
    {
      q: 'Tasvirning balandligini toping (sm da).',
      ans: '2',
      exp: "Kattalashtirish $\\Gamma = \\frac{|f|}{d} = \\frac{12}{30} = 0{,}4$. Tasvir balandligi $H = \\Gamma h = 0{,}4 \\cdot 5 = 2$ sm. Sochuvchi linza har doim kichiklashgan, to'g'ri, mavhum tasvir beradi.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.opt,
    2,
    "Yorug'lik nuri havodan sindirish ko'rsatkichi $\\sqrt{3}$ bo'lgan shisha plastinka sirtiga 60° tushish burchagi ostida tushmoqda. Nur qisman qaytadi, qisman sinadi.",
    {
      q: 'Sinish burchagini toping (gradusda).',
      ans: '30',
      exp: "Havodan shishaga o'tishda sinish qonuni $\\sin\\alpha = n\\sin\\beta$ ko'rinishida yoziladi. Bundan $\\sin\\beta = \\frac{\\sin 60^\\circ}{\\sqrt{3}} = \\frac{\\sqrt{3}/2}{\\sqrt{3}} = \\frac{1}{2}$, demak $\\beta = 30^\\circ$.",
    },
    {
      q: "Qaytgan va singan nurlar orasidagi burchakni toping (gradusda).",
      ans: '90',
      exp: "Qaytish burchagi tushish burchagiga teng: $60^\\circ$. Qaytgan nur sirt bilan $30^\\circ$, singan nur esa sirt bilan $90^\\circ - 30^\\circ = 60^\\circ$ burchak hosil qiladi. Ular orasidagi burchak $180^\\circ - 60^\\circ - 30^\\circ = 90^\\circ$.",
      difficulty: 3,
    },
  ),
  ...ab(
    T.atom,
    2,
    "Metall sirtiga to'lqin uzunligi 330 nm bo'lgan ultrabinafsha nurlar tushmoqda. Metalldan elektronlarning chiqish ishi 2,5 eV. ($h = 6{,}6\\cdot10^{-34}$ J·s, $c = 3\\cdot10^{8}$ m/s, $e = 1{,}6\\cdot10^{-19}$ Kl)",
    {
      q: 'Tushayotgan foton energiyasini toping (eV da).',
      ans: '3.75',
      exp: "Foton energiyasi $E = \\frac{hc}{\\lambda} = \\frac{6{,}6\\cdot10^{-34} \\cdot 3\\cdot10^{8}}{3{,}3\\cdot10^{-7}} = 6\\cdot10^{-19}$ J. Elektronvoltga o'tkazamiz: $\\frac{6\\cdot10^{-19}}{1{,}6\\cdot10^{-19}} = 3{,}75$ eV.",
    },
    {
      q: "Fotoelektronlarni to'xtatuvchi (tutuvchi) kuchlanishni toping (V da).",
      ans: '1.25',
      exp: "Eynshteyn tenglamasi: $E = A + E_{k\\,max}$, demak $E_{k\\,max} = 3{,}75 - 2{,}5 = 1{,}25$ eV. Tutuvchi kuchlanish $eU = E_{k\\,max}$ shartidan $U = 1{,}25$ V.",
      difficulty: 3,
    },
  ),
];

const tests: SeedTest[] = [
  {
    exam: 'milliy',
    subject: 'fizika',
    kind: 'mock',
    title: 'Fizika: mock #1',
    minutes: 150,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock1, 4101) }],
  },
  {
    exam: 'milliy',
    subject: 'fizika',
    kind: 'mock',
    title: 'Fizika: mock #2',
    minutes: 150,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock2, 4102) }],
  },
];

export default tests;
