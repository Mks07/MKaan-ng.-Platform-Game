# 0028 - Müzeyyen Hoca girişi yalnız 4. sınıfta

- Tarih: 2026-12-02
- Durum: Tamamlandı
- Yedek: yok (küçük değişiklik; önceki hâl git geçmişinde: b3c1036)

## İstek
Müzeyyen Hoca girişi yalnız 4. sınıflarda olsun.

## Neden böyle yapıldı
Müzeyyen Hoca 4. sınıfın öğretmeni ve oyundaki karakteri yalnız 4. sınıfta var. 0027'de giriş iki sınıfa açıktı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/ui.js` | `showLogin`, ad kutusu `input` dinleyicisi | şifre satırı yalnız 4. sınıf girişinde açılır |
| `js/game.js` | `onStudentLogin`, `feedbackRows` | Hoca yalnız `loginGrade === 4`; 5. sınıfta ad listede olmadığı için reddedilir |
| `api/kayit.js` | `canWrite` | öneride yalnız Hoca'nın 4. sınıf kodu kabul edilir |
| `tests/test.js`, `tests/degerlendir.pl` | `hocaTests` | 5. sınıfta ret, 4. sınıfta giriş |

## Davranış kuralları
- 5. sınıf girişinde "Müzeyyen Hoca" bilinmeyen öğrenci adıdır.

## Tuzaklar
- `hocaTests` 4. sınıfta bayrağı açmak için telaffuzu kapatır (`Telaffuz._force(false)`).

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`hoca istemci: 5. sinifta=false/student/true ... sinif=4 can=30/true ...`).

## Güncellenen belgeler
`README.txt`, `docs/OYUN-AKISI.md`, `docs/ORTAK-KAYIT.md`.

## Açık kalanlar
- Yok.
