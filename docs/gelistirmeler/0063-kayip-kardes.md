# 0063 - Kayıp Kardeş (4. sınıf yeni oyun)

- Tarih: 2026-12-15 / 2026-12-16
- Durum: Tamamlandı (bilinen eksikler aşağıda)
- Yedek: `ingilizce-platform-oyunu-yedek-20261215-224820`

## İstek
Öğretmen, bir videoda gösterdiği telefon oyununun mekaniklerini (çok katlı harita, merdiven, düşmanın arkasından sessiz vuruş, saklanma,
büyü halkaları, iksir, anahtarlı dükkân, patron) İngilizce öğreten özgün bir mod olarak istedi. O oyunun adı, karakterleri, çizimi ve müziği alınmadı.

## Neden böyle yapıldı
- Ayrı bir oyun (`Kardes`) olarak yazıldı; Kelime Canavarı ve Sokak Kahramanı'nın durumlarını (`fightSelect`, `fightIntro`, `fight`, `fightEnd`) ve
  ekranlarını (`screen-fightsel`, `screen-fightintro`) paylaşır (`arena` 'kardes'). Yeni ekran ve yeni ses dosyası gerekmedi.
- Her İngilizce etkileşim bir oyun nesnesine bağlandı: sandık (kelime: Türkçe, resim, dinle), göz mağarası (boşluk doldurma), çıkış kapısı (harf dizme),
  patron (boşluk doldurma kelime küresiyle), dükkân (ürün adı ve fiyat İngilizce), Işıl'ın kısa emir cümleleri, yenilen düşmanın kelime kartı.
- Kilitlenme olmasın: kapı anahtar istemez, yanlışta sandık içeriği kaybolmaz, hayalet yumrukla da yenilir, dalga halkası 2. bölümden baştan verilir,
  göz mağarası canı 1'in altına indirmez, ölünce ilerleme son fenerden korunur.
- Kahraman Sokak Kahramanı'nın iskeletiyle (`js/hareket.js`) ve Dolabım kıyafetiyle çizilir; `js/hareket.js` ve `js/sokak.js` değişmedi (2. sınıf oyunuyla ortak).
- Harita elle çizilir, yüklenirken `KardesHarita.dogrula` ile denetlenir (BFS ile ulaşılabilirlik, anahtar-dükkân sırası, sayaçlar).
- Bölüm ortası kayıt yapılmadı: yalnız bölüm içi fener (kontrol noktası) vardır; kayıtta yalnız bölüm yıldızı tutulur.
- Bölümler arası envanter taşınmaz: her bölüm aynı başlangıçla açılır, seçim ekranından istenen bölüm oynanabilir.

### Plandan sapmalar
- Harita üstü boşluğu `OY` 12 px oldu (planda 60); 0. ve 1. satır hep boştur, HUD (`HUD_H` 60) üstlerine biner. Dokunmatik düğme varken dikey kamera
  (`camY`) kahramanın ayağını düğmelerin üstünde tutar (en çok 110 px); bilgisayarda kaymaz.
- HUD şişe ve halka kutuları küçük ekranda 1-1.5 kat büyür (`hudOlcek`, `hudKutu`).
- Işıl'ın kutusu ve üst bant mesajı ekranın üstündedir (planda alt): altta dokunmatik düğmeler örtüyordu.
- Patron her yorgunlukta canının en çok 1/3'ünü kaybeder (`PATRON_PAY`): en az 3 soru. Patron hızı ve vuruş arası patrona göre; değdikten sonra geri çekilir.
- Ölünce ilerleme (altın, iksir, halka, anahtar, öğrenilenler, açılan sandık, yenilen düşman, alınan altın, okunan rehber) korunur; patron tam canla döner.
- Dolu iksir içilmez. Büyüde arkadan katı yoktur. Uyuyan düşmanlar başlangıçtan uzağa bakar.
- 1. bölümün zeminine fazladan altın kondu (zeminden giden de dükkânda iksir alabilsin).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/kardes-harita.js` | `KARDES_HARITA`, `dogrula` | yeni: 6 bölümün haritası ve denetimi |
| `js/kardes-soru.js` | `KardesSoru`, `Kart` | yeni: kelime, cümle, harf soruları; seçim, harf, dükkân, rehber kartları; Işıl ve Nane çizimi |
| `js/kardes.js` | `Kardes` | yeni: fizik, merdiven, gizlilik, dövüş, büyü, iksir, dükkân, fener, patron, kurtarma, HUD, çizim, test yardımcıları |
| `js/game.js` | `kardesVar`, `kardesAcik`, `openKardesSelect`, `startKardes`, `endKardes`, `kardesYildiz`, `kardesMuzik`, `kardesGirdi`, `tapKardes`, `KARDES_SOUNDS`, `arenaYeniden`, `updateFight`, `onFightStart`, `onNext`, `render`, `syncMusic` | üçüncü `arena`, seçim ekranı paylaşımı (`secimArena`), canvas dokunması |
| `js/ui.js` | `setFightMode(on, mod)`, `showFightSelect(levels, opts)`, `showFightIntro`, `showGameOver`, `showMap`, rapor ve CSV | ⬇ ve ✨ düğmeleri, başlık ve kart altı metni, `rules-kardes`, `reason: 'kardes'`, "Kayıp Kardeş" sütunu |
| `js/engine.js` | `Input`, `ACTIONS`, `actionForKey`, `bindTouchButton` | `down`, `hp`, `mp`, `ring` ve `...Pressed` |
| `js/storage.js` | `setKardes` | yeni |
| `js/birlestir.js` | `kardesMap`, `defaults`, `sanitize`, `merge` | `kardes` alanı, `MAX_KARDES` 6, birleştirmede `maxMap` |
| `index.html` | `#touch-controls`, `#map-fight-row`, `screen-fightsel`, `screen-fightintro`, betikler | `btn-down`, `map-kardes`, `fightsel-title` / `fightsel-howto` id'leri, `rules-kardes`, üç betik |
| `css/style.css` | dokunmatik düğmeler, dövüş satırı | `#btn-down` (+ `html.w-600`), `.map-fight-row.dort`, `#fightsel-grid.kardes` |
| `data/yenilikler.js` | başı | id 20 (4. sınıf) |

## Davranış kuralları
- Kayıp Kardeş'in üç dosyası `REQUIRED`'da değildir; yoksa düğme gizlenir ya da oyun yedek harita / sorusuz sürer, kilitlenmez.
- Her harita `KardesHarita.dogrula` ile geçmelidir; harita değiştiren kayıt `sandik` listesini K sırasıyla birlikte değiştirir.
- 5. sınıfta ve öbür dövüşlerde `btn-down` gizlidir, `btn-kick` 🦶 / "Tekme"dir.
- `api/kayit.js` değişmedi; `Birlestir` geriye uyumludur (alanı olmayan kayıt `{}` alır).

## Tuzaklar
- Kart açıldığı karede basılı ◀▶ kenar sayılmaz (`ilkKare`); test ◀▶'yi bir kare bırakıp yeniden basmalıdır.
- `#btn-down`'un konumu `.touch-btn` boyundan hesaplanır (`css/CLAUDE.md`).
- `Kardes.update` sonucu bitişten 1.8 sn sonra döner (Sokak ve Fight gibi).

## Test sonucu
`bash tests/calistir.sh test`: var olan test paketi GEÇTİ (bütünleştirmeden sonra). `kardesTests` satırları ve görüntüleri ayrı işte eklenir (`tests/CLAUDE.md`).
Sınanmayan: gerçek telefon, öğrenciyle zorluk ayarı.

## Güncellenen belgeler
Yeni `docs/KAYIP-KARDES.md`; `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/ORTAK-KAYIT.md`, `css/CLAUDE.md`,
kök `CLAUDE.md`, `README.txt`.

## Açık kalanlar
- 640x320 ve daha küçük ekranda kahraman zemindeyken en üst kat HUD'un altına girebilir; 568 genişlikte ⬇ oyun alanına taşar. (Düzeltildi: 0064)
- Patron soru kutusunda yanlış kürede Türkçe iki yerde görünür.
- `data/words4.js`'te "clean" 🧹 emojisiyle (içerik, dokunulmadı).
