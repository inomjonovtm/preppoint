/**
 * Milliy sertifikat — Kimyo: ikkita to'liq mock (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Tuzilish (BMBA spetsifikatsiyasi): 43 topshiriq, ikki blok — 1–40 (100 daqiqa), 41–43 yozma (80 daqiqa, 25 + 25 + 25 ball).
 * Mavzular xaritasi: umumiy kimyo 1–13; anorganik 14–19; organik 20–29; kimyoviy tahlil 30–32;
 * 41 — umumiy kimyo, 42 — organik kimyo, 43 — anorganik kimyo / kimyoviy tahlil.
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

// ───────────────────────────── Kimyo mocki uchun ─────────────────────────────

void mcFixed;
void ab;

/** Yozma topshiriq (41–43): 25 ball, ko'p qismli masala; izohda — to'liq namunaviy yechim va M/A baholash sxemasi. */
const wr = (topic: string, prompt: string, explanation: string): SeedQuestion => ({
  type: 'writing',
  topic,
  difficulty: 3,
  prompt,
  points: 25,
  explanation,
});

const T = {
  atom: 'Atom tuzilishi va davriy jadval',
  bog: "Kimyoviy bog'lanish",
  reak: 'Kimyoviy reaksiyalar',
  erit: 'Eritmalar',
  sinf: 'Anorganik birikmalar sinflari',
  met: 'Metallar',
  nomet: 'Nometallar',
  ugl: 'Organik kimyo: uglevodorodlar',
  kis: 'Kislorodli organik birikmalar',
  mas: 'Masalalar',
};

const STAGES = { '1': '1-blok: 1–40-topshiriqlar (100 daqiqa)', '2': '2-blok: yozma topshiriqlar 41–43 (80 daqiqa)' };

const WRITTEN_NOTE =
  "Yechimni to'liq yozing: reaksiya tenglamalari, formulalar va hisoblash bosqichlari ko'rsatilsin. Yechimsiz yozilgan javob baholanmaydi. Topshiriq — 25 ball.";

const mock = (title: string, seed: number, part1: SeedQuestion[], part2: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'kimyo',
  kind: 'mock',
  title,
  minutes: 180,
  format: 'sequential',
  meta: { stageTitles: STAGES },
  sections: [
    { title: '1-blok: test va qisqa javobli topshiriqlar (1–40)', minutes: 100, stage: 1, questions: balance(part1, seed) },
    { title: '2-blok: yozma topshiriqlar (41–43)', minutes: 80, stage: 2, questions: part2 },
  ],
});

// ───────────────────────────── Mock #1 ─────────────────────────────

const mock1Part1: SeedQuestion[] = [
  // 1–13: umumiy kimyo
  mc(T.atom, 1, `Temir (Z = 26) izotopi ⁵⁶Fe atomi yadrosidagi neytronlar sonini toping.`, ['30', '26', '56', '82'],
    `Neytronlar soni massa soni va proton soni (tartib raqami) ayirmasiga teng: N = A − Z. Temir uchun Z = 26, A = 56, demak N = 56 − 26 = 30.`),
  mc(T.atom, 1, `Elektron konfiguratsiyasi 1s²2s²2p⁶3s²3p⁵ bo'lgan element qaysi?`, ['Xlor', 'Oltingugurt', 'Argon', 'Ftor'],
    `Elektronlar sonini qo'shamiz: 2 + 2 + 6 + 2 + 5 = 17. Tartib raqami 17 bo'lgan element — xlor (3-davr, VIIA guruh). Ftorda 2p⁵, argonda 3p⁶, oltingugurtda 3p⁴ bilan tugaydi.`),
  mc(T.atom, 2, `Qaysi qatorda elementlar atom radiusi ortib borish tartibida joylashgan?`, ['Cl, S, P, Si', 'Si, P, S, Cl', 'Na, Mg, Al, Si', 'Rb, K, Na, Li'],
    `Davr bo'ylab chapdan o'ngga yadro zaryadi ortadi va atom radiusi kichrayadi, guruhda yuqoridan pastga radius ortadi. 3-davrda radius Si > P > S > Cl, shuning uchun ortib borish tartibi Cl, S, P, Si. Qolgan qatorlarda radius kamayib boradi.`),
  mc(T.bog, 1, `Qaysi moddada ion bog' mavjud?`, ['KBr', 'HBr', 'Br₂', 'CBr₄'],
    `Ion bog' tipik metall va tipik nometall atomlari orasida hosil bo'ladi: kaliy elektronini bromga beradi, K⁺ va Br⁻ ionlari hosil bo'ladi. HBr va CBr₄ da bog' kovalent qutbli, Br₂ da esa kovalent qutbsiz.`),
  mc(T.bog, 2, `Qaysi molekula kovalent qutbli bog'lardan tuzilgan, lekin umuman qutbsiz (dipol momenti nolga teng)?`, ['CO₂', 'H₂O', 'NH₃', 'SO₂'],
    `CO₂ molekulasi chiziqli (O=C=O, uglerod sp-gibridlangan): ikki C=O bog'ining dipollari qarama-qarshi yo'nalgan va bir-birini yo'qotadi. H₂O va SO₂ burchakli, NH₃ piramida shaklida, shuning uchun ular qutbli molekulalar.`),
  mc(T.reak, 1, `Zn + 2HCl → ZnCl₂ + H₂↑ reaksiyasi qaysi turga kiradi?`, ["O'rin olish", 'Birikish', 'Parchalanish', 'Almashinish'],
    `Oddiy modda (rux) murakkab modda (HCl) tarkibidagi vodorod atomlarining o'rnini egallaydi va yangi oddiy modda (H₂) ajraladi. Bunday reaksiya o'rin olish reaksiyasi deyiladi; u bir vaqtda oksidlanish-qaytarilish reaksiyasidir.`),
  mc(T.reak, 2, `2KMnO₄ + 16HCl → 2KCl + 2MnCl₂ + 5Cl₂ + 8H₂O reaksiyasida oksidlovchi element va uning oksidlanish darajasi o'zgarishini ko'rsating.`,
    ['Mn: +7 → +2', 'Cl: −1 → 0', 'Mn: +6 → +2', 'Cl: 0 → −1'],
    `KMnO₄ da marganesning oksidlanish darajasi +7, MnCl₂ da +2: marganes 5 ta elektron qabul qiladi, demak u oksidlovchi. Xlor −1 dan 0 gacha oksidlanadi — u qaytaruvchi. Tenglama tenglashtirilgan: K 2 = 2, Mn 2 = 2, Cl 16 = 2 + 4 + 10, H 16 = 16, O 8 = 8.`),
  mc(T.reak, 2, `N₂ + 3H₂ ⇄ 2NH₃, ΔH < 0 sistemada muvozanatni ammiak hosil bo'lishi tomoniga siljitish uchun nima qilish kerak?`,
    ['Bosimni oshirish', 'Haroratni oshirish', 'Ammiak konsentratsiyasini oshirish', "Katalizator qo'shish"],
    `Le Shatelye prinsipi bo'yicha bosim oshirilsa, muvozanat gaz molekulalari kam tomonga siljiydi: chapda 4 mol, o'ngda 2 mol gaz. Reaksiya ekzotermik, shuning uchun haroratni oshirish muvozanatni chapga siljitadi; NH₃ qo'shish ham chapga siljitadi; katalizator muvozanatni siljitmaydi.`),
  mc(T.reak, 2, `Reaksiya 60 °C da 2 minutda tugaydi. Tezlikning harorat koeffitsiyenti γ = 2 bo'lsa, shu reaksiya 30 °C da qancha vaqtda tugaydi?`,
    ['16 minutda', '8 minutda', '6 minutda', '32 minutda'],
    `Vant-Goff qoidasi: harorat 30 °C ga pasayganda tezlik 2^(30/10) = 2³ = 8 marta kamayadi. Reaksiya vaqti tezlikka teskari proporsional, shuning uchun vaqt 8 marta ortadi: 2 · 8 = 16 minut.`),
  mc(T.erit, 1, `180 g suvda 20 g tuz eritildi. Eritmadagi tuzning massa ulushini toping.`, ['10%', '11,1%', '20%', '9%'],
    `Eritma massasi: 180 + 20 = 200 g. Massa ulushi ω = m(tuz) / m(eritma) = 20 / 200 = 0,1, ya'ni 10%. Tuz massasini suv massasiga bo'lish (20 / 180 ≈ 11,1%) xato.`),
  mc(T.erit, 2, `4 g natriy gidroksid eritilib, 250 ml eritma tayyorlandi. Eritmaning molyar konsentratsiyasini toping.`, ['0,4 mol/l', '0,1 mol/l', '1,6 mol/l', '0,016 mol/l'],
    `M(NaOH) = 23 + 16 + 1 = 40 g/mol, n = 4 / 40 = 0,1 mol. Hajm 250 ml = 0,25 l, shuning uchun C = 0,1 / 0,25 = 0,4 mol/l.`),
  mc(T.erit, 2, `Qaysi tuzning suvdagi eritmasi kislotali muhitga (pH < 7) ega?`, ['NH₄Cl', 'Na₂CO₃', 'KNO₃', 'CH₃COONa'],
    `Kuchsiz asos va kuchli kislotadan hosil bo'lgan tuz kation bo'yicha gidrolizlanadi: NH₄⁺ + H₂O ⇄ NH₃·H₂O + H⁺, muhit kislotali bo'ladi. Na₂CO₃ va CH₃COONa anion bo'yicha gidrolizlanib ishqoriy muhit beradi, KNO₃ gidrolizlanmaydi (muhit neytral).`),
  mc(T.sinf, 1, `Qaysi qatorda faqat kislotali oksidlar berilgan?`, ['CO₂, SO₃, P₂O₅', "CO, NO, N₂O", 'ZnO, Al₂O₃, BeO', 'CaO, Na₂O, MgO'],
    `CO₂, SO₃ va P₂O₅ suv bilan kislotalar (H₂CO₃, H₂SO₄, H₃PO₄) hosil qiladi va ishqorlar bilan reaksiyaga kirishadi — ular kislotali oksidlar. CO, NO, N₂O — tuz hosil qilmaydigan oksidlar; ZnO, Al₂O₃, BeO — amfoter; CaO, Na₂O, MgO — asosli oksidlar.`),
  // 14–19: anorganik kimyo
  mc(T.met, 1, `Qaysi metall odatdagi sharoitda suv bilan shiddatli reaksiyaga kirishib, ishqor hosil qiladi?`, ['Natriy', 'Mis', 'Kumush', 'Temir'],
    `Ishqoriy metallar suv bilan odatdagi sharoitda shiddatli reaksiyaga kirishadi: 2Na + 2H₂O → 2NaOH + H₂↑. Mis va kumush kuchlanishlar qatorida vodoroddan keyin turadi va suv bilan reaksiyaga kirishmaydi; temir sovuq suv bilan deyarli reaksiyaga kirishmaydi.`),
  mc(T.met, 2, `Temir xlor bilan reaksiyaga kirishganda X tuz, xlorid kislota bilan reaksiyaga kirishganda Y tuz hosil bo'ladi. X va Y ni aniqlang.`,
    ['X — FeCl₃, Y — FeCl₂', 'X — FeCl₂, Y — FeCl₃', 'X — FeCl₃, Y — FeCl₃', 'X — FeCl₂, Y — FeCl₂'],
    `Xlor kuchli oksidlovchi, u temirni +3 gacha oksidlaydi: 2Fe + 3Cl₂ → 2FeCl₃. Xlorid kislotadagi H⁺ ionlari kuchsizroq oksidlovchi, temir +2 gacha oksidlanadi: Fe + 2HCl → FeCl₂ + H₂↑.`),
  mc(T.met, 3, `Alyuminiy va magniy aralashmasining bir xil namunasi mo'l natriy gidroksid eritmasi bilan ishlanganda 6,72 l, mo'l xlorid kislota bilan ishlanganda 8,96 l vodorod (n.sh.) ajraldi. Aralashmadagi magniy massasini toping.`,
    ['2,4 g', '4,8 g', '9,6 g', '7,2 g'],
    `Ishqor bilan faqat alyuminiy reaksiyaga kirishadi: 2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑, n(H₂) = 6,72 / 22,4 = 0,3 mol. Kislota bilan alyuminiy yana shuncha (0,3 mol) vodorod beradi, qolgani magniydan: 0,4 − 0,3 = 0,1 mol H₂. Mg + 2HCl → MgCl₂ + H₂↑, demak n(Mg) = 0,1 mol, m(Mg) = 0,1 · 24 = 2,4 g.`),
  mc(T.nomet, 1, `Havoning hajm jihatidan eng katta qismini qaysi gaz tashkil etadi?`, ['Azot', 'Kislorod', 'Argon', 'Karbonat angidrid'],
    `Quruq havo hajmining taxminan 78% ini azot, 21% ini kislorod, qariyb 0,9% ini argon tashkil etadi; karbonat angidrid ulushi juda kichik (taxminan 0,04%).`),
  mc(T.nomet, 2, `Mis konsentrlangan sulfat kislota bilan qizdirilganda qaysi gaz ajraladi?`, ['SO₂', 'H₂', 'H₂S', 'SO₃'],
    `Konsentrlangan sulfat kislotada oksidlovchi — oltingugurt (+6). Mis kam faol metall bo'lgani uchun oltingugurt +4 gacha qaytariladi: Cu + 2H₂SO₄(konts.) → CuSO₄ + SO₂↑ + 2H₂O. Mis kislotalardan vodorodni siqib chiqarmaydi.`),
  mc(T.nomet, 3, `6,2 g fosfor mo'l kislorodda yondirildi va hosil bo'lgan oksid mo'l suvda eritildi. Hosil bo'lgan ortofosfat kislota massasini toping.`,
    ['19,6 g', '9,8 g', '14,2 g', '39,2 g'],
    `4P + 5O₂ → 2P₂O₅ va P₂O₅ + 3H₂O → 2H₃PO₄. Fosfor atomlari saqlanadi: n(H₃PO₄) = n(P) = 6,2 / 31 = 0,2 mol. M(H₃PO₄) = 3 + 31 + 64 = 98 g/mol, m = 0,2 · 98 = 19,6 g. (14,2 g — oraliq P₂O₅ ning massasi.)`),
  // 20–29: organik kimyo
  mc(T.ugl, 1, `Alkanlarning umumiy formulasini ko'rsating.`, ['CₙH₂ₙ₊₂', 'CₙH₂ₙ', 'CₙH₂ₙ₋₂', 'CₙH₂ₙ₋₆'],
    `Alkanlar — to'yingan asiklik uglevodorodlar, ularda faqat oddiy C–C bog'lar bor va umumiy formulasi CₙH₂ₙ₊₂ (masalan, CH₄, C₂H₆). CₙH₂ₙ — alkenlar va sikloalkanlar, CₙH₂ₙ₋₂ — alkinlar va alkadiyenlar, CₙH₂ₙ₋₆ — arenlar.`),
  mc(T.ugl, 2, `C₅H₁₂ tarkibli alkanning nechta struktura izomeri bor?`, ['3', '2', '4', '5'],
    `C₅H₁₂ uchun uchta uglerod skeleti mumkin: n-pentan (to'g'ri zanjir), 2-metilbutan va 2,2-dimetilpropan. Boshqa yozuvlar shu uchtasidan birini takrorlaydi (masalan, «3-metilbutan» aslida 2-metilbutan).`),
  mc(T.ugl, 1, `Quyidagi moddalardan qaysi biri bromli suvni rangsizlantiradi?`, ['Propen', 'Propan', 'Benzol', 'Siklogeksan'],
    `Bromli suvni qo'shbog'li (yoki uchbog'li) birikmalar rangsizlantiradi: CH₂=CH–CH₃ + Br₂ → CH₂Br–CHBr–CH₃. Propan va siklogeksan to'yingan, benzol esa barqaror aromatik sistema bo'lgani uchun bromli suv bilan birikish reaksiyasiga kirishmaydi.`),
  mc(T.ugl, 2, `Propenga vodorod bromid birikishidan asosan qaysi modda hosil bo'ladi?`, ['2-brompropan', '1-brompropan', '1,2-dibrompropan', '2-brompropen'],
    `Markovnikov qoidasi: vodorod qo'shbog'dagi ko'proq vodorodli uglerod atomiga (CH₂=), galogen esa kamroq vodorodli atomga birikadi. CH₂=CH–CH₃ + HBr → CH₃–CHBr–CH₃, ya'ni 2-brompropan hosil bo'ladi.`),
  mc(T.ugl, 3, `67,2 l (n.sh.) atsetilendan faollangan ko'mir ustida trimerlanish orqali benzol olindi. Mahsulot unumi 60% bo'lsa, necha gramm benzol olingan?`,
    ['46,8 g', '78 g', '140,4 g', '31,2 g'],
    `3C₂H₂ → C₆H₆ (C faol., t). n(C₂H₂) = 67,2 / 22,4 = 3 mol, nazariy n(C₆H₆) = 3 / 3 = 1 mol, ya'ni 78 g. Amaliy unum 60%: 78 · 0,6 = 46,8 g.`),
  mc(T.kis, 1, `Aldegidlarning funksional guruhini ko'rsating.`, ['–CHO', '–COOH', '–OH', '–COO–'],
    `Aldegid guruhi –CHO (karbonil guruh uglerodi vodorod atomi bilan bog'langan), masalan, CH₃CHO — etanal. –COOH — karboksil guruh (karbon kislotalar), –OH — gidroksil guruh (spirtlar), –COO– — murakkab efir guruhi.`),
  mc(T.kis, 2, `Etanol qizdirilgan mis(II) oksid bilan oksidlanganda qaysi organik modda hosil bo'ladi?`, ['Etanal (sirka aldegidi)', 'Sirka kislota', 'Etilen', 'Dietil efir'],
    `Birlamchi spirtlar CuO bilan aldegidgacha oksidlanadi: CH₃CH₂OH + CuO → CH₃CHO + Cu + H₂O. Mis oksidining qora rangi qizil misga o'zgaradi. Etilen va dietil efir etanolning sulfat kislota ishtirokida degidratlanishidan hosil bo'ladi.`),
  mc(T.kis, 2, `Sirka kislota etanol bilan konsentrlangan sulfat kislota ishtirokida qizdirilganda qaysi murakkab efir hosil bo'ladi?`, ['Etilatsetat', 'Metilatsetat', 'Etilformiat', 'Metilpropionat'],
    `Eterifikatsiya reaksiyasi: CH₃COOH + C₂H₅OH ⇄ CH₃COOC₂H₅ + H₂O. Hosil bo'lgan efir sirka kislota qoldig'i (atsetat) va etil radikalidan iborat — etilatsetat (sirka kislotaning etil efiri).`),
  mc(T.kis, 2, `Qaysi juftlikdagi ikkala modda ham kumush(I) oksidning ammiakli eritmasi bilan «kumush ko'zgu» reaksiyasini beradi?`,
    ['Chumoli kislota va glyukoza', 'Sirka kislota va glitserin', 'Etanol va saxaroza', 'Fenol va atseton'],
    `«Kumush ko'zgu» reaksiyasini aldegid guruhi (–CHO) bor moddalar beradi. Chumoli kislota HCOOH molekulasida aldegid guruhi bor, glyukoza esa aldegidospirt. Sirka kislota, glitserin, etanol, saxaroza (qaytarmaydigan disaxarid), fenol va atseton bu reaksiyani bermaydi.`),
  mc(T.kis, 3, `Etanol va fenol aralashmasi mo'l natriy bilan reaksiyaga kirishganda 6,72 l (n.sh.) vodorod ajraldi. Shu aralashma mo'l bromli suv bilan 33,1 g oq cho'kma hosil qildi. Aralashmadagi etanol massasini toping.`,
    ['23 g', '27,6 g', '9,2 g', '13,8 g'],
    `Bromli suv bilan faqat fenol reaksiyaga kirishadi: C₆H₅OH + 3Br₂ → C₆H₂Br₃OH↓ + 3HBr; M(C₆H₂Br₃OH) = 331 g/mol, n(fenol) = 33,1 / 331 = 0,1 mol. Natriy bilan 2ROH + 2Na → 2RONa + H₂↑, n(H₂) = 0,3 mol, shuning uchun spirt va fenolning umumiy miqdori 0,6 mol. n(etanol) = 0,6 − 0,1 = 0,5 mol, m = 0,5 · 46 = 23 g.`),
  // 30–32: kimyoviy tahlil
  mc(T.sinf, 1, `Eritmada sulfat ionini (SO₄²⁻) aniqlash uchun qaysi reaktivdan foydalaniladi?`, ['BaCl₂', 'AgNO₃', 'NaOH', 'KSCN'],
    `Ba²⁺ ionlari sulfat ioni bilan kislotalarda erimaydigan oq cho'kma hosil qiladi: Ba²⁺ + SO₄²⁻ → BaSO₄↓. AgNO₃ — xlorid ioniga, KSCN — Fe³⁺ ioniga reaktiv, NaOH esa ko'plab metall kationlarini gidroksid holida cho'ktiradi.`),
  mc(T.met, 2, `Temir(III) xlorid eritmasiga kaliy rodanid (KSCN) eritmasi qo'shilganda nima kuzatiladi?`,
    ["Qon-qizil rangli eritma hosil bo'ladi","Oq cho'kma tushadi", 'Rangsiz gaz ajraladi', "Sariq cho'kma tushadi"],
    `Rodanid ioni Fe³⁺ bilan to'q qizil (qon-qizil) rangli temir(III) rodanid kompleksini hosil qiladi: Fe³⁺ + 3SCN⁻ → Fe(SCN)₃. Bu Fe³⁺ ioniga xos sifat reaksiyasi; cho'kma yoki gaz hosil bo'lmaydi.`),
  mc(T.mas, 3, `20 ml sulfat kislota eritmasini neytrallash uchun 0,2 mol/l li natriy gidroksid eritmasidan 25 ml sarflandi. Kislotaning molyar konsentratsiyasini toping.`,
    ['0,125 mol/l', '0,25 mol/l', '0,0625 mol/l', '0,16 mol/l'],
    `n(NaOH) = 0,2 · 0,025 = 0,005 mol. H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O, shuning uchun n(H₂SO₄) = 0,005 / 2 = 0,0025 mol. C = 0,0025 / 0,020 = 0,125 mol/l. Ikki asosli kislotada 1 : 2 nisbatni hisobga olmaslik 0,25 mol/l degan xato javobga olib keladi.`),
  // 33–35: moslashtirish
  match(T.sinf, 2, `Moddalar va ular mansub bo'lgan sinflarni moslashtiring.`,
    ['Ca(OH)₂', 'NaHCO₃', 'Al₂O₃', 'HNO₃'],
    ['Nordon tuz', 'Amfoter oksid', 'Asos (ishqor)', 'Kislota', "O'rta tuz"],
    { '1': 'C', '2': 'A', '3': 'B', '4': 'D' },
    `Ca(OH)₂ — suvda biroz eriydigan asos (ishqor). NaHCO₃ — nordon tuz, chunki tarkibida almashinmagan vodorod atomi bor. Al₂O₃ ham kislotalar, ham ishqorlar bilan reaksiyaga kirishadi — amfoter oksid. HNO₃ — kuchli bir asosli kislota. «O'rta tuz» ortiqcha variant.`),
  match(T.nomet, 2, `Reaksiyaga kirishuvchi moddalar va ajralib chiqadigan gazni moslashtiring.`,
    ['Zn + HCl (suyult.)', 'CaCO₃ + HCl', 'Cu + HNO₃ (konts.)', 'NH₄Cl + NaOH (qizdirilganda)'],
    ['NO₂', 'CO₂', 'H₂', 'NH₃', 'NO'],
    { '1': 'C', '2': 'B', '3': 'A', '4': 'D' },
    `Rux xlorid kislotadan vodorodni siqib chiqaradi (H₂). Karbonatlar kislota bilan CO₂ ajratadi: CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O. Mis konsentrlangan nitrat kislotani NO₂ gacha qaytaradi: Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O. Ammoniy tuzlari ishqor bilan qizdirilganda NH₃ ajraladi. NO suyultirilgan nitrat kislota bilan hosil bo'ladi va bu yerda ortiqcha.`),
  match(T.kis, 3, `Moddalar va ular mansub bo'lgan organik birikmalar sinflarini moslashtiring.`,
    ['HCOOH', 'C₆H₅CH₂OH', 'CH₃COOC₂H₅', 'CH₃OCH₃'],
    ['Fenol', 'Aromatik spirt', 'Oddiy efir', 'Murakkab efir', 'Karbon kislota'],
    { '1': 'E', '2': 'B', '3': 'D', '4': 'C' },
    `HCOOH — chumoli (metan) kislota, karboksil guruhi bor. C₆H₅CH₂OH — benzil spirti: –OH guruhi benzol halqasiga emas, CH₂ guruhiga bog'langan, shuning uchun u fenol emas, aromatik spirt. CH₃COOC₂H₅ — etilatsetat, murakkab efir. CH₃–O–CH₃ — dimetil efir, oddiy efir. «Fenol» ortiqcha variant.`),
  // 36–40: qisqa javobli
  sh(T.mas, 2, `Tarkibida 12,04·10²³ ta kislorod atomi bo'lgan sulfat kislota massasini toping (g da). Javobni butun son ko'rinishida yozing.`, '49',
    `Kislorod atomlari miqdori: 12,04·10²³ / 6,02·10²³ = 2 mol. Bitta H₂SO₄ molekulasida 4 ta kislorod atomi bor, shuning uchun n(H₂SO₄) = 2 / 4 = 0,5 mol. m = 0,5 · 98 = 49 g.`),
  sh(T.erit, 2, `10% li natriy xlorid eritmasidan 200 g va 20% li natriy xlorid eritmasidan 300 g aralashtirildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '16',
    `Birinchi eritmada 200 · 0,1 = 20 g, ikkinchisida 300 · 0,2 = 60 g tuz bor. Umumiy tuz 80 g, eritma massasi 200 + 300 = 500 g. ω = 80 / 500 = 0,16, ya'ni 16%.`),
  sh(T.reak, 2, `Termokimyoviy tenglama: 2H₂ + O₂ → 2H₂O + 572 kJ. 8 g vodorod yonganda qancha issiqlik ajraladi (kJ da)? Javobni butun son ko'rinishida yozing.`, '1144',
    `n(H₂) = 8 / 2 = 4 mol. Tenglama bo'yicha 2 mol vodorod yonganda 572 kJ ajraladi, 4 mol uchun esa ikki baravar ko'p: 572 · 2 = 1144 kJ.`),
  sh(T.mas, 3, `Metan va etandan iborat 11,2 l (n.sh.) gaz aralashmasining massasi 10,8 g. Aralashmadagi metanning hajmiy ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '60',
    `Umumiy miqdor 11,2 / 22,4 = 0,5 mol. n(CH₄) = x, n(C₂H₆) = 0,5 − x: 16x + 30(0,5 − x) = 10,8, bundan 15 − 14x = 10,8 va x = 0,3 mol. Gazlar uchun hajmiy ulush mol ulushiga teng: 0,3 / 0,5 = 0,6, ya'ni 60%.`),
  sh(T.mas, 3, `Uch valentli metallning 5,4 g namunasi to'liq oksidlanganda 10,2 g oksid (M₂O₃) hosil bo'ldi. Metallning nisbiy atom massasini toping. Javobni butun son ko'rinishida yozing.`, '27',
    `Oksiddagi kislorod massasi: 10,2 − 5,4 = 4,8 g, n(O) = 4,8 / 16 = 0,3 mol. M₂O₃ formulasida metall va kislorod atomlari nisbati 2 : 3, shuning uchun n(M) = 0,3 · 2 / 3 = 0,2 mol. Ar(M) = 5,4 / 0,2 = 27 — bu alyuminiy.`),
];

const mock1Part2: SeedQuestion[] = [
  wr(T.reak, `**41-topshiriq (umumiy kimyo).** Hajmi 2 l bo'lgan yopiq idishga 0,5 mol vodorod va 0,5 mol yod bug'i kiritildi va idish T haroratgacha qizdirildi. H₂ + I₂ ⇄ 2HI muvozanati qaror topganda idishda 0,8 mol vodorod yodid bo'ldi.

**a)** Muvozanat holatidagi H₂, I₂ va HI ning molyar konsentratsiyalarini hisoblang.
**b)** Shu haroratdagi muvozanat konstantasi $K_c$ ni hisoblang.
**c)** Dastlabki vodorodning necha foizi reaksiyaga kirishgan?
**d)** Idish hajmi kamaytirilib, bosim 2 marta oshirilsa, muvozanat qanday siljiydi? Javobingizni asoslang.
**e)** Harorat ko'tarilganda $K_c$ kamayishi aniqlandi. To'g'ri reaksiya ekzotermikmi yoki endotermikmi? Asoslang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) Tenglama bo'yicha 2 mol HI hosil bo'lishi uchun 1 mol H₂ va 1 mol I₂ sarflanadi, demak 0,8 mol HI uchun 0,4 mol H₂ va 0,4 mol I₂ sarflangan. Muvozanatda: n(H₂) = 0,5 − 0,4 = 0,1 mol, n(I₂) = 0,1 mol, n(HI) = 0,8 mol. C = n / V: [H₂] = [I₂] = 0,1 / 2 = 0,05 mol/l, [HI] = 0,8 / 2 = 0,4 mol/l.
b) $K_c = \\frac{[\\mathrm{HI}]^2}{[\\mathrm{H_2}][\\mathrm{I_2}]} = \\frac{0{,}4^2}{0{,}05 \\cdot 0{,}05} = \\frac{0{,}16}{0{,}0025} = 64$.
c) α(H₂) = 0,4 / 0,5 = 0,8, ya'ni 80%.
d) Chapda 1 + 1 = 2 mol, o'ngda 2 mol gaz — gaz moddalar miqdori o'zgarmaydi. Bosim oshirilganda barcha konsentratsiyalar bir xil marta ortadi, konsentratsiyalar nisbati $K_c$ ga tengligicha qoladi, shuning uchun muvozanat siljimaydi.
e) Le Shatelye prinsipi bo'yicha harorat ko'tarilsa, muvozanat endotermik jarayon tomoniga siljiydi. $K_c$ kamaygani muvozanat chapga (teskari reaksiya tomoniga) siljiganini ko'rsatadi, demak teskari reaksiya endotermik, to'g'ri reaksiya esa ekzotermik (ΔH < 0).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 7 ball: M1 — stexiometrik nisbat (HI : H₂ = 2 : 1); M2 — muvozanatdagi miqdorlarni «boshlang'ich − sarflangan» orqali topish; M1 — C = n / V; A3 — uchta konsentratsiya (har biri 1 ball).
b) 6 ball: M3 — $K_c$ ifodasi to'g'ri yozilgan (HI konsentratsiyasi kvadratda); A3 — $K_c$ = 64.
c) 4 ball: M2 — α = sarflangan / boshlang'ich; A2 — 80%.
d) 4 ball: M2 — ikki tomondagi gaz mollari soni teng ekanini ko'rsatish; M2 — xulosa: muvozanat siljimaydi.
e) 4 ball: M2 — Le Shatelye prinsipi asosida tushuntirish; M2 — xulosa: to'g'ri reaksiya ekzotermik.`),
  wr(T.kis, `**42-topshiriq (organik kimyo).** 6 g organik modda X to'liq yondirilganda 13,2 g karbonat angidrid va 7,2 g suv hosil bo'ldi. X bug'ining vodorodga nisbatan zichligi 30 ga teng. X natriy bilan reaksiyaga kirishib vodorod ajratadi, qizdirilgan mis(II) oksid bilan oksidlanganda esa keton hosil qiladi.

**a)** X tarkibidagi uglerod, vodorod va kislorod massalarini hisoblang va moddaning eng oddiy formulasini aniqlang.
**b)** X ning molekulyar formulasini aniqlang.
**c)** X ning tuzilish formulasini yozing va uni nomlang; X ning natriy hamda mis(II) oksid bilan reaksiya tenglamalarini yozing.
**d)** 6 g X mo'l natriy bilan reaksiyaga kirishganda ajraladigan vodorod hajmini (n.sh.) hisoblang.
**e)** X bilan bir xil molekulyar formulaga ega bo'lgan barcha izomerlarning tuzilish formulalarini yozing va nomlang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) n(CO₂) = 13,2 / 44 = 0,3 mol, n(C) = 0,3 mol, m(C) = 3,6 g. n(H₂O) = 7,2 / 18 = 0,4 mol, n(H) = 0,8 mol, m(H) = 0,8 g. m(O) = 6 − 3,6 − 0,8 = 1,6 g, n(O) = 0,1 mol. C : H : O = 0,3 : 0,8 : 0,1 = 3 : 8 : 1, eng oddiy formula C₃H₈O.
b) M(X) = 2 · 30 = 60 g/mol; M(C₃H₈O) = 36 + 8 + 16 = 60 g/mol, demak molekulyar formula C₃H₈O.
c) X natriy bilan vodorod ajratadi — u spirt; oksidlanganda keton hosil qiladi — demak ikkilamchi spirt: CH₃–CH(OH)–CH₃, propan-2-ol (izopropil spirti).
2CH₃–CH(OH)–CH₃ + 2Na → 2CH₃–CH(ONa)–CH₃ + H₂↑
CH₃–CH(OH)–CH₃ + CuO → CH₃–CO–CH₃ (atseton) + Cu + H₂O (qizdirilganda).
d) n(X) = 6 / 60 = 0,1 mol, n(H₂) = 0,1 / 2 = 0,05 mol, V = 0,05 · 22,4 = 1,12 l.
e) C₃H₈O izomerlari: CH₃–CH₂–CH₂–OH — propan-1-ol; CH₃–CH(OH)–CH₃ — propan-2-ol; CH₃–O–CH₂–CH₃ — metiletil efir (metoksietan). Jami 3 ta izomer.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 6 ball: M3 — n(C) = n(CO₂), n(H) = 2n(H₂O), m(O) ayirma orqali; A2 — 3,6 g, 0,8 g, 1,6 g; A1 — eng oddiy formula C₃H₈O.
b) 4 ball: M2 — M = 2·D(H₂); A2 — 60 g/mol va molekulyar formula C₃H₈O.
c) 7 ball: M3 — ikkilamchi spirt ekanini asoslab, tuzilish formulasi va nomi; M2 — natriy bilan tenglama; M2 — CuO bilan tenglama (atseton hosil bo'lishi).
d) 4 ball: M2 — n(H₂) = n(spirt) / 2; A2 — 1,12 l.
e) 4 ball: M1 — propan-1-ol, M1 — propan-2-ol, M1 — metiletil efir, M1 — barcha nomlar to'g'ri.`),
  wr(T.met, `**43-topshiriq (anorganik kimyo).** Massasi 11,8 g bo'lgan alyuminiy va mis kukunlari aralashmasiga mo'l xlorid kislota qo'shilganda 6,72 l (n.sh.) gaz ajraldi. Erimay qolgan qoldiq ajratib olindi va mo'l konsentrlangan nitrat kislotada qizdirib eritildi.

**a)** Aralashma xlorid kislota bilan ishlanganda boradigan reaksiya tenglamasini yozing va mis nima uchun erimay qolganini tushuntiring.
**b)** Aralashmadagi metallarning massalari va massa ulushlarini (%) hisoblang.
**c)** Qoldiqning konsentrlangan nitrat kislota bilan reaksiya tenglamasini yozing va ajralgan gaz hajmini (n.sh.) hisoblang.
**d)** Shu reaksiyada hosil bo'lgan tuzning massasini hisoblang.
**e)** Nima uchun dastlabki aralashmani sovuq konsentrlangan nitrat kislotada to'liq eritib bo'lmaydi? Tushuntiring.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) 2Al + 6HCl → 2AlCl₃ + 3H₂↑. Mis metallarning elektrokimyoviy kuchlanishlar qatorida vodoroddan keyin turadi, shuning uchun xlorid kislotadan vodorodni siqib chiqarmaydi va qoldiqda qoladi.
b) n(H₂) = 6,72 / 22,4 = 0,3 mol, n(Al) = 0,3 · 2 / 3 = 0,2 mol, m(Al) = 0,2 · 27 = 5,4 g. m(Cu) = 11,8 − 5,4 = 6,4 g. ω(Al) = 5,4 / 11,8 ≈ 45,8%, ω(Cu) = 6,4 / 11,8 ≈ 54,2%.
c) Cu + 4HNO₃(konts.) → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O. n(Cu) = 6,4 / 64 = 0,1 mol, n(NO₂) = 0,2 mol, V(NO₂) = 0,2 · 22,4 = 4,48 l.
d) n(Cu(NO₃)₂) = n(Cu) = 0,1 mol; M(Cu(NO₃)₂) = 64 + 2 · 62 = 188 g/mol; m = 18,8 g.
e) Sovuq konsentrlangan nitrat kislota alyuminiyni passivlaydi: metall sirtida zich, erimaydigan oksid parda (Al₂O₃) hosil bo'ladi va reaksiya to'xtaydi. Shuning uchun aralashmadagi mis eriydi, alyuminiy esa erimay qoladi.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 4 ball: M2 — tenglashtirilgan tenglama; M2 — misning kuchlanishlar qatoridagi o'rni bilan tushuntirish.
b) 8 ball: M2 — n(Al) ni n(H₂) dan 2 : 3 nisbatda topish; A2 — m(Al) = 5,4 g; M1 — m(Cu) ayirma orqali; A3 — 6,4 g, 45,8%, 54,2% (har biri 1 ball).
c) 5 ball: M2 — tenglashtirilgan tenglama (NO₂ hosil bo'lishi); M2 — n(NO₂) = 2n(Cu); A1 — 4,48 l.
d) 4 ball: M2 — n(tuz) = n(Cu) va molyar massa; A2 — 18,8 g.
e) 4 ball: M2 — passivlanish hodisasi (oksid parda); M2 — natija: alyuminiy erimaydi.`),
];

// ───────────────────────────── Mock #2 ─────────────────────────────

const mock2Part1: SeedQuestion[] = [
  // 1–13: umumiy kimyo
  mc(T.atom, 1, `Sulfid ioni S²⁻ dagi elektronlar sonini toping.`, ['18', '16', '14', '32'],
    `Oltingugurtning tartib raqami 16, neytral atomda 16 ta elektron bor. S²⁻ ioni ikkita qo'shimcha elektron qabul qilgan: 16 + 2 = 18 ta elektron (argon atomi kabi konfiguratsiya).`),
  mc(T.atom, 1, `Asosiy holatdagi azot atomida nechta juftlashmagan elektron bor?`, ['3', '1', '2', '5'],
    `Azotning konfiguratsiyasi 1s²2s²2p³. Xund qoidasi bo'yicha uchta 2p-elektron uchta p-orbitalda bittadan joylashadi, shuning uchun juftlashmagan elektronlar soni 3 ta.`),
  mc(T.atom, 2, `Qaysi qatorda elementlarning metallik xossalari kuchayib boradi?`, ['Mg, Ca, Sr, Ba', 'Na, Mg, Al, Si', 'K, Na, Li, Be', 'Ba, Sr, Ca, Mg'],
    `Asosiy guruhcha bo'ylab yuqoridan pastga atom radiusi ortadi, tashqi elektronlar yadrodan uzoqlashadi va oson beriladi — metallik xossalari kuchayadi. Mg, Ca, Sr, Ba — IIA guruhda yuqoridan pastga tartib. Davr bo'ylab (Na → Si) va guruhda pastdan yuqoriga metallik xossalar susayadi.`),
  mc(T.bog, 2, `Qaysi zarrachada kimyoviy bog'lardan biri donor-akseptor mexanizm bo'yicha hosil bo'lgan?`, ['NH₄⁺', 'NH₃', 'CH₄', 'H₂O'],
    `Ammoniy ioni hosil bo'lishida azot atomining bo'linmagan elektron jufti (donor) vodorod ionining bo'sh orbitaliga (akseptor) o'tadi: NH₃ + H⁺ → NH₄⁺. NH₃, CH₄ va H₂O molekulalaridagi bog'lar oddiy almashinish mexanizmi bo'yicha hosil bo'ladi.`),
  mc(T.bog, 1, `Qaysi modda molekulyar kristall panjaraga ega?`, ['Yod (I₂)', 'Osh tuzi (NaCl)', 'Olmos (C)', 'Temir (Fe)'],
    `Yod kristallarining tugunlarida I₂ molekulalari turadi, ular kuchsiz molekulalararo kuchlar bilan bog'langan — shuning uchun yod oson sublimatlanadi. NaCl — ion, olmos — atom, temir — metall kristall panjaraga ega.`),
  mc(T.reak, 1, `Qaysi reaksiya oksidlanish-qaytarilish reaksiyasi hisoblanadi?`,
    ['Fe + CuSO₄ → FeSO₄ + Cu', 'NaOH + HCl → NaCl + H₂O', 'CaCO₃ → CaO + CO₂', 'BaCl₂ + Na₂SO₄ → BaSO₄ + 2NaCl'],
    `Birinchi reaksiyada temir 0 dan +2 gacha oksidlanadi, mis esa +2 dan 0 gacha qaytariladi — oksidlanish darajalari o'zgaradi. Qolgan reaksiyalarda (neytrallanish, karbonatning parchalanishi, ion almashinish) hech bir elementning oksidlanish darajasi o'zgarmaydi.`),
  mc(T.reak, 2, `Cu + HNO₃(suyult.) → Cu(NO₃)₂ + NO + H₂O reaksiya tenglamasi tenglashtirilgandan keyin barcha koeffitsiyentlar yig'indisini toping.`, ['20', '10', '18', '22'],
    `Elektron balans: Cu⁰ − 2e → Cu⁺², N⁺⁵ + 3e → N⁺²; umumiy karrali 6, demak 3Cu va 2NO. Tenglama: 3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO + 4H₂O (N: 8 = 6 + 2, O: 24 = 18 + 2 + 4). Koeffitsiyentlar yig'indisi 3 + 8 + 3 + 2 + 4 = 20. (10 — konsentrlangan kislota bilan NO₂ hosil bo'ladigan reaksiyaning yig'indisi.)`),
  mc(T.reak, 2, `CaCO₃(q) ⇄ CaO(q) + CO₂(g), ΔH > 0 sistemada muvozanatni o'ngga siljitish uchun nima qilish kerak?`,
    ['Haroratni oshirish', 'Bosimni oshirish', "Sistemaga CO₂ qo'shish", "Katalizator qo'shish"],
    `To'g'ri reaksiya endotermik, shuning uchun harorat oshirilganda muvozanat o'ngga siljiydi. O'ng tomonda gaz bor, chapda yo'q: bosimni oshirish yoki CO₂ qo'shish muvozanatni chapga siljitadi. Katalizator muvozanat holatiga ta'sir qilmaydi.`),
  mc(T.reak, 2, `2NO + O₂ → 2NO₂ reaksiyasi uchun tezlik tenglamasi v = k·[NO]²·[O₂]. Azot(II) oksid konsentratsiyasi 3 marta oshirilsa, reaksiya tezligi necha marta ortadi?`, ['9', '3', '6', '27'],
    `Tezlik NO konsentratsiyasining kvadratiga proporsional. [NO] 3 marta oshirilsa, tezlik 3² = 9 marta ortadi (O₂ konsentratsiyasi o'zgarmaydi).`),
  mc(T.erit, 2, `15 g shakardan 5% li eritma tayyorlash uchun necha gramm suv kerak?`, ['285 g', '300 g', '315 g', '75 g'],
    `Eritma massasi: m = 15 / 0,05 = 300 g. Suv massasi: 300 − 15 = 285 g. 300 g — eritmaning o'zi, suv emas.`),
  mc(T.erit, 1, `Quyidagilardan qaysi biri kuchli elektrolit?`, ['HNO₃', 'CH₃COOH', 'H₂CO₃', 'NH₃·H₂O'],
    `Nitrat kislota suvli eritmada deyarli to'liq ionlarga dissotsilanadi: HNO₃ → H⁺ + NO₃⁻, shuning uchun u kuchli elektrolit. Sirka kislota, karbonat kislota va ammiak gidrati qisman dissotsilanadi — kuchsiz elektrolitlar.`),
  mc(T.erit, 2, `0,01 mol/l li xlorid kislota eritmasining pH qiymatini toping (kislota to'liq dissotsilanadi deb hisoblang).`, ['2', '1', '12', '3'],
    `HCl → H⁺ + Cl⁻ bo'lgani uchun [H⁺] = 0,01 = 10⁻² mol/l. pH = −lg[H⁺] = −lg 10⁻² = 2. 12 — shunday konsentratsiyali ishqor eritmasining pH qiymati bo'lardi.`),
  mc(T.sinf, 2, `Qaysi juftlikdagi moddalar o'zaro reaksiyaga kirishadi?`, ['CO₂ va Ca(OH)₂', 'CaO va KOH', 'SiO₂ va H₂O', 'Cu va HCl (suyult.)'],
    `Kislotali oksid asos bilan reaksiyaga kirishadi: CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O (ohakli suvning loyqalanishi). Asosli oksid ishqor bilan reaksiyaga kirishmaydi, SiO₂ suvda erimaydi va u bilan reaksiyaga kirishmaydi, mis vodoroddan keyin turgani uchun suyultirilgan xlorid kislota bilan reaksiyaga kirishmaydi.`),
  // 14–19: anorganik kimyo
  mc(T.met, 1, `Qaysi metall xona haroratida suyuq holatda bo'ladi?`, ['Simob', 'Volfram', 'Natriy', "Qo'rg'oshin"],
    `Simob (Hg) — odatdagi sharoitda suyuq bo'lgan yagona metall, uning suyuqlanish harorati taxminan −39 °C. Volfram eng qiyin suyuqlanadigan metall, natriy (≈98 °C) va qo'rg'oshin (≈327 °C) xona haroratida qattiq.`),
  mc(T.met, 2, `Mis(II) sulfatning suvli eritmasi inert elektrodlar bilan elektroliz qilinganda elektrodlarda qanday moddalar ajraladi?`,
    ['Katodda Cu, anodda O₂', 'Katodda H₂, anodda O₂', 'Katodda Cu, anodda SO₂', 'Katodda H₂, anodda SO₂'],
    `Mis kuchlanishlar qatorida vodoroddan keyin turadi, shuning uchun katodda Cu²⁺ + 2e → Cu qaytariladi. Kislorodli anion SO₄²⁻ anodda oksidlanmaydi, uning o'rniga suv oksidlanadi: 2H₂O − 4e → O₂ + 4H⁺. Umumiy tenglama: 2CuSO₄ + 2H₂O → 2Cu + O₂ + 2H₂SO₄.`),
  mc(T.met, 3, `Temir plastinka mis(II) sulfat eritmasiga tushirildi. Biroz vaqtdan keyin plastinka massasi 0,8 g ga ortdi. Plastinkaga qancha mis o'tirgan?`,
    ['6,4 g', '5,6 g', '0,8 g', '3,2 g'],
    `Fe + CuSO₄ → FeSO₄ + Cu. Har 1 mol reaksiyada 56 g temir eritmaga o'tadi va 64 g mis o'tiradi, plastinka massasi 64 − 56 = 8 g ga ortadi. Δm = 0,8 g bo'lsa, n = 0,8 / 8 = 0,1 mol, m(Cu) = 0,1 · 64 = 6,4 g (5,6 g — erigan temir massasi).`),
  mc(T.nomet, 1, `Kislorodning allotropik shakl o'zgarishi qaysi?`, ['Ozon', 'Grafit', 'Qizil fosfor', 'Rombik oltingugurt'],
    `Ozon O₃ — kislorod elementining ikkinchi oddiy moddasi (allotropik shakl o'zgarishi). Grafit — uglerodning, qizil fosfor — fosforning, rombik oltingugurt — oltingugurtning allotropik shakl o'zgarishlari.`),
  mc(T.nomet, 2, `Ammoniy xlorid ishqor bilan qizdirilganda ajraladigan gaz qaysi va uni qanday aniqlash mumkin?`,
    ["NH₃; nam qizil lakmus qog'oz ko'karadi", "NH₃; nam ko'k lakmus qog'oz qizaradi", "HCl; nam ko'k lakmus qog'oz qizaradi", "N₂; yonib turgan cho'p o'chadi"],
    `NH₄Cl + NaOH → NaCl + NH₃↑ + H₂O (qizdirilganda). Ammiak suvda eriganda ishqoriy muhit hosil qiladi (NH₃ + H₂O ⇄ NH₄⁺ + OH⁻), shuning uchun nam qizil lakmus qog'oz ko'karadi; gazning o'tkir hidi ham seziladi.`),
  mc(T.nomet, 3, `3,2 g oltingugurt yondirildi, hosil bo'lgan SO₂ katalizator ishtirokida SO₃ gacha oksidlandi (unum 80%), so'ngra SO₃ to'liq suvga yuttirildi. Necha gramm sulfat kislota olingan?`,
    ['7,84 g', '9,8 g', '6,4 g', '12,25 g'],
    `S + O₂ → SO₂, 2SO₂ + O₂ ⇄ 2SO₃, SO₃ + H₂O → H₂SO₄. n(S) = 3,2 / 32 = 0,1 mol = n(SO₂); 80% unum bilan n(SO₃) = 0,08 mol = n(H₂SO₄). m = 0,08 · 98 = 7,84 g. (6,4 g — SO₃ ning massasi, 9,8 g — unumni hisobga olmagan natija.)`),
  // 20–29: organik kimyo
  mc(T.ugl, 1, `CH₃–CH(CH₃)–CH₃ moddasi xalqaro nomenklatura bo'yicha qanday nomlanadi?`, ['2-metilpropan', '2-metilbutan', 'Butan', '1,1-dimetiletan'],
    `Eng uzun zanjir 3 ta uglerod atomidan iborat (propan), ikkinchi uglerod atomida metil o'rinbosari bor: 2-metilpropan (izobutan). Molekulada jami 4 ta uglerod, shuning uchun 2-metilbutan noto'g'ri; «1,1-dimetiletan» nomida eng uzun zanjir noto'g'ri tanlangan.`),
  mc(T.ugl, 1, `Atsetilen molekulasidagi uglerod atomlarining gibridlanish turini ko'rsating.`, ['sp', 'sp²', 'sp³', 'sp va sp²'],
    `Atsetilen HC≡CH da har bir uglerod atomi ikkita σ-bog' hosil qiladi va ikkita π-bog'da qatnashadi, shuning uchun u sp-gibridlangan. Molekula chiziqli, bog'lar orasidagi burchak 180°.`),
  mc(T.ugl, 2, `Brommetan va brometan aralashmasiga metall natriy ta'sir ettirilganda qaysi alkanlar hosil bo'ladi?`,
    ['Etan, propan va butan', 'Faqat propan', 'Metan, etan va propan', 'Propan va butan'],
    `Vyurs reaksiyasida ikki alkil radikali birikadi. Radikallar CH₃– va C₂H₅– bo'lgani uchun uch xil birikish mumkin: CH₃–CH₃ (etan), CH₃–C₂H₅ (propan) va C₂H₅–C₂H₅ (butan).`),
  mc(T.ugl, 2, `Benzol temir(III) bromid ishtirokida brom bilan reaksiyaga kirishganda nima hosil bo'ladi va reaksiya qaysi turga kiradi?`,
    ["C₆H₅Br, o'rin olish reaksiyasi", 'C₆H₆Br₆, birikish reaksiyasi', 'C₆H₅Br, birikish reaksiyasi', "C₆H₆Br₆, o'rin olish reaksiyasi"],
    `Katalizator (FeBr₃) ishtirokida benzol halqasidagi vodorod atomi brom bilan almashinadi: C₆H₆ + Br₂ → C₆H₅Br + HBr. Aromatik sistema saqlanib qoladi — bu elektrofil o'rin olish reaksiyasi. Benzolning galogenlar bilan birikishi (masalan, C₆H₆Cl₆ hosil bo'lishi) faqat yorug'lik ta'sirida, katalizatorsiz boradi.`),
  mc(T.ugl, 3, `2,24 g alken 3,2% li bromli suvning 200 g ini to'liq rangsizlantirdi. Alkenning molekulyar formulasini aniqlang.`, ['C₄H₈', 'C₃H₆', 'C₅H₁₀', 'C₂H₄'],
    `m(Br₂) = 200 · 0,032 = 6,4 g, n(Br₂) = 6,4 / 160 = 0,04 mol. Alken brom bilan 1 : 1 nisbatda birikadi: n(alken) = 0,04 mol, M = 2,24 / 0,04 = 56 g/mol. CₙH₂ₙ uchun 14n = 56, n = 4 — C₄H₈.`),
  mc(T.kis, 1, `Quyidagilardan qaysi biri disaxarid?`, ['Saxaroza', 'Glyukoza', 'Fruktoza', 'Kraxmal'],
    `Saxaroza C₁₂H₂₂O₁₁ gidrolizlanganda bir molekula glyukoza va bir molekula fruktoza hosil qiladi — u disaxarid. Glyukoza va fruktoza — monosaxaridlar, kraxmal — polisaxarid.`),
  mc(T.kis, 2, `Glitserinni aniqlash uchun qaysi sifat reaksiyasidan foydalaniladi?`,
    ["Yangi tayyorlangan Cu(OH)₂ bilan to'q ko'k eritma hosil bo'lishi", "Bromli suv bilan oq cho'kma hosil bo'lishi", "FeCl₃ bilan binafsha rang paydo bo'lishi", "Kumush(I) oksidning ammiakli eritmasi bilan «kumush ko'zgu» hosil bo'lishi"],
    `Ko'p atomli spirtlar (glitserin, etilenglikol) yangi tayyorlangan mis(II) gidroksidni eritib, to'q ko'k rangli kompleks birikma hosil qiladi. Bromli suv bilan oq cho'kma va FeCl₃ bilan binafsha rang — fenolga xos, «kumush ko'zgu» — aldegidlarga xos reaksiyalar.`),
  mc(T.kis, 2, `Quyidagi kislotalardan qaysi biri eng kuchli?`, ['ClCH₂COOH', 'CH₃COOH', 'HCOOH', 'CH₃CH₂COOH'],
    `Elektronoakseptor xlor atomi O–H bog'ini qutblaydi va karboksilat ionini barqarorlashtiradi, shuning uchun xlorsirka kislota sirka kislotadan ancha kuchli. Alkil radikallari elektronodonor bo'lib, kislotalikni susaytiradi: CH₃CH₂COOH < CH₃COOH < HCOOH < ClCH₂COOH.`),
  mc(T.kis, 3, `C₄H₈O₂ tarkibli murakkab efirlarning nechta struktura izomeri mavjud?`, ['4', '3', '2', '6'],
    `Efirlar: HCOOCH₂CH₂CH₃ (propilformiat), HCOOCH(CH₃)₂ (izopropilformiat), CH₃COOC₂H₅ (etilatsetat), C₂H₅COOCH₃ (metilpropionat). Jami 4 ta. Shu formulaga mos karbon kislotalar (butan va 2-metilpropan kislotalar) murakkab efir emas.`),
  mc(T.kis, 3, `Chumoli va sirka kislotalardan iborat 8,3 g aralashma kumush(I) oksidning mo'l ammiakli eritmasi bilan ishlanganda 10,8 g kumush ajraldi. Aralashmadagi sirka kislota massasini toping.`,
    ['6 g', '3,7 g', '2,3 g', '4,6 g'],
    `«Kumush ko'zgu» reaksiyasini faqat chumoli kislota beradi: HCOOH + Ag₂O → CO₂ + H₂O + 2Ag. n(Ag) = 10,8 / 108 = 0,1 mol, n(HCOOH) = 0,05 mol, m = 0,05 · 46 = 2,3 g. m(CH₃COOH) = 8,3 − 2,3 = 6 g. Agar 1 : 2 nisbat hisobga olinmasa, 3,7 g degan xato javob chiqadi.`),
  // 30–32: kimyoviy tahlil
  mc(T.sinf, 1, `Xlorid ionini (Cl⁻) aniqlash uchun qaysi reaktiv ishlatiladi?`, ['AgNO₃', 'BaCl₂', 'KSCN', 'Fenolftalein'],
    `Kumush ionlari xlorid ioni bilan nitrat kislotada erimaydigan oq suzmasimon cho'kma hosil qiladi: Ag⁺ + Cl⁻ → AgCl↓. BaCl₂ sulfat ioniga, KSCN Fe³⁺ ioniga reaktiv, fenolftalein esa ishqoriy muhit indikatori.`),
  mc(T.erit, 2, `Fenolftalein qaysi tuzning suvli eritmasida malina rangga kiradi?`, ['Na₂CO₃', 'NaCl', 'NH₄Cl', 'Na₂SO₄'],
    `Na₂CO₃ kuchli asos va kuchsiz kislotadan hosil bo'lgan, anion bo'yicha gidrolizlanadi: CO₃²⁻ + H₂O ⇄ HCO₃⁻ + OH⁻, muhit ishqoriy bo'ladi va fenolftalein malina rangga kiradi. NaCl va Na₂SO₄ eritmalari neytral, NH₄Cl eritmasi kislotali.`),
  mc(T.mas, 3, `50 g natriy sulfat eritmasiga mo'l bariy xlorid eritmasi qo'shilganda 2,33 g cho'kma hosil bo'ldi. Dastlabki eritmadagi natriy sulfatning massa ulushini toping.`,
    ['2,84%', '4,66%', '1,42%', '5,68%'],
    `Na₂SO₄ + BaCl₂ → BaSO₄↓ + 2NaCl. M(BaSO₄) = 137 + 32 + 64 = 233 g/mol, n = 2,33 / 233 = 0,01 mol = n(Na₂SO₄). m(Na₂SO₄) = 0,01 · 142 = 1,42 g, ω = 1,42 / 50 = 0,0284, ya'ni 2,84%.`),
  // 33–35: moslashtirish
  match(T.bog, 2, `Moddalar va ulardagi kimyoviy bog' turini moslashtiring.`,
    ['CaF₂', 'O₂', 'H₂S', 'Cu'],
    ["Metall bog'", "Ion bog'", "Kovalent qutbsiz bog'", "Kovalent qutbli bog'", "Vodorod bog'"],
    { '1': 'B', '2': 'C', '3': 'D', '4': 'A' },
    `CaF₂ — tipik metall va tipik nometall birikmasi, ion bog'. O₂ — bir xil nometall atomlari, kovalent qutbsiz bog'. H₂S — har xil nometallar, elektromanfiyliklar farqi kichik — kovalent qutbli bog'. Mis — metall, kristallda metall bog'. «Vodorod bog'» ortiqcha variant (molekulalararo bog').`),
  match(T.met, 2, `Metallar va ularni sanoatda olish usullarini moslashtiring.`,
    ['Alyuminiy', 'Natriy', "Cho'yan (temir)", 'Volfram'],
    ['Domna pechida temir rudasini koks va CO bilan qaytarish', 'Oksidini (WO₃) yuqori haroratda vodorod bilan qaytarish', 'Al₂O₃ ning kriolitdagi suyuqlanmasini elektroliz qilish', 'NaCl suyuqlanmasini elektroliz qilish', 'Tuzining suvli eritmasini elektroliz qilish'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    `Alyuminiy Al₂O₃ ning eritilgan kriolitdagi eritmasini elektroliz qilib olinadi. Natriy juda faol, uni faqat NaCl suyuqlanmasini elektroliz qilib olish mumkin (suvli eritmada katodda vodorod ajraladi). Cho'yan domna pechida temir oksidlarini koks va CO bilan qaytarib olinadi. Volfram WO₃ ni vodorod bilan qaytarib olinadi. Oxirgi usul bu metallar uchun ishlatilmaydi.`),
  match(T.ugl, 3, `Reaksiyaga kirishuvchi moddalar (sharoitlar) va asosiy organik mahsulotni moslashtiring.`,
    ['C₂H₂ + H₂O (Hg²⁺, H⁺)', 'CaC₂ + H₂O', 'C₂H₅OH (H₂SO₄ konts., t > 140 °C)', 'CH₃COONa + NaOH (qattiq, t)'],
    ['Etilen', 'Metan', 'Atsetaldegid', 'Atsetilen', 'Etan'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    `Kucherov reaksiyasi: C₂H₂ + H₂O → CH₃CHO (atsetaldegid). Kalsiy karbid gidrolizi: CaC₂ + 2H₂O → Ca(OH)₂ + C₂H₂ (atsetilen). Etanolning yuqori haroratdagi molekula ichki degidratlanishi: C₂H₅OH → C₂H₄ + H₂O (etilen). Natriy atsetatni ishqor bilan suyuqlantirish: CH₃COONa + NaOH → CH₄ + Na₂CO₃ (metan). «Etan» ortiqcha variant.`),
  // 36–40: qisqa javobli
  sh(T.atom, 2, `Tabiiy xlor ikki izotopdan — ³⁵Cl va ³⁷Cl dan iborat, uning o'rtacha nisbiy atom massasi 35,5. Tabiiy xlordagi ³⁵Cl izotopining ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '75',
    `³⁵Cl ulushini x deb olamiz: 35x + 37(1 − x) = 35,5. Bundan 37 − 2x = 35,5 va x = 0,75, ya'ni 75%. Tekshirish: 35 · 0,75 + 37 · 0,25 = 26,25 + 9,25 = 35,5.`),
  sh(T.mas, 2, `Azot va kisloroddan iborat 8,96 l (n.sh.) gaz aralashmasining massasi 12 g. Aralashmadagi kislorodning hajmini toping (l da, n.sh.). Javobni o'nli kasr ko'rinishida yozing.`, '4.48',
    `Umumiy miqdor 8,96 / 22,4 = 0,4 mol. n(O₂) = y, n(N₂) = 0,4 − y: 28(0,4 − y) + 32y = 12, bundan 11,2 + 4y = 12 va y = 0,2 mol. V(O₂) = 0,2 · 22,4 = 4,48 l.`),
  sh(T.erit, 2, `25 g mis kuporosi (CuSO₄·5H₂O) 175 g suvda eritildi. Hosil bo'lgan eritmadagi mis(II) sulfatning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '8',
    `M(CuSO₄·5H₂O) = 160 + 5 · 18 = 250 g/mol, n = 25 / 250 = 0,1 mol, ichidagi suvsiz tuz m(CuSO₄) = 0,1 · 160 = 16 g. Eritma massasi 25 + 175 = 200 g. ω = 16 / 200 = 0,08, ya'ni 8%.`),
  sh(T.reak, 3, `Reaksiya tenglamasini tenglashtiring: KMnO₄ + H₂O₂ + H₂SO₄ → MnSO₄ + K₂SO₄ + O₂ + H₂O. Barcha koeffitsiyentlar yig'indisini toping. Javobni butun son ko'rinishida yozing.`, '26',
    `Elektron balans: Mn⁺⁷ + 5e → Mn⁺², 2O⁻¹ − 2e → O₂⁰; karrali 10, demak 2KMnO₄ va 5H₂O₂ (5O₂). Tenglama: 2KMnO₄ + 5H₂O₂ + 3H₂SO₄ → 2MnSO₄ + K₂SO₄ + 5O₂ + 8H₂O (S: 3 = 2 + 1; H: 10 + 6 = 16; O: 8 + 10 + 12 = 30 = 8 + 4 + 10 + 8). Yig'indi: 2 + 5 + 3 + 2 + 1 + 5 + 8 = 26.`),
  sh(T.mas, 3, `Rux va rux oksididan iborat 14,6 g aralashma mo'l xlorid kislotada eritilganda 2,24 l (n.sh.) gaz ajraldi. Hosil bo'lgan rux xloridning umumiy massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.`, '27.2',
    `Gazni faqat rux beradi: Zn + 2HCl → ZnCl₂ + H₂↑, n(Zn) = n(H₂) = 0,1 mol, m(Zn) = 6,5 g. m(ZnO) = 14,6 − 6,5 = 8,1 g, n(ZnO) = 8,1 / 81 = 0,1 mol; ZnO + 2HCl → ZnCl₂ + H₂O. Jami n(ZnCl₂) = 0,2 mol, m = 0,2 · 136 = 27,2 g.`),
];

const mock2Part2: SeedQuestion[] = [
  wr(T.reak, `**41-topshiriq (umumiy kimyo).** Massasi 200 g bo'lgan 16% li mis(II) sulfat eritmasi inert elektrodlar bilan 5 A tok kuchida elektroliz qilindi. Eritmadagi mis(II) sulfatning yarmi parchalanganda elektroliz to'xtatildi (Faradey soni F = 96500 Kl/mol).

**a)** Katod va anodda boradigan jarayonlarni hamda elektrolizning umumiy tenglamasini yozing.
**b)** Katodda ajralgan mis massasini va anodda ajralgan gaz hajmini (n.sh.) hisoblang.
**c)** Elektrolizdan keyingi eritma massasini va undagi moddalarning massa ulushlarini (%) hisoblang.
**d)** Elektrolizdan o'tgan elektr miqdorini va elektroliz davomiyligini hisoblang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) Katod (−): Cu²⁺ + 2e → Cu. Anod (+): 2H₂O − 4e → O₂↑ + 4H⁺ (sulfat ioni oksidlanmaydi). Umumiy: 2CuSO₄ + 2H₂O → 2Cu + O₂↑ + 2H₂SO₄.
b) m(CuSO₄) = 200 · 0,16 = 32 g, n = 32 / 160 = 0,2 mol; yarmi parchalangan: 0,1 mol. n(Cu) = 0,1 mol, m(Cu) = 6,4 g. n(O₂) = 0,05 mol, V(O₂) = 0,05 · 22,4 = 1,12 l.
c) Eritmadan mis va kislorod chiqib ketadi: m(O₂) = 0,05 · 32 = 1,6 g; m(eritma) = 200 − 6,4 − 1,6 = 192 g. Eritmada 0,1 mol CuSO₄ (16 g) qolgan va 0,1 mol H₂SO₄ (9,8 g) hosil bo'lgan. ω(CuSO₄) = 16 / 192 ≈ 8,33%, ω(H₂SO₄) = 9,8 / 192 ≈ 5,10%.
d) 0,1 mol Cu uchun 0,2 mol elektron kerak: Q = 0,2 · 96500 = 19300 Kl. t = Q / I = 19300 / 5 = 3860 s ≈ 64,3 min (1 soat 4 minutga yaqin).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 6 ball: M2 — katod jarayoni; M2 — anod jarayoni (suvning oksidlanishi); M2 — tenglashtirilgan umumiy tenglama.
b) 6 ball: M2 — parchalangan CuSO₄ miqdori va n(Cu) = n(CuSO₄); A2 — 6,4 g; M1 — n(O₂) = n(Cu) / 2; A1 — 1,12 l.
c) 7 ball: M2 — eritma massasidan Cu va O₂ massalarini ayirish; A1 — 192 g; M2 — qolgan CuSO₄ va hosil bo'lgan H₂SO₄ miqdorlari; A2 — 8,33% va 5,10%.
d) 6 ball: M2 — Q = n(e)·F; A1 — 19300 Kl; M2 — t = Q / I; A1 — 3860 s.`),
  wr(T.kis, `**42-topshiriq (organik kimyo).** Tarkibida 80% kalsiy karbid bo'lgan 40 g texnik karbiddan quyidagi o'zgarishlar zanjiri bo'yicha murakkab efir olindi:
CaC₂ → X → Y → Z → CH₃COOC₂H₅.
Atsetilenning gidratlanish bosqichida mahsulot unumi 80%, eterifikatsiya bosqichida 75%, qolgan bosqichlarda 100%.

**a)** X, Y, Z moddalarini aniqlang va o'zgarishlar zanjirining reaksiya tenglamalarini (sharoitlari bilan) yozing.
**b)** Hosil bo'lgan X gazning hajmini (n.sh.) hisoblang.
**c)** Olingan Z moddaning massasini hisoblang.
**d)** Olingan murakkab efir massasini hisoblang.
**e)** Hosil bo'lgan murakkab efirni nomlang va u bilan izomer bo'lgan bitta karbon kislotaning tuzilish formulasini yozib, nomlang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) X — atsetilen, Y — atsetaldegid (etanal), Z — sirka kislota.
CaC₂ + 2H₂O → Ca(OH)₂ + C₂H₂↑
C₂H₂ + H₂O → CH₃CHO (Hg²⁺, H⁺; Kucherov reaksiyasi)
2CH₃CHO + O₂ → 2CH₃COOH (katalizator) yoki CH₃CHO + Ag₂O → CH₃COOH + 2Ag (NH₃ eritmasida)
CH₃COOH + C₂H₅OH ⇄ CH₃COOC₂H₅ + H₂O (H₂SO₄ konts., t)
b) m(CaC₂) = 40 · 0,8 = 32 g, n = 32 / 64 = 0,5 mol = n(C₂H₂); V = 0,5 · 22,4 = 11,2 l.
c) n(CH₃CHO) = 0,5 · 0,8 = 0,4 mol = n(CH₃COOH); m(CH₃COOH) = 0,4 · 60 = 24 g.
d) n(efir) = 0,4 · 0,75 = 0,3 mol; M(CH₃COOC₂H₅) = 88 g/mol; m = 0,3 · 88 = 26,4 g.
e) CH₃COOC₂H₅ — etilatsetat (sirka kislotaning etil efiri), molekulyar formulasi C₄H₈O₂. Izomer kislota: CH₃–CH₂–CH₂–COOH — butan (moy) kislota (yoki (CH₃)₂CH–COOH — 2-metilpropan kislota).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 8 ball: to'rtta tenglama, har biri M2 (moddalar va sharoit to'g'ri, tenglama tenglashtirilgan).
b) 4 ball: M2 — toza CaC₂ massasi va n(C₂H₂) = n(CaC₂); A2 — 11,2 l.
c) 4 ball: M2 — 80% unumni hisobga olish va n(Z) = n(Y); A2 — 24 g.
d) 4 ball: M2 — 75% unumni hisobga olish; A2 — 26,4 g.
e) 5 ball: M2 — efir nomi; M2 — izomer kislotaning tuzilish formulasi; M1 — uning nomi.`),
  wr(T.sinf, `**43-topshiriq (anorganik kimyo, kimyoviy tahlil).** Natriy karbonat va natriy gidrokarbonatdan iborat 27,4 g aralashma massasi o'zgarmay qolguncha qizdirildi, bunda aralashma massasi 6,2 g ga kamaydi. Qattiq qoldiq mo'l xlorid kislotada eritildi.

**a)** Qizdirishda boradigan reaksiya tenglamasini yozing va nima uchun natriy karbonat parchalanmasligini qisqacha tushuntiring.
**b)** Dastlabki aralashmadagi tuzlarning massalari va massa ulushlarini (%) hisoblang.
**c)** Qizdirishdan keyingi qattiq qoldiq massasini hisoblang.
**d)** Qoldiqning xlorid kislota bilan reaksiya tenglamasini yozing va ajralgan gaz hajmini (n.sh.) hisoblang.
**e)** Qoldiqni to'liq eritish uchun 7,3% li xlorid kislota eritmasidan kamida necha gramm kerak?

${WRITTEN_NOTE}`,
    `**Yechim.**
a) 2NaHCO₃ → Na₂CO₃ + CO₂↑ + H₂O↑ (t). Na₂CO₃ termik barqaror tuz — u bu sharoitda parchalanmaydi (suyuqlanadi), shuning uchun massa kamayishi faqat gidrokarbonat hisobiga.
b) 2 mol NaHCO₃ (168 g) parchalanganda 1 mol CO₂ va 1 mol H₂O (44 + 18 = 62 g) chiqib ketadi. Δm = 6,2 g, demak 0,1 mol CO₂ + H₂O, n(NaHCO₃) = 0,2 mol, m(NaHCO₃) = 0,2 · 84 = 16,8 g. m(Na₂CO₃) = 27,4 − 16,8 = 10,6 g (0,1 mol). ω(NaHCO₃) = 16,8 / 27,4 ≈ 61,3%, ω(Na₂CO₃) ≈ 38,7%.
c) m(qoldiq) = 27,4 − 6,2 = 21,2 g; bu 0,1 + 0,1 = 0,2 mol Na₂CO₃ (0,2 · 106 = 21,2 g — tekshirish).
d) Na₂CO₃ + 2HCl → 2NaCl + CO₂↑ + H₂O. n(CO₂) = n(Na₂CO₃) = 0,2 mol, V = 0,2 · 22,4 = 4,48 l.
e) n(HCl) = 2 · 0,2 = 0,4 mol, m(HCl) = 0,4 · 36,5 = 14,6 g; m(eritma) = 14,6 / 0,073 = 200 g.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 3 ball: M2 — tenglashtirilgan tenglama; M1 — Na₂CO₃ ning termik barqarorligi.
b) 8 ball: M3 — massa kamayishini (CO₂ + H₂O) n(NaHCO₃) bilan bog'lash; A2 — 16,8 g; A1 — 10,6 g; A2 — 61,3% va 38,7%.
c) 3 ball: M2 — qoldiq faqat Na₂CO₃ ekanini va uning miqdorini aniqlash; A1 — 21,2 g.
d) 5 ball: M2 — tenglashtirilgan tenglama; M2 — n(CO₂) = n(Na₂CO₃); A1 — 4,48 l.
e) 6 ball: M3 — n(HCl) = 2n(Na₂CO₃) va eritma massasini ω orqali topish; A3 — 14,6 g HCl va 200 g eritma.`),
];

const tests: SeedTest[] = [
  mock('Kimyo: mock #1', 7101, mock1Part1, mock1Part2),
  mock('Kimyo: mock #2', 7202, mock2Part1, mock2Part2),
];

export default tests;
