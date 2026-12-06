/**
 * Milliy sertifikat — Tarix: mavzu mashqlari (1-qism: O'zbekiston tarixi, qadimgi davrdan mustamlaka davrigacha).
 * Har mavzu × 3 qiyinlik (oson / o'rta / qiyin) — 10 tadan savol. Barcha savollar PrepPoint uchun original yozilgan.
 * Bahsli sanalar (Ashtarxoniylar va Mang'itlar hokimiyatining boshlanish yili, Shayboniyxonning Samarqandni olgan
 * sanasi, Qo'qon va Xiva xonliklarining aniq tashkil topgan yili) ataylab so'ralmagan.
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

const T1 = 'Qadimgi davr';
const T2 = "O'rta asrlar: Somoniylar, Qoraxoniylar, G'aznaviylar";
const T3 = 'Amir Temur va Temuriylar davri';
const T4 = 'Xonliklar davri';
const T5 = 'Rossiya imperiyasi va mustamlaka davri';

/* ───────────────────────── Qadimgi davr ───────────────────────── */

const t1: SeedTest[] = [
  practice(T1, 1, [
    S("Eng qadimgi odamlar asosan toshdan ishlangan qurollardan foydalangan davr qanday ataladi?", "tosh davri", ["bronza davri", "temir davri", "o'rta asrlar"],
      "Insoniyat tarixining eng uzoq bosqichi — tosh davri. Bu davrda mehnat qurollari asosan tosh, suyak va yog'ochdan yasalgan."),
    S("Odamlar ovchilik va terimchilikdan dehqonchilik va chorvachilikka o'ta boshlagan davr qaysi?", "neolit (yangi tosh davri)", ["paleolit (qadimgi tosh davri)", "bronza davri", "temir davri"],
      "Neolit davrida ishlab chiqaruvchi xo'jalik — dehqonchilik va chorvachilik shakllana boshlagan. Sopol idishlar yasash ham shu davrda keng tarqalgan."),
    S("Zardushtiylik dinining asoschisi kim deb hisoblanadi?", "Zardusht (Zaratushtra)", ["Kir II", "Budda", "Mitra"],
      "Zardushtiylik Zardusht (Zaratushtra) ta'limotiga asoslangan. Uning g'oyalari «Avesto»da aks etgan."),
    S("Aleksandr Makedonskiy qaysi davlatning podshosi bo'lgan?", "Makedoniya", ["Ahamoniylar Eroni", "Rim", "Misr"],
      "Aleksandr Makedoniya podshosi bo'lgan. U Ahamoniylar davlatini tor-mor etib, O'rta Osiyoga ham yurish qilgan."),
    S("Qadimgi Sug'diyona asosan qaysi daryo vodiysida joylashgan?", "Zarafshon", ["Sirdaryoning quyi oqimi", "Amudaryoning quyi oqimi", "Chirchiq"],
      "Sug'diyona Zarafshon va Qashqadaryo vodiylarini o'z ichiga olgan. Uning yirik shahri Marokand (Samarqand) bo'lgan."),
    S("Qadimgi Xorazm qaysi daryoning quyi oqimida vujudga kelgan?", "Amudaryo", ["Zarafshon", "Sirdaryoning yuqori oqimi", "Surxondaryo"],
      "Xorazm Amudaryoning quyi oqimidagi vohada shakllangan. Bu yerda sug'orma dehqonchilik qadimdan rivojlangan."),
    S("Mil. avv. VI asrda O'rta Osiyoning janubiy viloyatlarini bosib olgan Eron sulolasi qaysi?", "Ahamoniylar", ["Sosoniylar", "Salavkiylar", "Kushonlar"],
      "Mil. avv. VI asrda Ahamoniylar Baqtriya, Sug'd, Xorazm va Parfiya kabi viloyatlarni o'z davlatiga qo'shgan."),
    S("Qadimgi Choch (Shosh) hozirgi qaysi hududga to'g'ri keladi?", "Toshkent vohasi", ["Xorazm vohasi", "Surxondaryo vohasi", "Qashqadaryo vohasi"],
      "Choch yoki Shosh — Toshkent vohasining qadimgi nomi. O'rta asr manbalarida Toshkent ham Shosh deb tilga olinadi."),
    S("Milodning dastlabki asrlarida O'rta Osiyoning janubi, Afg'oniston va Shimoliy Hindistonni birlashtirgan davlat qaysi?", "Kushon podsholigi", ["Ahamoniylar davlati", "Turk xoqonligi", "Eftaliylar davlati"],
      "Kushon podsholigi milodning birinchi asrlarida qudratli davlatga aylangan. Uning tarkibiga Baqtriya, Afg'oniston va Shimoliy Hindiston kirgan."),
    S("Saklar va massagetlar asosan qanday xo'jalik bilan shug'ullangan?", "ko'chmanchi chorvachilik", ["sug'orma dehqonchilik", "dengiz savdosi", "hunarmandchilik"],
      "Saklar va massagetlar ko'chmanchi chorvador qabilalar bo'lgan. Ular mohir otliq jangchilari bilan mashhur edi."),
  ]),
  practice(T1, 2, [
    S("Ibtidoiy ovchilar tasvirlangan qoyatosh rasmlari bilan mashhur Zarautsoy qaysi viloyatda joylashgan?", "Surxondaryo", ["Navoiy", "Xorazm", "Andijon"],
      "Zarautsoy Surxondaryo viloyatidagi Ko'hitang tog'larida joylashgan. Undagi qoyatosh rasmlarida qadimgi ov manzaralari tasvirlangan."),
    S("O'rta paleolit davriga oid Obirahmat g'or-makoni qaysi viloyatda joylashgan?", "Toshkent viloyati", ["Samarqand viloyati", "Xorazm viloyati", "Jizzax viloyati"],
      "Obirahmat g'ori Toshkent viloyatining Bo'stonliq tumanida joylashgan. U O'rta Osiyodagi muhim paleolit makonlaridan biri."),
    S("Neolit davriga oid Kaltaminor madaniyati asosan qaysi hududda o'rganilgan?", "Amudaryoning quyi oqimi (Xorazm)", ["Farg'ona vodiysi", "Toshkent vohasi", "Surxondaryo vohasi"],
      "Kaltaminor madaniyati Amudaryoning quyi oqimi va Qizilqum chekkalarida tarqalgan. Uning aholisi asosan ovchilik va baliqchilik bilan shug'ullangan."),
    S("Bronza davrining oxiri — ilk temir davriga oid Chust madaniyati qaysi hududda tarqalgan?", "Farg'ona vodiysida", ["Xorazm vohasida", "Zarafshon vodiysining quyi qismida", "Ustyurtda"],
      "Chust madaniyati Farg'ona vodiysida tarqalgan. Bu madaniyat yodgorliklari dehqonchilik bilan shug'ullangan o'troq aholiga tegishli."),
    S("Ahamoniylar podshosi Doro I ning Bexistun qoyatoshidagi yozuvida tilga olingan O'rta Osiyo viloyatlaridan biri qaysi?", "Sug'd", ["Kushon", "Movarounnahr", "Turkiston"],
      "Bexistun yozuvida Ahamoniylarga tobe viloyatlar sanab o'tilgan: ular orasida Baqtriya, Sug'd, Xorazm va saklar bor. Kushon, Movarounnahr va Turkiston nomlari keyinroq paydo bo'lgan."),
    S("Aleksandr Makedonskiyning O'rta Osiyodagi yurishlari qaysi yillarga to'g'ri keladi?", "mil. avv. 329–327-yillar", ["mil. avv. 530–529-yillar", "mil. avv. 250–247-yillar", "milodiy 329–327-yillar"],
      "Aleksandr Makedonskiy mil. avv. 329-yilda O'rta Osiyoga kirib, mil. avv. 327-yilgacha shu yerda urush olib borgan. Unga qarshi Sug'diyona va Baqtriya aholisi qattiq kurashgan."),
    S("Aleksandr Makedonskiy vafotidan keyin O'rta Osiyoning janubiy viloyatlari qaysi davlat tarkibiga o'tgan?", "Salavkiylar davlati", ["Kushon podsholigi", "Sosoniylar davlati", "Turk xoqonligi"],
      "Aleksandr imperiyasi bo'linib ketgach, Sharqiy viloyatlar uning sarkardasi Salavk asos solgan Salavkiylar davlatiga o'tgan."),
    S("Xitoy manbalarida mil. avv. II asrdan tilga olingan, Sirdaryoning o'rta oqimida joylashgan davlat qaysi?", "Qang' davlati", ["Davan", "Baqtriya", "Xorazm"],
      "Qang' (Kangyuy) davlati Sirdaryoning o'rta oqimi va Toshkent vohasida joylashgan. U haqidagi ma'lumotlar asosan Xitoy solnomalarida saqlangan."),
    S("Devoriy rasmlari bilan mashhur, Buxoro vohasidagi Buxorxudotlar saroyi xarobalari qanday nomlanadi?", "Varaxsha", ["Tuproqqal'a", "Dalvarzintepa", "Sopollitepa"],
      "Varaxsha Buxoro vohasida joylashgan. Undan topilgan devoriy rasmlar ilk o'rta asrlar Sug'd san'atining noyob namunasidir."),
    S("V asrda O'rta Osiyoda hukmronlik qilgan va VI asr o'rtalarida Turk xoqonligi hamda Sosoniylar zarbalari ostida qulagan davlat qaysi?", "Eftaliylar davlati", ["Kushon podsholigi", "Yunon-Baqtriya podsholigi", "Qoraxoniylar davlati"],
      "Eftaliylar V asrda kuchli davlat tuzgan. VI asr o'rtalarida Turk xoqonligi va Sosoniylar ittifoqi ularni tor-mor etgan."),
  ]),
  practice(T1, 3, [
    S("Kushon podsholigiga asos solgan hukmdor kim?", "Kudzula Kadfiz", ["Kanishka", "Vima Kadfiz", "Demetriy"],
      "Kushon podsholigiga Kudzula Kadfiz asos solgan. Kanishka esa keyinroq hukmronlik qilgan va davlatni eng yuksak cho'qqiga olib chiqqan."),
    S("Panjikent yaqinidagi Mug' tog'idan topilgan VIII asr hujjatlari asosan qaysi tilda yozilgan?", "sug'd tilida", ["yunon tilida", "xitoy tilida", "lotin tilida"],
      "Mug' tog'idagi qal'adan topilgan hujjatlarning asosiy qismi sug'd tilida yozilgan. Ular arablar bosqini davridagi Sug'd hayotini o'rganishda muhim manba hisoblanadi."),
    S("Mil. avv. II asrda G'arbiy o'lkalarga yuborilib, Farg'ona (Davan) haqida ma'lumot qoldirgan Xitoy elchisi kim?", "Chjan Szyan", ["Syuan Szan", "Marko Polo", "Ibn Battuta"],
      "Xan imperiyasining elchisi Chjan Szyan mil. avv. II asrda O'rta Osiyoga kelgan. Uning ma'lumotlari Buyuk ipak yo'lining shakllanishiga turtki bergan."),
    S("O'zbekistondagi eng qadimgi paleolit makonlaridan biri bo'lgan Kulbuloq qaysi hududda joylashgan?", "Toshkent viloyati (Angren daryosi havzasi)", ["Xorazm viloyati", "Buxoro viloyati", "Qoraqalpog'iston"],
      "Kulbuloq makoni Toshkent viloyatida, Angren daryosi havzasida joylashgan. Unda qadimgi tosh davridan boshlab ko'p qatlamli madaniy qoldiqlar topilgan."),
    S("Qadimgi Xorazm hukmdorlarining saroyi bo'lgan, devoriy rasmlari va yozma hujjatlari topilgan yodgorlik qaysi?", "Tuproqqal'a", ["Varaxsha", "Afrosiyob", "Qoratepa"],
      "Tuproqqal'a Qoraqalpog'iston hududida joylashgan. U milodning dastlabki asrlarida Xorazm hukmdorlarining qarorgohi bo'lgan."),
    S("Kushonlar davriga oid, oltin buyumlar xazinasi topilgan Surxondaryodagi qadimgi shahar xarobasi qaysi?", "Dalvarzintepa", ["Tuproqqal'a", "Varaxsha", "Afrosiyob"],
      "Dalvarzintepa Kushon davrining yirik shaharlaridan biri bo'lgan. Bu yerdan topilgan oltin xazina qadimgi zargarlikning noyob namunasidir."),
    S("Musiqachilar tasvirlangan mashhur toshdan ishlangan friz (bezak relyefi) topilgan Termiz yaqinidagi buddaviylik yodgorligi qaysi?", "Ayritom", ["Sopollitepa", "Teshiktosh", "Tuproqqal'a"],
      "Ayritom Termiz yaqinidagi Kushon davri yodgorligi. Undan topilgan musiqachilar tasvirlangan tosh friz Baqtriya san'atining mashhur namunasidir."),
    S("Kushon podsholigi davrida buddaviylik O'rta Osiyo orqali qaysi mamlakatga keng tarqala boshlagan?", "Xitoy", ["Misr", "Rim", "Arabiston"],
      "Kushonlar davrida buddaviylik Buyuk ipak yo'li orqali Sharqiy Turkiston va Xitoyga tarqalgan. Bunda O'rta Osiyolik rohiblar va tarjimonlar katta rol o'ynagan."),
    H("Zardushtiylarning muqaddas olovi doimiy yonib turadigan ibodatxona qanday ataladi? (Bitta so'z bilan yozing.)", ["otashkada", "otashxona"],
      "Zardushtiylikda olov poklik ramzi hisoblangan. Uni saqlaydigan ibodatxona otashkada deb atalgan."),
    H("Ahamoniylar davlatidagi viloyatlar qanday atalgan? (Bitta so'z bilan yozing.)", ["satrapiya", "satrapiyalar"],
      "Ahamoniylar davlati satrapiyalarga bo'lingan va ularni satraplar boshqargan. Baqtriya, Sug'd va Xorazm ham satrapiya sifatida soliq to'lagan."),
  ]),
];

/* ───────────────────────── O'rta asrlar ───────────────────────── */

const t2: SeedTest[] = [
  practice(T2, 1, [
    S("Ismoil Somoniy maqbarasi qaysi shaharda joylashgan?", "Buxoro", ["Samarqand", "Termiz", "Xiva"],
      "Ismoil Somoniy maqbarasi Buxoroda joylashgan. U pishiq g'ishtdan qurilgan, O'rta Osiyodagi eng qadimgi saqlanib qolgan maqbaralardan biri."),
    S("Arablar Amudaryo va Sirdaryo oralig'idagi yerlarni qanday atashgan?", "Movarounnahr", ["Xuroson", "Mag'rib", "Iroqi Ajam"],
      "Movarounnahr arabcha «daryo ortidagi yerlar» degan ma'noni beradi. Bu nom Amudaryo va Sirdaryo oralig'idagi hududga nisbatan qo'llangan."),
    S("G'aznaviylar davlatining eng qudratli hukmdori, Hindistonga ko'p marta yurish qilgan sulton kim?", "Mahmud G'aznaviy", ["Ismoil Somoniy", "Sulton Sanjar", "Alouddin Muhammad"],
      "Mahmud G'aznaviy davrida G'aznaviylar davlati eng yuksak qudratga erishgan. U Shimoliy Hindistonga ko'plab harbiy yurishlar uyushtirgan."),
    S("«Shohnoma» dostonining muallifi kim?", "Firdavsiy", ["Rudakiy", "Alisher Navoiy", "Nizomiy"],
      "«Shohnoma» — Firdavsiyning qahramonlik dostoni. Shoir uni G'aznaviylar davrida nihoyasiga yetkazgan."),
    S("999-yilda Qoraxoniylar qaysi davlatga barham berib, Movarounnahrni egallagan?", "Somoniylar davlati", ["G'aznaviylar davlati", "Saljuqiylar davlati", "Xorazmshohlar davlati"],
      "999-yilda Qoraxoniylar Buxoroni egallab, Somoniylar hukmronligiga chek qo'ygan. Shundan so'ng Movarounnahr Qoraxoniylar qo'liga o'tgan."),
    S("Arab xalifaligining Abbosiylar davridagi poytaxti qaysi shahar edi?", "Bag'dod", ["Damashq", "Makka", "Qohira"],
      "Abbosiylar Bag'dod shahrini qurib, uni poytaxtga aylantirgan. Bag'dodda «Bayt ul-hikma» ilmiy markazi ham faoliyat ko'rsatgan."),
    S("Abu Mansur Moturidiy qaysi shaharda yashab ijod qilgan?", "Samarqand", ["Buxoro", "Termiz", "Marv"],
      "Abu Mansur Moturidiy Samarqandda yashagan islom ilohiyotchisi. U kalom ilmidagi moturidiya maktabining asoschisi."),
    S("Mo'g'ullar bosqini qaysi asrda bo'lgan?", "XIII asrda", ["XI asrda", "XIV asrda", "IX asrda"],
      "Chingizxon qo'shinlari XIII asr boshida (1219–1221-yillarda) O'rta Osiyoni bosib olgan."),
    S("Xorazmshoh Alouddin Muhammad davlatining poytaxti qaysi shahar edi?", "Urganch (Gurganj)", ["Buxoro", "Samarqand", "Xiva"],
      "Xorazmshohlar davlatining poytaxti Urganch (Gurganj) bo'lgan. 1221-yilda mo'g'ullar bu shaharni vayron qilgan."),
    S("Somoniylar saroyida ijod qilgan, fors-tojik she'riyatining asoschisi deb e'tirof etilgan shoir kim?", "Rudakiy", ["Firdavsiy", "Lutfiy", "Jomiy"],
      "Abu Abdulloh Rudakiy Somoniylar davrida Buxoroda ijod qilgan. U fors-tojik mumtoz she'riyatining asoschisi hisoblanadi."),
  ]),
  practice(T2, 2, [
    S("Mo'g'ullarga qarshi Xo'jand mudofaasiga boshchilik qilgan sarkarda kim?", "Temur Malik", ["Jaloliddin Manguberdi", "Mahmud Torobiy", "Najmiddin Kubro"],
      "Temur Malik Xo'jandni mo'g'ullardan qahramonona himoya qilgan. U Sirdaryodagi orolda istehkom qurib, uzoq vaqt qarshilik ko'rsatgan."),
    S("Mo'g'ullar Urganchni qamal qilganda shahar himoyasida halok bo'lgan mashhur so'fiy shayx kim?", "Najmiddin Kubro", ["Ahmad Yassaviy", "Bahouddin Naqshband", "Abduxoliq G'ijduvoniy"],
      "Najmiddin Kubro 1221-yilda Urganch himoyasida halok bo'lgan. U kubraviya tariqatining asoschisi."),
    S("1218-yilda Chingizxon yuborgan savdo karvoni qaysi shaharda talon-taroj qilinib, savdogarlar o'ldirilgan?", "O'tror", ["Buxoro", "Xo'jand", "Termiz"],
      "O'tror hokimi mo'g'ul karvonini josuslikda ayblab qirdirgan. Bu voqea Chingizxonning Xorazmshohlar davlatiga yurishi uchun bahona bo'lgan."),
    S("751-yilgi Talas jangida arablar qaysi davlat qo'shinini yenggan?", "Xitoy (Tan imperiyasi)", ["Vizantiya", "Sosoniylar Eroni", "Franklar davlati"],
      "751-yilda Talas daryosi bo'yida arablar Tan imperiyasi qo'shinini yenggan. Shundan keyin Xitoyning O'rta Osiyodagi ta'siri keskin susaygan."),
    S("Beruniyning turli xalqlarning taqvimlari va bayramlari haqidagi asari qaysi?", "«Qadimgi xalqlardan qolgan yodgorliklar»", ["«Tib qonunlari»", "«Qutadg'u bilig»", "«Siyosatnoma»"],
      "Beruniy «Qadimgi xalqlardan qolgan yodgorliklar» asarida turli xalqlarning yil hisobi, taqvimi va bayramlarini qiyosiy o'rgangan."),
    S("«Buxoro tarixi» asarining muallifi kim?", "Narshaxiy", ["Beruniy", "Nizomulmulk", "Juvayniy"],
      "Abu Bakr Narshaxiy «Buxoro tarixi» asarini X asrda yozgan. Unda Buxoro va uning atrofidagi shaharlar tarixi bayon etilgan."),
    S("«Siyosatnoma» asarini yozgan Saljuqiylar vaziri kim?", "Nizomulmulk", ["Narshaxiy", "Juvayniy", "Bayhaqiy"],
      "Nizomulmulk Saljuqiy sultonlar Alp Arslon va Malikshoh davrida vazir bo'lgan. «Siyosatnoma»da davlatni boshqarish qoidalari bayon etilgan."),
    S("G'aznaviylar davlatining poytaxti G'azna shahri hozirgi qaysi mamlakat hududida joylashgan?", "Afg'oniston", ["Eron", "Hindiston", "Turkmaniston"],
      "G'azna (G'azni) shahri hozirgi Afg'oniston hududida joylashgan. Sulola nomi ham shu shahar nomidan olingan."),
    S("Ismoil Somoniy 900-yilda Balx yaqinida qaysi sulola hukmdori Amr ibn Laysni yengdi?", "Safforiylar", ["Tohiriylar", "G'aznaviylar", "Qoraxoniylar"],
      "900-yilda Ismoil Somoniy Safforiylar hukmdori Amr ibn Laysni asir olgan. Bu g'alabadan so'ng Xuroson ham Somoniylar tasarrufiga o'tgan."),
    S("Hind daryosi bo'yida Chingizxon qo'shini bilan jang qilgan Xorazmshoh kim?", "Jaloliddin Manguberdi", ["Alouddin Muhammad", "Temur Malik", "Otsiz"],
      "Jaloliddin Manguberdi mo'g'ullarga qarshi eng uzoq kurashgan Xorazmshoh. 1221-yilda u Hind daryosi bo'yida Chingizxon bilan jang qilgan."),
  ]),
  practice(T2, 3, [
    S("Qoraxoniylar davlatining dastlabki poytaxtlari qaysi shaharlar bo'lgan?", "Bolasog'un va Qashg'ar", ["Buxoro va Marv", "G'azna va Balx", "Urganch va Xiva"],
      "Qoraxoniylarning dastlabki markazlari Yettisuvdagi Bolasog'un va Sharqiy Turkistondagi Qashg'ar bo'lgan. Keyinroq G'arbiy xoqonlik markazi Samarqandga ko'chgan."),
    S("Xizmati evaziga harbiylar va amaldorlarga yer va undan olinadigan soliqni berish tizimi qanday nomlangan?", "iqto'", ["vaqf", "mulki xolis", "jizya"],
      "Iqto' — xizmat evaziga beriladigan yer yoki undan tushadigan daromad. Bu tizim Saljuqiylar va Qoraxoniylar davrida keng tarqalgan."),
    S("Ibn Sinoning falsafa, mantiq va tabiiy fanlarga bag'ishlangan qomusiy asari qaysi?", "«Kitob ash-shifo»", ["«Tib qonunlari»", "«Hindiston»", "«Kitob al-jabr val-muqobala»"],
      "«Kitob ash-shifo» («Shifo kitobi») — Ibn Sinoning falsafa, mantiq, tabiiyot va matematika masalalarini qamragan qomusiy asari."),
    S("«Hibat ul-haqoyiq» («Haqiqatlar armug'oni») asarining muallifi kim?", "Ahmad Yugnakiy", ["Yusuf Xos Hojib", "Mahmud Koshg'ariy", "Rabg'uziy"],
      "«Hibat ul-haqoyiq» — Ahmad Yugnakiyning axloqiy-ta'limiy dostoni. U Qoraxoniylar davri turkiy adabiyotining muhim namunasidir."),
    S("1218-yilgi O'tror voqeasida mo'g'ul karvonini qirdirgan shahar hokimi kim?", "G'oyirxon (Inalchiq)", ["Temur Malik", "Mahmud Yalavoch", "Jaloliddin Manguberdi"],
      "O'tror hokimi G'oyirxon (Inalchiq) Xorazmshohning qarindoshi bo'lgan. Uning karvonni qirdirishi mo'g'ullar bosqiniga bahona bo'lgan."),
    S("Mo'g'ullar hukmronligi davrida Movarounnahrni boshqarishga tayinlangan xorazmlik savdogar-amaldor kim?", "Mahmud Yalavoch", ["G'oyirxon", "Mahmud Torobiy", "Temur Malik"],
      "Mahmud Yalavoch mo'g'ul xonlari xizmatida bo'lib, Movarounnahrni boshqargan. Keyinroq bu vazifani uning o'g'li Mas'udbek davom ettirgan."),
    S("Mo'g'ullar bosqini haqida «Tarixi jahonkushoy» asarini yozgan tarixchi kim?", "Alouddin Atomalik Juvayniy", ["Rashididdin", "Narshaxiy", "Bayhaqiy"],
      "«Tarixi jahonkushoy» («Jahon fotihi tarixi») — Juvayniyning Chingizxon va uning vorislari yurishlari haqidagi asari."),
    S("Somoniylar davrida Samarqandda nima ishlab chiqarish rivojlanib, butun Sharqqa mashhur bo'lgan?", "qog'oz", ["chinni", "porox", "shisha oyna"],
      "Samarqand qog'ozi IX–X asrlarda butun musulmon Sharqida mashhur bo'lgan. Qog'oz ishlab chiqarish bu yerga VIII asrda Xitoydan kirib kelgan."),
    S("Saljuqiy sulton Sanjar davlatining markazi bo'lgan shahar qaysi?", "Marv", ["Buxoro", "G'azna", "Bolasog'un"],
      "Sulton Sanjar davrida Saljuqiylarning sharqiy qismi markazi Marv bo'lgan. Sanjarning maqbarasi ham Marvda joylashgan."),
    H("Chingizxon qo'shinlari Buxoroni egallagan yilni yozing. (Yilni raqam bilan yozing.)", "1220",
      "Chingizxon 1220-yil boshida Buxoroni, so'ngra Samarqandni egallagan. 1221-yilda esa Urganch vayron qilingan."),
  ]),
];

/* ───────────────────────── Amir Temur va Temuriylar ───────────────────────── */

const t3: SeedTest[] = [
  practice(T3, 1, [
    S("Amir Temur qaysi shahar yaqinida tug'ilgan?", "Kesh (Shahrisabz)", ["Buxoro", "Xiva", "Termiz"],
      "Amir Temur 1336-yilda Kesh (hozirgi Shahrisabz) yaqinidagi Xo'ja Ilg'or qishlog'ida tug'ilgan."),
    S("Amir Temur Shahrisabzda qurdirgan mashhur saroy qanday nomlanadi?", "Oqsaroy", ["Ko'ksaroy", "Toshhovli", "Ark"],
      "Oqsaroy Amir Temur buyrug'i bilan Shahrisabzda qurilgan. Uning ulkan peshtoq qoldiqlari hozirgacha saqlangan."),
    S("Amir Temurga berilgan, «baxtli yulduzlar tutashgan paytda tug'ilgan» degan ma'noni bildiruvchi unvon qaysi?", "Sohibqiron", ["Xoqon", "Amir ul-mo'minin", "Shahanshoh"],
      "«Sohibqiron» unvoni ikki baxtli sayyora tutashgan paytda tug'ilgan, omadli hukmdorga nisbatan qo'llangan."),
    S("Amir Temurning davlatni boshqarish tartiblari va o'gitlari bayon etilgan asar qanday nomlanadi?", "«Temur tuzuklari»", ["«Boburnoma»", "«Shajarai turk»", "«Siyosatnoma»"],
      "«Temur tuzuklari»da davlatni boshqarish, qo'shin tuzish va adolat haqidagi qoidalar bayon etilgan."),
    S("Mirzo Ulug'bek kimning nabirasi bo'lgan?", "Amir Temurning", ["Bobur Mirzoning", "Husayn Boyqaroning", "Abulxayrxonning"],
      "Mirzo Ulug'bek Amir Temurning o'g'li Shohruh Mirzoning farzandi, ya'ni Temurning nabirasi bo'lgan."),
    S("Alisher Navoiyning besh dostondan iborat asari qanday nomlanadi?", "«Xamsa»", ["«Boburnoma»", "«Shohnoma»", "«Mahbub ul-qulub»"],
      "«Xamsa» besh dostondan iborat: «Hayrat ul-abror», «Farhod va Shirin», «Layli va Majnun», «Sab'ai sayyor», «Saddi Iskandariy»."),
    S("Samarqanddagi Shohizinda ansambli qanday inshootlar majmuasi?", "maqbaralar majmuasi", ["rasadxona", "karvonsaroylar majmuasi", "saroy qal'asi"],
      "Shohizinda — Samarqanddagi maqbaralar majmuasi. Uning ko'plab binolari Amir Temur va temuriylar davrida qurilgan."),
    S("Zahiriddin Muhammad Bobur qaysi shaharda tug'ilgan?", "Andijon", ["Samarqand", "Hirot", "Kobul"],
      "Bobur 1483-yilda Andijonda, Farg'ona hokimi Umarshayx Mirzo oilasida tug'ilgan."),
    S("Husayn Boyqaro qaysi shaharda hukmronlik qilgan?", "Hirot", ["Samarqand", "Buxoro", "Toshkent"],
      "Husayn Boyqaro XV asrning ikkinchi yarmida Hirotda hukmronlik qilgan. Uning davrida Hirot madaniyat markaziga aylangan."),
    S("Amir Temur 1405-yilda Xitoyga yurish paytida qaysi shaharda vafot etgan?", "O'tror", ["Samarqand", "Shahrisabz", "Hirot"],
      "Amir Temur 1405-yil fevralida Xitoyga yurish paytida O'tror shahrida vafot etgan. U Samarqanddagi Go'ri Amir maqbarasiga dafn qilingan."),
  ]),
  practice(T3, 2, [
    S("Amir Temur buyrug'i bilan Ahmad Yassaviy maqbarasi qaysi shaharda qurilgan?", "Turkiston", ["Buxoro", "Toshkent", "Samarqand"],
      "Ahmad Yassaviy maqbarasi Amir Temur buyrug'i bilan XIV asr oxirida Turkiston (Yassi) shahrida qurilgan."),
    S("Mirzo Ulug'bek madrasalari qaysi shaharlarda qurilgan?", "Samarqand, Buxoro va G'ijduvon", ["Samarqand, Hirot va Marv", "Toshkent, Xiva va Termiz", "Buxoro, Qo'qon va Andijon"],
      "Ulug'bek Samarqand, Buxoro va G'ijduvonda madrasalar qurdirgan. Samarqanddagi madrasa Registon ansamblining eng qadimgi binosidir."),
    S("Mirzo Ulug'bekni taxtdan ag'darib, uning o'limiga sababchi bo'lgan o'g'li kim?", "Abdullatif", ["Abdulla Mirzo", "Abu Said Mirzo", "Shohruh Mirzo"],
      "1449-yilda Ulug'bek o'g'li Abdullatif bilan bo'lgan kurashda mag'lub bo'lgan va o'ldirilgan."),
    S("Ulug'bek rasadxonasi ishini davom ettirgan va keyinchalik Istanbulga ketgan olim kim?", "Ali Qushchi", ["Qozizoda Rumiy", "G'iyosiddin Jamshid Koshiy", "Kamoliddin Behzod"],
      "Ali Qushchi Ulug'bekning shogirdi bo'lib, «Ziji jadidi Ko'ragoniy»ni yakunlashda qatnashgan. Keyinroq u Istanbulda ilmiy faoliyat yuritgan."),
    S("Shohruh Mirzoning rafiqasi, Hirotda masjid va madrasa qurdirgan malika kim?", "Gavharshodbegim", ["Saroymulkxonim", "Xonzodabegim", "Nodirabegim"],
      "Gavharshodbegim Shohruh Mirzoning rafiqasi va Ulug'bekning onasi bo'lgan. U Hirot va Mashhadda masjid va madrasalar qurdirgan."),
    S("Amir Temurning yurishlari orasida eng uzoq davom etgani qaysi?", "yetti yillik yurish", ["uch yillik yurish", "besh yillik yurish", "Hindiston yurishi"],
      "Yetti yillik yurish (1399–1404) Temur yurishlarining eng uzog'i bo'lgan. Shu yurishda 1402-yilgi Anqara jangi ham bo'lib o'tgan."),
    S("Bobur Movarounnahrdan ketgach, 1504-yilda qaysi shaharni egallab, uni o'z markaziga aylantirgan?", "Kobul", ["Dehli", "Hirot", "Qandahor"],
      "1504-yilda Bobur Kobulni egallagan. Kobul uning Hindistonga yurishlari uchun tayanch markaz bo'lgan."),
    S("Amir Temur o'g'illaridan qaysi biri otasidan keyin eng uzoq hukmronlik qilgan?", "Shohruh", ["Jahongir", "Umarshayx", "Mironshoh"],
      "Shohruh Mirzo Temur vafotidan keyin qariyb 40 yil hukmronlik qilgan. Jahongir va Umarshayx otasidan oldin vafot etgan."),
    S("Hirotda yashab ijod qilgan, Navoiyning ustozi va do'sti bo'lgan fors shoiri kim?", "Abdurahmon Jomiy", ["Firdavsiy", "Rudakiy", "Lutfiy"],
      "Abdurahmon Jomiy XV asrda Hirotda yashagan buyuk fors shoiri. Navoiy uni o'z ustozi deb bilgan."),
    S("Samarqand Registon maydonida qurilgan birinchi madrasa qaysi?", "Ulug'bek madrasasi", ["Sherdor madrasasi", "Tillakori madrasasi", "Mir Arab madrasasi"],
      "Ulug'bek madrasasi XV asrning 20-yillarida qurilgan. Sherdor va Tillakori madrasalari esa XVII asrda unga qarama-qarshi va yonma-yon barpo etilgan."),
  ]),
  practice(T3, 3, [
    S("Amir Temurga dushmanlik ruhida yozilgan «Ajoyib al-maqdur fi navoibi Temur» asarining muallifi kim?", "Ibn Arabshoh", ["Sharafiddin Ali Yazdiy", "Nizomiddin Shomiy", "Hofizi Abru"],
      "Ibn Arabshoh yoshligida Samarqandga asir qilib keltirilgan. Shu sabab uning Temur haqidagi asari salbiy ruhda yozilgan."),
    S("«Ravzat us-safo» tarixiy asarining muallifi kim?", "Mirxond", ["Xondamir", "Davlatshoh Samarqandiy", "Abdurazzoq Samarqandiy"],
      "«Ravzat us-safo» — Mirxondning ko'p jildli umumiy tarix asari. Uning nabirasi Xondamir «Habib us-siyar» asarini yozgan."),
    S("«Matla' us-sa'dayn va majma' ul-bahrayn» asarini yozgan temuriylar davri tarixchisi kim?", "Abdurazzoq Samarqandiy", ["Mirxond", "Ibn Arabshoh", "Hofizi Abru"],
      "Abdurazzoq Samarqandiy Shohruh saroyida xizmat qilgan. Uning asarida temuriylar tarixi XV asr o'rtalarigacha bayon etilgan."),
    S("Amir Temur qaysi Yevropa qiroli bilan yozishma olib borgan?", "Fransiya qiroli Karl VI", ["Angliya qiroli Genrix VIII", "Ispaniya qiroli Filipp II", "Fransiya qiroli Lyudovik XIV"],
      "Amir Temurning Fransiya qiroli Karl VI ga yozgan maktubi saqlanib qolgan. Unda savdo aloqalarini rivojlantirish taklif qilingan."),
    S("Mirzo Ulug'bekka nisbat beriladigan tarixiy asar qaysi?", "«To'rt ulus tarixi»", ["«Zafarnoma»", "«Matla' us-sa'dayn»", "«Habib us-siyar»"],
      "«To'rt ulus tarixi» Chingizxon avlodlari uluslari tarixiga bag'ishlangan. U Mirzo Ulug'bekka nisbat beriladi."),
    S("Alisher Navoiy Hirotda qurdirgan madrasa qanday nomlangan?", "Ixlosiya", ["Mir Arab", "Ko'kaldosh", "Sherdor"],
      "Navoiy Hirotda Ixlosiya madrasasi va Xalosiya xonaqohini qurdirgan. U ko'plab xayriya inshootlariga homiylik qilgan."),
    S("Amir Temurning otasi kim bo'lgan?", "Amir Tarag'ay", ["Amir Husayn", "Amir Qazag'an", "Hoji Barlos"],
      "Amir Temurning otasi Amir Tarag'ay barlos urug'iga mansub bek bo'lgan."),
    S("Temuriylar davrida shahzoda va amirlarga meros qilib beriladigan, soliqdan ozod yer-mulk qanday nomlangan?", "suyurg'ol", ["iqto'", "vaqf", "amlok"],
      "Suyurg'ol — temuriylar davrida berilgan, meros qilib qoldirish mumkin bo'lgan yer-mulk. Uning egasi ko'pincha soliqlardan ozod qilingan."),
    H("Amir Temurning yetti yillik yurishi boshlangan yilni yozing. (Yilni raqam bilan yozing.)", "1399",
      "Yetti yillik yurish 1399-yilda boshlanib, 1404-yilda tugagan. Bu yurish davomida Temur Usmonlilar sultoni Boyazidni yenggan."),
    H("Alisher Navoiy tug'ilgan yilni yozing. (Yilni raqam bilan yozing.)", "1441",
      "Alisher Navoiy 1441-yilda Hirotda tug'ilgan va 1501-yilda shu shaharda vafot etgan."),
  ]),
];

/* ───────────────────────── Xonliklar davri ───────────────────────── */

const t4: SeedTest[] = [
  practice(T4, 1, [
    S("Buxoro amirligining so'nggi amiri kim?", "Sayyid Olimxon", ["Amir Haydar", "Muzaffarxon", "Nasrulloxon"],
      "Sayyid Olimxon Buxoro amirligining so'nggi hukmdori bo'lgan. 1920-yilda amirlik ag'darilgach, u Afg'onistonga ketgan."),
    S("Qo'qon xonligida qaysi sulola hukmronlik qilgan?", "Minglar", ["Mang'itlar", "Qo'ng'irotlar", "Ashtarxoniylar"],
      "Qo'qon xonligida o'zbeklarning ming urug'idan bo'lgan sulola hukmronlik qilgan. Mang'itlar Buxoroda, Qo'ng'irotlar Xivada hukm surgan."),
    S("Buxoro amirlari qarorgohi bo'lgan qal'a qanday nomlanadi?", "Ark", ["Ichan qal'a", "Ko'ksaroy", "Oqsaroy"],
      "Buxoro Arki — shahar ichidagi qadimiy qal'a. U asrlar davomida Buxoro hukmdorlarining qarorgohi bo'lgan."),
    S("Buxorodagi Mir Arab madrasasi qaysi asrda qurilgan?", "XVI asrda", ["XIV asrda", "XVIII asrda", "XII asrda"],
      "Mir Arab madrasasi XVI asrda Shayboniylar davrida qurilgan. U Masjidi Kalon ro'parasida joylashgan."),
    S("Toshkentdagi Ko'kaldosh madrasasi qaysi sulola davrida qurilgan?", "Shayboniylar", ["Temuriylar", "Mang'itlar", "Minglar"],
      "Ko'kaldosh madrasasi XVI asrda Shayboniylar davrida qurilgan. U Toshkentdagi eng yirik madrasalardan biri."),
    S("Xudoyorxon O'rdasi (saroyi) qaysi shaharda joylashgan?", "Qo'qon", ["Xiva", "Buxoro", "Namangan"],
      "Xudoyorxon O'rdasi XIX asrning 70-yillarida Qo'qonda qurilgan. Hozir u muzey sifatida faoliyat yuritadi."),
    S("Buxorodagi Labi hovuz ansambli kimning nomi bilan bog'liq?", "Nodir devonbegi", ["Abdullaxon II", "Mirzo Ulug'bek", "Yalangto'shbiy"],
      "Labi hovuz ansamblidagi madrasa va xonaqoh XVII asrda Nodir devonbegi tomonidan qurdirilgan."),
    S("XVI asr boshida Movarounnahrda temuriylar hokimiyatini tugatgan hukmdor kim?", "Muhammad Shayboniyxon", ["Abdullaxon II", "Nodirshoh", "Imomqulixon"],
      "Muhammad Shayboniyxon XVI asr boshida Movarounnahrni egallab, Shayboniylar davlatiga asos solgan."),
    S("Qo'qon xonligining poytaxti qaysi shahar edi?", "Qo'qon", ["Andijon", "Namangan", "Marg'ilon"],
      "Xonlik o'z nomini poytaxti — Qo'qon shahridan olgan."),
    S("Samarqand Registonidagi Tillakori madrasasi qaysi asrda qurilgan?", "XVII asrda", ["XV asrda", "XIX asrda", "XIII asrda"],
      "Tillakori madrasa-masjidi XVII asrda Yalangto'shbiy davrida qurilgan. Uning ichki qismi oltin suvi bilan bezatilgan."),
  ]),
  practice(T4, 2, [
    S("Abdullaxon II davrida ko'plab qurilgan, suv saqlashga mo'ljallangan gumbazli inshootlar qanday ataladi?", "sardobalar", ["karvonsaroylar", "minoralar", "xonaqohlar"],
      "Sardoba — yer ostiga qurilgan, ustini gumbaz yopgan suv havzasi. Abdullaxon II davrida karvon yo'llarida ko'plab sardobalar qurilgan."),
    S("Buxoro xonligi va amirligida bosh vazir vazifasini bajargan mansabdor qanday atalgan?", "qushbegi", ["qozikalon", "mirshab", "zakotchi"],
      "Qushbegi Buxoroda eng yuqori ma'muriy mansab bo'lib, bosh vazir vazifasini bajargan. Qozikalon oliy qozi, mirshab tungi qorovullar boshlig'i bo'lgan."),
    S("Xivadagi Toshhovli saroyini qaysi xon qurdirgan?", "Olloqulixon", ["Muhammad Aminxon", "Abulg'ozixon", "Eltuzarxon"],
      "Toshhovli saroyi XIX asrning 30-yillarida Olloqulixon davrida qurilgan. U Ichan qal'adagi eng mashhur saroylardan biri."),
    S("Xivadagi Islomxo'ja minorasi qachon qurilgan?", "XX asr boshida", ["XVI asrda", "XVIII asr boshida", "XIV asrda"],
      "Islomxo'ja minorasi va madrasasi XX asr boshida vazir Islomxo'ja tashabbusi bilan qurilgan. Minora Xivadagi eng baland inshootdir."),
    S("Qo'qon xonligi qaysi yili Rossiya imperiyasi tomonidan tugatilgan?", "1876", ["1865", "1868", "1873"],
      "1876-yilda Qo'qon xonligi tugatilib, uning hududi Turkiston general-gubernatorligi tarkibiga kiritilgan."),
    S("Qo'qon hukmdorlaridan qaysi biri «Amiriy» taxallusi bilan she'rlar yozgan?", "Umarxon", ["Olimxon", "Xudoyorxon", "Madalixon"],
      "Umarxon «Amiriy» taxallusi bilan she'rlar yozgan. Uning davrida Qo'qonda adabiy muhit yuksalgan."),
    S("Xonliklar davrida diniy muassasalar ixtiyoriga berilgan yerlar qanday atalgan?", "vaqf yerlari", ["amlok yerlari", "mulki xolis", "tanho yerlari"],
      "Vaqf yerlari masjid, madrasa va boshqa diniy muassasalarga xayriya sifatida berilgan. Ulardan tushgan daromad shu muassasalarga sarflangan."),
    S("Abulg'ozi Bahodirxon turkmanlar tarixiga bag'ishlab yozgan asari qaysi?", "«Shajarai tarokima»", ["«Shajarai turk»", "«Firdavs ul-iqbol»", "«Abdullanoma»"],
      "Abulg'ozi Bahodirxon ikki tarixiy asar yozgan: «Shajarai turk» va turkmanlar shajarasiga bag'ishlangan «Shajarai tarokima»."),
    S("Buxorodagi to'rt minorali Chor Minor binosi qaysi sulola davrida qurilgan?", "Mang'itlar", ["Shayboniylar", "Temuriylar", "Somoniylar"],
      "Chor Minor XIX asr boshida, Mang'itlar sulolasi hukmronligi davrida qurilgan. U madrasaning darvozaxonasi bo'lgan."),
    S("Qo'qon xoni Umarxonning rafiqasi bo'lgan shoira kim?", "Nodira", ["Uvaysiy", "Zebunniso", "Gulbadanbegim"],
      "Nodira (Mohlaroyim) Umarxonning rafiqasi bo'lgan. U «Nodira», «Komila» taxalluslari bilan she'rlar yozgan."),
  ]),
  practice(T4, 3, [
    S("Ming sulolasidan Qo'qon hukmdorlari ichida birinchi bo'lib «xon» unvonini olgan kim?", "Olimxon", ["Shohruxbiy", "Erdonabiy", "Norbo'tabiy"],
      "Olimxon XIX asr boshida o'zini xon deb e'lon qilgan. Undan oldingi hukmdorlar «biy» unvoni bilan hukm surgan."),
    S("Xiva xonligida Qo'ng'irotlar sulolasidan birinchi bo'lib xon unvonini olgan hukmdor kim?", "Eltuzarxon", ["Muhammad Aminxon", "Olloqulixon", "Abulg'ozixon"],
      "Eltuzar 1804-yilda xon deb e'lon qilingan. Shundan so'ng Xivada Qo'ng'irotlar sulolasi rasman hukm sura boshlagan."),
    S("Xonliklarda soliqlardan ozod qilingan xususiy yer egaligi qanday atalgan?", "mulki xolis", ["amlok", "vaqf", "iqto'"],
      "Mulki xolis — soliqdan ozod qilingan xususiy mulk. Bunday yer egasiga xon yorlig'i bilan berilgan."),
    S("Xonliklarda davlatga qarashli, dehqonlarga ijaraga berilib soliq olinadigan yerlar qanday atalgan?", "amlok", ["mulki xolis", "vaqf", "suyurg'ol"],
      "Amlok yerlari davlat mulki bo'lgan. Ularda ishlagan dehqonlar davlatga xiroj va boshqa soliqlar to'lagan."),
    S("Ashtarxoniylar sulolasining mashhur hukmdori, vaziri Nodir devonbegi Labi hovuz ansamblini qurdirgan xon kim?", "Imomqulixon", ["Abdullaxon II", "Ubaydullaxon", "Shohmurod"],
      "Nodir devonbegi Imomqulixon davrida vazir bo'lgan. Imomqulixon Ashtarxoniylarning eng kuchli hukmdorlaridan biri hisoblanadi."),
    S("Qo'qon xonligida XIX asrning 70-yillarida Xudoyorxonga qarshi ko'tarilgan qo'zg'olonga kim boshchilik qilgan?", "Po'latxon", ["Alimqul", "Dukchi eshon", "Madaminbek"],
      "Po'latxon (Mulla Isxoq) boshchiligidagi qo'zg'olon Xudoyorxon va chor Rossiyasiga qarshi qaratilgan. Qo'zg'olon bostirilgach, xonlik tugatilgan."),
    S("Xivadagi eng katta madrasa — Muhammad Aminxon madrasasi qachon qurilgan?", "XIX asr o'rtalarida", ["XVI asr boshida", "XVII asr oxirida", "XX asr boshida"],
      "Muhammad Aminxon madrasasi XIX asr o'rtalarida qurilgan. Uning yonida chala qolgan Kalta minor joylashgan."),
    S("XIX asr boshida Olimxon davrida Qo'qon xonligi tarkibiga qo'shib olingan yirik shahar qaysi?", "Toshkent", ["Buxoro", "Samarqand", "Xiva"],
      "Olimxon XIX asr boshida Toshkentni egallab, Qo'qon xonligi tarkibiga qo'shgan. Toshkent keyinchalik xonlikning eng yirik savdo markazi bo'lgan."),
    H("Qo'qon xonligi tugatilgach, uning hududida tuzilgan viloyat qanday nomlangan? (Bitta so'z bilan yozing.)", ["Farg'ona", "Farg'ona viloyati"],
      "1876-yilda Qo'qon xonligi o'rnida Farg'ona viloyati tuzilib, Turkiston general-gubernatorligiga qo'shilgan."),
    H("Buxorodagi Mir Arab madrasasi ro'parasida joylashgan jome masjidining nomini yozing.", ["Masjidi Kalon", "Kalon", "Kalon masjidi"],
      "Mir Arab madrasasi, Masjidi Kalon va Minorai Kalon birgalikda Buxorodagi Poi Kalon ansamblini tashkil qiladi."),
  ]),
];

/* ───────────────────────── Rossiya imperiyasi va mustamlaka davri ───────────────────────── */

const t5: SeedTest[] = [
  practice(T5, 1, [
    S("Turkiston general-gubernatorligining markazi qaysi shahar edi?", "Toshkent", ["Samarqand", "Qo'qon", "Orenburg"],
      "Turkiston general-gubernatorligi 1867-yilda tuzilgan va uning markazi Toshkent bo'lgan."),
    S("Jadidchilik harakatining asosiy maqsadi nima edi?", "ta'limni isloh qilish va xalqni ma'rifatli qilish", ["Rossiya hukumatiga sodiq xizmat qilish", "ko'chmanchilikka qaytish", "savdoni taqiqlash"],
      "Jadidlar yangi usul maktablari, matbuot va teatr orqali xalqni ma'rifatli qilishga intilgan. Keyinroq ular milliy muxtoriyat g'oyasini ham ilgari surgan."),
    S("Munavvarqori Abdurashidxonov qaysi shaharda jadidlar harakatiga rahbarlik qilgan?", "Toshkent", ["Samarqand", "Buxoro", "Xiva"],
      "Munavvarqori Abdurashidxonov Toshkent jadidlarining yetakchisi bo'lgan. U yangi usul maktablari ochgan va gazetalar chiqargan."),
    S("1916-yilgi qo'zg'olonga nima sabab bo'lgan?", "mahalliy aholini front orti ishlariga safarbar qilish (mardikorlik) haqidagi farmon", ["jizya solig'ining joriy etilishi", "Buxoro amirining taxtdan tushirilishi", "temir yo'l qurilishining to'xtatilishi"],
      "1916-yilda Birinchi jahon urushi paytida podsho mahalliy erkaklarni front orti ishlariga olish haqida farmon chiqargan. Bu Turkiston bo'ylab qo'zg'olonlarga sabab bo'lgan."),
    S("Rossiya imperiyasi O'rta Osiyoni asosan qaysi davrda bosib olgan?", "XIX asrning ikkinchi yarmida", ["XVII asrda", "XVIII asr boshida", "XX asr o'rtalarida"],
      "Rossiya imperiyasining O'rta Osiyoni bosib olishi asosan XIX asrning 60–80-yillarida amalga oshgan."),
    S("Turkiston general-gubernatorlari kimlar bo'lgan?", "podsho tayinlagan harbiy generallar", ["mahalliy xalq saylagan hokimlar", "Buxoro amiri tayinlagan beklar", "diniy ulamolar"],
      "Turkiston general-gubernatori podsho tomonidan tayinlangan va katta harbiy-ma'muriy vakolatlarga ega bo'lgan."),
    S("Chor hukumati ochgan, rus va mahalliy bolalar o'qigan maktablar qanday atalgan?", "rus-tuzem maktablari", ["usuli jadid maktablari", "qorixonalar", "madrasalar"],
      "Rus-tuzem maktablarida mahalliy bolalarga rus tili o'rgatilgan. Ular orqali chor hukumati o'ziga xizmat qiladigan tarjimon va amaldorlar tayyorlashga intilgan."),
    S("Mahmudxo'ja Behbudiy qaysi shaharlik jadid edi?", "Samarqand", ["Toshkent", "Buxoro", "Qo'qon"],
      "Mahmudxo'ja Behbudiy Samarqand jadidlarining yetakchisi bo'lgan. U «Padarkush» dramasi va «Oyina» jurnali bilan mashhur."),
    S("1865-yilda Toshkentni egallagan rus qo'shinlari qo'mondoni kim?", "Mixail Chernyayev", ["Konstantin Kaufman", "Mixail Skobelev", "Aleksey Kuropatkin"],
      "1865-yil iyunida general Mixail Chernyayev qo'shinlari Toshkentni egallagan."),
    S("Buxoro amirligi va Xiva xonligi Rossiya imperiyasi davrida qanday maqomda bo'lgan?", "Rossiyaga qaram (vassal) davlatlar", ["Turkiston general-gubernatorligining viloyatlari", "to'liq mustaqil davlatlar", "Eron tarkibidagi viloyatlar"],
      "Buxoro amirligi (1868) va Xiva xonligi (1873) Rossiyaga qaram davlatlarga aylangan. Ularda amir va xon hokimiyati saqlangan, lekin tashqi siyosat Rossiya nazoratida bo'lgan."),
  ]),
  practice(T5, 2, [
    S("1873-yilda Xiva xonligini Rossiyaga qaram qilgan shartnoma qanday nomlanadi?", "Gandimiyon shartnomasi", ["Brest shartnomasi", "Turkmanchoy shartnomasi", "Parij shartnomasi"],
      "Gandimiyon shartnomasiga ko'ra Xiva xonligi Rossiyaga qaram bo'lgan va katta tovon to'lashga majbur qilingan."),
    S("Turkiston general-gubernatorligi tarkibiga kirgan viloyatlardan biri qaysi?", "Sirdaryo viloyati", ["Xorazm viloyati", "Buxoro viloyati", "Qashqadaryo viloyati"],
      "Turkiston general-gubernatorligi tarkibida Sirdaryo, Farg'ona, Samarqand, Yettisuv kabi viloyatlar bo'lgan. Buxoro va Xorazm hududlari qaram davlatlar edi."),
    S("Turkistonda chor hukumati joriy etgan, harbiy va fuqarolik hokimiyatini birlashtirgan boshqaruv tizimi qanday atalgan?", "harbiy-xalq boshqaruvi", ["konstitutsiyaviy monarxiya", "xalq sovetlari", "milliy muxtoriyat"],
      "Turkistonda harbiy-xalq boshqaruvi joriy etilgan: viloyat va uyezdlarni harbiy amaldorlar boshqargan."),
    S("1866-yilgi Irjar jangida rus qo'shinlari kimning qo'shinini yenggan?", "Buxoro amiri Muzaffarning", ["Qo'qon xoni Xudoyorxonning", "Xiva xoni Muhammad Rahimxon II ning", "Afg'on amirining"],
      "1866-yil may oyida Irjar yaqinida Buxoro amiri Muzaffar qo'shini mag'lub bo'lgan. Shundan so'ng ruslar Xo'jand va O'ratepani egallagan."),
    S("Orenburg–Toshkent temir yo'lining qurilishi Rossiya uchun asosan nima uchun muhim edi?", "Turkiston paxtasini markazga tez tashish uchun", ["Hindistonga savdo karvonlarini yuborish uchun", "Xitoyga choy eksport qilish uchun", "Buxoroga neft olib borish uchun"],
      "Orenburg–Toshkent temir yo'li Turkistonni Rossiyaning markaziy guberniyalari bilan to'g'ridan-to'g'ri bog'lagan. Bu paxtani to'qimachilik fabrikalariga tez yetkazishga xizmat qilgan."),
    S("Mahmudxo'ja Behbudiy chiqargan jurnal qanday nomlangan?", "«Oyina»", ["«Tarjimon»", "«Sadoi Farg'ona»", "«Turkiston viloyatining gazeti»"],
      "«Oyina» jurnali Behbudiy tomonidan 1913-yildan Samarqandda chiqarilgan. Unda ta'lim, til va jamiyat masalalari yoritilgan."),
    S("Turkistonda chor hukumatining mahalliy tildagi rasmiy gazetasi qaysi?", "«Turkiston viloyatining gazeti»", ["«Oyina»", "«Taraqqiy»", "«Tarjimon»"],
      "«Turkiston viloyatining gazeti» chor ma'muriyatining rasmiy nashri bo'lgan. Unda hukumat farmonlari va rasmiy xabarlar e'lon qilingan."),
    S("Turkistonga rus dehqonlarini ko'chirib keltirish siyosati nimaga olib kelgan?", "mahalliy aholining eng yaxshi yerlaridan mahrum bo'lishiga", ["paxta maydonlarining qisqarishiga", "Buxoro amirligining mustaqil bo'lishiga", "ko'chmanchilikning kuchayishiga"],
      "Ko'chirib keltirilgan rus dehqonlariga suvli va unumdor yerlar berilgan. Bu mahalliy aholining noroziligini kuchaytirgan."),
    S("1868-yilda Samarqandni egallagan rus qo'shinlari qo'mondoni kim?", "Konstantin fon Kaufman", ["Mixail Chernyayev", "Dmitriy Romanovskiy", "Aleksey Kuropatkin"],
      "1868-yil may oyida Turkiston general-gubernatori Kaufman qo'shinlari Samarqandni egallagan."),
    S("1864-yilda rus qo'shinlari egallagan shaharlar qaysilar?", "Avliyoota va Chimkent", ["Samarqand va Kattaqo'rg'on", "Xiva va Urganch", "Qo'qon va Marg'ilon"],
      "1864-yilda ruslar Qo'qon xonligiga qarashli Avliyoota va Chimkentni egallagan. Bu Toshkentga hujum uchun yo'l ochgan."),
  ]),
  practice(T5, 3, [
    S("Ruslar egallaganidan keyin Qo'qon xonligining Oqmachit qal'asi qanday nomlangan?", "Perovsk", ["Verniy", "Skobelev", "Krasnovodsk"],
      "Oqmachit qal'asi egallangach, uni olgan general Perovskiy sharafiga Perovsk deb atalgan."),
    S("1867-yilda Turkiston general-gubernatorligi tuzilganda unga qaysi ikki viloyat kirgan?", "Sirdaryo va Yettisuv", ["Farg'ona va Samarqand", "Kaspiyorti va Farg'ona", "Samarqand va Sirdaryo"],
      "Dastlab general-gubernatorlik Sirdaryo va Yettisuv viloyatlaridan iborat bo'lgan. Farg'ona, Samarqand va Kaspiyorti viloyatlari keyinroq tuzilgan."),
    S("Mardikorlikka olish haqidagi podsho farmoni qachon e'lon qilingan?", "1916-yil 25 iyun", ["1916-yil 1 avgust", "1914-yil 25 iyun", "1917-yil 2 mart"],
      "1916-yil 25 iyunda Nikolay II mahalliy erkaklarni front orti ishlariga olish haqida farmon chiqargan. Bu farmon katta qo'zg'olonga sabab bo'lgan."),
    S("«Hind sayyohi bayonoti» asarining muallifi kim?", "Abdurauf Fitrat", ["Abdulla Avloniy", "Munavvarqori Abdurashidxonov", "Hamza Hakimzoda Niyoziy"],
      "Fitrat bu asarida hind sayyohi tilidan Buxoro amirligidagi qoloqlik va adolatsizlikni tanqid qilgan."),
    S("Turkistonda paxta yakkahokimligi qanday oqibatga olib kelgan?", "g'alla ekinlari qisqarib, aholi Rossiyadan keltiriladigan donga bog'liq bo'lib qolgan", ["paxta yetishtirish butunlay to'xtagan", "Turkiston Rossiyaga g'alla eksport qila boshlagan", "sanoat korxonalari ko'payib, xomashyo chetga chiqmay qolgan"],
      "Paxta maydonlarining kengayishi g'alla ekinlarini siqib chiqargan. Natijada o'lka oziq-ovqat jihatidan Rossiyaga qaram bo'lib qolgan."),
    S("1873-yilgi shartnomaga ko'ra Xiva xonligi nimaga majbur bo'lgan?", "katta tovon to'lash va Amudaryoning o'ng qirg'og'idagi yerlarni Rossiyaga berishga", ["Turkiston general-gubernatorligiga to'liq qo'shilishga", "Buxoro amirligiga bo'ysunishga", "poytaxtni Urganchga ko'chirishga"],
      "Gandimiyon shartnomasiga ko'ra Xiva katta tovon to'lagan va Amudaryoning o'ng qirg'og'idagi yerlardan ajralgan. Xon Rossiya podshosining vassaliga aylangan."),
    S("1868-yilda Buxoro qo'shinlari rus qo'shinlaridan hal qiluvchi mag'lubiyatga uchragan jang qayerda bo'lgan?", "Zirabuloq tepaliklarida", ["Irjarda", "Gandimiyonda", "Panipatda"],
      "1868-yil iyunida Zirabuloq tepaliklaridagi jangda Buxoro qo'shini yengilgan. Shundan so'ng amir Muzaffar Rossiya bilan shartnoma tuzishga majbur bo'lgan."),
    S("Chor hukumati davrida mahalliy aholining quyi boshqaruvida saylanadigan amaldorlar kimlar edi?", "volost boshqaruvchisi va qishloq oqsoqoli", ["qushbegi va qozikalon", "beklar va amlokdorlar", "harbiy gubernator va uyezd boshlig'i"],
      "Volost boshqaruvchilari va qishloq oqsoqollari mahalliy aholi orasidan saylangan. Yuqori lavozimlarni esa rus harbiy amaldorlari egallagan."),
    H("Rossiya qo'shinlari Qo'qon xonligining Oqmachit qal'asini egallagan yilni yozing. (Yilni raqam bilan yozing.)", "1853",
      "1853-yilda general Perovskiy qo'shinlari Oqmachitni egallagan. Bu Rossiyaning Qo'qon xonligi hududiga chuqur kirib kelishining boshlanishi edi."),
    H("Gandimiyon shartnomasi imzolangan yilni yozing. (Yilni raqam bilan yozing.)", "1873",
      "Gandimiyon shartnomasi 1873-yilda Xiva yurishidan keyin tuzilgan. Unga ko'ra Xiva xonligi Rossiyaning protektoratiga aylangan."),
  ]),
];

const tests: SeedTest[] = [...t1, ...t2, ...t3, ...t4, ...t5];

export default tests;
