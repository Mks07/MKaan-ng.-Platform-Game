# 0013 - 4. sınıfta 13 öğrenci, numara ile giriş

- Tarih: 2026-11-30
- Durum: Yerine geçen: 0015
- Yedek: -

## İstek
Şimdilik 13 öğrenci olsun, 1-13 numara verilsin, öğrenciler numarayla girsin.

## Neden böyle yapıldı
Sınıf belirtilmedi; 5. sınıfın adlı listesi dolu, 4. sınıfın listesi boş olduğundan 4. sınıfa uygulandı.
Numara, öğrenci adını dosyalardan uzak tutar. Liste tümüyle rakamsa numaralı giriş kendiliğinden açılır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/students4.js` | `STUDENTS_4` | 1-13 |
| `js/grades.js` | `byNumber` | numaralı sınıf |
| `js/game.js` | `findStudent`, `displayName`, `onStudentLogin`, `showReport` | numara ile giriş, `No 7` gösterimi |
| `js/ui.js` | `showLogin`, `renderReport`, `downloadCSV` | etiket, sayı klavyesi, görünen ad |
| `tests/` | `gradeTests` | numara denetimleri |

## Davranış kuralları
Kayıt anahtarı numaradır; öğrencinin numarası değişmemelidir. 5. sınıf adla girer.

## Tuzaklar
PIN yoktur: başka numarayı yazan o kaydı açar.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ.

## Güncellenen belgeler
`CONTRACT.md`, `docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `README.txt`

## Açık kalanlar
Ortak (internet) kayıt ve PIN: kullanıcı kararı bekliyor.
