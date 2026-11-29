# 0011 - Seç butonu tamamen kaldırıldı

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: yok (git geçmişi var)

## İstek
"akıllı tahtada da kaldır. seç butonuna gerek yok."

## Neden böyle yapıldı
Buton hiçbir ekranda kullanılmayacağı için gizlemek yerine kodu da kaldırıldı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `index.html`, `css/style.css`, `js/ui.js` | dokunmatik butonlar | Seç butonu ve stili kaldırıldı |
| `js/engine.js`, `js/game.js` | girdi, `updatePlaying` | seçim girdisi kaldırıldı |
| `tests/test.js` | `playLevel` | Seç yedeği kaldırıldı |

## Davranış kuralları
Balon yalnız alttan kafa vurarak seçilir. `world.selectable` yalnız vurgu içindir.

## Tuzaklar
Ulaşılamayan balon artık bölümü kilitler; test `kafaVurulamayan=0` ile bunu denetler.

## Test sonucu
`test`: GEÇTİ. Gerçek dokunmatik ekranda denenmedi.

## Güncellenen belgeler
`README.txt`, `CONTRACT.md`, `docs/OYUN-AKISI.md`, `docs/MIMARI.md`, `css/CLAUDE.md`.

## Açık kalanlar
Yok.
