# 0003 - Resmî TYMM 5. sınıf temalarına geçiş

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261129-110726 (eski kelime ve cümleler burada)

## İstek
Kelime ve cümlelerin MEB TYMM 5. sınıf İngilizce kitabına uyumunu kontrol et. Denetim sonrası kullanıcı
iki kararı seçti: resmî 8 temaya geç; birden çok doğru cevabı olan boşlukların hepsini düzelt.

## Neden böyle yapıldı
- Denetimde eski 160 kelimenin 21'i 5. sınıf programında ve aynı temadaydı; 31'i başka temada, 63'ü 2-4. sınıftaydı.
- Eski "Evdeki Hayat" teması 5. sınıf programında yok; "Life in the Universe & Future" oyunda yoktu.
- 48 boşluğun 26'sında birden çok kelime doğru sayılabiliyordu; yanlış seçim can götürdüğü için haksızdı.
- Türkiye eşleştirme kelimesi yapılmadı: iki dilde aynı yazılır. Cümlelerde "Türkiye" yazılır.

## Kaynaklar
- MEB, The English Language Curriculum (Years 2-8), 2025; 5. sınıf (A2.1) s.409-560:
  https://tymm.meb.gov.tr/assets/pdf/ingilizce-dersi-2-8.pdf
- MEB Student's Book Year 5 (EBA 2026-2027 klasörü, `ingilizce5dk.pdf`).
- Kelime sayfaları (program): school 417, classroom 436, personal 455, family 474, neighbourhood 493,
  world 512, nature 531, universe 550. "tidy up" ders kitabı sözlüğü s.168.

## Ne değişti
| Dosya | Bölüm | Değişiklik |
|---|---|---|
| `data/words.js` | `THEMES` | 8 resmî tema, temada 20 kelime; `house` kalktı, `universe` eklendi; kaynak notu yenilendi |
| `data/sentences.js` | `SENTENCES` | Temada 6 boşluk + 6 cümle, tek doğru cevap / tek doğru sıra kuralı |
| `js/levels.js` | `themeId`, `name` | 9-10 neighbourhood, 11-12 world, 13-14 nature, 15-16 universe; haritalar aynı |

## Davranış kuralları
- Tema değişirse `words.js`, `sentences.js` ve `levels.js` birlikte değişir.
- Yeni boşlukta temanın öbür 19 kelimesi tek tek denenir; hiçbiri uymamalıdır.
- Yıldızlar bölüm numarasına bağlıdır: eski yıldızlar durur ama 9-16. bölümlerin konusu değişti.

## Tuzaklar
- `sentences.js` ile `words.js` uyuşmazsa oyun hata vermez, boşluk ve cümle aşamaları sessizce eksilir.
  `tests/calistir.sh test` bunu yakalamaz.

## Test sonucu
`bash tests/calistir.sh test`: 16 bölüm ok, 16 oynanış `levelEnd`, konsol hatası 0.
Ayrıca tek seferlik içerik denetimi: 8 tema 20/6/6, uzunluk, tekrar, cevap eşleşmesi; hata 0.
Boşlukların tek cevaplılığı elle denetlendi. Sınıfta çocuklarla denenmedi.

## Güncellenen belgeler
`docs/ICERIK-VE-KAYIT.md`, `data/CLAUDE.md`, `README.txt`, `CONTRACT.md`.

## Açık kalanlar
- World temasında "food events" alt teması için programda ayrı kelime listesi yok; temsil edilmiyor.
- Cümlelerdeki yardımcı kelimeler (Sahara, Eiffel, wheels, pool vb.) programla tek tek karşılaştırılmadı.
- Question tags yapısı cümle kurma aşamasına uymadığı için yok.
- İçerik denetimi henüz test düzeneğinin parçası değil.
