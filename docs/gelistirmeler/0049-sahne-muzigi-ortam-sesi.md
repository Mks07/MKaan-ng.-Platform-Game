# 0049 - 4. sınıf müziği sahneye bağlı, ortam sesi

- Tarih: 2026-12-11
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261211-220520

## İstek
Müzik bölümün manzarasıyla aynı konseptte olsun: çölde western, denizde denizi hatırlatan bir fon, ormanda kuş ve orman sesli
macera, şehirde şehir müziği.

## Neden böyle yapıldı
- Stil artık bölümden değil sahneden gelir (`SCENE_STYLE`); sahne `BGS[p % 8]` olduğundan müzik ve manzara hep birlikte döner.
  8 sahneye 8 stil: `macera`, `funk`, `hava`, `dalga`, `western`, `kis`, `latin`, `gizem`. Kullanılmayan eski stiller (`mars`, `balad`,
  `chip`, `reggae`, `polka`, `swing`, `rock`, `blues`, `disko`) silindi; `latin` gün batımında kaldı.
- Aynı sahne 8 bölümde bir döndüğü için tekdüze olmasın diye her dönüşte başka dizi, kök ve ~6-8 bpm hızlı tempo (`LVL`, 25 satır,
  `PROGS`'a 8. dizi "kır"). Kar için yeni `bell` tınısı (kodla `PeriodicWave`; hazır ses dosyası kuralı korunur).
- Ortam sesi (kuş, martı, dalga, rüzgâr, korna, cırcır) müziğin içine değil ayrı kısık katmana kondu: müzik imzaları ve yoğunluk
  sistemi değişmesin, `renderTo` aynı kalsın. Eski telefonlar için seyrek: sürekli katman 4 düğüm (paylaşılan tohumlu pembe gürültü
  tamponu, filtre, kazanç, bus), LFO düğümü yerine önceden zamanlanan rampalar, olay başına en çok 3 düğüm; eşzamanlı en çok 7.
- 5. sınıf ve `menu` / `theme*` parçalarına dokunulmadı (ses testi eski imzayla karşılaştırır).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/music.js` | `STYLES`, `SCENES`, `SCENE_STYLE`, `LVL`, `PROGS`, `TRACKS.lvlN` | 8 sahne stili, `lvl0`..`lvl24` (34 parça), `amb` alanı, tohum `211 + p x 37` |
| `js/music.js` | `bellWave`, `WAVE_GAIN`, `playStyled` | `bell` dalgası |
| `js/music.js` | `AMB`, `AMB_EVENTS`, `noiseBuffer`, `ambStart`, `ambTick`, `ambNodes`, `ambStop`, `tick`, `halt` | ortam sesi; duck'ta 0,25 |
| `js/music.js` | `info`, `durum`, `renderTo`, `ortamTo`, `sahneler` | `amb`, ortam durumu, `until`, test için ortam çizimi |
| `tests/ses.js`, `tests/degerlendir.pl` | `render`, ortam ölçümü | 25 parça, yoğunluk çizimi ilk dörtte bir, `ortam cizimi`, `ortam duzeyi`, `ortam`; `farkli yogunluk 100/100`, `farkli parca 34/34`, stil-sahne uyumu |

`menu`, `theme*` imzaları ve `Music.play` / `trackFor` davranışı aynıdır.

## Davranış kuralları
- 4. sınıf parçasının stili sahnesinden gelir; `SCENES` (`js/music.js`), `BGS` (`js/grades.js`) ve `Arkaplan` sahneleri aynı ad ve sırada kalır.
- Ortam sesi müziğin altında kalır (en yüksek rms 0,0079 < müziğin en kısığı 0,0245'in yarısı) ve parçayla birlikte başlar / durur;
  müzik ya da ses kapalıyken, sekme gizliyken, telaffuz ve konuşmada susar.
- `renderTo` ortam sesi yazmaz.

## Tuzaklar
- Ses testi 25 parçayı 4 yoğunlukla çizer; tarayıcının 60 sn'sine sığsın diye yoğunluk çizimi ilk dörtte birdir (`until`).
  Stil ya da parça eklenirse `cizim suresi` satırına bak.
- Ortam katmanına düğüm eklemek eski telefonlarda takılmaya yol açabilir; `ortam` satırındaki `dugum=` sınırını (4-9) koru.

## Test sonucu
`bash tests/calistir.sh ses`: GEÇTİ (2026-12-11; `ok lvl0`..`lvl24` stil/amb uyumu 25/25, `farkli parca: 34/34`, `farkli yogunluk: 100/100`,
`ortam duzeyi ... altinda=true`, `ortam: sahne=8 uyum=25/25 ...`). `bash tests/calistir.sh test`: GEÇTİ (2026-12-11).
Kulakla dinleme testte yoktur; müziğin ve ortam sesinin "sahneye uyduğu" elle dinlenerek değerlendirilir.

## Güncellenen belgeler
`CONTRACT.md` (Music API, `music` alanı), `docs/SES-VE-MUZIK.md` (stil tablosu, "Ortam sesi"), `docs/ARKAPLAN-VE-ATES.md`,
`docs/HARITA-VE-FIZIK.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Öğrencilerin ve öğretmenin kulağıyla değerlendirilmeli; ortam düzeyi (`AMB_VOLUME`) gerekirse ayarlanır.
- `gunbatimi` sahnesinde ortam sesi yoktur.
