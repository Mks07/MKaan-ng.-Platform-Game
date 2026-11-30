# 0015 - 4. sınıfta 17 öğrenci, adla giriş

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: -

## İstek
Verilen 17 ad, 5. sınıftaki gibi oyun girişine ve canavarlara eklensin.

## Neden böyle yapıldı
Adlar 0013'teki 1-13 numaraların yerine geçti. Numaralı giriş kodu (`byNumber`) duruyor; liste yalnız rakamsa yine çalışır.
Canavar adları listeden türetilir (`STUDENTS_4.slice()`); iki yerde liste tutulmaz.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/students4.js` | tümü | 17 ad, avatar türleri, canavar adları |
| `tests/test.js`, `tests/degerlendir.pl` | `gradeTests`, `cloudTests` | numara yerine listedeki ad |

## Davranış kuralları
Adın yazımı değişirse öğrencinin kodu ve kaydı da değişir.

## Tuzaklar
Numarayla kazanılmış ilerleme adlara aktarılmadı; veritabanında eski kodlarda durur, raporda görünmez.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ.

## Güncellenen belgeler
`README.txt`, `docs/ICERIK-VE-KAYIT.md`

## Açık kalanlar
Yok.
