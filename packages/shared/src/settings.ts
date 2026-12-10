/**
 * Platforma sozlamalari — admin panel → «Sozlamalar» sahifasida o'zgartiriladi (settings jadvali).
 * Bazada yozuv bo'lmasa `default` (yoki .env dagi qiymat) ishlatiladi. Forma shu ro'yxatdan avtomatik quriladi.
 */

import type { PaidTier } from './constants';

/** `date` — «YYYY-MM-DD» (Toshkent vaqti) yoki bo'sh satr (cheklovsiz). */
export type SettingType = 'number' | 'boolean' | 'text' | 'secret' | 'date' | 'json';
export type SettingGroup = 'free' | 'welcome' | 'pricing' | 'stars' | 'click' | 'payme' | 'uzum' | 'ai' | 'bot' | 'legal' | 'app';

export interface SettingDef {
  key: string;
  group: SettingGroup;
  label: string;
  type: SettingType;
  default: number | boolean | string;
  min?: number;
  max?: number;
  help?: string;
  /** Narx maydoni: formada «Pro × oylik / yillik» jadvali bo'lib chiqadi. */
  price?: { tier: PaidTier; plan: 'monthly' | 'yearly' };
}

export const SETTING_GROUPS: { id: SettingGroup; title: string; hint?: string }[] = [
  { id: 'free', title: 'Tekin foydalanuvchi', hint: "Tekin: bitta yo'nalish va uning daraja testi (natijasi yopiq), kuniga bir nechta mashq testi (faqat to'g'ri / noto'g'ri), lug'at, kunlik savol, xatolar daftari (izohsiz). Pro: daraja testi natijasi, shaxsiy reja, ikkinchi yo'nalish, mocklar, javob izohlari, AI baholash, to'liq statistika." },
  { id: 'welcome', title: "Yangi foydalanuvchiga sovg'a Pro", hint: "Birinchi marta ro'yxatdan o'tgan (Mini App yoki bot /start) har bir foydalanuvchiga bir marta beriladi — qaytgan yoki qayta ro'yxatdan o'tganlarga berilmaydi. Mavjud obuna muddatiga qo'shiladi. Sanalar Toshkent vaqti bo'yicha, bo'sh — cheklovsiz." },
  { id: 'pricing', title: "Imtihon bo'yicha Pro va chegirma", hint: "Pro har bir imtihonga (SAT, IELTS, CEFR) alohida sotiladi: narx — quyidagi to'lov usullaridagi narx. Foydalanuvchi boshqa imtihon uchun Pro sotib olgan (qaytarilmagan) yoki boshqa imtihon Pro'si faol bo'lsa, keyingi imtihonga chegirma qo'llanadi. Shu imtihonni uzaytirish — to'liq narx. Avvalgi umumiy Pro (barcha imtihonlar) saqlanadi." },
  { id: 'stars', title: 'Telegram Stars', hint: 'Narxlar yulduzlarda (XTR). Oylik tarif — avtomatik uzayadigan Telegram obunasi, yillik — bir martalik xarid.' },
  { id: 'click', title: 'Click', hint: "Click merchant kabinetidan olinadi. Narxlar so'mda." },
  { id: 'payme', title: 'Payme', hint: "Payme Business kabinetidan olinadi. Hisob maydoni (account): order_id. Narxlar so'mda." },
  { id: 'uzum', title: 'Uzum Bank', hint: "Uzum Bank merchant API. Narxlar so'mda." },
  { id: 'ai', title: 'AI baholash (IELTS / CEFR Writing va Speaking)', hint: "Faqat Pro foydalanuvchilar uchun. Writing — Anthropic Claude, Speaking — avval ovoz matnga o'giriladi (OpenAI), keyin Claude baholaydi. Listening audiosi — OpenAI matn → ovoz. Oylik xarajat chegarasiga yetganda AI o'zi to'xtaydi va adminga xabar boradi." },
  { id: 'bot', title: 'Telegram bot', hint: "Bo'sh qoldirilsa .env dagi qiymat ishlatiladi. Token o'zgargach bot bir daqiqa ichida qayta ulanadi." },
  { id: 'legal', title: 'Huquqiy matnlar va baholash shkalasi' },
  { id: 'app', title: 'Ilova' },
];

/** Bitta to'lov usulining narxlari: Pro × oylik/yillik (Plus 2026-12 da olib tashlangan). */
function prices(group: 'stars' | 'click' | 'payme' | 'uzum', d: [number, number]): SettingDef[] {
  const stars = group === 'stars';
  const max = stars ? 100_000 : 1_000_000_000;
  const min = stars ? 1 : 1000;
  const mk = (plan: 'monthly' | 'yearly', def: number): SettingDef => ({
    key: priceKey(group, 'pro', plan),
    group,
    label: `Pro — ${plan === 'yearly' ? 'yillik' : 'oylik'} (${stars ? 'Stars' : "so'm"})`,
    type: 'number',
    default: def,
    min,
    max,
    price: { tier: 'pro', plan },
  });
  return [mk('monthly', d[0]), mk('yearly', d[1])];
}

export function priceKey(provider: 'stars' | 'click' | 'payme' | 'uzum', tier: PaidTier, plan: 'monthly' | 'yearly'): string {
  return `pay.${provider}.${tier}${plan === 'yearly' ? 'Yearly' : 'Monthly'}`;
}

const UZS: [number, number] = [29_000, 249_000];

export const SETTINGS: SettingDef[] = [

  { key: 'welcome.enabled', group: 'welcome', label: "Sovg'a Pro yoqilgan", type: 'boolean', default: false },
  { key: 'welcome.days', group: 'welcome', label: "Necha kunlik Pro (0 — o'chiq)", type: 'number', default: 2, min: 0, max: 60 },
  { key: 'welcome.startsAt', group: 'welcome', label: 'Aksiya boshlanishi (sana)', type: 'date', default: '', help: "Bo'sh — darhol" },
  { key: 'welcome.endsAt', group: 'welcome', label: 'Aksiya tugashi (sana, shu kun ham kiradi)', type: 'date', default: '', help: "Bo'sh — muddatsiz" },
  { key: 'welcome.reminder', group: 'welcome', label: 'Tugashidan ~12 soat oldin botda eslatma', type: 'boolean', default: true, help: "Sovg'a tugashini aytib, obuna bo'lishni taklif qiladi (faqat hali obuna bo'lmaganlarga)" },

  { key: 'pay.extraExamDiscountPct', group: 'pricing', label: "Qo'shimcha imtihon uchun chegirma (%)", type: 'number', default: 30, min: 0, max: 90, help: "0 — chegirmasiz. So'mdagi narx butun yuzlikkacha, Stars — butun songa yaxlitlanadi" },

  { key: 'pay.stars.enabled', group: 'stars', label: "Stars orqali to'lov yoqilgan", type: 'boolean', default: true },
  ...prices('stars', [250, 2000]),

  { key: 'pay.click.enabled', group: 'click', label: "Click orqali to'lov yoqilgan", type: 'boolean', default: false },
  ...prices('click', UZS),
  { key: 'pay.click.serviceId', group: 'click', label: 'Service ID', type: 'text', default: '' },
  { key: 'pay.click.merchantId', group: 'click', label: 'Merchant ID', type: 'text', default: '' },
  { key: 'pay.click.secretKey', group: 'click', label: 'Secret key', type: 'secret', default: '' },

  { key: 'pay.payme.enabled', group: 'payme', label: "Payme orqali to'lov yoqilgan", type: 'boolean', default: false },
  ...prices('payme', UZS),
  { key: 'pay.payme.merchantId', group: 'payme', label: 'Merchant ID (kassa ID)', type: 'text', default: '' },
  { key: 'pay.payme.key', group: 'payme', label: 'Kalit (key)', type: 'secret', default: '' },
  { key: 'pay.payme.test', group: 'payme', label: 'Test rejimi (test.paycom.uz)', type: 'boolean', default: false, help: "Yoqilganda «Kalit» maydoniga kassaning TEST kaliti yoziladi. Payme faqat quyidagi sinovchilarga ko'rinadi — test kartasi bilan hech kim tekin obuna ololmaydi" },
  { key: 'pay.payme.testers', group: 'payme', label: 'Test rejimi sinovchilari (Telegram ID)', type: 'text', default: '', help: "Vergul bilan. Bo'sh — test rejimida hech kim to'lay olmaydi" },
  { key: 'pay.payme.mxik', group: 'payme', label: 'Chek: MXIK (IKPU) kodi', type: 'text', default: '', help: "tasnif.soliq.uz dan, 17 raqam. MXIK va o'rov kodi to'ldirilsa, chek ma'lumotlari Payme'ga yuboriladi" },
  { key: 'pay.payme.packageCode', group: 'payme', label: "Chek: o'rov (package) kodi", type: 'text', default: '' },
  { key: 'pay.payme.vat', group: 'payme', label: 'Chek: QQS foizi', type: 'number', default: 0, min: 0, max: 100, help: "QQS to'lovchi bo'lmasangiz — 0" },

  { key: 'pay.uzum.enabled', group: 'uzum', label: "Uzum orqali to'lov yoqilgan", type: 'boolean', default: false },
  ...prices('uzum', UZS),
  { key: 'pay.uzum.serviceId', group: 'uzum', label: 'Service ID', type: 'text', default: '' },
  { key: 'pay.uzum.login', group: 'uzum', label: 'Webhook login', type: 'text', default: '' },
  { key: 'pay.uzum.password', group: 'uzum', label: 'Webhook parol', type: 'secret', default: '' },

  { key: 'free.mocksPerMonth', group: 'free', label: "Tekin: oyiga nechta to'liq mock", type: 'number', default: 0, min: 0, max: 30, help: "0 — mocklar faqat Pro" },
  { key: 'free.practicePerDay', group: 'free', label: 'Tekin: kuniga nechta mashq testi', type: 'number', default: 0, min: 0, max: 100, help: "Toshkent kuni bo'yicha. 2026-12-07 dan qattiq paywall — 0 (faqat yumshoq rejimda ishlaydi)" },
  { key: 'paywall.hard', group: 'free', label: 'Qattiq paywall: ilova faqat Pro bilan', type: 'boolean', default: true, help: "Pro'siz: onboarding, bepul daraja testi, to'lov, profil va yordam. O'chirilsa — eski yumshoq rejim" },
  { key: 'paywall.freeSummary', group: 'free', label: 'Bepul daraja testi: qisqa xulosa', type: 'boolean', default: true, help: "Pro'siz natijada taxminiy daraja oralig'i va eng zaif bitta mavzu ko'rinadi (sayt shuni va'da qiladi). O'chirilsa — natija butunlay yopiq" },
  { key: 'free.planDays', group: 'free', label: 'Tekin: rejaning necha kuni ochiq (ishlatilmaydi)', type: 'number', default: 7, min: 1, max: 30, help: "2026-12 dan shaxsiy reja to'liq Pro — bu qiymat hisobga olinmaydi" },

  { key: 'ai.enabled', group: 'ai', label: 'AI baholash yoqilgan', type: 'boolean', default: true },
  { key: 'coach.ai', group: 'ai', label: 'Murabbiy matnini AI yozadi', type: 'boolean', default: true, help: "O'chiq yoki kalit yo'q — shablon matn (reja baribir har kecha tuziladi)" },
  { key: 'tutor.chatPerDay', group: 'ai', label: 'AI ustoz chati: kuniga xabar', type: 'number', default: 30, min: 0, max: 500, help: "Foydalanuvchi bo'yicha, Toshkent kuni. 0 — chat o'chiq" },
  { key: 'tutor.monthlyBudgetUsd', group: 'ai', label: 'AI ustoz chati: oylik budjet ($)', type: 'number', default: 10, min: 0, max: 1000, help: "Tugasa — chat vaqtincha ishlamaydi. Murabbiy va baholash budjetiga tegmaydi" },
  { key: 'tutor.voices', group: 'ai', label: 'AI ustoz ovozi (JSON: uslub → ovoz)', type: 'json', default: '{"friend":"coral","strict":"onyx","coach":"nova"}', help: "Ovozli rejim: friend — do'stona, strict — qattiqqo'l, coach — murabbiy. OpenAI kaliti va TTS modeli yuqoridan. Ovozlar: alloy, ash, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse" },
  { key: 'coach.model', group: 'ai', label: 'Murabbiy matni modeli', type: 'text', default: 'claude-haiku-5-5', help: "Arzon model yetarli (2–3 gap). Baholash modelidan alohida" },
  { key: 'coach.monthlyBudgetUsd', group: 'ai', label: 'Murabbiy matni: oylik budjet ($)', type: 'number', default: 5, min: 0, max: 1000, help: "Tugasa — shablon matn. Writing/Speaking baholash budjetiga tegmaydi" },
  { key: 'ai.anthropicKey', group: 'ai', label: 'Anthropic API kaliti', type: 'secret', default: '', help: 'console.anthropic.com → API keys' },
  { key: 'ai.model', group: 'ai', label: 'Claude modeli', type: 'text', default: 'claude-opus-5-5', help: 'Arzonroq: claude-sonnet-5-5 ($2 / $10 1M token uchun); standart Opus 5.5 — $4 / $20' },
  { key: 'ai.sttKey', group: 'ai', label: "OpenAI API kaliti (ovozni matnga o'girish)", type: 'secret', default: '', help: "Bo'sh bo'lsa Speaking baholanmaydi" },
  { key: 'ai.sttModel', group: 'ai', label: 'Ovoz → matn modeli', type: 'text', default: 'gpt-4o-mini-transcribe' },
  { key: 'ai.ttsModel', group: 'ai', label: 'Matn → ovoz modeli (Listening audiosi)', type: 'text', default: 'gpt-4o-mini-tts', help: "OpenAI kaliti yuqoridagi «OpenAI API kaliti» dan olinadi" },
  { key: 'ai.ttsVoices', group: 'ai', label: "Listening ovozlari (JSON: so'zlovchi → ovoz)", type: 'json', default: '{"NARRATOR":"alloy","A":"coral","B":"onyx","C":"sage","D":"ash","M":"echo","W":"nova"}', help: "Transkriptdagi «A: …», «B: …», «NARRATOR: …» qatorlari. Ovozlar: alloy, ash, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse" },
  { key: 'ai.dailyLimit', group: 'ai', label: 'Bir foydalanuvchiga kuniga nechta baholash', type: 'number', default: 5, min: 0, max: 100 },
  { key: 'ai.monthlyBudgetUsd', group: 'ai', label: 'Oylik xarajat chegarasi (AQSh dollari)', type: 'number', default: 30, min: 0, max: 100_000 },
  { key: 'ai.speakingPerDay', group: 'ai', label: 'AI Speaking imtihoni: kuniga nechta (Pro)', type: 'number', default: 2, min: 0, max: 20, help: "Taxminiy xarajat (Opus 5.5): IELTS ~$0.3–0.6, CEFR ~$0.2–0.4 bitta imtihonga" },
  { key: 'ai.examinerModel', group: 'ai', label: 'AI imtihonchi modeli (savol berish)', type: 'text', default: '', help: "Bo'sh — «Claude modeli». Tezroq javob uchun: claude-sonnet-5-5. Yakuniy baho doim «Claude modeli» bilan" },

  { key: 'bot.token', group: 'bot', label: 'Bot token', type: 'secret', default: '', help: '@BotFather bergan token' },
  { key: 'bot.username', group: 'bot', label: 'Bot username (@ belgisiz)', type: 'text', default: '' },
  { key: 'bot.miniAppShortName', group: 'bot', label: 'Mini App qisqa nomi', type: 'text', default: '', help: 't.me/<bot>/<qisqa nom> havolasidagi nom' },

  { key: 'bot.requirePhone', group: 'bot', label: 'Telefon raqami majburiy', type: 'boolean', default: false, help: "Yoqilsa — raqam yubormagan foydalanuvchi uchun bot ilovani ochish tugmasini bermaydi" },
  { key: 'bot.reminderDefault', group: 'bot', label: 'Eslatma soati (standart, HH:MM)', type: 'text', default: '19:00' },
  { key: 'bot.dailyChannel', group: 'bot', label: 'Kunlik savol kanali (@kanal yoki -100… id)', type: 'text', default: '', help: "Bo'sh — o'chiq. Bot kanalga admin qilib qo'shilishi kerak" },
  { key: 'bot.dailyTime', group: 'bot', label: 'Kunlik savol vaqti (HH:MM, Toshkent)', type: 'text', default: '09:00' },
  { key: 'bot.weeklyReport', group: 'bot', label: 'Yakshanba kuni haftalik hisobot', type: 'boolean', default: true },
  { key: 'bot.supportChatId', group: 'bot', label: "Murojaatlar chati (guruh id yoki @username)", type: 'text', default: '', help: "Bo'sh — o'chiq. Foydalanuvchilarning yangi murojaatlari shu chatga yuboriladi; xabarga «reply» qilib javob berish mumkin. Bot guruhga qo'shilishi kerak. Guruh id: -100… yoki -…" },
  { key: 'referral.enabled', group: 'app', label: "Do'stni taklif qilish yoqilgan", type: 'boolean', default: true },
  { key: 'referral.days', group: 'app', label: "Taklif uchun Pro kunlari (ikkalasiga)", type: 'number', default: 3, min: 0, max: 30 },
  { key: 'referral.monthlyCap', group: 'app', label: "Taklif qiluvchiga oyiga ko'pi bilan nechta mukofot", type: 'number', default: 10, min: 0, max: 1000, help: "Cheksiz akkaunt ochib Pro yig'ishning oldini oladi. Taklif qilingan do'st baribir mukofot oladi" },
  { key: 'ai.tutorDailyLimit', group: 'ai', label: "AI ustoz: kuniga nechta tushuntirish (Pro)", type: 'number', default: 20, min: 0, max: 200 },
  { key: 'ai.tutorModel', group: 'ai', label: "AI ustoz tushuntirishi modeli", type: 'text', default: 'claude-sonnet-5-5', help: "«Nega xato?» javobi oqim bilan (so'zma-so'z) chiqadi. Tez va arzon: claude-haiku-5-5; eng sifatli: claude-opus-5-5" },
  { key: 'ai.questionGen', group: 'ai', label: "Smart mashq: AI yangi savollar yozadi", type: 'boolean', default: true, help: "O'quvchi xato qilgan mavzularda bazadagi savollarga o'xshash yangi savollar yoziladi (mustaqil tekshiruvdan o'tganlari qo'shiladi). O'chiq yoki kalit yo'q — faqat bazadagi savollar" },
  { key: 'ai.questionGenPerDay', group: 'ai', label: "Smart mashq: bir foydalanuvchi uchun kuniga nechta AI savol to'plami", type: 'number', default: 2, min: 0, max: 20, help: "Har to'plam — 4 ta savol (~$0.05–0.10, «Claude modeli» bilan). Savollar umumiy bazaga tushadi" },

  { key: 'milliy.grades', group: 'legal', label: 'Milliy sertifikat darajalari (JSON)', type: 'json', default: '[{"grade":"A+","min":70},{"grade":"A","min":65},{"grade":"B+","min":60},{"grade":"B","min":55},{"grade":"C+","min":50},{"grade":"C","min":46}]', help: 'Ball chegaralari (75 ballik shkala, taxminiy ball). Tartib: yuqoridan pastga' },

  { key: 'app.maintenance', group: 'app', label: 'Texnik ishlar rejimi (ilova yopiq)', type: 'boolean', default: false },
  { key: 'app.maintenanceText', group: 'app', label: 'Texnik ishlar matni', type: 'text', default: "Texnik ishlar olib borilmoqda. Tez orada qaytamiz!", help: "Ochiq turgan ilovalarda ham bir daqiqa ichida ko'rinadi" },
  { key: 'app.maintenanceExemptIds', group: 'app', label: 'Texnik ishlar paytida kira oladigan Telegram ID lar', type: 'text', default: '', help: "Sinab ko'rish uchun: raqamli Telegram ID lar, vergul bilan" },
  { key: 'app.supportUsername', group: 'app', label: "Qo'llab-quvvatlash akkaunti (@ belgisiz)", type: 'text', default: '' },
  { key: 'analytics.yandexMetrica', group: 'app', label: 'Yandex Metrica hisoblagich ID', type: 'text', default: '', help: "Faqat raqam (metrika.yandex.ru → hisoblagich). Bo'sh — analitika o'chiq. Faqat saytning ochiq sahifalarida ishlaydi (Telegram ilovasi ichida emas); maxfiylik siyosatiga izoh o'zi qo'shiladi" },
];

export const SETTING_BY_KEY: Record<string, SettingDef> = Object.fromEntries(SETTINGS.map((s) => [s.key, s]));

/** Admin panelga qaytadigan qiymat: sir bo'lsa faqat o'rnatilgan-o'rnatilmagani va oxirgi 4 belgisi. */
export interface AdminSettingValue {
  key: string;
  value: number | boolean | string;
  /** Bazada saqlanganmi (aks holda standart/.env). */
  overridden: boolean;
  /** type=secret: qiymat bor-yo'qligi; `value` — niqoblangan. */
  hasSecret?: boolean;
}
export interface AdminSettingsRes {
  values: AdminSettingValue[];
  /** To'lov tizimlari uchun tashqi manzil (webhook URL larni ko'rsatish uchun). */
  publicApiUrl: string;
  /** Bot holati: token bor-yo'qligi va Telegram qaytargan username (token to'g'riligini ko'rsatadi). */
  bot?: { configured: boolean; username: string | null; error: string | null };
}
export interface UpdateSettingsReq {
  /** key → qiymat; null — standartga qaytarish. Sir maydon bo'sh satr bo'lsa o'zgarmaydi. */
  values: Record<string, number | boolean | string | null>;
}

/** «500, 300, 200» → [500, 300, 200]. Noto'g'ri bo'lsa `null`. */
export function parseNumberList(raw: string, max = 50): number[] | null {
  const parts = String(raw ?? '')
    .split(/[,;\s]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > max) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,7}$/.test(p)) return null;
    out.push(Number(p));
  }
  return out;
}

/** «2026-12-01» → shu kunning Toshkent vaqti bilan 00:00 (UTC+5). Noto'g'ri yoki bo'sh — null. */
export function tashkentDayStart(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd ?? '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - 5 * 3600_000);
  // 2026-02-30 kabi mavjud bo'lmagan sana JS da keyingi oyga o'tib ketadi — rad etiladi
  return Number.isNaN(d.getTime()) || new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10) !== m[0] ? null : d;
}

