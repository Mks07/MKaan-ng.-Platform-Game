# 0043 - 4. sınıfta 15 can, çukurdan geri dönüş, müzik stilleri

- Tarih: 2026-12-07
- Durum: Tamamlandı
- Not: 4. sınıf süresi ve can sayısı için yerine geçen: 0046
- Not: müzik stilleri için yerine geçen: 0049
- Yedek: ingilizce-platform-oyunu-yedek-20261207-202222

## İstek
- 10. bölümden sonra can 15 olsun.
- Çukura düşen öğrenci baştan değil, düştüğü yerin 10 saniye öncesinden devam etsin.
- Bölüm müzikleri birbirinden belirgin farklı olsun; aşama ilerledikçe ritim değişsin, süre azaldıkça müzik hızlansın.

## Neden böyle yapıldı
- Kullanıcı kararı: 15 can ve müzik değişikliği **yalnız 4. sınıf**. 5. sınıf 0042'deki "değişmesin" kararıyla aynı kalır.
  Çukurdan dönüş sınıf ayırmadığı için iki sınıfa da uygulandı.
- 15 can bölüm nesnesindeki `lives` alanıyla verilir (`buildLevels4`); `lives0(level)` onu okur. Sabitle değil alanla, çünkü 5. sınıf dışarıda kalmalıydı.
- Dönüş yeri zamanla seçilir (oyun saati `world.time`, duraklama saymaz). Konum kaydı yalnız sağlam karo üstünde ve en az 0,5 sn yerde kalınmışsa tutulur; seçilen kayıt sonradan güvensizleştiyse (tuğla kırıldı, diken ya da canavar yakın, kapının gerisi) başka kayda, hiçbiri yoksa eski davranışa (`world.spawn`) geçilir.
- Ritim x konumuna değil aşamaya bağlandı (kullanıcı seçimi): x her karede değişir, müzik karışırdı. Yoğunluk geçişi ölçü başında olur, tempo yumuşak yaklaşır.
- Hızlanma kademeli ve 1,25 tavanlı: öğrenciyi fazla strese sokmamak için.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `CONFIG` | `LIVES_LATE`, `LIVES_LATE_FROM`, `RESPAWN_BACK` |
| `js/grades.js` | `buildLevels4` | 11+ bölümde `lv.lives` |
| `js/game.js` | `lives0`, `startLevel`, `pushHUD` | Bölüme göre can |
| `js/game.js` | `updatePlaying` (fellOut) | `respawnPlayer(safeSpot(RESPAWN_BACK))` |
| `js/game.js` | `syncMusic` | 4. sınıfta yoğunluk (`run.phase` / `run.allFound`) ve kademeli hız |
| `js/entities.js` | `World`, `recordSafe`, `safePos`, `safeSpot`, `respawnPlayer(pos)` | Güvenli yer kaydı ve seçimi |
| `js/vine.js` | `respawnPlayer` sarmalayıcısı | Konumu geçirir |
| `js/music.js` | `STYLES`, `LVL`, `composeStyle`, `drumBuffers`, `playStyled`, `tick`, `play`, `renderTo`, `info` | 10 stil, gürültü davulu, 4 yoğunluk, canlı geçiş; `composeClassic` 5. sınıf ve menü için değişmedi |
| `tests/test.js`, `tests/degerlendir.pl`, `tests/ses.js`, `tests/calistir.sh` | | Yeni satırlar; `ses` süresi 60 sn |

## Davranış kuralları
- 5. sınıf canı ve `menu` / `theme0-7` müziği değişmez; `ses` testi eski imzaları sabit değerle denetler.
- Düşme yine 1 can götürür. Oyuncu açılmış kapının gerisine gönderilmez.
- Komşu 4. sınıf bölümlerinde stil ve dizi aynı olmaz.

## Tuzaklar
- `respawnPlayer` sarmalayıcıları argümanı `apply(this, arguments)` ile geçirmeli.
- 5. sınıf müzik imzaları Edge WebAudio çıktısına bağlı sabit sayılar; tarayıcı güncellemesi yanlış alarm verebilir.
- `ses` testi 60 sn sınırının ~45 sn'sini kullanıyor.

## Test sonucu
`bash tests/calistir.sh test`: SONUÇ: GEÇTİ (`can sinifa gore`, `dusunce donus`, `oyna4 B11..B20 can=15`).
`bash tests/calistir.sh ses`: SONUÇ: GEÇTİ (`farkli parca 29/29`, `farkli yogunluk 80/80`, `4. sinif hiz 1 1.08 1.15 1.25`).
Sınanmayan: kulakla dinleme; hareketli platform / sarmaşık / gökyüzünde gerçek oyunda düşme; gerçek telefonda ses yükü.

## Güncellenen belgeler
`CONTRACT.md`, `docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md`, `docs/SES-VE-MUZIK.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Müziğin öğretmen tarafından dinlenip ses dengesinin onaylanması.
