/**
 * Ochiq sahifalar matni: o'zbekcha (asosiy, `/`) va ruscha (`/ru`). Imtihon sahifalari (`/sat` …) faqat o'zbekcha.
 * Narx, to'lov usullari va bot nomi /api/config dan keladi — shuning uchun ba'zi matnlar funksiya.
 * Bosh sahifa bo'limlari: hero (jonli smart mashq namunasi), uch qadam, moslashuv yo'li, imtihonlar, narxlar,
 * savollar, yakuniy chaqiriq. Namunadagi savollar (inglizcha) — landing/SmartDemo.tsx.
 */
export type Lang = 'uz' | 'ru';

export interface PayInfo {
  methods: string[];
  stars: boolean;
}

/** AI qismlari (/api/config → ai): kalit yo'q bo'lsa landing «tez orada» deb belgilaydi. */
export type AiKey = 'tutor' | 'writing' | 'speaking';

/** Moslashuv yo'lidagi bekat: [sarlavha, matn]. */
type Stop = [string, string];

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
    /** Sarlavha uch bo'lakda: [oldin, marker ostidagi so'zlar, keyin]. */
    head: [string, string, string];
    lead: string;
    tg: string;
    browser: string;
    small: string;
  };
  /** Hero'dagi jonli smart mashq namunasi (interfeys matni; savollar inglizcha). */
  demo: {
    aria: string;
    note: string;
    levels: [string, string, string];
    levelAria: (name: string) => string;
    progress: (i: number, n: number) => string;
    idle: string;
    right: string;
    wrong: string;
    answerIs: (letter: string) => string;
    harder: string;
    easier: string;
    stayTop: string;
    stayLow: string;
    next: string;
    finish: string;
    result: (correct: number, n: number) => string;
    resultP: string;
    reached: string;
    cta: string;
    again: string;
  };
  steps: { title: string; items: [string, string][] };
  adapt: {
    title: string;
    p: string;
    today: string;
    smart: Stop;
    mastery: string;
    sample: string;
    mistakes: Stop;
    days: string;
    nur: Stop;
    graded: Stop;
    mock: Stop;
    exam: Stop;
  };
  exams: {
    title: string;
    /** [rang klassi, nom, shkala, izoh, havola, havola matni] */
    items: [string, string, string, string, string, string][];
  };
  pricing: {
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
  faq: { title: string; items: (o: PayInfo & { bot: string }) => [string, string][] };
  final: { title: string; p: string };
  foot: {
    brand: string;
    product: string;
    productLinks: [string, string][];
    contact: string;
    bot: string;
    support: string;
    /** O'quv markazlari uchun hamkorlik — botdagi murojaat havolasi. */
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
    ['imkoniyatlar', 'Imkoniyatlar'],
    ['imtihonlar', 'Imtihonlar'],
    ['narxlar', 'Narxlar'],
    ['savollar', 'Savollar'],
  ],
  login: 'Kirish',
  toApp: "Ilovaga o'tish",
  langSwitch: { href: '/ru', label: 'RU', aria: 'Русская версия' },
  hero: {
    head: ['Imtihonga har kuni ', '20 daqiqa', '. Qolganini reja hal qiladi.'],
    lead: "PrepPoint SAT, IELTS va CEFR Multilevel'ga tayyorlaydi: darajangizni aniqlaydi, imtihon kunigacha reja tuzadi va har kuni darajangizga mos qisqa mashq beradi.",
    tg: "Telegram'da boshlash",
    browser: 'Brauzerda kirish',
    small: 'Daraja testi bepul, 25–30 daqiqa. Parol kerak emas.',
  },
  demo: {
    aria: 'Smart mashq namunasi: uchta savolga javob bering',
    note: "Bu rasm emas. Javob berib ko'ring.",
    levels: ['Oson', "O'rta", 'Qiyin'],
    levelAria: (name) => `Qiyinlik: ${name}`,
    progress: (i, n) => `Savol ${i} / ${n}`,
    idle: 'Javobni tanlang. Xato qilsangiz, Nur tushuntiradi.',
    right: "To'g'ri",
    wrong: 'Xato',
    answerIs: (letter) => `To'g'ri javob: ${letter}.`,
    harder: 'Keyingi savol qiyinroq',
    easier: 'Keyingi savol osonroq',
    stayTop: 'Qiyin darajada qolasiz',
    stayLow: 'Oson darajada qolasiz',
    next: 'Davom etish',
    finish: "Natijani ko'rish",
    result: (correct, n) => `${n} tadan ${correct} tasi to'g'ri`,
    resultP: "Ilovada mashq shunday davom etadi: daraja har javobdan keyin sizga moslashadi, xato qilgan savollaringiz esa «Xatolarim»da qaytadi.",
    reached: 'Darajangiz',
    cta: 'Daraja testini boshlash',
    again: 'Qaytadan yechish',
  },
  steps: {
    title: 'Qanday ishlaydi',
    items: [
      ['Daraja testi', "25–30 daqiqada qaysi mavzu kuchli, qaysi biri zaif ekanini aniqlaymiz. Bepul."],
      ['Shaxsiy reja', "Pro bilan reja imtihon sanangizgacha tuziladi va har kecha natijangizga qarab yangilanadi."],
      ['Har kuni qisqa smart mashq', "Kuniga 20 daqiqadan 90 daqiqagacha, o'zingiz tanlaysiz. Savollar darajangizga moslashadi, har javobga darhol izoh beriladi."],
    ],
  },
  adapt: {
    title: "Reja siz bilan birga o'zgaradi",
    p: 'Har bir javobingiz hisobga olinadi: mashq har savoldan keyin moslashadi, reja esa har kecha qayta tuziladi.',
    today: 'Bugun',
    smart: ['Savollar darajangizga moslashadi', "To'g'ri javobdan keyin savol qiyinlashadi, xatodan keyin osonlashadi. Zaif mavzuga ko'proq vaqt ajratiladi."],
    mastery: "Mavzu o'zlashtirishi",
    sample: 'namuna',
    mistakes: ['Xatolar «Xatolarim»ga tushadi', "Xato qilgan savolingiz 1, 3, 7, 14 va 30 kundan keyin qaytadi, to'g'ri yechmaguningizcha."],
    days: 'kun',
    nur: ['Nur xatoni tushuntiradi', "AI ustoz Nur nega xato bo'lganini sodda tilda aytadi va shu darajada yangi savol yozib beradi."],
    graded: ["Writing va Speaking'ni AI baholaydi", "Inshoingiz va og'zaki javobingiz rasmiy mezonlar bo'yicha taxminiy ball va izoh oladi."],
    mock: ["To'liq mock testlar", "Rasmiy tuzilma va vaqt bilan. Reja ularni imtihonga yaqin kunlarga o'zi qo'yadi."],
    exam: ['Imtihon kuni', 'Reja aynan shu sanagacha tuzilgan.'],
  },
  exams: {
    title: 'Qaysi imtihonga tayyorlanasiz?',
    items: [
      ['sat', 'SAT', '400–1600 ball', 'Reading & Writing va Math', '/sat', 'SAT formati va rejasi'],
      ['ielts', 'IELTS', 'Band 0–9', 'Academic va General Training', '/ielts', 'IELTS formati va rejasi'],
      ['cefr', 'CEFR Multilevel', 'B1, B2, C1', 'Milliy sertifikat, 0–75 ball', '/cefr', 'CEFR formati va rejasi'],
    ],
  },
  pricing: {
    title: 'Daraja testi bepul. Reja Pro bilan.',
    p: "Narx bitta imtihon uchun, so'mda. Daraja testidan so'ng natijangizni ko'rib, keyin qaror qilasiz.",
    freeName: 'Daraja testi',
    freePrice: "0 so'm",
    freeSub: "ro'yxatdan o'tib, darhol",
    freeList: ['SAT, IELTS yoki CEFR: 25–30 daqiqa', 'Kuchli va zaif tomonlaringiz xulosasi', 'Birinchi haftada nima qilishingiz'],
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
    title: "Ko'p so'raladigan savollar",
    items: ({ bot, methods, stars }) => [
      ['Bepul nima bor?', 'Daraja testi va uning xulosasi: qaysi mavzular kuchli, qaysilari zaif va birinchi haftada nima qilasiz. AI reja, kunlik topshiriqlar, mock testlar va Ustoz Nur — Pro bilan ochiladi.'],
      ['AI reja qanday tuziladi?', "Har bir javobingizdan mavzular bo'yicha darajangiz hisoblanadi. Har kecha AI keyingi kunlarni qayta tuzadi: zaif mavzuga ko'proq mashq, kuchliga takrorlash, imtihonga yaqin — mock testlar. Har vazifada nega berilgani yozilgan."],
      ["Kunni o'tkazib yuborsam nima bo'ladi?", "Bajarilmagan mashqlar keyingi kunlarga taqsimlanadi va reja qayta hisoblanadi. Bot eslatma yuboradi; o'quv markaziga a'zo bo'lsangiz, markaz ham ko'radi."],
      ['Saytga qanday kiraman? Parol kerakmi?', `Parol yo'q. «Kirish»ni bosing — Telegram'da @${bot} ochiladi, qurilmangizni tekshirib «Tasdiqlash»ni bosasiz va sayt o'zi kiradi. Kompyuterda QR kodni telefon bilan skanerlash ham mumkin. Xuddi shu hisob Telegram ichida ham ishlaydi.`],
      ["Qanday to'lash mumkin? Pul qaytariladimi?", `${methods.length ? `${list(methods)} orqali so'mda` : "Mahalliy to'lov tizimlari orqali so'mda"}${stars ? ', Telegram ichida esa Telegram Stars bilan ham' : ''}. Pro bir necha soniyada yoqiladi. Obuna yoqilmasa yoki texnik xato bo'lsa, 14 kun ichida botdagi /paysupport'ga yozing — pul siz to'lagan usulda qaytariladi.`],
      ["O'quv markazlari uchun ham bormi?", "Ha. O'quvchilar ilovada markazga qo'shiladi; markaz panelida har birining rejasi va orqada qolganlar ko'rinadi; 3+ kun dars qilmaganlar bo'lsa, har kuni ertalab Telegram'da xabar keladi. Hamkorlik uchun sahifa pastidagi «O'quv markazlari uchun» havolasi orqali yozing."],
    ],
  },
  final: { title: 'Bugun boshlang. Daraja testi bepul.', p: '25–30 daqiqada qaysi mavzu kuchli, qaysi biri zaif ekanini bilib olasiz.' },
  foot: {
    brand: "SAT, IELTS va CEFR Multilevel'ga AI reja bilan tayyorgarlik — brauzerda va Telegram'da.",
    product: 'Mahsulot',
    productLinks: [
      ['qanday', 'Qanday ishlaydi'],
      ['imkoniyatlar', 'Imkoniyatlar'],
      ['narxlar', 'Narxlar'],
      ['savollar', 'Savollar'],
    ],
    contact: 'Aloqa',
    bot: 'Telegram bot',
    support: "Qo'llab-quvvatlash",
    centers: "O'quv markazlari uchun",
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
    ['imkoniyatlar', 'Возможности'],
    ['imtihonlar', 'Экзамены'],
    ['narxlar', 'Цены'],
    ['savollar', 'Вопросы'],
  ],
  login: 'Войти',
  toApp: 'Открыть приложение',
  langSwitch: { href: '/', label: 'UZ', aria: "O'zbekcha versiya" },
  hero: {
    head: ['К экзамену по ', '20 минут', ' в день. Остальное решит план.'],
    lead: 'PrepPoint готовит к SAT, IELTS и CEFR Multilevel: определяет ваш уровень, строит план до дня экзамена и каждый день даёт короткую тренировку по вашему уровню.',
    tg: 'Начать в Telegram',
    browser: 'Войти в браузере',
    small: 'Тест уровня бесплатный, 25–30 минут. Пароль не нужен.',
  },
  demo: {
    aria: 'Пример умной тренировки: ответьте на три вопроса',
    note: 'Это не картинка. Попробуйте ответить.',
    levels: ['Легко', 'Средне', 'Сложно'],
    levelAria: (name) => `Сложность: ${name}`,
    progress: (i, n) => `Вопрос ${i} из ${n}`,
    idle: 'Выберите ответ. Ошибётесь — Нур объяснит.',
    right: 'Верно',
    wrong: 'Неверно',
    answerIs: (letter) => `Правильный ответ: ${letter}.`,
    harder: 'Следующий вопрос сложнее',
    easier: 'Следующий вопрос легче',
    stayTop: 'Остаётесь на сложном уровне',
    stayLow: 'Остаётесь на лёгком уровне',
    next: 'Продолжить',
    finish: 'Посмотреть результат',
    result: (correct, n) => `Верно ${correct} из ${n}`,
    resultP: 'В приложении тренировка идёт так же: уровень подстраивается после каждого ответа, а вопросы с ошибками возвращаются в разделе «Xatolarim» («Мои ошибки»).',
    reached: 'Ваш уровень',
    cta: 'Начать тест уровня',
    again: 'Пройти ещё раз',
  },
  steps: {
    title: 'Как это работает',
    items: [
      ['Тест уровня', 'За 25–30 минут узнаем, какие темы сильные, а какие слабые. Бесплатно.'],
      ['Личный план', 'С Pro план строится до даты вашего экзамена и обновляется каждую ночь по вашим результатам.'],
      ['Короткая умная тренировка каждый день', 'От 20 до 90 минут в день, на ваш выбор. Вопросы подстраиваются под ваш уровень, к каждому ответу сразу есть разбор.'],
    ],
  },
  adapt: {
    title: 'План меняется вместе с вами',
    p: 'Учитывается каждый ответ: тренировка подстраивается после каждого вопроса, а план перестраивается каждую ночь.',
    today: 'Сегодня',
    smart: ['Вопросы подстраиваются под ваш уровень', 'После верного ответа вопрос сложнее, после ошибки легче. На слабые темы уходит больше времени.'],
    mastery: 'Освоение темы',
    sample: 'пример',
    mistakes: ['Ошибки попадают в «Xatolarim»', 'Вопрос с ошибкой вернётся через 1, 3, 7, 14 и 30 дней, пока вы не решите его верно.'],
    days: 'дн.',
    nur: ['Нур объясняет ошибку', 'AI-наставник Нур простыми словами объясняет, почему ответ неверный, и пишет новый вопрос вашего уровня.'],
    graded: ['Writing и Speaking оценивает AI', 'Эссе и устный ответ получают примерный балл по официальным критериям и разбор.'],
    mock: ['Полные пробные тесты', 'С официальной структурой и временем. Ближе к экзамену план сам ставит их в расписание.'],
    exam: ['День экзамена', 'План построен ровно до этой даты.'],
  },
  exams: {
    title: 'К какому экзамену вы готовитесь?',
    items: [
      ['sat', 'SAT', '400–1600 баллов', 'Reading & Writing и Math', '/ru/guide/kak-podgotovitsya-k-sat', 'Как готовиться к SAT'],
      ['ielts', 'IELTS', 'Band 0–9', 'Academic и General Training', '/ru/guide/kak-podgotovitsya-k-ielts', 'Как готовиться к IELTS'],
      ['cefr', 'CEFR Multilevel', 'B1, B2, C1', 'Национальный сертификат, 0–75 баллов', '/ru/guide/cefr-multilevel-chto-eto', 'Что такое CEFR Multilevel'],
    ],
  },
  pricing: {
    title: 'Тест уровня бесплатно. План с Pro.',
    p: 'Цена за один экзамен, в сумах. Сначала посмотрите результат теста уровня — потом решите.',
    freeName: 'Тест уровня',
    freePrice: '0 сум',
    freeSub: 'после регистрации, сразу',
    freeList: ['SAT, IELTS или CEFR: 25–30 минут', 'Итог: сильные и слабые стороны', 'Что вы будете делать в первую неделю'],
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
    title: 'Частые вопросы',
    items: ({ bot, methods, stars }) => [
      ['Что бесплатно?', 'Тест уровня и его итог: какие темы сильные, какие слабые и что вы будете делать в первую неделю. AI-план, ежедневные задания, пробные тесты и Устоз Нур открываются с Pro.'],
      ['Как строится AI-план?', 'По каждому ответу считается ваш уровень по темам. Каждую ночь AI перестраивает следующие дни: больше практики по слабым темам, повторение сильных, ближе к экзамену — пробные тесты. У каждого задания указано, зачем оно.'],
      ['Что будет, если пропустить день?', 'Невыполненные задания распределяются на следующие дни, план пересчитывается. Бот пришлёт напоминание; если вы учитесь в учебном центре, центр тоже это увидит.'],
      ['На каком языке приложение?', 'Интерфейс приложения и бот — на узбекском языке. Задания SAT и IELTS — на английском, как на настоящем экзамене.'],
      ['Как войти? Нужен пароль?', `Пароль не нужен. Нажмите «Войти» — в Telegram откроется @${bot}, проверьте устройство и нажмите «Tasdiqlash» — вход выполнится автоматически. На компьютере можно отсканировать QR-код телефоном. Тот же аккаунт работает и внутри Telegram.`],
      ['Как оплатить? Можно вернуть деньги?', `${methods.length ? `${list(methods)} — в сумах` : 'Местными платёжными системами в сумах'}${stars ? ', внутри Telegram — также Telegram Stars' : ''}. Pro включается за несколько секунд. Если подписка не включилась или произошла техническая ошибка, напишите в /paysupport в боте в течение 14 дней — вернём деньги тем же способом.`],
    ],
  },
  final: { title: 'Начните сегодня. Тест уровня бесплатный.', p: 'За 25–30 минут узнаете, какие темы сильные, а какие слабые.' },
  foot: {
    brand: 'Подготовка к SAT, IELTS и CEFR Multilevel по AI-плану — в браузере и Telegram.',
    product: 'Продукт',
    productLinks: [
      ['qanday', 'Как это работает'],
      ['imkoniyatlar', 'Возможности'],
      ['narxlar', 'Цены'],
      ['savollar', 'Вопросы'],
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
