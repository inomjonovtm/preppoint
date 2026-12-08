/**
 * Ochiq sahifalar matni: o'zbekcha (asosiy, `/`) va ruscha (`/ru`). Imtihon sahifalari (`/sat` …) faqat o'zbekcha.
 * Narx, to'lov usullari va bot nomi /api/config dan keladi — shuning uchun ba'zi matnlar funksiya.
 */
export type Lang = 'uz' | 'ru';

export interface PayInfo {
  methods: string[];
  stars: boolean;
}

/** AI qismlari (/api/config → ai): kalit yo'q bo'lsa landing «tez orada» deb belgilaydi. */
export type AiKey = 'tutor' | 'writing' | 'speaking';

export interface LCopy {
  lang: Lang;
  /** «Tez orada» belgisi va narxlar ostidagi izoh (AI qismi hali ishlamayotganda). */
  soon: string;
  aiNames: Record<AiKey, string>;
  /** Telefonda pastda yopishib turadigan tugma. */
  sticky: string;
  title: string;
  skip: string;
  homeAria: string;
  navAria: string;
  nav: [string, string][];
  login: string;
  /** Kirgan foydalanuvchiga (qo'llanma sahifalarida) «Kirish» o'rniga. */
  toApp: string;
  langSwitch: { href: string; label: string; aria: string };
  hero: {
    tag: string;
    head: { w: string; mark?: boolean }[];
    lead: string;
    tg: string;
    browser: string;
    small: string;
    cards: { ai: string; aiSub: string };
    planTitle: string;
    planDay: string;
    today: [string, string, string][];
    doneAll: string;
    doneSome: (d: number, n: number) => string;
  };
  strip: string[];
  steps: { kicker: string; title: string; items: [string, string][] };
  plan: {
    kicker: string;
    title: string;
    p: string;
    stagesAria: string;
    stages: string[];
    ticks: string[];
    phoneAria: string;
    left: string;
    myPlan: string;
    seg: [string, string];
    stage: string;
    nodes: { done: string; today: string; next: string; mock: string };
    tabs: [string, string, string, string];
    chipA: string;
    chipB: string;
  };
  tutor: {
    chat: { who: 'me' | 'nur'; text: string; at: number }[];
    name: string;
    sub: string;
    sugg: [string, string];
    input: string;
    kicker: string;
    title: string;
    p: string;
    tools: [string, string, string, AiKey?][];
  };
  mocks: { kicker: string; title: string; p: string; sat: string; ielts: string; cefr: string; min: string; question: string };
  speaking: { kicker: string; title: string; p: string; ticks: string[]; sample: string };
  memory: {
    kicker: string;
    title: string;
    mistakes: string;
    mistakesP: string;
    mist: [string, string, string, string][];
    days: (d: number) => string;
    vocab: string;
    vocabP: string;
    words: [string, string, string, string][];
    recall: string;
    todayWords: string;
  };
  numbers: { aria: string; labels: [string, string, string, string] };
  centers: {
    kicker: string;
    title: string;
    p: string;
    ticks: string[];
    cta: string;
    panel: string;
    panelSub: string;
    kpi: [string, string, string];
    missed: (n: number) => string;
    slow: string;
    nudge: string;
    sample: string;
  };
  pricing: {
    kicker: string;
    title: string;
    p: string;
    freeName: string;
    freePrice: string;
    freeSub: string;
    freeList: string[];
    freeCta: string;
    seg: [string, string];
    segAria: string;
    sum: string;
    per: [string, string];
    month: string;
    year: (saving: number) => string;
    proList: string[];
    soonLine: (names: string[]) => string;
    proCta: string;
    note: (p: PayInfo) => string;
    offer: string;
    noteEnd: string;
  };
  faq: { kicker: string; title: string; items: (o: PayInfo & { bot: string }) => [string, string][] };
  final: { title: string; p: string };
  foot: {
    brand: string;
    product: string;
    productLinks: [string, string][];
    contact: string;
    bot: string;
    support: string;
    centers: string;
    exams: string | null;
    docs: string;
    offer: string;
    privacy: string;
    tm: string;
    useful: string;
    /** [href, matn] — qo'llanmalar va kalkulyatorlar. */
    usefulLinks: [string, string][];
  };
  dialog: {
    title: string;
    sub: string;
    preparing: string;
    steps: [(bot: string) => string, string, string];
    confirm: string;
    waiting: string;
    expired: string;
    cancelled: string;
    retry: string;
    done: string;
    note: string;
    qr: string;
    qrAria: string;
    close: string;
    tooMany: string;
    network: string;
  };
}

const list = (m: string[]) => m.join(', ');

export const UZ: LCopy = {
  lang: 'uz',
  soon: 'Tez orada',
  aiNames: { tutor: 'Ustoz Nur chati', writing: 'Writing bahosi', speaking: 'AI Speaking' },
  sticky: 'Bepul testni boshlash',
  title: "PrepPoint — SAT, IELTS va CEFR'ga AI reja bilan tayyorlan",
  skip: "Asosiy qismga o'tish",
  homeAria: 'PrepPoint — bosh sahifa',
  navAria: "Sahifa bo'limlari",
  nav: [
    ['qanday', 'Qanday ishlaydi'],
    ['reja', 'AI reja'],
    ['ustoz', 'AI ustoz'],
    ['narxlar', 'Narxlar'],
    ['savollar', 'Savollar'],
  ],
  login: 'Kirish',
  toApp: "Ilovaga o'tish",
  langSwitch: { href: '/ru', label: 'RU', aria: 'Русская версия' },
  hero: {
    tag: 'SAT · IELTS · CEFR Multilevel',
    head: [{ w: 'Imtihonga' }, { w: 'AI', mark: true }, { w: 'reja', mark: true }, { w: 'bilan' }, { w: 'tayyorlan.' }],
    lead: "Darajangizni bepul aniqlaymiz. Pro bilan AI imtihon sanangizgacha yo'l tuzadi, har kecha natijangizga qarab yangilaydi va har kuni aniq topshiriq beradi.",
    tg: "Telegram'da boshlash",
    browser: 'Brauzerda kirish',
    small: 'Daraja testi bepul · reja har kecha yangilanadi · Ustoz Nur savollarga javob beradi',
    cards: { ai: 'AI ustoz', aiSub: 'Ustoz Nur' },
    planTitle: 'Bugungi topshiriq',
    planDay: '23-kun',
    today: [
      ['vocab', "Lug'at", "20 so'z"],
      ['listening', 'Listening', '1 qism'],
      ['test', 'Test · Reading', '1 matn'],
      ['speaking', 'Speaking', 'Part 2'],
    ],
    doneAll: 'Bugungi topshiriq bajarildi',
    doneSome: (d, n) => `${d} / ${n} bo'lim bajarildi`,
  },
  strip: ['SAT', 'IELTS', 'CEFR Multilevel', 'AI reja'],
  steps: {
    kicker: 'Qanday ishlaydi',
    title: "Uch qadam — va yo'l tayyor",
    items: [
      ['Bepul daraja testi', "25–30 daqiqa. Qaysi mavzu kuchli, qaysi biri eng ko'p ball beradi — bilib olamiz."],
      ["Pro bilan AI yo'l tuzadi", 'Asos → Kuchaytirish → Qiyin bosqich → Imtihon. Har kecha natijangizga qarab qayta tuziladi.'],
      ['Har kuni aniq topshiriq', "Lug'at, listening, test va speaking — kuniga 20–90 daqiqa, o'zingiz tanlaysiz. Qoldirsangiz, bot eslatadi."],
    ],
  },
  plan: {
    kicker: 'AI reja',
    title: "Imtihongacha yo'l — har kecha qayta hisoblanadi",
    p: "Har bir javobingizdan AI mavzular bo'yicha darajangizni biladi. Kechasi keyingi kunlarni qayta tuzadi: zaif mavzuga ko'proq mashq, kuchliga takrorlash, imtihonga yaqin — mock testlar.",
    stagesAria: 'Reja bosqichlari',
    stages: ['Asos', 'Kuchaytirish', 'Qiyin bosqich', 'Imtihon'],
    ticks: ['Har vazifada sababi yozilgan: «Zaif mavzu: 54%»', 'Mashqni yaxshi bajarsangiz — keyingisi darhol qiyinlashadi', 'Qoldirilgan mashqlar keyingi kunlarga taqsimlanadi'],
    phoneAria: "Ilova namunasi: Reja yo'li",
    left: '38 kun qoldi',
    myPlan: 'Rejam',
    seg: ["Yo'l", "Ko'nikmalar"],
    stage: '23-kun · Kuchaytirish',
    nodes: { done: 'Dush', today: 'Bugun', next: 'Chor', mock: 'Shanba' },
    tabs: ['Bosh sahifa', 'Reja', 'AI ustoz', 'Profil'],
    chipA: 'Reja yangilandi',
    chipB: 'Reading: +1 mashq',
  },
  tutor: {
    chat: [
      { who: 'me', text: '«Not Given» bilan «False» farqi nima?', at: 0 },
      { who: 'nur', text: "False — matn aksini aytadi. Not Given — matnda bu haqda umuman ma'lumot yo'q. Kechagi 7-savolingizda «only» so'zi hal qilgan edi.", at: 0 },
      { who: 'me', text: "Shunga o'xshash 3 ta savol bering", at: 0.16 },
      { who: 'nur', text: 'Mana, bugungi Reading matningizdan 3 ta savol. Birinchisi: «The survey covered only urban schools» — True, False yoki Not Given?', at: 0.46 },
    ],
    name: 'Ustoz Nur',
    sub: 'rejangiz va xatolaringizni biladi',
    sugg: ['Bugungi rejamni tushuntir', 'Zaif mavzuim qaysi?'],
    input: 'Savolingizni yozing…',
    kicker: 'AI ustoz',
    title: 'Ustoz Nur rejangizni va xatolaringizni biladi',
    p: 'Istalgan savolni bering — qoidani sodda tushuntiradi, kechagi xatongizni misol qiladi va shu zahoti mashq beradi. Javoblar rejangiz, zaif mavzularingiz va oxirgi xatolaringizga qarab.',
    tools: [
      ['ink', 'Speaking imtihonchi', "Ovozli Part 1–3, 4 mezon bo'yicha ball", 'speaking'],
      ['lime', 'Writing tekshiruvi', 'Band, xatolar va yaxshilangan variant', 'writing'],
      ['coral', 'Xatolarim', 'Har bir xatoni AI tushuntiradi', 'tutor'],
      ['blue', 'Chat', "Qoida, strategiya, so'z ma'nosi", 'tutor'],
    ],
  },
  mocks: {
    kicker: 'Mock testlar',
    title: 'Haqiqiy imtihon formati — 1:1',
    p: "Rasmiy tuzilma, vaqt va ball shkalasi: SAT modullari, IELTS'ning 4 ko'nikmasi va CEFR Multilevel bo'limlari. Reja imtihonga yaqin mocklarni o'zi qo'yadi.",
    sat: '4 modul · 98 savol · 400–1600',
    ielts: 'Listening, Reading, Writing, Speaking · Band 0–9',
    cefr: "4 bo'lim · B1 · B2 · C1",
    min: 'daq',
    question: 'Savol',
  },
  speaking: {
    kicker: 'AI Speaking',
    title: "Imtihonchi ovoz bilan so'raydi, mezonlar bo'yicha baholaydi",
    p: "IELTS va CEFR Multilevel Speaking: savollar ovozli, javobingiz yoziladi va rasmiy mezonlar bo'yicha taxminiy ball hamda izoh beriladi. Speaking kunlari rejaga o'zi qo'shiladi.",
    ticks: ['Part 1, 2, 3 — haqiqiy imtihon tartibida', "Har mezon bo'yicha ball va nimani yaxshilash kerakligi", 'Writing ham: Task 1 va Task 2 bahosi'],
    sample: 'Namuna natija',
  },
  memory: {
    kicker: 'Rejaning ichida',
    title: "Xatolar qaytadi, so'zlar yodda qoladi",
    mistakes: 'Xatolar daftari',
    mistakesP: "Xato qilgan savolingiz 1, 3, 7, 14 va 30 kundan keyin kunlik topshiriqqa qaytadi — to'liq o'zlashtirmaguningizcha.",
    mist: [
      ['sat', 'Algebra', "3x − 7 = 11 bo'lsa, x = ?", 'ertaga'],
      ['ielts', 'Reading', 'True / False / Not given', '3 kundan keyin'],
      ['milliy', 'Writing', 'Task 2: kirish qismi', '7 kundan keyin'],
    ],
    days: (d) => `${d} kun`,
    vocab: "Lug'at",
    vocabP: "Kuniga 20 so'z — har kungi topshiriqning birinchi bo'limi. Kartochka va o'yin kabi mashqlar, qiyin so'zlar tez-tez qaytadi.",
    words: [
      ['allocate', "fe'l", 'ajratmoq, taqsimlamoq', 'Funds were allocated to research.'],
      ['significant', 'sifat', 'muhim, sezilarli', 'A significant rise in prices.'],
      ['sustainable', 'sifat', 'barqaror, uzoq muddatli', 'Sustainable energy sources.'],
    ],
    recall: 'tarjimasini eslang…',
    todayWords: "Bugungi so'zlar",
  },
  numbers: { aria: 'PrepPoint raqamlarda', labels: ['savol', 'test va mock', "lug'at so'zi", "imtihon yo'nalishi"] },
  centers: {
    kicker: "O'quv markazlari",
    title: "Markaz har bir o'quvchining rejasini ko'radi",
    p: "O'quvchilar ilovada markazingizga qo'shiladi. Panelda kim reja bo'yicha ketayotgani, kim orqada qolgani va kim 3+ kun dars qilmagani ko'rinadi.",
    ticks: ["3+ kun dars qilmaganlar — har kuni 07:00 da Telegram'da", "Bir bosishda eslatma — bot orqali o'quvchiga", "Pro'ni o'quvchilarga markaz nomidan berish"],
    cta: "Hamkor bo'lish",
    panel: 'Orqada qolganlar',
    panelSub: 'har kecha yangilanadi',
    kpi: ['faol', 'rejada', 'orqada'],
    missed: (n) => `${n} kun dars yo'q`,
    slow: "sur'at past",
    nudge: 'Eslatma',
    sample: 'Namuna',
  },
  pricing: {
    kicker: 'Narxlar',
    title: "Daraja testi bepul — yo'l Pro bilan",
    p: "Narx bitta imtihon uchun, so'mda. Daraja testidan so'ng natijangizni ko'rib, keyin qaror qilasiz.",
    freeName: 'Daraja testi',
    freePrice: "0 so'm",
    freeSub: "ro'yxatdan o'tib, darhol",
    freeList: ['SAT, IELTS yoki CEFR — 25–30 daqiqa', 'Kuchli va zaif tomonlaringiz xulosasi', 'Birinchi haftada nima qilishingiz'],
    freeCta: 'Daraja testini boshlash',
    seg: ['Oylik', 'Yillik'],
    segAria: "To'lov muddati",
    sum: "so'm",
    per: ['oy', 'yil'],
    month: '30 kun',
    year: (s) => (s > 0 ? `oylikka nisbatan ${s}% tejaysiz` : '365 kun'),
    proList: [
      'AI reja: imtihon sanasigacha, har kecha yangilanadi',
      "Kunlik topshiriq: lug'at, listening, test, speaking",
      'Ustoz Nur chati, AI Speaking va Writing bahosi',
      'Mock testlar 1:1 va har javobga izoh',
      "Bot eslatmalari va o'quv markaziga hisobot",
    ],
    soonLine: (n) => `${list(n)} — tez orada ishga tushadi.`,
    proCta: 'Pro bilan boshlash',
    note: (p) => `To'lov: ${p.methods.length ? list(p.methods) : "mahalliy to'lov tizimlari"}${p.stars ? ' va Telegram Stars' : ''}. Obuna yoqilmasa yoki texnik xato bo'lsa, 14 kun ichida botdagi /paysupport'ga yozing — pul siz to'lagan usulda qaytariladi (`,
    offer: 'ommaviy oferta',
    noteEnd: ').',
  },
  faq: {
    kicker: 'Savollar',
    title: "Ko'p so'raladigan savollar",
    items: ({ bot, methods, stars }) => [
      ['Bepul nima bor?', 'Daraja testi va uning xulosasi: qaysi mavzular kuchli, qaysilari zaif va birinchi haftada nima qilasiz. AI reja, kunlik topshiriqlar, mock testlar va Ustoz Nur — Pro bilan ochiladi.'],
      ['AI reja qanday tuziladi?', "Har bir javobingizdan mavzular bo'yicha darajangiz hisoblanadi. Har kecha AI keyingi kunlarni qayta tuzadi: zaif mavzuga ko'proq mashq, kuchliga takrorlash, imtihonga yaqin — mock testlar. Har vazifada nega berilgani yozilgan."],
      ["Kunni o'tkazib yuborsam nima bo'ladi?", "Bajarilmagan mashqlar keyingi kunlarga taqsimlanadi va reja qayta hisoblanadi. Bot eslatma yuboradi; o'quv markaziga a'zo bo'lsangiz, markaz ham ko'radi."],
      ['Ustoz Nur nima qila oladi?', "Qoida va strategiyani tushuntiradi, xatolaringizni tahlil qiladi va mashq beradi — rejangiz va zaif mavzularingizni bilgan holda. Speaking'da imtihonchi savolni ovoz bilan beradi, javobingiz IELTS yoki CEFR mezonlari bo'yicha baholanadi. AI bahosi taxminiy va rasmiy natija o'rnini bosmaydi."],
      ['Saytga qanday kiraman? Parol kerakmi?', `Parol yo'q. «Kirish»ni bosing — Telegram'da @${bot} ochiladi, qurilmangizni tekshirib «Tasdiqlash»ni bosasiz va sayt o'zi kiradi. Kompyuterda QR kodni telefon bilan skanerlash ham mumkin. Xuddi shu hisob Telegram ichida ham ishlaydi.`],
      ["Qanday to'lash mumkin? Pul qaytariladimi?", `${methods.length ? `${list(methods)} orqali so'mda` : "Mahalliy to'lov tizimlari orqali so'mda"}${stars ? ', Telegram ichida esa Telegram Stars bilan ham' : ''}. Pro bir necha soniyada yoqiladi. Obuna yoqilmasa yoki texnik xato bo'lsa, 14 kun ichida botdagi /paysupport'ga yozing — pul siz to'lagan usulda qaytariladi.`],
      ['Imtihon sanasini qayerdan bilaman?', "Yo'nalishni tanlaganingizda rasmiy imtihon sanalari taqvimda belgilangan bo'ladi. Sanani tanlaysiz — reja aynan shu kungacha tuziladi."],
      ["O'quv markazlari uchun ham bormi?", "Ha. O'quvchilar ilovada markazga qo'shiladi; markaz panelida har birining rejasi va orqada qolganlar ko'rinadi; 3+ kun dars qilmaganlar bo'lsa, har kuni ertalab Telegram'da xabar keladi. Hamkorlik uchun «Hamkor bo'lish» orqali yozing."],
    ],
  },
  final: { title: 'Bugun boshlang — daraja testi bepul.', p: '25–30 daqiqada darajangizni bilib olasiz. Pro bilan AI imtihoningizgacha yo\'l tuzadi.' },
  foot: {
    brand: "SAT, IELTS va CEFR Multilevel'ga AI reja bilan tayyorgarlik — brauzerda va Telegram'da.",
    product: 'Mahsulot',
    productLinks: [
      ['reja', 'AI reja'],
      ['ustoz', 'AI ustoz'],
      ['imtihonlar', 'Mock testlar'],
      ['narxlar', 'Narxlar'],
    ],
    contact: 'Aloqa',
    bot: 'Telegram bot',
    support: "Qo'llab-quvvatlash",
    centers: "O'quv markazlari",
    exams: 'Imtihonlar',
    docs: 'Hujjatlar',
    offer: 'Ommaviy oferta',
    privacy: 'Maxfiylik siyosati',
    tm: "SAT — College Board, IELTS — British Council, IDP va Cambridge savdo belgilari. PrepPoint ular bilan bog'liq emas; ilovadagi savollar mashq uchun tayyorlangan.",
    useful: 'Foydali',
    usefulLinks: [
      ['/qollanma', "Qo'llanmalar"],
      ['/kalkulyator/ielts-band', 'IELTS band kalkulyatori'],
      ['/kalkulyator/sat-ball', 'SAT ball kalkulyatori'],
      ['/kalkulyator/cefr-ball', 'CEFR ball kalkulyatori'],
    ],
  },
  dialog: {
    title: 'Telegram orqali kirish',
    sub: "Parol kerak emas. Botda «Tasdiqlash»ni bosing — sayt o'zi kiradi.",
    preparing: 'Havola tayyorlanmoqda…',
    steps: [(bot) => `Telegram'da @${bot} ochiladi`, 'Qurilma sizniki ekanini tekshiring', '«Tasdiqlash»ni bosing'],
    confirm: "Telegram'da tasdiqlash",
    waiting: "Telegram'da tasdiqlashingizni kutyapmiz…",
    expired: 'Havola muddati tugadi (5 daqiqa).',
    cancelled: 'Kirish botda bekor qilindi.',
    retry: 'Qayta urinish',
    done: 'Kirildi. Ilova ochilmoqda…',
    note: "Faqat o'zingiz ochgan sahifada tasdiqlang. Hech kimga kirish havolasini yubormang.",
    qr: 'Telefonda kirasizmi? Kamerada skanerlang',
    qrAria: 'Telegram bot havolasi QR kodi',
    close: 'Yopish',
    tooMany: "Juda ko'p urinish. Bir necha daqiqadan so'ng qayta urinib ko'ring.",
    network: "Aloqa xatosi. Internetni tekshirib, qayta urinib ko'ring.",
  },
};

export const RU: LCopy = {
  lang: 'ru',
  soon: 'Скоро',
  aiNames: { tutor: 'чат с Устоз Нуром', writing: 'оценка Writing', speaking: 'AI Speaking' },
  sticky: 'Начать бесплатный тест',
  title: 'PrepPoint — подготовка к SAT, IELTS и CEFR по AI-плану',
  skip: 'Перейти к содержанию',
  homeAria: 'PrepPoint — главная',
  navAria: 'Разделы страницы',
  nav: [
    ['qanday', 'Как это работает'],
    ['reja', 'AI-план'],
    ['ustoz', 'AI-наставник'],
    ['narxlar', 'Цены'],
    ['savollar', 'Вопросы'],
  ],
  login: 'Войти',
  toApp: 'Открыть приложение',
  langSwitch: { href: '/', label: 'UZ', aria: "O'zbekcha versiya" },
  hero: {
    tag: 'SAT · IELTS · CEFR Multilevel',
    head: [{ w: 'Готовьтесь' }, { w: 'к' }, { w: 'экзамену' }, { w: 'по' }, { w: 'AI-плану.', mark: true }],
    lead: 'Уровень определим бесплатно. С Pro искусственный интеллект построит путь до даты экзамена, будет обновлять его каждую ночь по вашим результатам и каждый день давать конкретное задание.',
    tg: 'Начать в Telegram',
    browser: 'Войти в браузере',
    small: 'Тест уровня бесплатно · план обновляется каждую ночь · Устоз Нур отвечает на вопросы',
    cards: { ai: 'Ментор', aiSub: 'AI · Устоз Нур' },
    planTitle: 'Задание на сегодня',
    planDay: '23-й день',
    today: [
      ['vocab', 'Словарь', '20 слов'],
      ['listening', 'Listening', '1 часть'],
      ['test', 'Тест · Reading', '1 текст'],
      ['speaking', 'Speaking', 'Part 2'],
    ],
    doneAll: 'Задание на сегодня выполнено',
    doneSome: (d, n) => `Выполнено: ${d} / ${n}`,
  },
  strip: ['SAT', 'IELTS', 'CEFR Multilevel', 'AI-план'],
  steps: {
    kicker: 'Как это работает',
    title: 'Три шага — и путь готов',
    items: [
      ['Бесплатный тест уровня', '25–30 минут. Узнаем, какие темы сильные, а какие дадут больше всего баллов.'],
      ['С Pro AI строит путь', 'Основа → Усиление → Сложный этап → Экзамен. Каждую ночь план перестраивается по вашим результатам.'],
      ['Каждый день — конкретное задание', 'Словарь, listening, тест и speaking — 20–90 минут в день, на ваш выбор. Пропустите — бот напомнит.'],
    ],
  },
  plan: {
    kicker: 'AI-план',
    title: 'Путь до экзамена — пересчитывается каждую ночь',
    p: 'По каждому вашему ответу AI понимает уровень по темам. Ночью он перестраивает следующие дни: больше практики по слабым темам, повторение сильных, ближе к экзамену — пробные тесты.',
    stagesAria: 'Этапы плана',
    stages: ['Основа', 'Усиление', 'Сложный этап', 'Экзамен'],
    ticks: ['У каждого задания указана причина: «Слабая тема: 54%»', 'Справились хорошо — следующее задание сразу сложнее', 'Пропущенные задания распределяются на следующие дни'],
    phoneAria: 'Пример приложения: путь по плану',
    left: 'осталось 38 дней',
    myPlan: 'Мой план',
    seg: ['Путь', 'Навыки'],
    stage: '23-й день · Усиление',
    nodes: { done: 'Пн', today: 'Сегодня', next: 'Ср', mock: 'Сб' },
    tabs: ['Главная', 'План', 'Наставник', 'Профиль'],
    chipA: 'План обновлён',
    chipB: 'Reading: +1 задание',
  },
  tutor: {
    chat: [
      { who: 'me', text: 'Чем отличается «Not Given» от «False»?', at: 0 },
      { who: 'nur', text: 'False — текст утверждает обратное. Not Given — в тексте об этом вообще ничего нет. Во вчерашнем 7-м вопросе всё решило слово «only».', at: 0 },
      { who: 'me', text: 'Дайте 3 похожих вопроса', at: 0.16 },
      { who: 'nur', text: 'Вот 3 вопроса по сегодняшнему тексту Reading. Первый: «The survey covered only urban schools» — True, False или Not Given?', at: 0.46 },
    ],
    name: 'Устоз Нур',
    sub: 'знает ваш план и ошибки',
    sugg: ['Объясни мой план на сегодня', 'Какая у меня слабая тема?'],
    input: 'Напишите вопрос…',
    kicker: 'AI-наставник',
    title: 'Устоз Нур знает ваш план и ваши ошибки',
    p: 'Задайте любой вопрос — он просто объяснит правило, приведёт в пример вчерашнюю ошибку и сразу даст упражнение. Ответы — с учётом вашего плана, слабых тем и последних ошибок.',
    tools: [
      ['ink', 'Экзаменатор Speaking', 'Part 1–3 голосом, балл по 4 критериям', 'speaking'],
      ['lime', 'Проверка Writing', 'Band, ошибки и улучшенный вариант', 'writing'],
      ['coral', 'Мои ошибки', 'AI объясняет каждую ошибку', 'tutor'],
      ['blue', 'Чат', 'Правила, стратегия, значения слов', 'tutor'],
    ],
  },
  mocks: {
    kicker: 'Пробные тесты',
    title: 'Формат реального экзамена — 1:1',
    p: 'Официальная структура, время и шкала: модули SAT, 4 навыка IELTS и разделы CEFR Multilevel. Ближе к экзамену план сам ставит пробные тесты.',
    sat: '4 модуля · 98 вопросов · 400–1600',
    ielts: 'Listening, Reading, Writing, Speaking · Band 0–9',
    cefr: '4 раздела · B1 · B2 · C1',
    min: 'мин',
    question: 'Вопрос',
  },
  speaking: {
    kicker: 'AI Speaking',
    title: 'Экзаменатор спрашивает голосом и оценивает по критериям',
    p: 'Speaking IELTS и CEFR Multilevel: вопросы звучат голосом, ответ записывается, вы получаете примерный балл по официальным критериям и разбор. Дни Speaking сами добавляются в план.',
    ticks: ['Part 1, 2, 3 — в порядке реального экзамена', 'Балл по каждому критерию и что улучшить', 'И Writing: оценка Task 1 и Task 2'],
    sample: 'Пример результата',
  },
  memory: {
    kicker: 'Внутри плана',
    title: 'Ошибки возвращаются, слова запоминаются',
    mistakes: 'Тетрадь ошибок',
    mistakesP: 'Вопрос с ошибкой вернётся в ежедневное задание через 1, 3, 7, 14 и 30 дней — пока не усвоите.',
    mist: [
      ['sat', 'Algebra', '3x − 7 = 11, x = ?', 'завтра'],
      ['ielts', 'Reading', 'True / False / Not given', 'через 3 дня'],
      ['milliy', 'Writing', 'Task 2: вступление', 'через 7 дней'],
    ],
    days: (d) => `${d} дн.`,
    vocab: 'Словарь',
    vocabP: '20 слов в день — первый раздел ежедневного задания. Карточки и упражнения-игры, сложные слова возвращаются чаще.',
    words: [
      ['allocate', 'глагол', 'выделять, распределять', 'Funds were allocated to research.'],
      ['significant', 'прил.', 'важный, значительный', 'A significant rise in prices.'],
      ['sustainable', 'прил.', 'устойчивый, долгосрочный', 'Sustainable energy sources.'],
    ],
    recall: 'вспомните перевод…',
    todayWords: 'Слова на сегодня',
  },
  numbers: { aria: 'PrepPoint в цифрах', labels: ['вопросов', 'тестов и пробников', 'слов в словаре', 'экзамена'] },
  centers: {
    kicker: 'Учебным центрам',
    title: 'Центр видит план каждого ученика',
    p: 'Ученики присоединяются к вашему центру в приложении. В панели видно, кто идёт по плану, кто отстаёт и кто не занимался 3+ дня.',
    ticks: ['Не занимавшиеся 3+ дня — каждый день в 07:00 в Telegram', 'Напоминание в один клик — через бота', 'Выдача Pro ученикам от имени центра'],
    cta: 'Стать партнёром',
    panel: 'Отстающие',
    panelSub: 'обновляется каждую ночь',
    kpi: ['активны', 'по плану', 'отстают'],
    missed: (n) => `${n} дн. без занятий`,
    slow: 'темп низкий',
    nudge: 'Напомнить',
    sample: 'Пример',
  },
  pricing: {
    kicker: 'Цены',
    title: 'Тест уровня бесплатно — путь с Pro',
    p: 'Цена за один экзамен, в сумах. Сначала посмотрите результат теста уровня — потом решите.',
    freeName: 'Тест уровня',
    freePrice: '0 сум',
    freeSub: 'после регистрации, сразу',
    freeList: ['SAT, IELTS или CEFR — 25–30 минут', 'Итог: сильные и слабые стороны', 'Что вы будете делать в первую неделю'],
    freeCta: 'Начать тест уровня',
    seg: ['Месяц', 'Год'],
    segAria: 'Срок оплаты',
    sum: 'сум',
    per: ['мес', 'год'],
    month: '30 дней',
    year: (s) => (s > 0 ? `экономия ${s}% по сравнению с помесячной оплатой` : '365 дней'),
    proList: [
      'AI-план до даты экзамена, обновляется каждую ночь',
      'Ежедневное задание: словарь, listening, тест, speaking',
      'Чат с Устоз Нуром, AI-оценка Speaking и Writing',
      'Пробные тесты 1:1 и разбор каждого ответа',
      'Напоминания бота и отчёт учебному центру',
    ],
    soonLine: (n) => `${list(n)} — скоро будут доступны.`,
    proCta: 'Начать с Pro',
    note: (p) => `Оплата: ${p.methods.length ? list(p.methods) : 'местные платёжные системы'}${p.stars ? ' и Telegram Stars' : ''}. Если подписка не включилась или произошла техническая ошибка, напишите в /paysupport в боте в течение 14 дней — вернём деньги тем же способом (`,
    offer: 'публичная оферта',
    noteEnd: ').',
  },
  faq: {
    kicker: 'Вопросы',
    title: 'Частые вопросы',
    items: ({ bot, methods, stars }) => [
      ['Что бесплатно?', 'Тест уровня и его итог: какие темы сильные, какие слабые и что вы будете делать в первую неделю. AI-план, ежедневные задания, пробные тесты и Устоз Нур открываются с Pro.'],
      ['Как строится AI-план?', 'По каждому ответу считается ваш уровень по темам. Каждую ночь AI перестраивает следующие дни: больше практики по слабым темам, повторение сильных, ближе к экзамену — пробные тесты. У каждого задания указано, зачем оно.'],
      ['Что будет, если пропустить день?', 'Невыполненные задания распределяются на следующие дни, план пересчитывается. Бот пришлёт напоминание; если вы учитесь в учебном центре, центр тоже это увидит.'],
      ['Что умеет Устоз Нур?', 'Объясняет правила и стратегии, разбирает ваши ошибки и даёт упражнения — зная ваш план и слабые темы. В Speaking экзаменатор задаёт вопросы голосом, ответ оценивается по критериям IELTS или CEFR. Оценка AI примерная и не заменяет официальный результат.'],
      ['На каком языке приложение?', 'Интерфейс приложения и бот — на узбекском языке. Задания SAT и IELTS — на английском, как на настоящем экзамене.'],
      ['Как войти? Нужен пароль?', `Пароль не нужен. Нажмите «Войти» — в Telegram откроется @${bot}, проверьте устройство и нажмите «Tasdiqlash» — вход выполнится автоматически. На компьютере можно отсканировать QR-код телефоном. Тот же аккаунт работает и внутри Telegram.`],
      ['Как оплатить? Можно вернуть деньги?', `${methods.length ? `${list(methods)} — в сумах` : 'Местными платёжными системами в сумах'}${stars ? ', внутри Telegram — также Telegram Stars' : ''}. Pro включается за несколько секунд. Если подписка не включилась или произошла техническая ошибка, напишите в /paysupport в боте в течение 14 дней — вернём деньги тем же способом.`],
      ['Есть ли решение для учебных центров?', 'Да. Ученики присоединяются к центру в приложении; в панели центра видны планы каждого и отстающие, а если кто-то не занимался 3+ дня — каждое утро приходит сообщение в Telegram. Для партнёрства нажмите «Стать партнёром».'],
    ],
  },
  final: { title: 'Начните сегодня — тест уровня бесплатно.', p: 'За 25–30 минут узнаете свой уровень. С Pro AI построит путь до экзамена.' },
  foot: {
    brand: 'Подготовка к SAT, IELTS и CEFR Multilevel по AI-плану — в браузере и Telegram.',
    product: 'Продукт',
    productLinks: [
      ['reja', 'AI-план'],
      ['ustoz', 'AI-наставник'],
      ['imtihonlar', 'Пробные тесты'],
      ['narxlar', 'Цены'],
    ],
    contact: 'Контакты',
    bot: 'Telegram-бот',
    support: 'Поддержка',
    centers: 'Учебным центрам',
    exams: null,
    docs: 'Документы',
    offer: 'Публичная оферта',
    privacy: 'Политика конфиденциальности',
    tm: 'SAT — товарный знак College Board, IELTS — товарные знаки British Council, IDP и Cambridge. PrepPoint с ними не связан; вопросы в приложении подготовлены для практики.',
    useful: 'Полезное',
    usefulLinks: [
      ['/ru/guide', 'Гайды по экзаменам'],
      ['/ru/kalkulyator/ielts-band', 'Калькулятор IELTS'],
      ['/ru/kalkulyator/sat-ball', 'Калькулятор SAT'],
      ['/ru/kalkulyator/cefr-ball', 'Калькулятор CEFR'],
    ],
  },
  dialog: {
    title: 'Вход через Telegram',
    sub: 'Пароль не нужен. Нажмите в боте «Tasdiqlash» — вход выполнится автоматически.',
    preparing: 'Готовим ссылку…',
    steps: [(bot) => `В Telegram откроется @${bot}`, 'Проверьте, что это ваше устройство', 'Нажмите «Tasdiqlash»'],
    confirm: 'Подтвердить в Telegram',
    waiting: 'Ждём подтверждения в Telegram…',
    expired: 'Срок ссылки истёк (5 минут).',
    cancelled: 'Вход отменён в боте.',
    retry: 'Попробовать снова',
    done: 'Вход выполнен. Открываем приложение…',
    note: 'Подтверждайте только на странице, которую открыли сами. Никому не пересылайте ссылку для входа.',
    qr: 'Входите с телефона? Отсканируйте камерой',
    qrAria: 'QR-код ссылки на Telegram-бота',
    close: 'Закрыть',
    tooMany: 'Слишком много попыток. Повторите через несколько минут.',
    network: 'Ошибка связи. Проверьте интернет и попробуйте снова.',
  },
};
