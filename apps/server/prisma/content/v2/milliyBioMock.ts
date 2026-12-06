/**
 * Milliy sertifikat — Biologiya: 2 ta to'liq mock (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Tuzilish (blueprints.ts, biologiya): 1-blok (100 daq.) — 1–32 yopiq test, 33–35 moslashtirish (mantiqiy fikrlash),
 * 36–40 qisqa javob; 2-blok (80 daq.) — 41–43 yozma masalalar: genetika (30 ball), moddalar almashinuvi (35 ball),
 * hujayra bo'linishi (10 ball), M/A mezonlari bilan.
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

// ───────────────────────────── Biologiya: umumiy ─────────────────────────────

void mcFixed;
void ab;

const T = {
  huj: 'Hujayra',
  bot: 'Botanika',
  zoo: 'Zoologiya',
  odam: 'Odam anatomiyasi va fiziologiyasi',
  gen: 'Genetika',
  evo: 'Evolyutsiya',
  eko: 'Ekologiya',
};

/** Yozma topshiriq (41–43): o'quvchi to'liq yechim yozadi; izohda namunaviy yechim va M/A baholash mezoni. */
const written = (topic: string, points: number, prompt: string, explanation: string): SeedQuestion => ({
  type: 'writing',
  topic,
  difficulty: 3,
  prompt,
  options: { task: '2' },
  points,
  explanation,
});

const NUK = '(A — adenin, T — timin, G — guanin, C — sitozin, U — urasil)';

/** Mock: 1-blok (1–40, 100 daqiqa) va 2-blok (41–43 yozma, 80 daqiqa). */
const mock = (title: string, seed: number, block1: SeedQuestion[], block2: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'biologiya',
  kind: 'mock',
  title,
  minutes: 180,
  format: 'sequential',
  meta: { stageTitles: { '1': '1-blok: 1–40-topshiriqlar', '2': '2-blok: yozma topshiriqlar (41–43)' } },
  sections: [
    { title: '1-blok: test va qisqa javobli topshiriqlar (1–40)', stage: 1, minutes: 100, questions: balance(block1, seed) },
    { title: '2-blok: yozma topshiriqlar (41–43)', stage: 2, minutes: 80, questions: block2 },
  ],
});

// ───────────────────────────── Mock #1 ─────────────────────────────

const mock1Block1: SeedQuestion[] = [
  // 1–10: oson
  mc(T.huj, 1, "Hujayrada ATF molekulalarining asosiy qismi qaysi organoidda sintezlanadi?",
    ['Mitoxondriyada', 'Ribosomada', 'Golji apparatida', 'Lizosomada'],
    "Mitoxondriya hujayraning «energiya stansiyasi»: kislorodli bosqichda organik moddalar oksidlanib, ATF ning asosiy qismi shu yerda hosil bo'ladi. Ribosoma oqsil sintezlaydi, Golji apparati moddalarni to'plab qadoqlaydi, lizosoma esa moddalarni parchalaydi."),
  mc(T.huj, 1, "Quyidagi organoidlardan qaysi biri o'simlik hujayrasida bo'lib, hayvon hujayrasida bo'lmaydi?",
    ['Xloroplast', 'Mitoxondriya', 'Ribosoma', 'Endoplazmatik to\'r'],
    "Xloroplast — plastidalarning bir turi, u faqat o'simlik hujayralarida (va ayrim bir hujayralilarda) bo'ladi va fotosintezni amalga oshiradi. Mitoxondriya, ribosoma va endoplazmatik to'r ham o'simlik, ham hayvon hujayralarida uchraydi."),
  mc(T.bot, 1, "Ildizning qaysi zonasida ildiz tukchalari joylashgan?",
    ["So'rish zonasida", "Bo'linish zonasida", "O'sish zonasida", "O'tkazuvchi zonada"],
    "Ildiz tukchalari so'rish zonasida joylashgan bo'lib, ular tuproqdan suv va unda erigan mineral moddalarni so'radi. Bo'linish zonasida hujayralar bo'linadi, o'sish zonasida cho'ziladi, o'tkazuvchi zona esa moddalarni poyaga o'tkazadi."),
  mc(T.bot, 1, "Lishayniklar qaysi organizmlarning simbiozidan iborat?",
    ["Zamburug' va suvo'ti", "Zamburug' va yo'sin", "Bakteriya va yo'sin", "Suvo'ti va qirqquloq"],
    "Lishaynik tanasi (tallomi) zamburug' iplari va bir hujayrali suvo'tlari (yoki sianobakteriyalar) dan tashkil topgan. Zamburug' suv va mineral tuzlarni yetkazadi, suvo'ti esa fotosintez orqali organik modda hosil qiladi — bu o'zaro foydali simbioz."),
  mc(T.zoo, 1, "O'rgimchaksimonlar sinfi vakillari uchun xos belgini toping.",
    ["Tanasi bosh-ko'krak va qorindan iborat, 4 juft yurish oyog'i bor", "Tanasi bosh, ko'krak va qorindan iborat, 3 juft oyog'i bor", "2 juft mo'ylovi va 5 juft yurish oyog'i bor", "Tanasi bosh, ko'krak va qoringa bo'lingan, 2 juft qanoti bor"],
    "O'rgimchaksimonlarning tanasi bosh-ko'krak va qorin bo'limlaridan iborat, 4 juft yurish oyog'i bo'ladi, mo'ylovlari yo'q. 3 juft oyoq va qanotlar hasharotlarga, 2 juft mo'ylov va 5 juft yurish oyog'i esa qisqichbaqasimonlarga xos."),
  mc(T.zoo, 1, "Bezgak (malyariya) qo'zg'atuvchisini odamga qaysi hayvon yuqtiradi?",
    ['Anofeles (bezgak) chivinining urg\'ochisi', 'Kuleks chivini', 'Uy pashshasi', 'Iksod kanasi'],
    "Bezgak plazmodiysi odamga anofeles chivini urg'ochisining chaqishi orqali o'tadi: plazmodiy uning so'lak bezlarida bo'ladi. Kuleks chivini, uy pashshasi va iksod kanasi bezgak plazmodiysini tashimaydi."),
  mc(T.odam, 1, "Qonda kislorodni o'pkadan to'qimalarga tashuvchi hujayralar qaysilar?",
    ['Eritrotsitlar', 'Leykotsitlar', 'Trombotsitlar', 'Limfotsitlar'],
    "Eritrotsitlar tarkibidagi gemoglobin o'pkada kislorodni biriktirib, uni to'qimalarga tashiydi. Leykotsitlar (shu jumladan limfotsitlar) organizmni himoya qiladi, trombotsitlar esa qon ivishida ishtirok etadi."),
  mc(T.odam, 1, "Insulin gormoni qaysi bezda ishlab chiqariladi?",
    ["Me'da osti bezida", 'Qalqonsimon bezda', 'Buyrak usti bezida', 'Gipofizda'],
    "Insulin me'da osti bezining Langergans orolchalaridagi hujayralarda hosil bo'ladi va qondagi glyukoza miqdorini kamaytiradi. Qalqonsimon bez tiroksin, buyrak usti bezi adrenalin, gipofiz esa o'sish gormoni va boshqa gormonlarni ishlab chiqaradi."),
  mc(T.gen, 1, "Organizmning barcha tashqi va ichki belgilari yig'indisi qanday ataladi?",
    ['Fenotip', 'Genotip', 'Kariotip', 'Genofond'],
    "Organizm belgi va xossalarining yig'indisi fenotip deyiladi. Genotip — organizmning genlari yig'indisi, kariotip — xromosomalar to'plamining soni va tuzilishi, genofond esa populyatsiyadagi barcha genlar yig'indisi."),
  mc(T.eko, 1, "Quyidagilardan qaysi biri ekosistemada produtsent hisoblanadi?",
    ["Bug'doy", 'Chigirtka', "Qalpoqchali zamburug'", "Yomg'ir chuvalchangi"],
    "Produtsentlar fotosintez orqali anorganik moddalardan organik modda hosil qiladi — bu yashil o'simliklar, masalan bug'doy. Chigirtka — konsument, qalpoqchali zamburug' va yomg'ir chuvalchangi esa organik qoldiqlarni parchalashda ishtirok etadi."),

  // 11–24: o'rta
  mc(T.huj, 2, "DNK fragmentida 1200 ta nukleotid bor, ularning 20 % i adeninli nukleotidlar. Fragmentda nechta guaninli nukleotid bor?",
    ['360', '240', '480', '720'],
    "Komplementarlik qoidasiga ko'ra A = T = 20 %, demak G + C = 100 % − 40 % = 60 %, G = C = 30 %. Guaninli nukleotidlar soni: $1200 \\cdot 0{,}3 = 360$ ta."),
  mc(T.huj, 2, `DNK ning transkripsiya qilinadigan zanjirida nukleotidlar ketma-ketligi TACGGAAGT. Unda sintezlanadigan i-RNK ketma-ketligini toping. ${NUK}`,
    ['AUGCCUUCA', 'ATGCCTTCA', 'UACGGAAGU', 'AUGCCUUGA'],
    "i-RNK DNK zanjiriga komplementar sintezlanadi: A → U, T → A, G → C, C → G. TACGGAAGT ga komplementar zanjir AUGCCUUCA bo'ladi; i-RNK da timin o'rniga urasil keladi, shuning uchun ATGCCTTCA (DNK zanjiri) to'g'ri emas."),
  mc(T.bot, 2, "Gulli o'simliklarda qo'sh urug'lanishni 1898-yilda kim kashf etgan?",
    ['S.G. Navashin', 'N.I. Vavilov', 'K.A. Timiryazev', 'I.V. Michurin'],
    "Qo'sh urug'lanishni rus botanigi S.G. Navashin 1898-yilda kashf etgan: bir spermiy tuxum hujayra bilan qo'shilib zigotani, ikkinchisi markaziy hujayra bilan qo'shilib endospermni hosil qiladi. Vavilov irsiy o'zgaruvchanlikning gomologik qatorlari, Timiryazev fotosintez, Michurin esa seleksiya bilan mashhur."),
  mc(T.bot, 2, "Qaysi oila vakillarining gulida 4 ta kosachabarg, 4 ta gultojbarg, 6 ta changchi (4 tasi uzun, 2 tasi kalta) va 1 ta urug'chi bo'ladi?",
    ['Karamdoshlar (butguldoshlar)', "Ra'noguldoshlar", 'Ituzumdoshlar', 'Dukkakdoshlar'],
    "To'rt a'zoli gul, 6 ta changchidan 4 tasining uzun va 2 tasining kalta bo'lishi karamdoshlar (butguldoshlar) oilasiga xos. Ra'noguldoshlarda gul 5 a'zoli, changchilar ko'p; ituzumdoshlarda gultojbarglar qo'shilgan, 5 ta changchi; dukkakdoshlarda gul kapalaksimon."),
  mc(T.zoo, 2, "Yuragi uch kamerali (ikki bo'lmacha va bitta qorincha), qorinchasida chala to'siq bo'lgan hayvonni toping.",
    ['Kaltakesak', 'Baqa', 'Kaptar', 'Laqqa baliq'],
    "Sudralib yuruvchilarda (kaltakesak) yurak uch kamerali, ammo qorinchada chala to'siq bor, shu sababli qon kamroq aralashadi. Baqaning qorinchasida to'siq yo'q, kaptarning yuragi to'rt kamerali, baliqlarniki esa ikki kamerali."),
  mc(T.zoo, 2, "Quyidagi hasharotlardan qaysi biri to'liq o'zgarish bilan rivojlanadi?",
    ['Karam oq kapalagi', 'Chigirtka', 'Ninachi', 'Suvarak'],
    "To'liq o'zgarishda tuxum → lichinka (qurt) → g'umbak → voyaga yetgan hasharot bosqichlari bo'ladi; bu kapalaklarga xos. Chigirtka, ninachi va suvarak chala o'zgarish bilan rivojlanadi: ularda g'umbak bosqichi yo'q."),
  mc(T.odam, 2, "Oshqozon shirasidagi qaysi ferment oqsillarni parchalaydi?",
    ['Pepsin', 'Amilaza', 'Lipaza', 'Tripsin'],
    "Oshqozon shirasidagi pepsin kislotali muhitda (xlorid kislota ishtirokida) oqsillarni parchalaydi. Amilaza (so'lakda) uglevodlarni, lipaza yog'larni parchalaydi; tripsin ham oqsillarni parchalaydi, lekin u me'da osti bezi shirasida bo'lib, ingichka ichakda ta'sir qiladi."),
  mc(T.odam, 2, "Qon aylanishining kichik doirasi haqidagi to'g'ri fikrni toping.",
    ["O'ng qorinchada boshlanib, chap bo'lmachada tugaydi", "Chap qorinchada boshlanib, o'ng bo'lmachada tugaydi", "O'ng bo'lmachada boshlanib, chap qorinchada tugaydi", "Chap bo'lmachada boshlanib, o'ng qorinchada tugaydi"],
    "Kichik (o'pka) doira o'ng qorinchadan o'pka arteriyasi bilan boshlanadi, o'pkada qon kislorodga to'yinadi va o'pka venalari orqali chap bo'lmachaga qaytadi. Chap qorinchadan boshlanib o'ng bo'lmachada tugaydigan doira — katta qon aylanish doirasi."),
  mc(T.gen, 2, "Ona II (A) qon guruhli, genotipi $I^Ai^0$; ota III (B) qon guruhli, genotipi $I^Bi^0$. Bu oilada farzandlar qon guruhi bo'yicha necha xil bo'lishi mumkin?",
    ["4 xil (I, II, III va IV)", '2 xil (II va III)', '3 xil (II, III va IV)', '1 xil (IV)'],
    "Ona $I^A$ va $i^0$, ota $I^B$ va $i^0$ gametalarini hosil qiladi. Farzandlarda $I^AI^B$ (IV), $I^Ai^0$ (II), $I^Bi^0$ (III) va $i^0i^0$ (I) genotiplari teng ehtimol bilan uchraydi, ya'ni 4 xil qon guruhi bo'lishi mumkin."),
  mc(T.gen, 2, "Namozshomgulda gul rangi chala dominantlik bilan irsiylanadi: qizil (AA) va oq (aa) gulli o'simliklar chatishtirilganda F₁ pushti gulli bo'ldi. F₂ da pushti gulli o'simliklar ulushi qancha?",
    ['50 %', '25 %', '75 %', '100 %'],
    "F₁: Aa (pushti). F₁ ni o'zaro chatishtirganda F₂ da 1 AA (qizil) : 2 Aa (pushti) : 1 aa (oq) nisbati hosil bo'ladi. Pushti gullilar 4 qismdan 2 qism, ya'ni 50 %."),
  mc(T.evo, 2, "Quyidagilardan qaysi juftlik gomologik organlarga misol bo'ladi?",
    ['Qush qanoti va kitning kurak suzgichi', 'Kapalak qanoti va qush qanoti', 'Akula va delfinning suzgichlari', 'Kartoshka tugunagi va sabzi ildizmevasi'],
    "Gomologik organlar kelib chiqishi va tuzilish rejasi bir xil, lekin vazifasi har xil bo'lishi mumkin: qush qanoti va kitning kurak suzgichi — umurtqalilarning oldingi oyoq-qo'li. Kapalak va qush qanotlari, akula va delfin suzgichlari, kartoshka tugunagi (poya) va sabzi ildizmevasi (ildiz) — analogik organlar."),
  mc(T.eko, 2, "V.I. Vernadskiy ta'limotiga ko'ra biosferadagi barcha tirik organizmlar yig'indisi qanday ataladi?",
    ['Tirik modda', 'Biokos modda', 'Biogen modda', "Kos (o'lik) modda"],
    "Vernadskiy biosferadagi barcha organizmlar yig'indisini tirik modda deb atagan. Biogen modda — tirik organizmlar hosil qilgan moddalar (ko'mir, neft), biokos modda — tirik va o'lik tabiat birgalikda hosil qilgan moddalar (tuproq), kos modda esa tiriklar ishtirokisiz hosil bo'lgan moddalar."),
  mc(T.eko, 2, "Quyidagi munosabatlardan qaysi biri kommensalizmga misol bo'ladi?",
    ['Akula va unga yopishib yuruvchi baliq (prilipala)', "Dukkakli o'simlik va tuganak bakteriyalar", 'Odam va askarida', "Bo'ri va quyon"],
    "Kommensalizmda bir tur foyda oladi, ikkinchisiga esa zarar ham, foyda ham yetmaydi: prilipala akula ovqatining qoldiqlari bilan oziqlanadi va u bilan birga harakatlanadi. Dukkakli o'simlik va tuganak bakteriyalar — mutualizm, odam va askarida — parazitizm, bo'ri va quyon — yirtqichlik."),
  mc(T.huj, 2, "Diploid xromosoma to'plami 2n = 8 bo'lgan hujayra mitozining anafazasida hujayrada nechta xromosoma bo'ladi?",
    ['16', '8', '4', '32'],
    "Anafazada har bir xromosomaning ikki xromatidasi ajralib, mustaqil xromosomaga aylanadi va qutblarga tarqaladi. Shuning uchun bo'linayotgan hujayrada xromosomalar soni ikki marta ortadi: $8 \\cdot 2 = 16$ ta (4n4c)."),

  // 25–32: qiyin
  mc(T.bot, 3, "Qirqquloqlar (paporotniklar) haqidagi to'g'ri fikrni belgilang.",
    ["Bargli yashil o'simlik — sporofit, gametofit esa mayda yuraksimon o'simta", "Bargli yashil o'simlik — gametofit, sporalar o'simtada hosil bo'ladi", "Urug'lanish uchun suv kerak emas, chunki spermatozoidlar shamol bilan tarqaladi", "O'simtada sporangiylar, barg ostida esa anteridiy va arxegoniylar joylashadi"],
    "Qirqquloqlarda hayot siklida sporofit ustun turadi: biz ko'radigan bargli o'simlik sporofit bo'lib, barg ostidagi sporangiylarda sporalar hosil bo'ladi. Sporadan mayda yuraksimon o'simta (gametofit) o'sadi, unda anteridiy va arxegoniylar bo'ladi; spermatozoidlar tuxum hujayraga faqat suv orqali yetib boradi."),
  mc(T.zoo, 3, "Quyidagi hayvonlardan qaysi birining yuragida faqat venoz qon bo'ladi?",
    ['Laqqa baliq', 'Baqa', 'Kaltakesak', 'Kaptar'],
    "Baliqlarning yuragi ikki kamerali bo'lib, u orqali faqat venoz qon o'tadi: qon yurakdan jabralarga boradi, u yerda kislorodga to'yinib, to'g'ridan-to'g'ri a'zolarga tarqaladi. Baqa va kaltakesak qorinchasida aralash qon bo'ladi, kaptarning yuragida esa o'ng yarmida venoz, chap yarmida arterial qon bor."),
  mc(T.odam, 3, "Odam buyragining ishi haqidagi to'g'ri fikrni toping.",
    ["Birlamchi siydik nefron kapsulasida qon plazmasining filtrlanishidan hosil bo'ladi va tarkibida glyukoza bo'ladi", "Birlamchi siydikda oqsillar va eritrotsitlar ko'p miqdorda bo'ladi", "Bir sutkada taxminan 1,5 l birlamchi va 150 l ikkilamchi siydik hosil bo'ladi", "Sog'lom odamning ikkilamchi siydigida glyukoza yuqori konsentratsiyada bo'ladi"],
    "Nefron kapsulasida (Shumlyanskiy–Boumen kapsulasida) qon plazmasi filtrlanib, oqsilsiz birlamchi siydik hosil bo'ladi; unda glyukoza, aminokislotalar, tuzlar bor. Kanalchalarda glyukoza va suvning ko'p qismi qayta so'riladi, shuning uchun sutkada 150 l ga yaqin birlamchi siydikdan atigi 1,5 l ga yaqin ikkilamchi siydik qoladi va unda glyukoza bo'lmaydi."),
  mc(T.gen, 3, "AaBb × AaBb chatishtirildi (genlar turli xromosomalarda, dominantlik to'liq). Avlodda ikkala belgi bo'yicha dominant fenotipli organizmlar orasida digomozigotalar (AABB) qancha qismni tashkil etadi?",
    ['$\\frac{1}{9}$', '$\\frac{1}{16}$', '$\\frac{9}{16}$', '$\\frac{4}{9}$'],
    "Avlodda ikkala belgi bo'yicha dominant fenotip (A_B_) $\\frac{9}{16}$ qismni tashkil etadi, AABB esa $\\frac{1}{16}$. Demak, dominant fenotiplilar orasida AABB ulushi $\\frac{1}{16} : \\frac{9}{16} = \\frac{1}{9}$. ($\\frac{4}{9}$ — shu guruhdagi AaBb ulushi.)"),
  mc(T.gen, 3, "Oilada ota daltonik, ona esa ranglarni normal ajratadi, lekin onaning otasi daltonik bo'lgan. Bu oilada tug'iladigan qizlarning daltonik bo'lish ehtimoli qancha?",
    ['50 %', '0 %', '25 %', '100 %'],
    "Daltonizm geni (d) X xromosomada joylashgan va retsessiv. Ona o'z otasidan $X^d$ olgani uchun uning genotipi $X^DX^d$, otaniki $X^dY$. Qizlar otadan albatta $X^d$, onadan $X^D$ yoki $X^d$ oladi, shuning uchun qizlarning yarmi ($X^dX^d$), ya'ni 50 % i daltonik bo'ladi."),
  mc(T.evo, 3, "A.N. Severtsov ta'limotiga ko'ra quyidagilardan qaysi biri aromorfozga misol bo'ladi?",
    ["Sutemizuvchilarda to'rt kamerali yurak va issiqqonlilikning paydo bo'lishi", 'Kitlarda oldingi oyoqlarning suzgichga aylanishi', 'Kaktusda barglarning tikanga aylanishi', "Tasmasimon chuvalchanglarda ovqat hazm qilish sistemasining yo'qolishi"],
    "Aromorfoz — tuzilishning umumiy darajasini oshiradigan, organizmlarga yangi muhitlarni egallash imkonini beruvchi yirik o'zgarish; to'rt kamerali yurak va issiqqonlilik shunday o'zgarishdir. Kit suzgichlari va kaktus tikanlari — muayyan sharoitga moslanish (idioadaptatsiya), tasmasimon chuvalchanglarda organlarning yo'qolishi esa umumiy degeneratsiya."),
  mc(T.evo, 3, "Quyidagi voqealardan qaysi biri mezozoy erasiga to'g'ri keladi?",
    ["Sudralib yuruvchilarning gullab-yashnashi, birinchi sutemizuvchilar va qushlarning paydo bo'lishi", "Birinchi quruqlik o'simliklari — psilofitlarning paydo bo'lishi", "Odamning paydo bo'lishi va tarqalishi", "Birinchi fotosintezlovchi organizmlarning paydo bo'lishi"],
    "Mezozoyda sudralib yuruvchilar (dinozavrlar) hukmron bo'lgan, birinchi sutemizuvchilar va qushlar, erasining oxirida esa yopiq urug'li o'simliklar paydo bo'lgan. Psilofitlar paleozoyda, odam kaynozoyda, birinchi fotosintezlovchi organizmlar esa arxey erasida paydo bo'lgan."),
  mc(T.eko, 3, "Oziq zanjiri: o'simliklar → sichqonlar → ilonlar → burgut. Burgutning massasi 4 kg, uning 65 % i suv. Ekologik piramida qoidasiga (10 %) ko'ra shu burgutning quruq biomassasi hosil bo'lishi uchun necha kg o'simlik quruq biomassasi kerak?",
    ['1400', '4000', '140', '14000'],
    "Burgutning quruq biomassasi: $4 \\cdot 0{,}35 = 1{,}4$ kg. Har bir oldingi trofik darajada biomassa 10 marta ko'p bo'lishi kerak: ilonlar 14 kg, sichqonlar 140 kg, o'simliklar 1400 kg. Suvni hisobga olmasa 4000 kg, bir pog'onani tashlab ketilsa 140 kg chiqadi — bular xato."),

  // 33–35: moslashtirish (mantiqiy fikrlash)
  match(T.odam, 2, "Belgilar (simptomlar) bilan ularning sababi bo'lgan vitamin yetishmovchiligini moslashtiring.",
    ["Qorong'ida ko'rishning yomonlashuvi (shabko'rlik)", "Milklarning qonashi, tishlarning qimirlab tushishi (singa)", "Bolalarda oyoq suyaklarining qiyshayishi (raxit)", "Nervlarning yallig'lanishi, oyoqlarning falajlanishi (beri-beri)"],
    ['C vitamini yetishmasligi', 'D vitamini yetishmasligi', 'A vitamini yetishmasligi', 'B₁ vitamini yetishmasligi', 'K vitamini yetishmasligi'],
    { '1': 'C', '2': 'A', '3': 'B', '4': 'D' },
    "A vitamini ko'rish pigmenti hosil bo'lishi uchun zarur, uning yetishmasligi shabko'rlikka olib keladi. C vitamini yetishmasa singa, D vitamini yetishmasa bolalarda raxit, B₁ yetishmasa beri-beri kasalligi rivojlanadi; K vitamini qon ivishi bilan bog'liq va bu belgilarga mos kelmaydi."),
  match(T.bot, 2, "O'simliklar ustida o'tkazilgan tajriba natijasini u isbotlaydigan xulosa bilan moslashtiring.",
    ["Bir kecha qorong'ida saqlangan, so'ng yarmi folga bilan yopilib yorug'likka qo'yilgan bargga yod eritmasi tomizilganda faqat ochiq qismi ko'karadi", "Karbonat angidridni yutuvchi ishqor solingan qalpoq ostida saqlangan o'simlik bargida kraxmal hosil bo'lmaydi", "Yorug'likda turgan suv o'simligidan ajralgan gaz yig'ib olinib, unga cho'g'langan cho'p tushirilganda u alangalanadi", "Bargli novda qizil siyohli suvga qo'yilgach, poya kesimida yog'ochlik qismi qizarib bo'yaladi"],
    ['Fotosintez uchun karbonat angidrid zarur', "Suv va mineral moddalar poyada yog'ochlik orqali yuqoriga ko'tariladi", "Fotosintez (kraxmal hosil bo'lishi) faqat yorug'likda boradi", "Organik moddalar lub orqali pastga harakatlanadi", 'Fotosintezda kislorod ajralib chiqadi'],
    { '1': 'C', '2': 'A', '3': 'E', '4': 'B' },
    "Yod kraxmal bilan ko'k rang beradi: faqat yorug'lik tushgan qism ko'kargani fotosintez yorug'likda borishini ko'rsatadi. CO₂ yutilgan muhitda kraxmal hosil bo'lmasligi CO₂ zarurligini, cho'pning alangalanishi ajralgan gaz kislorod ekanini, yog'ochlikning bo'yalishi esa suvning ksilema orqali ko'tarilishini isbotlaydi. Lub orqali harakat bu tajribalarning birortasida tekshirilmagan."),
  match(T.gen, 3, "Avloddagi fenotiplar nisbatini uni beradigan ota-ona genotiplari bilan moslashtiring (genlar ikki allelli, dominantlik to'liq, genlar turli xromosomalarda).",
    ['3 : 1', '1 : 1', '1 : 1 : 1 : 1', '9 : 3 : 3 : 1'],
    ['AaBb × aabb', 'Aa × Aa', 'AaBb × AaBb', 'Aa × aa', 'AABB × aabb'],
    { '1': 'B', '2': 'D', '3': 'A', '4': 'C' },
    "Monogibrid chatishtirishda Aa × Aa 3 : 1, tahliliy chatishtirish Aa × aa esa 1 : 1 nisbatni beradi. Digeterozigotani digomozigota retsessiv bilan chatishtirish (AaBb × aabb) 1 : 1 : 1 : 1, ikki digeterozigotani chatishtirish esa 9 : 3 : 3 : 1 nisbatni beradi. AABB × aabb dan bir xil (AaBb) avlod olinadi, u ortiqcha variant."),

  // 36–40: qisqa javob
  sh(T.odam, 1, "Odam umurtqa pog'onasining bo'yin bo'limida nechta umurtqa bor? Javobni butun son ko'rinishida yozing.", '7',
    "Odam umurtqa pog'onasi 5 bo'limdan iborat: bo'yin (7), ko'krak (12), bel (5), dumg'aza (5 ta qo'shilgan) va dum (4–5 ta) umurtqalari. Bo'yin bo'limida 7 ta umurtqa bor, bu son deyarli barcha sutemizuvchilarda bir xil."),
  sh(T.huj, 2, "Oqsil molekulasi 150 ta aminokislotadan iborat. Uni kodlovchi i-RNK ning kodlovchi qismida (stop-kodonsiz) nechta nukleotid bor? Javobni butun son ko'rinishida yozing.", '450',
    "Genetik kod triplet: har bir aminokislotani i-RNK dagi 3 ta nukleotid (kodon) kodlaydi. Shuning uchun $150 \\cdot 3 = 450$ ta nukleotid kerak."),
  sh(T.gen, 2, "AaBbCcDd genotipli organizm (barcha genlar turli xromosomalarda joylashgan) necha xil gameta hosil qiladi? Javobni butun son ko'rinishida yozing.", '16',
    "Gametalar turlari soni $2^n$ formula bilan topiladi, bu yerda n — geterozigota juftlar soni. To'rt juft gen bo'yicha geterozigota bo'lgani uchun $2^4 = 16$ xil gameta hosil bo'ladi."),
  sh(T.evo, 3, "Populyatsiyada retsessiv belgili (aa) organizmlar 16 % ni tashkil etadi. Xardi–Vaynberg qonuniga ko'ra populyatsiyada geterozigotalar (Aa) necha foizni tashkil etadi? Javobni butun son ko'rinishida yozing.", '48',
    "Xardi–Vaynberg qonuni bo'yicha $q^2 = 0{,}16$, demak $q = 0{,}4$ va $p = 1 - 0{,}4 = 0{,}6$. Geterozigotalar ulushi $2pq = 2 \\cdot 0{,}6 \\cdot 0{,}4 = 0{,}48$, ya'ni 48 %."),
  sh(T.huj, 3, "Qo'sh zanjirli DNK fragmentining uzunligi 102 nm, qo'shni nukleotidlar orasidagi masofa 0,34 nm. Fragmentda 60 ta adeninli nukleotid bor. Fragmentda nukleotidlar orasida nechta vodorod bog' bor? Javobni butun son ko'rinishida yozing.", '840',
    "Bir zanjirdagi nukleotidlar (ya'ni juftlar) soni: $102 : 0{,}34 = 300$. A = T = 60 juft, G–C juftlari $300 - 60 = 240$ ta. A–T orasida 2 ta, G–C orasida 3 ta vodorod bog' bo'lgani uchun: $60 \\cdot 2 + 240 \\cdot 3 = 120 + 720 = 840$ ta."),
];

const mock1Block2: SeedQuestion[] = [
  written(T.gen, 30,
    `**41-topshiriq (30 ball). Genetika.**

Odamda qo'ng'ir ko'z (A) ko'k ko'z (a) ustidan to'liq dominant, bu gen autosomada joylashgan. Gemofiliya retsessiv belgi bo'lib, uning geni (h) X xromosomada joylashgan; normal qon ivishi geni — H. Qo'ng'ir ko'zli, qoni normal ivuvchi ayolning otasi ko'k ko'zli va gemofiliya bilan kasallangan edi. Bu ayol ko'k ko'zli, sog'lom erkakka turmushga chiqdi.

**a)** Ayol va erkakning genotiplarini aniqlang, ayol genotipini qanday aniqlaganingizni tushuntiring.
**b)** Ayol va erkak qanday gametalar hosil qiladi? Har birining gametalarini yozing.
**c)** Bu oilada ko'k ko'zli, gemofiliya bilan kasallangan o'g'il tug'ilish ehtimolini (barcha farzandlarga nisbatan, foizda) toping.
**d)** Bu oilada tug'iladigan qizlarning necha foizi gemofiliya genini tashuvchi bo'ladi va necha foizi gemofiliya bilan kasallanadi?

Yechimni to'liq yozing: ota-ona genotiplari, gametalar va chatishtirish sxemasini (Pennet katagi) ko'rsating.`,
    `**Namunaviy yechim.**

**a)** Ayolning otasi ko'k ko'zli gemofilik: $aaX^hY$. U qiziga albatta a geni va $X^h$ xromosomasini beradi. Ayolning ko'zi qo'ng'ir — demak, onasidan A olgan; qoni normal ivuydi — demak, onasidan $X^H$ olgan. Ayol: $AaX^HX^h$ (ko'z rangi bo'yicha geterozigota, gemofiliya genini tashuvchi). Erkak ko'k ko'zli va sog'lom: $aaX^HY$.

**b)** Ayol 4 xil gameta hosil qiladi: $AX^H$, $AX^h$, $aX^H$, $aX^h$ (har biri $\\frac{1}{4}$). Erkak 2 xil gameta hosil qiladi: $aX^H$ va $aY$.

Pennet katagi (ustunlarda — erkak gametalari):

| Ayol gametasi | $aX^H$ | $aY$ |
|---|---|---|
| $AX^H$ | $AaX^HX^H$ qo'ng'ir ko'zli sog'lom qiz | $AaX^HY$ qo'ng'ir ko'zli sog'lom o'g'il |
| $AX^h$ | $AaX^HX^h$ qo'ng'ir ko'zli tashuvchi qiz | $AaX^hY$ qo'ng'ir ko'zli gemofilik o'g'il |
| $aX^H$ | $aaX^HX^H$ ko'k ko'zli sog'lom qiz | $aaX^HY$ ko'k ko'zli sog'lom o'g'il |
| $aX^h$ | $aaX^HX^h$ ko'k ko'zli tashuvchi qiz | $aaX^hY$ ko'k ko'zli gemofilik o'g'il |

**c)** 8 ta teng ehtimolli kombinatsiyadan faqat bittasi — $aaX^hY$. Ehtimol: $\\frac{1}{8} = 12{,}5$ %. Tekshirish: P(aa) = $\\frac{1}{2}$, P($X^hY$) = $\\frac{1}{4}$; $\\frac{1}{2} \\cdot \\frac{1}{4} = \\frac{1}{8}$.

**d)** Qizlar otadan doim $X^H$ oladi, onadan esa $X^H$ yoki $X^h$ ni teng ehtimol bilan oladi. Shuning uchun qizlarning 50 % i tashuvchi ($X^HX^h$), gemofiliya bilan kasallanadigan qizlar esa 0 %.

**Baholash mezoni (jami 30 ball; M — usul/mulohaza, A — to'g'ri natija):**

| Qism | M | A | Jami |
|---|---|---|---|
| a) ayol genotipini otasining genotipidan keltirib chiqarish; ikkala genotip | 4 | 4 | 8 |
| b) gametalar to'liq va to'g'ri (ayolda 4, erkakda 2) | 3 | 3 | 6 |
| c) Pennet katagi yoki ehtimollarni ko'paytirish; 12,5 % | 4 | 4 | 8 |
| d) qizlar uchun X xromosomalar bo'yicha mulohaza; 50 % va 0 % | 4 | 4 | 8 |

Yechimsiz yozilgan javob uchun ball berilmaydi; usul to'g'ri, lekin hisobda xato bo'lsa, faqat M ball beriladi.`),
  written(T.huj, 35,
    `**42-topshiriq (35 ball). Moddalar va energiya almashinuvi.**

Kuchli jismoniy yuklama paytida mushak to'qimasida jami 7 mol glyukoza parchalandi. Shundan 2 moli to'liq oksidlandi (CO₂ va H₂O gacha), qolgan qismi kislorod yetishmagani sababli faqat kislorodsiz bosqichdan (glikolizdan) o'tib, sut kislotagacha parchalandi. Hisoblashlarda: 1 mol glyukoza to'liq oksidlanganda 2800 kJ, glikolizda esa 200 kJ energiya ajraladi; 1 mol ATF da 40 kJ energiya to'planadi; $M(\\text{C}_3\\text{H}_6\\text{O}_3) = 90$ g/mol; gazlar hajmi normal sharoitda.

**a)** Necha mol va necha gramm sut kislota hosil bo'ldi?
**b)** Jami necha mol ATF sintezlandi?
**c)** Necha mol kislorod sarflandi va necha litr (n.sh.) karbonat angidrid ajraldi?
**d)** ATF da qancha energiya to'plandi va qancha energiya issiqlik sifatida tarqaldi (kJ)?
**e)** Energiya almashinuvining kislorodsiz va kislorodli bosqichlari hujayraning qayerida boradi? Nima uchun kislorod yetishmaganda mushakda sut kislota to'planadi?

Barcha hisoblashlarni reaksiya tenglamalari asosida ko'rsating.`,
    `**Namunaviy yechim.**

Tenglamalar:
- glikoliz (sut kislotali): $\\text{C}_6\\text{H}_{12}\\text{O}_6 + 2\\text{ADF} + 2\\text{H}_3\\text{PO}_4 \\to 2\\text{C}_3\\text{H}_6\\text{O}_3 + 2\\text{ATF} + 2\\text{H}_2\\text{O}$;
- to'liq oksidlanish: $\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 + 38\\text{ADF} + 38\\text{H}_3\\text{PO}_4 \\to 6\\text{CO}_2 + 44\\text{H}_2\\text{O} + 38\\text{ATF}$ (2 ATF glikolizda, 36 ATF kislorodli bosqichda).

**a)** Faqat glikolizdan o'tgan glyukoza: $7 - 2 = 5$ mol. Har 1 mol glyukozadan 2 mol sut kislota: $5 \\cdot 2 = 10$ mol; massasi $10 \\cdot 90 = 900$ g.

**b)** Glikolizdan 7 mol glyukozaning hammasi o'tadi: $7 \\cdot 2 = 14$ mol ATF. Kislorodli bosqichdan faqat 2 mol o'tadi: $2 \\cdot 36 = 72$ mol ATF. Jami: $14 + 72 = 86$ mol ATF (tekshirish: $2 \\cdot 38 + 5 \\cdot 2 = 76 + 10 = 86$).

**c)** Kislorod va CO₂ faqat to'liq oksidlangan 2 mol glyukoza uchun: $2 \\cdot 6 = 12$ mol O₂ sarflanadi va 12 mol CO₂ ajraladi; $V(\\text{CO}_2) = 12 \\cdot 22{,}4 = 268{,}8$ l.

**d)** ATF dagi energiya: $86 \\cdot 40 = 3440$ kJ. Ajralgan umumiy energiya: $2 \\cdot 2800 + 5 \\cdot 200 = 5600 + 1000 = 6600$ kJ. Issiqlik sifatida: $6600 - 3440 = 3160$ kJ.

**e)** Kislorodsiz bosqich (glikoliz) sitoplazmada, kislorodli bosqich (Krebs sikli va nafas zanjiri) mitoxondriyalarda boradi. Kislorod yetishmaganda pirouzum kislota mitoxondriyada oksidlana olmaydi va sitoplazmada sut kislotaga qaytariladi; shu sababli mushakda sut kislota to'planib, charchoq va og'riq seziladi.

**Baholash mezoni (jami 35 ball; M — usul, A — to'g'ri natija):**

| Qism | M | A | Jami |
|---|---|---|---|
| a) glikolizga uchragan glyukozani ajratish; 10 mol, 900 g | 3 | 3 | 6 |
| b) ATF ni ikki bosqich bo'yicha hisoblash; 86 mol | 4 | 4 | 8 |
| c) O₂ va CO₂ ni faqat to'liq oksidlanish bo'yicha olish; 12 mol, 268,8 l | 4 | 3 | 7 |
| d) umumiy energiya va ATF energiyasi ayirmasi; 3440 kJ va 3160 kJ | 5 | 4 | 9 |
| e) bosqichlar joyi; sut kislota to'planish sababi | 3 | 2 | 5 |

Faqat javob yozilib, hisob ko'rsatilmasa, ball berilmaydi.`),
  written(T.huj, 10,
    `**43-topshiriq (10 ball). Hujayra bo'linishi.**

Yumshoq bug'doyning somatik hujayralarida 42 ta xromosoma (2n = 42) bor. Har bir holat uchun bitta hujayradagi xromosomalar sonini va DNK molekulalari (xromatidalar) sonini aniqlang hamda irsiy material formulasini (n va c orqali, masalan 2n2c) yozing:

**a)** mitozning metafazasida;
**b)** mitozning anafazasida;
**c)** meyoz I ning metafazasida (bivalentlar sonini ham ko'rsating);
**d)** meyoz II ning metafazasida;
**e)** meyozdan keyin hosil bo'lgan mikrosporada.`,
    `**Namunaviy yechim.** Interfazaning sintetik davrida DNK ikki hissa ortadi (2n2c → 2n4c), har bir xromosoma ikki xromatidali bo'ladi.

**a)** Mitoz metafazasi: 2n4c — 42 ta xromosoma, 84 ta DNK molekulasi.
**b)** Mitoz anafazasi: xromatidalar ajralib mustaqil xromosomaga aylanadi — 4n4c, 84 ta xromosoma va 84 ta DNK molekulasi.
**c)** Meyoz I metafazasi: gomologik xromosomalar juft-juft (21 ta bivalent) joylashadi — 2n4c, 42 ta xromosoma, 84 ta DNK molekulasi.
**d)** Meyoz II metafazasi: meyoz I da gomologik xromosomalar ajralgani uchun to'plam gaploid, lekin xromosomalar hali ikki xromatidali — n2c, 21 ta xromosoma, 42 ta DNK molekulasi.
**e)** Mikrospora: nc — 21 ta xromosoma, 21 ta DNK molekulasi. (Gulli o'simliklarda meyozdan sporalar hosil bo'ladi; spermiylar keyinchalik mikrosporadan mitoz yo'li bilan hosil bo'ladi va ular ham n.)

**Baholash mezoni (jami 10 ball):** har bir qism uchun 2 ball — M (to'g'ri formula: 2n4c, 4n4c, 2n4c, n2c, nc) 1 ball, A (xromosoma va DNK sonlari to'g'ri) 1 ball; c) da bivalentlar soni (21) ko'rsatilmasa, A ball berilmaydi. Jami: $5 \\cdot (1 + 1) = 10$ ball.`),
];

// ───────────────────────────── Mock #2 ─────────────────────────────

const mock2Block1: SeedQuestion[] = [
  // 1–10: oson
  mc(T.huj, 1, "Hujayrada oqsil biosintezi qaysi organoidlarda amalga oshadi?",
    ['Ribosomalarda', 'Lizosomalarda', 'Mitoxondriyalarda', 'Hujayra markazida'],
    "Oqsil biosintezi (translatsiya) ribosomalarda boradi: ribosoma i-RNK dagi kodonlarga mos aminokislotalarni ketma-ket biriktiradi. Lizosomalar moddalarni parchalaydi, mitoxondriyalar ATF sintezlaydi, hujayra markazi esa bo'linishda duk iplarini hosil qiladi."),
  mc(T.huj, 1, "Prokariot hujayralarga xos belgini toping.",
    ["Shakllangan yadrosi bo'lmaydi", "Mitoxondriyalari bo'ladi", "Golji apparati yaxshi rivojlangan", "DNK si yadro qobig'i bilan o'ralgan"],
    "Prokariotlarda (bakteriyalar, sianobakteriyalar) yadro qobig'i bo'lmaydi, halqasimon DNK to'g'ridan-to'g'ri sitoplazmada joylashadi. Mitoxondriya, Golji apparati kabi membranali organoidlar va yadro qobig'i eukariot hujayralarga xos."),
  mc(T.bot, 1, "Poyaning yo'g'onlashishini ta'minlovchi hosil qiluvchi to'qima qatlami qanday ataladi?",
    ['Kambiy', "Po'kak", 'Lub', "Yog'ochlik"],
    "Kambiy hujayralari bo'linib, ichki tomonga yog'ochlik, tashqi tomonga lub hujayralarini hosil qiladi; shu sababli poya yo'g'onlashadi. Po'kak — qoplovchi to'qima, lub va yog'ochlik esa o'tkazuvchi to'qimalar."),
  mc(T.bot, 1, "Quyidagi o'simliklardan qaysi biri ochiq urug'lilarga kiradi?",
    ["Qarag'ay", 'Olma', "Bug'doy", 'Kartoshka'],
    "Qarag'ay ochiq urug'li: uning urug'lari qubbalarning tangachalarida ochiq joylashadi, gul va meva hosil qilmaydi. Olma, bug'doy va kartoshka — gulli (yopiq urug'li) o'simliklar, ularning urug'i meva ichida bo'ladi."),
  mc(T.zoo, 1, "Chuchuk suv gidrasi qaysi hayvonlar tipiga kiradi?",
    ["Bo'shliqichlilar", 'Yassi chuvalchanglar', 'Bir hujayralilar', 'Mollyuskalar'],
    "Gidra — bo'shliqichlilar tipining vakili: tanasi ikki qavat hujayradan iborat, ichida ichak bo'shlig'i bor, otuvchi (achituvchi) hujayralari bo'ladi. Yassi chuvalchanglar uch qavatli, bir hujayralilar bitta hujayradan iborat, mollyuskalarning yumshoq tanasi chig'anoq bilan qoplangan."),
  mc(T.zoo, 1, "Quyidagi hayvonlardan qaysi biri issiqqonli?",
    ['Kaptar', 'Toshbaqa', 'Baqa', 'Akula'],
    "Qushlar va sutemizuvchilar issiqqonli: ularning yuragi to'rt kamerali, arterial va venoz qon aralashmaydi, moddalar almashinuvi jadal. Toshbaqa (sudralib yuruvchi), baqa (amfibiya) va akula (baliq) — sovuqqonli hayvonlar."),
  mc(T.odam, 1, "Odam skeletidagi eng uzun suyak qaysi?",
    ['Son suyagi', 'Katta boldir suyagi', 'Yelka suyagi', 'Tirsak suyagi'],
    "Son suyagi odam skeletidagi eng uzun va eng mustahkam naysimon suyak hisoblanadi. Katta boldir suyagi undan keyin turadi, yelka va tirsak suyaklari qo'l skeletiga kiradi va ancha qisqa."),
  mc(T.odam, 1, "Harakatlar koordinatsiyasi va tana muvozanatini saqlashni bosh miyaning qaysi qismi ta'minlaydi?",
    ['Miyacha', 'Uzunchoq miya', 'Oraliq miya', "O'rta miya"],
    "Miyacha harakatlarni muvofiqlashtiradi va muvozanatni saqlaydi; u shikastlansa, harakatlar noaniq va beqaror bo'lib qoladi. Uzunchoq miyada nafas va yurak faoliyati markazlari, oraliq miyada esa termoregulyatsiya, chanqoq va ochlik markazlari joylashgan."),
  mc(T.gen, 1, "Daun sindromining sababi nima?",
    ['21-juft xromosomalar bo\'yicha trisomiya', 'Jinsiy xromosomalar to\'plamining XXY bo\'lishi', 'Bitta X xromosomaning yetishmasligi (X0)', '13-juft xromosomalar bo\'yicha trisomiya'],
    "Daun sindromida 21-juft xromosomalar uchta bo'ladi (kariotip 47 ta xromosoma). XXY — Klaynfelter sindromi, X0 — Shereshevskiy–Terner sindromi, 13-juft trisomiyasi esa Patau sindromi."),
  mc(T.evo, 1, "Tabiiy tanlanish nazariyasining muallifi kim?",
    ['Ch. Darvin', 'J.B. Lamark', 'K. Linney', 'G. Mendel'],
    "Charlz Darvin 1859-yilda «Turlarning paydo bo'lishi» asarida evolyutsiyaning harakatlantiruvchi kuchi sifatida tabiiy tanlanishni asoslab bergan. Lamark birinchi evolyutsion ta'limot muallifi, Linney tirik organizmlar sistematikasining asoschisi, Mendel esa irsiyat qonunlarini kashf etgan."),

  // 11–24: o'rta
  mc(T.huj, 2, "Fotosintezning yorug'lik bosqichi xloroplastning qaysi qismida boradi?",
    ['Tilakoidlar (granalar) membranasida', 'Xloroplast stromasida', 'Mitoxondriya matriksida', 'Sitoplazmada'],
    "Yorug'lik bosqichi tilakoid membranalarida boradi: u yerda xlorofill yorug'likni yutadi, suv fotolizga uchrab kislorod ajraladi, ATF va NADF·H₂ hosil bo'ladi. Stromada esa qorong'ilik bosqichi (Kalvin sikli) — CO₂ ning glyukozagacha qaytarilishi boradi."),
  mc(T.huj, 2, "Lizosomalarning asosiy vazifasini toping.",
    ["Hujayraga tushgan moddalar va eskirgan organoidlarni fermentlar yordamida parchalash", "Oqsillarni sintezlash", "Moddalarni to'plash, qadoqlash va hujayradan chiqarish", "Hujayra bo'linishida duk iplarini hosil qilish"],
    "Lizosomalar ichida gidrolitik fermentlar bo'ladi: ular fagotsitoz bilan yutilgan zarrachalarni va eskirgan organoidlarni parchalaydi. Oqsil sintezi ribosomalarda, moddalarni qadoqlash Golji apparatida, duk iplarini hosil qilish esa hujayra markazida amalga oshadi."),
  mc(T.bot, 2, "Yashil yo'sinlarda (masalan, kukushkin zig'irida) ko'sakcha qaysi nasl (avlod) ga mansub va unda nima hosil bo'ladi?",
    ["Sporofitga; sporalar hosil bo'ladi", "Gametofitga; gametalar hosil bo'ladi", "Gametofitga; sporalar hosil bo'ladi", "Sporofitga; gametalar hosil bo'ladi"],
    "Yo'sinlarda bargli yashil o'simlik gametofit hisoblanadi, urug'lanishdan keyin uning ustida oyoqchali ko'sakcha — sporofit o'sadi. Ko'sakchada meyoz yo'li bilan sporalar hosil bo'ladi; gametalar esa gametofitdagi anteridiy va arxegoniylarda yetiladi."),
  mc(T.bot, 2, "Ildizlaridagi tuganak bakteriyalar bilan simbiozda yashab, tuproqni azot birikmalari bilan boyitadigan o'simliklar oilasini toping.",
    ['Dukkakdoshlar', "G'alladoshlar (bug'doydoshlar)", 'Ituzumdoshlar', 'Karamdoshlar'],
    "Dukkakdoshlar (no'xat, beda, loviya) ildizlaridagi tuganak bakteriyalar havodagi molekulyar azotni o'zlashtirib, o'simlikni azot birikmalari bilan ta'minlaydi. Shu sababli dukkaklilar almashlab ekishda tuproq unumdorligini oshirish uchun ekiladi."),
  mc(T.zoo, 2, "Odam askaridasi haqidagi to'g'ri fikrni toping.",
    ["Ayrim jinsli, ovqat hazm qilish sistemasi og'iz teshigi bilan boshlanib, anal teshik bilan tugaydi", "Germafrodit, oraliq xo'jayini qoramol hisoblanadi", "Tanasi bo'g'imlarga bo'lingan, qon aylanish sistemasi yopiq", "Tuxumlari odamga faqat chivin chaqqanda o'tadi"],
    "Askarida to'garak chuvalchanglar tipiga kiradi: u ayrim jinsli, ichagi orqa tomonda anal teshik bilan tugaydi, qon aylanish sistemasi yo'q. Askarida oraliq xo'jayinsiz rivojlanadi: uning tuxumlari odamga yuvilmagan sabzavot, meva va iflos qo'l orqali o'tadi."),
  mc(T.zoo, 2, "Daryo qisqichbaqasi qaysi organlar orqali nafas oladi?",
    ['Jabralar', 'Traxeyalar', "O'pka xaltalari", 'Faqat teri orqali'],
    "Daryo qisqichbaqasi suvda yashaydi va ko'krak oyoqlari asosida joylashgan jabralar orqali nafas oladi. Traxeyalar hasharotlarga, o'pka xaltalari esa o'rgimchaklarga xos nafas organlari."),
  mc(T.odam, 2, "Qon ivishi jarayonida qon plazmasidagi eruvchan fibrinogen oqsili qaysi moddaga aylanadi?",
    ['Erimaydigan fibrin', 'Gemoglobin', 'Albumin', 'Antitelo'],
    "Qon tomiri shikastlanganda trombotsitlar parchalanib, fermentlar ishtirokida qator reaksiyalar boradi; natijada eruvchan fibrinogen erimaydigan fibrin iplariga aylanadi. Fibrin iplari orasida qon hujayralari ushlanib qolib, tromb hosil bo'ladi."),
  mc(T.odam, 2, "Yog'larni emulsiyalaydigan o't suyuqligi (safro) qayerda hosil bo'ladi?",
    ['Jigarda', "O't pufagida", "Me'da osti bezida", "O'n ikki barmoqli ichakda"],
    "O't suyuqligi jigar hujayralarida uzluksiz hosil bo'ladi, o't pufagida esa faqat to'planadi va quyuqlashadi. Ovqat hazm qilish paytida u o'n ikki barmoqli ichakka quyilib, yog'larni mayda tomchilarga ajratadi (emulsiyalaydi)."),
  mc(T.gen, 2, "Sariq silliq urug'li no'xat (AaBb) yashil burishgan urug'li no'xat (aabb) bilan chatishtirildi. Avlodda yashil burishgan urug'li o'simliklar ulushi qancha? (Genlar turli xromosomalarda.)",
    ['25 %', '6,25 %', '50 %', '12,5 %'],
    "Bu tahliliy chatishtirish: AaBb to'rt xil gameta (AB, Ab, aB, ab) ni teng ehtimol bilan, aabb esa faqat ab gametani beradi. Avlodda 1 : 1 : 1 : 1 nisbat hosil bo'ladi, yashil burishganlar (aabb) — 4 qismdan bittasi, ya'ni 25 %."),
  mc(T.gen, 2, "Onaning qon guruhi I ($i^0i^0$), otaniki IV ($I^AI^B$). Bu oilada qanday qon guruhli farzandlar tug'ilishi mumkin?",
    ['Faqat II va III', 'Faqat I va IV', 'Faqat IV', 'I, II, III va IV'],
    "Ona faqat $i^0$, ota $I^A$ yoki $I^B$ gametalarini hosil qiladi. Farzandlar $I^Ai^0$ (II guruh) yoki $I^Bi^0$ (III guruh) bo'ladi; ota-onasidagi I va IV guruhlar farzandlarda takrorlanmaydi."),
  mc(T.evo, 2, "Odamdagi rudiment organni ko'rsating.",
    ["Ko'richakning chuvalchangsimon o'simtasi (appendiks)", "Ko'p emchaklilik", "Tananing qalin tuk bilan qoplanishi", "Dumli bo'lib tug'ilish"],
    "Rudimentlar — evolyutsiya jarayonida o'z ahamiyatini yo'qotib, kichrayib qolgan, lekin barcha odamlarda uchraydigan organlar; appendiks shunday organ. Ko'p emchaklilik, qalin tuk qoplami va dumli tug'ilish ayrim odamlarda kamdan-kam uchraydigan ajdodlar belgilari — atavizmlardir."),
  mc(T.eko, 2, "«Biogeotsenoz» tushunchasini fanga kim kiritgan?",
    ['V.N. Sukachev', 'V.I. Vernadskiy', 'A. Tensli', 'E. Gekkel'],
    "Biogeotsenoz tushunchasini 1940-yillarda V.N. Sukachev kiritgan. Vernadskiy biosfera haqidagi ta'limotni yaratgan, Tensli «ekosistema» atamasini, Gekkel esa «ekologiya» atamasini taklif etgan."),
  mc(T.eko, 2, "Quyidagi munosabatlardan qaysi biri mutualizmga (o'zaro foydali simbiozga) misol bo'ladi?",
    ["Termit va uning ichagida yashab, kletchatkani parchalaydigan xivchinlilar", 'Akula va unga yopishib yuruvchi baliq (prilipala)', "Bo'ri va quyon", 'It va burga'],
    "Termit o'zi kletchatkani hazm qila olmaydi: buni ichagidagi xivchinli bir hujayralilar bajaradi, ular esa termitdan boshpana va oziq oladi — ikkala tur ham foyda ko'radi. Akula va prilipala — kommensalizm, bo'ri va quyon — yirtqichlik, it va burga — parazitizm."),
  mc(T.huj, 2, "Diploid xromosoma to'plami 2n = 24 bo'lgan hujayra meyozining birinchi bo'linishi profazasida nechta bivalent hosil bo'ladi?",
    ['12', '24', '48', '6'],
    "Meyoz I profazasida gomologik xromosomalar juft-juft bo'lib yaqinlashadi (konyugatsiya) va bivalentlar hosil qiladi. Har bir bivalent bir juft gomologik xromosomadan iborat, shuning uchun bivalentlar soni $24 : 2 = 12$ ta."),

  // 25–32: qiyin
  mc(T.bot, 3, "Lolaning somatik hujayralarida 24 ta xromosoma (2n = 24) bor. Uning urug'idagi endosperm hujayralarida nechta xromosoma bo'ladi?",
    ['36', '24', '12', '48'],
    "Qo'sh urug'lanishda ikkinchi spermiy (n) diploid markaziy hujayra (2n) bilan qo'shiladi, shuning uchun endosperm triploid (3n) bo'ladi. $n = 12$ bo'lgani uchun endosperm hujayralarida $3 \\cdot 12 = 36$ ta xromosoma bor."),
  mc(T.zoo, 3, "Suvda hamda quruqlikda yashovchilar (amfibiyalar) uchun xos bo'lgan to'g'ri fikrni toping.",
    ["Itbaliq jabra bilan nafas oladi va yuragi ikki kamerali; voyaga yetgan baqa o'pka va teri orqali nafas oladi, yuragi uch kamerali", "Tuxumi qalin qobiq bilan qoplangan, rivojlanishi o'zgarishsiz boradi", "Terisi shox tangachalar bilan qoplangan, faqat o'pka orqali nafas oladi", "Qorinchasida chala to'siq bor va ular issiqqonli"],
    "Amfibiyalar o'zgarish bilan rivojlanadi: baliqsimon lichinka — itbaliq jabra bilan nafas oladi va ikki kamerali yurakka ega. Voyaga yetgan baqa o'pka va nam teri orqali nafas oladi, yuragi uch kamerali; shox tangachalar, qalin qobiqli tuxum va qorinchadagi chala to'siq sudralib yuruvchilarga xos."),
  mc(T.odam, 3, "Qondagi glyukoza miqdorini oshiruvchi gormonlar juftligini toping.",
    ['Glyukagon va adrenalin', 'Insulin va adrenalin', 'Insulin va vazopressin', 'Oksitotsin va prolaktin'],
    "Glyukagon (me'da osti bezi) va adrenalin (buyrak usti bezi) jigardagi glikogenni glyukozaga parchalab, qondagi qand miqdorini oshiradi. Insulin aksincha glyukoza miqdorini kamaytiradi, vazopressin suv qayta so'rilishini, oksitotsin va prolaktin esa tug'ruq va sut ajralishini boshqaradi."),
  mc(T.gen, 3, "A va B genlari bitta xromosomada joylashgan, ular orasidagi masofa 12 morganida (M). $\\frac{AB}{ab}$ genotipli organizm hosil qiladigan gametalarning necha foizi Ab gametalar bo'ladi?",
    ['6 %', '12 %', '44 %', '25 %'],
    "Genlar orasidagi masofa krossingover chastotasiga teng: krossoverli gametalar (Ab va aB) jami 12 %, ularning har biri 6 %. Krossoversiz gametalar (AB va ab) $(100 - 12) : 2 = 44$ % dan bo'ladi; 25 % esa genlar mustaqil irsiylanganda chiqadi."),
  mc(T.gen, 3, "Ranglarni normal ajratadigan ota-onadan daltonik o'g'il tug'ildi. Bu oilada keyingi farzandning daltonik qiz bo'lish ehtimoli qancha?",
    ['0 %', '25 %', '12,5 %', '50 %'],
    "O'g'il X xromosomani onadan oladi, demak ona tashuvchi ($X^DX^d$), ota esa normal ($X^DY$). Qizlar otadan doim $X^D$ oladi, shuning uchun ularning hech biri daltonik bo'lmaydi: daltonik qiz tug'ilish ehtimoli 0 % (qizlarning yarmi faqat tashuvchi bo'ladi)."),
  mc(T.evo, 3, "Odam evolyutsiyasi bosqichlarining darsliklarda keltirilgan an'anaviy ketma-ketligini toping.",
    ["Avstralopitek → mohir odam → tik yuruvchi odam (pitekantrop) → neandertal → kromanyon", "Avstralopitek → tik yuruvchi odam (pitekantrop) → mohir odam → kromanyon → neandertal", "Mohir odam → avstralopitek → neandertal → tik yuruvchi odam (pitekantrop) → kromanyon", "Tik yuruvchi odam (pitekantrop) → avstralopitek → mohir odam → neandertal → kromanyon"],
    "An'anaviy sxemada odamsimon maymunlardan keyin avstralopiteklar, so'ng birinchi mehnat qurollarini yasagan mohir odam (Homo habilis), keyin eng qadimgi odamlar — tik yuruvchi odam (pitekantrop), qadimgi odamlar — neandertallar va nihoyat zamonaviy qiyofadagi odamlar — kromanyonlar keladi. Qolgan variantlarda bosqichlarning o'rni almashtirilgan."),
  mc(T.eko, 3, "Oziq zanjiri: suvo'tlari → dafniyalar → mayda baliqlar → cho'rtan → baliqchi burgut. Ekologik piramida qoidasiga (10 %) ko'ra baliqchi burgutning massasi 3 kg ga ortishi uchun necha kg suvo'tlari kerak?",
    ['30000', '3000', '300000', '300'],
    "Baliqchi burgut zanjirdagi beshinchi trofik daraja, undan suvo'tlarigacha 4 ta o'tish bor. Har bir o'tishda massa 10 marta ko'p kerak: cho'rtan 30 kg, mayda baliqlar 300 kg, dafniyalar 3000 kg, suvo'tlari 30000 kg. 3000 kg — bitta pog'onani tushirib qoldirishdan kelib chiqadigan xato."),
  mc(T.eko, 3, "Quyidagilardan qaysi biri ikkilamchi suksessiyaga misol bo'ladi?",
    ["Yong'indan keyin o'rmon o'rnida o'simliklar jamoasining qayta tiklanishi", "Vulqon lavasi qotgan joyda lishayniklarning o'sa boshlashi", "Yalang'och qoyada yo'sin va lishayniklarning paydo bo'lishi", "Dengizdan yangi ko'tarilgan qum orolida dastlabki o'simliklarning o'rnashishi"],
    "Ikkilamchi suksessiya ilgari jamoa bo'lgan va tuprog'i saqlanib qolgan joyda (yong'in, o'rmon kesilishi, tashlandiq dala) boshlanadi, shuning uchun tezroq boradi. Lava, yalang'och qoya yoki yangi qum orolida jamoa tuproqsiz, noldan shakllanadi — bu birlamchi suksessiya."),

  // 33–35: moslashtirish (mantiqiy fikrlash)
  match(T.huj, 2, "Hujayra turining tavsifini unda ayniqsa ko'p yoki yaxshi rivojlangan organoid bilan moslashtiring.",
    ["Uzluksiz qisqarib, ko'p ATF sarflaydigan yurak mushagi hujayrasi", "Ko'p miqdorda ferment ishlab chiqarib, uni hujayradan chiqaradigan me'da osti bezi hujayrasi", "Bakteriyalarni yutib, ularni hazm qiladigan fagotsit (leykotsit)", "Bargning fotosintezni jadal bajaradigan ustunsimon to'qima hujayrasi"],
    ['Lizosoma', 'Xloroplast', 'Mitoxondriya', 'Golji apparati', 'Hujayra markazi'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    "Ko'p energiya sarflaydigan mushak hujayrasida ATF sintezlovchi mitoxondriyalar ko'p bo'ladi. Ferment chiqaradigan bez hujayrasida sekretni qadoqlab chiqaradigan Golji apparati, fagotsitda yutilgan zarrachalarni parchalovchi lizosomalar, ustunsimon to'qimada esa xloroplastlar ko'p; hujayra markazi bu tavsiflarning birortasiga mos emas."),
  match(T.odam, 2, "Gormon faoliyatining buzilishini u keltirib chiqaradigan kasallik bilan moslashtiring.",
    ["Bolalikda o'sish gormonining yetishmasligi", "Kattalarda qalqonsimon bez gormoni (tiroksin) ning ortiqcha ishlanishi", "Me'da osti bezida insulinning yetarli ishlab chiqarilmasligi", "Bolalikda tiroksinning yetishmasligi"],
    ['Qandli diabet', 'Kretinizm', 'Bazedov kasalligi', 'Pakanalik (nanizm)', 'Gigantizm'],
    { '1': 'D', '2': 'C', '3': 'A', '4': 'B' },
    "Bolalikda o'sish gormoni yetishmasa pakanalik, ortiqcha bo'lsa gigantizm rivojlanadi. Tiroksin ortiqcha ishlansa Bazedov kasalligi, bolalikda yetishmasa kretinizm (o'sish va aqliy rivojlanishning orqada qolishi) kuzatiladi; insulin yetishmasligi qandli diabetga olib keladi."),
  match(T.evo, 3, "Evolyutsion o'zgarish misolini uning yo'li (shakli) bilan moslashtiring.",
    ["Umurtqalilarning ajdodlarida o'pka bilan nafas olishning paydo bo'lishi", "Cho'l sharoitida kaktus barglarining tikanga aylanishi", "Parazit o'simlik — zarpechakda ildiz va barglarning yo'qolishi", "Kapalak va ko'rshapalakda qanotlarning bir-biridan mustaqil ravishda paydo bo'lishi"],
    ['Umumiy degeneratsiya', 'Aromorfoz', 'Idioadaptatsiya', 'Konvergensiya', 'Divergensiya'],
    { '1': 'B', '2': 'C', '3': 'A', '4': 'D' },
    "O'pka bilan nafas olish quruqlikka chiqish imkonini bergan yirik o'zgarish — aromorfoz; kaktus tikanlari muayyan sharoitga xususiy moslanish — idioadaptatsiya. Zarpechakda organlarning yo'qolishi parazitlik bilan bog'liq umumiy degeneratsiya, qarindosh bo'lmagan guruhlarda o'xshash belgilar paydo bo'lishi esa konvergensiya; divergensiya (belgilarning tarqalishi) ortiqcha variant."),

  // 36–40: qisqa javob
  sh(T.odam, 1, "Bolalarda nechta sut tishi bo'ladi? Javobni butun son ko'rinishida yozing.", '20',
    "Bolalarda 20 ta sut tishi bo'ladi: har bir jag'da 4 ta kurak, 2 ta qoziq va 4 ta katta oziq tish. Taxminan 6–7 yoshdan ular 32 ta doimiy tish bilan almasha boshlaydi."),
  sh(T.huj, 2, "Oqsil sintezida 85 ta t-RNK molekulasi ishtirok etdi, ularning har biri bittadan aminokislota olib keldi. Shu oqsilni kodlovchi genning qo'sh zanjirli DNK qismida nechta nukleotid bor? (Stop-kodon va intronlar hisobga olinmasin.) Javobni butun son ko'rinishida yozing.", '510',
    "85 ta t-RNK 85 ta aminokislota olib kelgan, demak oqsil 85 ta aminokislotadan iborat. i-RNK da $85 \\cdot 3 = 255$ ta nukleotid, genning bir zanjirida ham 255 ta, qo'sh zanjirli DNK da esa $255 \\cdot 2 = 510$ ta nukleotid bor."),
  sh(T.gen, 2, "AaBbCc × AaBbCc chatishtirildi (genlar turli xromosomalarda). Avlodda necha xil genotip hosil bo'ladi? Javobni butun son ko'rinishida yozing.", '27',
    "Har bir juft gen bo'yicha Aa × Aa chatishtirishda 3 xil genotip (AA, Aa, aa) hosil bo'ladi. Uch juft gen mustaqil irsiylangani uchun genotiplar soni $3^3 = 27$ ta."),
  sh(T.bot, 3, "Fotosintez natijasida o'simlikda 90 g glyukoza hosil bo'ldi. Bunda necha litr (normal sharoitda) kislorod ajralib chiqqan? Javobni o'nli kasr ko'rinishida yozing.", '67.2',
    "Fotosintezning umumiy tenglamasi: $6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\to \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2$. Glyukoza: $90 : 180 = 0{,}5$ mol, kislorod: $0{,}5 \\cdot 6 = 3$ mol. Hajmi: $3 \\cdot 22{,}4 = 67{,}2$ l."),
  sh(T.gen, 3, "Fenilketonuriya autosom-retsessiv belgi sifatida irsiylanadi. Ota ham, ona ham sog'lom, lekin ikkalasi ham bu kasallik geni bo'yicha geterozigota. Bu oilada tug'iladigan ikki farzandning ikkalasi ham kasal bo'lish ehtimoli necha foiz? Javobni o'nli kasr ko'rinishida yozing.", '6.25',
    "Aa × Aa chatishtirishda kasal (aa) farzand tug'ilish ehtimoli $\\frac{1}{4}$. Har bir tug'ilish mustaqil hodisa bo'lgani uchun ikkala farzandning kasal bo'lish ehtimoli $\\frac{1}{4} \\cdot \\frac{1}{4} = \\frac{1}{16} = 0{,}0625$, ya'ni 6,25 %."),
];

const mock2Block2: SeedQuestion[] = [
  written(T.gen, 30,
    `**41-topshiriq (30 ball). Genetika.**

Qoramolda shoxsizlik (P) shoxlilik (p) ustidan to'liq dominant. Jun rangi chala dominantlik bilan irsiylanadi: RR — qizil, rr — oq, Rr — chipor (qizil-oq aralash). Ikkala gen turli juft autosomalarda joylashgan. Ikkala gen bo'yicha geterozigota (PpRr) bo'lgan shoxsiz chipor buqa xuddi shunday genotipli sigirlar bilan chatishtirildi.

**a)** Buqa necha xil va qanday gametalar hosil qiladi?
**b)** Avlodda necha xil fenotip hosil bo'ladi? Har bir fenotipni va fenotiplar nisbatini yozing.
**c)** Avlodda necha xil genotip hosil bo'ladi?
**d)** Avlodda shoxsiz chipor buzoqlar necha foizni tashkil etadi?
**e)** Avloddagi shoxsiz qizil buzoqlarning qancha qismi ikkala gen bo'yicha gomozigota bo'ladi?

Yechimni to'liq yozing: ota-ona genotiplari, gametalar va har bir belgi bo'yicha ajralishni ko'rsating.`,
    `**Namunaviy yechim.** P: ♀ PpRr (shoxsiz chipor) × ♂ PpRr (shoxsiz chipor).

**a)** Genlar turli xromosomalarda bo'lgani uchun $2^2 = 4$ xil gameta teng ehtimol ($\\frac{1}{4}$ dan) bilan hosil bo'ladi: PR, Pr, pR, pr.

**b)** Har bir belgini alohida ko'ramiz. Shoxlar: Pp × Pp → $\\frac{3}{4}$ shoxsiz (PP, Pp) : $\\frac{1}{4}$ shoxli (pp). Rang (chala dominantlik): Rr × Rr → $\\frac{1}{4}$ qizil (RR) : $\\frac{2}{4}$ chipor (Rr) : $\\frac{1}{4}$ oq (rr). Belgilar mustaqil, shuning uchun ehtimollar ko'paytiriladi va $2 \\cdot 3 = 6$ xil fenotip hosil bo'ladi:

| Fenotip | Ulushi |
|---|---|
| shoxsiz qizil | $\\frac{3}{4} \\cdot \\frac{1}{4} = \\frac{3}{16}$ |
| shoxsiz chipor | $\\frac{3}{4} \\cdot \\frac{2}{4} = \\frac{6}{16}$ |
| shoxsiz oq | $\\frac{3}{16}$ |
| shoxli qizil | $\\frac{1}{16}$ |
| shoxli chipor | $\\frac{2}{16}$ |
| shoxli oq | $\\frac{1}{16}$ |

Nisbat: 3 : 6 : 3 : 1 : 2 : 1 (yig'indisi 16).

**c)** Har bir juft gen bo'yicha 3 xil genotip (PP, Pp, pp va RR, Rr, rr), jami $3 \\cdot 3 = 9$ xil genotip.

**d)** Shoxsiz chipor: $\\frac{6}{16} = 0{,}375$, ya'ni 37,5 %.

**e)** Shoxsiz qizillar: PPRR ($\\frac{1}{16}$) va PpRR ($\\frac{2}{16}$), jami $\\frac{3}{16}$. Ulardan digomozigota PPRR: $\\frac{1}{16} : \\frac{3}{16} = \\frac{1}{3}$ qismi.

**Baholash mezoni (jami 30 ball; M — usul/mulohaza, A — to'g'ri natija):**

| Qism | M | A | Jami |
|---|---|---|---|
| a) mustaqil taqsimlanish asosida 4 xil gameta | 2 | 2 | 4 |
| b) ikki belgi bo'yicha ajralish (3 : 1 va 1 : 2 : 1), ko'paytirish; 6 fenotip va 3 : 6 : 3 : 1 : 2 : 1 | 5 | 5 | 10 |
| c) 9 xil genotip | 2 | 2 | 4 |
| d) 37,5 % | 3 | 3 | 6 |
| e) shoxsiz qizillar ichidan ulush olish; $\\frac{1}{3}$ | 3 | 3 | 6 |

Yechimsiz javob uchun ball berilmaydi; usul to'g'ri, lekin hisobda xato bo'lsa, faqat M ball beriladi.`),
  written(T.huj, 35,
    `**42-topshiriq (35 ball). Moddalar va energiya almashinuvi.**

O'simlik barglarida bir kunda fotosintez natijasida 540 g glyukoza hosil bo'ldi. Hosil bo'lgan glyukozaning $\\frac{1}{3}$ qismi shu o'simlik hujayralarida nafas olish jarayonida to'liq oksidlandi, qolgan qismi kraxmalga aylandi. Hisoblashlarda: $M(\\text{C}_6\\text{H}_{12}\\text{O}_6) = 180$ g/mol, kraxmalning elementar zvenosi $\\text{C}_6\\text{H}_{10}\\text{O}_5$ uchun $M = 162$ g/mol; 1 mol glyukoza to'liq oksidlanganda 2800 kJ energiya ajraladi va 38 mol ATF hosil bo'ladi; 1 mol ATF da 40 kJ energiya to'planadi; gazlar hajmi normal sharoitda.

**a)** Fotosintezda necha mol karbonat angidrid yutilgan va uning hajmi necha litr?
**b)** Fotosintezda necha litr kislorod ajralgan? Bu kislorod qaysi moddadan va fotosintezning qaysi bosqichida hosil bo'ladi?
**c)** Nafas olishda necha mol ATF sintezlangan, ATF da qancha energiya to'plangan va qancha energiya issiqlik sifatida tarqalgan (kJ)? Bunda necha litr kislorod sarflangan?
**d)** Necha gramm kraxmal hosil bo'lgan va bunda necha gramm suv ajralgan?
**e)** Fotosintezning yorug'lik va qorong'ilik bosqichlari xloroplastning qayerida boradi va har birida asosan qanday mahsulotlar hosil bo'ladi?

Barcha hisoblashlarni reaksiya tenglamalari asosida ko'rsating.`,
    `**Namunaviy yechim.**

Fotosintez: $6\\text{CO}_2 + 6\\text{H}_2\\text{O} \\to \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2$. Nafas olish (to'liq oksidlanish): $\\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2 \\to 6\\text{CO}_2 + 6\\text{H}_2\\text{O}$ (+ 38 ATF). Kraxmal hosil bo'lishi: $n\\,\\text{C}_6\\text{H}_{12}\\text{O}_6 \\to (\\text{C}_6\\text{H}_{10}\\text{O}_5)_n + n\\,\\text{H}_2\\text{O}$.

**a)** $n(\\text{glyukoza}) = 540 : 180 = 3$ mol. $n(\\text{CO}_2) = 3 \\cdot 6 = 18$ mol; $V = 18 \\cdot 22{,}4 = 403{,}2$ l.

**b)** $n(\\text{O}_2) = 18$ mol, $V = 403{,}2$ l. Kislorod suvning fotolizi natijasida yorug'lik bosqichida hosil bo'ladi (CO₂ dagi kislorod glyukoza tarkibiga o'tadi).

**c)** Oksidlangan glyukoza: $3 \\cdot \\frac{1}{3} = 1$ mol. ATF: $1 \\cdot 38 = 38$ mol; to'plangan energiya $38 \\cdot 40 = 1520$ kJ; issiqlik: $2800 - 1520 = 1280$ kJ. Sarflangan kislorod: 6 mol, $6 \\cdot 22{,}4 = 134{,}4$ l.

**d)** Kraxmalga 2 mol glyukoza aylangan. Har bir glyukoza qoldig'i bir molekula suv ajratib, $\\text{C}_6\\text{H}_{10}\\text{O}_5$ zvenosiga aylanadi: kraxmal $2 \\cdot 162 = 324$ g, suv $2 \\cdot 18 = 36$ g. Tekshirish: $2 \\cdot 180 = 360 = 324 + 36$ g.

**e)** Yorug'lik bosqichi tilakoidlar (granalar) membranasida boradi: xlorofill yorug'likni yutadi, suv fotolizga uchraydi, O₂ ajraladi, ATF va NADF·H₂ hosil bo'ladi. Qorong'ilik bosqichi (Kalvin sikli) stromada boradi: yorug'lik bosqichidagi ATF va NADF·H₂ hisobiga CO₂ biriktirilib glyukozagacha qaytariladi.

**Baholash mezoni (jami 35 ball; M — usul, A — to'g'ri natija):**

| Qism | M | A | Jami |
|---|---|---|---|
| a) tenglama va mol nisbati; 18 mol, 403,2 l | 4 | 3 | 7 |
| b) 403,2 l; kislorod manbai — suv, yorug'lik bosqichi | 3 | 3 | 6 |
| c) 1 mol glyukoza; 38 mol ATF, 1520 kJ, 1280 kJ, 134,4 l O₂ | 5 | 5 | 10 |
| d) polikondensatsiyada suv ajralishini hisobga olish; 324 g va 36 g | 3 | 3 | 6 |
| e) ikkala bosqich joyi va mahsulotlari | 3 | 3 | 6 |

Faqat javob yozilib, hisob ko'rsatilmasa, ball berilmaydi.`),
  written(T.huj, 10,
    `**43-topshiriq (10 ball). Hujayra bo'linishi va gametogenez.**

Odamning somatik hujayralarida 46 ta xromosoma (2n = 46) bor. Erkak organizmida 25 ta birinchi tartib spermatotsit, ayol organizmida esa 25 ta birinchi tartib ovotsit meyoz bilan bo'linishni to'liq yakunladi.

**a)** Nechta spermatozoid hosil bo'ladi?
**b)** Nechta tuxum hujayra va nechta yo'naltiruvchi (qutb) tanacha hosil bo'ladi?
**c)** Birinchi tartib spermatotsit, ikkinchi tartib spermatotsit va spermatozoidda xromosomalar va DNK molekulalari soni nechta? Irsiy material formulasini (n va c orqali) yozing.
**d)** Bitta spermatozoidda nechta autosoma va nechta jinsiy xromosoma bo'ladi?`,
    `**Namunaviy yechim.**

**a)** Spermatogenezda bitta birinchi tartib spermatotsitdan meyoz natijasida 4 ta spermatida, ulardan 4 ta spermatozoid hosil bo'ladi: $25 \\cdot 4 = 100$ ta spermatozoid.

**b)** Oogenezda bitta birinchi tartib ovotsitdan 1 ta tuxum hujayra va 3 ta yo'naltiruvchi tanacha hosil bo'ladi (sitoplazma notekis taqsimlanadi): 25 ta tuxum hujayra va $25 \\cdot 3 = 75$ ta yo'naltiruvchi tanacha.

**c)** Birinchi tartib spermatotsit (DNK replikatsiyasidan keyin): 2n4c — 46 ta xromosoma, 92 ta DNK molekulasi. Ikkinchi tartib spermatotsit (meyoz I dan keyin): n2c — 23 ta xromosoma, 46 ta DNK molekulasi. Spermatozoid: nc — 23 ta xromosoma, 23 ta DNK molekulasi.

**d)** Spermatozoidda 23 ta xromosoma: 22 ta autosoma va 1 ta jinsiy xromosoma (X yoki Y).

**Baholash mezoni (jami 10 ball):**

| Qism | M | A | Jami |
|---|---|---|---|
| a) bitta spermatotsitdan 4 ta gameta; 100 | 1 | 1 | 2 |
| b) 1 tuxum + 3 yo'naltiruvchi tanacha; 25 va 75 | 1 | 1 | 2 |
| c) uch hujayra uchun formulalar va sonlar (har bir hujayra uchun to'g'ri formula va son) | 2 | 2 | 4 |
| d) 22 autosoma va 1 jinsiy xromosoma (X yoki Y) | 1 | 1 | 2 |`),
];

const tests: SeedTest[] = [
  mock('Biologiya: mock #1', 4101, mock1Block1, mock1Block2),
  mock('Biologiya: mock #2', 4202, mock2Block1, mock2Block2),
];

export default tests;
