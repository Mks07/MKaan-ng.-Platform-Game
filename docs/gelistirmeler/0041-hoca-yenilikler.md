# 0041 - Müzeyyen Hoca'ya da yenilikler kartı

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: alınmadı (tek koşul)

## İstek
Müzeyyen Hoca'nın hesabında da aynı değişiklik bilgi kutusu görünsün.

## Neden böyle yapıldı
0040'ta kart Hoca'ya kapalıydı. `newsKey` artık Hoca için de anahtar verir (`kelimeKosusu.yenilik.4.` + Hoca adı);
öğrencilerle aynı kural: görmediği yenilik varsa bölüme girince açılır, Tamam'dan sonra yeni yenilik eklenene kadar açılmaz.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `newsKey` | `!isHoca` koşulu kaldırıldı |
| `tests/test.js`, `tests/degerlendir.pl` | `hoca istemci` satırı | `yenilik=news/[1-4]` |

## Davranış kuralları
Hoca'nın görüldü bilgisi öğrencilerinkinden ayrıdır.

## Tuzaklar

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ; `hoca istemci` satırında `yenilik=news/4` (sunucu testiyle gerçek Hoca girişi).

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `README.txt`.

## Açık kalanlar
-
