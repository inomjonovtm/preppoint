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
  mc(T.atom, 1, `Temir (Z = 26) izotopi $^{56}\\mathrm{Fe}$ atomi yadrosidagi neytronlar sonini toping.`, ['30', '26', '56', '82'],
    `Neytronlar soni massa soni va proton soni (tartib raqami) ayirmasiga teng: N = A − Z. Temir uchun Z = 26, A = 56, demak N = 56 − 26 = 30.`),
  mc(T.atom, 1, `Elektron konfiguratsiyasi $1s^2 2s^2 2p^6 3s^2 3p^5$ bo'lgan element qaysi?`, ['Xlor', 'Oltingugurt', 'Argon', 'Ftor'],
    `Elektronlar sonini qo'shamiz: 2 + 2 + 6 + 2 + 5 = 17. Tartib raqami 17 bo'lgan element — xlor (3-davr, VIIA guruh). Ftorda $2p^5$, argonda $3p^6$, oltingugurtda $3p^4$ bilan tugaydi.`),
  mc(T.atom, 2, `Qaysi qatorda elementlar atom radiusi ortib borish tartibida joylashgan?`, ['Cl, S, P, Si', 'Si, P, S, Cl', 'Na, Mg, Al, Si', 'Rb, K, Na, Li'],
    `Davr bo'ylab chapdan o'ngga yadro zaryadi ortadi va atom radiusi kichrayadi, guruhda yuqoridan pastga radius ortadi. 3-davrda radius Si > P > S > Cl, shuning uchun ortib borish tartibi Cl, S, P, Si. Qolgan qatorlarda radius kamayib boradi.`),
  mc(T.bog, 1, `Qaysi moddada ion bog' mavjud?`, ['KBr', 'HBr', '$\\mathrm{Br_2}$', '$\\mathrm{CBr_4}$'],
    `Ion bog' tipik metall va tipik nometall atomlari orasida hosil bo'ladi: kaliy elektronini bromga beradi, $\\mathrm{K^+}$ va $\\mathrm{Br^-}$ ionlari hosil bo'ladi. HBr va $\\mathrm{CBr_4}$ da bog' kovalent qutbli, $\\mathrm{Br_2}$ da esa kovalent qutbsiz.`),
  mc(T.bog, 2, `Qaysi molekula kovalent qutbli bog'lardan tuzilgan, lekin umuman qutbsiz (dipol momenti nolga teng)?`, ['$\\mathrm{CO_2}$', '$\\mathrm{H_2O}$', '$\\mathrm{NH_3}$', '$\\mathrm{SO_2}$'],
    `$\\mathrm{CO_2}$ molekulasi chiziqli (O=C=O, uglerod sp-gibridlangan): ikki C=O bog'ining dipollari qarama-qarshi yo'nalgan va bir-birini yo'qotadi. $\\mathrm{H_2O}$ va $\\mathrm{SO_2}$ burchakli, $\\mathrm{NH_3}$ piramida shaklida, shuning uchun ular qutbli molekulalar.`),
  mc(T.reak, 1, `$\\mathrm{Zn + 2HCl \\rightarrow ZnCl_2 + H_2\\uparrow}$ reaksiyasi qaysi turga kiradi?`, ["O'rin olish", 'Birikish', 'Parchalanish', 'Almashinish'],
    `Oddiy modda (rux) murakkab modda (HCl) tarkibidagi vodorod atomlarining o'rnini egallaydi va yangi oddiy modda ($\\mathrm{H_2}$) ajraladi. Bunday reaksiya o'rin olish reaksiyasi deyiladi; u bir vaqtda oksidlanish-qaytarilish reaksiyasidir.`),
  mc(T.reak, 2, `$\\mathrm{2KMnO_4 + 16HCl \\rightarrow 2KCl + 2MnCl_2 + 5Cl_2 + 8H_2O}$ reaksiyasida oksidlovchi element va uning oksidlanish darajasi o'zgarishini ko'rsating.`,
    ['Mn: $+7 \\rightarrow +2$', 'Cl: $-1 \\rightarrow 0$', 'Mn: $+6 \\rightarrow +2$', 'Cl: $0 \\rightarrow -1$'],
    `$\\mathrm{KMnO_4}$ da marganesning oksidlanish darajasi +7, $\\mathrm{MnCl_2}$ da +2: marganes 5 ta elektron qabul qiladi, demak u oksidlovchi. Xlor −1 dan 0 gacha oksidlanadi — u qaytaruvchi. Tenglama tenglashtirilgan: K 2 = 2, Mn 2 = 2, Cl 16 = 2 + 4 + 10, H 16 = 16, O 8 = 8.`),
  mc(T.reak, 2, `$\\mathrm{N_2 + 3H_2 \\rightleftarrows 2NH_3}$, ΔH < 0 sistemada muvozanatni ammiak hosil bo'lishi tomoniga siljitish uchun nima qilish kerak?`,
    ['Bosimni oshirish', 'Haroratni oshirish', 'Ammiak konsentratsiyasini oshirish', "Katalizator qo'shish"],
    `Le Shatelye prinsipi bo'yicha bosim oshirilsa, muvozanat gaz molekulalari kam tomonga siljiydi: chapda 4 mol, o'ngda 2 mol gaz. Reaksiya ekzotermik, shuning uchun haroratni oshirish muvozanatni chapga siljitadi; $\\mathrm{NH_3}$ qo'shish ham chapga siljitadi; katalizator muvozanatni siljitmaydi.`),
  mc(T.reak, 2, `Reaksiya 60 °C da 2 minutda tugaydi. Tezlikning harorat koeffitsiyenti γ = 2 bo'lsa, shu reaksiya 30 °C da qancha vaqtda tugaydi?`,
    ['16 minutda', '8 minutda', '6 minutda', '32 minutda'],
    `Vant-Goff qoidasi: harorat 30 °C ga pasayganda tezlik 2^(30/10) = $2^3$ = 8 marta kamayadi. Reaksiya vaqti tezlikka teskari proporsional, shuning uchun vaqt 8 marta ortadi: 2 · 8 = 16 minut.`),
  mc(T.erit, 1, `180 g suvda 20 g tuz eritildi. Eritmadagi tuzning massa ulushini toping.`, ['10%', '11,1%', '20%', '9%'],
    `Eritma massasi: 180 + 20 = 200 g. Massa ulushi ω = m(tuz) / m(eritma) = 20 / 200 = 0,1, ya'ni 10%. Tuz massasini suv massasiga bo'lish (20 / 180 ≈ 11,1%) xato.`),
  mc(T.erit, 2, `4 g natriy gidroksid eritilib, 250 ml eritma tayyorlandi. Eritmaning molyar konsentratsiyasini toping.`, ['0,4 mol/l', '0,1 mol/l', '1,6 mol/l', '0,016 mol/l'],
    `M(NaOH) = 23 + 16 + 1 = 40 g/mol, n = 4 / 40 = 0,1 mol. Hajm 250 ml = 0,25 l, shuning uchun C = 0,1 / 0,25 = 0,4 mol/l.`),
  mc(T.erit, 2, `Qaysi tuzning suvdagi eritmasi kislotali muhitga (pH < 7) ega?`, ['$\\mathrm{NH_4Cl}$', '$\\mathrm{Na_2CO_3}$', '$\\mathrm{KNO_3}$', '$\\mathrm{CH_3COONa}$'],
    `Kuchsiz asos va kuchli kislotadan hosil bo'lgan tuz kation bo'yicha gidrolizlanadi: $\\mathrm{NH_4^+ + H_2O \\rightleftarrows NH_3 \\cdot H_2O + H^+}$, muhit kislotali bo'ladi. $\\mathrm{Na_2CO_3}$ va $\\mathrm{CH_3COONa}$ anion bo'yicha gidrolizlanib ishqoriy muhit beradi, $\\mathrm{KNO_3}$ gidrolizlanmaydi (muhit neytral).`),
  mc(T.sinf, 1, `Qaysi qatorda faqat kislotali oksidlar berilgan?`, ['$\\mathrm{CO_2}$, $\\mathrm{SO_3}$, $\\mathrm{P_2O_5}$', "CO, NO, $\\mathrm{N_2O}$", 'ZnO, $\\mathrm{Al_2O_3}$, BeO', 'CaO, $\\mathrm{Na_2O}$, MgO'],
    `$\\mathrm{CO_2}$, $\\mathrm{SO_3}$ va $\\mathrm{P_2O_5}$ suv bilan kislotalar ($\\mathrm{H_2CO_3}$, $\\mathrm{H_2SO_4}$, $\\mathrm{H_3PO_4}$) hosil qiladi va ishqorlar bilan reaksiyaga kirishadi — ular kislotali oksidlar. CO, NO, $\\mathrm{N_2O}$ — tuz hosil qilmaydigan oksidlar; ZnO, $\\mathrm{Al_2O_3}$, BeO — amfoter; CaO, $\\mathrm{Na_2O}$, MgO — asosli oksidlar.`),
  // 14–19: anorganik kimyo
  mc(T.met, 1, `Qaysi metall odatdagi sharoitda suv bilan shiddatli reaksiyaga kirishib, ishqor hosil qiladi?`, ['Natriy', 'Mis', 'Kumush', 'Temir'],
    `Ishqoriy metallar suv bilan odatdagi sharoitda shiddatli reaksiyaga kirishadi: $\\mathrm{2Na + 2H_2O \\rightarrow 2NaOH + H_2\\uparrow}$. Mis va kumush kuchlanishlar qatorida vodoroddan keyin turadi va suv bilan reaksiyaga kirishmaydi; temir sovuq suv bilan deyarli reaksiyaga kirishmaydi.`),
  mc(T.met, 2, `Temir xlor bilan reaksiyaga kirishganda X tuz, xlorid kislota bilan reaksiyaga kirishganda Y tuz hosil bo'ladi. X va Y ni aniqlang.`,
    ['X — $\\mathrm{FeCl_3}$, Y — $\\mathrm{FeCl_2}$', 'X — $\\mathrm{FeCl_2}$, Y — $\\mathrm{FeCl_3}$', 'X — $\\mathrm{FeCl_3}$, Y — $\\mathrm{FeCl_3}$', 'X — $\\mathrm{FeCl_2}$, Y — $\\mathrm{FeCl_2}$'],
    `Xlor kuchli oksidlovchi, u temirni +3 gacha oksidlaydi: $\\mathrm{2Fe + 3Cl_2 \\rightarrow 2FeCl_3}$. Xlorid kislotadagi $\\mathrm{H^+}$ ionlari kuchsizroq oksidlovchi, temir +2 gacha oksidlanadi: $\\mathrm{Fe + 2HCl \\rightarrow FeCl_2 + H_2\\uparrow}$.`),
  mc(T.met, 3, `Alyuminiy va magniy aralashmasining bir xil namunasi mo'l natriy gidroksid eritmasi bilan ishlanganda 6,72 l, mo'l xlorid kislota bilan ishlanganda 8,96 l vodorod (n.sh.) ajraldi. Aralashmadagi magniy massasini toping.`,
    ['2,4 g', '4,8 g', '9,6 g', '7,2 g'],
    `Ishqor bilan faqat alyuminiy reaksiyaga kirishadi: $\\mathrm{2Al + 2NaOH + 6H_2O \\rightarrow 2Na[Al(OH)_4] + 3H_2\\uparrow}$, $n(\\mathrm{H_2})$ = 6,72 / 22,4 = 0,3 mol. Kislota bilan alyuminiy yana shuncha (0,3 mol) vodorod beradi, qolgani magniydan: 0,4 − 0,3 = 0,1 mol $\\mathrm{H_2}$. $\\mathrm{Mg + 2HCl \\rightarrow MgCl_2 + H_2\\uparrow}$, demak n(Mg) = 0,1 mol, m(Mg) = 0,1 · 24 = 2,4 g.`),
  mc(T.nomet, 1, `Havoning hajm jihatidan eng katta qismini qaysi gaz tashkil etadi?`, ['Azot', 'Kislorod', 'Argon', 'Karbonat angidrid'],
    `Quruq havo hajmining taxminan 78% ini azot, 21% ini kislorod, qariyb 0,9% ini argon tashkil etadi; karbonat angidrid ulushi juda kichik (taxminan 0,04%).`),
  mc(T.nomet, 2, `Mis konsentrlangan sulfat kislota bilan qizdirilganda qaysi gaz ajraladi?`, ['$\\mathrm{SO_2}$', '$\\mathrm{H_2}$', '$\\mathrm{H_2S}$', '$\\mathrm{SO_3}$'],
    `Konsentrlangan sulfat kislotada oksidlovchi — oltingugurt (+6). Mis kam faol metall bo'lgani uchun oltingugurt +4 gacha qaytariladi: $\\mathrm{Cu + 2H_2SO_4(konts.) \\rightarrow CuSO_4 + SO_2\\uparrow + 2H_2O}$. Mis kislotalardan vodorodni siqib chiqarmaydi.`),
  mc(T.nomet, 3, `6,2 g fosfor mo'l kislorodda yondirildi va hosil bo'lgan oksid mo'l suvda eritildi. Hosil bo'lgan ortofosfat kislota massasini toping.`,
    ['19,6 g', '9,8 g', '14,2 g', '39,2 g'],
    `$\\mathrm{4P + 5O_2 \\rightarrow 2P_2O_5}$ va $\\mathrm{P_2O_5 + 3H_2O \\rightarrow 2H_3PO_4}$. Fosfor atomlari saqlanadi: $n(\\mathrm{H_3PO_4})$ = n(P) = 6,2 / 31 = 0,2 mol. $M(\\mathrm{H_3PO_4})$ = 3 + 31 + 64 = 98 g/mol, m = 0,2 · 98 = 19,6 g. (14,2 g — oraliq $\\mathrm{P_2O_5}$ ning massasi.)`),
  // 20–29: organik kimyo
  mc(T.ugl, 1, `Alkanlarning umumiy formulasini ko'rsating.`, ['$\\mathrm{C_nH_{2n+2}}$', '$\\mathrm{C_nH_{2n}}$', '$\\mathrm{C_nH_{2n-2}}$', '$\\mathrm{C_nH_{2n-6}}$'],
    `Alkanlar — to'yingan asiklik uglevodorodlar, ularda faqat oddiy C–C bog'lar bor va umumiy formulasi $\\mathrm{C_nH_{2n+2}}$ (masalan, $\\mathrm{CH_4}$, $\\mathrm{C_2H_6}$). $\\mathrm{C_nH_{2n}}$ — alkenlar va sikloalkanlar, $\\mathrm{C_nH_{2n-2}}$ — alkinlar va alkadiyenlar, $\\mathrm{C_nH_{2n-6}}$ — arenlar.`),
  mc(T.ugl, 2, `$\\mathrm{C_5H_{12}}$ tarkibli alkanning nechta struktura izomeri bor?`, ['3', '2', '4', '5'],
    `$\\mathrm{C_5H_{12}}$ uchun uchta uglerod skeleti mumkin: n-pentan (to'g'ri zanjir), 2-metilbutan va 2,2-dimetilpropan. Boshqa yozuvlar shu uchtasidan birini takrorlaydi (masalan, «3-metilbutan» aslida 2-metilbutan).`),
  mc(T.ugl, 1, `Quyidagi moddalardan qaysi biri bromli suvni rangsizlantiradi?`, ['Propen', 'Propan', 'Benzol', 'Siklogeksan'],
    `Bromli suvni qo'shbog'li (yoki uchbog'li) birikmalar rangsizlantiradi: $\\mathrm{CH_2{=}CH{-}CH_3 + Br_2 \\rightarrow CH_2Br{-}CHBr{-}CH_3}$. Propan va siklogeksan to'yingan, benzol esa barqaror aromatik sistema bo'lgani uchun bromli suv bilan birikish reaksiyasiga kirishmaydi.`),
  mc(T.ugl, 2, `Propenga vodorod bromid birikishidan asosan qaysi modda hosil bo'ladi?`, ['2-brompropan', '1-brompropan', '1,2-dibrompropan', '2-brompropen'],
    `Markovnikov qoidasi: vodorod qo'shbog'dagi ko'proq vodorodli uglerod atomiga ($\\mathrm{CH_2{=}}$), galogen esa kamroq vodorodli atomga birikadi. $\\mathrm{CH_2{=}CH{-}CH_3 + HBr \\rightarrow CH_3{-}CHBr{-}CH_3}$, ya'ni 2-brompropan hosil bo'ladi.`),
  mc(T.ugl, 3, `67,2 l (n.sh.) atsetilendan faollangan ko'mir ustida trimerlanish orqali benzol olindi. Mahsulot unumi 60% bo'lsa, necha gramm benzol olingan?`,
    ['46,8 g', '78 g', '140,4 g', '31,2 g'],
    `$\\mathrm{3C_2H_2 \\rightarrow C_6H_6}$ (C faol., t). $n(\\mathrm{C_2H_2})$ = 67,2 / 22,4 = 3 mol, nazariy $n(\\mathrm{C_6H_6})$ = 3 / 3 = 1 mol, ya'ni 78 g. Amaliy unum 60%: 78 · 0,6 = 46,8 g.`),
  mc(T.kis, 1, `Aldegidlarning funksional guruhini ko'rsating.`, ['–CHO', '–COOH', '–OH', '–COO–'],
    `Aldegid guruhi –CHO (karbonil guruh uglerodi vodorod atomi bilan bog'langan), masalan, $\\mathrm{CH_3CHO}$ — etanal. –COOH — karboksil guruh (karbon kislotalar), –OH — gidroksil guruh (spirtlar), –COO– — murakkab efir guruhi.`),
  mc(T.kis, 2, `Etanol qizdirilgan mis(II) oksid bilan oksidlanganda qaysi organik modda hosil bo'ladi?`, ['Etanal (sirka aldegidi)', 'Sirka kislota', 'Etilen', 'Dietil efir'],
    `Birlamchi spirtlar CuO bilan aldegidgacha oksidlanadi: $\\mathrm{CH_3CH_2OH + CuO \\rightarrow CH_3CHO + Cu + H_2O}$. Mis oksidining qora rangi qizil misga o'zgaradi. Etilen va dietil efir etanolning sulfat kislota ishtirokida degidratlanishidan hosil bo'ladi.`),
  mc(T.kis, 2, `Sirka kislota etanol bilan konsentrlangan sulfat kislota ishtirokida qizdirilganda qaysi murakkab efir hosil bo'ladi?`, ['Etilatsetat', 'Metilatsetat', 'Etilformiat', 'Metilpropionat'],
    `Eterifikatsiya reaksiyasi: $\\mathrm{CH_3COOH + C_2H_5OH \\rightleftarrows CH_3COOC_2H_5 + H_2O}$. Hosil bo'lgan efir sirka kislota qoldig'i (atsetat) va etil radikalidan iborat — etilatsetat (sirka kislotaning etil efiri).`),
  mc(T.kis, 2, `Qaysi juftlikdagi ikkala modda ham kumush(I) oksidning ammiakli eritmasi bilan «kumush ko'zgu» reaksiyasini beradi?`,
    ['Chumoli kislota va glyukoza', 'Sirka kislota va glitserin', 'Etanol va saxaroza', 'Fenol va atseton'],
    `«Kumush ko'zgu» reaksiyasini aldegid guruhi (–CHO) bor moddalar beradi. Chumoli kislota HCOOH molekulasida aldegid guruhi bor, glyukoza esa aldegidospirt. Sirka kislota, glitserin, etanol, saxaroza (qaytarmaydigan disaxarid), fenol va atseton bu reaksiyani bermaydi.`),
  mc(T.kis, 3, `Etanol va fenol aralashmasi mo'l natriy bilan reaksiyaga kirishganda 6,72 l (n.sh.) vodorod ajraldi. Shu aralashma mo'l bromli suv bilan 33,1 g oq cho'kma hosil qildi. Aralashmadagi etanol massasini toping.`,
    ['23 g', '27,6 g', '9,2 g', '13,8 g'],
    `Bromli suv bilan faqat fenol reaksiyaga kirishadi: $\\mathrm{C_6H_5OH + 3Br_2 \\rightarrow C_6H_2Br_3OH\\downarrow + 3HBr}$; $M(\\mathrm{C_6H_2Br_3OH})$ = 331 g/mol, n(fenol) = 33,1 / 331 = 0,1 mol. Natriy bilan $\\mathrm{2ROH + 2Na \\rightarrow 2RONa + H_2\\uparrow}$, $n(\\mathrm{H_2})$ = 0,3 mol, shuning uchun spirt va fenolning umumiy miqdori 0,6 mol. n(etanol) = 0,6 − 0,1 = 0,5 mol, m = 0,5 · 46 = 23 g.`),
  // 30–32: kimyoviy tahlil
  mc(T.sinf, 1, `Eritmada sulfat ionini ($\\mathrm{SO_4^{2-}}$) aniqlash uchun qaysi reaktivdan foydalaniladi?`, ['$\\mathrm{BaCl_2}$', '$\\mathrm{AgNO_3}$', 'NaOH', 'KSCN'],
    `$\\mathrm{Ba^{2+}}$ ionlari sulfat ioni bilan kislotalarda erimaydigan oq cho'kma hosil qiladi: $\\mathrm{Ba^{2+} + SO_4^{2-} \\rightarrow BaSO_4\\downarrow}$. $\\mathrm{AgNO_3}$ — xlorid ioniga, KSCN — $\\mathrm{Fe^{3+}}$ ioniga reaktiv, NaOH esa ko'plab metall kationlarini gidroksid holida cho'ktiradi.`),
  mc(T.met, 2, `Temir(III) xlorid eritmasiga kaliy rodanid (KSCN) eritmasi qo'shilganda nima kuzatiladi?`,
    ["Qon-qizil rangli eritma hosil bo'ladi","Oq cho'kma tushadi", 'Rangsiz gaz ajraladi', "Sariq cho'kma tushadi"],
    `Rodanid ioni $\\mathrm{Fe^{3+}}$ bilan to'q qizil (qon-qizil) rangli temir(III) rodanid kompleksini hosil qiladi: $\\mathrm{Fe^{3+} + 3SCN^- \\rightarrow Fe(SCN)_3}$. Bu $\\mathrm{Fe^{3+}}$ ioniga xos sifat reaksiyasi; cho'kma yoki gaz hosil bo'lmaydi.`),
  mc(T.mas, 3, `20 ml sulfat kislota eritmasini neytrallash uchun 0,2 mol/l li natriy gidroksid eritmasidan 25 ml sarflandi. Kislotaning molyar konsentratsiyasini toping.`,
    ['0,125 mol/l', '0,25 mol/l', '0,0625 mol/l', '0,16 mol/l'],
    `n(NaOH) = 0,2 · 0,025 = 0,005 mol. $\\mathrm{H_2SO_4 + 2NaOH \\rightarrow Na_2SO_4 + 2H_2O}$, shuning uchun $n(\\mathrm{H_2SO_4})$ = 0,005 / 2 = 0,0025 mol. C = 0,0025 / 0,020 = 0,125 mol/l. Ikki asosli kislotada 1 : 2 nisbatni hisobga olmaslik 0,25 mol/l degan xato javobga olib keladi.`),
  // 33–35: moslashtirish
  match(T.sinf, 2, `Moddalar va ular mansub bo'lgan sinflarni moslashtiring.`,
    ['$\\mathrm{Ca(OH)_2}$', '$\\mathrm{NaHCO_3}$', '$\\mathrm{Al_2O_3}$', '$\\mathrm{HNO_3}$'],
    ['Nordon tuz', 'Amfoter oksid', 'Asos (ishqor)', 'Kislota', "O'rta tuz"],
    { '1': 'C', '2': 'A', '3': 'B', '4': 'D' },
    `$\\mathrm{Ca(OH)_2}$ — suvda biroz eriydigan asos (ishqor). $\\mathrm{NaHCO_3}$ — nordon tuz, chunki tarkibida almashinmagan vodorod atomi bor. $\\mathrm{Al_2O_3}$ ham kislotalar, ham ishqorlar bilan reaksiyaga kirishadi — amfoter oksid. $\\mathrm{HNO_3}$ — kuchli bir asosli kislota. «O'rta tuz» ortiqcha variant.`),
  match(T.nomet, 2, `Reaksiyaga kirishuvchi moddalar va ajralib chiqadigan gazni moslashtiring.`,
    ['Zn + HCl (suyult.)', '$\\mathrm{CaCO_3 + HCl}$', '$\\mathrm{Cu + HNO_3}$ (konts.)', '$\\mathrm{NH_4Cl + NaOH}$ (qizdirilganda)'],
    ['$\\mathrm{NO_2}$', '$\\mathrm{CO_2}$', '$\\mathrm{H_2}$', '$\\mathrm{NH_3}$', 'NO'],
    { '1': 'C', '2': 'B', '3': 'A', '4': 'D' },
    `Rux xlorid kislotadan vodorodni siqib chiqaradi ($\\mathrm{H_2}$). Karbonatlar kislota bilan $\\mathrm{CO_2}$ ajratadi: $\\mathrm{CaCO_3 + 2HCl \\rightarrow CaCl_2 + CO_2\\uparrow + H_2O}$. Mis konsentrlangan nitrat kislotani $\\mathrm{NO_2}$ gacha qaytaradi: $\\mathrm{Cu + 4HNO_3 \\rightarrow Cu(NO_3)_2 + 2NO_2\\uparrow + 2H_2O}$. Ammoniy tuzlari ishqor bilan qizdirilganda $\\mathrm{NH_3}$ ajraladi. NO suyultirilgan nitrat kislota bilan hosil bo'ladi va bu yerda ortiqcha.`),
  match(T.kis, 3, `Moddalar va ular mansub bo'lgan organik birikmalar sinflarini moslashtiring.`,
    ['HCOOH', '$\\mathrm{C_6H_5CH_2OH}$', '$\\mathrm{CH_3COOC_2H_5}$', '$\\mathrm{CH_3OCH_3}$'],
    ['Fenol', 'Aromatik spirt', 'Oddiy efir', 'Murakkab efir', 'Karbon kislota'],
    { '1': 'E', '2': 'B', '3': 'D', '4': 'C' },
    `HCOOH — chumoli (metan) kislota, karboksil guruhi bor. $\\mathrm{C_6H_5CH_2OH}$ — benzil spirti: –OH guruhi benzol halqasiga emas, $\\mathrm{CH_2}$ guruhiga bog'langan, shuning uchun u fenol emas, aromatik spirt. $\\mathrm{CH_3COOC_2H_5}$ — etilatsetat, murakkab efir. $\\mathrm{CH_3{-}O{-}CH_3}$ — dimetil efir, oddiy efir. «Fenol» ortiqcha variant.`),
  // 36–40: qisqa javobli
  sh(T.mas, 2, `Tarkibida $12{,}04 \\cdot 10^{23}$ ta kislorod atomi bo'lgan sulfat kislota massasini toping (g da). Javobni butun son ko'rinishida yozing.`, '49',
    `Kislorod atomlari miqdori: $12{,}04 \\cdot 10^{23}$ / $6{,}02 \\cdot 10^{23}$ = 2 mol. Bitta $\\mathrm{H_2SO_4}$ molekulasida 4 ta kislorod atomi bor, shuning uchun $n(\\mathrm{H_2SO_4})$ = 2 / 4 = 0,5 mol. m = 0,5 · 98 = 49 g.`),
  sh(T.erit, 2, `10% li natriy xlorid eritmasidan 200 g va 20% li natriy xlorid eritmasidan 300 g aralashtirildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '16',
    `Birinchi eritmada 200 · 0,1 = 20 g, ikkinchisida 300 · 0,2 = 60 g tuz bor. Umumiy tuz 80 g, eritma massasi 200 + 300 = 500 g. ω = 80 / 500 = 0,16, ya'ni 16%.`),
  sh(T.reak, 2, `Termokimyoviy tenglama: $\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$ + 572 kJ. 8 g vodorod yonganda qancha issiqlik ajraladi (kJ da)? Javobni butun son ko'rinishida yozing.`, '1144',
    `$n(\\mathrm{H_2})$ = 8 / 2 = 4 mol. Tenglama bo'yicha 2 mol vodorod yonganda 572 kJ ajraladi, 4 mol uchun esa ikki baravar ko'p: 572 · 2 = 1144 kJ.`),
  sh(T.mas, 3, `Metan va etandan iborat 11,2 l (n.sh.) gaz aralashmasining massasi 10,8 g. Aralashmadagi metanning hajmiy ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '60',
    `Umumiy miqdor 11,2 / 22,4 = 0,5 mol. $n(\\mathrm{CH_4})$ = x, $n(\\mathrm{C_2H_6})$ = 0,5 − x: 16x + 30(0,5 − x) = 10,8, bundan 15 − 14x = 10,8 va x = 0,3 mol. Gazlar uchun hajmiy ulush mol ulushiga teng: 0,3 / 0,5 = 0,6, ya'ni 60%.`),
  sh(T.mas, 3, `Uch valentli metallning 5,4 g namunasi to'liq oksidlanganda 10,2 g oksid ($\\mathrm{M_2O_3}$) hosil bo'ldi. Metallning nisbiy atom massasini toping. Javobni butun son ko'rinishida yozing.`, '27',
    `Oksiddagi kislorod massasi: 10,2 − 5,4 = 4,8 g, n(O) = 4,8 / 16 = 0,3 mol. $\\mathrm{M_2O_3}$ formulasida metall va kislorod atomlari nisbati 2 : 3, shuning uchun n(M) = 0,3 · 2 / 3 = 0,2 mol. Ar(M) = 5,4 / 0,2 = 27 — bu alyuminiy.`),
];

const mock1Part2: SeedQuestion[] = [
  wr(T.reak, `**41-topshiriq (umumiy kimyo).** Hajmi 2 l bo'lgan yopiq idishga 0,5 mol vodorod va 0,5 mol yod bug'i kiritildi va idish T haroratgacha qizdirildi. $\\mathrm{H_2 + I_2 \\rightleftarrows 2HI}$ muvozanati qaror topganda idishda 0,8 mol vodorod yodid bo'ldi.

**a)** Muvozanat holatidagi $\\mathrm{H_2}$, $\\mathrm{I_2}$ va HI ning molyar konsentratsiyalarini hisoblang.
**b)** Shu haroratdagi muvozanat konstantasi $K_c$ ni hisoblang.
**c)** Dastlabki vodorodning necha foizi reaksiyaga kirishgan?
**d)** Idish hajmi kamaytirilib, bosim 2 marta oshirilsa, muvozanat qanday siljiydi? Javobingizni asoslang.
**e)** Harorat ko'tarilganda $K_c$ kamayishi aniqlandi. To'g'ri reaksiya ekzotermikmi yoki endotermikmi? Asoslang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) Tenglama bo'yicha 2 mol HI hosil bo'lishi uchun 1 mol $\\mathrm{H_2}$ va 1 mol $\\mathrm{I_2}$ sarflanadi, demak 0,8 mol HI uchun 0,4 mol $\\mathrm{H_2}$ va 0,4 mol $\\mathrm{I_2}$ sarflangan. Muvozanatda: $n(\\mathrm{H_2})$ = 0,5 − 0,4 = 0,1 mol, $n(\\mathrm{I_2})$ = 0,1 mol, n(HI) = 0,8 mol. C = n / V: $[\\mathrm{H_2}]$ = $[\\mathrm{I_2}]$ = 0,1 / 2 = 0,05 mol/l, [HI] = 0,8 / 2 = 0,4 mol/l.
b) $K_c = \\frac{[\\mathrm{HI}]^2}{[\\mathrm{H_2}][\\mathrm{I_2}]} = \\frac{0{,}4^2}{0{,}05 \\cdot 0{,}05} = \\frac{0{,}16}{0{,}0025} = 64$.
c) $\\alpha(\\mathrm{H_2})$ = 0,4 / 0,5 = 0,8, ya'ni 80%.
d) Chapda 1 + 1 = 2 mol, o'ngda 2 mol gaz — gaz moddalar miqdori o'zgarmaydi. Bosim oshirilganda barcha konsentratsiyalar bir xil marta ortadi, konsentratsiyalar nisbati $K_c$ ga tengligicha qoladi, shuning uchun muvozanat siljimaydi.
e) Le Shatelye prinsipi bo'yicha harorat ko'tarilsa, muvozanat endotermik jarayon tomoniga siljiydi. $K_c$ kamaygani muvozanat chapga (teskari reaksiya tomoniga) siljiganini ko'rsatadi, demak teskari reaksiya endotermik, to'g'ri reaksiya esa ekzotermik (ΔH < 0).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 7 ball: M1 — stexiometrik nisbat (HI : $\\mathrm{H_2}$ = 2 : 1); M2 — muvozanatdagi miqdorlarni «boshlang'ich − sarflangan» orqali topish; M1 — C = n / V; A3 — uchta konsentratsiya (har biri 1 ball).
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
a) $n(\\mathrm{CO_2})$ = 13,2 / 44 = 0,3 mol, n(C) = 0,3 mol, m(C) = 3,6 g. $n(\\mathrm{H_2O})$ = 7,2 / 18 = 0,4 mol, n(H) = 0,8 mol, m(H) = 0,8 g. m(O) = 6 − 3,6 − 0,8 = 1,6 g, n(O) = 0,1 mol. C : H : O = 0,3 : 0,8 : 0,1 = 3 : 8 : 1, eng oddiy formula $\\mathrm{C_3H_8O}$.
b) M(X) = 2 · 30 = 60 g/mol; $M(\\mathrm{C_3H_8O})$ = 36 + 8 + 16 = 60 g/mol, demak molekulyar formula $\\mathrm{C_3H_8O}$.
c) X natriy bilan vodorod ajratadi — u spirt; oksidlanganda keton hosil qiladi — demak ikkilamchi spirt: $\\mathrm{CH_3{-}CH(OH){-}CH_3}$, propan-2-ol (izopropil spirti).
$\\mathrm{2CH_3{-}CH(OH){-}CH_3 + 2Na \\rightarrow 2CH_3{-}CH(ONa){-}CH_3 + H_2\\uparrow}$
$\\mathrm{CH_3{-}CH(OH){-}CH_3 + CuO \\rightarrow CH_3{-}CO{-}CH_3}$ (atseton) + $\\mathrm{Cu + H_2O}$ (qizdirilganda).
d) n(X) = 6 / 60 = 0,1 mol, $n(\\mathrm{H_2})$ = 0,1 / 2 = 0,05 mol, V = 0,05 · 22,4 = 1,12 l.
e) $\\mathrm{C_3H_8O}$ izomerlari: $\\mathrm{CH_3{-}CH_2{-}CH_2{-}OH}$ — propan-1-ol; $\\mathrm{CH_3{-}CH(OH){-}CH_3}$ — propan-2-ol; $\\mathrm{CH_3{-}O{-}CH_2{-}CH_3}$ — metiletil efir (metoksietan). Jami 3 ta izomer.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 6 ball: M3 — n(C) = $n(\\mathrm{CO_2})$, n(H) = $2n(\\mathrm{H_2O})$, m(O) ayirma orqali; A2 — 3,6 g, 0,8 g, 1,6 g; A1 — eng oddiy formula $\\mathrm{C_3H_8O}$.
b) 4 ball: M2 — M = 2·$D(\\mathrm{H_2})$; A2 — 60 g/mol va molekulyar formula $\\mathrm{C_3H_8O}$.
c) 7 ball: M3 — ikkilamchi spirt ekanini asoslab, tuzilish formulasi va nomi; M2 — natriy bilan tenglama; M2 — CuO bilan tenglama (atseton hosil bo'lishi).
d) 4 ball: M2 — $n(\\mathrm{H_2})$ = n(spirt) / 2; A2 — 1,12 l.
e) 4 ball: M1 — propan-1-ol, M1 — propan-2-ol, M1 — metiletil efir, M1 — barcha nomlar to'g'ri.`),
  wr(T.met, `**43-topshiriq (anorganik kimyo).** Massasi 11,8 g bo'lgan alyuminiy va mis kukunlari aralashmasiga mo'l xlorid kislota qo'shilganda 6,72 l (n.sh.) gaz ajraldi. Erimay qolgan qoldiq ajratib olindi va mo'l konsentrlangan nitrat kislotada qizdirib eritildi.

**a)** Aralashma xlorid kislota bilan ishlanganda boradigan reaksiya tenglamasini yozing va mis nima uchun erimay qolganini tushuntiring.
**b)** Aralashmadagi metallarning massalari va massa ulushlarini (%) hisoblang.
**c)** Qoldiqning konsentrlangan nitrat kislota bilan reaksiya tenglamasini yozing va ajralgan gaz hajmini (n.sh.) hisoblang.
**d)** Shu reaksiyada hosil bo'lgan tuzning massasini hisoblang.
**e)** Nima uchun dastlabki aralashmani sovuq konsentrlangan nitrat kislotada to'liq eritib bo'lmaydi? Tushuntiring.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) $\\mathrm{2Al + 6HCl \\rightarrow 2AlCl_3 + 3H_2\\uparrow}$. Mis metallarning elektrokimyoviy kuchlanishlar qatorida vodoroddan keyin turadi, shuning uchun xlorid kislotadan vodorodni siqib chiqarmaydi va qoldiqda qoladi.
b) $n(\\mathrm{H_2})$ = 6,72 / 22,4 = 0,3 mol, n(Al) = 0,3 · 2 / 3 = 0,2 mol, m(Al) = 0,2 · 27 = 5,4 g. m(Cu) = 11,8 − 5,4 = 6,4 g. ω(Al) = 5,4 / 11,8 ≈ 45,8%, ω(Cu) = 6,4 / 11,8 ≈ 54,2%.
c) $\\mathrm{Cu + 4HNO_3(konts.) \\rightarrow Cu(NO_3)_2 + 2NO_2\\uparrow + 2H_2O}$. n(Cu) = 6,4 / 64 = 0,1 mol, $n(\\mathrm{NO_2})$ = 0,2 mol, $V(\\mathrm{NO_2})$ = 0,2 · 22,4 = 4,48 l.
d) $n(\\mathrm{Cu(NO_3)_2})$ = n(Cu) = 0,1 mol; $M(\\mathrm{Cu(NO_3)_2})$ = 64 + 2 · 62 = 188 g/mol; m = 18,8 g.
e) Sovuq konsentrlangan nitrat kislota alyuminiyni passivlaydi: metall sirtida zich, erimaydigan oksid parda ($\\mathrm{Al_2O_3}$) hosil bo'ladi va reaksiya to'xtaydi. Shuning uchun aralashmadagi mis eriydi, alyuminiy esa erimay qoladi.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 4 ball: M2 — tenglashtirilgan tenglama; M2 — misning kuchlanishlar qatoridagi o'rni bilan tushuntirish.
b) 8 ball: M2 — n(Al) ni $n(\\mathrm{H_2})$ dan 2 : 3 nisbatda topish; A2 — m(Al) = 5,4 g; M1 — m(Cu) ayirma orqali; A3 — 6,4 g, 45,8%, 54,2% (har biri 1 ball).
c) 5 ball: M2 — tenglashtirilgan tenglama ($\\mathrm{NO_2}$ hosil bo'lishi); M2 — $n(\\mathrm{NO_2})$ = 2n(Cu); A1 — 4,48 l.
d) 4 ball: M2 — n(tuz) = n(Cu) va molyar massa; A2 — 18,8 g.
e) 4 ball: M2 — passivlanish hodisasi (oksid parda); M2 — natija: alyuminiy erimaydi.`),
];

// ───────────────────────────── Mock #2 ─────────────────────────────

const mock2Part1: SeedQuestion[] = [
  // 1–13: umumiy kimyo
  mc(T.atom, 1, `Sulfid ioni $\\mathrm{S^{2-}}$ dagi elektronlar sonini toping.`, ['18', '16', '14', '32'],
    `Oltingugurtning tartib raqami 16, neytral atomda 16 ta elektron bor. $\\mathrm{S^{2-}}$ ioni ikkita qo'shimcha elektron qabul qilgan: 16 + 2 = 18 ta elektron (argon atomi kabi konfiguratsiya).`),
  mc(T.atom, 1, `Asosiy holatdagi azot atomida nechta juftlashmagan elektron bor?`, ['3', '1', '2', '5'],
    `Azotning konfiguratsiyasi $1s^2 2s^2 2p^3$. Xund qoidasi bo'yicha uchta 2p-elektron uchta p-orbitalda bittadan joylashadi, shuning uchun juftlashmagan elektronlar soni 3 ta.`),
  mc(T.atom, 2, `Qaysi qatorda elementlarning metallik xossalari kuchayib boradi?`, ['Mg, Ca, Sr, Ba', 'Na, Mg, Al, Si', 'K, Na, Li, Be', 'Ba, Sr, Ca, Mg'],
    `Asosiy guruhcha bo'ylab yuqoridan pastga atom radiusi ortadi, tashqi elektronlar yadrodan uzoqlashadi va oson beriladi — metallik xossalari kuchayadi. Mg, Ca, Sr, Ba — IIA guruhda yuqoridan pastga tartib. Davr bo'ylab ($\\mathrm{Na \\rightarrow Si}$) va guruhda pastdan yuqoriga metallik xossalar susayadi.`),
  mc(T.bog, 2, `Qaysi zarrachada kimyoviy bog'lardan biri donor-akseptor mexanizm bo'yicha hosil bo'lgan?`, ['$\\mathrm{NH_4^+}$', '$\\mathrm{NH_3}$', '$\\mathrm{CH_4}$', '$\\mathrm{H_2O}$'],
    `Ammoniy ioni hosil bo'lishida azot atomining bo'linmagan elektron jufti (donor) vodorod ionining bo'sh orbitaliga (akseptor) o'tadi: $\\mathrm{NH_3 + H^+ \\rightarrow NH_4^+}$. $\\mathrm{NH_3}$, $\\mathrm{CH_4}$ va $\\mathrm{H_2O}$ molekulalaridagi bog'lar oddiy almashinish mexanizmi bo'yicha hosil bo'ladi.`),
  mc(T.bog, 1, `Qaysi modda molekulyar kristall panjaraga ega?`, ['Yod ($\\mathrm{I_2}$)', 'Osh tuzi (NaCl)', 'Olmos (C)', 'Temir (Fe)'],
    `Yod kristallarining tugunlarida $\\mathrm{I_2}$ molekulalari turadi, ular kuchsiz molekulalararo kuchlar bilan bog'langan — shuning uchun yod oson sublimatlanadi. NaCl — ion, olmos — atom, temir — metall kristall panjaraga ega.`),
  mc(T.reak, 1, `Qaysi reaksiya oksidlanish-qaytarilish reaksiyasi hisoblanadi?`,
    ['$\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$', '$\\mathrm{NaOH + HCl \\rightarrow NaCl + H_2O}$', '$\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$', '$\\mathrm{BaCl_2 + Na_2SO_4 \\rightarrow BaSO_4 + 2NaCl}$'],
    `Birinchi reaksiyada temir 0 dan +2 gacha oksidlanadi, mis esa +2 dan 0 gacha qaytariladi — oksidlanish darajalari o'zgaradi. Qolgan reaksiyalarda (neytrallanish, karbonatning parchalanishi, ion almashinish) hech bir elementning oksidlanish darajasi o'zgarmaydi.`),
  mc(T.reak, 2, `$\\mathrm{Cu + HNO_3(suyult.) \\rightarrow Cu(NO_3)_2 + NO + H_2O}$ reaksiya tenglamasi tenglashtirilgandan keyin barcha koeffitsiyentlar yig'indisini toping.`, ['20', '10', '18', '22'],
    `Elektron balans: $\\mathrm{Cu^0 - 2e \\rightarrow Cu^{+2}}$, $\\mathrm{N^{+5} + 3e \\rightarrow N^{+2}}$; umumiy karrali 6, demak 3Cu va 2NO. Tenglama: $\\mathrm{3Cu + 8HNO_3 \\rightarrow 3Cu(NO_3)_2 + 2NO + 4H_2O}$ (N: 8 = 6 + 2, O: 24 = 18 + 2 + 4). Koeffitsiyentlar yig'indisi 3 + 8 + 3 + 2 + 4 = 20. (10 — konsentrlangan kislota bilan $\\mathrm{NO_2}$ hosil bo'ladigan reaksiyaning yig'indisi.)`),
  mc(T.reak, 2, `$\\mathrm{CaCO_3(q) \\rightleftarrows CaO(q) + CO_2(g)}$, ΔH > 0 sistemada muvozanatni o'ngga siljitish uchun nima qilish kerak?`,
    ['Haroratni oshirish', 'Bosimni oshirish', "Sistemaga $\\mathrm{CO_2}$ qo'shish", "Katalizator qo'shish"],
    `To'g'ri reaksiya endotermik, shuning uchun harorat oshirilganda muvozanat o'ngga siljiydi. O'ng tomonda gaz bor, chapda yo'q: bosimni oshirish yoki $\\mathrm{CO_2}$ qo'shish muvozanatni chapga siljitadi. Katalizator muvozanat holatiga ta'sir qilmaydi.`),
  mc(T.reak, 2, `$\\mathrm{2NO + O_2 \\rightarrow 2NO_2}$ reaksiyasi uchun tezlik tenglamasi v = k·$[\\mathrm{NO}]^2$·$[\\mathrm{O_2}]$. Azot(II) oksid konsentratsiyasi 3 marta oshirilsa, reaksiya tezligi necha marta ortadi?`, ['9', '3', '6', '27'],
    `Tezlik NO konsentratsiyasining kvadratiga proporsional. [NO] 3 marta oshirilsa, tezlik $3^2$ = 9 marta ortadi ($\\mathrm{O_2}$ konsentratsiyasi o'zgarmaydi).`),
  mc(T.erit, 2, `15 g shakardan 5% li eritma tayyorlash uchun necha gramm suv kerak?`, ['285 g', '300 g', '315 g', '75 g'],
    `Eritma massasi: m = 15 / 0,05 = 300 g. Suv massasi: 300 − 15 = 285 g. 300 g — eritmaning o'zi, suv emas.`),
  mc(T.erit, 1, `Quyidagilardan qaysi biri kuchli elektrolit?`, ['$\\mathrm{HNO_3}$', '$\\mathrm{CH_3COOH}$', '$\\mathrm{H_2CO_3}$', '$\\mathrm{NH_3 \\cdot H_2O}$'],
    `Nitrat kislota suvli eritmada deyarli to'liq ionlarga dissotsilanadi: $\\mathrm{HNO_3 \\rightarrow H^+ + NO_3^-}$, shuning uchun u kuchli elektrolit. Sirka kislota, karbonat kislota va ammiak gidrati qisman dissotsilanadi — kuchsiz elektrolitlar.`),
  mc(T.erit, 2, `0,01 mol/l li xlorid kislota eritmasining pH qiymatini toping (kislota to'liq dissotsilanadi deb hisoblang).`, ['2', '1', '12', '3'],
    `$\\mathrm{HCl \\rightarrow H^+ + Cl^-}$ bo'lgani uchun $[\\mathrm{H^+}]$ = 0,01 = $10^{-2}$ mol/l. pH = $-\\lg[\\mathrm{H^+}]$ = −lg $10^{-2}$ = 2. 12 — shunday konsentratsiyali ishqor eritmasining pH qiymati bo'lardi.`),
  mc(T.sinf, 2, `Qaysi juftlikdagi moddalar o'zaro reaksiyaga kirishadi?`, ['$\\mathrm{CO_2}$ va $\\mathrm{Ca(OH)_2}$', 'CaO va KOH', '$\\mathrm{SiO_2}$ va $\\mathrm{H_2O}$', 'Cu va HCl (suyult.)'],
    `Kislotali oksid asos bilan reaksiyaga kirishadi: $\\mathrm{CO_2 + Ca(OH)_2 \\rightarrow CaCO_3\\downarrow + H_2O}$ (ohakli suvning loyqalanishi). Asosli oksid ishqor bilan reaksiyaga kirishmaydi, $\\mathrm{SiO_2}$ suvda erimaydi va u bilan reaksiyaga kirishmaydi, mis vodoroddan keyin turgani uchun suyultirilgan xlorid kislota bilan reaksiyaga kirishmaydi.`),
  // 14–19: anorganik kimyo
  mc(T.met, 1, `Qaysi metall xona haroratida suyuq holatda bo'ladi?`, ['Simob', 'Volfram', 'Natriy', "Qo'rg'oshin"],
    `Simob (Hg) — odatdagi sharoitda suyuq bo'lgan yagona metall, uning suyuqlanish harorati taxminan −39 °C. Volfram eng qiyin suyuqlanadigan metall, natriy (≈98 °C) va qo'rg'oshin (≈327 °C) xona haroratida qattiq.`),
  mc(T.met, 2, `Mis(II) sulfatning suvli eritmasi inert elektrodlar bilan elektroliz qilinganda elektrodlarda qanday moddalar ajraladi?`,
    ['Katodda Cu, anodda $\\mathrm{O_2}$', 'Katodda $\\mathrm{H_2}$, anodda $\\mathrm{O_2}$', 'Katodda Cu, anodda $\\mathrm{SO_2}$', 'Katodda $\\mathrm{H_2}$, anodda $\\mathrm{SO_2}$'],
    `Mis kuchlanishlar qatorida vodoroddan keyin turadi, shuning uchun katodda $\\mathrm{Cu^{2+} + 2e \\rightarrow Cu}$ qaytariladi. Kislorodli anion $\\mathrm{SO_4^{2-}}$ anodda oksidlanmaydi, uning o'rniga suv oksidlanadi: $\\mathrm{2H_2O - 4e \\rightarrow O_2 + 4H^+}$. Umumiy tenglama: $\\mathrm{2CuSO_4 + 2H_2O \\rightarrow 2Cu + O_2 + 2H_2SO_4}$.`),
  mc(T.met, 3, `Temir plastinka mis(II) sulfat eritmasiga tushirildi. Biroz vaqtdan keyin plastinka massasi 0,8 g ga ortdi. Plastinkaga qancha mis o'tirgan?`,
    ['6,4 g', '5,6 g', '0,8 g', '3,2 g'],
    `$\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$. Har 1 mol reaksiyada 56 g temir eritmaga o'tadi va 64 g mis o'tiradi, plastinka massasi 64 − 56 = 8 g ga ortadi. Δm = 0,8 g bo'lsa, n = 0,8 / 8 = 0,1 mol, m(Cu) = 0,1 · 64 = 6,4 g (5,6 g — erigan temir massasi).`),
  mc(T.nomet, 1, `Kislorodning allotropik shakl o'zgarishi qaysi?`, ['Ozon', 'Grafit', 'Qizil fosfor', 'Rombik oltingugurt'],
    `Ozon $\\mathrm{O_3}$ — kislorod elementining ikkinchi oddiy moddasi (allotropik shakl o'zgarishi). Grafit — uglerodning, qizil fosfor — fosforning, rombik oltingugurt — oltingugurtning allotropik shakl o'zgarishlari.`),
  mc(T.nomet, 2, `Ammoniy xlorid ishqor bilan qizdirilganda ajraladigan gaz qaysi va uni qanday aniqlash mumkin?`,
    ["$\\mathrm{NH_3}$; nam qizil lakmus qog'oz ko'karadi", "$\\mathrm{NH_3}$; nam ko'k lakmus qog'oz qizaradi", "HCl; nam ko'k lakmus qog'oz qizaradi", "$\\mathrm{N_2}$; yonib turgan cho'p o'chadi"],
    `$\\mathrm{NH_4Cl + NaOH \\rightarrow NaCl + NH_3\\uparrow + H_2O}$ (qizdirilganda). Ammiak suvda eriganda ishqoriy muhit hosil qiladi ($\\mathrm{NH_3 + H_2O \\rightleftarrows NH_4^+ + OH^-}$), shuning uchun nam qizil lakmus qog'oz ko'karadi; gazning o'tkir hidi ham seziladi.`),
  mc(T.nomet, 3, `3,2 g oltingugurt yondirildi, hosil bo'lgan $\\mathrm{SO_2}$ katalizator ishtirokida $\\mathrm{SO_3}$ gacha oksidlandi (unum 80%), so'ngra $\\mathrm{SO_3}$ to'liq suvga yuttirildi. Necha gramm sulfat kislota olingan?`,
    ['7,84 g', '9,8 g', '6,4 g', '12,25 g'],
    `$\\mathrm{S + O_2 \\rightarrow SO_2}$, $\\mathrm{2SO_2 + O_2 \\rightleftarrows 2SO_3}$, $\\mathrm{SO_3 + H_2O \\rightarrow H_2SO_4}$. n(S) = 3,2 / 32 = 0,1 mol = $n(\\mathrm{SO_2})$; 80% unum bilan $n(\\mathrm{SO_3})$ = 0,08 mol = $n(\\mathrm{H_2SO_4})$. m = 0,08 · 98 = 7,84 g. (6,4 g — $\\mathrm{SO_3}$ ning massasi, 9,8 g — unumni hisobga olmagan natija.)`),
  // 20–29: organik kimyo
  mc(T.ugl, 1, `$\\mathrm{CH_3{-}CH(CH_3){-}CH_3}$ moddasi xalqaro nomenklatura bo'yicha qanday nomlanadi?`, ['2-metilpropan', '2-metilbutan', 'Butan', '1,1-dimetiletan'],
    `Eng uzun zanjir 3 ta uglerod atomidan iborat (propan), ikkinchi uglerod atomida metil o'rinbosari bor: 2-metilpropan (izobutan). Molekulada jami 4 ta uglerod, shuning uchun 2-metilbutan noto'g'ri; «1,1-dimetiletan» nomida eng uzun zanjir noto'g'ri tanlangan.`),
  mc(T.ugl, 1, `Atsetilen molekulasidagi uglerod atomlarining gibridlanish turini ko'rsating.`, ['sp', 'sp²', 'sp³', 'sp va sp²'],
    `Atsetilen $\\mathrm{HC \\equiv CH}$ da har bir uglerod atomi ikkita σ-bog' hosil qiladi va ikkita π-bog'da qatnashadi, shuning uchun u sp-gibridlangan. Molekula chiziqli, bog'lar orasidagi burchak 180°.`),
  mc(T.ugl, 2, `Brommetan va brometan aralashmasiga metall natriy ta'sir ettirilganda qaysi alkanlar hosil bo'ladi?`,
    ['Etan, propan va butan', 'Faqat propan', 'Metan, etan va propan', 'Propan va butan'],
    `Vyurs reaksiyasida ikki alkil radikali birikadi. Radikallar $\\mathrm{CH_3{-}}$ va $\\mathrm{C_2H_5{-}}$ bo'lgani uchun uch xil birikish mumkin: $\\mathrm{CH_3{-}CH_3}$ (etan), $\\mathrm{CH_3{-}C_2H_5}$ (propan) va $\\mathrm{C_2H_5{-}C_2H_5}$ (butan).`),
  mc(T.ugl, 2, `Benzol temir(III) bromid ishtirokida brom bilan reaksiyaga kirishganda nima hosil bo'ladi va reaksiya qaysi turga kiradi?`,
    ["$\\mathrm{C_6H_5Br}$, o'rin olish reaksiyasi", '$\\mathrm{C_6H_6Br_6}$, birikish reaksiyasi', '$\\mathrm{C_6H_5Br}$, birikish reaksiyasi', "$\\mathrm{C_6H_6Br_6}$, o'rin olish reaksiyasi"],
    `Katalizator ($\\mathrm{FeBr_3}$) ishtirokida benzol halqasidagi vodorod atomi brom bilan almashinadi: $\\mathrm{C_6H_6 + Br_2 \\rightarrow C_6H_5Br + HBr}$. Aromatik sistema saqlanib qoladi — bu elektrofil o'rin olish reaksiyasi. Benzolning galogenlar bilan birikishi (masalan, $\\mathrm{C_6H_6Cl_6}$ hosil bo'lishi) faqat yorug'lik ta'sirida, katalizatorsiz boradi.`),
  mc(T.ugl, 3, `2,24 g alken 3,2% li bromli suvning 200 g ini to'liq rangsizlantirdi. Alkenning molekulyar formulasini aniqlang.`, ['$\\mathrm{C_4H_8}$', '$\\mathrm{C_3H_6}$', '$\\mathrm{C_5H_{10}}$', '$\\mathrm{C_2H_4}$'],
    `$m(\\mathrm{Br_2})$ = 200 · 0,032 = 6,4 g, $n(\\mathrm{Br_2})$ = 6,4 / 160 = 0,04 mol. Alken brom bilan 1 : 1 nisbatda birikadi: n(alken) = 0,04 mol, M = 2,24 / 0,04 = 56 g/mol. $\\mathrm{C_nH_{2n}}$ uchun 14n = 56, n = 4 — $\\mathrm{C_4H_8}$.`),
  mc(T.kis, 1, `Quyidagilardan qaysi biri disaxarid?`, ['Saxaroza', 'Glyukoza', 'Fruktoza', 'Kraxmal'],
    `Saxaroza $\\mathrm{C_{12}H_{22}O_{11}}$ gidrolizlanganda bir molekula glyukoza va bir molekula fruktoza hosil qiladi — u disaxarid. Glyukoza va fruktoza — monosaxaridlar, kraxmal — polisaxarid.`),
  mc(T.kis, 2, `Glitserinni aniqlash uchun qaysi sifat reaksiyasidan foydalaniladi?`,
    ["Yangi tayyorlangan $\\mathrm{Cu(OH)_2}$ bilan to'q ko'k eritma hosil bo'lishi", "Bromli suv bilan oq cho'kma hosil bo'lishi", "$\\mathrm{FeCl_3}$ bilan binafsha rang paydo bo'lishi", "Kumush(I) oksidning ammiakli eritmasi bilan «kumush ko'zgu» hosil bo'lishi"],
    `Ko'p atomli spirtlar (glitserin, etilenglikol) yangi tayyorlangan mis(II) gidroksidni eritib, to'q ko'k rangli kompleks birikma hosil qiladi. Bromli suv bilan oq cho'kma va $\\mathrm{FeCl_3}$ bilan binafsha rang — fenolga xos, «kumush ko'zgu» — aldegidlarga xos reaksiyalar.`),
  mc(T.kis, 2, `Quyidagi kislotalardan qaysi biri eng kuchli?`, ['$\\mathrm{ClCH_2COOH}$', '$\\mathrm{CH_3COOH}$', 'HCOOH', '$\\mathrm{CH_3CH_2COOH}$'],
    `Elektronoakseptor xlor atomi O–H bog'ini qutblaydi va karboksilat ionini barqarorlashtiradi, shuning uchun xlorsirka kislota sirka kislotadan ancha kuchli. Alkil radikallari elektronodonor bo'lib, kislotalikni susaytiradi: $\\mathrm{CH_3CH_2COOH}$ < $\\mathrm{CH_3COOH}$ < HCOOH < $\\mathrm{ClCH_2COOH}$.`),
  mc(T.kis, 3, `$\\mathrm{C_4H_8O_2}$ tarkibli murakkab efirlarning nechta struktura izomeri mavjud?`, ['4', '3', '2', '6'],
    `Efirlar: $\\mathrm{HCOOCH_2CH_2CH_3}$ (propilformiat), $\\mathrm{HCOOCH(CH_3)_2}$ (izopropilformiat), $\\mathrm{CH_3COOC_2H_5}$ (etilatsetat), $\\mathrm{C_2H_5COOCH_3}$ (metilpropionat). Jami 4 ta. Shu formulaga mos karbon kislotalar (butan va 2-metilpropan kislotalar) murakkab efir emas.`),
  mc(T.kis, 3, `Chumoli va sirka kislotalardan iborat 8,3 g aralashma kumush(I) oksidning mo'l ammiakli eritmasi bilan ishlanganda 10,8 g kumush ajraldi. Aralashmadagi sirka kislota massasini toping.`,
    ['6 g', '3,7 g', '2,3 g', '4,6 g'],
    `«Kumush ko'zgu» reaksiyasini faqat chumoli kislota beradi: $\\mathrm{HCOOH + Ag_2O \\rightarrow CO_2 + H_2O + 2Ag}$. n(Ag) = 10,8 / 108 = 0,1 mol, n(HCOOH) = 0,05 mol, m = 0,05 · 46 = 2,3 g. $m(\\mathrm{CH_3COOH})$ = 8,3 − 2,3 = 6 g. Agar 1 : 2 nisbat hisobga olinmasa, 3,7 g degan xato javob chiqadi.`),
  // 30–32: kimyoviy tahlil
  mc(T.sinf, 1, `Xlorid ionini ($\\mathrm{Cl^-}$) aniqlash uchun qaysi reaktiv ishlatiladi?`, ['$\\mathrm{AgNO_3}$', '$\\mathrm{BaCl_2}$', 'KSCN', 'Fenolftalein'],
    `Kumush ionlari xlorid ioni bilan nitrat kislotada erimaydigan oq suzmasimon cho'kma hosil qiladi: $\\mathrm{Ag^+ + Cl^- \\rightarrow AgCl\\downarrow}$. $\\mathrm{BaCl_2}$ sulfat ioniga, KSCN $\\mathrm{Fe^{3+}}$ ioniga reaktiv, fenolftalein esa ishqoriy muhit indikatori.`),
  mc(T.erit, 2, `Fenolftalein qaysi tuzning suvli eritmasida malina rangga kiradi?`, ['$\\mathrm{Na_2CO_3}$', 'NaCl', '$\\mathrm{NH_4Cl}$', '$\\mathrm{Na_2SO_4}$'],
    `$\\mathrm{Na_2CO_3}$ kuchli asos va kuchsiz kislotadan hosil bo'lgan, anion bo'yicha gidrolizlanadi: $\\mathrm{CO_3^{2-} + H_2O \\rightleftarrows HCO_3^- + OH^-}$, muhit ishqoriy bo'ladi va fenolftalein malina rangga kiradi. NaCl va $\\mathrm{Na_2SO_4}$ eritmalari neytral, $\\mathrm{NH_4Cl}$ eritmasi kislotali.`),
  mc(T.mas, 3, `50 g natriy sulfat eritmasiga mo'l bariy xlorid eritmasi qo'shilganda 2,33 g cho'kma hosil bo'ldi. Dastlabki eritmadagi natriy sulfatning massa ulushini toping.`,
    ['2,84%', '4,66%', '1,42%', '5,68%'],
    `$\\mathrm{Na_2SO_4 + BaCl_2 \\rightarrow BaSO_4\\downarrow + 2NaCl}$. $M(\\mathrm{BaSO_4})$ = 137 + 32 + 64 = 233 g/mol, n = 2,33 / 233 = 0,01 mol = $n(\\mathrm{Na_2SO_4})$. $m(\\mathrm{Na_2SO_4})$ = 0,01 · 142 = 1,42 g, ω = 1,42 / 50 = 0,0284, ya'ni 2,84%.`),
  // 33–35: moslashtirish
  match(T.bog, 2, `Moddalar va ulardagi kimyoviy bog' turini moslashtiring.`,
    ['$\\mathrm{CaF_2}$', '$\\mathrm{O_2}$', '$\\mathrm{H_2S}$', 'Cu'],
    ["Metall bog'", "Ion bog'", "Kovalent qutbsiz bog'", "Kovalent qutbli bog'", "Vodorod bog'"],
    { '1': 'B', '2': 'C', '3': 'D', '4': 'A' },
    `$\\mathrm{CaF_2}$ — tipik metall va tipik nometall birikmasi, ion bog'. $\\mathrm{O_2}$ — bir xil nometall atomlari, kovalent qutbsiz bog'. $\\mathrm{H_2S}$ — har xil nometallar, elektromanfiyliklar farqi kichik — kovalent qutbli bog'. Mis — metall, kristallda metall bog'. «Vodorod bog'» ortiqcha variant (molekulalararo bog').`),
  match(T.met, 2, `Metallar va ularni sanoatda olish usullarini moslashtiring.`,
    ['Alyuminiy', 'Natriy', "Cho'yan (temir)", 'Volfram'],
    ['Domna pechida temir rudasini koks va CO bilan qaytarish', 'Oksidini ($\\mathrm{WO_3}$) yuqori haroratda vodorod bilan qaytarish', '$\\mathrm{Al_2O_3}$ ning kriolitdagi suyuqlanmasini elektroliz qilish', 'NaCl suyuqlanmasini elektroliz qilish', 'Tuzining suvli eritmasini elektroliz qilish'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    `Alyuminiy $\\mathrm{Al_2O_3}$ ning eritilgan kriolitdagi eritmasini elektroliz qilib olinadi. Natriy juda faol, uni faqat NaCl suyuqlanmasini elektroliz qilib olish mumkin (suvli eritmada katodda vodorod ajraladi). Cho'yan domna pechida temir oksidlarini koks va CO bilan qaytarib olinadi. Volfram $\\mathrm{WO_3}$ ni vodorod bilan qaytarib olinadi. Oxirgi usul bu metallar uchun ishlatilmaydi.`),
  match(T.ugl, 3, `Reaksiyaga kirishuvchi moddalar (sharoitlar) va asosiy organik mahsulotni moslashtiring.`,
    ['$\\mathrm{C_2H_2 + H_2O}$ ($\\mathrm{Hg^{2+}}$, $\\mathrm{H^+}$)', '$\\mathrm{CaC_2 + H_2O}$', '$\\mathrm{C_2H_5OH}$ ($\\mathrm{H_2SO_4}$ konts., t > 140 °C)', '$\\mathrm{CH_3COONa + NaOH}$ (qattiq, t)'],
    ['Etilen', 'Metan', 'Atsetaldegid', 'Atsetilen', 'Etan'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    `Kucherov reaksiyasi: $\\mathrm{C_2H_2 + H_2O \\rightarrow CH_3CHO}$ (atsetaldegid). Kalsiy karbid gidrolizi: $\\mathrm{CaC_2 + 2H_2O \\rightarrow Ca(OH)_2 + C_2H_2}$ (atsetilen). Etanolning yuqori haroratdagi molekula ichki degidratlanishi: $\\mathrm{C_2H_5OH \\rightarrow C_2H_4 + H_2O}$ (etilen). Natriy atsetatni ishqor bilan suyuqlantirish: $\\mathrm{CH_3COONa + NaOH \\rightarrow CH_4 + Na_2CO_3}$ (metan). «Etan» ortiqcha variant.`),
  // 36–40: qisqa javobli
  sh(T.atom, 2, `Tabiiy xlor ikki izotopdan — $^{35}\\mathrm{Cl}$ va $^{37}\\mathrm{Cl}$ dan iborat, uning o'rtacha nisbiy atom massasi 35,5. Tabiiy xlordagi $^{35}\\mathrm{Cl}$ izotopining ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '75',
    `$^{35}\\mathrm{Cl}$ ulushini x deb olamiz: 35x + 37(1 − x) = 35,5. Bundan 37 − 2x = 35,5 va x = 0,75, ya'ni 75%. Tekshirish: 35 · 0,75 + 37 · 0,25 = 26,25 + 9,25 = 35,5.`),
  sh(T.mas, 2, `Azot va kisloroddan iborat 8,96 l (n.sh.) gaz aralashmasining massasi 12 g. Aralashmadagi kislorodning hajmini toping (l da, n.sh.). Javobni o'nli kasr ko'rinishida yozing.`, '4.48',
    `Umumiy miqdor 8,96 / 22,4 = 0,4 mol. $n(\\mathrm{O_2})$ = y, $n(\\mathrm{N_2})$ = 0,4 − y: 28(0,4 − y) + 32y = 12, bundan 11,2 + 4y = 12 va y = 0,2 mol. $V(\\mathrm{O_2})$ = 0,2 · 22,4 = 4,48 l.`),
  sh(T.erit, 2, `25 g mis kuporosi ($\\mathrm{CuSO_4 \\cdot 5H_2O}$) 175 g suvda eritildi. Hosil bo'lgan eritmadagi mis(II) sulfatning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`, '8',
    `$M(\\mathrm{CuSO_4 \\cdot 5H_2O})$ = 160 + 5 · 18 = 250 g/mol, n = 25 / 250 = 0,1 mol, ichidagi suvsiz tuz $m(\\mathrm{CuSO_4})$ = 0,1 · 160 = 16 g. Eritma massasi 25 + 175 = 200 g. ω = 16 / 200 = 0,08, ya'ni 8%.`),
  sh(T.reak, 3, `Reaksiya tenglamasini tenglashtiring: $\\mathrm{KMnO_4 + H_2O_2 + H_2SO_4 \\rightarrow MnSO_4 + K_2SO_4 + O_2 + H_2O}$. Barcha koeffitsiyentlar yig'indisini toping. Javobni butun son ko'rinishida yozing.`, '26',
    `Elektron balans: $\\mathrm{Mn^{+7} + 5e \\rightarrow Mn^{+2}}$, $\\mathrm{2O^{-1} - 2e \\rightarrow O_2^0}$; karrali 10, demak $\\mathrm{2KMnO_4}$ va $\\mathrm{5H_2O_2}$ ($\\mathrm{5O_2}$). Tenglama: $\\mathrm{2KMnO_4 + 5H_2O_2 + 3H_2SO_4 \\rightarrow 2MnSO_4 + K_2SO_4 + 5O_2 + 8H_2O}$ (S: 3 = 2 + 1; H: 10 + 6 = 16; O: 8 + 10 + 12 = 30 = 8 + 4 + 10 + 8). Yig'indi: 2 + 5 + 3 + 2 + 1 + 5 + 8 = 26.`),
  sh(T.mas, 3, `Rux va rux oksididan iborat 14,6 g aralashma mo'l xlorid kislotada eritilganda 2,24 l (n.sh.) gaz ajraldi. Hosil bo'lgan rux xloridning umumiy massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.`, '27.2',
    `Gazni faqat rux beradi: $\\mathrm{Zn + 2HCl \\rightarrow ZnCl_2 + H_2\\uparrow}$, n(Zn) = $n(\\mathrm{H_2})$ = 0,1 mol, m(Zn) = 6,5 g. m(ZnO) = 14,6 − 6,5 = 8,1 g, n(ZnO) = 8,1 / 81 = 0,1 mol; $\\mathrm{ZnO + 2HCl \\rightarrow ZnCl_2 + H_2O}$. Jami $n(\\mathrm{ZnCl_2})$ = 0,2 mol, m = 0,2 · 136 = 27,2 g.`),
];

const mock2Part2: SeedQuestion[] = [
  wr(T.reak, `**41-topshiriq (umumiy kimyo).** Massasi 200 g bo'lgan 16% li mis(II) sulfat eritmasi inert elektrodlar bilan 5 A tok kuchida elektroliz qilindi. Eritmadagi mis(II) sulfatning yarmi parchalanganda elektroliz to'xtatildi (Faradey soni F = 96500 Kl/mol).

**a)** Katod va anodda boradigan jarayonlarni hamda elektrolizning umumiy tenglamasini yozing.
**b)** Katodda ajralgan mis massasini va anodda ajralgan gaz hajmini (n.sh.) hisoblang.
**c)** Elektrolizdan keyingi eritma massasini va undagi moddalarning massa ulushlarini (%) hisoblang.
**d)** Elektrolizdan o'tgan elektr miqdorini va elektroliz davomiyligini hisoblang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) Katod (−): $\\mathrm{Cu^{2+} + 2e \\rightarrow Cu}$. Anod (+): $\\mathrm{2H_2O - 4e \\rightarrow O_2\\uparrow + 4H^+}$ (sulfat ioni oksidlanmaydi). Umumiy: $\\mathrm{2CuSO_4 + 2H_2O \\rightarrow 2Cu + O_2\\uparrow + 2H_2SO_4}$.
b) $m(\\mathrm{CuSO_4})$ = 200 · 0,16 = 32 g, n = 32 / 160 = 0,2 mol; yarmi parchalangan: 0,1 mol. n(Cu) = 0,1 mol, m(Cu) = 6,4 g. $n(\\mathrm{O_2})$ = 0,05 mol, $V(\\mathrm{O_2})$ = 0,05 · 22,4 = 1,12 l.
c) Eritmadan mis va kislorod chiqib ketadi: $m(\\mathrm{O_2})$ = 0,05 · 32 = 1,6 g; m(eritma) = 200 − 6,4 − 1,6 = 192 g. Eritmada 0,1 mol $\\mathrm{CuSO_4}$ (16 g) qolgan va 0,1 mol $\\mathrm{H_2SO_4}$ (9,8 g) hosil bo'lgan. $\\omega(\\mathrm{CuSO_4})$ = 16 / 192 ≈ 8,33%, $\\omega(\\mathrm{H_2SO_4})$ = 9,8 / 192 ≈ 5,10%.
d) 0,1 mol Cu uchun 0,2 mol elektron kerak: Q = 0,2 · 96500 = 19300 Kl. t = Q / I = 19300 / 5 = 3860 s ≈ 64,3 min (1 soat 4 minutga yaqin).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 6 ball: M2 — katod jarayoni; M2 — anod jarayoni (suvning oksidlanishi); M2 — tenglashtirilgan umumiy tenglama.
b) 6 ball: M2 — parchalangan $\\mathrm{CuSO_4}$ miqdori va n(Cu) = $n(\\mathrm{CuSO_4})$; A2 — 6,4 g; M1 — $n(\\mathrm{O_2})$ = n(Cu) / 2; A1 — 1,12 l.
c) 7 ball: M2 — eritma massasidan Cu va $\\mathrm{O_2}$ massalarini ayirish; A1 — 192 g; M2 — qolgan $\\mathrm{CuSO_4}$ va hosil bo'lgan $\\mathrm{H_2SO_4}$ miqdorlari; A2 — 8,33% va 5,10%.
d) 6 ball: M2 — Q = n(e)·F; A1 — 19300 Kl; M2 — t = Q / I; A1 — 3860 s.`),
  wr(T.kis, `**42-topshiriq (organik kimyo).** Tarkibida 80% kalsiy karbid bo'lgan 40 g texnik karbiddan quyidagi o'zgarishlar zanjiri bo'yicha murakkab efir olindi:
$\\mathrm{CaC_2 \\rightarrow X \\rightarrow Y \\rightarrow Z \\rightarrow CH_3COOC_2H_5}$.
Atsetilenning gidratlanish bosqichida mahsulot unumi 80%, eterifikatsiya bosqichida 75%, qolgan bosqichlarda 100%.

**a)** X, Y, Z moddalarini aniqlang va o'zgarishlar zanjirining reaksiya tenglamalarini (sharoitlari bilan) yozing.
**b)** Hosil bo'lgan X gazning hajmini (n.sh.) hisoblang.
**c)** Olingan Z moddaning massasini hisoblang.
**d)** Olingan murakkab efir massasini hisoblang.
**e)** Hosil bo'lgan murakkab efirni nomlang va u bilan izomer bo'lgan bitta karbon kislotaning tuzilish formulasini yozib, nomlang.

${WRITTEN_NOTE}`,
    `**Yechim.**
a) X — atsetilen, Y — atsetaldegid (etanal), Z — sirka kislota.
$\\mathrm{CaC_2 + 2H_2O \\rightarrow Ca(OH)_2 + C_2H_2\\uparrow}$
$\\mathrm{C_2H_2 + H_2O \\rightarrow CH_3CHO}$ ($\\mathrm{Hg^{2+}}$, $\\mathrm{H^+}$; Kucherov reaksiyasi)
$\\mathrm{2CH_3CHO + O_2 \\rightarrow 2CH_3COOH}$ (katalizator) yoki $\\mathrm{CH_3CHO + Ag_2O \\rightarrow CH_3COOH + 2Ag}$ ($\\mathrm{NH_3}$ eritmasida)
$\\mathrm{CH_3COOH + C_2H_5OH \\rightleftarrows CH_3COOC_2H_5 + H_2O}$ ($\\mathrm{H_2SO_4}$ konts., t)
b) $m(\\mathrm{CaC_2})$ = 40 · 0,8 = 32 g, n = 32 / 64 = 0,5 mol = $n(\\mathrm{C_2H_2})$; V = 0,5 · 22,4 = 11,2 l.
c) $n(\\mathrm{CH_3CHO})$ = 0,5 · 0,8 = 0,4 mol = $n(\\mathrm{CH_3COOH})$; $m(\\mathrm{CH_3COOH})$ = 0,4 · 60 = 24 g.
d) n(efir) = 0,4 · 0,75 = 0,3 mol; $M(\\mathrm{CH_3COOC_2H_5})$ = 88 g/mol; m = 0,3 · 88 = 26,4 g.
e) $\\mathrm{CH_3COOC_2H_5}$ — etilatsetat (sirka kislotaning etil efiri), molekulyar formulasi $\\mathrm{C_4H_8O_2}$. Izomer kislota: $\\mathrm{CH_3{-}CH_2{-}CH_2{-}COOH}$ — butan (moy) kislota (yoki $\\mathrm{(CH_3)_2CH{-}COOH}$ — 2-metilpropan kislota).

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 8 ball: to'rtta tenglama, har biri M2 (moddalar va sharoit to'g'ri, tenglama tenglashtirilgan).
b) 4 ball: M2 — toza $\\mathrm{CaC_2}$ massasi va $n(\\mathrm{C_2H_2})$ = $n(\\mathrm{CaC_2})$; A2 — 11,2 l.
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
a) $\\mathrm{2NaHCO_3 \\rightarrow Na_2CO_3 + CO_2\\uparrow + H_2O\\uparrow}$ (t). $\\mathrm{Na_2CO_3}$ termik barqaror tuz — u bu sharoitda parchalanmaydi (suyuqlanadi), shuning uchun massa kamayishi faqat gidrokarbonat hisobiga.
b) 2 mol $\\mathrm{NaHCO_3}$ (168 g) parchalanganda 1 mol $\\mathrm{CO_2}$ va 1 mol $\\mathrm{H_2O}$ (44 + 18 = 62 g) chiqib ketadi. Δm = 6,2 g, demak 0,1 mol $\\mathrm{CO_2 + H_2O}$, $n(\\mathrm{NaHCO_3})$ = 0,2 mol, $m(\\mathrm{NaHCO_3})$ = 0,2 · 84 = 16,8 g. $m(\\mathrm{Na_2CO_3})$ = 27,4 − 16,8 = 10,6 g (0,1 mol). $\\omega(\\mathrm{NaHCO_3})$ = 16,8 / 27,4 ≈ 61,3%, $\\omega(\\mathrm{Na_2CO_3})$ ≈ 38,7%.
c) m(qoldiq) = 27,4 − 6,2 = 21,2 g; bu 0,1 + 0,1 = 0,2 mol $\\mathrm{Na_2CO_3}$ (0,2 · 106 = 21,2 g — tekshirish).
d) $\\mathrm{Na_2CO_3 + 2HCl \\rightarrow 2NaCl + CO_2\\uparrow + H_2O}$. $n(\\mathrm{CO_2})$ = $n(\\mathrm{Na_2CO_3})$ = 0,2 mol, V = 0,2 · 22,4 = 4,48 l.
e) n(HCl) = 2 · 0,2 = 0,4 mol, m(HCl) = 0,4 · 36,5 = 14,6 g; m(eritma) = 14,6 / 0,073 = 200 g.

**Baholash sxemasi (25 ball; M — usul, A — hisoblash).**
a) 3 ball: M2 — tenglashtirilgan tenglama; M1 — $\\mathrm{Na_2CO_3}$ ning termik barqarorligi.
b) 8 ball: M3 — massa kamayishini ($\\mathrm{CO_2 + H_2O}$) $n(\\mathrm{NaHCO_3})$ bilan bog'lash; A2 — 16,8 g; A1 — 10,6 g; A2 — 61,3% va 38,7%.
c) 3 ball: M2 — qoldiq faqat $\\mathrm{Na_2CO_3}$ ekanini va uning miqdorini aniqlash; A1 — 21,2 g.
d) 5 ball: M2 — tenglashtirilgan tenglama; M2 — $n(\\mathrm{CO_2})$ = $n(\\mathrm{Na_2CO_3})$; A1 — 4,48 l.
e) 6 ball: M3 — n(HCl) = $2n(\\mathrm{Na_2CO_3})$ va eritma massasini ω orqali topish; A3 — 14,6 g HCl va 200 g eritma.`),
];

const tests: SeedTest[] = [
  mock('Kimyo: mock #1', 7101, mock1Part1, mock1Part2),
  mock('Kimyo: mock #2', 7202, mock2Part1, mock2Part2),
];

export default tests;
