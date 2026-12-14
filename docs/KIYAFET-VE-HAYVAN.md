# Kıyafet ve evcil hayvan (4. sınıf)

Kod: `js/kiyafet.js` (`Kiyafet`), `js/hayvan.js` (`Hayvan`), `js/entities.js` (`giy`, `drawTag`), `js/game.js` (`startLevel`, `hayvan`,
`soruKey`, `dogruBalon`, `updateYardim`, `dolap...`), `js/ui.js` (`showDolap`, `updateDolap`, `drawDolap`). İmzalar: `CONTRACT.md`.
Gerekçe: `docs/gelistirmeler/0051-kiyafet-ve-hayvan.md` (çizim, yardım), `0052-dolabim.md` (dolap, kayıt).

Öğrenci yıldız topladıkça eşya açılır; haritadaki "🎒 Dolabım" ekranında takar, bölümde onunla oynar.
Çizim ve takip yalnız `level.bg` olan bölümde (4. sınıf) çalışır. Fizik, oyuncu kutusu, kamera, can, puan, süre ve yıldız hesabı değişmez.
İki modül `REQUIRED` içinde değildir: yoksa ya da hata verirse oyun onlarsız sürer.

## Katalog (`Kiyafet.KATALOG`)

Her yuvaya bir eşya takılır; aynı yuvaya yenisi takılınca eskisi çıkar. Sıra ve toplam yıldız değeri:

| Yıldız | id | Türkçe | Yuva |
|---|---|---|---|
| 3 | `cap` | kasket | `bas` |
| 6 | `scarf` | atkı | `boyun` |
| 10 | `cat` | kedi | `hayvan` |
| 14 | `glasses` | gözlük | `yuz` |
| 18 | `backpack` | sırt çantası | `sirt` |
| 23 | `dog` | köpek | `hayvan` |
| 28 | `hat` | şapka | `bas` |
| 34 | `crown` | taç | `bas` |
| 40 | `rabbit` | tavşan | `hayvan` |
| 46 | `boots` | bot | `ayak` |
| 52 | `cape` | pelerin | `sirt` |
| 60 | `parrot` | papağan | `hayvan` |
| 68 | `wizard-hat` | sihirbaz şapkası | `bas` |
| 75 | `golden-cape` | altın pelerin | `sirt` |

- `sec` ve `secili` tanınmayan id'yi ve yanlış yuvadaki eşyayı atar; `tak` ve `sec` yıldıza bakmaz. Kilidi `acik` ve `suz` denetler.

## Açılma

- Eşya, toplam yıldız `yildiz` değerine varınca açılır (`Kiyafet.acik`). Yıldız harcanmaz.
- Toplam yıldız (`dolapYildiz`): haritadaki bölümlerin kayıttaki en iyi yıldızlarının toplamı; bölüm başına 0-3. 25 bölümde en çok 75.
- Açık eşyalar kayda yazılmaz, her seferinde yıldızdan hesaplanır.
- Öğretmen girişinde 14 eşya da açıktır.
- Bölüm bitince yeni açılan eşyalar bölüm sonu ekranında yazar: "🎁 Yeni: scarf – atkı!" (`winLevel`, `Kiyafet.yeniler`). Kendiliğinden takılmaz.
  Bölüm yıldızı artırmadıysa, 5. sınıfta, Hoca'da ve Kelime Canavarı'nda satır çıkmaz. Önceden kazanılmış yıldızla açık olan eşya için bildirim
  yoktur; haritadaki sayaç gösterir.

## Dolap ekranı (durum `dolap`)

- Haritadaki "🎒 Dolabım 5/14" düğmesi açar (açık / bütün eşya). `dolapVar()` yanlışsa düğme yoktur: 5. sınıf, girişsiz oyun ya da eksik modül.
- Solda karakterin canlı önizlemesi (yeni takılan hayvan 1 sn sevinir), sağda yuva başlıkları altında eşya kartları, üstte toplam yıldız
  (Hoca'da "🔓 Hepsi açık"). Aşağıda görünmeyen eşya varken ▼ çıkar.
- Açık eşyaya dokununca takılır, takılıysa çıkar; İngilizcesi okunur. Kilitli kart "⭐ 28 yıldızda açılır" yazar, dokununca yalnız okunur.
- Her dokunuşta kayıt yeniden okunur, sonra seçim hemen cihaza yazılır. Dolap kapanınca dokunuş bir şeyi değiştirdiyse bir kez eşitlenir.
- "◀ Harita", P ya da Esc kapatır. Günlük süreden yemez.
- Piksel avatar (4. sınıfta yok) kıyafet göstermez; öyle bir avatar gelirse kart resimleri kuşla çizilir.

## Seçimin yolu

Kayıttaki alan (`dolap`): `docs/ICERIK-VE-KAYIT.md`; cihazlar arası birleştirme: `docs/ORTAK-KAYIT.md`.

```
kayıt.dolap.s -> dolapYukle (Kiyafet.suz ile kilitliler elenir) -> Kiyafet.sec -> startLevel: giydir, Hayvan.kur
dokunuş -> dolapSec -> Kiyafet.tak / cikar -> SaveData.setDolap -> kayıt
```

- `dolapYukle` harita her açıldığında, dolap açılınca ve her dokunuşta çalışır. Yüklemede elenen kilitli eşya kayıttan silinmez.
- `startLevel` kayda bakmaz, `Kiyafet.secili()` okur. Oyun sırasında başka cihazdan gelen seçim haritaya dönünce görünür.
- Harita ya da dolap açıkken eşitlemeden farklı yıldız veya seçim gelirse ekran yenilenir (`syncNow`, `kayitImza`); dolapta kaydırma yeri korunur.
- **Öğrenci geçişi:** seçim modülün belleğindedir. `logout`, `enterStudent` ve `enterOgretmen` `Kiyafet.sec({})` çağırır; yoksa eşya aynı cihazdaki
  sonraki öğrenciye geçerdi. Yeni bir giriş ya da çıkış yolu eklenirse orada da çağır.
- Konsolda denemek için `Kiyafet.tak("cat")`, sonra haritaya dönmeden bölümü yeniden başlat.

## Kıyafet çizimi

`startLevel`, seçimi `Kiyafet.giydir` ile `player.kiyafet`'e yazar (hayvan hariç; boşsa `null`). Karakter çizimi
`js/entities.js` içindeki `giy` kancasıyla parçaları sırası gelince çağırır; koordinatlar karakterin yerel koordinatıdır (ayak tabanı y = 0, yüz +x). Ezilme, yön, dans, salınma ve büyüme bu yüzden kendiliğinden gelir.

| Parça | Yuva | İnsan (`drawAvatar`) | Kuş (`Player.prototype.draw`) |
|---|---|---|---|
| `sirtArka` | `sirt` | arka saçtan önce | gövdeden önce |
| `ayak` | `ayak` | her ayakkabıdan sonra | karından sonra, iki kez |
| `sirtOn` (askı, yaka) | `sirt` | gövdeden sonra, ön koldan önce | ayaktan sonra, kanattan önce |
| `boyun` | `boyun` | boyundan sonra, kafadan önce | `sirtOn`'dan sonra |
| `yuz` | `yuz` | yüzden sonra | gözlerden sonra, gagadan önce |
| `bas` | `bas` | gözlükten sonra | en son |

- Tırmanırken (arkadan görünüş, `arka = true`) insanda sıra: arka saç, `sirtArka`, `boyun`, `bas`, kollar; gözlük ve askı çizilmez.
- Piksel avatarda kanca yoktur, kıyafet çizilmez.
- Pelerin ve atkı `kumas` ile hız, düşme ve `player.anim`'e göre savrulur.
- `drawTag` ad etiketini `etiketPay` kadar yukarı alır (yüksek şapka; kıyafetsiz ve piksel avatarda 0).

## Hayvanın takibi

Durum `world.hayvan` içindedir; `Hayvan.kur` `startLevel`'da kurar, hayvan yoksa `null` kalır. Sabitler `js/hayvan.js` başındadır.

- Kedi, köpek ve tavşan oyuncunun ayak izinden (en çok 120 nokta) yaklaşık 34 px geriden yürür. Yalnız yatay yol, tırmanırken dikey yol
  sayılır: yerinde zıplamak hayvanı oynatmaz.
- Oyuncu durunca hayvan havada kalmaz: yanına, aynı zemine gelir; dikenin üstünde ve kenarda beklemez. Hareketli platformda platformla taşınır.
- Papağan omuz hizasında uçar; duvar varsa öbür yana geçer, çukura inmez.
- Çukurdan dönüşte (`respawnPlayer`) ya da 6 karodan uzakta kalınca oyuncunun yanına ışınlanır (küçük bulut).
- Okula girişte oyuncu direkteyken (`flag`) yere iner, `dance`'te sevinir, `in`'de kapıya gidip oyuncuyla birlikte söner.
- Doğruda sevinir, yanlışta üzülür; gökyüzü bonusu ve sarmaşık soruları dahil.
- Çizim sırası: balonlar, parçacıklar, hayvan, ayak tozu, karakter ve kıyafeti, ad etiketi.

## Yardım

Hayvan bölümde **bir kez**, can bitirmeyen **ilk yanlıştan sonra** (`markWrong`), o sorunun doğru balonunu gösterir.

- Yardım `run.yardim` içindedir (`key`, `bitti`, `gokte`). `soruKey` soruyu tanır: aşama ve soru sırası, Cümle Kurma'da kelime sırası da.
- `dogruBalon`: o sorunun seçilebilir doğru balonlarından oyuncuya en yakını.
- Soru değişince, aşamalar bitince ya da uygun balon kalmayınca biter; o denemede bir daha gelmez. Bölüm yeniden başlayınca hak yenilenir.
- Tırmanırken, gökyüzündeyken ve sarmaşığın tepesinde askıdadır; yere inince sürer. Gökyüzünde mi, yalnız yere basarken ölçülür: zıplamak askıya almaz.
- Hayvan üzülmesini kısa süre gösterir, sonra balonun **üstüne** oturup okla aşağıyı gösterir. Yana durmaz: Cümle Kurma'da balonlar bitişiktir,
  komşu kelime sanılırdı.
- Balon ekran dışındaysa ekran kenarında yuvarlak rozet içinde durur, ok balonun yönünü gösterir. Rozet yakındaki balonun yazısını örtmemek için yukarı kayar.
- Yanlış bonus ve sarmaşık sorusu yardım başlatmaz. Telaffuz, konuşma ve Kelime Canavarı'nda yardım yoktur.

## Yeni eşya ekleme

1. `js/kiyafet.js` `KATALOG`: satır (sıra `yildiz` sırasıdır; `yildiz` en çok 75, yoksa hiç açılmaz).
2. `js/birlestir.js` `ESYA`: aynı id ve yuva. **Unutulursa** kayda yazılırken atılır: karta dokunulur ama eşya takılmaz.
3. Çizim: `BAS` ve `TEPE`, `PELERIN` ya da `ciz` içindeki dal; hayvanda `js/hayvan.js` `TURLER`, `RENK` ve `figur`.
   `yuz`, `boyun` ve `ayak` yuvasında tek çizim vardır: ikinci eşya id'ye göre dal ister.
4. `js/ui.js` `DOLAP_KART`: yuvanın yakınlaştırması eşyaya uymuyorsa id'ye özel satır. Kart ve sayaç `KATALOG`'dan kendiliğinden gelir.
5. Yeni **yuva** ise ayrıca: iki dosyadaki `YUVALAR`, `js/ui.js` `DOLAP_YUVA` ve `DOLAP_KART`, `js/entities.js` içinde `giy` kancası.
6. Yukarıdaki tablo, `README.txt`'deki yıldız listesi ve testler. Site ve sunucu birlikte yayımlanır.

Yıldızı zaten yeten öğrencide yeni eşya bildirimsiz açılır. Var olan id'yi değiştirme ya da silme: kayıttaki seçim düşer.

## Tuzaklar

- Altın pelerinin 75'i 25 bölümün tamamıdır: 4. sınıfın bölüm sayısı azalırsa `KATALOG` da değişmeli.
- Kilitli kart `disabled` değil `aria-disabled`'dır: dokununca okunmalıdır. Kilidi `dolapSec` denetler, UI değil.
- `winLevel` önceki yıldız toplamını `setLevelResult`'tan **önce** hesaplar; sıra bozulursa "Yeni" satırı hiç çıkmaz.
- Önizlemeyi `render` her karede çizer (`UI.drawDolap`); hata verirse dolap yeniden açılana kadar durur ve konsola bir kez yazılır.
- Kıyafet `player._capa`'yı kullanmaz; yeni parça için de `giy` kancası ekle.
- `Kiyafet.ciz` hatayı sessizce yutar: kıyafet görünmüyorsa konsola bakmak yetmez. Çizim fonksiyonları kendi içinde `save` / `restore` yapmaz.
- `BAS_YER`, `ETIKET_ALT` ve gözlük koordinatları karakter çizimine göre elle ayarlıdır: `drawAvatar`, kuş ya da `drawTag` değişirse bunlara da bak.
- `js/hayvan.js` `World`'ün `update`, `updateEntering`, `respawnPlayer` ve `drawPlayer` işlevlerini sarmalar. Okula girişte `update` çağrılmadığı için
  `updateEntering` de gerekir. `js/vine.js` ve `js/efekt.js`'ten sonra yüklenmelidir.
- Hayvan hata verirse o bölüm için kaldırılır (`world.hayvan = null`) ve konsola yazılır.
- `Date` ve `Math.random` kullanma: zaman `dt` ile ilerler, dünya durunca (kart, duraklatma) hayvan donar.
- `balonY`, `WordBubble.draw` içindeki salınımın aynısıdır; biri değişirse öbürü de değişmeli.
- `dogruBalon` aşamaların doğru cevap kuralını yineler; `handleBubble` değişirse birlikte değiştir.

## Bilinen kusurlar

- Kuşta arkadan görünüş yoktur: tırmanırken kıyafeti yandan çizilir.
- Ekran dışı rozeti kısa süre Müzeyyen Hoca'nın üstüne gelebilir.
- Dikey hareketli platform, çöken blok ve gerçek telefon denenmedi.
- Yıldızları henüz eksik eşitlenmiş cihazda seçim yapılırsa, o an kilitli görünen eski eşya kayıttaki seçimden düşer (`dolapSec` süzülmüş
  seçimi yazar). Yıldızlar gelince yeniden takılır.
- Dolap açıkken sekme kapanırsa seçim cihazda kalır, internetteki kayda sonraki eşitlemede gider.
- Saati ileri cihazın seçimi: `docs/ORTAK-KAYIT.md`.
