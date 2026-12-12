# 0057 - Yeni soru türleri (4. sınıf)

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261212-170719`

## İstek
Öğrenciler çabuk sıkılıyor; bölümler aynı kalıpta soru soruyor. 4. sınıfta sorular çeşitlensin.

## Neden böyle yapıldı
- Yeni aşama eklenmedi (bölümler zaten uzun): Kelime Eşleştirme'nin sorusu tür değiştirir, harf toplama Cümle Kurma'nın başına girer.
- Harf toplama cümle düzenini kullanır (`run.sentences` içinde harfli kayıt); balon yerleşimi, hayvan yardımı ve devam eden kurallar yeniden yazılmadı.
- Puan ve can serisi harf başına sayılmaz: 5 harfli her kelime +1 can verirdi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `turSec`, `turUygun`, `resimOne`, `updateDinle` | `resim` ve `dinle` türleri |
| `js/game.js` | `harfSorulari`, `harfCeldirici`, `setupPhase`, `setupSentence`, `markRight`, `handleBubble` | Harfleri topla |
| `js/game.js` | `pushHUD`, `teacherCard` | yeni türlerin kutusu ve ipucu |
| `js/grades.js` | `buildLevels4` | `turler`, `harfCount` |
| `js/ui.js`, `css/style.css` | `renderTarget`, `.hud-target.resim` | büyük emoji, boş kelime yazılmaz |
| `data/words4.js` | `resimYok` | 13 kelime resim sorusunda sorulmaz |
| `tests/` | `soruTurleriTests`, `playLevel` | yeni testler; oynanan süre geri alınır |

## Davranış kuralları
- Hedef kutusu `resim` ve `dinle` sorusunda cevabı ya da Türkçesini yazmaz.
- Ses yoksa `dinle` sorulmaz; soru sırasında kapanırsa yazılıya döner.
- 5. sınıfta `turler` ve `harfCount` yoktur; eski davranış sürer.

## Tuzaklar
- Kutudaki sabit yazı da cevabı ele verebilir: "Dokun, tekrar dinle" yazısı "again = tekrar" sorusunu söylüyordu ("yine" oldu).
- Yinelenen harfte doğru balonu ararken çözülmüş balonlar atlanmalı (`run.resolved`).

## Test sonucu
`bash tests/calistir.sh test`: SONUÇ: GEÇTİ. Görüntüler 960x540, 640x320 ve dik telefonda bakıldı.
Sınanmadı: gerçek telefonda sesin duyulması, harf adlarının her cihazdaki okunuşu.

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/HARITA-VE-FIZIK.md`, `CONTRACT.md`, `data/CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Nationality ve My Friends ünitelerinde emojili kelime az olduğu için resim sorusu nadirdir.
