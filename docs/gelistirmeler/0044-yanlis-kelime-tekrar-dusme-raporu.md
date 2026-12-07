# 0044 - Yanlış kelimeleri tekrar sorma, raporda düşme sayısı ve zorlanılan kelimeler

- Tarih: 2026-12-07
- Durum: Tamamlandı
- Yedek: alınmadı (aynı anda başka işlerle birlikte yürütüldü; değişiklikler git'te izlenir)

## İstek
1. Öğrencinin yanlış yaptığı kelimeler (iki sınıf) kayıtta tutulsun; sonraki bölümlerin Kelime Eşleştirme aşamasında hedef
   sayısı bozulmadan 1-2 tanesi yeniden sorulsun; doğru bilinince listeden düşsün.
2. Öğretmen raporunda bölüm başına çukura düşme sayısı ve öğrencinin en çok zorlandığı kelimeler görünsün.
   İkisi de ortak kayıtta doğru birleşsin.

## Neden böyle yapıldı
- Liste kayıtta (`yanlis`) tutulur; kayıt zaten sınıfa göre ayrı anahtarda olduğundan ayrı bir sınıf alanı gerekmedi.
- Kelime anahtarı `en`; kelimenin bölümü (`lv`) saklanır, tema `LEVELS` üzerinden bulunur. Böylece tekrar kelimesinin `tr` ve
  `emoji` değeri her zaman kendi temasındaki kelimeden gelir. Tema id'si saklanmadı: bölüm -> tema eşlemesi tek yerde kalsın.
- Silme yerine `k` (tekrar bekliyor) bayrağı: doğru bilinen kelime raporda "en çok yanlış" olarak kalır, ortak kayıtta
  başka cihazın eski kaydı onu geri getirmez (durum sonraki tarihli kayıttan gelir).
- Aynı denemede yanlış yapılıp ardından doğru bilinen kelime düşmez: aynı soru doğru cevaba kadar tekrarlandığı için
  aksi halde her yanlış hemen silinirdi.
- Hedefin yerine geçer, eklenmez: bölgedeki balon sayısı ve `wordCount` eğrisi değişmesin.
- Düşme, deneme sayaçları gibi cihaz başına (`dev[cihaz].falls`): mevcut birleştirme kuralı (cihaz başına büyük, cihazlar toplanır)
  aynen uygulanır; ayrı sunucu değişikliği gerekmedi (`api/kayit.js` aynı `Birlestir`'i kullanır).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/birlestir.js` | `words`, `mergeWords`, `counters`, `total`, `defaults`, `sanitize`, `merge` | `yanlis` alanı (en çok 30), `dev[].falls` ve toplam `falls` |
| `js/storage.js` | `recordAttempt`, `wrongWord`, `rightWord`, `reviewWords` | düşme sayısı; yanlış kelime kaydı ve tekrar listesi |
| `js/game.js` | `reviewTargets`, `noteWord`, `setupPhase(0)`, `handleBubble`, `gameOver`, `winLevel`, `updatePlaying` (fellOut), `pushHUD`, `_test.handleBubble` | tekrar kelimesi, yanlış/doğru kaydı, `run.falls`, HUD "🔁 Tekrar" |
| `js/ui.js` | `hardWords`, `summarize`, `renderReport`, `downloadCSV` | "Düşme", "Zorlandığı kelimeler" sütunları, bölüm hücresinde `↓n`, CSV sütunları |
| `css/style.css` | öğretmen raporu | `.lv-fall`, `.r-words` |
| `tests/test.js`, `tests/degerlendir.pl` | `reviewTests` | `yanlis kelime`, `yanlis birlestir` satırları |

## Davranış kuralları
- Tekrar kelimesi yalnız aşama 1'de; 3'ten az hedefte yok, 6 ve üstünde en çok 2, aksi halde 1.
- Kaydedildiği bölümde ve o bölümün temasıyla `en`/`tr` çakışan kelime sorulmaz.
- Yanlış kaydı aşama 1 (sorulan hedef) ve aşama 2 (boşluğun cevabı) içindir; cümle kurma, bonus, sarmaşık yazmaz.
- Eski kayıt (alan yok) boş liste ve boş düşme tablosu alır.

## Tuzaklar
- Misafir kaydı (giriş yok) iki sınıfta aynı anahtardadır; başka sınıfın kelimesi temada bulunamayınca sessizce atlanır.
- Düşme yalnız deneme bitince (kazanma ya da kaybetme) yazılır; haritaya çıkılan denemenin düşmeleri sayılmaz (deneme sayısı gibi).
- Kelime metni değişirse (`data/words*.js`) eski kayıttaki kelime bulunamaz ve sorulmaz; raporda eski yazımıyla kalır.

## Test sonucu
`bash tests/calistir.sh test`: SONUÇ: GEÇTİ; `yanlis kelime` ve `yanlis birlestir` satırları beklenene uyar. `shot-1-report` ile yeni sütunlara bakıldı.
Sınanmayan: gerçek sunucuda iki cihazdan eşitleme (birleştirme `Birlestir.merge` ile sınandı), rapor görünümünün telefonda yerleşimi.

## Güncellenen belgeler
`CONTRACT.md` (SaveData), `docs/OYUN-AKISI.md` (üç aşama, `run` alanları), `docs/ICERIK-VE-KAYIT.md` (kayıt, rapor),
`docs/ORTAK-KAYIT.md` (birleştirme kuralları), `README.txt` (öğretmen raporu), `tests/CLAUDE.md`.

## Açık kalanlar
- Öğrenciye bilgi kutusunda gösterilip gösterilmeyeceği kullanıcıya sorulacak.
