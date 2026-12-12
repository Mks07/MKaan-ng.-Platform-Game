# 0051 - 4. sınıfta kıyafet ve evcil hayvan (Aşama 1)

- Tarih: 2026-12-12
- Durum: Tamamlandı (Aşama 2: 0052)
- Yedek: ingilizce-platform-oyunu-yedek-20261212-084619

## İstek
4. sınıf karakterine kıyafet ve evcil hayvan. Kullanıcının kararları: eşyalar toplam yıldızla açılsın; önce yalnız 4. sınıf;
hayvanın küçük bir yardımı olsun; iş 2 aşamada, arada onay alınarak yapılsın.

Aşama 1 = çizim, takip, yardım ve test. Öğrenciye görünmez: varsayılan seçim boştur.

## Neden böyle yapıldı
- Yardım ilk yanlıştan sonra gelir: 3 yıldız yalnız 0 yanlışta verilir, böylece yardım 3 yıldızı kolaylaştırmaz. Bölümde bir kezdir.
- Kıyafet, karakter çizim fonksiyonlarının içindeki kancalardan (`giy`) çizilir: ezilme, yön, dans ve büyüme kendiliğinden gelir,
  saç, kol ve gövdenin arası doğru katmanlanır. 0050'de hazırlanan `player._capa` (dünya noktaları) bunları veremediği için kullanılmadı.
- Hayvan fizik nesnesi değildir, oyuncunun ayak izinden yürür: oyuncunun geçtiği yerden geçer, ayrı çarpışma ve yol bulma gerekmez.
- Yardımda balonun üstüne oturur, yanına değil: Cümle Kurma'da balonlar bitişiktir.
- Modüller `World` işlevlerini sarmalar ve `REQUIRED`'a girmez: yoksalar oyun sürer.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/kiyafet.js` | yeni modül | katalog, bellekte seçim, kıyafet çizimi, etiket payı |
| `js/hayvan.js` | yeni modül | dört hayvan, takip, tepki, yardım yeri ve oku |
| `js/entities.js` | `giy`, `Player.prototype.draw` (kuş), `drawAvatar`, `drawTag` | kıyafet kancaları, etiketin yukarı kayması |
| `js/game.js` | `startLevel` | `giydir` ve `Hayvan.kur` (yalnız `level.bg`) |
| `js/game.js` | `markRight`, `markWrong`, `handleBonus`, `handleVine`, `updatePlaying` | hayvanın tepkisi, yardımın başlaması ve güncellenmesi |
| `js/game.js` | `hayvan`, `soruKey`, `dogruBalon`, `updateYardim` | yeni; `soruKey` ve `dogruBalon` `_test` içinde |
| `index.html` | betik sırası | `js/efekt.js`'ten sonra iki yeni betik |
| `tests/test.js`, `tests/degerlendir.pl` | `kiyafetTests`, `hayvanTests`, yeni sahneler | iki yeni sonuç satırı |

## Davranış kuralları
- 5. sınıfta ve eşya takılı değilken çizim ve davranış eskisiyle aynı kalır.
- Kıyafet ve hayvan fiziği, kamerayı, canı, puanı, süreyi ve yıldız hesabını değiştirmez.
- Yardım bölümde en çok bir kez ve ancak bir yanlıştan sonra gelir.

## Tuzaklar
`docs/KIYAFET-VE-HAYVAN.md`, "Tuzaklar".

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (2026-12-12), konsol hatası 0; yeni satırlar `kiyafet` ve `hayvan`. Beş bilinçli bozmanın beşini de yeni testler yakaladı.
Görüntüler incelendi: `kiyafet`, `kiyafetkus`, `kiyafetbuyuk`, `kiyafettirman`, `kiyafetdans`, `hayvanlar`, `hayvan`, `yardim`, `yardimuzak`,
`yardimcumle`; `WS=740,360` ile `kiyafettirman`, `yardimcumle`. Sınanmayan: gerçek telefonda akıcılık, 1. bölüm dışındaki bölümlerin hayvanla
baştan sona oynanışı, hayvanın çöken blok ve dikey platformda görünüşü.

## Güncellenen belgeler
`docs/KIYAFET-VE-HAYVAN.md` (yeni), `CLAUDE.md`, `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/SARMASIK.md`,
`docs/EFEKTLER.md`, `js/CLAUDE.md`, `tests/CLAUDE.md`.

## Açık kalanlar
- **Aşama 2: yapıldı, `0052-dolabim.md`.** Aşağıdaki not o günkü hâliyle duruyor.
- **Aşama 2 (onay bekliyor):** Dolap ekranı, yıldızla açılma, seçimin kaydı ve sunucuda birleştirilmesi (son seçim geçerli), bölüm sonu
  bildirimi, `README.txt`, yenilikler kutusu sorusu. Girişte `Kiyafet.sec(kayıt)`, çıkışta `Kiyafet.sec({})` şart; yoksa eşya sonraki
  öğrenciye geçer. Bağlanacak yerler: `docs/KIYAFET-VE-HAYVAN.md`.
- Kuşta arkadan görünüş yok.
- Ekran dışı rozeti kısa süre Müzeyyen Hoca'nın üstüne gelebilir.
- Dikey hareketli platform ve çöken blok denenmedi.
- Gerçek telefonda sınanmadı.
