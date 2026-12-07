import { MIN_AGE } from '@marra/shared';
import { settings } from './settings';
import { enabledProviders, planUzs } from './payments';
import { planStars } from './subscription';
import { config } from '../config';

/**
 * Ommaviy oferta va maxfiylik siyosati. DIQQAT: shablon matn — ishga tushirishdan oldin yurist tekshirsin.
 * To'lov va qaytarish shartlari Davra'dagi bilan bir xil (Payme kassasi shu shartlar bilan ro'yxatdan o'tgan).
 * .env: LEGAL_OPERATOR (YaTT/MChJ nomi, STIR), LEGAL_CONTACT (telefon, e-pochta yoki @username).
 */
const UPDATED = '2026-12-07';
/** Maxfiylik siyosati o'zgarmagan — o'z sanasi. */
const PRIVACY_UPDATED = '2026-12-05';
const PAY_NAMES: Record<string, string> = { click: 'Click', payme: 'Payme', uzum: 'Uzum Bank', stars: 'Telegram Stars' };
const sum = (n: number) => `${n.toLocaleString('ru-RU').replace(/ /g, ' ')} so'm`;

function contact(): string {
  const u = settings.str('app.supportUsername') || config.SUPPORT_USERNAME;
  return config.LEGAL_CONTACT || (u ? `@${u.replace(/^@/, '')}` : 'botdagi /yordam buyrug\'i');
}

/** Yandex Metrica hisoblagichi (admin sozlamasi): faqat raqam bo'lsa; aks holda — o'chiq. */
export function metricaId(): number | null {
  const v = settings.str('analytics.yandexMetrica').trim();
  return /^\d{4,12}$/.test(v) ? Number(v) : null;
}

function payList(): string[] {
  const on = enabledProviders();
  const list = (['payme', 'click', 'uzum', 'stars'] as const).filter((p) => on.includes(p)).map((p) => PAY_NAMES[p]);
  return list.length ? list : [PAY_NAMES.stars];
}

/** Bepul qism: qattiq paywall'da — faqat daraja testi; yumshoq rejimda — eski tekin reja. */
function freeTier(): string {
  return settings.bool('paywall.hard')
    ? "Bepul: daraja testi va uning qisqa xulosasi (kuchli va zaif tomonlar, birinchi hafta hajmi); qolgan bo'limlar Pro obuna bilan ochiladi."
    : "Tekin rejada daraja testi, rejaning birinchi kunlari va oyiga belgilangan miqdordagi mock test mavjud.";
}

function offer(): string {
  const operator = config.LEGAL_OPERATOR ? `Ijrochi: ${config.LEGAL_OPERATOR}.\n` : '';
  const local = enabledProviders().filter((p) => p !== 'stars');
  const m = local.length ? sum(planUzs('monthly')) : `${planStars('monthly')} Stars`;
  const y = local.length ? sum(planUzs('yearly')) : `${planStars('yearly')} Stars`;
  const renew = enabledProviders().includes('stars')
    ? `Telegram Stars orqali oylik obuna siz bekor qilmaguningizcha har 30 kunda avtomatik uzaytiriladi (Pro sahifasi → «Avtomatik uzaytirishni o'chirish» yoki Telegram sozlamalarida); yillik obuna${local.length ? " va so'mdagi to'lov" : ''} — bir martalik, avtomatik uzaytirilmaydi.`
    : "So'mdagi to'lov — bir martalik, avtomatik uzaytirilmaydi.";
  return `${operator}Oxirgi tahrir: ${UPDATED}.

1. Xizmat. PrepPoint — SAT, IELTS va CEFR Multilevel imtihonlariga tayyorlanish xizmati (veb-sayt va Telegram Mini App): daraja testi, sun'iy intellekt tuzadigan va har kecha yangilanadigan imtihon sanasigacha reja, kunlik topshiriqlar, mock testlar, AI ustoz va natijalar tahlili. ${freeTier()}

2. Pro obuna. Bir oy (30 kun): ${m}. Bir yil (365 kun): ${y}. ${renew} To'lov usullari: ${payList().join(', ')}. Amaldagi narxlar doim ilovadagi «Pro» sahifasida ko'rsatiladi. Pro tanlangan imtihon uchun yoqiladi va quyidagilarni ochadi: AI reja va kunlik topshiriqlar (lug'at, listening, test, speaking), mock testlar va javoblarga izohlar, AI ustoz, IELTS va CEFR Writing hamda Speaking uchun AI bahosi, to'liq statistika. Qo'shimcha imtihonga chegirma qo'llanishi mumkin.

3. Qaytarish. Obuna yoqilmagan yoki texnik xato bo'lgan bo'lsa, 14 kun ichida botda /paysupport ga yozing — pul siz to'lagan usulda qaytariladi (Stars — Telegram orqali, so'm — to'lov tizimi orqali). Obunadan foydalanilgandan keyin qaytarish alohida ko'rib chiqiladi. Qaytarilganda obuna muddati qisqartiriladi.

4. AI baholash. IELTS Writing va Speaking javoblariga sun'iy intellekt beradigan baho taxminiy va rasmiy imtihon natijasi o'rnini bosmaydi. Talaffuz bahosi ovozni matnga o'girish asosida taxminan beriladi.

5. Test materiallari. Ilovadagi savollar PrepPoint tomonidan tayyorlangan mashq materiallari; ular rasmiy SAT (College Board), IELTS (British Council, IDP, Cambridge) yoki DTM materiallari emas va bu tashkilotlar bilan bog'liq emas.

6. Foydalanish qoidalari. Foydalanuvchi ${MIN_AGE} yoshdan katta bo'lishi yoki ota-onasi roziligiga ega bo'lishi kerak. Hisobni boshqalarga berish, test materiallarini ko'chirib tarqatish, xizmatni buzishga urinish taqiqlanadi — bunday hollarda hisob bloklanishi mumkin.

7. Javobgarlik. PrepPoint imtihon natijasini kafolatlamaydi. Xizmat «borligicha» taqdim etiladi; texnik ishlar paytida vaqtincha ishlamasligi mumkin.

8. Aloqa: ${contact()}.`;
}

function privacy(): string {
  return `Oxirgi tahrir: ${PRIVACY_UPDATED}.

1. Qanday ma'lumot olamiz. Telegram ID, username, Telegram'dagi ism, telefon raqami (faqat botdagi «Raqamni yuborish» tugmasi orqali va faqat o'zingizniki; majburiy emas), tanlagan imtihon, maqsad va imtihon sanasi, test javoblari va natijalari, IELTS Speaking uchun yozgan ovozingiz, xaridlar haqidagi ma'lumot (tarif, summa, sana, to'lov identifikatori). Parolingiz va bank kartangiz ma'lumotlarini olmaymiz.

2. Nima uchun. Reja tuzish va moslashtirish, natijani hisoblash, botda eslatma yuborish, to'lovni tasdiqlash va qo'llab-quvvatlash uchun.

3. AI baholash. Pro foydalanuvchining IELTS Writing matni va Speaking ovozi (matnga o'girilgan holda) baholash uchun AI xizmatlariga (Anthropic, OpenAI) yuboriladi; ism va telefon raqamingiz yuborilmaydi.

4. Saqlash. Ma'lumotlar O'zbekiston Respublikasi hududidagi serverlarda saqlanadi. Analitika hodisalari 12 oy, to'lov ma'lumotlari qonun talab qilgan muddat saqlanadi.

5. Uzatish. Ma'lumotlarni sotmaymiz. To'lovlarni to'lov tizimlarining o'zi qayta ishlaydi (${payList().join(', ')}); karta ma'lumotlari ularning sahifasida kiritiladi va bizga kelmaydi. Ma'lumotlar faqat qonun talabi bilan davlat organlariga berilishi mumkin.

6. Huquqlaringiz. Ma'lumotlaringizni ko'rish, tuzatish yoki hisobni o'chirishni so'rash uchun yozing: ${contact()}.${metricaId() ? "\n\n7. Analitika. Saytning ochiq sahifalarida (bosh sahifa, imtihon sahifalari) tashriflar statistikasi uchun Yandex Metrica ishlatiladi: brauzeringizga cookie yoziladi; IP manzil, sahifa manzili, qaysi saytdan kelganingiz, qurilma turi va sahifadagi bosishlar yuboriladi. Ism, telefon va javoblaringiz yuborilmaydi; Telegram ilovasi ichida analitika yo'q." : ''}`;
}

export function legalDoc(doc: string): { title: string; body: string; updated: string } | null {
  if (doc === 'offer' || doc === 'terms') return { title: 'Ommaviy oferta', body: offer(), updated: UPDATED };
  if (doc === 'privacy') return { title: 'Maxfiylik siyosati', body: privacy(), updated: PRIVACY_UPDATED };
  return null;
}
