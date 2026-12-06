/**
 * Milliy sertifikat — Kimyo: mavzu mashqlari, 1-qism (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Mavzular: atom tuzilishi va davriy jadval, kimyoviy bog'lanish, kimyoviy reaksiyalar, eritmalar, anorganik birikmalar sinflari.
 * Har mavzu va har qiyinlik (1, 2, 3) uchun 10 savollik bitta test.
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

// Bu faylda ishlatilmaydigan yordamchilar (shablon bilan bir xil bo'lishi uchun saqlangan).
void mcFixed;
void match;
void ab;

const ATOM = 'Atom tuzilishi va davriy jadval';
const BOG = "Kimyoviy bog'lanish";
const REAK = 'Kimyoviy reaksiyalar';
const ERIT = 'Eritmalar';
const SINF = 'Anorganik birikmalar sinflari';

const LEVEL: Record<Diff, { name: string; minutes: number }> = {
  1: { name: 'oson', minutes: 15 },
  2: { name: "o'rta", minutes: 20 },
  3: { name: 'qiyin', minutes: 25 },
};

/** Mavzu mashqi: 10 savol, bitta qiyinlik. */
const practice = (topic: string, difficulty: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'kimyo',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LEVEL[difficulty].name})`,
  minutes: LEVEL[difficulty].minutes,
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

const tests: SeedTest[] = [
  // ───────────── Atom tuzilishi va davriy jadval ─────────────
  practice(ATOM, 1, 7101, [
    mc(ATOM, 1, "$^{23}\\mathrm{Na}$ (Z = 11) atomi yadrosida nechta neytron bor?", ['12', '11', '23', '34'],
      "Neytronlar soni massa sonidan protonlar sonini ayirib topiladi: N = A − Z. Natriy uchun N = 23 − 11 = 12. Demak, yadroda 12 ta neytron bor."),
    mc(ATOM, 1, "Atom yadrosi tarkibiga qaysi zarrachalar kiradi?", ['Protonlar va neytronlar', 'Protonlar va elektronlar', 'Neytronlar va elektronlar', 'Faqat elektronlar'],
      "Atom musbat zaryadli yadro va uning atrofida harakatlanuvchi elektronlardan iborat. Yadro protonlar va neytronlardan (nuklonlardan) tashkil topgan. Elektronlar yadro tarkibiga kirmaydi."),
    sh(ATOM, 1, "Kalsiy (Ca, tartib raqami 20) atomida nechta elektron bor? Javobni butun son ko'rinishida yozing.", '20',
      "Neytral atomda elektronlar soni protonlar soniga, ya'ni tartib raqamiga teng. Kalsiyning tartib raqami 20, demak atomida 20 ta elektron bor."),
    mc(ATOM, 1, "Bitta elementning izotoplari bir-biridan nimasi bilan farq qiladi?", ['Neytronlar soni bilan', 'Protonlar soni bilan', 'Yadro zaryadi bilan', 'Elektronlar soni bilan'],
      "Izotoplar — protonlar soni (yadro zaryadi) bir xil, lekin neytronlar soni turlicha bo'lgan atomlar. Shuning uchun ularning massa sonlari har xil bo'ladi. Elektronlar soni neytral izotoplarda ham bir xil."),
    mc(ATOM, 1, "Davriy jadvalning 3-davri, IIA guruhida joylashgan element qaysi?", ['Mg', 'Ca', 'Be', 'Al'],
      "3-davr elementlari: Na, Mg, Al, Si, P, S, Cl, Ar. IIA guruhdagi element — magniy (Mg). Be IIA guruhda, lekin 2-davrda; Ca esa 4-davrda joylashgan."),
    mc(ATOM, 1, "Elektron konfiguratsiyasi $1s^2 2s^2 2p^6 3s^1$ bo'lgan element qaysi?", ['Na', 'Mg', 'Ne', 'K'],
      "Elektronlar sonini qo'shamiz: 2 + 2 + 6 + 1 = 11. Tartib raqami 11 bo'lgan element — natriy. Uning tashqi qavatida bitta 3s-elektron bor."),
    mc(ATOM, 1, "Davr bo'yicha chapdan o'ngga o'tganda atom radiusi qanday o'zgaradi?", ['Kamayadi', 'Ortadi', "O'zgarmaydi", 'Avval ortadi, keyin kamayadi'],
      "Davr ichida elektron qavatlar soni bir xil qoladi, yadro zaryadi esa ortib boradi. Yadro tashqi elektronlarni kuchliroq tortgani uchun atom radiusi chapdan o'ngga kamayadi."),
    mc(ATOM, 1, "Quyidagi elementlardan qaysi birining metallik xossasi eng kuchli?", ['K', 'Na', 'Mg', 'Al'],
      "Metallik xossa guruhda yuqoridan pastga kuchayadi, davrda chapdan o'ngga susayadi. K natriydan pastda, Mg va Al esa natriydan o'ngda turadi. Shuning uchun kaliyning metallik xossasi eng kuchli."),
    sh(ATOM, 1, "Azot (N, Z = 7) atomining tashqi energetik qavatida nechta elektron bor? Javobni butun son ko'rinishida yozing.", '5',
      "Azotning elektron konfiguratsiyasi $1s^2 2s^2 2p^3$. Tashqi (ikkinchi) qavatda $2s^2$ va $2p^3$ elektronlari bor: 2 + 3 = 5. Bu azotning VA guruhda turishiga mos keladi."),
    mc(ATOM, 1, "Galogenlar (F, Cl, Br, I) davriy jadvalning qaysi guruhida joylashgan?", ['VIIA', 'VIA', 'VIIIA', 'IA'],
      "Galogenlar atomlarining tashqi qavatida 7 ta elektron ($ns^2 np^5$) bor. Shuning uchun ular VIIA guruhda joylashgan. VIIIA — inert gazlar, IA — ishqoriy metallar guruhi."),
  ]),
  practice(ATOM, 2, 7102, [
    mc(ATOM, 2, "$\\mathrm{S^{2-}}$ ionida (oltingugurt, Z = 16) nechta elektron bor?", ['18', '16', '14', '32'],
      "Oltingugurt atomida 16 ta elektron bor. $\\mathrm{S^{2-}}$ ioni hosil bo'lganda atom 2 ta elektron qabul qiladi: 16 + 2 = 18. Bu argon atomidagi elektronlar soniga teng."),
    mc(ATOM, 2, "Temir (Fe, Z = 26) atomining to'g'ri elektron konfiguratsiyasini belgilang.", ['$[\\mathrm{Ar}]3d^6 4s^2$', '$[\\mathrm{Ar}]3d^8$', '$[\\mathrm{Ar}]3d^7 4s^1$', '$[\\mathrm{Ar}]3d^4 4s^2 4p^2$'],
      "Argondan keyin 26 − 18 = 8 ta elektron joylashadi. Avval energiyasi pastroq 4s-pog'onacha to'ladi ($4s^2$), qolgan 6 tasi 3d-pog'onachaga o'tadi. Natija: $[\\mathrm{Ar}]3d^6 4s^2$."),
    sh(ATOM, 2, "Tabiiy xlor ikki izotopdan iborat: $^{35}\\mathrm{Cl}$ (75%) va $^{37}\\mathrm{Cl}$ (25%). Xlorning o'rtacha nisbiy atom massasini hisoblang. Javobni o'nli kasr ko'rinishida yozing.", ['35.5', '35,5'],
      "O'rtacha atom massasi izotoplar massalarining ulushlariga ko'paytmalari yig'indisiga teng. Ar = 35 · 0,75 + 37 · 0,25 = 26,25 + 9,25 = 35,5."),
    mc(ATOM, 2, "Quyidagi juftliklardan qaysi birida zarrachalar izoelektron (elektronlar soni bir xil)?", ['$\\mathrm{Na^+}$ va $\\mathrm{F^-}$', '$\\mathrm{Na^+}$ va $\\mathrm{Cl^-}$', '$\\mathrm{K^+}$ va Ne', '$\\mathrm{Mg^{2+}}$ va Ar'],
      "Elektronlar sonini hisoblaymiz: $\\mathrm{Na^+}$ da 11 − 1 = 10, $\\mathrm{F^-}$ da 9 + 1 = 10. $\\mathrm{Cl^-}$ da 18, $\\mathrm{K^+}$ da 18, Ne da 10, $\\mathrm{Mg^{2+}}$ da 10, Ar da 18 ta elektron bor. Faqat $\\mathrm{Na^+}$ va $\\mathrm{F^-}$ da elektronlar soni bir xil."),
    mc(ATOM, 2, "Elementlarning elektromanfiyligi qaysi qatorda chapdan o'ngga ortib boradi?", ['Si < P < S < Cl', 'Cl < S < P < Si', 'I < Br < F < Cl', 'O < N < C < B'],
      "Elektromanfiylik davrda chapdan o'ngga ortadi, guruhda pastga kamayadi. Si, P, S, Cl bitta 3-davrda ketma-ket turadi, shuning uchun Si < P < S < Cl. Ftor eng elektromanfiy element bo'lgani uchun uchinchi qator noto'g'ri."),
    mc(ATOM, 2, "$^{31}\\mathrm{P}$ atomida (Z = 15) jami nechta p-elektron bor?", ['9', '3', '15', '6'],
      "Fosforning konfiguratsiyasi: $1s^2 2s^2 2p^6 3s^2 3p^3$. p-elektronlar 2p va 3p pog'onachalarida: 6 + 3 = 9. Faqat tashqi 3p-elektronlarni sanash (3) xato bo'ladi."),
    mc(ATOM, 2, "Element 3-davrda joylashgan, uning yuqori oksidi $\\mathrm{E_2O_5}$, uchuvchan vodorodli birikmasi $\\mathrm{EH_3}$ tarkibli. Bu qaysi element?", ['P', 'N', 'As', 'S'],
      "$\\mathrm{E_2O_5}$ va $\\mathrm{EH_3}$ formulalari VA guruh elementlariga xos. VA guruhda 3-davrda fosfor joylashgan. Azot 2-davrda, mishyak 4-davrda; oltingugurt esa VIA guruhda turadi."),
    sh(ATOM, 2, "$^{238}\\mathrm{U}$ yadrosi bitta α-yemirilishga uchradi. Hosil bo'lgan yadroning massa sonini toping. Javobni butun son ko'rinishida yozing.", '234',
      "α-zarracha — geliy yadrosi $^{4}\\mathrm{He}$: massa soni 4, zaryadi +2. α-yemirilishda massa soni 4 ga kamayadi: 238 − 4 = 234. Hosil bo'lgan yadro — $^{234}\\mathrm{Th}$ (zaryadi 92 − 2 = 90)."),
    mc(ATOM, 2, "Orbital kvant soni l = 2 bo'lgan pog'onacha qaysi?", ['d', 'p', 'f', 's'],
      "Orbital kvant soni pog'onacha turini bildiradi: l = 0 — s, l = 1 — p, l = 2 — d, l = 3 — f. Demak, l = 2 d-pog'onachaga to'g'ri keladi; unda 5 ta orbital bor."),
    mc(ATOM, 2, "Quyidagi ionlardan qaysi birining radiusi eng kichik?", ['$\\mathrm{Al^{3+}}$', '$\\mathrm{Na^+}$', '$\\mathrm{Mg^{2+}}$', '$\\mathrm{F^-}$'],
      "Bu ionlarning barchasida 10 tadan elektron bor (izoelektron qator). Elektronlar soni bir xil bo'lganda yadro zaryadi qancha katta bo'lsa, radius shuncha kichik. Eng katta yadro zaryadi Al da (+13), shuning uchun $\\mathrm{Al^{3+}}$ ionining radiusi eng kichik."),
  ]),
  practice(ATOM, 3, 7103, [
    mc(ATOM, 3, "$\\mathrm{E^{2+}}$ ionida 24 ta elektron va 30 ta neytron bor. E atomining massa sonini toping.", ['56', '54', '58', '50'],
      "Ion 2 ta elektron yo'qotgan, demak neytral atomda 24 + 2 = 26 ta elektron, ya'ni 26 ta proton bor. Massa soni A = Z + N = 26 + 30 = 56. Bu element — temir ($^{56}\\mathrm{Fe}$)."),
    sh(ATOM, 3, "Bor ikki izotopdan iborat: $^{10}\\mathrm{B}$ va $^{11}\\mathrm{B}$. Borning o'rtacha nisbiy atom massasi 10,8 ga teng. $^{10}\\mathrm{B}$ izotopining ulushini toping (% da). Javobni butun son ko'rinishida yozing.", '20',
      "$^{10}\\mathrm{B}$ ulushini x deb olamiz: 10x + 11(1 − x) = 10,8. Bundan 11 − x = 10,8, ya'ni x = 0,2. Demak, $^{10}\\mathrm{B}$ izotopining ulushi 20%, $^{11}\\mathrm{B}$ niki 80%."),
    mc(ATOM, 3, "Element atomining 3d-pog'onachasida 5 ta, 4s-pog'onachasida 1 ta elektron bor (boshqa qavatlar argon konfiguratsiyasiga mos). Bu qaysi element?", ['Cr', 'Mn', 'V', 'Fe'],
      "Elektronlar soni: 18 + 5 + 1 = 24, ya'ni Z = 24 — xrom. Xromda «elektron sakrashi» kuzatiladi: $3d^4 4s^2$ o'rniga barqarorroq $3d^5 4s^1$ konfiguratsiya hosil bo'ladi. Marganesda esa $3d^5 4s^2$ bo'ladi."),
    mc(ATOM, 3, "$^{226}\\mathrm{Ra}$ (Z = 88) yadrosi ketma-ket 3 ta α- va 2 ta $\\beta^-$-yemirilishga uchradi. Qaysi yadro hosil bo'ladi?", ['$^{214}\\mathrm{Po}$ (Z = 84)', '$^{214}\\mathrm{Pb}$ (Z = 82)', '$^{214}\\mathrm{Rn}$ (Z = 86)', '$^{218}\\mathrm{Po}$ (Z = 84)'],
      "Har bir α-yemirilish massa sonini 4 ga, zaryadni 2 ga kamaytiradi: A = 226 − 12 = 214, Z = 88 − 6 = 82. Har bir $\\beta^-$-yemirilish zaryadni 1 ga oshiradi, massa sonini o'zgartirmaydi: Z = 82 + 2 = 84. Natijada $^{214}\\mathrm{Po}$ hosil bo'ladi."),
    mc(ATOM, 3, "Qaysi juftlikdagi ikkala zarrachaning ham elektron konfiguratsiyasi $1s^2 2s^2 2p^6 3s^2 3p^6$ ga teng?", ['$\\mathrm{K^+}$ va $\\mathrm{Cl^-}$', '$\\mathrm{Na^+}$ va $\\mathrm{Cl^-}$', '$\\mathrm{K^+}$ va Ne', '$\\mathrm{Ca^{2+}}$ va $\\mathrm{F^-}$'],
      "Berilgan konfiguratsiyada 18 ta elektron bor. $\\mathrm{K^+}$ da 19 − 1 = 18, $\\mathrm{Cl^-}$ da 17 + 1 = 18 ta elektron bor. $\\mathrm{Na^+}$, Ne va $\\mathrm{F^-}$ da esa 10 tadan elektron bo'lgani uchun boshqa juftliklar mos kelmaydi."),
    mc(ATOM, 3, "Asosiy kvant soni n = 3 bo'lgan qavatda magnit kvant soni $m_l$ = 0 bo'lgan orbitallarda jami nechta elektron joylashishi mumkin?", ['6', '2', '18', '9'],
      "n = 3 da l = 0, 1, 2 bo'ladi (3s, 3p, 3d). Har bir pog'onachada $m_l$ = 0 bo'lgan bittadan orbital bor, jami 3 ta orbital. Har bir orbitalda 2 tadan elektron sig'adi: 3 · 2 = 6."),
    sh(ATOM, 3, "3,6 g suvda (faqat $^{1}\\mathrm{H}$ va $^{16}\\mathrm{O}$ izotoplaridan tuzilgan) necha mol neytron bor? Javobni o'nli kasr ko'rinishida yozing.", ['1.6', '1,6'],
      "Suvning molyar massasi 18 g/mol, $n(\\mathrm{H_2O})$ = 3,6 / 18 = 0,2 mol. $^{1}\\mathrm{H}$ da neytron yo'q, $^{16}\\mathrm{O}$ da 16 − 8 = 8 ta neytron bor, ya'ni bitta molekulada 8 ta neytron. n(neytron) = 0,2 · 8 = 1,6 mol."),
    mc(ATOM, 3, "VA guruh elementining yuqori oksidida kislorodning massa ulushi 56,34% ga teng. Bu qaysi element?", ['P', 'N', 'As', 'V'],
      "VA guruh elementining yuqori oksidi $\\mathrm{E_2O_5}$. Massa ulushidan: 80 / (2A + 80) = 0,5634, bundan 2A + 80 = 142 va A = 31. Nisbiy atom massasi 31 bo'lgan element — fosfor ($\\mathrm{P_2O_5}$, M = 142 g/mol)."),
    mc(ATOM, 3, "Quyidagi elementlardan qaysi birining birinchi ionlanish energiyasi eng katta?", ['N', 'O', 'C', 'B'],
      "Ionlanish energiyasi davrda odatda ortadi, ammo azotda istisno bor. Azotning $2p^3$ pog'onachasi yarim to'lgan va barqaror, kislorodda esa $2p^4$ dagi juftlashgan elektron oson ajraladi. Shuning uchun N ning birinchi ionlanish energiyasi O nikidan ham katta, B va C nikidan ham katta."),
    mc(ATOM, 3, "Qaysi qatordagi elementlarning barchasi d-elementlarga kiradi?", ['Fe, Cu, Zn', 'Fe, Al, Cu', 'Ca, Ti, Mn', 'Ga, Zn, Ni'],
      "d-elementlarda oxirgi elektron (n−1)d-pog'onachaga joylashadi; ular 4-davrda Sc dan Zn gacha. Fe, Cu, Zn — d-elementlar. Al va Ga p-elementlar, Ca esa s-element bo'lgani uchun boshqa qatorlar mos kelmaydi."),
  ]),

  // ───────────── Kimyoviy bog'lanish ─────────────
  practice(BOG, 1, 7104, [
    mc(BOG, 1, "Quyidagi moddalardan qaysi birida ion bog' mavjud?", ['NaCl', 'HCl', '$\\mathrm{Cl_2}$', '$\\mathrm{CH_4}$'],
      "Ion bog' tipik metall va tipik nometall atomlari orasida hosil bo'ladi. NaCl da natriy elektronini xlorga beradi va $\\mathrm{Na^+}$ hamda $\\mathrm{Cl^-}$ ionlari hosil bo'ladi. HCl va $\\mathrm{CH_4}$ da kovalent qutbli, $\\mathrm{Cl_2}$ da kovalent qutbsiz bog' bor."),
    mc(BOG, 1, "Qaysi moddada kovalent qutbsiz bog' mavjud?", ['$\\mathrm{O_2}$', '$\\mathrm{H_2O}$', '$\\mathrm{NH_3}$', 'KBr'],
      "Kovalent qutbsiz bog' bir xil nometall atomlari orasida hosil bo'ladi, umumiy elektron jufti ikkala atomga teng tegishli bo'ladi. $\\mathrm{O_2}$ molekulasi ikkita bir xil kislorod atomidan iborat. $\\mathrm{H_2O}$ va $\\mathrm{NH_3}$ da bog' kovalent qutbli, KBr da esa ion bog'."),
    mc(BOG, 1, "Metallarda atomlar orasida qanday kimyoviy bog' mavjud?", ["Metall bog'", "Ion bog'", "Kovalent qutbli bog'", "Vodorod bog'"],
      "Metallarda musbat ionlar kristall panjara tugunlarida joylashadi, valent elektronlar esa butun kristall bo'ylab erkin harakatlanadi. Bunday «elektron gaz» hisobiga hosil bo'lgan bog' metall bog' deyiladi. U metallarning elektr o'tkazuvchanligi va bolg'alanuvchanligini tushuntiradi."),
    sh(BOG, 1, "Azot molekulasida ($\\mathrm{N_2}$) atomlar orasida nechta umumiy elektron jufti bor? Javobni butun son ko'rinishida yozing.", '3',
      "Azot atomining tashqi qavatida 3 ta juftlashmagan p-elektron bor. Ikki azot atomi bu elektronlar hisobiga 3 ta umumiy elektron jufti hosil qiladi: $\\mathrm{N \\equiv N}$. Bu uchbog' 1 ta σ- va 2 ta π-bog'dan iborat."),
    mc(BOG, 1, "Suvning qaynash temperaturasi $\\mathrm{H_2S}$ nikiga nisbatan ancha yuqori bo'lishiga asosiy sabab nima?", ["Suv molekulalari orasida vodorod bog'lar mavjudligi", "Suvda ion bog' mavjudligi", "Suvda metall bog' mavjudligi", "Suv molekulasining massasi kattaroq bo'lishi"],
      "Suv molekulalari orasida kuchli molekulalararo vodorod bog'lar hosil bo'ladi. Ularni uzish uchun qo'shimcha energiya kerak, shuning uchun suv 100 °C da qaynaydi. Aslida $\\mathrm{H_2S}$ ning molyar massasi (34) suvnikidan (18) katta, lekin unda vodorod bog'lar deyarli yo'q."),
    mc(BOG, 1, "Vodorod xlorid (HCl) molekulasida qanday bog' mavjud?", ["Kovalent qutbli", "Kovalent qutbsiz", "Ion", "Metall"],
      "HCl molekulasidagi bog' ikki xil nometall atomlari orasida umumiy elektron jufti hisobiga hosil bo'lgan. Xlorning elektromanfiyligi vodorodnikidan katta, shuning uchun elektron jufti xlor tomonga siljigan. Bu kovalent qutbli bog'."),
    mc(BOG, 1, "Quyidagi moddalardan qaysi biri ion kristall panjaraga ega?", ['KCl', 'Olmos', 'Muz', 'Yod ($\\mathrm{I_2}$)'],
      "Ion kristall panjara tugunlarida qarama-qarshi zaryadli ionlar joylashadi; bunday panjara tuzlarga xos. KCl kristallida $\\mathrm{K^+}$ va $\\mathrm{Cl^-}$ ionlari navbatlashadi. Olmosda atom panjara, muz va yodda esa molekulyar panjara bor."),
    sh(BOG, 1, "Karbonat angidrid (O=C=O) molekulasida nechta π-bog' bor? Javobni butun son ko'rinishida yozing.", '2',
      "$\\mathrm{CO_2}$ molekulasida uglerod har bir kislorod atomi bilan qo'shbog' hosil qiladi. Har bir qo'shbog' 1 ta σ- va 1 ta π-bog'dan iborat. Ikkita qo'shbog'da jami 2 ta π-bog' bor."),
    mc(BOG, 1, "Kovalent bog' qanday hosil bo'ladi?", ["Atomlar umumiy elektron juftlarini hosil qilishi hisobiga", "Elektronlarning bir atomdan ikkinchisiga to'liq o'tishi va ionlarning tortilishi hisobiga", "Kristall bo'ylab erkin harakatlanuvchi elektronlar hisobiga", "Turli molekulalar orasidagi tortishish hisobiga"],
      "Kovalent bog'da atomlar o'z elektronlarini birgalikda ishlatib, umumiy elektron juftlarini hosil qiladi. Elektronlarning to'liq o'tishi ion bog'ga, erkin elektronlar metall bog'ga xos. Molekulalararo tortishish esa kimyoviy bog' emas."),
    mc(BOG, 1, "Qaysi juft element atomlari orasida ion bog' hosil bo'ladi?", ['K va Cl', 'C va H', 'S va O', 'N va H'],
      "Ion bog' elektromanfiyligi keskin farq qiladigan atomlar — tipik metall va tipik nometall orasida hosil bo'ladi. Kaliy — ishqoriy metall, xlor — galogen, ular KCl ni hosil qiladi. Qolgan juftliklar nometallardan iborat va ular kovalent bog' hosil qiladi."),
  ]),
  practice(BOG, 2, 7105, [
    mc(BOG, 2, "Ammoniy ionida ($\\mathrm{NH_4^+}$) nechta bog' donor-akseptor mexanizmi bo'yicha hosil bo'lgan?", ['1', '4', '3', '0'],
      "$\\mathrm{NH_3}$ molekulasida azot uchta vodorod bilan almashinuv mexanizmi bo'yicha bog'langan va unda bitta bo'linmagan elektron jufti qoladi. Bu juft $\\mathrm{H^+}$ ionining bo'sh orbitaliga beriladi va to'rtinchi N–H bog' hosil bo'ladi. Demak, donor-akseptor bog' bitta (hosil bo'lgach, to'rtala bog' bir xil bo'lib qoladi)."),
    mc(BOG, 2, "Metan ($\\mathrm{CH_4}$) molekulasida uglerod atomi qanday gibridlangan holatda bo'ladi?", ['sp³', 'sp²', 'sp', 'sp³d'],
      "Metanda uglerod to'rtta bir xil σ-bog' hosil qiladi. Buning uchun bitta s- va uchta p-orbital aralashib, to'rtta sp³-gibrid orbital hosil qiladi. Molekula tetraedr shaklida, valent burchak 109,5°."),
    mc(BOG, 2, "Quyidagi molekulalardan qaysi biri chiziqli shaklga ega?", ['$\\mathrm{CO_2}$', '$\\mathrm{H_2O}$', '$\\mathrm{SO_2}$', '$\\mathrm{NH_3}$'],
      "$\\mathrm{CO_2}$ da uglerod sp-gibridlangan va bo'linmagan elektron juftlari yo'q, shuning uchun O=C=O burchagi 180°. $\\mathrm{H_2O}$ va $\\mathrm{SO_2}$ burchakli, $\\mathrm{NH_3}$ esa trigonal piramida shaklida. Ularda markaziy atomning bo'linmagan elektron juftlari shaklni egadi."),
    sh(BOG, 2, "Eten ($\\mathrm{CH_2{=}CH_2}$) molekulasida nechta σ-bog' bor? Javobni butun son ko'rinishida yozing.", '5',
      "Eten molekulasida 4 ta C–H bog' va 1 ta C=C qo'shbog' bor. Har bir C–H bog' σ-bog', qo'shbog' esa 1 σ- va 1 π-bog'dan iborat. σ-bog'lar soni: 4 + 1 = 5."),
    mc(BOG, 2, "Qaysi qatorda bog'ning qutbliligi chapdan o'ngga ortib boradi?", ['HI < HBr < HCl < HF', 'HF < HCl < HBr < HI', 'HCl < HF < HBr < HI', 'HBr < HI < HCl < HF'],
      "Bog' qutbliligi atomlar elektromanfiyligi farqiga bog'liq. Galogenlarning elektromanfiyligi F > Cl > Br > I tartibida kamayadi, vodorodniki esa o'zgarmaydi. Demak, eng kam qutbli HI, eng qutbli HF: HI < HBr < HCl < HF."),
    mc(BOG, 2, "Qaysi molekulada bog'lar qutbli bo'lsa ham, molekula butunligicha qutbsiz?", ['$\\mathrm{CCl_4}$', '$\\mathrm{CHCl_3}$', '$\\mathrm{H_2O}$', '$\\mathrm{NH_3}$'],
      "$\\mathrm{CCl_4}$ da to'rtta bir xil C–Cl bog' muntazam tetraedr uchlariga yo'nalgan. Bog'larning dipol momentlari o'zaro kompensatsiyalanadi, natijada molekula qutbsiz bo'ladi. $\\mathrm{CHCl_3}$ da bog'lar bir xil emas, $\\mathrm{H_2O}$ va $\\mathrm{NH_3}$ esa nosimmetrik, shuning uchun ular qutbli."),
    mc(BOG, 2, "Ammiak ($\\mathrm{NH_3}$) molekulasida H–N–H valent burchagi taxminan nechaga teng?", ['107°', '104,5°', '120°', '180°'],
      "$\\mathrm{NH_3}$ da azot sp³-gibridlangan, lekin to'rtta gibrid orbitaldan biri bo'linmagan elektron jufti bilan band. Bu juft bog'lovchi juftlarni itarib, burchakni tetraedrik 109,5° dan taxminan 107° gacha kichraytiradi. 104,5° — suv molekulasidagi burchak."),
    sh(BOG, 2, "Sulfat kislota molekulasida oltingugurt atomi ikkita kislorod bilan qo'shbog' va ikkita OH guruhi bilan oddiy bog' hosil qiladi. $\\mathrm{H_2SO_4}$ molekulasida jami nechta σ-bog' bor? Javobni butun son ko'rinishida yozing.", '6',
      "Bog'larni sanaymiz: 2 ta S=O, 2 ta S–O va 2 ta O–H. Har bir bog'da bittadan σ-bog' bor (qo'shbog'da 1 σ + 1 π). σ-bog'lar soni: 2 + 2 + 2 = 6, π-bog'lar soni esa 2."),
    mc(BOG, 2, "Quyidagi moddalardan qaysi biri atom kristall panjaraga ega?", ['Kvars ($\\mathrm{SiO_2}$)', 'Quruq muz ($\\mathrm{CO_2}$)', 'Osh tuzi (NaCl)', 'Naftalin'],
      "Atom kristall panjarada tugunlarda atomlar joylashib, ular kuchli kovalent bog'lar bilan uzluksiz to'r hosil qiladi. Kvarsda har bir kremniy atomi to'rtta kislorod bilan bog'langan, shuning uchun u juda qattiq va qiyin suyuqlanadi. Quruq muz va naftalin molekulyar, NaCl esa ion panjaraga ega."),
    mc(BOG, 2, "Qaysi modda molekulalari o'zaro vodorod bog' hosil qilmaydi?", ['$\\mathrm{CH_4}$', 'HF', '$\\mathrm{H_2O}$', '$\\mathrm{C_2H_5OH}$'],
      "Vodorod bog' hosil bo'lishi uchun vodorod kuchli elektromanfiy atom (F, O, N) bilan bog'langan bo'lishi kerak. HF, $\\mathrm{H_2O}$ va etanolda shunday bog'lar bor. Metanda vodorod uglerod bilan bog'langan, C–H bog' deyarli qutbsiz, shuning uchun vodorod bog' hosil bo'lmaydi."),
  ]),
  practice(BOG, 3, 7106, [
    mc(BOG, 3, "$\\mathrm{BF_3}$ molekulasida bor atomining gibridlanish turi va molekula shakli qanday?", ['sp², yassi uchburchak', 'sp³, trigonal piramida', 'sp, chiziqli', 'sp³, tetraedr'],
      "Bor atomida 3 ta valent elektron bor va u uchta B–F bog' hosil qiladi; bo'linmagan elektron jufti yo'q. Bitta s- va ikkita p-orbital aralashib sp²-gibridlanish yuz beradi. Natijada molekula yassi uchburchak shaklida, burchaklar 120°."),
    mc(BOG, 3, "Quyidagi zarrachalardan qaysi birida markaziy atom sp²-gibridlangan?", ['$\\mathrm{CO_3^{2-}}$', '$\\mathrm{NH_4^+}$', '$\\mathrm{H_2O}$', '$\\mathrm{CH_4}$'],
      "Karbonat ionida uglerod uchta kislorod bilan bog'langan va bitta π-bog' hosil qiladi; σ-bog'lar uchun uchta gibrid orbital kerak — sp². Ion yassi uchburchak shaklida. $\\mathrm{NH_4^+}$, $\\mathrm{H_2O}$ va $\\mathrm{CH_4}$ da markaziy atom sp³-gibridlangan."),
    sh(BOG, 3, "Bitta asetilen ($\\mathrm{HC \\equiv CH}$) va bitta eten ($\\mathrm{CH_2{=}CH_2}$) molekulalarida jami nechta π-bog' bor? Javobni butun son ko'rinishida yozing.", '3',
      "Uchbog' 1 ta σ- va 2 ta π-bog'dan, qo'shbog' 1 ta σ- va 1 ta π-bog'dan iborat. Asetilenda 2 ta, etenda 1 ta π-bog' bor. Jami: 2 + 1 = 3."),
    mc(BOG, 3, "$\\mathrm{SO_2}$ molekulasi qanday shaklga ega?", ['Burchakli', 'Chiziqli', 'Yassi uchburchak', 'Tetraedr'],
      "$\\mathrm{SO_2}$ da oltingugurt sp²-gibridlangan: ikki orbital kislorod bilan σ-bog'lar uchun, bittasi bo'linmagan elektron jufti uchun ishlatiladi. Bo'linmagan juft hisobiga molekula burchakli (taxminan 119°). Shu sababli $\\mathrm{SO_2}$ qutbli molekula, $\\mathrm{CO_2}$ dan farqli ravishda chiziqli emas."),
    mc(BOG, 3, "Qaysi juftlikdagi ikkala moddada ham ion bog', ham kovalent qutbli bog' mavjud?", ['$\\mathrm{NH_4Cl}$ va NaOH', 'NaCl va HCl', '$\\mathrm{K_2O}$ va $\\mathrm{H_2O}$', '$\\mathrm{CaF_2}$ va $\\mathrm{Cl_2}$'],
      "$\\mathrm{NH_4Cl}$ da $\\mathrm{NH_4^+}$ va $\\mathrm{Cl^-}$ orasida ion bog', N–H bog'lar esa kovalent qutbli. NaOH da $\\mathrm{Na^+}$ va $\\mathrm{OH^-}$ orasida ion bog', O–H bog' kovalent qutbli. NaCl, $\\mathrm{K_2O}$, $\\mathrm{CaF_2}$ da faqat ion bog', HCl va $\\mathrm{H_2O}$ da faqat kovalent qutbli, $\\mathrm{Cl_2}$ da kovalent qutbsiz bog' bor."),
    mc(BOG, 3, "Quyidagi molekulalardan qaysi birida bog' energiyasi eng katta?", ['$\\mathrm{N_2}$', '$\\mathrm{O_2}$', '$\\mathrm{F_2}$', '$\\mathrm{Cl_2}$'],
      "Bog' energiyasi bog' karraligi oshishi bilan ortadi. $\\mathrm{N_2}$ da uchbog' (≈945 kJ/mol), $\\mathrm{O_2}$ da qo'shbog' (≈498 kJ/mol), $\\mathrm{F_2}$ va $\\mathrm{Cl_2}$ da oddiy bog' (≈159 va ≈243 kJ/mol). Shuning uchun azot molekulasi juda barqaror va kimyoviy jihatdan passiv."),
    mc(BOG, 3, "Qaysi qatorda moddalarning qaynash temperaturasi chapdan o'ngga ortib boradi?", ['$\\mathrm{H_2S}$ < $\\mathrm{H_2Se}$ < $\\mathrm{H_2Te}$ < $\\mathrm{H_2O}$', '$\\mathrm{H_2O}$ < $\\mathrm{H_2S}$ < $\\mathrm{H_2Se}$ < $\\mathrm{H_2Te}$', '$\\mathrm{H_2S}$ < $\\mathrm{H_2O}$ < $\\mathrm{H_2Se}$ < $\\mathrm{H_2Te}$', '$\\mathrm{H_2Te}$ < $\\mathrm{H_2Se}$ < $\\mathrm{H_2S}$ < $\\mathrm{H_2O}$'],
      "$\\mathrm{H_2S}$, $\\mathrm{H_2Se}$, $\\mathrm{H_2Te}$ qatorida molyar massa ortgani sari molekulalararo tortishish kuchayadi va qaynash temperaturasi oshadi (−60, −41, −2 °C). Suv esa vodorod bog'lar tufayli 100 °C da qaynaydi va qatorda eng yuqori o'rinda turadi. Shuning uchun to'g'ri tartib: $\\mathrm{H_2S}$ < $\\mathrm{H_2Se}$ < $\\mathrm{H_2Te}$ < $\\mathrm{H_2O}$."),
    sh(BOG, 3, "Ortofosfat kislota ($\\mathrm{H_3PO_4}$) molekulasida fosfor bitta kislorod bilan qo'shbog' va uchta OH guruhi bilan oddiy bog' hosil qiladi. Molekulada jami nechta σ-bog' bor? Javobni butun son ko'rinishida yozing.", '7',
      "Bog'lar: 1 ta P=O, 3 ta P–O va 3 ta O–H. Har bir bog'da bittadan σ-bog' bor, qo'shbog'dagi ikkinchi bog' esa π-bog'. σ-bog'lar soni: 1 + 3 + 3 = 7."),
    mc(BOG, 3, "$\\mathrm{NH_3}$ va $\\mathrm{BF_3}$ o'zaro ta'sirlashib $\\mathrm{H_3N \\cdot BF_3}$ birikmasini hosil qiladi. Bu bog' hosil bo'lishida qaysi atom donor, qaysi biri akseptor vazifasini bajaradi?", ['N — donor, B — akseptor', 'B — donor, N — akseptor', 'F — donor, H — akseptor', 'H — donor, F — akseptor'],
      "Ammiakdagi azotda bo'linmagan elektron jufti bor, u shu juftni beradi — donor. $\\mathrm{BF_3}$ dagi bor atomida bo'sh p-orbital bor, u juftni qabul qiladi — akseptor. Natijada $\\mathrm{N \\rightarrow B}$ donor-akseptor bog' hosil bo'ladi."),
    mc(BOG, 3, "Quyidagi molekulalardan qaysi biri qutbli?", ['$\\mathrm{PCl_3}$', '$\\mathrm{BCl_3}$', '$\\mathrm{CCl_4}$', '$\\mathrm{CS_2}$'],
      "$\\mathrm{PCl_3}$ da fosfor sp³-gibridlangan, bitta orbitalni bo'linmagan juft egallaydi, molekula trigonal piramida shaklida. Bog' dipollari kompensatsiyalanmaydi, molekula qutbli. $\\mathrm{BCl_3}$ (yassi uchburchak), $\\mathrm{CCl_4}$ (tetraedr) va $\\mathrm{CS_2}$ (chiziqli) simmetrik bo'lgani uchun qutbsiz."),
  ]),

  // ───────────── Kimyoviy reaksiyalar ─────────────
  practice(REAK, 1, 7107, [
    mc(REAK, 1, "$\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$ reaksiyasi qaysi turga kiradi?", ['Parchalanish', 'Birikish', "O'rin olish", 'Almashinish'],
      "Bu reaksiyada bitta murakkab moddadan (kalsiy karbonat) ikkita yangi modda hosil bo'ladi. Bunday reaksiyalar parchalanish reaksiyalari deyiladi. Ohaktosh qizdirilganda so'ndirilmagan ohak va karbonat angidrid hosil bo'ladi."),
    mc(REAK, 1, "$\\mathrm{Zn + 2HCl \\rightarrow ZnCl_2 + H_2}$ reaksiyasi qaysi turga kiradi?", ["O'rin olish", 'Almashinish', 'Birikish', 'Parchalanish'],
      "Oddiy modda (rux) murakkab modda (xlorid kislota) tarkibidagi vodorod o'rnini egallaydi. Oddiy va murakkab modda o'rtasidagi bunday reaksiya o'rin olish reaksiyasi deyiladi. Natijada yangi oddiy modda — vodorod ajraladi."),
    mc(REAK, 1, "Sulfat kislota ($\\mathrm{H_2SO_4}$) tarkibida oltingugurtning oksidlanish darajasi nechaga teng?", ['+6', '+4', '−2', '+2'],
      "Vodorodning oksidlanish darajasi +1, kislorodniki −2. Molekula neytral: 2 · (+1) + x + 4 · (−2) = 0. Bundan x = 8 − 2 = +6."),
    sh(REAK, 1, "$\\mathrm{Al + O_2 \\rightarrow Al_2O_3}$ reaksiya tenglamasini tenglang va barcha koeffitsientlar yig'indisini toping. Javobni butun son ko'rinishida yozing.", '9',
      "Kislorod atomlarini tenglash uchun $\\mathrm{O_2}$ oldiga 3, $\\mathrm{Al_2O_3}$ oldiga 2 qo'yamiz (6 tadan O). Unda o'ng tomonda 4 ta Al bo'ladi, chap tomonga 4 qo'yamiz: $\\mathrm{4Al + 3O_2 \\rightarrow 2Al_2O_3}$. Koeffitsientlar yig'indisi: 4 + 3 + 2 = 9."),
    mc(REAK, 1, "Katalizator kimyoviy reaksiyaga qanday ta'sir ko'rsatadi?", ["Reaksiya tezligini oshiradi va o'zi sarflanmaydi", "Muvozanatni mahsulotlar tomonga siljitadi", "Reaksiyaning issiqlik effektini oshiradi", "Reaksiya mahsulotlari tarkibiga kiradi"],
      "Katalizator reaksiyaning aktivlanish energiyasini kamaytiradi va shu hisobiga uni tezlashtiradi. Reaksiya oxirida katalizator o'zgarmagan holda qoladi. U muvozanatni siljitmaydi va issiqlik effektini o'zgartirmaydi, faqat muvozanat tezroq qaror topadi."),
    mc(REAK, 1, "Ekzotermik reaksiya deb qanday reaksiyaga aytiladi?", ['Issiqlik ajralib chiqadigan reaksiyaga', 'Issiqlik yutiladigan reaksiyaga', 'Katalizator ishtirokida boradigan reaksiyaga', 'Faqat yuqori bosimda boradigan reaksiyaga'],
      "Ekzotermik reaksiyalarda energiya issiqlik ko'rinishida tashqi muhitga ajraladi (+Q). Masalan, yonish reaksiyalari ekzotermikdir. Issiqlik yutilishi bilan boradigan reaksiyalar endotermik deyiladi."),
    mc(REAK, 1, "Oksidlanish-qaytarilish reaksiyalarida oksidlovchi nima qiladi?", ['Elektron qabul qiladi', 'Elektron beradi', 'Proton beradi', "Oksidlanish darajasini oshiradi"],
      "Oksidlovchi boshqa zarrachadan elektron qabul qiladi va o'zi qaytariladi. Shuning uchun uning oksidlanish darajasi kamayadi. Elektron beruvchi zarracha esa qaytaruvchi bo'lib, u oksidlanadi."),
    sh(REAK, 1, "Kaliy permanganat ($\\mathrm{KMnO_4}$) tarkibida marganesning oksidlanish darajasini toping. Javobni butun son ko'rinishida yozing.", ['7', '+7'],
      "Kaliyning oksidlanish darajasi +1, kislorodniki −2. Tenglama tuzamiz: (+1) + x + 4 · (−2) = 0. Bundan x = +7, ya'ni marganes yuqori oksidlanish darajasida."),
    mc(REAK, 1, "Quyidagilardan qaysi biri reaksiya tezligini oshiradi?", ['Haroratni oshirish', 'Reagentlar konsentratsiyasini kamaytirish', 'Haroratni pasaytirish', 'Ingibitor qo\'shish'],
      "Harorat oshganda molekulalar tezroq harakatlanadi va aktiv to'qnashuvlar soni ortadi, shuning uchun reaksiya tezlashadi. Konsentratsiyani kamaytirish va haroratni pasaytirish reaksiyani sekinlashtiradi. Ingibitor esa reaksiyani sekinlashtiruvchi moddadir."),
    mc(REAK, 1, "Quyidagi reaksiyalardan qaysi biri neytrallanish reaksiyasi?", ['$\\mathrm{NaOH + HCl \\rightarrow NaCl + H_2O}$', '$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$', '$\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$', '$\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$'],
      "Neytrallanish — kislota va asos o'rtasida tuz va suv hosil bo'lishi bilan boradigan reaksiya. NaOH (asos) va HCl (kislota) reaksiyasida NaCl va $\\mathrm{H_2O}$ hosil bo'ladi. Qolgan reaksiyalar birikish, o'rin olish va parchalanish turlariga kiradi."),
  ]),
  practice(REAK, 2, 7108, [
    mc(REAK, 2, "Reaksiyaning temperatura koeffitsienti γ = 2. Harorat 30 °C ga oshirilsa, reaksiya tezligi necha marta ortadi?", ['8', '6', '3', '9'],
      "Vant-Goff qoidasi bo'yicha $v_2/v_1$ = γ^(Δt/10). Bu yerda Δt/10 = 30/10 = 3. Tezlik $2^3$ = 8 marta ortadi."),
    mc(REAK, 2, "$\\mathrm{N_2 + 3H_2 \\rightleftarrows 2NH_3 + Q}$ muvozanatini ammiak hosil bo'lish tomoniga siljitish uchun nima qilish kerak?", ['Bosimni oshirish', 'Bosimni kamaytirish', 'Haroratni oshirish', "Sistemaga ammiak qo'shish"],
      "Chap tomonda 4 mol gaz, o'ng tomonda 2 mol gaz bor. Le Shatelye prinsipiga ko'ra bosim oshirilsa, muvozanat gaz mollari kam bo'lgan tomonga — o'ngga siljiydi. Reaksiya ekzotermik bo'lgani uchun haroratni oshirish, ammiak qo'shish esa muvozanatni chapga siljitadi."),
    sh(REAK, 2, "$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$ reaksiyasiga ko'ra 8 g vodorod to'liq yonganda necha gramm suv hosil bo'ladi? Javobni butun son ko'rinishida yozing.", '72',
      "$n(\\mathrm{H_2})$ = 8 / 2 = 4 mol. Tenglamaga ko'ra $n(\\mathrm{H_2O})$ = $n(\\mathrm{H_2})$ = 4 mol. $m(\\mathrm{H_2O})$ = 4 · 18 = 72 g."),
    mc(REAK, 2, "$\\mathrm{Cu + HNO_3(kons.) \\rightarrow Cu(NO_3)_2 + NO_2 + H_2O}$ reaksiya tenglamasi tenglanganda $\\mathrm{HNO_3}$ oldidagi koeffitsient nechaga teng bo'ladi?", ['4', '2', '6', '8'],
      "Mis 2 ta elektron beradi ($\\mathrm{Cu^0 \\rightarrow Cu^{+2}}$), azot 1 ta elektron oladi ($\\mathrm{N^{+5} \\rightarrow N^{+4}}$), shuning uchun $\\mathrm{NO_2}$ oldiga 2 qo'yiladi. Tuz tarkibiga yana 2 ta $\\mathrm{NO_3^-}$ kerak, jami 4 ta $\\mathrm{HNO_3}$. Tenglangan tenglama: $\\mathrm{Cu + 4HNO_3 \\rightarrow Cu(NO_3)_2 + 2NO_2 + 2H_2O}$."),
    mc(REAK, 2, "Quyidagi reaksiyalardan qaysi biri oksidlanish-qaytarilish reaksiyasi?", ['$\\mathrm{2Na + Cl_2 \\rightarrow 2NaCl}$', '$\\mathrm{NaOH + HCl \\rightarrow NaCl + H_2O}$', '$\\mathrm{BaCl_2 + Na_2SO_4 \\rightarrow BaSO_4 + 2NaCl}$', '$\\mathrm{CaO + H_2O \\rightarrow Ca(OH)_2}$'],
      "Oksidlanish-qaytarilish reaksiyasida elementlarning oksidlanish darajasi o'zgaradi. Birinchi reaksiyada natriy 0 dan +1 ga oksidlanadi, xlor 0 dan −1 ga qaytariladi. Qolgan reaksiyalarda hech bir elementning oksidlanish darajasi o'zgarmaydi."),
    mc(REAK, 2, "$\\mathrm{2SO_2(g) + O_2(g) \\rightleftarrows 2SO_3(g)}$ reaksiyasida $\\mathrm{SO_2}$ konsentratsiyasi 2 marta oshirilsa, to'g'ri reaksiya tezligi necha marta ortadi?", ['4', '2', '8', '6'],
      "Massalar ta'siri qonuni bo'yicha v = k · $[\\mathrm{SO_2}]^2$ · $[\\mathrm{O_2}]$. $\\mathrm{SO_2}$ konsentratsiyasi 2 marta oshganda tezlik $2^2$ = 4 marta ortadi. Kislorod konsentratsiyasi o'zgarmagan."),
    mc(REAK, 2, "$\\mathrm{C + O_2 \\rightarrow CO_2}$ + 394 kJ termokimyoviy tenglamaga ko'ra 6 g ko'mir (uglerod) yonganda qancha issiqlik ajraladi?", ['197 kJ', '394 kJ', '98,5 kJ', '788 kJ'],
      "n(C) = 6 / 12 = 0,5 mol. 1 mol uglerod yonganda 394 kJ ajraladi. Demak, 0,5 mol yonganda Q = 0,5 · 394 = 197 kJ issiqlik ajraladi."),
    mc(REAK, 2, "$\\mathrm{MnO_2 + 4HCl \\rightarrow MnCl_2 + Cl_2 + 2H_2O}$ reaksiyasida qaysi modda qaytaruvchi?", ['HCl', '$\\mathrm{MnO_2}$', '$\\mathrm{MnCl_2}$', '$\\mathrm{H_2O}$'],
      "Marganes +4 dan +2 ga qaytariladi, demak $\\mathrm{MnO_2}$ — oksidlovchi. Xlor −1 dan 0 ga oksidlanadi ($\\mathrm{Cl_2}$ hosil bo'ladi), shuning uchun HCl qaytaruvchi vazifasini bajaradi. $\\mathrm{MnCl_2}$ va $\\mathrm{H_2O}$ — reaksiya mahsulotlari."),
    sh(REAK, 2, "$\\mathrm{2KClO_3 \\rightarrow 2KCl + 3O_2}$ reaksiyasiga ko'ra 0,4 mol $\\mathrm{KClO_3}$ parchalanganda necha mol kislorod ajraladi? Javobni o'nli kasr ko'rinishida yozing.", ['0.6', '0,6'],
      "Tenglamaga ko'ra 2 mol $\\mathrm{KClO_3}$ dan 3 mol $\\mathrm{O_2}$ hosil bo'ladi. Proporsiya: $n(\\mathrm{O_2})$ = 0,4 · 3 / 2 = 0,6 mol."),
    mc(REAK, 2, "$\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$ reaksiyasida temirning oksidlanish darajasi qanday o'zgaradi?", ['0 dan +2 ga', '+2 dan 0 ga', '0 dan +3 ga', '+3 dan +2 ga'],
      "Erkin holdagi temirning oksidlanish darajasi 0 ga teng. $\\mathrm{FeSO_4}$ da sulfat ion −2 zaryadli, demak temir +2. Temir 2 ta elektron berib oksidlanadi, mis esa +2 dan 0 ga qaytariladi."),
  ]),
  practice(REAK, 3, 7109, [
    mc(REAK, 3, "$\\mathrm{KMnO_4 + HCl \\rightarrow KCl + MnCl_2 + Cl_2 + H_2O}$ reaksiya tenglamasi tenglangandan so'ng barcha koeffitsientlar yig'indisi nechaga teng?", ['35', '33', '31', '29'],
      "$\\mathrm{Mn^{+7}}$ 5 ta elektron oladi, $\\mathrm{2Cl^-}$ esa 2 ta elektron beradi; elektron balansi 2 : 5. Tenglangan tenglama: $\\mathrm{2KMnO_4 + 16HCl \\rightarrow 2KCl + 2MnCl_2 + 5Cl_2 + 8H_2O}$. Yig'indi: 2 + 16 + 2 + 2 + 5 + 8 = 35."),
    mc(REAK, 3, "Reaksiyaning temperatura koeffitsienti γ = 3. Reaksiya tezligi 81 marta ortishi uchun haroratni necha gradusga oshirish kerak?", ['40 °C', '30 °C', '27 °C', '50 °C'],
      "Vant-Goff qoidasi: 3^(Δt/10) = 81. 81 = $3^4$ bo'lgani uchun Δt/10 = 4. Demak, haroratni Δt = 40 °C ga oshirish kerak."),
    sh(REAK, 3, "$\\mathrm{Cu + HNO_3(suyult.) \\rightarrow Cu(NO_3)_2 + NO + H_2O}$ reaksiya tenglamasini tenglang. $\\mathrm{HNO_3}$ oldidagi koeffitsientni toping. Javobni butun son ko'rinishida yozing.", '8',
      "$\\mathrm{Cu^0 \\rightarrow Cu^{+2}}$ (2 e berdi), $\\mathrm{N^{+5} \\rightarrow N^{+2}}$ (3 e oldi); elektron balansi 3 : 2. Demak, 3Cu va 2NO; tuz tarkibida yana 6 ta $\\mathrm{NO_3^-}$ bor, jami 8 ta $\\mathrm{HNO_3}$. Tenglama: $\\mathrm{3Cu + 8HNO_3 \\rightarrow 3Cu(NO_3)_2 + 2NO + 4H_2O}$; koeffitsient 8."),
    mc(REAK, 3, "$\\mathrm{H_2(g) + I_2(g) \\rightleftarrows 2HI(g)}$ sistemasida muvozanat holatidagi konsentratsiyalar: $[\\mathrm{H_2}]$ = 0,2 mol/l, $[\\mathrm{I_2}]$ = 0,2 mol/l, [HI] = 0,8 mol/l. Muvozanat konstantasini hisoblang.", ['16', '20', '4', '8'],
      "Muvozanat konstantasi: K = $[\\mathrm{HI}]^2$ / ($[\\mathrm{H_2}]$ · $[\\mathrm{I_2}]$). Qiymatlarni qo'yamiz: K = $0{,}8^2$ / (0,2 · 0,2) = 0,64 / 0,04 = 16. HI ning koeffitsienti 2 bo'lgani uchun uning konsentratsiyasi kvadratga oshiriladi."),
    mc(REAK, 3, "$\\mathrm{2NO(g) + O_2(g) \\rightarrow 2NO_2(g)}$ reaksiyasi boradigan idishning hajmi 3 marta kamaytirildi. To'g'ri reaksiya tezligi necha marta ortadi?", ['27', '9', '3', '81'],
      "Hajm 3 marta kamayganda har bir gazning konsentratsiyasi 3 marta ortadi. Tezlik ifodasi: v = k · $[\\mathrm{NO}]^2$ · $[\\mathrm{O_2}]$. Demak, tezlik $3^2$ · 3 = 27 marta ortadi."),
    mc(REAK, 3, "$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$ + 572 kJ termokimyoviy tenglamaga ko'ra 1430 kJ issiqlik ajralishi uchun necha litr vodorod (n.sh.) yonishi kerak?", ['112 l', '56 l', '224 l', '89,6 l'],
      "2 mol $\\mathrm{H_2}$ yonganda 572 kJ ajraladi, ya'ni 1 mol $\\mathrm{H_2}$ ga 286 kJ to'g'ri keladi. $n(\\mathrm{H_2})$ = 1430 / 286 = 5 mol. $V(\\mathrm{H_2})$ = 5 · 22,4 = 112 l."),
    sh(REAK, 3, "Reaksiya 50 °C da 160 sekund davom etadi. Temperatura koeffitsienti γ = 2 bo'lsa, shu reaksiya 80 °C da necha sekund davom etadi? Javobni butun son ko'rinishida yozing.", '20',
      "Harorat 30 °C ga oshganda tezlik 2^(30/10) = $2^3$ = 8 marta ortadi. Reaksiya davomiyligi tezlikka teskari proporsional, demak 8 marta qisqaradi. t = 160 / 8 = 20 s."),
    mc(REAK, 3, "$\\mathrm{2NO_2(g) \\rightleftarrows N_2O_4(g) + Q}$ muvozanat sistemasida $\\mathrm{NO_2}$ qo'ng'ir rangli, $\\mathrm{N_2O_4}$ rangsiz. Sistema sovutilsa nima kuzatiladi?", ["Muvozanat o'ngga siljiydi, rang ochroq bo'ladi", "Muvozanat chapga siljiydi, rang to'qlashadi", "Muvozanat siljimaydi, rang o'zgarmaydi", "Muvozanat chapga siljiydi, rang ochroq bo'ladi"],
      "To'g'ri reaksiya ekzotermik (+Q). Le Shatelye prinsipiga ko'ra sovutilganda muvozanat issiqlik ajraladigan tomonga, ya'ni o'ngga siljiydi. Natijada qo'ng'ir $\\mathrm{NO_2}$ miqdori kamayadi va aralashmaning rangi ochroq bo'ladi."),
    mc(REAK, 3, "Qaysi reaksiyada vodorod peroksid faqat oksidlovchi vazifasini bajaradi?", ['$\\mathrm{H_2O_2 + 2KI + H_2SO_4 \\rightarrow I_2 + K_2SO_4 + 2H_2O}$', '$\\mathrm{2H_2O_2 \\rightarrow 2H_2O + O_2}$', '$\\mathrm{5H_2O_2 + 2KMnO_4 + 3H_2SO_4 \\rightarrow 5O_2 + 2MnSO_4 + K_2SO_4 + 8H_2O}$', '$\\mathrm{H_2O_2 + Ag_2O \\rightarrow 2Ag + H_2O + O_2}$'],
      "Birinchi reaksiyada kislorod −1 dan −2 ga qaytariladi, iodid ionlari esa oksidlanadi — $\\mathrm{H_2O_2}$ oksidlovchi. $\\mathrm{H_2O_2}$ ning parchalanishida u ham oksidlovchi, ham qaytaruvchi (disproporsiyalanish). $\\mathrm{KMnO_4}$ va $\\mathrm{Ag_2O}$ bilan reaksiyalarda kislorod −1 dan 0 ga oksidlanadi, ya'ni $\\mathrm{H_2O_2}$ qaytaruvchi."),
    mc(REAK, 3, "Quyidagi reaksiyalardan qaysi biri disproporsiyalanish (bir elementning o'zi ham oksidlanib, ham qaytariladigan) reaksiyasi?", ['$\\mathrm{Cl_2 + 2NaOH \\rightarrow NaCl + NaClO + H_2O}$', '$\\mathrm{2KClO_3 \\rightarrow 2KCl + 3O_2}$', '$\\mathrm{Zn + 2HCl \\rightarrow ZnCl_2 + H_2}$', '$\\mathrm{2Mg + O_2 \\rightarrow 2MgO}$'],
      "Birinchi reaksiyada xlor 0 oksidlanish darajasidan bir vaqtda −1 (NaCl) va +1 (NaClO) ga o'tadi. Bitta elementning o'zi ham oksidlovchi, ham qaytaruvchi — bu disproporsiyalanish. $\\mathrm{KClO_3}$ parchalanishi ichki molekulyar oksidlanish-qaytarilish (Cl va O turli elementlar), qolgan ikkitasi oddiy oksidlanish-qaytarilish reaksiyalari."),
  ]),

  // ───────────── Eritmalar ─────────────
  practice(ERIT, 1, 7110, [
    sh(ERIT, 1, "200 g eritmada 30 g tuz erigan. Tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.", '15',
      "Massa ulushi erigan modda massasining eritma massasiga nisbatiga teng: ω = 30 / 200 = 0,15. Foizda ifodalasak, 0,15 · 100% = 15%."),
    mc(ERIT, 1, "150 g 20% li tuz eritmasida necha gramm tuz bor?", ['30 g', '20 g', '7,5 g', '120 g'],
      "Erigan modda massasi: m(tuz) = m(eritma) · ω = 150 · 0,2 = 30 g. Qolgan 120 g — suv massasi. 7,5 g esa 150 ni 20 ga bo'lish xatosidan kelib chiqadi."),
    mc(ERIT, 1, "Quyidagi moddalardan qaysi biri kuchli elektrolit?", ['NaCl', '$\\mathrm{CH_3COOH}$', 'Saxaroza ($\\mathrm{C_{12}H_{22}O_{11}}$)', 'Etil spirt ($\\mathrm{C_2H_5OH}$)'],
      "Kuchli elektrolitlar suvli eritmada deyarli to'liq ionlarga dissotsiatsiyalanadi; ularga eruvchan tuzlar, kuchli kislotalar va ishqorlar kiradi. NaCl — eruvchan tuz, kuchli elektrolit. Sirka kislota kuchsiz elektrolit, saxaroza va etil spirt esa noelektrolitlar."),
    mc(ERIT, 1, "Molyar konsentratsiya qanday birlikda ifodalanadi?", ['mol/l', 'g/l', '%', 'g/mol'],
      "Molyar konsentratsiya 1 litr eritmada erigan moddaning mol miqdorini ko'rsatadi: C = n / V. Shuning uchun uning birligi mol/l. g/mol — molyar massa birligi, % esa massa ulushini ifodalaydi."),
    mc(ERIT, 1, "pH = 3 bo'lgan eritmaning muhiti qanday?", ['Kislotali', 'Neytral', 'Ishqoriy', 'Kuchli ishqoriy'],
      "Suvli eritmalarda pH = 7 neytral muhitga, pH < 7 kislotali muhitga, pH > 7 ishqoriy muhitga mos keladi. pH = 3 yettidan kichik, demak muhit kislotali."),
    mc(ERIT, 1, "Fenolftalein indikatori ishqoriy muhitda qanday rangga kiradi?", ['Malina (to\'q pushti)', 'Rangsiz bo\'lib qoladi', 'Ko\'k', 'Sariq'],
      "Fenolftalein kislotali va neytral muhitda rangsiz bo'ladi. Ishqoriy muhitda u malina (to'q pushti) rangga kiradi. Ko'k rang esa lakmusning ishqoriy muhitdagi rangidir."),
    sh(ERIT, 1, "0,5 l eritmada 0,2 mol NaOH erigan. Eritmaning molyar konsentratsiyasini toping (mol/l da). Javobni o'nli kasr ko'rinishida yozing.", ['0.4', '0,4'],
      "Molyar konsentratsiya: C = n / V. Qiymatlarni qo'yamiz: C = 0,2 / 0,5 = 0,4 mol/l."),
    mc(ERIT, 1, "Natriy sulfat ($\\mathrm{Na_2SO_4}$) suvda dissotsiatsiyalanganda qaysi ionlar hosil bo'ladi?", ['$\\mathrm{2Na^+}$ va $\\mathrm{SO_4^{2-}}$', '$\\mathrm{Na^+}$ va $\\mathrm{SO_4^-}$', '$\\mathrm{Na_2^{2+}}$ va $\\mathrm{SO_4^{2-}}$', '$\\mathrm{2Na^+}$, $\\mathrm{S^{6+}}$ va $\\mathrm{4O^{2-}}$'],
      "Tuzlar metall kationlari va kislota qoldig'i anionlariga dissotsiatsiyalanadi: $\\mathrm{Na_2SO_4 \\rightarrow 2Na^+ + SO_4^{2-}}$. Sulfat ion yaxlit holda qoladi va uning zaryadi −2. Ikki natriy ioni zaryadlari yig'indisi (+2) sulfat ion zaryadini neytrallaydi."),
    mc(ERIT, 1, "$\\mathrm{H^+ + OH^- \\rightarrow H_2O}$ qisqa ionli tenglamasi qaysi reaksiyaga mos keladi?", ['$\\mathrm{HNO_3 + KOH \\rightarrow KNO_3 + H_2O}$', '$\\mathrm{H_2SO_4 + Ba(OH)_2 \\rightarrow BaSO_4 + 2H_2O}$', '$\\mathrm{CH_3COOH + NaOH \\rightarrow CH_3COONa + H_2O}$', '$\\mathrm{2HCl + Cu(OH)_2 \\rightarrow CuCl_2 + 2H_2O}$'],
      "Bu qisqa tenglama kuchli kislota va ishqor reaksiyasida eruvchan tuz hosil bo'lganda yoziladi. $\\mathrm{HNO_3}$ va KOH to'liq dissotsiatsiyalanadi, $\\mathrm{KNO_3}$ eruvchan, shuning uchun faqat $\\mathrm{H^+}$ va $\\mathrm{OH^-}$ reaksiyaga kirishadi. $\\mathrm{BaSO_4}$ cho'kmaga tushadi, $\\mathrm{CH_3COOH}$ kuchsiz kislota, $\\mathrm{Cu(OH)_2}$ esa erimaydigan asos — ular ionli tenglamada molekula ko'rinishida yoziladi."),
    mc(ERIT, 1, "Gazlarning suvda eruvchanligi harorat oshganda qanday o'zgaradi?", ['Kamayadi', 'Ortadi', "O'zgarmaydi", 'Avval ortadi, keyin kamayadi'],
      "Gaz molekulalari qizdirilganda kinetik energiyasi ortadi va ular eritmadan oson chiqib ketadi. Shuning uchun gazlarning eruvchanligi harorat oshishi bilan kamayadi. Masalan, gazli suv iliqlanganda tez «gazsizlanadi»."),
  ]),
  practice(ERIT, 2, 7111, [
    mc(ERIT, 2, "200 g 10% li tuz eritmasiga 50 g suv qo'shildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping.", ['8%', '10%', '12,5%', '5%'],
      "Dastlabki eritmadagi tuz massasi: 200 · 0,1 = 20 g. Suv qo'shilgandan keyin eritma massasi 200 + 50 = 250 g bo'ladi, tuz massasi o'zgarmaydi. ω = 20 / 250 = 0,08, ya'ni 8%."),
    mc(ERIT, 2, "300 g 15% li va 200 g 40% li tuz eritmalari aralashtirildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping.", ['25%', '27,5%', '30%', '20%'],
      "Tuz massalari: 300 · 0,15 = 45 g va 200 · 0,4 = 80 g, jami 125 g. Eritma massasi 300 + 200 = 500 g. ω = 125 / 500 = 0,25, ya'ni 25% (27,5% — foizlarning oddiy o'rtachasi, bu xato)."),
    sh(ERIT, 2, "6 g NaOH suvda eritilib, 300 ml eritma tayyorlandi. Eritmaning molyar konsentratsiyasini toping (mol/l da). Javobni o'nli kasr ko'rinishida yozing.", ['0.5', '0,5'],
      "M(NaOH) = 23 + 16 + 1 = 40 g/mol, n(NaOH) = 6 / 40 = 0,15 mol. Hajmni litrga o'tkazamiz: 300 ml = 0,3 l. C = 0,15 / 0,3 = 0,5 mol/l."),
    mc(ERIT, 2, "50 g mis kuporosi ($\\mathrm{CuSO_4 \\cdot 5H_2O}$) tarkibida necha gramm suvsiz $\\mathrm{CuSO_4}$ bor?", ['32 g', '18 g', '40 g', '30 g'],
      "$M(\\mathrm{CuSO_4 \\cdot 5H_2O})$ = 160 + 5 · 18 = 250 g/mol, n = 50 / 250 = 0,2 mol. Har bir mol kristallogidratda 1 mol $\\mathrm{CuSO_4}$ bor. $m(\\mathrm{CuSO_4})$ = 0,2 · 160 = 32 g, qolgan 18 g — kristallizatsiya suvi."),
    mc(ERIT, 2, "Quyidagi tuzlardan qaysi birining suvli eritmasi gidroliz tufayli kislotali muhitga ega?", ['$\\mathrm{AlCl_3}$', '$\\mathrm{Na_2CO_3}$', 'NaCl', '$\\mathrm{K_2S}$'],
      "$\\mathrm{AlCl_3}$ kuchsiz asos ($\\mathrm{Al(OH)_3}$) va kuchli kislota (HCl) dan hosil bo'lgan, u kation bo'yicha gidrolizlanadi: $\\mathrm{Al^{3+} + H_2O \\rightleftarrows AlOH^{2+} + H^+}$. Eritmada $\\mathrm{H^+}$ ionlari to'planadi, muhit kislotali. $\\mathrm{Na_2CO_3}$ va $\\mathrm{K_2S}$ ishqoriy muhit beradi, NaCl gidrolizlanmaydi."),
    mc(ERIT, 2, "0,01 mol/l li HCl eritmasining pH qiymatini toping.", ['2', '1', '12', '0,01'],
      "HCl kuchli kislota, to'liq dissotsiatsiyalanadi: $[\\mathrm{H^+}]$ = 0,01 = $10^{-2}$ mol/l. pH = $-\\lg[\\mathrm{H^+}]$ = −lg $10^{-2}$ = 2."),
    mc(ERIT, 2, "Quyidagi ionlardan qaysi juftligi eritmada birgalikda bo'la olmaydi?", ['$\\mathrm{Ba^{2+}}$ va $\\mathrm{SO_4^{2-}}$', '$\\mathrm{Na^+}$ va $\\mathrm{NO_3^-}$', '$\\mathrm{K^+}$ va $\\mathrm{Cl^-}$', '$\\mathrm{NH_4^+}$ va $\\mathrm{NO_3^-}$'],
      "$\\mathrm{Ba^{2+}}$ va $\\mathrm{SO_4^{2-}}$ ionlari uchrashganda suvda erimaydigan $\\mathrm{BaSO_4}$ cho'kmasi hosil bo'ladi, ya'ni ular eritmada birga qola olmaydi. Qolgan juftliklar eruvchan tuzlar ($\\mathrm{NaNO_3}$, KCl, $\\mathrm{NH_4NO_3}$) hosil qiladi. Shuning uchun ular eritmada bemalol birga bo'ladi."),
    sh(ERIT, 2, "20 °C da 100 g suvda 36 g NaCl eriydi. Shu haroratdagi to'yingan eritmada NaCl ning massa ulushini toping (% da, butun songacha yaxlitlang).", '26',
      "To'yingan eritma massasi 100 + 36 = 136 g. ω = 36 / 136 ≈ 0,2647, ya'ni taxminan 26,5%. Butun songacha yaxlitlasak, 26% (36% — eruvchanlikni massa ulushi bilan adashtirish xatosi)."),
    mc(ERIT, 2, "Elektrolitning dissotsiatsiyalanish darajasi 0,2 ga teng. Eritmadagi shu moddaning har 500 ta molekulasidan nechtasi ionlarga ajralgan?", ['100', '400', '20', '250'],
      "Dissotsiatsiyalanish darajasi ionlarga ajralgan molekulalar sonining umumiy molekulalar soniga nisbati: α = n(ajralgan) / N. Demak, n = 0,2 · 500 = 100 ta molekula. Qolgan 400 tasi dissotsiatsiyalanmagan."),
    mc(ERIT, 2, "$\\mathrm{Na_2CO_3 + 2HCl \\rightarrow 2NaCl + H_2O + CO_2}$ reaksiyasining qisqa ionli tenglamasi qaysi?", ['$\\mathrm{CO_3^{2-} + 2H^+ \\rightarrow H_2O + CO_2}$', '$\\mathrm{Na^+ + Cl^- \\rightarrow NaCl}$', '$\\mathrm{2Na^+ + CO_3^{2-} \\rightarrow Na_2CO_3}$', '$\\mathrm{H^+ + OH^- \\rightarrow H_2O}$'],
      "To'liq ionli tenglama: $\\mathrm{2Na^+ + CO_3^{2-} + 2H^+ + 2Cl^- \\rightarrow 2Na^+ + 2Cl^- + H_2O + CO_2}$. $\\mathrm{Na^+}$ va $\\mathrm{Cl^-}$ ionlari o'zgarmaydi, ularni qisqartiramiz. Qisqa ionli tenglama: $\\mathrm{CO_3^{2-} + 2H^+ \\rightarrow H_2O + CO_2}$."),
  ]),
  practice(ERIT, 3, 7112, [
    mc(ERIT, 3, "98% li sulfat kislota eritmasining zichligi 1,84 g/ml. Shu eritmaning molyar konsentratsiyasini toping.", ['18,4 mol/l', '1,84 mol/l', '10 mol/l', '36,8 mol/l'],
      "1 l (1000 ml) eritmaning massasi 1000 · 1,84 = 1840 g. Undagi $\\mathrm{H_2SO_4}$ massasi 1840 · 0,98 = 1803,2 g, n = 1803,2 / 98 = 18,4 mol. Demak, C = 18,4 mol/l."),
    sh(ERIT, 3, "200 g 25% li tuz eritmasidan 10% li eritma tayyorlash uchun unga necha gramm suv qo'shish kerak? Javobni butun son ko'rinishida yozing.", '300',
      "Tuz massasi: 200 · 0,25 = 50 g, u suyultirishda o'zgarmaydi. 10% li eritma massasi 50 / 0,1 = 500 g bo'lishi kerak. Qo'shiladigan suv: 500 − 200 = 300 g."),
    mc(ERIT, 3, "2 l 0,1 mol/l li sulfat kislota eritmasini to'liq neytrallash uchun necha gramm NaOH kerak?", ['16 g', '8 g', '4 g', '32 g'],
      "$n(\\mathrm{H_2SO_4})$ = 0,1 · 2 = 0,2 mol. Reaksiya: $\\mathrm{H_2SO_4 + 2NaOH \\rightarrow Na_2SO_4 + 2H_2O}$, demak n(NaOH) = 2 · 0,2 = 0,4 mol. m(NaOH) = 0,4 · 40 = 16 g."),
    mc(ERIT, 3, "28,6 g kristall soda ($\\mathrm{Na_2CO_3 \\cdot 10H_2O}$) 71,4 g suvda eritildi. Eritmadagi $\\mathrm{Na_2CO_3}$ ning massa ulushini toping.", ['10,6%', '28,6%', '14,8%', '18%'],
      "$M(\\mathrm{Na_2CO_3 \\cdot 10H_2O})$ = 106 + 180 = 286 g/mol, n = 28,6 / 286 = 0,1 mol; $m(\\mathrm{Na_2CO_3})$ = 0,1 · 106 = 10,6 g. Eritma massasi 28,6 + 71,4 = 100 g. $\\omega(\\mathrm{Na_2CO_3})$ = 10,6 / 100 = 10,6% (kristallogidratning butun massasini olish 28,6% ga olib keladi)."),
    mc(ERIT, 3, "0,001 mol/l li NaOH eritmasining pH qiymatini toping.", ['11', '3', '10', '13'],
      "NaOH kuchli asos: $[\\mathrm{OH^-}]$ = $10^{-3}$ mol/l, pOH = 3. Suvli eritmada pH + pOH = 14. Demak, pH = 14 − 3 = 11 (3 — pOH qiymati, pH emas)."),
    sh(ERIT, 3, "400 g 15% li tuz eritmasidan 100 g suv bug'latildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.", '20',
      "Tuz massasi: 400 · 0,15 = 60 g; bug'latishda u o'zgarmaydi. Yangi eritma massasi 400 − 100 = 300 g. ω = 60 / 300 = 0,2, ya'ni 20%."),
    mc(ERIT, 3, "Teng hajmdagi 0,3 mol/l li HCl va 0,1 mol/l li NaOH eritmalari aralashtirildi. Hosil bo'lgan eritmaning pH qiymatini toping (hajmlar qo'shiluvchan deb hisoblang).", ['1', '2', '7', '13'],
      "Har bir eritma hajmini V deb olamiz: n(HCl) = 0,3V, n(NaOH) = 0,1V. Neytrallanishdan keyin 0,2V mol HCl ortib qoladi, umumiy hajm 2V. $[\\mathrm{H^+}]$ = 0,2V / 2V = 0,1 mol/l, pH = −lg 0,1 = 1."),
    mc(ERIT, 3, "Quyidagi tuzlardan qaysi biri ham kation, ham anion bo'yicha gidrolizlanadi?", ['$\\mathrm{CH_3COONH_4}$', '$\\mathrm{NH_4Cl}$', '$\\mathrm{Na_2CO_3}$', '$\\mathrm{K_2SO_4}$'],
      "Ammoniy atsetat kuchsiz asos ($\\mathrm{NH_3 \\cdot H_2O}$) va kuchsiz kislota ($\\mathrm{CH_3COOH}$) dan hosil bo'lgan, shuning uchun ham $\\mathrm{NH_4^+}$, ham $\\mathrm{CH_3COO^-}$ ionlari gidrolizlanadi. $\\mathrm{NH_4Cl}$ faqat kation bo'yicha, $\\mathrm{Na_2CO_3}$ faqat anion bo'yicha gidrolizlanadi. $\\mathrm{K_2SO_4}$ kuchli asos va kuchli kislota tuzi, u gidrolizlanmaydi."),
    mc(ERIT, 3, "30% li va 10% li tuz eritmalaridan 600 g 15% li eritma tayyorlash kerak. Buning uchun 30% li eritmadan necha gramm olish kerak?", ['150 g', '450 g', '200 g', '300 g'],
      "30% li eritma massasini x deb olamiz: 0,3x + 0,1(600 − x) = 600 · 0,15 = 90. Bundan 0,2x + 60 = 90, x = 150 g. 10% li eritmadan esa 450 g olinadi."),
    mc(ERIT, 3, "22,4 l ammiak (n.sh.) 83 g suvda eritildi. Eritmadagi ammiakning massa ulushini toping.", ['17%', '20,5%', '22,4%', '8,5%'],
      "$n(\\mathrm{NH_3})$ = 22,4 / 22,4 = 1 mol, $m(\\mathrm{NH_3})$ = 1 · 17 = 17 g. Eritma massasi 17 + 83 = 100 g. $\\omega(\\mathrm{NH_3})$ = 17 / 100 = 17% (17 ni faqat suv massasiga bo'lish 20,5% degan xato javob beradi)."),
  ]),

  // ───────────── Anorganik birikmalar sinflari ─────────────
  practice(SINF, 1, 7113, [
    mc(SINF, 1, "Quyidagi oksidlardan qaysi biri asosli oksid?", ['CaO', '$\\mathrm{CO_2}$', '$\\mathrm{SO_3}$', '$\\mathrm{P_2O_5}$'],
      "Asosli oksidlarni tipik metallar hosil qiladi va ularga asoslar mos keladi. CaO ga $\\mathrm{Ca(OH)_2}$ asosi mos keladi. $\\mathrm{CO_2}$, $\\mathrm{SO_3}$ va $\\mathrm{P_2O_5}$ — nometall oksidlari, ular kislotali oksidlardir."),
    mc(SINF, 1, "Quyidagi oksidlardan qaysi biri kislotali oksid?", ['$\\mathrm{SO_3}$', '$\\mathrm{Na_2O}$', 'MgO', 'ZnO'],
      "$\\mathrm{SO_3}$ suv bilan reaksiyaga kirishib sulfat kislota hosil qiladi: $\\mathrm{SO_3 + H_2O \\rightarrow H_2SO_4}$. Shuning uchun u kislotali oksid. $\\mathrm{Na_2O}$ va MgO asosli, ZnO esa amfoter oksid."),
    mc(SINF, 1, "Quyidagi gidroksidlardan qaysi biri amfoter?", ['$\\mathrm{Al(OH)_3}$', 'NaOH', '$\\mathrm{Ca(OH)_2}$', 'KOH'],
      "Amfoter gidroksidlar ham kislotalar, ham ishqorlar bilan reaksiyaga kirishadi. $\\mathrm{Al(OH)_3}$ HCl bilan $\\mathrm{AlCl_3}$, NaOH bilan esa natriy aluminat ($\\mathrm{Na[Al(OH)_4]}$) hosil qiladi. NaOH, $\\mathrm{Ca(OH)_2}$ va KOH — asosli xossali ishqorlar."),
    mc(SINF, 1, "Quyidagi tuzlardan qaysi biri nordon tuz?", ['$\\mathrm{NaHCO_3}$', '$\\mathrm{Na_2CO_3}$', 'NaCl', 'CuOHCl'],
      "Nordon tuzlar tarkibida kislota qoldig'i bilan birga almashinmagan vodorod atomlari bo'ladi. $\\mathrm{NaHCO_3}$ (natriy gidrokarbonat) tarkibida shunday vodorod bor. $\\mathrm{Na_2CO_3}$ va NaCl — o'rta tuzlar, CuOHCl esa asosli tuz."),
    sh(SINF, 1, "Ortofosfat kislota ($\\mathrm{H_3PO_4}$) necha negizli kislota? Javobni butun son ko'rinishida yozing.", '3',
      "Kislotaning negizliligi uning molekulasidagi metallga almashina oladigan vodorod atomlari soniga teng. $\\mathrm{H_3PO_4}$ da 3 ta shunday vodorod bor. Shuning uchun u uch negizli kislota va uch qator tuz ($\\mathrm{NaH_2PO_4}$, $\\mathrm{Na_2HPO_4}$, $\\mathrm{Na_3PO_4}$) hosil qiladi."),
    mc(SINF, 1, "Quyidagi asoslardan qaysi biri ishqor (suvda eriydigan asos)?", ['KOH', '$\\mathrm{Fe(OH)_2}$', '$\\mathrm{Cu(OH)_2}$', '$\\mathrm{Al(OH)_3}$'],
      "Ishqorlar — suvda yaxshi eriydigan asoslar; ularga ishqoriy metallar gidroksidlari va $\\mathrm{Ca(OH)_2}$, $\\mathrm{Ba(OH)_2}$ kiradi. KOH suvda yaxshi eriydi. $\\mathrm{Fe(OH)_2}$, $\\mathrm{Cu(OH)_2}$ va $\\mathrm{Al(OH)_3}$ suvda erimaydi."),
    mc(SINF, 1, "Quyidagi kislotalardan qaysi biri kislorodsiz kislota?", ['HCl', '$\\mathrm{H_2SO_4}$', '$\\mathrm{HNO_3}$', '$\\mathrm{H_3PO_4}$'],
      "Kislorodsiz kislotalar tarkibida kislorod bo'lmaydi, ular vodorod va nometalldan iborat (HCl, HBr, $\\mathrm{H_2S}$). HCl — xlorid kislota, kislorodsiz. Qolgan kislotalar tarkibida kislorod bor."),
    mc(SINF, 1, "$\\mathrm{Na_2SO_4}$ tuzining to'g'ri nomini belgilang.", ['Natriy sulfat', 'Natriy sulfit', 'Natriy sulfid', 'Natriy gidrosulfat'],
      "$\\mathrm{SO_4^{2-}}$ — sulfat kislota qoldig'i, uning tuzlari sulfatlar deyiladi. $\\mathrm{SO_3^{2-}}$ — sulfit, $\\mathrm{S^{2-}}$ — sulfid, $\\mathrm{HSO_4^-}$ — gidrosulfat ionlari. Demak, $\\mathrm{Na_2SO_4}$ — natriy sulfat."),
    sh(SINF, 1, "Kalsiy gidroksid $\\mathrm{Ca(OH)_2}$ ning molyar massasini toping (g/mol da). Javobni butun son ko'rinishida yozing.", '74',
      "Nisbiy atom massalari: Ca — 40, O — 16, H — 1. $M(\\mathrm{Ca(OH)_2})$ = 40 + 2 · (16 + 1) = 40 + 34 = 74 g/mol."),
    mc(SINF, 1, "Quyidagi oksidlardan qaysi biri tuz hosil qilmaydigan (befarq) oksid?", ['CO', '$\\mathrm{CO_2}$', '$\\mathrm{SiO_2}$', '$\\mathrm{SO_2}$'],
      "Tuz hosil qilmaydigan oksidlar na kislotalar, na ishqorlar bilan tuz hosil qiladi; ularga CO, NO, $\\mathrm{N_2O}$ kiradi. $\\mathrm{CO_2}$, $\\mathrm{SiO_2}$ va $\\mathrm{SO_2}$ esa kislotali oksidlar bo'lib, ishqorlar bilan tuz hosil qiladi."),
  ]),
  practice(SINF, 2, 7114, [
    mc(SINF, 2, "Kalsiy oksid quyidagi moddalardan qaysi biri bilan reaksiyaga kirishadi?", ['$\\mathrm{CO_2}$', 'NaOH', 'MgO', '$\\mathrm{K_2O}$'],
      "CaO — asosli oksid, u kislotali oksidlar va kislotalar bilan reaksiyaga kirishadi. $\\mathrm{CO_2}$ kislotali oksid: $\\mathrm{CaO + CO_2 \\rightarrow CaCO_3}$. NaOH, MgO va $\\mathrm{K_2O}$ ham asosli xossaga ega, ular CaO bilan reaksiyaga kirishmaydi."),
    mc(SINF, 2, "Quyidagi gidroksidlardan qaysi biri ham xlorid kislota, ham natriy gidroksid eritmasi bilan reaksiyaga kirishadi?", ['$\\mathrm{Zn(OH)_2}$', '$\\mathrm{Mg(OH)_2}$', '$\\mathrm{Ca(OH)_2}$', 'NaOH'],
      "$\\mathrm{Zn(OH)_2}$ amfoter gidroksid: $\\mathrm{Zn(OH)_2 + 2HCl \\rightarrow ZnCl_2 + 2H_2O}$ va $\\mathrm{Zn(OH)_2 + 2NaOH \\rightarrow Na_2[Zn(OH)_4]}$. $\\mathrm{Mg(OH)_2}$, $\\mathrm{Ca(OH)_2}$ va NaOH asosli xossaga ega. Ular kislotalar bilan reaksiyaga kirishadi, lekin ishqor bilan kirishmaydi."),
    sh(SINF, 2, "0,2 mol sulfat kislotani to'liq neytrallash uchun necha mol KOH kerak? Javobni o'nli kasr ko'rinishida yozing.", ['0.4', '0,4'],
      "Reaksiya tenglamasi: $\\mathrm{H_2SO_4 + 2KOH \\rightarrow K_2SO_4 + 2H_2O}$. Sulfat kislota ikki negizli, shuning uchun 1 mol kislotaga 2 mol KOH kerak. n(KOH) = 2 · 0,2 = 0,4 mol."),
    mc(SINF, 2, "$\\mathrm{P \\rightarrow X \\rightarrow H_3PO_4 \\rightarrow Ca_3(PO_4)_2}$ o'zgarishlar zanjirida X modda qaysi?", ['$\\mathrm{P_2O_5}$', '$\\mathrm{P_2O_3}$', '$\\mathrm{Ca_3P_2}$', '$\\mathrm{PCl_3}$'],
      "Fosfor ortiqcha kislorodda yonib $\\mathrm{P_2O_5}$ hosil qiladi: $\\mathrm{4P + 5O_2 \\rightarrow 2P_2O_5}$. $\\mathrm{P_2O_5}$ suv bilan $\\mathrm{H_3PO_4}$ beradi: $\\mathrm{P_2O_5 + 3H_2O \\rightarrow 2H_3PO_4}$. $\\mathrm{P_2O_3}$ va $\\mathrm{PCl_3}$ suv bilan fosfit kislota $\\mathrm{H_3PO_3}$ ni, $\\mathrm{Ca_3P_2}$ esa fosfin $\\mathrm{PH_3}$ ni hosil qiladi."),
    mc(SINF, 2, "Quyidagi tuzlardan qaysi biri asosli tuz?", ['Mg(OH)Cl', '$\\mathrm{MgCl_2}$', '$\\mathrm{Mg(HCO_3)_2}$', '$\\mathrm{KAl(SO_4)_2}$'],
      "Asosli tuzlar tarkibida metall va kislota qoldig'idan tashqari gidroksid guruhlari (OH) bo'ladi. Mg(OH)Cl — magniy gidroksoxlorid, asosli tuz. $\\mathrm{MgCl_2}$ — o'rta tuz, $\\mathrm{Mg(HCO_3)_2}$ — nordon tuz, $\\mathrm{KAl(SO_4)_2}$ — qo'sh tuz."),
    mc(SINF, 2, "Quyidagi oksidlardan qaysi biri suv bilan reaksiyaga kirishmaydi?", ['$\\mathrm{SiO_2}$', '$\\mathrm{SO_3}$', '$\\mathrm{Na_2O}$', 'CaO'],
      "Kremniy (IV) oksid kislotali oksid bo'lsa ham suvda erimaydi va u bilan reaksiyaga kirishmaydi; silikat kislota bilvosita olinadi. $\\mathrm{SO_3}$ suv bilan $\\mathrm{H_2SO_4}$, $\\mathrm{Na_2O}$ — NaOH, CaO — $\\mathrm{Ca(OH)_2}$ hosil qiladi."),
    mc(SINF, 2, "Natriy gidroksid eritmasidan ortiqcha miqdorda $\\mathrm{CO_2}$ o'tkazilganda qaysi tuz hosil bo'ladi?", ['$\\mathrm{NaHCO_3}$', '$\\mathrm{Na_2CO_3}$', '$\\mathrm{Na_2O_2}$', '$\\mathrm{Na_2C_2O_4}$'],
      "Avval o'rta tuz hosil bo'ladi: $\\mathrm{2NaOH + CO_2 \\rightarrow Na_2CO_3 + H_2O}$. $\\mathrm{CO_2}$ ortiqcha bo'lsa, u karbonatni gidrokarbonatga aylantiradi: $\\mathrm{Na_2CO_3 + CO_2 + H_2O \\rightarrow 2NaHCO_3}$. Umumiy natija: $\\mathrm{NaOH + CO_2 \\rightarrow NaHCO_3}$."),
    sh(SINF, 2, "Mis (II) sulfat ($\\mathrm{CuSO_4}$) tarkibidagi oltingugurtning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.", '20',
      "$M(\\mathrm{CuSO_4})$ = 64 + 32 + 4 · 16 = 160 g/mol. Oltingugurtning massa ulushi: ω(S) = 32 / 160 = 0,2. Foizda: 20%."),
    mc(SINF, 2, "Quyidagi metallardan qaysi biri suyultirilgan xlorid kislota bilan reaksiyaga kirishmaydi?", ['Cu', 'Zn', 'Mg', 'Fe'],
      "Metallarning elektrokimyoviy kuchlanishlar qatorida vodoroddan chapda turgan metallar kislotalardan vodorodni siqib chiqaradi. Zn, Mg va Fe vodoroddan chapda turadi. Mis vodoroddan o'ngda joylashgan, shuning uchun u HCl bilan reaksiyaga kirishmaydi."),
    mc(SINF, 2, "Temir (III) gidroksid qizdirilganda qaysi moddalar hosil bo'ladi?", ['$\\mathrm{Fe_2O_3}$ va $\\mathrm{H_2O}$', 'FeO va $\\mathrm{H_2O}$', 'Fe va $\\mathrm{H_2O}$', '$\\mathrm{Fe_3O_4}$ va $\\mathrm{H_2}$'],
      "Erimaydigan asoslar qizdirilganda tegishli oksid va suvga parchalanadi. Temirning oksidlanish darajasi (+3) saqlanib qoladi: $\\mathrm{2Fe(OH)_3 \\rightarrow Fe_2O_3 + 3H_2O}$. FeO temir (II) oksid bo'lgani uchun mos kelmaydi."),
  ]),
  practice(SINF, 3, 7115, [
    mc(SINF, 3, "0,1 mol $\\mathrm{H_3PO_4}$ saqlagan eritmaga 0,2 mol NaOH qo'shildi. Qaysi tuz hosil bo'ladi?", ['$\\mathrm{Na_2HPO_4}$', '$\\mathrm{NaH_2PO_4}$', '$\\mathrm{Na_3PO_4}$', '$\\mathrm{NaH_2PO_4}$ va $\\mathrm{Na_2HPO_4}$ aralashmasi'],
      "Moddalar mol nisbati $n(\\mathrm{H_3PO_4})$ : n(NaOH) = 0,1 : 0,2 = 1 : 2. Bu nisbatda kislotaning ikkita vodorodi almashinadi: $\\mathrm{H_3PO_4 + 2NaOH \\rightarrow Na_2HPO_4 + 2H_2O}$. 1 : 1 nisbatda $\\mathrm{NaH_2PO_4}$, 1 : 3 nisbatda $\\mathrm{Na_3PO_4}$ hosil bo'lar edi."),
    sh(SINF, 3, "4,48 l $\\mathrm{CO_2}$ (n.sh.) 0,3 mol NaOH saqlagan eritmadan o'tkazildi. Hosil bo'lgan natriy gidrokarbonat ($\\mathrm{NaHCO_3}$) massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.", ['8.4', '8,4'],
      "$n(\\mathrm{CO_2})$ = 4,48 / 22,4 = 0,2 mol; n(NaOH) : $n(\\mathrm{CO_2})$ = 1,5, ya'ni ikkala tuz hosil bo'ladi. $\\mathrm{Na_2CO_3}$ ni x mol, $\\mathrm{NaHCO_3}$ ni y mol deb olamiz: x + y = 0,2 (uglerod bo'yicha) va 2x + y = 0,3 (natriy bo'yicha). Bundan x = 0,1, y = 0,1 mol. $m(\\mathrm{NaHCO_3})$ = 0,1 · 84 = 8,4 g."),
    mc(SINF, 3, "Aluminiy oksid qattiq natriy gidroksid bilan birga suyuqlantirilganda qaysi tuz hosil bo'ladi?", ['$\\mathrm{NaAlO_2}$', '$\\mathrm{Na[Al(OH)_4]}$', '$\\mathrm{Al(OH)_3}$', '$\\mathrm{AlCl_3}$'],
      "Suyuqlantirishda (suvsiz sharoitda) metaaluminat hosil bo'ladi: $\\mathrm{Al_2O_3 + 2NaOH \\rightarrow 2NaAlO_2 + H_2O}$. $\\mathrm{Na[Al(OH)_4]}$ (tetragidroksoaluminat) esa reaksiya ishqor eritmasida borganda hosil bo'ladi. $\\mathrm{Al(OH)_3}$ — tuz emas, gidroksid."),
    mc(SINF, 3, "Elementning yuqori oksidi $\\mathrm{EO_3}$ tarkibli, unga $\\mathrm{H_2EO_4}$ kislota mos keladi. Oksidda kislorodning massa ulushi 60% bo'lsa, E qaysi element?", ['S', 'Se', 'Cr', 'Mo'],
      "$\\mathrm{EO_3}$ dagi kislorod massasi 48. 48 / (A + 48) = 0,6 dan A + 48 = 80, A = 32. Nisbiy atom massasi 32 bo'lgan element — oltingugurt ($\\mathrm{SO_3}$, $\\mathrm{H_2SO_4}$). $\\mathrm{CrO_3}$ da kislorod ulushi 48% bo'lgani uchun xrom mos kelmaydi."),
    mc(SINF, 3, "Qaysi qatordagi barcha moddalar natriy gidroksid eritmasi bilan reaksiyaga kirishadi?", ['$\\mathrm{CO_2}$, $\\mathrm{Al(OH)_3}$, HCl', 'CaO, $\\mathrm{SO_2}$, $\\mathrm{HNO_3}$', 'MgO, ZnO, $\\mathrm{H_2SO_4}$', 'CuO, $\\mathrm{P_2O_5}$, HCl'],
      "Ishqor kislotali oksidlar, amfoter birikmalar va kislotalar bilan reaksiyaga kirishadi. $\\mathrm{CO_2}$ — kislotali oksid, $\\mathrm{Al(OH)_3}$ — amfoter gidroksid, HCl — kislota; uchalasi ham NaOH bilan reaksiyaga kirishadi. Boshqa qatorlarda asosli oksidlar (CaO, MgO, CuO) bor, ular ishqor bilan reaksiyaga kirishmaydi."),
    sh(SINF, 3, "20 g NaOH saqlagan eritmaga 24,5 g $\\mathrm{H_2SO_4}$ qo'shildi. Hosil bo'lgan tuzning massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.", ['35.5', '35,5'],
      "n(NaOH) = 20 / 40 = 0,5 mol, $n(\\mathrm{H_2SO_4})$ = 24,5 / 98 = 0,25 mol; nisbat 2 : 1, demak o'rta tuz hosil bo'ladi. $\\mathrm{2NaOH + H_2SO_4 \\rightarrow Na_2SO_4 + 2H_2O}$, $n(\\mathrm{Na_2SO_4})$ = 0,25 mol. $m(\\mathrm{Na_2SO_4})$ = 0,25 · 142 = 35,5 g."),
    mc(SINF, 3, "Quyidagi tuzlardan qaysi biri ham xlorid kislota, ham natriy gidroksid eritmasi bilan reaksiyaga kirishadi?", ['$\\mathrm{NaHCO_3}$', '$\\mathrm{Na_2CO_3}$', 'NaCl', '$\\mathrm{Na_2SO_4}$'],
      "Nordon tuz $\\mathrm{NaHCO_3}$ kislota bilan $\\mathrm{CO_2}$ ajratadi: $\\mathrm{NaHCO_3 + HCl \\rightarrow NaCl + H_2O + CO_2}$. Ishqor bilan esa o'rta tuzga aylanadi: $\\mathrm{NaHCO_3 + NaOH \\rightarrow Na_2CO_3 + H_2O}$. $\\mathrm{Na_2CO_3}$ faqat kislota bilan reaksiyaga kirishadi, NaCl va $\\mathrm{Na_2SO_4}$ esa bu ikkala modda bilan reaksiyaga kirishmaydi."),
    mc(SINF, 3, "32 g temir (III) oksidni to'liq eritish uchun necha mol HCl kerak?", ['1,2 mol', '0,6 mol', '0,4 mol', '1,8 mol'],
      "$M(\\mathrm{Fe_2O_3})$ = 2 · 56 + 3 · 16 = 160 g/mol, n = 32 / 160 = 0,2 mol. Reaksiya: $\\mathrm{Fe_2O_3 + 6HCl \\rightarrow 2FeCl_3 + 3H_2O}$. n(HCl) = 6 · 0,2 = 1,2 mol."),
    mc(SINF, 3, "Achchiqtosh — $\\mathrm{KAl(SO_4)_2 \\cdot 12H_2O}$ tarkibidagi tuz qaysi tuzlar turiga kiradi?", ["Qo'sh tuz", 'Nordon tuz', 'Asosli tuz', 'Aralash tuz'],
      "Qo'sh tuzlar tarkibida ikki xil metall kationi va bitta turdagi kislota qoldig'i bo'ladi. $\\mathrm{KAl(SO_4)_2}$ da $\\mathrm{K^+}$ va $\\mathrm{Al^{3+}}$ kationlari hamda sulfat anionlari bor. Aralash tuzlarda esa bitta kation va ikki xil anion bo'ladi (masalan $\\mathrm{CaOCl_2}$)."),
    mc(SINF, 3, "X tuzining eritmasiga NaOH qo'shilganda ko'k cho'kma Y hosil bo'ldi. Y qizdirilganda qora rangli Z modda hosil bo'ldi. Z qaysi modda?", ['CuO', '$\\mathrm{Cu_2O}$', 'Cu', '$\\mathrm{Cu(OH)_2}$'],
      "Ko'k cho'kma — mis (II) gidroksid: $\\mathrm{CuSO_4 + 2NaOH \\rightarrow Cu(OH)_2\\downarrow + Na_2SO_4}$ (X — mis (II) tuzi). $\\mathrm{Cu(OH)_2}$ qizdirilganda qora mis (II) oksid hosil bo'ladi: $\\mathrm{Cu(OH)_2 \\rightarrow CuO + H_2O}$. $\\mathrm{Cu_2O}$ qizil rangda, Cu esa oddiy modda."),
  ]),
];

export default tests;
