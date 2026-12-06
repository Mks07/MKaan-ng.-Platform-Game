# 0007 - Gökyüzü bonusu, hamburger, bayrak puanı, insan avatarları, 4 dakika

- Tarih: 2026-11-29
- Durum: Tamamlandı (4. sınıf süresi için yerine geçen: 0042)
- Yedek: ingilizce-platform-oyunu-yedek-20261129-123051

## İstek
Türkiye ile ilgili kelimeleri çıkar, başka ülke koy. Bölüm sonunda bayrağa zıplayıp puan alınsın. Her bölümün süresi 4 dk.
Öğrenci avatarları cinsiyete göre insan olsun. Yukarıya isteğe bağlı ekstra puan ve kelime ekle; çıkılmasa da oyun geçilsin.
Hamburger şeklinde bir tuğla: kırınca karakter büyüsün, can kaybedince küçülsün.

## Neden böyle yapıldı
- Örnek verilen oyundan yalnız mekanik alındı; çizim, ses ve haritalar özgündür.
- Avatar türü addan tahmin edilmedi; öğretmen bildirdi ve `data/genders.js` dosyasına yazıldı. Yazılmayan öğrenci nötr insan avatarı alır.
- Bonusta yanlış cevap can götürmez ve `errors` sayılmaz: isteğe bağlı bölüm yıldızı düşürmesin.
- Büyüyen karakterin kutusu tek karoluk geçitten sığar (`BIG_W` x `BIG_H`); görünüm 1,35 kattır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/sky.js` | `path`, `placeBurger` | bonus balonları `B`, yıldızlar `*`, bölüm başına tek hamburger `M` (ilk aşamada) |
| `js/entities.js` | `setBig`, `breakBrick`, `drawBurger`, `flagPoints`, `startEntering`, `drawStars`, `drawBonusSigns`, `addPopup` | mekanikler ve çizimler |
| `js/entities.js` | `drawAvatar`, `makeAvatar` | saç biçimleri, gülümseme, isteğe bağlı sakal |
| `js/entities.js` | `cameraTargetY` | dikey ölü bölge 250-340 px |
| `js/game.js` | `setupBonus`, `handleBonus`, `shrinkPlayer`, `findAvatar`, `updatePlaying` | bonus, küçülme, avatar seçimi, bayrak puanı |
| `js/stages.js`, `js/config.js` | `timeLimit`, `LEVEL_TIME` | bütün bölümlerde 240 sn |
| `js/audio.js` | `grow`, `shrink`, `collect`, `flag` | yeni efektler |
| `js/ui.js` | `showLevelEnd` | bayrak ve gökyüzü puanı satırı |
| `data/genders.js` | yeni, gizli | avatar türü |
| `data/sentences.js` | school | Türkiye cümlesi yerine İtalya |
| `tests/` | `featureTests`, `degerlendir.pl`, `calistir.sh` | yeni denetimler; eklentisiz, eşitlemesiz test profili |

## Davranış kuralları
- Gökyüzüne hiç çıkılmasa da bölüm biter. Bonus, bütün aşamalar bittikten sonra da seçilebilir.
- Bayrak: 100-500 puan, yüksekliğe göre; yalnız bütün aşamalar bitince.
- Can her azaldığında (yanlış balon, hasar, düşme) büyük karakter küçülür.
- Kelime ve cümlelere Türkiye ile ilgili içerik konmaz.

## Tuzaklar
- Yeni öğrenci `students.js` ile birlikte `genders.js` dosyasına da yazılır (test eksik olanı bildirir).
- Test tarayıcısı eşitleme açıkken kullanıcının eklentilerini yükleyip testi bozabilir; `OPT` bayrakları korunmalı.
- Süre ve yeni puanlar yüzünden eski en iyi puanlar yenileriyle birebir kıyaslanamaz.

## Test sonucu
`test` ve `ses`: GEÇTİ. Büyük karakterle de 16 bölüm okula kadar geçiliyor (`explore`, `big`).
Sınanmadı: gerçek bir öğrencinin uzun bölümleri 4 dakikada bitirip bitiremeyeceği, dokunmatik cihaz.

## Güncellenen belgeler
`CLAUDE.md`, `CONTRACT.md`, `README.txt`, `data/CLAUDE.md`, `tests/CLAUDE.md`, `docs/` altındaki konu belgeleri.

## Açık kalanlar
- 15-16. bölümler uzun; 4 dakika dar gelirse `CONFIG.LEVEL_TIME` artırılır.
