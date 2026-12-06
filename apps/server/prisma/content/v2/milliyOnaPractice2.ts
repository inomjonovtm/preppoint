/**
 * Milliy sertifikat — Ona tili: mavzu mashqlari (2-qism). Har mavzu × 3 qiyinlik (oson, o'rta, qiyin) × 10 savol.
 * Mavzular: Tinish belgilari, Uslubiyat, Mumtoz adabiyot, XX asr o'zbek adabiyoti, Adabiyot nazariyasi.
 * Barcha savollar PrepPoint uchun original yozilgan; to'g'ri variant o'rni POS bo'yicha aylanadi.
 */
import type { SeedQuestion, SeedTest } from '../types';

type D = 1 | 2 | 3;

const TIN = 'Tinish belgilari';
const USL = 'Uslubiyat';
const MUM = 'Mumtoz adabiyot';
const XX = "XX asr o'zbek adabiyoti";
const NAZ = 'Adabiyot nazariyasi';

const POS = [2, 0, 3, 1, 1, 3, 0, 2, 0, 1, 2, 3, 3, 2, 1, 0];
let qi = 0;

function s(topic: string, difficulty: D, prompt: string, right: string, wrong: [string, string, string], explanation: string): SeedQuestion {
  const p = POS[qi++ % POS.length];
  const options = [...wrong];
  options.splice(p, 0, right);
  return { type: 'single', topic, difficulty, prompt, options, correct: 'abcd'[p], explanation };
}

const APOS = ["'", 'ʻ', '’', 'ʼ', '`'];
const variants = (ans: string | string[]) =>
  [...new Set((Array.isArray(ans) ? ans : [ans]).flatMap((x) => (x.includes("'") ? APOS.map((c) => x.split("'").join(c)) : [x])))];

function sh(topic: string, difficulty: D, prompt: string, correct: string | string[], explanation: string): SeedQuestion {
  return { type: 'short', topic, difficulty, prompt, correct: variants(correct), explanation };
}

const LEVEL: Record<D, string> = { 1: 'oson', 2: "o'rta", 3: 'qiyin' };
const MIN: Record<D, number> = { 1: 15, 2: 15, 3: 20 };

function pr(topic: string, d: D, questions: SeedQuestion[]): SeedTest {
  return { exam: 'milliy', subject: 'ona-tili', kind: 'practice', title: `Mashq: ${topic} (${LEVEL[d]})`, minutes: MIN[d], topic, sections: [{ title: 'Test', questions }] };
}

/* ───────────────────────── Tinish belgilari ───────────────────────── */

const tin1: SeedQuestion[] = [
  s(TIN, 1, "Darak gap oxiriga qaysi tinish belgisi qo'yiladi?", "nuqta", ["so'roq belgisi", "vergul", "ikki nuqta"],
    "Darak gap biror voqea-hodisa haqida xabar beradi va oxiriga nuqta qo'yiladi."),
  s(TIN, 1, "Qaysi gap oxiriga so'roq belgisi qo'yiladi?", "Sen qachon kelasan", ["Men ertaga kelaman", "Qanday go'zal kun", "Eshikni yopib qo'y"],
    "«Qachon» so'roq olmoshi bilan tuzilgan gap so'roq gap: «Sen qachon kelasan?»"),
  s(TIN, 1, "Uyushiq bo'laklar odatda qaysi tinish belgisi bilan ajratiladi?", "vergul", ["nuqta", "tire", "qavs"],
    "Bog'lovchisiz bog'langan uyushiq bo'laklar orasiga vergul qo'yiladi: olma, nok, uzum."),
  s(TIN, 1, "Qaysi gapda undalma to'g'ri ajratilgan?", "Onajon, sizni sog'indim.", ["Onajon sizni, sog'indim.", "Onajon sizni sog'indim.", "Onajon sizni sog'indim, ."],
    "Gap boshida kelgan undalmadan keyin vergul qo'yiladi."),
  s(TIN, 1, "Qaysi gapda vergul to'g'ri qo'yilgan?", "Men kitob, daftar va ruchka oldim.", ["Men, kitob daftar va ruchka oldim.", "Men kitob daftar, va ruchka oldim.", "Men kitob, daftar, va, ruchka oldim."],
    "Uyushiq bo'laklar orasiga vergul qo'yiladi, ammo yakka «va» bog'lovchisidan oldin vergul qo'yilmaydi."),
  s(TIN, 1, "Qaysi gapda tire to'g'ri qo'yilgan?", "Paxta — oq oltin.", ["Paxta oq — oltin.", "Paxta oq oltin — .", "— Paxta oq oltin."],
    "Ega va kesim ot bilan ifodalanib, bog'lama bo'lmasa, ular orasiga tire qo'yiladi."),
  s(TIN, 1, "His-hayajon bilan aytilgan gap oxiriga qaysi belgi qo'yiladi?", "undov belgisi", ["nuqta", "vergul", "ikki nuqta"],
    "Undov gap oxiriga undov belgisi qo'yiladi: «Qanday go'zal kun!»"),
  s(TIN, 1, "Ko'chirma gap qaysi belgilar ichida yoziladi?", "qo'shtirnoq", ["qavs", "tire", "vergul"],
    "O'zganing aynan keltirilgan nutqi — ko'chirma gap — qo'shtirnoq ichida yoziladi."),
  s(TIN, 1, "Qaysi gapda kirish so'z vergul bilan to'g'ri ajratilgan?", "Afsuski, u kechikdi.", ["Afsuski u, kechikdi.", "Afsuski u kechikdi.", "Afsuski u kechikdi, ."],
    "Gap boshidagi kirish so'zdan keyin vergul qo'yiladi: «Afsuski, ...»."),
  s(TIN, 1, "Umumlashtiruvchi so'zdan keyin uyushiq bo'laklar kelsa, qaysi belgi qo'yiladi?", "ikki nuqta", ["tire", "nuqta", "qavs"],
    "Umumlashtiruvchi so'z uyushiq bo'laklardan oldin kelsa, undan keyin ikki nuqta qo'yiladi: «Bozordan mevalar oldik: olma, nok, uzum.»"),
];

const tin2: SeedQuestion[] = [
  s(TIN, 2, "Muallif gapi ko'chirma gapdan oldin kelgan qaysi gapda tinish belgilari to'g'ri?", "Ustoz dedi: «Vaqtni qadrlang.»", ["Ustoz dedi, «Vaqtni qadrlang.»", "Ustoz dedi — «Vaqtni qadrlang.»", "Ustoz dedi «Vaqtni qadrlang.»"],
    "Muallif gapi ko'chirma gapdan oldin kelsa, muallif gapidan keyin ikki nuqta qo'yiladi va ko'chirma gap qo'shtirnoqda bosh harf bilan boshlanadi."),
  s(TIN, 2, "Qaysi gapda vergul to'g'ri qo'yilgan?", "Kech bo'ldi, lekin u hali qaytmadi.", ["Kech bo'ldi lekin, u hali qaytmadi.", "Kech bo'ldi lekin u hali, qaytmadi.", "Kech, bo'ldi lekin u hali qaytmadi."],
    "Zidlov bog'lovchisi (lekin, ammo, biroq) bilan bog'langan qo'shma gap qismlari orasida bog'lovchidan oldin vergul qo'yiladi."),
  s(TIN, 2, "Ketma-ket bo'lgan voqealarni bildiruvchi bog'lovchisiz qo'shma gap qaysi qatorda to'g'ri yozilgan?", "Qo'ng'iroq chalindi, dars boshlandi.", ["Qo'ng'iroq chalindi dars boshlandi.", "Qo'ng'iroq, chalindi dars boshlandi.", "Qo'ng'iroq chalindi dars, boshlandi."],
    "Bog'lovchisiz qo'shma gap qismlari ketma-ket voqealarni bildirsa, ular orasiga vergul qo'yiladi."),
  s(TIN, 2, "Qaysi gapda kirish so'z to'g'ri ajratilgan?", "Bu ish, menimcha, ertaga tugaydi.", ["Bu ish menimcha, ertaga tugaydi.", "Bu ish, menimcha ertaga tugaydi.", "Bu, ish menimcha ertaga tugaydi."],
    "Gap o'rtasidagi kirish so'z ikki tomondan vergul bilan ajratiladi."),
  s(TIN, 2, "Qaysi gapda undalma to'g'ri ajratilgan?", "Bu yil, bolalar, imtihonlar erta boshlanadi.", ["Bu yil bolalar, imtihonlar erta boshlanadi.", "Bu yil, bolalar imtihonlar erta boshlanadi.", "Bu yil bolalar imtihonlar, erta boshlanadi."],
    "Gap o'rtasida kelgan undalma ikki tomondan vergul bilan ajratiladi."),
  s(TIN, 2, "Qaysi gapda tinish belgisi to'g'ri qo'yilgan?", "Dars tugagach, biz kutubxonaga bordik.", ["Dars tugagach biz, kutubxonaga bordik.", "Dars, tugagach biz kutubxonaga bordik.", "Dars tugagach biz kutubxonaga, bordik."],
    "Ergash gap bosh gapdan oldin kelsa, ular orasiga vergul qo'yiladi."),
  s(TIN, 2, "Takrorlanuvchi bog'lovchili uyushiq bo'laklar qaysi gapda to'g'ri ajratilgan?", "Bog'da ham olma, ham nok pishdi.", ["Bog'da ham olma ham nok, pishdi.", "Bog'da, ham olma ham nok pishdi.", "Bog'da ham, olma, ham nok pishdi."],
    "Takroriy bog'lovchilar (ham ... ham, yo ... yo) bilan bog'langan uyushiq bo'laklar orasiga ikkinchi bog'lovchidan oldin vergul qo'yiladi."),
  s(TIN, 2, "Ko'p nuqta qachon qo'yiladi?", "fikr tugallanmay yoki uzilib qolganda", ["har bir darak gap oxirida", "undalmadan keyin", "uyushiq bo'laklar orasida"],
    "Ko'p nuqta fikrning tugallanmaganini, nutqning uzilganini yoki o'ylanib qolishni bildiradi."),
  s(TIN, 2, "Qavs qaysi holatda ishlatiladi?", "gapga qo'shimcha izoh beruvchi kiritma qismni ajratishda", ["ko'chirma gapni ajratishda", "undalmani ajratishda", "uyushiq bo'laklar orasida"],
    "Qavs ichida asosiy fikrga qo'shimcha izoh, tarjima yoki eslatma beriladi."),
  s(TIN, 2, "Qaysi gapda ikki nuqta to'g'ri qo'yilgan?", "Bir narsani unutma: vaqt qaytib kelmaydi.", ["Bir narsani: unutma vaqt qaytib kelmaydi.", "Bir: narsani unutma vaqt qaytib kelmaydi.", "Bir narsani unutma vaqt: qaytib kelmaydi."],
    "Bog'lovchisiz qo'shma gapning ikkinchi qismi birinchisidagi fikrni izohlasa, qismlar orasiga ikki nuqta qo'yiladi."),
];

const tin3: SeedQuestion[] = [
  s(TIN, 3, "Bog'lovchisiz qo'shma gap qismlari orasiga qachon tire qo'yiladi?", "ikkinchi qism birinchisidan kelib chiqadigan natijani yoki keskin qarama-qarshilikni bildirsa", ["ikkinchi qism birinchisining sababini izohlasa", "gap boshida undalma kelsa", "qismlar ketma-ket voqealarni sanasa"],
    "Natija yoki keskin zidlik — tire; izoh yoki sabab — ikki nuqta; ketma-ket sanalgan voqealar — vergul."),
  s(TIN, 3, "Muallif gapi ko'chirma gap ichida kelgan qaysi gapda tinish belgilari to'g'ri?", "«Men, — dedi u, — ertaga kelaman.»", ["«Men — dedi u — ertaga kelaman.»", "«Men», — dedi u, — «ertaga kelaman.»", "«Men, dedi u, ertaga kelaman.»"],
    "Muallif gapi ko'chirma gapni bo'lsa, u ikki tomondan vergul va tire bilan ajratiladi, butun ko'chirma bitta qo'shtirnoqda qoladi."),
  s(TIN, 3, "Umumlashtiruvchi so'z uyushiq bo'laklardan oldin kelib, gap ulardan keyin davom etsa, qaysi variant to'g'ri?", "Hamma: bolalar, kattalar va qariyalar — bayramga chiqdi.", ["Hamma — bolalar, kattalar va qariyalar: bayramga chiqdi.", "Hamma: bolalar, kattalar va qariyalar, bayramga chiqdi.", "Hamma bolalar, kattalar va qariyalar bayramga chiqdi."],
    "Umumlashtiruvchi so'zdan keyin ikki nuqta, uyushiq bo'laklardan keyin gap davom etsa — tire qo'yiladi."),
  s(TIN, 3, "Qaysi gapda tinish belgisi ortiqcha qo'yilgan?", "Men, kitobni o'qib chiqdim.", ["Men kitobni o'qib chiqdim.", "Do'stim, kitobni o'qib chiq.", "Albatta, kitobni o'qib chiqaman."],
    "«Men» — ega, uni kesimdan vergul bilan ajratish xato. Qolgan gaplarda undalma va kirish so'z to'g'ri ajratilgan."),
  s(TIN, 3, "Dialogda har bir qahramonning replikasi qaysi belgi bilan boshlanadi?", "tire", ["qo'shtirnoq", "ikki nuqta", "vergul"],
    "Dialog yangi satrdan, tire bilan boshlanadi: «— Qayerga ketyapsan? — Maktabga.»"),
  s(TIN, 3, "So'roq gapdan iborat ko'chirma gap muallif gapidan oldin kelgan qaysi variant to'g'ri?", "«Siz ertaga kelasizmi?» — deb so'radi u.", ["«Siz ertaga kelasizmi?», — deb so'radi u.", "«Siz ertaga kelasizmi», — deb so'radi u.", "«Siz ertaga kelasizmi?» deb, so'radi u."],
    "Ko'chirma gap so'roq yoki undov belgisi bilan tugasa, qo'shtirnoqdan keyin vergul qo'yilmaydi, faqat tire qo'yiladi."),
  s(TIN, 3, "Qaysi gapda uyushiq aniqlovchilar to'g'ri ajratilgan?", "Keng, yorug', shinam xonaga kirdik.", ["Keng yorug' shinam, xonaga kirdik.", "Keng, yorug', shinam, xonaga kirdik.", "Keng yorug', shinam xonaga, kirdik."],
    "Uyushiq aniqlovchilar o'zaro vergul bilan ajratiladi, oxirgi aniqlovchi va aniqlanmish orasiga vergul qo'yilmaydi."),
  sh(TIN, 3, "«Ota-onam aka-ukalarim opa-singillarim hammasi to'yga kelishdi» gapida nechta tinish belgisi (vergul va tire, oxiridagi nuqtadan tashqari) qo'yilishi kerak? (raqam bilan yozing)", '3',
    "«Ota-onam, aka-ukalarim, opa-singillarim — hammasi to'yga kelishdi.» Ikki vergul va umumlashtiruvchi so'z oldidan bitta tire — jami 3 ta. Juft so'zlardagi chiziqcha tinish belgisi emas."),
  sh(TIN, 3, "«Menimcha bu kitob juda foydali» gapiga nechta vergul qo'yilishi kerak? (raqam bilan yozing)", '1',
    "«Menimcha, bu kitob juda foydali.» Kirish so'zdan keyin bitta vergul qo'yiladi."),
  s(TIN, 3, "Qaysi gapda vergul noto'g'ri qo'yilgan?", "Kitobni, o'qib chiqqach qaytaraman.", ["Kitobni o'qib chiqqach, qaytaraman.", "Kitobni o'qib chiqqach, albatta, qaytaraman.", "Do'stim, kitobni o'qib chiqqach, qaytaraman."],
    "Vositasiz to'ldiruvchi «kitobni» va uning kesimi orasiga vergul qo'yilmaydi. Ravishdosh oborotdan keyingi vergul, kirish so'z va undalmani ajratish to'g'ri."),
];

/* ───────────────────────── Uslubiyat ───────────────────────── */

const usl1: SeedQuestion[] = [
  s(USL, 1, "O'zbek tilida nechta asosiy nutq uslubi farqlanadi?", "beshta", ["uchta", "to'rtta", "oltita"],
    "Nutq uslublari: so'zlashuv, ilmiy, rasmiy, publitsistik va badiiy — jami beshta."),
  s(USL, 1, "Ilmiy uslub asosan qayerda qo'llanadi?", "darslik va ilmiy maqolalarda", ["do'stlar bilan suhbatda", "she'r va hikoyalarda", "ariza va buyruqlarda"],
    "Ilmiy uslub fan sohasida — darsliklar, ilmiy maqola va dissertatsiyalarda qo'llanadi."),
  s(USL, 1, "So'zlashuv uslubi qayerda qo'llanadi?", "kundalik muloqotda", ["rasmiy hujjatlarda", "ilmiy asarlarda", "qonun matnlarida"],
    "So'zlashuv uslubi kundalik, norasmiy muloqotda ishlatiladi."),
  s(USL, 1, "Qaysi hujjat rasmiy uslubda yoziladi?", "tushuntirish xati", ["she'r", "ertak", "hikoya"],
    "Tushuntirish xati, ariza, buyruq, ma'lumotnoma — rasmiy uslubdagi hujjatlar."),
  s(USL, 1, "Publitsistik uslub asosan qayerda qo'llanadi?", "gazeta, jurnal, radio va televideniyeda", ["darsliklarda", "shaxsiy xatlarda", "lug'atlarda"],
    "Publitsistik uslub ommaviy axborot vositalarida, jamiyatdagi dolzarb masalalarni yoritishda qo'llanadi."),
  s(USL, 1, "Qaysi gap badiiy uslubga xos?", "Tong yulduzi osmonda kumush tangadek yaltirardi.", ["Yulduz — o'zidan nur chiqaruvchi osmon jismi.", "Ertaga soat 9:00 da yig'ilish bo'ladi.", "Ertaga barvaqt turamiz-a?"],
    "O'xshatish (kumush tangadek) va obrazli tasvir badiiy uslubning belgisi."),
  s(USL, 1, "Qaysi gap ilmiy uslubga xos?", "Kvadratning barcha tomonlari va burchaklari o'zaro teng.", ["Kvadrat shaklidagi deraza ham go'zal edi-da!", "Qani, kvadratni chizib ko'r-chi.", "Oy kumush laganday porlardi."],
    "Ilmiy uslubda tushuncha ta'rifi aniq, atamalar yordamida beriladi."),
  s(USL, 1, "Ishonchnoma qaysi uslubda yoziladi?", "rasmiy uslubda", ["badiiy uslubda", "so'zlashuv uslubida", "publitsistik uslubda"],
    "Ishonchnoma — rasmiy hujjat, u belgilangan shakl va qolip iboralar bilan yoziladi."),
  s(USL, 1, "Qaysi so'z ko'proq so'zlashuv uslubiga xos?", "zo'r", ["mazkur", "ushbu", "muhtaram"],
    "«Zo'r» (a'lo ma'nosida) — so'zlashuvga xos baho so'zi. «Mazkur», «ushbu», «muhtaram» — rasmiy va kitobiy so'zlar."),
  s(USL, 1, "Qaysi parcha publitsistik uslubga mansub?", "Aziz yurtdoshlar! Keling, shahrimizni birgalikda obod qilaylik!", ["Shahar — aholi zich yashaydigan yirik aholi punkti.", "Menga uy-joy masalasida yordam berishingizni so'rayman.", "Shahar ustida oq bulutlar suzib yurardi."],
    "Ommaga murojaat va chaqiriq — publitsistik uslubning belgilari."),
];

const usl2: SeedQuestion[] = [
  s(USL, 2, "Qaysi ifoda rasmiy uslubga xos qolip ibora?", "yuqoridagilarni inobatga olib", ["ha, endi nima qilamiz", "voy-bo'y, qanday yaxshi", "tong otdi-yu, quyosh kuldi"],
    "Rasmiy uslubda «yuqoridagilarni inobatga olib», «qaror qilaman» kabi qolip iboralar qo'llanadi."),
  s(USL, 2, "Qaysi gapda ortiqcha so'z qo'llanib, ma'no takrorlangan?", "Biz o'zaro bir-birimizga yordam berdik.", ["Biz bir-birimizga yordam berdik.", "Biz o'zaro yordamlashdik.", "Biz do'stlarimizga yordam berdik."],
    "«O'zaro» va «bir-biri» bir xil ma'noni bildiradi; ularni birga qo'llash pleonazm."),
  s(USL, 2, "Ilmiy uslubning asosiy lug'aviy belgisi qaysi?", "atamalarning keng qo'llanishi", ["shevaga xos so'zlarning ko'pligi", "undov so'zlarning ko'pligi", "erkalash qo'shimchalarining ko'pligi"],
    "Ilmiy uslubda fan atamalari, bir ma'noli so'zlar keng qo'llanadi."),
  s(USL, 2, "Publitsistik uslubning asosiy vazifasi qaysi?", "jamoatchilik fikriga ta'sir qilish va ishontirish", ["faqat ilmiy ta'rif berish", "faqat hujjat rasmiylashtirish", "faqat kundalik muloqot"],
    "Publitsistik matn axborot berish bilan birga o'quvchini ishontirishga, harakatga undashga qaratiladi."),
  s(USL, 2, "Badiiy uslubda qaysi vositalar ko'p qo'llanadi?", "o'xshatish, jonlantirish, sifatlash", ["atama va ta'riflar", "qolip iboralar va rekvizitlar", "jadval va formulalar"],
    "Badiiy uslub tasviriy vositalar yordamida obraz yaratadi."),
  s(USL, 2, "Qaysi parcha so'zlashuv uslubiga xos to'liqsiz gapni o'z ichiga oladi?", "— Kim keldi? — Akam.", ["Akam institutni a'lo baholar bilan tamomladi.", "Akamning tarjimai holi ilova qilinadi.", "Akam — oilamizning tayanchi."],
    "«Akam.» — kesimi tushirilgan to'liqsiz gap; dialogdagi to'liqsiz gaplar so'zlashuv uslubiga xos."),
  s(USL, 2, "Tarjimai hol qaysi uslubda yoziladi?", "rasmiy uslubda", ["badiiy uslubda", "so'zlashuv uslubida", "publitsistik uslubda"],
    "Tarjimai hol — rasmiy hujjat: unda shaxs hayotiga oid ma'lumotlar xolis va izchil bayon qilinadi."),
  s(USL, 2, "Qaysi so'z ijobiy, ko'tarinki uslubiy bo'yoqqa ega?", "chehra", ["aft", "bashara", "bet"],
    "«Chehra» kitobiy va ijobiy bo'yoqli; «aft», «bashara» salbiy bo'yoqli, «bet» esa betaraf so'z."),
  s(USL, 2, "Qaysi so'z salbiy uslubiy bo'yoqqa ega?", "bashara", ["chehra", "yuz", "jamol"],
    "«Bashara» — kamsitish, salbiy munosabatni ifodalovchi so'z; «chehra», «jamol» ijobiy, «yuz» betaraf."),
  s(USL, 2, "Qaysi gapda kelishik qo'shimchasi noto'g'ri qo'llangan?", "Do'stimni xat yozdim.", ["Do'stimga xat yozdim.", "Do'stim menga xat yozdi.", "Do'stimning xatini o'qidim."],
    "«Yozmoq» fe'li kimga yozilganini jo'nalish kelishigi bilan talab qiladi: do'stimga xat yozdim."),
];

const usl3: SeedQuestion[] = [
  s(USL, 3, "Qaysi gapda pleonazm (ma'no takrori) bor?", "Bo'lib o'tgan voqealarni eslab xotirladik.", ["Bo'lib o'tgan voqealarni esladik.", "Bo'lib o'tgan voqealarni xotirladik.", "O'tgan voqealar haqida gaplashdik."],
    "«Eslamoq» va «xotirlamoq» bir xil ma'noli; ularni yonma-yon ishlatish ortiqcha."),
  s(USL, 3, "Qaysi gap rasmiy uslub talablariga mos?", "Yuqoridagilarni inobatga olib, iltimosimni qondirishingizni so'rayman.", ["Iltimos, akajon, iltimosimni bajarib yuboring-da!", "Qanday ajoyib iltimos, uni qondiring!", "Iltimosimni qondirsangiz, zo'r bo'lardi."],
    "Rasmiy uslubda hissiy so'zlar, erkalash va so'zlashuvga xos baho so'zlari ishlatilmaydi."),
  s(USL, 3, "Qaysi gapda bir o'zakli so'zlar keraksiz takrorlangan (tavtologiya)?", "Ko'rgazmada ko'plab ko'rgazmalar ko'rsatildi.", ["Ko'rgazmada ko'plab asarlar namoyish etildi.", "Ko'rgazma ko'pchilikda katta taassurot qoldirdi.", "Ko'rgazmaga ko'plab tomoshabinlar keldi."],
    "«Ko'rgazma», «ko'rsatildi» bir o'zakdan; ularni bitta gapda takrorlash nutqni g'aliz qiladi."),
  s(USL, 3, "Qaysi so'z rasmiy uslubda qo'llanmaydi?", "zo'r", ["mazkur", "ushbu", "muvofiq"],
    "«Zo'r» — so'zlashuvga xos baho so'zi. «Mazkur», «ushbu», «muvofiq» — rasmiy uslubning odatiy so'zlari."),
  s(USL, 3, "Qaysi gap publitsistik uslubga xos ritorik so'roq gap?", "Axir, tabiatni asramasak, kelajak avlodga nima qoldiramiz?", ["Ertaga soat nechada uchrashamiz?", "Tabiatni muhofaza qilish qonuni qachon qabul qilingan?", "Tabiat muzeyiga qanday borsa bo'ladi?"],
    "Ritorik so'roq javob talab qilmaydi; u o'quvchini o'ylashga undab, fikrni kuchaytiradi."),
  s(USL, 3, "«Nega har kuni kitob o'qish kerak? Chunki kitob tafakkurni boyitadi, so'z boyligini oshiradi.» Bu qaysi matn turiga mansub?", "mulohaza", ["tasvir", "hikoya", "ta'rif"],
    "Mulohaza matnida fikr ilgari suriladi va sabablar, dalillar bilan asoslanadi («nega? chunki...»)."),
  s(USL, 3, "Qaysi parcha tasvir matni?", "Xona keng va yorug' edi: derazalari bog'ga qaragan, devorlarida eski suratlar osig'liq turardi.", ["Avval u uyg'ondi, so'ng nonushta qildi va ishga jo'nadi.", "Sport sog'liq garovi, chunki u tanani chiniqtiradi.", "Nega odamlar kitob o'qimay qo'ydi? Buning sabablari ko'p."],
    "Tasvir matni narsa yoki joyning belgilarini ko'rsatadi; hikoya — voqealar ketma-ketligini, mulohaza — sabab va dalillarni."),
  s(USL, 3, "Qaysi gapda paronim noto'g'ri tanlangan?", "Hujjatning asil nusxasini topshiring.", ["Hujjatning asl nusxasini topshiring.", "Bu asil zotli ot.", "Asl maqsadimiz — ilm olish."],
    "«Asl» — haqiqiy, original (asl nusxa); «asil» — zotdor, olijanob (asil zot). Ularni almashtirish xato."),
  sh(USL, 3, "Ariza, buyruq, bayonnoma qaysi uslubga xos? (bir so'z bilan yozing)", 'rasmiy',
    "Bu hujjatlar rasmiy uslubda, belgilangan shakl va qolip iboralar bilan yoziladi."),
  sh(USL, 3, "Ilmiy uslubda qo'llanadigan, bir ma'noli va aniq tushunchani ifodalovchi so'zlar qanday ataladi? (bir so'z bilan yozing)", ['atama', 'atamalar', 'termin', 'terminlar'],
    "Fan va texnika tushunchalarini aniq ifodalovchi so'zlar atama (termin) deyiladi."),
];

/* ───────────────────────── Mumtoz adabiyot ───────────────────────── */

const mum1: SeedQuestion[] = [
  s(MUM, 1, "Alisher Navoiy qaysi shaharda tug'ilgan?", "Hirotda", ["Samarqandda", "Buxoroda", "Xivada"],
    "Alisher Navoiy 1441-yilda Hirotda tug'ilgan va umrining katta qismini shu shaharda o'tkazgan."),
  s(MUM, 1, "Alisher Navoiyning «Xamsa»si nechta dostondan iborat?", "beshta", ["uchta", "to'rtta", "yettita"],
    "«Xamsa» — «beshlik» degani: u besh dostondan iborat."),
  s(MUM, 1, "«Boburnoma» qaysi tilda yozilgan?", "turkiy (eski o'zbek) tilida", ["fors tilida", "arab tilida", "urdu tilida"],
    "Bobur «Boburnoma»ni ona tilida — turkiy tilda yozgan."),
  s(MUM, 1, "Zahiriddin Muhammad Bobur qaysi shaharda tug'ilgan?", "Andijonda", ["Hirotda", "Samarqandda", "Qo'qonda"],
    "Bobur 1483-yilda Andijonda, Farg'ona hokimi Umarshayx mirzo oilasida tug'ilgan."),
  s(MUM, 1, "Uvaysiy qaysi adabiy muhitda ijod qilgan shoira?", "Qo'qon adabiy muhitida", ["Xiva adabiy muhitida", "Hirot adabiy muhitida", "Buxoro adabiy muhitida"],
    "Jahon otin Uvaysiy XIX asrda Qo'qonda ijod qilgan; u Nodira bilan zamondosh bo'lgan."),
  s(MUM, 1, "Qushlarning Simurg'ni izlab qilgan safari tasvirlangan Navoiy dostoni qaysi?", "«Lison ut-tayr»", ["«Saddi Iskandariy»", "«Sab'ai sayyor»", "«Hayrat ul-abror»"],
    "«Lison ut-tayr» («Qush tili») — ramziy-falsafiy doston: qushlar Simurg'ni izlab yo'lga chiqadi."),
  s(MUM, 1, "Muqimiy qaysi shaharda yashab ijod qilgan?", "Qo'qonda", ["Xivada", "Buxoroda", "Termizda"],
    "Muhammad Aminxo'ja Muqimiy XIX asr oxirida Qo'qonda yashab ijod qilgan."),
  s(MUM, 1, "Yusuf Xos Hojibning «Qutadg'u bilig» asari qaysi asrda yozilgan?", "XI asrda", ["IX asrda", "XIII asrda", "XV asrda"],
    "«Qutadg'u bilig» XI asrda, Qoraxoniylar davrida yozilgan."),
  s(MUM, 1, "Alisher Navoiy qaysi hukmdorning yaqin do'sti va maslakdoshi bo'lgan?", "Husayn Boyqaro", ["Amir Temur", "Shayboniyxon", "Mirzo Ulug'bek"],
    "Navoiy va Husayn Boyqaro yoshlikdan do'st bo'lgan; Boyqaro hukmronligi davrida Navoiy davlat ishlarida faol qatnashgan."),
  s(MUM, 1, "Navoiyning «Mahbub ul-qulub» asari qanday asar?", "axloqiy-ta'limiy nasriy asar", ["tarixiy doston", "lirik devon", "aruz haqidagi risola"],
    "«Mahbub ul-qulub» («Ko'ngillarning sevgani») nasrda yozilgan, unda jamiyat tabaqalari va axloq masalalari yoritiladi."),
];

const mum2: SeedQuestion[] = [
  s(MUM, 2, "Navoiyning «Farhod va Shirin» dostonida Farhod qaysi mamlakat shahzodasi?", "Chin (Xitoy)", ["Armaniston", "Eron", "Yaman"],
    "Navoiy talqinida Farhod — Chin xoqonining o'g'li. Shirin — Armaniston malikasi, Xusrav — Eron shohi."),
  s(MUM, 2, "Navoiyning «Sab'ai sayyor» dostonining bosh qahramoni kim?", "Bahrom", ["Iskandar", "Qays", "Xusrav"],
    "«Sab'ai sayyor» («Yetti sayyora») dostonida shoh Bahrom va uning yetti qasrda tinglagan hikoyalari tasvirlanadi."),
  s(MUM, 2, "«Farhod va Shirin» dostonida Farhodning raqibi bo'lgan Eron shohi kim?", "Xusrav", ["Bahrom", "Iskandar", "Qays"],
    "Eron shohi Xusrav Shirinni egallash uchun Farhodga qarshi chiqadi va hiyla bilan uni halok qiladi."),
  s(MUM, 2, "Zokirjon Furqat umrining oxirida qaysi shaharda yashab, o'sha yerda vafot etgan?", "Yorkentda", ["Qo'qonda", "Toshkentda", "Hirotda"],
    "Furqat ko'p yillar musofirlikda yurib, Sharqiy Turkistondagi Yorkent shahrida vafot etgan."),
  s(MUM, 2, "Boborahim Mashrab qayerda tug'ilgan?", "Namanganda", ["Xivada", "Hirotda", "Buxoroda"],
    "Mashrab XVII asrda Namanganda tug'ilgan; u erkin fikrli so'fiy shoir sifatida mashhur."),
  s(MUM, 2, "Navoiyning «Hayrat ul-abror» dostoni asosan qanday masalalarga bag'ishlangan?", "falsafiy-ta'limiy va axloqiy masalalarga", ["Bahromning sarguzashtlariga", "Iskandarning yurishlariga", "Layli va Qaysning muhabbatiga"],
    "«Hayrat ul-abror» — «Xamsa»ning birinchi dostoni; u maqolatlar va hikoyatlar orqali axloqiy-falsafiy fikrlarni bayon qiladi."),
  s(MUM, 2, "Alisher Navoiy «Xamsa»ni qaysi yillarda yaratgan?", "1483–1485-yillarda", ["1441–1445-yillarda", "1499–1501-yillarda", "1510–1515-yillarda"],
    "Navoiy besh dostondan iborat «Xamsa»ni taxminan ikki yil ichida, 1483–1485-yillarda yozib tugatgan."),
  s(MUM, 2, "Bobur Hindistonda qaysi jangda g'alaba qozonib, hokimiyatni qo'lga olgan?", "Panipat jangida", ["Anqara jangida", "Talas jangida", "Kulikovo jangida"],
    "1526-yilgi Panipat jangida Bobur Ibrohim Lo'diy qo'shinini yengib, Hindistonda Boburiylar sulolasiga asos solgan."),
  s(MUM, 2, "Rivoyatlarga ko'ra, yosh Navoiyning she'riy iste'dodini yuqori baholagan keksa shoir kim?", "Lutfiy", ["Bobur", "Mashrab", "Furqat"],
    "Navoiyning yoshlikdagi g'azalini eshitgan Lutfiy uning iste'dodini e'tirof etgani haqida rivoyat mashhur. Bobur, Mashrab va Furqat Navoiydan keyin yashagan."),
  s(MUM, 2, "Ahmad Yassaviy qaysi shaharda yashab, ijod qilgan?", "Yassi (hozirgi Turkiston shahri)da", ["Hirotda", "Qo'qonda", "Xivada"],
    "Ahmad Yassaviy taxallusi Yassi shahri nomidan olingan; uning maqbarasi Turkiston shahrida."),
];

const mum3: SeedQuestion[] = [
  s(MUM, 3, "Husnixat (xattotlik) haqidagi «Savodi ta'lim» asarining muallifi kim?", "Munis", ["Ogahiy", "Feruz", "Komil Xorazmiy"],
    "Shermuhammad Munis Xorazmda yashagan shoir, tarixchi va xattot; «Savodi ta'lim» uning husnixatga oid risolasi."),
  s(MUM, 3, "Navoiyning «Mezon ul-avzon» asari nimaga bag'ishlangan?", "aruz vazni nazariyasiga", ["turkiy va forsiy tillarni qiyoslashga", "shoirlar haqidagi ma'lumotlarga", "axloqiy masalalarga"],
    "«Mezon ul-avzon» («Vaznlar o'lchovi») — aruz ilmiga oid risola."),
  s(MUM, 3, "Navoiyning «Nasoyim ul-muhabbat» asari qanday asar?", "so'fiy shayxlar haqidagi tazkira", ["lirik she'rlar devoni", "tarixiy doston", "aruz haqidagi risola"],
    "«Nasoyim ul-muhabbat»da ko'plab tasavvuf shayxlari, jumladan turkiy so'fiylar haqida ma'lumot beriladi."),
  s(MUM, 3, "«Boburnoma»dagi voqealar qaysi yillarni qamrab oladi?", "1494-yildan 1529-yilgacha", ["1441-yildan 1501-yilgacha", "1370-yildan 1405-yilgacha", "1526-yildan 1556-yilgacha"],
    "«Boburnoma» Boburning o'n ikki yoshida (1494) Farg'ona taxtiga chiqishi bilan boshlanib, 1529-yil voqealari bilan tugaydi."),
  s(MUM, 3, "«Gulshan ul-asror» dostonining muallifi kim?", "Haydar Xorazmiy", ["Xorazmiy", "Lutfiy", "Atoyi"],
    "«Gulshan ul-asror» — Haydar Xorazmiyning didaktik dostoni. «Muhabbatnoma» muallifi Xorazmiydan farqlash kerak."),
  s(MUM, 3, "Sakkokiy qaysi hukmdorga bag'ishlab qasidalar yozgan?", "Mirzo Ulug'bek", ["Husayn Boyqaro", "Shayboniyxon", "Umarxon"],
    "Sakkokiy Temuriylar davrida Samarqandda ijod qilgan, Ulug'bek va Xalil Sultonga qasidalar bag'ishlagan."),
  s(MUM, 3, "«Amiriy» taxallusi bilan she'rlar yozgan Qo'qon xoni kim?", "Umarxon", ["Xudoyorxon", "Olimxon", "Madalixon"],
    "Qo'qon xoni Umarxon «Amiriy» taxallusi bilan she'rlar yozgan; uning saroyida shoirlar to'plangan."),
  s(MUM, 3, "«Feruz» taxallusi bilan ijod qilgan Xiva xoni kim?", "Muhammad Rahimxon II", ["Asfandiyorxon", "Olloqulixon", "Abulg'ozi Bahodirxon"],
    "Muhammad Rahimxon II (Feruz) shoir va adabiyot homiysi bo'lgan; uning davrida Xivada Ogahiy, Komil Xorazmiy kabi ijodkorlar faoliyat yuritgan."),
  sh(MUM, 3, "Alisher Navoiy tug'ilgan yilni yozing. (raqam bilan)", '1441',
    "Alisher Navoiy 1441-yil 9-fevralda Hirotda tug'ilgan, 1501-yilda vafot etgan."),
  sh(MUM, 3, "Bobur necha yoshida Farg'ona taxtiga o'tirgan? (raqam bilan yozing)", '12',
    "«Boburnoma» Boburning o'n ikki yoshida Farg'ona viloyatida podshoh bo'lgani haqidagi xabar bilan boshlanadi."),
];

/* ───────────────────────── XX asr o'zbek adabiyoti ───────────────────────── */

const xx1: SeedQuestion[] = [
  s(XX, 1, "«O'tkan kunlar» romanining muallifi kim?", "Abdulla Qodiriy", ["Cho'lpon", "Oybek", "Abdulla Qahhor"],
    "«O'tkan kunlar» — Abdulla Qodiriyning birinchi o'zbek romani hisoblanadi."),
  s(XX, 1, "«Sarob» romanining muallifi kim?", "Abdulla Qahhor", ["Oybek", "Said Ahmad", "Cho'lpon"],
    "«Sarob» — Abdulla Qahhorning Saidiy obrazi markazida turgan romani."),
  s(XX, 1, "Hamid Olimjon qalamiga mansub doston qaysi?", "«Oygul bilan Baxtiyor»", ["«Ruhlar isyoni»", "«Navoiy»", "«Toshkentnoma»"],
    "«Oygul bilan Baxtiyor» — Hamid Olimjonning xalq ertagi asosidagi dostoni."),
  s(XX, 1, "Erkin Vohidovning komediyasi qaysi?", "«Oltin devor»", ["«Shohi so'zana»", "«Kelinlar qo'zg'oloni»", "«Abulfayzxon»"],
    "«Oltin devor» — Erkin Vohidovning komediyasi. «Shohi so'zana» — Qahhor, «Kelinlar qo'zg'oloni» — Said Ahmad, «Abulfayzxon» — Fitrat asari."),
  s(XX, 1, "O'zbekiston Respublikasi Davlat madhiyasi so'zlarining muallifi kim?", "Abdulla Oripov", ["Erkin Vohidov", "Muhammad Yusuf", "Zulfiya"],
    "Davlat madhiyasi matnini Abdulla Oripov yozgan, musiqasi Mutal Burhonovniki."),
  s(XX, 1, "«Yulduzlar mangu yonadi» qissasining muallifi kim?", "Tog'ay Murod", ["O'tkir Hoshimov", "Odil Yoqubov", "Pirimqul Qodirov"],
    "«Yulduzlar mangu yonadi» — Tog'ay Murodning kurash (polvonlar) haqidagi qissasi."),
  s(XX, 1, "«Dunyoning ishlari» asarining muallifi kim?", "O'tkir Hoshimov", ["Said Ahmad", "Tog'ay Murod", "Abdulla Qahhor"],
    "«Dunyoning ishlari» — O'tkir Hoshimovning ona haqidagi hikoyalardan tuzilgan qissasi."),
  s(XX, 1, "Qaysi ijodkor jadid adabiyotining namoyandasi?", "Mahmudxo'ja Behbudiy", ["Alisher Navoiy", "Zahiriddin Muhammad Bobur", "Lutfiy"],
    "Behbudiy XX asr boshidagi jadidchilik harakatining yetakchilaridan biri. Qolganlari mumtoz adabiyot vakillari."),
  s(XX, 1, "«Ufq» trilogiyasining muallifi kim?", "Said Ahmad", ["Oybek", "Odil Yoqubov", "Asqad Muxtor"],
    "«Ufq» — Said Ahmadning urush yillari qishloq hayotini tasvirlagan uch kitobli romani."),
  s(XX, 1, "Shoira Zulfiya qaysi shoirning rafiqasi bo'lgan?", "Hamid Olimjon", ["G'afur G'ulom", "Oybek", "Uyg'un"],
    "Zulfiya Hamid Olimjonning rafiqasi; shoir vafotidan keyin uning xotirasiga ko'plab she'rlar bag'ishlagan."),
];

const xx2: SeedQuestion[] = [
  s(XX, 2, "«O'tkan kunlar» romanidagi Kumush qaysi shaharlik qiz?", "Marg'ilon", ["Toshkent", "Qo'qon", "Andijon"],
    "Kumush — marg'ilonlik Mirzakarim qutidorning qizi; Otabek savdo ishlari bilan Marg'ilonga borganda u bilan tanishadi."),
  s(XX, 2, "«O'tkan kunlar» romanida Kumushning otasi kim?", "Mirzakarim qutidor", ["Yusufbek hoji", "Razzoq so'fi", "Solih maxdum"],
    "Mirzakarim qutidor — Marg'ilonning obro'li savdogari, Kumushning otasi."),
  s(XX, 2, "«Mehrobdan chayon» romanida Ra'noning otasi kim?", "Solih maxdum", ["Mirzakarim qutidor", "Yusufbek hoji", "Mirzakarimboy"],
    "Solih maxdum — maktabdor, Ra'noning otasi; Anvar uning qo'lida tarbiya topgan."),
  s(XX, 2, "Oybekning «Qutlug' qon» romanida Yo'lchi kimning xonadonida mardikorlik qiladi?", "Mirzakarimboy", ["Akbarali mingboshi", "Solih maxdum", "Yusufbek hoji"],
    "Yo'lchi qarindoshi Mirzakarimboy xonadonida og'ir mehnat qiladi va uning qizi Gulnorni sevib qoladi."),
  s(XX, 2, "Oybekning «Bolalik» asari qaysi janrga mansub?", "avtobiografik qissa", ["tarixiy roman", "doston", "komediya"],
    "«Bolalik» — Oybekning o'z bolalik yillari haqidagi avtobiografik qissasi."),
  s(XX, 2, "Qaysi asar Cho'lponning she'riy to'plami?", "«Uyg'onish»", ["«Oltin devor»", "«Ruhlar isyoni»", "«Sarob»"],
    "«Uyg'onish» — Cho'lponning birinchi she'riy to'plami. «Oltin devor» — komediya, «Ruhlar isyoni» — doston, «Sarob» — roman."),
  s(XX, 2, "Abdulla Qahhorning «Sinchalak» qissasining bosh qahramoni kim?", "Saida", ["Zebi", "Kumush", "Gulnor"],
    "Saida — kolxozga rais bo'lib, eski qarashlarga qarshi kurashgan faol ayol obrazi."),
  s(XX, 2, "Maqsud Shayxzodaning «Mirzo Ulug'bek» asari qaysi janrga mansub?", "tragediya", ["komediya", "roman", "qissa"],
    "«Mirzo Ulug'bek» — she'riy tragediya: unda olim hukmdorning fojiali taqdiri tasvirlanadi."),
  s(XX, 2, "Odil Yoqubovning «Ko'hna dunyo» romanida qaysi allomalar tasvirlangan?", "Ibn Sino va Abu Rayhon Beruniy", ["Alisher Navoiy va Husayn Boyqaro", "Mirzo Ulug'bek va Ali Qushchi", "Bobur va Humoyun"],
    "«Ko'hna dunyo» romanida Ibn Sino va Beruniy hayoti, ularning Mahmud G'aznaviy davridagi taqdiri tasvirlangan."),
  s(XX, 2, "«Yodgor» qissasining muallifi kim?", "G'afur G'ulom", ["Abdulla Qahhor", "Oybek", "Hamid Olimjon"],
    "«Yodgor» — G'afur G'ulomning qissasi; yozuvchi «Shum bola» qissasi bilan ham mashhur."),
];

const xx3: SeedQuestion[] = [
  s(XX, 3, "«O'tkan kunlar» romanidagi voqealar qaysi davrda kechadi?", "XIX asr o'rtalarida, Qo'qon xonligi davrida", ["XV asrda, Temuriylar davrida", "XX asr boshida, jadidlar davrida", "Ikkinchi jahon urushi yillarida"],
    "Roman voqealari XIX asrning o'rtalarida, Qo'qon xonligidagi ichki nizolar davrida kechadi."),
  s(XX, 3, "Abdulla Qodiriyning «Obid ketmon» asari qaysi janrga mansub?", "qissa", ["roman", "drama", "doston"],
    "«Obid ketmon» — Qodiriyning qishloq hayotiga bag'ishlangan qissasi."),
  s(XX, 3, "«Yorqinoy» dramasining muallifi kim?", "Cho'lpon", ["Fitrat", "Hamza", "Behbudiy"],
    "«Yorqinoy» — Cho'lponning sahna asari; Cho'lpon shoir va romanchi bo'lish bilan birga dramalar ham yozgan."),
  s(XX, 3, "Abdurauf Fitratning «Hind ixtilolchilari» asari qaysi janrda?", "drama", ["roman", "doston", "hikoya"],
    "«Hind ixtilolchilari» — Fitratning Hindistondagi ozodlik kurashiga bag'ishlangan dramasi."),
  s(XX, 3, "Abdulla Qahhorning «O'tmishdan ertaklar» asari qaysi janrga mansub?", "avtobiografik qissa", ["tarixiy roman", "komediya", "xalq ertaklari to'plami"],
    "«O'tmishdan ertaklar» — yozuvchining bolalik xotiralari asosidagi avtobiografik qissa."),
  s(XX, 3, "Erkin Vohidovning «Ruhlar isyoni» dostoni kimga bag'ishlangan?", "bengal shoiri Nazrul Islomga", ["Alisher Navoiyga", "hind faylasufi Tagorga", "Mirzo Ulug'bekka"],
    "«Ruhlar isyoni»da bengal shoiri Nazrul Islomning hayoti va kurashi badiiy talqin qilingan."),
  s(XX, 3, "Hamid Olimjonning «Muqanna» asari qaysi janrga mansub?", "drama", ["roman", "doston", "qissa"],
    "«Muqanna» — Hamid Olimjonning tarixiy dramasi."),
  s(XX, 3, "Maqsud Shayxzodaning «Toshkentnoma» asari qaysi janrda?", "lirik doston", ["roman", "tragediya", "komediya"],
    "«Toshkentnoma» — poytaxt hayoti va uning odamlariga bag'ishlangan lirik doston."),
  s(XX, 3, "Abdulla Qahhorning «Bemor» hikoyasining qahramoni kim?", "Sotiboldi", ["Qobil bobo", "Saidiy", "Yo'lchi"],
    "«Bemor» hikoyasida kambag'al Sotiboldi kasal xotinini davolatish uchun ovora bo'ladi, ammo yordam topolmaydi."),
  s(XX, 3, "«Kecha va kunduz» romanida Miryoqub kimning ishonchli odami?", "Akbarali mingboshining", ["Razzoq so'fining", "Mirzakarimboyning", "Yusufbek hojining"],
    "Miryoqub — Akbarali mingboshining ishlarini yurituvchi, uddaburon yaqin odami."),
];

/* ───────────────────────── Adabiyot nazariyasi ───────────────────────── */

const naz1: SeedQuestion[] = [
  s(NAZ, 1, "Roman qaysi adabiy turga mansub?", "epik turga", ["lirik turga", "dramatik turga", "publitsistik turga"],
    "Roman — epik turning eng yirik janri: unda voqealar keng ko'lamda hikoya qilinadi."),
  s(NAZ, 1, "Lirik qahramon tushunchasi qaysi adabiy turga xos?", "lirik turga", ["epik turga", "dramatik turga", "xalq og'zaki ijodiga"],
    "Lirik qahramon — she'rda his-tuyg'ulari ifodalangan «men»; u lirik turga xos."),
  s(NAZ, 1, "Komediya qaysi adabiy turga mansub?", "dramatik turga", ["epik turga", "lirik turga", "lirik-epik turga"],
    "Komediya sahnada ijro etish uchun yoziladi — dramatik tur janri."),
  s(NAZ, 1, "Asarda muallif ilgari surgan asosiy fikr qanday ataladi?", "g'oya", ["syujet", "kompozitsiya", "obraz"],
    "G'oya — asarning asosiy fikri, muallifning hayotga munosabati."),
  s(NAZ, 1, "Badiiy asarda tasvirlangan voqealar tizimi qanday ataladi?", "syujet", ["g'oya", "mavzu", "vazn"],
    "Syujet — asardagi voqealarning izchil tizimi, qahramonlar harakati."),
  s(NAZ, 1, "Bayt necha misradan iborat?", "ikki misradan", ["bir misradan", "uch misradan", "to'rt misradan"],
    "Bayt — mumtoz she'rning ikki misradan iborat birligi."),
  s(NAZ, 1, "«Do'st achitib gapirar, dushman — kuldirib» maqolida qaysi badiiy san'at qo'llangan?", "tazod", ["tashbeh", "talmeh", "intoq"],
    "Do'st — dushman, achitib — kuldirib: qarama-qarshi tushunchalar yonma-yon qo'yilgan (tazod)."),
  s(NAZ, 1, "Mumtoz she'riyatda bo'g'inlarning cho'ziq-qisqaligiga asoslangan vazn qanday ataladi?", "aruz", ["barmoq", "sarbast", "turoq"],
    "Aruz vaznida qisqa va cho'ziq hijolarning muayyan tartibda takrorlanishi asos qilib olinadi."),
  s(NAZ, 1, "Ertak qaysi adabiy turga mansub?", "epik turga", ["lirik turga", "dramatik turga", "faqat lirik-epik turga"],
    "Ertak — xalq og'zaki ijodining epik janri: unda voqealar hikoya qilinadi."),
  s(NAZ, 1, "Doston qaysi adabiy turga mansub?", "lirik-epik turga", ["dramatik turga", "faqat lirik turga", "publitsistikaga"],
    "Dostonda voqea hikoyasi (epik) va lirik kechinmalar uyg'unlashadi, shuning uchun u lirik-epik tur janri."),
];

const naz2: SeedQuestion[] = [
  s(NAZ, 2, "Ekspozitsiya nima?", "voqealar boshlanishidan oldingi vaziyat va qahramonlar bilan tanishtiruvchi qism", ["voqealarning eng keskin nuqtasi", "ziddiyatning hal bo'lishi", "asar oxiridagi muallif xulosasi"],
    "Ekspozitsiyada o'quvchi joy, vaqt va qahramonlar bilan tanishadi; undan keyin tugun keladi."),
  s(NAZ, 2, "Syujetda tugun nima?", "ziddiyat boshlanib, voqealarni harakatga keltiruvchi nuqta", ["voqealarning yakuni", "qahramonlar bilan tanishtirish", "asarning sarlavhasi"],
    "Tugun — qahramonlar o'rtasidagi ziddiyat paydo bo'lgan joy; voqealar shundan rivojlanadi."),
  s(NAZ, 2, "Syujetda yechim nima?", "ziddiyatning hal bo'lishi", ["voqealarning avj nuqtasi", "qahramonlar bilan tanishtirish", "ziddiyatning boshlanishi"],
    "Yechimda asardagi ziddiyat hal bo'ladi va qahramonlar taqdiri oydinlashadi."),
  s(NAZ, 2, "Istiora nima?", "o'xshatish asosida so'zni ko'chma ma'noda qo'llash, bunda o'xshatilayotgan narsa tilga olinmaydi", ["ikki narsani -dek, kabi vositalari bilan qiyoslash", "qarama-qarshi tushunchalarni qo'llash", "mashhur voqeaga ishora qilish"],
    "Istiorada o'xshatish yashirin bo'ladi: masalan, yorni «sarv» deb atash. Ochiq qiyoslash — tashbeh."),
  s(NAZ, 2, "Qofiya nima?", "misralar oxiridagi ohangdosh so'zlar", ["she'rning birinchi bayti", "misralardagi bo'g'inlar soni", "har bayt oxirida aynan takrorlanadigan so'z"],
    "Qofiya — misralar oxirida ohangdoshlik hosil qiluvchi so'zlar. Aynan takrorlanuvchi so'z — radif."),
  s(NAZ, 2, "Qasida qanday janr?", "biror shaxs yoki hodisani madh etuvchi yirik lirik janr", ["vafot etgan kishiga bag'ishlangan motam she'ri", "she'riy topishmoq", "to'rt misrali tajnisli she'r"],
    "Qasida — madhiya xarakteridagi, hajman katta lirik she'r."),
  s(NAZ, 2, "Marsiya qanday she'r?", "vafot etgan kishiga bag'ishlangan motam she'ri", ["madhiya she'ri", "hajviy she'r", "sevgi she'ri"],
    "Marsiyada marhumning fazilatlari eslanib, judolik qayg'usi ifodalanadi."),
  s(NAZ, 2, "Chiston qanday janr?", "she'riy topishmoq", ["motam she'ri", "madhiya", "masal"],
    "Chiston — biror narsani belgilari orqali ta'riflab, uni topishni so'raydigan she'riy topishmoq."),
  s(NAZ, 2, "Murabba' qanday she'r shakli?", "to'rt misrali bandlardan iborat she'r", ["besh misrali bandlardan iborat she'r", "bir baytli she'r", "olti misrali bandlardan iborat she'r"],
    "Murabba' — «to'rtlik» degani: bandlari to'rt misradan iborat."),
  s(NAZ, 2, "Qit'aning g'azaldan asosiy farqi nimada?", "qit'ada matla' bo'lmaydi (birinchi bayt misralari o'zaro qofiyalanmaydi)", ["qit'a faqat bir baytdan iborat", "qit'ada qofiya bo'lmaydi", "qit'a faqat barmoq vaznida yoziladi"],
    "G'azalning birinchi bayti (matla') ichki qofiyalanadi; qit'ada esa faqat juft misralar qofiyalanadi."),
];

const naz3: SeedQuestion[] = [
  s(NAZ, 3, "Tardi aks san'ati nima?", "so'zlar o'rnini almashtirib, yangi ma'no hosil qilish", ["sababni shoirona talqin qilish", "bilib turib bilmaslikka olish", "maqol keltirish"],
    "Tardi aksda bir misradagi so'zlar ikkinchi misrada teskari tartibda kelib, yangi ma'no hosil qiladi."),
  s(NAZ, 3, "Husni ta'lil san'ati nima?", "voqea-hodisaga shoirona, hayoliy sabab ko'rsatish", ["so'zlar o'rnini almashtirish", "jonsiz narsalarni so'zlatish", "qarama-qarshi so'zlarni qo'llash"],
    "Husni ta'lilda tabiiy hodisaning haqiqiy sababi o'rniga go'zal, xayoliy sabab keltiriladi."),
  s(NAZ, 3, "Laff va nashr san'ati nima?", "avval bir necha narsani sanab, keyin ularga tegishli belgilarni ketma-ket keltirish", ["mashhur voqeaga ishora qilish", "ikki ma'noli so'z qo'llash", "bilib turib bilmaslikka olish"],
    "Laff va nashrda dastlab narsalar (laff), so'ng ularga mos belgilar (nashr) keltiriladi."),
  s(NAZ, 3, "Tajohuli orif san'ati nima?", "bila turib bilmaslikka olish", ["bir narsani boshqasiga o'xshatish", "maqol yoki hikmat keltirish", "so'zlarni teskari tartibda takrorlash"],
    "Tajohuli orifda shoir aslida bilgan narsasini bilmaganday so'raydi yoki ikkilanadi."),
  s(NAZ, 3, "Aruzda eng kichik ritmik birlik qanday ataladi?", "hijo", ["rukn", "bahr", "turoq"],
    "Hijo — aruzdagi bo'g'in (qisqa, cho'ziq yoki o'ta cho'ziq). Hijolardan rukn, ruknlardan vazn tuziladi."),
  s(NAZ, 3, "Aruzda bir xil yoki o'xshash ruknlar asosida tuzilgan vaznlar guruhi qanday ataladi?", "bahr", ["hijo", "turoq", "band"],
    "Bahr — asosiy ruknlari umumiy bo'lgan vaznlar guruhi: hazaj, ramal, rajaz, mutaqorib va boshqalar."),
  s(NAZ, 3, "Mustazod qanday she'r shakli?", "har bir misradan keyin qisqa qo'shimcha misra keladigan she'r", ["besh misrali bandlardan iborat she'r", "bir baytdan iborat she'r", "har bandi oxirida bir bayt takrorlanadigan she'r"],
    "Mustazod («ziyoda qilingan») — misralarga qisqa qo'shimcha misra (ziyoda) qo'shib boriladigan she'r."),
  s(NAZ, 3, "Tarje'band qanday she'r shakli?", "bandlari oxirida bir bayt aynan takrorlanadigan she'r", ["bandlari oxiridagi baytlar har xil bo'ladigan she'r", "bir baytli she'r", "to'rt misrali tajnisli she'r"],
    "Tarje'bandda har band oxirida bir xil bayt takrorlanadi; tarkibbandda esa band oxiridagi baytlar har xil."),
  s(NAZ, 3, "Irsoli masal san'ati nima?", "she'rda maqol yoki hikmatli so'zni keltirish", ["jonsiz narsalarni so'zlatish", "so'zning ikki ma'nosiga ishora qilish", "qarama-qarshi tushunchalarni qo'llash"],
    "Irsoli masalda fikrni dalillash uchun xalq maqoli yoki hikmatli so'z keltiriladi."),
  sh(NAZ, 3, "G'azalning shoir taxallusi keladigan oxirgi bayti qanday ataladi? (bir so'z bilan yozing)", ["maqta'", 'maqta'],
    "G'azalning oxirgi bayti maqta', birinchi bayti matla' deyiladi."),
];

const tests: SeedTest[] = [
  pr(TIN, 1, tin1), pr(TIN, 2, tin2), pr(TIN, 3, tin3),
  pr(USL, 1, usl1), pr(USL, 2, usl2), pr(USL, 3, usl3),
  pr(MUM, 1, mum1), pr(MUM, 2, mum2), pr(MUM, 3, mum3),
  pr(XX, 1, xx1), pr(XX, 2, xx2), pr(XX, 3, xx3),
  pr(NAZ, 1, naz1), pr(NAZ, 2, naz2), pr(NAZ, 3, naz3),
];

export default tests;
