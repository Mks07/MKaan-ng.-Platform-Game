# 0005 - Can sayısı 10

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: yok (küçük değişiklik)

## İstek
"Can sayısını 10 yap."

## Neden böyle yapıldı
Can tek sabittir. On kalp yan yana soru şeridini sıkıştırdığı için 5'ten fazla canda sayı gösterilir.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `LIVES` | 3 yerine 10 |
| `js/ui.js` | `updateHUD` | 5'ten fazla canda kısa gösterim |

## Davranış kuralları
Yıldız kuralı değişmedi: yıldızı yalnız yanlış balon sayısı belirler.

## Tuzaklar
Yok.

## Test sonucu
`bash tests/calistir.sh test`: 16 bölüm ok, 16 oynanış `levelEnd` (`can=10`), konsol hatası 0. Telefon boyutunda görüntüye bakıldı.

## Güncellenen belgeler
`docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`, `tests/CLAUDE.md`.

## Açık kalanlar
Yok.
