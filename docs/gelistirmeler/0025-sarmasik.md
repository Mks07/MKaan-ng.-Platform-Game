# 0025 - Sarmaşık

- Tarih: 2026-12-01
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261201-011038

## İstek
Yeşil, sembollü tuğlaya vurunca animasyonla sarmaşık çıksın; öğrenci tırmansın, yukarıda farklı kelimeler arasından zıplayarak
seçsin, puan toplasın. Platformdan düşen geri çıkamasın. Şimdilik yalnız 1. bölümün 1. aşaması.

## Neden böyle yapıldı
- Alan ayrı satırlara kuruldu: normal gökyüzü yolundan zıplanarak girilemesin.
- Tırmanma zıplama tuşuyla: dokunmatikte yeni buton gerekmesin.
- Sarmaşık yere de uzar: tuğlanın üstüne çıkmak gerekmesin.
- Yanlış kelime can götürmez (gökyüzü bonusuyla aynı kural); kaba kuvvet denenmesin diye soru puansız geçer.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/vine.js` | yeni | harita eki, `Vine`, tırmanma, çizim |
| `js/game.js` | `setupVine`, `handleVine`, `vineEvents`, `pushHUD` | sorular, bildirimler |
| `js/entities.js` | `fromLevel`, `isFullSolid`, `isSolid` | `Y` karosu |
| `js/config.js`, `index.html` | `POINTS_VINE`, betik | |
| `tests/` | `vineTests`, `staticTests`, `vine...` sahneleri, `degerlendir.pl` | denetim |

## Davranış kuralları
- Sarmaşık isteğe bağlıdır; can ve yıldız düşürmez. `arrived` sonrası tırmanılmaz.

## Tuzaklar
- 1. bölüm öbürlerinden `EXTRA` satır uzundur; satır sayısını sabit yazma, `skyRows` oku.
- `vine.js`, `grades.js`'ten sonra yüklenmeli: yoksa sarmaşık 4. sınıfa da kopyalanır.

## Test sonucu
`test`: GEÇTİ. Tuğla, büyüme, tırmanma ve tepe görüntülerine bakıldı. Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/SARMASIK.md` (yeni), `CLAUDE.md`, `CONTRACT.md`, `docs/MIMARI.md`, `docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Öteki bölümler.
