/**
 * Milliy sertifikat — Biologiya: mavzu mashqlari, 1-qism (Hujayra, Botanika, Zoologiya, Odam anatomiyasi va
 * fiziologiyasi; har mavzuda oson / o'rta / qiyin) (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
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

// Shablondagi, lekin bu faylda ishlatilmaydigan yordamchilar.
void mcFixed;
void match;
void ab;

const H = 'Hujayra';
const B = 'Botanika';
const Z = 'Zoologiya';
const O = 'Odam anatomiyasi va fiziologiyasi';

const LEVEL = { 1: 'oson', 2: "o'rta", 3: 'qiyin' } as const;
const MINUTES = { 1: 15, 2: 20, 3: 25 } as const;

const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'biologiya',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LEVEL[d]})`,
  minutes: MINUTES[d],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

const tests: SeedTest[] = [
  // ───────────────────────────── Hujayra ─────────────────────────────
  practice(H, 1, 7101, [
    mc(H, 1, "Hujayraning «energiya stansiyasi» deb ataladigan organoidi qaysi?",
      ['Mitoxondriya', 'Ribosoma', 'Golji apparati', 'Lizosoma'],
      "Mitoxondriyalarda organik moddalar kislorod ishtirokida oksidlanadi va ajralgan energiya ATF molekulalarida to'planadi. Shu sababli mitoxondriya hujayraning energiya stansiyasi deyiladi. Ribosoma oqsil sintezlaydi, Golji apparati moddalarni to'playdi va qadoqlaydi, lizosoma hazm qilish vazifasini bajaradi."),
    mc(H, 1, "Hujayrada oqsil sintezi qaysi organoidda amalga oshadi?",
      ['Ribosoma', 'Lizosoma', 'Vakuola', 'Hujayra markazi'],
      "Oqsil biosintezining translyatsiya bosqichi ribosomalarda boradi: i-RNK dagi kodonlar asosida aminokislotalar polipeptid zanjirga biriktiriladi. Lizosoma moddalarni parchalaydi, vakuola hujayra shirasini saqlaydi, hujayra markazi bo'linish urchug'ini hosil qilishda qatnashadi. Demak, to'g'ri javob — ribosoma."),
    mc(H, 1, "O'simlik hujayrasida fotosintez qaysi organoidda boradi?",
      ['Xloroplast', 'Leykoplast', 'Xromoplast', 'Mitoxondriya'],
      "Fotosintez yashil plastidalar — xloroplastlarda boradi, chunki ularda xlorofill pigmenti joylashgan. Leykoplastlar rangsiz bo'lib, kraxmal zaxiralaydi, xromoplastlar esa sariq-qizil pigmentlarga ega. Mitoxondriyada fotosintez emas, nafas olish (oksidlanish) jarayoni boradi."),
    mc(H, 1, "1838–1839-yillarda hujayra nazariyasini yaratgan olimlar kimlar?",
      ['M. Shleyden va T. Shvann', 'R. Guk va A. Levenguk', 'R. Virxov va K. Ber', 'G. Mendel va T. Morgan'],
      "Botanik M. Shleyden va zoolog T. Shvann o'simlik va hayvonlar hujayradan tuzilganligini umumlashtirib, hujayra nazariyasini yaratgan. R. Guk 1665-yilda hujayrani birinchi bo'lib ko'rgan va nomlagan, R. Virxov esa «har bir hujayra hujayradan» degan qoidani qo'shgan. G. Mendel va T. Morgan genetika asoschilaridir."),
    mc(H, 1, "Quyidagilardan qaysi biri prokariot organizmlar?",
      ["Bakteriyalar va sianobakteriyalar (ko'k-yashil suvo'tlar)", "Zamburug'lar va lishayniklar", "Yashil suvo'tlar va yo'sinlar", 'Amyoba va infuzoriyalar'],
      "Prokariotlarning hujayrasida shakllangan yadro bo'lmaydi, irsiy moddasi sitoplazmada joylashgan halqasimon DNK dan iborat. Bunday tuzilish bakteriyalar va sianobakteriyalarga (ko'k-yashil suvo'tlarga) xos. Zamburug'lar, suvo'tlar, yo'sinlar, amyoba va infuzoriyalar yadroli, ya'ni eukariot organizmlardir."),
    mc(H, 1, "Oqsillarning monomerlari nima?",
      ['Aminokislotalar', 'Nukleotidlar', 'Glyukoza molekulalari', "Glitserin va yog' kislotalar"],
      "Oqsillar — biopolimerlar bo'lib, ularning monomerlari aminokislotalardir; aminokislotalar o'zaro peptid bog'lari bilan birikadi. Nukleotidlar nuklein kislotalarning, glyukoza kraxmal va sellyulozaning monomeri hisoblanadi. Glitserin va yog' kislotalar lipidlarni hosil qiladi."),
    mc(H, 1, "DNK tarkibida uchramaydigan azotli asos qaysi?",
      ['Urasil', 'Timin', 'Adenin', 'Sitozin'],
      "DNK tarkibiga adenin, guanin, sitozin va timin kiradi. RNK da timin o'rniga urasil bo'ladi. Demak, DNK da uchramaydigan azotli asos — urasil."),
    sh(H, 1, "Odamning somatik (tana) hujayralarida nechta xromosoma bo'ladi? Javobni butun son ko'rinishida yozing.",
      '46',
      "Odamning somatik hujayralari diploid (2n) xromosoma to'plamiga ega: 23 juft, ya'ni 46 ta xromosoma. Jinsiy hujayralarda esa gaploid to'plam — 23 ta xromosoma bo'ladi. Javob: 46."),
    mc(H, 1, "Mitozning qaysi fazasida xromosomalar hujayraning ekvatori bo'ylab bir tekislikda joylashadi?",
      ['Metafaza', 'Profaza', 'Anafaza', 'Telofaza'],
      "Metafazada maksimal spirallashgan xromosomalar bo'linish urchug'i iplariga birikib, hujayra ekvatorida metafaza plastinkasini hosil qiladi. Profazada xromosomalar spirallashadi, anafazada xromatidlar qutblarga tarqaladi, telofazada esa yangi yadrolar shakllanadi."),
    sh(H, 1, "1892-yilda tamaki mozaikasi kasalligini o'rganib, viruslarni birinchi bo'lib kashf etgan rus olimining familiyasini yozing.",
      ['Ivanovskiy', 'Ivanovski', 'Ivanovsky', 'D. I. Ivanovskiy', 'D.I. Ivanovskiy', 'D.I.Ivanovskiy', 'Dmitriy Ivanovskiy'],
      "Rus olimi D. I. Ivanovskiy 1892-yilda tamaki mozaikasi qo'zg'atuvchisi bakteriya filtrlaridan o'tib ketishini aniqlagan. Shu tariqa u bakteriyalardan ancha mayda bo'lgan yangi qo'zg'atuvchilar — viruslarni kashf etgan. Javob: Ivanovskiy."),
  ]),

  practice(H, 2, 7102, [
    mc(H, 2, "DNK molekulasidagi nukleotidlarning 20% i adeninli. Sitozinli nukleotidlar necha foizni tashkil etadi?",
      ['30%', '20%', '40%', '60%'],
      "Komplementarlik qoidasiga ko'ra A = T, demak timin ham 20%, A + T = 40%. Qolgan 60% G + C ga to'g'ri keladi va G = C bo'lgani uchun sitozin 60% : 2 = 30%. Javob: 30%."),
    mc(H, 2, "Glikoliz jarayonida 1 molekula glyukoza parchalanganda sof hisobda nechta ATF molekulasi hosil bo'ladi?",
      ['2', '4', '36', '38'],
      "Glikolizda glyukoza 2 molekula pirouzum kislotaga (PUK) parchalanadi. Jarayonda 4 ta ATF hosil bo'ladi, lekin boshlanishida 2 ta ATF sarflanadi, shuning uchun sof hosil 2 ATF. 36 ATF kislorodli bosqichga, 38 ATF esa glyukozaning to'liq parchalanishiga tegishli."),
    mc(H, 2, "Fotosintezning yorug'lik bosqichida qaysi jarayon sodir bo'ladi?",
      ['Suvning fotolizi va kislorodning ajralishi', "$\\text{CO}_2$ ning biriktirilishi va glyukozaning hosil bo'lishi", 'Glyukozaning pirouzum kislotagacha parchalanishi', 'Kraxmalning glyukozagacha gidrolizlanishi'],
      "Yorug'lik bosqichi xloroplast tilakoidlarida boradi: xlorofill yorug'lik energiyasini yutadi, suv molekulalari parchalanadi (fotoliz) va kislorod ajraladi, ATF hamda NADF·H hosil bo'ladi. $\\text{CO}_2$ ning biriktirilishi va glyukoza sintezi qorong'ilik bosqichida boradi. Glyukozaning PUK gacha parchalanishi esa glikoliz jarayonidir."),
    mc(H, 2, "Gomologik xromosomalar o'rtasida krossingover meyozning qaysi fazasida sodir bo'ladi?",
      ['I profazada', 'I metafazada', 'II profazada', 'II anafazada'],
      "Meyozning I profazasida gomologik xromosomalar juftlashadi (konyugatsiya) va o'zaro qismlar almashadi — bu krossingover deyiladi. Natijada genlarning yangi birikmalari hosil bo'lib, irsiy o'zgaruvchanlik ortadi. Meyozning ikkinchi bo'linishida gomologik xromosomalar juftlashmaydi, shuning uchun krossingover u yerda sodir bo'lmaydi."),
    mc(H, 2, "i-RNK dagi kodon AUG ga mos keladigan t-RNK antikodoni qaysi?",
      ['UAC', 'TAC', 'AUG', 'GUA'],
      "Antikodon kodonga komplementar bo'ladi: A ga U, U ga A, G ga C mos keladi. AUG kodoniga UAC antikodoni to'g'ri keladi. RNK da timin bo'lmagani uchun TAC javobi noto'g'ri (bu DNK matritsasidagi uchlik)."),
    mc(H, 2, "Quyidagi organoidlardan qaysi biri bir membranali?",
      ['Lizosoma', 'Mitoxondriya', 'Xloroplast', 'Yadro'],
      "Lizosoma bitta membrana bilan o'ralgan, ichida gidrolitik fermentlar bo'lgan pufakchadir. Mitoxondriya, xloroplast va yadro ikki membranali tuzilmalar hisoblanadi. Demak, bir membranali organoid — lizosoma."),
    mc(H, 2, "No'xatning somatik hujayrasida 2n = 14. Mitozning anafazasida bu hujayrada nechta xromosoma bo'ladi?",
      ['28', '14', '7', '56'],
      "Interfazada DNK ikki hissalanadi va har bir xromosoma ikki xromatidli bo'ladi. Anafazada xromatidlar ajralib, mustaqil xromosomalarga aylanadi va qutblarga tarqaladi, shuning uchun hujayrada vaqtincha 4n = 28 ta xromosoma bo'ladi. Telofazadan keyin har bir qiz hujayrada yana 14 tadan xromosoma qoladi."),
    mc(H, 2, 'Quyidagi moddalardan qaysi biri polisaxarid?',
      ['Kraxmal', 'Saxaroza', 'Glyukoza', 'Riboza'],
      "Polisaxaridlar ko'p sonli monosaxarid qoldiqlaridan tuzilgan biopolimerlardir; kraxmal ko'plab glyukoza qoldiqlaridan iborat. Saxaroza disaxarid (glyukoza + fruktoza), glyukoza va riboza esa monosaxaridlardir. Javob: kraxmal."),
    sh(H, 2, "Oqsil molekulasi 150 ta aminokislotadan iborat. Uni kodlovchi i-RNK qismida nechta nukleotid bor (stop-kodonni hisobga olmang)? Javobni butun son ko'rinishida yozing.",
      '450',
      "Genetik kod triplet: har bir aminokislotani i-RNK dagi 3 ta nukleotid (kodon) kodlaydi. Shuning uchun 150 ta aminokislotaga 150 · 3 = 450 ta nukleotid to'g'ri keladi. Javob: 450."),
    sh(H, 2, "Hujayra siklining qaysi davrida DNK ning ikki hissalanishi (replikatsiyasi) sodir bo'ladi? Davr nomini yozing.",
      ['interfaza', 'interfazada', 'interfaza davri', 'interfazaning S davri', 'interfazaning S davrida', 'S davr', 'S davri', 'sintetik davr', 'sintetik davri'],
      "Hujayra sikli interfaza va bo'linish (mitoz) davrlaridan iborat. DNK replikatsiyasi interfazaning sintetik (S) davrida boradi, shundan so'ng har bir xromosoma ikki xromatidli bo'ladi. Javob: interfaza."),
  ]),

  practice(H, 3, 7103, [
    mc(H, 3, "DNK qo'sh zanjirli fragmenti jami 600 ta nukleotiddan iborat bo'lib, ulardan 120 tasi timinli. Fragmentdagi guaninli nukleotidlar soni nechta?",
      ['180', '120', '240', '360'],
      "Komplementarlik bo'yicha A = T = 120, demak A + T = 240 ta. Qolgan 600 − 240 = 360 ta nukleotid G va C dan iborat. G = C bo'lgani uchun guaninli nukleotidlar 360 : 2 = 180 ta."),
    sh(H, 3, "DNK qo'sh zanjirli fragmenti jami 1200 ta nukleotiddan iborat. Bir juft nukleotid zanjir bo'ylab 0,34 nm masofani egallasa, fragment uzunligini toping (nm da).",
      '204',
      "Qo'sh zanjirli DNK da nukleotidlar juft-juft joylashadi: 1200 : 2 = 600 juft. Fragment uzunligi 600 · 0,34 = 204 nm. Javob: 204."),
    mc(H, 3, "Hujayrada 6 molekula glyukoza parchalandi: ulardan 2 tasi faqat kislorodsiz bosqichdan (glikolizdan) o'tdi, qolganlari to'liq parchalandi. Jami nechta ATF hosil bo'lgan?",
      ['156', '228', '152', '148'],
      "Glikolizda 1 molekula glyukozadan 2 ATF, to'liq parchalanishda esa 38 ATF hosil bo'ladi. 2 ta glyukoza faqat glikolizdan o'tgan: 2 · 2 = 4 ATF; 4 ta glyukoza to'liq parchalangan: 4 · 38 = 152 ATF. Jami 4 + 152 = 156 ATF."),
    mc(H, 3, "Meyoz natijasida 10 ta I tartibli spermatotsit va 10 ta I tartibli ovotsitdan jami nechta yetuk jinsiy hujayra (spermatozoid va tuxum hujayra) hosil bo'ladi?",
      ['50', '80', '40', '20'],
      "Har bir I tartibli spermatotsitdan meyoz natijasida 4 ta spermatozoid hosil bo'ladi: 10 · 4 = 40 ta. I tartibli ovotsitdan esa 1 ta tuxum hujayra va 3 ta yo'naltiruvchi (qutb) tanacha hosil bo'ladi, ya'ni 10 ta tuxum hujayra. Jami 40 + 10 = 50 ta yetuk jinsiy hujayra."),
    mc(H, 3, "i-RNK molekulasi 459 ta nukleotiddan iborat bo'lib, uning oxirgi kodoni stop-kodon. Shu i-RNK asosida sintezlanadigan oqsil nechta aminokislotadan iborat bo'ladi?",
      ['152', '153', '459', '151'],
      "459 ta nukleotid 459 : 3 = 153 ta kodonni tashkil etadi. Stop-kodon hech qanday aminokislotani kodlamaydi, u faqat sintezni tugatadi. Demak, oqsil 153 − 1 = 152 ta aminokislotadan iborat."),
    mc(H, 3, "Odamda (2n = 46) jinsiy hujayralar hosil bo'lishida meyozning II metafazasidagi bitta hujayrada nechta xromosoma va nechta xromatid bo'ladi?",
      ['23 ta xromosoma, 46 ta xromatid', '46 ta xromosoma, 92 ta xromatid', '23 ta xromosoma, 23 ta xromatid', '46 ta xromosoma, 46 ta xromatid'],
      "Meyozning birinchi bo'linishida gomologik xromosomalar ajraladi va hujayrada gaploid to'plam (n = 23) qoladi, lekin har bir xromosoma hali ikki xromatidli. Shuning uchun II metafazada hujayrada 23 ta xromosoma va 23 · 2 = 46 ta xromatid bo'ladi. Xromatidlar faqat II anafazada ajraladi."),
    mc(H, 3, "Fotosintez natijasida 3 molekula glyukoza hosil bo'ldi. Bunda nechta molekula kislorod ajralgan va bu kislorod qaysi moddadan hosil bo'ladi?",
      ["18 ta, suvning fotolizidan", "18 ta, $\\text{CO}_2$ ning parchalanishidan", "6 ta, suvning fotolizidan", "3 ta, $\\text{CO}_2$ ning parchalanishidan"],
      "Fotosintezning umumiy tenglamasi: $6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\to \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2$. 1 molekula glyukoza hosil bo'lganda 6 molekula kislorod ajraladi, demak 3 molekula glyukozaga 3 · 6 = 18 molekula to'g'ri keladi. Ajralgan kislorod yorug'lik bosqichida suvning fotolizidan hosil bo'ladi, $\\text{CO}_2$ dan emas."),
    mc(H, 3, "Transkripsiyada matritsa bo'lib xizmat qiladigan DNK zanjiri qismi: TAC–GGA–CTT. Undan sintezlanadigan i-RNK qismini toping.",
      ['AUG–CCU–GAA', 'ATG–CCT–GAA', 'UAC–GGA–CUU', 'GAA–UCC–GUA'],
      "i-RNK DNK matritsasiga komplementar ravishda sintezlanadi: T ga A, A ga U, G ga C, C ga G mos keladi. TAC → AUG, GGA → CCU, CTT → GAA. RNK da timin bo'lmaydi, shuning uchun to'g'ri javob AUG–CCU–GAA."),
    mc(H, 3, "Quyidagilardan qaysi biri o'simlik hujayrasiga xos bo'lib, hayvon hujayrasida uchramaydi?",
      ["Plastidalar va sellyulozali hujayra po'sti", 'Mitoxondriyalar va ribosomalar', "Golji apparati va endoplazmatik to'r", "Hujayra markazi (sentriolalar) va glikogen zaxirasi"],
      "Plastidalar (xloroplast, leykoplast, xromoplast) va sellyulozadan iborat qattiq hujayra po'sti faqat o'simlik hujayrasiga xos. Mitoxondriya, ribosoma, Golji apparati va endoplazmatik to'r ikkala hujayrada ham bor. Sentriolalar va glikogen zaxirasi esa, aksincha, hayvon hujayrasiga xos belgilardir."),
    sh(H, 3, "DNK da A–T juftlari 2 ta, G–C juftlari esa 3 ta vodorod bog'i bilan bog'langan. Fragmentda 100 ta A–T jufti va 150 ta G–C jufti bor. Fragmentdagi vodorod bog'larining umumiy sonini toping. Javobni butun son ko'rinishida yozing.",
      '650',
      "A–T juftlaridagi vodorod bog'lari: 100 · 2 = 200 ta. G–C juftlaridagi vodorod bog'lari: 150 · 3 = 450 ta. Jami 200 + 450 = 650 ta vodorod bog'i."),
  ]),

  // ───────────────────────────── Botanika ─────────────────────────────
  practice(B, 1, 7104, [
    mc(B, 1, "O'simlikning qaysi organi tuproqdan suv va unda erigan mineral tuzlarni so'rib oladi?",
      ['Ildiz', 'Barg', 'Poya', 'Gul'],
      "Suv va mineral tuzlarni ildizning so'rish zonasidagi ildiz tukchalari so'rib oladi. Poya ularni o'tkazuvchi to'qimalar orqali yuqoriga uzatadi, barg esa fotosintez va transpiratsiya organi hisoblanadi. Gul — ko'payish organi."),
    mc(B, 1, "Barg og'izchalari (ustitsalar) asosan qanday vazifani bajaradi?",
      ["Gaz almashinuvi va suvning bug'lanishi (transpiratsiya)", "Suv va mineral tuzlarni so'rish", "Oziq moddalarni zaxira holda to'plash", "Changlanishni ta'minlash"],
      "Og'izchalar barg epidermisida joylashgan, ikkita tutashtiruvchi hujayra bilan chegaralangan tirqishlardir. Ular orqali karbonat angidrid va kislorod almashinadi hamda suv bug' holida chiqadi (transpiratsiya). Suv va tuzlarni ildiz so'radi, oziq zaxirasini esa maxsus to'qimalar to'playdi."),
    mc(B, 1, "Quyidagi o'simliklardan qaysi biri bir pallali?",
      ["Bug'doy", "No'xat", 'Olma', 'Kartoshka'],
      "Bug'doy bug'doydoshlar (g'alladoshlar) oilasiga mansub bir pallali o'simlik: urug'ida bitta urug'palla, ildizi popuk, barglari parallel tomirlangan. No'xat, olma va kartoshka ikki pallali o'simliklardir. Javob: bug'doy."),
    mc(B, 1, "Quyidagilardan qaysi biri spora orqali ko'payadigan yuksak o'simlik?",
      ['Qirqquloq', "Qarag'ay", 'Lola', "G'o'za"],
      "Qirqquloqlar (paporotniklar) urug' hosil qilmaydi, ular sporalar yordamida ko'payadi. Qarag'ay ochiq urug'li, lola va g'o'za esa yopiq urug'li (gulli) o'simliklar bo'lib, urug' orqali ko'payadi. Javob: qirqquloq."),
    mc(B, 1, "Quyidagilardan qaysi biri ochiq urug'li o'simlik?",
      ['Archa', 'Olma', "Bug'doy", 'Lola'],
      "Ochiq urug'lilarda gul va meva bo'lmaydi, urug'lari qubbalar (g'uddalar) tangachalari ustida ochiq joylashadi; archa, qarag'ay, sarv shular jumlasidandir. Olma, bug'doy va lola gulli, ya'ni yopiq urug'li o'simliklardir. Javob: archa."),
    mc(B, 1, "Dukkakdoshlar oilasiga mansub o'simlikni ko'rsating.",
      ['Loviya', 'Karam', 'Pomidor', 'Kungaboqar'],
      "Dukkakdoshlarning mevasi dukkak bo'lib, bu oilaga loviya, no'xat, mosh, beda kiradi. Karam karamdoshlar (butguldoshlar), pomidor ituzumdoshlar, kungaboqar esa murakkabguldoshlar oilasiga mansub. Javob: loviya."),
    mc(B, 1, "Daraxt poyasining yo'g'onlashishini qaysi qatlam hujayralarining bo'linishi ta'minlaydi?",
      ['Kambiy', "Po'kak", "O'zak", "Yog'ochlik"],
      "Kambiy — bo'linuvchi hosil qiluvchi to'qima bo'lib, ichki tomonga yog'ochlik, tashqi tomonga lub hujayralarini hosil qiladi. Shu tufayli poya har yili yo'g'onlashadi va yillik halqalar paydo bo'ladi. Po'kak himoya qiladi, o'zak va yog'ochlik esa bo'linish xususiyatiga ega emas."),
    mc(B, 1, "Gulli o'simliklarda meva gulning qaysi qismidan rivojlanadi?",
      ['Urug\'chi tugunchasidan', 'Changdondan', 'Kosachabargdan', 'Tojbargdan'],
      "Urug'lanishdan keyin urug'kurtakdan urug', urug'chi tugunchasining devoridan esa meva qobig'i rivojlanadi. Changdonda chang donachalari hosil bo'ladi, kosacha va tojbarglar odatda gul ochilib bo'lgach to'kiladi. Javob: tugunchadan."),
    sh(B, 1, "Kartoshka tugunagi shakli o'zgargan qaysi organ? Organ nomini bitta so'z bilan yozing.",
      ['poya', 'yer osti poyasi', 'yerosti poyasi', "o'zgargan poya", "shakli o'zgargan poya", 'novda', "yer osti novdasi"],
      "Kartoshka tugunagida «ko'zchalar» — kurtaklar bor, ular barg qo'ltig'ida joylashadi, bu poyaga xos belgi. Tugunak yer osti novdasining yo'g'onlashgan uchidan hosil bo'ladi. Demak, kartoshka tugunagi shakli o'zgargan poyadir, ildiz emas."),
    sh(B, 1, "Karamdoshlar (butguldoshlar) oilasi vakillarining gulida nechta changchi bo'ladi? Javobni butun son ko'rinishida yozing.",
      '6',
      "Karamdoshlar gulining formulasi: 4 ta kosachabarg, 4 ta tojbarg, 4 + 2 changchi va 1 ta urug'chi. Changchilardan 4 tasi uzun, 2 tasi kalta bo'ladi. Jami 6 ta changchi."),
  ]),

  practice(B, 2, 7105, [
    mc(B, 2, "Ituzumdoshlar oilasiga mansub o'simliklar to'g'ri ko'rsatilgan qatorni toping.",
      ['Kartoshka, pomidor, baqlajon', "Karam, turp, sholg'om", "No'xat, loviya, beda", "Olma, nok, o'rik"],
      "Ituzumdoshlar oilasiga kartoshka, pomidor, baqlajon, qalampir, tamaki kiradi; ularning gulida 5 ta tojbarg qo'shilib o'sgan. Karam, turp, sholg'om karamdoshlarga, no'xat, loviya, beda dukkakdoshlarga, olma, nok, o'rik esa ra'nodoshlarga mansub. Javob: kartoshka, pomidor, baqlajon."),
    mc(B, 2, "Lubdagi elaksimon naychalar orqali asosan nima harakatlanadi?",
      ["Bargda hosil bo'lgan organik moddalar eritmasi", "Ildiz so'rgan suv va mineral tuzlar", "Bargdan bug'lanadigan suv", "Havodan yutilgan karbonat angidrid"],
      "O'tkazuvchi to'qimalar ikki xil: yog'ochlikdagi naylar suv va mineral tuzlarni ildizdan yuqoriga o'tkazadi. Lubdagi elaksimon naychalar esa bargda fotosintez natijasida hosil bo'lgan organik moddalar eritmasini boshqa organlarga o'tkazadi. Javob: organik moddalar eritmasi."),
    mc(B, 2, "Ikki pallali o'simliklarga xos belgilar qaysi qatorda to'g'ri ko'rsatilgan?",
      ["Urug'ida ikkita urug'palla, o'q ildiz tizimi, barglari to'rsimon tomirlangan", "Urug'ida bitta urug'palla, popuk ildiz tizimi, barglari parallel tomirlangan", "Urug'ida ikkita urug'palla, popuk ildiz tizimi, barglari yoysimon tomirlangan", "Urug'ida bitta urug'palla, o'q ildiz tizimi, gul qismlari 3 ga karrali"],
      "Ikki pallalilar urug'ida ikkita urug'palla bo'ladi, ildiz tizimi odatda o'q ildiz, barglari to'rsimon (patsimon yoki panjasimon) tomirlangan, gul qismlari ko'pincha 4 yoki 5 ga karrali. Popuk ildiz, parallel va yoysimon tomirlanish, 3 ga karrali gul esa bir pallalilarga xos. Shuning uchun faqat birinchi qator to'g'ri."),
    mc(B, 2, "Zamburug'lar hujayra devori asosan qaysi moddadan tuzilgan va ular zahira oziq moddani qanday shaklda to'playdi?",
      ['Xitindan; glikogen shaklida', 'Sellyulozadan; kraxmal shaklida', 'Xitindan; kraxmal shaklida', 'Sellyulozadan; glikogen shaklida'],
      "Zamburug'larning hujayra devori xitindan tuzilgan va ular zahira modda sifatida glikogen to'playdi — bu belgilar ularni hayvonlarga yaqinlashtiradi. O'simliklarda esa hujayra devori sellyulozadan iborat, zahira modda kraxmal. Shu sababli zamburug'lar alohida dunyo sifatida ajratiladi."),
    mc(B, 2, "Savatcha to'pguli qaysi oilaga xos?",
      ["Murakkabguldoshlar (masalan, kungaboqar, qoqio't)", 'Soyabonguldoshlar (masalan, sabzi, ukrop)', "Dukkakdoshlar (masalan, beda, no'xat)", "Bug'doydoshlar (masalan, arpa, sholi)"],
      "Savatcha to'pgulida ko'plab mayda gullar umumiy keng gul o'rnida zich joylashadi; bu murakkabguldoshlarga (kungaboqar, qoqio't, bo'ymodaron) xos. Soyabonguldoshlarda murakkab soyabon, bug'doydoshlarda murakkab boshoq yoki ro'vak, dukkakdoshlarda ko'pincha shingil yoki boshcha to'pguli bo'ladi. Javob: murakkabguldoshlar."),
    mc(B, 2, "Quyidagi o'simliklardan qaysi birida ildizmeva hosil bo'ladi?",
      ['Sabzi', 'Kartoshka', 'Piyoz', 'Yer noki (topinambur)'],
      "Ildizmeva o'q ildizning yo'g'onlashishidan hosil bo'ladi va oziq moddalarni zaxiralaydi; sabzi, lavlagi, turp bunga misol. Kartoshka va yer noki tugunaklari shakli o'zgargan yer osti poyasidir. Piyozbosh esa qisqargan poya va etli barglardan iborat shakli o'zgargan novda."),
    mc(B, 2, "Zamburug'lar hujayrasida zaxira uglevod sifatida qaysi modda to'planadi?",
      ['Glikogen', 'Kraxmal', 'Sellyuloza', 'Saxaroza'],
      "Zamburug'lar o'simliklardan farqli ravishda xlorofillga ega emas, geterotrof oziqlanadi va zaxira uglevodni glikogen shaklida to'playdi. Bu belgisi bilan ular hayvonlarga o'xshaydi. O'simliklarda esa zaxira uglevod — kraxmal, hujayra po'sti esa sellyulozadan iborat."),
    mc(B, 2, "Lishayniklar qanday organizmlar hisoblanadi?",
      ["Zamburug' va suvo'tning simbiozidan iborat organizmlar", "Zamburug' va bakteriyaning parazitlik munosabatidagi organizmlar", "Yo'sin va suvo'tning simbiozidan iborat organizmlar", "Bir hujayrali suvo'tlarning koloniyasi"],
      "Lishaynik tanasi (tallomi) zamburug' iplari va ular orasida joylashgan suvo't (yoki sianobakteriya) hujayralaridan tuzilgan. Suvo't fotosintez orqali organik modda hosil qiladi, zamburug' esa suv va mineral tuzlarni yetkazadi — bu simbiozdir. Shuning uchun lishayniklar qoyalar va daraxt po'stlog'ida ham yashay oladi."),
    sh(B, 2, "Chang donachasining changdondan urug'chi tumshuqchasiga tushish jarayoni qanday ataladi? Jarayon nomini bitta so'z bilan yozing.",
      ['changlanish', 'changlanishi'],
      "Gulda changdonda yetilgan chang donachalari shamol, hasharotlar yoki boshqa yo'llar bilan urug'chi tumshuqchasiga o'tadi. Bu jarayon changlanish deyiladi va undan keyin urug'lanish sodir bo'ladi. Javob: changlanish."),
    sh(B, 2, "Dukkakdoshlar (kapalakguldoshlar) oilasi vakillarining gulida nechta changchi bo'ladi? Javobni butun son ko'rinishida yozing.",
      '10',
      "Dukkakdoshlar gulida changchilar 9 + 1 ko'rinishida joylashadi: 9 tasi iplari bilan qo'shilib o'sgan, 1 tasi erkin. Shuning uchun gul formulasida «Ch(9)+1» yoziladi. Jami 10 ta changchi."),
  ]),

  practice(B, 3, 7106, [
    mc(B, 3, "Gul formulasi: Kc(5) Tb(5) Ch5 Ug(2) (Kc — kosachabarg, Tb — tojbarg, Ch — changchi, Ug — urug'chi; qavs — qo'shilib o'sgan). Bu formula qaysi oila vakillariga xos?",
      ['Ituzumdoshlar', "Ra'nodoshlar", 'Karamdoshlar', 'Dukkakdoshlar'],
      "Ituzumdoshlarda (kartoshka, pomidor) 5 ta qo'shilib o'sgan kosachabarg, 5 ta qo'shilib o'sgan tojbarg, 5 ta changchi va 2 ta mevabargdan tuzilgan urug'chi bo'ladi. Ra'nodoshlarda tojbarglar erkin va changchilar ko'p, karamdoshlarda Kc4 Tb4 Ch4+2, dukkakdoshlarda changchilar 9 + 1 bo'ladi. Javob: ituzumdoshlar."),
    mc(B, 3, "Somatik hujayralarida 2n = 24 bo'lgan yopiq urug'li o'simlik urug'ining murtak va endosperm hujayralarida nechtadan xromosoma bo'ladi?",
      ['Murtakda 24 ta, endospermda 36 ta', 'Murtakda 12 ta, endospermda 24 ta', 'Murtakda 24 ta, endospermda 24 ta', 'Murtakda 36 ta, endospermda 24 ta'],
      "Qo'sh urug'lanishda birinchi spermiy (n) tuxum hujayra (n) bilan qo'shilib, diploid zigota hosil qiladi va undan murtak rivojlanadi: 2n = 24. Ikkinchi spermiy (n) diploid markaziy hujayra (2n) bilan qo'shilib, triploid endospermni hosil qiladi: 3n = 36. Javob: murtakda 24, endospermda 36."),
    mc(B, 3, "Qarag'ayning somatik hujayralarida 2n = 24. Uning urug'idagi endosperm hujayralarida nechta xromosoma bo'ladi?",
      ['12', '24', '36', '48'],
      "Ochiq urug'lilarda qo'sh urug'lanish bo'lmaydi: endosperm urug'lanishgacha urg'ochi gametofit to'qimasidan hosil bo'ladi. Gametofit gaploid bo'lgani uchun endosperm hujayralarida n = 12 ta xromosoma bo'ladi. Triploid (36) endosperm faqat yopiq urug'lilarga xos."),
    mc(B, 3, "Yo'sinlarning hayot siklida qaysi nasl ustunlik qiladi (mustaqil yashovchi yashil o'simlik bo'ladi)?",
      ['Gaploid (n) gametofit', 'Diploid (2n) sporofit', 'Diploid (2n) gametofit', 'Gaploid (n) sporofit'],
      "Yo'sinlarda biz ko'radigan bargli yashil o'simlik — gametofit bo'lib, uning hujayralari gaploid (n). Sporofit (2n) gametofit ustida o'sadigan oyoqcha va ko'sakchadan iborat, mustaqil yashamaydi. Qirqquloqlar va urug'li o'simliklarda esa sporofit ustunlik qiladi."),
    mc(B, 3, "Qirqquloqning o'simtasi (protalliy) haqida to'g'ri fikrni toping.",
      ["Gametofit bo'lib, unda anteridiy va arxegoniylar rivojlanadi", "Sporofit bo'lib, unda sporangiylar rivojlanadi", "Gametofit bo'lib, unda sporangiylar rivojlanadi", "Sporofit bo'lib, undan bevosita spora hosil bo'ladi"],
      "Qirqquloq sporasi o'sib, yuraksimon yashil plastinka — o'simtani hosil qiladi; u gaploid gametofitdir. O'simtada anteridiylar (spermatozoidlar) va arxegoniylar (tuxum hujayra) rivojlanadi, urug'lanish suv ishtirokida boradi. Zigotadan yangi sporofit — bargli qirqquloq o'sib chiqadi va sporangiylar unda hosil bo'ladi."),
    mc(B, 3, "Ikki pallali daraxt poyasida qatlamlar markazdan tashqariga qarab qaysi tartibda joylashgan?",
      ["O'zak – yog'ochlik – kambiy – lub – po'kak", "O'zak – kambiy – yog'ochlik – lub – po'kak", "O'zak – lub – kambiy – yog'ochlik – po'kak", "O'zak – yog'ochlik – lub – kambiy – po'kak"],
      "Poya markazida o'zak joylashadi, uni yog'ochlik o'rab turadi. Yog'ochlik bilan lub orasida kambiy bor: u ichkariga yog'ochlik, tashqariga lub hujayralarini hosil qiladi. Lub po'stloqning ichki qismi bo'lib, eng tashqarida himoya qiluvchi po'kak joylashadi."),
    sh(B, 3, "Yopiq urug'li o'simlikning bitta mevasida 20 ta urug' rivojlandi. Shu urug'lar hosil bo'lishida qo'sh urug'lanishda jami nechta spermiy ishtirok etgan? Javobni butun son ko'rinishida yozing.",
      '40',
      "Har bir urug' alohida urug'kurtakdan rivojlanadi va har bir urug'kurtakda qo'sh urug'lanish sodir bo'ladi. Bitta chang naychasi 2 ta spermiy olib keladi: biri tuxum hujayrani, ikkinchisi markaziy hujayrani urug'lantiradi. Demak, 20 ta urug' uchun 20 · 2 = 40 ta spermiy kerak."),
    mc(B, 3, "Quyidagi o'simliklardan qaysi biri ikki uyli (changchili va urug'chili gullari alohida o'simliklarda joylashgan)?",
      ['Terak', "Makkajo'xori", "Yong'oq", 'Bodring'],
      "Ikki uyli o'simliklarda changchili gullar bir tup, urug'chili gullar boshqa tup o'simlikda bo'ladi; terak, tol, ismaloq, nasha shunday. Makkajo'xori, yong'oq va bodring bir uyli: ayrim jinsli gullarning ikkala turi ham bitta o'simlikda joylashadi. Javob: terak."),
    mc(B, 3, "Qaysi juftlikdagi ikkala organ ham shakli o'zgargan novda (poya) hisoblanadi?",
      ['Kartoshka tugunagi va piyozbosh', 'Sabzi ildizmevasi va kartoshka tugunagi', "Kaktus tikani va no'xat jingalagi", 'Lavlagi ildizmevasi va turp'],
      "Kartoshka tugunagi yer osti poyasining yo'g'onlashgan uchi, piyozbosh esa qisqargan poya (tubi) va etli barglardan iborat — ikkalasi ham shakli o'zgargan novda. Sabzi, lavlagi va turp ildizmevalari ildizning shakli o'zgarishidir. Kaktus tikani va no'xat jingalagi esa shakli o'zgargan barglardir."),
    sh(B, 3, "Yopiq urug'li o'simliklarda qo'sh urug'lanish vaqtida spermiyning markaziy hujayra bilan qo'shilishidan hosil bo'ladigan triploid oziq to'qima qanday ataladi? Bitta so'z bilan yozing.",
      ['endosperm', 'endosperma', 'triploid endosperm', 'endospermi'],
      "Qo'sh urug'lanishda ikkinchi spermiy (n) murtak xaltasining diploid markaziy hujayrasi (2n) bilan qo'shiladi. Natijada triploid (3n) hujayra hosil bo'lib, undan rivojlanayotgan murtakni oziqlantiruvchi to'qima o'sadi. Bu to'qima endosperm deyiladi."),
  ]),

  // ───────────────────────────── Zoologiya ─────────────────────────────
  practice(Z, 1, 7107, [
    mc(Z, 1, "Oddiy amyoba qanday harakatlanadi?",
      ['Soxta oyoqlar yordamida', 'Xivchin yordamida', 'Kiprikchalar yordamida', 'Muskul tolalarining qisqarishi bilan'],
      "Amyoba sitoplazmasining o'simtalari — soxta oyoqlar (psevdopodiyalar) hosil qilib, sekin «oqib» harakatlanadi. Soxta oyoqlar yordamida u oziqni ham qamrab oladi. Xivchin bilan evglena, kiprikchalar bilan infuzoriya-tufelka harakatlanadi."),
    mc(Z, 1, "Chuchuk suv gidrasi qaysi tipga mansub?",
      ["Bo'shliqichlilar", 'Yassi chuvalchanglar', 'Halqali chuvalchanglar', 'Molyuskalar'],
      "Gidraning tanasi ikki qavat hujayradan (ektoderma va entoderma) tuzilgan, ichida bitta ichak bo'shlig'i bor va otuvchi (achituvchi) hujayralarga ega. Bu belgilar bo'shliqichlilar tipiga xos. Shuning uchun gidra bo'shliqichlilarga mansub."),
    mc(Z, 1, "Hasharotlarda necha juft yurish oyog'i bo'ladi?",
      ['3 juft', '4 juft', '2 juft', '5 juft'],
      "Hasharotlarning ko'krak bo'limida 3 juft bo'g'imli oyoq bo'ladi, shuning uchun ular olti oyoqlilar deb ham ataladi. 4 juft yurish oyog'i o'rgimchaksimonlarga, 5 juft esa daryo qisqichbaqasi kabi qisqichbaqasimonlarga xos. Javob: 3 juft."),
    mc(Z, 1, "Baliqlar qaysi organ yordamida nafas oladi?",
      ['Jabralar', "O'pkalar", 'Traxeyalar', 'Teri'],
      "Baliqlar suvda erigan kislorodni jabralar orqali yutadi: suv og'izdan kirib, jabra yaproqchalari orasidan o'tadi va jabra yoriqlari orqali chiqadi. Jabra yaproqchalarida ko'p kapillyarlar bo'lib, gaz almashinuvi shu yerda boradi. Traxeyalar hasharotlarga, o'pkalar quruqlikda yashovchi umurtqalilarga xos."),
    mc(Z, 1, "Qaysi sinf vakillarining yuragi ikki kamerali (bitta bo'lmacha va bitta qorincha)?",
      ['Baliqlar', 'Suvda hamda quruqlikda yashovchilar', 'Sudralib yuruvchilar', 'Qushlar'],
      "Baliqlarning yuragi bitta bo'lmacha va bitta qorinchadan iborat, ularda bitta qon aylanish doirasi bor. Suvda hamda quruqlikda yashovchilar va ko'pchilik sudralib yuruvchilarda yurak uch kamerali, qushlarda esa to'rt kamerali. Javob: baliqlar."),
    mc(Z, 1, "Bezgak kasalligini qo'zg'atuvchi organizm qaysi?",
      ['Bezgak plazmodiysi', "Ichburug' amyobasi", 'Yashil evglena', 'Infuzoriya-tufelka'],
      "Bezgak kasalligini bir hujayrali parazit — bezgak plazmodiysi qo'zg'atadi. U odamga anofeles chivini chaqqanda o'tadi va eritrotsitlarni yemiradi. Ichburug' amyobasi ichburug' kasalligini keltirib chiqaradi, evglena va tufelka esa parazit emas."),
    mc(Z, 1, "Ko'rshapalak qaysi sinfga mansub?",
      ['Sutemizuvchilar', 'Qushlar', 'Sudralib yuruvchilar', 'Hasharotlar'],
      "Ko'rshapalak uchsa ham, tanasi jun bilan qoplangan, bolasini tirik tug'adi va sut bilan boqadi. Bu belgilar sutemizuvchilarga xos, ko'rshapalaklar qo'lqanotlilar turkumini tashkil etadi. Qushlarning esa tanasi pat bilan qoplangan va ular tuxum qo'yadi."),
    mc(Z, 1, "Yomg'ir chuvalchangi qaysi tipga mansub?",
      ['Halqali chuvalchanglar', "To'garak chuvalchanglar", 'Yassi chuvalchanglar', "Bo'g'imoyoqlilar"],
      "Yomg'ir chuvalchangining tanasi ko'plab halqasimon bo'g'imlardan (segmentlardan) iborat, unda yopiq qon aylanish sistemasi va ikkilamchi tana bo'shlig'i bor. Bu belgilar halqali chuvalchanglar tipiga xos. Askarida to'garak, planariya esa yassi chuvalchanglarga kiradi."),
    sh(Z, 1, "O'rgimchaklarda necha juft yurish oyog'i bo'ladi? Javobni butun son ko'rinishida yozing.",
      '4',
      "O'rgimchaksimonlarning boshko'kragida 4 juft yurish oyog'i bo'ladi. Ularda mo'ylovlar bo'lmaydi, tanasi boshko'krak va qorin bo'limlaridan iborat. Javob: 4."),
    sh(Z, 1, "Hasharotlarning tanasi nechta bo'limdan iborat? Javobni butun son ko'rinishida yozing.",
      '3',
      "Hasharotlarning tanasi bosh, ko'krak va qorin bo'limlariga bo'linadi. Boshida bir juft mo'ylov va ko'zlar, ko'kragida 3 juft oyoq va ko'pchiligida qanotlar joylashgan. Javob: 3."),
  ]),

  practice(Z, 2, 7108, [
    mc(Z, 2, "Jigar qurtining oraliq xo'jayini qaysi hayvon?",
      ["Kichik chuchuk suv shillig'i (molyuska)", 'Qoramol', "Cho'chqa", 'Baliq'],
      "Jigar qurti voyaga yetgan holda qoramol, qo'y kabi o'txo'r hayvonlarning jigarida parazitlik qiladi — ular asosiy xo'jayin hisoblanadi. Tuxumdan chiqqan lichinka suvda kichik chuchuk suv shillig'i tanasiga kirib rivojlanadi. Demak, oraliq xo'jayin — chuchuk suv shillig'i."),
    mc(Z, 2, "Cho'chqa tasmasimon chuvalchangining asosiy (oxirgi) xo'jayini kim?",
      ['Odam', "Cho'chqa", 'It', 'Qoramol'],
      "Cho'chqa tasmasimon chuvalchangi voyaga yetgan holda odamning ingichka ichagida yashaydi, shuning uchun odam uning asosiy xo'jayinidir. Cho'chqa esa oraliq xo'jayin: uning muskullarida finnalar rivojlanadi. Yaxshi pishirilmagan finnali go'shtni iste'mol qilganda odam zararlanadi."),
    mc(Z, 2, "Quyidagi hasharotlardan qaysi biri to'liq o'zgarish bilan rivojlanadi (tuxum – lichinka – g'umbak – voyaga yetgan hasharot)?",
      ['Karam kapalagi', 'Chigirtka', 'Ninachi', 'Suvarak'],
      "To'liq o'zgarish bilan rivojlanishda lichinka voyaga yetgan hasharotga o'xshamaydi va g'umbak bosqichi bo'ladi; kapalaklar, qo'ng'izlar, pashshalar shunday rivojlanadi. Chigirtka, ninachi va suvarakda g'umbak bosqichi yo'q, ular to'liqsiz o'zgarish bilan rivojlanadi. Javob: karam kapalagi."),
    mc(Z, 2, "Qushlarda «qo'sh nafas olish» qaysi tuzilma bilan bog'liq?",
      ['Havo xaltalari', 'Diafragma', 'Jabralar', 'Hiqildoq'],
      "Qushlarning o'pkasi bilan bog'langan havo xaltalari bor. Nafas olganda va nafas chiqarganda havo o'pkadan ikki marta o'tadi, shuning uchun gaz almashinuvi ikkala holatda ham boradi — bu qo'sh nafas olish deyiladi. Diafragma sutemizuvchilarga xos, qushlarda u bo'lmaydi."),
    mc(Z, 2, "Sutemizuvchilarning qaysi kenja sinf (guruh) vakillari tuxum qo'yadi?",
      ["Tuxum qo'yuvchilar (birinchi hayvonlar), masalan, o'rdakburun", 'Xaltalilar, masalan, kenguru', 'Kemiruvchilar, masalan, olmaxon', "Hasharotxo'rlar, masalan, tipratikan"],
      "O'rdakburun va yexidna tuxum qo'yadi, lekin bolasini sut bilan boqadi; ular tuxum qo'yuvchi (birinchi) hayvonlardir. Xaltalilar chala rivojlangan bola tug'adi va uni xaltasida boqadi. Kemiruvchilar va hasharotxo'rlar yo'ldoshli sutemizuvchilar bo'lib, tirik bola tug'adi."),
    mc(Z, 2, "Daryo qisqichbaqasi qaysi organlar yordamida nafas oladi?",
      ['Jabralar', "O'pka xaltalari", 'Traxeyalar', 'Butun tana yuzasi (teri)'],
      "Daryo qisqichbaqasi suvda yashaydi va boshko'krak qalqoni ostida joylashgan jabralar bilan nafas oladi. O'pka xaltalari va traxeyalar o'rgimchaksimonlarga, traxeyalar esa hasharotlarga xos. Butun tana yuzasi bilan nafas olish yomg'ir chuvalchangiga xos."),
    mc(Z, 2, "Sudralib yuruvchilarning qaysi vakilida yurak qorinchasi to'liq to'siq bilan ajralgan (yurak to'rt kamerali)?",
      ['Timsoh', 'Kaltakesak', 'Ilon', 'Toshbaqa'],
      "Ko'pchilik sudralib yuruvchilarning yuragi uch kamerali bo'lib, qorinchada chala to'siq bor. Faqat timsohlarda qorincha to'liq to'siq bilan ikkiga bo'lingan, ya'ni yuragi to'rt kamerali. Kaltakesak, ilon va toshbaqalarda to'siq to'liq emas."),
    mc(Z, 2, "Lansetnikning ichki o'q skeleti nimadan iborat?",
      ['Xorda', "Umurtqa pog'onasi", 'Xitin qoplag\'ich', "Tog'ay bosh skelet"],
      "Lansetnik — boshskeletsizlar kenja tipining vakili; uning butun umri davomida o'q skeleti sifatida elastik xorda saqlanadi. Umurtqa pog'onasi umurtqalilarda xorda o'rnida rivojlanadi. Xitin qoplag'ich bo'g'imoyoqlilarning tashqi skeletidir."),
    sh(Z, 2, "Infuzoriya-tufelkada nechta yadro bo'ladi? Javobni butun son ko'rinishida yozing.",
      '2',
      "Infuzoriya-tufelkada ikkita yadro bor: katta yadro (makronukleus) hayotiy jarayonlarni, kichik yadro (mikronukleus) esa jinsiy jarayonni boshqaradi. Bu ikki yadrolilik infuzoriyalarga xos belgi. Javob: 2."),
    sh(Z, 2, "Suvda hamda quruqlikda yashovchilarning (masalan, ko'l baqasining) yuragi necha kamerali? Javobni butun son ko'rinishida yozing.",
      '3',
      "Baqaning yuragi ikkita bo'lmacha va bitta qorinchadan iborat, ya'ni uch kamerali. Qorinchada arterial va venoz qon qisman aralashadi, ularda ikkita qon aylanish doirasi bor. Javob: 3."),
  ]),

  practice(Z, 3, 7109, [
    mc(Z, 3, "Quyidagi hasharotlardan qaysi biri to'liqsiz o'zgarish bilan rivojlanadi va og'iz apparati sanchib-so'ruvchi tipda?",
      ['Qandala', 'Chivin', 'Chigirtka', 'Kapalak'],
      "Qandala (yarim qattiq qanotlilar) to'liqsiz o'zgarish bilan rivojlanadi va sanchib-so'ruvchi og'iz apparatiga ega. Chivinning og'iz apparati ham sanchib-so'ruvchi, lekin u to'liq o'zgarish bilan rivojlanadi. Chigirtka to'liqsiz rivojlanadi, ammo og'iz apparati kemiruvchi; kapalak esa to'liq rivojlanadi va so'ruvchi xartumga ega."),
    mc(Z, 3, "Birlamchi tana bo'shlig'i qaysi tip vakillariga xos?",
      ["To'garak chuvalchanglar", 'Yassi chuvalchanglar', 'Halqali chuvalchanglar', "Bo'shliqichlilar"],
      "To'garak chuvalchanglarda (askarida) ichki organlar devor bilan qoplanmagan, suyuqlik bilan to'lgan birlamchi tana bo'shlig'ida joylashadi. Yassi chuvalchanglarda tana bo'shlig'i yo'q, organlar orasini parenxima to'ldiradi. Halqali chuvalchanglarda esa ikkilamchi tana bo'shlig'i bor, bo'shliqichlilarda faqat ichak bo'shlig'i bo'ladi."),
    mc(Z, 3, "Baliqlarning yuragi orqali qanday qon o'tadi?",
      ['Faqat venoz qon', 'Faqat arterial qon', 'Aralash qon', "Bo'lmachadan arterial, qorinchadan venoz qon"],
      "Baliqlarda bitta qon aylanish doirasi bor: tanadan qaytgan venoz qon bo'lmachaga, so'ng qorinchaga tushadi va jabralarga haydaladi. Jabralarda kislorodga to'yingan arterial qon yurakka qaytmay, to'g'ridan-to'g'ri organlarga ketadi. Shuning uchun baliq yuragidan faqat venoz qon o'tadi."),
    mc(Z, 3, "Daryo qisqichbaqasining ayirish organlari qaysi?",
      ['Yashil bezlar', 'Malpigi naychalari', 'Metanefridiylar', 'Protonefridiylar'],
      "Daryo qisqichbaqasida ayirish organi — mo'ylovlari asosida ochiladigan bir juft yashil bezdir. Malpigi naychalari hasharotlar va o'rgimchaksimonlarga, metanefridiylar halqali chuvalchanglarga, protonefridiylar yassi chuvalchanglarga xos. Javob: yashil bezlar."),
    mc(Z, 3, "Yomg'ir chuvalchangining qon aylanish sistemasi qanday tuzilgan?",
      ["Yopiq; qon orqa va qorin qon tomirlari hamda «halqa yuraklar» qisqarishi orqali harakatlanadi", "Ochiq; qon tana bo'shlig'iga quyiladi", "Yopiq; ikki kamerali yurak qonni haydaydi", "Qon aylanish sistemasi bo'lmaydi, moddalar diffuziya orqali tarqaladi"],
      "Yomg'ir chuvalchangida qon faqat tomirlar ichida harakatlanadi, ya'ni qon aylanish sistemasi yopiq. Qonni orqa qon tomiri va qizilo'ngach atrofidagi halqa tomirlar («halqa yuraklar») qisqarib haydaydi, alohida kamerali yurak yo'q. Ochiq qon aylanish sistemasi bo'g'imoyoqlilar va molyuskalarga xos."),
    mc(Z, 3, "Ichki urug'lanish, quruqlikda pishiq qobiqli tuxum qo'yish, o'zgaruvchan tana harorati va muguz tangachalar bilan qoplangan teri qaysi sinfga xos?",
      ['Sudralib yuruvchilar', 'Suvda hamda quruqlikda yashovchilar', 'Qushlar', 'Baliqlar'],
      "Sudralib yuruvchilar quruqlikda ko'payishga moslashgan: urug'lanish ichki, tuxumi zaxira oziqqa boy va pishiq qobiq bilan o'ralgan. Terisi quruq, muguz tangachalar bilan qoplangan, tana harorati esa tashqi muhitga bog'liq. Qushlar issiqqonli va pat bilan qoplangan; baqalar suvga tuxum qo'yadi va terisi shilimshiq."),
    mc(Z, 3, "Exinokokk (exinokokk tasmasimon chuvalchangi) hayot siklida odam qanday xo'jayin hisoblanadi?",
      ["Odam oraliq xo'jayin, asosiy xo'jayin — it", "Odam asosiy xo'jayin, oraliq xo'jayin — it", "Odam asosiy xo'jayin, oraliq xo'jayin — qo'y", "Odam oraliq xo'jayin, asosiy xo'jayin — qoramol"],
      "Voyaga yetgan exinokokk it, bo'ri kabi yirtqichlarning ichagida yashaydi — ular asosiy xo'jayindir. Odam yoki qo'y tuxumni yutib yuborsa, ularning jigari va o'pkasida lichinka pufagi rivojlanadi, ya'ni ular oraliq xo'jayin bo'ladi. Shu sababli odam it bilan muloqotdan keyin qo'lini yuvishi muhim."),
    mc(Z, 3, "Asalari oilasida erkak arilar (trutenlar) qanday hosil bo'ladi?",
      ["Urug'lanmagan tuxumdan (partenogenez), ularning hujayralari gaploid", "Urug'langan tuxumdan, ularning hujayralari diploid", "Ishchi arilar qo'ygan urug'langan tuxumdan, ular diploid", "Ona ari lichinkasini maxsus oziq bilan boqishdan, ular gaploid"],
      "Ona ari urug'langan tuxumdan diploid urg'ochi arilarni (ishchi ari va ona ari), urug'lanmagan tuxumdan esa erkak arilarni hosil qiladi. Urug'lanmagan tuxumdan rivojlanish partenogenez deyiladi, shuning uchun trutenlar gaploid. Lichinkani «qirollik suti» bilan boqish ona ari yetishtirishga tegishli."),
    sh(Z, 3, "Uy pashshasida nechta qanot bo'ladi? Javobni butun son ko'rinishida yozing.",
      '2',
      "Uy pashshasi ikki qanotlilar turkumiga mansub: unda faqat bir juft, ya'ni 2 ta parda qanot bor. Ikkinchi juft qanot kichik to'g'nag'ichsimon tuzilmalarga (muvozanat saqlovchi g'o'ng'iroqchalarga) aylangan. Javob: 2."),
    sh(Z, 3, "Bezgak plazmodiysining jinsiy ko'payishi qaysi hayvon organizmida o'tadi (u parazitning asosiy xo'jayini hisoblanadi)? Hayvon nomini yozing.",
      ['anofeles', 'anofeles chivini', 'bezgak chivini', 'chivin', 'anopheles', 'anofeles chivinlari', 'urgochi anofeles chivini', "urg'ochi anofeles chivini", 'bezgak chivinlari'],
      "Bezgak plazmodiysi odam organizmida jinssiz yo'l bilan (eritrotsitlarda) ko'payadi, shuning uchun odam oraliq xo'jayin. Plazmodiyning jinsiy ko'payishi bezgak (anofeles) chivinining organizmida boradi, demak u asosiy xo'jayin hisoblanadi. Javob: anofeles chivini."),
  ]),

  // ─────────────────── Odam anatomiyasi va fiziologiyasi ───────────────────
  practice(O, 1, 7110, [
    mc(O, 1, "Qonning qaysi hujayralari kislorod tashiydi?",
      ['Eritrotsitlar', 'Leykotsitlar', 'Trombotsitlar', 'Limfotsitlar'],
      "Eritrotsitlar tarkibidagi gemoglobin o'pkada kislorodni biriktirib, uni to'qimalarga yetkazadi. Leykotsitlar (shu jumladan limfotsitlar) organizmni mikroblardan himoya qiladi, trombotsitlar esa qon ivishida qatnashadi. Javob: eritrotsitlar."),
    mc(O, 1, "Odam skeletidagi eng kichik suyaklar qayerda joylashgan?",
      ["O'rta quloqda (eshitish suyakchalari)", 'Kaft usti suyaklari orasida', "Barmoq falangalarida", "Bosh suyagining yuz qismida"],
      "Odam skeletidagi eng kichik suyaklar — o'rta quloqdagi eshitish suyakchalari: bolg'acha, sandon va uzangi. Ular nog'ora parda tebranishlarini ichki quloqqa uzatadi; uzangi eng kichigi hisoblanadi. Barmoq falangalari va kaft usti suyaklari ulardan ancha katta."),
    mc(O, 1, "Me'da shirasi tarkibida qaysi kislota bo'ladi?",
      ['Xlorid kislota', 'Sulfat kislota', 'Sut kislota', 'Sirka kislota'],
      "Me'da devoridagi bezlar xlorid kislota ishlab chiqaradi. U pepsin fermentini faollashtiradi, oqsillarning bo'kishiga yordam beradi va ovqat bilan tushgan mikroblarni zararsizlantiradi. Javob: xlorid kislota."),
    mc(O, 1, "Adrenalin gormoni qaysi bezda ishlab chiqariladi?",
      ['Buyrak usti bezi', "Me'da osti bezi", 'Qalqonsimon bez', 'Gipofiz'],
      "Adrenalin buyrak usti bezlarining mag'iz qismida ishlab chiqariladi. U xavf va hayajon paytida yurak urishini tezlashtiradi, qon bosimini va qondagi glyukoza miqdorini oshiradi. Me'da osti bezi insulin, qalqonsimon bez tiroksin, gipofiz esa o'sish gormoni va boshqa gormonlarni ishlab chiqaradi."),
    mc(O, 1, "Kichik qon aylanish doirasi yurakning qaysi bo'limidan boshlanadi?",
      ["O'ng qorinchadan", 'Chap qorinchadan', "O'ng bo'lmachadan", "Chap bo'lmachadan"],
      "Kichik qon aylanish doirasi o'ng qorinchadan o'pka arteriyasi bilan boshlanadi va venoz qonni o'pkaga olib boradi. O'pkada arterial qonga aylangan qon o'pka venalari orqali chap bo'lmachaga qaytadi. Katta qon aylanish doirasi esa chap qorinchadan boshlanadi."),
    mc(O, 1, "Buyrakning tuzilish va funksional birligi nima?",
      ['Nefron', 'Neyron', 'Alveola', 'Sinaps'],
      "Har bir buyrakda millionga yaqin nefron bo'lib, ularda qon filtrlanadi va siydik hosil bo'ladi. Neyron nerv to'qimasining, alveola o'pkaning tuzilish birligi, sinaps esa neyronlar orasidagi tutashuv joyidir. Javob: nefron."),
    mc(O, 1, "Ko'zning to'r pardasidagi yorug'likni qabul qiluvchi retseptor hujayralar qaysilar?",
      ['Tayoqchalar va kolbachalar', 'Kiprikli epiteliy hujayralari', 'Silliq muskul hujayralari', 'Eritrotsitlar va leykotsitlar'],
      "To'r pardada ikki xil fotoretseptor bor: tayoqchalar g'ira-shira yorug'likda ko'rishni, kolbachalar esa rangni ajratishni ta'minlaydi. Ulardan qo'zg'alish ko'ruv nervi orqali bosh miya po'stlog'ining ensa bo'lagiga boradi. Javob: tayoqchalar va kolbachalar."),
    mc(O, 1, "Organizmda C vitamini yetishmasa qaysi kasallik rivojlanadi?",
      ['Singa (skorbut)', 'Raxit', "Shapko'rlik", 'Beri-beri'],
      "C vitamini (askorbin kislota) yetishmasa milklar qonaydi, tishlar qimirlaydi — bu singa (skorbut) kasalligidir. Raxit D vitamini, shapko'rlik A vitamini, beri-beri esa $\\text{B}_1$ vitamini yetishmasligida kelib chiqadi. Javob: singa."),
    sh(O, 1, "Voyaga yetgan odamda doimiy tishlar to'liq bo'lsa, ularning soni nechta bo'ladi? Javobni butun son ko'rinishida yozing.",
      '32',
      "Voyaga yetgan odamning har bir jag'ida 16 tadan doimiy tish bo'ladi: 4 ta kurak, 2 ta qoziq, 4 ta kichik oziq va 6 ta katta oziq tish. Ikkala jag'da jami 16 · 2 = 32 ta tish. Sut tishlari esa 20 ta bo'ladi."),
    sh(O, 1, "Qonning suyuq qismi (hujayralardan tashqari qismi) qanday ataladi? Bitta so'z bilan yozing.",
      ['plazma', 'qon plazmasi', 'plazmasi'],
      "Qon suyuq qism — plazma va shaklli elementlardan (eritrotsit, leykotsit, trombotsit) iborat. Plazma qon hajmining taxminan 55–60% ini tashkil etadi, uning asosiy qismi suv, qolgani oqsillar, tuzlar va boshqa moddalardir. Javob: plazma."),
  ]),

  practice(O, 2, 7111, [
    mc(O, 2, "IV (AB) qon guruhiga xos belgini toping.",
      ["Eritrotsitlarda A va B agglyutinogenlar bor, plazmada agglyutininlar yo'q", "Eritrotsitlarda agglyutinogenlar yo'q, plazmada α va β agglyutininlar bor", "Eritrotsitlarda faqat A agglyutinogen, plazmada β agglyutinin bor", "Eritrotsitlarda faqat B agglyutinogen, plazmada α agglyutinin bor"],
      "Qon guruhi eritrotsitlardagi agglyutinogenlar (A, B) va plazmadagi agglyutininlar (α, β) bilan aniqlanadi. IV guruhda eritrotsitlarda A va B agglyutinogenlar bor, plazmada esa agglyutininlar bo'lmaydi. Ikkinchi qator I guruhga, uchinchisi II guruhga, to'rtinchisi III guruhga xos."),
    mc(O, 2, "Yurak sikli 0,8 s davom etadi. Uning qaysi qismi qorinchalar qisqarishiga (sistolasiga) to'g'ri keladi?",
      ['0,3 s', '0,1 s', '0,4 s', '0,7 s'],
      "Yurak siklida avval bo'lmachalar qisqaradi (0,1 s), so'ng qorinchalar qisqaradi (0,3 s), keyin umumiy dam olish — diastola (0,4 s) keladi. 0,1 + 0,3 + 0,4 = 0,8 s. Demak, qorinchalar sistolasi 0,3 s davom etadi."),
    mc(O, 2, "Me'dada oqsillarni parchalaydigan ferment qaysi?",
      ['Pepsin', 'Amilaza', 'Maltaza', 'Lipaza'],
      "Pepsin me'da shirasidagi xlorid kislota ta'sirida faollashadi va oqsillarni polipeptidlargacha parchalaydi. Amilaza va maltaza uglevodlarni, lipaza esa yog'larni parchalaydi. Javob: pepsin."),
    mc(O, 2, "Yog'larni emulsiyalaydigan o't (safro) qayerda hosil bo'ladi?",
      ['Jigarda', "O't pufagida", "Me'da osti bezida", 'Ingichka ichakda'],
      "O't jigar hujayralarida uzluksiz hosil bo'ladi va o't pufagida to'planib, quyuqlashadi. Ovqat hazm qilish vaqtida u o'n ikki barmoq ichakka quyiladi va yog'larni mayda tomchilarga ajratadi (emulsiyalaydi). O't pufagi o'tni faqat saqlaydi, uni ishlab chiqarmaydi."),
    mc(O, 2, "Bolalik davrida gipofiz o'sish gormonini ortiqcha ishlab chiqarsa qanday holat kuzatiladi?",
      ['Gigantizm', 'Pakanalik', 'Qandli diabet', 'Bazedov kasalligi'],
      "Gipofizning o'sish gormoni (somatotropin) bolalikda ortiqcha bo'lsa, bo'y haddan tashqari o'sib, gigantizm rivojlanadi. Bu gormon yetishmasa — pakanalik kuzatiladi. Qandli diabet insulin yetishmasligi, Bazedov kasalligi esa qalqonsimon bez faoliyati kuchayishi bilan bog'liq."),
    mc(O, 2, "Shartsiz reflekslarga xos belgini ko'rsating.",
      ["Tug'ma bo'lib, nasldan naslga o'tadi va turning barcha vakillarida bir xil", "Hayot davomida orttiriladi va individual bo'ladi", "Bosh miya po'stlog'ida vaqtincha bog'lanish hosil bo'lishi bilan yuzaga keladi", "Mustahkamlanmasa, asta-sekin so'nib boradi"],
      "Shartsiz reflekslar tug'ma bo'lib, irsiyat orqali o'tadi, doimiy va turga xos; ularga so'lak ajralishi, ko'z qorachig'ining torayishi, emish refleksi kiradi. Hayot davomida orttirilishi, po'stloqda vaqtincha bog'lanish hosil bo'lishi va mustahkamlanmasa so'nishi shartli reflekslarga xos. Bu reflekslarni I. P. Pavlov o'rgangan."),
    mc(O, 2, "Eshitish retseptorlari quloqning qaysi qismida joylashgan?",
      ["Ichki quloq chig'anog'idagi Korti organida", "O'rta quloqdagi eshitish suyakchalarida", 'Ichki quloqning yarim doira kanallarida', "Tashqi quloqdagi nog'ora pardada"],
      "Tovush to'lqini nog'ora pardani tebratadi, tebranish eshitish suyakchalari orqali ichki quloqqa uzatiladi. Chig'anoq ichidagi Korti organining tukli retseptor hujayralari bu tebranishni nerv impulsiga aylantiradi. Yarim doira kanallari esa muvozanat (vestibulyar) apparatiga tegishli."),
    mc(O, 2, "Nafas olish markazi markaziy nerv sistemasining qaysi qismida joylashgan?",
      ['Uzunchoq miyada', 'Miyachada', "O'rta miyada", 'Orqa miyada'],
      "Nafas olish markazi uzunchoq miyada joylashgan; u qondagi karbonat angidrid miqdoriga javoban nafas olish va chiqarishni ritmik boshqaradi. Uzunchoq miyada yurak-tomir faoliyati markazlari ham bor. Miyacha harakatlar muvofiqligini (koordinatsiyasini) boshqaradi."),
    sh(O, 2, "Odamda nafas havosi 500 ml, qo'shimcha (zaxira) nafas olish havosi 1500 ml, zaxira nafas chiqarish havosi 1500 ml. O'pkaning tiriklik sig'imini toping (ml da).",
      '3500',
      "O'pkaning tiriklik sig'imi — eng chuqur nafas olgandan keyin chiqarish mumkin bo'lgan eng ko'p havo hajmi. U nafas havosi, zaxira nafas olish havosi va zaxira nafas chiqarish havosining yig'indisiga teng: 500 + 1500 + 1500 = 3500 ml. Qoldiq havo bu sig'imga kirmaydi."),
    sh(O, 2, "Odamda necha juft qovurg'a bor? Javobni butun son ko'rinishida yozing.",
      '12',
      "Odamda 12 juft qovurg'a bo'lib, ular 12 ta ko'krak umurtqasiga birikadi. Yuqoridagi 7 jufti to'sh suyagiga bevosita (chin qovurg'alar), keyingi 3 jufti tog'aylari orqali (soxta qovurg'alar) birikadi, oxirgi 2 jufti esa erkin tugaydi. Javob: 12."),
  ]),

  practice(O, 3, 7112, [
    mc(O, 3, "ABO tizimi bo'yicha II (A) qon guruhli odamga qaysi guruh qonlarini quyish mumkin?",
      ['I va II guruh', 'Faqat IV guruh', 'II va IV guruh', 'I, II va III guruh'],
      "Qon quyishda donor eritrotsitlaridagi agglyutinogen retsipiyent plazmasidagi mos agglyutinin bilan uchrashmasligi kerak. II guruh plazmasida β agglyutinin bor, shuning uchun B agglyutinogenli qonni (III va IV guruh) quyib bo'lmaydi. I guruh eritrotsitlarida agglyutinogen yo'q, II guruhda esa faqat A bor — ikkalasi ham mos keladi."),
    mc(O, 3, "Yurak daqiqasiga 75 marta qisqaradi, har bir qisqarishda chap qorincha aortaga 70 ml qon haydaydi. Chap qorincha 1 daqiqada aortaga qancha qon haydaydi?",
      ['5250 ml', '10500 ml', '4200 ml', '2625 ml'],
      "Daqiqalik hajm = sistolik hajm · yurak qisqarishlari soni: 70 · 75 = 5250 ml. O'ng qorincha ham shuncha qonni o'pka arteriyasiga haydaydi, lekin savol faqat chap qorincha haqida, shuning uchun 10500 ml noto'g'ri. Javob: 5250 ml (taxminan 5,25 litr)."),
    mc(O, 3, "O'pka venalari orqali qanday qon yurakning qaysi bo'limiga keladi?",
      ["Arterial qon chap bo'lmachaga", "Venoz qon o'ng bo'lmachaga", "Arterial qon o'ng bo'lmachaga", "Venoz qon chap bo'lmachaga"],
      "Venalar qonni yurakka olib keladigan tomirlardir, lekin ulardagi qon har doim venoz bo'lavermaydi. O'pkada kislorodga to'yingan arterial qon o'pka venalari orqali chap bo'lmachaga quyiladi. Venoz qon esa kovak venalar orqali o'ng bo'lmachaga keladi."),
    mc(O, 3, "Sog'lom odamda bir sutkada taxminan qancha birlamchi va ikkilamchi siydik hosil bo'ladi?",
      ['150–180 l birlamchi, 1,5 l atrofida ikkilamchi', '1,5 l atrofida birlamchi, 150–180 l ikkilamchi', '15–18 l birlamchi, 1,5 l atrofida ikkilamchi', '150–180 l birlamchi, 15–18 l ikkilamchi'],
      "Nefron kapsulasida qon plazmasi filtrlanib, bir sutkada 150–180 l birlamchi siydik hosil bo'ladi. Buyrak kanalchalarida suv, glyukoza, aminokislotalar va kerakli tuzlarning asosiy qismi qayta so'riladi. Natijada sutkasiga atigi 1,5 l atrofida ikkilamchi siydik ajraladi."),
    mc(O, 3, "Qalqonsimon oldi bezlari gormoni (paratgormon) yetishmasa organizmda nima kuzatiladi?",
      ['Qonda kalsiy kamayib, muskullarning tirishishi', "Qonda glyukoza ortib, qandli diabet rivojlanishi", "Bo'y o'sishining to'xtashi, pakanalik", "Modda almashinuvining kuchayishi, ko'zning chaqchayishi"],
      "Paratgormon qondagi kalsiy miqdorini boshqaradi. U yetishmasa qonda kalsiy kamayadi, nerv-muskul qo'zg'aluvchanligi oshib, muskullarda tirishish (talvasa) paydo bo'ladi. Qandli diabet insulin, pakanalik o'sish gormoni yetishmasligi bilan, modda almashinuvining kuchayishi esa qalqonsimon bez giperfunksiyasi bilan bog'liq."),
    mc(O, 3, "Simpatik nerv sistemasi qo'zg'alganda qanday o'zgarishlar sodir bo'ladi?",
      ["Yurak qisqarishi tezlashadi, ko'z qorachig'i kengayadi, ichak peristaltikasi susayadi", "Yurak qisqarishi sekinlashadi, ko'z qorachig'i torayadi, ichak peristaltikasi kuchayadi", "Yurak qisqarishi tezlashadi, ko'z qorachig'i torayadi, ichak peristaltikasi kuchayadi", "Yurak qisqarishi sekinlashadi, ko'z qorachig'i kengayadi, so'lak ajralishi kuchayadi"],
      "Simpatik nerv sistemasi organizmni zo'riqishga tayyorlaydi: yurak tez va kuchli qisqaradi, ko'z qorachig'i kengayadi, ovqat hazm qilish organlari faoliyati (peristaltika) susayadi. Parasimpatik nerv sistemasi esa teskari ta'sir ko'rsatadi: yurakni sekinlashtiradi, qorachiqni toraytiradi, peristaltikani kuchaytiradi. Faqat birinchi qatordagi barcha o'zgarishlar simpatik ta'sirga mos."),
    mc(O, 3, "Yaqindan ko'ruvchi (miopiya) odamda buyum tasviri qayerda hosil bo'ladi va qanday ko'zoynak tavsiya etiladi?",
      ["To'r parda oldida; botiq (sochuvchi) linzali ko'zoynak", "To'r parda orqasida; botiq (sochuvchi) linzali ko'zoynak", "To'r parda oldida; qavariq (yig'uvchi) linzali ko'zoynak", "To'r parda orqasida; qavariq (yig'uvchi) linzali ko'zoynak"],
      "Miopiyada ko'z soqqasi cho'zinchoq yoki gavhar juda qavariq bo'lgani uchun uzoqdagi buyumlarning tasviri to'r parda oldida hosil bo'ladi. Nurlarni biroz sochib, tasvirni to'r pardaga «surish» uchun botiq (sochuvchi) linzalar ishlatiladi. Uzoqdan ko'rishda (gipermetropiyada) esa tasvir to'r parda orqasida hosil bo'ladi va qavariq linza kerak."),
    mc(O, 3, "Qaysi holatda sun'iy faol immunitet hosil bo'ladi?",
      ['Vaksina yuborilganda', 'Davolovchi zardob yuborilganda', "Ona sutidan bolaga antitelalar o'tganda", "Kasallikni boshdan o'tkazganda"],
      "Vaksinada kuchsizlantirilgan yoki o'ldirilgan mikroblar (yoki ularning zaharsizlantirilgan toksinlari) bo'ladi; organizm ularga javoban antitelalarni o'zi ishlab chiqaradi — bu sun'iy faol immunitet. Zardobda tayyor antitelalar bo'ladi, shuning uchun u sun'iy passiv immunitet beradi. Ona sutidan antitelalar o'tishi tabiiy passiv, kasallikni boshdan o'tkazish esa tabiiy faol immunitetdir."),
    sh(O, 3, "Yurak sikli 0,8 s davom etadi, qorinchalar sistolasi 0,3 s. Yurak 1 daqiqa davomida shu ritmda ishlasa, qorinchalar jami necha sekund qisqargan holatda bo'ladi? Javobni o'nli kasr ko'rinishida yozing (sekundda).",
      '22.5',
      "1 daqiqada yurak sikllari soni: 60 : 0,8 = 75 ta. Har bir siklda qorinchalar 0,3 s qisqaradi. Jami 75 · 0,3 = 22,5 s."),
    sh(O, 3, "Odamning tana massasi 70 kg, qon tana massasining 7% ini tashkil etadi. Qonning zichligini 1 kg/l deb hisoblab, qon hajmini toping (litrda).",
      '4.9',
      "Qon massasi: 70 · 0,07 = 4,9 kg. Zichlik 1 kg/l bo'lgani uchun qon hajmi 4,9 l. Odatda katta yoshdagi odam organizmida 4,5–6 l qon bo'ladi, olingan natija shu oraliqqa mos."),
  ]),
];

export default tests;
