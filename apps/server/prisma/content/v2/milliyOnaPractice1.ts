/**
 * Milliy sertifikat — Ona tili: mavzu mashqlari (1-qism). Har mavzu × 3 qiyinlik (oson, o'rta, qiyin) × 10 savol.
 * Mavzular: Fonetika va imlo, Leksikologiya, So'z yasalishi, Morfologiya, Sintaksis.
 * Barcha savollar PrepPoint uchun original yozilgan; to'g'ri variant o'rni POS bo'yicha aylanadi.
 */
import type { SeedQuestion, SeedTest } from '../types';

type D = 1 | 2 | 3;

const FON = 'Fonetika va imlo';
const LEK = 'Leksikologiya';
const SOZ = "So'z yasalishi";
const MOR = 'Morfologiya';
const SIN = 'Sintaksis';

const POS = [0, 1, 2, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 2, 1, 0];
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

/* ───────────────────────── Fonetika va imlo ───────────────────────── */

const fon1: SeedQuestion[] = [
  s(FON, 1, "Qaysi harf unli tovushni ifodalaydi?", "o'", ["g'", "q", "ng"],
    "O' — unli tovush. G', q va ng undosh tovushlarni ifodalaydi."),
  s(FON, 1, "Qaysi so'z to'g'ri yozilgan?", "sakkiz", ["sakiz", "sakkis", "saqqiz"],
    "«Sakkiz» son nomi qo'sh k bilan yoziladi."),
  s(FON, 1, "Qaysi so'zda tutuq belgisi to'g'ri yozilgan?", "ta'til", ["tat'il", "ta'ti'l", "tatil'"],
    "«Ta'til» so'zida tutuq belgisi birinchi bo'g'indagi a unlisidan keyin yoziladi."),
  s(FON, 1, "Qaysi so'z to'g'ri yozilgan?", "yetti", ["yeti", "etti", "yatti"],
    "«Yetti» so'zi ye bilan boshlanadi va qo'sh t bilan yoziladi."),
  s(FON, 1, "Qaysi qatorda faqat jarangli undoshlar berilgan?", "b, d, g, z", ["p, t, k, s", "f, h, x, s", "ch, q, s, t"],
    "Jarangli undoshlar ovoz ishtirokida hosil bo'ladi: b, d, g, z, j, v. P, t, k, s, f, h, x, ch, q — jarangsiz."),
  s(FON, 1, "Qaysi so'z bosh harf bilan yozilishi kerak?", "Amudaryo", ["daryo", "tog'", "shahar"],
    "Geografik nomlar (atoqli otlar) bosh harf bilan yoziladi: Amudaryo. Qolganlari turdosh otlar."),
  s(FON, 1, "Qaysi so'z ikki bo'g'indan iborat?", "maktab", ["kitobxon", "o'quvchi", "non"],
    "mak-tab — 2 bo'g'in. Kitobxon (ki-tob-xon) va o'quvchi (o'-quv-chi) 3 bo'g'inli, non — 1 bo'g'inli."),
  s(FON, 1, "Qaysi so'z bo'g'inlarga to'g'ri ajratilgan?", "ki-tob", ["kit-ob", "k-itob", "kito-b"],
    "Har bir bo'g'inda bitta unli bo'ladi; ikki unli orasidagi bitta undosh keyingi bo'g'inga o'tadi: ki-tob."),
  s(FON, 1, "Qaysi juft so'z to'g'ri yozilgan?", "ota-ona", ["ota ona", "otaona", "ota—ona"],
    "Juft so'zlar chiziqcha bilan yoziladi: ota-ona, aka-uka."),
  s(FON, 1, "Qaysi so'z to'g'ri yozilgan?", "maktabga", ["maktabka", "maktapga", "maktabqa"],
    "b bilan tugagan so'zga jo'nalish kelishigi -ga shaklida qo'shiladi va yozuvda b saqlanadi: maktabga (talaffuzi farq qilsa ham)."),
];

const fon2: SeedQuestion[] = [
  s(FON, 2, "Qaysi so'z to'g'ri yozilgan?", "ekkan", ["ekgan", "ekqan", "ekkgan"],
    "k bilan tugagan fe'lga -gan qo'shimchasi -kan shaklida qo'shiladi: ek + kan = ekkan."),
  s(FON, 2, "-gan qo'shimchasi q bilan tugagan fe'lga qanday qo'shiladi?", "-qan shaklida (yoqqan)", ["-gan shaklida (yoqgan)", "-kan shaklida (yoqkan)", "-g'an shaklida (yoqg'an)"],
    "q bilan tugagan fe'llarga -gan qo'shimchasi -qan shaklida qo'shiladi: yoq + qan = yoqqan."),
  s(FON, 2, "Qaysi juftlikda unli tushishi hodisasi kuzatiladi?", "qorin — qorni", ["kitob — kitobi", "daryo — daryosi", "bola — bolasi"],
    "Egalik qo'shimchasi qo'shilganda ikkinchi bo'g'indagi i unlisi tushib qoladi: qorin — qorni."),
  s(FON, 2, "Qaysi juftlikda tutuq belgisi ma'no farqlash uchun xizmat qiladi?", "she'r — sher", ["ma'no — mano", "san'at — sanat", "jur'at — jurat"],
    "«She'r» (nazm) va «sher» (yirtqich hayvon) faqat tutuq belgisi bilan farqlanadi. Boshqa juftliklarning ikkinchi so'zi tilda yo'q."),
  s(FON, 2, "Qaysi so'z to'g'ri yozilgan?", "g'ijjak", ["g'ijak", "gijjak", "g'ijjaq"],
    "Musiqa asbobi nomi «g'ijjak» g' harfi bilan boshlanadi va qo'sh j bilan yoziladi."),
  s(FON, 2, "Qaysi so'z to'g'ri yozilgan?", "tungi", ["tunki", "tun-gi", "tunqi"],
    "n bilan tugagan so'zga -gi qo'shimchasi o'zgarmasdan qo'shiladi: tungi (tungi navbat)."),
  s(FON, 2, "Qaysi so'z to'g'ri yozilgan?", "muallim", ["mualim", "mu'allim", "muallium"],
    "«Muallim» (o'qituvchi) so'zi qo'sh l bilan, tutuq belgisisiz yoziladi."),
  s(FON, 2, "Qaysi so'z satrdan satrga to'g'ri ko'chirilgan?", "o'quv-chi", ["o'-quvchi", "o'quvc-hi", "o'qu-vchi"],
    "Bitta unlidan iborat bo'g'in satr oxirida qoldirilmaydi va ch harf birikmasi bo'linmaydi; so'z bo'g'in chegarasida ko'chiriladi: o'quv-chi."),
  s(FON, 2, "Qaysi olmosh to'g'ri yozilgan?", "hech kim", ["hechkim", "hech-kim", "xech kim"],
    "«Hech» so'zi bilan kelgan olmoshlar ajratib yoziladi: hech kim, hech narsa. «Hech» h harfi bilan yoziladi."),
  s(FON, 2, "Qaysi birikma to'g'ri yozilgan?", "Samarqand shahri", ["Samarqand shahari", "samarqand shahri", "Samarqand Shahri"],
    "«Shahar» so'ziga egalik qo'shimchasi qo'shilganda a tushib qoladi: shahri. Shahar nomi bosh harf bilan, «shahri» kichik harf bilan yoziladi."),
];

const fon3: SeedQuestion[] = [
  s(FON, 3, "Qaysi qatorda barcha so'zlar to'g'ri yozilgan?", "singlim, ko'ngli, bo'yni", ["singilim, ko'ngli, bo'yni", "singlim, ko'ngili, bo'yni", "singlim, ko'ngli, bo'yini"],
    "Singil, ko'ngil, bo'yin so'zlariga unli bilan boshlangan qo'shimcha qo'shilganda ikkinchi bo'g'indagi unli tushadi: singlim, ko'ngli, bo'yni."),
  s(FON, 3, "Qaysi so'zga egalik qo'shimchasi qo'shilganda oxiridagi q o'zgarmaydi?", "o'q (o'qi)", ["o'rtoq (o'rtog'i)", "tayoq (tayog'i)", "qishloq (qishlog'i)"],
    "Bir bo'g'inli so'zlarda oxirgi q unli bilan boshlangan qo'shimcha oldidan ham o'zgarmaydi: o'q — o'qi. Ko'p bo'g'inli so'zlarda q g' ga aylanadi."),
  s(FON, 3, "Qaysi so'z to'g'ri yozilgan?", "o'quvchi", ["o'qivchi", "o'qiuvchi", "o'qovchi"],
    "«O'qi-» fe'liga -(u)vchi qo'shimchasi qo'shilganda i unlisi u ga aylanadi: o'quvchi."),
  s(FON, 3, "O'simlik nomini bildiruvchi qo'shma so'z qaysi qatorda to'g'ri yozilgan?", "gultojixo'roz", ["gul toji xo'roz", "gultoji xo'roz", "gul-tojixo'roz"],
    "O'simlik nomlarini bildiruvchi qo'shma so'zlar qo'shib yoziladi: gultojixo'roz, itburun, qo'ziquloq."),
  s(FON, 3, "Qaysi bayram nomi to'g'ri yozilgan?", "Mustaqillik kuni", ["mustaqillik kuni", "Mustaqillik Kuni", "mustaqillik Kuni"],
    "Bayram nomlarida birinchi so'z bosh harf bilan, keyingi turdosh so'z kichik harf bilan yoziladi: Mustaqillik kuni, Navro'z bayrami."),
  s(FON, 3, "**Tong** so'zidagi ng harf birikmasi nechta tovushni ifodalaydi?", "bitta", ["ikkita", "uchta", "hech qanday"],
    "«Tong» so'zida ng bitta burun undoshini ifodalaydi. Lekin «singil» kabi so'zlarda n va g alohida tovushlardir (sin-gil)."),
  s(FON, 3, "Qaysi so'zda oxirgi jarangli undosh talaffuzda jarangsizlashsa ham, yozuvda o'zgarmaydi?", "kitob", ["non", "olma", "daryo"],
    "«Kitob» so'zi oxiridagi b talaffuzda p ga yaqin eshitiladi, ammo yozuvda b saqlanadi."),
  s(FON, 3, "Qaysi so'zning talaffuzi yozilishidan farq qiladi?", "ketdi (talaffuzda «ketti»)", ["bordi", "keldi", "oldi"],
    "«Ketdi» so'zida d jarangsiz t ta'sirida jarangsizlashib «ketti» deb talaffuz qilinadi, ammo yozuvda o'zak va qo'shimcha shakli saqlanadi."),
  sh(FON, 3, "**O'rtoq** so'ziga jo'nalish kelishigi qo'shimchasini qo'shib yozing.", "o'rtoqqa",
    "q bilan tugagan so'zlarga jo'nalish kelishigi -qa shaklida qo'shiladi: o'rtoqqa."),
  sh(FON, 3, "**Ko'ngil** so'ziga I shaxs birlik egalik qo'shimchasini (-im) qo'shib yozing.", "ko'nglim",
    "Egalik qo'shimchasi qo'shilganda ikkinchi bo'g'indagi i tushib qoladi: ko'ngil — ko'nglim."),
];

/* ───────────────────────── Leksikologiya ───────────────────────── */

const lek1: SeedQuestion[] = [
  s(LEK, 1, "**Aqlli** so'zining sinonimini toping.", "dono", ["ahmoq", "dangasa", "baland"],
    "Dono — aqlli, bilimli. «Ahmoq» — antonim, qolgan so'zlar ma'noga aloqasiz."),
  s(LEK, 1, "**Keng** so'zining antonimini toping.", "tor", ["uzun", "baland", "katta"],
    "Keng — tor: qarama-qarshi ma'noli so'zlar (antonimlar)."),
  s(LEK, 1, "Qaysi gapda **o't** so'zi «olov» ma'nosida qo'llangan?", "Gulxanda o't lovullab yonardi.", ["Qo'ylar o't yeyapti.", "Ariq bo'yida yashil o'tlar o'sibdi.", "Bu o't dorivor o'simlik hisoblanadi."],
    "«O't» so'zi omonim: olov va ko'kat. Faqat birinchi gapda «olov» ma'nosida kelgan."),
  s(LEK, 1, "Qaysi ibora «qattiq qo'rqmoq» ma'nosini bildiradi?", "yuragi orqasiga tortib ketmoq", ["boshi osmonga yetmoq", "ko'zi to'rt bo'lmoq", "burnini osmonga ko'tarmoq"],
    "«Yuragi orqasiga tortib ketmoq» — qattiq cho'chimoq. «Boshi osmonga yetmoq» — juda xursand bo'lmoq, «ko'zi to'rt bo'lmoq» — intiq kutmoq, «burnini osmonga ko'tarmoq» — kibrlanmoq."),
  s(LEK, 1, "Qaysi so'z rus tili orqali kirgan o'zlashma?", "avtobus", ["non", "suv", "tosh"],
    "«Avtobus» — rus tili orqali kirgan baynalmilal so'z. Non, suv, tosh — o'z qatlam so'zlari."),
  s(LEK, 1, "Qaysi so'z arab tilidan o'zlashgan?", "kitob", ["tosh", "qo'l", "ko'z"],
    "«Kitob» arab tilidan o'zlashgan. Tosh, qo'l, ko'z — turkiy so'zlar."),
  s(LEK, 1, "Qaysi so'z ilmiy atama (termin)?", "fotosintez", ["daraxt", "bahor", "quyosh"],
    "Fotosintez — biologiya fanining atamasi; u bir ma'noli va aniq ilmiy tushunchani bildiradi."),
  s(LEK, 1, "Qaysi juftlik antonimlardan iborat?", "kecha — kunduz", ["kecha — tun", "kunduz — kun", "tong — sahar"],
    "Kecha va kunduz — qarama-qarshi tushunchalar. «Kecha — tun», «tong — sahar» ma'nodosh so'zlar."),
  s(LEK, 1, "**Tili shirin** iborasi kimga nisbatan aytiladi?", "muloyim, yoqimli gapiradigan odamga", ["ko'p shirinlik yeydigan odamga", "tez gapiradigan odamga", "yolg'on gapiradigan odamga"],
    "«Tili shirin» — so'zi yoqimli, xushmuomala odam haqida aytiladi."),
  s(LEK, 1, "Leksikologiya nimani o'rganadi?", "so'zlarni, ularning ma'nolari va lug'at tarkibini", ["nutq tovushlarini", "gap qurilishini", "tinish belgilarini"],
    "Leksikologiya tilning lug'at tarkibini, so'z ma'nolarini va so'zlarning kelib chiqishini o'rganadi."),
];

const lek2: SeedQuestion[] = [
  s(LEK, 2, "Qaysi so'z istorizm (tarixiy so'z)?", "ellikboshi", ["o'qituvchi", "shifokor", "muhandis"],
    "Ellikboshi — o'tmishdagi mahalliy amaldor lavozimi; bu tushuncha hozir yo'q, shuning uchun so'z istorizm hisoblanadi."),
  s(LEK, 2, "Qaysi so'z tilda nisbatan yaqinda paydo bo'lgan yangi so'z (neologizm)?", "smartfon", ["non", "tog'", "ota"],
    "Smartfon — yangi texnologiya bilan birga tilga kirgan so'z. Qolgan so'zlar qadimdan qo'llanadi."),
  s(LEK, 2, "Qaysi juftlik paronimlardan iborat?", "taqdir — taqdim", ["yurak — qalb", "issiq — sovuq", "ot (hayvon) — ot (ism)"],
    "Taqdir (qismat) va taqdim (topshirish) — talaffuzi o'xshash, ma'nosi farqli paronimlar. Qolganlari sinonim, antonim va omonim."),
  s(LEK, 2, "Qaysi gapda **bosh** so'zi «biror narsaning boshlang'ich qismi» ma'nosida?", "Yo'lning boshida bir chinor turardi.", ["Boshim og'riyapti.", "Bosh kiyimingizni yechib qo'ying.", "U boshini egib salom berdi."],
    "«Yo'lning boshi» — yo'lning boshlanish joyi; bu so'zning ko'chma ma'nosi. Qolgan gaplarda tana a'zosi ma'nosida."),
  s(LEK, 2, "Qaysi ifoda dag'al so'zning yumshoq ifodasi (evfemizm)?", "qulog'i og'ir (kar o'rniga)", ["kar", "ahmoq", "semiz"],
    "Evfemizm — qo'pol yoki noxush so'z o'rnida ishlatiladigan yumshoq ifoda: «kar» o'rniga «qulog'i og'ir»."),
  s(LEK, 2, "Qaysi qator sinonimik qatorni hosil qiladi?", "yuz, bet, chehra, aft", ["yuz, yuzta, yuzlab, yuzinchi", "ko'z, qosh, kiprik, qovoq", "baland, past, uzun, qisqa"],
    "Yuz, bet, chehra, aft — bir tushunchani turli uslubiy bo'yoq bilan ifodalovchi sinonimlar."),
  s(LEK, 2, "**Ko'zi to'rt bo'ldi** iborasining ma'nosini toping.", "intiqlik bilan kutdi", ["ko'zoynak taqdi", "hamma narsani ko'rdi", "juda charchadi"],
    "«Ko'zi to'rt bo'lmoq» — kimnidir yoki nimanidir sabrsizlik bilan kutmoq."),
  s(LEK, 2, "**Oydin** so'zining ma'nosini toping.", "oy nuri bilan yoritilgan", ["quyoshli", "qorong'i", "bulutli"],
    "Oydin — oy yorug'ida yorishgan: oydin kecha. Uning antonimi — qorong'i."),
  s(LEK, 2, "Qaysi so'z fors tilidan o'zlashgan?", "do'st", ["kitob", "avtobus", "suv"],
    "«Do'st» fors tilidan o'zlashgan. «Kitob» — arabcha, «avtobus» — rus tili orqali kirgan, «suv» — turkiy so'z."),
  s(LEK, 2, "Qaysi gapda **temir** so'zi ko'chma ma'noda qo'llangan?", "Sportchilar orasida temir intizom o'rnatildi.", ["Temir zanglab qoldi.", "Temirchi temirni qizdirdi.", "Hovliga temir darvoza o'rnatildi."],
    "«Temir intizom» — qat'iy, buzilmas intizom; bu belgi asosida ko'chgan ma'no. Qolgan gaplarda metall nomi."),
];

const lek3: SeedQuestion[] = [
  s(LEK, 3, "Qaysi juftlik omonim emas, balki bitta ko'p ma'noli so'zning ma'nolari?", "qanot (qushning) — qanot (samolyotning)", ["o't (olov) — o't (ko'kat)", "tush (kun yarmi) — tush (uyqudagi ko'rinish)", "yoq (yoqmoq) — yoq (tomon)"],
    "Samolyot qanoti qush qanotiga o'xshashlik asosida nomlangan — ma'nolar o'zaro bog'liq, bu ko'p ma'nolilik. Omonimlarning ma'nolari o'zaro bog'lanmagan."),
  s(LEK, 3, "Qaysi so'z arxaizm (tushuncha saqlanib, o'zi eskirgan so'z)?", "bitik (xat, yozuv)", ["ellikboshi", "daftar", "telefon"],
    "Bitik — hozir «xat, yozuv» so'zlari bilan almashgan arxaizm. «Ellikboshi» esa tushunchaning o'zi yo'qolgan istorizm."),
  s(LEK, 3, "**Yer bilan yakson qilmoq** iborasining ma'nosini toping.", "butunlay vayron qilmoq", ["yerni haydamoq", "tekislab ekin ekmoq", "yerga o'tqazmoq"],
    "«Yer bilan yakson qilmoq» — biror narsani butunlay buzib, yo'q qilib tashlamoq."),
  s(LEK, 3, "Qaysi gapda paronimlar aralashtirilib, so'z noto'g'ri qo'llangan?", "Tadbirda yozuvchining yangi kitobi taqdir etildi.", ["Tadbirda yozuvchining yangi kitobi taqdim etildi.", "Uning taqdiri og'ir kechdi.", "Mehmonlar tadbirga taklif etildi."],
    "Kitob «taqdim etiladi» (ko'rsatiladi, topshiriladi). «Taqdir» — qismat ma'nosidagi boshqa so'z."),
  s(LEK, 3, "Qaysi qatorda faqat o'z qatlamga (turkiy) mansub so'zlar berilgan?", "tosh, suv, ot, qo'l", ["kitob, maktab, ilm, qalam", "do'st, bog', shahar, gul", "avtobus, poyezd, gazeta, radio"],
    "Tosh, suv, ot, qo'l — turkiy so'zlar. Ikkinchi qator arabcha, uchinchisi forscha, to'rtinchisi rus tili orqali kirgan so'zlar."),
  s(LEK, 3, "So'zlarning ma'nolarini izohlab beradigan lug'at qanday ataladi?", "izohli lug'at", ["imlo lug'ati", "orfoepik lug'at", "tarjima lug'ati"],
    "Izohli lug'atda so'zlarning ma'nolari izohlanadi. Imlo lug'ati yozilishni, orfoepik lug'at talaffuzni ko'rsatadi."),
  s(LEK, 3, "Qaysi gapda **bosh** so'zi «rahbar, asosiy» ma'nosida qo'llangan?", "U loyihaning bosh muhandisi etib tayinlandi.", ["Bosh og'rig'i tez o'tdi.", "Yo'l boshida to'xtadik.", "Bosh kiyimingizni oling."],
    "«Bosh muhandis» — asosiy, rahbar muhandis. Bu «bosh» so'zining ko'chma ma'nosi."),
  s(LEK, 3, "Qaysi qatorda faqat antonim juftliklar berilgan?", "do'st — dushman, kirish — chiqish, arzon — qimmat", ["do'st — o'rtoq, kirish — chiqish, arzon — qimmat", "do'st — dushman, kirish — kirmoq, arzon — qimmat", "do'st — dushman, kirish — chiqish, arzon — narx"],
    "Har bir juftlikni tekshirish kerak: «do'st — o'rtoq» sinonim, «kirish — kirmoq» bir so'zning shakllari, «arzon — narx» antonim emas."),
  sh(LEK, 3, "**Yorug'** so'zining antonimini yozing.", ["qorong'i", "qorong'u"],
    "Yorug' — qorong'i: qarama-qarshi ma'noli so'zlar."),
  sh(LEK, 3, "Shakli har xil, ma'nosi qarama-qarshi bo'lgan so'zlar qanday ataladi? (bir so'z bilan yozing)", ['antonim', 'antonimlar'],
    "Qarama-qarshi ma'noli so'zlar antonimlar deyiladi: issiq — sovuq, keng — tor."),
];

/* ───────────────────────── So'z yasalishi ───────────────────────── */

const soz1: SeedQuestion[] = [
  s(SOZ, 1, "Qaysi so'z yasama so'z?", "gulzor", ["gul", "non", "suv"],
    "Gulzor — gul + -zor qo'shimchasidan yasalgan. Qolgan so'zlar tub so'zlar."),
  s(SOZ, 1, "Qaysi qo'shimcha joy ma'nosini bildiruvchi ot yasaydi?", "-xona (oshxona)", ["-chi (oshchi)", "-li (tuzli)", "-siz (tuzsiz)"],
    "-xona qo'shimchasi joy nomini yasaydi: oshxona, kutubxona, ustaxona."),
  s(SOZ, 1, "Qaysi so'z qo'shma so'z?", "oqsoqol", ["oqlik", "oqish", "oqargan"],
    "Oqsoqol — oq + soqol asoslaridan tuzilgan qo'shma so'z. Qolganlari oq so'ziga qo'shimcha qo'shib hosil qilingan."),
  s(SOZ, 1, "-siz qo'shimchasi qaysi so'z turkumini yasaydi?", "sifat (aqlsiz)", ["ot", "fe'l", "son"],
    "-siz qo'shimchasi belgining yo'qligini bildiruvchi sifat yasaydi: aqlsiz, tuzsiz, uysiz."),
  s(SOZ, 1, "Qaysi so'z -chi qo'shimchasi bilan yasalgan?", "baliqchi", ["baliqli", "baliqsiz", "baliqcha"],
    "Baliqchi — baliq + -chi: kasb egasini bildiruvchi ot. Boshqa so'zlar -li, -siz, -cha qo'shimchalari bilan hosil bo'lgan."),
  s(SOZ, 1, "Qaysi so'z fe'l yasovchi qo'shimcha bilan yasalgan?", "ishla", ["ishchi", "ishli", "ishsiz"],
    "-la qo'shimchasi otdan fe'l yasaydi: ish + la = ishla. Qolganlari ot va sifatlar."),
  s(SOZ, 1, "Qaysi so'z juft so'z?", "uy-joy", ["uycha", "uyli", "uyalmoq"],
    "Uy-joy — ikki so'zning juftlashuvidan hosil bo'lgan juft so'z, u chiziqcha bilan yoziladi."),
  s(SOZ, 1, "Qaysi so'z tub so'z?", "daraxt", ["daraxtzor", "bog'bon", "ishchi"],
    "Tub so'z hech qanday yasovchi qo'shimchasiz, faqat o'zakdan iborat bo'ladi: daraxt."),
  s(SOZ, 1, "Qaysi so'z -dor qo'shimchasi bilan yasalgan?", "qarzdor", ["bilimdon", "ishchan", "aqlli"],
    "-dor qo'shimchasi egalik, biror narsaga ega bo'lish ma'nosini beradi: qarzdor, bayroqdor."),
  s(SOZ, 1, "Qaysi so'z qisqartma so'z?", "BMT", ["maktab", "talaba", "dars"],
    "BMT — «Birlashgan Millatlar Tashkiloti» birikmasidagi so'zlarning bosh harflaridan tuzilgan qisqartma."),
];

const soz2: SeedQuestion[] = [
  s(SOZ, 2, "Qaysi so'z -kor qo'shimchasi bilan yasalgan?", "ijodkor", ["ijodiy", "ijodga", "ijodning"],
    "Ijodkor — ijod + -kor: ijod bilan shug'ullanuvchi shaxs. «Ijodiy» -iy bilan yasalgan sifat, qolganlarida kelishik qo'shimchalari bor."),
  s(SOZ, 2, "Qaysi qo'shma so'z ot va fe'l shakli asoslaridan tuzilgan?", "o'rinbosar", ["oqqush", "belbog'", "ko'zoynak"],
    "O'rinbosar — o'rin (ot) + bosar (fe'l shakli). Oqqush — sifat + ot, belbog' va ko'zoynak — ot + ot."),
  s(SOZ, 2, "Qaysi qo'shimcha yangi so'z hosil qiladi?", "-chilik (paxtachilik)", ["-lar (paxtalar)", "-ning (paxtaning)", "-imiz (paxtamiz)"],
    "-chilik — so'z yasovchi qo'shimcha, u yangi ma'noli so'z (soha nomi) hosil qiladi. -lar, -ning, -imiz — shakl yasovchi va so'z o'zgartuvchi qo'shimchalar."),
  s(SOZ, 2, "Qaysi so'zda kichraytirish-erkalash qo'shimchasi bor?", "qo'zichoq", ["qo'zili", "qo'zilar", "qo'zini"],
    "-choq qo'shimchasi kichraytirish-erkalash ma'nosini beradi: qo'zichoq."),
  s(SOZ, 2, "Qaysi so'z sifatdan yasalgan fe'l?", "oqarmoq", ["oqlik", "oqish", "oqsoqol"],
    "Oqarmoq — oq (sifat) + -ar (fe'l yasovchi). Oqlik — ot, oqish — sifatning ozaytirma darajasi, oqsoqol — qo'shma ot."),
  s(SOZ, 2, "Qaysi so'z -li qo'shimchasi bilan yasalgan sifat?", "kuchli", ["kuchsiz", "kuchaydi", "kuchanish"],
    "Kuchli — kuch + -li: belgiga ega bo'lishni bildiruvchi sifat."),
  s(SOZ, 2, "Qaysi so'z -cha qo'shimchasi bilan yasalgan ravish?", "o'zbekcha (o'zbekcha gapirdi)", ["kitobcha", "qizcha", "daftarcha"],
    "«O'zbekcha gapirdi» birikmasida -cha harakatning qanday bajarilishini bildiruvchi ravish yasagan. Kitobcha, qizcha, daftarcha so'zlarida -cha kichraytirish ma'nosida."),
  s(SOZ, 2, "Qaysi so'z old qo'shimcha bilan yasalgan?", "noqulay", ["qulaylik", "qulayroq", "qulaylashmoq"],
    "No- old qo'shimchasi inkor ma'nosidagi sifat yasaydi: noqulay, notinch, noto'g'ri."),
  s(SOZ, 2, "Qaysi so'z be- old qo'shimchasi bilan yasalgan?", "beg'araz", ["g'arazli", "g'arazgo'y", "g'arazsiz"],
    "Be- old qo'shimchasi biror belgining yo'qligini bildiradi: beg'araz, bebaho, beayb."),
  s(SOZ, 2, "Qaysi qatordagi so'zlar bir xil qo'shimcha bilan yasalgan?", "o'qituvchi, yozuvchi, sotuvchi", ["ishchi, ishla, ishsiz", "gulzor, gulli, guldon", "toshloq, toshli, toshqin"],
    "O'qituvchi, yozuvchi, sotuvchi — fe'lga -(u)vchi qo'shimchasi qo'shilib yasalgan shaxs otlari."),
];

const soz3: SeedQuestion[] = [
  sh(SOZ, 3, "**Bilimdonlik** so'zida nechta so'z yasovchi qo'shimcha bor? (raqam bilan yozing)", '2',
    "bilim + -don (sifat yasovchi) + -lik (ot yasovchi) — 2 ta so'z yasovchi qo'shimcha."),
  sh(SOZ, 3, "**Ishchilarimizning** so'zida nechta morfema bor? (raqam bilan yozing)", '5',
    "ish (o'zak) + -chi (so'z yasovchi) + -lar (ko'plik) + -imiz (egalik) + -ning (kelishik) — 5 ta morfema."),
  s(SOZ, 3, "Qaysi so'zda so'z yasovchi qo'shimcha yo'q?", "kitoblarimiz", ["kitobxon", "kitobfurush", "kitobiy"],
    "Kitoblarimiz: -lar (ko'plik) va -imiz (egalik) — shakl yasovchi qo'shimchalar. Qolgan so'zlar -xon, -furush, -iy yasovchilari bilan hosil bo'lgan."),
  s(SOZ, 3, "Qaysi so'z qo'shma fe'l?", "rioya qilmoq", ["qilinmoq", "qildirmoq", "qilmoq"],
    "Rioya qilmoq — ot va fe'lning birikuvidan tuzilgan qo'shma fe'l. Qilinmoq va qildirmoq — «qilmoq» fe'lining nisbat shakllari."),
  s(SOZ, 3, "Qaysi so'z avval qo'shma so'z hosil qilinib, keyin unga yasovchi qo'shimcha qo'shilishidan yasalgan?", "oqsoqollik", ["oqsoqol", "soqolli", "oqlik"],
    "oq + soqol = oqsoqol (qo'shma so'z), keyin oqsoqol + -lik = oqsoqollik."),
  s(SOZ, 3, "Qaysi qatorda barcha so'zlar to'g'ri yozilgan?", "yozgi, ichki, tungi", ["yozki, ichki, tungi", "yozgi, ichgi, tungi", "yozgi, ichki, tunki"],
    "-gi qo'shimchasi jarangsiz k bilan tugagan o'zaklarda -ki ga aylanadi (ichki), boshqa holatlarda -gi saqlanadi: yozgi, tungi."),
  s(SOZ, 3, "Qaysi so'z fe'lga -ma qo'shimchasi qo'shilib yasalgan ot (taom nomi)?", "qovurma", ["qovurdi", "qovurmoq", "qovurgan"],
    "Qovurma — qovur + -ma: fe'ldan yasalgan ot. «Qovurgan» sifatdosh, «qovurdi» o'tgan zamon fe'li."),
  s(SOZ, 3, "Qaysi qo'shimcha sifatdan ot yasaydi?", "-lik (yaxshilik)", ["-roq (yaxshiroq)", "-ish (oqish)", "-imtir (ko'kimtir)"],
    "-lik — so'z yasovchi: sifatdan mavhum ot hosil qiladi. -roq, -ish, -imtir — sifat darajalarini hosil qiluvchi shakl yasovchilar."),
  s(SOZ, 3, "**Ishyoqmas** so'zi qanday usulda yasalgan?", "ot va fe'l shaklining qo'shilishidan (qo'shma so'z)", ["otga qo'shimcha qo'shish orqali", "sifat va otning qo'shilishidan", "ikki so'zning juftlashuvidan (juft so'z)"],
    "Ishyoqmas = ish (ot) + yoqmas (fe'lning bo'lishsiz shakli). Ikki asosdan tuzilgan qo'shma sifat, qo'shib yoziladi."),
  sh(SOZ, 3, "**Bog'bon** so'zidagi so'z yasovchi qo'shimchani yozing (chiziqchasiz).", 'bon',
    "bog' + -bon: biror narsani parvarish qiluvchi shaxsni bildiradi (bog'bon, darvozabon)."),
];

/* ───────────────────────── Morfologiya ───────────────────────── */

const mor1: SeedQuestion[] = [
  s(MOR, 1, "Qaysi so'z ot?", "daraxt", ["yashil", "yugurdi", "tez"],
    "Ot narsa va shaxsni bildiradi, «kim? nima?» so'rog'iga javob beradi: daraxt."),
  s(MOR, 1, "Qaysi so'z fe'l?", "o'qimoq", ["o'quvchi", "kitob", "chiroyli"],
    "Fe'l harakat yoki holatni bildiradi: o'qimoq. «O'quvchi» — fe'ldan yasalgan ot."),
  s(MOR, 1, "Qaysi so'z son?", "o'nta", ["ko'p", "oz", "hamma"],
    "O'nta — dona son, narsaning aniq miqdorini bildiradi."),
  s(MOR, 1, "O'zbek tilida nechta kelishik bor?", "6", ["4", "5", "7"],
    "Kelishiklar: bosh, qaratqich, tushum, jo'nalish, o'rin-payt, chiqish — jami 6 ta."),
  s(MOR, 1, "**Bog'da** so'zi qaysi kelishikda?", "o'rin-payt kelishigi", ["jo'nalish kelishigi", "chiqish kelishigi", "tushum kelishigi"],
    "-da qo'shimchasi o'rin-payt kelishigini hosil qiladi va «qayerda? qachon?» so'rog'iga javob beradi."),
  s(MOR, 1, "Qaysi so'z kishilik olmoshi?", "biz", ["bu", "kim", "hamma"],
    "Kishilik olmoshlari: men, sen, u, biz, siz, ular. «Bu» — ko'rsatish, «kim» — so'roq, «hamma» — belgilash olmoshi."),
  s(MOR, 1, "Qaysi so'z ko'makchi?", "kabi", ["va", "lekin", "ham"],
    "«Kabi» — o'xshatish ma'nosidagi ko'makchi. «Va», «lekin» — bog'lovchi, «ham» — yuklama yoki bog'lovchi."),
  s(MOR, 1, "Qaysi so'z undov so'z?", "voy", ["bor", "kel", "tog'"],
    "Undov so'zlar his-hayajonni bildiradi: voy, oh, ura, e."),
  s(MOR, 1, "Qaysi so'z sifatning qiyosiy darajasida?", "balandroq", ["baland", "eng baland", "juda baland"],
    "-roq qo'shimchasi qiyosiy daraja hosil qiladi: balandroq. «Eng», «juda» so'zlari orttirma darajani bildiradi."),
  s(MOR, 1, "Qaysi so'z taqlid so'z?", "taq-tuq", ["tez-tez", "ota-ona", "katta-kichik"],
    "Taqlid so'zlar tovush yoki harakatga taqlidni bildiradi: taq-tuq, shiq-shiq, yalt-yult."),
];

const mor2: SeedQuestion[] = [
  s(MOR, 2, "Qaysi so'z ravishdosh?", "kelib", ["kelgan", "kelish", "kelsa"],
    "-ib qo'shimchasi ravishdosh hosil qiladi: kelib. «Kelgan» — sifatdosh, «kelish» — harakat nomi, «kelsa» — shart mayli."),
  s(MOR, 2, "Fe'lning orttirma nisbatidagi shaklini toping.", "yozdirdi", ["yozildi", "yozishdi", "yozdi"],
    "Orttirma nisbat harakat boshqa shaxs orqali bajarilishini bildiradi: -dir, -tir, -t, -giz qo'shimchalari bilan yasaladi: yozdirdi."),
  s(MOR, 2, "**Allakim** olmoshi olmoshning qaysi turiga kiradi?", "gumon olmoshi", ["bo'lishsizlik olmoshi", "belgilash olmoshi", "so'roq olmoshi"],
    "Alla- va -dir qismlari bilan kelgan olmoshlar gumon olmoshlari: allakim, allanima, kimdir."),
  s(MOR, 2, "Qaysi so'z modal so'z?", "albatta", ["va", "uchun", "voy"],
    "Modal so'zlar so'zlovchining fikrga munosabatini bildiradi: albatta, ehtimol, shubhasiz."),
  s(MOR, 2, "**O'qisang** fe'li qaysi maylda?", "shart mayli", ["buyruq-istak mayli", "xabar mayli", "maqsad mayli"],
    "-sa qo'shimchasi shart maylini hosil qiladi: o'qi + sa + ng."),
  s(MOR, 2, "Qaysi so'z tartib son?", "beshinchi", ["beshta", "beshala", "beshtadan"],
    "-(i)nchi qo'shimchasi tartib son hosil qiladi: beshinchi. Qolganlari miqdor sonning turlari."),
  s(MOR, 2, "**Ko'kimtir** sifati qaysi darajada?", "ozaytirma daraja", ["oddiy daraja", "qiyosiy daraja", "orttirma daraja"],
    "-imtir, -ish qo'shimchalari belgining kuchsizroq ekanini bildiradi — ozaytirma daraja."),
  s(MOR, 2, "Qaysi so'zda egalik qo'shimchasi bor?", "kitobim", ["kitobni", "kitobga", "kitoblar"],
    "-im — I shaxs birlik egalik qo'shimchasi. -ni, -ga — kelishik, -lar — ko'plik qo'shimchasi."),
  s(MOR, 2, "Fe'lning bo'lishsiz shakli qaysi qo'shimcha bilan hosil qilinadi?", "-ma", ["-mi", "-ki", "-gin"],
    "-ma qo'shimchasi fe'lning bo'lishsiz shaklini hosil qiladi: bor — borma, yoz — yozma."),
  s(MOR, 2, "Qaysi qo'shimcha so'roq yuklamasi?", "-mi (kelasanmi)", ["-ning (kitobning)", "-dan (uydan)", "-lar (bolalar)"],
    "-mi yuklamasi gapga so'roq ma'nosini beradi: kelasanmi? -ning, -dan — kelishik, -lar — ko'plik qo'shimchasi."),
];

const mor3: SeedQuestion[] = [
  s(MOR, 3, "Qaysi qatorda faqat harakat nomlari berilgan?", "o'qish, yozmoq, kelish", ["o'qigan, yozgan, kelgan", "o'qib, yozib, kelib", "o'qisa, yozsa, kelsa"],
    "Harakat nomi -sh/-ish, -moq, -(u)v qo'shimchalari bilan hosil bo'ladi. Boshqa qatorlarda sifatdosh, ravishdosh va shart mayli shakllari."),
  s(MOR, 3, "Qaysi gapda sifatdosh otlashgan (ot o'rnida kelgan)?", "Yaxshi o'qiganlar mukofotlandi.", ["O'qigan kitobimni qaytardim.", "U kitobni o'qib chiqdi.", "O'qish zalida jimjitlik hukm surardi."],
    "«O'qiganlar» — sifatdosh ko'plik qo'shimchasini olib, shaxsni bildirmoqda va ega vazifasida kelgan, ya'ni otlashgan."),
  s(MOR, 3, "Qaysi so'z turkumi gap bo'lagi bo'lib kelmaydi va gap qismlarini bog'lashga xizmat qiladi?", "bog'lovchi", ["ravish", "olmosh", "son"],
    "Bog'lovchilar yordamchi so'zlar: ular gap bo'lagi bo'la olmaydi, uyushiq bo'laklarni va qo'shma gap qismlarini bog'laydi."),
  s(MOR, 3, "«Maktab hovlisi» birikmasida **maktab** so'zi qaysi kelishikda?", "belgisiz qaratqich kelishigida", ["bosh kelishikda", "belgisiz tushum kelishigida", "o'rin-payt kelishigida"],
    "«Maktab hovlisi» — «maktabning hovlisi» birikmasining qisqa shakli: qaratqich kelishigi qo'shimchasi yozilmagan, ammo tobe so'zda egalik qo'shimchasi bor."),
  s(MOR, 3, "«U xatni yozib qo'ydi.» gapida qaysi so'z ko'makchi fe'l vazifasida kelgan?", "qo'ydi", ["yozib", "xatni", "u"],
    "«Yozib qo'ydi» birikmasida «qo'ydi» mustaqil ma'nosini yo'qotib, harakatning tugallanganini bildirmoqda — ko'makchi fe'l."),
  s(MOR, 3, "Qaysi gapda **bilan** so'zi bog'lovchi vazifasida kelgan?", "Anvar bilan Karim maktabga ketishdi.", ["U qalam bilan yozdi.", "Mehr bilan ishladi.", "Poyezd bilan keldi."],
    "«Anvar bilan Karim» — teng huquqli ikki egani bog'lab, «va» ma'nosida kelgan (bog'lovchi). Boshqa gaplarda «bilan» vosita yoki holatni bildiruvchi ko'makchi."),
  s(MOR, 3, "Qaysi so'z jamlovchi son?", "beshovlon", ["beshinchi", "beshtadan", "beshta"],
    "-ov, -ovlon, -ala qo'shimchalari jamlovchi son hosil qiladi: beshovlon, beshala."),
  s(MOR, 3, "Qaysi so'z chama son?", "o'ntacha", ["o'ninchi", "o'ntadan", "o'novlon"],
    "-tacha, -lab, -larcha qo'shimchalari taxminiy miqdorni bildiruvchi chama son hosil qiladi: o'ntacha."),
  sh(MOR, 3, "**Kitoblarimizdan** so'zidagi kelishik qo'shimchasini yozing (chiziqchasiz).", 'dan',
    "kitob + -lar (ko'plik) + -imiz (egalik) + -dan (chiqish kelishigi)."),
  sh(MOR, 3, "Fe'lning nechta nisbati bor? (raqam bilan yozing)", '5',
    "Fe'l nisbatlari: aniq, o'zlik, majhul, birgalik va orttirma — jami 5 ta."),
];

/* ───────────────────────── Sintaksis ───────────────────────── */

const sin1: SeedQuestion[] = [
  s(SIN, 1, "Gapning ikkinchi darajali bo'laklarini ko'rsating.", "to'ldiruvchi, aniqlovchi, hol", ["ega, kesim, hol", "ega, kesim, aniqlovchi", "kesim, to'ldiruvchi, hol"],
    "Ega va kesim — bosh bo'laklar; to'ldiruvchi, aniqlovchi va hol — ikkinchi darajali bo'laklar."),
  s(SIN, 1, "«Qushlar sayraydi.» gapining kesimini toping.", "sayraydi", ["qushlar", "qushlar sayraydi", "gapda kesim yo'q"],
    "Kesim egaga nisbatan aytilgan fikrni bildiradi va «nima qiladi?» so'rog'iga javob beradi: sayraydi."),
  s(SIN, 1, "Aniqlovchi qaysi so'roqlarga javob beradi?", "qanday? qaysi? kimning?", ["kim? nima?", "qayerda? qachon?", "nima qildi?"],
    "Aniqlovchi otning belgisini bildiradi va «qanday? qaysi? kimning? nimaning?» so'roqlariga javob beradi."),
  s(SIN, 1, "Qaysi gap so'roq gap?", "Ertaga kelasanmi?", ["Ertaga kelaman.", "Ertaga albatta kel!", "Qanday yaxshi, ertaga kelasan!"],
    "So'roq gap biror narsani so'rash maqsadida aytiladi va oxiriga so'roq belgisi qo'yiladi."),
  s(SIN, 1, "Qaysi gap his-hayajonli (undov) gap?", "Qanday go'zal manzara!", ["Manzara go'zal.", "Manzara go'zalmi?", "Manzarani tomosha qiling."],
    "Undov gap kuchli his-hayajon bilan aytiladi va oxiriga undov belgisi qo'yiladi."),
  s(SIN, 1, "«Men maktabga boraman.» gapining egasini toping.", "men", ["maktabga", "boraman", "maktab"],
    "«Kim boraman?» — men. Ega kishilik olmoshi bilan ifodalangan."),
  s(SIN, 1, "Qo'shma gap kamida nechta sodda gapdan tuziladi?", "ikkita", ["bitta", "uchta", "to'rtta"],
    "Qo'shma gap kamida ikki sodda gapdan, ya'ni ikki grammatik asosdan tuziladi."),
  s(SIN, 1, "«Opam chiroyli ko'ylak tikdi.» gapidagi aniqlovchini toping.", "chiroyli", ["opam", "ko'ylak", "tikdi"],
    "«Qanday ko'ylak?» — chiroyli. Sifat bilan ifodalangan aniqlovchi."),
  s(SIN, 1, "Hol gapda nimani bildiradi?", "harakatning o'rni, payti, sababi, maqsadi yoki qanday bajarilishini", ["narsaning belgisini", "harakat bajaruvchisini", "harakat yo'nalgan narsani"],
    "Hol kesimga bog'lanib, harakatning bajarilish sharoitini bildiradi: o'rin, payt, sabab, maqsad, holat."),
  s(SIN, 1, "«Bolalar maydonda futbol o'ynashdi.» gapidagi o'rin holini toping.", "maydonda", ["bolalar", "futbol", "o'ynashdi"],
    "«Qayerda o'ynashdi?» — maydonda. O'rin holi o'rin-payt kelishigidagi ot bilan ifodalangan."),
];

const sin2: SeedQuestion[] = [
  s(SIN, 2, "Qaysi gapda uyushiq bo'laklar bor?", "Bog'da olma, o'rik va gilos pishdi.", ["Bog'da olma pishdi.", "Bog'dagi olma juda shirin.", "Bog'da olma pishib yetildi."],
    "Olma, o'rik, gilos — bir xil so'roqqa javob bo'lib, bitta kesimga bog'langan uyushiq egalar."),
  s(SIN, 2, "Qaysi gapda kirish so'z bor?", "Shubhasiz, u g'olib bo'ladi.", ["U g'olib bo'ladi.", "U, albatta, keladimi?..", "U g'olib bo'lishni xohlaydi."],
    "«Shubhasiz» — so'zlovchining ishonchini bildiruvchi kirish so'z, u gap bo'lagi bo'lmaydi va vergul bilan ajratiladi."),
  s(SIN, 2, "Qaysi gap bog'langan qo'shma gap?", "Quyosh chiqdi va hamma yoq yorishdi.", ["Quyosh chiqqach, hamma yoq yorishdi.", "Quyosh chiqdi, hamma yoq yorishdi.", "Chiqqan quyosh hamma yoqni yoritdi."],
    "Bog'langan qo'shma gap qismlari teng bog'lovchilar (va, lekin, ammo, yoki) yordamida bog'lanadi."),
  s(SIN, 2, "Qaysi gap bog'lovchisiz qo'shma gap?", "Shamol turdi, daraxtlar chayqaldi.", ["Shamol turdi va daraxtlar chayqaldi.", "Shamol turgani uchun daraxtlar chayqaldi.", "Kuchli shamol daraxtlarni chayqatdi."],
    "Bog'lovchisiz qo'shma gap qismlari bog'lovchisiz, faqat ohang yordamida bog'lanadi."),
  s(SIN, 2, "«Ertaga biz muzeyga boramiz.» gapida nechta ikkinchi darajali bo'lak bor?", "2", ["1", "3", "4"],
    "Ertaga — payt holi, muzeyga — o'rin holi. Biz — ega, boramiz — kesim."),
  s(SIN, 2, "Qaysi gap shaxsi noma'lum gap?", "Maktabga yangi kompyuterlar keltirishdi.", ["Biz maktabga bordik.", "O'quvchilar dars qilishdi.", "Kompyuterlar yangi."],
    "Shaxsi noma'lum gapda harakat bajaruvchisi aytilmaydi va aniq emas, kesim III shaxs ko'plikda keladi: keltirishdi."),
  s(SIN, 2, "«Dars tugagach, bolalar uyga ketishdi.» gapidagi ergash gap turini aniqlang.", "payt ergash gap", ["sabab ergash gap", "shart ergash gap", "maqsad ergash gap"],
    "«Dars tugagach» bosh gapdagi harakatning qachon bajarilganini bildiradi — payt ergash gap."),
  s(SIN, 2, "Vositasiz to'ldiruvchi qaysi kelishikda keladi?", "tushum kelishigida", ["jo'nalish kelishigida", "chiqish kelishigida", "o'rin-payt kelishigida"],
    "Vositasiz to'ldiruvchi tushum kelishigida (ochiq yoki belgisiz) keladi: kitobni o'qidi, kitob o'qidi."),
  s(SIN, 2, "Qaysi gapda kesim fe'l bilan ifodalangan?", "Bolalar o'ynashdi.", ["U talaba.", "Havo sovuq.", "Bu kitob meniki."],
    "«O'ynashdi» — fe'l kesim. Qolgan gaplarda kesim ot, sifat va olmosh bilan ifodalangan (ot kesim)."),
  s(SIN, 2, "«Oq, chiroyli, katta uylar qurildi.» gapidagi uyushiq bo'laklar qaysi gap bo'lagi vazifasida?", "aniqlovchi", ["ega", "hol", "kesim"],
    "Oq, chiroyli, katta — «qanday uylar?» so'rog'iga javob beruvchi uyushiq aniqlovchilar."),
];

const sin3: SeedQuestion[] = [
  s(SIN, 3, "«Kim mehnat qilsa, u rohat ko'radi.» gapidagi ergash gap turini aniqlang.", "ega ergash gap", ["shart ergash gap", "payt ergash gap", "sabab ergash gap"],
    "Ergash gap bosh gapdagi «u» olmoshining mazmunini ochib, uning egasini izohlaydi — ega ergash gap. «Kim ... u» juftligi shu turga xos."),
  s(SIN, 3, "Qaysi gapda to'ldiruvchi ergash gap bor?", "Men shuni bilamanki, u bugun keladi.", ["Agar u kelsa, birga boramiz.", "U kelgach, ovqatlandik.", "Kasal bo'lgani uchun u kelmadi."],
    "«U bugun keladi» qismi bosh gapdagi «shuni» olmoshining mazmunini ochadi — to'ldiruvchi ergash gap; -ki bog'lovchisi bilan bog'langan."),
  s(SIN, 3, "«Men ertaga kelaman», — dedi Ali. Ko'chirma gapni to'g'ri o'zlashtirma gapga aylantirilgan variantni toping.", "Ali ertaga kelishini aytdi.", ["Ali men ertaga kelaman dedi.", "Ali «ertaga kelaman» deb aytdi.", "Ertaga Ali keldi."],
    "O'zlashtirma gapda o'zganing nutqi muallif tilidan, shaxsi o'zgartirilib beriladi: «Men kelaman» — «u kelishini aytdi»."),
  s(SIN, 3, "Qaysi gapda aniqlovchi sifatdosh oboroti bilan ifodalangan?", "Kecha kelgan mehmonlar bugun ketishdi.", ["Mehmonlar kecha kelishdi.", "Mehmonlar kelib, dasturxonga o'tirishdi.", "Mehmonlarning kelishi bizni quvontirdi."],
    "«Kecha kelgan» — sifatdosh oboroti, «qanday mehmonlar?» so'rog'iga javob beruvchi aniqlovchi."),
  s(SIN, 3, "Qaysi gapda undalma gap o'rtasida kelgan?", "Sizga, ustoz, katta rahmat.", ["Ustoz, sizga katta rahmat.", "Sizga katta rahmat, ustoz.", "Ustozga katta rahmat."],
    "Undalma gap o'rtasida kelsa, ikki tomondan vergul bilan ajratiladi: «Sizga, ustoz, ...». To'rtinchi gapda undalma yo'q."),
  s(SIN, 3, "Qaysi qo'shma gap qismlari zidlov bog'lovchisi bilan bog'langan?", "Qor yog'di, lekin havo sovuq emas edi.", ["Qor yog'di va havo sovidi.", "Qor yog'di, havo sovidi.", "Qor yoqqani uchun havo sovidi."],
    "Lekin, ammo, biroq — zidlov bog'lovchilari. Ular qo'shma gap qismlari orasidagi qarama-qarshilikni bildiradi."),
  s(SIN, 3, "«Bu kitob meniki.» gapida kesim qaysi so'z turkumi bilan ifodalangan?", "olmosh", ["ot", "sifat", "fe'l"],
    "«Meniki» — men olmoshiga -niki qo'shimchasi qo'shilgan shakl; kesim olmosh bilan ifodalangan."),
  s(SIN, 3, "Qaysi gapda ega otlashgan son bilan ifodalangan?", "Beshtasi darsga kelmadi.", ["Besh o'quvchi darsga kelmadi.", "U beshinchi bo'lib keldi.", "Darsga besh kishi keldi."],
    "«Beshtasi» — egalik qo'shimchasini olib otlashgan son, «kim kelmadi?» so'rog'iga javob beradi. Boshqa gaplarda son aniqlovchi yoki hol vazifasida."),
  sh(SIN, 3, "«Biz ertaga, albatta, kelamiz.» gapidagi kirish so'zni yozing.", 'albatta',
    "«Albatta» — so'zlovchining ishonchini bildiruvchi kirish so'z; u gap bo'lagi emas va vergul bilan ajratiladi."),
  sh(SIN, 3, "«Kim o'qisa, u biladi.» gapidagi ergash gapning kesimini yozing.", "o'qisa",
    "Ergash gap «kim o'qisa», uning egasi — «kim», kesimi — «o'qisa»."),
];

const tests: SeedTest[] = [
  pr(FON, 1, fon1), pr(FON, 2, fon2), pr(FON, 3, fon3),
  pr(LEK, 1, lek1), pr(LEK, 2, lek2), pr(LEK, 3, lek3),
  pr(SOZ, 1, soz1), pr(SOZ, 2, soz2), pr(SOZ, 3, soz3),
  pr(MOR, 1, mor1), pr(MOR, 2, mor2), pr(MOR, 3, mor3),
  pr(SIN, 1, sin1), pr(SIN, 2, sin2), pr(SIN, 3, sin3),
];

export default tests;
