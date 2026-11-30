# 0016 - Müzeyyen Hoca yerden yüksek bulutta

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261130-223115

## İstek
Hoca platformda, biraz yukarıda olsun; balon, tuğla, hamburger ve oyun akışını engellemesin; öğrenci isterse yanına çıksın.
Bütün 4. sınıf bölümlerinde erişilebilirlik yeniden sınansın.

## Neden böyle yapıldı
Haritaların çoğunda boş yer balona 3 sütun uzaktı; buluttan zıplayınca balona yanlışlıkla çarpılabilirdi. Bu yüzden
4. sınıf haritalarında hocanın yerine 6 sütun düz alan eklendi. Bulut yerden 2 satır yukarıda: tek zıplamayla çıkılır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/grades.js` | `addTeacherSpots` | düz alan, bulut, `lv.teacherSpots` |
| `js/teacher.js` | `Teacher.update`, `placeTeachers` | yalnız bulutta duran sayılır; yerler haritadan |
| `js/game.js` | `checkTeachers` | bulutta 0,3 sn durunca açılır; `questionKey` ve `lastKey` kaldırıldı |
| `tests/` | `teacherTests` | aralık, erişim, kapı, hamburger, gökyüzü denetimi |

## Davranış kuralları
Hoca balon, tuğla, hamburger, diken ve platformdan en az 5 sütun uzakta durur. Altından geçmek kartı açmaz.

## Tuzaklar
4. sınıf haritaları artık 5. sınıfınkinden aşama başına 6 sütun uzundur.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (20 bölüm, 60 hoca).

## Güncellenen belgeler
`CONTRACT.md`, `docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md`, `docs/ICERIK-VE-KAYIT.md`, `tests/CLAUDE.md`, `README.txt`

## Açık kalanlar
Yok.
