/**
 * Milliy sertifikat — Biologiya: mavzu mashqlari (Genetika, Evolyutsiya, Ekologiya) (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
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

// Shablondagi bu yordamchilar ushbu faylda ishlatilmaydi.
void mcFixed;
void match;
void ab;

const G = 'Genetika';
const E = 'Evolyutsiya';
const K = 'Ekologiya';

const LEVEL = ['oson', "o'rta", 'qiyin'] as const;
const MINUTES = [15, 20, 25] as const;

const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'biologiya',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LEVEL[d - 1]})`,
  minutes: MINUTES[d - 1],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

// ───────────────────────────── Genetika ─────────────────────────────

const genetika1: SeedQuestion[] = [
  mc(G, 1, `Organizmning barcha genlari yig'indisi qanday ataladi?`,
    ['Genotip', 'Fenotip', 'Kariotip', 'Genofond'],
    `Organizmdagi barcha genlar yig'indisi genotip deyiladi. Fenotip — organizmning tashqi va ichki belgilari majmui, kariotip — xromosomalar to'plami, genofond esa butun populyatsiya genlari yig'indisi. Demak, to'g'ri javob — genotip.`),
  mc(G, 1, `Quyidagi genotiplardan qaysi biri ikkala belgi bo'yicha gomozigota hisoblanadi?`,
    ['AAbb', 'AaBB', 'AABb', 'AaBb'],
    `Gomozigota organizmda bir genning ikkala alleli bir xil bo'ladi (AA, aa, BB yoki bb). AAbb da ikkala juft ham bir xil allellardan iborat. AaBB va AABb bitta belgi bo'yicha, AaBb esa ikkala belgi bo'yicha geterozigota.`),
  mc(G, 1, `G. Mendel irsiyat qonuniyatlarini qaysi o'simlik ustida o'tkazgan tajribalari asosida aniqlagan?`,
    ["No'xat", 'Loviya', "Makkajo'xori", "Bug'doy"],
    `G. Mendel o'z tajribalarini no'xat o'simligi ustida o'tkazgan. No'xat o'zidan changlanadi, belgilari aniq farqlanadi va ko'p avlod beradi. Shu sababli u duragaylash tajribalari uchun qulay ob'ekt bo'lgan.`),
  sh(G, 1, `To'liq dominantlikda Aa × aa chatishtirilganda avlodning necha foizi retsessiv belgili bo'ladi? Javobni % belgisisiz, son ko'rinishida yozing.`,
    '50',
    `Aa organizm A va a gametalarini, aa organizm faqat a gametalarini hosil qiladi. Avlodda Aa va aa genotiplari 1 : 1 nisbatda bo'ladi. Demak, retsessiv belgili (aa) avlod 50 % ni tashkil etadi.`),
  mc(G, 1, `Odamda erkak jinsining jinsiy xromosomalari to'plami qaysi?`,
    ['XY', 'XX', 'X0', 'YY'],
    `Odamda ayollar ikkita bir xil jinsiy xromosomaga (XX), erkaklar esa har xil jinsiy xromosomalarga (XY) ega. Shuning uchun erkak jinsi geterogametali hisoblanadi. Demak, erkaklarning jinsiy xromosomalari — XY.`),
  mc(G, 1, `DNK molekulasida adenin qaysi azotli asos bilan komplementar juft hosil qiladi?`,
    ['Timin', 'Sitozin', 'Guanin', 'Urasil'],
    `Komplementarlik qoidasiga ko'ra DNKda adenin timin bilan (2 ta vodorod bog'), guanin esa sitozin bilan (3 ta vodorod bog') juftlashadi. Urasil DNKda emas, RNKda uchraydi. Demak, adeninga timin komplementar.`),
  mc(G, 1, `Odamda gemofiliya (qon ivimasligi) geni qayerda joylashgan?`,
    ['X xromosomada', 'Y xromosomada', '21-juft autosomada', 'Barcha autosomalarda'],
    `Gemofiliya — jinsga bog'liq holda irsiylanadigan retsessiv belgi, uning geni X xromosomada joylashgan. Shuning uchun bu kasallik asosan erkaklarda uchraydi, ayollar esa ko'pincha faqat tashuvchi bo'ladi.`),
  mc(G, 1, `AA × aa chatishtirilganda birinchi avlodning (F1) hammasi Aa bo'lib, bir xil fenotipga ega bo'ldi. Bu qaysi qonunning namoyon bo'lishi?`,
    ['Mendelning birinchi avlod duragaylarining bir xilligi qonuni', 'Mendelning belgilarning ajralish qonuni', 'Mendelning belgilarning mustaqil irsiylanish qonuni', 'Morganning birikkan irsiylanish qonuni'],
    `Ikki gomozigota ota-ona chatishtirilganda F1 duragaylarining hammasi bir xil bo'lishi Mendelning birinchi qonuni — birinchi avlod duragaylarining bir xilligi qonuni deyiladi. Ajralish (ikkinchi qonun) F2 da kuzatiladi, mustaqil irsiylanish esa diduragay chatishtirishga taalluqli.`),
  sh(G, 1, `Odamning somatik hujayralarida nechta xromosoma bo'ladi? Javobni butun son ko'rinishida yozing.`,
    '46',
    `Odamning somatik hujayralari diploid (2n) xromosomalar to'plamiga ega. Ular 22 juft autosoma va 1 juft jinsiy xromosomadan, ya'ni 23 juftdan iborat. Demak, somatik hujayrada 46 ta xromosoma bor.`),
  mc(G, 1, `Genotip o'zgarmagan holda tashqi muhit ta'sirida yuzaga keladigan va nasldan naslga o'tmaydigan o'zgaruvchanlik qanday ataladi?`,
    ['Modifikatsion', 'Mutatsion', 'Kombinativ', 'Korrelyativ'],
    `Tashqi muhit ta'sirida genotip o'zgarmagan holda fenotipning reaksiya normasi doirasida o'zgarishi modifikatsion o'zgaruvchanlik deyiladi. U nasldan naslga o'tmaydi. Mutatsion va kombinativ o'zgaruvchanlik esa genotip o'zgarishi bilan bog'liq.`),
];

const genetika2: SeedQuestion[] = [
  mc(G, 2, `To'liq dominantlikda ikkita geterozigota organizm (Aa × Aa) chatishtirilganda avlodda fenotip bo'yicha qanday ajralish kuzatiladi?`,
    ['3 : 1', '1 : 2 : 1', '1 : 1', '9 : 3 : 3 : 1'],
    `Aa × Aa chatishtirishda genotiplar AA : Aa : aa = 1 : 2 : 1 nisbatda bo'ladi. To'liq dominantlikda AA va Aa bir xil (dominant) fenotipga ega. Shuning uchun fenotip bo'yicha ajralish 3 : 1 bo'ladi.`),
  mc(G, 2, `Namozshomgulda qizil gulli (AA) va oq gulli (aa) o'simliklar chatishtirilganda F1 da pushti gulli o'simliklar olindi. F1 duragaylari o'zaro chatishtirilsa, F2 da fenotip bo'yicha qanday nisbat kuzatiladi?`,
    ['1 : 2 : 1', '3 : 1', '1 : 1', '9 : 3 : 3 : 1'],
    `F1 ning pushti rangda bo'lishi chala dominantlikni ko'rsatadi. Aa × Aa chatishtirishda AA (qizil) : Aa (pushti) : aa (oq) = 1 : 2 : 1 bo'ladi. Chala dominantlikda har bir genotip alohida fenotipga ega, shuning uchun fenotip nisbati ham 1 : 2 : 1.`),
  mc(G, 2, `Dominant fenotipli organizmning genotipini (AA yoki Aa ekanligini) aniqlash uchun u qanday organizm bilan chatishtiriladi?`,
    ['Retsessiv gomozigota (aa) bilan', 'Dominant gomozigota (AA) bilan', 'Geterozigota (Aa) bilan', "O'z-o'zidan changlantirilib"],
    `Genotipni aniqlash uchun tahliliy chatishtirish o'tkaziladi: tekshiriladigan organizm retsessiv gomozigota (aa) bilan chatishtiriladi. Agar avlodning hammasi dominant fenotipli bo'lsa, organizm AA, agar 1 : 1 ajralish kuzatilsa, Aa bo'ladi.`),
  sh(G, 2, `Genlari turli juft xromosomalarda joylashgan AaBbCc genotipli organizm necha xil gameta hosil qiladi? Javobni butun son ko'rinishida yozing.`,
    '8',
    `Gametalar xillari soni $2^n$ formula bilan topiladi, bunda $n$ — geterozigota juftlar soni. AaBbCc da uchta juft geterozigota, shuning uchun $2^3 = 8$. Demak, organizm 8 xil gameta (ABC, ABc, AbC, Abc, aBC, aBc, abC, abc) hosil qiladi.`),
  mc(G, 2, `Otasi II qon guruhli gomozigota ($I^A I^A$), onasi III qon guruhli gomozigota ($I^B I^B$). Ularning farzandlari qaysi qon guruhiga ega bo'ladi?`,
    ['Faqat IV guruh', 'II yoki III guruh', 'Faqat I guruh', 'II, III yoki IV guruh'],
    `Otadan faqat $I^A$, onadan faqat $I^B$ gametalari o'tadi. Shuning uchun barcha farzandlar $I^A I^B$ genotipga ega bo'ladi. $I^A$ va $I^B$ allellari kodominant, ya'ni ikkalasi ham namoyon bo'ladi, demak farzandlar faqat IV qon guruhli bo'ladi.`),
  mc(G, 2, `DNK zanjirlaridan birining qismi quyidagicha: A–G–T–C–C–A. Unga komplementar ikkinchi zanjir qismini toping.`,
    ['T–C–A–G–G–T', 'U–C–A–G–G–U', 'T–G–A–C–C–T', 'A–G–T–C–C–A'],
    `DNKda A–T va G–C juftlari hosil bo'ladi. Har bir nukleotidni komplementari bilan almashtiramiz: A→T, G→C, T→A, C→G, C→G, A→T. Natijada ikkinchi zanjir T–C–A–G–G–T bo'ladi; urasil faqat RNKda uchraydi.`),
  sh(G, 2, `DNK molekulasidagi nukleotidlarning 20 % i adeninli. Sitozinli nukleotidlar necha foizni tashkil etadi? Javobni % belgisisiz, son ko'rinishida yozing.`,
    '30',
    `Chargaff qoidasiga ko'ra A = T va G = C. Adenin 20 % bo'lsa, timin ham 20 %, birgalikda 40 %. Qolgan 60 % guanin va sitozinga teng bo'linadi. Demak, sitozin 30 %.`),
  mc(G, 2, `Daltonizm X xromosomaga birikkan retsessiv belgi. Tashuvchi ayol ($X^D X^d$) sog'lom erkakka ($X^D Y$) turmushga chiqdi. Bu oilada tug'iladigan o'g'il bolalar orasida daltoniklar necha foiz bo'lishi mumkin?`,
    ['50 %', '25 %', '0 %', '100 %'],
    `O'g'il bolalar X xromosomani onadan, Y xromosomani otadan oladi. Ona $X^D$ va $X^d$ gametalarini teng ehtimollik bilan beradi, shuning uchun o'g'illar $X^D Y$ yoki $X^d Y$ bo'ladi. Demak, o'g'il bolalarning 50 % i daltonik bo'lishi mumkin (25 % — barcha farzandlarga nisbatan hisoblangan qiymat).`),
  mc(G, 2, `Axborot RNK (mRNK) dagi kodon UGC bo'lsa, unga mos keladigan transport RNK (tRNK) antikodoni qaysi?`,
    ['ACG', 'UGC', 'TGC', 'GCA'],
    `Antikodon kodonga komplementar bo'ladi, RNKda esa adeninga urasil, guaninga sitozin juft bo'ladi. U→A, G→C, C→G almashtirib ACG ni olamiz. RNKda timin bo'lmaydi, shuning uchun TGC varianti noto'g'ri.`),
  mc(G, 2, `Bitta xromosomada joylashgan genlarning birgalikda irsiylanishi qanday ataladi?`,
    ['Birikkan irsiylanish', 'Mustaqil irsiylanish', 'Krossingover', 'Chala dominantlik'],
    `T. Morgan bir xromosomada joylashgan genlar birgalikda, birikkan holda irsiylanishini aniqlagan. Bunday genlar birikish guruhini hosil qiladi. Krossingover esa bu birikishni buzuvchi jarayon, mustaqil irsiylanish turli xromosomalardagi genlarga xos.`),
];

const genetika3: SeedQuestion[] = [
  sh(G, 3, `To'liq dominantlikda va genlar turli xromosomalarda joylashganda AaBb × Aabb chatishtirilgan. Avlodning necha foizi ikkala belgi bo'yicha dominant fenotipga ega bo'ladi? Javobni % belgisisiz, o'nli kasr ko'rinishida yozing.`,
    '37.5',
    `Har bir belgini alohida ko'ramiz: Aa × Aa da dominant fenotip ehtimoli $\\frac{3}{4}$, Bb × bb da esa $\\frac{1}{2}$. Belgilar mustaqil irsiylangani uchun ehtimollar ko'paytiriladi: $\\frac{3}{4} \\cdot \\frac{1}{2} = \\frac{3}{8}$. Bu 37,5 % ga teng.`),
  mc(G, 3, `Rang belgisi chala dominantlik bilan (AA — qizil, Aa — pushti, aa — oq), bo'y belgisi to'liq dominantlik bilan (B — baland, b — past) irsiylanadi; genlar turli xromosomalarda. AaBb × AaBb chatishtirilganda avlodda nechta fenotip sinfi hosil bo'ladi?`,
    ['6', '4', '9', '8'],
    `Rang bo'yicha chala dominantlikda Aa × Aa uchta fenotip beradi (qizil, pushti, oq). Bo'y bo'yicha Bb × Bb to'liq dominantlikda ikkita fenotip beradi (baland, past). Fenotip sinflari soni $3 \\cdot 2 = 6$ ga teng; 9 — genotiplar soni, 4 — to'liq dominantlikdagi holat.`),
  sh(G, 3, `Qo'sh zanjirli DNK fragmentida jami 600 ta nukleotid bor, ulardan 180 tasi guaninli. Shu fragmentda ikki zanjir orasida nechta vodorod bog' bor? Javobni butun son ko'rinishida yozing.`,
    '780',
    `G = C = 180, demak G va C birgalikda 360 ta. A + T = 600 − 360 = 240, A = T = 120. A–T juftlari orasida 2 tadan, G–C juftlari orasida 3 tadan vodorod bog' bo'ladi: $120 \\cdot 2 + 180 \\cdot 3 = 240 + 540 = 780$.`),
  sh(G, 3, `Oqsil molekulasi 150 ta aminokislotadan iborat. Shu oqsilni kodlovchi gen qismida (qo'sh zanjirli DNK, stop-kodon va intronlar hisobga olinmaydi) nechta nukleotid bor? Javobni butun son ko'rinishida yozing.`,
    '900',
    `Har bir aminokislotani bitta triplet, ya'ni 3 ta nukleotid kodlaydi. Kodlovchi zanjirda $150 \\cdot 3 = 450$ ta nukleotid bo'ladi. DNK qo'sh zanjirli bo'lgani uchun umumiy soni $450 \\cdot 2 = 900$ ta.`),
  mc(G, 3, `II qon guruhli ota va III qon guruhli onaning birinchi farzandi I qon guruhli bo'ldi. Bu oilada keyingi farzandning IV qon guruhli bo'lish ehtimoli qancha?`,
    ['25 %', '50 %', '0 %', '75 %'],
    `I guruhli farzand ($I^0 I^0$) tug'ilgani uchun ikkala ota-ona ham $I^0$ allelini tashiydi: ota $I^A I^0$, ona $I^B I^0$. Ularning farzandlari $I^A I^B$, $I^A I^0$, $I^B I^0$, $I^0 I^0$ genotiplariga teng ehtimollik bilan ega bo'ladi. Demak, IV guruh ($I^A I^B$) ehtimoli $\\frac{1}{4}$, ya'ni 25 %.`),
  mc(G, 3, `Otasi gemofiliya bilan kasallangan, o'zi sog'lom ayol gemofiliyali erkakka turmushga chiqdi. Bu oilada tug'iladigan qiz farzandlarning necha foizi gemofiliyali bo'lishi mumkin?`,
    ['50 %', '0 %', '25 %', '100 %'],
    `Ayol sog'lom, lekin otasidan $X^h$ ni olgan, demak u tashuvchi: $X^H X^h$. Erkak $X^h Y$, u barcha qizlariga $X^h$ beradi. Qizlar $X^H X^h$ (sog'lom tashuvchi) yoki $X^h X^h$ (kasal) bo'ladi, shuning uchun qizlarning 50 % i gemofiliyali bo'lishi mumkin.`),
  mc(G, 3, `A va B genlari bitta xromosomada joylashgan, ular orasidagi masofa 12 morganidaga (12 % krossingover) teng. $\\frac{AB}{ab}$ genotipli organizm hosil qiladigan gametalarning necha foizi Ab tipida bo'ladi?`,
    ['6 %', '12 %', '44 %', '25 %'],
    `Krossingover natijasida 12 % rekombinant gametalar hosil bo'ladi, ular ikki xil: Ab va aB. Ular teng miqdorda bo'lgani uchun Ab gametalar $12 : 2 = 6$ % ni tashkil etadi. Krossingoversiz gametalar AB va ab esa 44 % dan bo'ladi.`),
  mc(G, 3, `Uzunligi 68 nm bo'lgan qo'sh zanjirli DNK fragmentidagi nukleotidlarning 30 % i adeninli. Bu fragmentda nechta guaninli nukleotid bor? (Qo'shni nukleotidlar orasidagi masofa 0,34 nm.)`,
    ['80', '40', '120', '60'],
    `Fragmentdagi nukleotid juftlari soni $68 : 0{,}34 = 200$, demak jami nukleotidlar $200 \\cdot 2 = 400$ ta. Adenin 30 % bo'lsa, timin ham 30 %, guanin va sitozin esa $(100 - 60) : 2 = 20$ % dan. Guaninli nukleotidlar $400 \\cdot 0{,}2 = 80$ ta.`),
  mc(G, 3, `Oqsilning molekulyar massasi 11 000 ga teng. Bir aminokislotaning o'rtacha massasi 110, bir nukleotidniki 345 deb olinsa, shu oqsilni kodlovchi gen qismining (qo'sh zanjirli DNK) massasini toping.`,
    ['207 000', '103 500', '34 500', '69 000'],
    `Oqsildagi aminokislotalar soni $11\\,000 : 110 = 100$. Ularni bitta zanjirdagi $100 \\cdot 3 = 300$ ta nukleotid kodlaydi, qo'sh zanjirda esa 600 ta nukleotid bor. Gen massasi $600 \\cdot 345 = 207\\,000$ ga teng (103 500 — faqat bitta zanjir massasi).`),
  mc(G, 3, `Xushbo'y no'xatda gul rangi ikki juft nooallel genning komplementar ta'siri bilan belgilanadi: faqat A_B_ genotiplilar binafsha, qolganlari oq gulli. AaBb × AaBb chatishtirilib, F2 da 1600 ta o'simlik olindi. Ulardan nechtasi oq gulli bo'ladi?`,
    ['700', '900', '100', '300'],
    `Diduragay chatishtirishda A_B_ genotiplar $\\frac{9}{16}$ qismni, qolgan A_bb, aaB_ va aabb genotiplar birgalikda $\\frac{7}{16}$ qismni tashkil etadi. Komplementar ta'sirda fenotip nisbati 9 : 7 bo'ladi. Oq gullilar $1600 \\cdot \\frac{7}{16} = 700$ ta.`),
];

// ──────────────────────────── Evolyutsiya ────────────────────────────

const evolyutsiya1: SeedQuestion[] = [
  mc(E, 1, `«Turlarning paydo bo'lishi» (1859) asarining muallifi kim?`,
    ['Ch. Darvin', 'J.B. Lamark', 'K. Linney', 'A.N. Seversov'],
    `«Turlarning tabiiy tanlanish yo'li bilan paydo bo'lishi» asari 1859-yilda Ch. Darvin tomonidan nashr etilgan. Unda evolyutsiyaning harakatlantiruvchi kuchlari — irsiy o'zgaruvchanlik, yashash uchun kurash va tabiiy tanlanish asoslab berilgan. J.B. Lamark esa birinchi evolyutsion ta'limot muallifi.`),
  mc(E, 1, `Evolyutsiyaning elementar (eng kichik) birligi nima hisoblanadi?`,
    ['Populyatsiya', 'Tur', 'Individ', 'Biogeotsenoz'],
    `Evolyutsion o'zgarishlar alohida individda emas, populyatsiyada sodir bo'ladi: populyatsiyaning genofondi avlodlar davomida o'zgaradi. Shuning uchun populyatsiya evolyutsiyaning elementar birligi hisoblanadi. Tur esa bir nechta populyatsiyalardan tashkil topadi.`),
  mc(E, 1, `Quyidagilardan qaysi biri gomologik a'zolarga misol bo'ladi?`,
    ["Odamning qo'li va ko'rshapalakning qanoti", 'Kapalakning qanoti va qushning qanoti', "Ko'rshapalakning qanoti va ninachining qanoti", "Krotning oldingi oyog'i va buzoqboshining oldingi oyog'i"],
    `Gomologik a'zolar kelib chiqishi va tuzilish rejasi bir xil, lekin har xil vazifani bajarishi mumkin. Odamning qo'li va ko'rshapalakning qanoti sutemizuvchilarning oldingi oyog'idan kelib chiqqan. Hasharot qanoti bilan qush qanoti, krot va buzoqboshi oyoqlari esa analogik a'zolardir.`),
  mc(E, 1, `Quyidagilardan qaysi biri odamdagi rudiment a'zoga misol?`,
    ["Ko'richakning chuvalchangsimon o'simtasi (appendiks)", "Ko'p emchaklilik", "Dumli tug'ilish", 'Butun tananing qalin tuk bilan qoplanishi'],
    `Rudimentlar evolyutsiya jarayonida o'z vazifasini yo'qotgan, lekin barcha odamlarda saqlanib qolgan a'zolardir; appendiks shunga misol. Ko'p emchaklilik, dumli tug'ilish va qalin tuk qoplami esa ajdodlar belgilarining ayrim odamlarda qaytadan namoyon bo'lishi — atavizmlardir.`),
  mc(E, 1, `Arxeopteriks qaysi hayvonlar guruhlari orasidagi oraliq shakl hisoblanadi?`,
    ['Sudralib yuruvchilar va qushlar', 'Baliqlar va suvda hamda quruqlikda yashovchilar', 'Qushlar va sutemizuvchilar', 'Suvda hamda quruqlikda yashovchilar va sudralib yuruvchilar'],
    `Arxeopteriksda qushlarga xos belgilar (pat, qanot) bilan birga sudralib yuruvchilarga xos belgilar (jag'larida tishlar, uzun dum umurtqalari, qanotida tirnoqli barmoqlar) bo'lgan. Shuning uchun u sudralib yuruvchilar va qushlar orasidagi oraliq shakl, ya'ni paleontologik dalil hisoblanadi.`),
  sh(E, 1, `Ch. Darvin yashash uchun kurashning nechta asosiy shaklini ajratgan? Javobni butun son ko'rinishida yozing.`,
    '3',
    `Ch. Darvin yashash uchun kurashning uchta shaklini ajratgan: tur ichidagi kurash, turlararo kurash va noqulay tabiiy sharoitga qarshi kurash. Ulardan tur ichidagi kurash eng shiddatli hisoblanadi. Demak, javob — 3.`),
  mc(E, 1, `Sun'iy tanlanish natijasida nima hosil bo'ladi?`,
    ["Madaniy o'simlik navlari va uy hayvonlari zotlari", 'Yovvoyi tabiatdagi yangi turlar', 'Hayvonlarning himoya rangi', 'Mimikriya hodisasi'],
    `Sun'iy tanlanishni inson o'z ehtiyojlari asosida olib boradi. Uning natijasida madaniy o'simliklarning navlari va uy hayvonlarining zotlari yaratiladi. Himoya rangi va mimikriya esa tabiiy tanlanish natijasida vujudga kelgan moslanishlardir.`),
  mc(E, 1, `Quyidagilardan qaysi biri aromorfozga misol bo'ladi?`,
    ["Issiqqonlilikning paydo bo'lishi", 'Kaktus barglarining tikanga aylanishi', "Tasmasimon chuvalchangda hazm qilish sistemasining yo'qolishi", "Qushlar tumshug'i shaklining xilma-xilligi"],
    `Aromorfoz — organizmlarning tuzilish darajasini oshiradigan yirik o'zgarish; issiqqonlilik shunday o'zgarishdir. Kaktus tikanlari va tumshuqlarning xilma-xilligi muayyan sharoitga xususiy moslanish — idioadaptatsiya. Tasmasimon chuvalchangda hazm sistemasining yo'qolishi esa umumiy degeneratsiyaga misol.`),
  sh(E, 1, `Dinozavrlar qaysi erada keng tarqalgan? Javobni bir so'z bilan yozing.`,
    ['mezozoy', 'mezozoy erasi', 'mezozoy era', 'mezozoyda', 'mezozoy erasida'],
    `Dinozavrlar mezozoy erasida (trias, yura va bo'r davrlarida) Yerda keng tarqalgan. Mezozoy «sudralib yuruvchilar erasi» deb ham ataladi. Bo'r davrining oxirida dinozavrlar qirilib ketgan.`),
  mc(E, 1, `Dastlabki mehnat qurollarini yasay boshlagan eng qadimgi odamlar qanday nomlanadi?`,
    ['Mohir odam (Homo habilis)', 'Avstralopitek', 'Neandertal odam', 'Kromanyon odam'],
    `Mohir odam (Homo habilis) dastlabki ishlov berilgan tosh qurollarni yasay boshlagan, shuning uchun u «mohir» deb atalgan. Avstralopiteklar tabiiy narsalardan foydalangan, lekin qurol yasamagan. Neandertal va kromanyon odamlari keyinroq paydo bo'lgan.`),
];

const evolyutsiya2: SeedQuestion[] = [
  mc(E, 2, `Turlarning xromosomalar soni, shakli va o'lchamiga ko'ra farqlanishi tur mezonlaridan qaysi biriga tegishli?`,
    ['Genetik mezon', 'Morfologik mezon', 'Fiziologik mezon', 'Geografik mezon'],
    `Har bir tur o'ziga xos kariotipga — xromosomalarning muayyan soni, shakli va o'lchamiga ega; bu genetik mezon deyiladi. Morfologik mezon tashqi va ichki tuzilishga, fiziologik mezon hayotiy jarayonlarga, geografik mezon esa arealga asoslanadi.`),
  mc(E, 2, `Quyidagi misollardan qaysi biri stabillashtiruvchi tanlanishga mos keladi?`,
    ["Kuchli bo'rondan keyin qanotlari juda uzun va juda kalta chumchuqlarning ko'proq nobud bo'lgani", "Sanoat hududlarida qayin odimchisi kapalagining qora shakllari ko'paygani", "Shamol kuchli orollarda qanotsiz va kuchli qanotli hasharotlar saqlanib, o'rtachalari qirilgani", 'Selektsionerning eng sersut sigirlarni naslga qoldirishi'],
    `Stabillashtiruvchi tanlanish belgining o'rtacha qiymatiga ega individlarni saqlab, chetki shakllarni yo'qotadi; chumchuqlar misolida aynan shunday bo'lgan. Qayin odimchisining qorayishi — harakatlantiruvchi tanlanish, orollardagi hasharotlar — uzuvchi (dizruptiv) tanlanish, selektsioner tanlovi esa sun'iy tanlanish.`),
  mc(E, 2, `«Ontogenez filogenezning qisqa va tez takrorlanishidir» degan biogenetik qonun mualliflari kimlar?`,
    ['F. Myuller va E. Gekkel', 'Ch. Darvin va A. Uolles', 'K. Ber va J. Kyuve', 'A.N. Seversov va I.I. Shmalgauzen'],
    `Biogenetik qonunni F. Myuller va E. Gekkel ta'riflagan: individual rivojlanish (ontogenez) jarayonida ajdodlarning tarixiy rivojlanish (filogenez) bosqichlari qisqa holda takrorlanadi. K. Ber esa embrionlarning o'xshashligi (murtak o'xshashligi) qonunini aniqlagan.`),
  sh(E, 2, `Populyatsiyada retsessiv gomozigotalar (aa) individlarning 16 % ini tashkil etadi. Populyatsiya Xardi–Vaynberg muvozanatida bo'lsa, geterozigotalar (Aa) necha foizni tashkil etadi? Javobni % belgisisiz, son ko'rinishida yozing.`,
    '48',
    `Xardi–Vaynberg qonuniga ko'ra $q^2 = 0{,}16$, demak retsessiv allel chastotasi $q = 0{,}4$, dominant allelniki $p = 1 - 0{,}4 = 0{,}6$. Geterozigotalar ulushi $2pq = 2 \\cdot 0{,}6 \\cdot 0{,}4 = 0{,}48$, ya'ni 48 %.`),
  mc(E, 2, `Sevan ko'lidagi forelning turli irqlari bitta ko'lda yashasa ham, turli vaqtda va turli joylarda uvildiriq tashlaydi, shuning uchun o'zaro chatishmaydi. Bu qanday izolyatsiyaga misol?`,
    ['Ekologik izolyatsiya', 'Geografik izolyatsiya', 'Genlar dreyfi', "Populyatsiya to'lqinlari"],
    `Populyatsiyalar bir hududda yashab, ko'payish muddati yoki joyi farq qilgani uchun chatishmasa, bu ekologik izolyatsiya deyiladi. Geografik izolyatsiyada esa populyatsiyalar tog', daryo kabi to'siqlar bilan ajraladi. Ekologik izolyatsiya bir hududda yangi tur hosil bo'lishiga olib kelishi mumkin.`),
  mc(E, 2, `Akula (baliq), ixtiozavr (sudralib yuruvchi) va delfin (sutemizuvchi) tana shaklining o'xshashligi qanday evolyutsion hodisa natijasidir?`,
    ['Konvergensiya', 'Divergensiya', 'Aromorfoz', 'Atavizm'],
    `Turli sistematik guruhlarga mansub organizmlarda bir xil muhit (suv) ta'sirida o'xshash belgilarning mustaqil paydo bo'lishi konvergensiya deyiladi. Bunda analogik o'xshashlik hosil bo'ladi. Divergensiya esa aksincha, bir ajdoddan kelib chiqqan shakllar belgilarining tafovutlanishidir.`),
  mc(E, 2, `Qadimgi kistaperli baliqlar qaysi hayvonlar guruhining ajdodlari hisoblanadi?`,
    ['Suvda hamda quruqlikda yashovchilar', 'Sudralib yuruvchilar', 'Qushlar', "Tog'ay skeletli baliqlar"],
    `Kistaperli baliqlarning juft suzgichlari ichida skelet suyaklari bo'lgan, ular suvda va havodan nafas olishga moslashgan. Ana shu baliqlardan dastlabki suvda hamda quruqlikda yashovchilar (stegotsefallar) kelib chiqqan. Sudralib yuruvchilar esa keyinroq suvda hamda quruqlikda yashovchilardan paydo bo'lgan.`),
  mc(E, 2, `Kichik populyatsiyalarda allellar chastotasining tasodifiy o'zgarishi nima deb ataladi?`,
    ['Genlar dreyfi', 'Tabiiy tanlanish', 'Mutatsion jarayon', 'Migratsiya'],
    `Kichik populyatsiyalarda ayrim allellar tasodifan yo'qolib ketishi yoki ko'payib qolishi mumkin; bu genlar dreyfi (genetik-avtomatik jarayon) deyiladi. Tabiiy tanlanish esa tasodifiy emas, foydali belgilarni yo'naltirib saqlaydi. Migratsiya — individlarning boshqa populyatsiyaga ko'chishi.`),
  sh(E, 2, `Paleozoy erasi nechta davrga bo'linadi? Javobni butun son ko'rinishida yozing.`,
    '6',
    `Paleozoy erasi kembriy, ordovik, silur, devon, toshko'mir (karbon) va perm davrlariga bo'linadi. Bu era davomida quruqlikda o'simliklar va umurtqali hayvonlar paydo bo'lgan. Demak, paleozoy 6 ta davrdan iborat.`),
  mc(E, 2, `Quyidagilardan qaysi biri biologik progress belgisi hisoblanadi?`,
    ["Individlar sonining ortishi va arealning kengayishi", 'Arealning torayishi', 'Tur ichidagi populyatsiyalar sonining kamayishi', 'Individlar sonining keskin kamayishi'],
    `A.N. Seversov ta'limotiga ko'ra biologik progress belgilari — individlar sonining ortishi, arealning kengayishi va yangi sistematik guruhlar (populyatsiya, kenja tur, tur) hosil bo'lishi. Areal torayishi va individlar sonining kamayishi esa biologik regress belgilaridir.`),
];

const evolyutsiya3: SeedQuestion[] = [
  sh(E, 3, `10 000 individdan iborat populyatsiyada 36 ta albinos (retsessiv gomozigota aa) bor. Populyatsiya Xardi–Vaynberg muvozanatida bo'lsa, unda nechta geterozigota individ bor? Javobni butun son ko'rinishida yozing.`,
    '1128',
    `Albinoslar ulushi $q^2 = 36 : 10\\,000 = 0{,}0036$, demak $q = 0{,}06$ va $p = 0{,}94$. Geterozigotalar ulushi $2pq = 2 \\cdot 0{,}94 \\cdot 0{,}06 = 0{,}1128$. Ularning soni $10\\,000 \\cdot 0{,}1128 = 1128$ ta.`),
  sh(E, 3, `Xardi–Vaynberg muvozanatidagi populyatsiyada dominant fenotipli individlar 91 % ni tashkil etadi. Dominant allel (A) chastotasini toping. Javobni o'nli kasr ko'rinishida yozing.`,
    '0.7',
    `Dominant fenotiplilar 91 % bo'lsa, retsessiv gomozigotalar $q^2 = 1 - 0{,}91 = 0{,}09$. Bundan $q = 0{,}3$. Dominant allel chastotasi $p = 1 - q = 0{,}7$ (0,91 — allel emas, fenotip ulushi).`),
  mc(E, 3, `Metan, ammiak, vodorod va suv bug'i aralashmasidan elektr razryadi ta'sirida aminokislotalar hosil bo'lishini tajribada ko'rsatgan olim kim?`,
    ['S. Miller', 'L. Paster', 'A.I. Oparin', 'F. Redi'],
    `1953-yilda S. Miller dastlabki Yer atmosferasiga o'xshash gazlar aralashmasiga elektr razryadi bilan ta'sir qilib, aminokislotalar sintezlanishini isbotlagan. A.I. Oparin koatservatlar gipotezasini ilgari surgan, L. Paster va F. Redi esa hayotning o'z-o'zidan paydo bo'lmasligini tajribada ko'rsatgan.`),
  mc(E, 3, `Quyidagilardan qaysi biri idioadaptatsiyaga misol bo'ladi?`,
    ['Kambala tanasining yassilanishi va rangining dengiz tubiga moslashishi', "O'pka orqali nafas olishning paydo bo'lishi", "To'rt kamerali yurakning paydo bo'lishi", 'Zarpechakda ildiz va barglarning reduksiyaga uchrashi'],
    `Idioadaptatsiya — tuzilish darajasini oshirmaydigan, muayyan muhitga xususiy moslanish; kambalaning yassi tanasi va rangi shunga misol. O'pkali nafas olish va to'rt kamerali yurak — aromorfozlar. Parazit o'simlik zarpechakda ildiz va barglarning yo'qolishi esa umumiy degeneratsiyadir.`),
  mc(E, 3, `Quruqlikda dastlabki o'simliklar — psilofitlar qaysi davrda paydo bo'lgan?`,
    ['Silur', 'Kembriy', 'Perm', 'Trias'],
    `Paleozoy erasining silur davrida dastlabki quruqlik o'simliklari — psilofitlar paydo bo'lgan. Kembriyda hayot asosan suvda bo'lgan, perm paleozoyning oxirgi davri, trias esa mezozoy erasiga tegishli. Demak, to'g'ri javob — silur.`),
  mc(E, 3, `Toshko'mir konlari asosan qaysi o'simliklarning qoldiqlaridan hosil bo'lgan?`,
    ["Daraxtsimon plaunlar, qirqbo'g'imlar va qirqquloqlar", "Yopiq urug'li daraxtlar", "Ko'k-yashil suvo'tlar", "Ignabargli ochiq urug'lilar"],
    `Paleozoyning toshko'mir (karbon) davrida iliq va nam iqlimda daraxtsimon plaunlar, qirqbo'g'imlar va qirqquloqlardan iborat ulkan o'rmonlar bo'lgan. Ularning qoldiqlari botqoqlarda to'planib, toshko'mirga aylangan. Yopiq urug'lilar ancha keyin, bo'r davrida keng tarqalgan.`),
  mc(E, 3, `Odam evolyutsiyasi bosqichlarining to'g'ri ketma-ketligini belgilang.`,
    ['Avstralopitek → mohir odam → tik yuruvchi odam → neandertal → kromanyon', 'Avstralopitek → tik yuruvchi odam → mohir odam → neandertal → kromanyon', 'Mohir odam → avstralopitek → neandertal → tik yuruvchi odam → kromanyon', 'Avstralopitek → mohir odam → neandertal → tik yuruvchi odam → kromanyon'],
    `Odam ajdodlari ketma-ketligi: avstralopiteklar, so'ng mehnat qurollarini yasagan mohir odam, keyin tik yuruvchi odam (pitekantrop, sinantrop — eng qadimgi odamlar), undan keyin neandertallar (qadimgi odamlar) va nihoyat kromanyonlar (hozirgi zamon odamlari). Boshqa variantlarda bosqichlar o'rni almashtirilgan.`),
  mc(E, 3, `Quyidagi qarashlardan qaysi biri J.B. Lamark ta'limotiga tegishli?`,
    ["Organizmlarning hayoti davomida a'zolarni mashq qildirish natijasida orttirgan belgilari nasldan naslga o'tadi", "Evolyutsiyaning harakatlantiruvchi kuchlari — irsiy o'zgaruvchanlik, yashash uchun kurash va tabiiy tanlanish", "Turlar o'zgarmas, ular yaratilganidan beri bir xil holda saqlanadi", 'Ontogenez filogenezning qisqa takrorlanishidir'],
    `J.B. Lamark a'zolarni mashq qildirish yoki mashq qildirmaslik natijasida orttirilgan belgilar irsiylanadi, deb hisoblagan (masalan, jirafa bo'yni haqidagi fikri). Tabiiy tanlanish g'oyasi Ch. Darvinga, turlarning o'zgarmasligi haqidagi qarash K. Linneyga, biogenetik qonun esa Myuller va Gekkelga tegishli.`),
  mc(E, 3, `«Populyatsiya to'lqinlari» tushunchasini fanga kiritgan olim va bu tushunchaning mohiyatini to'g'ri ko'rsating.`,
    ['S.S. Chetverikov — populyatsiyadagi individlar sonining davriy tebranishi', "S.S. Chetverikov — populyatsiyada yangi mutatsiyalarning paydo bo'lishi", 'A.N. Seversov — populyatsiyadagi individlar sonining davriy tebranishi', 'I.I. Shmalgauzen — populyatsiyalar orasida genlar almashinuvi'],
    `S.S. Chetverikov populyatsiyalardagi individlar sonining davriy ko'payib-kamayib turishini populyatsiya to'lqinlari (hayot to'lqinlari) deb atagan. Bunday tebranishlar allellar chastotasini tasodifan o'zgartirib, evolyutsiya omili bo'lib xizmat qiladi. A.N. Seversov esa biologik progress yo'nalishlari ta'limotini yaratgan.`),
  mc(E, 3, `Quyidagi holatlardan qaysi birida populyatsiyada Xardi–Vaynberg muvozanati buziladi?`,
    ["Populyatsiyaga boshqa populyatsiyadan ko'plab individlar kelib qo'shilsa", "Populyatsiyadagi individlar soni juda ko'p bo'lsa", "Individlar o'zaro erkin, tasodifiy chatishsa (panmiksiya)", "Barcha genotiplarning yashovchanligi va serpushtligi bir xil bo'lsa"],
    `Xardi–Vaynberg muvozanati faqat ideal populyatsiyada saqlanadi: individlar soni katta, chatishish erkin, mutatsiya, tanlanish va migratsiya yo'q. Boshqa populyatsiyadan individlarning kelib qo'shilishi (migratsiya) allellar chastotasini o'zgartiradi va muvozanatni buzadi. Qolgan uchta variant muvozanat shartlarining o'zidir.`),
];

// ───────────────────────────── Ekologiya ─────────────────────────────

const ekologiya1: SeedQuestion[] = [
  mc(K, 1, `Quyidagilardan qaysi biri abiotik ekologik omil hisoblanadi?`,
    ['Harorat', 'Yirtqichlik', 'Parazitizm', "O'rmonlarning kesilishi"],
    `Abiotik omillar — jonsiz tabiat omillari: harorat, yorug'lik, namlik, tuproq tarkibi va boshqalar. Yirtqichlik va parazitizm tirik organizmlar o'rtasidagi munosabat, ya'ni biotik omillardir. O'rmonlarning kesilishi esa antropogen omil.`),
  mc(K, 1, `Ekosistemada produtsentlar vazifasini qaysi organizmlar bajaradi?`,
    ["Yashil o'simliklar", "O'txo'r hayvonlar", "Chirituvchi zamburug'lar", 'Yirtqich hayvonlar'],
    `Produtsentlar anorganik moddalardan quyosh energiyasi hisobiga organik moddalar hosil qiladi; bu vazifani yashil o'simliklar fotosintez orqali bajaradi. O'txo'r va yirtqich hayvonlar konsumentlar, chirituvchi zamburug'lar esa redutsentlardir.`),
  mc(K, 1, `Biosfera haqidagi ta'limotning asoschisi kim?`,
    ['V.I. Vernadskiy', 'V.N. Sukachev', 'Ch. Darvin', 'Yu. Libix'],
    `Biosfera haqidagi ta'limotni V.I. Vernadskiy yaratgan; u tirik moddaning sayyoradagi geokimyoviy rolini asoslab bergan. V.N. Sukachev biogeotsenoz tushunchasini, Yu. Libix minimum qonunini kiritgan, Ch. Darvin esa evolyutsion ta'limot muallifi.`),
  sh(K, 1, `Oziq zanjiri: o't → quyon → tulki. O't to'plagan energiya 10 000 kJ bo'lsa, 10 % qoidasiga ko'ra tulkiga qancha energiya o'tadi? Javobni kJ da, son ko'rinishida yozing.`,
    '100',
    `10 % qoidasiga ko'ra har bir keyingi trofik darajaga oldingi darajadagi energiyaning taxminan 10 % i o'tadi. Quyonga $10\\,000 \\cdot 0{,}1 = 1000$ kJ, tulkiga esa $1000 \\cdot 0{,}1 = 100$ kJ o'tadi.`),
  mc(K, 1, `Quyidagilardan qaysi biri mutualizmga (o'zaro foydali birga yashashga) misol bo'ladi?`,
    ["Lishaynik tarkibidagi zamburug' va suvo'tining birga yashashi", 'Odam ichagida askaridaning yashashi', "Bo'rining quyonlarni ovlashi", "Bir o'tloqdagi ikki tur sichqonning oziq uchun kurashi"],
    `Mutualizmda ikkala organizm ham bir-biridan foyda ko'radi: lishaynikda zamburug' suv va mineral tuzlar, suvo'ti esa organik moddalar bilan ta'minlaydi. Askarida va odam — parazitizm, bo'ri va quyon — yirtqichlik, sichqonlar o'rtasidagi kurash esa raqobatdir.`),
  mc(K, 1, `«Ekologiya» atamasini fanga kim kiritgan?`,
    ['E. Gekkel', 'V.N. Sukachev', 'A. Tensli', 'V.I. Vernadskiy'],
    `«Ekologiya» atamasini 1866-yilda nemis olimi E. Gekkel taklif qilgan; u yunoncha «oikos» (uy, yashash joyi) va «logos» (ta'limot) so'zlaridan olingan. V.N. Sukachev «biogeotsenoz», A. Tensli «ekosistema» atamalarini kiritgan. V.I. Vernadskiy esa biosfera ta'limotining asoschisi.`),
  sh(K, 1, `Dukkakli o'simliklar ildizida atmosfera azotini o'zlashtiruvchi bakteriyalar yashaydigan bo'rtmalar nima deb ataladi? Javobni bir so'z bilan yozing.`,
    ['tuganak', 'tuganaklar', 'tugunak', 'tugunaklar', 'tuganakcha', 'tuganakchalar', 'tuganaklari'],
    `Dukkakli o'simliklar ildizida tuganaklar hosil bo'ladi, ularda tuganak bakteriyalari yashaydi. Bu bakteriyalar havodagi azotni o'simlik o'zlashtira oladigan birikmalarga aylantiradi. Shuning uchun dukkaklilar tuproqni azot bilan boyitadi.`),
  mc(K, 1, `Detrit oziq zanjiri nimadan boshlanadi?`,
    ["O'lik organik qoldiqlardan", "Yashil o'simliklardan", 'Yirtqich hayvonlardan', "O'txo'r hayvonlardan"],
    `Detrit zanjiri o'lik organik qoldiqlar (barg xazoni, hayvon murdalari) — detritdan boshlanadi, keyin detritxo'rlar (yomg'ir chuvalchangi va boshqalar) va ularni yeydigan organizmlar keladi. Yaylov (o'tloq) zanjiri esa yashil o'simliklardan boshlanadi.`),
  mc(K, 1, `Oziq zanjiri: suvo'tlar → dafniya → mayda baliq → cho'rtan → baliqchi qush. Ushbu zanjirda ikkinchi tartibli konsument qaysi?`,
    ['Mayda baliq', 'Dafniya', "Cho'rtan", "Suvo'tlar"],
    `Suvo'tlar produtsent, ularni yeydigan dafniya birinchi tartibli konsument. Dafniyani yeydigan mayda baliq ikkinchi tartibli konsument, cho'rtan esa uchinchi tartibli konsument hisoblanadi. Demak, javob — mayda baliq.`),
  mc(K, 1, `Orol dengizi qurishining asosiy sababi nima?`,
    ["Amudaryo va Sirdaryo suvlarining sug'orish uchun haddan tashqari ko'p olinishi", "Global isish natijasida suvning tez bug'lanishi", "Zilzilalar natijasida dengiz tubining cho'kishi", "Dengizga Kaspiydan sho'r suv kirishi"],
    `Orol dengizi asosan Amudaryo va Sirdaryo suvlari bilan to'yinadi. XX asrning 60-yillaridan boshlab bu daryolar suvi paxta va sholi dalalarini sug'orish uchun haddan tashqari ko'p olingan, natijada dengizga deyarli suv yetib bormay qolgan. Bu Orolning qurishiga va ekologik falokatga olib kelgan.`),
];

const ekologiya2: SeedQuestion[] = [
  mc(K, 2, `Yu. Libixning minimum qonuniga ko'ra organizmning hayot faoliyati va hosildorlikni qaysi omil belgilaydi?`,
    ["Miqdori minimumda bo'lgan (cheklovchi) omil", "Miqdori optimumda bo'lgan omil", "Miqdori eng ko'p bo'lgan omil", "Barcha biotik omillar yig'indisi"],
    `Libix qonuniga ko'ra organizmning chidamliligi va o'sishi miqdori minimumda bo'lgan, ya'ni cheklovchi omil bilan belgilanadi. Masalan, tuproqda boshqa elementlar yetarli bo'lsa ham, fosfor yetishmasa hosil fosfor miqdoriga qarab cheklanadi. Bunday omil cheklovchi omil deyiladi.`),
  mc(K, 2, `Mo'tadil mintaqada ko'pchilik qushlarning kuzgi migratsiyasi va daraxtlarda barg to'kilishini boshlab beruvchi asosiy signal omil qaysi?`,
    ['Kun uzunligining qisqarishi', 'Havo haroratining pasayishi', 'Havo namligining ortishi', 'Oziq miqdorining kamayishi'],
    `Organizmlarning mavsumiy hodisalari asosan kun uzunligining o'zgarishi bilan boshqariladi; bu fotoperiodizm deyiladi. Kun uzunligi har yili bir xil o'zgaradigan eng ishonchli signal bo'lgani uchun, kun qisqarishi bilan qushlar uchishga, daraxtlar barg to'kishga tayyorlanadi. Harorat esa yildan yilga o'zgaruvchan omil.`),
  sh(K, 2, `Oziq zanjiri: fitoplankton → zooplankton → mayda baliq → laqqa baliq. 10 % qoidasiga ko'ra laqqa baliq massasi 2 kg ga ortishi uchun qancha fitoplankton kerak bo'ladi? Javobni kg da, son ko'rinishida yozing.`,
    '2000',
    `Har bir trofik darajada oldingi darajadagi biomassaning taxminan 10 % i keyingi darajaga o'tadi, ya'ni orqaga qarab har qadamda 10 marta ko'p kerak. Mayda baliq $2 \\cdot 10 = 20$ kg, zooplankton $200$ kg, fitoplankton esa $2000$ kg bo'lishi kerak.`),
  mc(K, 2, `Quyidagilardan qaysi biri kommensalizmga (tekinxo'rlikka) misol bo'ladi?`,
    ['Akula va unga yopishib yuruvchi yopishqoq baliq', "Lishaynikdagi zamburug' va suvo'ti", "Bo'ri va quyon", 'Odam va bit'],
    `Kommensalizmda bir organizm foyda ko'radi, ikkinchisiga esa zarar ham, foyda ham yetmaydi. Yopishqoq baliq akulaga yopishib harakatlanadi va uning ovqat qoldiqlari bilan oziqlanadi, akulaga esa ta'siri sezilmaydi. Lishaynik — mutualizm, bo'ri va quyon — yirtqichlik, bit esa parazit.`),
  mc(K, 2, `Kuygan o'rmon o'rnida o'simlik jamoalarining ketma-ket almashinib, yangi o'rmon hosil bo'lishi qanday ataladi?`,
    ['Ikkilamchi suksessiya', 'Birlamchi suksessiya', 'Agrotsenoz', "Populyatsiya to'lqini"],
    `Ilgari jamoa mavjud bo'lgan, tuprog'i saqlangan joyda (yong'indan, o'rmon kesilgandan keyin) boshlanadigan suksessiya ikkilamchi suksessiya deyiladi. Birlamchi suksessiya esa tuproq bo'lmagan joyda — yalang'och qoya, vulqon lavasi, qum ustida boshlanadi.`),
  mc(K, 2, `Agrotsenozning tabiiy biogeotsenozdan farqini to'g'ri ko'rsating.`,
    ["Turlar xilma-xilligi kam, inson qo'llab-quvvatlamasa barqaror emas", "O'z-o'zini boshqarish qobiliyati yuqori", "Moddalar aylanishi to'liq yopiq, hosil bilan moddalar chiqib ketmaydi", "Turlar xilma-xilligi tabiiy biogeotsenozdagidan ko'p"],
    `Agrotsenozda (dala, bog') asosan bitta yoki bir nechta madaniy o'simlik yetishtiriladi, shuning uchun turlar xilma-xilligi kam. U o'z-o'zini boshqara olmaydi va inson parvarishisiz tezda buziladi. Hosil bilan moddalar olib ketilgani uchun moddalar aylanishi yopiq emas, o'g'itlar solish talab etiladi.`),
  mc(K, 2, `Biosferaning yuqori chegarasi nima bilan belgilanadi?`,
    ['Ozon qatlami (taxminan 20–25 km)', 'Bulutlar qatlami (2–3 km)', "Eng baland tog' cho'qqilari (8–9 km)", 'Atmosferaning eng yuqori qatlami (1000 km dan ortiq)'],
    `Biosferaning yuqori chegarasi ozon qatlami bilan belgilanadi. Undan yuqorida quyoshning qisqa to'lqinli ultrabinafsha nurlari tirik organizmlarni halok qiladi. Ozon qatlami taxminan 20–25 km balandlikda joylashgan.`),
  mc(K, 2, `Atmosferada karbonat angidrid (CO₂) miqdorining ortishi qaysi hodisaga olib keladi?`,
    ['Issiqxona effektining kuchayishiga', 'Ozon qatlamining yemirilishiga', 'Atmosferada azot miqdorining kamayishiga', "Fotosintezning butunlay to'xtashiga"],
    `CO₂ Yer yuzasidan qaytayotgan issiqlik (infraqizil) nurlarini ushlab qoladi. Uning miqdori ortishi bilan issiqxona effekti kuchayadi va global isish yuzaga keladi. Ozon qatlamini esa asosan freonlar yemiradi.`),
  sh(K, 2, `Ko'ldagi baqalar populyatsiyasida yil boshida 400 ta individ bo'lgan. Yil davomida tug'ilish boshlang'ich sonning 25 % iga, o'lim esa 10 % iga teng bo'ldi (migratsiya yo'q). Yil oxirida populyatsiyada nechta individ bo'ladi? Javobni butun son ko'rinishida yozing.`,
    '460',
    `Tug'ilganlar soni $400 \\cdot 0{,}25 = 100$, nobud bo'lganlar $400 \\cdot 0{,}1 = 40$. Yil oxiridagi son $400 + 100 - 40 = 460$ ta. Boshqacha aytganda, populyatsiya 15 % ga o'sgan: $400 \\cdot 1{,}15 = 460$.`),
  mc(K, 2, `Yosh individlar ulushi katta, qari individlar ulushi kichik bo'lgan populyatsiya qanday populyatsiya hisoblanadi?`,
    ["O'suvchi (rivojlanayotgan) populyatsiya", 'Barqaror populyatsiya', 'Qariyotgan (kamayib borayotgan) populyatsiya', 'Izolyatsiyalangan populyatsiya'],
    `Populyatsiyaning yosh tarkibi uning kelajagini ko'rsatadi. Yoshlar ko'p bo'lsa, ko'payuvchi individlar soni ortib boradi, demak populyatsiya o'suvchi hisoblanadi. Barqaror populyatsiyada yosh guruhlari nisbati muvozanatda, qariyotgan populyatsiyada esa qari individlar ko'p bo'ladi.`),
];

const ekologiya3: SeedQuestion[] = [
  sh(K, 3, `Oziq zanjiri: o't → chigirtka → kaltakesak → ilon → burgut. 10 % qoidasiga ko'ra burgut 6 kg massa to'plashi uchun qancha o't biomassasi kerak? Javobni tonna hisobida, son ko'rinishida yozing.`,
    '60',
    `Zanjirda o'tdan burgutgacha 4 ta o'tish bor, har bir o'tishda biomassa 10 marta kamayadi. Shuning uchun o't biomassasi $6 \\cdot 10^4 = 60\\,000$ kg bo'lishi kerak. Bu 60 tonnaga teng.`),
  sh(K, 3, `Ekosistemada produtsentlar $5 \\cdot 10^6$ kJ energiya to'pladi. 10 % qoidasiga ko'ra uchinchi tartibli konsumentlarga qancha energiya o'tadi? Javobni kJ da, son ko'rinishida yozing.`,
    '5000',
    `Uchinchi tartibli konsument produtsentdan uch trofik daraja yuqorida joylashgan. Birinchi tartibli konsumentlarga $5 \\cdot 10^5$, ikkinchi tartiblilarga $5 \\cdot 10^4$, uchinchi tartiblilarga $5 \\cdot 10^3 = 5000$ kJ energiya o'tadi.`),
  mc(K, 3, `Oziq zanjiri: o't → chigirtka → baqa → ilon → burgut. Baqa bu zanjirda nechanchi trofik darajada joylashgan va u qaysi tartibli konsument?`,
    ['3-trofik daraja, 2-tartibli konsument', '2-trofik daraja, 2-tartibli konsument', '3-trofik daraja, 3-tartibli konsument', '2-trofik daraja, 1-tartibli konsument'],
    `Trofik darajalar produtsentdan boshlab sanaladi: o't — 1-daraja, chigirtka — 2-daraja, baqa — 3-daraja. Konsumentlar esa birinchi iste'molchidan boshlab sanaladi: chigirtka — 1-tartibli, baqa — 2-tartibli konsument. Demak, konsument tartibi trofik daraja raqamidan bittaga kam bo'ladi.`),
  mc(K, 3, `A turdagi baliq faqat 10–20 °C, B turdagi baliq esa 0–40 °C oralig'idagi suv haroratiga chidaydi. Quyidagi xulosalardan qaysi biri to'g'ri?`,
    ['A — stenoterm, B — evriterm organizm', 'A — evriterm, B — stenoterm organizm', 'Ikkalasi ham stenoterm organizm', 'Ikkalasi ham evriterm organizm'],
    `Haroratning keng oralig'iga chidaydigan organizmlar evriterm, tor oralig'iga chidaydiganlar stenoterm deyiladi. A turning chidamlilik oralig'i 10 °C, B turniki 40 °C ga teng. Demak, A — stenoterm, B — evriterm organizm.`),
  mc(K, 3, `«Ekologik tokchasi bir xil bo'lgan ikki tur bir hududda uzoq vaqt birga yashay olmaydi: ulardan biri ikkinchisini siqib chiqaradi.» Bu qoida kimning nomi bilan ataladi?`,
    ['G.F. Gauze (raqobat orqali siqib chiqarish prinsipi)', 'Yu. Libix (minimum qonuni)', 'V. Shelford (tolerantlik qonuni)', 'R. Lindeman (10 % qoidasi)'],
    `G.F. Gauze infuzoriyalar ustidagi tajribalarida oziq va yashash sharoitiga talabi bir xil ikki tur birga o'stirilganda biri ikkinchisini siqib chiqarishini ko'rsatgan. Bu raqobat orqali siqib chiqarish (Gauze) prinsipi deyiladi. Libix, Shelford va Lindeman qonunlari boshqa qonuniyatlarni ifodalaydi.`),
  mc(K, 3, `Mollyuska chig'anoqlari va foraminiferalar skeletlaridan ohaktosh va bo'r qatlamlarining hosil bo'lishi V.I. Vernadskiy ajratgan tirik moddaning qaysi funksiyasiga misol?`,
    ['Konsentratsion funksiya', 'Gaz funksiyasi', 'Oksidlanish-qaytarilish funksiyasi', 'Energetik funksiya'],
    `Tirik organizmlarning muhitdan kimyoviy elementlarni tanlab to'plashi konsentratsion funksiya deyiladi. Mollyuskalar va foraminiferalar suvdagi kalsiyni to'plab chig'anoq hosil qiladi, ular nobud bo'lgach ohaktosh va bo'r qatlamlari yuzaga keladi. Gaz funksiyasi esa O₂ va CO₂ almashinuviga, energetik funksiya quyosh energiyasini to'plashga tegishli.`),
  mc(K, 3, `Azotning tabiatda aylanishida ammiakni (ammoniy tuzlarini) nitritlar va nitratlarga aylantiruvchi bakteriyalar qanday ataladi?`,
    ['Nitrifikatsiyalovchi bakteriyalar', 'Denitrifikatsiyalovchi bakteriyalar', 'Tuganak bakteriyalar', 'Ammonifikatsiyalovchi (chirituvchi) bakteriyalar'],
    `Nitrifikatsiyalovchi bakteriyalar ammiakni oksidlab nitrit va nitratlarga aylantiradi, shu orqali kimyosintez qiladi. Chirituvchi bakteriyalar organik qoldiqlardan ammiak hosil qiladi (ammonifikatsiya), tuganak bakteriyalar atmosfera azotini bog'laydi. Denitrifikatsiyalovchi bakteriyalar esa nitratlardan erkin azot ajratib chiqaradi.`),
  mc(K, 3, `Populyatsiyada dastlab 500 ta individ bo'lib, individlar soni har yili oldingi yildagiga nisbatan 20 % ga ortib boradi. 2 yildan keyin populyatsiyada nechta individ bo'ladi?`,
    ['720', '700', '600', '864'],
    `Birinchi yil oxirida $500 \\cdot 1{,}2 = 600$ ta, ikkinchi yil oxirida $600 \\cdot 1{,}2 = 720$ ta individ bo'ladi. O'sish har yili oldingi yilgi songa nisbatan hisoblangani uchun ikki yilda $500 \\cdot 1{,}2^2 = 720$. 700 — o'sishni har yili 500 dan hisoblash xatosi, 864 — uch yillik natija.`),
  mc(K, 3, `Yalang'och qoya ustida birlamchi suksessiyani boshlab beruvchi pioner organizmlar qaysilar?`,
    ['Lishayniklar', "Yo'sinlar", "Bir yillik o'tlar", 'Butalar'],
    `Yalang'och qoyada birinchi bo'lib lishayniklar o'rnashadi: ular organik kislotalar ajratib, tog' jinsini yemiradi va yupqa tuproq qatlamini hosil qiladi. Shundan keyingina yo'sinlar, so'ng o'tlar va butalar o'rnasha oladi. Demak, pioner organizmlar — lishayniklar.`),
  mc(K, 3, `Quyidagi oziq zanjirlaridan qaysi birida sonlar piramidasi teskari (ag'darilgan) shaklda bo'ladi?`,
    ["Bitta eman daraxti → barg yeyuvchi qurtlar → hasharotxo'r qushlar", "O'tloq o'tlari → chigirtkalar → baqalar", 'Fitoplankton → zooplankton → mayda baliqlar', "Bug'doy o'simliklari → sichqonlar → boyqushlar"],
    `Sonlar piramidasida har bir trofik darajadagi individlar soni solishtiriladi. Bitta katta eman daraxtida minglab qurtlar oziqlanadi, shuning uchun piramida asosi (produtsentlar soni) uning keyingi pog'onasidan kichik bo'ladi va piramida teskari shaklda chiqadi. Okeandagi fitoplankton zanjirida teskari bo'lishi mumkin bo'lgan piramida sonlar emas, biomassa piramidasidir.`),
];

const tests: SeedTest[] = [
  practice(G, 1, 7101, genetika1),
  practice(G, 2, 7102, genetika2),
  practice(G, 3, 7103, genetika3),
  practice(E, 1, 7201, evolyutsiya1),
  practice(E, 2, 7202, evolyutsiya2),
  practice(E, 3, 7203, evolyutsiya3),
  practice(K, 1, 7301, ekologiya1),
  practice(K, 2, 7302, ekologiya2),
  practice(K, 3, 7303, ekologiya3),
];

export default tests;
