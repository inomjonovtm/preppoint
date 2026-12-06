/**
 * Milliy sertifikat — Ona tili va adabiyot: to'liq mocklar (45 topshiriq, 180 daqiqa).
 * Tuzilish (docs/EXAM_FORMATS.md §3.2): 1–2 imlo, 3–4 leksika, 5–6 uslubiyat, 7–11 grammatika, 12 tinish belgilari,
 * 13–17 adabiyot nazariyasi va tarixi, 18–32 o'qib tushunish (3 matn × 5), 33–35 moslash, 36–44 ochiq a/b,
 * 45 — insho («Yozma savodxonlik», 12 mezon × 2 = 24 ball).
 * Barcha savollar va matnlar PrepPoint uchun original yozilgan (mumtoz she'riy parchalar — mualliflik muddati o'tgan).
 */
import type { SeedQuestion, SeedTest } from '../types';

type D = 1 | 2 | 3;

const FON = 'Fonetika va imlo';
const LEK = 'Leksikologiya';
const SOZ = "So'z yasalishi";
const MOR = 'Morfologiya';
const SIN = 'Sintaksis';
const TIN = 'Tinish belgilari';
const USL = 'Uslubiyat';
const MUM = 'Mumtoz adabiyot';
const XX = "XX asr o'zbek adabiyoti";
const NAZ = 'Adabiyot nazariyasi';

const POS = [0, 1, 2, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0];
let qi = 0;

/** Y-1: to'g'ri javob + 3 chalg'ituvchi; to'g'ri variant o'rni POS bo'yicha aylanadi (harflar teng taqsimlanadi). */
function s(topic: string, difficulty: D, prompt: string, right: string, wrong: [string, string, string], explanation: string): SeedQuestion {
  const p = POS[qi++ % POS.length];
  const options = [...wrong];
  options.splice(p, 0, right);
  return { type: 'single', topic, difficulty, prompt, options, correct: 'abcd'[p], explanation };
}

/** Qisqa javob: apostrof shakllari (o', g', tutuq belgisi) ham qabul qilinadi. */
const APOS = ["'", 'ʻ', '’', 'ʼ', '`'];
const variants = (ans: string | string[]) =>
  [...new Set((Array.isArray(ans) ? ans : [ans]).flatMap((x) => (x.includes("'") ? APOS.map((c) => x.split("'").join(c)) : [x])))];

function sh(topic: string, difficulty: D, prompt: string, correct: string | string[], explanation: string, sub?: 'a' | 'b'): SeedQuestion {
  return { type: 'short', topic, difficulty, prompt, correct: variants(correct), explanation, ...(sub ? { sub } : {}) };
}

/** Ochiq a/b topshiriq: umumiy shart ikkala qismga ham yoziladi (har qism mustaqil o'qiladi). */
function ab(topic: string, difficulty: D, stem: string, a: [string, string | string[], string], b: [string, string | string[], string]): SeedQuestion[] {
  return [sh(topic, difficulty, `${stem}\n\na) ${a[0]}`, a[1], a[2], 'a'), sh(topic, difficulty, `${stem}\n\nb) ${b[0]}`, b[1], b[2], 'b')];
}

function match(topic: string, difficulty: D, prompt: string, left: string[], right: string[], correct: Record<string, string>, explanation: string): SeedQuestion {
  return { type: 'matching', topic, difficulty, prompt, options: { left, right }, correct, explanation };
}

const RUBRIC = [
  '**Baholash mezonlari (jami 24 ball: 12 mezon × 0 / 0,5 / 1 / 1,5 / 2 ball).**',
  "1. Topshiriq bajarilishi (3 mezon): publitsistik uslubga muvofiqlik; ikkala qarash va o'z fikringiz bayon qilingan; har ikki qarash uchun dalil keltirilgan.",
  "2. Matn yaxlitligi (3 mezon): kirish, asosiy qism va xulosa mavjud; mantiqiy izchillik va xatboshilarga ajratish; fikrlar takrorsiz, izchil bayon qilingan.",
  "3. Savodxonlik (2 mezon): imlo; tinish belgilari.",
  "4. Til birliklari uslubiyati (2 mezon): qo'shimchalarni qo'llashdagi xatolar; so'z qo'llashdagi xatolar.",
  "5. Lug'at boyligi (2 mezon): leksik rang-baranglik; shevaga xos, qo'pol, varvarizm va parazit so'zlar yo'qligi.",
  "5–10 va 12-mezonlarda xatolar soni: 0 ta — 2 ball; 1–2 ta — 1,5; 3–4 ta — 1; 5–6 ta — 0,5; 7 va undan ko'p — 0.",
  "Mavzuga mos bo'lmagan, ko'chirilgan yoki 100 so'zdan kam insho — jami 2 ball. Yozilmagan, faqat kirish qismi yozilgan yoki to'liq kirill yozuvida yozilgan insho — 0 ball.",
  "Reja va epigraf yozilmaydi; insho uch qismdan (kirish, asosiy qism, xulosa) iborat bo'lishi shart.",
].join('\n');

const RUBRIC_NOTE =
  "Insho rasmiy «Yozma savodxonlik» mezonlari bo'yicha 24 ballik shkalada baholanadi: topshiriq bajarilishi (3 mezon), matn yaxlitligi (3), savodxonlik (2), til birliklari uslubiyati (2) va lug'at boyligi (2). 100 so'zdan kam yoki mavzudan chetga chiqqan insho 2 ball, kirill yozuvidagi yoki faqat kirishdan iborat insho 0 ball oladi.";

function essay(topic: string): SeedQuestion {
  return {
    type: 'writing',
    topic: USL,
    difficulty: 3,
    prompt: `**45-topshiriq. Insho (yozma savodxonlik).** Quyidagi mavzuda publitsistik uslubda insho yozing.\n\n**Mavzu:** ${topic}\n\nInshoda mavzu bo'yicha ikki xil qarashni va har biri uchun dalillarni keltiring, so'ngra o'z fikringizni asoslab bering. Insho kirish, asosiy qism va xulosadan iborat bo'lsin; hajmi kamida 100 so'z (tavsiya: 180–250 so'z). O'zbek lotin yozuvida yozing.\n\n${RUBRIC}`,
    options: { task: '2', minWords: 100 },
    points: 24,
    explanation: RUBRIC_NOTE,
  };
}

/* ───────────────────────── Mock #1 ───────────────────────── */

const m1Part1: SeedQuestion[] = [
  // 1–2: imlo
  s(FON, 1, "Qaysi so'z to'g'ri yozilgan?", "to'qqiz", ["to'qiz", "toqqiz", "to'qqis"],
    "«To'qqiz» so'zi qo'sh q bilan va o' harfi bilan yoziladi. Son nomlaridan «sakkiz», «yetti», «ikki» ham qo'sh undosh bilan yoziladi."),
  s(FON, 2, "Qaysi qatorda barcha so'zlar to'g'ri yozilgan?", "yuragi, tayog'i, bulog'i", ["yuraki, tayog'i, bulog'i", "yuragi, tayoqi, bulog'i", "yuragi, tayog'i, buloqi"],
    "Ko'p bo'g'inli so'z oxiridagi k va q unli bilan boshlangan qo'shimcha oldidan g va g' ga aylanadi: yurak — yuragi, tayoq — tayog'i, buloq — bulog'i."),
  // 3–4: leksika
  s(LEK, 1, "Qaysi juftlik paronimlardan iborat?", "abzal — afzal", ["aql — idrok", "yaxshi — yomon", "tush (kun yarmi) — tush (uyqudagi ko'rinish)"],
    "Paronimlar talaffuzi o'xshash, ma'nosi har xil so'zlar: abzal (ot jabdug'i) — afzal (yaxshiroq). «Aql — idrok» sinonim, «yaxshi — yomon» antonim, «tush — tush» omonim."),
  s(LEK, 2, "Qaysi ibora «juda xursand bo'lmoq» ma'nosini bildiradi?", "do'ppisini osmonga otmoq", ["qulog'i ding bo'lmoq", "tarvuzi qo'ltig'idan tushmoq", "ko'z yummoq"],
    "«Do'ppisini osmonga otmoq» — haddan tashqari quvonmoq. «Qulog'i ding» — hushyor tinglamoq, «tarvuzi qo'ltig'idan tushmoq» — hafsalasi pir bo'lmoq, «ko'z yummoq» — vafot etmoq yoki e'tibor bermaslik."),
  // 5–6: uslubiyat
  s(USL, 1, "Qaysi parcha so'zlashuv uslubiga xos?", "— Qayoqqa ketyapsan? — Bozorga. Non olaman-da, tez qaytaman.", [
    "Fotosintez — yashil o'simliklarda yorug'lik ta'sirida organik moddalar hosil bo'lish jarayoni.",
    "Mazkur buyruq imzolangan kundan boshlab kuchga kiradi.",
    "Kuz o'zining oltin qalami bilan bog'larni sarg'ish rangga bo'yadi.",
  ], "So'zlashuv uslubi dialog shakli, to'liqsiz gaplar va «-da» kabi yuklamalar bilan ajralib turadi. Qolgan parchalar ilmiy, rasmiy va badiiy uslubga mansub."),
  s(USL, 3, "Qaysi gapda ortiqcha so'z qo'llanib, ma'no takrorlangan (pleonazm)?", "Kompaniya bo'sh vakansiyalar haqida e'lon berdi.", [
    "Kompaniya yangi ish o'rinlari haqida e'lon berdi.",
    "Kompaniya ishchi qidirayotgani haqida e'lon berdi.",
    "Kompaniya vakansiyalar ro'yxatini e'lon qildi.",
  ], "«Vakansiya» so'zining o'zi «bo'sh ish o'rni» degan ma'noni bildiradi, shuning uchun «bo'sh vakansiya» birikmasida ma'no takrorlanadi."),
  // 7–11: grammatika
  s(SOZ, 2, "Qaysi qatordagi so'zlarning barchasi so'z qo'shish (kompozitsiya) usulida yasalgan?", "belbog', oqqush, kungaboqar", ["ishchi, gulzor, kitobxon", "ota-ona, oq-qora, el-yurt", "BMT, ToshDU, O'zMU"],
    "Belbog' (bel + bog'), oqqush (oq + qush), kungaboqar (kun + boqar) — ikki asosdan tuzilgan qo'shma so'zlar. Boshqa qatorlarda affiksatsiya, juftlash va qisqartma usullari berilgan."),
  s(MOR, 2, "Qaysi so'z ravish?", "ertalab", ["ertangi", "ertak", "ertalabki"],
    "«Ertalab» — harakatning paytini bildiruvchi payt ravishi. «Ertangi», «ertalabki» — sifat (-gi, -ki qo'shimchalari bilan), «ertak» — ot."),
  s(MOR, 2, "Fe'lning majhul nisbatidagi shaklini toping.", "yozildi", ["yozdirdi", "yozishdi", "yozdi"],
    "Majhul nisbat -il, -in, -n qo'shimchalari bilan hosil bo'ladi va bajaruvchisi noma'lum harakatni bildiradi: yozildi. «Yozdirdi» — orttirma, «yozishdi» — birgalik, «yozdi» — aniq nisbat."),
  s(SIN, 2, "«Ukam maktabdan kech qaytdi.» gapida **kech** so'zi qaysi gap bo'lagi?", "payt holi", ["o'rin holi", "aniqlovchi", "vositali to'ldiruvchi"],
    "«Qachon qaytdi?» so'rog'iga javob bo'lgani uchun «kech» — payt holi. «Maktabdan» esa «qayerdan?» so'rog'iga javob beruvchi o'rin holi."),
  s(SIN, 3, "Qaysi gap ergashgan qo'shma gap?", "Yomg'ir yog'gani uchun biz uyda qoldik.", [
    "Yomg'ir yog'di, ko'chalar jimjit bo'lib qoldi.",
    "Yomg'ir yog'di va havo salqinlashdi.",
    "Yomg'irda ivigan bolalar uyga yugurishdi.",
  ], "«Yomg'ir yog'gani uchun» — sabab ergash gap, u bosh gapga «uchun» ko'makchisi yordamida tobe bog'langan. Ikkinchi gap bog'lovchisiz, uchinchisi bog'langan qo'shma gap, to'rtinchisi sodda gap."),
  // 12: tinish belgilari
  s(TIN, 2, "Ko'chirma gapli qaysi qo'shma gapda tinish belgilari to'g'ri qo'yilgan?", "«Ertaga ertaroq kel», — dedi ustoz.", [
    "«Ertaga ertaroq kel» — dedi ustoz.",
    "«Ertaga ertaroq kel», dedi ustoz.",
    "«Ertaga ertaroq kel»: — dedi ustoz.",
  ], "Ko'chirma gap muallif gapidan oldin kelsa, qo'shtirnoqdan keyin vergul va tire qo'yiladi: «...», — dedi ustoz."),
  // 13–17: adabiyot nazariyasi va tarixi
  s(NAZ, 1, "Lirik turga mansub janrni toping.", "g'azal", ["roman", "komediya", "hikoya"],
    "G'azal lirik turga mansub. Roman va hikoya — epik, komediya — dramatik tur janrlari."),
  s(MUM, 2, "Alisher Navoiyning turkiy va forsiy tillarni qiyoslagan asari qaysi?", "«Muhokamat ul-lug'atayn»", ["«Mezon ul-avzon»", "«Mahbub ul-qulub»", "«Nasoyim ul-muhabbat»"],
    "«Muhokamat ul-lug'atayn» («Ikki til muhokamasi») turkiy tilning imkoniyatlarini forsiy til bilan qiyoslab ko'rsatadi. «Mezon ul-avzon» aruz haqida, «Mahbub ul-qulub» axloqiy-ta'limiy asar."),
  s(MUM, 3, "«Muhabbatnoma» asarining muallifi kim?", "Xorazmiy", ["Haydar Xorazmiy", "Sakkokiy", "Atoyi"],
    "«Muhabbatnoma» — XIV asrda Xorazmiy yozgan nomalar turkumi. Haydar Xorazmiy esa «Gulshan ul-asror» dostonining muallifi, ularni adashtirmaslik kerak."),
  s(XX, 1, "«Mehrobdan chayon» romanining bosh qahramonlari kimlar?", "Anvar va Ra'no", ["Otabek va Kumush", "Yo'lchi va Gulnor", "Saidiy va Munisxon"],
    "Abdulla Qodiriyning «Mehrobdan chayon» romanida Anvar va Ra'noning muhabbati tasvirlanadi. Otabek va Kumush — «O'tkan kunlar», Yo'lchi va Gulnor — «Qutlug' qon» qahramonlari."),
  s(XX, 2, "«Ikki eshik orasi» romanining muallifi kim?", "O'tkir Hoshimov", ["Said Ahmad", "Tog'ay Murod", "Odil Yoqubov"],
    "«Ikki eshik orasi» — O'tkir Hoshimovning urush va urushdan keyingi yillar hayotini turli qahramonlar tilidan hikoya qiluvchi romani."),
];

const m1Text1 = {
  title: '1-matn',
  body: [
    "**Kitob va ekran**",
    "(1) Bugun ko'pchilik yoshlar ma'lumotni kitobdan emas, telefon ekranidan oladi. (2) Bu holatni faqat salbiy hodisa deb baholash to'g'ri emas: internet bilim olish imkoniyatlarini ancha kengaytirdi. (3) Biroq qisqa xabarlar va tez almashuvchi lavhalar insonni chuqur o'ylashdan ko'ra sakrab-sakrab o'qishga o'rgatadi. (4) Kitob esa o'quvchidan sabr talab qiladi, uni fikrni oxirigacha kuzatishga undaydi. (5) Shuning uchun ko'plab pedagoglar har kuni kamida yarim soat qog'oz kitob yoki uzun matn o'qishni tavsiya etadi. (6) Kitob o'qish odati bir kunda emas, yillar davomida shakllanadi.",
  ].join('\n\n'),
};

const m1Read1: SeedQuestion[] = [
  s(USL, 1, "1-matnning asosiy fikrini toping.", "Internetning foydasini inkor etmagan holda, chuqur o'qish ko'nikmasini kitob orqali saqlash kerak.", [
    "Internet faqat zarar keltiradi, undan butunlay voz kechish kerak.",
    "Qog'oz kitoblar yaqin yillarda butunlay yo'qoladi.",
    "Telefondan o'qish kitob o'qishdan foydaliroq.",
  ], "Muallif internet imkoniyatlarini tan oladi ((2)-gap), ammo chuqur o'qish uchun kitob zarurligini ta'kidlaydi ((4)–(5)-gaplar)."),
  s(LEK, 2, "1-matnning (3)-gapidagi **lavha** so'zining ma'nosiga eng yaqin so'zni toping.", "ko'rinish", ["maktub", "ovoz", "savol"],
    "Lavha — ekran yoki tasvirdagi alohida ko'rinish, manzara. Matnda videolardagi tez almashadigan kadrlar nazarda tutilgan."),
  s(USL, 2, "1-matn qaysi uslubga mansub?", "publitsistik uslub", ["ilmiy uslub", "rasmiy uslub", "so'zlashuv uslubi"],
    "Matnda jamiyatdagi dolzarb muammo muhokama qilinadi, muallif o'quvchini ishontirishga harakat qiladi va tavsiya beradi — bu publitsistik uslub belgilari."),
  s(SIN, 3, "1-matnning (4)-gapi tuzilishiga ko'ra qanday gap?", "uyushiq kesimli sodda gap", ["bog'langan qo'shma gap", "ergashgan qo'shma gap", "atov gap"],
    "Gapda bitta ega («kitob») va unga tegishli ikki uyushiq kesim («talab qiladi», «undaydi») bor, shuning uchun u sodda gap hisoblanadi."),
  s(MOR, 1, "1-matnning (3)-gapidagi **biroq** so'zi qaysi turkumga mansub?", "bog'lovchi", ["yuklama", "modal so'z", "ko'makchi"],
    "«Biroq» — zidlov bog'lovchisi; u oldingi fikrga qarama-qarshi fikrni bog'laydi (ammo, lekin bilan ma'nodosh)."),
];

const m1Text2 = {
  title: '2-matn',
  body: [
    "**Bobomning anori**",
    "(1) Hovlimiz to'rida bobom o'tqazgan keksa anor bor edi. (2) Har kuzda uning shoxlari qip-qizil mevalar og'irligidan yerga egilib, go'yo o'tgan-ketganga ta'zim qilardi. (3) Bobom anor tagida o'tirib, menga eski ertaklarni so'zlab berardi.",
    "(4) — Daraxt ham odamga o'xshaydi, bolam, — derdi u. — Mehr bersang, ming barobar qaytaradi.",
    "(5) Yillar o'tdi, bobom olamdan o'tdi. (6) Lekin har kuzda anor shoxlari meva bilan egilganda, men uning ovozini eshitgandek bo'laman.",
  ].join('\n\n'),
};

const m1Read2: SeedQuestion[] = [
  s(NAZ, 1, "2-matnning (2)-gapida qaysi badiiy san'at qo'llangan?", "tashxis (jonlantirish)", ["tazod", "talmeh", "mubolag'a"],
    "Daraxt shoxlariga insonga xos harakat — «ta'zim qilish» berilgan. Jonsiz narsaga inson xususiyatini berish tashxis (jonlantirish) deyiladi."),
  s(NAZ, 2, "2-matnda hikoya kimning tilidan olib borilgan?", "voqeada ishtirok etgan nabiraning (birinchi shaxs)", ["bobosining", "voqeadan tashqaridagi muallifning (uchinchi shaxs)", "qo'shnisining"],
    "«Hovlimiz», «menga», «men ... eshitgandek bo'laman» kabi so'zlar hikoya birinchi shaxsda, nabira tilidan berilganini ko'rsatadi."),
  s(TIN, 2, "2-matnning (4)-qismida tire nima uchun qo'yilgan?", "ko'chirma gapni muallif gapidan ajratish va dialogni ko'rsatish uchun", [
    "ega va kesim orasidagi bog'lamani almashtirish uchun",
    "umumlashtiruvchi so'zdan oldin",
    "kirish so'zni ajratish uchun",
  ], "Dialogda qahramon nutqi tire bilan boshlanadi, muallif so'zlari («derdi u») esa ko'chirma gapdan vergul va tire bilan ajratiladi."),
  s(LEK, 2, "2-matnning (5)-gapidagi **olamdan o'tdi** iborasi qanday ma'noni bildiradi?", "vafot etdi", ["safarga jo'nadi", "dunyoni kezib chiqdi", "keksayib qoldi"],
    "«Olamdan o'tmoq» — «o'lmoq» so'zining yumshoq, hurmat bilan aytiladigan ifodasi (evfemizm)."),
  s(NAZ, 3, "2-matnning g'oyasiga eng mos fikrni toping.", "Mehr bilan qilingan ish va yaxshi xotira inson ketgandan keyin ham yashaydi.", [
    "Anor daraxtini kuzda o'tqazish kerak.",
    "Ertaklar faqat bolalar uchun aytiladi.",
    "Keksa daraxtlarni kesib, o'rniga yangisini ekish lozim.",
  ], "Bobo ekkan anor va uning so'zlari nabira xotirasida yashab qolgan; matnning so'nggi gapi aynan shu g'oyani ifodalaydi."),
];

const m1Text3 = {
  title: '3-matn',
  body: [
    "**Ona tilimiz**",
    "(1) 1989-yil 21-oktabrda «Davlat tili haqida»gi qonun qabul qilindi va o'zbek tiliga davlat tili maqomi berildi. (2) Shu sababli 21-oktabr har yili O'zbek tili bayrami kuni sifatida nishonlanadi. (3) Til — xalqning tarixiy xotirasi. (4) U xalqning ruhiyati va madaniyatini avloddan avlodga yetkazadi. (5) Tilning boyligi uning lug'at tarkibida, maqol va iboralarida, badiiy adabiyotida namoyon bo'ladi. (6) Har bir so'zni o'z o'rnida, imlo va talaffuz me'yorlariga rioya qilib ishlatish esa har bir fuqaroning madaniyat belgisidir.",
  ].join('\n\n'),
};

const m1Read3: SeedQuestion[] = [
  s(USL, 1, "3-matnga ko'ra, o'zbek tiliga davlat tili maqomi qachon berilgan?", "1989-yil 21-oktabrda", ["1991-yil 31-avgustda", "1992-yil 8-dekabrda", "1995-yil 21-dekabrda"],
    "Matnning (1)-gapida aytilganidek, «Davlat tili haqida»gi qonun 1989-yil 21-oktabrda qabul qilingan."),
  s(TIN, 2, "3-matnning (3)-gapida tire nima uchun qo'yilgan?", "ega va kesim ot bilan ifodalangan, ular orasida bog'lama yo'q", [
    "gap uyushiq bo'laklardan keyin umumlashtiruvchi so'z bilan tugagan",
    "gapda kirish so'z bor",
    "ko'chirma gap muallif gapidan ajratilgan",
  ], "«Til — xalqning tarixiy xotirasi»: ega («til») va kesim («xotirasi») ot bilan ifodalangan, bog'lama yo'q, shuning uchun ular orasiga tire qo'yiladi."),
  s(MOR, 2, "3-matnning (6)-gapidagi **rioya qilib** qaysi fe'l shaklida?", "ravishdosh", ["sifatdosh", "harakat nomi", "shart mayli"],
    "-ib qo'shimchasi ravishdosh hosil qiladi: qilib. U asosiy harakatning qanday bajarilishini bildiradi."),
  s(LEK, 2, "3-matnning (5)-gapidagi **lug'at tarkibi** birikmasi o'rnida qaysi atama ishlatilsa, ma'no saqlanadi?", "leksika", ["grammatika", "fonetika", "orfografiya"],
    "Tilning lug'at tarkibi, ya'ni undagi barcha so'zlar majmui, leksika deb ataladi; uni leksikologiya o'rganadi."),
  s(SIN, 3, "3-matnning (6)-gapidagi ega qaysi so'z bilan ifodalangan?", "harakat nomi bilan («ishlatish»)", ["tushum kelishigidagi ot bilan («so'zni»)", "qaratqich kelishigidagi ot bilan («fuqaroning»)", "jo'nalish kelishigidagi ot bilan («me'yorlariga»)"],
    "«Nima madaniyat belgisi?» — «...ishlatish». Ega harakat nomi bilan (unga bog'langan so'zlar bilan birga) ifodalangan, kesim — «belgisidir»."),
];

const m1Match: SeedQuestion[] = [
  match(MUM, 2, "Mumtoz asarlarni ularning mualliflari bilan moslang.", ["«Gul va Navro'z»", "«Hibat ul-haqoyiq»", "«Zarbulmasal»", "«Shajarai turk»"],
    ['Gulxaniy', 'Durbek', 'Lutfiy', "Abulg'ozi Bahodirxon", 'Ahmad Yugnakiy'], { '1': 'C', '2': 'E', '3': 'A', '4': 'D' },
    "«Gul va Navro'z» — Lutfiy, «Hibat ul-haqoyiq» — Ahmad Yugnakiy, «Zarbulmasal» — Gulxaniy, «Shajarai turk» — Abulg'ozi Bahodirxon. Durbek — «Yusuf va Zulayho» muallifi."),
  match(XX, 2, "XX asr asarlarini mualliflari bilan moslang.", ["«Sarob»", "«Otamdan qolgan dalalar»", "«Ruhlar isyoni»", "«Yulduzli tunlar»"],
    ['Erkin Vohidov', 'Pirimqul Qodirov', 'Said Ahmad', 'Abdulla Qahhor', "Tog'ay Murod"], { '1': 'D', '2': 'E', '3': 'A', '4': 'B' },
    "«Sarob» — Abdulla Qahhor romani, «Otamdan qolgan dalalar» — Tog'ay Murod romani, «Ruhlar isyoni» — Erkin Vohidov dostoni, «Yulduzli tunlar» — Pirimqul Qodirov romani."),
  match(NAZ, 3, "Badiiy san'atlarni ularning ta'riflari bilan moslang.", ['tazod', 'talmeh', 'iyhom', 'intoq'], [
    "mashhur voqea, afsona yoki tarixiy shaxsga ishora qilish",
    "so'zning ikki ma'nosiga ishora qilib, uzoqroq ma'noni nazarda tutish",
    "qarama-qarshi tushunchalarni yonma-yon qo'yish",
    "jonsiz narsa yoki hayvonlarni so'zlatish",
    "bir narsani boshqa narsaga o'xshatish",
  ], { '1': 'C', '2': 'A', '3': 'B', '4': 'D' },
    "Tazod — zidlash, talmeh — mashhur voqea yoki shaxsga ishora, iyhom — ikki ma'noli so'z bilan uzoq ma'noni ko'zda tutish, intoq — so'zlatish san'ati. O'xshatish — tashbeh."),
];

const m1Open: SeedQuestion[] = [
  ...ab(FON, 1, "So'z: **kitobxonlar**.",
    ["So'zda nechta bo'g'in bor? (raqam bilan yozing)", '4', "ki-tob-xon-lar — 4 ta bo'g'in; bo'g'inlar soni unlilar soniga teng."],
    ["So'zda nechta morfema bor? (raqam bilan yozing)", '3', "kitob (asos) + xon (so'z yasovchi) + lar (ko'plik) — 3 ta morfema."]),
  ...ab(SOZ, 2, "So'z: **ishchanlik**.",
    ["So'zda nechta so'z yasovchi qo'shimcha bor? (raqam bilan yozing)", '2', "ish + -chan (sifat yasovchi) + -lik (ot yasovchi) — 2 ta so'z yasovchi qo'shimcha."],
    ["So'zning asosini (o'zagini) yozing.", 'ish', "Barcha qo'shimchalar «ish» o'zagiga qo'shilgan."]),
  ...ab(MOR, 1, "Gap: «Biz kecha kutubxonadan uchta kitob oldik.»",
    ["Son turkumidagi so'zni yozing.", 'uchta', "«Uchta» — miqdor sonning dona son turi (-ta qo'shimchasi bilan)."],
    ["Chiqish kelishigidagi so'zni yozing.", 'kutubxonadan', "-dan qo'shimchasi chiqish kelishigini hosil qiladi: kutubxonadan."]),
  ...ab(SIN, 3, "Gap: «Bahor kelgach, dalalar yashil gilamga burkandi.»",
    ["Gapda nechta grammatik asos bor? (raqam bilan yozing)", '2', "«Bahor kelgach» (ergash gap) va «dalalar burkandi» (bosh gap) — 2 ta grammatik asos; bu payt ergash gapli qo'shma gap."],
    ["Bosh gapning egasini yozing.", 'dalalar', "Bosh gap «dalalar yashil gilamga burkandi», uning egasi — «dalalar»."]),
  ...ab(TIN, 1, "Gap (tinish belgilarisiz berilgan): «Do'stlarim men sizlarga ishonaman»",
    ["Gapda nechta vergul qo'yilishi kerak? (raqam bilan yozing)", '1', "To'g'ri yozilishi: «Do'stlarim, men sizlarga ishonaman.» Gap boshidagi undalmadan keyin vergul qo'yiladi."],
    ["Gapdagi undalmani yozing.", "do'stlarim", "«Do'stlarim» — nutq qaratilgan shaxslarni bildiradi, ya'ni undalma; u gap bo'lagi hisoblanmaydi."]),
  ...ab(LEK, 2, "So'zlar: **mard**, **saxiy**.",
    ["«Mard» so'zining antonimini yozing.", ["qo'rqoq", 'nomard'], "Mard — jasur, so'zida turadigan; antonimi — qo'rqoq (nomard)."],
    ["«Saxiy» so'zining antonimini yozing.", ['baxil', 'xasis'], "Saxiy — qo'li ochiq; antonimi — baxil, xasis."]),
  ...ab(MUM, 2, "Alisher Navoiy she'ridan:\n\n*G'urbatda g'arib shodmon bo'lmas emish,*\n*El anga shafiq-u mehribon bo'lmas emish.*\n*Oltin qafas ichra gar qizil gul bitsa,*\n*Bulbulga tikandek oshyon bo'lmas emish.*",
    ["She'rning janrini yozing.", ['ruboiy', "ruboi"], "To'rt misrali, a-a-b-a tarzida qofiyalangan, hazaj bahridagi bu she'r — ruboiy."],
    ["She'rning radifini yozing.", "bo'lmas emish", "Qofiyadosh so'zlardan (shodmon, mehribon, oshyon) keyin aynan takrorlanayotgan «bo'lmas emish» — radif."]),
  ...ab(XX, 2, "Abdulla Qodiriyning «O'tkan kunlar» romani haqida.",
    ["Otabekning otasi kim? (ismini yozing)", ['Yusufbek hoji', 'Yusufbek'], "Otabekning otasi — Toshkentning obro'li kishisi Yusufbek hoji."],
    ["Otabekning ikkinchi xotini kim? (ismini yozing)", 'Zaynab', "Otabek ota-onasining xohishi bilan Zaynabga uylanadi; Kumushning fojiali o'limi Zaynab bilan bog'liq."]),
  ...ab(NAZ, 3, "She'riy parcha:\n\n*Bahor keldi, yashnadi dala,*\n*Qushlar sayrar gulshan ichida.*",
    ["Har bir misrada nechta bo'g'in bor? (raqam bilan yozing)", '9', "Ba-hor-kel-di-yash-na-di-da-la — 9; Qush-lar-say-rar-gul-shan-i-chi-da — 9 bo'g'in."],
    ["Parcha qaysi vaznda yozilgan? (bir so'z bilan yozing)", 'barmoq', "Misralardagi bo'g'inlar soni teng (9 tadan) — bu barmoq vaznining asosiy belgisi."]),
];

const mock1: SeedTest = {
  exam: 'milliy',
  subject: 'ona-tili',
  kind: 'mock',
  title: "Ona tili: to'liq mock #1",
  minutes: 180,
  format: 'standard',
  sections: [
    { title: '1–17: til va adabiyot', questions: m1Part1 },
    { title: "18–22: 1-matn", passage: m1Text1, questions: m1Read1 },
    { title: "23–27: 2-matn", passage: m1Text2, questions: m1Read2 },
    { title: "28–32: 3-matn", passage: m1Text3, questions: m1Read3 },
    { title: '33–35: moslashtirish', questions: m1Match },
    { title: '36–44: tahlil (a, b)', questions: m1Open },
    { title: '45: insho', questions: [essay("Talabalar o'qish bilan birga ishlashi kerakmi?")] },
  ],
};

/* ───────────────────────── Mock #2 ───────────────────────── */

const m2Part1: SeedQuestion[] = [
  // 1–2: imlo
  s(FON, 1, "Qaysi so'z to'g'ri yozilgan?", "mas'uliyat", ["masuliyat", "mas'uliyyat", "ma'suliyat"],
    "«Mas'uliyat» so'zida tutuq belgisi s dan keyin keladi va i y a qismida bitta y yoziladi."),
  s(FON, 2, "Qaysi qatorda barcha so'zlar to'g'ri yozilgan?", "chelakka, qishloqqa, tokka", ["chelakga, qishloqqa, tokka", "chelakka, qishloqga, tokka", "chelakka, qishloqqa, tokga"],
    "k bilan tugagan so'zlarga jo'nalish kelishigi -ka shaklida (chelakka, tokka), q bilan tugaganlarga -qa shaklida (qishloqqa) qo'shiladi."),
  // 3–4: leksika
  s(LEK, 2, "Qaysi so'z arxaizm (hozir boshqa so'z bilan almashgan eskirgan so'z)?", "ulus (xalq)", ["talaba", "maktab", "gazeta"],
    "Arxaizm — ifodalagan tushunchasi saqlanib, o'zi boshqa so'z bilan almashgan eskirgan so'z: ulus — xalq, el. Qolgan so'zlar hozirgi tilda faol ishlatiladi."),
  s(LEK, 2, "Qaysi gapda **ko'z** so'zi ko'chma ma'noda qo'llangan?", "Buloqning ko'zini tozalashdi.", ["Bolaning ko'zlari qop-qora edi.", "U ko'zini yumib o'yladi.", "Shifokor bemorning ko'zini tekshirdi."],
    "«Buloqning ko'zi» — suv chiqadigan joy; bu «ko'z» so'zining o'xshashlik asosida hosil bo'lgan ko'chma ma'nosi. Qolgan gaplarda so'z bosh (o'z) ma'nosida."),
  // 5–6: uslubiyat
  s(USL, 1, "Qaysi parcha rasmiy uslubga xos?", "Menga 2026-yil 10-dekabrdan 20-dekabrgacha navbatdagi mehnat ta'tilini berishingizni so'rayman.", [
    "Qishning ilk qori yerga oppoq parqu to'shagandek yog'di.",
    "Ha, endi, ertaga ko'rishamiz-da, xo'pmi?",
    "Kristall panjara — atomlarning fazoda tartibli joylashuvi.",
  ], "Ariza matnidagi qolip iboralar, aniq sana va rasmiy murojaat rasmiy uslub belgilari. Qolgan parchalar badiiy, so'zlashuv va ilmiy uslubga mansub."),
  s(USL, 2, "Badiiy uslubning asosiy belgisini toping.", "obrazlilik va tasviriy vositalardan keng foydalanish", [
    "atamalarning ko'p ishlatilishi va ta'riflar",
    "qolip iboralar va qat'iy hujjat shakli",
    "faqat to'liqsiz gaplar va shevaga xos so'zlar",
  ], "Badiiy uslub obrazli tafakkurga tayanadi: o'xshatish, jonlantirish, sifatlash kabi tasviriy vositalar ko'p qo'llanadi."),
  // 7–11: grammatika
  s(SOZ, 1, "Qaysi qatorda faqat juft so'zlar berilgan?", "ota-ona, oq-qora, aka-uka", ["katta-katta, sekin-sekin, ming-ming", "belbog', oqqush, kungaboqar", "ishchi, gulzor, bilimdon"],
    "Juft so'zlar ma'nosi yaqin yoki qarama-qarshi ikki so'zning juftlashuvidan hosil bo'ladi va chiziqcha bilan yoziladi. «Katta-katta» kabilar — takroriy so'zlar."),
  s(MOR, 2, "**Hech kim** olmoshi olmoshning qaysi turiga kiradi?", "bo'lishsizlik olmoshi", ["gumon olmoshi", "belgilash olmoshi", "so'roq olmoshi"],
    "Hech kim, hech nima, hech qaysi — bo'lishsizlik olmoshlari. Gumon olmoshlari: allakim, kimdir; belgilash: hamma, barcha."),
  s(MOR, 3, "Qaysi birikmada sifatdosh qo'llangan?", "o'qilgan kitob", ["o'qib chiqdi", "o'qish zali", "o'qisa bo'ladi"],
    "-gan qo'shimchali «o'qilgan» — sifatdosh, u otga bog'lanib belgi bildiradi. «O'qib» — ravishdosh, «o'qish» — harakat nomi, «o'qisa» — shart mayli."),
  s(SIN, 2, "Qaysi gapda aniqlovchi qaratqich kelishigidagi so'z bilan ifodalangan?", "Maktabning hovlisi keng.", ["Keng hovlida bolalar o'ynaydi.", "Bolalar hovlida o'ynaydi.", "Biz maktabga bordik."],
    "«Maktabning» — qaratqich kelishigida, «hovlisi» so'zini aniqlaydi (qaratqich aniqlovchi). «Keng hovlida» birikmasida sifatlovchi aniqlovchi bor."),
  s(SIN, 2, "Qaysi gap atov gap?", "Oltin kuz.", ["Kuz keldi.", "Kuzda barglar to'kiladi.", "Kuz keldi-yu, yomg'irlar boshlandi."],
    "Atov gap faqat bitta bosh bo'lakdan iborat bo'lib, narsa yoki hodisaning mavjudligini bildiradi: «Oltin kuz.» Boshqa gaplarda ega va kesim bor."),
  // 12: tinish belgilari
  s(TIN, 2, "Qaysi gapda tinish belgilari to'g'ri qo'yilgan?", "Olma, nok, uzum — hammasi pishib yetildi.", [
    "Olma, nok, uzum: hammasi pishib yetildi.",
    "Olma, nok, uzum, hammasi — pishib yetildi.",
    "Olma nok uzum — hammasi pishib yetildi.",
  ], "Umumlashtiruvchi so'z uyushiq bo'laklardan keyin kelsa, undan oldin tire qo'yiladi; uyushiq bo'laklar o'zaro vergul bilan ajratiladi."),
  // 13–17: adabiyot nazariyasi va tarixi
  s(NAZ, 1, "Dramatik turga mansub janrlar qatorini toping.", "tragediya, komediya, drama", ["roman, qissa, hikoya", "g'azal, ruboiy, qasida", "masal, ertak, latifa"],
    "Tragediya, komediya va drama sahnada ijro etish uchun yoziladi — ular dramatik tur janrlari."),
  s(MUM, 3, "«Yusuf va Zulayho» dostonining muallifi kim?", "Durbek", ["Lutfiy", "Sakkokiy", "Gadoiy"],
    "Durbek XIV asr oxiri — XV asr boshlarida yashagan; uning «Yusuf va Zulayho» dostoni turkiy adabiyotdagi muhim asarlardan."),
  s(MUM, 2, "Xiva xonligida yashab, ko'plab tarixiy va badiiy asarlarni fors tilidan o'zbek tiliga tarjima qilgan shoir va tarixchi kim?", "Ogahiy", ["Furqat", "Muqimiy", "Nodira"],
    "Muhammadrizo Ogahiy (XIX asr) Xorazmda ijod qilgan; u devon tuzgan, tarixiy asarlar yozgan va ko'plab asarlarni tarjima qilgan."),
  s(XX, 1, "«Kelinlar qo'zg'oloni» komediyasining muallifi kim?", "Said Ahmad", ["Abdulla Qahhor", "Erkin Vohidov", "Uyg'un"],
    "«Kelinlar qo'zg'oloni» — Said Ahmadning Farmonbibi obrazi bilan mashhur komediyasi."),
  s(XX, 2, "Abdurauf Fitratning dramasini toping.", "«Abulfayzxon»", ["«Padarkush»", "«Boy ila xizmatchi»", "«Mirzo Ulug'bek»"],
    "«Abulfayzxon» — Fitratning tarixiy tragediyasi. «Padarkush» — Behbudiy, «Boy ila xizmatchi» — Hamza, «Mirzo Ulug'bek» — Maqsud Shayxzoda asari."),
];

const m2Text1 = {
  title: '1-matn',
  body: [
    "**Har tomchining qadri**",
    "(1) Suv — hayot manbai. (2) Ammo yer yuzidagi suvning juda oz qismigina ichishga yaroqli chuchuk suvdir. (3) Mintaqamizda suv tanqisligi yildan yilga sezilarli bo'lib bormoqda. (4) Shu bois tomchilatib sug'orish kabi tejamkor usullar dalalarda tobora keng qo'llanmoqda. (5) Lekin suvni tejash faqat dehqonning vazifasi emas: jo'mrakni o'z vaqtida yopish ham kichik, ammo muhim hissadir. (6) Kelajak avlodga toza suv qoldirish barchamizning burchimizdir.",
  ].join('\n\n'),
};

const m2Read1: SeedQuestion[] = [
  s(USL, 1, "1-matnning asosiy fikrini toping.", "Suv tanqisligi sharoitida uni tejash har bir insonning burchi.", [
    "Suvni faqat dehqonlar tejashi kerak.",
    "Tomchilatib sug'orish suvni ko'proq sarflaydi.",
    "Yer yuzida chuchuk suv juda ko'p.",
  ], "Muallif suv tanqisligini ta'kidlab, suvni tejash nafaqat dehqonning, balki barchaning vazifasi ekanini aytadi ((5)–(6)-gaplar)."),
  s(TIN, 2, "1-matnning (5)-gapida ikki nuqta nima uchun qo'yilgan?", "ikkinchi qism birinchi qismdagi fikrni izohlaydi", [
    "umumlashtiruvchi so'zdan keyin uyushiq bo'laklar kelgan",
    "ko'chirma gapdan oldin muallif gapi kelgan",
    "undalmadan keyin",
  ], "Bog'lovchisiz qo'shma gapda ikkinchi qism birinchisining mazmunini izohlasa yoki asoslasa, qismlar orasiga ikki nuqta qo'yiladi."),
  s(LEK, 2, "1-matnning (3)-gapidagi **tanqislik** so'zining sinonimini toping.", "yetishmovchilik", ["mo'lchilik", "tozalik", "sovuqlik"],
    "Tanqislik — biror narsaning yetishmasligi; sinonimi — yetishmovchilik. «Mo'lchilik» esa uning antonimi."),
  s(SIN, 1, "1-matnning (1)-gapida tire nima uchun qo'yilgan?", "ega va kesim ot bilan ifodalangan, bog'lama yo'q", [
    "gap ichida kirish so'z bor",
    "uyushiq bo'laklardan keyin umumlashtiruvchi so'z kelgan",
    "gap ko'chirma gapdan iborat",
  ], "«Suv — hayot manbai»: ega va kesim ot bilan ifodalangan va bog'lama yo'q, shuning uchun ular orasiga tire qo'yiladi."),
  s(MOR, 3, "1-matnning (4)-gapidagi **qo'llanmoqda** fe'li qaysi nisbatda?", "majhul nisbat", ["o'zlik nisbat", "birgalik nisbat", "orttirma nisbat"],
    "qo'lla + -n + moqda: -n qo'shimchasi bu yerda majhul nisbat hosil qiladi — usullarni kim qo'llayotgani ko'rsatilmagan."),
];

const m2Text2 = {
  title: '2-matn',
  body: [
    "**Intizor**",
    "(1) Qishloq chetidagi yo'l kun bo'yi jimjit edi. (2) Nilufar darvoza oldida turib, yo'lning oxiriga tikilardi. (3) Otasi uzoq shahardan bugun qaytishi kerak edi. (4) Har gal ko'chada mashina ovozi eshitilsa, qizchaning yuragi qafasdagi qushdek potirlab ketardi. (5) Kun botib, osmonda birinchi yulduz chiqqanda, tanish qadam tovushi eshitildi. (6) Nilufar ovoz chiqarishga ham ulgurmay, otasining bag'riga otildi.",
  ].join('\n\n'),
};

const m2Read2: SeedQuestion[] = [
  s(NAZ, 1, "2-matnning (4)-gapida qaysi badiiy san'at qo'llangan?", "tashbeh (o'xshatish)", ["tazod", "talmeh", "intoq"],
    "Qizchaning yuragi «qafasdagi qushdek» deb qafasdagi qushga o'xshatilgan; -dek vositasi bilan yasalgan o'xshatish — tashbeh."),
  s(NAZ, 2, "2-matnda qahramonning qanday holati tasvirlangan?", "intizorlik va kutish hayajoni", ["g'azab va nafrat", "befarqlik", "qo'rquv va vahima"],
    "Nilufar otasini sabrsizlik bilan kutadi, har bir ovozdan hayajonlanadi — matnda intizorlik holati tasvirlangan; sarlavha ham shuni bildiradi."),
  s(SIN, 3, "2-matnning (5)-gapi tuzilishiga ko'ra qanday gap?", "ergashgan qo'shma gap", ["sodda gap", "bog'langan qo'shma gap", "atov gap"],
    "«Kun botib, osmonda birinchi yulduz chiqqanda» — o'z egalariga ega payt ergash gap, «tanish qadam tovushi eshitildi» — bosh gap."),
  s(LEK, 2, "2-matnning (2)-gapidagi **tikilardi** so'zi qanday ma'noda qo'llangan?", "diqqat bilan uzoq qarardi", ["kiyim tikardi", "baland ovozda chaqirardi", "yugurib borardi"],
    "Bu yerda «tikilmoq» — ko'zini uzmay qaramoq. «Tikmoq» (kiyim tikmoq) bilan shakldosh bo'lsa ham, ma'nosi boshqa."),
  s(MOR, 2, "2-matnning (6)-gapidagi **ulgurmay** so'zi qaysi fe'l shaklida?", "ravishdosh", ["sifatdosh", "harakat nomi", "buyruq-istak mayli"],
    "-may qo'shimchasi ravishdoshning bo'lishsiz shaklini hosil qiladi: ulgurmay — ulgurmasdan."),
];

const m2Text3 = {
  title: '3-matn',
  body: [
    "**«Ikki til muhokamasi»**",
    "(1) Alisher Navoiy 1499-yilda «Muhokamat ul-lug'atayn» («Ikki til muhokamasi») asarini yozgan. (2) Unda turkiy va forsiy tillar qiyoslanib, turkiy tilning so'z boyligi va ifoda imkoniyatlari keng ekani dalillar bilan ko'rsatiladi. (3) Muallif turkiy tilda ma'noning nozik qirralarini ifodalovchi ko'plab fe'llarni misol keltiradi. (4) Asar o'z davrida turkiy tilda ijod qilishga chaqiriq bo'lgan edi. (5) Bugun ham u tilshunoslar va adabiyotshunoslar uchun muhim manba bo'lib qolmoqda.",
  ].join('\n\n'),
};

const m2Read3: SeedQuestion[] = [
  s(MUM, 1, "3-matnga ko'ra, asarda qaysi tillar qiyoslangan?", "turkiy va forsiy", ["arab va forsiy", "turkiy va arab", "turkiy va xitoy"],
    "Matnning (2)-gapida asarda turkiy va forsiy tillar qiyoslangani aytilgan."),
  s(MUM, 2, "«Muhokamat ul-lug'atayn» Navoiy umrining qaysi davrida yozilgan?", "umrining so'nggi yillarida", ["yoshlik yillarida", "Samarqanddagi tahsil yillarida", "Husayn Boyqaro taxtga chiqmasdan oldin"],
    "Navoiy 1441–1501-yillarda yashagan; asar 1499-yilda, ya'ni vafotidan ikki yil oldin yozilgan."),
  s(TIN, 2, "3-matnning (1)-gapida qavs nima uchun ishlatilgan?", "asar nomining tarjimasini berish uchun", ["ko'chirma gapni ajratish uchun", "undalmani ajratish uchun", "uyushiq bo'laklarni ajratish uchun"],
    "Qavs ichida izoh beriladi: bu yerda arabcha nomning o'zbekcha tarjimasi keltirilgan."),
  s(LEK, 2, "3-matnning (4)-gapidagi **chaqiriq** so'zining ma'nosiga yaqin so'zni toping.", "da'vat", ["taqiq", "e'tiroz", "kechirim"],
    "Chaqiriq — biror ishga undash, da'vat. Asar turkiy tilda yozishga undagan."),
  s(MOR, 1, "3-matnning (5)-gapidagi **muhim** so'zi qaysi so'z turkumiga mansub?", "sifat", ["ravish", "ot", "fe'l"],
    "«Muhim» — «manba» otining belgisini bildiradi va «qanday?» so'rog'iga javob beradi, demak sifat."),
];

const m2Match: SeedQuestion[] = [
  match(MUM, 2, "Alisher Navoiy «Xamsa»sidagi dostonlarni ularning «Xamsa»dagi o'rni bilan moslang.", ["«Hayrat ul-abror»", "«Layli va Majnun»", "«Sab'ai sayyor»", "«Saddi Iskandariy»"],
    ['uchinchi doston', 'beshinchi doston', 'birinchi doston', "to'rtinchi doston", 'ikkinchi doston'], { '1': 'C', '2': 'A', '3': 'D', '4': 'B' },
    "«Xamsa» tartibi: 1) «Hayrat ul-abror», 2) «Farhod va Shirin», 3) «Layli va Majnun», 4) «Sab'ai sayyor», 5) «Saddi Iskandariy»."),
  match(XX, 2, "Qahramonlarni ular ishtirok etgan asarlar bilan moslang.", ['Miryoqub', 'Gulnor', "Ra'no", 'Saidiy'],
    ['«Sarob»', '«Kecha va kunduz»', '«Mehrobdan chayon»', "«Qutlug' qon»", "«O'tkan kunlar»"], { '1': 'B', '2': 'D', '3': 'C', '4': 'A' },
    "Miryoqub — Cho'lponning «Kecha va kunduz», Gulnor — Oybekning «Qutlug' qon», Ra'no — Qodiriyning «Mehrobdan chayon», Saidiy — Abdulla Qahhorning «Sarob» romani qahramoni."),
  match(NAZ, 2, "She'r shakllarini ularning tuzilishi bilan moslang.", ['fard', 'tuyuq', 'muxammas', 'musaddas'], [
    "bandlari olti misradan iborat she'r",
    "bir baytdan iborat mustaqil she'r",
    "qofiyalari tajnisli to'rtlik",
    "bandlari besh misradan iborat she'r",
    "faqat ikki misrali bandlardan tuzilgan doston",
  ], { '1': 'B', '2': 'C', '3': 'D', '4': 'A' },
    "Fard — bir baytli she'r, tuyuq — tajnisli qofiyali to'rtlik, muxammas — besh misrali, musaddas — olti misrali bandlardan iborat."),
];

const m2Open: SeedQuestion[] = [
  ...ab(FON, 2, "So'z: **qishloq**.",
    ["So'zga III shaxs egalik qo'shimchasini (-i) qo'shib yozing.", "qishlog'i", "Ko'p bo'g'inli so'z oxiridagi q unli bilan boshlangan qo'shimcha oldidan g' ga aylanadi: qishlog'i."],
    ["So'zga jo'nalish kelishigi qo'shimchasini qo'shib yozing.", 'qishloqqa', "q bilan tugagan so'zga jo'nalish kelishigi -qa shaklida qo'shiladi: qishloqqa."]),
  ...ab(SOZ, 3, "So'z: **o'quvchilarimizga**.",
    ["So'zda nechta morfema bor? (raqam bilan yozing)", '5', "o'qi (o'zak) + -uvchi (so'z yasovchi) + -lar (ko'plik) + -imiz (egalik) + -ga (kelishik) — 5 ta morfema."],
    ["So'zdagi so'z yasovchi qo'shimchani yozing (chiziqchasiz).", ['uvchi', 'vchi'], "«O'qimoq» fe'lidan -(u)vchi qo'shimchasi yordamida shaxs oti yasalgan: o'quvchi."]),
  ...ab(MOR, 1, "Gap: «Men bu kitobni o'zim uchun sotib oldim.»",
    ["Gapdagi ko'makchini yozing.", 'uchun', "«Uchun» — maqsad va sabab ma'nosini bildiruvchi ko'makchi; u «o'zim» so'zi bilan birikkan."],
    ["Gapdagi o'zlik olmoshini yozing.", "o'zim", "«O'z» o'zlik olmoshi egalik qo'shimchasi bilan qo'llanadi: o'zim."]),
  ...ab(SIN, 3, "Gap: «Agar ertaga havo ochiq bo'lsa, biz sayrga chiqamiz.»",
    ["Bosh gapning kesimini yozing.", 'chiqamiz', "Bosh gap «biz sayrga chiqamiz», kesimi — «chiqamiz»."],
    ["Ergash gapning turini bir so'z bilan yozing.", ['shart', 'shart ergash gap'], "«Agar ... bo'lsa» — shart ergash gap: bosh gapdagi harakat qanday shartda bajarilishini bildiradi."]),
  ...ab(TIN, 2, "Gap (tinish belgilarisiz berilgan): «Bog'da olma nok o'rik gilos pishdi»",
    ["Gapda nechta vergul qo'yilishi kerak? (raqam bilan yozing)", '3', "To'g'ri yozilishi: «Bog'da olma, nok, o'rik, gilos pishdi.» To'rtta uyushiq bo'lak orasiga 3 ta vergul qo'yiladi."],
    ["Uyushiq bo'laklar qaysi gap bo'lagi vazifasida kelgan? (bir so'z bilan yozing)", 'ega', "«Nima pishdi?» — olma, nok, o'rik, gilos: ular uyushiq ega."]),
  ...ab(LEK, 2, "Iboralar: **og'zi qulog'ida**, **qo'li gul**.",
    ["«Og'zi qulog'ida» iborasining ma'nosini bitta so'z bilan yozing.", ['xursand', 'shod', 'quvonchli'], "«Og'zi qulog'ida» — juda xursand, quvonchi yuzidan bilinib turgan."],
    ["«Qo'li gul» iborasining ma'nosini bitta so'z bilan yozing.", ['usta', 'mohir', 'hunarmand', 'chevar'], "«Qo'li gul» — ishning ustasi, mohir hunarmand haqida aytiladi."]),
  ...ab(MUM, 3, "Ruboiydan parcha:\n\n*Yod etmas emish kishini g'urbatda kishi,*\n*Shod etmas emish ko'ngulni mehnatda kishi.*",
    ["Ruboiy muallifining taxallusini yozing.", ['Bobur', 'Zahiriddin Muhammad Bobur'], "Bu satrlar Zahiriddin Muhammad Boburning g'urbat (musofirlik) mavzusidagi mashhur ruboiysidan."],
    ["Parchadagi radifni yozing.", 'kishi', "Qofiyadosh so'zlardan (g'urbatda, mehnatda) keyin takrorlanayotgan «kishi» so'zi — radif."]),
  ...ab(XX, 2, "Cho'lponning «Kecha va kunduz» romani haqida.",
    ["Zebining otasining ismini yozing.", ["Razzoq so'fi", 'Razzoq'], "Zebining otasi — qattiqqo'l, mutaassib Razzoq so'fi."],
    ["Zebi majburan turmushga berilgan mingboshining ismini yozing.", ['Akbarali', 'Akbarali mingboshi'], "Zebi Akbarali mingboshiga majburan erga beriladi; bu voqea uning fojiasiga sabab bo'ladi."]),
  ...ab(NAZ, 2, "Asar: Abdulla Qahhorning «O'g'ri» hikoyasi.",
    ["Hikoya qaysi adabiy turga mansub? (bir so'z bilan yozing)", 'epik', "Hikoya — epik tur janri: unda voqealar hikoya qilib beriladi."],
    ["Ho'kizi o'g'irlangan cholning ismini yozing.", ['Qobil bobo', 'Qobil'], "Qobil boboning ho'kizi o'g'irlanadi; u yordam so'rab amaldorlarga borib, ulardan faqat tama' ko'radi."]),
];

const mock2: SeedTest = {
  exam: 'milliy',
  subject: 'ona-tili',
  kind: 'mock',
  title: "Ona tili: to'liq mock #2",
  minutes: 180,
  format: 'standard',
  sections: [
    { title: '1–17: til va adabiyot', questions: m2Part1 },
    { title: "18–22: 1-matn", passage: m2Text1, questions: m2Read1 },
    { title: "23–27: 2-matn", passage: m2Text2, questions: m2Read2 },
    { title: "28–32: 3-matn", passage: m2Text3, questions: m2Read3 },
    { title: '33–35: moslashtirish', questions: m2Match },
    { title: '36–44: tahlil (a, b)', questions: m2Open },
    { title: '45: insho', questions: [essay("Maktabda o'quvchilarning mobil telefondan foydalanishini taqiqlash kerakmi?")] },
  ],
};

const tests: SeedTest[] = [mock1, mock2];

export default tests;
