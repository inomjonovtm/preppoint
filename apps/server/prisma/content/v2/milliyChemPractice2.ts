/**
 * Milliy sertifikat — Kimyo: mavzu mashqlari, 2-qism (Metallar, Nometallar, uglevodorodlar, kislorodli organik birikmalar,
 * Masalalar) (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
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

const T = {
  met: 'Metallar',
  nomet: 'Nometallar',
  uv: 'Organik kimyo: uglevodorodlar',
  kis: 'Kislorodli organik birikmalar',
  mas: 'Masalalar',
} as const;

const LEVEL: Record<Diff, [string, number]> = { 1: ['oson', 15], 2: ["o'rta", 20], 3: ['qiyin', 25] };

const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'kimyo',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LEVEL[d][0]})`,
  minutes: LEVEL[d][1],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

// ───────────────────────────── Metallar ─────────────────────────────

const met1: SeedQuestion[] = [
  mc(T.met, 1, `Quyidagi metallardan qaysi biri eng yengil (zichligi eng kichik) metall hisoblanadi?`,
    ['Litiy', 'Natriy', 'Alyuminiy', 'Magniy'],
    `Litiyning zichligi taxminan 0,53 g/sm³ — bu barcha metallar ichida eng kichik qiymat. Natriy (0,97 g/sm³), magniy (1,74 g/sm³) va alyuminiy (2,7 g/sm³) undan og'irroq. Demak, eng yengil metall — litiy.`),
  mc(T.met, 1, `Xona haroratida suyuq holatda bo'ladigan metallni belgilang.`,
    ['Simob', 'Natriy', "Qo'rg'oshin", 'Volfram'],
    `Simobning suyuqlanish harorati −39 °C, shuning uchun u xona haroratida suyuq. Natriy, qo'rg'oshin va volfram xona sharoitida qattiq metallardir. To'g'ri javob — simob.`),
  mc(T.met, 1, `Bronza asosan qaysi metallarning qotishmasi hisoblanadi?`,
    ['Mis va qalay', 'Mis va rux', 'Temir va uglerod', 'Alyuminiy va magniy'],
    `Bronza — misning qalay bilan qotishmasi. Mis va rux qotishmasi latun deyiladi, temir va uglerod qotishmasi esa po'lat va cho'yandir. Demak, bronza — mis va qalay qotishmasi.`),
  mc(T.met, 1, `Quyidagi metallardan qaysi biri elektr tokini eng yaxshi o'tkazadi?`,
    ['Kumush', 'Mis', 'Oltin', 'Alyuminiy'],
    `Elektr o'tkazuvchanligi bo'yicha metallar qatori: kumush > mis > oltin > alyuminiy. Mis arzonroq bo'lgani uchun simlarda ko'proq ishlatiladi, lekin eng yaxshi o'tkazgich — kumush.`),
  mc(T.met, 1, `Quyidagi metallardan qaysi biri odatdagi sharoitda suv bilan shiddatli reaksiyaga kirishib ishqor hosil qiladi?`,
    ['Kaliy', 'Mis', 'Kumush', 'Temir'],
    `Ishqoriy metallar suv bilan odatdagi sharoitda shiddatli reaksiyaga kirishadi: $\\mathrm{2K + 2H_2O \\rightarrow 2KOH + H_2}$. Mis va kumush suv bilan umuman reaksiyaga kirishmaydi, temir esa faqat yuqori haroratda suv bug'i bilan ta'sirlashadi. Javob — kaliy.`),
  mc(T.met, 1, `Quyidagi metallardan qaysi biri eng kichik zichlikka ega (eng yengil metall)?`,
    ['Litiy', 'Natriy', 'Magniy', 'Alyuminiy'],
    `Litiyning zichligi taxminan 0,53 g/sm³ — u eng yengil metall va hatto suvda (hamda kerosinda) qalqib turadi. Natriyning zichligi taxminan 0,97, magniyniki 1,74, alyuminiyniki 2,7 g/sm³. Javob — litiy.`),
  mc(T.met, 1, `Ishqoriy metallar (Li, Na, K, Rb, Cs) davriy jadvalning qaysi guruhida joylashgan?`,
    ['I A guruh', 'II A guruh', 'III A guruh', 'I B guruh'],
    `Ishqoriy metallar tashqi qavatida bitta elektron ($ns^1$) tutadi va I A guruhda joylashadi. II A guruhda ishqoriy-yer metallari, I B guruhda esa mis, kumush va oltin turadi. Javob — I A guruh.`),
  sh(T.met, 1, `Natriyning suv bilan reaksiyasi tenglamasini tenglashtiring: $\\mathrm{Na + H_2O \\rightarrow NaOH + H_2}$. Barcha koeffitsientlar yig'indisini toping. Javobni butun son ko'rinishida yozing.`,
    '7',
    `Tenglashtirilgan tenglama: $\\mathrm{2Na + 2H_2O \\rightarrow 2NaOH + H_2}$. Vodorod molekulasi ikki atomli bo'lgani uchun suv va natriy oldiga 2 qo'yiladi. Koeffitsientlar yig'indisi: $2 + 2 + 2 + 1 = 7$.`),
  mc(T.met, 1, `Metallarning atrof-muhit (kislorod, namlik va boshqalar) ta'sirida o'z-o'zidan yemirilishi qanday ataladi?`,
    ['Korroziya', 'Passivatsiya', 'Elektroliz', 'Kalsinatsiya'],
    `Metallarning atrof-muhit ta'sirida o'z-o'zidan oksidlanib yemirilishi korroziya deyiladi; temirning zanglashi bunga misol. Passivatsiya — metall sirtida himoya plyonkasi hosil bo'lishi, elektroliz esa tok ta'sirida boradigan jarayon. To'g'ri javob — korroziya.`),
  sh(T.met, 1, `2,3 g natriy suv bilan to'liq reaksiyaga kirishganda necha litr (n.sh.) vodorod ajraladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '1.12',
    `$\\mathrm{2Na + 2H_2O \\rightarrow 2NaOH + H_2}$. Natriy miqdori: $n = \\frac{2{,}3}{23} = 0{,}1$ mol, vodorod esa ikki marta kam: $0{,}05$ mol. Hajmi: $V = 0{,}05 \\cdot 22{,}4 = 1{,}12$ l.`),
];

const met2: SeedQuestion[] = [
  mc(T.met, 2, `Quyidagi metallardan qaysi biri ham xlorid kislota, ham natriy gidroksid eritmasi bilan reaksiyaga kirishib vodorod ajratadi?`,
    ['Alyuminiy', 'Magniy', 'Temir', 'Mis'],
    `Alyuminiy amfoter metall: $\\mathrm{2Al + 6HCl \\rightarrow 2AlCl_3 + 3H_2}$ va $\\mathrm{2Al + 2NaOH + 6H_2O \\rightarrow 2Na[Al(OH)_4] + 3H_2}$. Magniy va temir faqat kislota bilan reaksiyaga kirishadi, mis esa xlorid kislota bilan ham ta'sirlashmaydi. Javob — alyuminiy.`),
  mc(T.met, 2, `Temir suyultirilgan xlorid kislota bilan reaksiyaga kirishganda qaysi moddalar hosil bo'ladi?`,
    ['$\\mathrm{FeCl_2}$ va $\\mathrm{H_2}$', '$\\mathrm{FeCl_3}$ va $\\mathrm{H_2}$', '$\\mathrm{FeCl_2}$ va $\\mathrm{Cl_2}$', '$\\mathrm{FeCl_3}$ va $\\mathrm{H_2O}$'],
    `Kislota tarkibidagi $\\mathrm{H^+}$ ionlari kuchsiz oksidlovchi bo'lgani uchun temir faqat +2 gacha oksidlanadi: $\\mathrm{Fe + 2HCl \\rightarrow FeCl_2 + H_2}$. Temir(III) xlorid temir xlor gazi bilan reaksiyaga kirishganda hosil bo'ladi. Demak, mahsulotlar — $\\mathrm{FeCl_2}$ va vodorod.`),
  mc(T.met, 2, `Natriy xlorid suyuqlanmasi elektroliz qilinganda katodda qaysi modda ajraladi?`,
    ['Natriy', 'Vodorod', 'Xlor', 'Kislorod'],
    `Suyuqlanmada faqat $\\mathrm{Na^+}$ va $\\mathrm{Cl^-}$ ionlari bor: katodda $\\mathrm{Na^+ + e^- \\rightarrow Na}$, anodda xlor ajraladi. Vodorod faqat NaCl ning suvdagi eritmasi elektroliz qilinganda katodda ajraladi. Demak, katodda natriy metali hosil bo'ladi.`),
  mc(T.met, 2, `Suvning vaqtinchalik (karbonatli) qattiqligiga qaysi tuzlar sabab bo'ladi?`,
    ['Ca va Mg gidrokarbonatlari', 'Ca va Mg sulfatlari', 'Na va K xloridlari', 'Ca va Mg xloridlari'],
    `Vaqtinchalik qattiqlik $\\mathrm{Ca(HCO_3)_2}$ va $\\mathrm{Mg(HCO_3)_2}$ bilan bog'liq va qaynatish orqali yo'qotiladi: $\\mathrm{Ca(HCO_3)_2 \\rightarrow CaCO_3 + CO_2 + H_2O}$. Kalsiy va magniy sulfatlari hamda xloridlari doimiy qattiqlikni yuzaga keltiradi. Javob — gidrokarbonatlar.`),
  mc(T.met, 2, `Alyuminotermiya reaksiyasini tenglashtiring: $\\mathrm{Fe_2O_3 + Al \\rightarrow Al_2O_3 + Fe}$. Koeffitsientlar yig'indisini toping.`,
    ['6', '4', '5', '8'],
    `Tenglashtirilgan tenglama: $\\mathrm{Fe_2O_3 + 2Al \\rightarrow Al_2O_3 + 2Fe}$. Ikki temir atomi uchun o'ng tomonda 2Fe, ikki alyuminiy atomi uchun chap tomonda 2Al qo'yiladi. Yig'indi: $1 + 2 + 1 + 2 = 6$.`),
  mc(T.met, 2, `Mis(II) sulfat eritmasiga quyidagi metallardan qaysi biri tushirilsa, uning sirtida mis ajralib chiqadi?`,
    ['Temir', 'Kumush', 'Simob', 'Oltin'],
    `Faolroq metall kamroq faol metallni uning tuzi eritmasidan siqib chiqaradi. Temir faollik qatorida misdan oldin turadi: $\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$. Kumush, simob va oltin misdan keyin joylashgani uchun misni siqib chiqara olmaydi.`),
  mc(T.met, 2, `Ishqoriy-yer metallari atomlarining tashqi elektron qavati konfiguratsiyasini ko'rsating.`,
    ['$ns^2$', '$ns^1$', '$ns^2np^1$', '$ns^2np^2$'],
    `Ishqoriy-yer metallari (Ca, Sr, Ba, Ra) II A guruhda joylashgan va tashqi qavatida ikkita s-elektron tutadi: $ns^2$. Shu sababli birikmalarida +2 oksidlanish darajasini namoyon qiladi. $ns^1$ — ishqoriy metallar, $ns^2np^1$ — III A guruh elementlari uchun xos.`),
  sh(T.met, 2, `8 g kalsiy suv bilan to'liq reaksiyaga kirishganda necha litr (n.sh.) vodorod ajraladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '4.48',
    `$\\mathrm{Ca + 2H_2O \\rightarrow Ca(OH)_2 + H_2}$. Kalsiy miqdori: $n = \\frac{8}{40} = 0{,}2$ mol; tenglama bo'yicha vodorod ham $0{,}2$ mol. Hajmi: $V = 0{,}2 \\cdot 22{,}4 = 4{,}48$ l.`),
  sh(T.met, 2, `5,4 g alyuminiy mo'l miqdordagi xlorid kislotada eritildi. Necha litr (n.sh.) vodorod ajralgan? Javobni o'nli kasr ko'rinishida yozing.`,
    '6.72',
    `$\\mathrm{2Al + 6HCl \\rightarrow 2AlCl_3 + 3H_2}$. Alyuminiy miqdori: $\\frac{5{,}4}{27} = 0{,}2$ mol; vodorod miqdori $0{,}2 \\cdot \\frac{3}{2} = 0{,}3$ mol. Hajmi: $0{,}3 \\cdot 22{,}4 = 6{,}72$ l.`),
  mc(T.met, 2, `Quyidagi metallardan qaysi biri sovuq konsentrlangan nitrat kislotada passivlanadi (reaksiyaga kirishmaydi)?`,
    ['Alyuminiy', 'Mis', 'Kumush', 'Magniy'],
    `Alyuminiy, temir va xrom sovuq konsentrlangan nitrat va sulfat kislotalarda zich oksid plyonka bilan qoplanib passivlanadi. Mis va kumush konsentrlangan nitrat kislota bilan reaksiyaga kirishib $\\mathrm{NO_2}$ ajratadi, magniy ham faol reaksiyaga kirishadi. Javob — alyuminiy.`),
];

const met3: SeedQuestion[] = [
  mc(T.met, 3, `Magnit temirtosh (magnetit) $\\mathrm{Fe_3O_4}$ tarkibidagi temir(II) va temir(III) atomlari sonining nisbatini toping.`,
    ['1 : 2', '2 : 1', '1 : 1', '1 : 3'],
    `$\\mathrm{Fe_3O_4}$ ni $\\mathrm{FeO \\cdot Fe_2O_3}$ ko'rinishida yozish mumkin. Bunda bitta temir atomi +2, ikkitasi +3 oksidlanish darajasida: $(+2) + 2 \\cdot (+3) = +8 = 4 \\cdot 2$. Demak, Fe(II) : Fe(III) = 1 : 2.`),
  mc(T.met, 3, `Mis suyultirilgan nitrat kislota bilan reaksiyaga kirishganda azot(II) oksid ajraladi. Tenglashtirilgan tenglamada $\\mathrm{HNO_3}$ oldidagi koeffitsientni toping.`,
    ['8', '4', '6', '10'],
    `Elektron balans: $\\mathrm{Cu^0 - 2e^- \\rightarrow Cu^{+2}}$ (×3), $\\mathrm{N^{+5} + 3e^- \\rightarrow N^{+2}}$ (×2). Tenglama: $\\mathrm{3Cu + 8HNO_3 \\rightarrow 3Cu(NO_3)_2 + 2NO + 4H_2O}$. Ikki molekula kislota oksidlovchi, oltitasi tuz hosil qiluvchi vazifasini bajaradi, jami 8. (4 koeffitsient konsentrlangan kislota bilan reaksiyaga tegishli.)`),
  sh(T.met, 3, `4,8 g ikki valentli metall mo'l miqdordagi xlorid kislotada eritilganda 4,48 l (n.sh.) vodorod ajraldi. Metallning nisbiy atom massasini toping. Javobni butun son ko'rinishida yozing.`,
    '24',
    `$\\mathrm{M + 2HCl \\rightarrow MCl_2 + H_2}$, demak metall va vodorod miqdorlari teng. Vodorod: $\\frac{4{,}48}{22{,}4} = 0{,}2$ mol, metall ham $0{,}2$ mol. $A_r = \\frac{4{,}8}{0{,}2} = 24$ — bu magniy.`),
  mc(T.met, 3, `Mis(II) sulfat eritmasi inert elektrodlar bilan to'liq elektroliz qilinganda eritmada qaysi modda to'planadi?`,
    ['Sulfat kislota', 'Mis(II) gidroksid', 'Vodorod peroksid', 'Oltingugurt(IV) oksid'],
    `Katodda mis ajraladi ($\\mathrm{Cu^{2+} + 2e^- \\rightarrow Cu}$), anodda suv oksidlanib kislorod ajraladi va $\\mathrm{H^+}$ ionlari hosil bo'ladi. Umumiy tenglama: $\\mathrm{2CuSO_4 + 2H_2O \\rightarrow 2Cu + O_2 + 2H_2SO_4}$. Shuning uchun eritmada sulfat kislota to'planadi.`),
  sh(T.met, 3, `Massasi 20 g bo'lgan temir plastinka mis(II) sulfat eritmasiga tushirildi. Biroz vaqtdan keyin plastinka massasi 20,8 g ga yetdi. Plastinkaga necha gramm mis o'tirgan? Javobni o'nli kasr ko'rinishida yozing.`,
    '6.4',
    `$\\mathrm{Fe + CuSO_4 \\rightarrow FeSO_4 + Cu}$: 1 mol temir (56 g) eritmaga o'tib, 1 mol mis (64 g) o'tirganda plastinka 8 g ga og'irlashadi. Massa ortishi $20{,}8 - 20 = 0{,}8$ g, demak $0{,}1$ mol mis o'tirgan. Mis massasi: $0{,}1 \\cdot 64 = 6{,}4$ g.`),
  mc(T.met, 3, `Natriy kislorodda yonganda asosan qaysi modda hosil bo'ladi?`,
    ['$\\mathrm{Na_2O_2}$', '$\\mathrm{Na_2O}$', '$\\mathrm{NaO_2}$', '$\\mathrm{NaOH}$'],
    `Natriy kislorodda yonganda asosan natriy peroksid hosil bo'ladi: $\\mathrm{2Na + O_2 \\rightarrow Na_2O_2}$. Litiy yonganda oksid $\\mathrm{Li_2O}$, kaliy yonganda esa superoksid $\\mathrm{KO_2}$ hosil qiladi. Natriy uchun to'g'ri javob — $\\mathrm{Na_2O_2}$.`),
  mc(T.met, 3, `Alyuminiy xlorid eritmasiga natriy gidroksid eritmasi asta-sekin mo'l miqdorda qo'shilganda nima kuzatiladi?`,
    ["Avval oq cho'kma hosil bo'ladi, so'ng u eriydi", "Oq cho'kma hosil bo'lib, erimaydi", "Ko'k cho'kma hosil bo'ladi", "Gaz ajraladi, cho'kma hosil bo'lmaydi"],
    `Avval oq iviq cho'kma tushadi: $\\mathrm{AlCl_3 + 3NaOH \\rightarrow Al(OH)_3 + 3NaCl}$. Alyuminiy gidroksid amfoter bo'lgani uchun ishqor mo'l bo'lganda eriydi: $\\mathrm{Al(OH)_3 + NaOH \\rightarrow Na[Al(OH)_4]}$. Ko'k cho'kma mis(II) gidroksidga xos.`),
  mc(T.met, 3, `Natriy va kaliy qotishmasining 6,2 g namunasi suv bilan to'liq reaksiyaga kirishganda 2,24 l (n.sh.) vodorod ajraldi. Qotishmadagi natriy massasini toping.`,
    ['2,3 g', '3,9 g', '1,15 g', '4,6 g'],
    `Ikkala metall ham $\\mathrm{2M + 2H_2O \\rightarrow 2MOH + H_2}$ bo'yicha reaksiyaga kirishadi, metallar miqdori $2 \\cdot 0{,}1 = 0{,}2$ mol. $x$ — Na, $y$ — K: $x + y = 0{,}2$ va $23x + 39y = 6{,}2$, bundan $16y = 1{,}6$, $y = 0{,}1$, $x = 0{,}1$. Natriy massasi: $0{,}1 \\cdot 23 = 2{,}3$ g.`),
  mc(T.met, 3, `11,2 g temir mo'l miqdordagi xlor bilan qizdirilganda necha gramm tuz hosil bo'ladi?`,
    ['32,5 g', '25,4 g', '16,25 g', '65 g'],
    `Xlor kuchli oksidlovchi, shuning uchun temir(III) xlorid hosil bo'ladi: $\\mathrm{2Fe + 3Cl_2 \\rightarrow 2FeCl_3}$. Temir miqdori $\\frac{11{,}2}{56} = 0{,}2$ mol, tuz ham $0{,}2$ mol. $M(\\mathrm{FeCl_3}) = 162{,}5$ g/mol, massa $0{,}2 \\cdot 162{,}5 = 32{,}5$ g. (25,4 g — $\\mathrm{FeCl_2}$ deb hisoblanganda chiqadigan xato javob.)`),
  mc(T.met, 3, `Tarkibida $\\mathrm{Ca(HCO_3)_2}$ va $\\mathrm{CaSO_4}$ bo'lgan suvning ham vaqtinchalik, ham doimiy qattiqligini bir usulda yo'qotish uchun nima qilish kerak?`,
    ["Natriy karbonat (soda) qo'shish", 'Qaynatish', "Ohak suti $\\mathrm{Ca(OH)_2}$ qo'shish", "Natriy xlorid qo'shish"],
    `Soda ikkala tuz bilan ham kalsiyni cho'ktiradi: $\\mathrm{CaSO_4 + Na_2CO_3 \\rightarrow CaCO_3 + Na_2SO_4}$ va $\\mathrm{Ca(HCO_3)_2 + Na_2CO_3 \\rightarrow CaCO_3 + 2NaHCO_3}$. Qaynatish va ohak suti faqat gidrokarbonatlarni (vaqtinchalik qattiqlikni) yo'qotadi, $\\mathrm{CaSO_4}$ esa eritmada qoladi. Shuning uchun soda qo'shish kerak.`),
];

// ───────────────────────────── Nometallar ─────────────────────────────

const nomet1: SeedQuestion[] = [
  mc(T.nomet, 1, `Havo tarkibida hajm jihatidan eng ko'p bo'lgan gaz qaysi?`,
    ['Azot', 'Kislorod', 'Argon', 'Karbonat angidrid'],
    `Quruq havoning taxminan 78% ini azot, 21% ini kislorod, 0,9% ini argon tashkil qiladi. Karbonat angidrid ulushi atigi 0,04% atrofida. Demak, havoda eng ko'p gaz — azot.`),
  mc(T.nomet, 1, `Xalkogenlar (O, S, Se, Te) atomlarining tashqi energetik qavatida nechta elektron bor?`,
    ['6 ta', '4 ta', '5 ta', '7 ta'],
    `Xalkogenlar VI A guruh elementlari bo'lib, tashqi qavatining elektron formulasi $ns^2np^4$, ya'ni 6 ta elektron. Shuning uchun ular birikmalarda ko'pincha −2 oksidlanish darajasini namoyon qiladi. 7 ta tashqi elektron galogenlarga (VII A), 5 ta esa azot guruhiga (V A) xos.`),
  mc(T.nomet, 1, `Odatdagi sharoitda suyuq holatda bo'ladigan nometall qaysi?`,
    ['Brom', 'Yod', 'Xlor', 'Ftor'],
    `Brom — xona haroratida suyuq bo'ladigan yagona nometall (qizil-qo'ng'ir suyuqlik). Ftor va xlor — gazlar, yod esa qattiq kristall modda. To'g'ri javob — brom.`),
  mc(T.nomet, 1, `Quyidagi elementlardan qaysi biri eng katta elektromanfiylikka ega?`,
    ['Ftor', 'Kislorod', 'Xlor', 'Azot'],
    `Elektromanfiylik davr bo'ylab chapdan o'ngga ortadi, guruhda esa yuqoridan pastga kamayadi. Ftor 2-davr VII A guruhda joylashgan va Poling shkalasi bo'yicha eng yuqori qiymatga (4,0) ega. Javob — ftor.`),
  mc(T.nomet, 1, `Kislorodning allotropik shakli bo'lgan ozonning formulasini ko'rsating.`,
    ['$\\mathrm{O_3}$', '$\\mathrm{O_2}$', '$\\mathrm{H_2O_2}$', '$\\mathrm{OF_2}$'],
    `Ozon molekulasi uchta kislorod atomidan iborat: $\\mathrm{O_3}$. $\\mathrm{O_2}$ — oddiy kislorod, $\\mathrm{H_2O_2}$ — vodorod peroksid, $\\mathrm{OF_2}$ — kislorod ftorid. Allotropik shakl — bitta elementdan hosil bo'lgan oddiy modda, shuning uchun javob $\\mathrm{O_3}$.`),
  mc(T.nomet, 1, `Kraxmal eritmasi bilan ko'k rang hosil qiladigan oddiy modda qaysi?`,
    ['Yod', 'Brom', 'Xlor', 'Oltingugurt'],
    `Yod kraxmal bilan ko'k (to'q ko'k) rangli birikma hosil qiladi; bu yod va kraxmalning sifat reaksiyasi. Brom, xlor va oltingugurt bunday rang bermaydi. Javob — yod.`),
  mc(T.nomet, 1, `Quyidagi moddalardan qaysi biri uglerodning allotropik shakli emas?`,
    ['Karborund', 'Olmos', 'Grafit', 'Fulleren'],
    `Olmos, grafit va fulleren faqat uglerod atomlaridan tuzilgan, ya'ni uglerodning allotropik shakllaridir. Karborund esa kremniy karbidi $\\mathrm{SiC}$ — ikki elementdan iborat murakkab modda. Demak, allotropik shakl bo'lmagan modda — karborund.`),
  mc(T.nomet, 1, `Ammiak $\\mathrm{NH_3}$ molekulasida azotning oksidlanish darajasi nechaga teng?`,
    ['−3', '+3', '+5', '0'],
    `Vodorodning oksidlanish darajasi +1, molekula esa neytral. Azot uchun: $x + 3 \\cdot (+1) = 0$, bundan $x = -3$. Bu azotning eng past oksidlanish darajasi.`),
  sh(T.nomet, 1, `Normal sharoitda 11,2 l kislorod $\\mathrm{O_2}$ ning massasini toping (g da). Javobni butun son ko'rinishida yozing.`,
    '16',
    `Normal sharoitda 1 mol gaz 22,4 l hajmni egallaydi. Kislorod miqdori: $n = \\frac{11{,}2}{22{,}4} = 0{,}5$ mol. Massasi: $m = 0{,}5 \\cdot 32 = 16$ g.`),
  sh(T.nomet, 1, `Sulfat kislota $\\mathrm{H_2SO_4}$ ning molyar massasini toping (g/mol da). Javobni butun son ko'rinishida yozing.`,
    '98',
    `Molyar massa atomlarning nisbiy massalari yig'indisiga teng: $2 \\cdot 1 + 32 + 4 \\cdot 16$. Bu $2 + 32 + 64 = 98$ g/mol.`),
];

const nomet2: SeedQuestion[] = [
  mc(T.nomet, 2, `Quyidagi moddalardan qaysi biri qizdirilganda kislorod ajralib chiqadi?`,
    ['Kaliy permanganat', 'Kalsiy karbonat', 'Ammoniy xlorid', 'Natriy gidrokarbonat'],
    `Laboratoriyada kislorod kaliy permanganatni qizdirib olinadi: $\\mathrm{2KMnO_4 \\rightarrow K_2MnO_4 + MnO_2 + O_2}$. Kalsiy karbonat va natriy gidrokarbonat qizdirilganda $\\mathrm{CO_2}$, ammoniy xlorid esa $\\mathrm{NH_3}$ va $\\mathrm{HCl}$ hosil qiladi. Javob — kaliy permanganat.`),
  mc(T.nomet, 2, `$\\mathrm{N_2 + 3H_2 \\rightleftarrows 2NH_3}$ sistemasida bosim oshirilsa, kimyoviy muvozanat qaysi tomonga siljiydi?`,
    ['Ammiak hosil bo\'lish tomoniga', 'Ammiak parchalanish tomoniga', 'Siljimaydi', 'Avval o\'ngga, so\'ng chapga'],
    `Le Shatelye prinsipiga ko'ra bosim oshirilganda muvozanat gaz molekulalari soni kamayadigan tomonga siljiydi. Chap tomonda $1 + 3 = 4$ mol, o'ng tomonda 2 mol gaz bor. Demak, muvozanat ammiak hosil bo'lish tomoniga siljiydi.`),
  mc(T.nomet, 2, `Quyidagi reaksiyalardan qaysi biri amalga oshadi?`,
    ['$\\mathrm{Cl_2 + 2KBr \\rightarrow 2KCl + Br_2}$', '$\\mathrm{I_2 + 2KCl \\rightarrow 2KI + Cl_2}$', '$\\mathrm{Br_2 + 2KCl \\rightarrow 2KBr + Cl_2}$', '$\\mathrm{I_2 + 2KBr \\rightarrow 2KI + Br_2}$'],
    `Galogenlarning oksidlovchilik faolligi $\\mathrm{F_2 > Cl_2 > Br_2 > I_2}$ qatorida kamayadi. Faolroq galogen kamroq faol galogenni uning tuzidan siqib chiqaradi, aksincha emas. Xlor bromdan faol, shuning uchun faqat $\\mathrm{Cl_2 + 2KBr}$ reaksiyasi boradi.`),
  mc(T.nomet, 2, `Mis konsentrlangan nitrat kislota bilan reaksiyaga kirishganda qaysi gaz ajraladi?`,
    ['$\\mathrm{NO_2}$', '$\\mathrm{NO}$', '$\\mathrm{H_2}$', '$\\mathrm{N_2O}$'],
    `Nitrat kislotada oksidlovchi azot(+5) hisoblanadi, shuning uchun metallar bilan reaksiyada vodorod ajralmaydi. Konsentrlangan kislota mis bilan azot(IV) oksid hosil qiladi: $\\mathrm{Cu + 4HNO_3 \\rightarrow Cu(NO_3)_2 + 2NO_2 + 2H_2O}$. $\\mathrm{NO}$ esa misning suyultirilgan nitrat kislota bilan reaksiyasida ajraladi.`),
  mc(T.nomet, 2, `Kremniy(IV) oksid quyidagi kislotalardan qaysi biri bilan reaksiyaga kirishadi?`,
    ['Ftorid kislota', 'Xlorid kislota', 'Sulfat kislota', 'Nitrat kislota'],
    `$\\mathrm{SiO_2}$ kislotali oksid bo'lib, kislotalar bilan reaksiyaga kirishmaydi; yagona istisno — ftorid kislota: $\\mathrm{SiO_2 + 4HF \\rightarrow SiF_4 + 2H_2O}$. Shu sababli HF shishani yemiradi va polietilen idishlarda saqlanadi. Javob — ftorid kislota.`),
  sh(T.nomet, 2, `5,6 l azot va 22,4 l vodoroddan (n.sh.) iborat aralashmadan ammiak sintez qilindi. Reaksiya to'liq borgan deb hisoblab, necha litr (n.sh.) ammiak hosil bo'lishini toping. Javobni o'nli kasr ko'rinishida yozing.`,
    '11.2',
    `$\\mathrm{N_2 + 3H_2 \\rightarrow 2NH_3}$. 5,6 l azot uchun $5{,}6 \\cdot 3 = 16{,}8$ l vodorod kerak, vodorod esa 22,4 l — mo'l, azot to'liq sarflanadi. Ammiak hajmi azotnikidan ikki marta ko'p: $5{,}6 \\cdot 2 = 11{,}2$ l.`),
  sh(T.nomet, 2, `Oltingugurt oksidining vodorodga nisbatan zichligi 32 ga teng. Uning molyar massasini toping (g/mol da). Javobni butun son ko'rinishida yozing.`,
    '64',
    `Molyar massa vodorodga nisbatan zichlikni vodorodning molyar massasiga ko'paytirib topiladi: $M = 32 \\cdot 2 = 64$ g/mol. Bu $\\mathrm{SO_2}$ ga mos keladi ($32 + 2 \\cdot 16 = 64$).`),
  mc(T.nomet, 2, `Natriy nitrat qizdirilganda qaysi moddalar hosil bo'ladi?`,
    ['$\\mathrm{NaNO_2}$ va $\\mathrm{O_2}$', '$\\mathrm{Na_2O}$, $\\mathrm{NO_2}$ va $\\mathrm{O_2}$', '$\\mathrm{Na}$, $\\mathrm{NO_2}$ va $\\mathrm{O_2}$', '$\\mathrm{NaNO_2}$ va $\\mathrm{NO_2}$'],
    `Faol metallar (Mg dan chapdagi) nitratlari qizdirilganda nitrit va kislorodga parchalanadi: $\\mathrm{2NaNO_3 \\rightarrow 2NaNO_2 + O_2}$. Metall oksidi, $\\mathrm{NO_2}$ va $\\mathrm{O_2}$ o'rtacha faol metallar (masalan, mis) nitratlaridan, metall, $\\mathrm{NO_2}$ va $\\mathrm{O_2}$ esa kumush nitratidan hosil bo'ladi.`),
  mc(T.nomet, 2, `Quyidagi moddalardan qaysi birida oltingugurt oksidlanish-qaytarilish reaksiyalarida faqat oksidlovchi bo'la oladi?`,
    ['$\\mathrm{H_2SO_4}$', '$\\mathrm{SO_2}$', '$\\mathrm{H_2S}$', '$\\mathrm{Na_2SO_3}$'],
    `Faqat oksidlovchi bo'lish uchun element eng yuqori oksidlanish darajasida bo'lishi kerak; oltingugurt uchun bu +6. $\\mathrm{H_2SO_4}$ da S(+6), $\\mathrm{SO_2}$ va $\\mathrm{Na_2SO_3}$ da S(+4) — ham oksidlovchi, ham qaytaruvchi, $\\mathrm{H_2S}$ da S(−2) — faqat qaytaruvchi. Javob — $\\mathrm{H_2SO_4}$.`),
  mc(T.nomet, 2, `Xlor qaynoq kaliy gidroksid eritmasidan o'tkazilganda kaliy xlorid bilan birga qaysi tuz hosil bo'ladi?`,
    ['$\\mathrm{KClO_3}$', '$\\mathrm{KClO}$', '$\\mathrm{KClO_4}$', '$\\mathrm{KClO_2}$'],
    `Qaynoq ishqorda xlor disproporsiyalanadi: $\\mathrm{3Cl_2 + 6KOH \\rightarrow 5KCl + KClO_3 + 3H_2O}$; hosil bo'lgan $\\mathrm{KClO_3}$ — bertole tuzi. Sovuq ishqorda esa $\\mathrm{KClO}$ (gipoxlorit) hosil bo'ladi. Javob — $\\mathrm{KClO_3}$.`),
];

const nomet3: SeedQuestion[] = [
  mc(T.nomet, 3, `Fosfor suyultirilgan nitrat kislota bilan oksidlanadi: $\\mathrm{P + HNO_3 + H_2O \\rightarrow H_3PO_4 + NO}$. Tenglashtirilgan tenglamada $\\mathrm{HNO_3}$ oldidagi koeffitsientni toping.`,
    ['5', '3', '8', '10'],
    `Elektron balans: $\\mathrm{P^0 - 5e^- \\rightarrow P^{+5}}$ (×3), $\\mathrm{N^{+5} + 3e^- \\rightarrow N^{+2}}$ (×5). Tenglama: $\\mathrm{3P + 5HNO_3 + 2H_2O \\rightarrow 3H_3PO_4 + 5NO}$; vodorod (9 = 9) va kislorod (17 = 17) bo'yicha tekshirish mos keladi. $\\mathrm{HNO_3}$ oldidagi koeffitsient — 5.`),
  sh(T.nomet, 3, `Ammiak platina katalizatori ishtirokida kislorodda oksidlanib azot(II) oksid va suv hosil qiladi. Ushbu reaksiya tenglamasidagi barcha koeffitsientlar yig'indisini toping. Javobni butun son ko'rinishida yozing.`,
    '19',
    `Elektron balans: $\\mathrm{N^{-3} - 5e^- \\rightarrow N^{+2}}$ (×4), $\\mathrm{O_2^0 + 4e^- \\rightarrow 2O^{-2}}$ (×5). Tenglama: $\\mathrm{4NH_3 + 5O_2 \\rightarrow 4NO + 6H_2O}$. Koeffitsientlar yig'indisi: $4 + 5 + 4 + 6 = 19$.`),
  sh(T.nomet, 3, `Pirit kuydirilganda $\\mathrm{4FeS_2 + 11O_2 \\rightarrow 2Fe_2O_3 + 8SO_2}$ reaksiyasi boradi. 24 g pirit to'liq kuydirilganda necha litr (n.sh.) oltingugurt(IV) oksid hosil bo'ladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '8.96',
    `$M(\\mathrm{FeS_2}) = 56 + 2 \\cdot 32 = 120$ g/mol, pirit miqdori $\\frac{24}{120} = 0{,}2$ mol. Tenglama bo'yicha har bir mol pirit 2 mol $\\mathrm{SO_2}$ beradi: $0{,}4$ mol. Hajmi: $0{,}4 \\cdot 22{,}4 = 8{,}96$ l.`),
  mc(T.nomet, 3, `Quyidagi tuzlardan qaysi biri qizdirilganda azot(I) oksid $\\mathrm{N_2O}$ hosil bo'ladi?`,
    ['$\\mathrm{NH_4NO_3}$', '$\\mathrm{NH_4NO_2}$', '$\\mathrm{NH_4Cl}$', '$\\mathrm{(NH_4)_2CO_3}$'],
    `Ammoniy nitrat ichki molekulyar oksidlanish-qaytarilish bilan parchalanadi: $\\mathrm{NH_4NO_3 \\rightarrow N_2O + 2H_2O}$. Ammoniy nitrit azot beradi ($\\mathrm{NH_4NO_2 \\rightarrow N_2 + 2H_2O}$), ammoniy xlorid va karbonat esa ammiak ajratadi. Javob — $\\mathrm{NH_4NO_3}$.`),
  mc(T.nomet, 3, `Galogenvodorod kislotalarining kuchi qaysi qatorda ortib boradi?`,
    ['HF, HCl, HBr, HI', 'HI, HBr, HCl, HF', 'HCl, HF, HBr, HI', 'HF, HBr, HCl, HI'],
    `Guruhda yuqoridan pastga galogen atomining radiusi ortadi va H–Hal bog'ining mustahkamligi kamayadi, shuning uchun proton osonroq ajraladi. Natijada kislota kuchi HF < HCl < HBr < HI qatorida ortadi; HF — kuchsiz kislota. To'g'ri qator: HF, HCl, HBr, HI.`),
  mc(T.nomet, 3, `4,48 l vodorod sulfid va 4,48 l oltingugurt(IV) oksid (n.sh.) aralashtirildi: $\\mathrm{2H_2S + SO_2 \\rightarrow 3S + 2H_2O}$. Necha gramm oltingugurt hosil bo'ladi?`,
    ['9,6 g', '19,2 g', '6,4 g', '12,8 g'],
    `Har bir gaz $\\frac{4{,}48}{22{,}4} = 0{,}2$ mol. 0,2 mol $\\mathrm{H_2S}$ uchun atigi 0,1 mol $\\mathrm{SO_2}$ kerak, demak $\\mathrm{H_2S}$ kam miqdorda va hisob u bo'yicha olib boriladi. Oltingugurt: $0{,}2 \\cdot \\frac{3}{2} = 0{,}3$ mol, massasi $0{,}3 \\cdot 32 = 9{,}6$ g.`),
  sh(T.nomet, 3, `Ammoniy nitrat $\\mathrm{NH_4NO_3}$ tarkibidagi azotning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`,
    '35',
    `$M(\\mathrm{NH_4NO_3}) = 14 + 4 + 14 + 48 = 80$ g/mol. Tuz tarkibida ikkita azot atomi bor: $2 \\cdot 14 = 28$. Massa ulushi: $\\frac{28}{80} \\cdot 100\\% = 35\\%$.`),
  mc(T.nomet, 3, `Quyidagi nometallardan qaysi biri ishqor eritmasi bilan reaksiyaga kirishib vodorod ajratadi?`,
    ['Kremniy', 'Uglerod', 'Oltingugurt', 'Azot'],
    `Kremniy ishqor eritmasida eriydi: $\\mathrm{Si + 2NaOH + H_2O \\rightarrow Na_2SiO_3 + 2H_2}$. Oltingugurt qaynoq ishqor bilan sulfid va sulfit hosil qiladi, lekin vodorod ajralmaydi; uglerod va azot ishqor bilan reaksiyaga kirishmaydi. Javob — kremniy.`),
  mc(T.nomet, 3, `$\\mathrm{2SO_2 + O_2 \\rightleftarrows 2SO_3 + Q}$ (ekzotermik) sistemada muvozanatni $\\mathrm{SO_3}$ hosil bo'lish tomoniga siljitish uchun nima qilish kerak?`,
    ['Bosimni oshirish va haroratni pasaytirish', 'Bosimni pasaytirish va haroratni oshirish', 'Bosimni ham, haroratni ham oshirish', 'Bosimni ham, haroratni ham pasaytirish'],
    `To'g'ri reaksiyada gaz miqdori 3 moldan 2 molga kamayadi, shuning uchun bosim oshirilsa muvozanat o'ngga siljiydi. Reaksiya issiqlik chiqarishi sababli harorat pasaytirilsa ham muvozanat o'ngga siljiydi. Demak, bosimni oshirish va haroratni pasaytirish kerak.`),
  mc(T.nomet, 3, `Ozonlangan kislorodning ($\\mathrm{O_2}$ va $\\mathrm{O_3}$ aralashmasi) vodorodga nisbatan zichligi 18 ga teng. Aralashmadagi ozonning hajmiy ulushini toping.`,
    ['25%', '75%', '50%', '20%'],
    `Aralashmaning o'rtacha molyar massasi: $18 \\cdot 2 = 36$ g/mol. Ozon ulushini $x$ deb olsak: $48x + 32(1 - x) = 36$, bundan $16x = 4$, $x = 0{,}25$. Demak, ozonning hajmiy ulushi 25%.`),
];

// ───────────────────────── Organik kimyo: uglevodorodlar ─────────────────────────

const uv1: SeedQuestion[] = [
  mc(T.uv, 1, `Alkinlarning umumiy formulasini ko'rsating.`,
    ['$\\mathrm{C_nH_{2n-2}}$', '$\\mathrm{C_nH_{2n+2}}$', '$\\mathrm{C_nH_{2n}}$', '$\\mathrm{C_nH_{2n-6}}$'],
    `Alkinlar molekulasida bitta uchlamchi bog' bo'ladi, shuning uchun ularning umumiy formulasi $\\mathrm{C_nH_{2n-2}}$ (masalan, $\\mathrm{C_2H_2}$, $\\mathrm{C_3H_4}$). Shu formula alkadiyenlarga ham to'g'ri keladi, ya'ni ular o'zaro sinflararo izomerlardir. $\\mathrm{C_nH_{2n+2}}$ — alkanlar, $\\mathrm{C_nH_{2n}}$ — alkenlar va sikloalkanlar, $\\mathrm{C_nH_{2n-6}}$ — arenlar formulasi.`),
  mc(T.uv, 1, `Tabiiy gazning asosiy tarkibiy qismi qaysi uglevodorod?`,
    ['Metan', 'Etan', 'Propan', 'Butan'],
    `Tabiiy gazning 90–98% ini metan $\\mathrm{CH_4}$ tashkil etadi. Etan, propan va butan unda oz miqdorda uchraydi; propan-butan aralashmasi esa ballonlardagi suyultirilgan gaz sifatida ishlatiladi. Javob — metan.`),
  mc(T.uv, 1, `Etilen (eten) ning molekulyar formulasini ko'rsating.`,
    ['$\\mathrm{C_2H_4}$', '$\\mathrm{C_2H_6}$', '$\\mathrm{C_2H_2}$', '$\\mathrm{C_3H_6}$'],
    `Etilen — eng oddiy alken, uning formulasi $\\mathrm{C_nH_{2n}}$ da $n = 2$ qo'yib topiladi: $\\mathrm{C_2H_4}$ ($\\mathrm{CH_2=CH_2}$). $\\mathrm{C_2H_6}$ — etan, $\\mathrm{C_2H_2}$ — atsetilen, $\\mathrm{C_3H_6}$ — propen.`),
  mc(T.uv, 1, `Atsetilen molekulasida uglerod atomlari o'rtasida qanday bog' mavjud?`,
    ["Uchlamchi bog' (bitta σ va ikkita π)", "Qo'sh bog' (bitta σ va bitta π)", "Oddiy bog' (bitta σ)", "Ikkita σ va bitta π bog'"],
    `Atsetilen $\\mathrm{HC \\equiv CH}$ alkinlar sinfiga kiradi va uglerod atomlari orasida uchlamchi bog' bor. Uchlamchi bog' bitta σ- va ikkita π-bog'dan iborat. Qo'sh bog' alkenlarga, oddiy bog' alkanlarga xos.`),
  mc(T.uv, 1, `Benzolning molekulyar formulasini ko'rsating.`,
    ['$\\mathrm{C_6H_6}$', '$\\mathrm{C_6H_{12}}$', '$\\mathrm{C_6H_{14}}$', '$\\mathrm{C_6H_{10}}$'],
    `Benzol — eng oddiy aromatik uglevodorod, arenlarning umumiy formulasi $\\mathrm{C_nH_{2n-6}}$ da $n = 6$: $\\mathrm{C_6H_6}$. $\\mathrm{C_6H_{12}}$ — siklogeksan yoki geksen, $\\mathrm{C_6H_{14}}$ — geksan. Javob — $\\mathrm{C_6H_6}$.`),
  mc(T.uv, 1, `Quyidagi moddalardan qaysi biri kaliy permanganatning suvli eritmasini rangsizlantiradi?`,
    ['Etilen', 'Metan', 'Propan', 'Siklogeksan'],
    `To'yinmagan uglevodorodlar kaliy permanganat ta'sirida oson oksidlanadi va binafsha rangli eritma rangsizlanadi; etilen bunda etilenglikolga aylanadi (Vagner reaksiyasi). Metan, propan va siklogeksan to'yingan bo'lib, odatdagi sharoitda $\\mathrm{KMnO_4}$ eritmasini rangsizlantirmaydi. Javob — etilen.`),
  mc(T.uv, 1, `Quyidagi moddalardan qaysi biri propanning gomologi hisoblanadi?`,
    ['Butan', 'Propen', 'Siklopropan', 'Propin'],
    `Gomologlar bir sinfga mansub bo'lib, tarkibi bir yoki bir necha $\\mathrm{CH_2}$ guruhiga farq qiladi. Butan $\\mathrm{C_4H_{10}}$ ham propan $\\mathrm{C_3H_8}$ kabi alkan va undan bitta $\\mathrm{CH_2}$ ga farq qiladi. Propen, siklopropan va propin boshqa sinflarga kiradi.`),
  sh(T.uv, 1, `Molekulasida 5 ta uglerod atomi bo'lgan alkan tarkibida nechta vodorod atomi bor? Javobni butun son ko'rinishida yozing.`,
    '12',
    `Alkanlarning umumiy formulasi $\\mathrm{C_nH_{2n+2}}$. $n = 5$ bo'lganda vodorod atomlari soni $2 \\cdot 5 + 2 = 12$. Bu modda — pentan $\\mathrm{C_5H_{12}}$.`),
  sh(T.uv, 1, `Etan $\\mathrm{C_2H_6}$ molekulasida jami nechta kovalent bog' bor? Javobni butun son ko'rinishida yozing.`,
    '7',
    `Etan tuzilishi $\\mathrm{CH_3-CH_3}$: uglerod atomlari orasida bitta C–C bog'. Har bir uglerod uchta vodorod bilan bog'langan, ya'ni 6 ta C–H bog'. Jami: $1 + 6 = 7$ ta bog'.`),
  mc(T.uv, 1, `Butan $\\mathrm{C_4H_{10}}$ ning nechta struktura izomeri mavjud?`,
    ['2', '3', '1', '4'],
    `$\\mathrm{C_4H_{10}}$ tarkibli alkanning ikkita izomeri bor: normal butan $\\mathrm{CH_3-CH_2-CH_2-CH_3}$ va 2-metilpropan (izobutan) $\\mathrm{CH_3-CH(CH_3)-CH_3}$. Uglerod zanjiri boshqacha joylashtirilsa, shu ikki tuzilishdan biri takrorlanadi. Javob — 2 ta.`),
];

const uv2: SeedQuestion[] = [
  mc(T.uv, 2, `$\\mathrm{CH_3-CH(CH_3)-CH_2-CH_3}$ moddaning xalqaro (IUPAC) nomini ko'rsating.`,
    ['2-metilbutan', '3-metilbutan', '2-metilpropan', 'Pentan'],
    `Eng uzun zanjir to'rtta uglerod atomidan iborat (butan). Raqamlash o'rinbosarga yaqin uchdan boshlanadi, shuning uchun metil guruhi 2-uglerodda turadi: 2-metilbutan. «3-metilbutan» noto'g'ri raqamlashdan kelib chiqadi; modda pentanning izomeri, lekin o'zi pentan emas.`),
  mc(T.uv, 2, `Propen vodorod bromid bilan reaksiyaga kirishganda asosan qaysi modda hosil bo'ladi?`,
    ['2-brompropan', '1-brompropan', '1,2-dibrompropan', '2-brompropen'],
    `Markovnikov qoidasiga ko'ra vodorod atomi qo'sh bog'dagi ko'proq vodorodli uglerodga, brom esa kamroq vodorodli uglerodga birikadi: $\\mathrm{CH_2=CH-CH_3 + HBr \\rightarrow CH_3-CHBr-CH_3}$. Asosiy mahsulot — 2-brompropan. 1,2-dibrompropan $\\mathrm{Br_2}$ birikkanda hosil bo'ladi.`),
  mc(T.uv, 2, `Atsetilen simob(II) tuzlari ishtirokida suv bilan reaksiyaga kirishganda (Kucherov reaksiyasi) qaysi modda hosil bo'ladi?`,
    ['Sirka aldegid (etanal)', 'Etanol', 'Sirka kislota', 'Etilenglikol'],
    `Kucherov reaksiyasida atsetilenga suv birikadi va hosil bo'lgan beqaror vinil spirti darhol aldegidga qayta guruhlanadi: $\\mathrm{HC \\equiv CH + H_2O \\xrightarrow{Hg^{2+}} CH_3CHO}$. Mahsulot — sirka aldegid (etanal). Etanol esa etilenning gidratlanishidan olinadi.`),
  mc(T.uv, 2, `Xlormetanga metall natriy ta'sir ettirilganda (Vyurs reaksiyasi) qaysi uglevodorod hosil bo'ladi?`,
    ['Etan', 'Metan', 'Propan', 'Eten'],
    `Vyurs reaksiyasida ikki alkil radikali birlashadi: $\\mathrm{2CH_3Cl + 2Na \\rightarrow C_2H_6 + 2NaCl}$. Ikkita metil guruhining birikishidan etan hosil bo'ladi. Shu usulda uglerod zanjirini uzaytirish mumkin.`),
  mc(T.uv, 2, `Benzolning nitrolovchi aralashma ($\\mathrm{HNO_3}$ va konsentrlangan $\\mathrm{H_2SO_4}$) bilan reaksiyasi qaysi reaksiya turiga kiradi?`,
    ["O'rin olish (elektrofil almashinish)", 'Birikish', 'Polimerlanish', 'Ajralish (eliminirlanish)'],
    `Nitrolashda benzol halqasidagi bitta vodorod atomi nitroguruhga almashinadi: $\\mathrm{C_6H_6 + HNO_3 \\rightarrow C_6H_5NO_2 + H_2O}$. Aromatik halqa barqaror bo'lgani uchun benzol uchun o'rin olish reaksiyalari xos. Bu elektrofil almashinish reaksiyasidir.`),
  sh(T.uv, 2, `4,48 l (n.sh.) propan to'liq yondirilganda necha litr (n.sh.) karbonat angidrid hosil bo'ladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '13.44',
    `$\\mathrm{C_3H_8 + 5O_2 \\rightarrow 3CO_2 + 4H_2O}$. Propan miqdori $\\frac{4{,}48}{22{,}4} = 0{,}2$ mol, $\\mathrm{CO_2}$ esa uch marta ko'p — $0{,}6$ mol. Hajmi: $0{,}6 \\cdot 22{,}4 = 13{,}44$ l.`),
  sh(T.uv, 2, `Alkanning molyar massasi 72 g/mol ga teng. Uning molekulasida nechta uglerod atomi bor? Javobni butun son ko'rinishida yozing.`,
    '5',
    `Alkan $\\mathrm{C_nH_{2n+2}}$ ning molyar massasi $12n + 2n + 2 = 14n + 2$. Tenglama: $14n + 2 = 72$, bundan $n = 5$. Modda — pentan $\\mathrm{C_5H_{12}}$.`),
  mc(T.uv, 2, `Quyidagi alkenlardan qaysi biri sis-trans (geometrik) izomeriyaga ega?`,
    ['But-2-en', 'But-1-en', 'Propen', '2-metilpropen'],
    `Geometrik izomeriya uchun qo'sh bog'dagi har bir uglerod atomida ikki xil o'rinbosar bo'lishi kerak. But-2-en $\\mathrm{CH_3-CH=CH-CH_3}$ da har bir uglerodda H va $\\mathrm{CH_3}$ bor, shuning uchun sis- va trans-shakllar mavjud. But-1-en, propen va 2-metilpropenda qo'sh bog'dagi bir uglerodda ikkita bir xil o'rinbosar bor.`),
  mc(T.uv, 2, `Benzol molekulasidagi uglerod atomlarining gibridlanish turini ko'rsating.`,
    ['sp²', 'sp', 'sp³', 'sp³d'],
    `Benzolda har bir uglerod atomi uchta σ-bog' hosil qiladi (ikkita qo'shni C va bitta H bilan), shuning uchun bitta s va ikkita p orbital gibridlanadi — sp². Gibridlanmagan p-orbitallar halqa tekisligiga perpendikulyar bo'lib, yagona π-elektron bulutini hosil qiladi; molekula yassi, bog' burchaklari 120°. sp alkinlarga, sp³ alkanlarga xos.`),
  mc(T.uv, 2, `Buta-1,3-diyen (divinil) polimerlanganda qaysi material olinadi?`,
    ['Butadiyen kauchuk', 'Polietilen', 'Polistirol', 'Polivinilxlorid'],
    `Buta-1,3-diyen $\\mathrm{CH_2=CH-CH=CH_2}$ polimerlanib sintetik butadiyen kauchuk $\\mathrm{(-CH_2-CH=CH-CH_2-)_n}$ hosil qiladi. Polietilen etilendan, polistirol stiroldan, polivinilxlorid esa vinilxloriddan olinadi. Javob — butadiyen kauchuk.`),
];

const uv3: SeedQuestion[] = [
  sh(T.uv, 3, `Uglevodorod tarkibida uglerodning massa ulushi 85,71% ga teng, uning vodorodga nisbatan zichligi 21 ga teng. Uglevodorod molekulasidagi vodorod atomlari sonini toping. Javobni butun son ko'rinishida yozing.`,
    '6',
    `Molyar massa: $M = 21 \\cdot 2 = 42$ g/mol. Uglerod massasi $42 \\cdot 0{,}8571 = 36$ g, ya'ni 3 ta C atomi; vodorod massasi $42 - 36 = 6$ g, ya'ni 6 ta H atomi. Formula $\\mathrm{C_3H_6}$ (propen yoki siklopropan), vodorod atomlari soni — 6.`),
  sh(T.uv, 3, `0,1 mol alkan to'liq yondirilganda 8,96 l (n.sh.) karbonat angidrid hosil bo'ldi. Alkanning molyar massasini toping (g/mol da). Javobni butun son ko'rinishida yozing.`,
    '58',
    `$\\mathrm{CO_2}$ miqdori $\\frac{8{,}96}{22{,}4} = 0{,}4$ mol, demak 1 mol alkanda $\\frac{0{,}4}{0{,}1} = 4$ ta uglerod atomi bor. Alkan — $\\mathrm{C_4H_{10}}$ (butan). $M = 4 \\cdot 12 + 10 = 58$ g/mol.`),
  mc(T.uv, 3, `$\\mathrm{C_6H_{14}}$ tarkibli alkanning nechta struktura izomeri mavjud?`,
    ['5', '4', '6', '3'],
    `Geksan izomerlari: geksan, 2-metilpentan, 3-metilpentan, 2,2-dimetilbutan va 2,3-dimetilbutan. Boshqa variantlar (masalan, «2-etilbutan») qayta nomlanganda shulardan biriga aylanadi. Jami 5 ta izomer.`),
  mc(T.uv, 3, `$\\mathrm{CH_3-C(CH_3)_2-CH(C_2H_5)-CH_3}$ moddaning IUPAC nomini ko'rsating.`,
    ['2,2,3-trimetilpentan', '3-etil-2,2-dimetilbutan', '2,2-dimetil-3-etilbutan', '3,4,4-trimetilpentan'],
    `Eng uzun zanjir etil guruhi orqali o'tadi va beshta uglerod atomidan iborat (pentan). Uni o'rinbosarlarga yaqin uchdan raqamlasak, metil guruhlari 2, 2 va 3-uglerodlarda turadi: 2,2,3-trimetilpentan. «Butan» asosli nomlar zanjirni noto'g'ri tanlashdan, «3,4,4» esa noto'g'ri raqamlashdan kelib chiqadi.`),
  mc(T.uv, 3, `Toluol kaliy permanganatning kislotali eritmasi bilan qizdirilganda qaysi organik modda hosil bo'ladi?`,
    ['Benzoy kislota', 'Benzil spirt', 'Fenol', 'Benzaldegid'],
    `Kuchli oksidlovchi ta'sirida benzol halqasiga bog'langan metil guruhi karboksil guruhgacha oksidlanadi: $\\mathrm{C_6H_5CH_3 \\rightarrow C_6H_5COOH}$. Benzol halqasi esa oksidlanmaydi. Mahsulot — benzoy kislota.`),
  mc(T.uv, 3, `Metan va etilendan iborat 11,2 l (n.sh.) aralashma mo'l bromli suv orqali o'tkazilganda idish massasi 5,6 g ga ortdi. Aralashmadagi metanning hajmiy ulushini toping.`,
    ['60%', '40%', '50%', '70%'],
    `Bromli suvni faqat etilen yutadi, shuning uchun massa ortishi etilen massasiga teng: $\\frac{5{,}6}{28} = 0{,}2$ mol. Aralashma jami $\\frac{11{,}2}{22{,}4} = 0{,}5$ mol, metan $0{,}5 - 0{,}2 = 0{,}3$ mol. Metanning hajmiy ulushi: $\\frac{0{,}3}{0{,}5} = 60\\%$ (40% — etilenning ulushi).`),
  mc(T.uv, 3, `Toluol temir(III) bromid katalizatori ishtirokida brom bilan reaksiyaga kirishganda asosan qaysi mahsulotlar hosil bo'ladi?`,
    ['orto- va para-bromtoluol', 'Faqat meta-bromtoluol', 'Benzil bromid', 'meta- va para-bromtoluol'],
    `Metil guruhi birinchi tur o'rinbosar bo'lib, elektrofil almashinishni orto- va para-holatlarga yo'naltiradi. $\\mathrm{FeBr_3}$ ishtirokida brom halqaga birikadi, shuning uchun orto- va para-bromtoluol aralashmasi hosil bo'ladi. Benzil bromid esa yorug'lik ta'sirida yon zanjir bromlanganda olinadi.`),
  mc(T.uv, 3, `Tarkibida 20% qo'shimcha bo'lgan 80 g texnik kalsiy karbiddan necha litr (n.sh.) atsetilen olish mumkin?`,
    ['22,4 l', '28 l', '17,92 l', '11,2 l'],
    `Toza kalsiy karbid massasi: $80 \\cdot 0{,}8 = 64$ g; $M(\\mathrm{CaC_2}) = 64$ g/mol, demak 1 mol. $\\mathrm{CaC_2 + 2H_2O \\rightarrow Ca(OH)_2 + C_2H_2}$ bo'yicha atsetilen ham 1 mol. Hajmi: $1 \\cdot 22{,}4 = 22{,}4$ l (28 l qo'shimcha hisobga olinmaganda chiqadi).`),
  sh(T.uv, 3, `5,6 l (n.sh.) propinni to'liq gidrogenlab propanga aylantirish uchun necha litr (n.sh.) vodorod kerak? Javobni o'nli kasr ko'rinishida yozing.`,
    '11.2',
    `Propin uchlamchi bog'ga ega, uni propangacha to'yintirish uchun 2 mol vodorod kerak: $\\mathrm{C_3H_4 + 2H_2 \\rightarrow C_3H_8}$. Gazlar uchun hajmlar nisbati mollar nisbatiga teng. Vodorod hajmi: $5{,}6 \\cdot 2 = 11{,}2$ l.`),
  mc(T.uv, 3, `But-1-in va but-2-inni qaysi reaktiv yordamida bir-biridan farqlash mumkin?`,
    ['Kumush(I) oksidning ammiakli eritmasi', 'Bromli suv', 'Kaliy permanganat eritmasi', 'Vodorod (Ni katalizatori)'],
    `Uchlamchi bog' zanjir chetida bo'lgan alkinlar (≡C–H) ammiakli kumush eritmasi bilan cho'kma — kumush atsetilenid hosil qiladi; but-1-in shunday reaksiyaga kirishadi, but-2-in esa yo'q. Bromli suv, kaliy permanganat va vodorod ikkala alkin bilan ham bir xil reaksiyaga kirishadi. Shuning uchun farqlovchi reaktiv — kumush(I) oksidning ammiakli eritmasi.`),
];

// ───────────────────────── Kislorodli organik birikmalar ─────────────────────────

const kis1: SeedQuestion[] = [
  mc(T.kis, 1, `Etil spirti (etanol) ning formulasini ko'rsating.`,
    ['$\\mathrm{C_2H_5OH}$', '$\\mathrm{CH_3OH}$', '$\\mathrm{CH_3CHO}$', '$\\mathrm{CH_3COOH}$'],
    `Etanol — ikki uglerodli to'yingan bir atomli spirt: $\\mathrm{C_2H_5OH}$. $\\mathrm{CH_3OH}$ — metanol, $\\mathrm{CH_3CHO}$ — etanal (sirka aldegid), $\\mathrm{CH_3COOH}$ — sirka kislota. Javob — $\\mathrm{C_2H_5OH}$.`),
  mc(T.kis, 1, `Karbon kislotalarning funksional guruhini ko'rsating.`,
    ['$\\mathrm{-COOH}$ (karboksil)', '$\\mathrm{-OH}$ (gidroksil)', '$\\mathrm{-CHO}$ (aldegid)', '$\\mathrm{>C=O}$ (keton guruhi)'],
    `Karbon kislotalar molekulasida karboksil guruh $\\mathrm{-COOH}$ bo'ladi, u kislotali xossalarni belgilaydi. Gidroksil guruh spirtlar va fenollarga, $\\mathrm{-CHO}$ aldegidlarga, ikki uglerod orasidagi karbonil guruh esa ketonlarga xos. Javob — karboksil guruh.`),
  mc(T.kis, 1, `Formaldegid ($\\mathrm{HCHO}$) ning IUPAC bo'yicha nomini ko'rsating.`,
    ['Metanal', 'Metanol', 'Etanal', 'Metan kislota'],
    `Aldegidlar nomi mos alkan nomiga «-al» qo'shimchasini qo'shib hosil qilinadi. Formaldegid bitta uglerod atomiga ega, shuning uchun uning nomi metanal. Metanol — spirt, etanal — sirka aldegid, metan kislota — chumoli kislota.`),
  mc(T.kis, 1, `Glitserin qaysi sinf birikmalariga kiradi?`,
    ['Uch atomli spirtlar', 'Ikki atomli spirtlar', 'Murakkab efirlar', 'Aldegidlar'],
    `Glitserin (propan-1,2,3-triol) $\\mathrm{CH_2OH-CHOH-CH_2OH}$ molekulasida uchta gidroksil guruh bor. Shuning uchun u uch atomli (ko'p atomli) spirtdir. Ikki atomli spirtga etilenglikol misol bo'ladi.`),
  mc(T.kis, 1, `Quyidagi moddalardan qaysi biri «kumush ko'zgu» reaksiyasini beradi?`,
    ['Etanal', 'Etanol', 'Aseton', 'Dietil efir'],
    `«Kumush ko'zgu» reaksiyasi — aldegid guruhining sifat reaksiyasi: aldegid ammiakli kumush oksid eritmasi bilan oksidlanib, idish devorida kumush ajraladi. Etanal $\\mathrm{CH_3CHO}$ aldegid guruhiga ega. Etanol, aseton (keton) va dietil efir bu reaksiyani bermaydi.`),
  mc(T.kis, 1, `Glyukozaning molekulyar formulasini ko'rsating.`,
    ['$\\mathrm{C_6H_{12}O_6}$', '$\\mathrm{C_{12}H_{22}O_{11}}$', '$\\mathrm{(C_6H_{10}O_5)_n}$', '$\\mathrm{C_5H_{10}O_5}$'],
    `Glyukoza — monosaxarid (geksoza), formulasi $\\mathrm{C_6H_{12}O_6}$. $\\mathrm{C_{12}H_{22}O_{11}}$ — saxaroza va maltoza kabi disaxaridlar, $\\mathrm{(C_6H_{10}O_5)_n}$ — kraxmal va sellyuloza, $\\mathrm{C_5H_{10}O_5}$ — riboza. Javob — $\\mathrm{C_6H_{12}O_6}$.`),
  mc(T.kis, 1, `Karbon kislota va spirt o'rtasida murakkab efir hosil bo'lish reaksiyasi qanday ataladi?`,
    ['Eterifikatsiya', 'Gidroliz', 'Sovunlanish', 'Gidrogenlash'],
    `Kislota va spirtdan murakkab efir va suv hosil bo'lishi eterifikatsiya deyiladi: $\\mathrm{CH_3COOH + C_2H_5OH \\rightleftarrows CH_3COOC_2H_5 + H_2O}$. Gidroliz — teskari jarayon, sovunlanish esa murakkab efirlarning ishqoriy gidrolizi. Javob — eterifikatsiya.`),
  mc(T.kis, 1, `Fenol temir(III) xlorid eritmasi bilan qanday rang hosil qiladi?`,
    ['Binafsha', "Ko'k", "To'q yashil", 'Sariq'],
    `Fenol $\\mathrm{FeCl_3}$ eritmasi bilan binafsha rangli kompleks birikma hosil qiladi; bu fenolning sifat reaksiyasi. Ko'k rang yod va kraxmalga xos. Javob — binafsha rang.`),
  sh(T.kis, 1, `Sirka kislota $\\mathrm{CH_3COOH}$ ning molyar massasini toping (g/mol da). Javobni butun son ko'rinishida yozing.`,
    '60',
    `Sirka kislota tarkibi $\\mathrm{C_2H_4O_2}$: 2 ta uglerod, 4 ta vodorod va 2 ta kislorod atomi. Molyar massa: $2 \\cdot 12 + 4 \\cdot 1 + 2 \\cdot 16 = 24 + 4 + 32 = 60$ g/mol.`),
  sh(T.kis, 1, `1 mol etanol to'liq yonganda necha mol karbonat angidrid hosil bo'ladi? Javobni butun son ko'rinishida yozing.`,
    '2',
    `Yonish tenglamasi: $\\mathrm{C_2H_5OH + 3O_2 \\rightarrow 2CO_2 + 3H_2O}$. Etanol molekulasida ikkita uglerod atomi bor, ularning har biri bitta $\\mathrm{CO_2}$ molekulasiga o'tadi. Demak, 2 mol $\\mathrm{CO_2}$ hosil bo'ladi.`),
];

const kis2: SeedQuestion[] = [
  mc(T.kis, 2, `$\\mathrm{CH_3-CH(OH)-CH_3}$ moddaning IUPAC nomini ko'rsating.`,
    ['Propan-2-ol', 'Propan-1-ol', 'Propanal', 'Propanon'],
    `Asosiy zanjirda uchta uglerod atomi bor (propan), gidroksil guruh esa ikkinchi uglerodda joylashgan. Spirtlar «-ol» qo'shimchasi bilan nomlanadi: propan-2-ol (izopropil spirt). Propanal — aldegid, propanon — keton.`),
  mc(T.kis, 2, `Etanol bug'i qizdirilgan mis(II) oksid ustidan o'tkazilganda qaysi organik modda hosil bo'ladi?`,
    ['Etanal', 'Sirka kislota', 'Etilen', 'Dietil efir'],
    `Birlamchi spirtlar mis(II) oksid ta'sirida aldegidgacha oksidlanadi: $\\mathrm{C_2H_5OH + CuO \\rightarrow CH_3CHO + Cu + H_2O}$. Bunda qora CuO qizil misga aylanadi. Mahsulot — etanal (sirka aldegid).`),
  mc(T.kis, 2, `Quyidagi moddalardan qaysi biri eng kuchli kislotalik xossasiga ega?`,
    ['$\\mathrm{CH_2ClCOOH}$', '$\\mathrm{CH_3COOH}$', '$\\mathrm{C_6H_5OH}$', '$\\mathrm{C_2H_5OH}$'],
    `Karbon kislotalar fenol va spirtlardan kuchliroq kislota. Xlor atomi elektronlarni o'ziga tortib, O–H bog'ini kuchsizlantiradi, shuning uchun xlorsirka kislota sirka kislotadan kuchli. Kislotalik qatori: $\\mathrm{C_2H_5OH < C_6H_5OH < CH_3COOH < CH_2ClCOOH}$.`),
  mc(T.kis, 2, `$\\mathrm{CH_3COOC_2H_5}$ murakkab efirning nomini ko'rsating.`,
    ['Etil asetat', 'Metil asetat', 'Etil formiat', 'Metil propionat'],
    `Murakkab efir nomi spirt qoldig'i va kislota qoldig'i nomlaridan tuziladi. $\\mathrm{CH_3COO-}$ — sirka kislota qoldig'i (asetat), $\\mathrm{-C_2H_5}$ — etil radikali. Demak, modda — etil asetat (sirka kislotaning etil efiri); metil propionat uning izomeri.`),
  mc(T.kis, 2, `Yog'lar ishqor (NaOH) eritmasi bilan gidrolizlanganda qaysi moddalar hosil bo'ladi?`,
    ['Glitserin va yuqori karbon kislotalarning natriyli tuzlari', 'Glitserin va yuqori karbon kislotalar', 'Etanol va yuqori karbon kislotalarning tuzlari', 'Glyukoza va yog\' kislotalar'],
    `Yog'lar — glitserin va yuqori karbon kislotalarning murakkab efirlari. Ishqoriy gidrolizda (sovunlanishda) glitserin va kislotalarning natriyli tuzlari — sovun hosil bo'ladi. Erkin kislotalar faqat kislotali muhitdagi gidrolizda olinadi.`),
  sh(T.kis, 2, `To'yingan bir atomli spirtning molyar massasi 74 g/mol ga teng. Uning molekulasida nechta uglerod atomi bor? Javobni butun son ko'rinishida yozing.`,
    '4',
    `To'yingan bir atomli spirtlarning umumiy formulasi $\\mathrm{C_nH_{2n+1}OH}$, molyar massasi $14n + 18$. Tenglama: $14n + 18 = 74$, bundan $14n = 56$, $n = 4$. Spirt — butanol $\\mathrm{C_4H_9OH}$.`),
  sh(T.kis, 2, `36 g glyukoza spirtli bijg'iganda necha gramm etanol hosil bo'ladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '18.4',
    `Spirtli bijg'ish: $\\mathrm{C_6H_{12}O_6 \\rightarrow 2C_2H_5OH + 2CO_2}$. Glyukoza miqdori $\\frac{36}{180} = 0{,}2$ mol, etanol ikki marta ko'p — $0{,}4$ mol. Massasi: $0{,}4 \\cdot 46 = 18{,}4$ g.`),
  mc(T.kis, 2, `Quyidagi spirtlardan qaysi biri dietil efir $\\mathrm{C_2H_5-O-C_2H_5}$ bilan izomer?`,
    ['Butan-1-ol', 'Propan-1-ol', 'Etanol', 'Pentan-1-ol'],
    `Dietil efirning molekulyar formulasi $\\mathrm{C_4H_{10}O}$. Butan-1-ol $\\mathrm{C_4H_9OH}$ ham aynan shu tarkibga ega, lekin tuzilishi boshqa — bu sinflararo izomeriya. Propan-1-ol ($\\mathrm{C_3H_8O}$), etanol va pentan-1-ol boshqa tarkibli.`),
  mc(T.kis, 2, `Saxaroza gidrolizlanganda qaysi moddalar hosil bo'ladi?`,
    ['Glyukoza va fruktoza', 'Faqat glyukoza', 'Glyukoza va galaktoza', 'Fruktoza va riboza'],
    `Saxaroza — disaxarid, uning molekulasi glyukoza va fruktoza qoldiqlaridan tuzilgan: $\\mathrm{C_{12}H_{22}O_{11} + H_2O \\rightarrow C_6H_{12}O_6 + C_6H_{12}O_6}$. Faqat glyukoza maltoza gidrolizidan, glyukoza va galaktoza esa laktoza gidrolizidan hosil bo'ladi.`),
  mc(T.kis, 2, `Quyidagi moddalardan qaysi biri metall natriy bilan reaksiyaga kirishib vodorod ajratadi?`,
    ['Etanol', 'Dietil efir', 'Etil asetat', 'Benzol'],
    `Natriy bilan gidroksil guruhli moddalar reaksiyaga kirishadi: $\\mathrm{2C_2H_5OH + 2Na \\rightarrow 2C_2H_5ONa + H_2}$. Dietil efir, etil asetat va benzol molekulasida O–H bog'i yo'q, shuning uchun natriy bilan vodorod ajratmaydi. Javob — etanol.`),
];

const kis3: SeedQuestion[] = [
  sh(T.kis, 3, `To'yingan bir asosli karbon kislota va metanoldan hosil bo'lgan murakkab efirning molyar massasi 88 g/mol ga teng. Efir hosil qilgan kislota molekulasida nechta uglerod atomi bor? Javobni butun son ko'rinishida yozing.`,
    '3',
    `To'yingan murakkab efirlar formulasi $\\mathrm{C_nH_{2n}O_2}$, molyar massasi $14n + 32$. $14n + 32 = 88$ dan $n = 4$, ya'ni efir $\\mathrm{C_4H_8O_2}$. Metil efiri bo'lgani uchun bitta uglerod metanolga tegishli, kislotada $4 - 1 = 3$ ta uglerod bor (propion kislota, efir — metil propionat).`),
  sh(T.kis, 3, `Etanal mo'l miqdordagi kumush(I) oksidning ammiakli eritmasi bilan reaksiyaga kirishganda 21,6 g kumush ajraldi. Reaksiyaga kirishgan etanal massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.`,
    '4.4',
    `$\\mathrm{CH_3CHO + Ag_2O \\rightarrow CH_3COOH + 2Ag}$ (ammiakli eritmada). Kumush miqdori $\\frac{21{,}6}{108} = 0{,}2$ mol, etanal ikki marta kam — $0{,}1$ mol. $M(\\mathrm{CH_3CHO}) = 44$ g/mol, massa $0{,}1 \\cdot 44 = 4{,}4$ g.`),
  mc(T.kis, 3, `0,1 mol metanal mo'l miqdordagi kumush(I) oksidning ammiakli eritmasi bilan to'liq oksidlanganda necha gramm kumush ajraladi?`,
    ['43,2 g', '21,6 g', '10,8 g', '32,4 g'],
    `Metanalning xususiyati shundaki, u ikki bosqichda ($\\mathrm{HCOOH}$ orqali) karbonat kislotagacha oksidlanadi va 1 mol aldegidga 4 mol kumush to'g'ri keladi: $\\mathrm{HCHO + 2Ag_2O \\rightarrow CO_2 + H_2O + 4Ag}$. Kumush $0{,}4$ mol, massasi $0{,}4 \\cdot 108 = 43{,}2$ g. (21,6 g boshqa aldegidlar kabi 2 mol kumush deb hisoblanganda chiqadi.)`),
  mc(T.kis, 3, `9,4 g fenolga mo'l miqdorda bromli suv qo'shildi. Hosil bo'lgan oq cho'kma massasini toping.`,
    ['33,1 g', '17,3 g', '25,2 g', '48 g'],
    `$\\mathrm{C_6H_5OH + 3Br_2 \\rightarrow C_6H_2Br_3OH + 3HBr}$ — cho'kma 2,4,6-tribromfenol. Fenol miqdori $\\frac{9{,}4}{94} = 0{,}1$ mol. $M(\\mathrm{C_6H_2Br_3OH}) = 72 + 3 + 240 + 16 = 331$ g/mol, massa $0{,}1 \\cdot 331 = 33{,}1$ g.`),
  mc(T.kis, 3, `Quyidagi o'zgarishlar zanjirida Y moddani aniqlang: $\\mathrm{C_2H_5OH \\xrightarrow{H_2SO_4,\\ 170^\\circ C} X \\xrightarrow{Br_2} Y}$.`,
    ['1,2-dibrometan', '1,1-dibrometan', 'Brometan', 'Dietil efir'],
    `Konsentrlangan sulfat kislota bilan 170 °C da etanol degidratlanib etilen hosil qiladi: X — $\\mathrm{CH_2=CH_2}$. Etilenga brom qo'sh bog' bo'yicha birikadi: $\\mathrm{CH_2=CH_2 + Br_2 \\rightarrow CH_2Br-CH_2Br}$. Y — 1,2-dibrometan (dietil efir 140 °C dagi molekulalararo degidratlanishda olinadi).`),
  mc(T.kis, 3, `Etanol va fenol aralashmasiga mo'l natriy ta'sir ettirilganda 2,24 l (n.sh.) vodorod ajraldi. Aralashmaning xuddi shunday namunasi 4 g natriy gidroksid bilan to'liq reaksiyaga kirishadi. Aralashmadagi etanol massasini toping.`,
    ['4,6 g', '9,4 g', '9,2 g', '2,3 g'],
    `NaOH bilan faqat fenol reaksiyaga kirishadi: $\\mathrm{C_6H_5OH + NaOH \\rightarrow C_6H_5ONa + H_2O}$, fenol $\\frac{4}{40} = 0{,}1$ mol. Natriy bilan ikkalasi ham reaksiyaga kirishadi va har 2 mol modda 1 mol $\\mathrm{H_2}$ beradi: moddalar jami $2 \\cdot 0{,}1 = 0{,}2$ mol. Etanol $0{,}2 - 0{,}1 = 0{,}1$ mol, massasi $0{,}1 \\cdot 46 = 4{,}6$ g.`),
  sh(T.kis, 3, `8,8 g etil asetat natriy gidroksid eritmasi bilan to'liq gidrolizlandi. Hosil bo'lgan natriy asetat massasini toping (g da). Javobni o'nli kasr ko'rinishida yozing.`,
    '8.2',
    `$\\mathrm{CH_3COOC_2H_5 + NaOH \\rightarrow CH_3COONa + C_2H_5OH}$. $M(\\mathrm{CH_3COOC_2H_5}) = 88$ g/mol, efir miqdori $\\frac{8{,}8}{88} = 0{,}1$ mol. $M(\\mathrm{CH_3COONa}) = 82$ g/mol, massa $0{,}1 \\cdot 82 = 8{,}2$ g.`),
  mc(T.kis, 3, `$\\mathrm{C_4H_8O_2}$ tarkibli murakkab efirlarning nechta struktura izomeri mavjud?`,
    ['4', '3', '2', '6'],
    `Efirlar: propil formiat $\\mathrm{HCOOCH_2CH_2CH_3}$, izopropil formiat $\\mathrm{HCOOCH(CH_3)_2}$, etil asetat $\\mathrm{CH_3COOC_2H_5}$ va metil propionat $\\mathrm{C_2H_5COOCH_3}$. Boshqa joylashuvlar shulardan birini takrorlaydi. Jami 4 ta murakkab efir (butan va 2-metilpropan kislotalari efir emas, ular sanalmaydi).`),
  mc(T.kis, 3, `Quyidagi spirtlardan qaysi biri oksidlanganda keton hosil qiladi?`,
    ['Butan-2-ol', 'Butan-1-ol', '2-metilpropan-2-ol', '2-metilpropan-1-ol'],
    `Birlamchi spirtlar aldegidga, ikkilamchi spirtlar ketonga oksidlanadi, uchlamchi spirtlar esa odatdagi sharoitda oksidlanmaydi. Butan-2-ol ikkilamchi spirt: $\\mathrm{CH_3-CH(OH)-CH_2-CH_3 \\rightarrow CH_3-CO-CH_2-CH_3}$ (butanon). Butan-1-ol va 2-metilpropan-1-ol birlamchi, 2-metilpropan-2-ol uchlamchi spirt.`),
  mc(T.kis, 3, `Kraxmal va sellyuloza haqidagi qaysi fikr to'g'ri?`,
    ["Ikkalasi ham to'liq gidrolizlanganda glyukoza hosil qiladi", "Ikkalasi ham «kumush ko'zgu» reaksiyasini beradi", "Kraxmal β-glyukoza qoldiqlaridan tuzilgan", "Sellyuloza yod bilan ko'k rang beradi"],
    `Kraxmal ham, sellyuloza ham $\\mathrm{(C_6H_{10}O_5)_n}$ tarkibli polisaxarid bo'lib, to'liq gidrolizda glyukozaga aylanadi. Kraxmal α-glyukoza, sellyuloza esa β-glyukoza qoldiqlaridan tuzilgan. Yod bilan ko'k rangni faqat kraxmal beradi, «kumush ko'zgu» reaksiyasini esa ikkalasi ham bermaydi.`),
];

// ───────────────────────────── Masalalar ─────────────────────────────

const mas1: SeedQuestion[] = [
  sh(T.mas, 1, `Massasi 200 g bo'lgan eritmada 30 g tuz erigan. Eritmadagi tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`,
    '15',
    `Massa ulushi erigan modda massasini eritma massasiga bo'lib topiladi: $\\omega = \\frac{30}{200} = 0{,}15$. Foizda: $0{,}15 \\cdot 100\\% = 15\\%$.`),
  mc(T.mas, 1, `Normal sharoitda 2 mol karbonat angidrid qancha hajmni egallaydi?`,
    ['44,8 l', '22,4 l', '88 l', '11,2 l'],
    `Normal sharoitda istalgan gazning 1 moli 22,4 l hajmni egallaydi. $V = n \\cdot V_m = 2 \\cdot 22{,}4 = 44{,}8$ l. (88 — 2 mol $\\mathrm{CO_2}$ ning grammdagi massasi, hajmi emas.)`),
  sh(T.mas, 1, `4,9 g sulfat kislota $\\mathrm{H_2SO_4}$ necha molni tashkil qiladi? Javobni o'nli kasr ko'rinishida yozing.`,
    '0.05',
    `$M(\\mathrm{H_2SO_4}) = 2 + 32 + 64 = 98$ g/mol. Modda miqdori: $n = \\frac{m}{M} = \\frac{4{,}9}{98} = 0{,}05$ mol.`),
  mc(T.mas, 1, `Oltingugurt(VI) oksid $\\mathrm{SO_3}$ tarkibidagi kislorodning massa ulushini toping.`,
    ['60%', '40%', '75%', '50%'],
    `$M(\\mathrm{SO_3}) = 32 + 3 \\cdot 16 = 80$ g/mol, undagi kislorod massasi $48$. Massa ulushi: $\\frac{48}{80} \\cdot 100\\% = 60\\%$. 40% — oltingugurtning ulushi.`),
  mc(T.mas, 1, `$3{,}01 \\cdot 10^{23}$ ta kislorod molekulasi necha mol moddani tashkil qiladi?`,
    ['0,5 mol', '1 mol', '2 mol', '0,25 mol'],
    `Modda miqdori zarrachalar sonini Avogadro soniga bo'lib topiladi: $n = \\frac{N}{N_A}$. $n = \\frac{3{,}01 \\cdot 10^{23}}{6{,}02 \\cdot 10^{23}} = 0{,}5$ mol.`),
  sh(T.mas, 1, `0,25 mol natriy gidroksidning massasini toping (g da). Javobni butun son ko'rinishida yozing.`,
    '10',
    `$M(\\mathrm{NaOH}) = 23 + 16 + 1 = 40$ g/mol. Massa: $m = n \\cdot M = 0{,}25 \\cdot 40 = 10$ g.`),
  mc(T.mas, 1, `8 g mis(II) oksid vodorod bilan to'liq qaytarilganda necha gramm mis hosil bo'ladi?`,
    ['6,4 g', '8 g', '3,2 g', '12,8 g'],
    `$\\mathrm{CuO + H_2 \\rightarrow Cu + H_2O}$. $M(\\mathrm{CuO}) = 64 + 16 = 80$ g/mol, oksid miqdori $\\frac{8}{80} = 0{,}1$ mol, mis ham $0{,}1$ mol. Mis massasi: $0{,}1 \\cdot 64 = 6{,}4$ g.`),
  sh(T.mas, 1, `Zichligi 1,2 g/ml bo'lgan eritmaning 50 ml hajmi massasini toping (g da). Javobni butun son ko'rinishida yozing.`,
    '60',
    `Eritma massasi hajmni zichlikka ko'paytirib topiladi: $m = V \\cdot \\rho$. $m = 50 \\cdot 1{,}2 = 60$ g.`),
  mc(T.mas, 1, `Gazning havoga nisbatan zichligi 2 ga teng. Uning molyar massasini toping.`,
    ['58 g/mol', '29 g/mol', '4 g/mol', '32 g/mol'],
    `Havoning o'rtacha molyar massasi 29 g/mol. Gazning molyar massasi: $M = D_{havo} \\cdot 29 = 2 \\cdot 29 = 58$ g/mol (masalan, butan $\\mathrm{C_4H_{10}}$). 4 g/mol vodorodga nisbatan zichlik deb noto'g'ri hisoblanganda chiqadi.`),
  mc(T.mas, 1, `50 g kalsiy karbonat to'liq parchalanganda necha litr (n.sh.) karbonat angidrid ajraladi?`,
    ['11,2 l', '22,4 l', '5,6 l', '44,8 l'],
    `$\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$. $M(\\mathrm{CaCO_3}) = 100$ g/mol, tuz miqdori $\\frac{50}{100} = 0{,}5$ mol, $\\mathrm{CO_2}$ ham $0{,}5$ mol. Hajmi: $0{,}5 \\cdot 22{,}4 = 11{,}2$ l.`),
];

const mas2: SeedQuestion[] = [
  sh(T.mas, 2, `Massa ulushi 15% bo'lgan 200 g tuz eritmasiga 100 g suv qo'shildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`,
    '10',
    `Eritmadagi tuz massasi: $200 \\cdot 0{,}15 = 30$ g; suv qo'shilganda u o'zgarmaydi. Yangi eritma massasi $200 + 100 = 300$ g. Massa ulushi: $\\frac{30}{300} \\cdot 100\\% = 10\\%$.`),
  sh(T.mas, 2, `10 g kalsiy karbonat qizdirilganda 1,792 l (n.sh.) karbonat angidrid olindi. Reaksiya unumini toping (% da). Javobni butun son ko'rinishida yozing.`,
    '80',
    `$\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$: nazariy jihatdan $0{,}1$ mol, ya'ni $2{,}24$ l $\\mathrm{CO_2}$ ajralishi kerak edi. Unum amaliy hajmning nazariy hajmga nisbati: $\\eta = \\frac{1{,}792}{2{,}24} = 0{,}8$. Demak, unum 80%.`),
  mc(T.mas, 2, `4 g vodorod va 16 g kislorod aralashmasi portlatildi. Necha gramm suv hosil bo'ladi?`,
    ['18 g', '20 g', '36 g', '9 g'],
    `$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$. Vodorod $\\frac{4}{2} = 2$ mol, kislorod $\\frac{16}{32} = 0{,}5$ mol; 2 mol vodorodga 1 mol kislorod kerak, demak kislorod kam va hisob u bo'yicha olib boriladi. Suv $2 \\cdot 0{,}5 = 1$ mol, ya'ni 18 g; 1 g vodorod ortib qoladi.`),
  sh(T.mas, 2, `500 ml eritmada 20 g natriy gidroksid erigan. Eritmaning molyar konsentratsiyasini toping (mol/l da). Javobni butun son ko'rinishida yozing.`,
    '1',
    `Natriy gidroksid miqdori: $n = \\frac{20}{40} = 0{,}5$ mol. Molyar konsentratsiya: $C = \\frac{n}{V} = \\frac{0{,}5}{0{,}5} = 1$ mol/l.`),
  mc(T.mas, 2, `Oltingugurt oksidi tarkibida oltingugurt va kislorodning massa ulushlari teng (50% dan). Oksid formulasini aniqlang.`,
    ['$\\mathrm{SO_2}$', '$\\mathrm{SO_3}$', '$\\mathrm{SO}$', '$\\mathrm{S_2O_3}$'],
    `Atomlar soni nisbati: $\\mathrm{S : O} = \\frac{50}{32} : \\frac{50}{16} = 1{,}5625 : 3{,}125 = 1 : 2$. Demak, formula $\\mathrm{SO_2}$. Tekshirish: $M = 64$, oltingugurt ulushi $\\frac{32}{64} = 50\\%$.`),
  mc(T.mas, 2, `10% li 100 g va 30% li 300 g natriy xlorid eritmalari aralashtirildi. Hosil bo'lgan eritmadagi tuzning massa ulushini toping.`,
    ['25%', '20%', '40%', '22,5%'],
    `Tuz massalari: $100 \\cdot 0{,}1 = 10$ g va $300 \\cdot 0{,}3 = 90$ g, jami 100 g. Eritma massasi $100 + 300 = 400$ g. Massa ulushi: $\\frac{100}{400} = 25\\%$ (20% — foizlarning oddiy o'rtachasi, bu noto'g'ri).`),
  sh(T.mas, 2, `Massa ulushi 20% bo'lgan 49 g sulfat kislota eritmasini to'liq neytrallash uchun necha gramm natriy gidroksid kerak? Javobni butun son ko'rinishida yozing.`,
    '8',
    `Kislota massasi: $49 \\cdot 0{,}2 = 9{,}8$ g, miqdori $\\frac{9{,}8}{98} = 0{,}1$ mol. $\\mathrm{H_2SO_4 + 2NaOH \\rightarrow Na_2SO_4 + 2H_2O}$ bo'yicha NaOH $0{,}2$ mol kerak. Massasi: $0{,}2 \\cdot 40 = 8$ g.`),
  mc(T.mas, 2, `Modda tarkibida 40% uglerod, 6,67% vodorod va 53,33% kislorod bor. Moddaning eng oddiy formulasini aniqlang.`,
    ['$\\mathrm{CH_2O}$', '$\\mathrm{CHO}$', '$\\mathrm{C_2H_4O}$', '$\\mathrm{CH_3O}$'],
    `100 g modda olsak, atomlar soni nisbati: $\\mathrm{C : H : O} = \\frac{40}{12} : \\frac{6{,}67}{1} : \\frac{53{,}33}{16} = 3{,}33 : 6{,}67 : 3{,}33 = 1 : 2 : 1$. Eng oddiy formula — $\\mathrm{CH_2O}$ (masalan, formaldegid, sirka kislota, glyukoza shu nisbatga ega).`),
  sh(T.mas, 2, `Uglerod(II) oksid va uglerod(IV) oksiddan iborat 11,2 l (n.sh.) aralashmaning massasi 18 g. Aralashmadagi $\\mathrm{CO_2}$ hajmini toping (l da). Javobni o'nli kasr ko'rinishida yozing.`,
    '5.6',
    `Aralashma $\\frac{11{,}2}{22{,}4} = 0{,}5$ mol. $\\mathrm{CO_2}$ ni $y$ mol desak: $28(0{,}5 - y) + 44y = 18$, bundan $14 + 16y = 18$, $y = 0{,}25$ mol. Hajmi: $0{,}25 \\cdot 22{,}4 = 5{,}6$ l.`),
  mc(T.mas, 2, `Mis kuporosi $\\mathrm{CuSO_4 \\cdot 5H_2O}$ tarkibidagi suvsiz mis(II) sulfatning massa ulushini toping.`,
    ['64%', '36%', '50%', '72%'],
    `$M(\\mathrm{CuSO_4}) = 64 + 32 + 64 = 160$ g/mol, kristallogidrat molyar massasi $160 + 5 \\cdot 18 = 250$ g/mol. Massa ulushi: $\\frac{160}{250} = 0{,}64 = 64\\%$. 36% — kristallizatsion suvning ulushi.`),
];

const mas3: SeedQuestion[] = [
  sh(T.mas, 3, `50 g mis kuporosi $\\mathrm{CuSO_4 \\cdot 5H_2O}$ 150 g suvda eritildi. Hosil bo'lgan eritmadagi mis(II) sulfatning massa ulushini toping (% da). Javobni butun son ko'rinishida yozing.`,
    '16',
    `Kristallogidratdagi $\\mathrm{CuSO_4}$ ulushi $\\frac{160}{250} = 0{,}64$, demak tuz massasi $50 \\cdot 0{,}64 = 32$ g. Eritma massasi $50 + 150 = 200$ g (kristallizatsion suv ham eritmaga o'tadi). Massa ulushi: $\\frac{32}{200} = 16\\%$.`),
  sh(T.mas, 3, `6,5 g rux 14,6% li 100 g xlorid kislota eritmasiga tushirildi. Reaksiya tugagandan keyin eritmadagi rux xloridning massa ulushini toping (% da). Javobni bir xonali o'nli kasrgacha yaxlitlang.`,
    '12.8',
    `Rux $\\frac{6{,}5}{65} = 0{,}1$ mol, HCl $\\frac{14{,}6}{36{,}5} = 0{,}4$ mol; $\\mathrm{Zn + 2HCl \\rightarrow ZnCl_2 + H_2}$ bo'yicha ruxga 0,2 mol kislota yetarli, rux to'liq eriydi. $\\mathrm{ZnCl_2}$: $0{,}1 \\cdot 136 = 13{,}6$ g; vodorod $0{,}1 \\cdot 2 = 0{,}2$ g eritmadan chiqib ketadi. Eritma massasi $6{,}5 + 100 - 0{,}2 = 106{,}3$ g, massa ulushi $\\frac{13{,}6}{106{,}3} \\approx 12{,}8\\%$.`),
  mc(T.mas, 3, `Magniy va alyuminiydan iborat 7,8 g aralashma mo'l xlorid kislotada eritilganda 8,96 l (n.sh.) vodorod ajraldi. Aralashmadagi alyuminiy massasini toping.`,
    ['5,4 g', '2,4 g', '2,7 g', '4,8 g'],
    `$\\mathrm{Mg + 2HCl \\rightarrow MgCl_2 + H_2}$, $\\mathrm{2Al + 6HCl \\rightarrow 2AlCl_3 + 3H_2}$. $x$ — Mg, $y$ — Al (mol): $24x + 27y = 7{,}8$ va $x + 1{,}5y = 0{,}4$. Ikkinchisidan $x = 0{,}4 - 1{,}5y$, birinchisiga qo'ysak $9{,}6 - 9y = 7{,}8$, $y = 0{,}2$, $x = 0{,}1$. Alyuminiy massasi: $0{,}2 \\cdot 27 = 5{,}4$ g (2,4 g — magniy massasi).`),
  sh(T.mas, 3, `4,6 g organik modda to'liq yonganda 8,8 g $\\mathrm{CO_2}$ va 5,4 g $\\mathrm{H_2O}$ hosil bo'ldi. Modda bug'ining vodorodga nisbatan zichligi 23 ga teng. Modda molekulasidagi barcha atomlar sonini toping. Javobni butun son ko'rinishida yozing.`,
    '9',
    `Uglerod: $\\frac{8{,}8}{44} = 0{,}2$ mol (2,4 g), vodorod: $2 \\cdot \\frac{5{,}4}{18} = 0{,}6$ mol (0,6 g); kislorod $4{,}6 - 2{,}4 - 0{,}6 = 1{,}6$ g, ya'ni $0{,}1$ mol. Nisbat C : H : O = 2 : 6 : 1, eng oddiy formula $\\mathrm{C_2H_6O}$, $M = 46$ va bu $23 \\cdot 2 = 46$ ga mos. Molekulada $2 + 6 + 1 = 9$ ta atom bor.`),
  mc(T.mas, 3, `Tarkibida 10% qo'shimcha bo'lgan 200 g ohaktosh to'liq kuydirilganda necha gramm kalsiy oksid olinadi?`,
    ['100,8 g', '112 g', '90 g', '79,2 g'],
    `Toza $\\mathrm{CaCO_3}$: $200 \\cdot 0{,}9 = 180$ g, ya'ni $1{,}8$ mol. $\\mathrm{CaCO_3 \\rightarrow CaO + CO_2}$ bo'yicha CaO ham $1{,}8$ mol: $1{,}8 \\cdot 56 = 100{,}8$ g. 112 g qo'shimcha hisobga olinmaganda, 79,2 g esa $\\mathrm{CO_2}$ massasi hisoblanganda chiqadi.`),
  sh(T.mas, 3, `2 M (2 mol/l) sulfat kislota eritmasining zichligi 1,12 g/ml. Eritmadagi kislotaning massa ulushini toping (% da). Javobni o'nli kasr ko'rinishida yozing.`,
    '17.5',
    `1 l eritmani olamiz: uning massasi $1000 \\cdot 1{,}12 = 1120$ g. Unda 2 mol, ya'ni $2 \\cdot 98 = 196$ g $\\mathrm{H_2SO_4}$ bor. Massa ulushi: $\\frac{196}{1120} \\cdot 100\\% = 17{,}5\\%$.`),
  mc(T.mas, 3, `10 l vodorod va 4 l kisloroddan iborat aralashma portlatildi. Reaksiyadan keyin qaysi gaz qancha hajmda ortib qoladi (hajmlar bir xil sharoitda, suv suyuq holatda)?`,
    ['2 l vodorod', '2 l kislorod', '6 l vodorod', '1 l kislorod'],
    `$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$: gazlar 2 : 1 hajmiy nisbatda reaksiyaga kirishadi. 4 l kislorod $4 \\cdot 2 = 8$ l vodorod bilan to'liq reaksiyaga kirishadi. Ortib qolgan vodorod: $10 - 8 = 2$ l.`),
  sh(T.mas, 3, `Tarkibida 0,2 mol natriy gidroksid bo'lgan eritmadan 0,15 mol karbonat angidrid o'tkazildi. Hosil bo'lgan natriy gidrokarbonat miqdorini toping (mol da). Javobni o'nli kasr ko'rinishida yozing.`,
    '0.1',
    `Avval o'rta tuz hosil bo'ladi: $\\mathrm{2NaOH + CO_2 \\rightarrow Na_2CO_3 + H_2O}$ — 0,2 mol NaOH 0,1 mol $\\mathrm{CO_2}$ ni yutib, 0,1 mol $\\mathrm{Na_2CO_3}$ beradi. Ortiqcha 0,05 mol $\\mathrm{CO_2}$ karbonatni gidrokarbonatga aylantiradi: $\\mathrm{Na_2CO_3 + CO_2 + H_2O \\rightarrow 2NaHCO_3}$, bunda $2 \\cdot 0{,}05 = 0{,}1$ mol $\\mathrm{NaHCO_3}$ hosil bo'ladi. Eritmada 0,05 mol $\\mathrm{Na_2CO_3}$ ham qoladi.`),
  mc(T.mas, 3, `Massa ulushi 10% bo'lgan 300 g eritma tayyorlash uchun 25% li eritmadan necha gramm olib, suv bilan suyultirish kerak?`,
    ['120 g', '180 g', '75 g', '150 g'],
    `Tayyor eritmadagi erigan modda: $300 \\cdot 0{,}1 = 30$ g. Bu modda 25% li eritmadan olinadi: $m = \\frac{30}{0{,}25} = 120$ g. Qolgan $300 - 120 = 180$ g — qo'shiladigan suv massasi.`),
  mc(T.mas, 3, `Ikki valentli metall oksidi tarkibida metallning massa ulushi 60% ga teng. Metallni aniqlang.`,
    ['Magniy', 'Kalsiy', 'Mis', 'Rux'],
    `Oksid formulasi MO, unda kislorodning ulushi $100\\% - 60\\% = 40\\%$. $\\frac{16}{M + 16} = 0{,}4$ dan $M + 16 = 40$, $M = 24$ — magniy. Tekshirish: $\\mathrm{MgO}$ da $\\frac{24}{40} = 60\\%$; CaO da 71,4%, CuO da 80%, ZnO da 80,2%.`),
];

// ───────────────────────────── Testlar ─────────────────────────────

const tests: SeedTest[] = [
  practice(T.met, 1, 92101, met1),
  practice(T.met, 2, 92102, met2),
  practice(T.met, 3, 92103, met3),
  practice(T.nomet, 1, 92201, nomet1),
  practice(T.nomet, 2, 92202, nomet2),
  practice(T.nomet, 3, 92203, nomet3),
  practice(T.uv, 1, 92301, uv1),
  practice(T.uv, 2, 92302, uv2),
  practice(T.uv, 3, 92303, uv3),
  practice(T.kis, 1, 92401, kis1),
  practice(T.kis, 2, 92402, kis2),
  practice(T.kis, 3, 92403, kis3),
  practice(T.mas, 1, 92501, mas1),
  practice(T.mas, 2, 92502, mas2),
  practice(T.mas, 3, 92503, mas3),
];

export default tests;
