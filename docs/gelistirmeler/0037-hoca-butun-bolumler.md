# 0037 - Müzeyyen Hoca'ya bütün bölümler açık

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: alınmadı (küçük değişiklik)

## İstek
Müzeyyen Hoca girişinde bütün seviyeler açık olsun.

## Neden böyle yapıldı
Bütün okumalar (`showMap`, bölüm sonu "sonraki bölüm", `onSelectLevel`) `loadSave` üzerinden geçer;
açma orada `isHoca` iken yapılır. Kayda yazılmaz: Hoca'nın gerçek ilerlemesi (yıldızlar) bozulmaz,
öğrenci kayıtlarına etkisi yoktur.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `loadSave` | `isHoca` ise `unlocked` en az `LEVELS.length` |
| `tests/test.js`, `tests/degerlendir.pl` | `hoca istemci` satırı | `kilitli=0/20` denetimi |

## Davranış kuralları
- Açma yalnız bellektedir; `SaveData` içine `unlocked` yazılmaz.

## Tuzaklar
- `isHoca` çıkışta / öğrenci girişinde `false` olur; sonra `loadSave` normal değeri verir.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ; `hoca istemci` satırında `kilitli=0/20`.

## Güncellenen belgeler
`docs/OYUN-AKISI.md` (Müzeyyen Hoca bölümü), `README.txt`.

## Açık kalanlar
-
