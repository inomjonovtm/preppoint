/**
 * Milliy sertifikat — Geografiya: mavzu mashqlari (6 mavzu × 3 qiyinlik × 10 savol, PrepPoint v2).
 * Barcha savollar PrepPoint uchun original yozilgan.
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

void ab;

// ───────────────────────────── Mashq testi yig'uvchisi ─────────────────────────────

/** Nom javoblari: har bir yozuv uchun apostrof shakllari (' ʻ ‘ ’) va apostrofsiz shakli. */
const nm = (...names: string[]): string[] => [
  ...new Set(names.flatMap((n) => [n, n.replace(/'/g, 'ʻ'), n.replace(/'/g, '‘'), n.replace(/'/g, '’'), n.replace(/'/g, '')])),
];

const LABEL: Record<Diff, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const MINUTES: Record<Diff, number> = { 1: 15, 2: 20, 3: 25 };

const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'geografiya',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LABEL[d]})`,
  minutes: MINUTES[d],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

const U = 'Umumiy yer bilimi';
const M = 'Materiklar va okeanlar';
const OT = "O'zbekiston tabiiy geografiyasi";
const OI = "O'zbekiston iqtisodiy geografiyasi";
const J = 'Jahon iqtisodiy geografiyasi';
const K = 'Kartografiya';

// ───────────────────────────── 1. Umumiy yer bilimi ─────────────────────────────

const u1: SeedQuestion[] = [
  mc(U, 1, "Yer o'z o'qi atrofida bir marta to'liq aylanib chiqishi uchun taxminan qancha vaqt ketadi?",
    ['24 soat (bir sutka)', '365 kun', '12 soat', '30 kun'],
    "Yerning o'z o'qi atrofida aylanishi bir sutka — taxminan 24 soat davom etadi. Shu aylanish natijasida kecha va kunduz almashinadi. 365 kun esa Yerning Quyosh atrofida aylanish davri (bir yil)."),
  mc(U, 1, "Litosfera Yerning qaysi qismlarini o'z ichiga oladi?",
    ["Yer po'sti va mantiyaning yuqori qismini", "Faqat Yerning ichki yadrosini", "Yerning havo qobig'ini", "Yerning suv qobig'ini"],
    "Litosfera — Yerning qattiq tosh qobig'i bo'lib, Yer po'sti va mantiyaning eng yuqori qismidan iborat. Havo qobig'i atmosfera, suv qobig'i gidrosfera deb ataladi. Demak, to'g'ri javob — Yer po'sti va mantiyaning yuqori qismi."),
  mc(U, 1, "Atmosferaning Yer yuzasiga eng yaqin, bulutlar hosil bo'ladigan va ob-havo hodisalari ro'y beradigan qatlami qaysi?",
    ['Troposfera', 'Stratosfera', 'Mezosfera', 'Termosfera'],
    "Atmosferaning eng quyi qatlami troposfera bo'lib, havoning asosiy massasi va deyarli barcha suv bug'i shu qatlamda joylashgan. Shuning uchun bulutlar, yog'inlar, shamollar troposferada kuzatiladi. Stratosfera undan yuqorida, ozon qatlami shu yerda joylashgan."),
  mc(U, 1, "Yerdagi chuchuk suvning eng katta zaxirasi qayerda to'plangan?",
    ['Muzliklarda (Antarktida va Grenlandiya muzlari)', 'Daryolarda', "Ko'llarda", 'Atmosferadagi suv bug\'ida'],
    "Yer yuzidagi chuchuk suvning katta qismi (taxminan uchdan ikki qismidan ko'prog'i) muzliklarda, eng avvalo Antarktida va Grenlandiya muz qoplamlarida to'plangan. Daryo va ko'llardagi suv ulushi juda kichik. Demak, eng katta zaxira — muzliklar."),
  mc(U, 1, "Gidrosfera — bu Yerning qaysi qobig'i?",
    ["Suv qobig'i", "Havo qobig'i", "Tosh qobig'i", "Hayot qobig'i"],
    "Gidrosfera (yunoncha «gidro» — suv) Yerning suv qobig'i bo'lib, okean va dengizlar, daryo, ko'l, muzlik va yer osti suvlarini o'z ichiga oladi. Havo qobig'i — atmosfera, tosh qobig'i — litosfera, hayot qobig'i — biosfera."),
  mc(U, 1, 'Ekvatorda yil davomida kunduz va tunning davomiyligi qanday bo\'ladi?',
    ['Deyarli teng — taxminan 12 soatdan', "Yozda kunduz 18 soat, qishda 6 soat", "Yil bo'yi kunduz tundan ancha uzun", 'Yarim yil qutb kuni, yarim yil qutb tuni'],
    "Ekvatorda Quyosh yil bo'yi baland ko'tariladi va kunduz bilan tun deyarli teng — taxminan 12 soatdan bo'ladi. Kun uzunligining keskin o'zgarishi yuqori kengliklarga xos, qutb kuni va tuni esa qutb doiralaridan narida kuzatiladi."),
  mc(U, 1, "Quyidagi tog' jinslaridan qaysi biri magmatik jins hisoblanadi?",
    ['Granit', 'Ohaktosh', 'Marmar', 'Tosh tuz'],
    "Granit magmaning Yer po'sti ichida sekin sovib qotishidan hosil bo'lgan magmatik (otqindi) jins. Ohaktosh va tosh tuz — cho'kindi jinslar, marmar esa ohaktoshning yuqori harorat va bosim ta'sirida o'zgarishidan hosil bo'lgan metamorfik jins."),
  mc(U, 1, 'Shamol qanday yo\'nalishda esadi?',
    ['Yuqori bosimli joydan past bosimli joyga', 'Past bosimli joydan yuqori bosimli joyga', "Har doim shimoldan janubga", "Faqat dengizdan quruqlikka"],
    "Shamol — havoning gorizontal yo'nalishdagi harakati bo'lib, u atmosfera bosimi farqi tufayli vujudga keladi. Havo bosimi yuqori bo'lgan joydan bosim past bo'lgan joyga oqadi. Bosimlar farqi qancha katta bo'lsa, shamol shuncha kuchli bo'ladi."),
  sh(U, 1, "Ekvatorning uzunligi taxminan necha ming km ga teng? Javobni butun son ko'rinishida yozing (ming km da).", '40',
    "Ekvator uzunligi taxminan 40 075 km, ya'ni qariyb 40 ming km. Bu Yer aylanasining eng uzun paralleli. Javob: 40."),
  sh(U, 1, "Tog' etagida havo harorati +20 °C. Troposferada har 1 km ko'tarilganda harorat taxminan 6 °C ga pasayadi deb hisoblab, 2 km balandlikdagi haroratni toping (°C da, butun son).", '8',
    "2 km ko'tarilganda harorat $2 \\cdot 6 = 12$ °C ga pasayadi. Demak, $20 - 12 = 8$. 2 km balandlikda harorat taxminan +8 °C bo'ladi."),
];

const u2: SeedQuestion[] = [
  mc(U, 2, "Shimoliy yarimsharda eng uzun kun (yozgi Quyosh turishi) qaysi sanaga to'g'ri keladi?",
    ['22 iyun', '22 dekabr', '21 mart', '23 sentyabr'],
    "21–22 iyunda Quyosh tushda Shimoliy tropik ustida tik turadi va Shimoliy yarimsharda kun eng uzun bo'ladi — bu yozgi Quyosh turishi. 22 dekabr — qishki Quyosh turishi (eng qisqa kun), 21 mart va 23 sentyabr — tengkunliklar."),
  mc(U, 2, "Bahorgi tengkunlik kuni (21 mart) tush paytida Quyosh qaysi parallel ustida tik (zenitda) turadi?",
    ['Ekvator', 'Shimoliy tropik', 'Janubiy tropik', "Shimoliy qutb doirasi"],
    "Tengkunlik kunlarida (21 mart va 23 sentyabr) Quyosh nurlari tushda ekvatorga tik tushadi. Shuning uchun bu kunlarda butun Yer bo'ylab kunduz va tun deyarli teng bo'ladi. Tropiklar ustida Quyosh faqat quyosh turishi kunlarida tik turadi."),
  mc(U, 2, 'Yerning ichki qatlamlaridan qaysi biri taxminan 2900 km qalinlikka ega?',
    ['Mantiya', "Yer po'sti", 'Tashqi yadro', 'Litosfera'],
    "Yer po'sti ostidan taxminan 2900 km chuqurlikkacha mantiya joylashgan. Yer po'stining qalinligi bor-yo'g'i 5–70 km, litosfera esa 100–200 km atrofida. Shuning uchun 2900 km qalinlikdagi qatlam — mantiya."),
  mc(U, 2, "Tinch okeani seysmik halqasidan tashqari, Yer sharidagi ikkinchi yirik seysmik (zilzila ko'p bo'ladigan) mintaqa qaysi?",
    ["Alp-Himolay (O'rta Yer dengizi — Himolay) mintaqasi", "G'arbiy Sibir tekisligi", "Avstraliyaning markaziy qismi", "Sharqiy Yevropa tekisligi"],
    "Zilzilalarning aksariyati ikki yirik seysmik mintaqaga to'g'ri keladi: Tinch okeani halqasi va Alp-Himolay mintaqasi. Alp-Himolay mintaqasi O'rta Yer dengizidan Kavkaz, Eron va Markaziy Osiyo tog'lari orqali Himolaygacha cho'zilgan; u litosfera plitalari to'qnashadigan yosh tog'lar zonasi. G'arbiy Sibir, Sharqiy Yevropa tekisliklari va Avstraliyaning markazi esa barqaror platformalarda joylashgan."),
  mc(U, 2, "Yil fasllariga qarab yo'nalishini o'zgartiradigan shamollar qanday ataladi?",
    ['Mussonlar', 'Brizlar', 'Passatlar', "G'arbiy shamollar"],
    "Mussonlar yozda okeandan quruqlikka, qishda quruqlikdan okeanga esadi, ya'ni fasliga qarab yo'nalishini o'zgartiradi. Brizlar yo'nalishini sutka davomida (kunduzi va kechasi) o'zgartiradi. Passatlar esa yil bo'yi tropiklardan ekvatorga esadi."),
  mc(U, 2, 'Quyidagi okean oqimlaridan qaysi biri iliq oqim?',
    ['Golfstrim', 'Labrador oqimi', 'Kaliforniya oqimi', 'Peru oqimi'],
    "Golfstrim Meksika qo'ltig'idan boshlanib, Atlantika okeani bo'ylab shimoli-sharqqa iliq suv olib boradigan kuchli iliq oqim. Labrador, Kaliforniya va Peru oqimlari sovuq oqimlar hisoblanadi. Shuning uchun to'g'ri javob — Golfstrim."),
  mc(U, 2, "Sahroi Kabir kabi tropik cho'llar asosan qaysi iqlim mintaqasida joylashgan?",
    ['Tropik', 'Ekvatorial', "Mo'tadil", 'Subarktik'],
    "Tropik iqlim mintaqasida yil bo'yi yuqori bosim hukmron bo'lib, havo pastga tushadi va yog'in juda kam yog'adi. Shuning uchun bu mintaqada Sahroi Kabir, Arabiston, Avstraliya cho'llari kabi ulkan cho'llar hosil bo'lgan. Ekvatorial mintaqa esa sernam."),
  mc(U, 2, "Eng unumdor tuproq — qora tuproq (chernozyom) qaysi tabiat zonasiga xos?",
    ['Dasht (step)', 'Tundra', 'Tayga', "Doimiy nam ekvatorial o'rmon"],
    "Dasht zonasida o't o'simliklari ko'p chirindi qoldiradi, yog'in esa uni yuvib ketmaydi; shu sababli eng unumdor qora tuproqlar hosil bo'ladi. Taygada podzol, tundrada tundra-glyey tuproqlar tarqalgan. Ekvatorial o'rmonlarda tuproq yuvilib ketadi."),
  sh(U, 2, "Dengiz sathida atmosfera bosimi 760 mm sim. ust. Har 10,5 m ko'tarilganda bosim 1 mm ga pasayadi deb hisoblab, 1050 m balandlikdagi bosimni toping (mm sim. ust. da).", '660',
    "1050 m ko'tarilganda bosim $1050 : 10{,}5 = 100$ mm ga pasayadi. Demak, $760 - 100 = 660$. 1050 m balandlikda bosim 660 mm sim. ust. bo'ladi."),
  sh(U, 2, "3 km balandlikdagi tog' cho'qqisida havo harorati −4 °C. Har 1 km da harorat 6 °C ga o'zgaradi deb hisoblab, dengiz sathi balandligidagi (0 m) tog' etagida haroratni toping (°C da).", '14',
    "Pastga tushganda harorat ko'tariladi: 3 km da farq $3 \\cdot 6 = 18$ °C. Demak, $-4 + 18 = 14$. Tog' etagida harorat +14 °C bo'ladi."),
];

const u3: SeedQuestion[] = [
  mc(U, 3, "2500 m balandlikdagi tog' yonbag'rida havo harorati +5 °C. Shu paytda 500 m balandlikdagi vodiyda harorat qancha bo'ladi (har 1 km da 6 °C)?",
    ['+17 °C', '+20 °C', '−7 °C', '+11 °C'],
    "Ikki nuqta orasidagi balandlik farqi $2500 - 500 = 2000$ m, ya'ni 2 km. Pastga tushganda harorat $2 \\cdot 6 = 12$ °C ga ortadi: $5 + 12 = 17$. Vodiyda harorat +17 °C bo'ladi."),
  mc(U, 3, "Yer o'qi orbita tekisligiga 66,5° burchak ostida og'gan. Shunga ko'ra tropiklar qaysi kenglikda joylashgan?",
    ['23,5°', '66,5°', '45°', '33,5°'],
    "Tropiklar — Quyosh tushda tik tura oladigan eng chekka parallellar. Ularning kengligi $90^\\circ - 66{,}5^\\circ = 23{,}5^\\circ$ ga teng. 66,5° esa qutb doiralarining kengligi. Demak, tropiklar 23,5° shimoliy va janubiy kengliklarda joylashgan."),
  mc(U, 3, '22 dekabr kuni quyidagi hududlardan qaysi birida qutb kuni kuzatiladi?',
    ['Janubiy qutb doirasidan janubdagi hududlarda', 'Shimoliy qutb doirasidan shimoldagi hududlarda', 'Ekvator atrofida', 'Shimoliy tropikda'],
    "22 dekabrda Janubiy yarimsharda yoz boshlanadi va Quyosh Janubiy tropik ustida tik turadi. Bu kuni Janubiy qutb doirasidan janubda Quyosh botmaydi — qutb kuni, Shimoliy qutb doirasidan shimolda esa qutb tuni bo'ladi. Ekvatorda kun va tun teng."),
  mc(U, 3, "Tinch okeanining «Olov halqasi»da vulqon va zilzilalar ko'p bo'lishining asosiy sababi nima?",
    ["Bu hudud litosfera plitalarining chegaralarida, plitalar to'qnashadigan zonada joylashgan", "Okean suvi juda iliq bo'lgani", "Bu hudud litosfera plitalarining markaziy qismida joylashgani", "Muzliklarning tez erishi"],
    "Vulqonlar va zilzilalar asosan litosfera plitalarining chegaralarida — plitalar to'qnashadigan, bir-birining ostiga kirib boradigan joylarda ro'y beradi. Tinch okeani atrofida okean plitalari materik plitalari ostiga botib kiradi. Plitalarning markaziy qismlari esa nisbatan barqaror."),
  mc(U, 3, "Okean tipidagi Yer po'sti materik tipidagi po'stdan qanday farq qiladi?",
    ["Yupqaroq va unda granit qatlami bo'lmaydi", "Qalinroq va granit qatlami bor", "Faqat cho'kindi jinslardan iborat", "Qalinligi 70 km gacha yetadi"],
    "Okean po'stining qalinligi 5–10 km atrofida bo'lib, u cho'kindi va bazalt qatlamlaridan iborat — granit qatlami yo'q. Materik po'sti esa qalinroq (tog'lar ostida 70 km gacha) va cho'kindi, granit, bazalt qatlamlariga ega. Demak, okean po'sti yupqaroq va granitsiz."),
  mc(U, 3, "Shimoliy yarimsharda passat shamollari qaysi tomondan esadi?",
    ['Shimoli-sharqdan', 'Janubi-sharqdan', "Shimoli-g'arbdan", "Janubi-g'arbdan"],
    "Passatlar tropik yuqori bosim mintaqasidan ekvatorga esadi, ya'ni Shimoliy yarimsharda shimoldan janubga yo'naladi. Yerning aylanishi ta'sirida Shimoliy yarimsharda harakatlanayotgan havo o'ngga og'adi, shuning uchun passatlar shimoli-sharqdan esadi. Janubiy yarimsharda esa ular janubi-sharqdan esadi."),
  mc(U, 3, "Havo harorati ko'tarilib, undagi suv bug'ining miqdori o'zgarmasa, nisbiy namlik qanday o'zgaradi?",
    ['Kamayadi', 'Ortadi', "O'zgarmaydi", 'Avval ortib, keyin kamayadi'],
    "Nisbiy namlik — havodagi suv bug'i miqdorining shu haroratda havo sig'dira oladigan eng ko'p miqdorga nisbati. Harorat ko'tarilganda havo ko'proq bug' sig'dira oladi, bug' miqdori esa o'zgarmagan. Shuning uchun nisbat, ya'ni nisbiy namlik kamayadi."),
  mc(U, 3, "Tog'larda balandlik mintaqalari (poyaslari) soni asosan nimaga bog'liq?",
    ["Tog'ning balandligi va uning qaysi kenglikda joylashganiga", "Faqat tog' jinslarining tarkibiga", "Faqat okeandan uzoqligiga", "Tog'ning yoshiga"],
    "Balandlik mintaqalari tog' etagidagi tabiat zonasidan boshlanadi, shuning uchun ular soni tog'ning kenglikdagi o'rniga bog'liq. Tog' qancha baland va ekvatorga qancha yaqin bo'lsa, mintaqalar shuncha ko'p bo'ladi. Masalan, ekvator yaqinidagi baland And tog'larida mintaqalar ko'p, qutb atrofidagi tog'larda kam."),
  sh(U, 3, "Tog' etagida barometr 750 mm sim. ust. ni, cho'qqisida 610 mm sim. ust. ni ko'rsatdi. Har 10,5 m ko'tarilganda bosim 1 mm ga pasayadi deb hisoblab, tog'ning nisbiy balandligini toping (m da).", '1470',
    "Bosim farqi $750 - 610 = 140$ mm. Har 1 mm farq 10,5 m balandlikka mos keladi: $140 \\cdot 10{,}5 = 1470$. Tog'ning nisbiy balandligi 1470 m."),
  sh(U, 3, "Yer yuzasida havo harorati +18 °C bo'lganda, samolyot bortidagi asbob tashqi havo haroratini −30 °C deb ko'rsatdi. Har 1 km da harorat 6 °C ga pasayadi deb hisoblab, samolyot uchayotgan balandlikni toping (km da).", '8',
    "Harorat farqi $18 - (-30) = 48$ °C. Har 1 km da 6 °C pasaysa, balandlik $48 : 6 = 8$ km. Samolyot taxminan 8 km balandlikda uchmoqda."),
];

// ───────────────────────────── 2. Materiklar va okeanlar ─────────────────────────────

const m1: SeedQuestion[] = [
  mc(M, 1, 'Maydoni bo\'yicha eng katta materik qaysi?',
    ['Yevrosiyo', 'Afrika', 'Shimoliy Amerika', 'Antarktida'],
    "Yevrosiyo — Yerdagi eng katta materik (orollari bilan taxminan 54 mln km²). U ikki qit'a — Yevropa va Osiyoni o'z ichiga oladi. Ikkinchi o'rinda Afrika turadi."),
  mc(M, 1, 'Eng katta va eng chuqur okean qaysi?',
    ['Tinch okeani', 'Atlantika okeani', 'Hind okeani', 'Shimoliy Muz okeani'],
    "Tinch okeani maydoni bo'yicha ham, chuqurligi bo'yicha ham eng katta okean: u Yer yuzasining qariyb uchdan bir qismini egallaydi. Eng chuqur joy — Mariana botig'i ham shu okeanda. Ikkinchi o'rinda Atlantika okeani turadi."),
  mc(M, 1, "Dunyodagi eng baland cho'qqi — Jomolungma (Everest) qaysi tog' tizimida joylashgan?",
    ['Himolay', 'And', 'Alp', 'Kordilyera'],
    "Jomolungma (taxminan 8848 m) Yevrosiyodagi Himolay tog'larida, Nepal va Xitoy chegarasida joylashgan. And tog'lari Janubiy Amerikada, Kordilyera Shimoliy Amerikada, Alp esa Yevropada joylashgan."),
  mc(M, 1, 'Maydoni bo\'yicha eng kichik materik qaysi?',
    ['Avstraliya', 'Antarktida', 'Janubiy Amerika', 'Afrika'],
    "Avstraliya materigining maydoni taxminan 7,7 mln km² bo'lib, u eng kichik materik hisoblanadi. Antarktida undan ancha katta (taxminan 14 mln km²). Demak, to'g'ri javob — Avstraliya."),
  mc(M, 1, "Dunyodagi eng katta issiq cho'l — Sahroi Kabir qaysi materikda joylashgan?",
    ['Afrika', 'Avstraliya', 'Janubiy Amerika', 'Yevrosiyo'],
    "Sahroi Kabir (Sahara) Afrikaning shimoliy qismini egallagan, maydoni bo'yicha dunyodagi eng katta issiq cho'l. U tropik iqlim mintaqasida joylashgan. Avstraliyada Katta Qumli cho'l, Janubiy Amerikada Atakama cho'li bor."),
  mc(M, 1, 'Ekvator ham, nolinchi (Grinvich) meridian ham kesib o\'tadigan materik qaysi?',
    ['Afrika', 'Janubiy Amerika', 'Avstraliya', 'Shimoliy Amerika'],
    "Afrikani ekvator taxminan o'rtasidan, nolinchi meridian esa g'arbiy qismidan kesib o'tadi. Janubiy Amerikani faqat ekvator kesib o'tadi, Avstraliya va Shimoliy Amerikani esa ikkalasi ham kesmaydi. Demak, to'g'ri javob — Afrika."),
  mc(M, 1, "Butun bir materikni egallagan yagona davlat qaysi?",
    ['Avstraliya', 'Braziliya', 'Kanada', 'Hindiston'],
    "Avstraliya Ittifoqi Avstraliya materigini to'liq egallagan yagona davlat. Braziliya, Kanada va Hindiston o'z materiklarida boshqa davlatlar bilan chegaradosh. Shuning uchun javob — Avstraliya."),
  mc(M, 1, "Deyarli butunlay muz bilan qoplangan, doimiy aholisi bo'lmagan materik qaysi?",
    ['Antarktida', 'Avstraliya', 'Shimoliy Amerika', 'Yevrosiyo'],
    "Antarktida Janubiy qutb atrofida joylashgan, qalin muz qoplami bilan qoplangan materik. Unda faqat ilmiy stansiyalarda vaqtincha ishlovchi tadqiqotchilar yashaydi, doimiy aholi yo'q. Yerdagi eng past harorat ham shu materikda qayd etilgan."),
  sh(M, 1, "Yer yuzida nechta materik bor? Javobni butun son ko'rinishida yozing.", '6',
    "Yer yuzida 6 ta materik bor: Yevrosiyo, Afrika, Shimoliy Amerika, Janubiy Amerika, Antarktida va Avstraliya. Qit'alar esa 6 ta (Yevropa, Osiyo, Afrika, Amerika, Avstraliya, Antarktida) deb hisoblanadi. Javob: 6."),
  sh(M, 1, "Dunyodagi eng chuqur joy — Mariana botig'i qaysi okeanda joylashgan? Javobni okean nomi bilan yozing.", nm('Tinch', 'Tinch okeani', 'Tinch okean', 'Tinch okeanida', 'Tinch okeanda'),
    "Mariana botig'i Tinch okeanining g'arbiy qismida, Mariana orollari yaqinida joylashgan. Uning chuqurligi taxminan 11 km bo'lib, bu Dunyo okeanidagi eng chuqur joy. Javob: Tinch okeani."),
];

const m2: SeedQuestion[] = [
  mc(M, 2, "Ko'pchilik darsliklarga ko'ra dunyodagi eng uzun daryo qaysi?",
    ['Nil', 'Missisipi', 'Yangtszi', 'Kongo'],
    "Nil daryosi (taxminan 6650 km) Afrikada oqib, O'rta dengizga quyiladi va ko'pchilik darsliklarda dunyodagi eng uzun daryo deb ko'rsatiladi. Yangtszi Yevrosiyodagi, Missisipi Shimoliy Amerikadagi eng uzun daryolardan, lekin ular Nildan qisqa."),
  mc(M, 2, "Suvining ko'pligi (sersuvligi) va havzasining maydoni bo'yicha dunyoda birinchi o'rinda turadigan daryo qaysi?",
    ['Amazonka', 'Nil', 'Kongo', 'Ob'],
    "Amazonka Janubiy Amerikaning ekvatorial qismida oqadi va ko'p yog'in tufayli dunyodagi eng sersuv daryo hisoblanadi; havzasi ham eng katta. Ikkinchi o'rinda Afrikadagi Kongo turadi. Nil uzun bo'lsa-da, sersuvligi Amazonkadan bir necha barobar kam."),
  mc(M, 2, "Dunyodagi eng chuqur ko'l qaysi?",
    ['Baykal', 'Tanganika', 'Kaspiy', 'Viktoriya'],
    "Baykal ko'li (Yevrosiyo, Sharqiy Sibir) chuqurligi 1600 m dan ortiq bo'lgan dunyodagi eng chuqur ko'l. U yer po'sti yorig'ida hosil bo'lgan. Ikkinchi o'rinda Afrikadagi Tanganika ko'li turadi."),
  mc(M, 2, "Maydoni bo'yicha dunyodagi eng katta ko'l qaysi?",
    ["Kaspiy dengizi (ko'li)", 'Baykal', "Yuqori ko'l", 'Viktoriya'],
    "Kaspiy dengizi aslida okean bilan tutashmagan berk ko'l bo'lib, maydoni bo'yicha dunyodagi eng katta ko'l hisoblanadi. Uning suvi sho'r bo'lgani va katta bo'lgani uchun dengiz deb ataladi. Shimoliy Amerikadagi Yuqori ko'l eng katta chuchuk suvli ko'llardan biri."),
  mc(M, 2, "Quruqlikdagi eng past joy qayerda joylashgan?",
    ["O'lik dengiz sohilida (Yevrosiyo)", 'Kaspiy dengizi sohilida', "Eyr ko'lida (Avstraliya)", "O'lim vodiysida (Shimoliy Amerika)"],
    "O'lik dengiz sohili dengiz sathidan 400 m dan ham ko'proq pastda joylashgan bo'lib, quruqlikdagi eng past joy hisoblanadi. Kaspiy sathi taxminan −28 m, Eyr ko'li −15 m atrofida, O'lim vodiysi −86 m. Demak, eng past joy — O'lik dengiz sohili."),
  mc(M, 2, "1492-yilda Atlantika okeanini kesib o'tib, yevropaliklar uchun Amerikani kashf etgan sayyoh kim?",
    ['Xristofor Kolumb', 'Vasko da Gama', 'Fernan Magellan', 'Jeyms Kuk'],
    "Xristofor Kolumb 1492-yilda Ispaniya qiroli xizmatida g'arbga suzib, Bagama orollariga yetib keldi va yevropaliklar uchun Amerikani kashf etdi. Vasko da Gama Hindistonga dengiz yo'lini ochgan, Magellan ekspeditsiyasi birinchi dunyo bo'ylab sayohatni amalga oshirgan."),
  mc(M, 2, "Antarktida 1820-yilda kimlar boshchiligidagi ekspeditsiya tomonidan kashf etilgan?",
    ['F. Bellinsgauzen va M. Lazarev', 'R. Amundsen va R. Skott', 'J. Kuk va A. Tasman', 'X. Kolumb va A. Vespuchchi'],
    "1820-yilda F. Bellinsgauzen va M. Lazarev boshchiligidagi rus ekspeditsiyasi Antarktida qirg'oqlariga yaqinlashib, oltinchi materikni kashf etdi. Amundsen va Skott esa 1911–1912-yillarda Janubiy qutbga yetib borgan."),
  mc(M, 2, "Afrikaning eng baland nuqtasi qaysi?",
    ['Kilimanjaro vulqoni', 'Keniya tog\'i', 'Akonkagua', 'Elbrus'],
    "Afrikaning eng baland nuqtasi — Kilimanjaro so'nmagan vulqoni (taxminan 5895 m), u Tanzaniyada joylashgan. Keniya tog'i ikkinchi o'rinda. Akonkagua Janubiy Amerikaning, Elbrus esa Kavkazning eng baland cho'qqisi."),
  sh(M, 2, "Janubiy Amerikaning eng baland cho'qqisi Akonkagua qaysi tog' tizimida joylashgan? Javobni tog' tizimi nomi bilan yozing.", nm('And', 'And tog\'lari', 'Andlar', 'And tog\'i', 'Anda', 'Andes'),
    "Akonkagua (taxminan 6960 m) Argentinada, And tog'larida joylashgan. And tog'lari Janubiy Amerikaning g'arbiy chekkasi bo'ylab cho'zilgan, dunyodagi eng uzun quruqlik tog' tizimi. Javob: And tog'lari."),
  sh(M, 2, "Aholi yashaydigan materiklar ichida eng quruq (yog'in eng kam yog'adigan) materik qaysi?", nm('Avstraliya', 'Australia', 'Avstraliya materigi'),
    "Avstraliya materigining katta qismini tropik cho'l va chala cho'llar egallaydi, o'rtacha yillik yog'in juda kam. Shuning uchun u aholi yashaydigan materiklar ichida eng quruq hisoblanadi. Javob: Avstraliya."),
];

const m3: SeedQuestion[] = [
  mc(M, 3, "Yevrosiyoning eng shimoliy materik nuqtasi qaysi?",
    ['Chelyuskin burni', 'Dejnev burni', 'Piay burni', 'Roka burni'],
    "Yevrosiyoning eng shimoliy nuqtasi — Taymir yarim orolidagi Chelyuskin burni. Dejnev burni — eng sharqiy, Piay burni (Malakka yarim oroli) — eng janubiy, Roka burni (Pireney yarim oroli) — eng g'arbiy nuqta. Demak, javob — Chelyuskin burni."),
  mc(M, 3, "Afrikaning eng janubiy nuqtasi qaysi?",
    ['Igna burni', 'Yaxshi Umid burni', 'Ras-Hafun burni', 'Almadi burni'],
    "Afrikaning eng janubiy nuqtasi — Igna burni. Yaxshi Umid burni mashhur bo'lsa-da, u Igna burnidan biroz g'arbda va shimolroqda joylashgan. Ras-Hafun — eng sharqiy, Almadi — eng g'arbiy nuqta."),
  mc(M, 3, "To'rtala okean (Tinch, Atlantika, Hind, Shimoliy Muz) suvlari bilan yuviladigan yagona materik qaysi?",
    ['Yevrosiyo', 'Shimoliy Amerika', 'Afrika', 'Antarktida'],
    "Yevrosiyo shimoldan Shimoliy Muz okeani, g'arbdan Atlantika, sharqdan Tinch, janubdan Hind okeani bilan yuviladi. Shimoliy Amerika uchta okean (Hind okeanisiz), Afrika ikki okean bilan yuviladi. Demak, javob — Yevrosiyo."),
  mc(M, 3, "Doimiy nam ekvatorial o'rmonlar (selva) eng katta maydonni egallagan hudud qaysi?",
    ['Amazonka pasttekisligi', 'Kongo daryosi havzasi', 'Missisipi pasttekisligi', "G'arbiy Sibir tekisligi"],
    "Janubiy Amerikadagi Amazonka pasttekisligi ekvator yaqinida joylashgan va dunyodagi eng katta doimiy nam ekvatorial o'rmonlar (selva) maydoniga ega. Kongo havzasi ikkinchi o'rinda. Missisipi va G'arbiy Sibir mo'tadil mintaqada joylashgan."),
  mc(M, 3, "Maydoni bo'yicha eng kichik va o'rtacha chuqurligi eng kam okean qaysi?",
    ['Shimoliy Muz okeani', 'Hind okeani', 'Atlantika okeani', 'Tinch okeani'],
    "Shimoliy Muz okeani to'rt okean ichida eng kichigi va eng sayozi: uning katta qismini keng materik sayozligi (shelf) egallaydi. U yilning ko'p qismida muz bilan qoplangan. Eng katta va eng chuquri esa Tinch okeani."),
  mc(M, 3, "1497–1498-yillarda Afrikani janubdan aylanib o'tib, Yevropadan Hindistonga dengiz yo'lini birinchi bo'lib ochgan sayyoh kim?",
    ['Vasko da Gama', 'Bartolomeu Dias', 'Xristofor Kolumb', 'Fernan Magellan'],
    "Vasko da Gama 1497–1498-yillarda Afrikani aylanib o'tib Hindistonga yetib bordi va Yevropadan Hindistonga dengiz yo'lini ochdi. Bartolomeu Dias 1488-yilda Afrikaning janubiy uchiga yetgan, lekin Hindistongacha bormagan. Kolumb esa g'arbga suzib Amerikaga borgan."),
  mc(M, 3, "Shimoliy yarimsharning «sovuq qutbi» (Oymyakon, Verxoyansk) qaysi materikda joylashgan?",
    ['Yevrosiyo', 'Shimoliy Amerika', 'Antarktida', 'Avstraliya'],
    "Oymyakon va Verxoyansk Yevrosiyoning shimoli-sharqida, Sharqiy Sibirda joylashgan; bu yerda qishda harorat −60 °C dan ham pastga tushadi. Ular Shimoliy yarimsharning «sovuq qutbi» deb ataladi. Antarktida esa Janubiy yarimsharda, butun Yerning sovuq qutbi."),
  mc(M, 3, "Yevrosiyoning sharqiy qirg'oqlarida (Xitoy sharqi, Uzoq Sharq) yozda ko'p yog'in keltiradigan shamollar qanday ataladi?",
    ['Mussonlar', 'Passatlar', "G'arbiy shamollar", 'Brizlar'],
    "Yozda materik kuchli isib, ustida past bosim hosil bo'ladi va Tinch okeanidan nam havo quruqlikka esadi — bu yozgi musson. Qishda esa quruqlikdan okeanga sovuq va quruq musson esadi. Shuning uchun sharqiy qirg'oqlarda mussonli iqlim shakllangan."),
  sh(M, 3, "Jomolungmaning balandligi taxminan 8,8 km, Mariana botig'ining chuqurligi taxminan 11 km. Yer yuzasidagi eng baland va eng past nuqtalar orasidagi balandlik farqini toping (km da, butun songacha yaxlitlang).", '20',
    "Cho'qqi dengiz sathidan 8,8 km yuqorida, botiq tubi 11 km pastda, shuning uchun farq $8{,}8 + 11 = 19{,}8$ km. Butun songacha yaxlitlasak, 20 km chiqadi."),
  sh(M, 3, "Maydoni bo'yicha dunyodagi eng katta orol qaysi? Javobni orol nomi bilan yozing.", nm('Grenlandiya', 'Grenlandiya oroli', 'Greenland', 'Grenlandiya orol'),
    "Grenlandiya (taxminan 2,2 mln km²) dunyodagi eng katta orol. U Shimoliy Amerika yaqinida joylashgan va asosan qalin muz bilan qoplangan. Avstraliya undan katta bo'lsa-da, orol emas, materik hisoblanadi."),
];

// ───────────────────────────── 3. O'zbekiston tabiiy geografiyasi ─────────────────────────────

const ot1: SeedQuestion[] = [
  mc(OT, 1, "O'zbekiston Respublikasining maydoni qancha?",
    ['448,9 ming km²', '2724,9 ming km²', '143,1 ming km²', '199,9 ming km²'],
    "O'zbekistonning maydoni 448,9 ming km². 2724,9 ming km² — Qozog'iston, 199,9 ming km² — Qirg'iziston, 143,1 ming km² — Tojikiston maydoni. Demak, to'g'ri javob — 448,9 ming km²."),
  mc(OT, 1, "O'zbekistonning eng baland nuqtasi qaysi?",
    ["Hazrat Sulton cho'qqisi", "Adelung cho'qqisi", "Katta Chimyon cho'qqisi", "Beshtor cho'qqisi"],
    "O'zbekistonning eng baland nuqtasi — Hisor tizmasidagi Hazrat Sulton cho'qqisi (4643 m), u Surxondaryo viloyatida, Tojikiston chegarasida joylashgan. Adelung cho'qqisi (Pskem tizmasi) Toshkent viloyatining eng baland nuqtasi, Katta Chimyon esa Chotqol tizmasidagi mashhur cho'qqi."),
  mc(OT, 1, "Qizilqum cho'llarida keng tarqalgan, qumni mustahkamlaydigan daraxtsimon o'simlik qaysi?",
    ['Saksovul', 'Archa', "Yong'oq", 'Tol'],
    "Saksovul qurg'oqchilikka chidamli, ildizi chuqur ketadigan cho'l daraxti bo'lib, qumlarni ko'chishdan saqlaydi. Archa tog' yonbag'irlarida, yong'oq tog' o'rmonlarida, tol esa suv bo'yida o'sadi. Demak, cho'l o'simligi — saksovul."),
  mc(OT, 1, "Quyidagi davlatlardan qaysi biri O'zbekiston bilan chegaradosh emas?",
    ['Xitoy', "Afg'oniston", 'Turkmaniston', "Qirg'iziston"],
    "O'zbekiston beshta davlat bilan chegaradosh: Qozog'iston, Qirg'iziston, Tojikiston, Afg'oniston va Turkmaniston. Xitoy bilan umumiy chegara yo'q — u Qirg'iziston va Tojikiston orqali ajralib turadi."),
  mc(OT, 1, "Qizilqum cho'li qaysi daryolar oralig'ida joylashgan?",
    ['Amudaryo va Sirdaryo', 'Zarafshon va Qashqadaryo', 'Chirchiq va Ohangaron', 'Norin va Qoradaryo'],
    "Qizilqum Amudaryo va Sirdaryo oralig'idagi ulkan cho'l bo'lib, Turon pasttekisligining bir qismi hisoblanadi. U O'zbekiston, Qozog'iston va Turkmaniston hududlarida joylashgan. Qolgan juftliklar kichikroq daryolar."),
  mc(OT, 1, "Sirdaryo qaysi daryolarning qo'shilishidan hosil bo'ladi?",
    ['Norin va Qoradaryo', 'Panj va Vaxsh', 'Chirchiq va Ohangaron', "Zarafshon va Mag'iyon"],
    "Sirdaryo Farg'ona vodiysining sharqida Norin va Qoradaryoning qo'shilishidan hosil bo'ladi. Panj va Vaxsh qo'shilishidan esa Amudaryo hosil bo'ladi. Chirchiq va Ohangaron — Sirdaryoning o'ng irmoqlari."),
  mc(OT, 1, "Chorvoq suv ombori qaysi daryoda qurilgan?",
    ['Chirchiq', 'Zarafshon', 'Amudaryo', 'Qashqadaryo'],
    "Chorvoq suv ombori Toshkent viloyatining Bo'stonliq tumanida, Chirchiq daryosining yuqori oqimida qurilgan. U Pskem va Chotqol daryolari qo'shiladigan joyda joylashgan. Suv ombori sug'orish, elektr energiyasi olish va dam olish uchun xizmat qiladi."),
  mc(OT, 1, "O'zbekistonning iqlimi qanday iqlim hisoblanadi?",
    ['Keskin kontinental', "Mo'tadil dengiz", 'Musson', 'Ekvatorial'],
    "O'zbekiston okeanlardan juda uzoqda, Yevrosiyo ichkarisida joylashgan. Shuning uchun yozi issiq va quruq, qishi nisbatan sovuq, yog'in kam, harorat farqlari katta — iqlim keskin kontinental. Dengiz va musson iqlimi okean bo'yidagi hududlarga xos."),
  sh(OT, 1, "O'zbekiston nechta davlat bilan chegaradosh? Javobni butun son ko'rinishida yozing.", '5',
    "O'zbekiston Qozog'iston, Qirg'iziston, Tojikiston, Afg'oniston va Turkmaniston bilan chegaradosh. Bu davlatlarning hech biri dengizga chiqa olmaydi. Javob: 5."),
  sh(OT, 1, "O'zbekistondagi eng uzun va eng sersuv daryo qaysi? Javobni daryo nomi bilan yozing.", nm('Amudaryo', 'Amu daryo', 'Amudarya', 'Amu-Darya', 'Amu-daryo'),
    "Amudaryo Panj va Vaxsh daryolarining qo'shilishidan hosil bo'lib, O'rta Osiyodagi eng sersuv daryo hisoblanadi. U O'zbekistonning janubiy chegarasi bo'ylab oqib, Orol dengizi tomon yo'naladi. Javob: Amudaryo."),
];

const ot2: SeedQuestion[] = [
  mc(OT, 2, "Hazrat Sulton cho'qqisi qaysi tog' tizmasida joylashgan?",
    ['Hisor tizmasi', 'Turkiston tizmasi', 'Zarafshon tizmasi', 'Chotqol tizmasi'],
    "Hazrat Sulton cho'qqisi (4643 m) Hisor tizmasida, Surxondaryo viloyati bilan Tojikiston chegarasida joylashgan. Hisor tizmasi Pomir-Oloy tog' tizimiga kiradi. Turkiston va Zarafshon tizmalari undan shimolroqda, Chotqol esa Tyan-Shan tizimida."),
  mc(OT, 2, "Quyidagi tizmalardan qaysi biri Tyan-Shan tog' tizimiga kiradi?",
    ['Chotqol tizmasi', 'Hisor tizmasi', 'Zarafshon tizmasi', 'Turkiston tizmasi'],
    "O'zbekistondagi tog'lar ikki tizimga bo'linadi: Tyan-Shan (Chotqol, Qurama, Pskem, Ugom tizmalari) va Pomir-Oloy (Turkiston, Zarafshon, Hisor tizmalari). Shuning uchun Tyan-Shanga Chotqol tizmasi kiradi. Qolgan uchtasi Pomir-Oloy tizimiga mansub."),
  mc(OT, 2, "Ustyurt platosi O'zbekistonning qaysi qismida joylashgan?",
    ["Qoraqalpog'iston Respublikasining g'arbida, Orol va Kaspiy dengizlari oralig'ida", "Farg'ona vodiysida", 'Surxondaryo viloyatining janubida', 'Toshkent viloyatining tog\'li qismida'],
    "Ustyurt — Qoraqalpog'iston Respublikasining g'arbiy qismini egallagan, Orol va Kaspiy dengizlari oralig'idagi baland tekislik (plato). Uning chekkalari tik jarliklar — chinklar bilan tugaydi. Iqlimi juda quruq, cho'l o'simliklari tarqalgan."),
  mc(OT, 2, "Tuyamo'yin suv ombori qaysi daryoda qurilgan?",
    ['Amudaryo', 'Sirdaryo', 'Zarafshon', 'Chirchiq'],
    "Tuyamo'yin suv ombori Amudaryoning quyi oqimida, Xorazm viloyati va Qoraqalpog'iston yaqinida qurilgan. U Xorazm va Qoraqalpog'iston yerlarini sug'orish hamda ichimlik suvi bilan ta'minlashda muhim ahamiyatga ega. Chirchiqda esa Chorvoq suv ombori bor."),
  mc(OT, 2, "Zomin qo'riqxonasi qaysi viloyatda joylashgan?",
    ['Jizzax viloyati', 'Samarqand viloyati', 'Qashqadaryo viloyati', 'Namangan viloyati'],
    "Zomin qo'riqxonasi Jizzax viloyatining Zomin tumanida, Turkiston tizmasining shimoliy yonbag'rida joylashgan. Unda archa o'rmonlari va tog' hayvonlari muhofaza qilinadi. Yonida Zomin milliy bog'i ham bor."),
  mc(OT, 2, "Zarafshon daryosining suvi hozirgi vaqtda qayerga yetib boradi?",
    ["Amudaryoga yetib bormay, Buxoro va Qorako'l vohalarida sug'orishga sarflanib tugaydi", "Orol dengiziga quyiladi", "Sirdaryoga quyiladi", "Aydar ko'liga quyiladi"],
    "Zarafshon Tojikistondagi muzliklardan boshlanib, Samarqand, Navoiy va Buxoro viloyatlari orqali oqadi. Uning suvi deyarli butunlay sug'orishga sarflanadi va Amudaryoga yetib bormaydi. Shuning uchun Zarafshon Buxoro va Qorako'l vohalarida tugaydi."),
  mc(OT, 2, "Aydar-Arnasoy ko'llar tizimi qanday hosil bo'lgan?",
    ["Chordara suv omboridan tashlangan ortiqcha Sirdaryo suvlari Arnasoy botig'iga oqizilishidan", "Zarafshon daryosining to'g'on bilan to'silishidan", "Amudaryoning eski o'zani qayta suvga to'lishidan", "Tog' muzliklarining erishidan tabiiy ravishda"],
    "1969-yilda Sirdaryo juda sersuv bo'lgan yili Chordara suv omboridan ortiqcha suv Arnasoy botig'iga tashlandi. Natijada Aydarko'l va unga tutash ko'llardan iborat Aydar-Arnasoy ko'llar tizimi hosil bo'ldi. Demak, bu ko'llar inson faoliyati natijasida paydo bo'lgan."),
  mc(OT, 2, "Tog' oldi tekisliklari va adirlarda keng tarqalgan, sug'oriladigan dehqonchilikda asosiy o'rin tutadigan tuproq qaysi?",
    ["Bo'z tuproq", 'Qora tuproq', 'Podzol tuproq', 'Tundra-glyey tuproq'],
    "O'zbekistonning tog' oldi tekisliklari va adirlarida bo'z tuproqlar tarqalgan; ular sug'orilganda yuqori hosil beradi. Qora tuproq dasht zonasiga, podzol taygaga, tundra-glyey tuproq esa tundraga xos. Demak, javob — bo'z tuproq."),
  sh(OT, 2, "O'zbekistonning eng past nuqtasi — Mingbuloq botig'i dengiz sathidan necha metr pastda joylashgan? Javobni musbat butun son ko'rinishida yozing (m da).", ['12', '-12'],
    "Mingbuloq botig'i Navoiy viloyatida, Qizilqumda joylashgan bo'lib, uning eng past joyi dengiz sathidan 12 m pastda (−12 m). Bu O'zbekistonning eng past nuqtasi. Javob: 12."),
  sh(OT, 2, "Chotqol tizmasining janubi-g'arbiy davomi bo'lib, Ohangaron vodiysini Farg'ona vodiysidan ajratib turadigan tizma qaysi? Javobni tizma nomi bilan yozing.", nm('Qurama', 'Qurama tizmasi', 'Kurama', 'Kurama tizmasi', 'Qurama tog\'lari'),
    "Qurama tizmasi Chotqol tizmasidan janubi-g'arbga cho'zilgan va Tyan-Shan tog' tizimiga kiradi. U Ohangaron vodiysini janubi-sharqdagi Farg'ona vodiysidan ajratib turadi; uning bag'rida ko'plab rudali konlar bor. Javob: Qurama."),
];

const ot3: SeedQuestion[] = [
  mcFixed(OT, 3, "Quyidagi tizmalardan qaysilari Pomir-Oloy tog' tizimiga kiradi?\n\nI. Turkiston\nII. Chotqol\nIII. Zarafshon\nIV. Qurama\nV. Hisor",
    ['II, IV va V', 'I, II va III', 'I, III va V', 'III, IV va V'], 'c',
    "Pomir-Oloy tizimiga O'zbekistonda Turkiston, Zarafshon va Hisor tizmalari kiradi. Chotqol va Qurama tizmalari esa Tyan-Shan tizimiga mansub. Demak, to'g'ri javob — I, III va V."),
  mc(OT, 3, "Ko'hitang tizmasi qaysi viloyatda joylashgan?",
    ['Surxondaryo viloyati', 'Navoiy viloyati', 'Namangan viloyati', 'Toshkent viloyati'],
    "Ko'hitang tizmasi Surxondaryo viloyatining g'arbida, Turkmaniston chegarasida joylashgan. U Hisor tizmasining janubi-g'arbiy tarmog'i hisoblanadi. Demak, javob — Surxondaryo viloyati."),
  mc(OT, 3, "Orol dengizining qurigan tubida hosil bo'lgan yangi cho'l qanday ataladi?",
    ['Orolqum', 'Qizilqum', 'Qoraqum', "Mo'yinqum"],
    "Amudaryo va Sirdaryo suvlarining sug'orishga ko'p olinishi natijasida Orol dengizi sathi keskin pasaydi va qurigan tubida Orolqum cho'li paydo bo'ldi. Undan shamol tuz va changni uzoq masofalarga uchiradi. Qizilqum, Qoraqum va Mo'yinqum esa qadimdan mavjud cho'llar."),
  mc(OT, 3, "O'zbekistonda eng ko'p yog'in qayerga tushadi?",
    ["Toshkent viloyatidagi tog'larning (Chotqol, Pskem) g'arbiy yonbag'irlariga", "Qoraqalpog'iston Respublikasi tekisliklariga", "Buxoro viloyati cho'llariga", 'Ustyurt platosiga'],
    "Nam havo massalari asosan g'arbdan keladi va tog'larning g'arbiy yonbag'irlariga urilib ko'tariladi, natijada ko'p yog'in tushadi. Shuning uchun eng ko'p yog'in Chotqol, Pskem kabi tog'larning g'arbiy yonbag'irlarida kuzatiladi. Ustyurt va cho'llarda esa yog'in juda kam."),
  mc(OT, 3, "O'zbekistonda eng yuqori havo harorati (+50 °C atrofida) qaysi hududda qayd etilgan?",
    ['Termiz atrofida (Surxondaryo viloyati)', 'Toshkentda', 'Nukusda', "Farg'onada"],
    "Surxondaryo viloyati O'zbekistonning eng janubida joylashgan va shimoldan tog'lar bilan to'silgan. Shuning uchun yozda bu yerda eng issiq bo'ladi, Termizda harorat +50 °C atrofigacha ko'tarilgan. Bu mamlakatdagi eng yuqori harorat."),
  mc(OT, 3, "Ugom-Chotqol davlat milliy tabiat bog'i qaysi viloyatda joylashgan?",
    ['Toshkent viloyati', 'Namangan viloyati', 'Jizzax viloyati', 'Samarqand viloyati'],
    "Ugom-Chotqol milliy tabiat bog'i Toshkent viloyatining tog'li hududlarida — Ugom, Pskem va Chotqol tizmalari atrofida joylashgan. Bog' tog' o'rmonlari, archazorlar va noyob hayvonlarni muhofaza qiladi."),
  mc(OT, 3, "Quyidagi juftliklardan qaysi biri Muruntov koniga to'g'ri keladi?",
    ['Oltin — Navoiy viloyati (Qizilqum)', 'Mis — Toshkent viloyati', 'Tabiiy gaz — Qashqadaryo viloyati', "Qo'ng'ir ko'mir — Toshkent viloyati"],
    "Muruntov — Qizilqumda, Navoiy viloyatida joylashgan dunyodagi eng yirik oltin konlaridan biri. Mis Olmaliq atrofida (Toshkent viloyati), gaz Sho'rtan va boshqa konlarda (Qashqadaryo), qo'ng'ir ko'mir Angrenda qazib olinadi. Demak, Muruntov — oltin, Navoiy viloyati."),
  mc(OT, 3, "Amudaryo qaysi daryolarning qo'shilishidan hosil bo'ladi?",
    ['Panj va Vaxsh', 'Norin va Qoradaryo', 'Surxondaryo va Sherobod', 'Kofirnihon va Zarafshon'],
    "Amudaryo Tojikiston va Afg'oniston chegarasida Panj va Vaxsh daryolarining qo'shilishidan hosil bo'ladi. Norin va Qoradaryo qo'shilib Sirdaryoni hosil qiladi. Surxondaryo va Kofirnihon esa Amudaryoning o'ng irmoqlari."),
  sh(OT, 3, "O'zbekistonning eng baland nuqtasi Hazrat Sulton (4643 m) bilan eng past nuqtasi Mingbuloq botig'i (−12 m) orasidagi balandliklar farqini toping (m da).", '4655',
    "Farq eng baland va eng past nuqtalar balandliklarining ayirmasiga teng: $4643 - (-12) = 4643 + 12 = 4655$. Demak, balandliklar farqi 4655 m."),
  sh(OT, 3, "900 m balandlikda joylashgan tog' qishlog'ida havo harorati +26 °C. Har 1 km ko'tarilganda harorat 6 °C ga pasayadi deb hisoblab, yaqindagi 3900 m balandlikdagi cho'qqida haroratni toping (°C da).", '8',
    "Balandliklar farqi $3900 - 900 = 3000$ m, ya'ni 3 km. Harorat $3 \\cdot 6 = 18$ °C ga pasayadi: $26 - 18 = 8$. Cho'qqida harorat +8 °C bo'ladi."),
];

// ───────────────────────────── 4. O'zbekiston iqtisodiy geografiyasi ─────────────────────────────

const oi1: SeedQuestion[] = [
  mc(OI, 1, "Qoraqalpog'iston Respublikasining poytaxti qaysi shahar?",
    ['Nukus', 'Urganch', 'Xiva', 'Beruniy'],
    "Qoraqalpog'iston Respublikasining poytaxti — Nukus shahri, u Amudaryoning quyi oqimida joylashgan. Urganch Xorazm viloyatining markazi, Xiva esa Xorazmdagi qadimiy shahar. Beruniy — Qoraqalpog'istondagi tuman markazi."),
  match(OI, 1, "Viloyatlarni ularning ma'muriy markazlari bilan moslashtiring.",
    ['Surxondaryo viloyati', 'Qashqadaryo viloyati', 'Sirdaryo viloyati', 'Xorazm viloyati'],
    ['Urganch', 'Termiz', 'Guliston', 'Qarshi', 'Jizzax'],
    { '1': 'B', '2': 'D', '3': 'C', '4': 'A' },
    "Surxondaryo viloyatining markazi — Termiz, Qashqadaryo viloyatiniki — Qarshi, Sirdaryo viloyatiniki — Guliston, Xorazm viloyatiniki — Urganch. Jizzax esa Jizzax viloyatining markazi bo'lib, bu yerda ortiqcha variant."),
  mc(OI, 1, "Quyidagi viloyatlardan qaysi biri Farg'ona vodiysida joylashgan?",
    ['Namangan viloyati', 'Jizzax viloyati', 'Sirdaryo viloyati', 'Navoiy viloyati'],
    "Farg'ona vodiysida O'zbekistonning uchta viloyati joylashgan: Andijon, Namangan va Farg'ona. Jizzax, Sirdaryo va Navoiy viloyatlari vodiydan tashqarida, g'arbroqda joylashgan. Demak, javob — Namangan viloyati."),
  mc(OI, 1, "O'zbekiston Respublikasi qanday ma'muriy-hududiy birliklardan iborat?",
    ["12 viloyat, Qoraqalpog'iston Respublikasi va Toshkent shahri", '14 viloyat', '13 viloyat va Toshkent shahri', '12 viloyat va 2 ta respublika'],
    "O'zbekiston tarkibida 12 viloyat, Qoraqalpog'iston Respublikasi va respublika ahamiyatidagi Toshkent shahri bor — jami 14 ta hududiy birlik. Qoraqalpog'iston respublika maqomiga ega, boshqa respublika yo'q."),
  mc(OI, 1, "Olmaliq kon-metallurgiya kombinati asosan qaysi metallni ishlab chiqarishi bilan mashhur?",
    ['Mis', 'Oltin', 'Alyuminiy', 'Temir'],
    "Olmaliq (Toshkent viloyati) atrofidagi konlarda mis rudalari qazib olinadi va Olmaliq kon-metallurgiya kombinatida mis eritiladi; bundan tashqari rux, qo'rg'oshin, qimmatbaho metallar ham olinadi. Asosiy mahsuloti — mis. Oltin bilan esa Muruntov (Navoiy viloyati) mashhur."),
  mc(OI, 1, "O'zbekistonda eng ko'p yetishtiriladigan va «oq oltin» deb ataladigan texnik ekin qaysi?",
    ["Paxta (g'o'za)", 'Qand lavlagi', 'Choy', 'Kofe'],
    "Paxta (g'o'za) O'zbekistonning asosiy texnik ekini bo'lib, uni «oq oltin» deb atashadi. Undan tola, chigit yog'i va boshqa mahsulotlar olinadi. Choy va kofe issiq-nam iqlimda o'sadi, qand lavlagi esa O'zbekistonda kam ekiladi."),
  mc(OI, 1, "Tut ipak qurtini boqib, pilla yetishtirish qishloq xo'jaligining qaysi tarmog'i hisoblanadi?",
    ['Ipakchilik', "Qorako'lchilik", "Bog'dorchilik", 'Sabzavotchilik'],
    "Ipak qurti tut bargi bilan boqiladi va pilla o'raydi; bu ipakchilik tarmog'i. Pilladan tabiiy ipak tolasi olinadi. Qorako'lchilik esa qorako'l qo'ylarini boqish bilan bog'liq."),
  mc(OI, 1, "Andijon viloyatidagi Asaka shahri nimasi bilan mashhur?",
    ['Yengil avtomobillar ishlab chiqaradigan zavodi bilan', 'Mis eritish kombinati bilan', 'Oltin koni bilan', 'Gaz-kimyo majmuasi bilan'],
    "Asaka shahrida 1990-yillarda yengil avtomobillar ishlab chiqaradigan zavod qurilgan va u O'zbekiston avtomobilsozligining markaziga aylangan. Mis eritish Olmaliqda, oltin qazib olish Muruntovda rivojlangan. Demak, Asaka — avtomobilsozlik markazi."),
  sh(OI, 1, "Toshkent viloyatining ma'muriy markazi qaysi shahar? Javobni shahar nomi bilan yozing.", nm('Nurafshon', 'Nurafshon shahri', 'Nurafshan'),
    "2017-yildan boshlab Toshkent viloyatining ma'muriy markazi — Nurafshon shahri (avvalgi nomi To'ytepa). Toshkent shahri esa alohida, respublika ahamiyatidagi shahar va mamlakat poytaxti. Javob: Nurafshon."),
  sh(OI, 1, "Qoraqalpog'iston Respublikasini hisobga olmaganda, maydoni bo'yicha eng katta viloyat qaysi? Javobni viloyat nomi bilan yozing.", nm('Navoiy', 'Navoiy viloyati', 'Navoi', 'Navoiy viloyat'),
    "Maydoni bo'yicha birinchi o'rinda Qoraqalpog'iston Respublikasi turadi, viloyatlar ichida esa eng kattasi — Navoiy viloyati. Uning katta qismini Qizilqum cho'li egallaydi. Javob: Navoiy viloyati."),
];

const oi2: SeedQuestion[] = [
  mc(OI, 2, "O'zbekistonda aholi zichligi eng yuqori bo'lgan viloyat qaysi?",
    ['Andijon viloyati', 'Navoiy viloyati', "Qoraqalpog'iston Respublikasi", 'Surxondaryo viloyati'],
    "Andijon viloyati maydoni kichik, lekin aholisi ko'p bo'lgani uchun aholi zichligi eng yuqori viloyat hisoblanadi. Navoiy viloyati va Qoraqalpog'istonda esa maydonning katta qismini cho'llar egallagani sababli zichlik eng past. Demak, javob — Andijon viloyati."),
  mc(OI, 2, "Sirdaryo viloyatining ma'muriy markazi qaysi shahar?",
    ['Guliston', 'Sirdaryo', 'Yangiyer', 'Jizzax'],
    "Sirdaryo viloyatining markazi — Guliston shahri. Sirdaryo va Yangiyer shu viloyatdagi boshqa shaharlar, Jizzax esa qo'shni Jizzax viloyatining markazi. Javob: Guliston."),
  mc(OI, 2, "Qashqadaryo viloyatidagi yirik tabiiy gaz koni va gaz-kimyo majmuasi qaysi?",
    ["Sho'rtan", 'Angren', 'Muruntov', 'Olmaliq'],
    "Sho'rtan Qashqadaryo viloyatidagi yirik tabiiy gaz koni bo'lib, uning negizida Sho'rtan gaz-kimyo majmuasi qurilgan; u polietilen va boshqa mahsulotlar ishlab chiqaradi. Angren — ko'mir, Muruntov — oltin, Olmaliq — mis bilan mashhur."),
  mc(OI, 2, "Angren konida asosan qaysi foydali qazilma qazib olinadi?",
    ["Qo'ng'ir ko'mir", 'Oltin', 'Neft', 'Tabiiy gaz'],
    "Angren (Toshkent viloyati) O'zbekistondagi eng yirik qo'ng'ir ko'mir koni hisoblanadi. Ko'mir asosan issiqlik elektr stansiyalarida yoqiladi. Oltin Muruntovda, gaz Gazli va Sho'rtanda qazib olinadi."),
  mc(OI, 2, "O'zbekistonda ishlab chiqariladigan elektr energiyasining asosiy qismini qanday elektr stansiyalari beradi?",
    ['Issiqlik elektr stansiyalari (TES)', 'Gidroelektr stansiyalari (GES)', 'Atom elektr stansiyalari', 'Geotermal stansiyalar'],
    "O'zbekistonda tabiiy gaz va ko'mir zaxiralari katta, shuning uchun elektr energiyasining asosiy qismi (to'rtdan uch qismidan ko'prog'i) issiqlik elektr stansiyalarida ishlab chiqariladi. GESlar ulushi ancha kichik."),
  mc(OI, 2, "Quyidagilardan qaysi biri issiqlik elektr stansiyasi (TES)?",
    ['Tolimarjon', 'Chorvoq', 'Farhod', "Tuyamo'yin"],
    "Tolimarjon TES Qashqadaryo viloyatida tabiiy gaz asosida ishlaydi. Chorvoq (Chirchiq daryosida), Farhod (Sirdaryoda) va Tuyamo'yin (Amudaryoda) esa gidroelektr stansiyalari. Demak, TES — Tolimarjon."),
  mc(OI, 2, "Qorako'l qo'ychiligi asosan qaysi hududlarda rivojlangan?",
    ["Cho'l va chala cho'l yaylovlarida — Navoiy, Buxoro, Qashqadaryo viloyatlarida", "Farg'ona vodiysining sug'oriladigan yerlarida", 'Toshkent shahri atrofida', "Baland tog' o'rmonlarida"],
    "Qorako'l qo'ylari cho'l sharoitiga yaxshi moslashgan, shuning uchun ular Qizilqum va boshqa cho'l yaylovlarida — Navoiy, Buxoro, Qashqadaryo viloyatlarida boqiladi. Sug'oriladigan vodiylarda esa dehqonchilik ustun. Qorako'lchilik qimmatbaho teri (qorako'l) beradi."),
  mc(OI, 2, "Angren — Pop temir yo'li Farg'ona vodiysiga qaysi dovon ostidan o'tgan tunnel orqali olib o'tilgan?",
    ['Qamchiq dovoni', 'Taxtaqoracha dovoni', 'Shahriston dovoni', 'Oqtosh dovoni'],
    "2016-yilda ishga tushirilgan Angren — Pop temir yo'li Qurama tizmasidagi Qamchiq dovoni ostidan o'tgan uzun tunnel orqali Farg'ona vodiysini respublikaning boshqa hududlari bilan bevosita bog'ladi. Taxtaqoracha dovoni Samarqand — Shahrisabz yo'lida joylashgan."),
  sh(OI, 2, "Gazli tabiiy gaz koni qaysi viloyatda joylashgan? Javobni viloyat nomi bilan yozing.", nm('Buxoro', 'Buxoro viloyati', 'Buxoro viloyatida', 'Bukhara'),
    "Gazli koni Buxoro viloyatida, Qizilqumning janubi-g'arbiy qismida joylashgan. U O'zbekistonda tabiiy gaz sanoatining rivojlanishida muhim o'rin tutgan. Javob: Buxoro viloyati."),
  sh(OI, 2, "Viloyatning maydoni 4,3 ming km², aholisi 3 440 000 kishi (shartli ma'lumot). Aholi zichligini toping (kishi/km² da).", '800',
    "Aholi zichligi = aholi soni : maydon. $3\\,440\\,000 : 4300 = 800$. Demak, viloyatda har 1 km² ga 800 kishi to'g'ri keladi."),
];

const oi3: SeedQuestion[] = [
  mc(OI, 3, "Quyidagi «kon — viloyat» juftliklaridan qaysi biri to'g'ri?",
    ['Muruntov — Navoiy viloyati', "Sho'rtan — Buxoro viloyati", 'Angren — Jizzax viloyati', 'Olmaliq — Namangan viloyati'],
    "Muruntov oltin koni Navoiy viloyatida joylashgan — bu juftlik to'g'ri. Sho'rtan gaz koni Qashqadaryo viloyatida, Angren ko'mir koni va Olmaliq mis konlari esa Toshkent viloyatida joylashgan. Demak, faqat birinchi juftlik to'g'ri."),
  mc(OI, 3, "O'zbekistondagi birinchi erkin industrial-iqtisodiy zona — «Navoiy» EIZ qaysi yilda tashkil etilgan?",
    ['2008-yilda', '1991-yilda', '2017-yilda', '2000-yilda'],
    "«Navoiy» erkin industrial-iqtisodiy zonasi 2008-yilda Navoiy xalqaro aeroporti yaqinida tashkil etilgan va mamlakatdagi birinchi EIZ bo'lgan. Keyinroq «Angren», «Jizzax» va boshqa erkin iqtisodiy zonalar tashkil topdi. Javob — 2008-yil."),
  mc(OI, 3, "Ustyurt gaz-kimyo majmuasi qayerda joylashgan?",
    ["Qoraqalpog'iston Respublikasida", 'Qashqadaryo viloyatida', 'Buxoro viloyatida', 'Surxondaryo viloyatida'],
    "Ustyurt gaz-kimyo majmuasi Qoraqalpog'iston Respublikasining Qo'ng'irot tumanida, Ustyurt platosidagi gaz konlari negizida qurilgan. U polietilen va polipropilen ishlab chiqaradi. Qashqadaryodagi gaz-kimyo majmuasi esa Sho'rtanda."),
  mc(OI, 3, "Tolimarjon issiqlik elektr stansiyasi qaysi viloyatda joylashgan?",
    ['Qashqadaryo viloyati', 'Sirdaryo viloyati', 'Navoiy viloyati', 'Toshkent viloyati'],
    "Tolimarjon TES Qashqadaryo viloyatida, Tolimarjon suv ombori yaqinida joylashgan. Sirdaryo, Navoiy va Toshkent viloyatlarida ham yirik TESlar bor (Sirdaryo, Navoiy, Toshkent, Angren TESlari), shuning uchun bu savolda chalg'imaslik kerak. To'g'ri javob — Qashqadaryo."),
  mc(OI, 3, "O'zbekistondan okeanga (ochiq dengizga) chiqish uchun eng kamida nechta davlat hududini kesib o'tish kerak?",
    ['2 ta', '1 ta', '3 ta', 'Hech qancha — dengizga bevosita chiqadi'],
    "O'zbekiston ikki karra dengizga chiqa olmaydigan davlat: uning barcha qo'shnilari ham dengizga chiqa olmaydi. Shuning uchun okeanga chiqish uchun kamida ikki davlat hududini kesib o'tish kerak. Dunyoda bunday davlatdan yana biri — Lixtenshteyn."),
  mc(OI, 3, "O'zbekistondan birinchi bo'lib (1990-yilda) UNESCO Butunjahon merosi ro'yxatiga kiritilgan Ichan qal'a qaysi shaharda joylashgan?",
    ['Xiva', 'Buxoro', 'Samarqand', 'Shahrisabz'],
    "Ichan qal'a — Xivaning devorlar bilan o'ralgan ichki shahri bo'lib, 1990-yilda O'zbekistondan birinchi bo'lib UNESCO ro'yxatiga kiritilgan. Keyinroq Buxoro, Shahrisabz va Samarqandning tarixiy markazlari ham ro'yxatga kiritilgan. Xiva Xorazm viloyatining muhim turizm markazi."),
  mc(OI, 3, "Bekobod shahri qaysi sanoat tarmog'ining markazi sifatida mashhur?",
    ["Qora metallurgiya (po'lat ishlab chiqarish)", 'Avtomobilsozlik', 'Oltin qazib olish', "Ipak to'qish"],
    "Bekobodda (Toshkent viloyati) O'zbekiston metallurgiya kombinati joylashgan bo'lib, u asosan metall parchalaridan po'lat va prokat ishlab chiqaradi. Bu qora metallurgiya korxonasi. Avtomobilsozlik Asaka va Samarqandda, oltin qazib olish Navoiy viloyatida rivojlangan."),
  mc(OI, 3, "Chirchiq shahri qaysi sanoat tarmog'i bilan mashhur?",
    ["Kimyo sanoati (azotli o'g'itlar ishlab chiqarish)", 'Oltin qazib olish', 'Neftni qayta ishlash', "Qorako'lchilik"],
    "Chirchiqda yirik kimyo korxonasi azotli mineral o'g'itlar ishlab chiqaradi; shuningdek, qiyin eriydigan va o'tga chidamli metallar kombinati ham bor. Oltin Navoiy viloyatida, neftni qayta ishlash Farg'ona va Buxoroda rivojlangan. Demak, Chirchiq — kimyo sanoati markazi."),
  sh(OI, 3, "Viloyat aholisi 2,4 mln kishi, shundan 0,9 mln kishi shaharlarda yashaydi (shartli ma'lumot). Urbanizatsiya darajasini toping (foizda).", '37.5',
    "Urbanizatsiya darajasi — shahar aholisining jami aholidagi ulushi. $0{,}9 : 2{,}4 \\cdot 100\\% = 37{,}5\\%$. Demak, urbanizatsiya darajasi 37,5 %."),
  sh(OI, 3, "Viloyat aholisi 2 mln kishi, aholi zichligi 125 kishi/km² (shartli ma'lumot). Viloyat maydonini toping (ming km² da).", '16',
    "Maydon = aholi soni : zichlik. $2\\,000\\,000 : 125 = 16\\,000$ km², ya'ni 16 ming km². Javob: 16."),
];

// ───────────────────────────── 5. Jahon iqtisodiy geografiyasi ─────────────────────────────

const j1: SeedQuestion[] = [
  mc(J, 1, "Maydoni bo'yicha dunyodagi eng katta davlat qaysi?",
    ['Rossiya', 'Kanada', 'Xitoy', 'AQSH'],
    "Rossiya Federatsiyasining maydoni 17 mln km² dan ortiq bo'lib, u maydoni bo'yicha dunyodagi eng katta davlat. Ikkinchi o'rinda Kanada turadi. Xitoy va AQSH ham eng katta davlatlar qatoriga kiradi, lekin Rossiyadan ancha kichik."),
  mc(J, 1, "Maydoni bo'yicha dunyodagi eng kichik davlat qaysi?",
    ['Vatikan', 'Monako', 'San-Marino', 'Lixtenshteyn'],
    "Vatikan Rim shahri ichida joylashgan, maydoni 1 km² ga ham yetmaydigan davlat; u dunyodagi eng kichik davlat. Monako ikkinchi o'rinda. San-Marino va Lixtenshteyn ham kichik Yevropa davlatlari, lekin Vatikandan ancha katta."),
  mc(J, 1, "Birlashgan Millatlar Tashkiloti (BMT) qarorgohi (shtab-kvartirasi) qaysi shaharda joylashgan?",
    ['Nyu-York', 'Jeneva', 'Vashington', 'Bryussel'],
    "BMTning bosh qarorgohi AQSHning Nyu-York shahrida joylashgan. Jenevada BMTning Yevropa bo'limi va ko'plab ixtisoslashgan muassasalari bor. Bryusselda esa Yevropa Ittifoqi va NATO qarorgohlari joylashgan."),
  mc(J, 1, "OPEK qanday tashkilot?",
    ['Neft eksport qiluvchi mamlakatlar tashkiloti', 'Shimoliy Atlantika shartnomasi tashkiloti', "Mustaqil Davlatlar Hamdo'stligi", 'Janubi-Sharqiy Osiyo davlatlari assotsiatsiyasi'],
    "OPEK — neft eksport qiluvchi mamlakatlar tashkiloti; unga Saudiya Arabistoni, Iroq, Eron, Quvayt va boshqa neft eksportchilari kiradi. NATO — Shimoliy Atlantika shartnomasi tashkiloti, MDH — Mustaqil Davlatlar Hamdo'stligi, ASEAN — Janubi-Sharqiy Osiyo davlatlari assotsiatsiyasi."),
  mc(J, 1, "Quyidagi davlatlardan qaysi birining boshqaruv shakli monarxiya?",
    ['Buyuk Britaniya', 'Fransiya', 'AQSH', 'Germaniya'],
    "Buyuk Britaniyada davlat boshlig'i — qirol, hokimiyat meros bo'yicha o'tadi, ya'ni boshqaruv shakli konstitutsiyaviy monarxiya. Fransiya, AQSH va Germaniya esa respublikalar: ularda davlat boshlig'i saylanadi."),
  mc(J, 1, "Shanxay hamkorlik tashkiloti (ShHT) qaysi yilda tashkil topgan?",
    ['2001-yilda', '1991-yilda', '1945-yilda', '2015-yilda'],
    "Shanxay hamkorlik tashkiloti 2001-yilda Shanxay shahrida tashkil topgan; O'zbekiston uning ta'sischilaridan biri. 1945-yilda BMT, 1991-yilda MDH tashkil topgan. Javob — 2001-yil."),
  mc(J, 1, "Yevropa Ittifoqining ko'pchilik a'zo davlatlarida muomalada bo'lgan umumiy valyuta qaysi?",
    ['Yevro', 'Dollar', 'Funt sterling', 'Frank'],
    "Yevropa Ittifoqining umumiy valyutasi — yevro; u Germaniya, Fransiya, Italiya, Ispaniya va boshqa ko'plab a'zo davlatlarda muomalada. Funt sterling Buyuk Britaniya valyutasi, dollar AQSH va boshqa ba'zi davlatlar valyutasi."),
  mc(J, 1, "Savdo, transport, ta'lim, sog'liqni saqlash kabi xizmat ko'rsatish sohalari iqtisodiyotning qaysi sektoriga kiradi?",
    ['Uchlamchi sektor', 'Birlamchi sektor', 'Ikkilamchi sektor', "Qazib oluvchi sektor"],
    "Iqtisodiyot uch sektorga bo'linadi: birlamchi (qishloq xo'jaligi, qazib olish), ikkilamchi (ishlab chiqarish sanoati, qurilish) va uchlamchi (xizmat ko'rsatish). Savdo, transport, ta'lim va sog'liqni saqlash xizmat ko'rsatish sohasi, ya'ni uchlamchi sektor. Rivojlangan mamlakatlarda bu sektor ulushi eng katta."),
  sh(J, 1, "Birlashgan Millatlar Tashkiloti (BMT) qaysi yilda tashkil topgan? Javobni butun son ko'rinishida yozing.", '1945',
    "BMT Ikkinchi jahon urushi tugagan yili — 1945-yilda tashkil topgan; uning Nizomi 24-oktyabrda kuchga kirgan. Tashkilotning asosiy maqsadi — tinchlik va xavfsizlikni saqlash. Javob: 1945."),
  sh(J, 1, "Aholisi soni bo'yicha dunyoda eng katta ikki davlat — Hindiston va qaysi davlat? Javobni davlat nomi bilan yozing.", nm('Xitoy', 'XXR', 'Xitoy Xalq Respublikasi', 'China', 'Xitoy davlati'),
    "Aholisi soni bo'yicha dunyoda birinchi ikki o'rinni Hindiston va Xitoy egallaydi; har birining aholisi 1,4 mlrd kishi atrofida. Ulardan keyingi o'rinda AQSH turadi, lekin uning aholisi ancha kam. Javob: Xitoy."),
];

const j2: SeedQuestion[] = [
  mc(J, 2, "Demografik o'tishning ikkinchi bosqichida aholining tabiiy o'sishi keskin ortadi. Buning asosiy sababi nima?",
    ["O'lim darajasi keskin kamayadi, tug'ilish esa hali yuqori bo'lib qoladi", "Tug'ilish keskin kamayadi, o'lim ortadi", "Tug'ilish ham, o'lim ham past bo'ladi", 'Tashqi migratsiya kuchayadi'],
    "Birinchi bosqichda tug'ilish ham, o'lim ham yuqori bo'ladi. Ikkinchi bosqichda tibbiyot va turmush sharoiti yaxshilanib o'lim tez kamayadi, tug'ilish esa hali yuqoriligicha qoladi — shuning uchun tabiiy o'sish keskin ortadi («demografik portlash»). Keyingi bosqichlarda tug'ilish ham kamayadi."),
  mc(J, 2, "Quyidagi davlatlardan qaysi biri federativ davlat?",
    ['Germaniya', 'Fransiya', 'Yaponiya', 'Italiya'],
    "Federativ davlat o'z qonunchiligi va hokimiyat organlariga ega bo'lgan sub'ektlardan (shtatlar, yerlar) tashkil topadi. Germaniya 16 ta yerdan iborat federativ respublika. Fransiya, Yaponiya va Italiya esa unitar davlatlar."),
  mc(J, 2, "2020-yillarda neft qazib olish bo'yicha dunyoda birinchi o'rinda turgan davlat qaysi?",
    ['AQSH', 'Venesuela', 'Nigeriya', 'Norvegiya'],
    "2010-yillarning oxiridan boshlab, slanets nefti qazib olinishining o'sishi tufayli AQSH neft qazib olish bo'yicha dunyoda birinchi o'ringa chiqdi. Undan keyin Saudiya Arabistoni va Rossiya turadi. Venesuela, Nigeriya va Norvegiya ham neft qazib oladi, lekin hajmi ancha kam."),
  mc(J, 2, "2010-yillardan beri avtomobil ishlab chiqarish bo'yicha dunyoda birinchi o'rinda turgan davlat qaysi?",
    ['Xitoy', 'Italiya', 'Buyuk Britaniya', 'Fransiya'],
    "2009-yildan boshlab Xitoy avtomobil ishlab chiqarish bo'yicha dunyoda birinchi o'ringa chiqdi va bu o'rinni mustahkam saqlab kelmoqda. Undan keyin AQSH, Yaponiya, Germaniya kabi davlatlar turadi. Italiya, Buyuk Britaniya va Fransiya ishlab chiqarish hajmi ancha kichik."),
  mc(J, 2, "Quyidagi davlatlardan qaysi biri 2020-yillarda paxta yetishtirish bo'yicha dunyoning yetakchi uchligiga kiradi?",
    ['Hindiston', 'Yaponiya', 'Kanada', 'Germaniya'],
    "2020-yillarda paxta yetishtirish bo'yicha Xitoy, Hindiston va AQSH (shuningdek, Braziliya) yetakchi o'rinlarda turadi. Yaponiya, Kanada va Germaniya iqlimi paxta uchun mos emas, ular paxta deyarli yetishtirmaydi. Javob — Hindiston."),
  mc(J, 2, "Emigratsiya deganda nima tushuniladi?",
    ["Aholining o'z mamlakatidan boshqa mamlakatga doimiy yashash uchun ko'chib ketishi", "Boshqa mamlakatdan kelib, mamlakatda doimiy yashash uchun o'rnashish", "Mamlakat ichida qishloqdan shaharga ko'chish", "Mavsumiy ish uchun qisqa muddatga boshqa joyga borish"],
    "Emigratsiya — mamlakatdan chiqib ketish, ya'ni fuqarolarning boshqa davlatga doimiy yashash uchun ko'chishi. Boshqa mamlakatdan kelib o'rnashish immigratsiya deyiladi. Mamlakat ichidagi ko'chish ichki migratsiya hisoblanadi."),
  mc(J, 2, "Shimoliy Atlantika shartnomasi tashkiloti (NATO) qarorgohi qaysi shaharda joylashgan?",
    ['Bryussel', 'Parij', 'London', 'Vashington'],
    "NATO qarorgohi Belgiyaning poytaxti Bryussel shahrida joylashgan. Bryusselda Yevropa Ittifoqining asosiy institutlari ham joylashgan. NATO 1949-yilda tashkil topgan harbiy-siyosiy ittifoq."),
  mc(J, 2, "ASEAN qaysi mintaqa davlatlarini birlashtirgan tashkilot?",
    ['Janubi-Sharqiy Osiyo', 'Lotin Amerikasi', "G'arbiy Yevropa", 'Markaziy Osiyo'],
    "ASEAN — Janubi-Sharqiy Osiyo davlatlari assotsiatsiyasi; unga Indoneziya, Malayziya, Tailand, Filippin, Singapur, Vyetnam va boshqa davlatlar kiradi. Tashkilot iqtisodiy va siyosiy hamkorlikni rivojlantirish maqsadida tuzilgan."),
  sh(J, 2, "Mamlakatda tug'ilish koeffitsiyenti 22 ‰, o'lim koeffitsiyenti 6 ‰. Aholining tabiiy o'sish koeffitsiyentini toping (promilleda, ‰).", '16',
    "Tabiiy o'sish = tug'ilish − o'lim. $22 - 6 = 16$. Demak, tabiiy o'sish koeffitsiyenti 16 ‰, ya'ni har 1000 kishiga yiliga 16 kishi."),
  sh(J, 2, "Mamlakat aholisi 40 mln kishi, tabiiy o'sish koeffitsiyenti 15 ‰. Bir yilda aholi tabiiy o'sish hisobiga necha ming kishiga ko'payadi? (ming kishida)", '600',
    "15 ‰ — har 1000 kishiga 15 kishi. $40\\,000\\,000 \\cdot 15 : 1000 = 600\\,000$ kishi. Bu 600 ming kishi."),
];

const j3: SeedQuestion[] = [
  mc(J, 3, "Panama kanali qaysi okeanlarni tutashtiradi?",
    ['Tinch va Atlantika okeanlari', 'Atlantika va Hind okeanlari', 'Hind va Tinch okeanlari', 'Atlantika va Shimoliy Muz okeanlari'],
    "Panama kanali Markaziy Amerikadagi Panama bo'yni orqali o'tib, Tinch okeanini Atlantika okeani (Karib dengizi) bilan tutashtiradi. U kemalarning Janubiy Amerikani aylanib o'tish yo'lini minglab kilometrga qisqartiradi. O'rta Yer dengizi bilan Qizil dengizni esa Suvaysh kanali tutashtiradi."),
  mc(J, 3, "Issiqxona effekti kuchayishi va global isishning asosiy sababi nima deb hisoblanadi?",
    ['Atmosferada karbonat angidrid gazi miqdorining ortishi', "Ozon qatlamining qalinlashuvi", "Okean suvi sho'rligining ortishi", 'Vulqonlar sonining kamayishi'],
    "Ko'mir, neft, gaz yoqilganda atmosferaga ko'p karbonat angidrid gazi chiqadi. Bu gaz Yer yuzasidan qaytayotgan issiqlikni ushlab qoladi va issiqxona effektini kuchaytiradi. Natijada o'rtacha harorat ko'tarilmoqda — bu global isish."),
  mc(J, 3, "Ozon qatlamini yemiruvchi asosiy moddalar qaysilar?",
    ['Freonlar (xlorftoruglerodlar)', "Suv bug'i", 'Azot', 'Kislorod'],
    "Sovutgichlar va aerozollarda ishlatilgan freonlar stratosferaga ko'tarilib, ozon molekulalarini parchalaydi. Shuning uchun 1987-yilgi Monreal protokoli bilan ularni ishlab chiqarish cheklangan. Suv bug'i, azot va kislorod ozonni bunday yemirmaydi."),
  mc(J, 3, "Quyidagi davlatlardan qaysi biri OPEK a'zosi?",
    ['Saudiya Arabistoni', 'Rossiya', 'AQSH', 'Norvegiya'],
    "Saudiya Arabistoni OPEKning asoschilaridan va eng yirik neft eksportchisi. Rossiya ko'p neft qazib olsa-da, OPEK a'zosi emas — u faqat «OPEK+» kelishuvida qatnashadi. AQSH va Norvegiya ham OPEKga kirmaydi."),
  mc(J, 3, "Quyidagi davlatlardan qaysi biri hech qachon Mustaqil Davlatlar Hamdo'stligi (MDH) a'zosi bo'lmagan?",
    ['Latviya', "Qozog'iston", 'Belarus', 'Armaniston'],
    "Boltiqbo'yi davlatlari — Latviya, Litva va Estoniya MDHga hech qachon kirmagan, ular Yevropa Ittifoqi a'zosi. Qozog'iston, Belarus va Armaniston MDHning a'zolari. Javob — Latviya."),
  mc(J, 3, "Aholisi qariyotgan va tabiiy o'sishi manfiy bo'lgan (depopulyatsiya kuzatilayotgan) mamlakatlar ko'proq qaysi mintaqada joylashgan?",
    ['Yevropada (ayniqsa Sharqiy va Janubiy Yevropada)', 'Tropik Afrikada', 'Janubiy Osiyoda', 'Markaziy Osiyoda'],
    "Yevropa mamlakatlarida tug'ilish darajasi past, aholi qariyapti, ko'p mamlakatlarda o'lim tug'ilishdan ko'p — bu depopulyatsiya. Tropik Afrika va Janubiy Osiyoda esa tug'ilish yuqori va tabiiy o'sish musbat. Demak, javob — Yevropa."),
  mc(J, 3, "Bir nechta yirik shahar aglomeratsiyalarining qo'shilib ketishidan hosil bo'lgan ulkan urbanlashgan hudud (masalan, AQSHning Boston — Vashington oralig'i) qanday ataladi?",
    ['Megalopolis', 'Aglomeratsiya', "Yo'ldosh shahar", 'Metropoliya'],
    "Aglomeratsiya — yirik shahar va uning atrofidagi yo'ldosh shaharlarning birikmasi. Bir nechta aglomeratsiya qo'shilib ketganda esa megalopolis hosil bo'ladi; AQSHning shimoli-sharqidagi Boston — Vashington megalopolisi bunga misol. Demak, javob — megalopolis."),
  mc(J, 3, "Quyidagi davlatlardan qaysi biri konstitutsiyaviy (parlamentar) monarxiya hisoblanadi?",
    ['Yaponiya', 'Saudiya Arabistoni', 'Xitoy', 'Hindiston'],
    "Yaponiyada davlat boshlig'i — imperator, lekin uning hokimiyati konstitutsiya bilan cheklangan, mamlakatni parlament va hukumat boshqaradi — bu konstitutsiyaviy monarxiya. Saudiya Arabistoni mutlaq monarxiya, Xitoy va Hindiston esa respublikalar."),
  sh(J, 3, "Mamlakatda tug'ilish koeffitsiyenti 18 ‰, o'lim koeffitsiyenti 8 ‰, migratsiya saldosi −3 ‰ (chiqib ketganlar ko'p). Aholining umumiy o'sish koeffitsiyentini toping (promilleda, ‰).", '7',
    "Tabiiy o'sish $18 - 8 = 10$ ‰. Umumiy o'sish tabiiy o'sish va migratsiya saldosining yig'indisiga teng: $10 + (-3) = 7$ ‰. Javob: 7."),
  sh(J, 3, "Mamlakat aholisi 10 mln kishi va u har yili oldingi yilga nisbatan 2 % ga ko'payadi. 2 yildan keyin aholi necha ming kishi bo'ladi? (ming kishida)", '10404',
    "Bir yildan keyin: $10\\,000 \\cdot 1{,}02 = 10\\,200$ ming kishi. Ikki yildan keyin: $10\\,200 \\cdot 1{,}02 = 10\\,404$ ming kishi. O'sish har yili yangi aholi soniga hisoblanadi, shuning uchun 10 400 emas, 10 404 ming."),
];

// ───────────────────────────── 6. Kartografiya ─────────────────────────────

const k1: SeedQuestion[] = [
  mc(K, 1, "Xarita masshtabi 1 : 100 000. Xaritadagi 1 sm joyda qancha masofaga to'g'ri keladi?",
    ['1 km', '100 m', '10 km', '100 km'],
    "1 : 100 000 masshtab xaritadagi 1 sm joyda 100 000 sm ga teng ekanini bildiradi. $100\\,000$ sm = 1000 m = 1 km. Demak, 1 sm da 1 km."),
  mc(K, 1, "Geografik kenglik qanday chegarada o'zgaradi?",
    ['Ekvatordan qutblargacha 0° dan 90° gacha', '0° dan 180° gacha', '0° dan 360° gacha', '0° dan 60° gacha'],
    "Geografik kenglik ekvatordan (0°) shimolga va janubga qutblargacha (90°) hisoblanadi; u shimoliy va janubiy kenglik bo'ladi. 0° dan 180° gacha esa uzunlik (sharqiy va g'arbiy) o'zgaradi. Javob — 0° dan 90° gacha."),
  mc(K, 1, "Boshlang'ich (nolinchi) meridian qayerdan o'tadi?",
    ["Grinvich observatoriyasi (London yaqinida) orqali", 'Parij orqali', 'Moskva orqali', "Ekvator bo'ylab"],
    "Xalqaro kelishuvga ko'ra boshlang'ich meridian London yaqinidagi Grinvich observatoriyasi orqali o'tadi va undan sharqiy hamda g'arbiy uzunliklar hisoblanadi. Ekvator meridian emas, parallel. Javob — Grinvich orqali."),
  mc(K, 1, "Xaritada bir xil mutlaq balandlikdagi nuqtalarni tutashtiruvchi chiziqlar qanday ataladi?",
    ['Gorizontallar (izogipslar)', 'Izobaralar', 'Izotermalar', 'Meridianlar'],
    "Bir xil balandlikdagi nuqtalarni tutashtiruvchi chiziqlar gorizontallar yoki izogipslar deyiladi; ular yordamida xaritada relyef tasvirlanadi. Izobaralar bir xil bosimli, izotermalar bir xil haroratli nuqtalarni tutashtiradi."),
  mc(K, 1, "Sharq yo'nalishining azimuti necha gradusga teng?",
    ['90°', '180°', '270°', '0°'],
    "Azimut shimol yo'nalishidan soat mili bo'yicha hisoblanadi: shimol — 0°, sharq — 90°, janub — 180°, g'arb — 270°. Demak, sharqning azimuti 90°."),
  mc(K, 1, "Yerning kichraytirilgan hajmli (uch o'lchamli) modeli nima deb ataladi?",
    ['Globus', 'Joy plani', 'Atlas', 'Topografik xarita'],
    "Globus — Yerning kichraytirilgan sharsimon modeli; unda materiklar shakli, maydonlar nisbati va masofalar buzilmasdan tasvirlanadi. Plan va xaritalar esa tekis tasvir, atlas — xaritalar to'plami. Javob — globus."),
  mc(K, 1, "«1 sm da 5 km» ko'rinishida yozilgan masshtab qanday masshtab deb ataladi?",
    ["Nomli (so'zli) masshtab", 'Sonli masshtab', 'Chiziqli masshtab', 'Mahalliy masshtab'],
    "Masshtab uch xil bo'ladi: sonli (masalan, 1 : 500 000), nomli («1 sm da 5 km») va chiziqli (bo'laklarga bo'lingan chizg'ich). So'zlar bilan ifodalangan «1 sm da 5 km» — nomli masshtab. Uning sonli ko'rinishi 1 : 500 000."),
  mc(K, 1, "O'zbekiston qaysi vaqt mintaqasida joylashgan?",
    ['UTC+5', 'UTC+3', 'UTC+6', 'UTC+4'],
    "O'zbekistonda butun mamlakat bo'ylab bitta vaqt — Grinvich (UTC) vaqtidan 5 soat oldinda bo'lgan vaqt amal qiladi, ya'ni UTC+5. Masalan, UTC bo'yicha soat 12:00 bo'lganda Toshkentda 17:00 bo'ladi."),
  sh(K, 1, "Xarita masshtabi 1 : 50 000. Xaritada ikki nuqta orasidagi masofa 4 sm. Joydagi masofani toping (km da).", '2',
    "1 : 50 000 masshtabda 1 sm joyda 50 000 sm = 500 m. 4 sm $4 \\cdot 500 = 2000$ m ga teng, ya'ni 2 km."),
  sh(K, 1, "Shimoli-g'arb yo'nalishining azimuti necha gradusga teng? (gradusda)", '315',
    "G'arbning azimuti 270°, shimolniki 360° (0°). Shimoli-g'arb ular o'rtasida: $(270 + 360) : 2 = 315$. Demak, shimoli-g'arb azimuti 315°."),
];

const k2: SeedQuestion[] = [
  mc(K, 2, "A nuqta 40° shimoliy kenglikda, B nuqta xuddi shu meridianda 43° shimoliy kenglikda joylashgan. Meridian yoyining 1° i taxminan 111 km bo'lsa, A va B orasidagi masofa qancha?",
    ['333 km', '111 km', '4773 km', '4440 km'],
    "Ikki nuqta bir meridianda va bir yarimsharda, shuning uchun kengliklar farqi $43^\\circ - 40^\\circ = 3^\\circ$. Masofa $3 \\cdot 111 = 333$ km. 4773 km esa xato bilan $43 \\cdot 111$ hisoblanganda chiqadi."),
  mc(K, 2, "1 : 250 000 sonli masshtabning nomli ko'rinishi qaysi?",
    ['1 sm da 2,5 km', '1 sm da 25 km', '1 sm da 250 m', '1 sm da 250 km'],
    "1 sm da $250\\,000$ sm. Santimetrni kilometrga o'tkazamiz: $250\\,000$ sm = 2500 m = 2,5 km. Demak, nomli masshtab — «1 sm da 2,5 km»."),
  mc(K, 2, "A nuqtadan B nuqtaga yo'nalish azimuti 60°. B dan A ga qaytish azimuti (teskari azimut) qancha?",
    ['240°', '120°', '300°', '60°'],
    "Teskari azimut to'g'ri azimutdan 180° ga farq qiladi. 60° 180° dan kichik bo'lgani uchun 180° qo'shamiz: $60^\\circ + 180^\\circ = 240^\\circ$. Demak, qaytish azimuti 240°."),
  mc(K, 2, "Ikki shaharning geografik uzunliklari farqi 30°. Ularning mahalliy vaqtlari farqi qancha?",
    ['2 soat', '30 daqiqa', '1 soat', '4 soat'],
    "Yer 1 soatda 15° ga aylanadi, ya'ni har 1° ga 4 daqiqa to'g'ri keladi. 30° farq $30 : 15 = 2$ soat (yoki $30 \\cdot 4 = 120$ daqiqa) ga teng. Demak, mahalliy vaqtlar farqi 2 soat."),
  mc(K, 2, "Topografik xaritada A nuqta 250 m li gorizontalda, B nuqta 175 m li gorizontalda yotibdi. A nuqta B nuqtadan necha metr baland?",
    ['75 m', '425 m', '25 m', '175 m'],
    "Nisbiy balandlik — ikki nuqta mutlaq balandliklarining farqi. $250 - 175 = 75$ m. Demak, A nuqta B dan 75 m baland."),
  mc(K, 2, "Merkator silindrik proyeksiyasidagi dunyo xaritasida qaysi hududlarning maydonlari eng ko'p kattalashib (buzilib) tasvirlanadi?",
    ['Qutblar atrofidagi yuqori kengliklar', 'Ekvator atrofi', 'Tropiklar atrofi', 'Barcha hududlar bir xil buziladi'],
    "Merkator proyeksiyasida meridianlar parallel to'g'ri chiziqlar ko'rinishida chiziladi, shuning uchun ekvatordan uzoqlashgan sari maydonlar tobora kattalashib boradi. Ekvator atrofida buzilish eng kam. Masalan, bu xaritada Grenlandiya Afrikaga yaqin kattalikda ko'rinadi, aslida esa undan ko'p marta kichik."),
  mc(K, 2, "Toshkent shahri qaysi yarimsharlarda joylashgan?",
    ['Shimoliy va sharqiy', 'Janubiy va sharqiy', "Shimoliy va g'arbiy", "Janubiy va g'arbiy"],
    "Toshkent ekvatordan shimolda (taxminan 41° shimoliy kenglik) va Grinvich meridianidan sharqda (taxminan 69° sharqiy uzunlik) joylashgan. Shuning uchun u Shimoliy va Sharqiy yarimsharlarda joylashgan."),
  mc(K, 2, "Xalqaro sana o'zgarish chizig'i asosan qaysi meridian bo'ylab o'tkazilgan?",
    ['180° meridian', '0° (Grinvich) meridian', '90° sharqiy uzunlik meridiani', "90° g'arbiy uzunlik meridiani"],
    "Sana o'zgarish chizig'i asosan 180° meridian bo'ylab, Tinch okeani orqali o'tkazilgan; quruqlik va orollarni kesmaslik uchun u ba'zi joylarda egilgan. Bu chiziqning ikki tomonida sana bir kunga farq qiladi. 0° meridian esa boshlang'ich meridian."),
  sh(K, 2, "Ikki shahar orasidagi masofa 18 km. Bu masofa 1 : 200 000 masshtabli xaritada necha santimetrga teng bo'ladi? (sm da)", '9',
    "1 : 200 000 masshtabda 1 sm joyda 200 000 sm = 2 km. Demak, $18 : 2 = 9$ sm. Javob: 9."),
  sh(K, 2, "Toshkentda (UTC+5) soat 14:00. Shu paytda UTC+0 vaqt mintaqasidagi Londonda soat necha bo'ladi? Javobni butun soat ko'rinishida yozing (masalan, 7).", ['9', '9:00', '09:00', '9.00'],
    "Toshkent vaqti UTC+0 vaqtidan 5 soat oldinda. Shuning uchun Londonda $14 - 5 = 9$, ya'ni soat 9:00 bo'ladi."),
];

const k3: SeedQuestion[] = [
  mc(K, 3, "A nuqta 12° janubiy kenglikda, B nuqta xuddi shu meridianda 18° shimoliy kenglikda joylashgan. Meridian yoyining 1° i taxminan 111 km bo'lsa, A va B orasidagi masofa qancha?",
    ['3330 km', '666 km', '1998 km', '1332 km'],
    "Nuqtalar ekvatorning ikki tomonida joylashgan, shuning uchun kengliklarni qo'shamiz: $12^\\circ + 18^\\circ = 30^\\circ$. Masofa $30 \\cdot 111 = 3330$ km. Kengliklarni ayirish ($6 \\cdot 111 = 666$ km) — tipik xato."),
  mc(K, 3, "A nuqta 45° sharqiy uzunlikda, B nuqta 75° sharqiy uzunlikda joylashgan. A da mahalliy vaqt 10:00 bo'lsa, B da mahalliy vaqt qancha?",
    ['12:00', '8:00', '10:30', '11:00'],
    "Uzunliklar farqi $75^\\circ - 45^\\circ = 30^\\circ$, bu $30 : 15 = 2$ soatga teng. B nuqta sharqroqda, sharqda Quyosh oldinroq chiqadi, shuning uchun vaqt kattaroq: $10 + 2 = 12$. B da soat 12:00."),
  mc(K, 3, "Xarita masshtabi 1 : 200 000. Xaritada ko'lning maydoni 4 sm² ga teng. Ko'lning haqiqiy maydoni qancha?",
    ['16 km²', '8 km²', '4 km²', '32 km²'],
    "1 : 200 000 masshtabda 1 sm joyda 2 km, shuning uchun 1 sm² joyda $2 \\cdot 2 = 4$ km². Demak, 4 sm² $4 \\cdot 4 = 16$ km² ga teng. Maydonni hisoblashda masshtab kvadratga oshirilishini unutmaslik kerak."),
  mc(K, 3, "Sayyoh avval 3 km shimolga, keyin 4 km sharqqa yurdi. U boshlang'ich nuqtadan to'g'ri chiziq bo'yicha qancha masofada turibdi?",
    ['5 km', '7 km', '1 km', '12 km'],
    "Shimol va sharq yo'nalishlari o'zaro perpendikulyar, shuning uchun masofani to'g'ri burchakli uchburchak gipotenuzasi sifatida topamiz: $\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$ km. 7 km — bosib o'tilgan yo'l uzunligi, u to'g'ri chiziqli masofa emas."),
  mc(K, 3, "Kema sana o'zgarish chizig'ini g'arbdan sharqqa (Osiyo tomondan Amerika tomonga) kesib o'tdi. Kemada sana bilan nima qilinadi?",
    ['Bir kun qaytadan hisoblanadi (sana bir kun orqaga suriladi)', 'Bir kun tashlab yuboriladi (sana bir kun oldinga suriladi)', "Sana o'zgarmaydi", 'Ikki kun tashlab yuboriladi'],
    "Sana o'zgarish chizig'ining g'arbiy (Osiyo) tomonida sana sharqiy (Amerika) tomondagidan bir kun oldinda bo'ladi. Shuning uchun g'arbdan sharqqa o'tganda sana bir kun orqaga suriladi, ya'ni bir kun ikki marta hisoblanadi. Sharqdan g'arbga o'tganda esa bir kun tashlab yuboriladi."),
  mc(K, 3, "Topografik xaritada gorizontalga chizilgan qisqa chiziqcha (bergshtrix) qaysi tomonga qaratiladi?",
    ['Qiyalik pasayadigan tomonga', "Qiyalik ko'tariladigan tomonga", 'Har doim shimolga', "Har doim cho'qqi tomonga"],
    "Bergshtrix — gorizontalga perpendikulyar chizilgan qisqa chiziqcha bo'lib, u qiyalikning pasayish yo'nalishini ko'rsatadi. Uning yordamida tepalikni botiqdan farqlash mumkin: tepalikda bergshtrixlar tashqariga, botiqda esa ichkariga qaraydi."),
  mc(K, 3, "Ekvator bo'ylab uzunlikning 1° i taxminan 111 km ga teng. 60° kenglikdagi parallel bo'ylab uzunlikning 1° i taxminan qancha bo'ladi?",
    ['55,5 km', '111 km', '96 km', '0 km'],
    "Parallellar ekvatordan qutbga tomon qisqarib boradi: parallel bo'ylab 1° ning uzunligi ekvatordagi qiymatning kenglik kosinusiga ko'paytmasiga teng. $\\cos 60^\\circ = 0{,}5$, shuning uchun $111 \\cdot 0{,}5 = 55{,}5$ km. 96 km esa 30° kenglikka to'g'ri keladi."),
  mc(K, 3, "Qutb atrofi azimutal proyeksiyada tasvirlanganda parallellar qanday ko'rinishda bo'ladi?",
    ["Markazi qutbda bo'lgan konsentrik aylanalar", "O'zaro parallel to'g'ri chiziqlar", 'Giperbolalar', "Bir nuqtadan chiquvchi to'g'ri chiziqlar"],
    "Qutbiy azimutal proyeksiyada tasvir qutbda tegib turgan tekislikka tushiriladi: parallellar qutb atrofida konsentrik aylanalar, meridianlar esa qutbdan chiquvchi to'g'ri chiziqlar (radiuslar) ko'rinishida bo'ladi. Parallel to'g'ri chiziqlar silindrik proyeksiyaga xos."),
  sh(K, 3, "A nuqta 30° g'arbiy uzunlikda, B nuqta 45° sharqiy uzunlikda joylashgan. A da mahalliy vaqt 6:00 bo'lsa, B da mahalliy vaqt soat necha bo'ladi? Javobni butun soat ko'rinishida yozing (masalan, 7).", ['11', '11:00', '11.00'],
    "Nuqtalar boshlang'ich meridianning ikki tomonida, shuning uchun uzunliklarni qo'shamiz: $30^\\circ + 45^\\circ = 75^\\circ$. Bu $75 : 15 = 5$ soat. B sharqda joylashgan, demak vaqt kattaroq: $6 + 5 = 11$, ya'ni soat 11:00."),
  sh(K, 3, "Xaritada ikki shahar orasidagi masofa 7,5 sm, joyda esa 30 km. Xaritaning sonli masshtabi 1 : n ko'rinishida yozilsa, n ni toping.", '400000',
    "Joydagi masofani santimetrga o'tkazamiz: 30 km = $3\\,000\\,000$ sm. Masshtab maxraji $3\\,000\\,000 : 7{,}5 = 400\\,000$. Demak, masshtab 1 : 400 000."),
];

const tests: SeedTest[] = [
  practice(U, 1, 6201, u1),
  practice(U, 2, 6202, u2),
  practice(U, 3, 6203, u3),
  practice(M, 1, 6204, m1),
  practice(M, 2, 6205, m2),
  practice(M, 3, 6206, m3),
  practice(OT, 1, 6207, ot1),
  practice(OT, 2, 6208, ot2),
  practice(OT, 3, 6209, ot3),
  practice(OI, 1, 6210, oi1),
  practice(OI, 2, 6211, oi2),
  practice(OI, 3, 6212, oi3),
  practice(J, 1, 6213, j1),
  practice(J, 2, 6214, j2),
  practice(J, 3, 6215, j3),
  practice(K, 1, 6216, k1),
  practice(K, 2, 6217, k2),
  practice(K, 3, 6218, k3),
];

export default tests;
