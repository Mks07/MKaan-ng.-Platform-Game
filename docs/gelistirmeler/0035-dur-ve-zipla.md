# 0035 - Dur ve zıpla: koşarak zıplayan balona vurmaz

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: git commit 8445644

## İstek
Öğrenciler canavardan kaçarken ve engellerden atlarken yanlışlıkla kelime balonlarına vuruyor.
(Önce balonları 1 kare yükseltmek soruldu; 5. satır zıplama sınırında olduğu için önerilmedi, bkz. 0004.)

## Neden böyle yapıldı
- Kullanıcıya üç yol sunuldu: "dur ve zıpla", engelleri balonlardan uzaklaştırma, ikisi birden. "Dur ve zıpla" seçildi.
- Kaçan ve engel atlayan öğrenci hep koşar; kasıtlı seçimde balonun altında durur. Ayrım zıplamadaki yatay hızla yapılır.
- Sınır `RUN_SPEED`'in yarısı (110 px/s): duran oyuncu ok tuşuyla birlikte zıplasa da (ilk karede ~27 px/s) seçer;
  ok bırakılınca hız ~0,07 sn'de sınırın altına iner.
- Koşarak zıplayan oyuncu balonun içinden geçer (balon katı değildir); öğrenci kuralı öğrensin diye bölümde 2 kez ipucu.
- Engelleri uzaklaştırma seçilmedi: canavarlar hareket ettiği için kazayı yalnız azaltır, haritaları değiştirir.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `BUBBLE_MAX_VX` | Yeni sabit |
| `js/entities.js` | `Player.update`, `World.touchingBubble` | `jumpFromVx`; hızlı zıplama seçmez, `fastBubble` |
| `js/game.js` | balon seçimi | İpucu (`run.fastHints`, en çok 2) |
| `tests/test.js`, `tests/degerlendir.pl` | `bubbleSpeedTests` | `dur ve zipla` satırı |

## Davranış kuralları
- Seçim için üç koşul sürer (altından, yükselirken, gövde ortası altta); dördüncüsü yatay hız.
- Bonus ve sarmaşık balonları da aynı kurala uyar.

## Tuzaklar
- `explore` (erişim testi) koşarak zıplamalarla balona "vurulabilir" sayabilir; erişim yine sağlanır çünkü aynı yerden
  duran zıplama da dener. Balonun altı dar bir çıkıntıysa (durulamayan yer) erişim elle denetlenmeli.

## Test sonucu
`bash tests/calistir.sh test` -> `SONUÇ: GEÇTİ`; `dur ve zipla: duran=true/false yavas=true/false kosan=false/true`.
İki sınıfın bütün bölümleri uçtan uca oynandı (`oyna`, `oyna4`). Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md` (sabit tablosu), `README.txt`, `tests/CLAUDE.md`.

## Açık kalanlar
- Sınıfta öğrencilerin kurala alışması gözlenmeli; gerekirse `BUBBLE_MAX_VX` artırılır.
