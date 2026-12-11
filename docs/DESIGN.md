# PrepPoint — «Qalam» dizayn tizimi (2026-12-11)

Oldingi «Daftar» (ko'k + lime + katak qog'oz) o'rniga. Manba: `apps/web/src/styles.css` (`:root` o'zgaruvchilari).

## G'oya

Imtihonning eng tanish ikki buyumi: **javoblar varag'i** (A B C D doirachalari) va **2-raqamli sariq qalam**
(sariq tana, grafit uchi, pushti o'chirg'ich, yashil halqa). Ilova — shu varaqning jonli ko'rinishi:

- **Doiracha (bubble)** — asosiy belgi. Javob variantlari, progress, haftalik ketma-ketlik, vazifa belgisi, logo —
  hammasi doiracha. Bo'sh doiracha = hali yo'q, grafit bilan to'lgan = bajarildi. Doiracha qalam chizig'i bilan
  to'ladigan yagona animatsiya (`.bub.on` ichidagi `scrib`) — ilovaning «bir lahzasi».
- **Grafit** — matn va to'lgan doirachalar. Qora emas, qalam grafiti (`--ink #1C1D21`).
- **Qalam sariq** — `--pencil`. Ekranda **bitta** asosiy harakat (tugma) yoki bitta muhim raqam. Bezak emas.
- **O'chirg'ich pushti** — `--eraser`. «Xatolarim» va qayta ishlanadigan narsalar (xato o'chiriladi).
- **Halqa yashil / qizil qalam** — `--ok` va `--bad`, faqat javob natijasi uchun.

## Ranglar

| Nom | Qiymat | Qayerda |
|---|---|---|
| `--bg` | `#F0F1F3` | sahifa foni (sovuq och kulrang, krem emas) |
| `--card` | `#FFFFFF` | kartalar, varaq |
| `--ink` grafit | `#1C1D21` | matn, to'lgan doiracha, to'q bloklar |
| `--mut` | `#6B6F79` | ikkinchi darajali matn |
| `--edge` | `#DCDEE3` | karta chegarasi (1.5px) |
| `--line` | `rgba(28,29,33,.09)` | qator ajratgich |
| `--neu` / `--well` | `#EBECEF` / `#E2E4E8` | neytral to'ldirish, trek |
| `--pencil` | `#FFCB2E` (qirra `--pencil-d #E5A900`, yumshoq `--pencil-soft #FFF3C7`) | asosiy tugma, bitta urg'u |
| `--eraser` | `#FF9AAC` (yumshoq `--eraser-soft #FFE6EB`) | Xatolarim, takrorlash |
| `--ok` | `#1C8A5A` (`--ok-soft #DFF3E8`) | to'g'ri javob |
| `--bad` | `#E0464C` (`--bad-soft #FCE6E6`) | xato javob |

Imtihon nuqtalari (`--dot`): SAT — sariq, IELTS — yashil, CEFR — grafit, Milliy — pushti. Tugma rangi barcha
imtihonda bir xil (sariq) — imtihon faqat kichik nuqta bilan ajraladi.

## Shrift

- Sarlavha va raqamlar: **Unbounded Variable** 600–700 (keng, «natija varag'i» raqamlari). Kichik o'lchamda
  ishlatilmaydi (≥18px). `letter-spacing: -0.02em`.
- Matn: **Golos Text Variable** 400–600 (lotin va kirill).
- Shkala (1.25): 13 · 16 · 20 · 25 · 31 · 39 · 49 · 61.
- ALL CAPS yorliqlar, sarlavha ustidagi «eyebrow», «A · B · C» qatorlari, tugmadagi «→» — yo'q.

## Shakl

- Karta: oq, `1.5px solid var(--edge)`, radius 20px. Soya yo'q.
- Asosiy tugma: sariq, grafit matn, radius 14px, pastki qirra `0 3px 0 var(--pencil-d)`; bosilganda cho'kadi.
  Qirra faqat bosiladigan «harakat» elementlarida (tugma, javob varianti). Ikkinchi tugma — oq, 1.5px chegara.
- Doiracha: 2px grafit chegara, to'lganda grafit. Kichik progress doirachalari 10–14px.
- Ro'yxat — bitta karta ichida qatorlar (1px chiziq), har qator alohida karta emas.

## Harakat

- Javob bosilganda doiracha qalam chizig'i bilan to'ladi (yagona «o'z-o'zidan» animatsiya).
- Qolgani foydalanuvchiga javob: tugma cho'kadi, varaq pastdan chiqadi, progress to'ladi.
- `prefers-reduced-motion` — hammasi o'chadi.
