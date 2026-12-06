/**
 * Imtihonlar katalogi: bo'limlar/fanlar va mavzular. Seed faqat yo'qlarini qo'shadi (admin tahrirlari saqlanadi).
 */
export interface CatalogSubject {
  slug: string;
  title: string;
  topics: string[];
  /** Onboardingda ko'rsatilmaydi (mavjud maqsadlar ishlayveradi); `steerTo` — o'rniga taklif qilinadigan imtihon. */
  hidden?: boolean;
  steerTo?: 'cefr';
}
export interface CatalogExam {
  code: 'sat' | 'ielts' | 'milliy' | 'cefr';
  title: string;
  subjects: CatalogSubject[];
}

/**
 * CEFR Multilevel mavzulari — kontentda aynan shu nomlar (`topic`) ishlatiladi. Tartib: Listening 1–6, Reading 1–5,
 * Writing 1.1 / 1.2 / 2, Speaking 1.1 / 1.2 / 2 / 3.
 */
export const CEFR_TOPICS = {
  listening: [
    "Listening 1-qism: qisqa dialoglar (3 variant)",
    "Listening 2-qism: monolog, gap to'ldirish",
    "Listening 3-qism: qisqa monologlarni moslash",
    "Listening 4-qism: xarita / reja, moslash",
    "Listening 5-qism: dialoglar, variantli savollar",
    "Listening 6-qism: ma'ruza, gap to'ldirish",
  ],
  reading: [
    "Reading 1-qism: gap to'ldirish (bitta so'z)",
    "Reading 2-qism: e'lonlarni moslash",
    "Reading 3-qism: sarlavhalarni moslash",
    'Reading 4-qism: variantli savollar va True / False / Not Given',
    "Reading 5-qism: gap to'ldirish va variantli savollar",
  ],
  writing: ["Writing Task 1.1: norasmiy xat", 'Writing Task 1.2: rasmiy xat', "Writing Task 2: onlayn post (fikr bildirish)"],
  speaking: ["Speaking 1.1: shaxsiy savollar", 'Speaking 1.2: ikki rasmni taqqoslash', 'Speaking 2: rasm va uchta savol', 'Speaking 3: FOR / AGAINST munozara'],
} as const;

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
      // chet tili milliy sertifikati — CEFR Multilevel (docs/EXAM_FORMATS.md §3.3); eski maqsadlar uchun saqlanadi
      { slug: 'ingliz-tili', title: 'Ingliz tili', hidden: true, steerTo: 'cefr', topics: ['Grammar: tenses', 'Grammar: modal verbs', 'Grammar: conditionals va passive', 'Vocabulary', 'Reading', 'Listening', 'Writing'] },
      { slug: 'rus-tili', title: 'Rus tili', topics: ['Fonetika va orfografiya', 'Morfologiya', 'Sintaksis va punktuatsiya', 'Leksika', "O'qish va tushunish"] },
      { slug: 'fizika', title: 'Fizika', topics: ['Kinematika', 'Dinamika', 'Saqlanish qonunlari', 'Molekulyar fizika va termodinamika', 'Elektrostatika', 'Elektr toki', 'Magnetizm', 'Tebranish va to\'lqinlar', 'Optika', 'Atom va yadro fizikasi'] },
      { slug: 'kimyo', title: 'Kimyo', topics: ['Atom tuzilishi va davriy jadval', "Kimyoviy bog'lanish", 'Kimyoviy reaksiyalar', 'Eritmalar', 'Anorganik birikmalar sinflari', 'Metallar', 'Nometallar', 'Organik kimyo: uglevodorodlar', 'Kislorodli organik birikmalar', 'Masalalar'] },
      { slug: 'biologiya', title: 'Biologiya', topics: ['Hujayra', 'Botanika', 'Zoologiya', 'Odam anatomiyasi va fiziologiyasi', 'Genetika', 'Evolyutsiya', 'Ekologiya'] },
      { slug: 'geografiya', title: 'Geografiya', topics: ['Umumiy yer bilimi', 'Materiklar va okeanlar', "O'zbekiston tabiiy geografiyasi", "O'zbekiston iqtisodiy geografiyasi", 'Jahon iqtisodiy geografiyasi', 'Kartografiya'] },
      { slug: 'huquq', title: 'Huquq', topics: ['Davlat va huquq nazariyasi', 'Konstitutsiyaviy huquq', "Fuqarolik huquqi", 'Mehnat huquqi', 'Oila huquqi', "Ma'muriy va jinoyat huquqi", 'Inson huquqlari'] },
    ],
  },
  {
    code: 'cefr',
    title: 'CEFR Multilevel',
    subjects: [{ slug: 'ingliz-tili', title: 'Ingliz tili', topics: [...CEFR_TOPICS.listening, ...CEFR_TOPICS.reading, ...CEFR_TOPICS.writing, ...CEFR_TOPICS.speaking] }],
  },
];
