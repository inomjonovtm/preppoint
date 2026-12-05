/**
 * Imtihonlar katalogi: bo'limlar/fanlar va mavzular. Seed faqat yo'qlarini qo'shadi (admin tahrirlari saqlanadi).
 */
export interface CatalogSubject {
  slug: string;
  title: string;
  topics: string[];
}
export interface CatalogExam {
  code: 'sat' | 'ielts' | 'milliy';
  title: string;
  subjects: CatalogSubject[];
}

export const CATALOG: CatalogExam[] = [
  {
    code: 'sat',
    title: 'SAT',
    subjects: [
      { slug: 'math', title: 'Math', topics: ['Algebra: chiziqli tenglamalar', 'Algebra: tengsizliklar va sistemalar', 'Murakkab matematika: kvadrat va darajali funksiyalar', "Ma'lumotlar tahlili: foiz, nisbat, statistika", 'Geometriya va trigonometriya'] },
      { slug: 'rw', title: 'Reading & Writing', topics: ["So'z ma'nosi va matn tuzilishi", "Ma'lumot va g'oyalar: asosiy fikr, dalil", 'Standart ingliz tili: grammatika va tinish belgilari', "Ifoda: bog'lovchilar va matnni jamlash"] },
    ],
  },
  {
    code: 'ielts',
    title: 'IELTS',
    subjects: [
      { slug: 'listening', title: 'Listening', topics: ["Forma va jadval to'ldirish", 'Variantli savollar', 'Xarita va diagramma', "Ma'ruza: gap to'ldirish"] },
      { slug: 'reading', title: 'Reading', topics: ['True / False / Not Given', 'Yes / No / Not Given', 'Sarlavhalarni moslash', "Gap va xulosa to'ldirish", 'Variantli savollar'] },
      { slug: 'writing', title: 'Writing', topics: ['Task 1: grafik va diagramma', 'Task 1: xat (General)', 'Task 2: insho'] },
      { slug: 'speaking', title: 'Speaking', topics: ["Part 1: o'zingiz haqingizda", 'Part 2: monolog (kartochka)', 'Part 3: muhokama'] },
    ],
  },
  {
    code: 'milliy',
    title: 'Milliy sertifikat',
    subjects: [
      { slug: 'matematika', title: 'Matematika', topics: ["Sonlar va hisoblash", 'Algebraik ifodalar', 'Tenglamalar', 'Tengsizliklar', 'Funksiyalar va grafiklar', 'Progressiyalar', 'Trigonometriya', "Ko'rsatkichli va logarifmik funksiyalar", 'Hosila va integral', 'Planimetriya', 'Stereometriya', 'Ehtimollar va statistika'] },
      { slug: 'ona-tili', title: 'Ona tili va adabiyot', topics: ['Fonetika va imlo', 'Leksikologiya', "So'z yasalishi", 'Morfologiya', 'Sintaksis', 'Tinish belgilari', 'Uslubiyat', "Mumtoz adabiyot", "XX asr o'zbek adabiyoti", 'Adabiyot nazariyasi'] },
      { slug: 'tarix', title: 'Tarix', topics: ["Qadimgi davr", "O'rta asrlar: Somoniylar, Qoraxoniylar, G'aznaviylar", "Amir Temur va Temuriylar davri", 'Xonliklar davri', 'Rossiya imperiyasi va mustamlaka davri', "Sovet davri", "Mustaqil O'zbekiston", 'Jahon tarixi: qadimgi va o\'rta asrlar', 'Jahon tarixi: yangi va eng yangi davr'] },
      { slug: 'ingliz-tili', title: 'Ingliz tili', topics: ['Grammar: tenses', 'Grammar: modal verbs', 'Grammar: conditionals va passive', 'Vocabulary', 'Reading', 'Listening', 'Writing'] },
      { slug: 'rus-tili', title: 'Rus tili', topics: ['Fonetika va orfografiya', 'Morfologiya', 'Sintaksis va punktuatsiya', 'Leksika', "O'qish va tushunish"] },
      { slug: 'fizika', title: 'Fizika', topics: ['Kinematika', 'Dinamika', 'Saqlanish qonunlari', 'Molekulyar fizika va termodinamika', 'Elektrostatika', 'Elektr toki', 'Magnetizm', 'Tebranish va to\'lqinlar', 'Optika', 'Atom va yadro fizikasi'] },
      { slug: 'kimyo', title: 'Kimyo', topics: ['Atom tuzilishi va davriy jadval', "Kimyoviy bog'lanish", 'Kimyoviy reaksiyalar', 'Eritmalar', 'Anorganik birikmalar sinflari', 'Metallar', 'Nometallar', 'Organik kimyo: uglevodorodlar', 'Kislorodli organik birikmalar', 'Masalalar'] },
      { slug: 'biologiya', title: 'Biologiya', topics: ['Hujayra', 'Botanika', 'Zoologiya', 'Odam anatomiyasi va fiziologiyasi', 'Genetika', 'Evolyutsiya', 'Ekologiya'] },
      { slug: 'geografiya', title: 'Geografiya', topics: ['Umumiy yer bilimi', 'Materiklar va okeanlar', "O'zbekiston tabiiy geografiyasi", "O'zbekiston iqtisodiy geografiyasi", 'Jahon iqtisodiy geografiyasi', 'Kartografiya'] },
      { slug: 'huquq', title: 'Huquq', topics: ['Davlat va huquq nazariyasi', 'Konstitutsiyaviy huquq', "Fuqarolik huquqi", 'Mehnat huquqi', 'Oila huquqi', "Ma'muriy va jinoyat huquqi", 'Inson huquqlari'] },
    ],
  },
];
