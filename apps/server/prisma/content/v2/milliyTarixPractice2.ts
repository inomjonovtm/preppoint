/**
 * Milliy sertifikat — Tarix: mavzu mashqlari (2-qism: Sovet davri, Mustaqil O'zbekiston, Jahon tarixi).
 * Har mavzu × 3 qiyinlik (oson / o'rta / qiyin) — 10 tadan savol. Barcha savollar PrepPoint uchun original yozilgan.
 */
import type { SeedQuestion, SeedTest } from '../types';

type D = 1 | 2 | 3;
const POS = [2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0, 0, 1, 2, 3];
let qi = 0;
function s(topic: string, difficulty: D, prompt: string, right: string, wrong: [string, string, string], explanation: string): SeedQuestion {
  const p = POS[qi++ % POS.length];
  const options = [...wrong];
  options.splice(p, 0, right);
  return { type: 'single', topic, difficulty, prompt, options, correct: 'abcd'[p], explanation };
}
const APOS = ["'", 'ʻ', '‘', '’', 'ʼ', '`', ''];
const variants = (ans: string | string[]) => [...new Set((Array.isArray(ans) ? ans : [ans]).flatMap((x) => (x.includes("'") ? APOS.map((c) => x.split("'").join(c)) : [x])))];
function sh(topic: string, difficulty: D, prompt: string, correct: string | string[], explanation: string): SeedQuestion {
  return { type: 'short', topic, difficulty, prompt, correct: variants(correct), explanation };
}

type It = { k: 's'; p: string; r: string; w: [string, string, string]; e: string } | { k: 'h'; p: string; a: string | string[]; e: string };
const S = (p: string, r: string, w: [string, string, string], e: string): It => ({ k: 's', p, r, w, e });
const H = (p: string, a: string | string[], e: string): It => ({ k: 'h', p, a, e });

const LABEL: Record<D, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const MINUTES: Record<D, number> = { 1: 15, 2: 15, 3: 20 };
function practice(topic: string, d: D, items: It[]): SeedTest {
  const questions = items.map((it) => (it.k === 's' ? s(topic, d, it.p, it.r, it.w, it.e) : sh(topic, d, it.p, it.a, it.e)));
  return { exam: 'milliy', subject: 'tarix', kind: 'practice', topic, title: `Mashq: ${topic} (${LABEL[d]})`, minutes: MINUTES[d], sections: [{ title: 'Test', questions }] };
}

const T6 = 'Sovet davri';
const T7 = "Mustaqil O'zbekiston";
const T8 = "Jahon tarixi: qadimgi va o'rta asrlar";
const T9 = 'Jahon tarixi: yangi va eng yangi davr';

/* ───────────────────────── Sovet davri ───────────────────────── */

const t6: SeedTest[] = [
  practice(T6, 1, [
    S("O'zbekiston SSRning dastlabki poytaxti qaysi shahar bo'lgan?", "Samarqand", ["Toshkent", "Buxoro", "Qo'qon"],
      "O'zbekiston SSR tuzilgach, uning poytaxti Samarqand bo'lgan. 1930-yilda poytaxt Toshkentga ko'chirilgan."),
    S("Sovet hokimiyati yakka dehqon xo'jaliklarini birlashtirib tuzgan jamoa xo'jaliklari qanday atalgan?", "kolxozlar", ["vaqflar", "fermer xo'jaliklari", "jamoa ustaxonalari"],
      "Kolxoz — kollektiv (jamoa) xo'jaligi. Ular 1920-yillar oxiri va 1930-yillarda majburiy jamoalashtirish orqali tuzilgan."),
    S("Ikkinchi jahon urushi yillarida O'zbekistonga g'arbiy hududlardan nimalar ko'chirib keltirilgan?", "zavod-fabrikalar va yuz minglab aholi", ["faqat harbiy qismlar", "neft konlari", "dengiz floti"],
      "Urush yillarida yuzlab sanoat korxonalari va ko'plab aholi, jumladan bolalar, O'zbekistonga ko'chirilgan. Ular front uchun mahsulot ishlab chiqarishni davom ettirgan."),
    S("Urush yillarida ko'plab yetim bolalarni asrab olgan toshkentlik temirchi oilasi qaysi?", "Shomahmudovlar oilasi", ["Rashidovlar oilasi", "Yusupovlar oilasi", "Xo'jayevlar oilasi"],
      "Shoahmad Shomahmudov va Bahri Akramova urush yillarida turli millatga mansub yetim bolalarni o'z farzandi qilib olgan. Bu oila xalqimiz mehr-oqibatining ramziga aylangan."),
    S("Sovet davrida O'zbekiston qishloq xo'jaligida qaysi ekin yakkahokim bo'lgan?", "paxta", ["bug'doy", "sholi", "kartoshka"],
      "Sovet davrida O'zbekiston SSSRning asosiy paxta bazasiga aylantirilgan. Paxta yakkahokimligi tuproq va suv resurslariga katta zarar yetkazgan."),
    S("Toshkent metropoliteni qaysi yili ishga tushirilgan?", "1977", ["1966", "1991", "1956"],
      "Toshkent metropoliteni 1977-yilda ochilgan. U O'rta Osiyodagi birinchi metropoliten bo'lgan."),
    S("1937–1938-yillardagi ommaviy qatag'onlar qaysi rahbar davrida bo'lgan?", "Iosif Stalin", ["Vladimir Lenin", "Nikita Xrushchev", "Leonid Brejnev"],
      "1937–1938-yillardagi «katta terror» Stalin hukmronligi davrida bo'lgan. O'zbekistonda ham minglab ziyolilar va rahbarlar qatag'on qilingan."),
    S("1941–1945-yillarda SSSR asosan qaysi davlatga qarshi urush olib borgan?", "fashistlar Germaniyasi", ["Yaponiya", "Buyuk Britaniya", "AQSh"],
      "1941-yil 22 iyunda fashistlar Germaniyasi SSSRga hujum qilgan. Urush 1945-yil may oyida Germaniyaning taslim bo'lishi bilan tugagan."),
    S("1989-yil 21 oktabrda o'zbek tiliga qanday maqom berilgan?", "davlat tili maqomi", ["xalqaro til maqomi", "faqat ilmiy til maqomi", "ikkinchi darajali til maqomi"],
      "1989-yil 21 oktabrda «Davlat tili haqida»gi qonun qabul qilinib, o'zbek tiliga davlat tili maqomi berilgan. Shu kun O'zbek tili bayrami sifatida nishonlanadi."),
    S("SSSR tarkibida O'zbekiston qanday maqomda bo'lgan?", "ittifoqdosh respublika", ["avtonom viloyat", "mustaqil davlat", "general-gubernatorlik"],
      "O'zbekiston SSR 1924–1991-yillarda SSSR tarkibidagi ittifoqdosh respublika bo'lgan. Uning tarkibida esa Qoraqalpog'iston ASSR bo'lgan."),
  ]),
  practice(T6, 2, [
    S("O'zbekiston SSRning poytaxti Toshkentga qaysi yili ko'chirilgan?", "1930", ["1924", "1936", "1941"],
      "1930-yilda O'zbekiston SSR poytaxti Samarqanddan Toshkentga ko'chirilgan."),
    S("O'zbekiston Fanlar akademiyasi qaysi yili tashkil etilgan?", "1943", ["1924", "1957", "1966"],
      "O'zbekiston Fanlar akademiyasi Ikkinchi jahon urushi davrida, 1943-yilda tashkil etilgan."),
    S("1924-yilda O'rta Osiyoda o'tkazilgan qaysi tadbir natijasida O'zbekiston SSR tuzilgan?", "milliy-hududiy chegaralash", ["yer-suv islohoti", "jamoalashtirish", "Hujum harakati"],
      "1924-yilgi milliy-hududiy chegaralash natijasida Turkiston ASSR, Buxoro va Xorazm respublikalari o'rnida yangi respublikalar, jumladan O'zbekiston SSR tuzilgan."),
    S("Buxoro Xalq Sovet Respublikasi hukumatiga rahbarlik qilgan, keyinchalik O'zSSR Xalq Komissarlari Sovetining raisi bo'lgan arbob kim?", "Fayzulla Xo'jayev", ["Akmal Ikromov", "Yo'ldosh Oxunboboyev", "Usmon Yusupov"],
      "Fayzulla Xo'jayev BXSR hukumatini boshqargan, 1925-yildan esa O'zSSR XKS raisi bo'lgan. 1938-yilda u qatag'on qilingan."),
    S("O'zSSR Markaziy Ijroiya Qo'mitasining raisi bo'lgan, xalq orasida «oqsoqol» deb atalgan arbob kim?", "Yo'ldosh Oxunboboyev", ["Fayzulla Xo'jayev", "Sharof Rashidov", "Akmal Ikromov"],
      "Yo'ldosh Oxunboboyev uzoq yillar O'zSSR MIK raisi bo'lgan. Dehqon oilasidan chiqqani uchun xalq uni «oqsoqol» deb atagan."),
    S("Sovet davrida o'zbek yozuvi qaysi yillarda lotin alifbosiga asoslangan?", "1929–1940-yillar", ["1918–1924-yillar", "1940–1956-yillar", "1966–1977-yillar"],
      "1929-yildan o'zbek yozuvi arab alifbosidan lotin alifbosiga o'tkazilgan. 1940-yilda esa kirill alifbosiga o'tilgan."),
    S("«Quloqlarni sinf sifatida tugatish» siyosati qaysi jarayon bilan bog'liq?", "jamoalashtirish (kollektivlashtirish)", ["industrlashtirish", "Hujum harakati", "milliy-hududiy chegaralash"],
      "Jamoalashtirish paytida badavlat dehqonlar «quloq» deb e'lon qilinib, mulki musodara qilingan va ko'pchiligi surgun qilingan."),
    S("1980-yillarda markaz tomonidan O'zbekiston rahbarlari va xodimlariga qarshi uyushtirilgan ommaviy ta'qiblar qanday nom olgan?", "«Paxta ishi» («O'zbeklar ishi»)", ["«Shaxtinsk ishi»", "«Shifokorlar ishi»", "«Leningrad ishi»"],
      "«Paxta ishi» bahonasida minglab kishilar jinoiy javobgarlikka tortilgan. Keyinroq ularning ko'pchiligi oqlangan."),
    S("Farhod GES qaysi daryoda qurilgan?", "Sirdaryo", ["Amudaryo", "Zarafshon", "Chirchiq"],
      "Farhod GES Bekobod yaqinida, Sirdaryoda qurilgan. Uning qurilishi urush yillarida boshlangan."),
    S("1922-yilda tuzilgan ittifoqdosh davlat qanday nomlangan?", "Sovet Sotsialistik Respublikalar Ittifoqi (SSSR)", ["Mustaqil Davlatlar Hamdo'stligi", "Rossiya imperiyasi", "Turkiston ASSR"],
      "SSSR 1922-yil dekabrda tuzilgan. O'zbekiston SSR 1924-yilda tuzilib, uning tarkibiga kirgan."),
  ]),
  practice(T6, 3, [
    S("1924–1929-yillarda O'zbekiston SSR tarkibida avtonom respublika sifatida bo'lgan respublika qaysi?", "Tojikiston ASSR", ["Qoraqalpog'iston ASSR", "Turkmaniston ASSR", "Qirg'iziston ASSR"],
      "Tojikiston ASSR 1924-yilda O'zSSR tarkibida tuzilgan, 1929-yilda esa alohida ittifoqdosh respublikaga aylantirilgan. Qoraqalpog'iston O'zSSR tarkibiga 1936-yilda kirgan."),
    S("1937–1950-yillarda O'zbekiston Kompartiyasi Markaziy Qo'mitasining birinchi kotibi bo'lgan kim?", "Usmon Yusupov", ["Sharof Rashidov", "Akmal Ikromov", "Inomjon Usmonxo'jayev"],
      "Usmon Yusupov qatag'onlardan keyin, 1937-yilda respublika rahbari bo'lgan. Uning davrida Katta Farg'ona kanali qurilgan."),
    S("1938-yilda Fayzulla Xo'jayev bilan bir sud jarayonida ayblanib otib tashlangan O'zbekiston Kompartiyasi rahbari kim?", "Akmal Ikromov", ["Usmon Yusupov", "Yo'ldosh Oxunboboyev", "Sharof Rashidov"],
      "Akmal Ikromov va Fayzulla Xo'jayev 1938-yilda Moskvadagi sud jarayonida ayblanib otib tashlangan. Keyinchalik ular oqlangan."),
    S("Turkiston muxtoriyati hukumatining raislaridan biri bo'lgan arbob kim?", "Mustafo Cho'qay", ["Fayzulla Xo'jayev", "Akmal Ikromov", "Usmon Yusupov"],
      "Mustafo Cho'qay Turkiston muxtoriyati hukumatini boshqargan. Muxtoriyat 1918-yil fevralida qurolli kuch bilan tugatilgan."),
    S("1920-yil sentabrda Buxoroni egallagan Qizil Armiya qo'shinlari qo'mondoni kim?", "Mixail Frunze", ["Mixail Tuxachevskiy", "Lev Trotskiy", "Semyon Budyonniy"],
      "1920-yil sentabrda Frunze boshchiligidagi Qizil Armiya Buxoroni egallagan. Amir Olimxon taxtdan ag'darilgan."),
    S("1920-yillarda o'tkazilgan yer-suv islohotining maqsadi nima edi?", "boylar va yirik yer egalarining yerini olib, kambag'al dehqonlarga taqsimlash", ["vaqf yerlarini kengaytirish", "yerni xususiy mulk sifatida sotish", "paxta maydonlarini qisqartirish"],
      "Yer-suv islohoti (1925–1929) davomida yirik yer egalari va boylarning yerlari musodara qilinib, kam yerli dehqonlarga berilgan."),
    S("1956-yildagi KPSS XX s'ezdida Stalinning shaxsga sig'inishini qoralagan rahbar kim?", "Nikita Xrushchev", ["Leonid Brejnev", "Mixail Gorbachyov", "Georgiy Malenkov"],
      "Xrushchev XX s'ezddagi yopiq ma'ruzasida Stalin qatag'onlarini qoralagan. Shundan keyin ko'plab qatag'on qurbonlari oqlana boshlagan."),
    S("1950–1960-yillarda paxta maydonlarini kengaytirish uchun keng ko'lamda o'zlashtirilgan O'zbekistondagi cho'l qaysi?", "Mirzacho'l", ["Ustyurt platosi", "Betpakdala", "Qoraqum"],
      "Mirzacho'l (Mirzacho'l dashti) Sirdaryo va Jizzax hududida joylashgan. Uni o'zlashtirish uchun kanallar qurilib, yangi shaharlar va sovxozlar barpo etilgan."),
    H("O'zbek yozuvi kirill alifbosiga o'tkazilgan yilni yozing. (Yilni raqam bilan yozing.)", "1940",
      "1940-yilda o'zbek yozuvi lotin alifbosidan kirill alifbosiga o'tkazilgan. 1993-yilda esa yana lotin yozuviga qaytish haqida qonun qabul qilingan."),
    H("SSSR tuzilgan yilni yozing. (Yilni raqam bilan yozing.)", "1922",
      "SSSR 1922-yil 30 dekabrda tuzilgan va 1991-yil dekabrda tarqalgan."),
  ]),
];

/* ───────────────────────── Mustaqil O'zbekiston ───────────────────────── */

const t7: SeedTest[] = [
  practice(T7, 1, [
    S("O'zbekiston Respublikasining Davlat bayrog'i qachon qabul qilingan?", "1991-yil 18-noyabr", ["1992-yil 2-iyul", "1992-yil 10-dekabr", "1991-yil 31-avgust"],
      "Davlat bayrog'i to'g'risidagi qonun 1991-yil 18-noyabrda qabul qilingan. Bayroq mustaqil davlatning birinchi ramzi bo'lgan."),
    S("O'zbekiston Davlat madhiyasi so'zlarining muallifi kim?", "Abdulla Oripov", ["Erkin Vohidov", "G'afur G'ulom", "Muhammad Yusuf"],
      "Madhiya so'zlarini O'zbekiston xalq shoiri Abdulla Oripov yozgan. Musiqasi Mutal Burhonovga tegishli."),
    S("O'zbekiston Birlashgan Millatlar Tashkilotiga qachon a'zo bo'lgan?", "1992-yil 2-mart", ["1991-yil 1-sentabr", "1993-yil 1-iyul", "1995-yil 8-dekabr"],
      "O'zbekiston 1992-yil 2-martda BMTga a'zo bo'lgan. Bu mustaqil davlatning xalqaro e'tirofi edi."),
    S("O'zbekistonda Vatan himoyachilari kuni qachon nishonlanadi?", "14-yanvar", ["9-may", "1-oktabr", "8-dekabr"],
      "1992-yil 14-yanvarda O'zbekiston Qurolli Kuchlari tashkil etilgan. Shu kun Vatan himoyachilari kuni sifatida nishonlanadi."),
    S("O'zbekiston Respublikasi tarkibida nechta viloyat bor?", "12", ["10", "13", "14"],
      "O'zbekiston tarkibida Qoraqalpog'iston Respublikasi, 12 ta viloyat va Toshkent shahri bor."),
    S("O'zbekiston Davlat bayrog'ida nechta yulduz tasvirlangan?", "12", ["7", "14", "15"],
      "Bayroqdagi o'n ikki yulduz yil oylarini va ezgu orzularni ramziy ifodalaydi."),
    S("O'zbek tili bayrami qachon nishonlanadi?", "21-oktabr", ["31-avgust", "8-dekabr", "1-oktabr"],
      "1989-yil 21-oktabrda o'zbek tiliga davlat tili maqomi berilgan. Shu sababli 21-oktabr O'zbek tili bayrami kuni hisoblanadi."),
    S("O'zbekiston Respublikasining Davlat gerbi qachon qabul qilingan?", "1992-yil 2-iyul", ["1991-yil 18-noyabr", "1992-yil 10-dekabr", "1993-yil 1-iyul"],
      "Davlat gerbi to'g'risidagi qonun 1992-yil 2-iyulda qabul qilingan."),
    S("O'zbekiston Davlat gerbida tasvirlangan afsonaviy qush qaysi?", "Humo", ["Semurg'", "Burgut", "Qaqnus"],
      "Gerbda qanotlarini yoygan Humo qushi tasvirlangan. U baxt va erksevarlik ramzi hisoblanadi."),
    S("Toshkent shahri ISESCO tomonidan qanday unvon bilan e'lon qilingan?", "Islom madaniyati poytaxti", ["Olimpiya poytaxti", "Yevropa madaniyat poytaxti", "Jahon kitob poytaxti"],
      "Toshkent Islom ta'lim, fan va madaniyat tashkiloti (ISESCO) tomonidan Islom madaniyati poytaxti deb e'lon qilingan."),
  ]),
  practice(T7, 2, [
    S("O'zbekiston Davlat madhiyasi musiqasining muallifi kim?", "Mutal Burhonov", ["Yunus Rajabiy", "To'xtasin Jalilov", "Doni Zokirov"],
      "Davlat madhiyasi musiqasini bastakor Mutal Burhonov yozgan, so'zlari esa Abdulla Oripovniki."),
    S("O'zbekiston Davlat madhiyasi qachon qabul qilingan?", "1992-yil 10-dekabr", ["1991-yil 18-noyabr", "1992-yil 2-iyul", "1992-yil 8-dekabr"],
      "Davlat madhiyasi to'g'risidagi qonun 1992-yil 10-dekabrda, Konstitutsiyadan ikki kun keyin qabul qilingan."),
    S("Mustaqil Davlatlar Hamdo'stligini (MDH) kengaytirish to'g'risidagi Olmaota deklaratsiyasi qachon imzolangan?", "1991-yil 21-dekabr", ["1991-yil 31-avgust", "1992-yil 2-mart", "1990-yil 20-iyun"],
      "1991-yil 21-dekabrda Olmaotada O'zbekiston va boshqa respublikalar MDHga qo'shilish haqidagi deklaratsiyani imzolagan."),
    S("Ikki palatali Oliy Majlis qaysi referendum natijasida joriy etilgan?", "2002-yil 27-yanvar referendumi", ["1991-yil 29-dekabr referendumi", "1995-yil 26-mart referendumi", "2023-yil 30-aprel referendumi"],
      "2002-yil 27-yanvardagi referendumda ikki palatali parlament tuzish qo'llab-quvvatlangan. Ikki palatali Oliy Majlis 2005-yildan ishlay boshlagan."),
    S("Oliy Majlis Qonunchilik palatasi nechta deputatdan iborat?", "150", ["100", "120", "250"],
      "Qonunchilik palatasi 150 deputatdan iborat. Yuqori palata — Senat."),
    S("2022-yil sentabrda Shanxay hamkorlik tashkilotining sammiti qaysi shaharda bo'lib o'tgan?", "Samarqand", ["Toshkent", "Buxoro", "Xiva"],
      "ShHT davlat rahbarlari kengashining sammiti 2022-yil sentabrda Samarqandda o'tkazilgan."),
    S("2022–2026-yillarga mo'ljallangan strategiya qanday nomlanadi?", "Yangi O'zbekistonning taraqqiyot strategiyasi", ["Harakatlar strategiyasi", "Kadrlar tayyorlash milliy dasturi", "Obod qishloq dasturi"],
      "Yangi O'zbekistonning 2022–2026-yillarga mo'ljallangan taraqqiyot strategiyasi 2017–2021-yillardagi Harakatlar strategiyasining davomi sifatida qabul qilingan."),
    S("1990-yil 20-iyunda O'zbekiston SSR Oliy Kengashi qanday hujjat qabul qilgan?", "Mustaqillik deklaratsiyasi", ["Davlat mustaqilligi asoslari to'g'risidagi qonun", "Konstitutsiya", "Davlat tili haqidagi qonun"],
      "1990-yil 20-iyunda Mustaqillik deklaratsiyasi qabul qilingan. Davlat mustaqilligi esa 1991-yil 31-avgustda e'lon qilingan."),
    S("O'zbekiston Turkiy tilli davlatlar hamkorlik kengashiga (hozirgi Turkiy davlatlar tashkiloti) qaysi yili a'zo bo'lgan?", "2019", ["1992", "2009", "2023"],
      "O'zbekiston 2019-yilda Boku sammitida Turkiy kengashning to'laqonli a'zosi bo'lgan. 2021-yilda tashkilot Turkiy davlatlar tashkiloti deb qayta nomlangan."),
    S("Quyidagi tashkilotlardan qaysi biriga O'zbekiston a'zo emas?", "NATO", ["BMT", "ShHT", "MDH"],
      "O'zbekiston BMT, ShHT va MDHga a'zo. NATO bilan esa faqat hamkorlik dasturlari doirasida aloqa qiladi."),
  ]),
  practice(T7, 3, [
    S("Yangi tahrirdagi Konstitutsiya qaysi kundan kuchga kirgan?", "2023-yil 1-may", ["2023-yil 30-aprel", "2023-yil 8-dekabr", "2024-yil 1-yanvar"],
      "Referendum 2023-yil 30-aprelda bo'lib o'tgan, yangi tahrirdagi Konstitutsiya esa 2023-yil 1-maydan kuchga kirgan."),
    S("Yangi tahrirdagi Konstitutsiyaga ko'ra Senat nechta a'zodan iborat?", "65", ["100", "150", "56"],
      "Senatga Qoraqalpog'iston, viloyatlar va Toshkent shahridan to'rttadan a'zo saylanadi, yana to'qqiz nafarini Prezident tayinlaydi: jami 65 nafar."),
    S("Toshkentda joylashgan Shanxay hamkorlik tashkilotining doimiy organi qaysi?", "Mintaqaviy aksilterror tuzilmasi (MATT) ijroiya qo'mitasi", ["ShHT Kotibiyati", "MDH Ijroiya qo'mitasi", "Yevroosiyo iqtisodiy komissiyasi"],
      "ShHTning ikki doimiy organi bor: Pekindagi Kotibiyat va Toshkentdagi Mintaqaviy aksilterror tuzilmasi ijroiya qo'mitasi."),
    S("Mustaqil O'zbekiston Oliy Majlisiga birinchi saylovlar qaysi yili bo'lib o'tgan?", "1994", ["1991", "1992", "1999"],
      "Oliy Majlisga birinchi saylovlar 1994-yil dekabrda o'tkazilgan. Bu yangi Konstitutsiya asosidagi birinchi parlament saylovi edi."),
    S("Amir Temur tavalludining 660 yilligi munosabati bilan Toshkentda Temuriylar tarixi davlat muzeyi qaysi yili ochilgan?", "1996", ["1991", "2000", "2007"],
      "Amir Temur 1336-yilda tug'ilgan, 660 yilligi 1996-yilda keng nishonlangan va shu yili Temuriylar tarixi davlat muzeyi ochilgan."),
    S("1991-yil 31-avgustda Oliy Kengashning navbatdan tashqari sessiyasida qanday hujjat qabul qilingan?", "«O'zbekiston Respublikasining davlat mustaqilligi asoslari to'g'risida»gi Konstitutsiyaviy qonun", ["Mustaqillik deklaratsiyasi", "O'zbekiston Respublikasi Konstitutsiyasi", "«Davlat tili haqida»gi qonun"],
      "1991-yil 31-avgustda davlat mustaqilligi e'lon qilinib, uning asoslari to'g'risidagi Konstitutsiyaviy qonun qabul qilingan."),
    S("Yangi tahrirdagi Konstitutsiyaning 1-moddasiga ko'ra O'zbekiston qanday davlat?", "suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat", ["federativ monarxiya", "konfederativ respublika", "diniy davlat"],
      "Konstitutsiyaning 1-moddasida O'zbekiston boshqaruvning respublika shakliga ega suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat deb belgilangan."),
    S("Yangi tahrirdagi Konstitutsiyaga ko'ra Senatning to'qqiz nafar a'zosini kim tayinlaydi?", "O'zbekiston Respublikasi Prezidenti", ["Qonunchilik palatasi", "Konstitutsiyaviy sud", "Vazirlar Mahkamasi"],
      "Senat a'zolarining asosiy qismi hududlardan saylanadi, to'qqiz nafari esa fan, san'at va boshqa sohalarda katta tajribaga ega fuqarolar orasidan Prezident tomonidan tayinlanadi."),
    H("Kadrlar tayyorlash milliy dasturi qabul qilingan yilni yozing. (Yilni raqam bilan yozing.)", "1997",
      "Kadrlar tayyorlash milliy dasturi 1997-yil avgustda qabul qilingan. U ta'lim tizimini tubdan isloh qilishga qaratilgan edi."),
    H("Toshkent Islom madaniyati poytaxti deb e'lon qilingan yilni yozing. (Yilni raqam bilan yozing.)", "2007",
      "ISESCO 2007-yilda Toshkentni Islom madaniyati poytaxti deb e'lon qilgan."),
  ]),
];

/* ───────────────────────── Jahon tarixi: qadimgi va o'rta asrlar ───────────────────────── */

const t8: SeedTest[] = [
  practice(T8, 1, [
    S("Mixxat yozuvini ixtiro qilgan qadimgi xalq qaysi?", "shumerlar", ["misrliklar", "finikiyaliklar", "rimliklar"],
      "Mixxat yozuvi Mesopotamiyada shumerlar tomonidan yaratilgan. Belgilar loy taxtachalarga uchi o'tkir tayoqcha bilan bosib yozilgan."),
    S("Qadimgi Misr yozuvi qanday nomlanadi?", "iyerogliflar", ["mixxat", "runa yozuvi", "kirill yozuvi"],
      "Qadimgi misrliklar iyeroglif yozuvidan foydalangan. Uni XIX asrda fransuz olimi Shampolyon o'qishga muvaffaq bo'lgan."),
    S("Buddaviylik dini qaysi mamlakatda vujudga kelgan?", "Hindiston", ["Xitoy", "Yaponiya", "Eron"],
      "Buddaviylik mil. avv. VI–V asrlarda Hindistonda vujudga kelgan. Uning asoschisi Siddxartha Gautama (Budda)."),
    S("Qog'oz birinchi bo'lib qaysi mamlakatda ixtiro qilingan?", "Xitoy", ["Misr", "Yunoniston", "Hindiston"],
      "Qog'oz Xitoyda ixtiro qilingan. Keyinchalik u Samarqand orqali musulmon Sharqi va Yevropaga tarqalgan."),
    S("Rim imperiyasining birinchi imperatori kim?", "Oktavian Avgust", ["Yuliy Sezar", "Neron", "Konstantin"],
      "Oktavian mil. avv. 27-yilda «Avgust» unvonini olib, birinchi Rim imperatori bo'lgan. Yuliy Sezar esa diktator bo'lgan, imperator emas."),
    S("Vizantiya imperiyasining poytaxti qaysi shahar edi?", "Konstantinopol", ["Rim", "Afina", "Iskandariya"],
      "Vizantiya (Sharqiy Rim) imperiyasining poytaxti Konstantinopol bo'lgan. 1453-yilda uni Usmonli turklari egallagan."),
    S("Islom dini qaysi yarimorolda vujudga kelgan?", "Arabiston yarimorolida", ["Bolqon yarimorolida", "Hindiston yarimorolida", "Kichik Osiyo yarimorolida"],
      "Islom VII asr boshida Arabiston yarimorolida, Makka va Madina shaharlarida vujudga kelgan."),
    S("Qadimgi Yunonistonda shahar-davlatlar qanday atalgan?", "polislar", ["nomlar", "satrapiyalar", "provinsiyalar"],
      "Polis — qadimgi Yunonistondagi shahar-davlat. Eng mashhur polislar Afina va Sparta bo'lgan."),
    S("Chingizxon qurultoyda buyuk xon deb e'lon qilingan yil qaysi?", "1206", ["1219", "1240", "1162"],
      "1206-yilda Onon daryosi bo'yidagi qurultoyda Temuchin Chingizxon deb e'lon qilingan va Mo'g'ul davlati tuzilgan."),
    S("Kiyev Rusi xristianlikni qaysi knyaz davrida qabul qilgan?", "Vladimir", ["Yaroslav Donishmand", "Oleg", "Ivan Grozniy"],
      "Knyaz Vladimir 988-yilda xristianlikni (pravoslavlikni) Kiyev Rusining davlat dini qilib qabul qilgan."),
  ]),
  practice(T8, 2, [
    S("Mil. avv. 490-yilda yunonlar forslar ustidan g'alaba qozongan mashhur jang qaysi?", "Marafon jangi", ["Gavgamela jangi", "Kanna jangi", "Puatye jangi"],
      "Marafon jangida afinaliklar Ahamoniylar qo'shinini yenggan. Bu jang yunon-fors urushlarining mashhur voqealaridan biri."),
    S("Aleksandr Makedonskiy Doro III ni hal qiluvchi mag'lubiyatga uchratgan mil. avv. 331-yilgi jang qaysi?", "Gavgamela jangi", ["Marafon jangi", "Salamin jangi", "Fermopil jangi"],
      "Gavgamela jangidan keyin Ahamoniylar davlati amalda qulagan. Aleksandr Bobil, Suza va Persepolni egallagan."),
    S("Umaviylar xalifaligining poytaxti qaysi shahar edi?", "Damashq", ["Bag'dod", "Madina", "Qohira"],
      "Umaviylar (661–750) Damashqni poytaxt qilgan. Abbosiylar esa Bag'dodni qurib, poytaxtni u yerga ko'chirgan."),
    S("843-yildagi Verden shartnomasi natijasida nima sodir bo'lgan?", "Karl Buyuk imperiyasi uch qismga bo'lingan", ["Rim imperiyasi ikkiga bo'lingan", "Angliya va Fransiya urushi tugagan", "Konstantinopol turklarga topshirilgan"],
      "Verden shartnomasiga ko'ra Karl Buyukning nevaralari imperiyani uchga bo'lishgan. Bu kelajakdagi Fransiya, Germaniya va Italiya hududlariga asos bo'lgan."),
    S("Yuz yillik urushda Orlean qamalini olib tashlashga yordam bergan fransuz qahramoni kim?", "Janna d'Ark", ["Ekaterina Medichi", "Mariya Antuanetta", "Jozefina Bogarne"],
      "Janna d'Ark 1429-yilda Orleanni inglizlar qamalidan ozod qilishda qatnashgan. U Fransiyaning milliy qahramoniga aylangan."),
    S("XIV asr o'rtalarida Yevropa aholisining katta qismini qirib yuborgan epidemiya qanday nomlangan?", "«Qora o'lim» (o'lat)", ["ispan grippi", "chechak", "sil (tuberkulyoz)"],
      "«Qora o'lim» 1347–1351-yillarda Yevropada tarqalgan o'lat epidemiyasi. U aholining taxminan uchdan bir qismini qirib yuborgan."),
    S("Yevropada kitob bosish dastgohini ixtiro qilgan kim?", "Iogann Gutenberg", ["Leonardo da Vinchi", "Galileo Galiley", "Martin Lyuter"],
      "Iogann Gutenberg XV asr o'rtalarida Germaniyada harflarni terib bosish usulini yaratgan. Bu bilimlarning tez tarqalishiga yordam bergan."),
    S("Feodal jamiyatda senyordan yer-mulk olib, unga harbiy xizmat qilgan shaxs qanday atalgan?", "vassal", ["senyor", "qul", "plebey"],
      "Vassal senyordan len (feod) olib, uning evaziga harbiy xizmat qilgan. Bu munosabatlar feodal ierarxiyani tashkil etgan."),
    S("Yustinian I qaysi davlatning imperatori bo'lgan?", "Vizantiya", ["Franklar davlati", "Muqaddas Rim imperiyasi", "Usmonli davlati"],
      "Yustinian I VI asrda Vizantiyani boshqargan. Uning davrida Rim huquqi to'plami tuzilgan va Konstantinopolda Avliyo Sofiya ibodatxonasi qurilgan."),
    S("Mayya, atsteklar va inklar sivilizatsiyalari qaysi qit'ada joylashgan?", "Amerika", ["Afrika", "Avstraliya", "Osiyo"],
      "Mayya va atsteklar Markaziy Amerikada, inklar Janubiy Amerikada yashagan. Ularning davlatlari XVI asrda ispanlar tomonidan bosib olingan."),
  ]),
  practice(T8, 3, [
    S("G'arbiy Rim imperiyasining so'nggi imperatorini 476-yilda taxtdan tushirgan german sarkardasi kim?", "Odoakr", ["Alarix", "Attila", "Xlodvig"],
      "476-yilda Odoakr so'nggi imperator Romul Avgustulni taxtdan tushirgan. Bu sana G'arbiy Rim imperiyasining qulashi deb hisoblanadi."),
    S("Franklar davlatiga asos solgan va xristianlikni qabul qilgan qirol kim?", "Xlodvig", ["Karl Martell", "Pipin Pakana", "Otton I"],
      "Xlodvig V asr oxirida franklarni birlashtirib, Merovinglar davlatiga asos solgan. U xristianlikni qabul qilib, cherkov qo'llab-quvvatlashiga erishgan."),
    S("732-yildagi Puatye jangida arablarning Yevropaga yurishini to'xtatgan frank sarkardasi kim?", "Karl Martell", ["Karl Buyuk", "Xlodvig", "Pipin Pakana"],
      "Karl Martell 732-yilda Puatye yaqinida arab qo'shinini yenggan. U Karl Buyukning bobosi bo'lgan."),
    S("962-yilda Rimda imperator toji kiyib, Muqaddas Rim imperiyasiga asos solgan german qiroli kim?", "Otton I", ["Fridrix Barbarossa", "Karl Buyuk", "Genrix IV"],
      "Otton I 962-yilda Rimda imperator deb tojlangan. Shu tariqa Muqaddas Rim imperiyasi vujudga kelgan."),
    S("1066-yildagi Gastings jangidan keyin Angliyani bosib olgan normand gersogi kim?", "Vilgelm Bosqinchi", ["Richard Sherdil", "Ioann Yersiz", "Eduard III"],
      "Normandiya gersogi Vilgelm 1066-yilda Gastings jangida ingliz qiroli Garoldni yengib, Angliya qiroli bo'lgan."),
    S("Qadimgi Hindistonda jamiyatning to'rtta asosiy toifasi qanday atalgan?", "varnalar", ["polislar", "nomlar", "senatlar"],
      "Qadimgi Hindiston jamiyati to'rt varnaga bo'lingan: braxmanlar, kshatriylar, vayshiylar va shudralar."),
    S("Mil. avv. II asrda Buyuk ipak yo'lining ochilishiga sabab bo'lgan Xitoy imperiyasi qaysi?", "Xan imperiyasi", ["Tan imperiyasi", "Min imperiyasi", "Yuan imperiyasi"],
      "Xan imperiyasi davrida Chjan Szyan elchiligi G'arbiy o'lkalarga yo'l ochgan. Shundan keyin Xitoy va O'rta Osiyo o'rtasida muntazam savdo yo'lga qo'yilgan."),
    S("Yevropadagi eng qadimgi universitetlardan biri hisoblangan Bolonya universiteti qaysi mamlakatda joylashgan?", "Italiya", ["Fransiya", "Angliya", "Ispaniya"],
      "Bolonya universiteti XI asr oxirida Italiyada tashkil topgan. U ayniqsa huquqshunoslik maktabi bilan mashhur bo'lgan."),
    H("Kiyev Rusi xristianlikni qabul qilgan yilni yozing. (Yilni raqam bilan yozing.)", "988",
      "988-yilda knyaz Vladimir xristianlikni Kiyev Rusining davlat dini sifatida qabul qilgan."),
    H("Rus knyazliklari Kulikovo jangida Oltin O'rda qo'shinini yenggan yilni yozing. (Yilni raqam bilan yozing.)", "1380",
      "1380-yilda knyaz Dmitriy Donskoy Kulikovo maydonida Mamay qo'shinini yenggan. Bu Oltin O'rda zulmidan qutulish yo'lidagi muhim qadam bo'lgan."),
  ]),
];

/* ───────────────────────── Jahon tarixi: yangi va eng yangi davr ───────────────────────── */

const t9: SeedTest[] = [
  practice(T9, 1, [
    S("Sanoat inqilobi birinchi bo'lib qaysi mamlakatda boshlangan?", "Angliya", ["Fransiya", "Rossiya", "Ispaniya"],
      "Sanoat inqilobi XVIII asrning ikkinchi yarmida Angliyada boshlangan. Qo'l mehnati o'rnini mashinalar egallay boshlagan."),
    S("AQShning birinchi prezidenti kim?", "Jorj Vashington", ["Avraam Linkoln", "Tomas Jefferson", "Franklin Ruzvelt"],
      "Jorj Vashington mustaqillik urushida qo'mondon bo'lgan va 1789-yilda AQShning birinchi prezidenti etib saylangan."),
    S("Birinchi jahon urushining boshlanishiga bahona bo'lgan suiqasd qaysi shaharda sodir bo'lgan?", "Sarayevo", ["Vena", "Berlin", "Parij"],
      "1914-yil iyunida Sarayevoda Avstriya-Vengriya taxt vorisi Frans Ferdinand o'ldirilgan. Bu Birinchi jahon urushiga bahona bo'lgan."),
    S("Ikkinchi jahon urushida Yaponiyaning qaysi shaharlariga atom bombasi tashlangan?", "Xirosima va Nagasaki", ["Tokio va Osaka", "Kioto va Iokogama", "Kobe va Nagoya"],
      "1945-yil avgustida AQSh Xirosima va Nagasakiga atom bombalarini tashlagan. Tez orada Yaponiya taslim bo'lgan."),
    S("Shimoliy Atlantika shartnomasi tashkiloti (NATO) qaysi yili tuzilgan?", "1949", ["1945", "1955", "1991"],
      "NATO 1949-yilda AQSh, Kanada va G'arbiy Yevropa davlatlari tomonidan tuzilgan harbiy-siyosiy ittifoq."),
    S("Oyga birinchi bo'lib qadam qo'ygan inson kim?", "Nil Armstrong", ["Yuriy Gagarin", "Bazz Oldrin", "Aleksey Leonov"],
      "1969-yil iyulida «Apollon-11» ekspeditsiyasi a'zosi Nil Armstrong Oyga birinchi bo'lib qadam qo'ygan. Undan keyin Bazz Oldrin tushgan."),
    S("Napoleon Bonapart qaysi mamlakatning imperatori bo'lgan?", "Fransiya", ["Italiya", "Ispaniya", "Avstriya"],
      "Napoleon Bonapart 1804-yilda Fransiya imperatori deb e'lon qilingan."),
    S("Inson huquqlari umumjahon deklaratsiyasi qachon qabul qilingan?", "1948-yil 10-dekabr", ["1945-yil 24-oktabr", "1789-yil 26-avgust", "1966-yil 16-dekabr"],
      "Inson huquqlari umumjahon deklaratsiyasi BMT Bosh Assambleyasi tomonidan 1948-yil 10-dekabrda qabul qilingan."),
    S("Germaniya qaysi yili qayta birlashgan?", "1990", ["1989", "1945", "1961"],
      "Berlin devori 1989-yilda qulagan, Germaniyaning qayta birlashuvi esa 1990-yil oktabrda amalga oshgan."),
    S("Rossiyada krepostnoylik huquqi qaysi yili bekor qilingan?", "1861", ["1812", "1905", "1917"],
      "Imperator Aleksandr II 1861-yilda krepostnoylik huquqini bekor qilgan."),
  ]),
  practice(T9, 2, [
    S("1871-yilda Germaniyani birlashtirishga rahbarlik qilgan «temir kansler» kim?", "Otto fon Bismark", ["Vilgelm II", "Konrad Adenauer", "Fridrix II"],
      "Otto fon Bismark Prussiya boshchiligida nemis yerlarini «temir va qon» siyosati bilan birlashtirgan. 1871-yilda Germaniya imperiyasi e'lon qilingan."),
    S("1868-yilda Yaponiyada boshlangan modernizatsiya islohotlari qanday nomlanadi?", "Meydzi islohotlari", ["Tayka islohotlari", "Tanzimat islohotlari", "Stolipin islohotlari"],
      "Meydzi islohotlari Yaponiyani qisqa vaqtda zamonaviy sanoat davlatiga aylantirgan. Tanzimat esa Usmonli imperiyasidagi islohotlar edi."),
    S("AQShda 1861–1865-yillardagi Fuqarolar urushi davrida prezident bo'lgan kim?", "Avraam Linkoln", ["Jorj Vashington", "Tomas Jefferson", "Teodor Ruzvelt"],
      "Avraam Linkoln Fuqarolar urushida Shimol shtatlariga rahbarlik qilgan va qullikni bekor qilish uchun kurashgan."),
    S("Birinchi jahon urushidan keyin Germaniya bilan 1919-yilda tuzilgan tinchlik shartnomasi qaysi?", "Versal shartnomasi", ["Brest shartnomasi", "Vestfaliya shartnomasi", "Potsdam shartnomasi"],
      "Versal shartnomasiga ko'ra Germaniya hududlarining bir qismidan va mustamlakalaridan ajralgan, katta tovon to'lashga majbur bo'lgan."),
    S("Ikkinchi jahon urushida burilish yasagan Stalingrad jangi qachon bo'lgan?", "1942–1943-yillarda", ["1939–1940-yillarda", "1944–1945-yillarda", "1941-yil yozida"],
      "Stalingrad jangi 1942-yil iyulidan 1943-yil fevraligacha davom etgan. Nemis qo'shinlarining mag'lubiyati urushda tub burilish yasagan."),
    S("1944-yil iyunida ittifoqchilar qo'shinlari qayerga desant tushirib, ikkinchi frontni ochgan?", "Normandiyaga (Fransiya)", ["Sitsiliyaga (Italiya)", "Norvegiyaga", "Gretsiyaga"],
      "1944-yil 6 iyunda AQSh, Buyuk Britaniya va Kanada qo'shinlari Normandiyaga tushgan. Shu tariqa G'arbiy Yevropada ikkinchi front ochilgan."),
    S("1962-yilgi Karib inqirozi qaysi davlatlar o'rtasida bo'lgan?", "AQSh va SSSR", ["Buyuk Britaniya va Fransiya", "Xitoy va Hindiston", "Germaniya va Polsha"],
      "Karib inqirozi SSSRning Kubaga raketalar joylashtirishi sababli kelib chiqqan. Dunyo yadro urushi yoqasiga kelib qolgan."),
    S("Hindiston qaysi yili mustaqillikka erishgan?", "1947", ["1945", "1950", "1961"],
      "Hindiston 1947-yil avgustida Buyuk Britaniyadan mustaqillikka erishgan. Mustaqillik harakatining yetakchilaridan biri Maxatma Gandi bo'lgan."),
    S("Xitoy Xalq Respublikasi qaysi yili e'lon qilingan?", "1949", ["1911", "1945", "1966"],
      "1949-yil 1 oktabrda Pekinda Xitoy Xalq Respublikasi e'lon qilingan. 1911-yilda esa Sinxay inqilobi natijasida monarxiya ag'darilgan."),
    S("1814–1815-yillarda Napoleon urushlaridan keyin Yevropa tartibini belgilagan anjuman qaysi?", "Vena kongressi", ["Yalta konferensiyasi", "Berlin kongressi", "Parij tinchlik konferensiyasi"],
      "Vena kongressida Yevropa davlatlari Napoleon imperiyasi qulagandan keyingi chegaralarni va kuchlar muvozanatini belgilagan."),
  ]),
  practice(T9, 3, [
    S("1789-yil avgustda Fransiyada qabul qilingan hujjat qaysi?", "Inson va fuqaro huquqlari deklaratsiyasi", ["Mustaqillik deklaratsiyasi", "Huquqlar to'g'risidagi bill", "Napoleon kodeksi"],
      "Inson va fuqaro huquqlari deklaratsiyasi Fransuz inqilobining asosiy hujjatlaridan biri. Unda erkinlik va qonun oldida tenglik e'lon qilingan."),
    S("XVII asrdagi Angliya inqilobi davrida «lord-protektor» bo'lgan arbob kim?", "Oliver Kromvel", ["Jon Lokk", "Vilgelm Oranskiy", "Maksimilian Robespyer"],
      "Oliver Kromvel parlament armiyasini boshqargan, qirol Karl I qatl etilgach, Angliyaning «lord-protektori» bo'lgan."),
    S("1648-yilda O'ttiz yillik urushni tugatgan tinchlik qanday nomlanadi?", "Vestfaliya tinchligi", ["Utrext tinchligi", "Versal tinchligi", "Vena tinchligi"],
      "Vestfaliya tinchligi O'ttiz yillik urushga yakun yasagan. U zamonaviy suveren davlatlar tizimining asosi hisoblanadi."),
    S("Yevropa Ittifoqini tashkil etgan shartnoma 1992-yilda qaysi shaharda imzolangan?", "Maastrixt", ["Rim", "Lissabon", "Bryussel"],
      "1992-yilda Niderlandiyaning Maastrixt shahrida imzolangan shartnoma asosida Yevropa Ittifoqi tuzilgan."),
    S("1945-yil fevralida SSSR, AQSh va Buyuk Britaniya rahbarlari urushdan keyingi dunyo tuzilishini muhokama qilgan konferensiya qaysi?", "Yalta konferensiyasi", ["Tehron konferensiyasi", "Potsdam konferensiyasi", "Myunxen kelishuvi"],
      "Yalta (Qrim) konferensiyasida Stalin, Ruzvelt va Cherchill Germaniyani bosib olish zonalari va BMTni tuzish masalalarini kelishib olgan."),
    S("1955-yilda SSSR boshchiligida tuzilgan harbiy-siyosiy ittifoq qaysi?", "Varshava shartnomasi tashkiloti", ["NATO", "SEATO", "Millatlar Ligasi"],
      "Varshava shartnomasi tashkiloti NATOga qarshi muvozanat sifatida tuzilgan va 1991-yilda tarqatib yuborilgan."),
    S("1929-yilda boshlangan jahon iqtisodiy inqirozi qanday nomlangan?", "Buyuk depressiya", ["Neft inqirozi", "Lola maniyasi", "Osiyo moliyaviy inqirozi"],
      "Buyuk depressiya 1929-yil oktabrda Nyu-York birjasining qulashi bilan boshlangan. U ko'plab mamlakatlarda ommaviy ishsizlikka olib kelgan."),
    S("Ikkinchi jahon urushidan keyin AQShning G'arbiy Yevropani tiklash uchun iqtisodiy yordam dasturi qanday nomlangan?", "Marshall rejasi", ["Daues rejasi", "Shliffen rejasi", "Barbarossa rejasi"],
      "Marshall rejasi davlat kotibi Jorj Marshall nomi bilan atalgan. U orqali G'arbiy Yevropa davlatlariga katta iqtisodiy yordam ko'rsatilgan."),
    H("Berlin devori qurilgan yilni yozing. (Yilni raqam bilan yozing.)", "1961",
      "Berlin devori 1961-yilda qurilgan va 1989-yil noyabrda qulagan. U Sovuq urushning ramziga aylangan."),
    H("Napoleonning Rossiyaga yurishi bo'lgan yilni yozing. (Yilni raqam bilan yozing.)", "1812",
      "1812-yilda Napoleon Rossiyaga bostirib kirgan va Moskvani egallagan, ammo oxir-oqibat qo'shinining asosiy qismini yo'qotib chekingan."),
  ]),
];

const tests: SeedTest[] = [...t6, ...t7, ...t8, ...t9];

export default tests;
