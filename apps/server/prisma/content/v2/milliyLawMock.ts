/**
 * Milliy sertifikat — Huquq: 2 ta to'liq mock (45 topshiriq, 90 daqiqa; 1–35 yopiq, 33–35 vaziyatli, 36–45 qisqa javob)
 * (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan. Mazmun 2023-yil tahriridagi Konstitutsiya va amaldagi
 * kodekslarga mos; modda raqamlari so'ralmaydi — tamoyil va qoidalar so'raladi.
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

// Huquq mocklarida moslashtirish va a/b topshiriqlari yo'q (33–35 vaziyatli yopiq, 36–45 bitta qisqa javob).
void mcFixed;
void match;
void ab;

const T = {
  nazariya: 'Davlat va huquq nazariyasi',
  konst: 'Konstitutsiyaviy huquq',
  fuq: 'Fuqarolik huquqi',
  mehnat: 'Mehnat huquqi',
  oila: 'Oila huquqi',
  mj: "Ma'muriy va jinoyat huquqi",
  inson: 'Inson huquqlari',
};

// ───────────────────────────── Huquq: mock #1 ─────────────────────────────

const mock1: SeedQuestion[] = [
  // 1–12: oson
  mc(
    T.nazariya,
    1,
    "Huquq normasining qaysi elementi xulq-atvor qoidasining o'zini, ya'ni subyektlarning huquq va majburiyatlarini ifodalaydi?",
    ['Dispozitsiya', 'Gipoteza', 'Sanksiya', 'Preambula'],
    "Huquq normasi uch elementdan iborat: gipoteza, dispozitsiya va sanksiya. Gipoteza norma qanday shart-sharoitda amal qilishini, sanksiya esa qoida buzilsa qanday noqulay oqibat kelishini ko'rsatadi. Xulq-atvor qoidasining o'zi — dispozitsiyadir. Preambula norma elementi emas, hujjatning kirish qismi.",
  ),
  mc(
    T.konst,
    1,
    "O'zbekiston Respublikasi Konstitutsiyasiga ko'ra O'zbekiston Respublikasining davlat tili qaysi?",
    ["O'zbek tili", "O'zbek va rus tillari", "O'zbek va qoraqalpoq tillari", 'Davlat tili Konstitutsiyada belgilanmagan'],
    "Konstitutsiyada O'zbekiston Respublikasining davlat tili o'zbek tili ekanligi qat'iy belgilangan. Shu bilan birga davlat hududida yashovchi barcha millat va elatlarning tillari, urf-odatlari hurmat qilinishi ta'minlanadi. Rus tili davlat tili emas, qoraqalpoq tili esa Qoraqalpog'iston Respublikasi hududida qo'llanadigan til sifatida alohida tartibga solinadi.",
  ),
  mc(
    T.inson,
    1,
    "Inson huquqlari umumjahon deklaratsiyasi qachon qabul qilingan?",
    ["1948-yil 10-dekabrda", "1945-yil 24-oktabrda", "1966-yil 16-dekabrda", "1989-yil 20-noyabrda"],
    "Inson huquqlari umumjahon deklaratsiyasi BMT Bosh Assambleyasi tomonidan 1948-yil 10-dekabrda qabul qilingan, shuning uchun 10-dekabr Inson huquqlari kuni sifatida nishonlanadi. 1945-yil 24-oktabr — BMT Nizomi kuchga kirgan sana, 1966-yil 16-dekabr — xalqaro paktlar qabul qilingan sana, 1989-yil 20-noyabr — Bola huquqlari to'g'risidagi konvensiya qabul qilingan sana.",
  ),
  mc(
    T.fuq,
    1,
    "Fuqarolik kodeksiga ko'ra fuqaroning to'liq muomala layoqati umumiy qoidaga ko'ra necha yoshdan boshlab vujudga keladi?",
    ['18 yoshdan', '16 yoshdan', '14 yoshdan', '21 yoshdan'],
    "Muomala layoqati — o'z harakatlari bilan fuqarolik huquqlarini olish va majburiyatlarni bajarish qobiliyati. Umumiy qoidaga ko'ra u voyaga yetish bilan, ya'ni 18 yoshga to'lganda to'liq hajmda vujudga keladi. 18 yoshgacha nikohdan o'tish yoki emansipatsiya — bu qoidadan istisnolar.",
  ),
  mc(
    T.oila,
    1,
    "Amaldagi Oila kodeksiga ko'ra nikoh yoshi qanday belgilangan?",
    ['Erkaklar va ayollar uchun 18 yosh', 'Erkaklar uchun 18 yosh, ayollar uchun 17 yosh', 'Erkaklar va ayollar uchun 17 yosh', 'Erkaklar uchun 20 yosh, ayollar uchun 18 yosh'],
    "Oila kodeksiga kiritilgan o'zgartishlardan so'ng nikoh yoshi erkaklar va ayollar uchun bir xil — 18 yosh etib belgilangan. Ilgari ayollar uchun 17 yosh belgilangan edi, hozir bu farq bekor qilingan. Uzrli sabablar bo'lganda nikoh yoshi ko'pi bilan bir yilga kamaytirilishi mumkin.",
  ),
  mc(
    T.mehnat,
    1,
    "Mehnat kodeksiga ko'ra ishga qabul qilishga umumiy qoidaga ko'ra necha yoshdan yo'l qo'yiladi?",
    ['16 yoshdan', '14 yoshdan', '15 yoshdan', '18 yoshdan'],
    "Mehnat kodeksiga ko'ra ishga qabul qilishga umumiy qoidaga ko'ra 16 yoshdan yo'l qo'yiladi. 15 yoshli o'quvchilarni o'qishdan bo'sh vaqtda yengil ishga olish faqat ota-onasidan birining (yoki vasiyning) yozma roziligi bilan istisno tariqasida mumkin. 18 yosh esa ayrim og'ir va zararli ishlar uchun talab qilinadi.",
  ),
  mc(
    T.mj,
    1,
    "Quyidagilardan qaysi biri jinoyat tarkibining elementi hisoblanmaydi?",
    ['Sanksiya', 'Obyekt', 'Subyektiv tomon', 'Obyektiv tomon'],
    "Jinoyat tarkibi to'rt elementdan iborat: obyekt (jinoyat tajovuz qiladigan ijtimoiy munosabatlar), obyektiv tomon (qilmish, oqibat, sababiy bog'lanish), subyekt (javobgarlik yoshiga yetgan aqli raso shaxs) va subyektiv tomon (ayb, motiv, maqsad). Sanksiya esa jinoyat tarkibining emas, jinoyat-huquqiy normaning jazo belgilovchi qismidir.",
  ),
  mc(
    T.nazariya,
    1,
    "Davlat tuzilishi shakliga ko'ra O'zbekiston Respublikasi qanday davlat hisoblanadi?",
    ['Unitar davlat', 'Federativ davlat', 'Konfederatsiya', 'Parlamentli respublika'],
    "Davlat tuzilishi shakliga ko'ra davlatlar unitar, federativ davlatlar va konfederatsiyalarga bo'linadi. O'zbekiston — yagona fuqarolik, yagona konstitutsiya va yagona oliy davlat organlari tizimiga ega unitar davlat. «Parlamentli respublika» esa tuzilish shakli emas, boshqaruv shakliga oid tushuncha.",
  ),
  mc(
    T.konst,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasi Prezidenti necha yil muddatga saylanadi?",
    ['7 yil', '5 yil', '6 yil', '10 yil'],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Prezident fuqarolar tomonidan umumiy, teng va to'g'ridan-to'g'ri saylov huquqi asosida yashirin ovoz berish yo'li bilan yetti yil muddatga saylanadi. Bir shaxs ketma-ket ikki muddatdan ortiq Prezident bo'lishi mumkin emas. 5 yil — Oliy Majlis palatalari va hokimlarning vakolat muddati.",
  ),
  mc(
    T.inson,
    1,
    "Inson huquqlarining «birinchi avlodi»ga qaysi huquqlar kiradi?",
    ['Fuqarolik va siyosiy huquqlar', 'Iqtisodiy, ijtimoiy va madaniy huquqlar', 'Jamoaviy (birdamlik) huquqlari', "Faqat ekologik huquqlar"],
    "Huquqlar tarixiy shakllanishiga ko'ra uch avlodga ajratiladi. Birinchi avlod — fuqarolik va siyosiy huquqlar (yashash, erkinlik, so'z erkinligi, saylash huquqi). Ikkinchi avlod — iqtisodiy, ijtimoiy va madaniy huquqlar, uchinchi avlod — tinchlik, taraqqiyot va sog'lom atrof-muhit kabi jamoaviy huquqlar.",
  ),
  mc(
    T.fuq,
    1,
    "Mulkdorning mulk huquqi mazmunini tashkil etuvchi vakolatlar qaysi qatorda to'g'ri ko'rsatilgan?",
    ['Egalik qilish, foydalanish va tasarruf etish', 'Egalik qilish, foydalanish va meros qilib olish', 'Foydalanish, ijaraga berish va sotish', 'Egalik qilish, saqlash va himoya qilish'],
    "Fuqarolik kodeksiga ko'ra mulk huquqi — shaxsning o'ziga qarashli mol-mulkka o'z xohishi bilan egalik qilish, undan foydalanish va uni tasarruf etish huquqidir. Bu «mulk huquqi triadasi» deb ataladi. Ijaraga berish, sotish yoki hadya qilish tasarruf etish vakolatining ko'rinishlaridir.",
  ),
  mc(
    T.mj,
    1,
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy javobgarlik umumiy qoidaga ko'ra necha yoshdan boshlanadi?",
    ['16 yoshdan', '14 yoshdan', '15 yoshdan', '18 yoshdan'],
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy huquqbuzarlik sodir etilgan paytgacha 16 yoshga to'lgan shaxslar ma'muriy javobgarlikka tortiladi. 16 yoshga to'lmagan voyaga yetmaganlar huquqbuzarlik qilsa, masala qonunda belgilangan boshqa choralar orqali hal etiladi.",
  ),
  // 13–29: o'rta
  mc(
    T.nazariya,
    1,
    "Yuridik faktlar kishilarning irodasiga bog'liqligiga ko'ra qanday turlarga bo'linadi?",
    ['Hodisalar va harakatlar', 'Bitimlar va shartnomalar', 'Jinoyatlar va nizolar', 'Huquqlar va majburiyatlar'],
    "Yuridik fakt — huquqiy munosabatni vujudga keltiruvchi, o'zgartiruvchi yoki bekor qiluvchi hayotiy holat. Kishilar irodasiga bog'liq bo'lmagan faktlar hodisalar (tug'ilish, o'lim, tabiiy ofat), irodaga bog'liqlari esa harakatlar (bitim tuzish, huquqbuzarlik) deyiladi. Bitimlar harakatlarning bir turi xolos.",
  ),
  mc(
    T.konst,
    2,
    "Konstitutsiyaga ko'ra Oliy Majlis Senati qanday tartibda shakllantiriladi?",
    [
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan to'rt nafardan saylanadi, to'qqiz nafari Prezident tomonidan tayinlanadi",
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan olti nafardan saylanadi, o'n olti nafari Prezident tomonidan tayinlanadi",
      "Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan to'rt nafardan saylanadi, o'n olti nafari Prezident tomonidan tayinlanadi",
      "Barcha senatorlar fuqarolar tomonidan to'g'ridan-to'g'ri saylanadi",
    ],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Senat a'zolari Qoraqalpog'iston Respublikasi, viloyatlar va Toshkent shahridan teng miqdorda — to'rt nafardan saylanadi. Senatning to'qqiz nafar a'zosi jamiyatda obro' qozongan fuqarolar orasidan Prezident tomonidan tayinlanadi. Olti nafardan saylash va 16 nafar tayinlash eski tahrirdagi tartib edi.",
  ),
  mc(
    T.fuq,
    2,
    "14 yoshdan 18 yoshgacha bo'lgan voyaga yetmagan shaxs quyidagilardan qaysi birini ota-onasining roziligisiz mustaqil amalga oshirishi mumkin?",
    ["O'z ish haqi va stipendiyasini tasarruf etish", "O'ziga tegishli kvartirani sotish", "Katta miqdorda qarz shartnomasi tuzish", "Avtomobilni hadya qilish"],
    "Fuqarolik kodeksiga ko'ra 14 yoshdan 18 yoshgacha bo'lgan voyaga yetmaganlar bitimlarni, odatda, ota-onasi (farzandlikka oluvchilar yoki homiylar) roziligi bilan tuzadi. Biroq ular o'z ish haqi, stipendiyasi va boshqa daromadlarini mustaqil tasarruf eta oladi. Ko'chmas mulkni sotish, katta qarz olish yoki avtomobilni hadya qilish kabi bitimlar uchun rozilik zarur.",
  ),
  mc(
    T.oila,
    2,
    "Oila kodeksiga ko'ra nikoh umumiy qoidaga ko'ra FHDYO organiga ariza berilgan kundan boshlab qancha vaqt o'tgach tuziladi?",
    ['Bir oy', 'Uch oy', 'Olti oy', "O'n kun"],
    "Nikoh nikohlanuvchilar FHDYO organiga ariza bergan kundan boshlab bir oy o'tgach, ularning shaxsan ishtirokida tuziladi. Uzrli sabablar bo'lsa bu muddat qisqartirilishi, alohida holatlarda (masalan, homiladorlik, bola tug'ilishi) nikoh ariza berilgan kuniyoq tuzilishi mumkin.",
  ),
  mc(
    T.mehnat,
    2,
    "Amaldagi Mehnat kodeksiga ko'ra muddatli mehnat shartnomasi necha yildan ko'p bo'lmagan muddatga tuziladi?",
    ['3 yil', '1 yil', '2 yil', '7 yil'],
    "Mehnat shartnomasi nomuayyan muddatga yoki uch yildan ko'p bo'lmagan muayyan muddatga tuziladi. Muddatli shartnoma uzaytirilishi mumkin, lekin uning umumiy muddati besh yildan oshmasligi kerak. Shartnomada muddat ko'rsatilmagan bo'lsa, u nomuayyan muddatga tuzilgan hisoblanadi.",
  ),
  mc(
    T.mj,
    2,
    "Jinoyat kodeksiga ko'ra qonunda besh yildan ortiq, lekin o'n yildan ko'p bo'lmagan muddatga ozodlikdan mahrum qilish nazarda tutilgan qasddan sodir etilgan jinoyat qaysi toifaga kiradi?",
    ["Og'ir jinoyat", "Uncha og'ir bo'lmagan jinoyat", "O'ta og'ir jinoyat", 'Ijtimoiy xavfi katta bo\'lmagan jinoyat'],
    "Jinoyat kodeksi jinoyatlarni to'rt toifaga bo'ladi. Qasddan sodir etilgan jinoyatlar uchun: 3 yilgacha — ijtimoiy xavfi katta bo'lmagan, 3 yildan 5 yilgacha — uncha og'ir bo'lmagan, 5 yildan 10 yilgacha — og'ir, 10 yildan ortiq yoki umrbod ozodlikdan mahrum qilish — o'ta og'ir jinoyat. Demak, bu jinoyat og'ir jinoyat toifasiga kiradi.",
  ),
  mc(
    T.inson,
    2,
    "Bola huquqlari to'g'risidagi konvensiyaga ko'ra kim «bola» deb hisoblanadi?",
    ["18 yoshga to'lmagan har bir inson (agar qonunda voyaga yetish ertaroq belgilanmagan bo'lsa)", "16 yoshga to'lmagan har bir inson", "14 yoshga to'lmagan har bir inson", "21 yoshga to'lmagan har bir inson"],
    "BMTning 1989-yilda qabul qilingan Bola huquqlari to'g'risidagi konvensiyasiga ko'ra, agar bolaga nisbatan qo'llaniladigan qonun bo'yicha u ertaroq voyaga yetmasa, 18 yoshga to'lmagan har bir inson bola hisoblanadi. O'zbekiston qonunchiligida ham bola deb 18 yoshga to'lmagan shaxs tushuniladi.",
  ),
  mc(
    T.konst,
    2,
    "Konstitutsiyaga ko'ra shaxs sudning qarorisiz qancha muddatdan ortiq ushlab turilishi mumkin emas?",
    ['48 soat', '72 soat', '24 soat', '10 sutka'],
    "Konstitutsiyada shaxs sudning qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emasligi belgilangan (habeas corpus tamoyili). Bu muddat ichida shaxs ozod qilinishi yoki sud uning qamoqqa olinishi to'g'risida qaror chiqarishi kerak. 72 soat — ko'p davlatlarda uchraydigan, lekin O'zbekiston Konstitutsiyasida belgilanmagan muddat.",
  ),
  mc(
    T.nazariya,
    2,
    "Quyidagi huquq manbalaridan qaysi biri asosan anglo-sakson huquq tizimi (umumiy huquq) uchun xos?",
    ['Sud pretsedenti', 'Kodeks', 'Prezident farmoni', 'Hukumat qarori'],
    "Anglo-sakson (umumiy huquq) tizimida (Buyuk Britaniya, AQSH) asosiy manba sud pretsedenti — yuqori sudning muayyan ish bo'yicha keyingi ishlar uchun majburiy bo'lgan qarori. Roman-german tizimida, shu jumladan O'zbekistonda, asosiy manba normativ-huquqiy hujjatlar, ayniqsa kodekslar hisoblanadi.",
  ),
  mc(
    T.fuq,
    2,
    "Fuqarolik kodeksiga ko'ra bitimlar qanday shakllarda tuzilishi mumkin?",
    ["Og'zaki yoki yozma (oddiy yoki notarial) shaklda", 'Faqat yozma shaklda', 'Faqat notarial shaklda', "Faqat og'zaki shaklda, keyinchalik sudda tasdiqlanadi"],
    "Fuqarolik kodeksiga ko'ra bitimlar og'zaki yoki yozma shaklda tuziladi, yozma shakl esa oddiy yoki notarial bo'ladi. Qonunda yoki taraflar kelishuvida yozma shakl talab qilinmagan bitimlar, masalan, tuzilish paytida bajariladigan bitimlar og'zaki tuzilishi mumkin. Notarial shakl qonunda nazarda tutilgan hollarda yoki taraflardan biri talab qilganda majburiy.",
  ),
  mc(
    T.oila,
    2,
    "Oila kodeksiga ko'ra er-xotinning nikoh davomida orttirgan mol-mulki, agar qonunda yoki nikoh shartnomasida boshqacha tartib belgilanmagan bo'lsa, qanday mulk hisoblanadi?",
    ['Ularning umumiy birgalikdagi mulki', 'Ularning umumiy ulushli mulki', 'Erning shaxsiy mulki', "Pulini kim to'lagan bo'lsa, o'shaning shaxsiy mulki"],
    "Er-xotinning nikoh davomida orttirgan mol-mulki, kimning daromadi hisobiga olinganidan qat'i nazar, ularning umumiy birgalikdagi mulki hisoblanadi. Birgalikdagi mulkda ulushlar oldindan belgilanmaydi, ular faqat bo'lishda aniqlanadi. Nikoh shartnomasi bilan boshqacha rejim belgilash mumkin.",
  ),
  mc(
    T.mehnat,
    2,
    "Jamoa shartnomasi kimlar o'rtasida tuziladi?",
    ["Ish beruvchi bilan xodimlar (ularning vakillari) o'rtasida", "Ish beruvchi bilan bitta xodim o'rtasida", "Hukumat bilan kasaba uyushmalari federatsiyasi o'rtasida", "Ish beruvchi bilan soliq organi o'rtasida"],
    "Jamoa shartnomasi — tashkilotda ish beruvchi bilan xodimlar (ularning vakillari, odatda kasaba uyushmasi) o'rtasida mehnat va ijtimoiy-iqtisodiy munosabatlarni tartibga solish uchun tuziladigan hujjat. Ish beruvchi va bitta xodim o'rtasida mehnat shartnomasi tuziladi. Hukumat va respublika miqyosidagi birlashmalar o'rtasida esa jamoa kelishuvi tuziladi.",
  ),
  mc(
    T.mj,
    2,
    "Quyidagilardan qaysi biri ma'muriy jazo chorasi hisoblanadi?",
    ["Ma'muriy qamoq", 'Umrbod ozodlikdan mahrum qilish', 'Hayfsan', 'Axloq tuzatish ishlari'],
    "Ma'muriy javobgarlik to'g'risidagi kodeksda jarima, ma'muriy qamoq, maxsus huquqdan mahrum qilish, musodara kabi ma'muriy jazolar nazarda tutilgan. Umrbod ozodlikdan mahrum qilish va axloq tuzatish ishlari — jinoiy jazolar, hayfsan esa mehnat qonunchiligidagi intizomiy jazo. Shuning uchun ma'muriy jazo — ma'muriy qamoq.",
  ),
  mc(
    T.konst,
    2,
    "O'zbekiston Respublikasi Konstitutsiyasining yangi tahriri qanday yo'l bilan qabul qilingan?",
    ["2023-yil 30-aprelda o'tkazilgan referendumda", "1992-yil 8-dekabrda Oliy Kengash sessiyasida", "2023-yilda Oliy Majlis palatalarining qo'shma majlisida", 'Prezident farmoni bilan'],
    "Yangi tahrirdagi Konstitutsiya 2023-yil 30-aprelda o'tkazilgan referendumda qabul qilingan va 2023-yil 1-maydan kuchga kirgan. 1992-yil 8-dekabrda esa birinchi Konstitutsiya Oliy Kengash sessiyasida qabul qilingan edi. Konstitutsiyani Prezident farmoni bilan qabul qilish mumkin emas.",
  ),
  mc(
    T.nazariya,
    3,
    "Prezident ham davlat boshlig'i, ham ijro hokimiyati boshlig'i bo'lgan, hukumat parlament oldida emas, asosan prezident oldida javobgar bo'lgan boshqaruv shakli qanday ataladi?",
    ['Prezidentlik respublikasi', 'Parlamentli respublika', 'Konstitutsiyaviy monarxiya', 'Mutlaq monarxiya'],
    "Prezidentlik respublikasida (masalan, AQSH) prezident davlat boshlig'i va ijro hokimiyati boshlig'i vazifalarini birlashtiradi, hukumat asosan prezident oldida javobgar bo'ladi. Parlamentli respublikada hukumat parlament ko'pchiligi asosida tuziladi va unga hisob beradi, prezident esa asosan vakillik vazifasini bajaradi. Monarxiyada davlat boshlig'i saylanmaydi, hokimiyat meros bo'yicha o'tadi.",
  ),
  mc(
    T.fuq,
    2,
    "Fuqarolik qonunchiligiga ko'ra meros qanday asoslarda amalga oshiriladi?",
    ['Vasiyat bo\'yicha va qonun bo\'yicha', "Faqat qonun bo'yicha", "Faqat vasiyat bo'yicha", "Sud qarori va hadya shartnomasi bo'yicha"],
    "Fuqarolik kodeksiga ko'ra meros vasiyat bo'yicha va qonun bo'yicha amalga oshiriladi. Vasiyatnoma bo'lmasa yoki u merosning bir qismini qamrab olsa, meros (yoki uning qolgan qismi) qonunda belgilangan navbat bo'yicha merosxo'rlarga o'tadi. Hadya — tirik shaxslar o'rtasidagi bitim bo'lib, meros asosi emas.",
  ),
  mc(
    T.inson,
    2,
    "Konstitutsiyaga ko'ra qaysi ta'lim majburiy hisoblanadi?",
    ["Umumiy o'rta ta'lim", 'Oliy ta\'lim (bakalavriat)', "Boshlang'ich professional ta'lim", 'Magistratura'],
    "Konstitutsiyaga ko'ra davlat bepul umumiy o'rta ta'lim va boshlang'ich professional ta'lim olishni kafolatlaydi. Shulardan umumiy o'rta ta'lim majburiy deb belgilangan. Boshlang'ich professional ta'lim bepul, lekin majburiy emas; oliy ta'lim esa majburiy ta'lim turiga kirmaydi.",
  ),
  // 30–32: qiyin
  mc(
    T.konst,
    3,
    "Konstitutsiyaga ko'ra Bosh vazir lavozimiga nomzod qanday tartibda tasdiqlanadi?",
    [
      "Prezident taqdimiga binoan Qonunchilik palatasi tomonidan ko'rib chiqiladi va tasdiqlanadi",
      "Prezident taqdimiga binoan Senat tomonidan tasdiqlanadi",
      "Prezident tomonidan hech kimning roziligisiz tayinlanadi",
      "Oliy Majlis palatalarining qo'shma majlisida saylanadi",
    ],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Bosh vazir nomzodini ko'rib chiqish va tasdiqlash Qonunchilik palatasining mutlaq vakolatiga kiradi. Nomzodni Qonunchilik palatasiga Prezident taqdim etadi. Senat esa, masalan, Konstitutsiyaviy sud sudyalarini saylash va amnistiya aktlarini qabul qilish kabi vakolatlarga ega.",
  ),
  mc(
    T.mj,
    3,
    "Shaxs o'z harakatining ijtimoiy xavfli xususiyatini anglagan, uning ijtimoiy xavfli oqibatlarini oldindan ko'rgan, ularning kelib chiqishini istamagan, lekin ongli ravishda yo'l qo'ygan bo'lsa, aybning qaysi shakli mavjud?",
    ['Egri qasd', "To'g'ri qasd", "Ehtiyotsizlik (o'ziga ortiqcha ishonish)", 'Ehtiyotsizlik (beparvolik)'],
    "To'g'ri qasdda shaxs oqibatlarni oldindan ko'radi va ularning kelib chiqishini istaydi. Egri qasdda esa oqibatni istamaydi, ammo ongli ravishda yo'l qo'yadi (unga befarq qaraydi). O'ziga ortiqcha ishonishda shaxs oqibatning oldini olishga asossiz umid bog'laydi, beparvolikda esa uni oldindan ko'rmaydi, lekin ko'rishi kerak va mumkin edi. Shart egri qasdga mos.",
  ),
  mc(
    T.oila,
    3,
    "Oila kodeksiga ko'ra quyidagi qaysi holatda nikoh er-xotindan birining arizasiga ko'ra FHDYO organida bekor qilinishi mumkin?",
    [
      "Er-xotindan biri sud tomonidan muomalaga layoqatsiz deb topilgan bo'lsa",
      "Er-xotindan biri ajrashishga rozi bo'lmasa",
      "Er-xotin o'rtasida mol-mulkni bo'lish bo'yicha nizo bo'lsa",
      "Er-xotindan biri boshqa shaharga ko'chib ketgan bo'lsa",
    ],
    "Odatda nikoh FHDYO organida er-xotinning o'zaro roziligi bo'lib, umumiy voyaga yetmagan bolalari bo'lmaganda bekor qilinadi. Bundan tashqari, er-xotindan biri sud tomonidan bedarak yo'qolgan yoki muomalaga layoqatsiz deb topilgan bo'lsa yoki uch yildan kam bo'lmagan muddatga ozodlikdan mahrum qilingan bo'lsa, nikoh ikkinchi tomonning arizasiga ko'ra FHDYO organida bekor qilinadi. Rozilik bo'lmasa yoki mol-mulk bo'yicha nizo bo'lsa, ish sudda ko'riladi.",
  ),
  // 33–35: vaziyatli
  mc(
    T.oila,
    3,
    "Vaziyat: Sardor va Malika uch yildan beri nikohda. Malika homilador. Sardor ajrashish to'g'risida sudga da'vo arizasi bermoqchi, Malika esa ajrashishga rozi emas. Qonun bo'yicha bu vaziyat qanday hal qilinadi?",
    [
      "Er xotinining homiladorligi davrida va bola tug'ilganidan keyin bir yil mobaynida uning roziligisiz ajralish to'g'risida da'vo qo'zg'atishga haqli emas",
      "Sud da'voni qabul qiladi va er-xotinni yarashtirish uchun muddat belgilaydi",
      "Umumiy bolalari hali yo'qligi sababli nikoh FHDYO organida bekor qilinadi",
      "Er da'vo qo'zg'atishi mumkin, faqat bola tug'ilgach aliment to'lash majburiyatini oladi",
    ],
    "Oila kodeksi homilador ayol va yangi tug'ilgan bolani himoya qiladi: er xotinining homiladorligi davrida va bola tug'ilganidan keyin bir yil mobaynida xotinining roziligisiz ajralish to'g'risida da'vo qo'zg'atishga haqli emas. Malika rozi bo'lmagani uchun Sardor hozir da'vo qo'zg'ata olmaydi. Bu cheklov faqat erga nisbatan qo'llanadi, xotin esa da'vo qo'zg'atishi mumkin.",
  ),
  mc(
    T.fuq,
    3,
    "Vaziyat: 16 yoshli Nodira mehnat shartnomasi asosida tikuvchilik sexida ishlaydi va o'z daromadiga ega. U kvartira ijarasi kabi bitimlarni ota-onasining roziligisiz tuzmoqchi. Qonunga ko'ra Nodira qanday huquqiy imkoniyatga ega?",
    [
      "U to'la muomalaga layoqatli deb e'lon qilinishi (emansipatsiya) mumkin",
      "U 18 yoshga to'lgunga qadar hech qanday bitim tuza olmaydi",
      "U faqat mayda maishiy bitimlar tuzishi mumkin, boshqa yo'l yo'q",
      "U faqat nikohdan o'tgandagina to'la muomalaga layoqatli bo'lishi mumkin",
    ],
    "Fuqarolik kodeksiga ko'ra 16 yoshga to'lgan voyaga yetmagan shaxs mehnat shartnomasi bo'yicha ishlasa yoki ota-onasining roziligi bilan tadbirkorlik bilan shug'ullansa, to'la muomalaga layoqatli deb e'lon qilinishi mumkin (emansipatsiya). Shundan so'ng u bitimlarni mustaqil tuzadi va ular bo'yicha o'zi javob beradi. Nikoh to'la layoqatga ega bo'lishning yagona yo'li emas.",
  ),
  mc(
    T.mj,
    3,
    "Vaziyat: Kechasi ko'chada pichoq bilan hujum qilib, sumkasini tortib olmoqchi bo'lgan shaxsdan o'zini himoya qilayotgan fuqaro hujumchini qo'lidan jarohatladi. Himoya hujumning xavfliligiga mos edi. Fuqaroning harakati qanday baholanadi?",
    [
      'Zaruriy mudofaa holatida sodir etilgan, jinoyat hisoblanmaydi',
      'Oxirgi zarurat holatida sodir etilgan, zarar fuqaro tomonidan qoplanadi',
      "Qasddan badanga shikast yetkazish, fuqaro jinoiy javobgarlikka tortiladi",
      "Ehtiyotsizlikdan shikast yetkazish, fuqaro ma'muriy javobgarlikka tortiladi",
    ],
    "Zaruriy mudofaa — o'zini yoki boshqa shaxsni, mulkni ijtimoiy xavfli tajovuzdan himoya qilish uchun tajovuzchiga zarar yetkazish. Agar himoya tajovuzning xususiyati va xavfliligiga mos bo'lsa, bunday harakat jinoyat hisoblanmaydi. Oxirgi zarurat esa xavfni bartaraf etish uchun uchinchi shaxslarga zarar yetkazilgan holatda qo'llanadi, bu yerda zarar aynan tajovuzchiga yetkazilgan.",
  ),
  // 36–45: qisqa javob
  sh(
    T.konst,
    2,
    "2023-yilgi tahrirdagi O'zbekiston Respublikasi Konstitutsiyasi nechta moddadan iborat? Javobni butun son ko'rinishida yozing.",
    '155',
    "Yangi tahrirdagi Konstitutsiya 6 bo'lim, 27 bob va 155 moddadan iborat. Avvalgi (1992-yilgi) Konstitutsiya 128 moddadan iborat edi, yangi tahrirda moddalar soni sezilarli darajada ko'paydi. Javob: 155.",
  ),
  sh(
    T.fuq,
    2,
    "Fuqarolik kodeksiga ko'ra umumiy da'vo muddati necha yil? Javobni butun son ko'rinishida yozing.",
    '3',
    "Da'vo muddati — huquqi buzilgan shaxs o'z huquqini sud orqali himoya qilishi mumkin bo'lgan muddat. Fuqarolik kodeksiga ko'ra umumiy da'vo muddati uch yil. Ayrim talablar uchun qonunda maxsus (qisqaroq yoki uzunroq) muddatlar belgilanishi mumkin.",
  ),
  sh(
    T.oila,
    2,
    "Ota-onalar o'rtasida kelishuv bo'lmasa, ikki voyaga yetmagan bola uchun aliment sud tomonidan ota (ona) ish haqi va boshqa daromadining qanday qismi miqdorida undiriladi? Javobni oddiy kasr ko'rinishida yozing (masalan, 1/5).",
    ['1/3'],
    "Oila kodeksiga ko'ra voyaga yetmagan bolalar uchun aliment ota-onaning ish haqi va boshqa daromadidan quyidagi miqdorda undiriladi: bir bola uchun — to'rtdan bir, ikki bola uchun — uchdan bir, uch va undan ortiq bola uchun — daromadning yarmi. Ikki bola uchun bu daromadning 1/3 qismi. Sud tomonlarning moddiy va oilaviy ahvolini hisobga olib bu miqdorni o'zgartirishi mumkin.",
  ),
  sh(
    T.mehnat,
    2,
    "Amaldagi Mehnat kodeksiga ko'ra xodimga beriladigan yillik asosiy mehnat ta'tilining eng kam davomiyligi necha kalendar kun? Javobni butun son ko'rinishida yozing.",
    '21',
    "2023-yil 30-apreldan kuchga kirgan Mehnat kodeksiga ko'ra yillik asosiy ta'tilning eng kam davomiyligi 21 kalendar kun. Eski kodeksda u 15 ish kuni edi, yangi kodeksda ta'tillar kalendar kunlarda hisoblanadi. Ayrim toifadagi xodimlarga uzaytirilgan ta'til beriladi.",
  ),
  sh(
    T.konst,
    3,
    "Konstitutsiyaga ko'ra Konstitutsiyaviy sud sudyalari necha yillik muddatga (qayta saylanish huquqisiz) saylanadi? Javobni butun son ko'rinishida yozing.",
    '10',
    "Konstitutsiyaviy sud sudyalari Prezident taqdimiga binoan Senat tomonidan qayta saylanish huquqisiz o'n yillik muddatga saylanadi. Qayta saylanish huquqining yo'qligi sudyalarning mustaqilligini kuchaytiradi. Konstitutsiyaviy sud raisi esa besh yil muddatga saylanadi.",
  ),
  sh(
    T.nazariya,
    2,
    "Huquq normasining qaysi elementi norma qanday hayotiy shart-sharoitlar yuzaga kelganda amal qilishini ko'rsatadi? Javobni bitta so'z bilan yozing.",
    ['gipoteza', 'gipotezasi', 'гипотеза'],
    "Huquq normasi gipoteza, dispozitsiya va sanksiyadan iborat. Gipoteza normaning amal qilish shartlarini (qachon, kimga nisbatan, qanday holatda) ko'rsatadi. Dispozitsiya xulq-atvor qoidasini, sanksiya esa qoida buzilganda keladigan oqibatni belgilaydi. Javob: gipoteza.",
  ),
  sh(
    T.inson,
    3,
    "Inson huquqlari umumjahon deklaratsiyasi nechta moddadan iborat? Javobni butun son ko'rinishida yozing.",
    '30',
    "1948-yil 10-dekabrda BMT Bosh Assambleyasi qabul qilgan Inson huquqlari umumjahon deklaratsiyasi muqaddima va 30 moddadan iborat. Unda fuqarolik, siyosiy, iqtisodiy, ijtimoiy va madaniy huquqlar mustahkamlangan. Deklaratsiya keyingi xalqaro paktlar va milliy konstitutsiyalar uchun asos bo'lgan.",
  ),
  sh(
    T.fuq,
    3,
    "Vaziyat: Fuqaro Akmal 2022-yil martidan beri yashash joyida yo'q, u haqda hech qanday ma'lumot yo'q; u hayot uchun xavfli vaziyatda yo'qolganini ko'rsatuvchi holatlar ham yo'q. Fuqarolik kodeksiga ko'ra umumiy qoidaga ko'ra uning qayerdaligi to'g'risida necha yil ma'lumot bo'lmasa, sud uni vafot etgan deb e'lon qilishi mumkin? Javobni butun son ko'rinishida yozing.",
    '3',
    "Fuqarolik kodeksiga ko'ra fuqaroning yashash joyida uning qayerdaligi to'g'risida bir yil davomida ma'lumot bo'lmasa, u bedarak yo'qolgan deb topilishi mumkin. Vafot etgan deb e'lon qilish uchun umumiy qoidaga ko'ra uch yil talab qilinadi. Agar shaxs hayot uchun xavfli vaziyatda yo'qolgan bo'lsa, bu muddat olti oy. Akmalga umumiy qoida qo'llanadi, ya'ni 3 yil.",
  ),
  sh(
    T.oila,
    3,
    "Oila kodeksiga ko'ra farzandlikka olinayotgan bola necha yoshga to'lgan bo'lsa, farzandlikka olish uchun uning roziligi talab qilinadi? Javobni butun son ko'rinishida yozing.",
    '10',
    "Oila kodeksiga ko'ra o'n yoshga to'lgan bolani farzandlikka olish uchun uning roziligi talab qilinadi. Xuddi shu yoshdan bolaning ismi yoki familiyasini o'zgartirish ham faqat uning roziligi bilan amalga oshiriladi. Farzandlikka olish to'g'risidagi masalani sud hal qiladi.",
  ),
  sh(
    T.mj,
    3,
    "Jinoyat kodeksiga ko'ra o'g'irlik uchun jinoiy javobgarlik necha yoshdan boshlanadi? Javobni butun son ko'rinishida yozing.",
    '14',
    "Jinoiy javobgarlikning umumiy yoshi 16 yosh. Biroq Jinoyat kodeksida sanab o'tilgan ayrim jinoyatlar, jumladan qasddan odam o'ldirish, nomusga tegish va o'g'irlik uchun shaxs jinoyat sodir etgunga qadar 14 yoshga to'lgan bo'lsa ham javobgarlikka tortiladi. Demak, o'g'irlik uchun javobgarlik 14 yoshdan boshlanadi.",
  ),
];

// ───────────────────────────── Huquq: mock #2 ─────────────────────────────

const mock2: SeedQuestion[] = [
  // 1–12: oson
  mc(
    T.konst,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasining davlat ramzlari qaysilar?",
    ['Davlat bayrog\'i, gerbi va madhiyasi', 'Davlat bayrog\'i, gerbi va Konstitutsiyasi', 'Davlat gerbi, madhiyasi va milliy valyutasi', 'Davlat bayrog\'i, madhiyasi va davlat tili'],
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasi qonun bilan tasdiqlanadigan davlat ramzlari — bayroq, gerb va madhiyaga ega. Konstitutsiya, davlat tili va milliy valyuta muhim davlat institutlari bo'lsa-da, davlat ramzlari qatoriga kirmaydi.",
  ),
  mc(
    T.nazariya,
    1,
    "Davlat hokimiyatini qonun chiqaruvchi, ijro etuvchi va sud hokimiyatlariga bo'lish nazariyasini mukammal asoslab bergan fransuz mutafakkiri kim?",
    ['Sharl Monteskye', 'Jan-Jak Russo', 'Tomas Gobbs', 'Aristotel'],
    "Hokimiyatlar bo'linishi nazariyasini XVIII asrda fransuz mutafakkiri Sharl Monteskye «Qonunlar ruhi» asarida mukammal asoslab bergan. Jan-Jak Russo ijtimoiy shartnoma va xalq suvereniteti g'oyalari bilan, Tomas Gobbs esa kuchli davlat haqidagi ta'limoti bilan mashhur. Aristotel boshqaruv shakllarini tasniflagan qadimgi yunon faylasufi.",
  ),
  mc(
    T.inson,
    1,
    "Xalqaro Inson huquqlari kuni har yili qaysi sanada nishonlanadi?",
    ['10-dekabrda', '8-dekabrda', '1-iyunda', '9-mayda'],
    "Inson huquqlari umumjahon deklaratsiyasi 1948-yil 10-dekabrda qabul qilingani sababli har yili 10-dekabr Xalqaro Inson huquqlari kuni sifatida nishonlanadi. 1-iyun — Xalqaro bolalarni himoya qilish kuni, 9-may — Xotira va qadrlash kuni.",
  ),
  mc(
    T.fuq,
    1,
    "Fuqaroning fuqarolik huquqlariga ega bo'lish va majburiyatlarni bajarish qobiliyati (huquq layoqati) qachon vujudga keladi?",
    ["Tug'ilgan paytidan", '6 yoshga to\'lganda', "14 yoshga to'lganda", "18 yoshga to'lganda"],
    "Fuqarolik huquq layoqati barcha fuqarolar uchun teng tan olinadi, u tug'ilgan paytdan vujudga keladi va o'lim bilan tugaydi. Huquq layoqatini muomala layoqati bilan adashtirmaslik kerak: muomala layoqati (o'z harakatlari bilan huquqlarni olish qobiliyati) yosh bilan bosqichma-bosqich shakllanadi va to'liq hajmda 18 yoshda vujudga keladi.",
  ),
  mc(
    T.oila,
    1,
    "Oila kodeksiga ko'ra nikoh qaysi organda tuziladi (qayd etiladi)?",
    ['Fuqarolik holati dalolatnomalarini yozish (FHDYO) organida', 'Mahalla fuqarolar yig\'inida', 'Notarial idorada', 'Sudda'],
    "Oila kodeksiga ko'ra nikoh fuqarolik holati dalolatnomalarini yozish (FHDYO) organlarida tuziladi. Faqat davlat ro'yxatidan o'tkazilgan nikoh er-xotinning huquq va majburiyatlarini vujudga keltiradi. Diniy marosim yoki mahallada o'tkazilgan to'y huquqiy nikoh hisoblanmaydi.",
  ),
  mc(
    T.mj,
    1,
    "Quyidagi jazolardan qaysi biri O'zbekiston qonunchiligida qo'llanilmaydi?",
    ["O'lim jazosi", 'Umrbod ozodlikdan mahrum qilish', 'Jarima', 'Axloq tuzatish ishlari'],
    "O'zbekistonda o'lim jazosi 2008-yildan bekor qilingan, 2023-yilgi tahrirdagi Konstitutsiyada esa o'lim jazosi taqiqlanishi to'g'ridan-to'g'ri mustahkamlangan. Jinoyat kodeksidagi eng og'ir jazo — umrbod ozodlikdan mahrum qilish. Jarima va axloq tuzatish ishlari ham amaldagi jazo turlari.",
  ),
  mc(
    T.konst,
    1,
    "Konstitutsiyaga ko'ra O'zbekiston Respublikasi fuqarolari necha yoshga to'lgach saylash huquqiga ega bo'ladi?",
    ["18 yoshga", "16 yoshga", "21 yoshga", "25 yoshga"],
    "Konstitutsiyaga ko'ra 18 yoshga to'lgan O'zbekiston Respublikasi fuqarolari saylash huquqiga ega. Sud tomonidan muomalaga layoqatsiz deb topilgan fuqarolar saylanishi mumkin emas. 25 yosh — Qonunchilik palatasi deputati va Senat a'zosi bo'lish uchun talab qilinadigan yosh.",
  ),
  mc(
    T.nazariya,
    1,
    "Huquqbuzarliklar orasida ijtimoiy xavfliligi eng yuqori bo'lgan turi qaysi?",
    ['Jinoyat', "Ma'muriy huquqbuzarlik", "Intizomiy nojo'ya harakat", 'Fuqarolik huquqbuzarligi (delikt)'],
    "Huquqbuzarliklar ijtimoiy xavflilik darajasiga ko'ra jinoyatlar va nojo'ya harakatlarga (ma'muriy, intizomiy, fuqarolik huquqbuzarliklari) bo'linadi. Jinoyat — Jinoyat kodeksida taqiqlangan, eng yuqori ijtimoiy xavflilikka ega qilmish, shuning uchun u uchun eng qattiq javobgarlik — jinoiy javobgarlik belgilanadi.",
  ),
  mc(
    T.fuq,
    1,
    "Fuqarolik huquqida bitim deganda nima tushuniladi?",
    [
      "Fuqarolar va yuridik shaxslarning fuqarolik huquq va majburiyatlarini vujudga keltirish, o'zgartirish yoki bekor qilishga qaratilgan harakatlari",
      "Faqat yozma shaklda tuzilgan va notarial tasdiqlangan shartnoma",
      "Davlat organining yakka tartibdagi boshqaruv qarori",
      "Sudning qonuniy kuchga kirgan hal qiluv qarori",
    ],
    "Fuqarolik kodeksiga ko'ra bitim — fuqarolar va yuridik shaxslarning fuqarolik huquqlari va majburiyatlarini belgilash, o'zgartirish yoki bekor qilishga qaratilgan harakatlari. Bitim bir tomonlama (masalan, vasiyatnoma) yoki ikki va ko'p tomonlama (shartnoma) bo'lishi mumkin. U og'zaki shaklda ham tuzilishi mumkin.",
  ),
  mc(
    T.mj,
    1,
    "«Ayblanuvchining aybi qonunda nazarda tutilgan tartibda isbotlanmaguncha va sudning qonuniy kuchga kirgan hukmi bilan aniqlanmaguncha u aybsiz hisoblanadi» — bu qaysi prinsip?",
    ['Aybsizlik prezumpsiyasi', 'Javobgarlikning muqarrarligi', 'Insonparvarlik', 'Fuqarolarning qonun oldida tengligi'],
    "Bu aybsizlik prezumpsiyasi prinsipi bo'lib, u Konstitutsiyada ham mustahkamlangan. Unga ko'ra aybni isbotlash ayblovchi zimmasida, ayblanuvchi o'zining aybsizligini isbotlashga majbur emas, bartaraf etilmagan shubhalar esa uning foydasiga hal qilinadi.",
  ),
  // 11–26: o'rta
  mc(
    T.mehnat,
    2,
    "Amaldagi O'zbekiston Respublikasi Mehnat kodeksi qachondan kuchga kirgan?",
    ["2023-yil 30-apreldan", "2022-yil 28-oktabrdan", "2023-yil 1-maydan", "1996-yil 1-apreldan"],
    "Yangi Mehnat kodeksi 2022-yil 28-oktabrda qabul qilingan va 2023-yil 30-apreldan kuchga kirgan. 2023-yil 1-may — yangi tahrirdagi Konstitutsiya kuchga kirgan sana, 1996-yil 1-aprel esa avvalgi Mehnat kodeksi kuchga kirgan sana.",
  ),
  mc(
    T.inson,
    2,
    "Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro pakt BMT Bosh Assambleyasi tomonidan qaysi yili qabul qilingan?",
    ['1966-yilda', '1948-yilda', '1950-yilda', '1989-yilda'],
    "Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro pakt hamda Iqtisodiy, ijtimoiy va madaniy huquqlar to'g'risidagi xalqaro pakt 1966-yilda qabul qilingan. 1948-yilda Inson huquqlari umumjahon deklaratsiyasi, 1950-yilda Yevropa inson huquqlari konvensiyasi, 1989-yilda Bola huquqlari to'g'risidagi konvensiya qabul qilingan.",
  ),
  mc(
    T.konst,
    2,
    "Konstitutsiyaga ko'ra Prezident etib saylanishi mumkin bo'lgan O'zbekiston fuqarosiga qo'yiladigan talablar qaysi qatorda to'g'ri ko'rsatilgan?",
    [
      "Kamida 35 yoshda, davlat tilini yaxshi biladigan, saylovgacha kamida 10 yil O'zbekistonda muqim yashayotgan",
      "Kamida 30 yoshda, davlat tilini yaxshi biladigan, saylovgacha kamida 10 yil O'zbekistonda muqim yashayotgan",
      "Kamida 35 yoshda, davlat tilini yaxshi biladigan, saylovgacha kamida 5 yil O'zbekistonda muqim yashayotgan",
      "Kamida 40 yoshda, oliy yuridik ma'lumotli, saylovgacha kamida 15 yil O'zbekistonda muqim yashayotgan",
    ],
    "Konstitutsiyaga ko'ra Prezident etib 35 yoshdan kichik bo'lmagan, davlat tilini yaxshi biladigan, saylovgacha kamida 10 yil bevosita O'zbekiston hududida muqim yashayotgan fuqaro saylanishi mumkin. 25 yosh va 5 yil yashash talabi Oliy Majlis deputatlari va senatorlariga tegishli. Oliy yuridik ma'lumot talab qilinmaydi.",
  ),
  mc(
    T.nazariya,
    2,
    "Qanday qonun orqaga qaytish kuchiga ega bo'lishi mumkin?",
    [
      "Qilmishning jinoiyligini bekor qiluvchi yoki jazoni yengillashtiruvchi qonun",
      "Jazoni og'irlashtiruvchi qonun",
      "Yangi jinoyat tarkibini belgilovchi qonun",
      "Ma'muriy javobgarlikni kuchaytiruvchi qonun",
    ],
    "Umumiy qoidaga ko'ra qonun kuchga kirganidan keyin yuzaga kelgan munosabatlarga nisbatan qo'llanadi. Javobgarlikni belgilovchi yoki og'irlashtiruvchi qonun orqaga qaytish kuchiga ega emas. Faqat qilmishning jinoiyligini bekor qiluvchi, jazoni yengillashtiruvchi yoki shaxsning holatini boshqacha tarzda yaxshilovchi qonun orqaga qaytish kuchiga ega bo'ladi.",
  ),
  mc(
    T.fuq,
    2,
    "Shartnoma tuzish to'g'risidagi taklif (oferta)ni qabul qilganlik haqida oferta yo'llangan shaxsning javobi qanday ataladi?",
    ['Akseptlash (aksept)', 'Subrogatsiya', 'Novatsiya', 'Ratifikatsiya'],
    "Shartnoma bir tomonning shartnoma tuzish taklifi — oferta yo'llashi va ikkinchi tomonning uni qabul qilishi — akseptlash orqali tuziladi. Aksept to'liq va so'zsiz bo'lishi kerak. Novatsiya — majburiyatni yangisi bilan almashtirish, subrogatsiya — talab huquqining qonun bo'yicha boshqa shaxsga o'tishi, ratifikatsiya — xalqaro shartnomani tasdiqlash.",
  ),
  mc(
    T.oila,
    2,
    "Oila kodeksiga ko'ra quyidagilardan qaysi biri er yoki xotinning shaxsiy mulki hisoblanadi?",
    [
      "Nikohdan oldin unga tegishli bo'lgan hamda nikoh davrida hadya yoki meros tariqasida olgan mol-mulki",
      "Nikoh davrida er-xotinning ish haqi hisobiga sotib olingan kvartira",
      "Nikoh davrida umumiy mablag'ga sotib olingan avtomobil",
      "Nikoh davrida umumiy mablag'ga sotib olingan zargarlik buyumlari",
    ],
    "Er-xotindan har birining nikohdan oldin unga tegishli bo'lgan, shuningdek nikoh davrida hadya yoki meros tariqasida olgan mol-mulki uning shaxsiy mulki hisoblanadi. Nikoh davrida umumiy daromad hisobiga olingan kvartira va avtomobil umumiy birgalikdagi mulk. Shaxsiy foydalanish buyumlari umumiy mablag'ga olingan bo'lsa ham shaxsiy mulk hisoblanadi, lekin qimmatbaho buyumlar va zargarlik buyumlari bundan mustasno.",
  ),
  mc(
    T.mehnat,
    2,
    "Mehnat kodeksiga ko'ra mehnat shartnomasi qanday shaklda tuziladi?",
    [
      "Yozma shaklda (qog'ozda yoki elektron), kamida ikki nusxada",
      "Og'zaki shaklda, keyin buyruq bilan rasmiylashtiriladi",
      "Faqat notarial tasdiqlangan shaklda",
      "Taraflar xohishiga ko'ra og'zaki yoki yozma shaklda",
    ],
    "Mehnat kodeksiga ko'ra mehnat shartnomasi yozma shaklda — qog'ozda yoki elektron shaklda tuziladi. U bir xil yuridik kuchga ega kamida ikki nusxada rasmiylashtiriladi va xodim hamda ish beruvchi nomidan vakolatli shaxs tomonidan imzolanadi. Notarial tasdiqlash talab qilinmaydi, og'zaki shakl esa yo'l qo'yilmaydi.",
  ),
  mc(
    T.mj,
    2,
    "Shaxs o'z harakatining ijtimoiy xavfli oqibatlari kelib chiqishi mumkinligini oldindan ko'rgan, lekin ularning oldi olinishiga yetarli asoslarsiz umid qilgan bo'lsa, aybning qaysi shakli mavjud?",
    ["Ehtiyotsizlik (o'ziga ortiqcha ishonish)", 'Egri qasd', "To'g'ri qasd", 'Ehtiyotsizlik (beparvolik)'],
    "Ehtiyotsizlik ikki ko'rinishda bo'ladi. O'ziga ortiqcha ishonishda shaxs oqibat kelib chiqishi mumkinligini oldindan ko'radi, ammo uning oldi olinishiga asossiz umid bog'laydi. Beparvolikda shaxs oqibatni umuman oldindan ko'rmaydi, lekin ko'rishi kerak va mumkin edi. Qasdda esa shaxs oqibatni istaydi (to'g'ri qasd) yoki unga ongli ravishda yo'l qo'yadi (egri qasd).",
  ),
  mc(
    T.inson,
    2,
    "Quyidagilardan qaysi biri inson huquqlarining «uchinchi avlodi» (jamoaviy huquqlar)ga kiradi?",
    ["Tinchlikda yashash va sog'lom atrof-muhitga bo'lgan huquq", "So'z erkinligi va saylash huquqi", "Mehnat qilish va ta'lim olish huquqi", "Shaxsiy daxlsizlik va mulk huquqi"],
    "Uchinchi avlod huquqlari XX asrning ikkinchi yarmida shakllangan jamoaviy (birdamlik) huquqlari bo'lib, ularga tinchlikda yashash, taraqqiyot, sog'lom atrof-muhit huquqlari kiradi. So'z erkinligi, saylash huquqi va shaxsiy daxlsizlik — birinchi avlod, mehnat va ta'lim huquqlari esa ikkinchi avlod huquqlaridir.",
  ),
  mc(
    T.konst,
    2,
    "Quyidagilardan qaysi biri Konstitutsiyaga ko'ra Oliy Majlis Qonunchilik palatasi va Senatining birgalikdagi vakolatiga kiradi?",
    [
      "Oliy Majlisning Inson huquqlari bo'yicha vakili (ombudsman)ni saylash",
      "Konstitutsiyaviy sud sudyalarini saylash",
      "Amnistiya to'g'risidagi aktlarni qabul qilish",
      "Bosh vazir nomzodini tasdiqlash",
    ],
    "Konstitutsiyaga ko'ra Konstitutsiyani qabul qilish va unga o'zgartish kiritish, davlat budjetini qabul qilish hamda Inson huquqlari bo'yicha vakil (ombudsman)ni saylash palatalarning birgalikdagi vakolatlariga kiradi. Konstitutsiyaviy sud sudyalarini saylash va amnistiya aktlarini qabul qilish — Senatning, Bosh vazir nomzodini tasdiqlash esa Qonunchilik palatasining mutlaq vakolati.",
  ),
  mc(
    T.nazariya,
    2,
    "Huquq normasini uni qabul qilgan organning o'zi tomonidan rasmiy sharhlash qanday ataladi?",
    ['Autentik sharh', 'Kazual sharh', 'Doktrinal sharh', 'Legal sharh'],
    "Rasmiy sharh autentik va legal (vakolat berilgan) sharhga bo'linadi. Autentik sharhni normani qabul qilgan organning o'zi beradi, legal sharhni esa qonun bilan bunga vakolat berilgan boshqa organ beradi. Kazual sharh — muayyan ish bo'yicha beriladigan sharh, doktrinal sharh esa olimlarning norasmiy sharhi.",
  ),
  mc(
    T.oila,
    2,
    "Oila kodeksiga ko'ra quyidagilardan qaysi biri nikoh tuzishga to'sqinlik qiladigan holat hisoblanmaydi?",
    [
      "Nikohlanuvchilar o'rtasida 15 yoshdan ortiq yosh farqi borligi",
      "Nikohlanuvchilardan biri boshqa ro'yxatdan o'tgan nikohda turganligi",
      "Nikohlanuvchilar umumiy otadan bo'lgan aka-singil ekanligi",
      "Nikohlanuvchilardan biri ruhiy kasallik sababli sud tomonidan muomalaga layoqatsiz deb topilganligi",
    ],
    "Oila kodeksiga ko'ra ro'yxatdan o'tgan boshqa nikohda turgan shaxslar, to'g'ri shajara bo'yicha yaqin qarindoshlar, tug'ishgan va o'gay (umumiy ota yoki onadan bo'lgan) aka-uka va opa-singillar, farzandlikka oluvchilar va farzandlikka olinganlar, shuningdek ruhiy kasallik sababli muomalaga layoqatsiz deb topilgan shaxslar o'rtasida nikoh tuzilishiga yo'l qo'yilmaydi. Nikohlanuvchilar o'rtasidagi yosh farqi esa qonunda nikohga to'siq sifatida ko'rsatilmagan.",
  ),
  mc(
    T.mehnat,
    2,
    "Mehnat shartnomasida uning amal qilish muddati ko'rsatilmagan bo'lsa, u qanday muddatga tuzilgan hisoblanadi?",
    ['Nomuayyan muddatga', 'Bir yilga', 'Uch yilga', 'Sinov muddati tugaguniga qadar'],
    "Mehnat kodeksiga ko'ra mehnat shartnomasi nomuayyan muddatga yoki uch yildan ko'p bo'lmagan muayyan muddatga tuziladi. Agar shartnomada uning amal qilish muddati ko'rsatilmagan bo'lsa, u nomuayyan muddatga tuzilgan hisoblanadi. Bu qoida xodimni asossiz muddatli shartnomalardan himoya qiladi.",
  ),
  mc(
    T.mj,
    2,
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy qamoq quyidagi shaxslardan qaysi biriga nisbatan qo'llanilishi mumkin emas?",
    [
      "Homilador ayolga",
      "Ilgari ma'muriy jazoga tortilgan 30 yoshli erkakka",
      "Ishsiz 25 yoshli erkakka",
      "Davlat xizmatchisi bo'lgan 40 yoshli erkakka",
    ],
    "Ma'muriy qamoq — eng qattiq ma'muriy jazolardan biri, shuning uchun u ayrim toifadagi shaxslarga nisbatan qo'llanilmaydi. Kodeksga ko'ra ma'muriy qamoq homilador ayollarga, uch yoshgacha bolasi bor ayollarga, 18 yoshga to'lmaganlarga, I va II guruh nogironligi bo'lgan shaxslarga nisbatan qo'llanilmaydi. Qolgan variantlardagi shaxslar bu toifalarga kirmaydi.",
  ),
  mc(
    T.nazariya,
    2,
    "Quyidagilardan qaysi biri qonunosti normativ-huquqiy hujjati hisoblanadi?",
    ['Prezident farmoni', 'Konstitutsiya', 'Konstitutsiyaviy qonun', 'Kodeks'],
    "Normativ-huquqiy hujjatlar qonunlar va qonunosti hujjatlariga bo'linadi. Konstitutsiya, konstitutsiyaviy qonunlar, kodekslar va oddiy qonunlar — qonun kuchiga ega hujjatlar. Prezident farmonlari va qarorlari, Vazirlar Mahkamasi qarorlari, vazirliklar buyruqlari esa qonunosti hujjatlari bo'lib, ular Konstitutsiya va qonunlarga zid bo'lmasligi kerak.",
  ),
  mc(
    T.fuq,
    2,
    "Fuqarolik kodeksiga ko'ra fuqaroning yashash joyida uning qayerdaligi to'g'risida qancha vaqt mobaynida ma'lumot bo'lmasa, sud uni bedarak yo'qolgan deb topishi mumkin?",
    ['1 yil', '6 oy', '3 yil', '5 yil'],
    "Fuqarolik kodeksiga ko'ra fuqaroning yashash joyida bir yil davomida uning qayerdaligi to'g'risida ma'lumot bo'lmasa, manfaatdor shaxslarning arizasiga ko'ra sud uni bedarak yo'qolgan deb topishi mumkin. Vafot etgan deb e'lon qilish uchun esa umumiy qoidaga ko'ra uch yil, hayot uchun xavfli vaziyatda yo'qolganda olti oy talab qilinadi.",
  ),
  // 27–32: qiyin
  mc(
    T.konst,
    3,
    "Konstitutsiyaga o'zgartish kiritish to'g'risidagi konstitutsiyaviy qonun Oliy Majlisda qanday ko'pchilik ovoz bilan qabul qilinadi?",
    [
      "Qonunchilik palatasi deputatlari va Senat a'zolari umumiy sonining kamida uchdan ikki qismidan iborat ko'pchilik ovozi bilan",
      "Qonunchilik palatasi deputatlari va Senat a'zolari umumiy sonining yarmidan ko'pi ovozi bilan",
      "Qonunchilik palatasi deputatlari va Senat a'zolari umumiy sonining kamida to'rtdan uch qismi ovozi bilan",
      "Faqat Qonunchilik palatasi deputatlari umumiy sonining yarmidan ko'pi ovozi bilan",
    ],
    "Konstitutsiyaga o'zgartish kiritish referendum yo'li bilan yoki Oliy Majlis tomonidan kamida uchdan ikki qism ko'pchilik ovoz bilan qabul qilinadigan konstitutsiyaviy qonun bilan amalga oshiriladi. Bunday taklif olti oy mobaynida ko'rib chiqiladi, rad etilsa, uni bir yildan keyingina qayta kiritish mumkin. Oddiy ko'pchilik (yarmidan ko'pi) oddiy qonunlarni qabul qilish uchun yetarli.",
  ),
  mc(
    T.fuq,
    3,
    "Mulkdor bo'lmagan shaxs ko'chmas mulkka vijdonan, oshkora va uzluksiz o'z mulkidek egalik qilib kelsa, Fuqarolik kodeksiga ko'ra necha yildan keyin bu mulkka mulk huquqini oladi (egalik qilish muddati bo'yicha)?",
    ['15 yil', '5 yil', '10 yil', '3 yil'],
    "Fuqarolik kodeksiga ko'ra mulkdor bo'lmagan, lekin mol-mulkka vijdonan, oshkora va uzluksiz o'z mulkidek egalik qilib kelgan shaxs ko'chmas mulkka o'n besh yil, boshqa mol-mulkka besh yil egalik qilgach, unga mulk huquqini oladi. Bu «egalik qilish muddati» (orttirish muddati) deb ataladi. 3 yil esa umumiy da'vo muddati bo'lib, bu boshqa institut.",
  ),
  mc(
    T.inson,
    3,
    "Qiynoqqa solishning taqiqlanishi xalqaro huquqda qanday xususiyatga ega?",
    [
      "Mutlaq taqiq: hech qanday holatda, hatto favqulodda holatda ham cheklanmaydi",
      "Faqat tinchlik davrida amal qiladi, favqulodda holatda cheklanishi mumkin",
      "Faqat voyaga yetmaganlarga nisbatan qo'llanadi",
      "Davlat xavfsizligi talab qilsa, sud qarori bilan cheklanishi mumkin",
    ],
    "Qiynoqqa solish va shafqatsiz, g'ayriinsoniy yoki qadr-qimmatni kamsituvchi muomalaning taqiqlanishi mutlaq xususiyatga ega. Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro paktga ko'ra bu taqiq favqulodda holatda ham cheklanishi mumkin emas. O'zbekiston Konstitutsiyasida ham hech kim qiynoqqa solinishi mumkin emasligi mustahkamlangan.",
  ),
  mc(
    T.konst,
    3,
    "Konstitutsiyaga ko'ra Konstitutsiyaviy sud sudyalari qaysi organ tomonidan saylanadi?",
    [
      "Prezident taqdimiga binoan Oliy Majlis Senati tomonidan",
      "Oliy Majlis Qonunchilik palatasi tomonidan",
      "Prezident tomonidan tayinlanadi",
      "Sudyalar oliy kengashi tomonidan",
    ],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Konstitutsiyaviy sud sudyalarini saylash Senatning mutlaq vakolatiga kiradi: ular Prezident taqdimiga binoan Senat tomonidan saylanadi. Sudyalar qayta saylanish huquqisiz o'n yillik muddatga saylanadi. Sudyalar oliy kengashi esa sudyalar korpusini shakllantirishga ko'maklashuvchi organ.",
  ),
  mc(
    T.mj,
    3,
    "Quyidagi harakatlardan qaysi biri oxirgi zarurat holatida sodir etilgan deb baholanadi?",
    [
      "Qo'shni uyda boshlangan yong'inni o'chirish uchun fuqaro boshqa qo'shnining darvozasini sindirib, uning suv shlangidan foydalandi; yetkazilgan zarar oldi olingan zarardan ancha kam",
      "Fuqaro unga pichoq bilan hujum qilgan shaxsni hujumning xavfiga mos tarzda jarohatladi",
      "Fuqaro qochayotgan o'g'rini ushlab, politsiyaga topshirish uchun uni kuch bilan to'xtatdi",
      "Fuqaro qo'shnisi bilan janjallashib, uning derazasini sindirdi",
    ],
    "Oxirgi zarurat — shaxs, jamiyat yoki davlat manfaatlariga tahdid solayotgan xavfni boshqa vositalar bilan bartaraf etib bo'lmaganda qonun bilan qo'riqlanadigan manfaatlarga zarar yetkazish; bunda yetkazilgan zarar oldi olingan zarardan kam bo'lishi kerak. Yong'inni o'chirish uchun darvozani sindirish shunday holat. Hujumchini jarohatlash — zaruriy mudofaa, o'g'rini ushlash — jinoyat sodir etgan shaxsni ushlashda zarar yetkazish, janjalda deraza sindirish esa huquqbuzarlik.",
  ),
  mc(
    T.oila,
    3,
    "Oila kodeksiga ko'ra nikoh shartnomasi qachon tuzilishi mumkin va qanday shaklda rasmiylashtiriladi?",
    [
      "Nikoh davlat ro'yxatidan o'tkazilgunga qadar yoki nikoh davomida istalgan vaqtda; yozma shaklda tuzilib, notarial tasdiqlanadi",
      "Faqat nikoh ro'yxatdan o'tkazilgunga qadar; oddiy yozma shaklda",
      "Faqat nikoh davomida; FHDYO organida qayd etiladi",
      "Istalgan vaqtda; og'zaki kelishuv yetarli",
    ],
    "Nikoh shartnomasi nikoh davlat ro'yxatidan o'tkazilgunga qadar ham, nikoh davomida istalgan vaqtda ham tuzilishi mumkin. Nikohgacha tuzilgan shartnoma nikoh ro'yxatdan o'tkazilgan kundan kuchga kiradi. Shartnoma yozma shaklda tuziladi va notarial tasdiqlanishi shart; u asosan er-xotinning mulkiy munosabatlarini tartibga soladi.",
  ),
  // 33–35: vaziyatli
  mc(
    T.mehnat,
    3,
    "Vaziyat: Kafe egasi yozgi ta'til davrida 15 yoshli maktab o'quvchisi Jasurni o'qishdan bo'sh vaqtda yengil ishga (idishlarni saralash) qabul qilmoqchi. Mehnat kodeksiga ko'ra buning uchun qanday shart bajarilishi kerak?",
    [
      "Ota-onasidan birining (yoki vasiyning) yozma roziligi olinishi kerak",
      "15 yoshli shaxsni ishga qabul qilish mutlaqo taqiqlangan, Jasur 16 yoshga to'lishini kutish kerak",
      "Faqat tuman hokimining ruxsati bilan ishga olish mumkin",
      "Hech qanday shart talab qilinmaydi, chunki ish yengil",
    ],
    "Mehnat kodeksiga ko'ra ishga qabul qilishga umumiy qoidaga ko'ra 16 yoshdan yo'l qo'yiladi. Biroq 15 yoshga to'lgan o'quvchilarni o'qishdan bo'sh vaqtda sog'lig'iga zarar yetkazmaydigan va o'qishiga xalal bermaydigan yengil ishga ota-onasidan birining (yoki vasiyning) yozma roziligi bilan qabul qilish mumkin. Demak, Jasurni ishga olish uchun ota-onasidan birining yozma roziligi zarur.",
  ),
  mc(
    T.fuq,
    3,
    "Vaziyat: Fuqaro Rustam vasiyatnoma qoldirmay vafot etdi. Undan xotini, ikki farzandi, onasi va ukasi qoldi. Fuqarolik kodeksiga ko'ra kimlar birinchi navbatdagi merosxo'rlar sifatida meros oladi?",
    [
      "Xotini, ikki farzandi va onasi — teng ulushlarda",
      "Faqat xotini va ikki farzandi, onasi ikkinchi navbatda meros oladi",
      "Xotini, ikki farzandi, onasi va ukasi — teng ulushlarda",
      "Faqat ikki farzandi — teng ulushlarda",
    ],
    "Vasiyatnoma bo'lmaganda meros qonun bo'yicha navbatlar asosida o'tadi. Birinchi navbatdagi merosxo'rlar — meros qoldiruvchining farzandlari (shu jumladan farzandlikka olinganlari), eri (xotini) va ota-onasi; ular teng ulushlarda meros oladi. Aka-uka va opa-singillar ikkinchi navbatdagi merosxo'rlar bo'lib, birinchi navbat merosxo'rlari bo'lganda meros olmaydi. Demak, xotini, ikki farzandi va onasi teng meros oladi.",
  ),
  mc(
    T.inson,
    3,
    "Vaziyat: Ichki ishlar xodimlari fuqaro Bahromni ko'chada ushlab, bo'limga olib ketishdi. Ular unga ushlash sabablarini ham, huquqlarini ham tushuntirishmadi va advokatga murojaat qilish iltimosini «hali erta» deb rad etishdi. Bu harakatlar Konstitutsiya nuqtai nazaridan qanday baholanadi?",
    [
      "Konstitutsiya buzilgan: ushlanayotgan shaxsga ushlash asoslari va huquqlari tushunarli tilda tushuntirilishi, u esa harakatlanish erkinligi cheklangan paytdan advokat yordamidan foydalanishi mumkin",
      "Qonunbuzarlik yo'q: huquqlar faqat sud majlisida tushuntiriladi",
      "Qonunbuzarlik yo'q: advokat faqat ayblov e'lon qilingandan keyin jalb qilinadi",
      "Qonunbuzarlik yo'q: huquqlar 48 soat ichida tushuntirilsa yetarli",
    ],
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra shaxsni ushlashda unga uning huquqlari va ushlash asoslari tushunarli tilda tushuntirilishi kerak («Miranda qoidasi»). Shuningdek, shaxs harakatlanish erkinligi amalda cheklangan paytdan boshlab o'zi tanlagan advokat yordamidan foydalanish huquqiga ega. Bahromga huquqlarini tushuntirmaslik va advokatdan mahrum qilish uning konstitutsiyaviy huquqlarini buzadi.",
  ),
  // 36–45: qisqa javob
  sh(
    T.konst,
    2,
    "Konstitutsiyaga ko'ra Oliy Majlis Qonunchilik palatasi necha nafar deputatdan iborat? Javobni butun son ko'rinishida yozing.",
    '150',
    "Konstitutsiyaga ko'ra Oliy Majlis Qonunchilik palatasi 150 nafar deputatdan iborat va besh yil muddatga saylanadi. Deputat bo'lish uchun saylov kuniga qadar 25 yoshga to'lgan va kamida besh yil O'zbekistonda muqim yashayotgan fuqaro bo'lish talab qilinadi.",
  ),
  sh(
    T.konst,
    3,
    "2023-yilgi tahrirdagi Konstitutsiyaga ko'ra Oliy Majlis Senati a'zolarining umumiy soni nechta? Javobni butun son ko'rinishida yozing.",
    '65',
    "Senat a'zolari Qoraqalpog'iston Respublikasi, 12 ta viloyat va Toshkent shahridan, ya'ni 14 ta hududdan to'rt nafardan saylanadi: $14 \\cdot 4 = 56$. Bundan tashqari, Senatning 9 nafar a'zosi Prezident tomonidan tayinlanadi. Jami: $56 + 9 = 65$ nafar.",
  ),
  sh(
    T.mj,
    1,
    "Jinoyat kodeksiga ko'ra jinoiy javobgarlikning umumiy yoshi necha yosh? Javobni butun son ko'rinishida yozing.",
    '16',
    "Jinoyat kodeksiga ko'ra jinoyat sodir etgunga qadar 16 yoshga to'lgan aqli raso jismoniy shaxslar jinoiy javobgarlikka tortiladi. Kodeksda sanab o'tilgan ayrim jinoyatlar (masalan, qasddan odam o'ldirish, o'g'irlik) uchun javobgarlik 14 yoshdan boshlanadi.",
  ),
  sh(
    T.fuq,
    2,
    "Fuqarolik qonunchiligiga ko'ra merosxo'r merosni qabul qilish uchun meros ochilgan kundan boshlab necha oy ichida notariusga murojaat qilishi kerak? Javobni butun son ko'rinishida yozing.",
    '6',
    "Meros meros qoldiruvchi vafot etgan kuni ochiladi. Merosxo'r merosni meros ochilgan kundan boshlab olti oy ichida notariusga ariza berish yoki merosni amalda egallash orqali qabul qilishi kerak. Bu muddat uzrli sabab bilan o'tkazib yuborilsa, uni sud orqali tiklash mumkin.",
  ),
  sh(
    T.mehnat,
    2,
    "Mehnat kodeksiga ko'ra xodimning normal ish vaqti haftasiga necha soatdan oshmasligi kerak? Javobni butun son ko'rinishida yozing.",
    '40',
    "Mehnat kodeksiga ko'ra normal ish vaqti davomiyligi haftasiga 40 soatdan oshmasligi kerak. 18 yoshga to'lmagan xodimlar, nogironligi bo'lgan shaxslar va og'ir yoki zararli sharoitda ishlovchilar uchun qisqartirilgan ish vaqti belgilanadi.",
  ),
  sh(
    T.oila,
    3,
    "Oila kodeksiga ko'ra farzandlikka oluvchi bilan farzandlikka olinayotgan bola o'rtasidagi yosh farqi umumiy qoidaga ko'ra kamida necha yil bo'lishi kerak? Javobni butun son ko'rinishida yozing.",
    '15',
    "Oila kodeksiga ko'ra farzandlikka oluvchi voyaga yetgan bo'lishi va farzandlikka olinayotgan boladan kamida 15 yosh katta bo'lishi kerak. Bola o'gay ota (ona) yoki yaqin qarindosh tomonidan farzandlikka olinganda bu talabdan chetga chiqish mumkin. Farzandlikka olish to'g'risidagi masalani sud hal qiladi.",
  ),
  sh(
    T.inson,
    2,
    "BMT Bosh Assambleyasi Bola huquqlari to'g'risidagi konvensiyani qaysi yili qabul qilgan? Javobni butun son ko'rinishida yozing.",
    '1989',
    "Bola huquqlari to'g'risidagi konvensiya BMT Bosh Assambleyasi tomonidan 1989-yil 20-noyabrda qabul qilingan. Konvensiyaga ko'ra 18 yoshga to'lmagan har bir inson bola hisoblanadi. O'zbekiston ham ushbu konvensiyaga qo'shilgan.",
  ),
  sh(
    T.nazariya,
    2,
    "Huquqiy munosabat uch elementdan iborat: subyekt, obyekt va subyektlarning huquq va majburiyatlari. Ana shu uchinchi element qanday ataladi? Javobni bitta so'z bilan yozing.",
    ['mazmun', 'mazmuni', 'мазмун'],
    "Huquqiy munosabat tarkibi subyekt (huquq va majburiyatlar egasi), obyekt (munosabat nimaga qaratilgan bo'lsa — moddiy va nomoddiy ne'matlar) va mazmundan iborat. Huquqiy munosabatning mazmunini uning ishtirokchilarining subyektiv huquqlari va yuridik majburiyatlari tashkil etadi. Javob: mazmun.",
  ),
  sh(
    T.inson,
    1,
    "Oliy Majlisning Inson huquqlari bo'yicha vakili qanday xalqaro nom bilan ham ataladi? Javobni bitta so'z bilan yozing.",
    ['ombudsman', 'ombudsmen', 'омбудсман', 'ombudsmann'],
    "Inson huquqlari bo'yicha vakil xalqaro amaliyotda ombudsman deb ataladi. U davlat organlari va mansabdor shaxslar tomonidan inson huquqlari va erkinliklariga rioya etilishi ustidan parlament nazoratini amalga oshiradi. Konstitutsiyaga ko'ra ombudsman Oliy Majlis palatalari tomonidan saylanadi.",
  ),
  sh(
    T.mj,
    3,
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy qamoq umumiy qoidaga ko'ra eng ko'pi bilan necha sutka muddatga qo'llaniladi? Javobni butun son ko'rinishida yozing.",
    '15',
    "Ma'muriy qamoq ma'muriy huquqbuzarlik uchun alohida hollarda qo'llaniladigan eng qattiq ma'muriy jazolardan biri. Kodeksga ko'ra u uch sutkadan o'n besh sutkagacha muddatga sud tomonidan tayinlanadi. Homilador ayollar, uch yoshgacha bolasi bor ayollar, voyaga yetmaganlar, I va II guruh nogironligi bo'lgan shaxslarga ma'muriy qamoq qo'llanilmaydi.",
  ),
];

const tests: SeedTest[] = [
  {
    exam: 'milliy',
    subject: 'huquq',
    kind: 'mock',
    title: 'Huquq: mock #1',
    minutes: 90,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock1, 4101) }],
  },
  {
    exam: 'milliy',
    subject: 'huquq',
    kind: 'mock',
    title: 'Huquq: mock #2',
    minutes: 90,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock2, 4102) }],
  },
];

export default tests;
