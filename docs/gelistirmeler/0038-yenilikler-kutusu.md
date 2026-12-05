# 0038 - Girişte yenilikler kutusu

- Tarih: 2026-12-05
- Durum: Yerine geçen: 0040 (kutu haritadan oyun içine taşındı)
- Yedek: ingilizce-platform-oyunu-yedek-20261205-130738

## İstek
Öğrencileri ilgilendiren her güncellemeden sonra oyun girişinde kısa bir bilgi kutusu çıksın; öğrenci adını
yazıp girdiği anda görsün. Bugünkü güncellemelerden öğrencileri ilgilendirenler de yer alsın. Her güncellemeden
sonra kullanıcıya "öğrenciler bilgi kutusunda görsün mü?" diye sorulsun.

## Neden böyle yapıldı
- Kutu önce ana menüye kondu; istek netleşince bölüm haritasına (girişten hemen sonraki ekran) taşındı.
- Görüldü bilgisi öğrenci başına localStorage'da (`kelimeKosusu.yenilik.` + sınıf + `.` + ad). Kayda (`Birlestir`)
  eklenmedi: sunucu ve birleştirme değişmesin diye. Sonuç: başka cihazda aynı yenilikler bir kez daha çıkabilir.
- İçerik ayrı veri dosyasında (`data/yenilikler.js`); kod değişmeden satır eklenir. `sinif` alanı tek sınıfa özel yenilik için.
- Müzeyyen Hoca'ya gösterilmez.
- İlk içerik: 0032-0036 (cihaz sınırı, iPhone zıplama, dur ve zıpla, Cümle Kurma'da yakın kelimeler).
  0037 (Hoca'ya bütün bölümler) öğrenciyi ilgilendirmediği için konmadı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/yenilikler.js` | yeni | `YENILIKLER` listesi |
| `index.html` | `screen-map`, betik sırası | `#map-news` kutusu; `data/yenilikler.js` betiği |
| `js/ui.js` | `newsItems`, `renderNews`, `showMap`, `init` | kutuyu doldurur; Tamam id'yi saklar |
| `js/game.js` | `showMap` | `grade`, `newsKey` verir (Hoca'da yok) |
| `css/style.css` | `.news-box`, `.news-head`, `h-520` | kutu stili |
| `tests/test.js`, `tests/degerlendir.pl` | `newsTests`, `shot-1-map` | `yenilikler` satırı; görüntüde kutu |
| `CLAUDE.md` | Zorunlu süreç 7 | her öğrenciye görünen değişiklikten sonra kullanıcıya sor |

## Davranış kuralları
- Yeni yenilik listenin başına, bir öncekinden büyük id ile eklenir; id'ler değiştirilmez (yoksa görülenler yeniden çıkar ya da hiç çıkmaz).
- Metin kısa, öğrenci diliyle; ad ve şifre yok.

## Tuzaklar
- Aynı anda en çok 3 yenilik görünür; daha eskiler Tamam ile birlikte görülmüş sayılır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ; `yenilikler: veri=4/true/true menude=false giris=map/true/3 tamam=false/true tekrar=false baska=map/true yeni=true/1/true`.
`shot-1-map` geniş, `WS=740,360` ve `WS=500,900 ... -dik` görüntülerine bakıldı. Hoca'da kutunun çıkmaması testte sınanmadı (sunucu girişi gerekir).

## Güncellenen belgeler
`docs/OYUN-AKISI.md` (Yenilikler kutusu), `docs/ICERIK-VE-KAYIT.md` (localStorage), `CONTRACT.md`, `CLAUDE.md`,
`css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
-
