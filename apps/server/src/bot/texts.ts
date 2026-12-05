import type { Lang } from '@marra/shared';

/**
 * Bot matnlari (Telegram HTML rejimi: faqat <b>, Markdown emas). Faqat o'zbekcha; emoji ishlatilmaydi.
 * Telegram cheklovlari: bot_description ≤ 512, bot_short_description ≤ 120, cmd_* ≤ 256,
 * invoice_title_* ≤ 32, invoice_desc_* ≤ 255 belgi (test/botTexts.test.ts tekshiradi).
 * Bu yerdagilar — standart matnlar: admin panel (Bot → Matnlar) ularni almashtira oladi (services/botContent.ts).
 */
const uz = {
  start:
    "Assalomu alaykum, {name}!\n\n<b>Marra</b> — SAT, IELTS va Milliy sertifikatga reja bilan tayyorlanish.\n\n• Darajangni aniqlaymiz\n• Imtihon sanasigacha kunlik reja tuzamiz\n• Mock testlar bilan natijani o'lchaymiz\n\nBoshlash uchun pastdagi tugmani bosing.",
  ask_phone:
    "Eslatma va to'lov cheklari to'g'ri yetib borishi uchun telefon raqamingizni yuboring. Pastdagi <b>«Raqamni yuborish»</b> tugmasini bosing.",
  ask_phone_required: "Davom etish uchun telefon raqamingizni yuboring — pastdagi <b>«Raqamni yuborish»</b> tugmasi.",
  btn_send_phone: 'Raqamni yuborish',
  btn_later: 'Keyinroq',
  phone_saved: 'Rahmat, raqamingiz saqlandi.',
  phone_later: "Mayli. Raqamni keyin /start orqali yuborishingiz mumkin.",
  phone_not_yours: "Faqat o'zingizning raqamingizni yuboring — pastdagi tugma orqali.",
  btn_open: "Marra'ni ochish",
  btn_premium: 'Pro olish',
  btn_subscribe: 'Pro olish',
  btn_result: "Natijani ko'rish",
  btn_pay: "To'lash",
  btn_premium_app: "Ilovada to'lash",
  menu_button: 'Marra',

  help:
    "<b>Yordam</b>\n\n/reja — bugungi vazifalar\n/pro — Pro obuna\n/yordam — savol va takliflar\n/paysupport — to'lov bo'yicha yordam\n\nIlovani ochish uchun pastdagi tugmani bosing.",
  support: "Savol yoki taklifingiz bo'lsa, yozing: @{username}",
  support_none: "Savol yoki taklifingiz bo'lsa, shu chatga yozing — tez orada javob beramiz.",
  paysupport:
    "To'lov bo'yicha savollar uchun: @{username}\n\nTo'lov raqamini (chek raqamini) va muammoni qisqacha yozing. Qaytarish tartibi — ommaviy ofertada.",
  paysupport_none: "To'lov bo'yicha savollar uchun shu chatga to'lov raqamini va muammoni yozing.",

  plan_head: '<b>Bugungi reja</b>',
  plan_item: '• {title} — {minutes} daqiqa',
  plan_empty: "Bugun reja bo'yicha vazifa yo'q. Dam oling yoki ilovada mashq qiling.",
  plan_no_goal: "Hali maqsad tanlanmagan. Ilovani oching — 2 daqiqada reja tuzamiz.",
  reminder_today: '<b>Bugungi reja</b>\n\n{list}\n\nJami: {minutes} daqiqa.',
  reminder_mock: "Bugun <b>{title}</b> — to'liq mock kuni. Taxminan {minutes} daqiqa vaqt ajrating.",
  reminder_exam_eve: "Ertaga <b>{exam}</b> imtihoni. Bugun yengil takrorlang va erta yoting. Omad!",
  ai_ready: '<b>{title}</b> bahosi tayyor: <b>{band}</b>.',

  premium_info:
    "<b>Marra Pro</b>\n\n• Imtihon sanasigacha to'liq reja\n• Cheksiz mock testlar\n• Har bir javobga izoh\n• IELTS Writing va Speaking — AI bahosi\n• To'liq statistika\n\nNarx: {monthly} / oy yoki {yearly} / yil.",
  premium_unavailable: "To'lov hozircha faqat ilova ichida. Pastdagi tugmani bosing.",
  invoice_ready: "{tier} uchun to'lov havolasi tayyor: {stars} Stars.",
  invoice_title_monthly: '{tier} — 1 oy',
  invoice_title_yearly: '{tier} — 1 yil',
  invoice_desc_pro: "Marra Pro: imtihon sanasigacha to'liq reja, cheksiz mock testlar, javob izohlari, AI baholash va statistika.",
  precheckout_error: "To'lovni tasdiqlab bo'lmadi. Ilovadan qayta urinib ko'ring.",
  payment_success: "To'lov qabul qilindi. <b>{tier}</b> {until} gacha faol.",
  payment_renewed: "Obuna uzaytirildi. <b>{tier}</b> {until} gacha faol.",
  refund_done: "To'lov qaytarildi. Pro muddati qisqartirildi.",
  premium_expiring: "Pro obunangiz {days} kundan keyin ({until}) tugaydi. Rejangiz to'liq ochiq qolishi uchun uzaytiring.",
  welcome_pro_ending: "Sovg'a Pro taxminan {hours} soatdan keyin tugaydi. Rejaning qolgan kunlari va mock testlar yopiladi — davom ettirish uchun Pro oling.",
  welcome_pro_granted: "Sizga <b>{days} kunlik Pro</b> sovg'a qilindi — barcha imkoniyatlarni sinab ko'ring.",

  cmd_start: 'Boshlash',
  cmd_reja: 'Bugungi vazifalar',
  cmd_pro: 'Pro obuna',
  cmd_yordam: 'Yordam',
  cmd_paysupport: "To'lov bo'yicha yordam",
  bot_description:
    "Marra — SAT, IELTS va Milliy sertifikatga reja bilan tayyorlanish. Darajangni aniqlaymiz, imtihon sanasigacha kunlik reja tuzamiz va mock testlar bilan natijani o'lchaymiz.",
  bot_short_description: "SAT, IELTS va Milliy sertifikatga reja bilan tayyorlan.",
  maintenance: "Texnik ishlar olib borilmoqda. Tez orada qaytamiz.",
  banned: 'Hisobingiz bloklangan.',
};

export type BotTextKey = keyof typeof uz;
/** To'lov kodi `Lang` bo'yicha so'raydi — barcha tillar uchun o'zbekcha matn. */
export const botTexts: Record<Lang, Record<BotTextKey, string>> = { uz, ru: uz, en: uz };
