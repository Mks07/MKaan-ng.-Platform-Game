# 0058 - Kaldığı yerden devam (4. sınıf)

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261212-170719`

## İstek
Bölümler 24 dakikaya kadar çıkıyor; yarıda çıkan ya da canı biten öğrenci bölümün başına dönmesin.

## Neden böyle yapıldı
- Yalnız biten aşama saklanır; sorular, balonlar ve konum saklanmaz. Kayıt küçük kalır, aşama soruları yeniden kurulur.
- Bölüm başına ayrı kayıt: öğrenci arada başka bölüm oynasa da yarım kalan durur.
- Yanlış sayısı taşınır; yoksa yarıda bırakıp devam etmek 3 yıldız kazandırırdı.
- Silme `p: 0` olarak yazılır; alanı kaldırmak öteki cihazdaki eski kaydın geri gelmesine yol açardı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/birlestir.js` | `devam`, `mergeDevam`, `defaults`, `sanitize`, `merge` | yeni alan |
| `js/storage.js` | `setDevam`, `getDevam` | yazma, okuma, silme |
| `js/game.js` | `devamYaz`, `devamKur`, `openDevam`, `kapiYeri`, `startLevel`, `setupPhase`, `gameOver`, `winLevel` | kayıt ve devam |
| `js/ui.js`, `index.html`, `css/style.css` | `showDevam`, `showGameOver`, `showMap`, `.lc-devam` | soru kartı, düğmeler, rozet |
| `tests/` | `devamTests`, `degerlendir.pl` | yeni testler |

## Davranış kuralları
- `startLevel(i)` hep baştan başlatır ve yarım kaydı siler; devam için kayıt ikinci değişken olarak verilir.
- `recordAttempt`'e `errors - raporlu` gider.
- 5. sınıfta yarım kayıt yazılmaz.

## Tuzaklar
- `populateMonsters` canavarları `world.spawn`'ın sağına dağıtır: devam noktası ondan **sonra** kurulur (`devamKur`), yoksa bütün canavarlar kalan aşamalara yığılır.
- Geride kalan kontrol noktaları açık işaretlenir, yoksa ilk karede hepsi birden açılır.

## Test sonucu
`bash tests/calistir.sh test`: SONUÇ: GEÇTİ. Soru kartı, oyun bitti ve harita 960x540 ile 640x320'de görüntüyle bakıldı.
Sınanmadı: gerçek telefon, gerçek sitede iki cihaz arası devam (sunucu kodu testte bellekteki veritabanıyla çalıştırıldı).

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/ORTAK-KAYIT.md`, `CONTRACT.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Devam edilen bölümün sonundaki kelime listesi yalnız bu oturumda sorulanları gösterir.
