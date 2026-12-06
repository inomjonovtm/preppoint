/**
 * Milliy sertifikat — Geografiya: 2 ta to'liq mock (45 topshiriq: 1–32 yopiq, 33–35 moslashtirish,
 * 36–45 ochiq a/b) (PrepPoint v2). Barcha savollar PrepPoint uchun original yozilgan.
 * Rasm yo'qligi sababli 29–32 (xarita) topshiriqlari matnli: masshtab, koordinatalar, azimut, vaqt.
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

// Shablondagi yordamchilar to'liq saqlanadi; bu faylda ishlatilmaganlari uchun «unused» ogohlantirishi bo'lmasin.
void mcFixed;
void sh;

const UY = 'Umumiy yer bilimi';
const MO = 'Materiklar va okeanlar';
const OT = "O'zbekiston tabiiy geografiyasi";
const OI = "O'zbekiston iqtisodiy geografiyasi";
const JI = 'Jahon iqtisodiy geografiyasi';
const KA = 'Kartografiya';

/** Apostrofli javoblarning barcha yozilish shakllari: "O'rta dengiz" → O'/Oʻ/O‘/O’/O. */
const apos = (...forms: string[]): string[] => {
  const out = new Set<string>();
  for (const f of forms) for (const ch of ["'", 'ʻ', '‘', '’', '']) out.add(f.split("'").join(ch));
  return [...out];
};

// ─────────────────────────────────────────── MOCK #1 ───────────────────────────────────────────

const mock1: SeedQuestion[] = [
  // 1–9: oson
  mc(UY, 1, "Atmosferaning ob-havo hodisalari (bulut, yomg'ir, qor, shamol) asosan ro'y beradigan eng quyi qatlami qaysi?",
    ['Troposfera', 'Stratosfera', 'Mezosfera', 'Termosfera'],
    "Atmosferaning Yer yuzasiga tutashgan eng quyi qatlami troposfera deyiladi. Unda atmosfera havosining asosiy qismi va deyarli barcha suv bug'i to'plangan, shuning uchun bulutlar, yog'inlar va shamollar shu qatlamda hosil bo'ladi. Troposferaning qalinligi qutblar ustida 8–10 km, ekvator ustida 16–18 km atrofida. To'g'ri javob — troposfera."),
  mc(MO, 1, "Maydoni jihatidan eng katta okean qaysi?",
    ['Tinch okeani', 'Atlantika okeani', 'Hind okeani', 'Shimoliy Muz okeani'],
    "Tinch okeani Dunyo okeani maydonining qariyb yarmini egallaydi va u barcha materiklar maydonining yig'indisidan ham katta. Ikkinchi o'rinda Atlantika, uchinchida Hind okeani turadi, eng kichigi — Shimoliy Muz okeani. Demak, eng katta okean — Tinch okeani."),
  mc(OT, 1, "O'zbekistonning eng baland nuqtasi — Hazrat Sulton cho'qqisining dengiz sathidan balandligi qancha?",
    ['4643 m', '4463 m', '3643 m', '5643 m'],
    "Hazrat Sulton cho'qqisi Hisor tizmasida, Surxondaryo viloyatida joylashgan va O'zbekistonning eng baland nuqtasi hisoblanadi. Uning balandligi 4643 m. Qolgan sonlar raqamlarni almashtirib yozishdan hosil bo'lgan chalg'ituvchi qiymatlardir."),
  mc(OI, 1, "Navoiy viloyatidagi Muruntov koni qaysi foydali qazilma bilan mashhur?",
    ['Oltin', 'Mis', 'Tabiiy gaz', "Qo'ng'ir ko'mir"],
    "Muruntov — Qizilqumda, Navoiy viloyatida joylashgan dunyodagi eng yirik oltin konlaridan biri. Undan qazib olingan ruda Navoiy kon-metallurgiya kombinatida qayta ishlanadi. Mis Olmaliqda, tabiiy gaz Gazli va Sho'rtanda, qo'ng'ir ko'mir Angrenda qazib olinadi. To'g'ri javob — oltin."),
  mc(JI, 1, "Maydoni jihatidan dunyodagi eng katta davlat qaysi?",
    ['Rossiya', 'Kanada', 'Xitoy', 'AQSh'],
    "Rossiya Federatsiyasining maydoni 17 mln km² dan ortiq bo'lib, u maydon bo'yicha dunyoda birinchi o'rinda turadi. Ikkinchi o'rinda Kanada, keyingi o'rinlarda AQSh va Xitoy bor. Demak, eng katta davlat — Rossiya."),
  mc(UY, 1, "Yerning o'z o'qi atrofida aylanishining asosiy natijasi qaysi?",
    ['Kecha va kunduzning almashinishi', 'Yil fasllarining almashinishi', "Oy fazalarining o'zgarishi", 'Qutb kuni va qutb tunining kuzatilishi'],
    "Yer o'z o'qi atrofida taxminan 24 soatda bir marta aylanadi, shu sababli uning har bir nuqtasi navbat bilan Quyosh yoritgan va yoritmagan tomonga o'tadi. Natijada kecha va kunduz almashinadi. Yil fasllari va qutb kuni-tuni esa Yerning Quyosh atrofida aylanishi va o'qining og'maligi bilan bog'liq, Oy fazalari — Oyning Yer atrofida aylanishi natijasi."),
  mc(MO, 1, "Yer sharidagi eng katta orol qaysi?",
    ['Grenlandiya', 'Madagaskar', 'Kalimantan', 'Yangi Gvineya'],
    "Grenlandiya oroli maydoni 2 mln km² dan ortiq bo'lib, u Yer sharidagi eng katta orol hisoblanadi; uning katta qismini muz qoplagan. Ikkinchi o'rinda Yangi Gvineya, keyin Kalimantan va Madagaskar turadi. To'g'ri javob — Grenlandiya."),
  mc(OT, 1, "Amudaryo va Sirdaryo oralig'ida joylashgan cho'l qaysi?",
    ['Qizilqum', 'Qoraqum', "Mo'yinqum", 'Taklamakon'],
    "Qizilqum cho'li Amudaryo va Sirdaryoning oralig'ida joylashgan, uning katta qismi O'zbekiston hududida (Navoiy, Buxoro viloyatlari, Qoraqalpog'iston). Qoraqum Amudaryodan janubi-g'arbda, Turkmanistonda; Mo'yinqum Qozog'istonda, Taklamakon esa Xitoyda joylashgan. Demak, javob — Qizilqum."),
  mc(JI, 1, "2023-yildan boshlab aholisi soni bo'yicha dunyoda birinchi o'rinda turgan davlat qaysi?",
    ['Hindiston', 'Xitoy', 'AQSh', 'Indoneziya'],
    "BMT baholashlariga ko'ra, 2023-yilda Hindiston aholisi soni bo'yicha Xitoydan o'zib ketdi va dunyoda birinchi o'ringa chiqdi. Har ikkala davlat aholisi 1,4 mlrd kishidan ortiq. AQSh va Indoneziya ulardan ancha keyin turadi. To'g'ri javob — Hindiston."),

  // 10–23: o'rta
  mc(OI, 2, "Toshkent viloyatining ma'muriy markazi qaysi shahar?",
    ['Nurafshon', 'Toshkent', 'Chirchiq', 'Angren'],
    "Toshkent shahri alohida ma'muriy-hududiy birlik (respublika ahamiyatidagi shahar) bo'lib, Toshkent viloyati tarkibiga kirmaydi. 2017-yildan boshlab Toshkent viloyatining ma'muriy markazi Nurafshon shahri hisoblanadi. Chirchiq va Angren viloyatning yirik sanoat shaharlari, lekin markaz emas."),
  mc(UY, 2, "Materik tipidagi Yer po'sti qanday qatlamlardan tashkil topgan (yuqoridan pastga)?",
    ["Cho'kindi – granit – bazalt", "Cho'kindi – bazalt", "Granit – cho'kindi – bazalt", "Bazalt – granit – cho'kindi"],
    "Materik po'sti uch qatlamdan iborat: eng ustida cho'kindi jinslar, uning ostida granit qatlami, eng pastda bazalt qatlami yotadi. Okean po'stida esa granit qatlami bo'lmaydi — u faqat cho'kindi va bazalt qatlamlaridan iborat. Shuning uchun to'g'ri tartib: cho'kindi – granit – bazalt."),
  mc(MO, 2, "Ham ekvator, ham bosh (Grinvich) meridiani kesib o'tadigan materik qaysi?",
    ['Afrika', 'Janubiy Amerika', 'Yevrosiyo', 'Avstraliya'],
    "Ekvator Afrikani deyarli o'rtasidan kesib o'tadi, bosh meridian esa uning g'arbiy qismidan (Gana hududi orqali) o'tadi. Janubiy Amerikani faqat ekvator kesadi, Yevrosiyoni esa faqat bosh meridian kesadi (ekvator uning materik qismidan o'tmaydi). Avstraliyani ikkalasi ham kesmaydi. Demak, javob — Afrika."),
  mc(OT, 2, "Farg'ona vodiysini janub tomondan o'rab turgan tog' tizmalari qaysilar?",
    ['Turkiston va Oloy tizmalari', 'Qurama va Chotqol tizmalari', 'Hisor va Zarafshon tizmalari', "Nurota va Malguzar tog'lari"],
    "Farg'ona vodiysi uch tomondan tog'lar bilan o'ralgan: shimoli-g'arbda Qurama va Chotqol, shimoli-sharqda Farg'ona tizmasi, janubda esa Turkiston va Oloy tizmalari joylashgan. Hisor va Zarafshon tizmalari mamlakatning janubi-sharqida, Nurota va Malguzar tog'lari esa markaziy qismida joylashgan. To'g'ri javob — Turkiston va Oloy tizmalari."),
  mc(OI, 2, "Toshkent viloyatidagi Angren koni qaysi foydali qazilma bilan mashhur?",
    ["Qo'ng'ir ko'mir", 'Tabiiy gaz', 'Oltin', 'Neft'],
    "Angren koni O'zbekistondagi eng yirik ko'mir koni bo'lib, u yerda asosan qo'ng'ir ko'mir ochiq usulda qazib olinadi. Bu ko'mir issiqlik elektr stansiyalarida yoqilg'i sifatida ishlatiladi. Tabiiy gaz Buxoro va Qashqadaryoda, oltin Navoiy viloyatida (Muruntov) qazib olinadi. Demak, javob — qo'ng'ir ko'mir."),
  mc(JI, 2, "Quyidagi davlatlardan qaysi biri federativ tuzilishga ega?",
    ['Germaniya', 'Fransiya', 'Yaponiya', 'Polsha'],
    "Federativ davlatda hududiy birliklar (shtatlar, yerlar, respublikalar) o'z konstitutsiyasi yoki qonun chiqaruvchi organlariga ega bo'ladi. Germaniya 16 ta yerdan (land) iborat federativ respublika. Fransiya, Yaponiya va Polsha esa unitar davlatlardir. To'g'ri javob — Germaniya."),
  mc(UY, 2, "Passat shamollari qayerdan qayerga doimiy esadi?",
    ["Tropik kengliklardagi yuqori bosim mintaqalaridan ekvatorga", "Ekvatordan tropik kengliklarga", "Qutblardan mo'tadil kengliklarga", "Mo'tadil kengliklardan qutblarga"],
    "Shamol yuqori bosimli joydan past bosimli joyga esadi. Ekvator ustida havo qizib ko'tariladi va past bosim hosil bo'ladi, taxminan 30° kengliklarda esa yuqori bosim mintaqalari joylashgan. Shuning uchun passatlar tropik kengliklardan ekvatorga qarab yil bo'yi esadi; Yerning aylanishi tufayli ular shimoliy yarimsharda shimoli-sharqdan, janubiy yarimsharda janubi-sharqdan esadi."),
  mc(MO, 2, "Yevrosiyo va Shimoliy Amerikani bir-biridan ajratib turuvchi bo'g'oz qaysi?",
    ["Bering bo'g'ozi", "Magellan bo'g'ozi", "Dreyk bo'g'ozi", "La-Mansh bo'g'ozi"],
    "Bering bo'g'ozi Osiyoning shimoli-sharqiy chekkasi (Chukotka) bilan Alyaskani ajratib turadi va Tinch okeanini Shimoliy Muz okeani bilan tutashtiradi. Magellan bo'g'ozi Janubiy Amerika bilan Olovli Yer orollari orasida, Dreyk bo'g'ozi Janubiy Amerika bilan Antarktida orasida, La-Mansh esa Buyuk Britaniya bilan Fransiya orasida joylashgan. Javob — Bering bo'g'ozi."),
  mc(OT, 2, "O'zbekiston qaysi qo'shni davlat bilan eng uzun chegaraga ega?",
    ["Qozog'iston", 'Turkmaniston', 'Tojikiston', "Qirg'iziston"],
    "O'zbekiston beshta davlat bilan chegaradosh: Qozog'iston, Qirg'iziston, Tojikiston, Afg'oniston va Turkmaniston. Ular orasida eng uzun chegara shimol va g'arbdagi Qozog'iston bilan, ikkinchi o'rinda Turkmaniston bilan; eng qisqa chegara esa Afg'oniston bilan. To'g'ri javob — Qozog'iston."),
  mc(OI, 2, "O'zbekistonning aholi eng zich joylashgan viloyati qaysi?",
    ['Andijon', "Farg'ona", 'Samarqand', 'Namangan'],
    "Aholi zichligi — 1 km² maydonga to'g'ri keladigan aholi soni. Andijon viloyati maydoni kichik, aholisi esa ko'p bo'lgani uchun aholi zichligi bo'yicha viloyatlar orasida birinchi o'rinda turadi (1 km² ga 700 kishidan ortiq). Farg'ona va Namangan viloyatlari ham zich, lekin Andijondan keyin turadi. Javob — Andijon."),
  mc(UY, 2, "Quyidagi tog' jinslaridan qaysi biri metamorfik jins hisoblanadi?",
    ['Marmar', 'Granit', 'Ohaktosh', 'Bazalt'],
    "Metamorfik jinslar mavjud jinslarning Yer ichidagi yuqori harorat va bosim ta'sirida o'zgarishidan hosil bo'ladi. Marmar ohaktoshning shunday o'zgarishidan paydo bo'ladi, shuning uchun u metamorfik jins. Granit va bazalt magmatik jinslar, ohaktosh esa cho'kindi (organik) jinsdir."),
  mc(MO, 2, "Dunyo okeanidagi eng sho'r dengiz qaysi?",
    ['Qizil dengiz', 'Qora dengiz', 'Boltiq dengizi', "O'rta dengiz"],
    "Qizil dengiz tropik cho'llar orasida joylashgan: bu yerda bug'lanish juda kuchli, yog'in kam va unga birorta ham yirik daryo quyilmaydi. Shuning uchun uning sho'rligi 40‰ dan oshadi va u Dunyo okeanidagi eng sho'r dengiz hisoblanadi. Boltiq va Qora dengizlarga ko'p daryolar quyilgani uchun ular ancha chuchuk. To'g'ri javob — Qizil dengiz."),
  mc(OT, 2, "Orol dengizi bilan Kaspiy dengizi oralig'ida joylashgan, O'zbekistonning g'arbiy qismidagi keng plato qaysi?",
    ['Ustyurt platosi', "Qarshi cho'li", "Mirzacho'l", "Nurota tog'lari"],
    "Ustyurt platosi Qoraqalpog'iston Respublikasining g'arbida, Orol va Kaspiy dengizlari oralig'ida joylashgan; uning chekkalari tik jarliklar (chinklar) bilan tugaydi. Qarshi cho'li Qashqadaryo viloyatida, Mirzacho'l Sirdaryo va Jizzax viloyatlarida, Nurota tog'lari esa mamlakat markazida joylashgan. Javob — Ustyurt platosi."),
  mc(JI, 2, "Quyidagi davlatlardan qaysi birida aholining tabiiy kamayishi (o'lim soni tug'ilish sonidan ko'p bo'lishi) kuzatilmoqda?",
    ['Yaponiya', 'Nigeriya', 'Pokiston', "Afg'oniston"],
    "Tabiiy o'sish tug'ilish va o'lim sonlari farqiga teng. Yaponiyada tug'ilish darajasi past, aholining katta qismi keksa yoshdagilar, shuning uchun bir necha yildan beri o'lim soni tug'ilish sonidan ko'p — aholi tabiiy ravishda kamaymoqda. Nigeriya, Pokiston va Afg'onistonda esa tug'ilish yuqori va tabiiy o'sish katta. Javob — Yaponiya."),

  // 24–28: qiyin
  mc(UY, 3, "Toshkent taxminan 41° sh.k. da joylashgan. 22-iyun kuni tush paytida Toshkentda Quyoshning ufqdan balandligi taxminan qancha bo'ladi? (Yer o'qining og'ishini 23,5° deb oling.)",
    ['72,5°', '49°', '25,5°', '64,5°'],
    "Tushdagi Quyosh balandligi $h = 90^\\circ - \\varphi + \\delta$ formula bilan topiladi, bu yerda $\\varphi$ — joyning kengligi, $\\delta$ — Quyosh tik turadigan parallel (22-iyunda $+23{,}5^\\circ$). $h = 90^\\circ - 41^\\circ + 23{,}5^\\circ = 72{,}5^\\circ$. 49° — tengkunlik kunlaridagi, 25,5° esa 22-dekabrdagi balandlik."),
  mc(MO, 3, "Atakama cho'li Tinch okeani sohilida joylashgan bo'lsa ham, Yerdagi eng quruq joylardan biri. Buning asosiy sababi qaysi?",
    ["Sohil bo'ylab o'tuvchi sovuq Peru oqimi havoni sovitadi va yog'in hosil bo'lishiga to'sqinlik qiladi", "Sohil bo'ylab iliq Gulfstrim oqimi o'tadi", "Cho'l aynan ekvator ustida joylashgan", "Hududga yozda okeandan nam musson shamollari esadi"],
    "Janubiy Amerikaning g'arbiy sohili bo'ylab sovuq Peru oqimi o'tadi. U ustidagi havoning pastki qatlamini sovitadi, havo ko'tarilmaydi va bulut-yog'in hosil bo'lmaydi — natijada sohilda juda quruq Atakama cho'li vujudga kelgan. Gulfstrim Atlantika okeanidagi iliq oqim, Atakama esa tropik kengliklarda (ekvatordan ancha janubda) joylashgan. Xuddi shunday sovuq Bengela oqimi Afrikada Namib cho'lini hosil qilgan."),
  mc(OT, 3, "Sirdaryodagi Chordara suv omboridan tashlangan ortiqcha suv hisobiga Arnasoy pastqamligida hosil bo'lgan ko'llar tizimi qaysi?",
    ["Aydar–Arnasoy ko'llar tizimi", "Sariqamish ko'li", "Dengizko'l", "To'dako'l"],
    "XX asrning 60-yillari oxirida, suv ko'p bo'lgan yilda Chordara suv omboridan tashlangan katta hajmdagi ortiqcha suv Arnasoy pastqamligiga oqib tushgan. Natijada Jizzax va Navoiy viloyatlari hududida Aydarko'l va Arnasoy ko'llaridan iborat yirik ko'llar tizimi paydo bo'lgan. Sariqamish va Dengizko'l asosan kollektor-zovur suvlaridan, To'dako'l esa suv ombori sifatida hosil bo'lgan."),
  mc(OI, 3, "Farg'ona vodiysini mamlakatning boshqa hududlari bilan qo'shni davlat hududiga chiqmasdan bog'lagan Angren–Pop elektrlashtirilgan temir yo'li qaysi dovon orqali (tunnel bilan) o'tadi?",
    ['Qamchiq', 'Taxtaqoracha', 'Shahriston', 'Anzob'],
    "Angren–Pop temir yo'li Qurama tizmasidagi Qamchiq dovoni orqali o'tadi; u yerda 19 km dan uzun temir yo'l tunneli qurilgan va 2016-yilda foydalanishga topshirilgan. Taxtaqoracha dovoni Samarqand–Shahrisabz avtomobil yo'lida joylashgan, Shahriston va Anzob dovonlari esa Tojikistonda. To'g'ri javob — Qamchiq."),
  mc(JI, 3, "Quyidagi davlatlardan qaysi biri Neft eksport qiluvchi mamlakatlar tashkiloti (OPEK) a'zosi?",
    ['Saudiya Arabistoni', 'Norvegiya', 'Rossiya', "Qozog'iston"],
    "Saudiya Arabistoni 1960-yilda OPEKni tashkil etgan davlatlardan biri va uning eng yirik neft eksportchisi. Norvegiya yirik neft eksportchisi bo'lsa-da, OPEKga a'zo emas. Rossiya va Qozog'iston faqat «OPEK+» kelishuvida hamkorlik qiladi, tashkilot a'zosi emas. Javob — Saudiya Arabistoni."),

  // 29–32: xarita (Kartografiya)
  mc(KA, 2, "Xarita masshtabi 1 : 50 000. Xaritada ikki nuqta orasidagi masofa 3,6 sm. Joydagi masofa qancha?",
    ['1,8 km', '18 km', '0,18 km', '3,6 km'],
    "1 : 50 000 masshtabda xaritadagi 1 sm joyda 50 000 sm = 500 m ga teng. Demak, 3,6 sm × 500 m = 1800 m = 1,8 km. 18 km va 0,18 km — santimetrni metr yoki kilometrga o'tkazishdagi xatolardan kelib chiqadi."),
  mc(KA, 2, "Geografik koordinatalari taxminan 41° sh.k. va 69° sh.u. bo'lgan shahar qaysi?",
    ['Toshkent', 'Samarqand', 'Nukus', 'Termiz'],
    "Toshkentning koordinatalari taxminan 41°18' shimoliy kenglik va 69°16' sharqiy uzunlik. Qolgan shaharlar boshqa joyda: Samarqand 39,7° shimoliy kenglik va 67° sharqiy uzunlikda, Nukus 42,5° va 59,6° da, Termiz 37,2° va 67,3° da joylashgan. Demak, berilgan koordinatalarga Toshkent mos keladi."),
  mc(KA, 3, "A nuqtadan B nuqtaga yo'nalish azimuti 60°. B nuqtadan A nuqtaga qaytish yo'nalishining azimuti qancha?",
    ['240°', '300°', '120°', '60°'],
    "Azimut shimol yo'nalishidan soat mili bo'yicha o'lchanadi. Qarama-qarshi (teskari) yo'nalishning azimuti 180° ga farq qiladi: 60° + 180° = 240°. 120° va 300° — 180° o'rniga 60° ni noto'g'ri qo'shish yoki ayirish natijasi."),
  mc(KA, 3, "A nuqta 60° sh.u. da, B nuqta 72° sh.u. da joylashgan. A nuqtada mahalliy vaqt 10:00 bo'lganda B nuqtada mahalliy vaqt qancha bo'ladi?",
    ['10:48', '09:12', '10:12', '11:12'],
    "Yer 1 soatda 15° ga, demak 1° ga 4 daqiqada buriladi. Uzunliklar farqi 72° − 60° = 12°, vaqt farqi 12 × 4 = 48 daqiqa. B nuqta sharqroqda joylashgani uchun u yerda vaqt oldinda: 10:00 + 48 daq = 10:48."),

  // 33–35: moslashtirish
  match(OI, 1, "Viloyatlarni ularning ma'muriy markazlari bilan moslang.",
    ['Qashqadaryo viloyati', 'Surxondaryo viloyati', 'Sirdaryo viloyati', 'Xorazm viloyati'],
    ['Termiz', 'Urganch', 'Qarshi', 'Jizzax', 'Guliston'],
    { '1': 'C', '2': 'A', '3': 'E', '4': 'B' },
    "Qashqadaryo viloyatining markazi — Qarshi, Surxondaryo viloyatiniki — Termiz, Sirdaryo viloyatiniki — Guliston, Xorazm viloyatiniki — Urganch. Jizzax esa Jizzax viloyatining markazi bo'lib, bu yerda ortiqcha variant."),
  match(OI, 2, "Shaharlarni ularda rivojlangan sanoat tarmog'i bilan moslang.",
    ['Asaka', 'Bekobod', 'Chirchiq', "Qo'ng'irot"],
    ["Mineral o'g'itlar ishlab chiqarish (kimyo sanoati)", 'Avtomobilsozlik', 'Soda ishlab chiqarish', "Qora metallurgiya (po'lat ishlab chiqarish)", "Ipak gazlamalari (atlas) to'qish"],
    { '1': 'B', '2': 'D', '3': 'A', '4': 'C' },
    "Andijon viloyatidagi Asaka — O'zbekiston avtomobilsozligining markazi. Bekobodda O'zbekiston metallurgiya kombinati (po'lat ishlab chiqarish) joylashgan. Chirchiq — kimyo sanoati, xususan azotli mineral o'g'itlar ishlab chiqarish markazi. Qoraqalpog'istondagi Qo'ng'irotda soda zavodi ishlaydi. Ipak gazlamalari bandi ortiqcha."),
  match(MO, 2, "Materiklarni ularning eng baland cho'qqilari bilan moslang.",
    ['Afrika', 'Janubiy Amerika', 'Avstraliya', 'Shimoliy Amerika'],
    ['Akonkagua', 'Kilimanjaro', 'Kostsyushko', 'Denali (Makkinli)', 'Elbrus'],
    { '1': 'B', '2': 'A', '3': 'C', '4': 'D' },
    "Afrikaning eng baland cho'qqisi — Kilimanjaro vulqoni (5895 m), Janubiy Amerikaniki — And tog'laridagi Akonkagua (6961 m), Avstraliyaniki — Kostsyushko (2228 m), Shimoliy Amerikaniki — Alyaskadagi Denali (Makkinli, taxminan 6190 m). Elbrus Kavkaz tog'larida joylashgan va berilgan materiklarga tegishli emas."),

  // 36–45: ochiq topshiriqlar
  ...ab(UY, 2,
    "Tog' etagining mutlaq balandligi 400 m, u yerda havo harorati +21 °C. Troposferada har 1 km ko'tarilganda havo harorati taxminan 6 °C ga pasayadi.",
    {
      q: "Mutlaq balandligi 1900 m bo'lgan dovondagi havo haroratini toping (°C da, butun son ko'rinishida yozing).",
      ans: '12',
      exp: "Dovon etakdan 1900 − 400 = 1500 m = 1,5 km yuqorida. Harorat 1,5 × 6 = 9 °C ga pasayadi. Demak, dovonda 21 − 9 = +12 °C bo'ladi.",
    },
    {
      q: "Havo harorati 0 °C ga teng bo'ladigan mutlaq balandlikni toping (m da).",
      ans: '3900',
      exp: "Harorat 21 °C ga pasayishi kerak: 21 : 6 = 3,5 km, ya'ni etakdan 3500 m yuqorida. Mutlaq balandlik etak balandligiga qo'shiladi: 400 + 3500 = 3900 m.",
      difficulty: 3,
    }),
  ...ab(KA, 1,
    "Xaritaning sonli masshtabi 1 : 200 000.",
    {
      q: "Xaritadagi 1 sm joyda necha kilometrga to'g'ri keladi? (km da)",
      ans: '2',
      exp: "Sonli masshtab xaritadagi 1 sm joyda 200 000 sm ga teng ekanini bildiradi. 200 000 sm = 2000 m = 2 km. Demak, nomli masshtab: 1 sm da 2 km.",
    },
    {
      q: "Joyda bir-biridan 36 km uzoqlikda joylashgan ikki qishloq orasidagi masofa bu xaritada necha santimetr bo'ladi? (sm da)",
      ans: '18',
      exp: "Xaritada 1 sm 2 km ga to'g'ri keladi. Shuning uchun 36 km : 2 km = 18 sm. Xaritadagi masofa 18 sm bo'ladi.",
      difficulty: 2,
    }),
  ...ab(KA, 1,
    "Toshkent UTC+5, Tokio esa UTC+9 vaqt mintaqasida joylashgan (ikkala mamlakatda ham yozgi vaqtga o'tilmaydi).",
    {
      q: "Toshkentda soat 10:00 bo'lganda Tokioda soat necha bo'ladi? Javobni soatlar sonini bildiruvchi butun son ko'rinishida yozing (masalan, 7).",
      ans: ['14', '14:00'],
      exp: "Tokio Toshkentdan 9 − 5 = 4 soat oldinda. Shuning uchun Toshkentda 10:00 bo'lganda Tokioda 10 + 4 = 14:00 bo'ladi.",
    },
    {
      q: "Samolyot Toshkentdan mahalliy vaqt bilan 22:00 da uchib, 7 soatdan keyin Tokioga qo'ndi. U Tokio vaqti bilan soat nechada qo'ngan? Javobni soatlar sonini bildiruvchi butun son ko'rinishida yozing.",
      ans: ['9', '09', '9:00', '09:00'],
      exp: "Uchish paytida Tokioda 22 + 4 = 26, ya'ni keyingi kunning soat 02:00 i bo'ladi. Unga 7 soat parvoz qo'shilsa, 02:00 + 7 = 09:00 bo'ladi. Boshqa usul: Toshkent vaqti bilan qo'nish 22 + 7 = 05:00, Tokioda bu 05 + 4 = 09:00.",
      difficulty: 3,
    }),
  ...ab(UY, 2,
    "+20 °C haroratda 1 m³ havoda ko'pi bilan 17 g suv bug'i bo'lishi mumkin. Xonadagi havo harorati +20 °C, har 1 m³ havoda 8,5 g suv bug'i bor.",
    {
      q: "Xona havosining nisbiy namligini toping (% da).",
      ans: '50',
      exp: "Nisbiy namlik — havodagi suv bug'i miqdorining shu haroratda bo'lishi mumkin bo'lgan eng ko'p miqdorga nisbati, foizda. 8,5 : 17 × 100% = 50%.",
    },
    {
      q: "Xona hajmi 60 m³. Harorat o'zgarmasa, havo suv bug'iga to'yinishi uchun xonaga yana necha gramm suv bug'i kerak? (g da)",
      ans: '510',
      exp: "To'yinish uchun har 1 m³ ga yana 17 − 8,5 = 8,5 g suv bug'i yetishmaydi. Butun xona uchun 8,5 × 60 = 510 g kerak bo'ladi.",
      difficulty: 3,
    }),
  ...ab(OT, 1,
    "Farg'ona vodiysining sharqiy qismida Qirg'izistondan oqib keladigan Norin daryosi boshqa bir daryo bilan qo'shiladi va natijada O'rta Osiyoning eng yirik daryolaridan biri hosil bo'ladi.",
    {
      q: "Norin bilan qo'shiladigan ikkinchi daryoning nomini yozing.",
      ans: apos('Qoradaryo', 'Qora daryo', 'Karadarya', 'Qoradaryo daryosi'),
      exp: "Farg'ona vodiysining sharqida Norin bilan Qoradaryo qo'shiladi. Qoradaryo Qirg'iziston tog'laridan boshlanib, Andijon viloyati orqali oqib keladi. Javob — Qoradaryo.",
    },
    {
      q: "Norin va Qoradaryoning qo'shilishidan hosil bo'ladigan daryoning nomini yozing.",
      ans: ['Sirdaryo', 'Sir daryo', 'Sirdarya', 'Syrdarya', 'Sirdaryo daryosi'],
      exp: "Norin va Qoradaryo qo'shilib Sirdaryoni hosil qiladi. Sirdaryo Farg'ona vodiysi bo'ylab g'arbga, so'ng Qozog'iston hududi orqali shimoli-g'arbga oqib, Orol dengiziga quyiladi. Javob — Sirdaryo.",
      difficulty: 2,
    }),
  ...ab(OI, 2,
    "O'zbekistonning maydoni 448,9 ming km², Qoraqalpog'iston Respublikasining maydoni 166,6 ming km², Navoiy viloyatining maydoni 110,8 ming km².",
    {
      q: "Qoraqalpog'iston Respublikasi mamlakat maydonining necha foizini egallaydi? (butun foizgacha yaxlitlang)",
      ans: '37',
      exp: "Ulush = 166,6 : 448,9 × 100% ≈ 37,1%. Butun foizgacha yaxlitlansa, 37% chiqadi. Qoraqalpog'iston maydoni bo'yicha mamlakatdagi eng katta hudud.",
    },
    {
      q: "Qoraqalpog'iston Respublikasi va Navoiy viloyati birgalikda mamlakat maydonining necha foizini egallaydi? (butun foizgacha yaxlitlang)",
      ans: '62',
      exp: "Ikki hudud maydonlarining yig'indisi 166,6 + 110,8 = 277,4 ming km². Ulush: 277,4 : 448,9 × 100% ≈ 61,8%, yaxlitlansa 62%. Demak, ikkala hudud mamlakatning yarmidan ko'proq qismini egallaydi.",
      difficulty: 3,
    }),
  ...ab(JI, 2,
    "Bir mamlakatda bir yil davomida har 1000 kishiga 24 ta tug'ilish va 5 ta o'lim to'g'ri keldi. Mamlakat aholisi 2 mln kishi.",
    {
      q: "Aholining tabiiy o'sish koeffitsientini toping (‰ da, ya'ni har 1000 kishiga).",
      ans: '19',
      exp: "Tabiiy o'sish koeffitsienti tug'ilish va o'lim koeffitsientlarining farqiga teng: 24‰ − 5‰ = 19‰. Demak, har 1000 kishiga yiliga 19 kishi qo'shiladi.",
    },
    {
      q: "Bir yil davomida mamlakat aholisi tabiiy o'sish hisobiga necha kishiga ko'payadi?",
      ans: ['38000', '38 000'],
      exp: "Har 1000 kishiga 19 kishi qo'shiladi. 2 mln kishida 2 000 000 : 1000 = 2000 ta ming bor, shuning uchun o'sish 2000 × 19 = 38 000 kishi.",
    }),
  ...ab(MO, 2,
    "Afrikaning sharqiy qismidagi Viktoriya ko'li hududidan boshlanib, shimolga qarab bir necha davlat (Sudan, Misr va boshqalar) hududidan oqib o'tadigan daryo Afrikaning eng uzun daryosidir.",
    {
      q: "Daryoning nomini yozing.",
      ans: ['Nil', 'Nil daryosi'],
      exp: "Viktoriya ko'lidan boshlanib, Sudan va Misr orqali shimolga oqadigan daryo — Nil. Uning uzunligi 6,5 ming km dan ortiq va u Afrikaning eng uzun daryosi hisoblanadi.",
    },
    {
      q: "Bu daryo qaysi dengizga quyiladi? Dengiz nomini yozing.",
      ans: apos("O'rta dengiz", "O'rta yer dengizi", "O'rtayer dengizi"),
      exp: "Nil Misr hududida keng delta hosil qilib, O'rta dengizga quyiladi. Delta boshida Qohira shahri joylashgan. Javob — O'rta dengiz.",
    }),
  ...ab(KA, 2,
    "A nuqta 38° sh.k. va 66° sh.u. da, B nuqta 43° sh.k. va 66° sh.u. da joylashgan. Meridian bo'ylab 1° yoyning uzunligi taxminan 111 km ga teng.",
    {
      q: "A va B nuqtalar orasidagi masofani toping (km da).",
      ans: '555',
      exp: "Ikkala nuqta bir meridianda (66° sh.u.) yotadi, shuning uchun masofa kengliklar farqiga bog'liq: 43° − 38° = 5°. 5 × 111 = 555 km.",
    },
    {
      q: "Xaritada A va B nuqtalar orasidagi masofa 11,1 sm. Xaritaning sonli masshtabi 1 : n bo'lsa, n ni toping.",
      ans: ['5000000', '5 000 000'],
      exp: "555 km = 55 500 000 sm. Xaritadagi 1 sm joyda 55 500 000 : 11,1 = 5 000 000 sm (50 km) ga to'g'ri keladi. Demak, masshtab 1 : 5 000 000 va n = 5 000 000.",
      difficulty: 3,
    }),
  ...ab(OI, 2,
    "Jadvalda uchta viloyatning yaxlitlangan (shartli) ko'rsatkichlari berilgan.\n\n| Viloyat | Maydoni (ming km²) | Aholisi (mln kishi) |\n|---|---|---|\n| Namangan | 7,5 | 3,0 |\n| Xorazm | 6,0 | 1,8 |\n| Qashqadaryo | 28,0 | 3,5 |",
    {
      q: "Xorazm viloyatining aholi zichligini toping (kishi/km² da).",
      ans: '300',
      exp: "Aholi zichligi = aholi soni : maydon. 1 800 000 : 6000 km² = 300 kishi/km².",
    },
    {
      q: "Namangan viloyatining aholi zichligi Qashqadaryo viloyatinikidan necha marta katta?",
      ans: '3.2',
      exp: "Namangan: 3 000 000 : 7500 = 400 kishi/km². Qashqadaryo: 3 500 000 : 28 000 = 125 kishi/km². Nisbat: 400 : 125 = 3,2 marta.",
      difficulty: 3,
    }),
];

// ─────────────────────────────────────────── MOCK #2 ───────────────────────────────────────────

const mock2: SeedQuestion[] = [
  // 1–9: oson
  mc(UY, 1, "Gidrosfera suvining eng katta qismi qayerda to'plangan?",
    ['Dunyo okeanida', 'Muzliklarda', 'Yer osti suvlarida', "Daryo va ko'llarda"],
    "Gidrosfera — Yerning suv qobig'i. Uning suvlarining taxminan 96–97% i Dunyo okeanida to'plangan sho'r suvdir. Muzliklar, yer osti suvlari, daryo va ko'llar birgalikda qolgan juda kichik qismni tashkil qiladi. To'g'ri javob — Dunyo okeani."),
  mc(MO, 1, "Maydoni jihatidan eng katta materik qaysi?",
    ['Yevrosiyo', 'Afrika', 'Shimoliy Amerika', 'Antarktida'],
    "Yevrosiyo materigining maydoni orollari bilan birga 50 mln km² dan ortiq bo'lib, u Yer quruqligining qariyb uchdan bir qismini egallaydi. Ikkinchi o'rinda Afrika, keyin Shimoliy Amerika turadi. Javob — Yevrosiyo."),
  mc(OT, 1, "O'zbekiston hududi yer yuzasi tuzilishiga ko'ra qanday nisbatda bo'linadi?",
    ["Taxminan 4/5 qismi tekisliklar, 1/5 qismi tog'lar", "Taxminan yarmi tekisliklar, yarmi tog'lar", "Taxminan 1/5 qismi tekisliklar, 4/5 qismi tog'lar", "Taxminan 2/3 qismi tekisliklar, 1/3 qismi tog'lar"],
    "O'zbekiston hududining katta qismini Turon pasttekisligi tarkibidagi tekisliklar — Qizilqum, Ustyurt, Quyi Amudaryo tekisliklari egallaydi. Tog'lar va tog' oldi hududlar asosan sharq va janubi-sharqda joylashgan. Hududning qariyb 4/5 qismi tekisliklar, 1/5 qismi tog'lardir."),
  mc(OI, 1, "Toshkent viloyatidagi Olmaliq kon-metallurgiya kombinati asosan qaysi metallarni ishlab chiqaradi?",
    ["Mis va boshqa rangli metallar (rux, qo'rg'oshin)", "Po'lat va cho'yan", 'Alyuminiy', 'Faqat temir rudasi'],
    "Olmaliq kon-metallurgiya kombinati O'zbekistondagi mis va polimetall (rux, qo'rg'oshin) rudalarini qazib olib, qayta ishlovchi eng yirik korxona. U rangli metallurgiya korxonasidir. Po'lat ishlab chiqarish (qora metallurgiya) Bekobodda joylashgan. Javob — mis va boshqa rangli metallar."),
  mc(JI, 1, "Birlashgan Millatlar Tashkiloti (BMT) shtab-kvartirasi qaysi shaharda joylashgan?",
    ['Nyu-York', 'Jeneva', 'Vashington', 'Parij'],
    "BMT 1945-yilda tashkil etilgan, uning shtab-kvartirasi AQShning Nyu-York shahrida joylashgan. Jenevada BMTning Yevropadagi bo'limi ishlaydi, lekin u bosh qarorgoh emas. To'g'ri javob — Nyu-York."),
  mc(UY, 1, "Yozda okeandan quruqlikka, qishda esa quruqlikdan okeanga esadigan fasliy shamol qanday ataladi?",
    ['Musson', 'Passat', 'Briz', 'Fyon'],
    "Yozda quruqlik okeanga nisbatan ko'proq isiydi va ustida past bosim hosil bo'ladi, qishda esa aksincha. Shuning uchun shamol yo'nalishi fasl bo'yicha o'zgaradi — bunday shamollar musson deyiladi. Briz ham shunday almashinadi, lekin kun va tun davomida; passat yil bo'yi bir yo'nalishda esadi, fyon esa tog'dan tushadigan iliq quruq shamol."),
  mc(MO, 1, "Dunyo okeanining eng chuqur joyi qaysi botiqda joylashgan?",
    ["Mariana botig'i", "Puerto-Riko botig'i", "Yava (Zond) botig'i", "Kuril-Kamchatka botig'i"],
    "Dunyo okeanining eng chuqur joyi Tinch okeanining g'arbiy qismidagi Mariana botig'ida joylashgan, uning chuqurligi 11 km ga yaqin (taxminan 11 000 m). Puerto-Riko botig'i Atlantika okeanining, Yava botig'i esa Hind okeanining eng chuqur joyi. Javob — Mariana botig'i."),
  mc(OI, 1, "O'zbekiston tarkibida nechta viloyat bor?",
    ['12', '13', '14', '11'],
    "O'zbekiston ma'muriy-hududiy jihatdan Qoraqalpog'iston Respublikasi, 12 ta viloyat va Toshkent shahridan iborat. Qoraqalpog'iston va Toshkent shahri viloyat hisoblanmaydi, shuning uchun 13 yoki 14 deb sanash xato. To'g'ri javob — 12 ta."),
  mc(MO, 1, "Dunyodagi eng sersuv (suv sarfi eng katta) daryo qaysi?",
    ['Amazonka', 'Nil', 'Missisipi', 'Kongo'],
    "Amazonka Janubiy Amerikadagi ekvatorial iqlim mintaqasidan oqadi, u yerda yil bo'yi ko'p yog'in yog'adi va daryoga yuzlab irmoqlar quyiladi. Shuning uchun Amazonka suv sarfi bo'yicha dunyoda birinchi o'rinda turadi; ikkinchi o'rinda Kongo. Nil uzun bo'lsa-da, cho'llardan oqgani uchun suvi ancha kam. Javob — Amazonka."),

  // 10–23: o'rta
  mc(UY, 2, "Zilzila o'chog'i (gipotsentr) ustida, Yer yuzasida joylashgan nuqta qanday ataladi?",
    ['Episentr', 'Gipotsentr', 'Krater', 'Seysmograf'],
    "Zilzila Yer ichidagi o'choqda (gipotsentrda) sodir bo'ladi. Uning ustidagi Yer yuzasidagi nuqta episentr deyiladi; bu yerda silkinish eng kuchli bo'ladi. Krater — vulqon og'zi, seysmograf esa tebranishlarni yozib oluvchi asbob. Javob — episentr."),
  mc(OT, 2, "O'zbekiston singari, o'zi ham, barcha qo'shnilari ham dengizga chiqa olmaydigan (ikki karra quruqlik bilan o'ralgan) yana bir davlat qaysi?",
    ['Lixtenshteyn', 'Shveytsariya', 'Avstriya', "Mo'g'uliston"],
    "Dunyoda faqat ikkita davlat ikki karra quruqlik bilan o'ralgan: O'zbekiston va Lixtenshteyn. Lixtenshteyn faqat Shveytsariya va Avstriya bilan chegaradosh, ular ham dengizga chiqa olmaydi. Shveytsariya, Avstriya va Mo'g'uliston dengizga chiqa olmasa-da, ularning dengizga chiqadigan qo'shnilari bor (Italiya, Germaniya, Rossiya, Xitoy)."),
  mc(OI, 2, "Quyidagi shaharlardan qaysi birida neftni qayta ishlash zavodi joylashgan?",
    ["Farg'ona", 'Bekobod', 'Asaka', 'Olmaliq'],
    "Farg'ona shahrida O'zbekistondagi yirik neftni qayta ishlash zavodlaridan biri ishlaydi (bunday zavodlar Buxoro viloyatida va Oltiariqda ham bor). Bekobod qora metallurgiya, Asaka avtomobilsozlik, Olmaliq esa rangli metallurgiya markazi. To'g'ri javob — Farg'ona."),
  mc(JI, 2, "Quyidagi davlatlardan qaysi biri «Katta yettilik» (G7) a'zosi emas?",
    ['Xitoy', 'Kanada', 'Italiya', 'Yaponiya'],
    "«Katta yettilik» (G7) tarkibiga yuqori rivojlangan yetti davlat kiradi: AQSh, Kanada, Yaponiya, Germaniya, Buyuk Britaniya, Fransiya va Italiya. Xitoy iqtisodiyoti juda yirik bo'lsa ham, G7 a'zosi emas (u «Katta yigirmatalik» — G20 a'zosi). Javob — Xitoy."),
  mc(MO, 2, "Yevropani Afrikadan ajratib turuvchi va O'rta dengizni Atlantika okeani bilan tutashtiruvchi bo'g'oz qaysi?",
    ["Gibraltar bo'g'ozi", "Bosfor bo'g'ozi", "La-Mansh bo'g'ozi", "Bob-ul-Mandab bo'g'ozi"],
    "Gibraltar bo'g'ozi Pireney yarim oroli (Ispaniya) bilan Afrikaning shimoli-g'arbi (Marokash) orasida joylashgan va O'rta dengizni Atlantika okeani bilan tutashtiradi. Bosfor Qora dengizni Marmara dengizi bilan, La-Mansh Shimoliy dengizga olib boradi, Bob-ul-Mandab esa Qizil dengizni Hind okeani bilan tutashtiradi. Javob — Gibraltar."),
  mc(UY, 2, "Tog' etagida havo harorati +18 °C, cho'qqisida esa −6 °C. Har 1 km ko'tarilganda harorat 6 °C ga pasaysa, tog'ning nisbiy balandligi qancha?",
    ['4000 m', '2000 m', '2400 m', '3000 m'],
    "Haroratlar farqi 18 − (−6) = 24 °C. Har 1 km da 6 °C pasaygani uchun nisbiy balandlik 24 : 6 = 4 km = 4000 m. 2000 m javobi manfiy ishorani hisobga olmay, 18 − 6 = 12 deb hisoblashdan kelib chiqadi."),
  mc(OT, 2, "O'zbekistonning eng past nuqtasi (dengiz sathidan 12 m past) qayerda joylashgan?",
    ["Mingbuloq botig'i", "Qoraqiyo botig'i", 'Ustyurt platosi', "Mirzacho'l"],
    "O'zbekistonning eng past nuqtasi — Qizilqumdagi Mingbuloq botig'i, u dengiz sathidan 12 m pastda. Qoraqiyo botig'i Qozog'istonda (Mang'ishloq yarim orolida) joylashgan. Ustyurt platosi va Mirzacho'l dengiz sathidan ancha baland. Javob — Mingbuloq botig'i."),
  mc(OI, 2, "Maydoni jihatidan O'zbekistonning eng katta ma'muriy-hududiy birligi qaysi?",
    ["Qoraqalpog'iston Respublikasi", 'Navoiy viloyati', 'Buxoro viloyati', 'Qashqadaryo viloyati'],
    "Qoraqalpog'iston Respublikasining maydoni 166,6 ming km² bo'lib, mamlakat hududining qariyb 37% ini egallaydi. Ikkinchi o'rinda Navoiy viloyati (110 ming km² dan ortiq) turadi. To'g'ri javob — Qoraqalpog'iston Respublikasi."),
  mc(JI, 2, "O'rta dengiz bilan Qizil dengizni tutashtiruvchi kanal qaysi?",
    ['Suvaysh kanali', 'Panama kanali', 'Kil kanali', 'Korinf kanali'],
    "Suvaysh kanali Misr hududida joylashgan bo'lib, O'rta dengizni Qizil dengiz bilan tutashtiradi. U Yevropadan Osiyoga Afrikani aylanib o'tmasdan qisqa dengiz yo'lini ochadi. Panama kanali Atlantika va Tinch okeanlarini, Kil kanali Boltiq va Shimoliy dengizlarni tutashtiradi. Javob — Suvaysh kanali."),
  mc(MO, 2, "Antarktidani 1820-yilda kashf etgan rus dengizchilari kimlar?",
    ['F. Bellinsgauzen va M. Lazarev', 'R. Amundsen va R. Skott', "F. Magellan va X. Elkano", "X. Kolumb va A. Vespuchchi"],
    "Antarktida 1820-yilda F. Bellinsgauzen va M. Lazarev boshchiligidagi rus ekspeditsiyasi tomonidan kashf etilgan. R. Amundsen va R. Skott esa 1911–1912-yillarda Janubiy qutbga yetib borgan. Magellan ekspeditsiyasi birinchi dunyo bo'ylab sayohatni amalga oshirgan, Kolumb esa Amerikaga yetib borgan."),
  mc(UY, 2, "22-dekabr kuni Shimoliy qutb doirasidan (66,5° sh.k.) shimoldagi hududlarda qanday hodisa kuzatiladi?",
    ['Qutb tuni', 'Qutb kuni', 'Kun va tun tenglashadi', 'Quyosh tush paytida zenitda turadi'],
    "22-dekabrda Yerning Shimoliy qutbi Quyoshdan teskari tomonga og'gan bo'ladi, Quyosh Janubiy tropik ustida zenitda turadi. Shuning uchun Shimoliy qutb doirasidan shimolda Quyosh ufqdan ko'tarilmaydi — qutb tuni boshlanadi. Shu kuni Janubiy qutb doirasidan janubda esa qutb kuni bo'ladi."),
  mc(OT, 2, "O'zbekistonning tog' oldi tekisliklari va adirlarida keng tarqalgan, sug'oriladigan dehqonchilik uchun eng qulay tuproq turi qaysi?",
    ["Bo'z tuproqlar", "Qo'ng'ir-jigarrang tog' tuproqlari", "Qumli cho'l tuproqlari", 'Taqir tuproqlar'],
    "Bo'z tuproqlar tog' oldi tekisliklari va adirlarda tarqalgan; ular yumshoq, unumdor va sug'orilganda yuqori hosil beradi, shuning uchun paxta va boshqa ekinlar asosan shu tuproqlarda yetishtiriladi. Qo'ng'ir-jigarrang tuproqlar balandroq tog'larda, qumli va taqir tuproqlar esa tekislik cho'llarida uchraydi. Javob — bo'z tuproqlar."),
  mc(OT, 2, "Chotqol davlat biosfera qo'riqxonasi qaysi viloyat hududida joylashgan?",
    ['Toshkent viloyati', 'Jizzax viloyati', 'Qashqadaryo viloyati', 'Surxondaryo viloyati'],
    "Chotqol biosfera qo'riqxonasi Toshkent viloyatida, G'arbiy Tyan-Shan tog'larida joylashgan va O'zbekistondagi eng qadimgi qo'riqxonalardan biri. Jizzax viloyatida Zomin, Qashqadaryoda Hisor, Surxondaryoda Surxon qo'riqxonasi bor. Javob — Toshkent viloyati."),
  mc(JI, 2, "Janubiy Amerikadagi eng katta davlat — Braziliyaning davlat tili qaysi?",
    ['Portugal tili', 'Ispan tili', 'Ingliz tili', 'Fransuz tili'],
    "Janubiy Amerikadagi aksariyat davlatlarda ispan tili davlat tili hisoblanadi, chunki ular Ispaniyaning mustamlakalari bo'lgan. Braziliya esa Portugaliyaning mustamlakasi bo'lgan, shuning uchun uning davlat tili portugal tili. To'g'ri javob — portugal tili."),

  // 24–28: qiyin
  mc(UY, 3, "Agar Yerning o'qi Yer orbitasi tekisligiga perpendikulyar bo'lganida, quyidagi hodisalardan qaysi biri kuzatilmas edi?",
    ['Yil fasllarining almashinishi', 'Kecha va kunduzning almashinishi', "Ekvatordan qutblarga tomon haroratning pasayishi", "Sutka davomida havo haroratining o'zgarishi"],
    "Yil fasllari Yer o'qining orbita tekisligiga og'ma (taxminan 66,5° burchak ostida) joylashgani tufayli almashinadi: yil davomida Quyosh nurlarining tushish burchagi o'zgaradi. O'q perpendikulyar bo'lsa, Quyosh doim ekvator ustida turgan, fasllar almashinmas edi. Kecha-kunduz esa Yerning o'z o'qi atrofida aylanishi natijasi bo'lgani uchun saqlanib qolardi, issiqlik kenglik bo'yicha ham baribir notekis taqsimlanardi."),
  mc(MO, 3, "Quyidagi materiklardan qaysi biri butunlay janubiy va sharqiy yarimsharlarda joylashgan?",
    ['Avstraliya', 'Afrika', 'Janubiy Amerika', 'Antarktida'],
    "Avstraliya ekvatordan janubda va bosh meridiandan sharqda (taxminan 113°–154° sh.u. oralig'ida) joylashgan, shuning uchun u butunlay janubiy va sharqiy yarimsharlarda. Afrikani ekvator ham, bosh meridian ham kesib o'tadi. Janubiy Amerika g'arbiy yarimsharda, uning shimoliy qismi esa shimoliy yarimsharda. Antarktida barcha meridianlar kesishadigan Janubiy qutbni o'z ichiga oladi."),
  mc(OT, 3, "Quyidagi daryolardan qaysi biri hozirgi vaqtda Amudaryoga yetib bormaydi (suvi sug'orishga sarflanib, qumlarga singib ketadi)?",
    ['Zarafshon', 'Surxondaryo', 'Vaxsh', 'Kofirnihon'],
    "Zarafshon daryosi Tojikistondagi Zarafshon muzligidan boshlanib, Samarqand, Navoiy va Buxoro vohalarini sug'oradi. Uning suvi sug'orishga to'liq sarflanadi va daryo Amudaryoga yetib bormay, qumlarga singib ketadi. Surxondaryo va Kofirnihon Amudaryoga quyiladi, Vaxsh esa Panj bilan qo'shilib Amudaryoni hosil qiladi. Javob — Zarafshon."),
  mc(OI, 3, "Quyidagi juftliklardan qaysi birida kon va u joylashgan viloyat to'g'ri ko'rsatilgan?",
    ["Sho'rtan (tabiiy gaz) — Qashqadaryo viloyati", 'Gazli (tabiiy gaz) — Surxondaryo viloyati', 'Muruntov (oltin) — Jizzax viloyati', "Angren (ko'mir) — Samarqand viloyati"],
    "Sho'rtan gaz koni va uning negizida qurilgan Sho'rtan gaz-kimyo majmuasi Qashqadaryo viloyatida joylashgan. Qolgan juftliklar noto'g'ri: Gazli Buxoro viloyatida, Muruntov Navoiy viloyatida, Angren esa Toshkent viloyatida joylashgan. Javob — Sho'rtan va Qashqadaryo."),
  mc(JI, 3, "Quyidagi yirik sanoat rayonlaridan qaysi biri Germaniya hududida joylashgan?",
    ['Rur havzasi', 'Donbass', 'Kuzbass', 'Silikon vodiysi'],
    "Rur havzasi Germaniyaning g'arbida joylashgan bo'lib, tarixan toshko'mir qazib olish va qora metallurgiyaning eng yirik markazi bo'lgan. Donbass Ukrainada, Kuzbass Rossiyaning Sibir qismida joylashgan ko'mir havzalari. Silikon vodiysi esa AQShning Kaliforniya shtatidagi yuqori texnologiyalar markazi. Javob — Rur havzasi."),

  // 29–32: xarita (Kartografiya)
  mc(KA, 1, "1 : 100 000 sonli masshtab qaysi nomli masshtabga mos keladi?",
    ['1 sm da 1 km', '1 sm da 10 km', '1 sm da 100 m', '1 sm da 100 km'],
    "1 : 100 000 masshtab xaritadagi 1 sm joyda 100 000 sm ga teng ekanini bildiradi. 100 000 sm = 1000 m = 1 km. Demak, nomli masshtab: 1 sm da 1 km."),
  mc(KA, 2, "Bir meridianda joylashgan A nuqta 37° sh.k. da, B nuqta 45° sh.k. da. Ular orasidagi masofa taxminan qancha? (Meridian bo'ylab 1° ≈ 111 km.)",
    ['888 km', '777 km', '999 km', '444 km'],
    "Nuqtalar bir meridianda yotgani uchun masofa kengliklar farqiga bog'liq: 45° − 37° = 8°. 8 × 111 = 888 km. 777 va 999 km farqni 7° yoki 9° deb olishdan, 444 km esa farqni ikkiga bo'lishdan kelib chiqadi."),
  mc(KA, 2, "Topografik xaritada gorizontallar bir-biriga juda yaqin joylashgan bo'lsa, bu joyning relyefi haqida nima deyish mumkin?",
    ["Yon bag'ir tik (qiyalik katta)", "Yon bag'ir yotiq (qiyalik kichik)", 'Joy tekis pasttekislik', "Joy dengiz sathidan past botiq"],
    "Gorizontallar — balandligi bir xil bo'lgan nuqtalarni tutashtiruvchi chiziqlar; ular orasidagi balandlik farqi (kesim balandligi) bir xil bo'ladi. Gorizontallar zich joylashgan bo'lsa, qisqa gorizontal masofada balandlik tez o'zgaradi, ya'ni yon bag'ir tik. Gorizontallar siyrak bo'lsa, qiyalik yotiq bo'ladi."),
  mc(KA, 3, "Toshkent UTC+5, Nyu-York qishda UTC−5 vaqt mintaqasida. Yanvar oyida Toshkentda soat 20:00 bo'lganda Nyu-Yorkda soat necha bo'ladi?",
    ["O'sha kuni 10:00", "O'sha kuni 15:00", 'Keyingi kuni 06:00', "O'sha kuni 01:00"],
    "Vaqt mintaqalari farqi 5 − (−5) = 10 soat, Nyu-York Toshkentdan orqada. Shuning uchun 20:00 − 10 soat = o'sha kunning 10:00 i. 15:00 javobi faqat 5 soat ayirishdan, keyingi kun 06:00 esa 10 soatni qo'shishdan kelib chiqadi."),

  // 33–35: moslashtirish
  match(JI, 1, "Davlatlarni ularning poytaxtlari bilan moslang.",
    ['Avstraliya', 'Kanada', 'Turkiya', 'Pokiston'],
    ['Anqara', 'Kanberra', 'Sidney', 'Islomobod', 'Ottava'],
    { '1': 'B', '2': 'E', '3': 'A', '4': 'D' },
    "Avstraliyaning poytaxti — Kanberra (eng yirik shahri Sidney bo'lsa-da, u poytaxt emas). Kanadaning poytaxti — Ottava, Turkiyaniki — Anqara, Pokistonniki — Islomobod. Sidney ortiqcha variant."),
  match(OT, 2, "Suv omborlarini ular qurilgan daryolar bilan moslang.",
    ['Chorvoq suv ombori', "Tuyamo'yin suv ombori", 'Andijon suv ombori', 'Janubiy Surxon suv ombori'],
    ['Qoradaryo', 'Surxondaryo', 'Chirchiq', 'Amudaryo', 'Zarafshon'],
    { '1': 'C', '2': 'D', '3': 'A', '4': 'B' },
    "Chorvoq suv ombori Toshkent viloyatida Chirchiq daryosida, Tuyamo'yin suv ombori Amudaryoning quyi oqimida, Xorazm viloyati va Qoraqalpog'iston yaqinida qurilgan. Andijon suv ombori Qoradaryoda, Janubiy Surxon suv ombori esa Surxondaryo viloyatida Surxondaryo daryosida joylashgan. Zarafshon ortiqcha variant."),
  match(UY, 2, "Tabiiy zonalarni ularga xos belgilar bilan moslang.",
    ['Tundra', 'Tayga', 'Savanna', "Nam ekvatorial o'rmonlar"],
    [
      "Baland o'tlar orasida siyrak daraxtlar (baobab, akatsiya); quruq va yomg'irli fasllar almashinadi",
      "Ignabargli o'rmonlar (qarag'ay, archa, tilog'och)",
      "Yil bo'yi issiq va nam; ko'p yarusli doim yashil o'rmonlar",
      "O'simlik siyrak, yog'in juda kam, kunduz va tun harorati keskin farq qiladi",
      "Mox va lishayniklar, past bo'yli butalar, abadiy muzloq",
    ],
    { '1': 'E', '2': 'B', '3': 'A', '4': 'C' },
    "Tundrada yoz qisqa va salqin, yer ostida abadiy muzloq bor, shuning uchun mox, lishaynik va past bo'yli butalar o'sadi. Tayga — ignabargli o'rmonlar zonasi. Savannada baland o'tlar orasida baobab va akatsiya kabi siyrak daraxtlar bo'ladi, quruq va yomg'irli fasllar almashinadi. Nam ekvatorial o'rmonlarda yil bo'yi issiq va nam. Siyrak o'simlikli quruq zona — cho'l, u ortiqcha variant."),

  // 36–45: ochiq topshiriqlar
  ...ab(UY, 2,
    "Tog' etagida atmosfera bosimi 750 mm simob ustuniga teng. Balandlikka ko'tarilganda atmosfera bosimi har 10,5 m da taxminan 1 mm ga pasayadi.",
    {
      q: "Etakdan 210 m balandlikdagi atmosfera bosimini toping (mm simob ustunida).",
      ans: '730',
      exp: "210 m ko'tarilganda bosim 210 : 10,5 = 20 mm ga pasayadi. Demak, bu balandlikda bosim 750 − 20 = 730 mm simob ustuniga teng.",
    },
    {
      q: "Tog' cho'qqisida atmosfera bosimi 690 mm simob ustuniga teng. Tog'ning nisbiy balandligini toping (m da).",
      ans: '630',
      exp: "Etak va cho'qqidagi bosimlar farqi 750 − 690 = 60 mm. Har 1 mm ga 10,5 m to'g'ri keladi, shuning uchun nisbiy balandlik 60 × 10,5 = 630 m.",
      difficulty: 3,
    }),
  ...ab(KA, 1,
    "Topografik xaritaning sonli masshtabi 1 : 25 000.",
    {
      q: "Xaritadagi 1 sm joyda necha metrga to'g'ri keladi? (m da)",
      ans: '250',
      exp: "1 : 25 000 masshtabda xaritadagi 1 sm joyda 25 000 sm ga teng. 25 000 sm = 250 m. Nomli masshtab: 1 sm da 250 m.",
    },
    {
      q: "Xaritada uzunligi 6,4 sm bo'lgan so'qmoqni sayyoh 4 km/soat tezlik bilan necha daqiqada bosib o'tadi?",
      ans: '24',
      exp: "Joydagi uzunlik 6,4 × 250 = 1600 m = 1,6 km. Vaqt = 1,6 : 4 = 0,4 soat. 0,4 soat = 0,4 × 60 = 24 daqiqa.",
      difficulty: 3,
    }),
  ...ab(KA, 1,
    "Toshkent UTC+5, London esa qish oylarida UTC+0 vaqt mintaqasida (O'zbekistonda yozgi vaqtga o'tilmaydi).",
    {
      q: "Qishda Toshkentda soat 17:00 bo'lganda Londonda soat necha bo'ladi? Javobni soatlar sonini bildiruvchi butun son ko'rinishida yozing (masalan, 7).",
      ans: ['12', '12:00'],
      exp: "Qishda London Toshkentdan 5 − 0 = 5 soat orqada. Shuning uchun Toshkentda 17:00 bo'lganda Londonda 17 − 5 = 12:00 bo'ladi.",
    },
    {
      q: "Qishda samolyot Londondan mahalliy vaqt bilan 21:00 da uchib, 6 soatdan keyin Toshkentga qo'ndi. U Toshkent vaqti bilan soat nechada qo'ngan? Javobni soatlar sonini bildiruvchi butun son ko'rinishida yozing.",
      ans: ['8', '08', '8:00', '08:00'],
      exp: "Uchish paytida Toshkentda 21 + 5 = 26, ya'ni keyingi kunning soat 02:00 i bo'ladi. Unga 6 soat parvoz qo'shilsa, 02:00 + 6 = 08:00. Tekshirish: London vaqti bilan qo'nish 21 + 6 = 03:00, Toshkentda 03 + 5 = 08:00.",
      difficulty: 3,
    }),
  ...ab(UY, 2,
    "Jadvalda bir meteostansiyada kuzatilgan o'rtacha oylik havo haroratlari (°C) berilgan.\n\n| Yan | Fev | Mar | Apr | May | Iyun | Iyul | Avg | Sen | Okt | Noy | Dek |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n| −2 | 1 | 7 | 14 | 20 | 25 | 28 | 26 | 20 | 13 | 6 | −2 |",
    {
      q: "Havo haroratining yillik amplitudasini toping (°C da).",
      ans: '30',
      exp: "Yillik amplituda — eng issiq va eng sovuq oylarning o'rtacha haroratlari farqi. Eng issiq oy — iyul (+28 °C), eng sovuq oylar — yanvar va dekabr (−2 °C). Amplituda: 28 − (−2) = 30 °C.",
    },
    {
      q: "O'rtacha yillik havo haroratini toping (°C da).",
      ans: '13',
      exp: "O'rtacha yillik harorat 12 oy haroratlarining yig'indisini 12 ga bo'lib topiladi. Yig'indi: −2 + 1 + 7 + 14 + 20 + 25 + 28 + 26 + 20 + 13 + 6 − 2 = 156. 156 : 12 = 13 °C.",
    }),
  ...ab(OT, 2,
    "Amudaryo Tojikiston va Afg'oniston chegarasida ikki daryoning qo'shilishidan hosil bo'ladi; ulardan biri — Panj daryosi.",
    {
      q: "Panj bilan qo'shilib Amudaryoni hosil qiladigan ikkinchi daryoning nomini yozing.",
      ans: ['Vaxsh', 'Vakhsh', 'Vahsh', 'Vaxsh daryosi'],
      exp: "Amudaryo Panj va Vaxsh daryolarining qo'shilishidan hosil bo'ladi. Vaxsh Tojikiston tog'laridan boshlanadi, uning ustida yirik GESlar qurilgan. Javob — Vaxsh.",
    },
    {
      q: "Amudaryo tarixan qaysi suv havzasiga quyilgan? Nomini yozing.",
      ans: apos('Orol', 'Orol dengizi', "Orol ko'li", 'Aral', 'Aral dengizi'),
      exp: "Amudaryo tarixan Orol dengiziga quyilgan va Qoraqalpog'iston hududida katta delta hosil qilgan. Daryo suvining sug'orishga ko'p olinishi tufayli hozir Orolga juda kam suv yetib boradi, bu esa Orol dengizining qurishiga sabab bo'ldi. Javob — Orol dengizi.",
      difficulty: 1,
    }),
  ...ab(OI, 2,
    "Jadvalda bir mamlakatda bir yilda ishlab chiqarilgan elektr energiyasi (shartli ma'lumotlar) berilgan.\n\n| Elektr stansiyalari | Ishlab chiqarish (mlrd kVt·soat) |\n|---|---|\n| Issiqlik elektr stansiyalari (IES) | 52 |\n| Gidroelektr stansiyalari (GES) | 6 |\n| Quyosh va shamol elektr stansiyalari | 2 |",
    {
      q: "Jami ishlab chiqarilgan elektr energiyasida GESlarning ulushini toping (% da).",
      ans: '10',
      exp: "Jami ishlab chiqarish: 52 + 6 + 2 = 60 mlrd kVt·soat. GESlar ulushi: 6 : 60 × 100% = 10%.",
    },
    {
      q: "Agar quyosh va shamol stansiyalarida ishlab chiqarish 3 marta oshsa, qolganlari esa o'zgarmasa, ularning jami ishlab chiqarishdagi ulushi necha foiz bo'ladi? (butun foizgacha yaxlitlang)",
      ans: '9',
      exp: "Quyosh va shamol stansiyalari 2 × 3 = 6 mlrd kVt·soat ishlab chiqaradi, jami ishlab chiqarish 52 + 6 + 6 = 64 mlrd kVt·soat bo'ladi. Ulush: 6 : 64 × 100% = 9,375% ≈ 9%. Diqqat: jami miqdor ham o'zgaradi, shuning uchun eski jami (60) ga bo'lish xato.",
      difficulty: 3,
    }),
  ...ab(JI, 2,
    "Mamlakatning maydoni 250 ming km², aholisi 30 mln kishi, shundan 18 mln kishi shaharlarda yashaydi.",
    {
      q: "Mamlakatning o'rtacha aholi zichligini toping (kishi/km² da).",
      ans: '120',
      exp: "Aholi zichligi — 1 km² maydonga to'g'ri keladigan o'rtacha aholi soni. U aholi sonini maydonga bo'lib topiladi: 30 000 000 : 250 000 km² = 120 kishi/km². Demak, har 1 km² ga o'rtacha 120 kishi to'g'ri keladi.",
    },
    {
      q: "Mamlakatning urbanizatsiya darajasini, ya'ni shahar aholisining umumiy aholidagi ulushini toping (% da).",
      ans: '60',
      exp: "Urbanizatsiya darajasi = shahar aholisi : umumiy aholi × 100% = 18 : 30 × 100% = 60%. Demak, mamlakat aholisining 60% i shaharlarda yashaydi.",
    }),
  ...ab(MO, 1,
    "Yevrosiyoning Sibir qismida joylashgan bu ko'l dunyodagi eng chuqur ko'l bo'lib (chuqurligi 1600 m dan ortiq), chuchuk suv zaxirasi jihatidan ham eng yirik ko'llardan biri.",
    {
      q: "Ko'lning nomini yozing.",
      ans: apos('Baykal', "Baykal ko'li", 'Baikal'),
      exp: "Sibirdagi dunyodagi eng chuqur ko'l — Baykal, uning eng chuqur joyi 1600 m dan ortiq. U tektonik yoriqda hosil bo'lgan va unda Yerdagi ko'l chuchuk suvlarining katta qismi to'plangan. Javob — Baykal.",
    },
    {
      q: "Bu ko'ldan oqib chiqadigan yagona daryoning nomini yozing.",
      ans: ['Angara', 'Angara daryosi'],
      exp: "Baykalga ko'plab daryolar (eng yirigi — Selenga) quyiladi, lekin undan faqat bitta daryo — Angara oqib chiqadi. Angara keyinchalik Yeniseyga quyiladi. Javob — Angara.",
      difficulty: 3,
    }),
  ...ab(KA, 2,
    "A nuqta 41° sh.k. va 64° sh.u. da, B nuqta 41° sh.k. va 72° sh.u. da joylashgan. Meridian bo'ylab 1° yoyning uzunligi taxminan 111 km ga teng.",
    {
      q: "A nuqtadan ekvatorgacha meridian bo'ylab masofani toping (km da).",
      ans: ['4551', '4 551'],
      exp: "A nuqta ekvatordan 41° shimolda joylashgan. Meridian bo'ylab masofa 41 × 111 = 4551 km.",
    },
    {
      q: "A nuqtada mahalliy vaqt 12:00 bo'lganda, B nuqtada mahalliy vaqt 12:00 dan necha daqiqa o'tgan bo'ladi?",
      ans: '32',
      exp: "Uzunliklar farqi 72° − 64° = 8°. Yer 1° ga 4 daqiqada buriladi, shuning uchun vaqt farqi 8 × 4 = 32 daqiqa. B nuqta sharqroqda joylashgani uchun u yerda vaqt oldinda: 12:32, ya'ni 32 daqiqa o'tgan bo'ladi.",
      difficulty: 3,
    }),
  ...ab(KA, 2,
    "Topografik xaritada tepalik cho'qqisining balandlik belgisi 186 m, tepalik etagidan o'tgan gorizontal esa 140 m ni ko'rsatadi. Gorizontallar orasidagi kesim balandligi 5 m.",
    {
      q: "Tepalikning nisbiy balandligini toping (m da).",
      ans: '46',
      exp: "Nisbiy balandlik — cho'qqining uning etagidan qancha baland ekanligi. Etak 140 m li gorizontalda, cho'qqi esa 186 m balandlikda yotadi. Shuning uchun nisbiy balandlik 186 − 140 = 46 m.",
    },
    {
      q: "Etakdagi gorizontal bilan birga hisoblaganda, tepalikda nechta gorizontal chizilgan?",
      ans: '10',
      exp: "Gorizontallar 140, 145, 150, …, 185 m balandliklardan o'tadi (190 m cho'qqidan baland, shuning uchun u chizilmaydi). Ularning soni (185 − 140) : 5 + 1 = 10 ta.",
      difficulty: 3,
    }),
];

const tests: SeedTest[] = [
  {
    exam: 'milliy',
    subject: 'geografiya',
    kind: 'mock',
    title: 'Geografiya: mock #1',
    minutes: 150,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock1, 6101) }],
  },
  {
    exam: 'milliy',
    subject: 'geografiya',
    kind: 'mock',
    title: 'Geografiya: mock #2',
    minutes: 150,
    format: 'standard',
    sections: [{ title: 'Test', questions: balance(mock2, 6102) }],
  },
];

export default tests;
