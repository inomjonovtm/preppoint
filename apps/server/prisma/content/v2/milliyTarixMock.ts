/**
 * Milliy sertifikat — Tarix: 3 ta to'liq mock (45 topshiriq, 90 daqiqa).
 * Tuzilishi (docs/EXAM_FORMATS.md §3.2): 1–32 yopiq (4 variant), 33–35 moslashtirish, 36–45 ochiq a/b.
 * Mavzu xaritasi: siyosiy tarix 1–20 va 36–44, ijtimoiy-iqtisodiy 21–26 va 45, madaniyat 27–32.
 * Har mockda O'zbekiston tarixi va jahon tarixining barcha 9 mavzusi bor. Savollar PrepPoint uchun original yozilgan.
 * Bahsli sanalar (Ashtarxoniylar va Mang'itlar hokimiyatining boshlanish yili, Shayboniyxonning Samarqandni olgan
 * sanasi, Qo'qon va Xiva xonliklarining tashkil topgan yili) ataylab so'ralmagan.
 */
import type { SeedQuestion, SeedTest } from '../types';

type D = 1 | 2 | 3;
const POS = [0, 1, 2, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0];
let qi = 0;
function s(topic: string, difficulty: D, prompt: string, right: string, wrong: [string, string, string], explanation: string): SeedQuestion {
  const p = POS[qi++ % POS.length];
  const options = [...wrong];
  options.splice(p, 0, right);
  return { type: 'single', topic, difficulty, prompt, options, correct: 'abcd'[p], explanation };
}
const APOS = ["'", 'ʻ', '‘', '’', 'ʼ', '`', ''];
const variants = (ans: string | string[]) => [...new Set((Array.isArray(ans) ? ans : [ans]).flatMap((x) => (x.includes("'") ? APOS.map((c) => x.split("'").join(c)) : [x])))];
function sh(topic: string, difficulty: D, prompt: string, correct: string | string[], explanation: string, sub?: 'a' | 'b'): SeedQuestion {
  return { type: 'short', topic, difficulty, prompt, correct: variants(correct), explanation, ...(sub ? { sub } : {}) };
}
// a/b topshiriq: umumiy matn ikkala qismga qo'shiladi — har qism alohida o'qilganda ham tushunarli
function ab(topic: string, difficulty: D, stem: string, a: [string, string | string[], string], b: [string, string | string[], string]): SeedQuestion[] {
  return [sh(topic, difficulty, `${stem}\n\na) ${a[0]}`, a[1], a[2], 'a'), sh(topic, difficulty, `${stem}\n\nb) ${b[0]}`, b[1], b[2], 'b')];
}
function match(topic: string, difficulty: D, prompt: string, left: string[], right: string[], correct: Record<string, string>, explanation: string): SeedQuestion {
  return { type: 'matching', topic, difficulty, prompt, options: { left, right }, correct, explanation };
}

function mock(n: number, closed: SeedQuestion[], matching: SeedQuestion[], open: SeedQuestion[]): SeedTest {
  return {
    exam: 'milliy',
    subject: 'tarix',
    kind: 'mock',
    title: `Tarix: to'liq mock #${n}`,
    minutes: 90,
    format: 'standard',
    sections: [
      { title: '1–32: yopiq topshiriqlar', questions: closed },
      { title: '33–35: moslashtirish', questions: matching },
      { title: '36–45: ochiq topshiriqlar', questions: open },
    ],
  };
}

const T1 = 'Qadimgi davr';
const T2 = "O'rta asrlar: Somoniylar, Qoraxoniylar, G'aznaviylar";
const T3 = 'Amir Temur va Temuriylar davri';
const T4 = 'Xonliklar davri';
const T5 = 'Rossiya imperiyasi va mustamlaka davri';
const T6 = 'Sovet davri';
const T7 = "Mustaqil O'zbekiston";
const T8 = "Jahon tarixi: qadimgi va o'rta asrlar";
const T9 = 'Jahon tarixi: yangi va eng yangi davr';

const YIL = '(Yilni raqam bilan yozing.)';

/* ═════════════════════════ Mock #1 ═════════════════════════ */

const m1Closed: SeedQuestion[] = [
  // 1–20: siyosiy tarix
  s(T1, 2, "Qadimgi Baqtriya davlatining markazi bo'lgan shahar qaysi?", "Baqtra (Balx)", ["Marokand", "Kat", "Kesh"],
    "Baqtriyaning poytaxti Baqtra bo'lgan; u hozirgi Afg'onistondagi Balx shahri o'rnida joylashgan. Marokand Sug'diyonaning, Kat Xorazmning markazi edi."),
  s(T1, 3, "Mil. avv. 522-yilda Marg'iyonada Ahamoniylarga qarshi ko'tarilgan qo'zg'olon rahbari kim?", "Frada", ["Shiroq", "Spitamen", "Kanishka"],
    "Doro I ning Bexistun yozuvida Marg'iyonada Frada boshchiligidagi qo'zg'olon bostirilgani aytiladi. Spitamen esa Aleksandr Makedonskiyga qarshi kurashgan."),
  s(T2, 1, "Arab xalifaligi qo'shinlari O'rta Osiyoni asosan qachon bosib olgan?", "VIII asr boshida", ["X asr oxirida", "XIII asr boshida", "VI asr o'rtasida"],
    "Arablar Movarounnahrni asosan VIII asrning dastlabki o'n yilliklarida, Qutayba ibn Muslim boshchiligida bosib olgan."),
  s(T2, 2, "Somoniylar davlatida markaziy boshqaruv idoralari qanday atalgan?", "devonlar", ["kollegiyalar", "prikazlar", "senatlar"],
    "Somoniylar davrida Buxoroda o'nta markaziy devon faoliyat yuritgan. Ular moliya, harbiy ishlar, pochta va boshqa sohalarni boshqargan."),
  s(T2, 2, "Saljuqiylar davlatiga asos solgan aka-ukalar kimlar?", "To'g'rulbek va Chag'ribek", ["Sabuktegin va Mahmud", "Nasr va Ismoil", "Jaloliddin va Temur Malik"],
    "To'g'rulbek va Chag'ribek Saljuqiylar davlatiga asos solgan. 1040-yilda ular G'aznaviylarni yengib, Xurosonni egallagan."),
  s(T3, 2, "Amir Temur yoshligida ittifoqchi bo'lib, keyin raqibiga aylangan Balx hokimi kim?", "Amir Husayn", ["To'xtamish", "Boyazid", "Ilyosxo'ja"],
    "Amir Temur va Amir Husayn mo'g'ullarga qarshi birga kurashgan, so'ngra hokimiyat uchun raqib bo'lgan. 1370-yilda Balx egallangach, Temur hokimiyatni qo'lga olgan."),
  s(T3, 2, "Amir Temurning «besh yillik» yurishi asosan qaysi hududlarga qaratilgan?", "Eron, Iroq va Kavkazga", ["Hindistonga", "Xitoyga", "Misr va Kichik Osiyoga"],
    "Besh yillik yurish (1392–1396) Eron, Iroq va Kavkaz hududlarini qamragan. Hindiston va Kichik Osiyo yurishlari yetti yillik yurish davriga to'g'ri keladi."),
  s(T3, 2, "Zahiriddin Muhammad Bobur Movarounnahrni tark etishiga asosiy sabab nima bo'lgan?", "Shayboniyxon bilan kurashdagi mag'lubiyatlar", ["Hindiston sultonining taklifi", "Usmonlilar bosqini", "Rossiya qo'shinlarining hujumi"],
    "Bobur Movarounnahr uchun Muhammad Shayboniyxon bilan kurashda yengilgan. Shundan so'ng u janubga ketib, Kobulni egallagan."),
  s(T4, 1, "Xiva xonligi qaysi vohada joylashgan?", "Xorazm vohasida", ["Farg'ona vodiysida", "Zarafshon vodiysida", "Toshkent vohasida"],
    "Xiva xonligi Amudaryoning quyi oqimidagi Xorazm vohasida joylashgan. Shu sababli u manbalarda Xorazm xonligi deb ham ataladi."),
  s(T4, 3, "Buxoro amiri Nasrulloxon buyrug'i bilan qatl etilgan ingliz zobitlari kimlar?", "Charlz Stoddart va Artur Konolli", ["Robert Klayv va Uorren Gastings", "Devid Livingston va Genri Stenli", "Jeyms Kuk va Uilyam Blay"],
    "Ingliz zobitlari Stoddart va Konolli 1842-yilda Buxoroda qatl etilgan. Bu voqea Angliya va Rossiya o'rtasidagi «Katta o'yin» davriga to'g'ri keladi."),
  s(T4, 3, "XIX asrda Buxoro amirligi va Qo'qon xonligi o'rtasida ko'p marta talash bo'lgan hududlar qaysilar?", "O'ratepa va Xo'jand", ["Xiva va Urganch", "Termiz va Sherobod", "Nukus va Qo'ng'irot"],
    "O'ratepa va Xo'jand Buxoro va Qo'qon chegarasida joylashgani uchun bir necha bor qo'ldan-qo'lga o'tgan. 1866-yilda bu shaharlarni ruslar egallagan."),
  s(T5, 2, "XIX asrning o'rtalarida O'rta Osiyo xonliklari orasida Rossiya qo'shinlari bilan birinchi bo'lib to'qnashib, hududining katta qismini yo'qotgan davlat qaysi?", "Qo'qon xonligi", ["Xiva xonligi", "Buxoro amirligi", "Afg'oniston"],
    "Rossiya 1853-yilda Qo'qonga qarashli Oqmachitni, 1864-yilda Avliyoota va Chimkentni, 1865-yilda Toshkentni egallagan. Buxoro va Xiva bilan urushlar keyinroq bo'lgan."),
  s(T5, 2, "1916-yilgi qo'zg'olon paytida Turkiston general-gubernatori etib tayinlangan general kim?", "Aleksey Kuropatkin", ["Konstantin Kaufman", "Mixail Chernyayev", "Mixail Skobelev"],
    "1916-yil yozida general Kuropatkin Turkiston general-gubernatori etib tayinlangan va qo'zg'olonni bostirishga rahbarlik qilgan."),
  s(T6, 2, "1917-yil noyabrda Toshkentda hokimiyatni kimlar egallagan?", "bolsheviklar va so'l eserlar boshchiligidagi Toshkent soveti", ["Turkiston muxtoriyati hukumati", "Buxoro amiri qo'shinlari", "Muvaqqat hukumatning Turkiston qo'mitasi"],
    "1917-yil noyabr boshida Toshkentda qurolli to'qnashuvlardan so'ng hokimiyat Toshkent soveti qo'liga o'tgan. Mahalliy musulmon aholi hokimiyatdan chetlashtirilgan."),
  s(T6, 1, "1920-yilda tuzilgan Xorazm Xalq Sovet Respublikasining poytaxti qaysi shahar edi?", "Xiva", ["Urganch", "Nukus", "Buxoro"],
    "1920-yilda Xiva xonligi tugatilib, Xorazm Xalq Sovet Respublikasi tuzilgan. Uning poytaxti Xiva bo'lgan."),
  s(T7, 2, "O'zbekiston Davlat bayrog'idagi ko'k rang nimani anglatadi?", "mangu osmon va obihayot ramzini", ["tinchlik va poklik ramzini", "tabiat yangilanishi va hosildorlik ramzini", "hayotiy kuch ramzini"],
    "Qonunga ko'ra ko'k rang mangu osmon va obihayot, oq rang tinchlik va poklik, yashil rang tabiatning yangilanishi ramzidir. Qizil chiziqlar hayotiy kuchni bildiradi."),
  s(T7, 3, "O'zbekistonda Inson huquqlari bo'yicha vakil (ombudsman) qaysi organ huzurida faoliyat yuritadi?", "Oliy Majlis", ["Vazirlar Mahkamasi", "Oliy sud", "Bosh prokuratura"],
    "Inson huquqlari bo'yicha vakil — Oliy Majlisning ombudsmani. U fuqarolarning huquq va erkinliklariga rioya etilishini kuzatadi."),
  s(T8, 1, "Qadimgi Misrda hukmdor qanday atalgan?", "fir'avn", ["shoh", "konsul", "xoqon"],
    "Qadimgi Misr hukmdori fir'avn deb atalgan. U xudoning yerdagi vakili deb hisoblangan."),
  s(T8, 2, "Konstantinopolni egallagan Usmonli sulton kim?", "Mehmed II (Fotih)", ["Boyazid I", "Sulaymon Qonuniy", "Usmon I"],
    "1453-yilda Mehmed II Konstantinopolni egallab, Vizantiya imperiyasiga barham bergan. Shahar Usmonli davlatining poytaxtiga aylangan."),
  s(T9, 2, "Birinchi jahon urushida Antanta tarkibiga kirgan asosiy davlatlar qaysilar?", "Buyuk Britaniya, Fransiya, Rossiya", ["Germaniya, Avstriya-Vengriya, Italiya", "Germaniya, Turkiya, Bolgariya", "Yaponiya, Xitoy, Ispaniya"],
    "Antanta Buyuk Britaniya, Fransiya va Rossiya ittifoqi edi. Germaniya, Avstriya-Vengriya va Italiya urushgacha Uchlar ittifoqini tashkil qilgan."),
  // 21–26: ijtimoiy-iqtisodiy tarix
  s(T1, 1, "Qadimgi Xorazmda dehqonchilikning asosiy turi qanday bo'lgan?", "sug'orma dehqonchilik", ["lalmikor dehqonchilik", "terimchilik", "ko'chmanchi chorvachilik"],
    "Xorazm hududi kam yog'inli bo'lgani uchun dehqonchilik Amudaryodan chiqarilgan kanallar orqali sug'orishga tayangan."),
  s(T2, 2, "Somoniylar davrida zarb qilingan, xalqaro savdoda keng tarqalgan kumush tanga qanday atalgan?", "dirham", ["tilla", "rubl", "fals"],
    "Somoniylar dirhamlari Sharqiy Yevropa va Skandinaviyagacha tarqalgan. Fals mis tanga, tilla esa keyingi davrlarning oltin tangasi bo'lgan."),
  s(T3, 3, "Amir Temur davrida Samarqand atrofida qurilgan qishloqlarga qaysi shaharlarning nomi berilgan?", "Bag'dod, Damashq, Sheroz, Sultoniya", ["Pekin, Seul, Kioto, Nankin", "Moskva, Kiyev, Novgorod, Tver", "Rim, Venetsiya, Genuya, Parij"],
    "Temur Samarqandni dunyoning eng ulug' shahri sifatida ko'rsatish uchun atrofidagi qishloqlarga Bag'dod, Damashq, Misr, Sheroz, Sultoniya kabi nomlarni bergan."),
  s(T4, 1, "Xonliklar davrida karvon yo'llarida savdogarlar tunashi uchun qurilgan bino qanday atalgan?", "karvonsaroy", ["xonaqoh", "qorixona", "minora"],
    "Karvonsaroylar savdo yo'llari bo'ylab va shaharlarda qurilgan. Ularda savdogarlar tunagan, yuklari va tuyalari saqlangan."),
  s(T5, 2, "XIX asr oxirida Turkistonda ekila boshlagan, hosildor paxta navlari asosan qayerdan keltirilgan?", "AQShdan (amerika navlari)", ["Misrdan", "Hindistondan", "Braziliyadan"],
    "Chor ma'muriyati Turkistonda amerika paxta navlarini keng joriy qilgan. Bu o'lkani Rossiya to'qimachilik sanoatining xomashyo bazasiga aylantirish siyosatining bir qismi edi."),
  s(T6, 3, "1921-yilda joriy etilgan Yangi iqtisodiy siyosat (NEP) nimani ko'zda tutgan?", "oziq-ovqat razvyorstkasi o'rniga oziq-ovqat solig'i va xususiy savdoga ruxsat berishni", ["barcha yerlarni kolxozlarga birlashtirishni", "chet el kapitalini butunlay taqiqlashni", "pul muomalasini bekor qilishni"],
    "NEP davrida ortiqcha mahsulotni majburan olish (razvyorstka) qat'iy soliq bilan almashtirilgan. Xususiy savdo va kichik korxonalarga ruxsat berilgan."),
  // 27–32: madaniyat
  s(T2, 2, "Yoshligida Buxorodagi Somoniylar saroy kutubxonasidan foydalangan buyuk olim kim?", "Abu Ali ibn Sino", ["Muhammad al-Xorazmiy", "Mahmud Koshg'ariy", "Ahmad Yassaviy"],
    "Ibn Sino Somoniy amir Nuh ibn Mansurni davolagani uchun saroy kutubxonasidan foydalanish huquqini olgan. U bu yerda ko'plab noyob kitoblarni o'qigan."),
  s(T3, 1, "Alisher Navoiy qaysi shaharda tug'ilgan?", "Hirot", ["Samarqand", "Buxoro", "Marv"],
    "Alisher Navoiy 1441-yilda Hirotda tug'ilgan. Umrining katta qismini shu shaharda o'tkazgan."),
  s(T4, 2, "Shoira Jahon otin Uvaysiy qaysi davlatda yashab ijod qilgan?", "Qo'qon xonligida", ["Xiva xonligida", "Buxoro amirligida", "Boburiylar davlatida"],
    "Uvaysiy XVIII asr oxiri — XIX asr birinchi yarmida Qo'qon xonligida yashagan. U Nodira bilan bir davrda ijod qilgan."),
  s(T5, 3, "Jadid adabiyotining namunasi bo'lgan «Zaharli hayot» dramasining muallifi kim?", "Hamza Hakimzoda Niyoziy", ["Mahmudxo'ja Behbudiy", "Abdurauf Fitrat", "Abdulla Avloniy"],
    "«Zaharli hayot yoxud ishq qurbonlari» Hamza Hakimzoda Niyoziyning ilk dramasidir. Behbudiy esa «Padarkush» dramasining muallifi."),
  s(T8, 1, "«Mona Liza» («Jokonda») kartinasining muallifi kim?", "Leonardo da Vinchi", ["Mikelanjelo", "Rafael", "Rembrandt"],
    "«Mona Liza» Uyg'onish davrining buyuk rassomi Leonardo da Vinchi asari. U hozir Parijdagi Luvr muzeyida saqlanadi."),
  s(T9, 1, "Nisbiylik nazariyasining muallifi kim?", "Albert Eynshteyn", ["Isaak Nyuton", "Charlz Darvin", "Mariya Kyuri"],
    "Albert Eynshteyn XX asr boshida nisbiylik nazariyasini yaratgan. U 1921-yilda fizika bo'yicha Nobel mukofotini olgan."),
];

const m1Match: SeedQuestion[] = [
  match(T3, 2, "Temuriylar davri mualliflari va ularning asarlarini moslashtiring.",
    ["Mirzo Ulug'bek", "Sharafiddin Ali Yazdiy", "Zahiriddin Muhammad Bobur", "Alisher Navoiy"],
    ["«Muhokamat ul-lug'atayn»", "«Ziji jadidi Ko'ragoniy»", "«Zafarnoma»", "«Boburnoma»", "«Siyosatnoma»"],
    { '1': 'B', '2': 'C', '3': 'D', '4': 'A' },
    "Ulug'bek — astronomik jadval «Ziji jadidi Ko'ragoniy», Yazdiy — «Zafarnoma», Bobur — «Boburnoma», Navoiy — «Muhokamat ul-lug'atayn». «Siyosatnoma» Saljuqiylar vaziri Nizomulmulkka tegishli."),
  match(T9, 1, "Voqealar va ular sodir bo'lgan yillarni moslashtiring.",
    ["Fransuz inqilobining boshlanishi", "Ikkinchi jahon urushining boshlanishi", "Birlashgan Millatlar Tashkilotining tuzilishi"],
    ["1914", "1789", "1945", "1939", "1917"],
    { '1': 'B', '2': 'D', '3': 'C' },
    "Fransuz inqilobi 1789-yilda, Ikkinchi jahon urushi 1939-yilda boshlangan, BMT 1945-yilda tuzilgan. 1914 — Birinchi jahon urushi, 1917 — Rossiyadagi inqiloblar yili."),
  match(T4, 2, "Davlatlar va ularda XIX asrda hukmronlik qilgan sulolalarni moslashtiring.",
    ["Qo'qon xonligi", "Xiva xonligi", "Buxoro amirligi"],
    ["Mang'itlar", "Minglar", "Qo'ng'irotlar", "Temuriylar"],
    { '1': 'B', '2': 'C', '3': 'A' },
    "XIX asrda Qo'qonda Minglar, Xivada Qo'ng'irotlar, Buxoroda Mang'itlar sulolasi hukm surgan. Temuriylar hokimiyati XVI asr boshida tugagan."),
];

const m1Open: SeedQuestion[] = [
  ...ab(T1, 2, "Mil. avv. 329–327-yillarda Makedoniya podshosi O'rta Osiyoga bostirib kirgan va mahalliy aholining qattiq qarshiligiga uchragan.",
    ["Shu podshoning ismini yozing.", ["Aleksandr", "Aleksandr Makedonskiy", "Iskandar", "Iskandar Zulqarnayn", "Makedoniyalik Aleksandr"], "Bu Aleksandr Makedonskiy (Sharq manbalarida Iskandar Zulqarnayn) edi. U Ahamoniylar davlatini tor-mor etgach, O'rta Osiyoga yurish qilgan."],
    ["Uning qo'shini mil. avv. 329-yilda egallagan Sug'diyona poytaxtining yunoncha nomini yozing.", ["Marokand", "Marakanda"], "Sug'diyonaning poytaxti yunon manbalarida Marokand deb atalgan. Bu hozirgi Samarqand shahrining qadimgi nomi."]),
  ...ab(T2, 1, "999-yilda turkiy sulola Buxoroni egallab, Somoniylar davlatiga barham berdi.",
    ["Shu turkiy sulolaning nomini yozing.", ["Qoraxoniylar", "Qoraxoniy", "Qoraxoniylar davlati"], "999-yilda Qoraxoniylar Buxoroni egallagan. Shundan so'ng Movarounnahr Qoraxoniylar tasarrufiga o'tgan."],
    ["Somoniylar davlatining poytaxti bo'lgan shaharni yozing.", ["Buxoro"], "Somoniylar davlatining poytaxti Buxoro bo'lgan. Shahar bu davrda yirik ilm-fan markaziga aylangan."]),
  ...ab(T3, 2, "XV asrning ikkinchi yarmida Hirotda hukmronlik qilgan temuriy hukmdor saroyida buyuk shoir muhrdor va vazir lavozimlarida ishlagan.",
    ["Hukmdorning ismini yozing.", ["Husayn Boyqaro", "Husayn", "Sulton Husayn", "Sulton Husayn Boyqaro", "Husayn Bayqaro"], "Bu Husayn Boyqaro edi. U 1469–1506-yillarda Hirotda hukmronlik qilgan."],
    ["Shoirning taxallusini yozing.", ["Navoiy", "Alisher Navoiy"], "Alisher Navoiy Husayn Boyqaroning yaqin do'sti bo'lgan va uning saroyida muhrdor, so'ng vazir bo'lib ishlagan."]),
  ...ab(T4, 3, "XVII asrda Xiva xonligida hukmronlik qilgan xon turkiy xalqlar tarixiga oid ikki asar yozib qoldirgan.",
    ["Xonning ismini yozing.", ["Abulg'ozi", "Abulg'ozi Bahodirxon", "Abulg'ozixon", "Abulg'ozi Bahodir"], "Bu Abulg'ozi Bahodirxon edi. U ham hukmdor, ham tarixchi sifatida mashhur."],
    ["Uning o'zbeklar va boshqa turkiy qavmlar shajarasiga bag'ishlangan asari nomini yozing.", ["Shajarai turk", "«Shajarai turk»", "Shajarayi turk"], "«Shajarai turk» Abulg'ozining eng mashhur asari. Uning ikkinchi asari turkmanlarga bag'ishlangan «Shajarai tarokima»."]),
  ...ab(T5, 2, "1867-yilda Rossiya imperiyasi O'rta Osiyoda bosib olingan yerlarni boshqarish uchun Turkiston general-gubernatorligini tuzdi.",
    ["General-gubernatorlikning markazi bo'lgan shaharni yozing.", ["Toshkent"], "Turkiston general-gubernatorligining markazi Toshkent bo'lgan. Shahar ruslar tomonidan 1865-yilda egallangan."],
    ["1868-yilda general-gubernatorlik qo'shinlari egallagan, Amir Temur davlatining poytaxti bo'lgan shaharni yozing.", ["Samarqand"], "1868-yilda Samarqand egallanib, keyinroq general-gubernatorlik tarkibiga kiritilgan."]),
  ...ab(T6, 1, "1941–1945-yillardagi urushda o'zbekistonliklar front va front ortida katta jasorat ko'rsatdi.",
    ["Fashistlar Germaniyasining SSSRga hujumi boshlangan yilni yozing. " + YIL, "1941", "1941-yil 22 iyunda Germaniya SSSRga hujum qilgan."],
    ["Fashistlar Germaniyasi ustidan g'alaba qozonilgan yilni yozing. " + YIL, "1945", "1945-yil may oyida Germaniya taslim bo'lgan. 9-may O'zbekistonda Xotira va qadrlash kuni sifatida nishonlanadi."]),
  ...ab(T7, 1, "1992-yil 8 dekabrda mustaqil O'zbekistonning Asosiy qonuni qabul qilindi.",
    ["8-dekabr qanday bayram sifatida nishonlanadi? (… kuni)", ["Konstitutsiya kuni", "Konstitutsiya"], "8-dekabr — O'zbekiston Respublikasi Konstitutsiyasi kuni. 1992-yilda shu kuni Konstitutsiya qabul qilingan."],
    ["2023-yil 30 aprelda Asosiy qonunning yangi tahriri qanday usulda qabul qilindi? (Bitta so'z bilan yozing.)", ["referendum", "referendumda", "umumxalq referendumi", "referendum orqali"], "Yangi tahrirdagi Konstitutsiya 2023-yil 30 aprelda umumxalq referendumida qabul qilingan."]),
  ...ab(T8, 2, "1453-yilda Usmonli turklari ming yildan ortiq mavjud bo'lgan imperiyaning poytaxtini egalladi.",
    ["Shu poytaxtning o'sha davrdagi nomini yozing.", ["Konstantinopol", "Konstantinopl", "Konstantiniya"], "Usmonlilar Konstantinopolni egallagach, u Istanbul nomi bilan Usmonli davlatining poytaxtiga aylangan."],
    ["Qulagan imperiyaning nomini yozing.", ["Vizantiya", "Vizantiya imperiyasi", "Sharqiy Rim imperiyasi", "Sharqiy Rim"], "Konstantinopolning qulashi bilan Vizantiya (Sharqiy Rim) imperiyasiga barham berilgan."]),
  ...ab(T9, 3, "1945-yil iyul–avgust oylarida g'olib davlatlar rahbarlari mag'lub Germaniyaning taqdirini hal qilish uchun konferensiya o'tkazdi.",
    ["Konferensiya bo'lib o'tgan shaharni yozing.", ["Potsdam"], "Potsdam konferensiyasida SSSR, AQSh va Buyuk Britaniya rahbarlari Germaniyani demilitarizatsiya va denatsifikatsiya qilish to'g'risida kelishgan."],
    ["Shu yili tuzilgan, Nizomi San-Fransiskoda imzolangan xalqaro tashkilotning qisqartmasini yozing.", ["BMT", "Birlashgan Millatlar Tashkiloti", "UN", "OON"], "Birlashgan Millatlar Tashkiloti Nizomi 1945-yil iyunda San-Fransiskoda imzolangan va tashkilot 24 oktabrda rasman tuzilgan."]),
  // 45: ijtimoiy-iqtisodiy
  ...ab(T6, 2, "1960–1980-yillarda O'zbekistonda paxta maydonlari Amudaryo va Sirdaryo suvi hisobiga keskin kengaytirildi.",
    ["Buning natijasida qurib borayotgan suv havzasining nomini yozing.", ["Orol", "Orol dengizi"], "Daryolar suvining sug'orishga ko'plab olinishi Orol dengizining qurishiga olib kelgan. Bu XX asrning yirik ekologik fojialaridan biri."],
    ["Shu davrda, 1959–1983-yillarda O'zbekiston Kompartiyasi birinchi kotibi bo'lgan arbobning familiyasini yozing.", ["Rashidov", "Sharof Rashidov"], "Sharof Rashidov qariyb chorak asr respublikaga rahbarlik qilgan. Uning davrida paxta rejasi yildan-yilga oshirib borilgan."]),
];

/* ═════════════════════════ Mock #2 ═════════════════════════ */

const m2Closed: SeedQuestion[] = [
  s(T1, 2, "Qadimgi Marg'iyona viloyati hozirgi qaysi hududga to'g'ri keladi?", "Murg'ob vohasi (hozirgi Turkmaniston)", ["Farg'ona vodiysi", "Xorazm vohasi", "Toshkent vohasi"],
    "Marg'iyona Murg'ob daryosi vohasida joylashgan. Uning markazi qadimgi Marv shahri bo'lgan."),
  s(T1, 1, "Kushon podsholigida qaysi din keng tarqalgan va hukmdorlar homiyligida bo'lgan?", "buddaviylik", ["islom", "xristianlik", "iudaizm"],
    "Kushonlar davrida buddaviylik keng tarqalgan. Termiz atrofidagi Qoratepa, Fayoztepa kabi ibodatxonalar shu davrga oid."),
  s(T2, 2, "VI asr o'rtalarida Turk xoqonligiga asos solgan hukmdor kim?", "Bumin xoqon", ["Satuq Bug'raxon", "Kanishka", "Sabuktegin"],
    "Turk xoqonligiga Bumin xoqon asos solgan. Uning ukasi Istami g'arbiy yerlarda, jumladan O'rta Osiyoda hukmronlik qilgan."),
  s(T2, 3, "XI asr boshida G'aznaviylar va Qoraxoniylar o'rtasidagi chegara qaysi daryo bo'ylab belgilangan?", "Amudaryo", ["Sirdaryo", "Zarafshon", "Murg'ob"],
    "Somoniylar qulagach, Mahmud G'aznaviy va Qoraxoniylar Amudaryoni chegara deb kelishgan: Xuroson G'aznaviylarga, Movarounnahr Qoraxoniylarga qolgan."),
  s(T2, 1, "Xorazmshohlar davlati qaysi bosqin natijasida qulagan?", "mo'g'ullar bosqini", ["arablar bosqini", "ruslar bosqini", "Nodirshoh bosqini"],
    "1219–1221-yillardagi Chingizxon bosqini natijasida Xorazmshohlar davlati qulagan."),
  s(T3, 3, "Amir Temur 1401-yilda egallagan Suriya shahri qaysi?", "Damashq", ["Qohira", "Anqara", "Isfahon"],
    "Yetti yillik yurish davomida Temur 1401-yilda Damashqni egallagan. Qohira esa uning qo'shinlari tomonidan olinmagan."),
  s(T3, 1, "Shohruh davrida qariyb 40 yil Movarounnahrni boshqargan temuriy kim?", "Mirzo Ulug'bek", ["Husayn Boyqaro", "Zahiriddin Muhammad Bobur", "Abdullaxon II"],
    "Shohruh Hirotda hukm surgan, Movarounnahrni esa uning o'g'li Mirzo Ulug'bek Samarqanddan turib boshqargan."),
  s(T3, 3, "1405-yilda Amir Temur vafotidan keyin Samarqand taxtini egallagan nabirasi kim?", "Xalil Sulton", ["Muhammad Sulton", "Pir Muhammad", "Abdullatif"],
    "Temur vorisi etib Pir Muhammadni tayinlagan bo'lsa-da, Samarqandni Mironshohning o'g'li Xalil Sulton egallagan. Muhammad Sulton esa 1403-yilda vafot etgan edi."),
  s(T4, 2, "Shayboniylar Buxoro xonligi qaysi Eron sulolasi bilan Xuroson uchun uzoq kurash olib borgan?", "Safaviylar", ["Sosoniylar", "Ahamoniylar", "Saljuqiylar"],
    "XVI asrda Shayboniylar va Safaviylar o'rtasida Xuroson, ayniqsa Hirot uchun ko'p yillik urushlar bo'lgan."),
  s(T4, 3, "XIX asr o'rtalarida Qo'qon xonligida qipchoqlar yetakchisi sifatida katta ta'sirga ega bo'lgan arbob kim?", "Musulmonqul", ["Madalixon", "Yoqubbek", "Po'latxon"],
    "Musulmonqul yosh Xudoyorxon davrida amalda davlatni boshqargan qipchoqlar yetakchisi bo'lgan. Keyinroq u Xudoyorxon tomonidan qatl etilgan."),
  s(T4, 1, "Xiva xonligi hududi hozirgi O'zbekistonning qaysi qismlariga to'g'ri keladi?", "Xorazm viloyati va Qoraqalpog'iston", ["Farg'ona va Andijon viloyatlari", "Samarqand va Buxoro viloyatlari", "Toshkent va Sirdaryo viloyatlari"],
    "Xiva xonligi Amudaryoning quyi oqimidagi yerlarni, ya'ni hozirgi Xorazm viloyati va Qoraqalpog'iston hududini o'z ichiga olgan."),
  s(T5, 3, "1876-yilda Qo'qon xonligi o'rnida tuzilgan Farg'ona viloyatining birinchi harbiy gubernatori kim?", "Mixail Skobelev", ["Konstantin Kaufman", "Mixail Chernyayev", "Aleksey Kuropatkin"],
    "Farg'ona viloyatining birinchi harbiy gubernatori general Skobelev bo'lgan. Hozirgi Farg'ona shahri bir vaqtlar uning nomi bilan Skobelev deb atalgan."),
  s(T5, 3, "1917-yil Fevral inqilobidan keyin Rossiya Muvaqqat hukumati Turkistonni boshqarish uchun tuzgan organ qaysi?", "Turkiston qo'mitasi", ["Turkiston muxtoriyati", "Turkiston Xalq Komissarlari Soveti", "Turkiston general-gubernatorligi"],
    "General-gubernatorlik o'rniga Muvaqqat hukumat 1917-yil aprelda Turkiston qo'mitasini tuzgan. Turkiston muxtoriyati esa noyabrda mahalliy jadidlar tomonidan e'lon qilingan."),
  s(T6, 1, "1918-yilda tuzilgan Turkiston ASSRning poytaxti qaysi shahar edi?", "Toshkent", ["Samarqand", "Qo'qon", "Olmaota"],
    "Turkiston ASSR 1918-yilda tuzilgan va 1924-yilgacha mavjud bo'lgan. Uning poytaxti Toshkent edi."),
  s(T6, 2, "1920–1930-yillarda kattalarga o'qish va yozishni o'rgatish uchun ochilgan maktablar qanday atalgan?", "savodsizlikni tugatish maktablari (likbez)", ["usuli jadid maktablari", "rus-tuzem maktablari", "qorixonalar"],
    "Sovet hokimiyati savodsizlikni tugatish (likbez) kampaniyasini o'tkazgan. Kattalar uchun minglab kurs va maktablar ochilgan."),
  s(T7, 2, "Mustaqil O'zbekistonda Prezidentning birinchi umumxalq saylovi qachon bo'lib o'tgan?", "1991-yil 29-dekabr", ["1990-yil 24-mart", "1992-yil 8-dekabr", "1995-yil 26-mart"],
    "1991-yil 29-dekabrda mustaqillik bo'yicha referendum bilan bir kunda Prezident saylovi o'tkazilgan. 1990-yil 24-martda esa Prezident Oliy Kengash tomonidan saylangan edi."),
  s(T7, 3, "1995-yil 26-martdagi referendum qanday masalaga bag'ishlangan?", "Prezident vakolat muddatini 2000-yilgacha uzaytirishga", ["ikki palatali parlament tuzishga", "yangi Konstitutsiya qabul qilishga", "mustaqillikni tasdiqlashga"],
    "1995-yilgi referendumda Prezident vakolatlarini 2000-yilgacha uzaytirish qo'llab-quvvatlangan. Ikki palatali parlament masalasi 2002-yilgi referendumda hal qilingan."),
  s(T8, 2, "Qadimgi Rim respublikasida har yili saylanadigan ikki oliy amaldor qanday atalgan?", "konsullar", ["fir'avnlar", "arxontlar", "satraplar"],
    "Rim respublikasida ijroiya hokimiyat bir yilga saylanadigan ikki konsul qo'lida bo'lgan. Arxontlar esa Afinadagi mansabdorlar edi."),
  s(T8, 2, "Abbosiylar sulolasi xalifalikdagi hokimiyatni qaysi sulola qo'lidan olgan?", "Umaviylar", ["Fotimiylar", "Saljuqiylar", "Usmonlilar"],
    "750-yilda Abbosiylar Umaviylarni ag'darib, hokimiyatni egallagan va poytaxtni Bag'dodga ko'chirgan."),
  s(T9, 1, "1917-yil oktabrda Petrogradda hokimiyatni egallagan bolsheviklar partiyasining rahbari kim?", "Vladimir Lenin", ["Aleksandr Kerenskiy", "Nikolay II", "Iosif Stalin"],
    "Bolsheviklar Lenin rahbarligida Muvaqqat hukumatni ag'darib, hokimiyatni qo'lga olgan. Kerenskiy Muvaqqat hukumat rahbari edi."),
  s(T1, 2, "Sug'd savdogarlari Buyuk ipak yo'lida qanday rol o'ynagan?", "Xitoy va G'arb o'rtasidagi savdoda asosiy vositachi bo'lgan", ["faqat dengiz savdosi bilan shug'ullangan", "savdoga butunlay qatnashmagan", "faqat ichki bozorda savdo qilgan"],
    "Sug'd savdogarlari Xitoydan Vizantiyagacha bo'lgan yo'llarda karvon savdosini olib borgan. Ularning koloniyalari Sharqiy Turkiston va Xitoyda ham bo'lgan."),
  s(T3, 3, "Mirzo Ulug'bek o'tkazgan pul islohoti natijasida qanday pullar zarb etilgan?", "mis chaqalar (fulus)", ["qog'oz pullar", "oltin tillalar", "kumush rubllar"],
    "Ulug'bek 1428-yilda pul islohoti o'tkazib, vazni bir xil bo'lgan yangi mis chaqalar (fulus) zarb ettirgan. Bu ichki savdoni tartibga solgan."),
  s(T4, 2, "Xonliklar davrida dehqonlardan olinadigan asosiy yer solig'i qanday atalgan?", "xiroj", ["zakot", "boj", "jizya"],
    "Xiroj — hosilning bir qismi yoki pul shaklida olinadigan yer solig'i. Zakot chorva va savdodan, boj esa tovarlardan olingan."),
  s(T5, 2, "XIX asr oxirida qurilgan Zakaspiy (Kaspiyorti) temir yo'li qaysi dengiz sohilidan boshlangan?", "Kaspiy dengizi", ["Orol dengizi", "Qora dengiz", "Boltiq dengizi"],
    "Zakaspiy temir yo'li Kaspiy dengizining sharqiy sohilidan boshlanib, Samarqandga, keyinroq Toshkentgacha yetkazilgan."),
  s(T6, 3, "Ikkinchi jahon urushi yillarida O'zbekistonda birinchi metallurgiya zavodi qaysi shaharda qurilgan?", "Bekobod", ["Olmaliq", "Navoiy", "Chirchiq"],
    "Bekobod metallurgiya zavodi urush yillarida qurilib, 1944-yilda birinchi po'latni bergan. U O'rta Osiyodagi birinchi metallurgiya korxonasi bo'lgan."),
  s(T7, 1, "Mustaqillik yillarida qishloq xo'jaligida asosiy xo'jalik shakli sifatida qanday xo'jaliklar rivojlantirilgan?", "fermer xo'jaliklari", ["kolxozlar", "sovxozlar", "vaqf xo'jaliklari"],
    "Mustaqillik yillarida kolxoz va sovxozlar isloh qilinib, yer ijaraga berilgan fermer xo'jaliklari asosiy shaklga aylangan."),
  s(T1, 3, "Qadimgi Xorazm yozuvi qaysi yozuv asosida shakllangan?", "oromiy yozuvi", ["lotin yozuvi", "arab yozuvi", "kirill yozuvi"],
    "Qadimgi Xorazm, Sug'd va Parfiya yozuvlari oromiy yozuvi asosida shakllangan. Arab yozuvi bu yerga islom bilan birga kirib kelgan."),
  s(T2, 2, "Beruniyning hind xalqining fani, dini va urf-odatlariga bag'ishlangan asari qaysi?", "«Hindiston»", ["«Qonuni Mas'udiy»", "«Kitob ash-shifo»", "«Qutadg'u bilig»"],
    "Beruniy Mahmud G'aznaviy bilan Hindistonga borib, sanskrit tilini o'rgangan va «Hindiston» asarini yozgan. «Qonuni Mas'udiy» uning astronomiyaga oid asari."),
  s(T3, 3, "Alisher Navoiy «Xamsa»sidagi birinchi doston qaysi?", "«Hayrat ul-abror»", ["«Farhod va Shirin»", "«Layli va Majnun»", "«Saddi Iskandariy»"],
    "«Xamsa» «Hayrat ul-abror» dostoni bilan boshlanadi. Undan keyin «Farhod va Shirin», «Layli va Majnun», «Sab'ai sayyor» va «Saddi Iskandariy» keladi."),
  s(T4, 3, "Buxoro amirligidagi tartiblarni tanqid qilgan «Navodir ul-vaqoe» asarining muallifi kim?", "Ahmad Donish", ["Abdurauf Fitrat", "Mahmudxo'ja Behbudiy", "Muqimiy"],
    "Ahmad Donish XIX asrda yashagan buxorolik mutafakkir. «Navodir ul-vaqoe»da u davlat boshqaruvini isloh qilish g'oyalarini ilgari surgan."),
  s(T8, 1, "«Iliada» va «Odisseya» dostonlarining muallifi kim deb hisoblanadi?", "Gomer", ["Gerodot", "Sokrat", "Vergiliy"],
    "«Iliada» va «Odisseya» qadimgi yunon shoiri Gomerga nisbat beriladi. Gerodot esa «tarix otasi» deb ataladi."),
  s(T9, 2, "Elektr cho'g'lanma lampasini takomillashtirib, ommaviy ishlab chiqarishga joriy etgan amerikalik ixtirochi kim?", "Tomas Edison", ["Aleksandr Bell", "Nikola Tesla", "Jeyms Uatt"],
    "Tomas Edison 1879-yilda uzoq yonadigan cho'g'lanma lampani yaratgan. Bell telefon ixtirochisi, Uatt bug' mashinasini takomillashtirgan."),
];

const m2Match: SeedQuestion[] = [
  match(T2, 2, "Olimlar va ular mashhur bo'lgan sohalarni moslashtiring.",
    ["Muhammad al-Xorazmiy", "Abu Ali ibn Sino", "Imom al-Buxoriy", "Abu Bakr Narshaxiy"],
    ["tibbiyot", "hadisshunoslik", "matematika (algebra)", "tarix", "me'morchilik"],
    { '1': 'C', '2': 'A', '3': 'B', '4': 'D' },
    "Al-Xorazmiy algebra fanining asoschisi, Ibn Sino tabib, Imom Buxoriy hadislar to'plovchi, Narshaxiy «Buxoro tarixi» muallifi. Me'morchilik ortiqcha variant."),
  match(T7, 2, "O'zbekiston Respublikasi davlat ramzlari va ular qabul qilingan sanalarni moslashtiring.",
    ["Davlat bayrog'i", "Davlat gerbi", "Davlat madhiyasi"],
    ["1992-yil 10-dekabr", "1991-yil 18-noyabr", "1992-yil 2-iyul", "1991-yil 31-avgust"],
    { '1': 'B', '2': 'C', '3': 'A' },
    "Bayroq 1991-yil 18-noyabrda, gerb 1992-yil 2-iyulda, madhiya 1992-yil 10-dekabrda qabul qilingan. 31-avgust — davlat mustaqilligi e'lon qilingan kun."),
  match(T8, 1, "Qadimgi sivilizatsiyalar va ularning mashhur yodgorliklarini moslashtiring.",
    ["Qadimgi Misr", "Qadimgi Xitoy", "Qadimgi Yunoniston", "Qadimgi Rim"],
    ["Kolizey", "Parfenon", "Xeops piramidasi", "Buyuk Xitoy devori", "Persepol saroyi"],
    { '1': 'C', '2': 'D', '3': 'B', '4': 'A' },
    "Xeops piramidasi Misrda, Buyuk Xitoy devori Xitoyda, Parfenon Afinada, Kolizey Rimda joylashgan. Persepol Ahamoniylar Eroniga tegishli."),
];

const m2Open: SeedQuestion[] = [
  ...ab(T1, 3, "Mil. avv. III asr o'rtalarida Amudaryo havzasida Salavkiylar davlatidan ajralib chiqqan yangi podsholik tashkil topdi.",
    ["Bu podsholik qanday nomlangan? (… podsholigi)", ["Yunon-Baqtriya", "Yunon-Baqtriya podsholigi", "Greko-Baqtriya", "Yunon Baqtriya"], "Baqtriya satrapi Diodot Salavkiylardan ajralib, Yunon-Baqtriya podsholigiga asos solgan."],
    ["Milodning dastlabki asrlarida shu hududda tashkil topgan, Kanishka davrida eng qudratli bo'lgan davlat nomini yozing.", ["Kushon", "Kushon podsholigi", "Kushonlar", "Kushon davlati"], "Kushon podsholigi Baqtriya hududida vujudga kelib, Shimoliy Hindistongacha cho'zilgan qudratli davlatga aylangan."]),
  ...ab(T2, 2, "1219–1221-yillarda Chingizxon qo'shinlari Movarounnahr va Xorazmni bosib oldi.",
    ["Alouddin Muhammadning o'g'li, mo'g'ullarga qarshi uzoq kurashgan Xorazmshohning ismini yozing.", ["Jaloliddin", "Jaloliddin Manguberdi", "Jaloliddin Xorazmshoh"], "Jaloliddin Manguberdi mo'g'ullarga qarshi Xuroson, Hindiston va Kavkazda kurashni davom ettirgan."],
    ["1221-yilda mo'g'ullar vayron qilgan Xorazmshohlar poytaxtining nomini yozing.", ["Urganch", "Gurganj", "Ko'hna Urganch", "Kuhna Urganch"], "Urganch (Gurganj) uzoq qamaldan keyin egallangan va to'g'on buzilib, suv ostida qoldirilgan."]),
  ...ab(T3, 2, "Zahiriddin Muhammad Bobur Hindistonda yangi sulolaga asos soldi.",
    ["Bu sulola o'zbek tarixshunosligida qanday nomlanadi? (Bitta so'z bilan yozing.)", ["Boburiylar", "Boburiy", "Boburiylar sulolasi"], "Bobur asos solgan sulola Boburiylar deb ataladi; Yevropa manbalarida «Buyuk mo'g'ullar» nomi bilan ham ma'lum."],
    ["Boburning nevarasi, Hindistonda yarim asr hukmronlik qilgan mashhur padishohning ismini yozing.", ["Akbar", "Akbarshoh", "Jaloliddin Akbar", "Akbar shoh"], "Akbar (1556–1605) Boburning nevarasi, Humoyunning o'g'li. Uning davrida Boburiylar davlati eng qudratli bosqichga yetgan."]),
  ...ab(T4, 3, "XIX asrda Ming sulolasidan bo'lgan Qo'qon xoni uch marta taxtga chiqqan va xonlik tugatilishi arafasida hukmronlik qilgan.",
    ["Xonning ismini yozing.", ["Xudoyorxon", "Xudoyor", "Xudoyorxon Ming"], "Xudoyorxon uch marta taxtga chiqqan. Uning zulmiga qarshi qo'zg'olon xonlikning tugatilishiga sabab bo'lgan."],
    ["Qo'qon xonligi Rossiya imperiyasi tomonidan tugatilgan yilni yozing. " + YIL, "1876", "1876-yilda Qo'qon xonligi tugatilib, o'rnida Farg'ona viloyati tuzilgan."]),
  ...ab(T5, 2, "XX asr boshida Turkistonda jadidchilik harakati keng yoyildi.",
    ["Samarqandlik jadid, «Padarkush» dramasi muallifining familiyasini yozing.", ["Behbudiy", "Mahmudxo'ja Behbudiy"], "Mahmudxo'ja Behbudiy Samarqand jadidlarining yetakchisi. «Padarkush» birinchi o'zbek dramalaridan biri."],
    ["Toshkent jadidlarining yetakchisi Munavvarqorining familiyasini yozing.", ["Abdurashidxonov", "Munavvarqori Abdurashidxonov", "Abdurashidxon"], "Munavvarqori Abdurashidxonov Toshkentda yangi usul maktablari ochgan va jadid matbuotini rivojlantirgan."]),
  ...ab(T6, 2, "1920-yil sentabrda Qizil Armiya Buxoroga bostirib kirdi va amirlik ag'darildi.",
    ["Shundan keyin tuzilgan respublikaning nomini yozing. (… Xalq Sovet Respublikasi)", ["Buxoro", "Buxoro Xalq Sovet Respublikasi", "BXSR"], "1920-yil oktabrda Buxoro Xalq Sovet Respublikasi e'lon qilingan. Uning hukumatini Fayzulla Xo'jayev boshqargan."],
    ["Taxtdan ag'darilgan so'nggi Buxoro amirining ismini yozing.", ["Olimxon", "Sayyid Olimxon", "Said Olimxon", "Amir Olimxon", "Sayid Olimxon"], "Sayyid Olimxon Buxorodan chiqib, keyinroq Afg'onistonga ketgan va umrining oxirigacha Kobulda yashagan."]),
  ...ab(T7, 1, "1991-yil 31 avgustda O'zbekiston Oliy Kengashi davlat mustaqilligini e'lon qildi.",
    ["Mustaqillik kuni qaysi sanada nishonlanadi? (Kun va oyni yozing, masalan: 9-may.)", ["1-sentabr", "1 sentabr", "1-sentyabr", "1 sentyabr", "1-sentabr kuni"], "Oliy Kengash qaroriga ko'ra 1-sentabr Mustaqillik kuni deb e'lon qilingan va har yili umumxalq bayrami sifatida nishonlanadi."],
    ["Shu yil 29 dekabrda mustaqillikni xalq tomonidan tasdiqlash uchun nima o'tkazildi? (Bitta so'z bilan yozing.)", ["referendum", "umumxalq referendumi", "referendum o'tkazildi"], "1991-yil 29 dekabrdagi referendumda saylovchilarning mutlaq ko'pchiligi mustaqillikni qo'llab-quvvatlagan."]),
  ...ab(T8, 2, "622-yilda Muhammad payg'ambar va uning safdoshlari Makkadan boshqa shaharga ko'chib o'tdi.",
    ["Ko'chib borilgan shaharning nomini yozing.", ["Madina", "Yasrib"], "Payg'ambar Yasribga ko'chib borgan; keyinchalik shahar Madina deb atala boshlagan."],
    ["Bu voqea arabcha qanday nomlanadi? (Bitta so'z bilan yozing.)", ["hijrat", "hijra", "hijrat voqeasi"], "Hijrat (ko'chish) musulmon yil hisobining boshlanishi deb qabul qilingan."]),
  ...ab(T9, 1, "1939-yil 1 sentabrda Germaniya qo'shni davlatga hujum qilib, Ikkinchi jahon urushini boshladi.",
    ["Hujumga uchragan davlatning nomini yozing.", ["Polsha"], "Germaniya 1939-yil 1 sentabrda Polshaga hujum qilgan. Shundan keyin Buyuk Britaniya va Fransiya Germaniyaga urush e'lon qilgan."],
    ["Ikkinchi jahon urushi tugagan yilni yozing. " + YIL, "1945", "Ikkinchi jahon urushi 1945-yil 2 sentabrda Yaponiyaning taslim bo'lishi bilan tugagan."]),
  // 45: ijtimoiy-iqtisodiy
  ...ab(T5, 2, "XIX asr oxiri — XX asr boshida Turkiston Rossiya to'qimachilik sanoatining xomashyo bazasiga aylantirildi.",
    ["Turkistondan Rossiyaga olib ketilgan asosiy qishloq xo'jaligi xomashyosini yozing.", ["paxta", "paxta tolasi"], "Chor hukumati Turkistonda paxta ekishni har tomonlama rag'batlantirgan. Paxta Rossiyadagi to'qimachilik fabrikalariga yuborilgan."],
    ["XX asr boshida ishga tushirilib, Turkistonni Rossiyaning markaziy guberniyalari bilan to'g'ridan-to'g'ri bog'lagan temir yo'l qaysi shahardan Toshkentga kelgan?", ["Orenburg"], "Orenburg–Toshkent temir yo'li paxtani Rossiyaga tashishni ancha tezlashtirgan."]),
];

/* ═════════════════════════ Mock #3 ═════════════════════════ */

const m3Closed: SeedQuestion[] = [
  s(T1, 3, "Aleksandr Makedonskiy O'rta Osiyoga yurishi paytida uylangan mahalliy zodagon qizi kim?", "Roksana", ["To'maris", "Kleopatra", "Nefertiti"],
    "Aleksandr Sug'diyona va Baqtriyadagi qarshilikni yumshatish uchun mahalliy zodagon Oksiartning qizi Roksanaga uylangan."),
  s(T1, 1, "Ahamoniylar davlatiga asos solgan podsho kim?", "Kir II", ["Doro I", "Kserks", "Doro III"],
    "Ahamoniylar davlatiga mil. avv. VI asrda Kir II asos solgan. Doro III esa so'nggi Ahamoniy podsho bo'lgan."),
  s(T2, 3, "Arablarga qarshi kurashib, Mug' tog'idagi qal'ada qamalda qolgan Panjikent hukmdori kim?", "Devashtich", ["Muqanna", "Spitamen", "Ismoil Somoniy"],
    "Panjikent hukmdori Devashtich 722-yilda Mug' tog'idagi qal'ada arablar qamalida qolib, asir olingan. Mug' hujjatlari uning davriga oid."),
  s(T2, 2, "XI asr o'rtalarida Qoraxoniylar davlati qanday qismlarga bo'lingan?", "Sharqiy va G'arbiy xoqonliklarga", ["Shimoliy va Janubiy xonliklarga", "uchta mustaqil sultonlikka", "Somoniylar va G'aznaviylar o'rtasida"],
    "XI asrning 40-yillarida Qoraxoniylar Sharqiy (markazi Bolasog'un, Qashg'ar) va G'arbiy (markazi Samarqand) xoqonliklarga bo'lingan."),
  s(T2, 3, "1141-yilgi Qatvon jangida Saljuqiy sulton Sanjarni yenggan ko'chmanchilar kimlar edi?", "qoraxitoylar", ["mo'g'ullar", "o'g'uzlar", "qipchoqlar"],
    "Qatvon jangida qoraxitoylar Sulton Sanjar qo'shinini tor-mor etib, Movarounnahrni o'zlariga tobe qilgan."),
  s(T3, 1, "Amir Temur qaysi turkiy urug'dan bo'lgan?", "barlos", ["mang'it", "qo'ng'irot", "ming"],
    "Amir Temur Kesh atrofida yashagan barlos urug'idan bo'lgan. Mang'it, qo'ng'irot va ming urug'lari keyinchalik xonliklarda sulola bergan."),
  s(T3, 1, "XVI asr boshida temuriylar hokimiyati tugagach, Movarounnahr qaysi sulola qo'liga o'tgan?", "Shayboniylar", ["Ashtarxoniylar", "Mang'itlar", "Safaviylar"],
    "XVI asr boshida Muhammad Shayboniyxon Movarounnahrni egallab, Shayboniylar hukmronligini o'rnatgan."),
  s(T3, 3, "Zahiriddin Muhammad Bobur Samarqandni necha marta egallagan?", "uch marta", ["bir marta", "ikki marta", "besh marta"],
    "Bobur Samarqandni uch marta egallagan, ammo har gal uni uzoq ushlab tura olmagan."),
  s(T4, 1, "Qo'qon xonligi asosan qaysi hududni o'z ichiga olgan?", "Farg'ona vodiysini", ["Xorazm vohasini", "Zarafshon vodiysini", "Surxondaryo vohasini"],
    "Qo'qon xonligining asosiy hududi Farg'ona vodiysi bo'lgan. Keyinchalik unga Toshkent va boshqa yerlar qo'shilgan."),
  s(T4, 3, "XIX asrning birinchi yarmida beklarni bo'ysundirib, markaziy hokimiyatni qattiq qo'l bilan mustahkamlagan Buxoro amiri kim?", "Nasrulloxon", ["Sayyid Olimxon", "Abdulahadxon", "Muzaffarxon"],
    "Amir Nasrulloxon (1827–1860) mustaqillikka intilgan beklarni bo'ysundirgan va doimiy qo'shin tuzgan. U o'z davrida qattiqqo'lligi bilan tanilgan."),
  s(T4, 2, "Buxoro amirligidagi asosiy ma'muriy-hududiy birlik qanday atalgan?", "beklik", ["uyezd", "volost", "satrapiya"],
    "Buxoro amirligi bekliklarga bo'lingan va ularni amir tayinlagan beklar boshqargan. Uyezd va volost Turkiston general-gubernatorligidagi birliklar edi."),
  s(T5, 1, "Turkiston general-gubernatorligi qaysi davlat tarkibida bo'lgan?", "Rossiya imperiyasi", ["Buxoro amirligi", "Usmonli imperiyasi", "Britaniya imperiyasi"],
    "Turkiston general-gubernatorligi Rossiya imperiyasining O'rta Osiyodagi mustamlaka ma'muriy birligi bo'lgan."),
  s(T5, 3, "1910-yilda tuzilgan Buxoro jadidlarining maxfiy jamiyati qanday nomlangan?", "«Tarbiyai atfol»", ["«Sho'roi Islomiya»", "«Ittihod va taraqqiy»", "«Ittifoqi muslimin»"],
    "«Tarbiyai atfol» («Bolalar tarbiyasi») jamiyati yosh buxoroliklarni chet elda o'qitishni maqsad qilgan. «Ittihod va taraqqiy» Usmonli davlatidagi partiya edi."),
  s(T6, 3, "1925-yil fevralda O'zbekiston SSR Sovetlarining I qurultoyi qaysi shaharda bo'lib o'tgan?", "Buxoro", ["Samarqand", "Toshkent", "Qo'qon"],
    "O'zbekiston SSR Sovetlarining I qurultoyi 1925-yil fevralda Buxoroda o'tib, respublika tuzilganini rasmiylashtirgan."),
  s(T6, 2, "1991-yil 19–21 avgustda Moskvada qanday voqea sodir bo'lgan?", "davlat to'ntarishiga urinish (DFHQ)", ["SSSR Konstitutsiyasining qabul qilinishi", "Berlin devorining qulashi", "MDHning tuzilishi"],
    "1991-yil avgustida Favqulodda holat davlat qo'mitasi (DFHQ) hokimiyatni egallashga uringan. Urinish muvaffaqiyatsiz tugab, ittifoq respublikalarining mustaqillikka intilishini tezlashtirgan."),
  s(T7, 2, "Yangi tahrirdagi Konstitutsiyaga ko'ra bir shaxs O'zbekiston Prezidenti lavozimiga necha marta saylanishi mumkin?", "ketma-ket ikki muddatdan ortiq emas", ["cheklanmagan miqdorda", "faqat bir muddat", "ketma-ket uch muddat"],
    "Konstitutsiyaga ko'ra Prezident yetti yil muddatga saylanadi va bir shaxs ketma-ket ikki muddatdan ortiq Prezident bo'la olmaydi."),
  s(T7, 3, "2018-yildan muntazam o'tkazila boshlagan Markaziy Osiyo davlatlari rahbarlarining uchrashuvlari qanday nomlanadi?", "Maslahat uchrashuvi", ["Davos forumi", "Katta yettilik sammiti", "Olmaota deklaratsiyasi"],
    "Markaziy Osiyo davlatlari rahbarlarining birinchi Maslahat uchrashuvi 2018-yil martida Ostonada bo'lib o'tgan. Bu mintaqaviy hamkorlikning yangi formati bo'lgan."),
  s(T8, 1, "Mil. avv. I asrda qullarning eng yirik qo'zg'oloniga boshchilik qilgan Spartak qaysi davlatda yashagan?", "Qadimgi Rim", ["Qadimgi Misr", "Qadimgi Xitoy", "Qadimgi Hindiston"],
    "Spartak qo'zg'oloni (mil. avv. 73–71-yillar) Rim respublikasiga qarshi bo'lgan eng yirik qullar qo'zg'olonidir."),
  s(T8, 2, "Chingizxonning nabirasi Botuxon asos solgan davlat qaysi?", "Oltin O'rda", ["Chig'atoy ulusi", "Elxoniylar davlati", "Yuan imperiyasi"],
    "Botuxon Jo'ji ulusi asosida Oltin O'rdaga asos solgan. Chig'atoy ulusi Movarounnahrni, Elxoniylar Eronni qamragan."),
  s(T9, 1, "AQSh mustaqillik uchun qaysi davlatga qarshi urush olib borgan?", "Buyuk Britaniya", ["Ispaniya", "Fransiya", "Niderlandiya"],
    "Shimoliy Amerikadagi 13 koloniya Buyuk Britaniyaga qarshi urushib, 1776-yilda mustaqillikni e'lon qilgan. Fransiya bu urushda amerikaliklarni qo'llab-quvvatlagan."),
  s(T2, 2, "O'rta asrlarda karvon yo'llari bo'yida qurilgan istehkomli bekatlar qanday atalgan?", "ribot (rabot)", ["satrapiya", "uyezd", "volost"],
    "Ribot (rabot) — karvon yo'llaridagi istehkomli bekat. Unda savdogarlar tunagan va himoya topgan."),
  s(T1, 2, "Qadimgi Xitoy manbalarida Farg'ona (Davan) nimasi bilan ayniqsa mashhur bo'lgan?", "«samoviy» arg'umoq otlari bilan", ["fil boqish bilan", "dengiz kemasozligi bilan", "choy yetishtirish bilan"],
    "Xitoyliklar Davanning zotdor otlarini «samoviy otlar» deb atagan. Xan imperiyasi bu otlarni qo'lga kiritish uchun hatto harbiy yurish uyushtirgan."),
  s(T3, 1, "Amir Temur davlatining iqtisodiy yuksalishiga qaysi xalqaro savdo yo'li ustida joylashgani xizmat qilgan?", "Buyuk ipak yo'li", ["Amber (qahrabo) yo'li", "Varyaglardan yunonlarga yo'l", "Atlantika dengiz yo'li"],
    "Samarqand va boshqa shaharlar Buyuk ipak yo'li ustida joylashgani uchun savdo karvonlarining muhim markazi bo'lgan. Temur savdo yo'llari xavfsizligiga alohida e'tibor bergan."),
  s(T4, 3, "Buxoro xonligi va amirligida harbiy yoki davlat xizmati evaziga berilgan, undan tushgan soliq egasiga qoladigan yer qanday atalgan?", "tanho", ["vaqf", "amlok", "mulki xolis"],
    "Tanho — xizmat evaziga berilgan yerdan soliq olish huquqi. Vaqf diniy muassasalarga, amlok davlatga tegishli yer edi."),
  s(T6, 2, "1930-yillarda Toshkentda qurilgan, O'rta Osiyodagi eng yirik to'qimachilik korxonasi qaysi?", "Toshkent to'qimachilik kombinati", ["Olmaliq kon-metallurgiya kombinati", "Navoiy kon-metallurgiya kombinati", "Farg'ona neftni qayta ishlash zavodi"],
    "Toshkent to'qimachilik kombinati industrlashtirish yillarida qurilgan. U mahalliy paxtani qayta ishlashga mo'ljallangan edi."),
  s(T9, 1, "1929-yilda boshlangan Buyuk depressiya qaysi mamlakatda birja inqirozi bilan boshlangan?", "AQSh", ["Buyuk Britaniya", "Germaniya", "Yaponiya"],
    "1929-yil oktabrda Nyu-York fond birjasining qulashi Buyuk depressiyani boshlab bergan. Inqiroz tez orada butun dunyoga tarqalgan."),
  s(T1, 3, "Qadimgi sug'd yozuvi asosida keyinchalik qaysi yozuv shakllangan?", "qadimgi uyg'ur yozuvi", ["kirill yozuvi", "lotin yozuvi", "arab yozuvi"],
    "Sug'd yozuvidan qadimgi uyg'ur yozuvi kelib chiqqan. Bu yozuvdan keyinchalik mo'g'ul yozuvi ham shakllangan."),
  s(T2, 2, "Najmiddin Kubro asos solgan tasavvuf tariqati qanday nomlanadi?", "kubraviya", ["naqshbandiya", "yassaviya", "qodiriya"],
    "Najmiddin Kubro XII–XIII asrlarda Xorazmda yashagan va kubraviya tariqatiga asos solgan."),
  s(T3, 2, "XIV asrda Buxoroda yashagan, naqshbandiya tariqatining asoschisi kim?", "Bahouddin Naqshband", ["Ahmad Yassaviy", "Najmiddin Kubro", "Xo'ja Ahror Valiy"],
    "Bahouddin Naqshband (1318–1389) naqshbandiya tariqatiga asos solgan. Xo'ja Ahror Valiy XV asrda bu tariqatning yirik vakili bo'lgan."),
  s(T4, 3, "Xiva xonligida birinchi toshbosma (litografiya) qaysi xon davrida tashkil etilgan?", "Muhammad Rahimxon II (Feruz)", ["Abulg'ozixon", "Olloqulixon", "Eltuzarxon"],
    "Muhammad Rahimxon II Feruz davrida, XIX asrning 70-yillarida Xivada toshbosma tashkil etilgan. Unda Navoiy, Munis, Ogahiy asarlari chop etilgan."),
  s(T6, 2, "«O'zbegim» qasidasining muallifi kim?", "Erkin Vohidov", ["Abdulla Oripov", "G'afur G'ulom", "Hamid Olimjon"],
    "«O'zbegim» qasidasi Erkin Vohidov tomonidan 1968-yilda yozilgan. U o'zbek xalqining tarixi va g'ururini madh etadi."),
  s(T9, 2, "Teleskop orqali osmonni kuzatib, Yupiterning yo'ldoshlarini kashf etgan italyan olimi kim?", "Galileo Galiley", ["Nikolay Kopernik", "Iogann Kepler", "Isaak Nyuton"],
    "Galileo Galiley 1610-yilda teleskop yordamida Yupiterning to'rt yo'ldoshini kashf etgan. U Kopernikning geliotsentrik ta'limotini qo'llab-quvvatlagan."),
];

const m3Match: SeedQuestion[] = [
  match(T5, 2, "Jadid mutafakkirlari va ularning asarlarini moslashtiring.",
    ["Mahmudxo'ja Behbudiy", "Abdulla Avloniy", "Abdurauf Fitrat"],
    ["«Turkiy guliston yoxud axloq»", "«Padarkush»", "«Munozara»", "«O'tkan kunlar»"],
    { '1': 'B', '2': 'A', '3': 'C' },
    "Behbudiy — «Padarkush», Avloniy — «Turkiy guliston yoxud axloq», Fitrat — «Munozara». «O'tkan kunlar» Abdulla Qodiriyning romani."),
  match(T6, 2, "Voqealar va ular sodir bo'lgan yillarni moslashtiring.",
    ["SSSRning tuzilishi", "O'zbekiston SSRning tuzilishi", "Toshkent zilzilasi", "O'zbekiston Fanlar akademiyasining tashkil etilishi"],
    ["1924", "1943", "1966", "1922", "1930"],
    { '1': 'D', '2': 'A', '3': 'C', '4': 'B' },
    "SSSR 1922-yilda, O'zbekiston SSR 1924-yilda tuzilgan, Toshkent zilzilasi 1966-yilda bo'lgan, Fanlar akademiyasi 1943-yilda tashkil etilgan. 1930 — poytaxt Toshkentga ko'chirilgan yil."),
  match(T8, 2, "Tarixiy shaxslar va ular hukmronlik qilgan yoki faoliyat yuritgan davlatlarni moslashtiring.",
    ["Hammurapi", "Perikl", "Karl Buyuk", "Mehmed II Fotih"],
    ["Usmonli davlati", "Bobil", "Franklar davlati", "Afina", "Misr"],
    { '1': 'B', '2': 'D', '3': 'C', '4': 'A' },
    "Hammurapi — Bobil podshosi, Perikl — Afina davlat arbobi, Karl Buyuk — franklar qiroli, Mehmed II — Usmonli sultoni. Misr ortiqcha variant."),
];

const m3Open: SeedQuestion[] = [
  ...ab(T1, 2, "Mil. avv. VI asrda Eron podsholari Baqtriya, Sug'd va Xorazmni o'z davlatiga qo'shib oldi.",
    ["Bu Eron sulolasining nomini yozing.", ["Ahamoniylar", "Ahamoniy", "Ahamoniylar sulolasi"], "Ahamoniylar mil. avv. VI–IV asrlarda O'rta Osiyoning janubiy viloyatlarini boshqargan."],
    ["Doro I qurdirgan, Ahamoniylarning tantanali poytaxti bo'lgan saroy-shaharning nomini yozing.", ["Persepol", "Persepolis"], "Persepol saroylari devorlarida soliq olib kelayotgan xalqlar, jumladan saklar va baqtriyaliklar tasvirlangan. Mil. avv. 330-yilda uni Aleksandr yoqib yuborgan."]),
  ...ab(T2, 3, "Somoniylar davlatining eng qudratli hukmdori 900-yilda Balx yaqinida Safforiylar qo'shinini yengdi.",
    ["Bu hukmdorning ismini yozing.", ["Ismoil Somoniy", "Ismoil", "Ismoil ibn Ahmad"], "Ismoil Somoniy Safforiylar hukmdori Amr ibn Laysni asir olib, Xurosonni ham egallagan."],
    ["Somoniylar qaysi xalifalikka nomigagina tobe bo'lgan? (… xalifaligi)", ["Abbosiylar", "Abbosiylar xalifaligi", "Arab xalifaligi", "Abbosiy"], "Somoniylar Bag'doddagi Abbosiy xalifani rasman tan olgan, amalda esa mustaqil siyosat yuritgan."]),
  ...ab(T3, 2, "Amir Temur 1336-yilda Kesh shahri yaqinidagi Xo'ja Ilg'or qishlog'ida tug'ilgan.",
    ["Keshning hozirgi nomini yozing.", ["Shahrisabz"], "Kesh hozirgi Shahrisabz shahri. Bu nom forscha «yashil shahar» degan ma'noni beradi."],
    ["Amir Temur shu shaharda qurdirgan saroyning nomini yozing.", ["Oqsaroy", "Oq saroy"], "Oqsaroy qurilishi 1380-yilda boshlangan. Uning ulkan peshtoqi hozirgacha saqlangan."]),
  ...ab(T4, 2, "XVI asr boshida Dashti Qipchoqdan kelgan hukmdor Movarounnahrda temuriylar hokimiyatini tugatdi.",
    ["Bu hukmdorning ismini yozing.", ["Shayboniyxon", "Muhammad Shayboniyxon", "Shayboniy", "Shohbaxt"], "Muhammad Shayboniyxon Shayboniylar sulolasiga asos solgan. U 1510-yilda Marv yaqinidagi jangda halok bo'lgan."],
    ["Shayboniylar sulolasining eng qudratli vakili, XVI asrning ikkinchi yarmida hukmronlik qilgan xonning ismini yozing.", ["Abdullaxon", "Abdullaxon II", "Abdullaxon ikkinchi", "Abdulla xon"], "Abdullaxon II davrida Buxoro xonligi eng katta hududga erishgan. U karvonsaroy, sardoba va ko'priklar qurdirgan."]),
  ...ab(T5, 3, "1873-yilda Xiva xonligi Rossiya qo'shinlari tomonidan bosib olindi.",
    ["Xivaga yurishga boshchilik qilgan Turkiston general-gubernatorining familiyasini yozing.", ["Kaufman", "fon Kaufman", "Konstantin Kaufman", "Konstantin fon Kaufman"], "Xiva yurishiga Turkiston general-gubernatori Kaufman boshchilik qilgan."],
    ["Shu yili Xiva xonligini Rossiyaga qaram qilgan shartnoma imzolangan joy nomini yozing.", ["Gandimiyon", "Gandimiyon shartnomasi", "Gandumiyon"], "Gandimiyon shartnomasiga ko'ra Xiva xonligi Rossiyaning vassaliga aylangan va katta tovon to'lashga majbur bo'lgan."]),
  ...ab(T6, 3, "1937–1938-yillardagi ommaviy qatag'onlar O'zbekistonning ko'plab rahbarlari va ziyolilarini qurbon qildi.",
    ["1938-yilda Moskvadagi sud jarayonida otib tashlangan, O'zSSR Xalq Komissarlari Soveti raisi bo'lgan arbobning familiyasini yozing.", ["Xo'jayev", "Fayzulla Xo'jayev", "Xojayev"], "Fayzulla Xo'jayev 1925–1937-yillarda O'zSSR XKS raisi bo'lgan. U 1938-yilda otib tashlangan, keyinchalik oqlangan."],
    ["U bilan birga ayblanib otib tashlangan O'zbekiston Kompartiyasi rahbarining familiyasini yozing.", ["Ikromov", "Akmal Ikromov"], "Akmal Ikromov O'zbekiston Kompartiyasi Markaziy Qo'mitasining birinchi kotibi bo'lgan. U ham 1938-yilda qatl etilgan."]),
  ...ab(T7, 2, "2022-yil sentabrda O'zbekistonda Shanxay hamkorlik tashkiloti davlat rahbarlari kengashining sammiti bo'lib o'tdi.",
    ["Sammit o'tkazilgan shaharni yozing.", ["Samarqand"], "ShHT sammiti 2022-yil 15–16 sentabrda Samarqandda bo'lib o'tgan."],
    ["O'zbekiston ShHTga asoschi davlatlardan biri sifatida a'zo bo'lgan yilni yozing. " + YIL, "2001", "ShHT 2001-yil iyunida Shanxayda tuzilgan va O'zbekiston uning asoschi a'zolaridan biri bo'lgan."]),
  ...ab(T8, 3, "1054-yilda xristian cherkovi ikki tarmoqqa bo'linib ketdi.",
    ["Markazi Rimda bo'lgan g'arbiy cherkovning nomini yozing.", ["katolik", "katolik cherkovi", "Rim-katolik", "Rim-katolik cherkovi"], "G'arbiy cherkov Rim papasi boshchiligidagi katolik cherkovi deb atalgan."],
    ["Markazi Konstantinopolda bo'lgan sharqiy cherkovning nomini yozing.", ["pravoslav", "pravoslav cherkovi", "ortodoks", "pravoslaviye"], "Sharqiy cherkov pravoslav (ortodoks) cherkovi deb atalgan. Kiyev Rusi xristianlikni shu shaklda qabul qilgan."]),
  ...ab(T9, 2, "1991-yil dekabrda SSSR tarqalib, uning o'rnida mustaqil davlatlarning yangi hamdo'stligi tuzildi.",
    ["Bu hamdo'stlikning qisqartma nomini yozing.", ["MDH", "SNG", "Mustaqil Davlatlar Hamdo'stligi"], "Mustaqil Davlatlar Hamdo'stligi (MDH) 1991-yil dekabrda tuzilgan; O'zbekiston 21 dekabrdagi Olmaota deklaratsiyasini imzolagan."],
    ["SSSRning birinchi va yagona prezidentining familiyasini yozing.", ["Gorbachyov", "Gorbachev", "Gorbachov", "Mixail Gorbachyov"], "Mixail Gorbachyov 1990-yilda SSSR prezidenti etib saylangan va 1991-yil 25 dekabrda iste'foga chiqqan."]),
  // 45: ijtimoiy-iqtisodiy
  ...ab(T4, 2, "Xonliklar davrida Buxoroda oltin, kumush va mis pullar muomalada bo'lgan.",
    ["Oltin tanganing nomini yozing.", ["tilla"], "Buxoroda oltin tanga tilla deb atalgan va eng qimmatli pul birligi bo'lgan."],
    ["Kumush tanganing nomini yozing.", ["tanga"], "Kumush tanga «tanga» deb atalgan; mayda savdoda esa mis pul (chaqa) ishlatilgan."]),
];

const tests: SeedTest[] = [
  mock(1, m1Closed, m1Match, m1Open),
  mock(2, m2Closed, m2Match, m2Open),
  mock(3, m3Closed, m3Match, m3Open),
];

export default tests;
