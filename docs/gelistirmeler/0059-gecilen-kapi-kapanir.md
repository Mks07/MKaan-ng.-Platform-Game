# 0059 - Geçilen kapı arkadan kapanır

- Tarih: 2026-12-14
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261214-210237`

## İstek
Öğrenciler bir aşamayı bitirdikten sonra geri dönemesin; geri dönünce çok zaman kaybediyorlar. İki sınıfta da geçerli.

## Neden böyle yapıldı
Aşama kapısı zaten göğe kadar katı bir duvar. Oyuncu tümüyle geçince yeniden kapatmak yeni engel gerektirmez; doğuş noktası zaten kapının sağındadır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/entities.js` | `closeGateBehind`, `World.update`, `drawGates` | geçilen kapı kapanır, kapanma canlandırması |
| `js/game.js` | `updatePlaying` | `world.gateClosed` olunca kapı sesi |
| `tests/` | `kapiKapanirTests`, `degerlendir.pl` | yeni `kapi kapanir` satırı; `devam` satırında gerideki kapı artık kapalı |

## Davranış kuralları
- Kapının solunda zorunlu hiçbir şey kalmamalıdır; kalan yıldız ve bonus isteğe bağlıdır.
- Kapının sütununda canavar varken kapanmaz.

## Tuzaklar
`gates[k].open` artık "aşama bitti" demek değildir; aşama için `run.phase` kullan.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. 41 bölümün 82 kapısında kapanma ve geri yürüyememe denendi. Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`, `README.txt`

## Açık kalanlar
- Yok.
