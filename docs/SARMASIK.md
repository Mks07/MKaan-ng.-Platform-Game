# Sarmaşık

İsteğe bağlı bonus. Kod: `js/vine.js` (harita, fizik, çizim), `js/game.js` (`setupVine`, `handleVine`, `vineEvents`, `vineActive`).
Şimdilik yalnız 5. sınıf 1. bölümün 1. aşamasında; 4. sınıf haritalarında yoktur.

## Akış (`world.vine.state`)

| Durum | Ne olur |
|---|---|
| `hidden` | Filiz sembollü yeşil tuğla (`Y`) durur; alttan kafa vurulunca kırılır |
| `growing` | Sarmaşık tuğladan yukarı ve yere doğru büyür |
| `grown` | Zıpla tuşu / butonu basılıyken tırmanılır; bırakınca asılı kalınır; sol / sağ bırakır; hasar düşürür |
| `arrived` | Tepeye varıldı; kelime soruları başlar, artık tırmanılmaz |
| `fallen` | Platformlardan düşüldü: sarmaşık kurur, sorular kapanır, o denemede geri çıkılmaz |

Tepeye varmadan bırakan öğrenci yeniden tırmanabilir. Bölüm yeniden başlayınca her şey sıfırlanır.

## Tepedeki alan

- Haritanın üstüne `EXTRA` satır eklenir; `lv.skyRows` de artar. Normal gökyüzünden zıplayarak ulaşılamaz (test denetler).
- Platformlar `SPOTS`: her birinin 4 satır üstünde bir altın balon; uçlarda ve boşluklarda yıldız (`POINTS_STAR`).
- Kelimeler temadan, 1. aşamada sorulmayanlardan seçilir. Üstte Türkçesi sorulur.
- Doğru: `POINTS_VINE` puan ve sesli okuma. Yanlış: soru puansız geçer, doğrusu gösterilir; can ve `errors` değişmez.
- Süre işlemeyi sürdürür.

## Başka bölüme eklemek

`addVine(bölüm, sütun, tuğla satırı)`: sütun tuğlanın üstünden göğe kadar boş, satırda `=` olmalı; uygun değilse konsola hata yazar.
`SPOTS` 1. bölümün ilk aşamasının genişliğine (52 sütun) göredir. `lv.vine` haritanın `skyRows` satırlarıyla birlikte oluşur.
