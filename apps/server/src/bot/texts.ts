import type { Lang } from '@marra/shared';

/**
 * Bot matnlari (Telegram HTML rejimi: faqat <b>, <i>; Markdown emas). Faqat o'zbekcha, «siz» shaklida.
 * Emoji: har sarlavha yoki qatorda ko'pi bilan bitta, bir xil to'plamdan —
 *   📚 test · 🔁 takrorlash · 📅 reja · 📊 natijalar · 💎 Pro · 📞 bog'lanish · ❓ yordam · 🏠 menyu ·
 *   ✅ / ❌ to'g'ri / noto'g'ri · 🎯 ball, maqsad · 🔥 faollik · ⏱ vaqt · 🎁 taklif, sovg'a · 📱 ilova · 💡 maslahat · 🔒 yopiq.
 * Formula kartasiga (rasm) tushadigan matnlarda (quiz_review_given, quiz_review_right) emoji yo'q — shriftda chizilmaydi.
 * Telegram cheklovlari: bot_description ≤ 512, bot_short_description ≤ 120, cmd_* ≤ 256,
 * invoice_title_* ≤ 32, invoice_desc_* ≤ 255, btn_* ≤ 64 belgi (services/botContent.ts tekshiradi).
 * Bu yerdagilar — standart matnlar: admin panel (Bot → Matnlar) ularni almashtira oladi (services/botContent.ts).
 * Kalitlar va {o'rinlar} barqaror: admin almashtirgan matnlar kalit bo'yicha saqlanadi.
 */
const uz = {
  // ── Kirish ──
  start:
    "👋 Assalomu alaykum, {name}!\n\n<b>PrepPoint</b> — SAT, IELTS va CEFR Multilevel'ga AI reja bilan tayyorgarlik.\n\n🎯 Bepul daraja testi — 25–30 daqiqa. Taxminiy darajangiz va eng zaif mavzuingizni bilib olasiz.\n\nBoshlash uchun pastdagi tugmani bosing.",
  start_back: '👋 Xush kelibsiz, {name}!\n\nBugungi reja, testlar va natijalar — pastdagi menyuda.',
  ask_phone:
    "📱 Eslatmalar va to'lov cheklari aniq yetib borishi uchun telefon raqamingizni yuboring. Raqam faqat hisobingiz va to'lovlaringiz uchun ishlatiladi.\n\nPastdagi <b>«Raqamni yuborish»</b> tugmasini bosing.",
  ask_phone_required: "📱 Davom etish uchun telefon raqamingizni yuboring — pastdagi <b>«Raqamni yuborish»</b> tugmasi orqali.",
  btn_send_phone: '📱 Raqamni yuborish',
  btn_later: 'Keyinroq',
  phone_saved: '✅ Rahmat, raqamingiz saqlandi.',
  phone_later: 'Mayli. Raqamni istalgan vaqtda /start orqali yuborishingiz mumkin.',
  phone_not_yours: "⚠️ Faqat o'zingizning raqamingizni yuboring — pastdagi tugma orqali.",
  next_steps: "🚀 <b>Boshlaymiz</b>\n\n1️⃣ Ilovada yo'nalish va imtihon sanasini belgilang\n2️⃣ Bepul daraja testini topshiring — shu yerda yoki ilovada\n3️⃣ 💎 Pro bilan natija va shaxsiy reja oching",
  open_app: "📱 Ilovani ochish uchun pastdagi tugmani bosing.",
  menu_text: "🏠 <b>Asosiy menyu</b>\n\nKerakli bo'limni pastdagi tugmalardan tanlang.",

  // ── Brauzerda kirish (parolsiz: sayt → bot → «Tasdiqlash»; bot/webLogin.ts) ──
  weblogin_prompt:
    "🔐 <b>Brauzerda kirish</b>\n\nPrepPoint saytiga sizning hisobingiz bilan kirish so'raldi.\n\nQurilma: <b>{device}</b>\nVaqt: {time} (Toshkent)\n\nBu siz bo'lsangiz tasdiqlang.\n\n⚠️ Agar siz hozir saytga kirmayotgan bo'lsangiz — <b>Bekor qiling</b>. Bu havolani hech kimga yubormang.",
  weblogin_done: '✅ Kirildi — brauzerga qayting.',
  weblogin_cancelled: '❌ Kirish bekor qilindi. Hisobingizga hech kim kirmadi.',
  weblogin_expired: "⏱ Kirish havolasining muddati tugagan. Saytda «Kirish» tugmasini qayta bosing.",
  weblogin_used: "🔒 Bu kirish havolasi allaqachon ishlatilgan. Saytda «Kirish» tugmasini qayta bosing.",
  weblogin_not_yours: 'Bu tasdiqlash sizga tegishli emas.',
  btn_weblogin_confirm: '✅ Tasdiqlash',
  btn_weblogin_cancel: '❌ Bekor qilish',

  // ── Tugmalar ──
  btn_open: "📱 PrepPoint'ni ochish",
  btn_premium: '💎 Pro olish',
  btn_subscribe: '💎 Pro olish',
  btn_result: "📊 Natijani ko'rish",
  btn_pay: "💳 To'lash",
  btn_premium_app: "📱 Ilovada to'lash",
  menu_button: 'Ochish',
  btn_menu_test: '📚 Test ishlash',
  btn_menu_plan: '📅 Bugungi reja',
  btn_menu_results: '📊 Natijalar',
  btn_menu_help: '❓ Yordam',
  btn_menu_pro: '💎 Pro',
  btn_menu_support: "📞 Bog'lanish",
  btn_home: '🏠 Menyu',
  btn_start_test: '▶️ Boshlash',
  btn_back: '‹ Orqaga',
  btn_skip: "O'tkazib yuborish",
  btn_finish: 'Yakunlash',
  btn_confirm: 'Tasdiqlash',
  btn_finish_yes: 'Ha, yakunlash',
  btn_continue: 'Davom etish',
  btn_revisit: 'Javobsizlarga qaytish',
  btn_review: '📝 Xatolar tahlili',
  btn_review_pro: '📝 Xatolar tahlili · Pro',
  btn_open_result: '📱 Ilovada batafsil',
  btn_more: '📚 Yana test',
  btn_other_subjects: 'Boshqa fanlar',
  btn_prev: '‹ Oldingi',
  btn_next: 'Keyingi ›',
  btn_to_result: '‹ Natijaga qaytish',
  btn_open_in_app: '📱 Ilovada ochish',
  btn_solve_in_bot: 'Botda yechish',
  btn_stats: '📊 Statistika',
  btn_menu_review: '🔁 Takrorlash',
  btn_review_due: '🔁 Takrorlash ({n})',
  btn_next_review: 'Keyingi savol ›',
  btn_report: '⚠️ Savolda xato bor',
  btn_cancel: 'Bekor qilish',
  btn_share: '🎁 Havolani ulashish',
  btn_daily_more: '📚 Botda test yechish',
  btn_choose_goal: "🎯 Yo'nalishni tanlash",
  btn_start_free: '📱 Bepul testni boshlash',
  btn_menu_free_test: '📚 Bepul daraja testi',
  btn_menu_app: '📱 Ilovani ochish',
  btn_menu_ustoz: '🤖 Ustoz Nur',
  btn_ustoz_open: '🤖 Chatni ochish',
  btn_unlock_result: '💎 Natija va rejani ochish',
  btn_open_result_app: "📱 Ilovada ko'rish",

  // ── Yordam ──
  help:
    "❓ <b>Yordam</b>\n\n/test — 📚 test yechish\n/ustoz — 🤖 Ustoz Nur, AI ustoz\n/takrorlash — 🔁 xato qilingan savollarni takrorlash\n/reja — 📅 bugungi reja\n/natijalar — 📊 so'nggi natijalar\n/taklif — 🎁 do'stni taklif qilish\n/pro — 💎 PrepPoint Pro\n/boglanish — 📞 PrepPoint jamoasiga yozish\n/yordam — shu xabar\n\nTestni botda yoki ilovada yechsangiz ham, natija, reja va xatolar daftari bir joyda saqlanadi.",
  support: "📞 Savol yoki taklifingiz bo'lsa, «Bog'lanish» orqali yozing yoki: @{username}",
  support_none: "📞 Savol yoki taklifingiz bo'lsa, «Bog'lanish» orqali PrepPoint jamoasiga yozing.",
  paysupport:
    "💳 <b>To'lov bo'yicha murojaat</b>\n\nTo'lov raqamini (chek raqamini) va muammoni qisqacha yozing — xabaringiz to'g'ridan-to'g'ri PrepPoint jamoasiga boradi. Skrinshot ham yuborishingiz mumkin.\n\nShoshilinch bo'lsa: @{username}\nQaytarish tartibi — ommaviy ofertada.",
  paysupport_none:
    "💳 <b>To'lov bo'yicha murojaat</b>\n\nTo'lov raqamini (chek raqamini) va muammoni qisqacha yozing — xabaringiz to'g'ridan-to'g'ri PrepPoint jamoasiga boradi. Skrinshot ham yuborishingiz mumkin.\n\nQaytarish tartibi — ommaviy ofertada.",
  unknown_text: "Kerakli bo'limni pastdagi menyudan tanlang yoki /yordam buyrug'ini yuboring.",
  error_generic: "⚠️ Kechirasiz, nimadir xato ketdi. Birozdan so'ng qayta urinib ko'ring.",

  // ── Bog'lanish ──
  support_home:
    "📞 <b>Bog'lanish</b>\n\nSavol, taklif yoki muammo bo'lsa — PrepPoint jamoasiga shu yerda yozing. Javob shu chatga keladi, odatda 24 soat ichida.\n\nMurojaat mavzusini tanlang.",
  support_topic_payment: "💳 To'lov",
  support_topic_bug: '🐞 Xatolik',
  support_topic_content: '📚 Savol/kontent',
  support_topic_suggestion: '💡 Taklif',
  support_topic_general: '✉️ Boshqa',
  support_center_intro:
    "🏫 <b>O'quv markazlari bilan hamkorlik</b>\n\nMarkaz nomi, shahar, taxminan nechta o'quvchi tayyorlanishi va bog'lanish uchun telefon raqamingizni bitta xabarda yozing — PrepPoint jamoasi shu chatda javob beradi.",
  support_ask: "✍️ <b>Xabaringizni yozing</b>\n\nMavzu: {topic}\n\nMuammoni qisqacha yozing yoki izohli rasm (skrinshot) yuboring — xabaringiz PrepPoint jamoasiga yetkaziladi.",
  support_quiz_note: "⚠️ Sizda javob kutayotgan test savoli bor — keyingi xabaringiz unga javob bo'ladi. Avval testni yakunlang yoki savolga javob bering.",
  support_sent:
    "✅ <b>Murojaatingiz qabul qilindi</b> · #{id}\n\n⏱ PrepPoint jamoasi odatda 24 soat ichida javob beradi. Javob shu chatga keladi.\n\nQo'shimcha ma'lumot bo'lsa, shu yerga yozavering.",
  support_added: "✅ Xabaringiz murojaat #{id} ga qo'shildi.",
  support_done: "✅ Rahmat! Javob shu chatga keladi. Murojaatlaringiz — «Bog'lanish» → «Mening murojaatlarim».",
  support_cancelled: 'Murojaat yozish bekor qilindi.',
  support_empty: "✍️ Xabar bo'sh. Matn yoki izohli rasm yuboring.",
  support_unsupported: '✍️ Murojaatga matn yoki rasm yuboring.',
  support_failed: "⚠️ Xabarni yuborib bo'lmadi. Birozdan so'ng qayta urinib ko'ring.",
  support_threads_head: '📂 <b>Mening murojaatlarim</b>',
  support_threads_empty: "📂 <b>Mening murojaatlarim</b>\n\nHali murojaat yo'q. Savol yoki taklifingiz bo'lsa — yozing.",
  support_thread_item: '<b>#{id}</b> · {topic} · {status} · {date}',
  support_thread_you: '💬 Siz: {text}',
  support_thread_team: '📞 Jamoa: {text}',
  support_status_open: 'Javob kutilmoqda',
  support_status_answered: 'Javob berildi',
  support_status_closed: 'Yopilgan',
  support_reply: '📞 <b>PrepPoint jamoasi javobi</b> · #{id}\n\n{text}',
  support_reply_ask: '✍️ <b>Javobingizni yozing</b> · #{id}\n\nMatn yoki izohli rasm yuboring.',
  support_closed: '✅ Murojaat #{id} yopildi. Rahmat! Yana savol bo\'lsa — «Bog\'lanish» orqali yozing.',
  support_close_failed: "Murojaatni yopib bo'lmadi — u allaqachon yopilgan bo'lishi mumkin.",
  btn_support_new: '✍️ Yangi murojaat',
  btn_support_mine: '📂 Mening murojaatlarim',
  btn_support_reply: '✍️ Javob yozish',
  btn_support_close: '✅ Murojaatni yopish',
  btn_support_done: '✅ Tayyor',
  // jamoa guruhi (bot.supportChatId) — foydalanuvchiga ko'rinmaydi
  support_admin_new: '📩 <b>Yangi murojaat #{id}</b>\n👤 {user}\n{tier} · {topic}',
  support_admin_more: '💬 <b>Murojaat #{id}</b> — yangi xabar\n👤 {user}\n{tier} · {topic}',
  support_admin_hint: "↩️ Javob berish uchun shu xabarga «Reply» qiling.",
  support_admin_sent: '✅ Javob yuborildi · #{id}',
  support_admin_failed: "⚠️ Javob yuborilmadi: murojaat topilmadi yoki yopilgan.",
  support_admin_dm_hint: '↩️ Javobni admin panelda yozing: «Murojaatlar» → #{id}.',
  support_admin_dm_photo: "📷 Murojaatda rasm bor — admin panelda ko'ring.",
  support_admin_text_only: '⚠️ Faqat matnli javob yuboriladi (rasm uchun izoh yozing).',

  // ── Ustoz Nur ──
  ustoz_info:
    "🤖 <b>Ustoz Nur</b> — AI ustoz\n\nRejangiz, zaif mavzularingiz va oxirgi xatolaringizni biladi: qoidani sodda tushuntiradi, xatoingizni misol qiladi va shu zahoti mashq beradi. Chat ilovada ochiladi.",
  ustoz_pro: '💎 Ustoz Nur — Pro bilan. Avval bepul daraja testini topshiring.',
  ustoz_off: '⏳ Ustoz Nur hozir dam olmoqda — tez orada qaytadi.',

  // ── Reja ──
  plan_head: '📅 <b>Bugungi reja</b>',
  plan_item: '• {title} — {minutes} daqiqa',
  plan_empty: "📅 Bugun reja bo'yicha vazifa yo'q. Dam oling yoki xohlasangiz test yeching.",
  plan_no_goal: "🎯 Hali yo'nalish tanlanmagan. Ilovani oching — 2 daqiqada imtihon sanasigacha reja tuzamiz.",
  plan_bot_hint: "💡 Mashqlarni shu yerda yechishingiz mumkin. To'liq mock imtihonlar — ilovada.",
  reminder_today: '📅 <b>Bugungi reja</b>\n\n{list}\n\n⏱ Jami: {minutes} daqiqa.',
  reminder_mock: "📝 Bugun <b>{title}</b> — to'liq mock kuni. Taxminan {minutes} daqiqa vaqt ajrating.",
  reminder_exam_eve: '🎯 Ertaga <b>{exam}</b> imtihoni. Bugun yengil takrorlang va erta yoting. Omad!',
  reminder_today_coach: '📅 <b>Bugungi reja</b>\n\n💬 {coach}\n\n{list}\n\n⏱ Jami: {minutes} daqiqa.',
  ctl_nudge: "{name}, {days} kundan beri reja ochilmadi. Imtihongacha {left} kun qoldi — hozircha ulguramiz, lekin bugun kamida <b>20 daqiqa</b> kerak. Qisqa variant tayyorladim 👇",
  ctl_escalate: "{days} kun o'tkazib yuborildi. Rejani imtihon sanasiga qayta moslashtirdim: endi kuniga <b>{minutes} daqiqa</b>.{center}",
  ctl_escalate_center: ' Markazingiz ({center}) ham xabardor qilinadi.',
  ctl_repeat: "{name}, {days} kundan beri dars bo'lmadi. Bir qadam yetadi: bugun 20 daqiqalik qisqa reja 👇",
  ctl_center_nudge: '📣 <b>{center}</b> sizga eslatma yubordi: bugungi rejani bajarish vaqti keldi.',
  ctl_short_done: '⚡ Bugun {minutes} daqiqalik qisqa reja qoldi. Qolganini ertaga suraman.',
  ctl_later_done: '📅 Bugungi vazifalar ertaga surildi. Ertaga kutaman!',
  ctl_gone: 'Bu reja endi faol emas.',
  center_tg_linked: "✅ Telegram markaz admin hisobingizga bog'landi. Har kuni 07:00 da dars qoldirgan o'quvchilar haqida qisqa hisobot keladi.",
  admin_tg_linked: "✅ Telegram admin hisobingizga bog'landi. Botga kelgan yangi murojaatlar shu yerga keladi.",
  center_tg_expired: "Havola eskirgan yoki ishlatilgan. Admin paneldan yangi havola oling.",
  btn_ctl_short: '⚡ 20 daqiqa',
  btn_ctl_later: '📅 Ertaga',
  evening_summary: "🌙 <b>Kun yakuni</b>\n\n✅ Bajarildi: {done}/{total} ({minutes} daqiqa){predicted}\n\nErtangi reja ertalab tayyor bo'ladi.",
  evening_predicted: '\n🎯 Bashorat: {value}',
  ai_ready: '✅ <b>{title}</b> bahosi tayyor: <b>{band}</b>.',

  // ── Test yechish ──
  quiz_pick_subject: '📚 <b>Test ishlash</b>\n\nFanni tanlang.',
  quiz_pick_exam: '📚 <b>Test ishlash</b>\n\nImtihonni tanlang.',
  quiz_pick_test: "📚 <b>Test ishlash — {subject}</b>\n\nTestni tanlang. Botda daraja testlari va mavzu mashqlari yechiladi; to'liq mock imtihonlar — ilovada.",
  quiz_no_tests: "📚 <b>Test ishlash — {subject}</b>\n\nBu fan bo'yicha botda yechiladigan test hozircha yo'q. To'liq mock va boshqa testlar — ilovada.",
  quiz_intro:
    "📚 <b>{title}</b>\n{kind} · {count} ta savol · ⏱ {minutes} daqiqa\n\nBoshlaganingizdan so'ng vaqt to'xtamaydi. Har bir javob darhol saqlanadi — testni ilovada ham davom ettirishingiz mumkin.",
  quiz_not_in_bot: "📱 <b>{title}</b>\n\nBu test ilovada yechiladi: unda botda ko'rsatib bo'lmaydigan savol turlari bor.",
  quiz_started: '▶️ <b>{title}</b>\nTest boshlandi · {count} ta savol · ⏱ {minutes} daqiqa',
  quiz_hint_single: 'Javobni tanlang.',
  quiz_hint_multi: "Bir yoki bir nechta javobni belgilang, so'ng «Tasdiqlash»ni bosing.",
  quiz_hint_short: 'Javobni xabar qilib yozing.',
  quiz_time_left: '⏱ Vaqt tugashiga {minutes} daqiqa qoldi.',
  quiz_your_answer: 'Javobingiz: {answer}',
  quiz_skipped: "O'tkazib yuborildi",
  quiz_pick_one: 'Kamida bitta javobni belgilang.',
  quiz_use_buttons: 'Bu savolga javobni tugmalar orqali bering.',
  quiz_continue_toast: 'Davom etamiz.',
  quiz_end: "Barcha savollar ko'rib chiqildi. Javobsiz qolgan: {left} ta.\n\nUlarga qaytasizmi yoki testni yakunlaysizmi?",
  quiz_confirm: "⚠️ Javobsiz savollar: {left} ta. Testni yakunlaysizmi?\n\nYakunlangach javoblarni o'zgartirib bo'lmaydi.",
  quiz_resume: '⏸ Sizda tugallanmagan test bor: <b>{title}</b> ({done} / {count}).\n\nDavom ettirasizmi yoki yakunlaysizmi?',
  quiz_busy: 'Bir lahza…',
  quiz_stale: 'Bu tugma eskirgan.',
  quiz_finished_toast: 'Test yakunlangan.',
  quiz_abandoned: '⏱ Test vaqti tugadi. Birorta javob berilmagani uchun natija saqlanmadi.',
  quiz_time_up: '⏱ Vaqt tugadi — test avtomatik yakunlandi.',
  quiz_result: "📊 <b>Natija</b> · {title}\n\n🎯 Ball: <b>{score}</b>\n✅ To'g'ri javoblar: {correct} / {count}\n⏱ Sarflangan vaqt: {time}",
  quiz_locked: "✅ <b>Test yakunlandi</b> · {title}\n\n🔒 Natijangiz va shaxsiy reja — 💎 Pro'da.\n\nPro bilan ball, mavzular bo'yicha tahlil va imtihon sanasigacha kunlik reja ochiladi.",
  quiz_locked_teaser: "✅ <b>Test yakunlandi</b> · {title}\n\n{summary}\n\n🔒 Aniq ball, har bir mavzu tahlili va imtihon sanasigacha shaxsiy reja — 💎 Pro'da.",
  quiz_teaser_range: '🎯 Taxminiy daraja: <b>{range}</b>',
  quiz_teaser_weak: '💡 Eng zaif mavzu: <b>{topic}</b>',
  quiz_grade: 'Daraja: <b>{grade}</b>',
  quiz_weak_head: "💡 <b>E'tibor berish kerak</b>",
  quiz_weak_item: '• {topic} — {correct} / {total}',
  quiz_all_good: "🔥 Barcha mavzular bo'yicha natija yaxshi.",
  quiz_wrong_list: 'Xato yoki javobsiz savollar: {list}.',
  quiz_pro_explain: "💎 To'g'ri javoblar va izohlar — PrepPoint Pro'da.",
  quiz_review_head: '📝 <b>Tahlil {page} / {pages}</b> · {n}-savol',
  quiz_review_given: 'Sizning javobingiz: {answer}',
  quiz_review_none: 'javob berilmagan',
  quiz_review_right: "To'g'ri javob: {answer}",
  quiz_review_expl: '<b>Izoh</b>',
  quiz_review_noexpl: "Bu savol uchun izoh hali qo'shilmagan.",
  quiz_no_mistakes: "Xato yo'q — barcha javoblar to'g'ri.",
  quiz_pro_required: "💎 <b>Bu test PrepPoint Pro uchun</b>\n\nPro bilan barcha testlar, to'liq reja, javoblar izohi va AI baholash ochiladi.",
  quiz_plan_locked: "💎 <b>Shaxsiy reja — Pro'da</b>\n\nRejangiz tuzilgan: imtihon sanasigacha har kungi vazifalar tayyor. Pro bilan u darhol ochiladi.",
  quiz_not_found: "Test topilmadi yoki o'chirilgan.",
  kind_diagnostic: 'Daraja testi',
  kind_practice: 'Mashq',
  kind_mock: "To'liq mock",

  // ── Takrorlash (xatolar daftari) ──
  review_head: '🔁 <b>Takrorlash</b> · {left} ta savol',
  review_right: "✅ <b>To'g'ri!</b>",
  review_wrong: "❌ <b>Noto'g'ri.</b>",
  review_next_due: "📅 Bu savol {date} kuni yana so'raladi.",
  review_mastered: "🔥 Savol o'zlashtirildi — endi takrorlanmaydi.",
  review_pro_locked: "💎 To'g'ri javob va izoh — PrepPoint Pro'da.",
  review_empty:
    "🔁 <b>Takrorlash</b>\n\nBugun takrorlanadigan savol yo'q. Testlarda xato qilgan savollaringiz shu yerga tushadi va 1, 3, 7 kundan keyin qayta so'raladi.",
  review_done: "🔁 <b>Bugungi takrorlash tugadi</b>\n\n✅ Natija: {right} / {total} to'g'ri. Keyingi savollar o'z kunida shu yerda bo'ladi.",
  review_stopped: "Takrorlash to'xtatildi. Istalgan vaqtda /takrorlash orqali davom ettirishingiz mumkin.",
  review_app_only: "📱 Qolgan {left} ta savolni botda ko'rsatib bo'lmaydi — ularni ilovada takrorlang.",

  // ── Savol shikoyati ──
  report_ask: '⚠️ <b>Savolda qanday xato bor?</b>\n\nSababni tanlang — savolni tekshirib, tuzatamiz.',
  report_reason_wrong_answer: "Javob noto'g'ri",
  report_reason_typo: 'Matnda xato',
  report_reason_unclear: 'Savol tushunarsiz',
  report_reason_other: 'Boshqa',
  report_thanks: '✅ Rahmat. Xabaringiz tekshirish uchun yuborildi.',
  report_thanks_toast: 'Rahmat!',
  report_not_found: 'Savol topilmadi.',

  // ── Taklif ──
  referral_info:
    "🎁 <b>Do'stlaringizni taklif qiling</b>\n\nDo'stingiz havola orqali kirib, birinchi maqsadini belgilasa, ikkalangizga {days} kunlik Pro beriladi.\n\nSizning havolangiz:\n{link}\n\n👥 Taklif qilinganlar: {invited}\n💎 Mukofot berilganlar: {rewarded}",
  referral_off: "🎁 Taklif dasturi hozircha to'xtatilgan.",
  referral_share_text: "PrepPoint'da SAT, IELTS va CEFR'ga birga tayyorlanaylik. Havola orqali kirsangiz, ikkimizga ham {days} kunlik Pro beriladi.",

  // ── Haftalik hisobot ──
  weekly_head: '📊 <b>Haftalik hisobot</b>',
  weekly_days: '🔥 Faol kunlar: <b>{days}</b> / 7',
  weekly_tests: '📚 Yechilgan testlar: <b>{tests}</b>',
  weekly_avg: "🎯 O'rtacha natija: <b>{avg}%</b>",
  weekly_avg_delta: "(o'tgan haftaga nisbatan {delta}%)",
  weekly_weak: '💡 Eng zaif mavzu: <b>{topic}</b> — {correct} / {total}',
  weekly_due: '🔁 Takrorlash: <b>{due}</b> ta savol kutmoqda',
  weekly_tail: "Yangi haftada ham shu sur'atda davom eting. 💪",
  weekly_tail_idle: "Bu hafta test yechilmadi. Kuniga 20 daqiqa ham natijani sezilarli o'zgartiradi — bugundan boshlang.",

  // ── Kunlik savol (kanal) ──
  daily_head: '🧠 Kunlik savol',
  daily_hint: "Javobni tanlang — bot natija va izohni ko'rsatadi.",
  daily_right: "✅ Javobingiz: {answer} — to'g'ri.",
  daily_wrong: "❌ Javobingiz: {answer} — noto'g'ri.",
  daily_not_found: "Bu kunlik savol topilmadi yoki o'chirilgan. Botda boshqa testlarni yechishingiz mumkin.",
  daily_more: "💡 Shunga o'xshash savollarni botda yoki ilovada yeching.",

  // ── Natijalar ──
  results_head: "📊 <b>So'nggi natijalar</b>",
  results_item: '• {title} — <b>{score}</b> · {date}',
  results_empty: "📊 Hali yakunlangan test yo'q. Birinchi testni hoziroq yeching.",
  results_hint: 'Natijani tanlang — tahlil shu yerda ochiladi.',
  results_locked: '🔒 Pro',

  // ── Pro ──
  premium_info:
    "💎 <b>PrepPoint Pro</b>\n\n• Daraja testi: aniq ball va har bir mavzu tahlili\n• AI reja: imtihon sanasigacha, har kecha natijangizga qarab yangilanadi\n• Kunlik topshiriq: lug'at, listening, test, speaking\n• Ustoz Nur chati, AI Speaking va Writing bahosi\n• Mock testlar 1:1 va har javobga izoh\n\nPro har bir imtihonga (SAT, IELTS, CEFR) alohida.\nNarx: {monthly} / oy yoki {yearly} / yil.{discount}",
  premium_unavailable: "To'lov hozircha faqat ilova ichida. Pastdagi tugmani bosing.",
  invoice_ready: "{tier} uchun to'lov havolasi tayyor: {stars} Stars.",
  invoice_title_monthly: '{tier} — 1 oy',
  invoice_title_yearly: '{tier} — 1 yil',
  invoice_desc_pro: "PrepPoint Pro (tanlangan imtihon uchun): imtihon sanasigacha to'liq reja, cheksiz mock testlar, javob izohlari, AI baholash va statistika.",
  precheckout_error: "To'lovni tasdiqlab bo'lmadi. Ilovadan qayta urinib ko'ring.",
  payment_success: "✅ To'lov qabul qilindi. 💎 <b>{tier}</b> {until} gacha faol.",
  payment_renewed: '✅ Obuna uzaytirildi. 💎 <b>{tier}</b> {until} gacha faol.',
  refund_done: "To'lov qaytarildi. Pro muddati qisqartirildi.",
  premium_expiring: "⏱ Pro obunangiz {days} kundan keyin ({until}) tugaydi. Rejangiz to'liq ochiq qolishi uchun uzaytiring.",
  welcome_pro_ending: "⏱ Sovg'a Pro taxminan {hours} soatdan keyin tugaydi. Rejaning qolgan kunlari va mock testlar yopiladi — davom ettirish uchun Pro oling.",
  welcome_pro_granted: "🎁 Sizga <b>{days} kunlik Pro</b> sovg'a qilindi — barcha imkoniyatlarni sinab ko'ring.",

  // ── Buyruqlar menyusi va bot profili ──
  cmd_start: 'Boshlash',
  cmd_test: '📚 Test yechish',
  cmd_reja: '📅 Bugungi reja',
  cmd_ustoz: '🤖 Ustoz Nur — AI ustoz',
  cmd_natijalar: "📊 So'nggi natijalar",
  cmd_takrorlash: '🔁 Xatolarni takrorlash',
  cmd_taklif: "🎁 Do'stni taklif qilish",
  cmd_pro: '💎 PrepPoint Pro',
  cmd_boglanish: "📞 PrepPoint jamoasiga yozish",
  cmd_yordam: '❓ Yordam',
  cmd_paysupport: "💳 To'lov bo'yicha yordam",
  bot_description:
    "PrepPoint — SAT, IELTS va CEFR Multilevel'ga shaxsiy tayyorgarlik.\n\n🎯 Darajangizni aniqlaymiz\n📅 Imtihon sanasigacha kunlik reja tuzamiz\n📊 Testlar va mock imtihonlar bilan natijani o'lchaymiz\n\nTestlarni botda ham, ilovada ham yechish mumkin. Boshlash uchun «Start» tugmasini bosing.",
  bot_short_description: 'SAT, IELTS va CEFR Multilevel: imtihon sanasigacha shaxsiy reja va testlar.',
  maintenance: '🛠 Texnik ishlar olib borilmoqda. Tez orada qaytamiz.',
  banned: 'Hisobingiz bloklangan.',
};

export type BotTextKey = keyof typeof uz;
/** To'lov kodi `Lang` bo'yicha so'raydi — barcha tillar uchun o'zbekcha matn. */
export const botTexts: Record<Lang, Record<BotTextKey, string>> = { uz, ru: uz, en: uz };
