# 0046 - 4. sınıfta bölüme göre artan süre ve can

- Tarih: 2026-12-11
- Durum: Tamamlandı
- Not: zor bölümlerin (Z1-Z5) süre ve canı için bkz. 0047
- Yedek: alınmadı (küçük sabit değişikliği)

## İstek
4. sınıfta 5. bölümden başlayarak süre 4 dk artsın, sonraki her bölümde zorlukla birlikte 1 dk daha artsın.
Can da 5. bölümden başlayarak 5 fazla olsun. Kullanıcı seçimleri: artış her bölümde (ünite başına değil);
11+ bölümlerde de +5 (15 yerine 20).

## Neden böyle yapıldı
Süre ve can zaten `buildLevels4` içinde bölüm başına `level.timeLimit` / `level.lives` olarak veriliyordu;
yalnız formül ve yeni sabitler eklendi. 5. sınıf değişmedi.

| Bölüm | Süre | Can |
|---|---|---|
| 1-4 | 5 dk | 10 |
| 5-10 | 9..14 dk | 15 |
| 11-20 | 15..24 dk | 20 |

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `CONFIG` | `LEVEL_TIME_4_FROM`, `LEVEL_TIME_4_EXTRA`, `LEVEL_TIME_4_STEP`, `LIVES_MID`, `LIVES_MID_FROM`; `LIVES_LATE` 15 yerine 20 |
| `js/grades.js` | `buildLevels4` | süre formülü, iki kademeli can |
| `js/game.js` | `lives0` | yalnız yorum |
| `tests/test.js` | `time4`, `livesTests`, `difficultyTests`, harita testi | beklenen süre ve can |
| `tests/degerlendir.pl` | can, zorluk, ses satırları | yeni beklentiler |

## Davranış kuralları
- Süre 4. sınıfta bölümden bölüme azalmaz.
- Kademeli hızlanma (müzik, canavar) sürenin oranına göre çalıştığı için uzun bölümlerde kendiliğinden yayılır;
  "acele" son 30 sn'de kalır.

## Tuzaklar
- Kalan saniye başına puan (`POINTS_PER_SECOND`) değişmedi; geç bölümlerde süre bonusu belirgin biçimde büyür.
- Art arda doğruyla kazanılan can bölümün başlangıç canını aşmaz; tavan da 15 / 20 oldu.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`oyna4` B5-10 can=15, B11-20 can=20; `zorluk` süre listesi 5..24).
`bash tests/calistir.sh ses`: GEÇTİ (`4. sinif hiz ... sure=540`).

## Güncellenen belgeler
`CONTRACT.md`, `docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
24 dk'lık bölümler günlük süre sınırına (`DAILY_LIMIT`, 1,5 saat) hızla yaklaşabilir; gerekirse ayrıca ele alınır.
