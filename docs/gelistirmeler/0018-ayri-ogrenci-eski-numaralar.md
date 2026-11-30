# 0018 - Aynı adlı iki öğrenci ve eski numaraların silinmesi

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: -

## İstek
5. sınıfta aynı adlı iki öğrenci ikinci adlarıyla ayrılsın (17 öğrenci). Numaralı eski kayıtlar ilerlemeleriyle silinsin.

## Neden böyle yapıldı
- Oyun öğrenciyi adından tanır; aynı ad tek öğrenci sayılıyordu.
- Numaralar 4. sınıf raporunda, o cihazdaki 0013 döneminden kalan kayıtlar olduğu için görünüyordu.
- Veritabanından yalnız 1-13 numaraların kodu silinir. Liste dışı bütün kayıtları silmek yazım hatasında veri kaybettirirdi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/students.js`, `data/names.js`, `data/genders.js` | liste | aynı adlı öğrenci ikiye ayrıldı |
| `js/game.js` | `removeOldNumbers`, `studentList` | açılışta eski numaralar silinir; rapor yalnız listedekiler |
| `api/kayit.js` | `OLD_NUMBERS` | rapor açılınca 1-13 silinir |

## Davranış kuralları
Aynı sınıfta iki öğrencinin adı aynı yazılmaz.

## Tuzaklar
Ayrılan öğrencinin eski ortak kaydı silinmedi; veritabanında eski koduyla durur, raporda görünmez.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ.

## Güncellenen belgeler
`CONTRACT.md`, `docs/ORTAK-KAYIT.md`, `docs/ICERIK-VE-KAYIT.md`, `data/CLAUDE.md`

## Açık kalanlar
Yok (öğretmen herkesi sıfırlamayı seçti: 0019).
