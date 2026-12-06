# Target Kalkulyator

O'zbek targetologlari uchun reklama kalkulyatori. Hammasi brauzerda ishlaydi, backend yo'q.

- **Reja** rejimi: reklamadan oldin byudjet va konversiyalar bo'yicha kutilayotgan lid, sotuv, daromad, foyda va yaxshi target uchun maqsadli CPL / CAC / ROAS.
- **Natija** rejimi: reklama tugagach haqiqiy raqamlar bo'yicha hukm (yaxshi / o'rtacha / zarar), reja bilan taqqoslash va "Muammo qayerda?" tahlili.
- **Mijozga hisobot**: Telegram'ga tayyor matn, ikki variantda — "Mijoz uchun" (oddiy tilda, atamalarsiz) va "Targetolog uchun (batafsil)".
- Ikkala rejimda "Namuna qiymatlar" tugmasi, har bir atama yonida "?" izohi.
- so'm / USD belgisi, kiritilgan qiymatlar `localStorage`'da saqlanadi, mobilga moslangan.

## Ishga tushirish

```bash
npm install
npm run dev      # lokal server
npm test         # formulalar testlari (vitest)
npm run build    # avval testlar, keyin production build → dist/
```

Formulalar `src/lib/calc.ts` faylida sof funksiyalar sifatida joylashgan, testlar `src/lib/calc.test.ts` da.
Xavfsizlik koeffitsiyenti `SAFETY = 0,7` shu faylning boshida.

## Formulalar

Foizlar kasr ko'rinishida hisoblanadi (30% = 0,30). Nolga bo'lish holatida natija "—" ko'rsatiladi.

### Reja

| Ko'rsatkich | Formula |
|---|---|
| Ko'rsatuvlar | B / CPM × 1000 |
| Kliklar | Ko'rsatuvlar × CTR |
| CPC | B / Kliklar (= CPM / (1000 × CTR)) |
| Lidlar | Kliklar × CRkl |
| CPL | B / Lidlar |
| Sotuvlar | Lidlar × CRls |
| CAC (CPA) | B / Sotuvlar |
| Daromad | Sotuvlar × P |
| ROAS | Daromad / B |
| Yalpi foyda | Daromad × m |
| Sof foyda | Yalpi foyda − B |
| ROI % | (Yalpi foyda − B) / B × 100 |

Zararsizlik va tavsiya:

| Ko'rsatkich | Formula |
|---|---|
| Break-even ROAS | 1 / m |
| Break-even CAC | P × m |
| Maksimal CPL | P × m × CRls |
| Tavsiya CAC | SAFETY × Break-even CAC |
| Tavsiya CPL | SAFETY × Maksimal CPL |
| Tavsiya ROAS | Break-even ROAS / SAFETY |

Teskari hisob (N ta sotuv): kerakli lidlar = N / CRls; byudjet = N × Tavsiya CAC; taqqoslash uchun byudjet = kerakli lidlar × reja CPL.

### Natija

| Ko'rsatkich | Formula |
|---|---|
| CPM | Sarflangan / Ko'rsatuvlar × 1000 |
| CTR % | Kliklar / Ko'rsatuvlar × 100 |
| CPC | Sarflangan / Kliklar |
| CRkl % | Lidlar / Kliklar × 100 |
| CPL | Sarflangan / Lidlar |
| CRls % | Sotuvlar / Lidlar × 100 |
| CAC | Sarflangan / Sotuvlar |
| ROAS | Daromad / Sarflangan (daromad kiritilmasa: Sotuvlar × P) |
| Sof foyda | Daromad × m − Sarflangan |
| ROI % | (Daromad × m − Sarflangan) / Sarflangan × 100 |
| Chastota | Ko'rsatuvlar / Qamrov |

Hukm: ROAS < Break-even ROAS → **yomon**; Break-even ≤ ROAS < Tavsiya ROAS → **o'rtacha**; ROAS ≥ Tavsiya ROAS → **yaxshi**.

## Test misoli

B = 5 000 000, P = 800 000, m = 30%, CPM = 30 000, CTR = 1,5%, CRkl = 8%, CRls = 10% →
2 500 klik, CPC 2 000, 200 lid, CPL 25 000, 20 sotuv, CAC 250 000, daromad 16 000 000, ROAS 3,20x,
sof foyda −200 000, ROI −4%, maksimal CPL 24 000, tavsiya CPL 16 800, tavsiya CAC 168 000 → "Reja zarar keltiradi".
