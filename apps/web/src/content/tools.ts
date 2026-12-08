import type { GuideLang, ToolMeta } from './types';

/** Bepul kalkulyatorlar (meta). Sahifa komponentlari — screens/tools/. Yo'l: toolPath(). */
export const TOOLS: ToolMeta[] = [
  {
    id: 'ielts-band',
    lang: 'uz',
    exam: 'ielts',
    title: 'IELTS band kalkulyatori — overall ballni hisoblash | PrepPoint',
    description: "IELTS overall band kalkulyatori: Listening, Reading, Writing va Speaking ballaridan umumiy bandni rasmiy yaxlitlash qoidasi bilan hisoblang. To'g'ri javoblar sonini bandga o'tkazish ham bor.",
    h1: 'IELTS band kalkulyatori',
    lead: "To'rt bo'lim ballini kiriting — overall band rasmiy qoida bo'yicha yaxlitlanadi. Listening va Reading uchun to'g'ri javoblar sonidan ham hisoblash mumkin.",
  },
  {
    id: 'sat-ball',
    lang: 'uz',
    exam: 'sat',
    title: 'SAT ball kalkulyatori — Digital SAT taxminiy natija | PrepPoint',
    description: "Digital SAT ball kalkulyatori: Reading & Writing va Math bo'yicha to'g'ri javoblar sonidan 400–1600 shkalada taxminiy natijani bilib oling. Maqsad ball uchun nechta savol kerakligini ko'ring.",
    h1: 'SAT ball kalkulyatori',
    lead: "Har bo'limda nechta savolga to'g'ri javob berganingizni kiriting — 400–1600 shkalada taxminiy ball chiqadi. Digital SAT adaptiv bo'lgani uchun natija taxminiy.",
  },
  {
    id: 'cefr-ball',
    lang: 'uz',
    exam: 'cefr',
    title: 'CEFR Multilevel ball kalkulyatori — B1, B2, C1 darajasi | PrepPoint',
    description: "CEFR Multilevel (milliy sertifikat, ingliz tili) ball kalkulyatori: to'rt bo'lim ballidan umumiy natija va darajangizni (B1, B2, C1) bilib oling.",
    h1: 'CEFR Multilevel ball kalkulyatori',
    lead: "Listening, Reading, Writing va Speaking ballarini kiriting — umumiy natija va CEFR darajasi chiqadi.",
  },
  {
    id: 'ielts-band',
    lang: 'ru',
    exam: 'ielts',
    title: 'Калькулятор баллов IELTS — расчёт overall band | PrepPoint',
    description: 'Калькулятор IELTS: рассчитайте overall band по баллам Listening, Reading, Writing и Speaking с официальным правилом округления. Перевод правильных ответов в баллы тоже есть.',
    h1: 'Калькулятор баллов IELTS',
    lead: 'Введите баллы за четыре части — overall band округлится по официальному правилу. Для Listening и Reading можно считать по числу правильных ответов.',
  },
  {
    id: 'sat-ball',
    lang: 'ru',
    exam: 'sat',
    title: 'Калькулятор баллов SAT — примерный результат Digital SAT | PrepPoint',
    description: 'Калькулятор Digital SAT: узнайте примерный балл по шкале 400–1600 по числу правильных ответов в Reading & Writing и Math. Посмотрите, сколько ответов нужно для целевого балла.',
    h1: 'Калькулятор баллов SAT',
    lead: 'Введите, сколько вопросов в каждом разделе вы решили верно, — получите примерный балл по шкале 400–1600. Digital SAT адаптивный, поэтому результат приблизительный.',
  },
  {
    id: 'cefr-ball',
    lang: 'ru',
    exam: 'cefr',
    title: 'Калькулятор баллов CEFR Multilevel — уровень B1, B2, C1 | PrepPoint',
    description: 'Калькулятор CEFR Multilevel (национальный сертификат по английскому): общий балл по четырём частям и ваш уровень — B1, B2 или C1.',
    h1: 'Калькулятор баллов CEFR Multilevel',
    lead: 'Введите баллы Listening, Reading, Writing и Speaking — получите общий результат и уровень CEFR.',
  },
];

export const toolPath = (t: Pick<ToolMeta, 'id' | 'lang'>) => (t.lang === 'ru' ? `/ru/kalkulyator/${t.id}` : `/kalkulyator/${t.id}`);
export const getTool = (lang: GuideLang, id: string) => TOOLS.find((t) => t.lang === lang && t.id === id);
