import type { SeedTest, SeedQuestion } from './types';

/**
 * Milliy sertifikat — Tarix. Barcha savollar Marra uchun original yozilgan.
 * Har bir mavzu bo'yicha savollar «hovuzi»: dastlabki 8 tasi — mashq testi, keyingilari —
 * daraja testi, mock #1 va mock #2 uchun (savollar testlar orasida takrorlanmaydi).
 */

const T1 = 'Qadimgi davr';
const T2 = "O'rta asrlar: Somoniylar, Qoraxoniylar, G'aznaviylar";
const T3 = 'Amir Temur va Temuriylar davri';
const T4 = 'Xonliklar davri';
const T5 = 'Rossiya imperiyasi va mustamlaka davri';
const T6 = 'Sovet davri';
const T7 = "Mustaqil O'zbekiston";
const T8 = "Jahon tarixi: qadimgi va o'rta asrlar";
const T9 = 'Jahon tarixi: yangi va eng yangi davr';

type Letter = 'a' | 'b' | 'c' | 'd' | 'e';

const one = (topic: string, prompt: string, options: string[], correct: Letter, explanation: string): SeedQuestion => ({
  type: 'single',
  topic,
  prompt,
  options,
  correct,
  explanation,
});

const many = (topic: string, prompt: string, options: string[], correct: Letter[], explanation: string): SeedQuestion => ({
  type: 'multi',
  topic,
  prompt: `${prompt} To'g'ri javoblarni belgilang (${correct.length} ta).`,
  options,
  correct,
  explanation,
});

const yil = (topic: string, prompt: string, correct: string, explanation: string): SeedQuestion => ({
  type: 'short',
  topic,
  prompt: `${prompt} (Yilni raqamda yozing.)`,
  correct,
  explanation,
});

// ---------------------------------------------------------------- Qadimgi davr (20)
const P1: SeedQuestion[] = [
  one(T1, 'Zardushtiylik dinining muqaddas kitobi qanday nomlanadi?', ['«Avesto»', "«Qur'on»", '«Veda»', '«Tripitaka»'], 'a',
    "Zardushtiylikning muqaddas kitobi — «Avesto». Unda qadimgi Markaziy Osiyo aholisining diniy qarashlari, urf-odatlari va xo'jaligi haqida ma'lumotlar saqlangan."),
  one(T1, 'Zardushtiylikda ezgulik va yorug\'likning oliy xudosi kim deb hisoblangan?', ['Axriman', 'Mitra', 'Axura Mazda', 'Anaxita'], 'c',
    "Zardushtiylikda Axura Mazda — oliy ezgulik xudosi, Axriman esa yovuzlik timsoli hisoblangan. Bu din ezgulik va yovuzlik kurashi g'oyasiga asoslangan."),
  one(T1, 'Neandertal bola qoldiqlari topilgan Teshiktosh g\'ori qayerda joylashgan?', ['Navoiy viloyatida', 'Surxondaryo viloyatidagi Boysuntog\'da', 'Xorazm vohasida', "Farg'ona vodiysida"], 'b',
    "Teshiktosh g'ori Surxondaryo viloyatidagi Boysuntog'da joylashgan. 1938 yilda arxeolog A. P. Okladnikov bu yerda neandertal bola qoldiqlarini topgan."),
  one(T1, "Qadimgi Sug'diyonaning markazi bo'lgan Marokand hozirgi qaysi shahar o'rnida joylashgan?", ['Buxoro', 'Termiz', 'Xiva', 'Samarqand'], 'd',
    "Marokand — qadimgi Samarqandning yunon manbalaridagi nomi. U Sug'diyonaning eng yirik shahri bo'lgan; qadimgi shahar xarobalari Afrosiyob deb ataladi."),
  one(T1, 'Ahamoniylar podshosi Kir II qaysi xalq bilan bo\'lgan jangda halok bo\'lgan?', ['Massagetlar', 'Yunonlar', 'Misrliklar', 'Xitoyliklar'], 'a',
    "Gerodot ma'lumotiga ko'ra, Kir II mil. avv. 530 yilda massagetlar malikasi To'maris qo'shini bilan jangda halok bo'lgan."),
  one(T1, "Doro I qo'shinini suvsiz cho'lga boshlab borib, o'z yurtini himoya qilgan sak cho'poni kim?", ['Spitamen', 'Shiroq', "To'maris", 'Kanishka'], 'b',
    "Rivoyatga ko'ra, sak cho'poni Shiroq Doro I qo'shinini aldab suvsiz cho'lga olib borgan va o'z jonini qurbon qilib, yurtini bosqindan saqlab qolgan."),
  one(T1, "Aleksandr Makedonskiyga qarshi Sug'diyonada xalq kurashiga boshchilik qilgan sarkarda kim?", ['Shiroq', 'Kir II', 'Spitamen', 'Muqanna'], 'c',
    "Mil. avv. 329 yilda Aleksandr Makedonskiy qo'shinlari Sug'diyonaga kirgach, mahalliy aholining qarshiligiga Spitamen boshchilik qilgan."),
  one(T1, "Buyuk ipak yo'li qaysi hududlarni bog'lagan?", ["Xitoyni O'rta yer dengizi mamlakatlari bilan", 'Hindistonni Avstraliya bilan', 'Yevropani Amerika bilan', 'Skandinaviyani Afrika bilan'], 'a',
    "Buyuk ipak yo'li mil. avv. II asrda shakllangan bo'lib, Xitoydan O'rta Osiyo orqali O'rta yer dengizi mamlakatlarigacha cho'zilgan. U orqali savdo bilan birga madaniyat va g'oyalar ham tarqalgan."),
  // daraja testi
  one(T1, "Kushon podsholigining eng mashhur hukmdori, buddaviylikni qo'llab-quvvatlagan shoh kim?", ['Doro I', 'Kir II', 'Evtidem', 'Kanishka'], 'd',
    "Kanishka — Kushon podsholigining eng qudratli hukmdori. Uning davrida buddaviylik keng tarqalgan, savdo va madaniyat rivojlangan."),
  one(T1, 'Samarqand shahrining 2750 yillik yubileyi qaysi yili nishonlangan?', ['1997', '2007', '2009', '2002'], 'b',
    "Samarqandning 2750 yillik yubileyi 2007 yilda YuNESKO ishtirokida keng nishonlangan."),
  // mock #1
  one(T1, "Qadimgi Farg'ona (Dovon) qaysi boyligi bilan Xitoyda mashhur bo'lgan?", ['Chinni idishlari', '«Samoviy» deb atalgan zotdor otlari', 'Ipak gazlamalari', "Qog'ozi"], 'b',
    "Xitoy manbalarida Dovonning zotdor otlari «samoviy otlar» deb ta'riflangan. Xan sulolasi bu otlarni qo'lga kiritish uchun Dovonga harbiy yurish uyushtirgan."),
  one(T1, 'Surxondaryo viloyatidagi Sopollitepa yodgorligi qaysi davrga oid?', ['Paleolit (qadimgi tosh davri)', 'Temuriylar davri', 'Bronza davri', 'Arab istilosi davri'], 'c',
    "Sopollitepa — Surxondaryo viloyatidagi bronza davriga oid o'troq dehqonlar manzilgohi. U O'zbekiston hududidagi ilk shaharsozlik namunalaridan biri hisoblanadi."),
  many(T1, "Qadimgi Xorazm hududida joylashgan yodgorliklar qaysilar?", ['Afrosiyob', "Tuproqqal'a", 'Fayoztepa', 'Sopollitepa', "Qo'yqirilganqal'a"], ['b', 'e'],
    "Tuproqqal'a va Qo'yqirilganqal'a — qadimgi Xorazm yodgorliklari (Qoraqalpog'iston hududi). Afrosiyob Samarqandda, Fayoztepa va Sopollitepa Surxondaryoda joylashgan."),
  one(T1, 'Termiz yaqinidagi Fayoztepa yodgorligi qanday inshoot qoldig\'i?', ['Buddaviylar ibodatxonasi (monastiri)', 'Zardushtiylar otashkadasi', 'Jome masjidi', 'Rasadxona'], 'a',
    "Fayoztepa — Kushonlar davriga oid buddaviylar monastiri qoldig'i. Termiz atrofi qadimda buddaviylikning muhim markazlaridan biri bo'lgan."),
  one(T1, 'Toshkent shahrining 2200 yillik yubileyi qaysi yili nishonlangan?', ['2007', '1997', '2009', '2012'], 'c',
    "Toshkentning 2200 yillik yubileyi 2009 yilda nishonlangan."),
  // mock #2
  yil(T1, "Aleksandr Makedonskiy qo'shinlari Sug'diyonaga mil. avv. qaysi yili kirib kelgan?", '329',
    "Aleksandr Makedonskiy mil. avv. 329 yilda Baqtriya va Sug'diyonaga kirib kelgan, Marokandni egallagan. Unga qarshi kurashga Spitamen boshchilik qilgan."),
  one(T1, "Zardushtiylar marhumning tozalangan suyaklarini qanday maxsus idishga solib saqlagan?", ['Xum', "Ko'za", 'Sandiq', 'Ostadon'], 'd',
    "Zardushtiylik odatiga ko'ra marhumning suyaklari tozalangach, ostadon deb ataladigan sopol idishga solingan. Ostadonlar O'zbekistonning ko'plab hududlaridan topilgan."),
  one(T1, 'Samarqanddagi Afrosiyob shaharchasi qaysi topilmasi bilan ayniqsa mashhur?', ['Mixxat yozuvli loy lavhalar', 'Elchilar tasvirlangan devoriy suratlar', 'Misrcha piramidalar', 'Ulkan tosh haykallar (moai)'], 'b',
    "Afrosiyobdagi saroy xonasidan VII asrga oid devoriy suratlar topilgan; ularda turli mamlakatlardan kelgan elchilar tasvirlangan."),
  one(T1, 'Yunon-Baqtriya podsholigi qanday vujudga kelgan?', ["Arab xalifaligi parchalanishi natijasida", "Mo'g'ullar istilosidan keyin", 'Salavkiylar davlatidan ajralib chiqish natijasida', 'Rim imperiyasi tarkibidan ajralib'], 'c',
    "Aleksandr Makedonskiy vafotidan so'ng hudud Salavkiylar davlati tarkibiga kirgan. Mil. avv. III asr o'rtalarida Baqtriya undan ajralib chiqib, Yunon-Baqtriya podsholigi tashkil topgan."),
  one(T1, 'Buxoro va Xiva shaharlarining 2500 yillik yubileyi qaysi yili nishonlangan?', ['2007', '2009', '1991', '1997'], 'd',
    "Buxoro va Xivaning 2500 yillik yubileyi 1997 yilda YuNESKO qarori bilan xalqaro miqyosda nishonlangan."),
];

// ---------------------------------------------------------------- O'rta asrlar (20)
const P2: SeedQuestion[] = [
  one(T2, 'Somoniylar davlatining poytaxti qaysi shahar bo\'lgan?', ['Samarqand', "G'azna", 'Marv', 'Buxoro'], 'd',
    "Ismoil Somoniy davrida Buxoro Somoniylar davlatining poytaxti bo'lgan. Davlat 999 yilda Qoraxoniylar tomonidan tugatilgan."),
  one(T2, 'Islomni qabul qilgan birinchi turkiy sulola qaysi?', ['Qoraxoniylar', "G'aznaviylar", 'Saljuqiylar', "Xorazmshoh-Anushteginlar"], 'a',
    "Qoraxoniylar hukmdori Sotuq Bug'roxon X asrda islomni qabul qilgan. Shu sababli Qoraxoniylar islomni qabul qilgan ilk turkiy sulola hisoblanadi."),
  one(T2, "«Devonu lug'otit turk» asarining muallifi kim?", ['Yusuf Xos Hojib', 'Ahmad Yugnakiy', "Mahmud Koshg'ariy", 'Abu Rayhon Beruniy'], 'c',
    "«Devonu lug'otit turk» — Mahmud Koshg'ariy tomonidan 1072–1074 yillarda yozilgan turkiy tillar lug'ati va qomusiy asar."),
  one(T2, "Yusuf Xos Hojibning «Qutadg'u bilig» dostoni qaysi sulola davrida yozilgan?", ['Somoniylar', "G'aznaviylar", 'Xorazmshohlar', 'Qoraxoniylar'], 'd',
    "«Qutadg'u bilig» 1069–1070 yillarda yozilgan va Qoraxoniylar hukmdoriga taqdim etilgan. Asarda davlatni adolat bilan boshqarish g'oyalari bayon qilingan."),
  one(T2, "G'aznaviylar davlatining eng qudratli hukmdori, Hindistonga ko'plab yurishlar qilgan sulton kim?", ["Mahmud G'aznaviy", 'Alptegin', 'Ismoil Somoniy', "Tug'rulbek"], 'a',
    "Sulton Mahmud G'aznaviy (998–1030 yillarda hukmronlik qilgan) davrida G'aznaviylar davlati eng katta hududga erishgan, Hindistonga ko'p marta yurish qilingan."),
  one(T2, '1040 yilgi Dandanakon jangida kim g\'alaba qozongan?', ["G'aznaviylar", 'Saljuqiylar', 'Qoraxoniylar', 'Somoniylar'], 'b',
    "1040 yilda Dandanakon jangida Saljuqiylar Mas'ud G'aznaviy qo'shinini yengib, Xurosonni egallagan. Bu Saljuqiylar davlatining yuksalishiga yo'l ochgan."),
  one(T2, 'Abu Ali ibn Sinoning tibbiyotga oid mashhur asari qaysi?', ['«Hindiston»', '«Siyosatnoma»', '«Tib qonunlari»', '«Al-jabr val-muqobala»'], 'c',
    "«Tib qonunlari» (Al-Qonun fit-tib) — Ibn Sinoning shoh asari. U Yevropada asrlar davomida tibbiyot darsligi sifatida foydalanilgan."),
  one(T2, '«Algebra» atamasi qaysi olim asarining nomidan kelib chiqqan?', ["Ahmad al-Farg'oniy", 'Abu Nasr Forobiy', "Mirzo Ulug'bek", 'Muhammad Muso al-Xorazmiy'], 'd',
    "Al-Xorazmiyning «Al-kitob al-muxtasar fi hisob al-jabr val-muqobala» asari nomidagi «al-jabr» so'zidan «algebra» atamasi kelib chiqqan. Olim Bag'doddagi «Bayt ul-hikma»da faoliyat yuritgan."),
  // daraja testi
  one(T2, "Mo'g'ullarning Movarounnahr va Xorazmga bosqini qaysi yillarda bo'lgan?", ['1219–1221', '1370–1380', '1040–1050', '999–1005'], 'a',
    "Chingizxon 1219 yilda Xorazmshohlar davlatiga yurish boshlagan; 1221 yilga kelib Movarounnahr va Xorazm bosib olingan."),
  one(T2, "Mo'g'ullarga qarshi kurashib, 1221 yilda Sind (Hind) daryosi bo'yida Chingizxon bilan jang qilgan Xorazmshoh kim?", ['Muhammad Xorazmshoh', 'Temur Malik', 'Jaloliddin Manguberdi', 'Mahmud Torobiy'], 'c',
    "Jaloliddin Manguberdi mo'g'ullarga qarshi uzoq yillar kurashgan. 1221 yilda Sind daryosi bo'yidagi jangda u Chingizxon qo'shiniga qarshi qahramonona jang qilgan."),
  // mock #1
  one(T2, 'Arab sarkardasi Qutayba ibn Muslim Samarqandni qachon egallagan?', ['VI asr o\'rtalarida', 'VIII asr boshida', 'X asr oxirida', 'XII asr boshida'], 'b',
    "Qutayba ibn Muslim VIII asr boshida Movarounnahrni bosib olgan; Samarqand 712 yilda egallangan."),
  one(T2, "VIII asrda arablar hukmronligiga qarshi «oq kiyimlilar» qo'zg'oloniga kim boshchilik qilgan?", ['Muqanna', 'Rofe ibn Lays', 'Mahmud Torobiy', 'Spitamen'], 'a',
    "VIII asrning 70-yillarida Muqanna boshchiligida Abbosiylar hukmronligiga qarshi qo'zg'olon ko'tarilgan. Qo'zg'olonchilar oq kiyim kiygani uchun «oq kiyimlilar» deb atalgan."),
  yil(T2, 'Turk xoqonligi qaysi yili tashkil topgan?', '552',
    "Turk xoqonligi 552 yilda Bumin boshchiligida tashkil topgan. Keyinchalik u O'rta Osiyoning katta qismini o'z tarkibiga olgan."),
  one(T2, "Beruniy va Ibn Sino faoliyat ko'rsatgan, XI asr boshida Xorazmda tashkil topgan ilmiy markaz qanday nomlanadi?", ['Bayt ul-hikma', "Ulug'bek rasadxonasi", 'Nizomiya madrasasi', "Ma'mun akademiyasi"], 'd',
    "Ma'mun akademiyasi XI asr boshida Xorazmshoh Ma'mun ibn Ma'mun saroyida, Gurganjda tashkil topgan. Unda Beruniy, Ibn Sino kabi olimlar ijod qilgan."),
  one(T2, "Hadislar to'plami «Al-Jome' as-sahih» muallifi kim?", ['Imom Termiziy', 'Imom Buxoriy', "Burhoniddin Marg'inoniy", 'Abu Mansur Moturidiy'], 'b',
    "«Al-Jome' as-sahih» — Imom Buxoriy (810–870) to'plagan eng ishonchli hadislar to'plami. Imom Buxoriy Samarqand yaqinidagi Xartang qishlog'ida dafn etilgan."),
  // mock #2
  many(T2, 'Quyidagi olimlardan qaysilari Xorazmda tug\'ilgan?', ['Abu Ali ibn Sino', 'Muhammad Muso al-Xorazmiy', 'Abu Nasr Forobiy', 'Abu Rayhon Beruniy', 'Imom Buxoriy'], ['b', 'd'],
    "Al-Xorazmiy va Beruniy (973 yilda Kat shahrida tug'ilgan) — Xorazm farzandlari. Ibn Sino Buxoro yaqinidagi Afshonada, Forobiy Forob (O'tror)da, Imom Buxoriy Buxoroda tug'ilgan."),
  one(T2, "1238 yilda Buxoroda mo'g'ullarga qarshi qo'zg'olonga kim boshchilik qilgan?", ['Jaloliddin Manguberdi', 'Temur Malik', 'Muqanna', 'Mahmud Torobiy'], 'd',
    "1238 yilda Buxoro yaqinidagi Torob qishlog'idan chiqqan Mahmud Torobiy mo'g'ullar zulmiga qarshi xalq qo'zg'oloniga boshchilik qilgan."),
  one(T2, "Movarounnahr Chingizxonning qaysi o'g'liga ulus qilib berilgan?", ["Chig'atoy", "Jo'chi", "O'qtoy", 'Tuluy'], 'a',
    "Chingizxon bosib olingan yerlarni o'g'illari o'rtasida taqsimlagan; Movarounnahr Chig'atoy ulusi tarkibiga kirgan."),
  one(T2, "Sharqda «Muallimi soniy» («Ikkinchi muallim», Arastudan keyingi) nomini olgan faylasuf kim?", ['Abu Ali ibn Sino', 'Abu Nasr Forobiy', 'Abu Rayhon Beruniy', 'Muhammad Muso al-Xorazmiy'], 'b',
    "Abu Nasr Forobiy Arastu asarlarini sharhlagani va falsafaga qo'shgan hissasi uchun «Muallimi soniy» — «Ikkinchi muallim» deb ulug'langan."),
  one(T2, "Qohirada Nil daryosi suvi sathini o'lchaydigan inshoot (Miqyos an-Nil) qurilishiga rahbarlik qilgan vatandoshimiz kim?", ['Muhammad Muso al-Xorazmiy', 'Abu Rayhon Beruniy', "Ahmad al-Farg'oniy", "Mahmud Koshg'ariy"], 'c',
    "Ahmad al-Farg'oniy IX asrda Qohirada Nil suvi sathini o'lchovchi inshootni barpo etgan. Yevropada u Alfraganus nomi bilan mashhur bo'lgan."),
];

// ---------------------------------------------------------------- Amir Temur va Temuriylar (23)
const P3: SeedQuestion[] = [
  one(T3, 'Amir Temur qaysi yili tug\'ilgan?', ['1336', '1370', '1405', '1320'], 'a',
    "Amir Temur 1336 yil 9 aprelda Kesh (Shahrisabz) yaqinidagi Xo'ja Ilg'or qishlog'ida tug'ilgan."),
  one(T3, 'Amir Temur davlatining poytaxti qaysi shahar bo\'lgan?', ['Buxoro', 'Hirot', 'Samarqand', 'Shahrisabz'], 'c',
    "Amir Temur 1370 yilda hokimiyatni qo'lga olgach, Samarqandni poytaxt qilgan va uni ulug'vor inshootlar bilan obod etgan."),
  one(T3, 'Amir Temur 1402 yilgi Anqara jangida kimni mag\'lub etgan?', ['To\'xtamishxonni', 'Usmonli sulton Boyazid I (Yildirim)ni', 'Husayn Boyqaroni', "Mahmud G'aznaviyni"], 'b',
    "1402 yilda Anqara yaqinidagi jangda Amir Temur Usmonli sultoni Boyazid I Yildirimni mag'lub etib, asirga olgan."),
  one(T3, "Amir Temur Oltin O'rda xoni To'xtamishni 1395 yilda qaysi daryo bo'yidagi jangda tor-mor etgan?", ['Sirdaryo', 'Amudaryo', 'Dnepr', 'Terek'], 'd',
    "1395 yilda Terek daryosi bo'yidagi jangda Amir Temur To'xtamish qo'shinini tor-mor etgan. Bu Oltin O'rdaning zaiflashishiga olib kelgan."),
  one(T3, '«Kuch — adolatdadir» shiori kimga tegishli?', ['Amir Temur', 'Zahiriddin Muhammad Bobur', "Mirzo Ulug'bek", 'Muhammad Shayboniyxon'], 'a',
    "«Kuch — adolatdadir» — Amir Temurning mashhur shiori. U davlat boshqaruvida adolatni asosiy tamoyil deb bilgan."),
  one(T3, "Mirzo Ulug'bek rasadxonasi qaysi shaharda qurilgan?", ['Hirot', 'Termiz', 'Buxoro', 'Samarqand'], 'd',
    "Mirzo Ulug'bek XV asrning 20-yillarida Samarqand yaqinidagi Ko'hak (Cho'ponota) tepaligida rasadxona qurdirgan."),
  one(T3, "Husayn Boyqaro saroyida vazir bo'lgan, «Xamsa» asarini yaratgan shoir kim?", ['Lutfiy', 'Abdurahmon Jomiy', 'Alisher Navoiy', 'Zahiriddin Muhammad Bobur'], 'c',
    "Alisher Navoiy (1441–1501) Hirotda Husayn Boyqaro saroyida vazir bo'lgan. U turkiy tilda besh dostondan iborat «Xamsa»ni yaratgan."),
  one(T3, 'Zahiriddin Muhammad Bobur 1526 yilgi Panipat jangida kimni yengib, Hindistonda yangi davlatga asos solgan?', ['Shayboniyxonni', 'Rano Sangoni', 'Shoh Ismoilni', "Ibrohim Lo'diyni"], 'd',
    "1526 yilda Panipat jangida Bobur Dehli sultoni Ibrohim Lo'diyni yengib, Hindistonda Boburiylar davlatiga asos solgan."),
  // daraja testi
  yil(T3, 'Amir Temur Balx qurultoyida hokimiyatni qo\'lga olgan yil qaysi?', '1370',
    "1370 yilda Balxda o'tkazilgan qurultoyda Amir Temur hukmdor deb e'lon qilingan va Samarqand poytaxt etib belgilangan."),
  one(T3, '«Boburnoma» asarining muallifi kim?', ['Zahiriddin Muhammad Bobur', 'Gulbadanbegim', 'Alisher Navoiy', 'Sharafuddin Ali Yazdiy'], 'a',
    "«Boburnoma» — Zahiriddin Muhammad Bobur (1483–1530) yozgan memuar asar. Unda Movarounnahr, Afg'oniston va Hindiston tarixi, tabiati va xalqlari tasvirlangan."),
  one(T3, "Mirzo Ulug'bek tuzgan mashhur yulduzlar jadvali qanday nomlanadi?", ['«Zafarnoma»', "«Ziji jadidi Ko'ragoniy»", '«Temur tuzuklari»', '«Majolis un-nafois»'], 'b',
    "«Ziji jadidi Ko'ragoniy» — Ulug'bek rasadxonasida tuzilgan astronomik jadval. Unda mingdan ortiq yulduzning o'rni ko'rsatilgan."),
  // mock #1
  one(T3, 'Amir Temur qaysi yili vafot etgan?', ['1402', '1409', '1405', '1449'], 'c',
    "Amir Temur 1405 yil 18 fevralda Xitoyga yurish paytida O'tror shahrida vafot etgan va Samarqanddagi Go'ri Amir maqbarasiga dafn qilingan."),
  one(T3, 'Amir Temur va temuriylar dafn etilgan Samarqanddagi maqbara qanday nomlanadi?', ["Go'ri Amir", 'Ismoil Somoniy maqbarasi', 'Bahouddin Naqshband majmuasi', 'Oqsaroy'], 'a',
    "Go'ri Amir maqbarasida Amir Temur, uning o'g'illari va nabiralari, jumladan Mirzo Ulug'bek dafn etilgan."),
  one(T3, "Kastiliya qiroli tomonidan Amir Temur saroyiga elchi qilib yuborilgan va Samarqandni o'z kundaliklarida tasvirlagan shaxs kim?", ['Marko Polo', 'Rui Gonsales de Klavixo', 'Ibn Battuta', 'Afanasiy Nikitin'], 'b',
    "Ispaniyalik elchi Rui Gonsales de Klavixo 1404 yilda Samarqandda bo'lgan va Amir Temur saroyi hamda shahar hayotini kundaliklarida batafsil tasvirlagan."),
  many(T3, "Mirzo Ulug'bek bilan bog'liq ma'lumotlar qaysilar?", ['Hindistonda Boburiylar davlatiga asos solgan', 'Samarqandda rasadxona qurdirgan', "«Xamsa» dostonlarini yozgan", 'Anqara jangida Boyazidni yenggan', 'Samarqanddagi Registonda madrasa qurdirgan'], ['b', 'e'],
    "Mirzo Ulug'bek Samarqandda rasadxona va Registonda madrasa (1417–1420) qurdirgan. Boburiylar davlatiga Bobur asos solgan, «Xamsa»ni Navoiy yozgan, Anqara jangida Amir Temur g'olib chiqqan."),
  one(T3, 'Temuriylar davrida Hirotda ijod qilgan mashhur miniatyura (musavvirlik) ustasi kim?', ["Mahmud Koshg'ariy", 'Lutfiy', 'Ali Qushchi', 'Kamoliddin Behzod'], 'd',
    "Kamoliddin Behzod — Husayn Boyqaro davrida Hirotda ijod qilgan buyuk musavvir, Sharq miniatyura san'atining yirik namoyandasi."),
  one(T3, 'Shohrux Mirzo davlatining poytaxti qaysi shahar bo\'lgan?', ['Hirot', 'Samarqand', 'Buxoro', 'Balx'], 'a',
    "Amir Temurning o'g'li Shohrux Mirzo Hirotni poytaxt qilgan; Samarqandni esa uning o'g'li Mirzo Ulug'bek boshqargan."),
  // mock #2
  one(T3, "Alisher Navoiyning turkiy tilning boyligini fors tili bilan qiyoslab isbotlagan asari qaysi?", ["«Mahbub ul-qulub»", "«Muhokamat ul-lug'atayn»", '«Boburnoma»', "«Qutadg'u bilig»"], 'b',
    "«Muhokamat ul-lug'atayn» («Ikki til muhokamasi») 1499 yilda yozilgan. Navoiy unda turkiy tilning imkoniyatlari fors tilidan kam emasligini isbotlagan."),
  yil(T3, "Mirzo Ulug'bek qaysi yili tug'ilgan?", '1394',
    "Mirzo Ulug'bek 1394 yilda tug'ilgan, 1449 yilda o'ldirilgan. Uning 600 yillik yubileyi 1994 yilda nishonlangan."),
  one(T3, 'Amir Temur yurishlari tarixini bayon qilgan «Zafarnoma» asarlaridan birining muallifi kim?', ['Mirxond', 'Hofiz Tanish Buxoriy', 'Sharafuddin Ali Yazdiy', 'Abdurazzoq Samarqandiy'], 'c',
    "Sharafuddin Ali Yazdiy «Zafarnoma» asarida Amir Temur hayoti va yurishlarini batafsil yoritgan. Bu asar temuriylar davrining muhim tarixiy manbasi hisoblanadi."),
  one(T3, 'Amir Temur 1398 yilda qaysi shaharni egallagan?', ['Moskva', 'Dehli', 'Pekin', 'Konstantinopol'], 'b',
    "Amir Temur 1398 yilda Hindistonga yurish qilib, Dehlini egallagan."),
  one(T3, "Amir Temurning vorisi etib tayinlangan, biroq 1403 yilda vafot etgan nabirasi kim? (Go'ri Amir dastlab uning uchun qurilgan.)", ["Mirzo Ulug'bek", 'Xalil Sulton', 'Shohrux Mirzo', 'Muhammad Sulton'], 'd',
    "Muhammad Sulton Amir Temurning sevimli nabirasi va vorisi bo'lgan. U 1403 yilda vafot etgan; Go'ri Amir maqbarasi dastlab uning xotirasiga qurilgan."),
  one(T3, 'Samarqanddagi Bibixonim masjidi kimning nomi bilan bog\'liq?', ['Gavharshodbegim', 'Amir Temurning rafiqasi Saroymulkxonim', 'Nodirabegim', 'Gulbadanbegim'], 'b',
    "Bibixonim jome masjidi 1399–1404 yillarda Amir Temur buyrug'i bilan qurilgan. Xalq orasida u Temurning katta xotini Saroymulkxonim (Bibixonim) nomi bilan ataladi."),
];

// ---------------------------------------------------------------- Xonliklar davri (20)
const P4: SeedQuestion[] = [
  one(T4, "Qo'qon xonligiga qaysi yili asos solingan?", ['1709', '1512', '1747', '1601'], 'a',
    "Qo'qon xonligiga 1709 yilda Shohruxbiy asos solgan. Xonlikni ming urug'idan chiqqan sulola boshqargan."),
  one(T4, 'Xiva xonligi qaysi yili tashkil topgan?', ['1709', '1868', '1500', '1512'], 'd',
    "Xiva (Xorazm) xonligi 1512 yilda Elbarsxon tomonidan tashkil etilgan."),
  one(T4, 'Muhammad Shayboniyxon 1510 yilda qayerda va kimga qarshi jangda halok bo\'lgan?', ["Panipatda Ibrohim Lo'diyga qarshi", 'Anqarada Boyazidga qarshi', 'Marv yaqinida Eron shohi Ismoil Safaviyga qarshi', 'Andijonda Boburga qarshi'], 'c',
    "1510 yilda Marv yaqinidagi jangda Shayboniyxon Eron shohi Ismoil Safaviy qo'shinidan mag'lub bo'lib, halok bo'lgan."),
  one(T4, "«Shajarai turk» asarining muallifi bo'lgan Xiva xoni kim?", ['Muhammad Rahimxon II', 'Abulg\'ozi Bahodirxon', 'Elbarsxon', 'Asfandiyorxon'], 'b',
    "Abulg'ozi Bahodirxon — XVII asrda Xiva xonligini boshqargan hukmdor va tarixchi. U «Shajarai turk» va «Shajarai tarokima» asarlarini yozgan."),
  one(T4, "Qo'qon xoni Umarxonning rafiqasi bo'lgan mashhur shoira kim?", ['Uvaysiy', 'Zebunniso', 'Mahzuna', 'Nodirabegim'], 'd',
    "Nodirabegim — Umarxonning rafiqasi, o'zbek, fors va tojik tillarida ijod qilgan shoira. U Qo'qonda madrasa va boshqa inshootlar qurdirgan."),
  one(T4, 'Buxoro xonligida Shayboniylardan keyin hokimiyat tepasiga kelgan sulola qaysi?', ["Mang'itlar", 'Ashtarxoniylar (Joniylar)', 'Minglar', "Qo'ng'irotlar"], 'b',
    "XVII asr boshida Buxoroda Shayboniylar o'rnini Ashtarxoniylar (Joniylar) egallagan. XVIII asr o'rtalarida ular o'rniga Mang'itlar sulolasi keldi."),
  one(T4, "Xivadagi Ichan qal'a YuNESKO Butunjahon merosi ro'yxatiga qaysi yili kiritilgan?", ['1990', '1993', '2000', '2001'], 'a',
    "Ichan qal'a 1990 yilda O'zbekistondan birinchi bo'lib YuNESKO Butunjahon merosi ro'yxatiga kiritilgan."),
  one(T4, 'Samarqand Registonidagi Sherdor madrasasini kim qurdirgan?', ["Mirzo Ulug'bek", "Yalangto'shbiy Bahodir", 'Abdullaxon II', 'Amir Temur'], 'b',
    "Sherdor madrasasi 1619–1636 yillarda Samarqand hokimi Yalangto'shbiy Bahodir tomonidan qurdirilgan. Uning peshtoqida sher (yo'lbars) tasviri bor."),
  // daraja testi
  one(T4, "Buxoro amirligidagi Mang'itlar sulolasining so'nggi hukmdori kim?", ['Said Olimxon', 'Amir Muzaffar', 'Amir Haydar', 'Shohmurod'], 'a',
    "Said Olimxon Buxoroning so'nggi amiri bo'lgan. 1920 yilda Qizil Armiya Buxoroni egallagach, u Afg'onistonga qochib ketgan."),
  one(T4, "Qo'qon xonligi Rossiya imperiyasi tomonidan qaysi yili tugatilgan?", ['1868', '1873', '1876', '1865'], 'c',
    "1876 yilda Qo'qon xonligi tugatilib, uning hududida Farg'ona viloyati tashkil etilgan va Turkiston general-gubernatorligiga qo'shilgan."),
  // mock #1
  one(T4, '1740 yilda Buxoro va Xiva xonliklariga yurish qilgan Eron hukmdori kim?', ['Shoh Abbos I', 'Shoh Ismoil', 'Karimxon Zand', 'Nodirshoh'], 'd',
    "Eron hukmdori Nodirshoh 1740 yilda Buxoro va Xiva xonliklariga yurish qilib, ularni o'ziga bo'ysundirgan."),
  one(T4, '«Abdullanoma» («Sharafnomai shohiy») asari qaysi hukmdor haqida yozilgan?', ['Abdullaxon II', 'Ubaydullaxon', 'Muhammad Shayboniyxon', 'Imomqulixon'], 'a',
    "Hofiz Tanish Buxoriy «Abdullanoma» asarida XVI asrda hukmronlik qilgan Shayboniy Abdullaxon II davri voqealarini bayon etgan."),
  many(T4, "Qo'qon xonligi hukmdorlari kimlar?", ["Abulg'ozi Bahodirxon", 'Elbarsxon', 'Umarxon', 'Amir Muzaffar', 'Xudoyorxon'], ['c', 'e'],
    "Umarxon va Xudoyorxon Qo'qon xonlari bo'lgan. Abulg'ozi Bahodirxon va Elbarsxon — Xiva xonlari, Amir Muzaffar — Buxoro amiri."),
  one(T4, 'Xivadagi chala qolgan Kalta minor minorasi qaysi xon davrida qurila boshlagan?', ['Asfandiyorxon', 'Muhammad Aminxon', "Abulg'ozixon", 'Elbarsxon'], 'b',
    "Kalta minor XIX asr o'rtalarida Muhammad Aminxon buyrug'i bilan qurila boshlagan. Xon vafotidan so'ng qurilish to'xtab, minora chala qolgan."),
  one(T4, 'Xiva xonligi qaysi yili Rossiya imperiyasiga vassal (qaram) davlatga aylangan?', ['1868', '1876', '1873', '1920'], 'c',
    "1873 yilda rus qo'shinlari Xivani egallagan; Gandimiyon shartnomasiga ko'ra xonlik Rossiyaga qaram bo'lib qolgan."),
  // mock #2
  one(T4, "Munis boshlagan «Firdavs ul-iqbol» tarixiy asarini davom ettirgan Xiva tarixchisi va shoiri kim?", ['Ogahiy', 'Bayoniy', 'Feruz', 'Nodira'], 'a',
    "Shermuhammad Munis «Firdavs ul-iqbol» asarini yozishni boshlagan, uning vafotidan so'ng jiyani Muhammad Rizo Ogahiy asarni yakunlagan."),
  one(T4, "Qaysi Xiva xoni «Feruz» taxallusi bilan she'rlar yozgan va madaniyat homiysi bo'lgan?", ["Abulg'ozixon", 'Asfandiyorxon', 'Muhammad Rahimxon II', 'Elbarsxon'], 'c',
    "Muhammad Rahimxon II (Feruz) shoir va madaniyat homiysi bo'lgan; uning davrida Xivada toshbosma (litografiya) yo'lga qo'yilgan. 1873 yilda xonlik uning davrida Rossiyaga qaram bo'lib qolgan."),
  one(T4, "Qo'qon xonligida 1873–1876 yillarda Xudoyorxon va rus bosqiniga qarshi qo'zg'olonga kim boshchilik qilgan?", ['Dukchi Eshon', "Po'latxon", 'Madaminbek', 'Alimqul'], 'b',
    "1873–1876 yillardagi qo'zg'olonga Po'latxon boshchilik qilgan. Qo'zg'olon bostirilgach, 1876 yilda Qo'qon xonligi tugatilgan."),
  one(T4, "Buxoroda Mang'itlar sulolasi hukmronligi qachon boshlangan?", ['XVI asr boshida', "XVIII asr o'rtalarida", 'XIX asr oxirida', "XV asr o'rtalarida"], 'b',
    "XVIII asr o'rtalarida Buxoroda Ashtarxoniylar o'rniga Mang'itlar sulolasi hokimiyat tepasiga kelgan. Bu sulola 1920 yilgacha hukmronlik qilgan."),
  one(T4, "Xivada 1804 yildan hukmronlik qilgan sulola qaysi?", ["Mang'itlar", 'Minglar', 'Ashtarxoniylar', "Qo'ng'irotlar"], 'd',
    "1804 yilda Eltuzarxon xon unvonini olib, Xivada Qo'ng'irotlar sulolasi hukmronligini boshlagan. Bu sulola 1920 yilgacha hukmronlik qilgan."),
];

// ---------------------------------------------------------------- Rossiya imperiyasi va mustamlaka davri (20)
const P5: SeedQuestion[] = [
  one(T5, 'Toshkent Rossiya imperiyasi qo\'shinlari tomonidan qaysi yili bosib olingan?', ['1865', '1867', '1868', '1873'], 'a',
    "1865 yilda general M. G. Chernyayev qo'shinlari Toshkentni bosib olgan."),
  one(T5, 'Turkiston general-gubernatorligi qaysi yili tashkil etilgan?', ['1865', '1898', '1876', '1867'], 'd',
    "Turkiston general-gubernatorligi 1867 yilda tashkil etilgan, markazi Toshkent bo'lgan."),
  one(T5, 'Turkiston general-gubernatorligining birinchi general-gubernatori kim?', ['M. G. Chernyayev', 'M. D. Skobelev', 'K. P. fon Kaufman', 'A. N. Kuropatkin'], 'c',
    "Konstantin Petrovich fon Kaufman 1867 yilda Turkistonning birinchi general-gubernatori etib tayinlangan."),
  one(T5, '1898 yilgi Andijon qo\'zg\'oloniga kim boshchilik qilgan?', ["Po'latxon", 'Alimqul', 'Mahmudxo\'ja Behbudiy', 'Dukchi Eshon'], 'd',
    "1898 yilda Andijonda chor hukumatiga qarshi qo'zg'olonga Dukchi Eshon (Muhammad Ali Xalfa) boshchilik qilgan. Qo'zg'olon shafqatsizlarcha bostirilgan."),
  one(T5, "1916 yilda Jizzaxda ayniqsa kuchli bo'lgan xalq qo'zg'olonining asosiy sababi nima edi?", ["Mahalliy aholini front orti ishlariga (mardikorlikka) olish haqidagi podsho farmoni", "Paxta narxining keskin oshishi", "Temir yo'l qurilishining boshlanishi", "Xiva xonligining tugatilishi"], 'a',
    "1916 yil 25 iyundagi podsho farmoniga ko'ra mahalliy erkaklar front orti ishlariga safarbar qilinishi kerak edi. Bu Turkistonda, ayniqsa Jizzaxda katta qo'zg'olonga sabab bo'lgan."),
  one(T5, "O'zbek tilidagi birinchi drama — «Padarkush» asarining muallifi kim?", ['Abdulla Avloniy', "Mahmudxo'ja Behbudiy", 'Abdurauf Fitrat', 'Hamza Hakimzoda Niyoziy'], 'b',
    "«Padarkush» — Mahmudxo'ja Behbudiy yozgan ilk o'zbek dramasi. Asarda jaholat qoralanib, ilm olishga da'vat etilgan."),
  one(T5, "Jadidchilik harakatining asoschilaridan biri, «Tarjimon» gazetasini chiqargan qrimlik ma'rifatparvar kim?", ['Ismoilbek Gasprinskiy', 'Munavvar qori Abdurashidxonov', 'Abdurauf Fitrat', "Abdulhamid Cho'lpon"], 'a',
    "Ismoilbek Gasprinskiy «usuli jadid» (yangi usul) maktablari g'oyasini ilgari surgan va «Tarjimon» gazetasini nashr etgan. U jadidchilikning asoschilaridan biri hisoblanadi."),
  one(T5, 'Jadidlar ochgan yangi usul maktablarining asosiy xususiyati nima edi?', ['Faqat diniy matnlarni yod oldirish', "Ta'limni faqat rus tilida olib borish", "Tovush usulida savod o'rgatish va dunyoviy fanlarni ham o'qitish", "Faqat qizlar uchun ochilganligi"], 'c',
    "Jadid maktablarida savod tovush usuli (usuli savtiya) bilan tez o'rgatilgan, diniy bilimlar bilan birga matematika, geografiya, tarix kabi dunyoviy fanlar ham o'qitilgan."),
  // daraja testi
  one(T5, "1865 yilda Toshkent mudofaasida halok bo'lgan Qo'qon sarkardasi kim?", ['Yoqubbek', 'Alimqul', 'Madaminbek', 'Dukchi Eshon'], 'b',
    "Qo'qon xonligining lashkarboshisi Alimqul 1865 yilda Toshkentni rus qo'shinlaridan himoya qilish paytida halok bo'lgan."),
  one(T5, 'Samarqand Rossiya qo\'shinlari tomonidan qaysi yili egallangan?', ['1865', '1873', '1868', '1876'], 'c',
    "1868 yilda rus qo'shinlari Samarqandni egallagan; shu yili Buxoro amirligi Rossiyaga qaram bo'lib qolgan."),
  // mock #1
  one(T5, "O'zbek tilidagi ilk gazeta — «Turkiston viloyatining gazeti» qaysi yildan chiqa boshlagan?", ['1870', '1905', '1913', '1917'], 'a',
    "«Turkiston viloyatining gazeti» 1870 yildan Toshkentda chiqa boshlagan. U o'zbek tilidagi birinchi gazeta hisoblanadi."),
  yil(T5, "Toshkentda vabo epidemiyasi paytida ma'muriyatning qo'pol choralariga qarshi «vabo isyoni» qaysi yili bo'lgan?", '1892',
    "1892 yilda Toshkentda vabo tarqalganda ma'muriyatning qo'pol choralari aholining noroziligiga sabab bo'lgan va «vabo isyoni» ko'tarilgan."),
  one(T5, 'Mahmudxo\'ja Behbudiy Samarqandda nashr etgan jurnal qaysi?', ['«Tarjimon»', '«Oyina»', '«Sadoi Turkiston»', '«Turkiston viloyatining gazeti»'], 'b',
    "«Oyina» jurnalini Mahmudxo'ja Behbudiy 1913 yildan Samarqandda nashr etgan. U jadidlarning muhim matbuot nashrlaridan biri edi."),
  one(T5, "Abdulla Avloniyning axloqiy-ta'limiy asari qaysi?", ['«Padarkush»', '«Munozara»', '«O\'tkan kunlar»', '«Turkiy guliston yoxud axloq»'], 'd',
    "«Turkiy guliston yoxud axloq» — Abdulla Avloniyning yangi usul maktablari uchun yozgan darslik-asari. Unda yaxshi va yomon xulqlar haqida so'z yuritilgan."),
  one(T5, 'Rossiya imperiyasi Turkistonni asosan qaysi xomashyo bazasiga aylantirishga intilgan?', ['Neft', "Ko'mir", 'Paxta', 'Choy'], 'c',
    "Chor Rossiyasi Turkistonni to'qimachilik sanoati uchun paxta xomashyosi bazasiga aylantirgan; Amerika navli paxta ekish kengaytirilgan."),
  // mock #2
  one(T5, "1868 yilda Buxoro amirligi Rossiyaga qaram bo'lib qolganida amir kim edi?", ['Amir Muzaffar', 'Said Olimxon', 'Amir Haydar', 'Shohmurod'], 'a',
    "1868 yilda Amir Muzaffar qo'shinlari mag'lub bo'lgach, Buxoro amirligi Rossiya bilan shartnoma tuzib, unga qaram davlatga aylangan."),
  one(T5, "Abdurauf Fitratning «Munozara» asarida asosan qanday g'oya ilgari surilgan?", ["Paxta yakkahokimligini kuchaytirish", "Ta'limni isloh qilish va yangi usul maktablari zarurligi", 'Xonliklarni urush yo\'li bilan birlashtirish', 'Rus tilini yagona davlat tili qilish'], 'b',
    "«Munozara»da buxorolik mudarris va yevropalik kishi o'rtasidagi bahs orqali ta'limni isloh qilish, yangi usul maktablarini ochish zarurligi asoslab berilgan."),
  many(T5, 'Jadidchilik harakati namoyandalari kimlar?', ['Muhammad Rahimxon II', 'Amir Muzaffar', 'Munavvar qori Abdurashidxonov', "Mahmudxo'ja Behbudiy", 'K. P. fon Kaufman'], ['c', 'd'],
    "Munavvar qori Abdurashidxonov va Mahmudxo'ja Behbudiy — Turkiston jadidlarining yetakchilari. Muhammad Rahimxon II — Xiva xoni, Amir Muzaffar — Buxoro amiri, Kaufman — general-gubernator."),
  one(T5, "Turkiston general-gubernatorligining ma'muriy markazi qaysi shahar bo'lgan?", ['Samarqand', 'Toshkent', "Qo'qon", 'Orenburg'], 'b',
    "1867 yilda tashkil etilgan Turkiston general-gubernatorligining markazi Toshkent shahri bo'lgan."),
  one(T5, "Jizzax qo'zg'oloni qaysi yili bo'lib o'tgan?", ['1898', '1905', '1916', '1917'], 'c',
    "Jizzax qo'zg'oloni 1916 yilda mahalliy aholini mardikorlikka olish haqidagi farmonga javoban ko'tarilgan va shafqatsiz bostirilgan."),
];

// ---------------------------------------------------------------- Sovet davri (18)
const P6: SeedQuestion[] = [
  one(T6, "O'zbekiston SSR qaysi yili tashkil topgan?", ['1917', '1991', '1936', '1924'], 'd',
    "O'rta Osiyoda milliy-hududiy chegaralash natijasida O'zbekiston SSR 1924 yil 27 oktabrda tashkil topgan."),
  one(T6, "O'zbekiston SSRning birinchi poytaxti qaysi shahar bo'lgan?", ['Toshkent', 'Buxoro', 'Samarqand', "Qo'qon"], 'c',
    "O'zbekiston SSRning dastlabki poytaxti Samarqand bo'lgan; 1930 yilda poytaxt Toshkentga ko'chirilgan."),
  one(T6, "Birinchi o'zbek romani — «O'tkan kunlar» asarining muallifi kim?", ['Abdulla Qodiriy', "Abdulhamid Cho'lpon", 'Oybek', "G'afur G'ulom"], 'a',
    "«O'tkan kunlar» — Abdulla Qodiriyning romani, o'zbek adabiyotidagi birinchi roman. Qodiriy 1938 yilda qatag'on qurboni bo'lgan."),
  one(T6, "1927 yilda boshlangan, ayollarni paranjidan voz kechishga undagan sovet kampaniyasi qanday nomlangan?", ['Kollektivlashtirish', 'Hujum', 'Industrlashtirish', 'Qayta qurish'], 'b',
    "«Hujum» kampaniyasi 1927 yilda boshlangan. U ayollarni paranjidan voz kechishga undagan, biroq zo'ravonlik usullari tufayli ko'plab fojialarga sabab bo'lgan."),
  one(T6, "1938 yilda qatag'on qilingan O'zbekiston SSR rahbarlari kimlar?", ["Sharof Rashidov va Inomjon Usmonxo'jayev", "Usmon Yusupov va Yo'ldosh Oxunboboyev", "Fayzulla Xo'jayev va Akmal Ikromov", 'Islom Karimov va Shukrullo Mirsaidov'], 'c',
    "O'zbekiston SSR Xalq Komissarlari Kengashi raisi Fayzulla Xo'jayev va Kompartiya rahbari Akmal Ikromov 1938 yilda «xalq dushmani» sifatida otib tashlangan."),
  one(T6, "1939 yilda xalq hashari yo'li bilan qisqa muddatda qurilgan yirik inshoot qaysi?", ['Chorvoq suv ombori', 'Toshkent metropoliteni', 'Qoraqum kanali', "Katta Farg'ona kanali"], 'd',
    "Katta Farg'ona kanali 1939 yilda hashar yo'li bilan, taxminan bir yarim oyda qurilgan."),
  one(T6, 'Toshkentdagi kuchli zilzila qachon sodir bo\'lgan?', ['1966 yil 26 aprel', '1941 yil 22 iyun', '1924 yil 27 oktabr', '1989 yil 21 oktabr'], 'a',
    "1966 yil 26 aprelda Toshkentda kuchli zilzila sodir bo'lgan; shahar markazi katta talafot ko'rgan va keyinchalik qayta qurilgan."),
  one(T6, "O'zbek tiliga davlat tili maqomi berish to'g'risidagi qonun qachon qabul qilingan?", ['1991 yil 31 avgust', '1989 yil 21 oktabr', '1992 yil 8 dekabr', '1990 yil 20 iyun'], 'b',
    "«O'zbek SSRning davlat tili haqida»gi qonun 1989 yil 21 oktabrda qabul qilingan. Shu sana O'zbek tili bayrami kuni sifatida nishonlanadi."),
  // daraja testi
  one(T6, "Qoraqalpog'iston ASSR qaysi yili O'zbekiston SSR tarkibiga kirgan?", ['1924', '1929', '1936', '1945'], 'c',
    "Qoraqalpog'iston ASSR 1936 yilda O'zbekiston SSR tarkibiga kiritilgan."),
  one(T6, "Ikkinchi jahon urushida general unvonini olgan birinchi o'zbek kim?", ['Sobir Rahimov', 'Usmon Yusupov', 'Sharof Rashidov', 'Akmal Ikromov'], 'a',
    "Sobir Rahimov Ikkinchi jahon urushida diviziyaga qo'mondonlik qilgan va general unvonini olgan birinchi o'zbek bo'lgan."),
  // mock #1
  one(T6, "1918 yil aprelda RSFSR tarkibida e'lon qilingan respublika qaysi?", ['Buxoro Xalq Sovet Respublikasi', 'Turkiston ASSR', 'Xorazm Xalq Sovet Respublikasi', "Qozog'iston SSR"], 'b',
    "Turkiston Avtonom Sovet Sotsialistik Respublikasi 1918 yil aprelda RSFSR tarkibida e'lon qilingan."),
  one(T6, "1917 yil noyabrda Turkiston muxtoriyati qaysi shaharda e'lon qilingan?", ['Toshkent', 'Samarqand', "Qo'qon", 'Buxoro'], 'c',
    "Turkiston muxtoriyati 1917 yil noyabrda Qo'qonda e'lon qilingan. 1918 yil fevralda bolsheviklar uni qurol kuchi bilan tugatgan."),
  many(T6, '1920 yilda tashkil etilgan xalq sovet respublikalari qaysilar?', ['Turkiston ASSR', 'Buxoro Xalq Sovet Respublikasi', "O'zbekiston SSR", 'Xorazm Xalq Sovet Respublikasi', 'Tojikiston SSR'], ['b', 'd'],
    "1920 yilda Xiva xonligi o'rnida Xorazm XSR, Buxoro amirligi o'rnida Buxoro XSR tuzilgan. Turkiston ASSR 1918 yilda, O'zbekiston SSR 1924 yilda, Tojikiston SSR 1929 yilda tashkil topgan."),
  one(T6, "Sharof Rashidov O'zbekiston Kompartiyasi Markaziy Komitetining birinchi kotibi lavozimida qaysi yillarda ishlagan?", ['1924–1937', '1937–1950', '1983–1989', '1959–1983'], 'd',
    "Sharof Rashidov 1959 yildan 1983 yilda vafot etguniga qadar O'zbekiston Kompartiyasiga rahbarlik qilgan."),
  // mock #2
  yil(T6, "O'zbekiston SSRning Davlat suvereniteti to'g'risidagi Deklaratsiyasi qaysi yili qabul qilingan?", '1990',
    "Davlat suvereniteti to'g'risidagi Deklaratsiya 1990 yil 20 iyunda O'zbekiston SSR Oliy Kengashi tomonidan qabul qilingan."),
  one(T6, "Islom Karimov O'zbekiston SSR Prezidenti etib qachon saylangan?", ['1991 yil 29 dekabr', '1990 yil 24 mart', '1992 yil 8 dekabr', '1991 yil 31 avgust'], 'b',
    "1990 yil 24 martda O'zbekiston SSR Oliy Kengashi Islom Karimovni respublika Prezidenti etib saylagan."),
  one(T6, "1918–1920-yillarda Farg'ona vodiysida kuchaygan, sovet hokimiyatiga qarshi qurolli harakat hozirgi tarixshunoslikda qanday nomlanadi?", ['Istiqlolchilik harakati', 'Jadidchilik', 'Hujum', 'Mardikorlik'], 'a',
    "Sovet hokimiyatiga qarshi qurolli kurash sovet tarixshunosligida «bosmachilik» deb atalgan; hozir u istiqlolchilik harakati deb baholanadi. Uning yetakchilari orasida Ergash qo'rboshi, Madaminbek, Kurshermat bo'lgan."),
  one(T6, 'Orol dengizi fojiasining asosiy sababi nima?', ['Kuchli zilzilalar', "Iqlimning keskin sovishi", "Amudaryo va Sirdaryo suvining sug'orish uchun haddan ziyod olinishi", 'Dengizda neft qazib olinishi'], 'c',
    "Sovet davrida paxta maydonlarini kengaytirish uchun Amudaryo va Sirdaryo suvi haddan ziyod olingan. Natijada Orol dengiziga suv kam yetib borib, u qurib qola boshlagan."),
];

// ---------------------------------------------------------------- Mustaqil O'zbekiston (21)
const P7: SeedQuestion[] = [
  one(T7, "O'zbekiston Respublikasining davlat mustaqilligi qachon e'lon qilingan?", ['1991 yil 31 avgust', '1991 yil 1 sentabr', '1992 yil 8 dekabr', '1990 yil 20 iyun'], 'a',
    "1991 yil 31 avgustda Oliy Kengash O'zbekistonning davlat mustaqilligini e'lon qilgan. 1 sentabr Mustaqillik kuni deb belgilangan."),
  one(T7, "O'zbekiston Respublikasi Konstitutsiyasi qachon qabul qilingan?", ['1991 yil 18 noyabr', '1992 yil 8 dekabr', '1992 yil 2 iyul', '1994 yil 1 iyul'], 'b',
    "O'zbekiston Respublikasi Konstitutsiyasi 1992 yil 8 dekabrda Oliy Kengash sessiyasida qabul qilingan. Bu kun Konstitutsiya kuni sifatida nishonlanadi."),
  one(T7, "O'zbekiston qaysi sanada Birlashgan Millatlar Tashkilotiga a'zo bo'lgan?", ['1991 yil 29 dekabr', '1993 yil 2 sentabr', '1992 yil 2 mart', '1992 yil 10 dekabr'], 'c',
    "O'zbekiston 1992 yil 2 martda BMTga to'laqonli a'zo bo'lgan."),
  one(T7, "O'zbekiston Respublikasining Davlat bayrog'i qachon qabul qilingan?", ['1992 yil 2 iyul', '1992 yil 10 dekabr', '1993 yil 2 sentabr', '1991 yil 18 noyabr'], 'd',
    "Davlat bayrog'i to'g'risidagi qonun 1991 yil 18 noyabrda qabul qilingan. Bayroqdagi ko'k, oq va yashil ranglar qizil hoshiyalar bilan ajratilgan."),
  one(T7, "O'zbekiston Respublikasi Davlat madhiyasi so'zlarining muallifi kim?", ['Abdulla Oripov', 'Erkin Vohidov', 'Muhammad Yusuf', "G'afur G'ulom"], 'a',
    "Davlat madhiyasi so'zlari Abdulla Oripovga, musiqasi Mutal Burhonovga tegishli."),
  one(T7, "Milliy valyuta — so'm qachon muomalaga kiritilgan?", ['1991 yil 1 sentabr', '1994 yil 1 iyul', '1992 yil 8 dekabr', '2000 yil 1 yanvar'], 'b',
    "Milliy valyuta — so'm 1994 yil 1 iyuldan muomalaga kiritilgan (undan oldin vaqtincha so'm-kupon amal qilgan)."),
  one(T7, '1991 yil 29 dekabrda O\'zbekistonda qanday muhim tadbirlar bo\'lib o\'tgan?', ['Konstitutsiya qabul qilingan', "BMTga a'zolik rasmiylashtirilgan", "Mustaqillik bo'yicha referendum va Prezident saylovi", "So'm muomalaga kiritilgan"], 'c',
    "1991 yil 29 dekabrda referendumda aholining mutlaq ko'pchiligi mustaqillikni qo'llab-quvvatlagan; shu kuni Prezident saylovi ham o'tkazilgan."),
  one(T7, "2023 yil 30 aprelda O'zbekistonda qanday tadbir bo'lib o'tgan?", ['Prezident saylovi', 'Oliy Majlis saylovi', 'Mahalliy kengashlar saylovi', 'Yangi tahrirdagi Konstitutsiya bo\'yicha referendum'], 'd',
    "2023 yil 30 aprelda o'tkazilgan referendumda yangi tahrirdagi Konstitutsiya qabul qilingan."),
  // daraja testi
  yil(T7, "Shavkat Mirziyoyev O'zbekiston Prezidenti etib birinchi marta qaysi yili saylangan?", '2016',
    "Shavkat Mirziyoyev 2016 yil 4 dekabrda o'tkazilgan saylovda O'zbekiston Prezidenti etib saylangan."),
  one(T7, "O'zbekiston Respublikasining Davlat gerbi qachon qabul qilingan?", ['1992 yil 2 iyul', '1991 yil 18 noyabr', '1992 yil 10 dekabr', '1994 yil 1 iyul'], 'a',
    "Davlat gerbi to'g'risidagi qonun 1992 yil 2 iyulda qabul qilingan. Gerbda Humo qushi tasvirlangan."),
  one(T7, '1992 yilda qabul qilingan Konstitutsiya dastlab nechta moddadan iborat bo\'lgan?', ['155', '128', '146', '100'], 'b',
    "1992 yil 8 dekabrda qabul qilingan Konstitutsiya 6 bo'lim, 26 bob va 128 moddadan iborat bo'lgan."),
  // mock #1
  one(T7, "Yangi tahrirdagi Konstitutsiyaga (2023) ko'ra Prezidentning vakolat muddati necha yil?", ['4 yil', '5 yil', '7 yil', '10 yil'], 'c',
    "2023 yilda qabul qilingan yangi tahrirdagi Konstitutsiyaga ko'ra Prezident 7 yil muddatga saylanadi."),
  one(T7, 'Oliy Majlis palatalari qaysilar?', ['Davlat Dumasi va Federatsiya Kengashi', 'Qonunchilik palatasi va Senat', 'Vakillar palatasi va Lordlar palatasi', 'Milliy Kengash va Xalq Kengashi'], 'b',
    "O'zbekiston parlamenti — Oliy Majlis ikki palatadan iborat: quyi palata — Qonunchilik palatasi va yuqori palata — Senat."),
  one(T7, "O'zbekiston qaysi xalqaro tashkilotga 2001 yilda, uning tashkil topishi bilan bir vaqtda a'zo bo'lgan?", ['Shanxay hamkorlik tashkiloti', 'NATO', "Yevropa Ittifoqi", 'OPEK'], 'a',
    "Shanxay hamkorlik tashkiloti 2001 yil iyunda tashkil topgan va O'zbekiston uning ta'sischi a'zolaridan biri bo'lgan."),
  many(T7, "Quyidagi juftliklardan qaysilari to'g'ri?", ["BMTga a'zolik — 1994 yil 1 iyul", 'Konstitutsiya qabul qilingan — 1992 yil 8 dekabr', "So'm muomalaga kiritilgan — 1991 yil 31 avgust", 'Davlat gerbi qabul qilingan — 1993 yil 2 sentabr', "Davlat bayrog'i qabul qilingan — 1991 yil 18 noyabr"], ['b', 'e'],
    "Konstitutsiya 1992 yil 8 dekabrda, Davlat bayrog'i 1991 yil 18 noyabrda qabul qilingan. BMTga a'zolik — 1992 yil 2 mart, so'm — 1994 yil 1 iyul, gerb — 1992 yil 2 iyul."),
  one(T7, "O'zbekiston Respublikasi tarkibida nechta viloyat bor?", ['13', '14', '11', '12'], 'd',
    "O'zbekiston tarkibiga Qoraqalpog'iston Respublikasi, 12 viloyat va Toshkent shahri kiradi."),
  // mock #2
  one(T7, "2017–2021 yillarga mo'ljallangan, beshta ustuvor yo'nalishdan iborat strategiya qanday nomlangan?", ['Harakatlar strategiyasi', "Yangi O'zbekiston taraqqiyot strategiyasi", 'Kadrlar tayyorlash milliy dasturi', 'Qayta qurish dasturi'], 'a',
    "2017–2021 yillarda O'zbekistonni rivojlantirishning beshta ustuvor yo'nalishi bo'yicha Harakatlar strategiyasi amalga oshirilgan. Undan keyin 2022–2026 yillarga Yangi O'zbekiston taraqqiyot strategiyasi qabul qilingan."),
  yil(T7, "O'zbekiston Respublikasining Davlat madhiyasi qaysi yili tasdiqlangan?", '1992',
    "Davlat madhiyasi to'g'risidagi qonun 1992 yil 10 dekabrda qabul qilingan. So'zlari Abdulla Oripovniki, musiqasi Mutal Burhonovniki."),
  one(T7, "Lotin yozuviga asoslangan o'zbek alifbosini joriy etish to'g'risidagi qonun qaysi yili qabul qilingan?", ['1989', '1993', '1997', '2005'], 'b',
    "Lotin yozuviga asoslangan o'zbek alifbosini joriy etish to'g'risidagi qonun 1993 yil 2 sentabrda qabul qilingan."),
  one(T7, 'Yangi tahrirdagi Konstitutsiya (2023) nechta moddadan iborat?', ['128', '160', '155', '100'], 'c',
    "2023 yil 30 aprelda referendumda qabul qilingan yangi tahrirdagi Konstitutsiya 155 moddadan iborat."),
  one(T7, "O'zbekistonning birinchi Prezidenti Islom Karimov qaysi yili vafot etgan?", ['2014', '2017', '2019', '2016'], 'd',
    "Islom Karimov 2016 yil 2 sentabrda vafot etgan va Samarqandda dafn qilingan."),
];

// ---------------------------------------------------------------- Jahon tarixi: qadimgi va o'rta asrlar (14)
const P8: SeedQuestion[] = [
  one(T8, "Mashhur qonunlar to'plamini yaratgan Bobil podshosi kim?", ['Xammurapi', 'Ramzes II', 'Doro I', 'Navuxodonosor II'], 'a',
    "Bobil podshosi Xammurapi mil. avv. XVIII asrda qonunlar to'plamini yaratgan. Qonunlar tosh ustunga mixxat bilan o'yib yozilgan."),
  one(T8, "Qadimgi Misrdagi eng katta piramida qaysi fir'avn uchun qurilgan?", ['Tutanxamon', 'Exnaton', 'Ramzes II', 'Xeops (Xufu)'], 'd',
    "Gizadagi eng katta piramida fir'avn Xeops (Xufu) uchun qurilgan. U qadimgi dunyoning yetti mo'jizasidan biri hisoblanadi."),
  one(T8, "Qadimgi Olimpiya o'yinlari an'anaviy hisobga ko'ra qachon boshlangan?", ['Mil. avv. 753 yil', 'Mil. avv. 490 yil', 'Mil. avv. 776 yil', 'Milodiy 476 yil'], 'c',
    "An'anaviy hisobga ko'ra, Olimpiya o'yinlari mil. avv. 776 yilda Gretsiyaning Olimpiya shahrida boshlangan."),
  one(T8, "G'arbiy Rim imperiyasi qaysi yili qulagan?", ['395', '622', '800', '476'], 'd',
    "476 yilda so'nggi G'arbiy Rim imperatori taxtdan tushirilgan. Bu sana an'anaviy ravishda Qadimgi dunyo tarixining tugashi deb hisoblanadi."),
  one(T8, 'Hijriy yil hisobi qaysi voqeadan boshlanadi?', ["Payg'ambarimiz Muhammad (s.a.v.)ning Makkadan Madinaga hijratidan (622 yil)", 'Makkaning fath etilishidan', "Arab xalifaligining tashkil topishidan", "Bag'dod shahrining qurilishidan"], 'a',
    "Hijriy taqvim 622 yilda Payg'ambarimiz Muhammad (s.a.v.)ning Makkadan Madinaga hijrat qilgan yilidan boshlanadi."),
  one(T8, '800 yilda Rimda imperator sifatida toj kiygan franklar qiroli kim?', ['Xlodvig', 'Buyuk Karl', 'Pipin Qisqa', 'Otton I'], 'b',
    "Franklar qiroli Buyuk Karl 800 yilda Rimda Papa tomonidan imperator deb toj kiydirilgan."),
  one(T8, 'Konstantinopol Usmonli turklar tomonidan qaysi yili egallangan?', ['1204', '1389', '1453', '1492'], 'c',
    "1453 yilda Usmonli sulton Mehmed II Konstantinopolni egallagan. Bu Vizantiya imperiyasining tugashini anglatgan."),
  one(T8, "Mil. avv. 221 yilda Xitoyni yagona davlatga birlashtirgan hukmdor kim?", ['Konfutsiy', 'Sin Shixuandi', 'Chingizxon', 'Xubilay'], 'b',
    "Sin Shixuandi mil. avv. 221 yilda Xitoyni birlashtirib, birinchi imperator bo'lgan. Uning davrida Buyuk Xitoy devori qurilishi kengaytirilgan."),
  // daraja testi
  one(T8, "Angliyada qirol hokimiyatini cheklagan «Buyuk erkinliklar xartiyasi» qachon qabul qilingan?", ['1066 yil', '1215 yil', '1337 yil', '1453 yil'], 'b',
    "«Buyuk erkinliklar xartiyasi» (Magna Carta) 1215 yilda qirol Ioann Yersiz tomonidan imzolangan va qirol hokimiyatini cheklagan."),
  one(T8, "Yuz yillik urush (1337–1453) qaysi davlatlar o'rtasida bo'lgan?", ['Ispaniya va Portugaliya', 'Germaniya va Italiya', 'Angliya va Fransiya', 'Rim va Karfagen'], 'c',
    "Yuz yillik urush 1337–1453 yillarda Angliya va Fransiya o'rtasida bo'lgan. Urushda fransuz xalq qahramoni Janna d'Ark mashhur bo'lgan."),
  // mock #1
  one(T8, "Rim va Karfagen o'rtasidagi urushlar qanday nomlanadi?", ['Puni urushlari', 'Yunon-fors urushlari', 'Peloponnes urushi', 'Salib yurishlari'], 'a',
    "Rim va Karfagen o'rtasidagi uchta urush Puni urushlari deb ataladi. Ular Karfagenning mag'lubiyati bilan yakunlangan."),
  one(T8, 'Birinchi salib yurishi qaysi yili boshlangan?', ['1215', '1453', '1066', '1096'], 'd',
    "Birinchi salib yurishi 1096 yilda boshlangan; 1099 yilda salibchilar Quddusni egallagan."),
  // mock #2
  one(T8, "Mil. avv. 44 yilda o'ldirilgan Rim sarkardasi va diktatori kim?", ['Oktavian Avgust', 'Yuliy Sezar', 'Spartak', 'Neron'], 'b',
    "Yuliy Sezar mil. avv. 44 yilda Rim senatida fitnachilar tomonidan o'ldirilgan."),
  one(T8, "Qadimgi Afina demokratiyasining «oltin davri» qaysi davlat arbobi nomi bilan bog'liq?", ['Leonid', 'Aleksandr Makedonskiy', 'Perikl', 'Xammurapi'], 'c',
    "Mil. avv. V asrda Perikl boshqaruvi davrida Afina demokratiyasi va madaniyati eng yuqori cho'qqiga chiqqan."),
];

// ---------------------------------------------------------------- Jahon tarixi: yangi va eng yangi davr (16)
const P9: SeedQuestion[] = [
  one(T9, 'Xristofor Kolumb Amerika qit\'asiga qaysi yili yetib borgan?', ['1492', '1498', '1519', '1453'], 'a',
    "Xristofor Kolumb 1492 yilda Ispaniya qirollari homiyligida g'arbga suzib, Amerika qirg'oqlariga yetib borgan."),
  one(T9, 'Afrikani aylanib o\'tib, Yevropadan dengiz orqali Hindistonga birinchi bo\'lib yetib borgan sayyoh kim?', ['Xristofor Kolumb', 'Vasko da Gama', 'Ferdinand Magellan', 'Jeyms Kuk'], 'b',
    "Portugaliyalik Vasko da Gama 1498 yilda Afrikani aylanib o'tib, Hindistonga dengiz yo'lini ochgan."),
  one(T9, 'Fransuz inqilobi qaysi yili boshlangan?', ['1640', '1776', '1789', '1815'], 'c',
    "Fransuz inqilobi 1789 yilda boshlangan; 14 iyulda Bastiliya qal'a-qamoqxonasi egallangan."),
  one(T9, 'AQSh Mustaqillik deklaratsiyasi qachon qabul qilingan?', ['1789 yil 14 iyul', '1812 yil 24 iyun', '1865 yil 9 aprel', '1776 yil 4 iyul'], 'd',
    "Mustaqillik deklaratsiyasi 1776 yil 4 iyulda qabul qilingan; bu kun AQShda Mustaqillik kuni sifatida nishonlanadi."),
  one(T9, 'Birinchi jahon urushi qaysi yillarda bo\'lgan?', ['1914–1918', '1939–1945', '1904–1905', '1870–1871'], 'a',
    "Birinchi jahon urushi 1914–1918 yillarda bo'lgan. Unga 1914 yil iyunda Sarayevoda avstriyalik ertgersog Frans Ferdinandning o'ldirilishi bahona bo'lgan."),
  one(T9, 'Ikkinchi jahon urushi qachon boshlangan?', ['1941 yil 22 iyun', '1939 yil 1 sentabr', '1914 yil 28 iyul', '1945 yil 9 may'], 'b',
    "Ikkinchi jahon urushi 1939 yil 1 sentabrda Germaniyaning Polshaga hujumi bilan boshlangan va 1945 yil 2 sentabrda tugagan."),
  one(T9, 'Birlashgan Millatlar Tashkiloti qaysi yili tashkil topgan?', ['1919', '1949', '1945', '1991'], 'c',
    "BMT 1945 yilda tashkil topgan; uning Ustavi 1945 yil 24 oktabrda kuchga kirgan."),
  one(T9, 'Koinotga uchgan birinchi inson kim?', ['Nil Armstrong', 'German Titov', 'Valentina Tereshkova', 'Yuriy Gagarin'], 'd',
    "Yuriy Gagarin 1961 yil 12 aprelda «Vostok» kosmik kemasida koinotga uchgan birinchi inson bo'lgan."),
  // daraja testi
  one(T9, "Germaniyaning SSSRga hujumi qachon boshlangan?", ['1941 yil 22 iyun', '1939 yil 1 sentabr', '1945 yil 9 may', '1942 yil 17 iyul'], 'a',
    "Fashistlar Germaniyasi 1941 yil 22 iyunda SSSRga hujum qilgan. Urushda O'zbekistonlik yuz minglab kishilar qatnashgan."),
  one(T9, 'Berlin devori qaysi yili qulagan?', ['1961', '1975', '1991', '1989'], 'd',
    "Berlin devori 1961 yilda qurilgan va 1989 yil 9 noyabrda qulagan. Bu Germaniyaning qayta birlashishiga yo'l ochgan."),
  // mock #1
  yil(T9, "Martin Lyuter 95 tezisini e'lon qilib, Reformatsiyani boshlab bergan yil qaysi?", '1517',
    "1517 yilda Martin Lyuter katolik cherkovining indulgensiya sotishini tanqid qilgan 95 tezisini e'lon qilgan. Bu Germaniyada Reformatsiyaning boshlanishi bo'lgan."),
  one(T9, 'Napoleon Bonapart qaysi jangda yakuniy mag\'lubiyatga uchragan?', ['Austerlits', 'Borodino', 'Vaterloo', 'Trafalgar'], 'c',
    "1815 yilda Vaterloo jangida Napoleon qo'shini mag'lub bo'lgan; shundan so'ng u Muqaddas Yelena oroliga surgun qilingan."),
  one(T9, "Bug' mashinasini takomillashtirib, sanoat inqilobiga katta hissa qo'shgan ingliz ixtirochisi kim?", ['Jeyms Uatt', 'Tomas Edison', 'Isaak Nyuton', 'Aleksandr Bell'], 'a',
    "Jeyms Uatt XVIII asrda bug' mashinasini takomillashtirgan. Sanoat inqilobi Angliyada boshlangan."),
  // mock #2
  one(T9, "Ferdinand Magellan ekspeditsiyasining tarixiy ahamiyati nimada?", ['Amerikani birinchi bo\'lib kashf etgan', "Yer atrofini birinchi bo'lib aylanib chiqqan (1519–1522)", 'Avstraliyani kashf etgan', "Janubiy qutbga birinchi bo'lib yetgan"], 'b',
    "Magellan boshlagan ekspeditsiya 1519–1522 yillarda Yer atrofini birinchi marta aylanib chiqqan. Magellanning o'zi safar davomida halok bo'lgan."),
  one(T9, 'SSSR qachon tarqalib ketgan?', ['1989 yil noyabr', '1985 yil mart', '1993 yil oktabr', '1991 yil dekabr'], 'd',
    "1991 yil dekabrda SSSR tarqalgan; Mustaqil Davlatlar Hamdo'stligi tuzilgan, M. S. Gorbachyov iste'foga chiqqan."),
  many(T9, 'Ikkinchi jahon urushida Gitlerga qarshi koalitsiya tarkibidagi davlatlar qaysilar?', ['AQSh', 'Italiya', 'Yaponiya', 'Buyuk Britaniya', 'Vengriya'], ['a', 'd'],
    "Gitlerga qarshi koalitsiyaning asosiy davlatlari — SSSR, AQSh va Buyuk Britaniya. Italiya, Yaponiya va Vengriya Germaniya tomonida bo'lgan."),
];

// ---------------------------------------------------------------- testlarni yig'ish
interface Pool {
  topic: string;
  questions: SeedQuestion[];
  diag: number;
  mock: number;
}

const POOLS: Pool[] = [
  { topic: T1, questions: P1, diag: 2, mock: 5 },
  { topic: T2, questions: P2, diag: 2, mock: 5 },
  { topic: T3, questions: P3, diag: 3, mock: 6 },
  { topic: T4, questions: P4, diag: 2, mock: 5 },
  { topic: T5, questions: P5, diag: 2, mock: 5 },
  { topic: T6, questions: P6, diag: 2, mock: 4 },
  { topic: T7, questions: P7, diag: 3, mock: 5 },
  { topic: T8, questions: P8, diag: 2, mock: 2 },
  { topic: T9, questions: P9, diag: 2, mock: 3 },
];

const PRACTICE = 8;

for (const p of POOLS) {
  const need = PRACTICE + p.diag + 2 * p.mock;
  if (p.questions.length !== need) throw new Error(`milliyTarix: «${p.topic}» uchun ${need} ta savol kerak, bor: ${p.questions.length}`);
}

const slice = (p: Pool, part: 'practice' | 'diag' | 'm1' | 'm2'): SeedQuestion[] => {
  const d0 = PRACTICE;
  const m1 = d0 + p.diag;
  const m2 = m1 + p.mock;
  if (part === 'practice') return p.questions.slice(0, d0);
  if (part === 'diag') return p.questions.slice(d0, m1);
  if (part === 'm1') return p.questions.slice(m1, m2);
  return p.questions.slice(m2);
};

const collect = (part: 'diag' | 'm1' | 'm2'): SeedQuestion[] => POOLS.flatMap((p) => slice(p, part));

const tests: SeedTest[] = [
  {
    exam: 'milliy',
    subject: 'tarix',
    kind: 'diagnostic',
    title: 'Tarix: daraja testi',
    minutes: 30,
    sections: [{ title: 'Test', questions: collect('diag') }],
  },
  {
    exam: 'milliy',
    subject: 'tarix',
    kind: 'mock',
    title: 'Tarix: mock #1 (qisqa)',
    minutes: 120,
    sections: [{ title: 'Test', questions: collect('m1') }],
  },
  {
    exam: 'milliy',
    subject: 'tarix',
    kind: 'mock',
    title: 'Tarix: mock #2 (qisqa)',
    minutes: 120,
    sections: [{ title: 'Test', questions: collect('m2') }],
  },
  ...POOLS.map(
    (p): SeedTest => ({
      exam: 'milliy',
      subject: 'tarix',
      kind: 'practice',
      title: `Mashq: ${p.topic}`,
      minutes: 15,
      topic: p.topic,
      sections: [{ title: 'Test', questions: slice(p, 'practice') }],
    }),
  ),
];

export default tests;
