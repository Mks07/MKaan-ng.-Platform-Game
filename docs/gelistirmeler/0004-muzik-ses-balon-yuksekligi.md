# 0004 - Müzik, ses efektleri ve yükseltilen balonlar

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261129-120506 (bu iş öncesi)

## İstek
"kelimeleri oyunda biraz daha yukarıya alsana. Bir de oyuna müzik ve ses efektleri ekle."

## Neden böyle yapıldı
- "Kelimeler" oyundaki kelime balonları olarak yorumlandı. Zeminin 4 satır üstü, kafayla yetişilen en yüksek güvenli satırdır;
  bir satır daha yukarısı (kafa 3,2 karo gerekir) zıplama sınırına denk geldiği için seçilmedi.
- Müzik koddan üretilir: dosya yok, `file://` ve çevrimdışı kural korunur, ezgiler özgündür.
- Sınıfta müziği ayrı kapatabilmek için ayrı ayar eklendi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/music.js` | tümü (yeni) | parçalar, planlayıcı, kısma, ayar |
| `js/audio.js` | `noise`, `output`, yeni efektler, `speak` | efektler; konuşurken müziği kısma |
| `js/game.js` | `syncMusic`, `updatePlaying`, `phaseDone`, `winLevel`, `onMusicToggle` | müzik ve efekt bağlantıları |
| `js/entities.js` | `Player.update` | `landed`, `crumbled` olayları |
| `js/stages.js` | `fixBubbles` | balonları zeminin 4 satır üstüne alma |
| `js/ui.js`, `index.html` | ayarlar | Müzik düğmesi, yeni betik |
| `tests/ses.js`, `tests/calistir.sh`, `tests/test.js` | `ses` komutu, yükseklik sayımı | yeni test |

## Davranış kuralları
- Balon en çok zeminin 4 satır üstünde olur. Taşıma, düz zemin ve tuğla/balon uzaklığı kuralını bozmaz.
- "Ses" kapalıysa müzik de çalmaz.

## Tuzaklar
- Yükseltme denenirken balonun kendi karesi boşaltılmalıdır; yoksa hiçbir balon taşınmaz ve eski testler bunu fark etmez
  (bu işte yaşandı; `test.js` artık `yukseklik[...]` yazar).

## Test sonucu
- `test`: 16 bölüm ok, 16 oynanış `levelEnd`, konsol hatası 0. 390 balonun 376'sı 4 satır yukarıda, 14'ü 2 satırda kaldı.
- `ses`: 9 parça ok ve birbirinden farklı, kırpılma yok; aç/kapat, durum ve geri sayım denetimleri beklendiği gibi.
- Sınanmadı: kulakla dinleme, gerçek hoparlör/telefon, konuşma sırasında kısma.

## Güncellenen belgeler
`docs/SES-VE-MUZIK.md` (yeni), `CLAUDE.md`, `CONTRACT.md`, `README.txt`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`,
`docs/HARITA-VE-FIZIK.md`, `docs/ICERIK-VE-KAYIT.md`, `tests/CLAUDE.md`.

## Açık kalanlar
- Müzik düzeyi (`VOLUME`) sınıf hoparlöründe dinlenip ayarlanabilir.
- 14 balon yer olmadığı için alçakta.
