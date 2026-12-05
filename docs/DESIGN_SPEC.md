# DIZAYN SPETSIFIKATSIYASI — "Marra" imtihon tayyorlov platformasi

(SAT, IELTS, Milliy sertifikat) — veb sayt + Telegram mini app

> Loyiha egasi bergan matn, so'zma-so'z (2026-12-05). UI uchun asosiy manba.

## UMUMIY USLUB
Minimal, yassi (flat), rangli bloklar. Soya yo'q, gradient yo'q, kontur deyarli yo'q.
Barcha burchaklar kuchli dumaloq. Har bir imtihonning o'z rangi bor va u butun
mahsulotda o'sha imtihonni bildiradi. Emoji ishlatilmaydi.

## RANGLAR
- Fon: #F4F1EA (iliq och krem)
- Karta foni: #FFFFFF
- Asosiy matn / qora elementlar: #111111
- Ikkinchi darajali matn: #555555 (hero tavsifida #3A3A3A)
- SAT rangi (asosiy brend rangi): #2B4BFF ko'k, ustidagi matn oq
- IELTS rangi: #C8F03C laym, ustidagi matn qora
  (kichik nuqta/indikator uchun to'qroq varianti: #9CC400)
- Milliy sertifikat rangi: #FF6A4D marjon, ustidagi matn qora
- Neytral tugma foni: #EDEAE2
- Ko'k karta ichidagi progress yo'li: rgba(255,255,255,0.25), to'ldirilgan qismi #C8F03C

## SHRIFTLAR (Google Fonts)
- Sarlavhalar: "Bricolage Grotesque", weight 700–800, manfiy letter-spacing
  - Hero sarlavha: 62px, line-height 0.98, letter-spacing -2px, weight 800
  - Katta raqam (ball): 54px, letter-spacing -2px, weight 800
  - Imtihon nomi kartada: 30–44px, letter-spacing -1px, weight 800
  - Mini app salomlashuv: 28px, letter-spacing -0.8px, weight 800
  - Bo'lim sarlavhasi: 17–20px, weight 700
  - Logo: 24px, weight 800, kichik harflarda "marra" + ko'k nuqta "."
- Asosiy matn: "DM Sans", weight 400 / 500 / 700
  - Tavsif: 17px, line-height 1.5
  - Tugma va vazifa nomi: 15–16px, weight 700
  - Yordamchi matn: 13–14px

## DUMALOQLIK (border-radius)
- Tugmalar, chiplar, tab bar, progress: 999px (to'liq kapsula)
- Katta imtihon bloklari: 32px
- Mini app asosiy kartasi: 30px
- Oq panel ("Bugungi reja"): 28px
- Ro'yxat qatorlari: 22px
- Doira belgilar: 50%

## ORALIQLAR
- Veb sahifa ichki chekkasi: 28px
- Kartalar orasi: 12px (bloklar), 20px (bo'limlar)
- Karta ichki chekkasi: 20–24px
- Mini app chekkasi: 16px, elementlar orasi 14px

## TUGMALAR
- Asosiy: fon #2B4BFF, matn oq, kapsula, padding 15px 20px, 15px bold
- Ikkinchi: shaffof fon, 2px #111 kontur, kapsula, padding 13px 18px
- Qora: fon #111, matn oq, kapsula, padding 11px 20px ("Kirish")
- Matn bir qatorda turadi (nowrap)

## VEB SAHIFA TUZILISHI (kenglik ~880px konteyner)
1. Navigatsiya (bir qator, ikki chetga yoyilgan):
   chapda logo "marra." | o'rtada "Kurslar", "Mock testlar", "Narxlar" (14px, weight 500)
   | o'ngda qora "Kirish" tugmasi
2. Hero — 2 ustunli grid (1.05fr / 1fr), oraliq 20px:
   - Chap: sarlavha "Imtihonga reja bilan tayyorlan."
     tavsif: "Darajangni aniqlaymiz, kunlik reja tuzamiz, mock testlar bilan
     natijani o'lchaymiz." (max kenglik 360px)
     pastda ikki tugma: "Daraja testini boshlash" (ko'k), "Telegramda ochish" (konturli)
   - O'ng: bento grid, 2 ustun, oraliq 12px:
     a) SAT bloki — ikki ustunni egallaydi, balandlik 150px, ko'k fon.
        Chap pastda "SAT" (44px) va "Math · Reading & Writing" (14px);
        o'ng pastda oq kapsula belgi "1600 gacha" (13px bold)
     b) IELTS bloki — laym, balandlik 170px. Tepada "IELTS" (34px),
        pastda "Listening, Reading, Writing, Speaking"
     c) Milliy sertifikat bloki — marjon, balandlik 170px. Tepada
        "Milliy sertifikat" (30px), pastda "Matematika, ona tili, tarix va boshqalar"
3. "Bugungi reja" paneli — oq, radius 28px, padding 20px 24px,
   4 ustunli grid (150px + 3 teng ustun):
   sarlavha "Bugungi reja" | 3 ta vazifa. Har vazifa: 14px rangli doira
   (imtihon rangi) + nom (15px bold) + davomiylik (13px, #555)
   - ko'k: "Algebra: tenglamalar" — 20 daqiqa
   - laym: "Reading: True / False" — 15 daqiqa
   - marjon: "Ona tili: imlo" — 10 daqiqa

## TELEGRAM MINI APP TUZILISHI (kenglik ~340px, vertikal)
1. Telegram sarlavha paneli (oq fon): chapda "Yopish" (ko'k), o'rtada "Marra" (bold),
   o'ngda "···"
2. Salomlashuv: "Salom, {ism}" (28px)
3. Imtihon tanlash chiplari (bir qator, oraliq 6px): "SAT", "IELTS", "Milliy".
   Tanlangani — imtihon rangida, qolganlari oq fon. Padding 10px 16px, 14px bold
4. Natija kartasi — ko'k fon, radius 30px, padding 20px:
   "Oxirgi mock natija" (13px) → katta raqam "1340" + yonida "maqsad 1480" (14px)
   → progress chizig'i (balandlik 10px, laym to'ldirish)
5. "Bugun" sarlavhasi (17px)
6. Vazifa qatorlari — oq fon, radius 22px, padding 14px 16px:
   chapda nom + davomiylik, o'ngda 36px doira ichida "→".
   Birinchi (faol) vazifa doirasi laym, qolganlari #EDEAE2
7. Pastki tab bar — qora (#111) kapsula, ichki padding 6px, chetdan 16px:
   "Bosh sahifa" (faol: laym fon, qora matn, kapsula), "Testlar", "Profil" (oq matn).
   13px bold. Bosiladigan elementlar balandligi kamida 44px

## QOIDALAR
- Tanlangan imtihon o'zgarsa, asosiy urg'u rangi shu imtihon rangiga almashadi
  (chip, natija kartasi, vazifa nuqtalari).
- Bir ekranda ko'pi bilan 3 ta yorqin rang + qora + oq.
- Rangli fon ustida matn doim to'liq qora yoki to'liq oq (shaffof matn yo'q).
- Dekorativ ikonka, illyustratsiya, soya va gradient ishlatilmaydi —
  vizual qiziqish faqat rang bloklari, yirik tipografiya va dumaloq shakllardan keladi.
- Interfeys tili: o'zbekcha (lotin).

## Loyiha qarorlari (spetsifikatsiyaga qo'shimcha)
- Telegram sarlavha paneli (1-band) — Telegram'ning o'zi chizadi; ilova uni takrorlamaydi.
- Shriftlar Google CDN'dan emas, `@fontsource` orqali lokal yuklanadi (Telegram WebView tezligi uchun).
