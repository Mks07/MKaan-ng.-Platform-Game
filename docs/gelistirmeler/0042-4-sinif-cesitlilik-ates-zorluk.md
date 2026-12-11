# 0042 - 4. sınıfta bölüm manzarası, bölüm müziği, ateş atan canavar, zorluk eğrisi, 5 dakika

- Tarih: 2026-12-06
- Durum: Tamamlandı
- Not: 4. sınıf süresi ve can sayısı için yerine geçen: 0046
- Not: müzik stilleri için yerine geçen: 0049; zorluk eğrisi ve sahne artık haritadaki sıraya göre (zor bölümler): 0047
- Yedek: ingilizce-platform-oyunu-yedek-20261206-124512

## İstek
4. sınıf bölümleri birbirine benzemesin ve ilerledikçe zorlaşsın: her bölümün kendi manzarası ve müziği olsun,
canavarlar ateş atsın, süre biraz uzasın.

Öğretmenin kararları:
- Hepsi **yalnız 4. sınıf**; 5. sınıf hiç değişmez.
- Süre bölümün tamamı için 5 dakika; bitince bugünkü gibi "Süre bitti".
- Ateş 1. bölümden başlar ve bölüm ilerledikçe artar.
- Canavar sayısı değişmez (sınıf mevcudu); zorluk hız, ateş ve içerikle artar.

## Neden böyle yapıldı
- Yeni davranışların hepsi bölüm alanından açılır (`bg`, `music`, `fire`); 5. sınıf bölümlerinde bu alanlar yoktur,
  sarmalayıcılar eski işleve döner. Böylece 5. sınıf kodu ve görünümü aynen kalır.
- Manzara ve ateş ayrı dosyalarda, `World` / `Enemy` / `Monster` işlevleri sarmalanarak eklendi (`js/vine.js` kalıbı);
  `js/entities.js` değişmedi.
- Statik manzara katmanları her karede yeniden çizilmez: sahne başına bir kez ekran dışı canvas'a çizilir
  (telefonlarda kare hızı). Rastgelelik tohumludur: sahne her açılışta aynı görünür.
- Müzik dosyası olmadığından 20 parça mevcut `compose` ile üretildi; çeşitlilik kök ses, dizi (yeni `penta`), akor,
  tohum, dalga biçimi ve tempoyla (108'den 124'e) sağlandı.
- Zorluk tek bir eğriyle (`lerp`, 1. bölüm 0, 20. bölüm 1) azalmadan artar. Kelime sayısı ilk aşamadaki balon sayısının
  1 eksiğini geçmez: en az bir yanlış seçenek kalır.
- 17-20. bölümler 13-16. haritaları yinelediğinden önceki bölümden kısa kalıyordu; `stretchLevel` düz, temiz sütunları
  çoğaltarak uzatır (yeni engel, balon, canavar eklemez).
- Elenen: canavar sayısını artırmak (öğretmen istemedi); yeni harita çizmek (iş büyük, gökyüzü kuralları yeniden sınanmalıydı).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `CONFIG` | `LEVEL_TIME_4`, `FIRE_SPEED`, `FIRE_WARN`, `FIRE_LIFE`, `FIRE_MAX` |
| `js/grades.js` | `buildLevels4`, yeni `stretchLevel`, `lerp`, `bubblesIn`, `BGS` | 4. sınıf bölüm alanları ve uzatma |
| `js/arkaplan.js` | yeni; `World.prototype.drawBackground` sarmalanır | 8 sahne, önbellek, `window.Arkaplan` |
| `js/ates.js` | yeni; `populateMonsters`, `update`, `respawnPlayer`, `drawParticles`, `Enemy` / `Monster` `draw` sarmalanır | ateş atan canavar, `world.shots`, `window.Ates` |
| `js/audio.js` | `Sound.shoot` | ateş sesi |
| `js/music.js` | `MODES.penta`, `TRACKS.lvl0`-`lvl19`, `compose`, `playNote`, `Music.has` | bölüm başına parça, parçaya özgü dalga |
| `js/game.js` | `REQUIRED.Sound`, `syncMusic` | `shoot`; bölümün `music` alanı varsa o parça |
| `index.html` | betik sırası | `teacher.js` -> `arkaplan.js` -> `ates.js` -> `vine.js` |

## Davranış kuralları
- 5. sınıf bölümlerine `bg`, `music`, `fire` alanı konmaz; konursa 5. sınıf da değişir.
- Ateş can götürür ama yıldız düşürmez (yıldızı yalnız yanlış balon düşürür).
- Okula girerken ve duraklatmada ateş zarar vermez; düşüp yeniden doğunca uçan ateşler silinir.
- Canavar sayısı ad listesinden gelir; zorluk için artırılmaz.
- Zorluk eğrisi bölümden bölüme azalmaz.

## Tuzaklar
- `js/ates.js` ve `js/arkaplan.js` `World` / `Entities`'e bağlıdır; `js/entities.js`'ten sonra, `js/vine.js`'ten önce yüklenir.
- `stretchLevel` `addTeacherSpots`'tan **önce** çağrılır; sıra değişirse Hoca yerleri kayar.
- Pentatonik dizi 7 basamaklı tutuldu (iki basamak yinelenir): `compose` oktav hesabı 7 basamak varsayar.
- Manzara önbelleği sahne adı ve `Engine.dpr` ile anahtarlanır; testte sahne değiştirmek için `Arkaplan.temizle()`.

## Test sonucu
Testler bu işte başka ajan tarafından güncelleniyor; sonuç ana ajanın raporundadır.

## Güncellenen belgeler
`CLAUDE.md`, `CONTRACT.md`, `README.txt`, `js/CLAUDE.md`, `docs/MIMARI.md`, `docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`,
`docs/SES-VE-MUZIK.md`, `docs/ICERIK-VE-KAYIT.md`, yeni `docs/ARKAPLAN-VE-ATES.md`.
0007'deki 4 dakika kuralı artık yalnız 5. sınıf için geçerlidir.

## Açık kalanlar
- Gerçek öğrencilerle 20. bölümün 5 dakikada bitirilip bitirilemediği sınanmadı.
- Dokunmatik cihazda kare hızı (manzara + ateş) gerçek telefonda ölçülmedi.

## Yenilikler kutusu

Öğretmen onayıyla `data/yenilikler.js` başına `id: 5`, `sinif: [4]` satırı eklendi. Bu, yalnız 4. sınıfa
açık ilk yenilik oldu; `newsTests` "Tamam" denetimi beklenen numarayı artık 5. sınıf süzgeciyle hesaplıyor
(oyun zaten öğrencinin sınıfına göre süzülmüş listenin en üstünü saklıyordu).
