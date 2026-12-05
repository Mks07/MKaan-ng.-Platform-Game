# 0036 - Cümle Kurma'da kelimeler yakın

- Tarih: 2026-12-05
- Durum: Kısmen (ortalama yarıya indi; arazi daha fazlasına izin vermiyor)
- Yedek: git commit 88164fd

## İstek
"Cümle oluşturma bölümünde kelimeler uzak görünüyor, yaklaştır."

## Neden böyle yapıldı
- "Uzak" balonlar arası mesafe olarak yorumlandı: cümlenin kelimeleri bölgedeki bütün balonlara rastgele dağılıyordu
  (ölçüm: kelimeler arası en büyük uzaklık ortalama ~70 sütun; ekran ~27 sütun).
- 1. adım: art arda en yakın balonları seçmek (`nearWindow`) ortalamayı ~40'a indirdi.
- Haritaya (stages.js) ek balon yeri denendi, geri alındı: bölgede zaten 8-12 balon yeri var; arazinin düz parçaları
  kısa olduğu için yeni yer çıkmıyordu.
- 2. adım: `compactSentence`, seçilen balonları uygun sütunlara kelime genişliğine göre yarım karo arayla dizer.
  Ölçülen ortalama 35-44 sütun (cümleye göre değişir). En kötü bölümlerde (uzun cümle, parçalı arazi) hâlâ 60-100.
- Mesafe ağırlığı küçük (0,05): girişe yakın ama geniş dizi yerine dar dizi seçilsin.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `nearWindow`, `fillBubbles(..., near)`, `sentenceSpots`, `compactSentence`, `setupSentence`, `_test.setupPhase` | Yakın seçim ve dizme |
| `tests/test.js`, `tests/degerlendir.pl` | `sentenceSpanTests` | `cumle yakinligi` satırları, `ort` en çok 55 |

## Davranış kuralları
- Yalnız aşama 3 balonları taşınır; harita (`W`) değişmez, aşama 1-2 etkilenmez.
- Balonlar arası en az yarım karo boşluk: jumpFromX tek balona düşer.

## Tuzaklar
- Ölçüm rastgeledir (cümle ve kelime sırası); eşik bu yüzden geniştir.

## Test sonucu
`bash tests/calistir.sh test` -> `SONUÇ: GEÇTİ`; iki sınıfın bütün bölümleri oynandı (cümle balonlarına altından vuruldu).
Görünüm ekran görüntüsüyle denetlenmedi (aşama 3 sahnesi yok).

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `tests/CLAUDE.md`.

## Açık kalanlar
- Daha yakın için Cümle Kurma bölgesinin arazisi düzleştirilebilir (harita değişikliği).
