# 0019 - Bütün ilerlemeleri sıfırlama

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: -

## İstek
Bütün ilerlemeler sıfırlansın.

## Neden böyle yapıldı
Sıfırlama öğretmen şifresi ister ve şifre kodda yoktur; bu yüzden rapora buton eklendi, öğretmen kendisi basar.
Kaydı olmayan öğrencinin de epoch'u artırılır: cihazında bekleyen eski ilerleme geri gelmez.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `api/kayit.js` | `resetAll` | herkesi sıfırlar, liste dışı kayıtları siler |
| `js/bulut.js` | `resetAll` | istemci |
| `js/game.js`, `js/ui.js`, `index.html`, `css/style.css` | rapor | buton, iki onay |

## Davranış kuralları
Yalnız ortak kayda bağlıyken çalışır.

## Tuzaklar
Sıfırlama sırasında oynayan öğrencinin o denemesi de silinir.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ.

## Güncellenen belgeler
`CONTRACT.md`, `docs/ORTAK-KAYIT.md`, `README.txt`

## Açık kalanlar
Yok.
