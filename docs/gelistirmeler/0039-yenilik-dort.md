# 0039 - Yenilikler kutusunda 4 yenilik

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: alınmadı (tek sabit)

## İstek
Kutuda 4 yenilik birden görünsün.

## Neden böyle yapıldı
0038'deki üst sınır 3 idi; bugünkü 4 yenilikten biri görünmüyordu. `NEWS_MAX` 4 yapıldı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/ui.js` | `NEWS_MAX` | 3 -> 4 |
| `tests/degerlendir.pl` | `yenilikler` satırı | `giris=map/true/[1-4]` |

## Davranış kuralları
Aynı anda en çok 4 yenilik; daha eskiler Tamam ile görülmüş sayılır.

## Tuzaklar

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`giris=map/true/4`); `WS=740,360` `shot-1-map` görüntüsünde 4 satır sığıyor.

## Güncellenen belgeler
`docs/OYUN-AKISI.md` (Yenilikler kutusu).

## Açık kalanlar
-
