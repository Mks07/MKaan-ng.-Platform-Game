# 0040 - Yenilikler kutusu oyun içinde

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261205-130738

## İstek
Değişiklikler için olan bilgi kutusu, öğrenci bölüme girdiği anda oyun içinde görünsün.

## Neden böyle yapıldı
- Kutu bölüm haritasından kaldırıldı; bölüm başlarken (`startLevel` sonunda `openNews`) oyun içi kart olarak açılır.
  İkisi birden olsa öğrenci aynı yeniliği iki yerde görürdü.
- Müzeyyen Hoca kartıyla aynı düzen: ayrı durum (`news`), oyun ve süre durur, dünya arkada çizilir, müzik sürer;
  kapatınca `playing`. Günlük süre bu durumda sayılmaz (kısa bir okuma).
- Görüldü bilgisi ve listeleme UI'dan Game'e taşındı (`newsKey`, `newsList`, `unseenNews`); UI yalnız çizer (`showNews`).
- Saklama değişmedi (0038): öğrenci başına localStorage anahtarı, en çok 4 yenilik (0039).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `openNews`, `closeNews`, `newsKey`, `newsList`, `unseenNews`, `startLevel`, `update`, `syncMusic`, çizim, `Game.closeNews` | yeni `news` durumu |
| `js/ui.js` | `showNews`, `SCREEN_IDS.news`, `news-close` | kart; haritadaki `renderNews` kaldırıldı |
| `index.html` | `screen-news` | yeni ekran; `map-news` kaldırıldı |
| `css/style.css` | `.panel-news`, `.news-list` | `.news-box` / `.news-head` yerine |
| `tests/test.js`, `tests/degerlendir.pl` | `newsTests`, `step`, `shot-...-news` | yeni denetim ve görüntü sahnesi |

## Davranış kuralları
- Kart yalnız girişli öğrenciye, bölüm başında açılır; Hoca'ya ve girişsiz oyuna açılmaz.  (0041: Hoca'ya da açılır.)
- Kart açıkken bölüm süresi azalmaz.

## Tuzaklar
- Testlerde `startLevel` sonrası durum `news` olabilir; `step` kartı kendiliğinden kapatır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ; `yenilikler: veri=4/true/true harita=map/true bolumde=news/news/4 sure durdu=true tamam=playing/null/true tekrar=playing baska=news yeni=news/1/true`.
`shot-1-news` geniş, `WS=740,360` ve `WS=500,900 ... -dik` görüntülerine bakıldı. Hoca: bkz. 0041.

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `CONTRACT.md`, `CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
-
