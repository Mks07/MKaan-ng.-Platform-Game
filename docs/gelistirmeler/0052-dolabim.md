# 0052 - 4. sınıfta Dolabım (kıyafet ve hayvan, Aşama 2)

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261212-092447

## İstek
0051'de çizimi yapılan kıyafet ve evcil hayvanları öğrencinin açıp takabilmesi: dolap ekranı, yıldızla açılma, seçimin kaydı, yeni eşya
bildirimi. Kullanıcının kararları: eşyalar toplam yıldızla açılsın, yıldız harcanmasın; altın pelerin 75 yıldızda kalsın (bütün bölümlerde
3 yıldız); yalnız 4. sınıf.

## Neden böyle yapıldı
- **Harcama yok:** kayıtta yıldızın büyüğü kalır. Harcama olsaydı iki cihaz birleşirken harcanan yıldız geri gelir ya da eşya kaybolurdu.
- **Kayda yalnız seçim yazılır:** açık eşyalar yıldızdan hesaplanır. Ayrı bir liste yıldızla çelişebilirdi; eski öğrenciler de
  kazandıkları eşyaları aktarma yapılmadan açık bulur.
- **Son seçim bütün alınır:** yuva yuva birleştirme öğrencinin hiç seçmediği bir karışım çıkarır, çıkarılan eşyayı geri getirirdi.
- **Seçim tarihi öncekinden hep büyüktür** (`nextDolapT`): saati geri kalan cihazda yapılan seçim kaybolmaz.
- **Kilitli eşya yüklemede elenir ama kayıttan silinmez:** yıldızları henüz gelmemiş cihaz dolaba yalnız bakınca seçim bozulmaz.
- `startLevel` kayda bakmaz: seçim tek yerde (harita açılırken) yüklenir.
- Kilitli kart `disabled` yapılmadı: dokununca İngilizcesi okunur, kelime öğretir.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/birlestir.js` | `dolap`, `mergeDolap`, `nextDolapT`, `ESYA`; `defaults`, `sanitize`, `merge` | kayda `dolap` alanı |
| `js/storage.js` | `setDolap` | seçimi yazar |
| `js/kiyafet.js` | `acik`, `suz`, `yeniler`, `YUVALAR` | kilit hesabı |
| `js/game.js` | `dolapVar`, `dolapYildiz`, `dolapYukle`, `dolapSayac`, `dolapGoster`, `openDolap`, `closeDolap`, `dolapSec` | yeni; durum `dolap` |
| `js/game.js` | `showMap`, `logout`, `enterStudent`, `enterHoca` | seçimi yükleme ve silme |
| `js/game.js` | `syncNow`, `kayitImza` | eşitlemeden gelen seçim haritada ve dolapta görünür; karşılaştırma ekranda gösterilen kayıtla |
| `js/game.js` | `winLevel` | yeni açılan eşyalar |
| `js/ui.js` | `showDolap`, `updateDolap`, `drawDolap`, `dolapDevam`; `showMap`, `showLevelEnd` | dolap ekranı, harita düğmesi, "🎁 Yeni" satırı |
| `index.html`, `css/style.css` | `#screen-dolap`, `#map-dolap`, `#end-yeni`; "Dolabım" bölümü, `.panel-end.yeni` | ekran ve stiller |

`api/kayit.js` değişmedi: kayıt biçimini `js/birlestir.js`'ten alır.

## Davranış kuralları
- Dolap yıldızı, puanı, açılan bölümü ve günlük süreyi değiştirmez; 5. sınıfta hiç görünmez.
- Öğrenci değişen her yolda bellek seçimi boşaltılır.
- `KATALOG` ile `ESYA` aynı eşyaları taşır.
- Site ve sunucu aynı push ile yayımlanır.

## Tuzaklar
`docs/KIYAFET-VE-HAYVAN.md`, "Tuzaklar" ve "Yeni eşya ekleme".

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (2026-12-12), konsol hatası 0, yaklaşık 100 sn. Yeni satırlar: `dolap birlestir`, `dolap ekran`, `dolap giris`,
`dolap sonu`, `dolap sunucu`, `dovuste hayvan` ve 25 bölümün kıyafet ve hayvanla oynandığı `oyna4 hayvan`. Sekiz bilinçli bozmanın hepsi yakalandı.
Görüntüler: `dolap`, `dolapson`, `levelendyeni` (960x540, 740x360, 640x320, dik). Sınanmayan: gerçek telefonda dokunma, kaydırma ve akıcılık.

Birleştirme ayrıca sınandı: 5000 rastgele kayıt çiftinde eski alanlar önceki sürümle birebir aynı; 20000 rastgele üçlüde dolap birleştirme
özellikleri (sıradan bağımsızlık vb.) sağlandı.
Sınanmayan: gerçek telefon, gerçek Vercel ve Upstash.

## Güncellenen belgeler
`docs/KIYAFET-VE-HAYVAN.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/ORTAK-KAYIT.md`, `docs/OYUN-AKISI.md`, `CONTRACT.md`, `README.txt`, `CLAUDE.md`,
`js/CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, 0051.

## Açık kalanlar
- Gerçek telefonda deneme (dokunma, kaydırma, akıcılık). Yenilikler satırı (id 14) ve yayın 2026-12-12'de onaylandı.
- Bilinen kusurlar:
  - Saati ileri olan cihazın seçimi, yeniden seçim yapılana kadar üstün kalır.
  - Yıldızları eksik eşitlenmiş cihazda seçim yapılırsa o an kilitli görünen eşya kayıttaki seçimden çıkabilir.
  - Dolap açıkken sekme kapanırsa seçim internetteki kayda sonraki eşitlemede gider.
  - 640x320'de haritadaki ad ve kalan süre yazısı kesik (bu işten önce de vardı).
