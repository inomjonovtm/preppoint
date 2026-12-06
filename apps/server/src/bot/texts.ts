import type { Lang } from '@marra/shared';

/**
 * Bot matnlari (Telegram HTML rejimi: faqat <b>, <i>; Markdown emas). Faqat o'zbekcha, «siz» shaklida; emoji ishlatilmaydi
 * (natijada ✓ / ✗ kabi vazifaviy belgilar bundan mustasno).
 * Telegram cheklovlari: bot_description ≤ 512, bot_short_description ≤ 120, cmd_* ≤ 256,
 * invoice_title_* ≤ 32, invoice_desc_* ≤ 255, btn_* ≤ 64 belgi (services/botContent.ts tekshiradi).
 * Bu yerdagilar — standart matnlar: admin panel (Bot → Matnlar) ularni almashtira oladi (services/botContent.ts).
 */
const uz = {
  // ── Kirish ──
  start:
    "Assalomu alaykum, {name}.\n\n<b>Marra</b> — SAT, IELTS va Milliy sertifikatga tizimli tayyorgarlik.\n\n• Darajangizni aniqlaymiz\n• Imtihon sanasigacha shaxsiy kunlik reja tuzamiz\n• Testlar va mock imtihonlar bilan natijani o'lchaymiz\n\nTestlarni shu yerda — botda ham, ilovada ham yechishingiz mumkin.",
  start_back: "Xush kelibsiz, {name}.\n\nBugungi reja, testlar va natijalar — pastdagi tugmalarda.",
  ask_phone:
    "Eslatmalar va to'lov cheklari aniq yetib borishi uchun telefon raqamingizni yuboring. Raqam faqat hisobingiz va to'lovlaringiz uchun ishlatiladi.\n\nPastdagi <b>«Raqamni yuborish»</b> tugmasini bosing.",
  ask_phone_required: "Davom etish uchun telefon raqamingizni yuboring — pastdagi <b>«Raqamni yuborish»</b> tugmasi orqali.",
  btn_send_phone: 'Raqamni yuborish',
  btn_later: 'Keyinroq',
  phone_saved: 'Rahmat, raqamingiz saqlandi.',
  phone_later: 'Mayli. Raqamni istalgan vaqtda /start orqali yuborishingiz mumkin.',
  phone_not_yours: "Faqat o'zingizning raqamingizni yuboring — pastdagi tugma orqali.",
  next_steps: 'Boshlaymiz. Ilovada imtihon va sanani belgilang — kunlik reja tuziladi. Yoki hoziroq shu yerda test yeching.',

  // ── Tugmalar ──
  btn_open: "Marra'ni ochish",
  btn_premium: 'Pro olish',
  btn_subscribe: 'Pro olish',
  btn_result: "Natijani ko'rish",
  btn_pay: "To'lash",
  btn_premium_app: "Ilovada to'lash",
  menu_button: 'Ochish',
  btn_menu_test: 'Test ishlash',
  btn_menu_plan: 'Bugungi reja',
  btn_menu_results: 'Natijalar',
  btn_menu_help: 'Yordam',
  btn_start_test: 'Boshlash',
  btn_back: 'Orqaga',
  btn_skip: "O'tkazib yuborish",
  btn_finish: 'Yakunlash',
  btn_confirm: 'Tasdiqlash',
  btn_finish_yes: 'Ha, yakunlash',
  btn_continue: 'Davom etish',
  btn_revisit: 'Javobsizlarga qaytish',
  btn_review: 'Xatolar tahlili',
  btn_review_pro: 'Xatolar tahlili · Pro',
  btn_open_result: 'Ilovada batafsil',
  btn_more: 'Yana test',
  btn_other_subjects: 'Boshqa fanlar',
  btn_prev: '‹ Oldingi',
  btn_next: 'Keyingi ›',
  btn_to_result: 'Natijaga qaytish',
  btn_open_in_app: 'Ilovada ochish',
  btn_solve_in_bot: 'Botda yechish',
  btn_stats: 'Statistika',

  // ── Yordam ──
  help:
    "<b>Yordam</b>\n\n/test — test yechish\n/reja — bugungi reja\n/natijalar — so'nggi natijalar\n/pro — Marra Pro\n/yordam — shu xabar\n/paysupport — to'lov bo'yicha yordam\n\nTestni botda yoki ilovada yechsangiz ham, natija va reja bir joyda saqlanadi.",
  support: "Savol yoki taklifingiz bo'lsa, yozing: @{username}",
  support_none: "Savol yoki taklifingiz bo'lsa, ilova orqali biz bilan bog'laning.",
  paysupport:
    "To'lov bo'yicha savollar uchun: @{username}\n\nTo'lov raqamini (chek raqamini) va muammoni qisqacha yozing. Qaytarish tartibi — ommaviy ofertada.",
  paysupport_none: "To'lov bo'yicha savollar uchun shu chatga to'lov raqamini va muammoni yozing.",
  unknown_text: "Kerakli bo'limni pastdagi menyudan tanlang yoki /yordam buyrug'ini yuboring.",
  error_generic: "Kechirasiz, nimadir xato ketdi. Birozdan so'ng qayta urinib ko'ring.",

  // ── Reja ──
  plan_head: '<b>Bugungi reja</b>',
  plan_item: '• {title} — {minutes} daqiqa',
  plan_empty: "Bugun reja bo'yicha vazifa yo'q. Dam oling yoki xohlasangiz test yeching.",
  plan_no_goal: 'Hali maqsad tanlanmagan. Ilovani oching — 2 daqiqada imtihon sanasigacha reja tuzamiz.',
  plan_bot_hint: "Mashqlarni shu yerda yechishingiz mumkin. To'liq mock imtihonlar — ilovada.",
  reminder_today: '<b>Bugungi reja</b>\n\n{list}\n\nJami: {minutes} daqiqa.',
  reminder_mock: "Bugun <b>{title}</b> — to'liq mock kuni. Taxminan {minutes} daqiqa vaqt ajrating.",
  reminder_exam_eve: 'Ertaga <b>{exam}</b> imtihoni. Bugun yengil takrorlang va erta yoting. Omad!',
  ai_ready: '<b>{title}</b> bahosi tayyor: <b>{band}</b>.',

  // ── Test yechish ──
  quiz_pick_subject: '<b>Test yechish</b>\n\nFanni tanlang.',
  quiz_pick_exam: '<b>Test yechish</b>\n\nImtihonni tanlang.',
  quiz_pick_test: "<b>{subject}</b>\n\nTestni tanlang. Botda daraja testlari va mavzu mashqlari yechiladi; to'liq mock imtihonlar — ilovada.",
  quiz_no_tests: "<b>{subject}</b>\n\nBu fan bo'yicha botda yechiladigan test hozircha yo'q. To'liq mock va boshqa testlar — ilovada.",
  quiz_intro:
    "<b>{title}</b>\n{kind} · {count} ta savol · {minutes} daqiqa\n\nBoshlaganingizdan so'ng vaqt to'xtamaydi. Har bir javob darhol saqlanadi — testni ilovada ham davom ettirishingiz mumkin.",
  quiz_not_in_bot: "<b>{title}</b>\n\nBu test ilovada yechiladi: unda botda ko'rsatib bo'lmaydigan savol turlari bor.",
  quiz_started: '<b>{title}</b>\nTest boshlandi · {count} ta savol · {minutes} daqiqa',
  quiz_hint_single: 'Javobni tanlang.',
  quiz_hint_multi: "Bir yoki bir nechta javobni belgilang, so'ng «Tasdiqlash»ni bosing.",
  quiz_hint_short: 'Javobni xabar qilib yozing.',
  quiz_time_left: 'Vaqt tugashiga {minutes} daqiqa qoldi.',
  quiz_your_answer: 'Javobingiz: {answer}',
  quiz_skipped: "O'tkazib yuborildi",
  quiz_pick_one: 'Kamida bitta javobni belgilang.',
  quiz_use_buttons: 'Bu savolga javobni tugmalar orqali bering.',
  quiz_continue_toast: 'Davom etamiz.',
  quiz_end: "Barcha savollar ko'rib chiqildi. Javobsiz qolgan: {left} ta.\n\nUlarga qaytasizmi yoki testni yakunlaysizmi?",
  quiz_confirm: "Javobsiz savollar: {left} ta. Testni yakunlaysizmi?\n\nYakunlangach javoblarni o'zgartirib bo'lmaydi.",
  quiz_resume: 'Sizda tugallanmagan test bor: <b>{title}</b> ({done} / {count}).\n\nDavom ettirasizmi yoki yakunlaysizmi?',
  quiz_busy: 'Bir lahza…',
  quiz_stale: 'Bu tugma eskirgan.',
  quiz_finished_toast: 'Test yakunlangan.',
  quiz_abandoned: 'Test vaqti tugadi. Birorta javob berilmagani uchun natija saqlanmadi.',
  quiz_time_up: 'Vaqt tugadi — test avtomatik yakunlandi.',
  quiz_result: "<b>Natija</b> · {title}\n\nBall: <b>{score}</b>\nTo'g'ri javoblar: {correct} / {count}\nSarflangan vaqt: {time}",
  quiz_grade: 'Daraja: <b>{grade}</b>',
  quiz_weak_head: "<b>E'tibor berish kerak</b>",
  quiz_weak_item: '• {topic} — {correct} / {total}',
  quiz_all_good: "Barcha mavzular bo'yicha natija yaxshi.",
  quiz_wrong_list: 'Xato yoki javobsiz savollar: {list}.',
  quiz_pro_explain: "To'g'ri javoblar va izohlar — Marra Pro'da.",
  quiz_review_head: '<b>Tahlil {page} / {pages}</b> · {n}-savol',
  quiz_review_given: 'Sizning javobingiz: {answer}',
  quiz_review_none: 'javob berilmagan',
  quiz_review_right: "To'g'ri javob: {answer}",
  quiz_review_expl: '<b>Izoh</b>',
  quiz_review_noexpl: "Bu savol uchun izoh hali qo'shilmagan.",
  quiz_no_mistakes: "Xato yo'q — barcha javoblar to'g'ri.",
  quiz_pro_required: "<b>Bu test Marra Pro uchun</b>\n\nPro bilan barcha testlar, to'liq reja, javoblar izohi va AI baholash ochiladi.",
  quiz_plan_locked: "<b>Rejaning bu qismi — Pro'da</b>\n\nTekin rejada birinchi kunlar ochiq. Pro bilan imtihon sanasigacha to'liq reja ochiladi.",
  quiz_not_found: "Test topilmadi yoki o'chirilgan.",
  kind_diagnostic: 'Daraja testi',
  kind_practice: 'Mashq',
  kind_mock: "To'liq mock",

  // ── Natijalar ──
  results_head: "<b>So'nggi natijalar</b>",
  results_item: '• {title} — <b>{score}</b> · {date}',
  results_empty: "Hali yakunlangan test yo'q. Birinchi testni hoziroq yeching.",
  results_hint: 'Natijani tanlang — tahlil shu yerda ochiladi.',

  // ── Pro ──
  premium_info:
    "<b>Marra Pro</b>\n\n• Imtihon sanasigacha to'liq reja\n• Cheksiz mock testlar\n• Har bir savolga to'g'ri javob va izoh\n• IELTS Writing va Speaking — AI bahosi\n• Mavzular bo'yicha to'liq statistika\n\nNarx: {monthly} / oy yoki {yearly} / yil.",
  premium_unavailable: "To'lov hozircha faqat ilova ichida. Pastdagi tugmani bosing.",
  invoice_ready: "{tier} uchun to'lov havolasi tayyor: {stars} Stars.",
  invoice_title_monthly: '{tier} — 1 oy',
  invoice_title_yearly: '{tier} — 1 yil',
  invoice_desc_pro: "Marra Pro: imtihon sanasigacha to'liq reja, cheksiz mock testlar, javob izohlari, AI baholash va statistika.",
  precheckout_error: "To'lovni tasdiqlab bo'lmadi. Ilovadan qayta urinib ko'ring.",
  payment_success: "To'lov qabul qilindi. <b>{tier}</b> {until} gacha faol.",
  payment_renewed: 'Obuna uzaytirildi. <b>{tier}</b> {until} gacha faol.',
  refund_done: "To'lov qaytarildi. Pro muddati qisqartirildi.",
  premium_expiring: "Pro obunangiz {days} kundan keyin ({until}) tugaydi. Rejangiz to'liq ochiq qolishi uchun uzaytiring.",
  welcome_pro_ending: "Sovg'a Pro taxminan {hours} soatdan keyin tugaydi. Rejaning qolgan kunlari va mock testlar yopiladi — davom ettirish uchun Pro oling.",
  welcome_pro_granted: "Sizga <b>{days} kunlik Pro</b> sovg'a qilindi — barcha imkoniyatlarni sinab ko'ring.",

  // ── Buyruqlar menyusi va bot profili ──
  cmd_start: 'Boshlash',
  cmd_test: 'Test yechish',
  cmd_reja: 'Bugungi reja',
  cmd_natijalar: "So'nggi natijalar",
  cmd_pro: 'Marra Pro',
  cmd_yordam: 'Yordam',
  cmd_paysupport: "To'lov bo'yicha yordam",
  bot_description:
    "Marra — SAT, IELTS va Milliy sertifikatga shaxsiy tayyorgarlik.\n\nDarajangizni aniqlaymiz, imtihon sanasigacha kunlik reja tuzamiz, testlar va mock imtihonlar bilan natijani o'lchaymiz. Testlarni botda ham, ilovada ham yechish mumkin.\n\nBoshlash uchun «Start» tugmasini bosing.",
  bot_short_description: 'SAT, IELTS va Milliy sertifikat: imtihon sanasigacha shaxsiy reja va testlar.',
  maintenance: 'Texnik ishlar olib borilmoqda. Tez orada qaytamiz.',
  banned: 'Hisobingiz bloklangan.',
};

export type BotTextKey = keyof typeof uz;
/** To'lov kodi `Lang` bo'yicha so'raydi — barcha tillar uchun o'zbekcha matn. */
export const botTexts: Record<Lang, Record<BotTextKey, string>> = { uz, ru: uz, en: uz };
