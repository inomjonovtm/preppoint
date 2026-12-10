# PrepPoint — «Daftar» dizayn tizimi (2026-12-11)

Eski «krem fon + qora» ko'rinish (docs/DESIGN_SPEC.md) o'rniga. Manba: `apps/web/src/styles.css` (`:root` o'zgaruvchilari).

## G'oya

Imtihonga tayyorlanayotgan o'quvchining dunyosi — **katak daftar**: oq-ko'kimtir qog'oz, ko'k ruchka siyohi, muhim joyni
belgilaydigan sariq-yashil marker, o'qituvchining qizil ruchkasi. Ilova shu daftarning «jonli» ko'rinishi:

- **Qog'oz** — sahifa foni ko'kimtir oq, kartalar toza oq. Katak chiziqlar (grid) faqat bitta «qahramon» blokda
  (bosh sahifadagi bugungi karta, landing hero) — hamma joyda emas.
- **Siyoh** — matn qora emas, to'q ko'k siyoh (`--ink`). Asosiy harakat — yorqin ko'k (`--sat`).
- **Marker** — lime (`--ielts`). Har ekranda **bitta** narsani belgilaydi: eng muhim raqam yoki so'z ostidagi marker izi
  (`.mk-swipe`). Bezak sifatida sochilmaydi.
- **Qizil ruchka / yashil belgi** — xato (`--bad`) va to'g'ri (`--ok`). Faqat javob natijasi uchun.
- **Quyosh** — `--sun`: XP va ketma-ketlik (Nur — «nur» degani).

## Ranglar

| Nom | Qiymat | Qayerda |
|---|---|---|
| `--bg` qog'oz | `#F1F4FC` | sahifa foni |
| `--card` | `#FFFFFF` | kartalar |
| `--ink` siyoh | `#141A3C` | matn, to'q bloklar (chap menyu) |
| `--mut` | `#5A6384` | ikkinchi darajali matn |
| `--sat` ko'k | `#2B4BFF` (qirra `--sat-d #1A33C7`) | asosiy tugma, havola, faol holat |
| `--ielts` marker | `#C8F03C` (qirra `--ielts-d #9CC400`) | marker izi, IELTS urg'usi |
| `--milliy` | `#FF6A4D` | CEFR/Milliy urg'usi |
| `--ok` / `--bad` | `#18A957` / `#E5383B` (+ `-soft`, `-d`) | to'g'ri / xato javob |
| `--sun` | `#FFB020` | XP, ketma-ketlik |
| `--edge` | `#D5DDF3` | karta chegarasi va pastki qirrasi |
| `--neu`, `--well` | `#E7ECF9`, `#DDE4F6` | neytral to'ldirish |
| `--grid` | `#DFE6FA` | katak chiziqlar |

Rangli fon ustidagi matn: ko'k va to'q fonlarda oq, lime/sariq fonlarda `--ink`.

## Shrift

- Sarlavha va raqamlar: **Bricolage Grotesque Variable** 800, zich (`letter-spacing` −0.5…−1.5px).
- Matn: **DM Sans Variable** 400–700. Ruscha matn (landing): Onest.
- Katta harfli (ALL CAPS) yorliqlar, sarlavha ustidagi mayda «eyebrow» yozuvlar, «A · B · C» ko'rinishidagi nuqtali
  qatorlar va tugma matnidagi «→» ishlatilmaydi.

## Shakl va chuqurlik

- Bosiladigan elementlar «qalin»: 2px chegara (`--edge`) yoki rangli fon + **pastki qirra** `box-shadow: 0 4px 0 <qirra rangi>`.
  Bosilganda element 4px pastga tushadi va qirra yo'qoladi (`.btn:active`). Yumshoq kulrang soya va gradient yo'q.
- Radius: tugma 16px, karta 22px, katta qahramon blok 28px. Kapsula (999px) faqat kichik belgilar (pill) uchun.
- Ro'yxatlar karta ichidagi qatorlar (chiziq bilan ajratilgan), har qator alohida karta emas.

## Harakat

- Harakat foydalanuvchi amaliga javob beradi: tugma cho'kadi, javob varag'i pastdan chiqadi, progress to'ladi.
- O'z-o'zidan o'ynaydigan animatsiya faqat bitta joyda: smart mashq yakuni (XP sanaladi, daraja o'zgaradi).
- `prefers-reduced-motion` — hammasi o'chadi.

## Asosiy ekranlar

- **Bosh sahifa** — katakli «bugun» kartasi (kunlik halqa, bitta katta tugma), vazifalar ro'yxati (belgilash katakchalari),
  Smart mashq va Xatolarim plitkalari, ketma-ketlik va XP.
- **Reja** — ilon izi yo'l: kun tugunlari, bugungi tugun katta, oxirida marra bayrog'i (imtihon kuni).
- **Smart mashq** — bo'lakli progress, mavzu va daraja nuqtalari, qalin variant tugmalari; javobdan keyin yashil/qizil
  varaq (izoh, «Nur tushuntirsin», «Davom etish»); yakunda natija, XP va mavzu o'zlashtirishi «oldin → keyin».
- **Landing** — hero'da jonli smart-mashq namoyishi (bosib ko'rsa bo'ladi), uch qadam, narx, savol-javob, yakuniy chaqiriq.
