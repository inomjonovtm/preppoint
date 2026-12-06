/**
 * Milliy sertifikat — Huquq: mavzu mashqlari (Oila huquqi; Ma'muriy va jinoyat huquqi; Inson huquqlari) (PrepPoint v2).
 * Barcha savollar PrepPoint uchun original yozilgan; amaldagi qonunchilik (Oila kodeksi, Jinoyat kodeksi,
 * Ma'muriy javobgarlik to'g'risidagi kodeks, 2023-yilgi Konstitutsiya) tamoyillariga tayanadi, modda raqamlari so'ralmaydi.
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

// ---------------------------------------------------------------------------------------------------------------
// Mashq testi yasovchi
// ---------------------------------------------------------------------------------------------------------------

const OILA = 'Oila huquqi';
const MJ = "Ma'muriy va jinoyat huquqi";
const IH = 'Inson huquqlari';

const LABEL: Record<Diff, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const MINUTES: Record<Diff, number> = { 1: 15, 2: 20, 3: 25 };

const practice = (topic: string, d: Diff, seed: number, questions: SeedQuestion[]): SeedTest => ({
  exam: 'milliy',
  subject: 'huquq',
  kind: 'practice',
  topic,
  title: `Mashq: ${topic} (${LABEL[d]})`,
  minutes: MINUTES[d],
  sections: [{ title: 'Test', questions: balance(questions, seed) }],
});

// ---------------------------------------------------------------------------------------------------------------
// Oila huquqi
// ---------------------------------------------------------------------------------------------------------------

const oila1 = practice(OILA, 1, 7101, [
  mc(OILA, 1, "O'zbekiston Respublikasida nikoh, oila va qarindoshlik munosabatlarini asosan qaysi hujjat tartibga soladi?", [
    'Oila kodeksi',
    'Mehnat kodeksi',
    "Ma'muriy javobgarlik to'g'risidagi kodeks",
    'Jinoyat-protsessual kodeksi',
  ], "Nikoh tuzish va bekor qilish, er-xotin, ota-ona va bolalarning huquq va majburiyatlari, aliment, farzandlikka olish masalalari Oila kodeksida belgilangan. Mehnat kodeksi mehnat munosabatlarini, Jinoyat-protsessual kodeksi jinoyat ishlarini yuritish tartibini tartibga soladi. Demak, to'g'ri javob — Oila kodeksi."),
  sh(OILA, 1, "O'zbekistonda erkaklar va ayollar uchun belgilangan nikoh yoshini toping. Javobni butun son ko'rinishida yozing (yoshda).", '18',
    "Oila kodeksiga ko'ra nikoh yoshi erkaklar va ayollar uchun bir xil — o'n sakkiz yosh. Avvallari ayollar uchun nikoh yoshi 17 edi, keyinchalik u 18 yoshga tenglashtirilgan. Javob: 18."),
  mc(OILA, 1, 'Quyidagilardan qaysi biri huquqiy ahamiyatga ega bo\'lgan nikoh hisoblanadi?', [
    "Fuqarolik holati dalolatnomalarini yozish (FHDYo) organlarida ro'yxatdan o'tkazilgan nikoh",
    "Faqat diniy marosim (nikoh o'qitish) bilan tuzilgan nikoh",
    "Mahallada to'y o'tkazilib, qo'ni-qo'shnilar guvoh bo'lgan nikoh",
    "Ikki tomon o'zaro tilxat yozib, uni saqlab qo'ygan nikoh",
  ], "Qonunga ko'ra faqat FHDYo organlarida ro'yxatdan o'tkazilgan nikoh er-xotinning huquq va majburiyatlarini vujudga keltiradi. Diniy marosim, to'y yoki o'zaro tilxat davlat ro'yxatidan o'tkazishning o'rnini bosmaydi. Shuning uchun to'g'ri javob — FHDYo organlarida ro'yxatdan o'tkazilgan nikoh."),
  mc(OILA, 1, "Konstitutsiya va Oila kodeksiga ko'ra nikoh nimaga asoslanadi?", [
    "Nikohlanuvchilarning ixtiyoriy roziligi va teng huquqliligiga",
    'Ota-onalarning qaroriga',
    "Nikohlanuvchilarning bir millatga mansubligiga",
    "Kuyovning alohida uy-joyga ega bo'lishiga",
  ], "Konstitutsiyada nikoh nikohlanuvchilarning ixtiyoriy roziligi va teng huquqliligiga asoslanishi belgilangan. Ota-onaning qarori, millat yoki uy-joy nikoh tuzish sharti emas. Majburlab nikohga kiritish esa qonunga zid."),
  mc(OILA, 1, "Nikoh tuzish to'g'risidagi ariza berilgandan keyin nikoh, umumiy qoidaga ko'ra, qancha vaqt o'tgach tuziladi?", [
    'Bir oy o\'tgach',
    "Uch kun o'tgach",
    "Olti oy o'tgach",
    "Bir yil o'tgach",
  ], "Oila kodeksiga ko'ra nikoh ariza berilgan kundan boshlab bir oy o'tgach, nikohlanuvchilarning shaxsan ishtirokida tuziladi. Uzrli sabablar bo'lsa, FHDYo organi bu muddatni qisqartirishi, alohida hollarda esa ariza berilgan kuni ham nikohni ro'yxatdan o'tkazishi mumkin. Umumiy qoida — bir oy."),
  mc(OILA, 1, "Er-xotinning nikoh davomida ish haqidan jamg'arib sotib olgan mol-mulki, agar nikoh shartnomasida boshqacha kelishilmagan bo'lsa, kimga tegishli bo'ladi?", [
    "Er-xotinning umumiy birgalikdagi mulki hisoblanadi",
    "Faqat mulk qaysi biri nomiga rasmiylashtirilgan bo'lsa, o'shaniki",
    'Faqat erning shaxsiy mulki hisoblanadi',
    "Er-xotinning ota-onalariga teng ulushda tegishli bo'ladi",
  ], "Nikoh davomida orttirilgan mol-mulk, kimning nomiga rasmiylashtirilganidan qat'i nazar, er-xotinning umumiy birgalikdagi mulki hisoblanadi. Bu qoidani faqat nikoh shartnomasi bilan o'zgartirish mumkin. Demak, mulk ikkalasiga birgalikda tegishli."),
  mc(OILA, 1, 'Quyidagi holatlardan qaysi biri nikoh tuzishga to\'sqinlik qiladi?', [
    "Shaxslardan biri boshqa ro'yxatdan o'tgan nikohda turgani",
    "Nikohlanuvchilarning turli dinlarga e'tiqod qilishi",
    "Nikohlanuvchilarning turli millatga mansubligi",
    "Nikohlanuvchilar yoshi o'rtasidagi farq 10 yildan ortiqligi",
  ], "Oila kodeksi nikoh tuzishga to'sqinlik qiluvchi holatlarni sanab o'tadi: shaxslardan birining boshqa ro'yxatdan o'tgan nikohda turishi, yaqin qarindoshlik, farzandlikka oluvchi va farzandlikka olingan o'rtasidagi munosabat, sud tomonidan muomalaga layoqatsiz deb topilganlik. Din, millat yoki yosh farqi to'siq emas. To'g'ri javob — boshqa nikohda turganlik."),
  mc(OILA, 1, "Konstitutsiyaga ko'ra ota-onalar o'z farzandlarini qachongacha boqishi va tarbiyalashi shart?", [
    'Farzandlari voyaga yetgunga qadar',
    "Farzandlari o'n to'rt yoshga to'lgunga qadar",
    "Farzandlari o'n olti yoshga to'lgunga qadar",
    "Farzandlari uylangunga yoki turmushga chiqqunga qadar",
  ], "Konstitutsiyada ota-onalar o'z farzandlarini voyaga yetgunlariga qadar boqish va tarbiyalashga majbur ekanligi mustahkamlangan. Voyaga yetish yoshi — 18 yosh. 14 va 16 yosh boshqa huquqiy oqibatlar bilan bog'liq, nikoh esa bu majburiyatning chegarasi emas."),
  mc(OILA, 1, "Konstitutsiyaga ko'ra voyaga yetgan, mehnatga layoqatli farzandlarning ota-onalariga nisbatan burchi qaysi?", [
    "Ota-onalari haqida g'amxo'rlik qilish",
    'Ota-onalarining barcha qarzlarini to\'lash',
    "Ota-onalari bilan albatta bir uyda yashash",
    'Ota-onalarining kasbini davom ettirish',
  ], "Konstitutsiyada voyaga yetgan, mehnatga layoqatli farzandlar o'z ota-onalari haqida g'amxo'rlik qilishga majburligi belgilangan. Qarzlarni to'lash, bir uyda yashash yoki kasbni davom ettirish qonuniy majburiyat emas. To'g'ri javob — ota-onalar haqida g'amxo'rlik qilish."),
  sh(OILA, 1, "Qonunda belgilangan hollarda bir oila a'zosi ikkinchisini (masalan, ota voyaga yetmagan farzandini) ta'minlash uchun to'laydigan mablag' qanday ataladi? Javobni bitta so'z bilan yozing.", ['aliment', 'alimentlar', 'aliment puli', 'алимент'],
    "Oila a'zosini ta'minlash uchun ixtiyoriy kelishuv yoki sud qarori bilan to'lanadigan mablag' aliment deyiladi. Masalan, ota-ona voyaga yetmagan bolalariga, voyaga yetgan farzandlar esa yordamga muhtoj mehnatga layoqatsiz ota-onalariga aliment to'lashi mumkin. Javob: aliment."),
]);

const oila2 = practice(OILA, 2, 7102, [
  mc(OILA, 2, "Uzrli sabablar (masalan, homiladorlik yoki bola tug'ilishi) bo'lganda nikoh yoshi qaysi organ tomonidan va ko'pi bilan qanchaga kamaytirilishi mumkin?", [
    "Tuman (shahar) hokimi tomonidan ko'pi bilan bir yilga",
    "FHDYo organi tomonidan ko'pi bilan ikki yilga",
    "Sud tomonidan ko'pi bilan uch yilga",
    "Ota-onalarning notarial roziligi bilan cheklovsiz",
  ], "Oila kodeksiga ko'ra uzrli sabablar bo'lganda nikohlanuvchilarning iltimosiga binoan tuman yoki shahar hokimi nikoh yoshini ko'pi bilan bir yilga kamaytirishi mumkin. Shunday qilib, eng erta nikoh yoshi 17 yosh bo'ladi. Ota-onaning roziligi nikoh yoshini kamaytirish uchun asos emas."),
  mc(OILA, 2, "Nikoh shartnomasi qanday shaklda tuziladi?", [
    "Yozma shaklda tuzilib, notarial tasdiqlanadi",
    "Og'zaki kelishuv shaklida, guvohlar ishtirokida",
    "Faqat sud qarori bilan tasdiqlanadi",
    "Mahalla fuqarolar yig'inida ro'yxatdan o'tkaziladi",
  ], "Nikoh shartnomasi er-xotinning nikohdagi va nikoh bekor bo'lgandan keyingi mulkiy huquq va majburiyatlarini belgilaydi. U yozma shaklda tuziladi va notarial tasdiqlanishi shart; aks holda haqiqiy hisoblanmaydi. Uni nikoh ro'yxatga olinguncha ham, nikoh davomida ham tuzish mumkin."),
  mc(OILA, 2, "Quyidagilardan qaysi biri er yoki xotinning shaxsiy mulki hisoblanadi?", [
    "Xotinning nikoh davomida ota-onasidan meros sifatida olgan uyi",
    "Er-xotin nikoh davomida ish haqidan jamg'arib sotib olgan avtomobil",
    "Nikoh davomida er nomiga sotib olingan dala hovli",
    "Er-xotinning nikoh davomidagi daromadi hisobidan ochilgan bank omonati",
  ], "Er-xotinning har birining nikohgacha bo'lgan mol-mulki, shuningdek nikoh davomida hadya yoki meros tariqasida olgan mol-mulki uning shaxsiy mulki hisoblanadi. Nikoh davomida umumiy daromad hisobidan olingan avtomobil, dala hovli va omonat esa, kimning nomida bo'lishidan qat'i nazar, umumiy mulkdir. Demak, meros qilib olingan uy — xotinning shaxsiy mulki."),
  mc(OILA, 2, "Qaysi holatda nikoh sudsiz, FHDYo organlarida bekor qilinadi (o'zaro rozilik asosida)?", [
    "Er-xotin o'zaro rozi bo'lsa va ularning voyaga yetmagan umumiy farzandlari bo'lmasa",
    "Er-xotindan biri xohlasa, ikkinchisining roziligisiz ham",
    "Voyaga yetmagan farzandlari bo'lsa ham, mahalla roziligi bilan",
    "Faqat nikoh tuzilganidan keyin kamida bir yil o'tgan bo'lsa",
  ], "Voyaga yetmagan umumiy farzandi bo'lmagan er-xotin nikohdan ajralishga o'zaro rozi bo'lsa, nikoh FHDYo organlarida bekor qilinadi. Voyaga yetmagan farzandlar bo'lsa yoki tomonlardan biri rozi bo'lmasa, ish sudda ko'riladi. Mahallaning roziligi nikohni bekor qilish uchun asos emas."),
  mc(OILA, 2, "Nikohdan ajratish to'g'risidagi ishni ko'rayotgan sud er-xotinga yarashish uchun ko'pi bilan qancha muddat tayinlashi mumkin?", [
    'Olti oygacha',
    'Bir oygacha',
    'Ikki yilgacha',
    'Uch yilgacha',
  ], "Oila kodeksiga ko'ra sud er-xotinni yarashtirish choralarini ko'radi va ularga olti oygacha yarashish muddati tayinlashga haqli. Agar yarashish natija bermasa va oilani saqlab qolish mumkin emasligi aniqlansa, sud nikohni bekor qiladi."),
  sh(OILA, 2, "Voyaga yetmagan bitta farzand uchun ota-onadan undiriladigan aliment uning ish haqi (daromadi)ning qanday qismini tashkil etadi? Javobni foizda yozing (faqat son).", '25',
    "Oila kodeksiga ko'ra voyaga yetmagan bolalar uchun aliment ota-onaning daromadidan: bir bola uchun to'rtdan bir, ikki bola uchun uchdan bir, uch va undan ortiq bola uchun yarmi miqdorida undiriladi. To'rtdan bir qism $\\frac{1}{4} = 25\\%$. Javob: 25."),
  mc(OILA, 2, 'Ota-onalik huquqidan mahrum qilish qaysi tartibda amalga oshiriladi?', [
    'Faqat sud tartibida',
    "Vasiylik va homiylik organining qarori bilan",
    'Tuman hokimining qarori bilan',
    "Mahalla fuqarolar yig'inining qarori bilan",
  ], "Ota-onalik huquqidan mahrum qilish eng og'ir oilaviy-huquqiy chora bo'lib, faqat sud tartibida amalga oshiriladi. Vasiylik va homiylik organi, prokuror yoki boshqa ota-ona sudga murojaat qilishi mumkin, lekin qarorni faqat sud chiqaradi."),
  sh(OILA, 2, "Necha yoshga to'lgan bolaning ismi yoki familiyasini o'zgartirishga faqat uning roziligi bilan yo'l qo'yiladi? Javobni butun son ko'rinishida yozing.", '10',
    "Oila kodeksiga ko'ra o'n yoshga to'lgan bolaning ismi yoki familiyasini o'zgartirish faqat uning roziligi bilan mumkin. Shu yoshdan boshlab bolani farzandlikka olish uchun ham uning roziligi talab qilinadi. Javob: 10."),
  mc(OILA, 2, "O'zbekistonda bolani farzandlikka olish qaysi organ tomonidan amalga oshiriladi?", [
    "Sud tomonidan, vasiylik va homiylik organining xulosasi hisobga olinib",
    'FHDYo organi tomonidan, ariza asosida',
    'Tuman hokimining qarori bilan',
    "Notarius tomonidan, tomonlarning kelishuvi asosida",
  ], "Oila kodeksiga ko'ra farzandlikka olish sud tomonidan, vasiylik va homiylik organining fikrini hisobga olgan holda amalga oshiriladi. Farzandlikka olish sir saqlanadi va bu sir qonun bilan himoya qilinadi. FHDYo organi esa sud qaroridan keyin farzandlikka olishni ro'yxatga oladi."),
  mc(OILA, 2, "O'n to'rt yoshga to'lmagan, ota-ona qaramog'idan mahrum bo'lgan bolaning huquq va manfaatlarini himoya qilish uchun qanday huquqiy institut belgilanadi?", [
    'Vasiylik',
    'Homiylik',
    'Emansipatsiya',
    'Nikoh shartnomasi',
  ], "Ota-ona qaramog'idan mahrum bo'lgan 14 yoshga to'lmagan bolalar ustidan vasiylik, 14 yoshdan 18 yoshgacha bo'lganlar ustidan esa homiylik belgilanadi. Emansipatsiya — voyaga yetmaganni to'liq muomalaga layoqatli deb e'lon qilish, nikoh shartnomasi esa er-xotinning mulkiy kelishuvi. To'g'ri javob — vasiylik."),
]);

const oila3 = practice(OILA, 3, 7103, [
  mc(OILA, 3, "Vaziyat. Bobur (20 yosh) va Malika (17 yosh) nikohdan o'tmoqchi, Malika homilador. Ular nikoh tuzishi mumkinmi?", [
    "Mumkin: uzrli sabab borligi uchun tuman (shahar) hokimi nikoh yoshini bir yilga kamaytirishi mumkin",
    "Mumkin emas: Malika 18 yoshga to'lmaguncha hech qanday holatda nikoh tuzilmaydi",
    "Mumkin: buning uchun Malikaning ota-onasi roziligini notarial tasdiqlashi kifoya",
    "Mumkin: avval diniy nikoh o'qitilsa, FHDYo uni keyinroq tan oladi",
  ], "Nikoh yoshi 18 yosh, lekin homiladorlik, bola tug'ilishi kabi uzrli sabablar bo'lganda tuman yoki shahar hokimi nikoh yoshini ko'pi bilan bir yilga kamaytirishi mumkin. Malika 17 yoshda, ya'ni bir yillik kamaytirish doirasida. Ota-onaning roziligi yoki diniy marosim bu masalani hal qilmaydi."),
  mc(OILA, 3, "Vaziyat. Er nikohdan ajralish uchun sudga murojaat qilmoqchi. Xotini homilador va ajralishga rozi emas. Qonunga ko'ra qanday yechim to'g'ri?", [
    "Er xotinning roziligisiz uning homiladorligi davrida va bola tug'ilganidan keyin bir yil mobaynida ajralish to'g'risida ish qo'zg'ata olmaydi",
    "Sud da'voni qabul qilib, er-xotinga olti oylik yarashish muddati beradi, so'ng nikohni bekor qiladi",
    "Er FHDYo organiga ariza berib, bir oydan keyin nikohdan ajraladi",
    "Er da'voni faqat mahalla fuqarolar yig'inining roziligi bilan qo'zg'atishi mumkin",
  ], "Oila kodeksi homilador ayol va yangi tug'ilgan bolani himoya qiladi: er xotinining roziligisiz uning homiladorligi davrida va bola tug'ilganidan keyin bir yil mobaynida ajralish to'g'risida ish qo'zg'atishga haqli emas. Shuning uchun sud bunday da'voni ko'rmaydi. Xotinning o'zi esa bu davrda ham ajralish uchun murojaat qilishi mumkin."),
  mc(OILA, 3, "Vaziyat. Er-xotin nikohdan ajralishga ikkalasi ham rozi, ularning 7 va 12 yoshli ikki farzandi bor. Nikoh qayerda bekor qilinadi?", [
    "Sudda, chunki ularning voyaga yetmagan umumiy farzandlari bor",
    "FHDYo organida, chunki er-xotin o'zaro rozi",
    "Mahalla fuqarolar yig'inida, yarashtirish komissiyasi xulosasi bilan",
    "Notarius huzurida, ajralish kelishuvini tasdiqlash orqali",
  ], "FHDYo organida o'zaro rozilik bilan ajralish faqat er-xotinning voyaga yetmagan umumiy farzandlari bo'lmaganda mumkin. Bu oilada ikki voyaga yetmagan bola bor, shuning uchun ish sudda ko'riladi. Sud bolalar kim bilan yashashi va aliment masalalarini ham hal qiladi."),
  mc(OILA, 3, "Vaziyat. Zarinaning eri jinoyat sodir etgani uchun 5 yil muddatga ozodlikdan mahrum qilindi. Ularning 4 yoshli farzandi bor. Zarina nikohdan ajralmoqchi. Qaysi javob to'g'ri?", [
    "U voyaga yetmagan farzandi borligidan qat'i nazar, FHDYo organida nikohni bekor qildirishi mumkin",
    "Faqat sud orqali, chunki ularning voyaga yetmagan farzandi bor",
    "Er jazo muddatini o'tab chiqmaguncha nikohni bekor qilib bo'lmaydi",
    "Faqat erning yozma roziligi bo'lsa, FHDYo organida ajralish mumkin",
  ], "Er-xotindan biri bedarak yo'qolgan, muomalaga layoqatsiz deb topilgan yoki kamida uch yil muddatga ozodlikdan mahrum qilingan bo'lsa, ikkinchi tomon voyaga yetmagan farzandlar bo'lishidan qat'i nazar FHDYo organida nikohni bekor qildirishi mumkin. Erga 5 yil jazo tayinlangan — bu uch yildan ko'p. Shuning uchun Zarina FHDYo orqali ajralishi mumkin."),
  sh(OILA, 3, "Vaziyat. Nikohdan ajralgan otaning oylik daromadi 6 000 000 so'm. Unga voyaga yetmagan ikki farzandi uchun Oila kodeksida belgilangan ulushda aliment tayinlandi. Har oy jami qancha aliment undiriladi? Javobni so'mda, butun son ko'rinishida yozing.", ['2000000', '2 000 000'],
    "Ikki voyaga yetmagan bola uchun aliment ota-onaning daromadidan uchdan bir qism miqdorida undiriladi. $6\\,000\\,000 : 3 = 2\\,000\\,000$ so'm. Bu summa ikki bola uchun jami hisoblanadi. Javob: 2 000 000 so'm."),
  mc(OILA, 3, "Ajrashgan er-xotinning umumiy mol-mulkini bo'lish to'g'risidagi talablariga qanday da'vo muddati qo'llaniladi?", [
    "Uch yillik da'vo muddati",
    "Bir yillik da'vo muddati",
    "O'n yillik da'vo muddati",
    "Da'vo muddati qo'llanilmaydi, talab istalgan vaqtda qo'yiladi",
  ], "Oila kodeksiga ko'ra nikohdan ajralgan er-xotinning umumiy mol-mulkini bo'lish to'g'risidagi talablariga uch yillik da'vo muddati qo'llaniladi. Bu umumiy fuqarolik-huquqiy da'vo muddatiga mos keladi. Muddat o'tib ketsa, sud da'voni rad etishi mumkin."),
  mc(OILA, 3, "Vaziyat. Sud farzandiga nisbatan shafqatsiz munosabatda bo'lgan otani ota-onalik huquqidan mahrum qildi. Ota endi «men bolaga aliment to'lamayman» deyapti. Qonunga ko'ra qaysi javob to'g'ri?", [
    "Ota-onalik huquqidan mahrum qilish uni bolani ta'minlash majburiyatidan ozod qilmaydi, aliment to'lanadi",
    "Ota-onalik huquqidan mahrum bo'lgan shaxsning barcha majburiyatlari ham bekor bo'ladi",
    "Aliment faqat bola 10 yoshga to'lgunga qadar to'lanadi",
    "Aliment faqat bolaning o'zi rozilik bildirsa to'lanadi",
  ], "Ota-onalik huquqidan mahrum qilingan shaxs bolaga nisbatan huquqlarini (tarbiyalash, vakillik, imtiyozlar va hokazo) yo'qotadi. Ammo Oila kodeksiga ko'ra bu uni o'z bolasiga ta'minot berish majburiyatidan ozod qilmaydi. Demak, ota aliment to'lashda davom etadi."),
  mc(OILA, 3, "Vaziyat. 31 yoshli er-xotin o'zlariga qarindosh bo'lmagan 17 yoshli o'smirni farzandlikka olmoqchi. Bu mumkinmi?", [
    "Mumkin emas: farzandlikka oluvchi va olinuvchi yoshidagi farq kamida 15 yil bo'lishi shart",
    "Mumkin: farzandlikka oluvchilar voyaga yetgan va o'smir rozilik bildirsa, boshqa shart yo'q",
    "Mumkin: vasiylik va homiylik organi rozi bo'lsa, yosh farqi ahamiyatga ega emas",
    "Mumkin emas: farzandlikka faqat 10 yoshga to'lmagan bolalar olinadi",
  ], "Oila kodeksiga ko'ra farzandlikka oluvchi va farzandlikka olinuvchi yoshidagi farq kamida 15 yil bo'lishi kerak (o'gay ota yoki ona va bolaning yaqin qarindoshlari bundan mustasno). Bu holatda farq $31 - 17 = 14$ yil, ya'ni yetarli emas. 18 yoshga to'lmagan har qanday bola farzandlikka olinishi mumkin, 10 yoshdan katta bo'lsa — uning roziligi bilan."),
  mc(OILA, 3, "Vaziyat. Xotin eri tomonidan muntazam ravishda oilaviy zo'ravonlikka uchragani sababli nikohdan ajralish uchun sudga murojaat qildi. Er sud majlisida yarashish uchun muhlat berishni so'radi. Sud qanday yo'l tutadi?", [
    "Yarashish muddati tayinlanmaydi, chunki ariza beruvchi oilaviy zo'ravonlik qurboni",
    "Albatta olti oylik yarashish muddati tayinlaydi",
    "Bir yillik yarashish muddati tayinlab, ishni to'xtatadi",
    "Ishni yarashtirish uchun mahalla fuqarolar yig'iniga yuboradi va ko'rmaydi",
  ], "Odatda sud er-xotinga olti oygacha yarashish muddati tayinlashi mumkin. Biroq Oila kodeksiga ko'ra ariza beruvchi oilaviy zo'ravonlik qurboni bo'lsa, bunday muddat tayinlanmaydi. Bu qoida jabrlanuvchini zo'ravon bilan birga yashashga majburlashning oldini oladi."),
  sh(OILA, 3, "Vaziyat. Er vafot etgan kundan keyin 280 kun o'tgach xotin farzand ko'rdi. Qonunga ko'ra nikoh tugaganidan keyin necha kun ichida tug'ilgan bola shu nikohdan tug'ilgan hisoblanadi (marhum er uning otasi deb yoziladi)? Javobni butun son ko'rinishida yozing.", '300',
    "Oila kodeksiga ko'ra nikoh er-xotindan birining vafoti, nikohdan ajralish yoki nikohning haqiqiy emas deb topilishi bilan tugaganidan keyin uch yuz kun ichida tug'ilgan bola nikohda tug'ilgan hisoblanadi. 280 kun 300 kundan kam, shuning uchun marhum er bolaning otasi deb yoziladi. Javob: 300."),
]);

// ---------------------------------------------------------------------------------------------------------------
// Ma'muriy va jinoyat huquqi
// ---------------------------------------------------------------------------------------------------------------

const mj1 = practice(MJ, 1, 7104, [
  sh(MJ, 1, "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra, umumiy qoidaga muvofiq, ma'muriy huquqbuzarlik sodir etgan vaqtda necha yoshga to'lgan shaxs ma'muriy javobgarlikka tortiladi? Javobni butun son ko'rinishida yozing.", '16',
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra huquqbuzarlik sodir etgan paytda o'n olti yoshga to'lgan shaxslar ma'muriy javobgarlikka tortiladi. Kodeksning o'zida ayrim huquqbuzarliklar uchun boshqacha qoida belgilanishi mumkin, lekin umumiy yosh — 16. Javob: 16."),
  mc(MJ, 1, "Qaysi qilmishlar jinoyat ekanligi va ular uchun qanday jazo tayinlanishi qaysi hujjatda belgilanadi?", [
    'Jinoyat kodeksida',
    "Ma'muriy javobgarlik to'g'risidagi kodeksda",
    'Jinoyat-protsessual kodeksida',
    'Fuqarolik kodeksida',
  ], "Qilmishning jinoiyligi va jazolanishi faqat Jinoyat kodeksi bilan belgilanadi. Jinoyat-protsessual kodeksi jinoyat ishlarini tergov qilish va sudda ko'rish tartibini, Ma'muriy javobgarlik to'g'risidagi kodeks esa ma'muriy huquqbuzarliklarni tartibga soladi. To'g'ri javob — Jinoyat kodeksi."),
  mc(MJ, 1, "Quyidagilardan qaysi biri ma'muriy jazo turi hisoblanadi?", [
    "Ma'muriy qamoqqa olish",
    "Umrbod ozodlikdan mahrum qilish",
    "Intizomiy qismga jo'natish",
    'Hayfsan',
  ], "Ma'muriy jazolarga ma'muriy ogohlantirish, jarima, musodara qilish, maxsus huquqdan mahrum qilish, majburiy jamoat ishlari, ma'muriy qamoqqa olish va chet elliklarni ma'muriy chiqarib yuborish kiradi. Umrbod ozodlikdan mahrum qilish va intizomiy qismga jo'natish — jinoiy jazolar, hayfsan esa mehnat qonunchiligidagi intizomiy jazo. To'g'ri javob — ma'muriy qamoqqa olish."),
  mc(MJ, 1, "2023-yilgi Konstitutsiyaga ko'ra O'zbekistonda o'lim jazosi qanday maqomga ega?", [
    'Taqiqlangan',
    "Faqat o'ta og'ir jinoyatlar uchun qo'llaniladi",
    'Faqat urush davrida qo\'llaniladi',
    "Sud ixtiyoriga ko'ra tayinlanishi mumkin",
  ], "O'zbekistonda o'lim jazosi 2008-yil 1-yanvardan bekor qilingan, uning o'rniga umrbod ozodlikdan mahrum qilish joriy etilgan. 2023-yilgi Konstitutsiyada esa o'lim jazosining taqiqlanishi to'g'ridan-to'g'ri mustahkamlangan. Demak, o'lim jazosi hech qanday holatda qo'llanilmaydi."),
  mc(MJ, 1, "Aybsizlik prezumpsiyasining mazmuni qaysi javobda to'g'ri ko'rsatilgan?", [
    "Jinoyat sodir etganlikda ayblanayotgan shaxsning aybi qonunda nazarda tutilgan tartibda sudda isbotlanmaguncha u aybsiz hisoblanadi",
    "Gumon qilinuvchi o'zining aybsizligini o'zi isbotlashi shart",
    "Ayblanuvchi tergov tugaguncha aybdor hisoblanadi",
    "Prokuror ayblov e'lon qilgan paytdan boshlab shaxs aybdor hisoblanadi",
  ], "Konstitutsiyaga ko'ra jinoyat sodir etganlikda ayblanayotgan shaxsning aybi qonunda nazarda tutilgan tartibda sudda oshkora ko'rib chiqilib isbotlanmaguncha u aybsiz hisoblanadi. Ayblanuvchi o'z aybsizligini isbotlashga majbur emas, aybdorlikka oid shubhalar esa uning foydasiga hal qilinadi. Tergov yoki ayblov e'lon qilinishi shaxsni aybdor qilmaydi."),
  mc(MJ, 1, "Jinoyat qonunchiligida boshqa shaxsni jinoyat sodir etishga ko'ndirgan (undagan) shaxs qanday ataladi?", [
    'Dalolatchi',
    'Tashkilotchi',
    'Yordamchi',
    'Bajaruvchi',
  ], "Jinoyat kodeksi ishtirokchilarning to'rt turini ajratadi: bajaruvchi, tashkilotchi, dalolatchi va yordamchi. Boshqa shaxsni jinoyat sodir etishga ko'ndirgan shaxs dalolatchi deyiladi. Tashkilotchi jinoyatni uyushtiradi va unga rahbarlik qiladi, yordamchi maslahat, vosita yoki to'siqlarni bartaraf etish bilan ko'maklashadi, bajaruvchi esa jinoyatni bevosita sodir etadi."),
  mc(MJ, 1, "Mast holatda jinoyat sodir etgan shaxs qanday javobgarlikka tortiladi?", [
    "Javobgarlikdan ozod etilmaydi",
    "Mast bo'lgani uchun javobgarlikdan ozod etiladi",
    "Aqli noraso deb topiladi va javobgarlikka tortilmaydi",
    "Jinoiy emas, faqat ma'muriy javobgarlikka tortiladi",
  ], "Jinoyat kodeksiga ko'ra mast holatda jinoyat sodir etgan shaxs javobgarlikdan ozod etilmaydi. Mastlik shaxsni aqli noraso deb topish uchun ham asos bo'lmaydi, chunki u o'zini bu holatga o'zi solgan."),
  sh(MJ, 1, "2023-yilgi Konstitutsiyaga ko'ra shaxs sudning qarorisiz necha soatdan ortiq ushlab turilishi mumkin emas? Javobni butun son ko'rinishida yozing.", '48',
    "Konstitutsiyada shaxs sudning qarorisiz qirq sakkiz soatdan ortiq muddat ushlab turilishi mumkin emasligi belgilangan. Bu qoida «Habeas corpus» tamoyilini ifodalaydi: shaxsni qamoqqa olish masalasini faqat sud hal qiladi. Javob: 48."),
  mc(MJ, 1, "Jinoyat huquqida aybning qaysi ikki shakli ajratiladi?", [
    'Qasd va ehtiyotsizlik',
    "Tayyorgarlik va suiqasd",
    "Bajaruvchilik va yordamchilik",
    "Zaruriy mudofaa va oxirgi zarurat",
  ], "Ayb — shaxsning o'z qilmishi va uning oqibatlariga ruhiy munosabati; uning ikki shakli bor: qasd va ehtiyotsizlik. Tayyorgarlik va suiqasd — jinoyat bosqichlari, bajaruvchi va yordamchi — ishtirokchilar turlari, zaruriy mudofaa va oxirgi zarurat esa qilmishning jinoiyligini istisno qiluvchi holatlar."),
  mc(MJ, 1, "Quyidagi qilmishlardan qaysi biri jinoyat hisoblanmaydi?", [
    "Zaruriy mudofaa holatida hujum qilayotgan shaxsga uning chegarasidan chiqmasdan zarar yetkazish",
    "O'zganing mulkini yashirincha talon-taroj qilish (o'g'rilik)",
    "Aldash yo'li bilan o'zganing mulkini egallash (firibgarlik)",
    "Qasddan badanga og'ir shikast yetkazish",
  ], "Zaruriy mudofaa — qilmishning jinoiyligini istisno qiluvchi holat: o'zini yoki boshqalarni ijtimoiy xavfli tajovuzdan himoya qilib, zaruriy mudofaa chegarasidan chiqmasdan hujumchiga zarar yetkazish jinoyat emas. O'g'rilik, firibgarlik va qasddan badanga og'ir shikast yetkazish esa Jinoyat kodeksida jinoyat sifatida belgilangan."),
]);

const mj2 = practice(MJ, 2, 7105, [
  mc(MJ, 2, "Jinoyat kodeksiga ko'ra jinoyatlar xususiyati va ijtimoiy xavflilik darajasiga qarab qaysi toifalarga bo'linadi?", [
    "Ijtimoiy xavfi katta bo'lmagan, unchalik og'ir bo'lmagan, og'ir va o'ta og'ir jinoyatlar",
    "Yengil, o'rtacha va og'ir jinoyatlar",
    "Qasddan va ehtiyotsizlik orqasida sodir etilgan jinoyatlar",
    "Davlatga qarshi, shaxsga qarshi va mulkka qarshi jinoyatlar",
  ], "Jinoyat kodeksi jinoyatlarni to'rt toifaga bo'ladi: ijtimoiy xavfi katta bo'lmagan, unchalik og'ir bo'lmagan, og'ir va o'ta og'ir jinoyatlar. Toifa qilmish uchun nazarda tutilgan jazoning eng ko'p muddati va aybning shakliga qarab aniqlanadi. Qasd va ehtiyotsizlik — aybning shakllari, «davlatga, shaxsga, mulkka qarshi» esa kodeksning maxsus qismidagi bo'linish."),
  mc(MJ, 2, "Qilmishning jinoiyligini bekor qiluvchi yoki jazoni yengillashtiruvchi yangi jinoyat qonuni avval sodir etilgan qilmishlarga nisbatan qanday kuchga ega?", [
    "Orqaga qaytish kuchiga ega, ya'ni avval sodir etilgan qilmishlarga ham qo'llaniladi",
    "Orqaga qaytish kuchiga ega emas, faqat yangi qilmishlarga qo'llaniladi",
    "Faqat sud hukmi chiqmagan ishlarga, sud ruxsati bilan qo'llaniladi",
    "Faqat jazoni o'tab bo'lgan shaxslarga qo'llaniladi",
  ], "Jinoyat kodeksiga ko'ra qilmishning jinoiyligini bekor qiluvchi, jazoni yengillashtiruvchi yoki shaxsning holatini boshqacha tarzda yaxshilovchi qonun orqaga qaytish kuchiga ega. Qilmishni jinoyat deb belgilovchi yoki javobgarlikni og'irlashtiruvchi qonun esa orqaga qaytish kuchiga ega emas. Bu tamoyil shaxsni qonun o'zgarishidan himoya qiladi."),
  mc(MJ, 2, "Jinoyat kodeksiga ko'ra umrbod ozodlikdan mahrum qilish jazosi kimlarga tayinlanmaydi?", [
    "Ayollarga, jinoyatni 18 yoshga to'lmasdan sodir etganlarga va 60 yoshdan oshgan erkaklarga",
    "Faqat birinchi marta jinoyat sodir etganlarga",
    "Faqat harbiy xizmatchilar va davlat xizmatchilariga",
    "Faqat 70 yoshdan oshgan erkak va ayollarga",
  ], "Umrbod ozodlikdan mahrum qilish — Jinoyat kodeksidagi eng og'ir jazo. U ayollarga, jinoyatni o'n sakkiz yoshga to'lmasdan sodir etgan shaxslarga va oltmish yoshdan oshgan erkaklarga tayinlanmaydi. Birinchi marta jinoyat sodir etish yoki kasb bu jazoni istisno qilmaydi."),
  mc(MJ, 2, "Shaxs jinoyat sodir etish uchun qurol sotib oldi va voqea joyini o'rganib chiqdi, ammo jinoyatni boshlashga ulgurmay ushlandi. Bu jinoiy faoliyatning qaysi bosqichi?", [
    "Jinoyatga tayyorgarlik ko'rish",
    "Jinoyat sodir etishga suiqasd qilish",
    "Tamom bo'lgan jinoyat",
    "Jinoyat sodir etishdan ixtiyoriy qaytish",
  ], "Jinoyat sodir etish uchun vosita va qurollarni topish, sharoit yaratish — jinoyatga tayyorgarlik ko'rish bosqichi. Suiqasd — jinoyatni bevosita sodir etishga qaratilgan, ammo shaxsning irodasiga bog'liq bo'lmagan sabablarga ko'ra oxiriga yetkazilmagan harakat. Bu yerda shaxs harakatni boshlamagan va ixtiyoriy ham qaytmagan, balki ushlangan."),
  sh(MJ, 2, "Ma'muriy qamoqqa olish umumiy qoidaga ko'ra eng ko'pi bilan necha sutka muddatga qo'llaniladi? Javobni butun son ko'rinishida yozing.", '15',
    "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy qamoqqa olish uch sutkadan o'n besh sutkagacha muddatga qo'llaniladi. U faqat alohida hollarda, sud tomonidan tayinlanadi. Javob: 15."),
  mc(MJ, 2, "Ma'muriy qamoqqa olish quyidagi shaxslardan qaysilariga qo'llanilmaydi?", [
    "Homilador ayollarga va 18 yoshga to'lmagan shaxslarga",
    "Birinchi marta huquqbuzarlik sodir etganlarga",
    "Oliy ta'lim muassasalari talabalariga",
    "Davlat xizmatchilariga",
  ], "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra ma'muriy qamoq homilador ayollarga, o'n sakkiz yoshga to'lmagan shaxslarga va qonunda sanab o'tilgan boshqa ayrim toifalarga qo'llanilmaydi. Huquqbuzarlikning birinchi marta sodir etilishi, talabalik yoki davlat xizmati bunday istisno sifatida belgilanmagan."),
  mc(MJ, 2, "2023-yilgi Konstitutsiyaga ko'ra amnistiya to'g'risidagi hujjatlar qanday qabul qilinadi?", [
    "Oliy Majlis Senati tomonidan Prezidentning taqdimiga binoan",
    "Oliy Majlis Qonunchilik palatasi tomonidan o'z tashabbusi bilan",
    "Oliy sud Plenumi tomonidan",
    "Bosh prokuror buyrug'i bilan",
  ], "Amnistiya — muayyan toifadagi shaxslarni jazodan to'liq yoki qisman ozod qilish yoki jazoni yengillashtirish to'g'risidagi umumiy hujjat. Konstitutsiyaga ko'ra amnistiya to'g'risidagi hujjatlarni Prezidentning taqdimiga binoan Senat qabul qiladi. Sud va prokuratura amnistiyani faqat qo'llaydi, lekin e'lon qilmaydi."),
  mc(MJ, 2, "Ma'muriy huquqbuzarliklar uchun jarimalar miqdori qaysi ko'rsatkichga nisbatan belgilanadi?", [
    'Bazaviy hisoblash miqdoriga (BHM)',
    "Eng kam iste'mol xarajatlariga",
    "O'rtacha oylik ish haqiga",
    "Huquqbuzarning yillik daromadiga",
  ], "Ma'muriy javobgarlik to'g'risidagi kodeksda jarimalar bazaviy hisoblash miqdoriga (BHM) karrali qilib belgilanadi, masalan, «BHMning bir baravaridan uch baravarigacha». BHM qiymati vaqti-vaqti bilan qayta ko'rib chiqiladi, shuning uchun jarimaning so'mdagi miqdori ham o'zgaradi. To'g'ri javob — BHM."),
  mc(MJ, 2, "Konstitutsiyaga ko'ra qonunni buzgan holda olingan dalillar bilan qanday munosabatda bo'linadi?", [
    "Ulardan odil sudlovni amalga oshirishda foydalanishga yo'l qo'yilmaydi",
    "Agar ular ayblanuvchining aybini tasdiqlasa, foydalanish mumkin",
    "Prokurorning roziligi bilan foydalanish mumkin",
    "Faqat og'ir va o'ta og'ir jinoyatlar bo'yicha foydalanish mumkin",
  ], "2023-yilgi Konstitutsiyada qonunni buzgan holda olingan dalillardan odil sudlovni amalga oshirishda foydalanishga yo'l qo'yilmasligi to'g'ridan-to'g'ri mustahkamlangan. Masalan, qiynoq yoki tahdid bilan olingan ko'rsatuv dalil sifatida ishlatilmaydi. Bu qoida jinoyatning og'irligi yoki dalilning mazmunidan qat'i nazar amal qiladi."),
  sh(MJ, 2, "Jinoyat kodeksiga ko'ra jinoiy javobgarlikning umumiy yoshi 16 yosh. Qasddan odam o'ldirish, o'g'rilik, talonchilik kabi ayrim jinoyatlar uchun esa necha yoshdan javobgarlik belgilangan? Javobni butun son ko'rinishida yozing.", '14',
    "Jinoyat kodeksiga ko'ra jinoyat sodir etguniga qadar o'n olti yoshga to'lgan aqli raso shaxslar javobgarlikka tortiladi. Kodeksda sanab o'tilgan ayrim ijtimoiy xavfli jinoyatlar (qasddan odam o'ldirish, qasddan badanga og'ir shikast yetkazish, o'g'rilik, talonchilik, bosqinchilik va boshqalar) uchun javobgarlik o'n to'rt yoshdan boshlanadi. Javob: 14."),
]);

const mj3 = practice(MJ, 3, 7106, [
  mc(MJ, 3, "Vaziyat. 15 yoshli Sardor do'kondan yashirincha qimmatbaho telefon o'g'irladi. U jinoiy javobgarlikka tortiladimi?", [
    "Ha, chunki o'g'rilik uchun jinoiy javobgarlik 14 yoshdan boshlanadi",
    "Yo'q, chunki jinoiy javobgarlik faqat 16 yoshdan boshlanadi",
    "Yo'q, uning o'rniga ota-onasi jinoiy javobgarlikka tortiladi",
    "Ha, lekin faqat 18 yoshga to'lganidan keyin hukm chiqariladi",
  ], "Umumiy qoidaga ko'ra jinoiy javobgarlik 16 yoshdan boshlanadi, lekin Jinoyat kodeksida sanab o'tilgan ayrim jinoyatlar, jumladan o'g'rilik uchun javobgarlik 14 yoshdan belgilangan. Sardor 15 yoshda, demak u javobgarlikka tortiladi. Jinoiy javobgarlik shaxsiy bo'lib, ota-ona farzandi o'rniga jinoiy jazo olmaydi."),
  mc(MJ, 3, "Vaziyat. 15 yoshli Jasur internet orqali sotuvchini aldab, uning mahsulotini pulsiz egallab oldi (firibgarlik). Firibgarlik 14 yoshdan javobgarlik belgilangan jinoyatlar ro'yxatiga kirmaydi. Qaysi xulosa to'g'ri?", [
    "Jasur jinoiy javobgarlikka tortilmaydi, chunki u 16 yoshga to'lmagan",
    "Jasur jinoiy javobgarlikka tortiladi, chunki firibgarlik og'ir jinoyat",
    "Jasur umumiy asoslarda jinoiy javobgarlikka tortiladi, yoshi ahamiyatsiz",
    "Jasurga umrbod ozodlikdan mahrum qilish jazosi tayinlanishi mumkin",
  ], "Jinoiy javobgarlikning umumiy yoshi 16 yosh; 14 yoshdan javobgarlik faqat kodeksda alohida sanab o'tilgan jinoyatlar uchun belgilangan. Firibgarlik bu ro'yxatga kirmaydi, Jasur esa 15 yoshda, shuning uchun u jinoiy javobgarlikka tortilmaydi (zarar fuqarolik tartibida qoplanishi mumkin). 18 yoshga to'lmaganlarga umrbod ozodlikdan mahrum qilish umuman tayinlanmaydi."),
  mc(MJ, 3, "Vaziyat. Jinoyat kodeksining moddasida qasddan sodir etilgan qilmish uchun eng og'ir jazo sifatida 7 yilgacha ozodlikdan mahrum qilish nazarda tutilgan. Bu jinoyat qaysi toifaga kiradi?", [
    "Og'ir jinoyat",
    "Unchalik og'ir bo'lmagan jinoyat",
    "O'ta og'ir jinoyat",
    "Ijtimoiy xavfi katta bo'lmagan jinoyat",
  ], "Qasddan sodir etilgan jinoyatlar uchun: 3 yilgacha ozodlikdan mahrum qilish — ijtimoiy xavfi katta bo'lmagan, 3 yildan ortiq 5 yilgacha — unchalik og'ir bo'lmagan, 5 yildan ortiq 10 yilgacha — og'ir, 10 yildan ortiq yoki umrbod — o'ta og'ir jinoyat. 7 yil 5 dan katta va 10 dan kichik, demak bu og'ir jinoyat."),
  mc(MJ, 3, "Vaziyat. Ehtiyotsizlik orqasida sodir etilgan jinoyat uchun Jinoyat kodeksida 8 yilgacha ozodlikdan mahrum qilish nazarda tutilgan. Bu jinoyat qaysi toifaga kiradi?", [
    "Unchalik og'ir bo'lmagan jinoyat",
    "Og'ir jinoyat",
    "O'ta og'ir jinoyat",
    "Ijtimoiy xavfi katta bo'lmagan jinoyat",
  ], "Ehtiyotsizlik orqasida sodir etilgan jinoyatlar faqat ikki toifaga kiradi: jazo 5 yilgacha bo'lsa — ijtimoiy xavfi katta bo'lmagan, 5 yildan ortiq bo'lsa — unchalik og'ir bo'lmagan jinoyat. Og'ir va o'ta og'ir toifalar faqat qasddan sodir etilgan jinoyatlarga tegishli. Demak, 8 yilgacha jazo nazarda tutilgan ehtiyotsizlik jinoyati unchalik og'ir bo'lmagan jinoyatdir."),
  mc(MJ, 3, "Vaziyat. 62 yoshli erkak o'ta og'ir jinoyat sodir etganlikda aybli deb topildi. Prokuror unga umrbod ozodlikdan mahrum qilish jazosini tayinlashni so'radi. Sud qanday qaror qabul qilishi kerak?", [
    "Umrbod ozodlikdan mahrum qilish tayinlanmaydi, chunki u 60 yoshdan oshgan erkak",
    "Umrbod ozodlikdan mahrum qilish tayinlanadi, chunki jinoyat o'ta og'ir",
    "Faqat jinoyat qurbonlari rozi bo'lsa, umrbod jazo tayinlanadi",
    "Umrbod jazo o'rniga o'lim jazosi tayinlanadi",
  ], "Jinoyat kodeksiga ko'ra umrbod ozodlikdan mahrum qilish ayollarga, 18 yoshga to'lmasdan jinoyat sodir etganlarga va 60 yoshdan oshgan erkaklarga tayinlanmaydi. Mahkum 62 yoshda, shuning uchun sud boshqa jazo — muddatli ozodlikdan mahrum qilishni tayinlaydi. O'lim jazosi esa Konstitutsiya bilan taqiqlangan."),
  mc(MJ, 3, "Vaziyat. Fuqaro gumon asosida ushlandi va 60 soat davomida sudning qarorisiz ushlab turildi. Bu holatga to'g'ri huquqiy baho bering.", [
    "Konstitutsiya buzilgan: shaxs sudning qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emas",
    "Qonuniy: sud qarorisiz 72 soatgacha ushlab turish mumkin",
    "Qonuniy: prokuror sanksiyasi bilan 10 sutkagacha ushlab turish mumkin",
    "Qonuniy: gumon qilinuvchi tergov tugaguncha sud qarorisiz ushlab turilaveradi",
  ], "2023-yilgi Konstitutsiyaga ko'ra shaxs sudning qarorisiz qirq sakkiz soatdan ortiq ushlab turilishi mumkin emas. 48 soat ichida yo sud qamoqqa olish to'g'risida qaror chiqarishi, yo shaxs ozod qilinishi kerak. 60 soat 48 soatdan ko'p, demak konstitutsiyaviy huquq buzilgan."),
  mc(MJ, 3, "Vaziyat. Tergovchi gumon qilinuvchidan uning tug'ishgan akasiga qarshi ko'rsatuv berishni talab qilib, rad etsa javobgarlikka tortishini aytdi. Bu talab qonuniymi?", [
    "Qonuniy emas: hech kim o'ziga va yaqin qarindoshlariga qarshi guvohlik berishga majbur emas",
    "Qonuniy: jinoyatni ochish uchun har kim ko'rsatuv berishi shart",
    "Qonuniy, agar aka og'ir jinoyat sodir etganlikda gumon qilinsa",
    "Qonuniy, agar tergovchi bu talabni yozma rasmiylashtirsa",
  ], "Konstitutsiyaga ko'ra hech kim o'ziga va yaqin qarindoshlariga qarshi guvohlik berishga majbur emas. Aka yaqin qarindosh hisoblanadi, shuning uchun gumon qilinuvchi ko'rsatuv berishdan bosh tortishi mumkin va buning uchun javobgarlikka tortilmaydi. Jinoyatning og'irligi yoki talabning yozma shakli bu kafolatni bekor qilmaydi."),
  match(MJ, 3, "Vaziyat. Talonchilik ishida to'rt shaxs ishtirok etgan: Anvar jinoyat rejasini tuzib, guruhga rahbarlik qildi; Bekzod ikkilanib turgan Davronni jinoyatga qo'shilishga ko'ndirdi; Davron voqea joyiga mashinada olib borib, kuzatib turdi; G'ayrat do'kondagi pulni bevosita tortib oldi. Anvar, Bekzod va Davronni ularning jinoyatdagi roli bilan moslashtiring.", [
    'Anvar',
    'Bekzod',
    'Davron',
  ], [
    'Yordamchi',
    'Bajaruvchi',
    'Dalolatchi',
    'Jabrlanuvchi',
    'Tashkilotchi',
  ], { '1': 'E', '2': 'C', '3': 'A' },
    "Jinoyatni uyushtirgan va unga rahbarlik qilgan Anvar — tashkilotchi. Boshqa shaxsni jinoyatga ko'ndirgan Bekzod — dalolatchi. Transport bilan ta'minlab, kuzatib turgan Davron — yordamchi; pulni bevosita tortib olgan G'ayrat esa bajaruvchi hisoblanadi."),
  sh(MJ, 3, "Ma'muriy javobgarlik to'g'risidagi kodeksga ko'ra fuqarolarga solinadigan jarimaning eng kam miqdori bazaviy hisoblash miqdorining (BHM) ellikdan bir qismi. Agar BHM 400 000 so'm deb olinsa, fuqaroga solinadigan eng kam jarima necha so'm bo'ladi? Javobni butun son ko'rinishida yozing.", ['8000', '8 000'],
    "Eng kam jarima BHMning $\\frac{1}{50}$ qismiga teng. $400\\,000 : 50 = 8\\,000$ so'm. Javob: 8000."),
  sh(MJ, 3, "Jinoyat kodeksiga ko'ra umrbod ozodlikdan mahrum qilish jazosi necha yoshdan oshgan erkaklarga tayinlanmaydi? Javobni butun son ko'rinishida yozing.", '60',
    "Jinoyat kodeksiga ko'ra umrbod ozodlikdan mahrum qilish ayollarga, jinoyatni 18 yoshga to'lmasdan sodir etgan shaxslarga va oltmish yoshdan oshgan erkaklarga tayinlanmaydi. Bu insonparvarlik tamoyilining ifodasidir. Javob: 60."),
]);

// ---------------------------------------------------------------------------------------------------------------
// Inson huquqlari
// ---------------------------------------------------------------------------------------------------------------

const ih1 = practice(IH, 1, 7107, [
  sh(IH, 1, "Inson huquqlari umumjahon deklaratsiyasi qaysi yilda qabul qilingan? Javobni butun son ko'rinishida yozing.", '1948',
    "Inson huquqlari umumjahon deklaratsiyasi BMT Bosh Assambleyasi tomonidan 1948-yil 10-dekabrda qabul qilingan. U inson huquqlari sohasidagi birinchi umumjahon xalqaro hujjat bo'lib, barcha davlatlar intilishi kerak bo'lgan andozalarni belgilaydi. Javob: 1948."),
  mc(IH, 1, "Inson huquqlari umumjahon deklaratsiyasini qaysi xalqaro organ qabul qilgan?", [
    'BMT Bosh Assambleyasi',
    'BMT Xavfsizlik Kengashi',
    'Yevropa Kengashi',
    'BMT Xalqaro Sudi',
  ], "Deklaratsiya 1948-yil 10-dekabrda BMT Bosh Assambleyasining rezolyutsiyasi bilan qabul qilingan. Xavfsizlik Kengashi xalqaro tinchlik va xavfsizlik masalalari bilan, Xalqaro Sud davlatlar o'rtasidagi nizolar bilan shug'ullanadi, Yevropa Kengashi esa BMT tizimiga kirmaydigan mintaqaviy tashkilot."),
  mc(IH, 1, "Har yili Inson huquqlari kuni qaysi sanada nishonlanadi?", [
    '10-dekabrda',
    '1-iyunda',
    '20-noyabrda',
    '9-mayda',
  ], "Inson huquqlari kuni Inson huquqlari umumjahon deklaratsiyasi qabul qilingan sana — 10-dekabrda nishonlanadi. 1-iyun — Xalqaro bolalarni himoya qilish kuni, 20-noyabr — Bola huquqlari to'g'risidagi konvensiya qabul qilingan kun (Butunjahon bolalar kuni), 9-may — Xotira va qadrlash kuni."),
  mc(IH, 1, "Bola huquqlari to'g'risidagi konvensiyaga ko'ra, odatda, kim «bola» hisoblanadi?", [
    "18 yoshga to'lmagan har bir inson",
    "14 yoshga to'lmagan har bir inson",
    "16 yoshga to'lmagan har bir inson",
    "21 yoshga to'lmagan har bir inson",
  ], "BMT Bola huquqlari to'g'risidagi konvensiyasiga ko'ra, agar bolaga nisbatan qo'llaniladigan qonun bo'yicha u ertaroq voyaga yetmasa, 18 yoshga to'lmagan har bir inson bola hisoblanadi. O'zbekiston qonunchiligida ham voyaga yetish yoshi 18 yosh. To'g'ri javob — 18 yoshga to'lmagan inson."),
  mc(IH, 1, "O'zbekiston Respublikasining amaldagi Konstitutsiyasi qanday qabul qilingan?", [
    "2023-yil 30-aprelda umumxalq referendumi orqali",
    "2023-yil 1-mayda Oliy Majlis qarori bilan",
    "2023-yil 30-aprelda Prezident farmoni bilan",
    "1992-yil 8-dekabrda Oliy Kengash sessiyasida",
  ], "Yangi tahrirdagi Konstitutsiya 2023-yil 30-aprelda o'tkazilgan umumxalq referendumida qabul qilingan va 2023-yil 1-maydan kuchga kirgan. 1992-yil 8-dekabrda esa avvalgi Konstitutsiya qabul qilingan edi. Referendum orqali qabul qilinishi xalqning bevosita irodasini ifodalaydi."),
  mc(IH, 1, "Konstitutsiyaga ko'ra yashash huquqi qanday huquq hisoblanadi?", [
    "Har bir insonning ajralmas huquqi bo'lib, qonun bilan muhofaza qilinadi",
    "Faqat O'zbekiston fuqarolariga tegishli huquq",
    "Sud qarori bilan cheklanishi mumkin bo'lgan huquq",
    "Faqat voyaga yetgan shaxslarga tegishli huquq",
  ], "Konstitutsiyada yashash huquqi har bir insonning ajralmas huquqi ekanligi va u qonun bilan muhofaza qilinishi belgilangan. Shu bilan birga, o'lim jazosi taqiqlangan. Bu huquq fuqarolik yoki yoshdan qat'i nazar har bir insonga tegishli."),
  mc(IH, 1, "O'zbekistonda inson huquqlari buzilishi yuzasidan fuqarolarning murojaatlarini ko'rib chiquvchi parlament ombudsmani qanday ataladi?", [
    "Oliy Majlisning Inson huquqlari bo'yicha vakili",
    "O'zbekiston Respublikasi Bosh prokurori",
    'Konstitutsiyaviy sud raisi',
    'Adliya vaziri',
  ], "O'zbekistonda parlament ombudsmani rasmiy ravishda «Oliy Majlisning Inson huquqlari bo'yicha vakili» deb ataladi. U davlat organlari va mansabdor shaxslar tomonidan inson huquqlari buzilishi to'g'risidagi murojaatlarni ko'rib chiqadi. Bosh prokuror, Konstitutsiyaviy sud va Adliya vazirligi boshqa vakolatlarga ega organlardir."),
  mc(IH, 1, "2023-yilgi Konstitutsiyaga ko'ra umumiy o'rta ta'lim qanday ta'lim hisoblanadi?", [
    "Majburiy; davlat uni bepul olishni kafolatlaydi",
    "Ixtiyoriy; faqat pullik asosda olinadi",
    "Majburiy; lekin faqat pullik asosda olinadi",
    "Ixtiyoriy; davlat uni faqat iqtidorli bolalar uchun bepul kafolatlaydi",
  ], "Konstitutsiyaga ko'ra umumiy o'rta ta'lim majburiydir. Davlat bepul umumiy o'rta ta'lim va boshlang'ich professional ta'lim olishni kafolatlaydi. Shuning uchun to'g'ri javob — majburiy va bepul."),
  mc(IH, 1, "Konstitutsiyaga ko'ra qiynoqqa solish qanday maqomga ega?", [
    "Hech kim qiynoqqa solinishi mumkin emas — bu taqiq hech qanday holatda bekor qilinmaydi",
    "Faqat og'ir jinoyatlar tergovida ruxsat etiladi",
    "Favqulodda holat e'lon qilinganda ruxsat etiladi",
    "Prokurorning yozma ruxsati bilan qo'llanilishi mumkin",
  ], "Konstitutsiyada hech kim qiynoqqa solinishi, zo'ravonlikka, shafqatsiz yoki inson qadr-qimmatini kamsituvchi muomalaga duchor etilishi mumkin emasligi belgilangan. Xalqaro huquqda ham qiynoqning taqiqlanishi mutlaq bo'lib, urush yoki favqulodda holatda ham cheklanmaydi. Qiynoq bilan olingan ko'rsatuvlar dalil sifatida ishlatilmaydi."),
  sh(IH, 1, "Davlat organlari va mansabdor shaxslar tomonidan inson huquqlari buzilishi yuzasidan shikoyatlarni ko'rib chiqadigan mustaqil mansabdor shaxs xalqaro amaliyotda qanday ataladi? Javobni bitta so'z bilan yozing.", ['ombudsman', 'ombudsmen', 'ombudsmanlar', 'ombudsman', 'омбудсман'],
    "Inson huquqlarini himoya qiluvchi mustaqil parlament vakili xalqaro amaliyotda ombudsman deb ataladi (atama shved tilidan kelib chiqqan). O'zbekistonda bu lavozim 1995-yilda joriy etilgan va «Oliy Majlisning Inson huquqlari bo'yicha vakili» deb nomlanadi. Javob: ombudsman."),
]);

const ih2 = practice(IH, 2, 7108, [
  mc(IH, 2, "Quyidagilardan qaysi biri fuqarolik va siyosiy huquqlarga («birinchi avlod» huquqlariga) kiradi?", [
    "So'z va fikr erkinligi",
    'Mehnat qilish huquqi',
    "Ta'lim olish huquqi",
    "Qulay atrof-muhitga bo'lgan huquq",
  ], "Birinchi avlod huquqlari — fuqarolik va siyosiy huquqlar: yashash, shaxsiy daxlsizlik, so'z va vijdon erkinligi, saylov huquqi va boshqalar. Mehnat va ta'lim olish huquqlari — ikkinchi avlod (ijtimoiy-iqtisodiy va madaniy) huquqlari, qulay atrof-muhit huquqi esa uchinchi avlod (birdamlik) huquqlariga kiradi. To'g'ri javob — so'z va fikr erkinligi."),
  mc(IH, 2, "Quyidagilardan qaysi biri ijtimoiy-iqtisodiy huquqlarga («ikkinchi avlod» huquqlariga) kiradi?", [
    "Ijtimoiy ta'minot olish huquqi",
    'Saylash va saylanish huquqi',
    'Vijdon erkinligi',
    'Turar joy daxlsizligi',
  ], "Ikkinchi avlod huquqlari davlatning faol ishtirokini talab qiladi: mehnat, ijtimoiy ta'minot, sog'liqni saqlash, ta'lim huquqlari. Saylov huquqi, vijdon erkinligi va turar joy daxlsizligi esa fuqarolik va siyosiy (birinchi avlod) huquqlariga kiradi. To'g'ri javob — ijtimoiy ta'minot olish huquqi."),
  mc(IH, 2, "«Inson huquqlari to'g'risidagi xalqaro bill» deb ataladigan hujjatlar majmui qaysi javobda to'g'ri ko'rsatilgan?", [
    "Inson huquqlari umumjahon deklaratsiyasi, Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro pakt va Iqtisodiy, ijtimoiy va madaniy huquqlar to'g'risidagi xalqaro pakt",
    "BMT Ustavi, Inson huquqlari umumjahon deklaratsiyasi va Bola huquqlari to'g'risidagi konvensiya",
    "Inson huquqlari umumjahon deklaratsiyasi, Qiynoqqa qarshi konvensiya va Bola huquqlari to'g'risidagi konvensiya",
    "Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro pakt, Yevropa inson huquqlari konvensiyasi va BMT Ustavi",
  ], "Xalqaro bill — inson huquqlarining asosiy universal hujjatlari majmui: Inson huquqlari umumjahon deklaratsiyasi (1948) va 1966-yilda qabul qilingan ikki xalqaro pakt — Fuqarolik va siyosiy huquqlar to'g'risidagi hamda Iqtisodiy, ijtimoiy va madaniy huquqlar to'g'risidagi pakt (fakultativ protokollari bilan). BMT Ustavi, Bola huquqlari va Qiynoqqa qarshi konvensiyalar muhim, lekin billga kirmaydi."),
  mc(IH, 2, "Fuqarolik va siyosiy huquqlar to'g'risidagi hamda Iqtisodiy, ijtimoiy va madaniy huquqlar to'g'risidagi xalqaro paktlar BMT Bosh Assambleyasi tomonidan qaysi yilda qabul qilingan?", [
    '1966-yilda',
    '1948-yilda',
    '1989-yilda',
    '1975-yilda',
  ], "Ikkala xalqaro pakt BMT Bosh Assambleyasi tomonidan 1966-yil 16-dekabrda qabul qilingan va 1976-yilda kuchga kirgan. 1948-yil — Umumjahon deklaratsiya, 1989-yil — Bola huquqlari to'g'risidagi konvensiya qabul qilingan yil. 1975-yil esa Yevropada xavfsizlik va hamkorlik bo'yicha Xelsinki yakuniy aktining yili."),
  sh(IH, 2, "BMT Bosh Assambleyasi Bola huquqlari to'g'risidagi konvensiyani qaysi yilda qabul qilgan? Javobni butun son ko'rinishida yozing.", '1989',
    "Bola huquqlari to'g'risidagi konvensiya BMT Bosh Assambleyasi tomonidan 1989-yil 20-noyabrda qabul qilingan. U bolaning yashash, rivojlanish, himoyalanish va ishtirok etish huquqlarini mustahkamlaydi; O'zbekiston ham unga qo'shilgan. Javob: 1989."),
  mc(IH, 2, "2023-yilgi Konstitutsiyaga ko'ra Oliy Majlisning Inson huquqlari bo'yicha vakili (ombudsman) va uning o'rinbosari qaysi tartibda saylanadi?", [
    "Oliy Majlis Qonunchilik palatasi va Senati tomonidan (palatalarning birgalikdagi vakolati sifatida) saylanadi",
    "Prezident farmoni bilan tayinlanadi",
    "Oliy sud Plenumi tomonidan saylanadi",
    "Vazirlar Mahkamasi qarori bilan tayinlanadi",
  ], "Konstitutsiyada Oliy Majlisning Inson huquqlari bo'yicha vakilini va uning o'rinbosarini saylash Qonunchilik palatasi va Senatning birgalikdagi vakolatlari qatorida ko'rsatilgan. Ombudsman parlament institutidir, shuning uchun uni ijroiya yoki sud hokimiyati tayinlamaydi. Ombudsman o'z faoliyati haqida Oliy Majlisga hisobot beradi."),
  mc(IH, 2, "Konstitutsiyaga ko'ra inson huquq va erkinliklari qanday hollarda cheklanishi mumkin?", [
    "Faqat qonunga muvofiq va konstitutsiyaviy tuzum, aholi sog'lig'i, boshqa shaxslarning huquqlari, jamoat xavfsizligi va tartibini himoya qilish uchun zarur doirada",
    "Har qanday davlat organining qarori bilan, u zarur deb hisoblagan doirada",
    "Prezident farmoni bilan istalgan doirada va istalgan muddatga",
    "Hech qachon cheklanishi mumkin emas, barcha huquqlar mutlaq",
  ], "Konstitutsiyaga ko'ra inson huquq va erkinliklari faqat qonunga muvofiq va faqat qonuniy maqsadlar — konstitutsiyaviy tuzum, aholi sog'lig'i, ijtimoiy axloq, boshqa shaxslarning huquq va erkinliklarini himoya qilish, jamoat xavfsizligi va tartibini ta'minlash uchun zarur bo'lgan doirada cheklanishi mumkin. Ba'zi huquqlar (masalan, qiynoqqa solinmaslik) umuman cheklanmaydi, lekin ko'pchilik huquqlar mutlaq emas."),
  mc(IH, 2, "2023-yilgi Konstitutsiyaga ko'ra shaxs ushlanayotganda unga nima tushuntirilishi shart?", [
    "Tushunarli tilda uning huquqlari va ushlab turilish asoslari",
    "Faqat unga tayinlanishi mumkin bo'lgan jazo muddati",
    "Faqat sud majlisi o'tkaziladigan sana",
    "Hech narsa tushuntirilmaydi, barcha ma'lumot tergov tugagach beriladi",
  ], "Konstitutsiyada shaxs ushlanayotganda unga tushunarli tilda uning huquqlari va ushlab turilish asoslari tushuntirilishi shartligi belgilangan (bu xalqaro amaliyotda «Miranda qoidasi» deb ataladi). Shuningdek, har kim o'z tanloviga ko'ra advokat yordamidan foydalanish huquqiga ega. Bu kafolatlar o'zboshimchalik bilan ushlashning oldini oladi."),
  mc(IH, 2, "Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro paktning ishtirokchi davlatlar tomonidan bajarilishini qaysi organ nazorat qiladi?", [
    'BMT Inson huquqlari qo\'mitasi',
    'BMT Xavfsizlik Kengashi',
    'Xalqaro valyuta jamg\'armasi',
    'YuNESKO',
  ], "Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro pakt asosida mustaqil ekspertlardan iborat BMT Inson huquqlari qo'mitasi tuzilgan. U davlatlarning ma'ruzalarini ko'rib chiqadi va fakultativ protokol asosida shaxslarning shikoyatlarini ham ko'rishi mumkin. Xavfsizlik Kengashi, XVJ va YuNESKO bu vazifani bajarmaydi."),
  sh(IH, 2, "Konstitutsiyaga ko'ra O'zbekiston Respublikasi fuqarolari necha yoshga to'lgach saylash huquqiga ega bo'ladi? Javobni butun son ko'rinishida yozing.", '18',
    "Saylash huquqi siyosiy huquqlardan biri bo'lib, Konstitutsiyaga ko'ra o'n sakkiz yoshga to'lgan O'zbekiston Respublikasi fuqarolari saylash huquqiga ega. Saylovlar umumiy, teng va to'g'ridan-to'g'ri saylov huquqi asosida yashirin ovoz berish yo'li bilan o'tkaziladi. Javob: 18."),
]);

const ih3 = practice(IH, 3, 7109, [
  mc(IH, 3, "Vaziyat. Davlatda favqulodda holat e'lon qilindi. Fuqarolik va siyosiy huquqlar to'g'risidagi xalqaro paktga ko'ra quyidagi huquqlardan qaysi biri bunday holatda ham hech qanday cheklanishi mumkin emas?", [
    'Qiynoqqa solinmaslik huquqi',
    'Mamlakat ichida erkin harakatlanish huquqi',
    "Tinch yig'ilishlar o'tkazish huquqi",
    'Uyushmalar tuzish erkinligi',
  ], "Pakt favqulodda holatda davlatga ayrim majburiyatlardan vaqtincha chekinishga ruxsat beradi, lekin bir qator huquqlar bundan mustasno: yashash huquqi, qiynoqqa solinmaslik, qullikka solinmaslik, jinoyat qonunining orqaga qaytmasligi, fikr, vijdon va din erkinligi va boshqalar. Harakatlanish, yig'ilishlar va uyushmalar erkinligi esa qonuniy asosda vaqtincha cheklanishi mumkin. To'g'ri javob — qiynoqqa solinmaslik huquqi."),
  mc(IH, 3, "Vaziyat. 15 yoshli o'quvchi internatda tarbiyachilar tomonidan uning huquqlari muntazam buzilayotgani haqida parlament darajasidagi maxsus institutga shikoyat qilmoqchi. U, avvalo, kimga murojaat qilgani maqsadga muvofiq?", [
    "Oliy Majlisning Bola huquqlari bo'yicha vakiliga (bolalar ombudsmaniga)",
    "Tadbirkorlik subyektlarining huquqlarini himoya qilish bo'yicha vakilga (biznes-ombudsmanga)",
    "Markaziy saylov komissiyasiga",
    'Hisob palatasiga',
  ], "O'zbekistonda bolalar huquqlarini himoya qilish uchun maxsus parlament instituti — Oliy Majlisning Bola huquqlari bo'yicha vakili (bolalar ombudsmani) faoliyat yuritadi. Biznes-ombudsman tadbirkorlar huquqlarini himoya qiladi, Markaziy saylov komissiyasi saylovlarni, Hisob palatasi esa davlat moliyasini nazorat qiladi. Shuning uchun o'quvchi bolalar ombudsmaniga murojaat qilgani ma'qul."),
  mc(IH, 3, "Vaziyat. Fuqaro o'ziga qarshi chiqarilgan va qonuniy kuchga kirgan sud hukmidan norozi bo'lib, Inson huquqlari bo'yicha vakil (ombudsman)dan hukmni bekor qilishni so'radi. Ombudsmanning vakolati to'g'risidagi qaysi fikr to'g'ri?", [
    "Ombudsman sud hukmini bekor qila olmaydi; sud qarorlari faqat qonunda belgilangan sud tartibida qayta ko'riladi",
    "Ombudsman hukmni o'z qarori bilan bekor qiladi",
    "Ombudsman hukmni bekor qilib, ishni prokuraturaga qayta tergovga yuboradi",
    "Ombudsman sudyani lavozimidan ozod qilib, hukmni o'zgartiradi",
  ], "Ombudsman davlat organlari va mansabdor shaxslarning harakatlari ustidan shikoyatlarni ko'rib chiqadi, o'rganish natijalari bo'yicha xulosa va takliflar beradi, ammo u sud hokimiyati vakolatlariga ega emas. Sudlar mustaqil bo'lib, sud hukmlari faqat apellyatsiya, kassatsiya kabi qonunda belgilangan sud tartibida qayta ko'riladi. Shuning uchun ombudsman hukmni bekor qila olmaydi."),
  mc(IH, 3, "Vaziyat. Xalqaro forumda «har bir xalqning tinchlikka, rivojlanishga va sog'lom atrof-muhitga bo'lgan huquqi» muhokama qilindi. Bu huquqlar inson huquqlarining qaysi avlodiga kiradi?", [
    "Uchinchi avlod — kollektiv (birdamlik) huquqlari",
    "Birinchi avlod — fuqarolik va siyosiy huquqlar",
    "Ikkinchi avlod — ijtimoiy-iqtisodiy va madaniy huquqlar",
    "Ular inson huquqlariga kirmaydi, faqat davlatlarning huquqlari hisoblanadi",
  ], "Uchinchi avlod huquqlari kollektiv, ya'ni butun xalqlar va insoniyatga tegishli huquqlardir: tinchlik, rivojlanish, sog'lom atrof-muhit, o'z taqdirini o'zi belgilash huquqi. Birinchi avlod — shaxsning fuqarolik va siyosiy huquqlari, ikkinchi avlod — ijtimoiy-iqtisodiy va madaniy huquqlar. To'g'ri javob — uchinchi avlod."),
  mc(IH, 3, "Vaziyat. Ajrashgan ota-ona sudda bola kim bilan yashashi to'g'risida bahslashmoqda. Bola huquqlari to'g'risidagi konvensiyaga ko'ra bolaga taalluqli barcha harakatlarda birinchi navbatda nimaga e'tibor qaratilishi kerak?", [
    "Bolaning eng yaxshi manfaatlariga",
    "Daromadi ko'proq bo'lgan ota yoki onaning xohishiga",
    "Davlat organlarining qulayligiga",
    "Har doim onaning xohishiga",
  ], "Konvensiyaning asosiy tamoyillaridan biri — bolaga taalluqli barcha harakatlarda bolaning eng yaxshi manfaatlari birinchi navbatda hisobga olinadi. Bundan tashqari, o'z fikrini shakllantirishga qodir bolaning fikri uning yoshi va yetukligiga qarab inobatga olinadi. Ota-onaning daromadi yoki jinsi o'z-o'zidan hal qiluvchi mezon emas."),
  mc(IH, 3, "Vaziyat. Mobil ilova foydalanuvchilarning roziligisiz ularning ismi, telefon raqami va yashash manzilini reklama kompaniyasiga sotib yubordi. 2023-yilgi Konstitutsiyada mustahkamlangan qaysi huquq buzilgan?", [
    "Har kimning o'z shaxsiga doir ma'lumotlarning himoya qilinishi huquqi",
    'Vijdon erkinligi',
    "Tinch yig'ilishlar o'tkazish huquqi",
    "Ta'lim olish huquqi",
  ], "2023-yilgi Konstitutsiyada har kim o'z shaxsiga doir ma'lumotlarning himoya qilinishi huquqiga ega ekanligi alohida mustahkamlangan. Shaxsiy ma'lumotlarni egasining roziligisiz uchinchi shaxslarga berish bu huquqni buzadi. Vijdon erkinligi, yig'ilishlar va ta'lim huquqlari bu vaziyatga taalluqli emas."),
  mc(IH, 3, "Vaziyat. Maktab ma'muriyati 14 yoshli o'quvchilarni dars vaqtida majburan qishloq xo'jaligi ishlariga jalb qildi. Bu holatga to'g'ri huquqiy baho bering.", [
    "Qonunga zid: Konstitutsiya bolaning sog'lig'i, xavfsizligi, ta'limiga xavf soluvchi bolalar mehnatining har qanday shaklini taqiqlaydi",
    "Qonuniy, agar buni maktab ma'muriyati buyruq bilan rasmiylashtirgan bo'lsa",
    "Qonuniy, agar hosil yig'imi davrida davlat ehtiyoji uchun bo'lsa",
    "Qonuniy, agar ota-onalar majlisi rozilik bergan bo'lsa",
  ], "Konstitutsiya bolalarning sog'lig'i, xavfsizligi yoki ta'limiga xavf soluvchi bolalar mehnatining har qanday shaklini taqiqlaydi; majburiy mehnat ham taqiqlangan. Dars vaqtida majburan ishga jalb qilish bolaning ta'lim olish huquqini ham buzadi. Ma'muriyat buyrug'i, davlat ehtiyoji yoki ota-onalar majlisining roziligi bunday mehnatni qonuniy qilmaydi."),
  mc(IH, 3, "BMT Inson huquqlari kengashida har bir BMT a'zosi bo'lgan davlatdagi inson huquqlari holati muntazam ravishda qaysi mexanizm orqali ko'rib chiqiladi?", [
    'Universal davriy sharh',
    "Xavfsizlik Kengashining sanksiyalari",
    'BMT Xalqaro Sudidagi ish',
    "Bosh Assambleyaning yillik saylovi",
  ], "Universal davriy sharh — BMT Inson huquqlari kengashi doirasidagi mexanizm bo'lib, unda barcha a'zo davlatlar navbatma-navbat inson huquqlari holati bo'yicha hisobot beradi va boshqa davlatlardan tavsiyalar oladi. O'zbekiston ham bu jarayonda muntazam qatnashadi. Xavfsizlik Kengashi sanksiyalari va Xalqaro Sud ishlari bunday umumiy muntazam tekshiruv emas."),
  sh(IH, 3, "2023-yil 30-aprelda referendumda qabul qilingan O'zbekiston Respublikasi Konstitutsiyasi nechta moddadan iborat? Javobni butun son ko'rinishida yozing.", '155',
    "Yangi tahrirdagi Konstitutsiya 155 moddadan iborat (avvalgi Konstitutsiyada 128 modda bo'lgan). Moddalar sonining ko'payishiga inson huquqlari va ijtimoiy kafolatlarga oid normalarning sezilarli kengaytirilishi sabab bo'lgan. Javob: 155."),
  sh(IH, 3, "BMT Bola huquqlari to'g'risidagi konvensiyasi nechta moddadan iborat? Javobni butun son ko'rinishida yozing.", '54',
    "Bola huquqlari to'g'risidagi konvensiya muqaddima va 54 moddadan iborat. Dastlabki 41 modda bolaning huquqlarini, qolganlari esa konvensiyaning bajarilishini nazorat qilish (Bola huquqlari qo'mitasi) va yakuniy qoidalarni belgilaydi. Javob: 54."),
]);

const tests: SeedTest[] = [oila1, oila2, oila3, mj1, mj2, mj3, ih1, ih2, ih3];

export default tests;
