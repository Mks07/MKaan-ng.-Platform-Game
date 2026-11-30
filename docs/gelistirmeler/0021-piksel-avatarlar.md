# 0021 - 5. sınıf piksel avatarları

- Tarih: 2026-12-01
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261201-003252

## İstek
Öğretmenin hazırladığı 17 piksel avatar 5. sınıf oyununa eklensin.

## Neden böyle yapıldı
- Hazır görsel yasak olduğundan PNG konmadı; önizlemedeki pikseller renk ve harf satırlarına kayıpsız çevrildi.
- Ayrı global (`AVATARS_5`) seçildi: iki sınıfta aynı adlı öğrenciler var, avatar 4. sınıfa geçmemeli.
- Önizlemede uzun yazılan iki ad, öğretmenin onayıyla `students.js` yazımına bağlandı; kayıtlar etkilenmedi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/avatars5.js`, `data/avatars5.ornek.js` | yeni (ilki gizli) | `AVATARS_5` |
| `data/avatars.js` | `AVATARS` | yerini piksel avatarın aldığı eski özel kayıt silindi; tablo boş |
| `js/entities.js` | `pixelSheet`, `drawPixelAvatar`, `Player.draw` | piksel çizimi, adım, zıplama, aynalama |
| `js/game.js` | `findAvatar`, `_test` | önce sınıfın piksel avatarı, sonra `AVATARS` |
| `js/grades.js` | `DATA[5].avatars` | 5. sınıfa özel |
| `index.html` | betikler | `data/avatars5.js` |
| `tests/` | `featureTests`, sahneler, `degerlendir.pl` | piksel avatar denetimi |

## Davranış kuralları
- Piksel avatar yalnız 5. sınıfta kullanılır. Çarpışma kutusu değişmedi.

## Tuzaklar
- `LEG_ROW` ve bacak sütunları bütün avatarlarda aynı gövde kalıbını varsayar; yeni avatar aynı kalıpla çizilmeli.

## Test sonucu
`test`: GEÇTİ (`piksel avatar: 17/17`). `avatars5` ve `avatar5oyun` görüntülerine bakıldı. Gerçek telefonda sınanmadı.

## Güncellenen belgeler
`CLAUDE.md`, `CONTRACT.md`, `README.txt`, `data/CLAUDE.md`, `tests/CLAUDE.md`, `docs/MIMARI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/HARITA-VE-FIZIK.md`.

## Açık kalanlar
- Yok.
