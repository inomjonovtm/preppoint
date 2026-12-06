/**
 * Milliy sertifikat — Huquq: mavzu mashqlari (1-qism: davlat va huquq nazariyasi, konstitutsiyaviy, fuqarolik va
 * mehnat huquqi), PrepPoint v2. Barcha savollar PrepPoint uchun original yozilgan; mazmun 2023-yilgi tahrirdagi
 * Konstitutsiya va 2023-yil 30-apreldan kuchga kirgan Mehnat kodeksiga mos.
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

void mcFixed;
void match;
void ab;

const SUBJECT = 'huquq';
const T1 = 'Davlat va huquq nazariyasi';
const T2 = 'Konstitutsiyaviy huquq';
const T3 = "Fuqarolik huquqi";
const T4 = 'Mehnat huquqi';

const LEVEL = ['oson', "o'rta", 'qiyin'] as const;
const MINUTES = [15, 20, 25] as const;

/** Mavzu mashqi: bitta qiyinlikdagi 10 ta savol. */
const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: SUBJECT,
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LEVEL[d - 1]})`,
  minutes: MINUTES[d - 1],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

// ───────────────────────────── Davlat va huquq nazariyasi ─────────────────────────────

const t1d1 = practice(T1, 1, 7101, [
  mc(
    T1,
    1,
    "Quyidagilardan qaysi biri davlatning belgisi hisoblanadi?",
    ['Suverenitet', "Aholining urug'doshlik asosida birlashishi", "A'zolikning ixtiyoriyligi", 'Ibtidoiy jamoa odatlariga tayanish'],
    "Davlatning belgilari: hudud, aholi, ommaviy (siyosiy) hokimiyat, suverenitet, soliqlar va huquq. Urug'doshlik asosida birlashish va ibtidoiy odatlar davlatdan oldingi jamiyatga xos, ixtiyoriy a'zolik esa jamoat birlashmalariga xos. Demak, davlat belgisi — suverenitet.",
  ),
  mc(
    T1,
    1,
    "Huquq normasining tarkibiy qismlari qaysi qatorda to'g'ri ko'rsatilgan?",
    ['Gipoteza, dispozitsiya, sanksiya', 'Subyekt, obyekt, mazmun', 'Qasd, ehtiyotsizlik, motiv', 'Preambula, modda, band'],
    "Huquq normasi uch elementdan iborat: gipoteza (norma qaysi sharoitda amal qilishi), dispozitsiya (xulq-atvor qoidasining o'zi) va sanksiya (qoida buzilganda keladigan oqibat). «Subyekt, obyekt, mazmun» — huquqiy munosabat elementlari, «qasd, ehtiyotsizlik» — ayb shakllari.",
  ),
  mc(
    T1,
    1,
    "Davlat boshqaruv shakliga ko'ra qanday turlarga bo'linadi?",
    ['Monarxiya va respublika', 'Unitar va federativ davlat', 'Demokratik va avtoritar davlat', 'Huquqiy va ijtimoiy davlat'],
    "Boshqaruv shakli oliy hokimiyat qanday tashkil etilishini ko'rsatadi: monarxiya yoki respublika. Unitar va federativ — davlat tuzilishi shakli, demokratik va avtoritar — siyosiy rejim turlari. Shuning uchun to'g'ri javob — monarxiya va respublika.",
  ),
  mc(
    T1,
    1,
    "Mustaqil davlatlarning umumiy maqsadlarga (masalan, mudofaa yoki savdo) erishish uchun tuzgan, odatda vaqtinchalik ittifoqi qanday ataladi?",
    ['Konfederatsiya', 'Federatsiya', 'Unitar davlat', 'Avtonomiya'],
    "Konfederatsiyada a'zo davlatlar o'z suverenitetini saqlab qoladi va faqat ayrim masalalarda birgalikda harakat qiladi; bunday ittifoq ko'pincha vaqtinchalik bo'ladi. Federatsiya esa yagona ittifoq davlati, unitar davlat — yagona markazga ega davlat. Demak, javob — konfederatsiya.",
  ),
  mc(
    T1,
    1,
    "Hokimiyatlar bo'linishi prinsipiga ko'ra davlat hokimiyati qaysi tarmoqlarga bo'linadi?",
    [
      'Qonun chiqaruvchi, ijro etuvchi va sud hokimiyati',
      'Qonun chiqaruvchi, ijro etuvchi va nazorat qiluvchi hokimiyat',
      "Markaziy, mahalliy va o'zini o'zi boshqarish hokimiyati",
      'Prezident, parlament va hukumat hokimiyati',
    ],
    "Hokimiyatlar bo'linishi prinsipi davlat hokimiyatini uch tarmoqqa ajratadi: qonun chiqaruvchi, ijro etuvchi va sud hokimiyati. Bu tarmoqlar bir-birini muvozanatlab, hokimiyatning bir qo'lda to'planishiga yo'l qo'ymaydi. O'zbekiston Konstitutsiyasi ham shu prinsipga asoslanadi.",
  ),
  mc(
    T1,
    1,
    "Quyidagilardan qaysi biri yuridik javobgarlik turi emas?",
    ['Axloqiy qoralash', 'Jinoiy javobgarlik', "Ma'muriy javobgarlik", 'Intizomiy javobgarlik'],
    "Yuridik javobgarlik davlat tomonidan huquq normalari asosida qo'llaniladi: jinoiy, ma'muriy, intizomiy, fuqarolik-huquqiy va moddiy javobgarlik. Axloqiy qoralash esa jamoatchilik fikriga asoslanadi va davlat majburlovi bilan ta'minlanmaydi. Demak, u yuridik javobgarlik turi emas.",
  ),
  mc(
    T1,
    1,
    "Huquqbuzarliklarning qaysi turi jamiyat uchun eng ko'p ijtimoiy xavf tug'diradi?",
    ['Jinoyat', "Ma'muriy huquqbuzarlik", "Intizomiy nojo'ya harakat", "Fuqarolik-huquqiy huquqbuzarlik (shartnomani buzish)"],
    "Huquqbuzarliklar jinoyatlar va nojo'ya harakatlarga (ma'muriy, intizomiy, fuqarolik-huquqiy) bo'linadi. Jinoyat eng yuqori ijtimoiy xavfga ega bo'lgani uchun u faqat jinoyat qonuni bilan taqiqlanadi va eng og'ir javobgarlikka sabab bo'ladi. To'g'ri javob — jinoyat.",
  ),
  mc(
    T1,
    1,
    "Roman-german huquq oilasiga mansub davlatlarda (shu jumladan O'zbekistonda) asosiy huquq manbai qaysi?",
    ['Normativ-huquqiy hujjat', 'Sud pretsedenti', 'Diniy kitoblar', 'Huquqiy odat'],
    "Roman-german huquq oilasida huquq asosan yozma normativ-huquqiy hujjatlarda — konstitutsiya, kodekslar va qonunlarda ifodalanadi. Sud pretsedenti ingliz-amerika (anglosakson) huquq oilasining asosiy manbai, diniy kitoblar esa diniy huquq tizimlariga xos. Demak, javob — normativ-huquqiy hujjat.",
  ),
  sh(
    T1,
    1,
    "Huquq normasining qaysi qismi norma talabi buzilganda huquqbuzarga nisbatan qo'llaniladigan noqulay oqibatlarni belgilaydi? Javobni bitta so'z bilan yozing.",
    ['sanksiya', 'sanktsiya', 'sanksiyasi', 'sanktsiyasi'],
    "Huquq normasining qoida buzilganda qo'llaniladigan davlat majburlov choralarini belgilaydigan qismi sanksiya deyiladi. Masalan, «... jarima solinadi» degan qism — sanksiya. Gipoteza esa norma qaysi sharoitda amal qilishini, dispozitsiya — xulq-atvor qoidasining o'zini ko'rsatadi.",
  ),
  sh(
    T1,
    1,
    "Davlat hokimiyatining mamlakat ichida ustunligi va xalqaro munosabatlarda boshqa davlatlardan mustaqilligi qanday ataladi? Javobni bitta so'z bilan yozing.",
    ['suverenitet', 'suverinitet', 'davlat suvereniteti'],
    "Davlat hokimiyatining ichki ishlarda oliyligi va tashqi munosabatlarda mustaqilligi suverenitet deb ataladi. Suverenitet davlatning asosiy belgilaridan biridir. O'zbekiston Konstitutsiyasining 1-moddasi ham O'zbekistonni suveren davlat deb e'lon qiladi.",
  ),
]);

const t1d2 = practice(T1, 2, 7102, [
  mc(
    T1,
    2,
    "Huquqni amalga oshirishning qaysi shakli faqat vakolatli davlat organlari va mansabdor shaxslar tomonidan amalga oshiriladi?",
    ["Huquqni qo'llash", 'Huquqqa rioya qilish', 'Huquqni ijro etish', 'Huquqdan foydalanish'],
    "Huquqni amalga oshirishning to'rt shakli bor: rioya qilish (taqiqlarni buzmaslik), ijro etish (majburiyatlarni bajarish), foydalanish (huquqlarni amalga oshirish) va qo'llash. Dastlabki uchtasini har qanday shaxs amalga oshiradi. Huquqni qo'llash esa vakolatli organning aniq ish bo'yicha individual qaror chiqarishidir (masalan, sud hukmi), shuning uchun u faqat davlat organlariga xos.",
  ),
  mc(
    T1,
    2,
    "Huquqbuzarlik tarkibining subyektiv tomoniga nimalar kiradi?",
    [
      'Ayb, motiv va maqsad',
      "Qilmish, oqibat va ular o'rtasidagi sababiy bog'lanish",
      "Huquqbuzarlik qaratilgan ijtimoiy munosabatlar",
      "Delikt layoqatiga ega bo'lgan jismoniy yoki yuridik shaxs",
    ],
    "Huquqbuzarlik tarkibi to'rt elementdan iborat: obyekt (qo'riqlanadigan ijtimoiy munosabatlar), obyektiv tomon (qilmish, oqibat, sababiy bog'lanish), subyekt (javobgar bo'la oladigan shaxs) va subyektiv tomon. Subyektiv tomon shaxsning ichki ruhiy munosabatini ifodalaydi: ayb (qasd yoki ehtiyotsizlik), motiv va maqsad.",
  ),
  mc(
    T1,
    2,
    "Davlat odamlarning o'zaro kelishuvi natijasida, ular o'z huquqlarining bir qismini umumiy hokimiyatga ixtiyoriy topshirishi orqali vujudga kelgan, deb hisoblovchi nazariya qaysi?",
    ['Ijtimoiy shartnoma nazariyasi', 'Patriarxal nazariya', 'Teologik nazariya', "Zo'rlik nazariyasi"],
    "Ijtimoiy shartnoma nazariyasi (T. Gobbs, J. Lokk, J.-J. Russo) davlatni odamlar o'rtasidagi kelishuv mahsuli deb tushuntiradi. Patriarxal nazariya davlatni oilaning kengayishidan, teologik nazariya — ilohiy irodadan, zo'rlik nazariyasi esa bir guruhning boshqasini bosib olishidan kelib chiqqan deb biladi.",
  ),
  mc(
    T1,
    2,
    "Davlat jamiyat hayotining barcha sohalarini, jumladan fuqarolarning shaxsiy hayotini ham to'liq nazorat qiladigan, yagona mafkura majburan joriy etiladigan siyosiy rejim qanday ataladi?",
    ['Totalitar rejim', 'Avtoritar rejim', 'Demokratik rejim', 'Liberal rejim'],
    "Totalitar rejimda davlat iqtisodiyot, siyosat, madaniyat va shaxsiy hayotni to'liq nazorat qiladi, yagona mafkura majburiy bo'ladi. Avtoritar rejimda hokimiyat bir shaxs yoki guruh qo'lida to'plangan bo'lsa-da, shaxsiy hayot va iqtisodiyotda ma'lum erkinlik saqlanadi. Demokratik va liberal rejimlar esa inson huquqlari va erkinliklarini ta'minlaydi.",
  ),
  mc(
    T1,
    2,
    "Quyidagilardan qaysi biri huquqiy hodisaga (voqeaga) misol bo'ladi?",
    ["Zilzila natijasida sug'urtalangan uyning vayron bo'lishi", 'Oldi-sotdi shartnomasini tuzish', 'Vasiyatnoma yozish', "Ishdan bo'shash to'g'risida ariza berish"],
    "Huquqiy faktlar hodisalar va harakatlarga bo'linadi. Hodisalar inson irodasiga bog'liq bo'lmagan holda yuz beradi, lekin huquqiy oqibat keltirib chiqaradi: zilzila sug'urta to'lovi bo'yicha munosabatni yuzaga keltiradi. Shartnoma tuzish, vasiyatnoma yozish va ariza berish esa inson irodasi bilan bog'liq harakatlardir.",
  ),
  mc(
    T1,
    2,
    "Shaxsning o'zi sodir etgan huquqbuzarlik uchun yuridik javobgar bo'la olish qobiliyati qanday ataladi?",
    ['Delikt layoqati', 'Huquq layoqati', 'Muomala layoqati', 'Huquqiy maqom'],
    "Huquq layoqati — huquq va majburiyatlarga ega bo'lish qobiliyati, muomala layoqati — o'z harakatlari bilan huquq va majburiyatlarni egallash va amalga oshirish qobiliyati. Huquqbuzarlik uchun javob berish qobiliyati esa delikt layoqati deb ataladi. U muomala layoqatining bir qismi sifatida ham qaraladi.",
  ),
  mc(
    T1,
    2,
    "Javobgarlikni yengillashtiradigan yoki bekor qiladigan qonun qanday amal qiladi?",
    [
      'Orqaga qaytish kuchiga ega: u kuchga kirgunga qadar sodir etilgan qilmishlarga ham tatbiq etiladi',
      "Faqat kuchga kirgandan keyin sodir etilgan qilmishlarga tatbiq etiladi",
      "Faqat sud alohida qaror chiqargan hollarda qo'llaniladi",
      "Faqat referendumda ma'qullangandan so'ng amal qiladi",
    ],
    "Umumiy qoidaga ko'ra qonun kuchga kirgandan keyin vujudga kelgan munosabatlarga tatbiq etiladi. Biroq javobgarlikni bekor qiluvchi yoki yengillashtiruvchi qonun orqaga qaytish kuchiga ega, ya'ni ilgari sodir etilgan qilmishlarga ham qo'llaniladi. Javobgarlikni belgilovchi yoki og'irlashtiruvchi qonun esa orqaga qaytish kuchiga ega emas.",
  ),
  mc(
    T1,
    2,
    "Huquqiy munosabatning mazmunini nima tashkil etadi?",
    [
      "Subyektlarning subyektiv huquqlari va yuridik majburiyatlari",
      "Huquqiy munosabat ishtirokchilari (jismoniy va yuridik shaxslar)",
      "Huquqiy munosabat qaratilgan moddiy va nomoddiy ne'matlar",
      'Huquqiy munosabatni vujudga keltiruvchi huquqiy faktlar',
    ],
    "Huquqiy munosabat uch elementdan iborat: subyekt (ishtirokchilar), obyekt (munosabat nimaga qaratilgani — ne'matlar) va mazmun. Mazmun — tomonlarning o'zaro subyektiv huquqlari va yuridik majburiyatlari. Huquqiy faktlar esa munosabatning tarkibiy qismi emas, balki uni vujudga keltiruvchi, o'zgartiruvchi yoki tugatuvchi holatlardir.",
  ),
  sh(
    T1,
    2,
    "Davlat hokimiyatini qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga bo'lish g'oyasini «Qonunlar ruhi haqida» asarida asoslab bergan fransuz mutafakkirining familiyasini yozing.",
    ['Monteskye', 'Monteskyo', "Montesk'e", 'Monteske', 'Montesquieu', 'Monteskyo Sharl', 'Sharl Monteskye', 'Sharl Lui Monteskye', 'Monteskiye', 'Montesk’e', 'Monteskʼe'],
    "Hokimiyatlar bo'linishi nazariyasi XVIII asrda fransuz mutafakkiri Sharl Lui Monteskye tomonidan «Qonunlar ruhi haqida» asarida to'liq asoslab berilgan. Uning fikricha, hokimiyat bir qo'lda to'plansa, erkinlik yo'qoladi. Shuning uchun hokimiyat uch tarmoqqa bo'linib, ular bir-birini tiyib turishi kerak.",
  ),
  sh(
    T1,
    2,
    "Huquq normasining u qanday hayotiy vaziyatda (qaysi shart-sharoitlarda) amal qilishini ko'rsatuvchi qismi qanday ataladi? Javobni bitta so'z bilan yozing.",
    ['gipoteza', 'gipotezasi', 'gipotiza'],
    "Huquq normasining uni qo'llash shart-sharoitlarini ko'rsatuvchi qismi gipoteza deyiladi; u odatda «agar ..., bo'lsa» shaklida ifodalanadi. Dispozitsiya xulq-atvor qoidasining o'zini, sanksiya esa qoida buzilganda keladigan oqibatni belgilaydi.",
  ),
]);

const t1d3 = practice(T1, 3, 7103, [
  mc(
    T1,
    3,
    "Quyidagi qoidani tahlil qiling: «Agar fuqaro avtomobil boshqarayotgan bo'lsa (1), u xavfsizlik kamarini taqib yurishi shart (2); bu talabni buzganlik uchun jarima solinadi (3)». Qoidaning qismlari huquq normasining qaysi elementlariga mos keladi?",
    [
      '1 — gipoteza, 2 — dispozitsiya, 3 — sanksiya',
      '1 — dispozitsiya, 2 — gipoteza, 3 — sanksiya',
      '1 — gipoteza, 2 — sanksiya, 3 — dispozitsiya',
      '1 — sanksiya, 2 — dispozitsiya, 3 — gipoteza',
    ],
    "Normaning qo'llanish sharti («avtomobil boshqarayotgan bo'lsa») — gipoteza. Qanday xulq-atvor talab qilinishi («kamarni taqib yurishi shart») — dispozitsiya. Talab buzilganda keladigan noqulay oqibat («jarima solinadi») — sanksiya. Demak: 1 — gipoteza, 2 — dispozitsiya, 3 — sanksiya.",
  ),
  mc(
    T1,
    3,
    "Ovchi butalar orasida qimirlagan narsani hayvon deb o'ylab, tekshirmasdan o'q uzdi va u yerda yurgan odamni yaraladi. U odam bo'lishi mumkinligini oldindan ko'rmagan, lekin ehtiyot bo'lganda buni ko'ra olishi va ko'rishi lozim edi. Ovchining aybi qaysi shaklda?",
    ['Ehtiyotsizlik (beparvolik)', "Ehtiyotsizlik (o'ziga ortiqcha ishonish)", 'Egri qasd', "To'g'ri qasd"],
    "Qasdda shaxs oqibatni oldindan ko'radi: to'g'ri qasdda uni istaydi, egri qasdda ongli ravishda yo'l qo'yadi. O'ziga ortiqcha ishonishda shaxs oqibatni oldindan ko'radi, ammo uning oldini olishga yengiltaklik bilan umid qiladi. Ovchi esa oqibatni umuman oldindan ko'rmagan, lekin ko'rishi lozim va mumkin edi — bu ehtiyotsizlikning beparvolik shakli.",
  ),
  mc(
    T1,
    3,
    "Quyidagi holatlardan qaysi birida huquqiy munosabat vujudga kelmaydi?",
    [
      "Ikki do'st dam olish kuni birga kinoga borishga kelishib oldi",
      "Talaba universitet bilan to'lov-kontrakt shartnomasini tuzdi",
      "Fuqaro do'kondan non sotib oldi",
      "Yangi tug'ilgan bola FHDYo organida ro'yxatdan o'tkazildi",
    ],
    "Huquqiy munosabat huquq normalari bilan tartibga solinadigan va davlat tomonidan himoyalanadigan munosabatdir. Shartnoma tuzish, xarid qilish (oldi-sotdi) va tug'ilishni qayd etish huquqiy oqibat keltirib chiqaradi. Do'stlarning kinoga borish haqidagi kelishuvi esa faqat axloq va odob qoidalari bilan tartibga solinadi, uni bajarmaslik yuridik javobgarlikka olib kelmaydi.",
  ),
  mc(
    T1,
    3,
    "Fuqaro ma'lum qilmishni sodir etdi; o'sha paytda u uchun ma'muriy javobgarlik nazarda tutilgan edi. Ish ko'rib chiqilishidan oldin yangi qonun qabul qilinib, bu qilmish uchun javobgarlik butunlay bekor qilindi. Fuqaro javobgarlikka tortiladimi?",
    [
      "Yo'q, chunki javobgarlikni bekor qiluvchi qonun orqaga qaytish kuchiga ega",
      "Ha, chunki qilmish sodir etilgan paytdagi qonun qo'llaniladi",
      'Ha, lekin jarima miqdori ikki baravar kamaytiriladi',
      "Yo'q, lekin faqat Prezident afv etgan taqdirda",
    ],
    "Qonun odatda orqaga qaytish kuchiga ega emas, ammo bundan istisno bor: qilmishning jinoiyligini yoki huquqqa xilofligini bekor qiluvchi, javobgarlikni yengillashtiruvchi qonun ilgari sodir etilgan qilmishlarga ham tatbiq etiladi. Shu sababli fuqaro javobgarlikka tortilmaydi. Afv etish esa boshqa institut bo'lib, bu yerda unga ehtiyoj yo'q.",
  ),
  mc(
    T1,
    3,
    "Normada «transport vositalari» deb yozilgan, lekin uning maqsadidan ko'rinib turibdiki, qonun chiqaruvchi faqat mexanik transport vositalarini nazarda tutgan. Sud normani faqat mexanik transport vositalariga nisbatan qo'lladi. Bu qanday sharhlash?",
    ['Cheklovchi (toraytiruvchi) sharhlash', 'Kengaytiruvchi sharhlash', "Aynan (so'zma-so'z) sharhlash", 'Doktrinal sharhlash'],
    "Hajmiga ko'ra sharhlash uch xil: aynan (matn va mazmun mos), kengaytiruvchi (haqiqiy mazmun matndan kengroq) va cheklovchi (haqiqiy mazmun matndan torroq). Bu yerda normaning matni («transport vositalari») uning haqiqiy mazmunidan kengroq, shuning uchun sud uni toraytirib tushuntirdi. Doktrinal sharhlash esa sharhlovchi subyektga (olimlarga) ko'ra ajratiladigan tur.",
  ),
  mc(
    T1,
    3,
    "Fuqaro «Qonunlarni bilishning keragi yo'q, ular baribir hech narsani hal qilmaydi» deb hisoblaydi va huquqiy talablarga mensimay qaraydi. Huquqiy ongning bunday holati qanday ataladi?",
    ['Huquqiy nigilizm', 'Huquqiy idealizm', 'Huquqiy madaniyat', 'Huquqiy pozitivizm'],
    "Huquqiy nigilizm — huquqning ijtimoiy qadriyatini inkor etish, qonunlarga mensimay munosabatda bo'lish. Huquqiy idealizm aksincha, huquq imkoniyatlarini ortiqcha baholashdir. Huquqiy madaniyat — huquqni bilish va hurmat qilishning yuqori darajasi, huquqiy pozitivizm esa huquq haqidagi ilmiy oqim nomi.",
  ),
  mc(
    T1,
    3,
    "Muayyan masala bo'yicha Prezident farmoni va qonun bir-biriga zid normalarni o'z ichiga oladi. Huquqni qo'llovchi organ qaysi normani qo'llashi kerak?",
    [
      "Qonun normasini, chunki qonun Prezident farmonidan yuqori yuridik kuchga ega",
      "Prezident farmoni normasini, chunki u davlat boshlig'i tomonidan qabul qilingan",
      "Qaysi biri keyinroq qabul qilingan bo'lsa, o'shani",
      "Ikkalasini ham qo'llamaydi, masalani referendumga chiqaradi",
    ],
    "Normativ-huquqiy hujjatlar ierarxiyasida Konstitutsiya eng oliy yuridik kuchga ega, undan keyin konstitutsiyaviy qonunlar, kodekslar va qonunlar turadi. Prezident farmonlari qonunlar asosida va ularni ijro etish uchun qabul qilinadi, shuning uchun qonunga zid bo'lishi mumkin emas. Ziddiyatda yuqoriroq kuchga ega hujjat — qonun qo'llaniladi; «keyingi hujjat ustun» qoidasi faqat bir xil kuchga ega hujjatlar orasida ishlaydi.",
  ),
  mc(
    T1,
    3,
    "Fuqarolik ishida tomonlar o'rtasidagi munosabatni bevosita tartibga soluvchi norma yo'q. Sud o'xshash munosabatni tartibga soluvchi fuqarolik qonuni normasini qo'lladi. Bu qanday usul?",
    ['Qonun analogiyasi', 'Huquq analogiyasi', 'Kengaytiruvchi sharhlash', "Sud pretsedentini qo'llash"],
    "Huquqdagi bo'shliqni to'ldirishning ikki usuli bor: qonun analogiyasi — o'xshash munosabatni tartibga soluvchi aniq normani qo'llash, huquq analogiyasi — bunday norma ham bo'lmaganda huquqning umumiy prinsiplari va mazmunidan kelib chiqish. Bu holatda o'xshash norma topilgan, demak — qonun analogiyasi. Jinoyat huquqida esa analogiya qo'llanilmaydi.",
  ),
  sh(
    T1,
    3,
    "Quyidagi huquqiy faktlardan nechtasi hodisa (voqea) hisoblanadi?\n1) bolaning tug'ilishi;\n2) ijara shartnomasini tuzish;\n3) suv toshqini natijasida ekinlarning nobud bo'lishi;\n4) vasiyatnoma yozish;\n5) fuqaroning vafot etishi;\n6) ishdan bo'shash haqida ariza berish.\nJavobni son bilan yozing.",
    '3',
    "Hodisalar inson irodasiga bog'liq bo'lmagan holda yuz beradi: tug'ilish (1), suv toshqini (3) va vafot etish (5). Shartnoma tuzish (2), vasiyatnoma yozish (4) va ariza berish (6) — inson irodasi bilan sodir etiladigan harakatlar. Demak, hodisalar soni — 3 ta.",
  ),
  sh(
    T1,
    3,
    "Davlatning kelib chiqishi haqidagi patriarxal nazariyaga ko'ra, davlat oilaning kengayishi natijasida vujudga kelgan, davlat boshlig'ining hokimiyati esa otaning oila a'zolari ustidan hokimiyatiga o'xshaydi. Bu nazariyaning asoschilaridan biri hisoblanadigan qadimgi yunon faylasufi kim? Familiyasini (ismini) yozing.",
    ['Aristotel', 'Arastu', 'Aristotle', 'Arastu (Aristotel)'],
    "Patriarxal nazariyaning asoschilaridan biri — qadimgi yunon faylasufi Aristotel (Sharqda Arastu nomi bilan mashhur). U davlatni oilalarning birlashuvi va kengayishi natijasi deb hisoblagan. Keyinchalik bu g'oyani XVII asrda ingliz mutafakkiri R. Filmer rivojlantirgan.",
  ),
]);

// ───────────────────────────── Konstitutsiyaviy huquq ─────────────────────────────

const t2d1 = practice(T2, 1, 7201, [
  mc(
    T2,
    1,
    "O'zbekiston Respublikasi Konstitutsiyasining amaldagi yangi tahriri qachon umumxalq referendumida qabul qilingan?",
    ['2023-yil 30-aprelda', '1992-yil 8-dekabrda', '2022-yil 1-iyulda', '2023-yil 8-dekabrda'],
    "O'zbekiston Konstitutsiyasi dastlab 1992-yil 8-dekabrda qabul qilingan. Uning yangi tahriri 2023-yil 30-aprelda o'tkazilgan umumxalq referendumida qabul qilindi. 8-dekabr esa Konstitutsiya kuni sifatida nishonlanadi.",
  ),
  mc(
    T2,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasining davlat tili qaysi?",
    ["O'zbek tili", "O'zbek va rus tillari", "O'zbek va tojik tillari", 'Respublikada yashovchi barcha millatlarning tillari'],
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasining davlat tili — o'zbek tili. Shu bilan birga davlat hududida yashovchi barcha millat va elatlarning tillari, urf-odatlari va an'analari hurmat qilinadi, ularni rivojlantirish uchun sharoit yaratiladi. Lekin davlat tili maqomi faqat o'zbek tiliga berilgan.",
  ),
  mc(
    T2,
    1,
    "Amaldagi Konstitutsiyaga ko'ra O'zbekiston Respublikasi Prezidenti necha yil muddatga saylanadi?",
    ['7 yil', '5 yil', '4 yil', '10 yil'],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Prezident fuqarolar tomonidan yashirin ovoz berish yo'li bilan yetti yil muddatga saylanadi. Ilgari bu muddat besh yil edi. Bir shaxs surunkasiga ikki muddatdan ortiq Prezident bo'lishi mumkin emas.",
  ),
  mc(
    T2,
    1,
    "O'zbekiston Respublikasi Oliy Majlisi qaysi palatalardan iborat?",
    ['Qonunchilik palatasi va Senat', 'Qonunchilik palatasi va Vazirlar Mahkamasi', 'Senat va Konstitutsiyaviy sud', "Xalq deputatlari kengashi va Senat"],
    "Oliy Majlis — O'zbekistonning oliy vakillik organi bo'lib, qonun chiqaruvchi hokimiyatni amalga oshiradi. U ikki palatadan iborat: quyi palata — Qonunchilik palatasi va yuqori palata — Senat. Vazirlar Mahkamasi ijro etuvchi hokimiyat organi, Konstitutsiyaviy sud esa sud hokimiyati organidir.",
  ),
  mc(
    T2,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston fuqarolari necha yoshdan boshlab saylash huquqiga ega?",
    ["18 yoshga to'lganidan", "16 yoshga to'lganidan", "21 yoshga to'lganidan", "25 yoshga to'lganidan"],
    "Konstitutsiyaga ko'ra o'n sakkiz yoshga to'lgan O'zbekiston fuqarolari saylash huquqiga ega. 25 yosh esa Qonunchilik palatasi deputatligiga va Senat a'zoligiga saylanish uchun talab qilinadigan yosh.",
  ),
  mc(
    T2,
    1,
    "Amaldagi Konstitutsiyaga ko'ra O'zbekistonda o'lim jazosi ...",
    ['taqiqlanadi', "faqat o'ta og'ir jinoyatlar uchun qo'llaniladi", "faqat urush davrida qo'llaniladi", "faqat Oliy sud hukmi bilan qo'llaniladi"],
    "Konstitutsiyada yashash huquqi har bir insonning ajralmas huquqi ekani mustahkamlangan va o'lim jazosi taqiqlanishi to'g'ridan-to'g'ri yozib qo'yilgan. O'zbekistonda o'lim jazosi 2008-yildan buyon qo'llanilmaydi, 2023-yilgi tahrir esa bu taqiqni konstitutsiyaviy darajaga ko'tardi.",
  ),
  mc(
    T2,
    1,
    "O'zbekistonda Konstitutsiya kuni qaysi sanada nishonlanadi?",
    ['8-dekabr', '30-aprel', '1-sentyabr', '9-may'],
    "Konstitutsiya kuni 8-dekabr — 1992-yilda O'zbekiston Respublikasining birinchi Konstitutsiyasi qabul qilingan kun. 30-aprel — yangi tahrir referendumda qabul qilingan sana, 1-sentyabr — Mustaqillik kuni, 9-may — Xotira va qadrlash kuni.",
  ),
  mc(
    T2,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasida davlat hokimiyatining birdan-bir manbai kim?",
    ['Xalq', 'Prezident', 'Oliy Majlis', 'Vazirlar Mahkamasi'],
    "Konstitutsiyada xalq davlat hokimiyatining birdan-bir manbai ekanligi belgilangan. Xalq hokimiyatni bevosita (saylov, referendum orqali) hamda o'zi saylagan vakillik organlari orqali amalga oshiradi. Prezident, Oliy Majlis va Vazirlar Mahkamasi esa xalq nomidan ish ko'radigan davlat organlaridir.",
  ),
  sh(
    T2,
    1,
    "Oliy Majlis Qonunchilik palatasi nechta deputatdan iborat? Javobni son bilan yozing.",
    '150',
    "Konstitutsiyaga ko'ra Oliy Majlis Qonunchilik palatasi qonunda belgilangan tartibda saylanadigan bir yuz ellik deputatdan iborat. Palataning vakolat muddati besh yil.",
  ),
  sh(
    T2,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasining poytaxti qaysi shahar? Shahar nomini yozing.",
    ['Toshkent', 'Toshkent shahri', 'Tashkent', 'Toshkent sh.'],
    "Konstitutsiyada O'zbekiston Respublikasining poytaxti Toshkent shahri ekani belgilangan. Toshkent shahri Senatga a'zolar saylaydigan hududlardan biri ham hisoblanadi.",
  ),
]);

const t2d2 = practice(T2, 2, 7202, [
  mc(
    T2,
    2,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasi Prezidentligiga qanday fuqaro saylanishi mumkin?",
    [
      "Kamida 35 yoshga to'lgan, davlat tilini yaxshi biladigan, saylovgacha kamida 10 yil bevosita O'zbekiston hududida muqim yashayotgan fuqaro",
      "Kamida 30 yoshga to'lgan, davlat tilini yaxshi biladigan, saylovgacha kamida 5 yil O'zbekistonda muqim yashayotgan fuqaro",
      "Kamida 35 yoshga to'lgan, davlat tilini yaxshi biladigan, saylovgacha kamida 5 yil O'zbekistonda muqim yashayotgan fuqaro",
      "Kamida 40 yoshga to'lgan, oliy yuridik ma'lumotga ega, saylovgacha kamida 10 yil O'zbekistonda muqim yashayotgan fuqaro",
    ],
    "Konstitutsiyaga ko'ra Prezident etib o'ttiz besh yoshdan kichik bo'lmagan, davlat tilini yaxshi biladigan, saylovgacha kamida o'n yil bevosita O'zbekiston hududida muqim yashayotgan O'zbekiston fuqarosi saylanishi mumkin. 5 yillik muqim yashash talabi deputat va senatorlarga tegishli. Oliy ma'lumot talabi Konstitutsiyada yo'q.",
  ),
  mc(
    T2,
    2,
    "Amaldagi Konstitutsiyaga ko'ra Oliy Majlis Senati qanday shakllantiriladi?",
    [
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan 4 nafardan saylanadi, 9 nafarini Prezident tayinlaydi",
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan 6 nafardan saylanadi, 16 nafarini Prezident tayinlaydi",
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan 4 nafardan saylanadi, 16 nafarini Prezident tayinlaydi",
      'Barcha senatorlar aholi tomonidan bevosita saylanadi',
    ],
    "2023-yilgi tahrirga ko'ra Senat a'zolari Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan tegishli mahalliy vakillik organlari deputatlarining qo'shma majlislarida to'rt nafardan saylanadi. Yana to'qqiz nafar senatorni Prezident tayinlaydi. Oldingi tahrirda olti nafardan saylanib, o'n olti nafari tayinlanar edi.",
  ),
  mc(
    T2,
    2,
    "Amaldagi Konstitutsiyaga ko'ra Prezident taqdim etgan Bosh vazir nomzodini qaysi organ ko'rib chiqadi va tasdiqlaydi?",
    ['Oliy Majlis Qonunchilik palatasi', 'Oliy Majlis Senati', 'Konstitutsiyaviy sud', "Mahalliy kengashlar deputatlarining qo'shma majlisi"],
    "2023-yilgi tahrirda Bosh vazir nomzodini ko'rib chiqish va tasdiqlash Qonunchilik palatasining mutlaq vakolatlariga kiritilgan. Senat esa sud organlari rahbarlari va sudyalarni saylash kabi boshqa vakolatlarga ega.",
  ),
  mc(
    T2,
    2,
    "Quyidagilardan qaysi biri Oliy Majlis Senatining mutlaq vakolatiga kiradi?",
    [
      "Prezident taqdimiga binoan Konstitutsiyaviy sud sudyalarini saylash",
      'Bosh vazir nomzodini tasdiqlash',
      "Qonun loyihalarini birinchi bo'lib ko'rib chiqib, qonun qabul qilish",
      'Prezidentni saylash',
    ],
    "Senatning mutlaq vakolatlari qatoriga Prezident taqdimiga binoan Konstitutsiyaviy sud va Oliy sud sudyalarini saylash kiradi. Bosh vazir nomzodini tasdiqlash va qonunlarni qabul qilish — Qonunchilik palatasining vakolati, Senat esa qabul qilingan qonunlarni ma'qullaydi. Prezidentni esa fuqarolar bevosita saylaydi.",
  ),
  mc(
    T2,
    2,
    "Konstitutsiyaga ko'ra shaxs sudning qarorisiz eng ko'pi bilan qancha vaqt ushlab turilishi mumkin?",
    ['48 soat', '24 soat', '72 soat', '10 sutka'],
    "Konstitutsiyaga ko'ra shaxs sudning qarorisiz qirq sakkiz soatdan ortiq ushlab turilishi mumkin emas. Bu qoida «Xabeas korpus» instituti deb ataladi va shaxs erkinligining kafolatidir. Ushlash chog'ida shaxsga tushunarli tilda uning huquqlari va ushlash asoslari tushuntirilishi shart.",
  ),
  mc(
    T2,
    2,
    "Konstitutsiyaga ko'ra Qoraqalpog'iston Respublikasi O'zbekiston Respublikasi tarkibidan ajralib chiqish huquqiga qanday asosda ega?",
    [
      "Qoraqalpog'iston xalqining umumiy referendumi asosida",
      "Qoraqalpog'iston Respublikasi Jo'qorg'i Kengesining qarori asosida",
      "O'zbekiston Respublikasi Prezidentining farmoni asosida",
      "Oliy Majlis Senatining qarori asosida",
    ],
    "Konstitutsiyaga ko'ra Qoraqalpog'iston Respublikasi O'zbekiston tarkibidagi suveren respublika bo'lib, o'z Konstitutsiyasiga ega. U Qoraqalpog'iston xalqining umumiy referendumi asosida O'zbekiston tarkibidan ajralib chiqish huquqiga ega. Bu masala parlament qarori yoki farmon bilan emas, faqat xalq irodasi bilan hal qilinadi.",
  ),
  mc(
    T2,
    2,
    "Konstitutsiyaga ko'ra umumiy o'rta ta'lim qanday maqomga ega?",
    ['Majburiy va bepul', 'Ixtiyoriy va bepul', "Majburiy, lekin pullik", "Ixtiyoriy va pullik"],
    "Konstitutsiyaga ko'ra har kim ta'lim olish huquqiga ega, umumiy o'rta ta'lim esa majburiy va bepul. Shu sababli «ixtiyoriy» yoki «pullik» degan variantlar Konstitutsiyaga zid.",
  ),
  mc(
    T2,
    2,
    "Konstitutsiyaga ko'ra sudyalar odil sudlovni amalga oshirishda nimaga bo'ysunadi?",
    ['Faqat Konstitutsiya va qonunga', "Prezident ko'rsatmalariga", 'Adliya vazirligi buyruqlariga', 'Oliy sud raisining topshiriqlariga'],
    "Konstitutsiyaga ko'ra sudyalar mustaqil, ular faqat Konstitutsiya va qonunga bo'ysunadi; sudyalar daxlsizdir. Sudyalarning odil sudlovni amalga oshirish borasidagi faoliyatiga biron-bir tarzda aralashishga yo'l qo'yilmaydi. Odil sudlov faqat sud tomonidan amalga oshiriladi.",
  ),
  sh(
    T2,
    2,
    "O'zbekiston Respublikasi Konstitutsiyasining amaldagi (2023-yilgi) tahriri nechta moddadan iborat? Javobni son bilan yozing.",
    '155',
    "Yangi tahrirdagi Konstitutsiya 155 moddadan iborat. 1992-yilgi Konstitutsiyada 128 ta modda bor edi, ya'ni yangi tahrirda moddalar soni sezilarli darajada ko'paydi va inson huquqlari, ijtimoiy davlat bilan bog'liq normalar kengaytirildi.",
  ),
  sh(
    T2,
    2,
    "Saylov kuni kamida necha yoshga to'lgan O'zbekiston fuqarosi Oliy Majlis Qonunchilik palatasi deputatligiga saylanishi mumkin? Javobni son bilan yozing.",
    '25',
    "Konstitutsiyaga ko'ra saylov kuni yigirma besh yoshga to'lgan va kamida besh yil O'zbekiston hududida muqim yashayotgan fuqaro Qonunchilik palatasi deputati yoki Senat a'zosi bo'lishi mumkin. Saylash huquqi esa 18 yoshdan boshlanadi.",
  ),
]);

const t2d3 = practice(T2, 3, 7203, [
  mc(
    T2,
    3,
    "Fuqaro A. saylov kuni 34 yoshda bo'ladi, 15 yildan beri uzluksiz O'zbekistonda yashaydi va davlat tilini yaxshi biladi. U Prezidentlikka nomzod sifatida saylanishi mumkinmi?",
    [
      "Yo'q, chunki Prezident etib 35 yoshdan kichik bo'lmagan fuqaro saylanadi",
      'Ha, chunki u barcha konstitutsiyaviy talablarga javob beradi',
      "Yo'q, chunki saylovgacha kamida 20 yil O'zbekistonda yashagan bo'lishi kerak",
      "Ha, chunki Prezidentlikka nomzod uchun 30 yosh yetarli",
    ],
    "Prezidentlikka nomzodga uchta asosiy talab qo'yiladi: kamida 35 yosh, davlat tilini yaxshi bilish va saylovgacha kamida 10 yil O'zbekistonda muqim yashash. A. 15 yil yashagan va tilni biladi, lekin unga 35 yosh to'lmagan. Shu sababli u saylanishi mumkin emas.",
  ),
  mc(
    T2,
    3,
    "Ichki ishlar organi xodimlari fuqaroni jinoyat sodir etishda gumon qilib ushladi va uch sutka davomida sud qarorisiz, faqat prokuror ruxsati bilan saqladi. Bu holat qanday baholanadi?",
    [
      "Konstitutsiya buzilgan: shaxs sud qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emas",
      "Qonuniy: prokuror ruxsati bo'lsa, 72 soatgacha ushlab turish mumkin",
      "Qonuniy: og'ir jinoyatda gumon qilinganlar uchun cheklov yo'q",
      "Qonuniy: 10 sutkagacha sud qarorisiz ushlab turish mumkin",
    ],
    "Konstitutsiyaga ko'ra shaxs sud qarorisiz qirq sakkiz soatdan ortiq ushlab turilishi mumkin emas. Uch sutka (72 soat) bu muddatdan oshadi, prokuror ruxsati esa sud qarorining o'rnini bosa olmaydi. Demak, shaxsning erkinlik huquqi buzilgan.",
  ),
  mc(
    T2,
    3,
    "Fuqaro surunkasiga ikki muddat O'zbekiston Respublikasi Prezidenti lavozimida ishladi. U navbatdagi saylovda yana Prezidentlikka saylanishi mumkinmi?",
    [
      "Yo'q: bir shaxs surunkasiga ikki muddatdan ortiq Prezident bo'lishi mumkin emas",
      "Ha, agar Senat bunga rozilik bersa",
      "Ha, agar Qonunchilik palatasi deputatlarining uchdan ikki qismi ma'qullasa",
      "Ha, Konstitutsiyada muddatlar soni cheklanmagan",
    ],
    "Konstitutsiyada bir shaxs surunkasiga ikki muddatdan ortiq Prezident bo'lishi mumkin emasligi belgilangan. Bu cheklovni Senat yoki Qonunchilik palatasining roziligi bilan chetlab o'tish mumkin emas. Shuning uchun u ketma-ket uchinchi muddatga saylana olmaydi.",
  ),
  mc(
    T2,
    3,
    "Quyidagi fuqarolardan qaysi biri saylovda ovoz berish huquqiga ega emas?",
    [
      "Sud tomonidan muomalaga layoqatsiz deb topilgan 30 yoshli fuqaro",
      "Chet elda vaqtincha o'qiyotgan 19 yoshli fuqaro",
      "Ma'muriy huquqbuzarlik uchun jarima to'lagan 40 yoshli fuqaro",
      "Muddatli harbiy xizmatni o'tayotgan 18 yoshli fuqaro",
    ],
    "Konstitutsiyaga ko'ra 18 yoshga to'lgan fuqarolar saylash huquqiga ega. Sud tomonidan muomalaga layoqatsiz deb topilgan shaxslar, shuningdek og'ir va o'ta og'ir jinoyatlar uchun ozodlikdan mahrum qilish joylarida saqlanayotgan shaxslar saylovda qatnashmaydi. Chet elda bo'lish, ma'muriy jarima to'lagan bo'lish yoki harbiy xizmat esa saylov huquqini cheklamaydi.",
  ),
  mc(
    T2,
    3,
    "Konstitutsiyaviy sud muayyan qonunning bir moddasini Konstitutsiyaga zid deb topdi. Bu qarordan norozi bo'lgan davlat organi qayerga shikoyat qilishi mumkin?",
    [
      "Hech qayerga: Konstitutsiyaviy sud qarorlari qat'iy va ular ustidan shikoyat qilinmaydi",
      'Oliy sudga apellyatsiya shikoyati berishi mumkin',
      "Oliy Majlis Senatiga, u qarorni bekor qiladi",
      "Prezidentga, u qarorni to'xtatib qo'yadi",
    ],
    "Konstitutsiyaga ko'ra Konstitutsiyaviy sudning qarorlari qat'iy bo'lib, ular ustidan shikoyat qilinishi mumkin emas. Konstitutsiyaga zid deb topilgan hujjat yoki uning qismi yuridik kuchini yo'qotadi. Oliy sud, Senat yoki Prezident bu qarorni qayta ko'rib chiqa olmaydi.",
  ),
  mc(
    T2,
    3,
    "Tergovchi gumon qilinuvchidan uning tug'ishgan akasiga qarshi ko'rsatma berishni talab qildi va bosh tortsa, javobgarlikka tortishini aytdi. Tergovchining talabi Konstitutsiyaga mosmi?",
    [
      "Mos emas: hech kim o'ziga va yaqin qarindoshlariga qarshi guvohlik berishga majbur emas",
      "Mos: tergovga yordam berish har bir fuqaroning burchi",
      "Mos, agar ko'rsatma advokat ishtirokisiz olinsa",
      "Mos, agar akasi og'ir jinoyatda gumon qilinayotgan bo'lsa",
    ],
    "Konstitutsiyaga ko'ra hech kim o'ziga va yaqin qarindoshlariga qarshi guvohlik berishga majbur emas. Aka — yaqin qarindosh, shuning uchun ko'rsatma berishdan bosh tortgani uchun javobgarlikka tortish mumkin emas. Shu moddada aybsizlik prezumpsiyasi ham mustahkamlangan.",
  ),
  mc(
    T2,
    3,
    "Konstitutsiyada majburiy mehnat taqiqlangan. Quyidagi hollardan qaysi birida shaxsni mehnatga jalb qilish majburiy mehnat taqiqini buzmaydi?",
    [
      "Sud hukmi bilan tayinlangan jazoni ijro etish tartibida",
      "Tashkilot rahbarining buyrug'i bilan xodimlarni haq to'lamasdan dala ishlariga jalb qilishda",
      "Ta'lim muassasasi rahbarining ko'rsatmasi bilan o'quvchilarni qishloq xo'jaligi ishlariga jalb qilishda",
      "Mahalla yig'ini qarori bilan aholini majburiy obodonlashtirish ishlariga jalb qilishda",
    ],
    "Konstitutsiyaga ko'ra majburiy mehnat taqiqlanadi, sud hukmiga binoan jazoni ijro etish yoki qonunda nazarda tutilgan boshqa hollar bundan mustasno. Rahbar yoki mahalla qarori bilan majburan ishlatish taqiqlangan; bolalarning sog'lig'i, xavfsizligi va ta'limiga xavf soluvchi mehnati ham taqiqlanadi. Demak, faqat sud hukmi bilan tayinlangan jazoni ijro etish majburiy mehnat hisoblanmaydi.",
  ),
  mc(
    T2,
    3,
    "Amaldagi Konstitutsiyaga ko'ra Prezident o'z vazifalarini bajarishga qodir bo'lmay qolsa, uning vazifalari vaqtincha kimga o'tadi?",
    ['Oliy Majlis Senati Raisiga', 'Oliy Majlis Qonunchilik palatasi Spikeriga', 'Bosh vazirga', 'Konstitutsiyaviy sud raisiga'],
    "Konstitutsiyaga ko'ra Prezident o'z vazifalarini bajara olmay qolgan taqdirda uning vazifalari vaqtincha Oliy Majlis Senati Raisiga o'tadi. Bunday holatda uch oy ichida Prezident saylovi o'tkaziladi. Bosh vazir esa hukumat (Vazirlar Mahkamasi) faoliyatini tashkil etadi.",
  ),
  sh(
    T2,
    3,
    "Senat a'zolari Qoraqalpog'iston Respublikasi, har bir viloyat va Toshkent shahridan to'rt nafardan saylanadi, yana to'qqiz nafarini Prezident tayinlaydi. O'zbekistonda 12 ta viloyat bor. Senat a'zolarining umumiy soni nechta? Javobni son bilan yozing.",
    '65',
    "Saylanadigan hududlar soni: Qoraqalpog'iston Respublikasi (1) + 12 viloyat + Toshkent shahri (1) = 14 ta. Ulardan saylanadiganlar: $14 \\cdot 4 = 56$ nafar. Prezident tayinlaydiganlar bilan birga: $56 + 9 = 65$ nafar senator.",
  ),
  sh(
    T2,
    3,
    "Konstitutsiyaviy sud sudyalari qayta saylanish huquqisiz necha yil muddatga saylanadi? Javobni son bilan yozing.",
    '10',
    "Amaldagi Konstitutsiyaga ko'ra Konstitutsiyaviy sud sudyalari Prezident taqdimiga binoan Senat tomonidan o'n yil muddatga saylanadi va qayta saylanish huquqiga ega emas. Bu qoida sudyalarning mustaqilligini mustahkamlashga xizmat qiladi.",
  ),
]);

// ───────────────────────────── Fuqarolik huquqi ─────────────────────────────

const t3d1 = practice(T3, 1, 7301, [
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra fuqaroning huquq layoqati qachon vujudga keladi?",
    ["Tug'ilgan paytdan boshlab", "14 yoshga to'lganidan boshlab", "16 yoshga to'lganidan boshlab", "18 yoshga to'lganidan boshlab"],
    "Huquq layoqati — fuqarolik huquqlari va majburiyatlariga ega bo'lish qobiliyati. U barcha fuqarolarda teng ravishda tug'ilgan paytdan vujudga keladi va vafot etishi bilan tugaydi. 14, 16 va 18 yosh esa muomala layoqati bosqichlari bilan bog'liq.",
  ),
  mc(
    T3,
    1,
    "Umumiy qoidaga ko'ra fuqaro qaysi yoshdan to'liq muomala layoqatiga ega bo'ladi?",
    ["18 yoshga to'lganidan", "16 yoshga to'lganidan", "14 yoshga to'lganidan", "21 yoshga to'lganidan"],
    "Fuqarolik kodeksiga ko'ra fuqaro voyaga yetgach, ya'ni o'n sakkiz yoshga to'lgach, to'liq muomala layoqatiga ega bo'ladi: o'z harakatlari bilan barcha huquqlarni egallaydi va majburiyatlarni bajaradi. Bundan istisno: 18 yoshga to'lmasdan qonuniy nikohdan o'tgan shaxs nikoh tuzilgan paytdan boshlab to'liq muomala layoqatiga ega bo'ladi.",
  ),
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra mulk huquqining mazmunini qaysi vakolatlar tashkil etadi?",
    ['Egalik qilish, foydalanish va tasarruf etish', 'Egalik qilish, ijaraga berish va meros qoldirish', "Sotish, hadya qilish va garovga qo'yish", 'Foydalanish, saqlash va himoya qilish'],
    "Mulk huquqi — shaxsning o'ziga qarashli mol-mulkka o'z xohishi bilan va o'z manfaatlarini ko'zlab egalik qilish, undan foydalanish va uni tasarruf etish huquqi. Sotish, hadya qilish, garovga qo'yish, ijaraga berish va meros qoldirish — tasarruf etish yoki foydalanish vakolatining amalga oshirilish shakllari, alohida vakolat emas.",
  ),
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra O'zbekistonda mulk qanday shakllarda bo'ladi?",
    ['Xususiy va ommaviy', 'Davlat va kooperativ', 'Shaxsiy va jamoa', 'Xususiy, jamoa va davlat'],
    "Fuqarolik kodeksiga ko'ra O'zbekiston Respublikasida mulk xususiy va ommaviy shakllarda bo'ladi. Ommaviy mulkka davlat mulki kiradi. «Kooperativ», «jamoa» kabi bo'linish sovet davridagi tasnifga xos bo'lib, amaldagi Kodeksdagi mulk shakllari emas.",
  ),
  mc(
    T3,
    1,
    "Bir shaxsning boshqa shaxsga shartnoma tuzish haqidagi, barcha muhim shartlarni o'z ichiga olgan taklifi qanday ataladi?",
    ['Oferta', 'Aksept', 'Ishonchnoma', 'Vasiyatnoma'],
    "Shartnoma tuzish haqidagi aniq va muhim shartlarni o'z ichiga olgan taklif oferta deyiladi. Ofertani qabul qilish to'g'risidagi javob — aksept. Ishonchnoma vakillik uchun beriladi, vasiyatnoma esa meros bilan bog'liq hujjat.",
  ),
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra meros qanday asoslarda amalga oshiriladi?",
    ["Vasiyat bo'yicha va qonun bo'yicha", "Faqat vasiyat bo'yicha", "Faqat qonun bo'yicha", "Faqat notarius qarori bo'yicha"],
    "Meros vasiyat bo'yicha va qonun bo'yicha amalga oshiriladi. Agar vasiyatnoma bo'lmasa yoki u merosning hammasini qamrab olmasa, qonun bo'yicha meros qo'llaniladi: merosxo'rlar navbat tartibida chaqiriladi. Notarius esa merosni rasmiylashtiradi, lekin merosxo'rlarni o'zi belgilamaydi.",
  ),
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra yuridik shaxslar faoliyat maqsadiga qarab qanday turlarga bo'linadi?",
    ['Tijorat va notijorat tashkilotlari', 'Davlat va xususiy tashkilotlar', 'Ichki va xorijiy tashkilotlar', 'Yirik va kichik tashkilotlar'],
    "Yuridik shaxslar asosiy maqsadiga ko'ra ikki turga bo'linadi: tijorat tashkilotlari (asosiy maqsadi — foyda olish, masalan mas'uliyati cheklangan jamiyat, aksiyadorlik jamiyati) va notijorat tashkilotlari (foyda olishni asosiy maqsad qilmaydi, masalan jamoat birlashmalari, jamoat fondlari, muassasalar).",
  ),
  mc(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra bitimlar qanday shaklda tuziladi?",
    [
      "Og'zaki yoki yozma (oddiy yoki notarial) shaklda",
      'Faqat yozma shaklda',
      'Faqat notarial shaklda',
      "Faqat og'zaki shaklda",
    ],
    "Fuqarolik kodeksiga ko'ra bitimlar og'zaki yoki yozma shaklda tuziladi, yozma shakl esa oddiy yoki notarial bo'ladi. Qonunda yozma yoki notarial shakl talab qilinmagan bitimlar (masalan, kundalik mayda xaridlar) og'zaki tuzilishi mumkin.",
  ),
  sh(
    T3,
    1,
    "Fuqarolik kodeksiga ko'ra umumiy da'vo muddati necha yil? Javobni son bilan yozing.",
    '3',
    "Da'vo muddati — huquqi buzilgan shaxs sudga murojaat qilib, o'z huquqini himoya qilishi mumkin bo'lgan muddat. Fuqarolik kodeksiga ko'ra umumiy da'vo muddati uch yil. Ayrim talablar uchun qonunda qisqaroq maxsus muddatlar belgilanishi mumkin.",
  ),
  sh(
    T3,
    1,
    "Ofertani olgan shaxsning uni qabul qilishi to'g'risidagi javobi qanday ataladi? Javobni bitta so'z bilan yozing.",
    ['aksept', 'aktsept', 'akcept', 'akseptlash'],
    "Shartnoma tuzish taklifi oferta, uni to'liq va so'zsiz qabul qilish haqidagi javob esa aksept deyiladi. Oferta yuborgan taraf aksept olgan paytda shartnoma tuzilgan hisoblanadi.",
  ),
]);

const t3d2 = practice(T3, 2, 7302, [
  mc(
    T3,
    2,
    "O'n to'rt yoshdan o'n sakkiz yoshgacha bo'lgan voyaga yetmagan ota-onasining roziligisiz quyidagilardan qaysi birini mustaqil amalga oshirishi mumkin?",
    ["O'z ish haqi va stipendiyasini tasarruf etish", 'Unga hadya qilingan kvartirani sotish', "Avtomobilni garovga qo'yish", 'Qimmatbaho mulkni hadya qilish'],
    "Fuqarolik kodeksiga ko'ra 14 yoshdan 18 yoshgacha bo'lgan voyaga yetmaganlar o'z ish haqi, stipendiyasi va boshqa daromadlarini mustaqil tasarruf etadi, mayda maishiy bitimlarni tuzadi. Boshqa bitimlarni (kvartira sotish, garovga qo'yish va hokazo) esa ota-onasi, farzandlikka oluvchilari yoki homiylarining yozma roziligi bilan tuzadi.",
  ),
  mc(
    T3,
    2,
    "Fuqarolik huquqida emansipatsiya nima?",
    [
      "16 yoshga to'lgan, mehnat shartnomasi bo'yicha ishlayotgan yoki ota-ona roziligi bilan tadbirkorlik qilayotgan voyaga yetmaganni to'liq muomalaga layoqatli deb e'lon qilish",
      "14 yoshga to'lgan voyaga yetmaganni nikohdan o'tishi munosabati bilan to'liq muomalaga layoqatli deb e'lon qilish",
      'Voyaga yetgan shaxsni sud tartibida muomalaga layoqatsiz deb topish',
      'Ota-onasidan ajralgan voyaga yetmaganga vasiy tayinlash',
    ],
    "Emansipatsiya — 16 yoshga to'lgan va mehnat shartnomasi bo'yicha ishlayotgan yoki ota-onasining roziligi bilan tadbirkorlik bilan shug'ullanayotgan voyaga yetmaganni to'liq muomalaga layoqatli deb e'lon qilish. Bu ota-onaning roziligi bilan vasiylik va homiylik organi qarori orqali, rozilik bo'lmasa — sud qarori bilan amalga oshiriladi.",
  ),
  mc(
    T3,
    2,
    "Umumiy qoidaga ko'ra, fuqaro yashash joyida u haqda qancha vaqt mobaynida ma'lumot bo'lmasa, sud tomonidan vafot etgan deb e'lon qilinishi mumkin?",
    ['3 yil', '1 yil', '5 yil', '6 oy'],
    "Fuqarolik kodeksiga ko'ra fuqaroning yashash joyida u haqda uch yil mobaynida ma'lumot bo'lmasa, sud uni vafot etgan deb e'lon qilishi mumkin. Agar u hayot uchun xavfli vaziyatda bedarak yo'qolgan bo'lsa — olti oy. Bir yil esa bedarak yo'qolgan deb topish uchun zarur muddat.",
  ),
  mc(
    T3,
    2,
    "Quyidagilardan qaysi biri majburiyatlar bajarilishini ta'minlash usuli hisoblanmaydi?",
    ["Da'vo muddati", 'Garov', 'Kafillik', 'Zakalat'],
    "Fuqarolik kodeksida majburiyatlar bajarilishini ta'minlash usullari: neustoyka (jarima, penya), garov, qarzdorning mol-mulkini ushlab qolish, kafillik, kafolat va zakalat. Da'vo muddati esa buzilgan huquqni sud orqali himoya qilish muddati bo'lib, ta'minlash usuli emas.",
  ),
  mc(
    T3,
    2,
    "Fuqarolik huquqiga ko'ra zararning tarkibiga nimalar kiradi?",
    ['Haqiqiy zarar va boy berilgan foyda', 'Faqat haqiqiy zarar', "Faqat ma'naviy zarar", 'Faqat jarima va penya'],
    "Zarar ikki qismdan iborat: haqiqiy zarar (buzilgan huquqni tiklash uchun qilingan yoki qilinishi lozim bo'lgan xarajatlar, mol-mulkning yo'qolishi yoki shikastlanishi) va boy berilgan foyda (huquq buzilmaganda olinishi mumkin bo'lgan daromad). Ma'naviy zarar alohida tartibda qoplanadi, jarima va penya esa neustoyka turlari.",
  ),
  mc(
    T3,
    2,
    "Merosxo'r merosni qabul qilish uchun qaysi muddat ichida notariusga ariza berishi kerak?",
    ['Meros ochilgan kundan boshlab olti oy ichida', 'Meros qoldiruvchi vafot etgandan keyin bir yil ichida', "Vasiyatnoma e'lon qilingan kundan boshlab uch oy ichida", 'Meros ochilgan kundan boshlab uch yil ichida'],
    "Meros meros qoldiruvchi vafot etgan kuni ochiladi. Merosni qabul qilish uchun merosxo'r meros ochilgan kundan boshlab olti oy ichida notariusga ariza beradi yoki merosni haqiqatda egallaydi. Bu muddat o'tkazib yuborilsa, uni faqat sud tiklashi mumkin.",
  ),
  mc(
    T3,
    2,
    "Fuqarolik kodeksiga ko'ra qonun bo'yicha birinchi navbatdagi merosxo'rlar kimlar?",
    ["Meros qoldiruvchining bolalari, eri (xotini) va ota-onasi", 'Meros qoldiruvchining aka-uka va opa-singillari', 'Meros qoldiruvchining bobosi va buvisi', 'Faqat meros qoldiruvchining bolalari'],
    "Qonun bo'yicha birinchi navbatdagi merosxo'rlar — meros qoldiruvchining bolalari (shu jumladan farzandlikka olinganlar), eri (xotini) va ota-onasi; ular teng ulushlarda meros oladi. Aka-uka, opa-singillar, bobo va buvilar keyingi (ikkinchi) navbatga kiradi va birinchi navbatdagilar bo'lmagandagina chaqiriladi.",
  ),
  mc(
    T3,
    2,
    "Topilgan ashyo haqida tegishli organga xabar berilgan kundan boshlab olti oy ichida ashyoning egasi aniqlanmasa yoki u o'z huquqini bildirmasa, nima bo'ladi?",
    ["Ashyoni topgan shaxs unga mulk huquqini oladi", "Ashyo avtomatik ravishda davlat mulkiga o'tadi", "Ashyo kim oshdi savdosida sotilib, puli byudjetga o'tkaziladi", "Ashyo yana olti oy saqlanadi, so'ng yo'q qilinadi"],
    "Fuqarolik kodeksiga ko'ra topilgan ashyo haqida xabar berilganidan keyin olti oy ichida uni olishga huquqli shaxs aniqlanmasa yoki o'z huquqini bildirmasa, ashyoni topgan shaxs unga mulk huquqini oladi. Ashyo o'z-o'zidan davlat mulkiga o'tmaydi va kim oshdi savdosida sotilmaydi.",
  ),
  sh(
    T3,
    2,
    "Mulkdor bo'lmagan shaxs ko'chmas mulkka vijdonan, ochiq va uzluksiz o'z mulki kabi egalik qilsa, necha yildan so'ng unga mulk huquqini oladi (egalik qilish muddati)? Javobni son bilan yozing.",
    '15',
    "Fuqarolik kodeksiga ko'ra mol-mulkka vijdonan, ochiq va uzluksiz o'z mulki kabi egalik qilgan shaxs ko'chmas mulkka o'n besh yil, boshqa mol-mulkka besh yil egalik qilgach, unga mulk huquqini oladi. Davlat ro'yxatidan o'tkazilishi lozim bo'lgan mulkka huquq ro'yxatdan o'tkazilgan paytdan vujudga keladi.",
  ),
  sh(
    T3,
    2,
    "Fuqaroning yashash joyida u haqda kamida necha yil davomida ma'lumot bo'lmasa, sud uni bedarak yo'qolgan deb topishi mumkin? Javobni son bilan yozing.",
    '1',
    "Fuqarolik kodeksiga ko'ra fuqaroning yashash joyida u haqda bir yil davomida ma'lumot bo'lmasa, manfaatdor shaxslarning arizasiga binoan sud uni bedarak yo'qolgan deb topishi mumkin. Vafot etgan deb e'lon qilish uchun esa umumiy holda uch yil kerak.",
  ),
]);

const t3d3 = practice(T3, 3, 7303, [
  mc(
    T3,
    3,
    "12 yoshli Jasur otasining jamg'armasidan so'ramasdan olgan pulga do'kondan qimmatbaho smartfon sotib oldi. Ota-onasi bitimga rozi emas. Bu bitim qanday baholanadi?",
    [
      "Bitim haqiqiy emas: 6–14 yoshdagi bola mustaqil ravishda faqat mayda maishiy va shunga o'xshash bitimlarni tuza oladi",
      "Bitim haqiqiy: 12 yoshli bola har qanday bitimni mustaqil tuza oladi",
      "Bitim haqiqiy, chunki do'kon xaridorning yoshini bilmagan",
      "Bitim haqiqiy, chunki to'lov naqd pulda amalga oshirilgan",
    ],
    "Fuqarolik kodeksiga ko'ra 14 yoshga to'lmagan voyaga yetmaganlar nomidan bitimlarni ularning ota-onasi (farzandlikka oluvchilari, vasiylari) tuzadi. 6 yoshdan 14 yoshgacha bo'lganlar mustaqil ravishda faqat mayda maishiy bitimlarni, tekin foyda olishga qaratilgan bitimlarni va qonuniy vakil bergan mablag'larni tasarruf etish bitimlarini tuzishi mumkin. Qimmatbaho telefon xaridi mayda maishiy bitim emas, pul ham Jasurga berilmagan, shuning uchun bitim haqiqiy emas.",
  ),
  mc(
    T3,
    3,
    "17 yoshli Dilnoza mehnat shartnomasi bo'yicha ishlaydi. U o'z ish haqiga noutbuk sotib olmoqchi, ota-onasi esa bunga qarshi. Dilnoza bu bitimni mustaqil tuzishga haqlimi?",
    [
      "Haqli: 14–18 yoshdagi voyaga yetmagan o'z ish haqini mustaqil tasarruf etadi",
      "Haqli emas: 18 yoshgacha har qanday bitim uchun ota-onaning yozma roziligi kerak",
      "Haqli emas: u faqat vasiylik va homiylik organining ruxsati bilan xarid qila oladi",
      "Haqli, lekin faqat noutbuk narxi eng kam ish haqidan oshmasa",
    ],
    "Fuqarolik kodeksiga ko'ra 14 yoshdan 18 yoshgacha bo'lgan voyaga yetmaganlar ota-onasining roziligisiz o'z ish haqi, stipendiyasi va boshqa daromadlarini mustaqil tasarruf etishga haqli. Noutbuk Dilnozaning ish haqiga sotib olinmoqda, shuning uchun ota-ona roziligi talab qilinmaydi.",
  ),
  sh(
    T3,
    3,
    "Fuqaro vasiyatnoma qoldirmay vafot etdi. Undan xotini, ikki o'g'li, onasi va ukasi qoldi. Er-xotinning umumiy mulkidan marhumning ulushi ajratilgandan keyin meros mulki 120 mln so'mni tashkil etdi. Barcha merosxo'rlar merosni qabul qildi. Marhumning onasi qancha meros oladi? Javobni mln so'mda yozing.",
    '30',
    "Qonun bo'yicha birinchi navbatdagi merosxo'rlar — bolalar, er (xotin) va ota-ona; ular teng ulushda meros oladi. Bu yerda ular: xotini, ikki o'g'li va onasi — jami 4 kishi. Uka ikkinchi navbatga kiradi va birinchi navbatdagilar bor bo'lgani uchun meros olmaydi. Demak, onaning ulushi: $120 : 4 = 30$ mln so'm.",
  ),
  mc(
    T3,
    3,
    "«Alfa» firmasi «Beta» firmasiga mahsulot sotish haqida oferta yubordi va unda javob berish uchun 10 kunlik muddat ko'rsatdi. «Beta» ofertani 20-kuni qabul qilganini bildirdi. Bu holatda shartnoma qanday baholanadi?",
    [
      "Oferta asosida shartnoma tuzilmagan, chunki aksept belgilangan muddat o'tgandan keyin berilgan",
      "Shartnoma tuzilgan, chunki aksept istalgan vaqtda berilishi mumkin",
      "Shartnoma tuzilgan, chunki «Beta» roziligini yozma ravishda bildirgan",
      "Shartnoma 10-kuni tuzilgan hisoblanadi, chunki oferta muddati shu kuni tugagan",
    ],
    "Muddat ko'rsatilgan oferta yuborilganda shartnoma aksept shu muddat ichida olingan taqdirdagina tuzilgan hisoblanadi. «Beta» 10 kunlik muddat o'tgach, 20-kuni javob bergan, shuning uchun dastlabki oferta asosida shartnoma tuzilmagan. Bunday kechikkan javobni «Alfa» endi yangi taklif sifatida ko'rib chiqishi mumkin.",
  ),
  sh(
    T3,
    3,
    "Yetkazib berish shartnomasiga ko'ra mahsulot qiymati 50 mln so'm. Shartnomada kechiktirilgan har bir kun uchun mahsulot qiymatining 0,1 foizi miqdorida penya belgilangan. Yetkazib beruvchi mahsulotni 20 kun kechiktirdi. Penya miqdorini toping. Javobni ming so'mda yozing.",
    '1000',
    "Bir kunlik penya: $50\\,000\\,000 \\cdot 0{,}001 = 50\\,000$ so'm. 20 kun uchun: $50\\,000 \\cdot 20 = 1\\,000\\,000$ so'm, ya'ni 1000 ming so'm. Penya — neustoykaning bir turi bo'lib, majburiyat bajarilishi kechiktirilgan har bir davr uchun hisoblanadi.",
  ),
  mc(
    T3,
    3,
    "Ijaraga beruvchi shartnomani buzib, do'kon ijarachisining binosini 10 kunga elektrdan uzib qo'ydi. Natijada muzlatgichdagi 2 mln so'mlik mahsulot buzildi, do'kon esa shu kunlarda olishi mumkin bo'lgan 5 mln so'm daromadni olmadi. Buzilgan mahsulot qiymati zararning qaysi turiga kiradi?",
    ['Haqiqiy zarar', 'Boy berilgan foyda', "Ma'naviy zarar", 'Penya'],
    "Haqiqiy zarar — mol-mulkning yo'qolishi yoki shikastlanishi va buzilgan huquqni tiklash xarajatlari; buzilgan mahsulot (2 mln so'm) aynan shunga kiradi. Olinmay qolgan 5 mln so'm daromad esa boy berilgan foyda. Ikkalasi birgalikda zarar tarkibini tashkil etadi va aybdor tarafdan undiriladi.",
  ),
  mc(
    T3,
    3,
    "Fuqaro tog'da qor ko'chkisi tushgan paytda (hayot uchun xavfli vaziyatda) bedarak yo'qoldi. Uni sud tartibida vafot etgan deb e'lon qilish uchun u haqda kamida qancha vaqt ma'lumot bo'lmasligi kerak?",
    ['6 oy', '3 yil', '1 yil', '2 yil'],
    "Umumiy qoidaga ko'ra fuqaro u haqda uch yil ma'lumot bo'lmasa vafot etgan deb e'lon qilinadi. Ammo u o'lim xavfi bo'lgan yoki baxtsiz hodisadan halok bo'lgan deb taxmin qilishga asos beradigan vaziyatda bedarak yo'qolgan bo'lsa, bu muddat olti oy. Qor ko'chkisi — aynan shunday vaziyat. Ikki yil esa harbiy harakatlar tugaganidan keyin hisoblanadigan muddat.",
  ),
  mc(
    T3,
    3,
    "Xaridor uy sotib olish shartnomasi bo'yicha sotuvchiga 5 mln so'm zakalat berdi. Keyin sotuvchi o'z aybi bilan shartnomani bajarishdan bosh tortdi. Sotuvchi xaridorga qancha pul to'lashi shart (zararlarni hisobga olmaganda)?",
    ["10 mln so'm", "5 mln so'm", "Hech narsa to'lamaydi", "15 mln so'm"],
    "Zakalat — shartnoma tuzilganining dalili va uning bajarilishini ta'minlash usuli. Agar shartnoma zakalat olgan tarafning aybi bilan bajarilmasa, u zakalatning ikki baravar miqdorini to'lashi shart: $5 \\cdot 2 = 10$ mln so'm. Agar xaridor (zakalat bergan taraf) aybdor bo'lganida, zakalat sotuvchida qolar edi.",
  ),
  mc(
    T3,
    3,
    "Bank fuqaro Karimovga kredit berdi. Karimovning do'sti bank bilan shartnoma tuzib, agar Karimov qarzni to'lamasa, uning majburiyati uchun bank oldida javob berishini o'z zimmasiga oldi. Majburiyatni ta'minlashning bu usuli qanday ataladi?",
    ['Kafillik', 'Garov', 'Zakalat', 'Ushlab qolish'],
    "Kafillik shartnomasiga ko'ra kafil boshqa shaxsning kreditori oldida o'sha shaxs majburiyatini to'liq yoki qisman bajarishi uchun javob berish majburiyatini oladi. Garovda esa muayyan mol-mulk ta'minot bo'ladi, zakalatda pul summasi oldindan beriladi, ushlab qolishda kreditor qarzdorning ashyosini o'zida saqlab turadi.",
  ),
  mc(
    T3,
    3,
    "Fuqaro ko'chada 2 mln so'm pul solingan hamyonni topib, egasiga qaytardi. Fuqarolik kodeksiga ko'ra u egasidan qancha miqdorda mukofot talab qilishga haqli?",
    ["Topilma qiymatining 20 foizigacha, ya'ni 400 ming so'mgacha", "Topilma qiymatining 10 foizigacha, ya'ni 200 ming so'mgacha", "Topilma qiymatining yarmi, ya'ni 1 mln so'm", "Mukofot talab qilishga haqli emas"],
    "Fuqarolik kodeksiga ko'ra ashyoni topgan shaxs uni olishga huquqli shaxsdan topilma qiymatining yigirma foizigacha miqdorda mukofot talab qilishga haqli. $2\\,000\\,000 \\cdot 0{,}2 = 400\\,000$ so'm. Shu sababli 10 foiz yoki 50 foiz haqidagi variantlar noto'g'ri, mukofot so'rash huquqi esa qonunda bevosita nazarda tutilgan.",
  ),
]);

// ───────────────────────────── Mehnat huquqi ─────────────────────────────

const t4d1 = practice(T4, 1, 7401, [
  mc(
    T4,
    1,
    "Mehnat kodeksiga ko'ra ish vaqtining normal davomiyligi haftasiga necha soatdan oshmasligi kerak?",
    ['40 soat', '36 soat', '42 soat', '48 soat'],
    "Mehnat kodeksiga ko'ra ish vaqtining normal davomiyligi haftasiga qirq soatdan oshmasligi kerak. 36 soat esa 16–18 yoshli xodimlar kabi ayrim toifalar uchun belgilangan qisqartirilgan ish vaqti.",
  ),
  mc(
    T4,
    1,
    "O'zbekiston Respublikasining amaldagi (yangi) Mehnat kodeksi qachondan kuchga kirgan?",
    ['2023-yil 30-apreldan', '1996-yil 1-apreldan', '2022-yil 28-oktabrdan', '2024-yil 1-yanvardan'],
    "Yangi Mehnat kodeksi 2022-yil 28-oktabrda qonun bilan tasdiqlangan va 2023-yil 30-apreldan kuchga kirgan. Shu kundan boshlab 1995-yilda qabul qilingan eski Mehnat kodeksi o'z kuchini yo'qotgan.",
  ),
  mc(
    T4,
    1,
    "Mehnat shartnomasining tomonlari kimlar?",
    ['Xodim va ish beruvchi', 'Xodim va kasaba uyushmasi', "Ish beruvchi va davlat mehnat inspeksiyasi", "Xodim va mahalla fuqarolar yig'ini"],
    "Mehnat shartnomasi xodim va ish beruvchi o'rtasidagi kelishuvdir: xodim muayyan mehnat vazifasini bajarishni, ish beruvchi esa ish haqi to'lash va mehnat sharoitlarini ta'minlashni o'z zimmasiga oladi. Kasaba uyushmasi va mehnat inspeksiyasi shartnoma tarafi emas, ular xodim huquqlarini himoya qiladi va nazorat qiladi.",
  ),
  mc(
    T4,
    1,
    "Mehnat kodeksiga ko'ra xodimga beriladigan har yilgi asosiy mehnat ta'tilining eng kam davomiyligi qancha?",
    ['21 kalendar kun', '15 ish kuni', '30 kalendar kun', '14 kalendar kun'],
    "Yangi Mehnat kodeksiga ko'ra har yilgi asosiy ta'til kamida yigirma bir kalendar kun. Eski kodeksda bu muddat 15 ish kuni edi. 30 kalendar kun — 18 yoshga to'lmagan xodimlar va I, II guruh nogironligi bo'lgan shaxslar uchun uzaytirilgan ta'til.",
  ),
  mc(
    T4,
    1,
    "Mehnat qonunchiligiga ko'ra majburiy mehnat ...",
    ['taqiqlanadi', "ish beruvchining buyrug'i bilan ruxsat etiladi", "kasaba uyushmasining roziligi bilan ruxsat etiladi", "faqat dam olish kunlarida ruxsat etiladi"],
    "Majburiy mehnat, ya'ni biror jazo qo'llash bilan tahdid qilib ishga majburlash Konstitutsiya va Mehnat kodeksi bilan taqiqlanadi. Ish beruvchining buyrug'i yoki kasaba uyushmasi roziligi uni qonuniy qilmaydi.",
  ),
  mc(
    T4,
    1,
    "Ishga qabul qilishda quyidagi asoslardan qaysi biri bo'yicha rad etish kamsitish hisoblanadi?",
    ["Nomzodning jinsi yoki millati", "Lavozim uchun zarur bo'lgan malakaning yo'qligi", "Ish uchun talab qilinadigan haydovchilik guvohnomasining yo'qligi", "Lavozimga talab qilinadigan ixtisoslik bo'yicha diplomning yo'qligi"],
    "Mehnat kodeksi mehnat sohasida kamsitishni taqiqlaydi: jinsi, irqi, millati, tili, dini, ijtimoiy kelib chiqishi va ishchanlik fazilatlariga aloqasi bo'lmagan boshqa holatlarga ko'ra cheklash mumkin emas. Malaka, diplom yoki haydovchilik guvohnomasi kabi ishning xususiyatidan kelib chiqadigan talablar esa kamsitish hisoblanmaydi.",
  ),
  mc(
    T4,
    1,
    "Jamoa shartnomasi nima?",
    [
      "Ish beruvchi bilan xodimlar (ularning vakillari) o'rtasida ijtimoiy-mehnat munosabatlarini tartibga soluvchi hujjat",
      "Ikki ish beruvchi o'rtasida tuziladigan tijorat shartnomasi",
      "Bitta xodim bilan tuziladigan individual mehnat shartnomasi",
      "Ish beruvchi bilan bank o'rtasidagi ish haqi to'lash haqidagi shartnoma",
    ],
    "Jamoa shartnomasi — tashkilotda ish beruvchi va xodimlar (odatda kasaba uyushmasi orqali) o'rtasida tuziladigan, ijtimoiy-mehnat munosabatlarini tartibga soluvchi hujjat. Unda ish haqi, ish vaqti, qo'shimcha imtiyozlar kabi masalalar kelishiladi. Individual mehnat shartnomasi esa har bir xodim bilan alohida tuziladi.",
  ),
  mc(
    T4,
    1,
    "Mehnat kodeksiga ko'ra dastlabki sinov muddati umumiy qoidaga ko'ra (tashkilot rahbarlari, ularning o'rinbosarlari va bosh buxgalterlardan tashqari) necha oydan oshmasligi kerak?",
    ['3 oy', '1 oy', '6 oy', '1 yil'],
    "Ishga qabul qilishda xodimning topshirilgan ishga muvofiqligini tekshirish uchun dastlabki sinov belgilanishi mumkin. Mehnat kodeksiga ko'ra uning muddati umumiy qoidaga ko'ra uch oydan oshmasligi kerak. Tashkilot rahbarlari, ularning o'rinbosarlari, bosh buxgalterlar va bo'linma rahbarlari uchun esa olti oygacha bo'lishi mumkin.",
  ),
  sh(
    T4,
    1,
    "Umumiy qoidaga ko'ra shaxs necha yoshdan boshlab ishga qabul qilinishi mumkin? Javobni son bilan yozing.",
    '16',
    "Mehnat kodeksiga ko'ra ishga qabul qilishga o'n olti yoshdan yo'l qo'yiladi. Ayrim istisnolar bor: masalan, 15 yoshga to'lgan shaxs ota-onasidan birining yoki ularning o'rnini bosuvchi shaxsning yozma roziligi bilan ishga qabul qilinishi mumkin.",
  ),
  sh(
    T4,
    1,
    "Xodimlarning mehnat va ijtimoiy-iqtisodiy huquqlarini himoya qilish uchun tuziladigan ixtiyoriy jamoat birlashmasi qanday ataladi? Javobni ikki so'z bilan yozing.",
    ['kasaba uyushmasi', 'kasaba uyushmalari', 'kasaba uyushma', "kasaba uyushmasi qo'mitasi"],
    "Kasaba uyushmasi — xodimlarning mehnat va ijtimoiy-iqtisodiy huquqlari hamda manfaatlarini himoya qilish uchun ixtiyoriy asosda tuziladigan jamoat birlashmasi. U xodimlar nomidan ish beruvchi bilan jamoa shartnomasini tuzishda ishtirok etadi.",
  ),
]);

const t4d2 = practice(T4, 2, 7402, [
  mc(
    T4,
    2,
    "Mehnat kodeksiga ko'ra muddatli mehnat shartnomasi qancha muddatdan oshmagan muayyan muddatga tuziladi?",
    ['3 yil', '5 yil', '1 yil', '2 yil'],
    "Mehnat kodeksiga ko'ra mehnat shartnomasi nomuayyan muddatga yoki uch yildan ko'p bo'lmagan muayyan muddatga tuziladi. Muddatli shartnoma uzaytirilganda uning jami muddati besh yildan oshmasligi kerak. Shartnomada muddat ko'rsatilmagan bo'lsa, u nomuayyan muddatga tuzilgan hisoblanadi.",
  ),
  mc(
    T4,
    2,
    "Quyidagi shaxslardan qaysi biri bilan mehnat shartnomasi tuzishda dastlabki sinov belgilanmaydi?",
    [
      "17 yoshli xodim",
      "Bosh buxgalter lavozimiga qabul qilinayotgan 40 yoshli shaxs",
      "Bir yil muddatga ishga olinayotgan haydovchi",
      "Nomuayyan muddatga ishga olinayotgan 25 yoshli dasturchi",
    ],
    "Mehnat kodeksiga ko'ra dastlabki sinov o'n sakkiz yoshga to'lmagan shaxslarga, homilador ayollarga, uch yoshga to'lmagan bolasi bor ayollarga (va bunday bolani yolg'iz tarbiyalayotgan otalarga), olti oygacha muddatga ishga olinayotganlarga belgilanmaydi. 17 yoshli xodim shu toifaga kiradi. Bosh buxgalterga esa sinov muddati olti oygacha belgilanishi mumkin.",
  ),
  mc(
    T4,
    2,
    "Umumiy qoidaga ko'ra (dastlabki sinov muddatidan tashqari) xodim mehnat shartnomasini o'z tashabbusi bilan bekor qilish uchun ish beruvchini qanday ogohlantirishi kerak?",
    ['Kamida ikki hafta oldin yozma ravishda', 'Kamida ikki oy oldin yozma ravishda', "Kamida uch kun oldin og'zaki", 'Ogohlantirmasdan, istalgan kuni ketishi mumkin'],
    "Xodim mehnat shartnomasini o'z tashabbusi bilan istalgan vaqtda bekor qilishi mumkin, lekin buning uchun ish beruvchini kamida ikki hafta (14 kalendar kun) oldin yozma ravishda ogohlantiradi. Taraflar kelishuvi bilan shartnoma bu muddat tugashidan oldin ham bekor qilinishi mumkin. Uch kunlik yozma ogohlantirish esa faqat dastlabki sinov davrida qo'llaniladi.",
  ),
  mc(
    T4,
    2,
    "Mehnat kodeksiga ko'ra 16 yoshdan 18 yoshgacha bo'lgan xodimlar uchun ish vaqti haftasiga necha soatdan oshmasligi kerak?",
    ['36 soat', '24 soat', '40 soat', '30 soat'],
    "18 yoshga to'lmagan xodimlar uchun qisqartirilgan ish vaqti belgilanadi: 16 yoshdan 18 yoshgacha bo'lganlar uchun haftasiga ko'pi bilan 36 soat, 15 yoshdan 16 yoshgacha bo'lganlar uchun esa 24 soat. 40 soat — umumiy normal ish vaqti.",
  ),
  mc(
    T4,
    2,
    "Mehnat kodeksiga ko'ra 18 yoshga to'lmagan xodimlarga beriladigan har yilgi asosiy uzaytirilgan ta'til necha kalendar kun?",
    ['30 kalendar kun', '21 kalendar kun', '24 kalendar kun', '36 kalendar kun'],
    "Barcha xodimlar uchun eng kam asosiy ta'til — 21 kalendar kun. 18 yoshga to'lmagan xodimlar hamda I va II guruh nogironligi bo'lgan xodimlarga esa o'ttiz kalendar kunlik uzaytirilgan asosiy ta'til beriladi.",
  ),
  mc(
    T4,
    2,
    "Quyidagilardan qaysi biri Mehnat kodeksida nazarda tutilgan intizomiy jazo chorasi hisoblanmaydi?",
    ["Ish haqini butunlay to'lamaslik", 'Hayfsan', 'Jarima', 'Mehnat shartnomasini bekor qilish'],
    "Mehnat kodeksida intizomiy jazo choralari sifatida hayfsan, jarima va mehnat shartnomasini bekor qilish nazarda tutilgan. Qonunda ko'rsatilmagan jazolarni qo'llash taqiqlanadi. Bajarilgan ish uchun ish haqini to'lamaslik jazo emas, balki ish beruvchining qonunbuzarligi hisoblanadi.",
  ),
  mc(
    T4,
    2,
    "Xodim ish beruvchiga zarar yetkazgani uchun moddiy javobgarlikka tortilsa, undan qaysi zarar undiriladi?",
    [
      "To'g'ridan-to'g'ri haqiqiy zarar (boy berilgan foyda undirilmaydi)",
      "Haqiqiy zarar va boy berilgan foyda",
      "Faqat boy berilgan foyda",
      "Har doim zararning uch baravari",
    ],
    "Mehnat huquqida xodim ish beruvchiga yetkazilgan to'g'ridan-to'g'ri haqiqiy zarar uchun moddiy javobgar bo'ladi; boy berilgan foyda (olinmagan daromad) xodimdan undirilmaydi. Bu fuqarolik huquqidan farq qiladi, u yerda zarar tarkibiga boy berilgan foyda ham kiradi.",
  ),
  mc(
    T4,
    2,
    "Ish beruvchi tashkilotdagi mehnat shartlarini (masalan, ish rejimini) o'zgartirmoqchi. Mehnat kodeksiga ko'ra u xodimni bu haqda qanday ogohlantirishi kerak?",
    ['Kamida ikki oy oldin yozma ravishda', 'Kamida ikki hafta oldin yozma ravishda', "Kamida bir hafta oldin og'zaki", 'Ogohlantirish shart emas'],
    "Mehnat kodeksiga ko'ra ish beruvchi mehnat shartlarining o'zgarishi haqida xodimni kamida ikki oy oldin yozma shaklda, imzo qo'ydirib ogohlantirishi kerak. Bu muddat faqat xodim va ish beruvchining kelishuvi bilan qisqartirilishi mumkin.",
  ),
  sh(
    T4,
    2,
    "Ayollarga beriladigan homiladorlik va tug'ish ta'tilining umumiy davomiyligi (oddiy tug'ruqda) necha kalendar kun? Javobni son bilan yozing.",
    '126',
    "Homiladorlik va tug'ish ta'tili tug'ishdan oldin 70 kalendar kun va tug'ishdan keyin 56 kalendar kun beriladi: $70 + 56 = 126$ kalendar kun. Tug'ish qiyin kechganda yoki ikki va undan ortiq bola tug'ilganda ta'til uzaytiriladi (140 kungacha). Bu davr uchun nafaqa to'lanadi.",
  ),
  sh(
    T4,
    2,
    "Muddatli mehnat shartnomasi uzaytirilganda uning jami muddati necha yildan oshmasligi kerak? Javobni son bilan yozing.",
    '5',
    "Mehnat kodeksiga ko'ra muddatli mehnat shartnomasi uch yildan ko'p bo'lmagan muddatga tuziladi. U uzaytirilishi mumkin, lekin uzaytirilgan shartnomaning jami muddati besh yildan oshmasligi kerak.",
  ),
]);

const t4d3 = practice(T4, 3, 7403, [
  mc(
    T4,
    3,
    "15 yoshli Aziz yozgi ta'til davomida do'konda ishlamoqchi. Otasi bunga yozma rozilik berdi. Ish beruvchi u bilan mehnat shartnomasi tuzishi mumkinmi?",
    [
      "Mumkin: 15 yoshga to'lgan shaxs ota-onasidan birining yozma roziligi bilan ishga qabul qilinishi mumkin",
      "Mumkin emas: ishga faqat 16 yoshdan qabul qilinadi, hech qanday istisno yo'q",
      "Mumkin emas: voyaga yetmaganlar faqat 18 yoshdan ishlay oladi",
      "Mumkin, va buning uchun ota-onaning roziligi umuman talab qilinmaydi",
    ],
    "Mehnat kodeksiga ko'ra ishga qabul qilish umumiy qoidaga ko'ra 16 yoshdan. Biroq 15 yoshga to'lgan shaxs ota-onasidan birining (yoki ularning o'rnini bosuvchi shaxsning) yozma roziligi bilan ishga qabul qilinishi mumkin. Azizning otasi yozma rozilik bergan, demak shartnoma tuzish mumkin; uning ish vaqti esa qisqartirilgan bo'ladi.",
  ),
  mc(
    T4,
    3,
    "Kafe egasi 17 yoshli ofitsiantni dam olish kuni kechasi soat 23:00 dan 03:00 gacha ishlab berishga jalb qilmoqchi va buning uchun ikki baravar haq to'lashni va'da qildi. Bu qonuniymi?",
    [
      "Qonuniy emas: 18 yoshga to'lmagan xodimlarni tungi ishlarga, ish vaqtidan tashqari ishlarga va dam olish kunidagi ishlarga jalb qilish taqiqlanadi",
      "Qonuniy, chunki ikki baravar haq to'lanadi",
      "Qonuniy, agar xodim yozma rozilik bersa",
      "Qonuniy, agar kasaba uyushmasi rozilik bersa",
    ],
    "Mehnat kodeksi 18 yoshga to'lmagan xodimlarni xizmat safariga yuborishni, ish vaqtidan tashqari ishlarga, tungi ishlarga, dam olish va ishlanmaydigan bayram kunlaridagi ishlarga jalb qilishni taqiqlaydi. Bu taqiq voyaga yetmaganning sog'lig'ini himoya qiladi, shuning uchun uni xodimning roziligi yoki yuqori haq bilan chetlab o'tib bo'lmaydi.",
  ),
  mc(
    T4,
    3,
    "Ish beruvchi xodim ayolning homiladorligi haqida bilgach, «tez orada ta'tilga chiqib ketasiz» degan sabab bilan u bilan mehnat shartnomasini bekor qildi. Bu harakat qanday baholanadi?",
    [
      "Noqonuniy: homiladorlik sababli ishdan bo'shatish taqiqlanadi",
      "Qonuniy, agar xodim ikki oy oldin ogohlantirilgan bo'lsa",
      "Qonuniy, agar ish beruvchi bir oylik ish haqi miqdorida kompensatsiya to'lasa",
      "Qonuniy, chunki ish beruvchi xodimlar tarkibini mustaqil belgilaydi",
    ],
    "Mehnat kodeksi homiladorlik yoki bolalari borligi sababli ishga qabul qilishni rad etishni, ishdan bo'shatishni va ish haqini kamaytirishni taqiqlaydi. Bu ayollar uchun belgilangan maxsus kafolat bo'lib, ogohlantirish yoki kompensatsiya to'lash bilan chetlab o'tilmaydi. Shuning uchun bunday ishdan bo'shatish noqonuniy.",
  ),
  mc(
    T4,
    3,
    "Xodim dastlabki sinov davrida ishni qoniqarsiz bajardi va ish beruvchi u bilan mehnat shartnomasini bekor qilmoqchi. Mehnat kodeksiga ko'ra ish beruvchi qanday yo'l tutishi kerak?",
    [
      "Xodimni kamida uch kun oldin yozma ravishda ogohlantirib, uni sinovdan o'tmagan deb topishga asos bo'lgan sabablarni ko'rsatishi kerak",
      "Xodimni kamida ikki oy oldin yozma ravishda ogohlantirishi kerak",
      "Hech qanday ogohlantirishsiz va sababini ko'rsatmasdan ishdan bo'shatishi mumkin",
      "Faqat sud qarori bilan ishdan bo'shatishi mumkin",
    ],
    "Mehnat kodeksiga ko'ra sinov natijasi qoniqarsiz bo'lsa, ish beruvchi sinov muddati tugaguniga qadar mehnat shartnomasini bekor qilishi mumkin. Buning uchun u xodimni kamida uch kun oldin yozma shaklda ogohlantiradi va xodimni sinovdan o'tmagan deb topishga asos bo'lgan sabablarni ko'rsatadi. Sinov davrida xodimning o'zi ham kamida uch kun oldin yozma ogohlantirib ketishi mumkin.",
  ),
  mc(
    T4,
    3,
    "Ish beruvchi xodim bilan tuzilgan mehnat shartnomasida amal qilish muddatini ko'rsatmagan. Keyinchalik u «shartnoma bir yillik edi» deb, bir yil o'tgach xodimni ishdan bo'shatdi. Bu holat qanday baholanadi?",
    [
      "Noqonuniy: muddat ko'rsatilmagan shartnoma nomuayyan muddatga tuzilgan hisoblanadi",
      "Qonuniy: muddat ko'rsatilmagan shartnoma bir yilga tuzilgan hisoblanadi",
      "Qonuniy: muddat ko'rsatilmagan shartnoma uch yilgacha amal qiladi va ish beruvchi uni istalgan paytda tugatadi",
      "Qonuniy: muddat ko'rsatilmagan mehnat shartnomasi haqiqiy emas",
    ],
    "Mehnat kodeksiga ko'ra mehnat shartnomasida uning amal qilish muddati ko'rsatilmagan bo'lsa, shartnoma nomuayyan muddatga tuzilgan hisoblanadi. Shu sababli «muddat tugadi» degan asos bilan xodimni ishdan bo'shatish noqonuniy. Muddatli shartnoma bo'lishi uchun muddat shartnomada aniq ko'rsatilishi kerak.",
  ),
  mc(
    T4,
    3,
    "Xodim ishga 2 soat kechikib kelgani uchun hayfsan oldi. Bir haftadan keyin ish beruvchi aynan shu kechikish uchun unga qo'shimcha ravishda jarima ham soldi. Bu qonuniymi?",
    [
      "Qonuniy emas: bitta intizomiy nojo'ya harakat uchun faqat bitta intizomiy jazo qo'llanilishi mumkin",
      "Qonuniy, agar jarima miqdori oylik ish haqining 30 foizidan oshmasa",
      "Qonuniy, agar kasaba uyushmasi bunga rozilik bergan bo'lsa",
      "Qonuniy: ish beruvchi bitta harakat uchun bir nechta jazoni birga qo'llashi mumkin",
    ],
    "Mehnat qonunchiligida har bir intizomiy nojo'ya harakat uchun faqat bitta intizomiy jazo qo'llanilishi mumkin. Xodimga kechikish uchun hayfsan berilgan, demak shu harakat uchun yana jarima solish noqonuniy — jarimaning miqdori yoki kasaba uyushmasining roziligi bunga ta'sir qilmaydi.",
  ),
  mc(
    T4,
    3,
    "Firma ofis menejeri lavozimiga e'lon berdi: «Faqat 30 yoshgacha bo'lgan erkaklar qabul qilinadi». Lavozim vazifalari jismoniy og'ir mehnat bilan bog'liq emas. Bu talab qanday baholanadi?",
    [
      "Mehnat sohasida kamsitish hisoblanadi va taqiqlanadi",
      "Qonuniy: ish beruvchi nomzodlarga istalgan talabni qo'yishi mumkin",
      "Qonuniy, chunki firma xususiy tashkilot",
      "Qonuniy, agar ish haqi o'rtachadan yuqori bo'lsa",
    ],
    "Mehnat kodeksiga ko'ra jinsi, yoshi va ishchanlik fazilatlariga hamda mehnat natijalariga aloqasi bo'lmagan boshqa holatlarga qarab mehnat huquqlarini cheklash kamsitish hisoblanadi. Ofis menejeri vazifalari jins yoki yoshga bog'liq emas, demak bu talab asossiz. Kamsitish taqiqi xususiy ish beruvchilarga ham tegishli.",
  ),
  mc(
    T4,
    3,
    "Ish beruvchi 25-noyabrda xodimga «1-dekabrdan ish kuningiz soat 8:00 da emas, 7:00 da boshlanadi» deb, ish rejimini o'zgartirish haqida yozma xabar berdi. Xodim bunga rozi emas. Ish beruvchi qanday qoidani buzdi?",
    [
      "Mehnat shartlari o'zgarishi haqida kamida ikki oy oldin yozma ogohlantirish qoidasini",
      "Kamida ikki hafta oldin ogohlantirish qoidasini",
      "Kamida bir oy oldin og'zaki ogohlantirish qoidasini",
      "Hech qanday qoidani buzmadi: ish beruvchi ish rejimini istalgan vaqtda o'zgartirishi mumkin",
    ],
    "Mehnat kodeksiga ko'ra mehnat shartlari o'zgarishi haqida ish beruvchi xodimni kamida ikki oy oldin yozma shaklda ogohlantirishi kerak. 25-noyabrdan 1-dekabrgacha atigi 6 kun, ya'ni muddat buzilgan. Muddat faqat xodim va ish beruvchining kelishuvi bilan qisqartirilishi mumkin, xodim esa rozi emas.",
  ),
  sh(
    T4,
    3,
    "15 yoshli xodim (o'quvchi emas) uchun ish vaqti haftasiga ko'pi bilan necha soat bo'lishi mumkin? Javobni son bilan yozing.",
    '24',
    "18 yoshga to'lmagan xodimlar uchun qisqartirilgan ish vaqti belgilanadi: 15 yoshdan 16 yoshgacha bo'lganlar uchun haftasiga ko'pi bilan 24 soat, 16 yoshdan 18 yoshgacha bo'lganlar uchun 36 soat. O'qish bilan birga ishlaydigan o'quvchilar uchun bu me'yorning yarmi qo'llaniladi.",
  ),
  sh(
    T4,
    3,
    "Bosh buxgalter lavozimiga qabul qilinayotgan xodimga eng ko'pi bilan necha oylik dastlabki sinov muddati belgilanishi mumkin? Javobni son bilan yozing.",
    '6',
    "Mehnat kodeksiga ko'ra dastlabki sinov muddati umumiy qoidaga ko'ra uch oydan oshmasligi kerak. Tashkilot rahbarlari, ularning o'rinbosarlari, bosh buxgalterlar va bo'linma rahbarlari uchun esa u olti oydan oshmasligi kerak. Demak, bosh buxgalterga ko'pi bilan 6 oylik sinov belgilanishi mumkin.",
  ),
]);

const tests: SeedTest[] = [t1d1, t1d2, t1d3, t2d1, t2d2, t2d3, t3d1, t3d2, t3d3, t4d1, t4d2, t4d3];

export default tests;
