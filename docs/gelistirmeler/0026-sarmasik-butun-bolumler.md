# 0026 - Sarmaşık bütün bölümlerde, tırmanma animasyonu

- Tarih: 2026-12-01
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261201-012412

## İstek
Sarmaşık 4. ve 5. sınıfın bütün bölümlerinde olsun; tuğlası ortaya doğru, biraz yukarıda, yanında birkaç tuğlayla dursun;
öğrenci düz çıkmasın, tırmanma animasyonu olsun.

## Neden böyle yapıldı
- 36 haritada elle yer seçmek yerine `findSpot` kısıtlara uyan, ortaya en yakın yeri bulur. 0025'teki elle seçilmiş yer kalktı.
- Basamak kırılmaz `-`: tuğlalar kırılınca da yeşil tuğlaya vurulabilsin.
- Avatarlar tırmanırken arkadan görünür: önden duran piksel avatarla tırmanma anlaşılmıyordu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/vine.js` | `findSpot`, `addVine`, `control` | otomatik yer, genişliğe göre tepe, `climbT`, dalgalı hız |
| `js/entities.js` | `pixelSheet`, `backChar`, `drawPixelAvatar`, `drawAvatar`, `climbArms`, `swayed` | tırmanma görünümü |
| `tests/` | `vineTests`, `teacherTests`, `explore` (`hitY`), `climbers` sahnesi, `degerlendir.pl` | 36 bölüm denetimi |

## Davranış kuralları
- Her bölümde tek `Y`; iki yanında tuğla, zeminden en az 6 satır yukarıda, kapı açılmadan ulaşılır.

## Tuzaklar
- `sky.js`, `levels.js` ya da `grades.js` yerleşimi değişirse sarmaşığın yeri de değişir; test yer bulunamayan bölümü bildirir.
- `backChar` piksel avatarların ortak kalıbını varsayar (0021).

## Test sonucu
`test`: GEÇTİ (5. sınıf 16/16, 4. sınıf 20/20). Yerler çoğunlukla aşamanın %33-73'ünde; 4. sınıf 6. bölümde %84.
Animasyon ve tuğla görüntülerine bakıldı. Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/SARMASIK.md`, `docs/HARITA-VE-FIZIK.md`, `docs/MIMARI.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
Yok.
