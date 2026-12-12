# Sokak Kahramanı (4. sınıf, dinlediğini ve okuduğunu anlama dövüşü)

Kod: `js/sokak.js` (`Sokak`: sahne, kurallar, çizim), `js/game.js` (`startSokak`, `endSokak`, `arena`). İmza: `CONTRACT.md`. Neden: `docs/gelistirmeler/0055-sokak-kahramani-1.md`, `0056-sokak-kahramani-2-4.md`.

Tek bölüm, art arda 4 kısım (`KISIM`, `s.kisimlar`); turlar tek listededir (`s.turlar`, `tip`: sokak, park, market, patron). Aşama: `yol`, `dovus`, `market`, `patron`.

## Giriş ve durumlar

Haritada "🥋 Sokak Kahramanı" (`map-sokak`, yalnız 4. sınıf), baştan açık. Önce anlatım kartı (`screen-fightintro`, `rules-sokak`).
Kelime Canavarı'nın durumlarını (`fightIntro`, `fight`, `paused`, `fightEnd`) paylaşır; hangisinin oynandığını `arena` ('fight' | 'sokak') tutar.
Can `FIGHT_LIVES`, Müzeyyen Hoca `HOCA_LIVES`; günlük süre sayılır. Yıldız: bütün denemelerde giden can en çok 5 ise 3, en çok 12 ise 2, fazlasında 1.
Yenilince "Tekrar Dene" ulaşılan kısmın başından, tam canla sürdürür (`arenaYeniden(true)`; para ve öğrenilenler kalır). Duraklatmadaki yeniden başlatma baştandır.
Kısım bitince `kisim` olayı `SaveData.setSokak` çağırır; yarıda bırakılan oyunda da biten kısım kalır.

## Sokak ve park kuralları

- 6 tur (`TURLAR`): 1-2. tur 3, sonrakiler 4 rakip. 5-6. turda tarifte renk de vardır; aynı eşyanın başka rengi ve aynı rengin başka eşyası da gelir.
- Park 5 tur (`PARK`, `GORUNUS`, `BOYLAR`): ilk iki tarif tek özellik, sonrakiler boy + özellik; aynı boyun başka özelliği ve aynı özelliğin başka boyu da gelir.
  Rakiplerin hepsi "He"dir: kız ya da başörtülü rakibe vurulmaz, o yüzden "She" ve "headscarf", sokakta da "skirt" yoktur. Sarı saç yalnız "blonde" içindir.
- Tarife yalnız bir rakip uyar; aynı turda aynı `grup`tan (karışabilecek) iki eşya olmaz. Hedef eşya bölümde tekrar etmez.
- Tarif yazılı ve seslidir, `REPEAT` sn'de bir yeniden okunur. Türkçesi yalnız yanlış kişiye vurunca görünür.
- Vuruş, baktığı yönde `REACH` içindeki en yakın rakibe değer (ayağında sarı halka). Hedef bir kez vurulduysa öncelik onundur.
- Doğru kişi `HITS` (3) vuruşta yenilir, para düşürür, ötekiler kaçar. Üçüncü vuruş ve havadaki vuruş tekmedir.
- Yanlış kişi kendi eşyasını söyler ("No! I have gloves!"). Bölümde ilk yanlış uyarı, sonrakiler 1 can.
- `STREAK` (3) turu hatasız bitiren süper vuruş kazanır: sonraki doğru kişi tek vuruşta yenilir; yanlış kişiye vurunca seri biter.
- Aynı anda tek rakip saldırır: yaklaşır, `WINDUP` sn ünlem gösterir, vurur. Zıplayan ya da uzaklaşan can kaybetmez.

## Market

4 sipariş (`SIPARIS`: 1, 1, 2, 2 yiyecek), rafta `RAF` (5) yiyecek; resmi karışanlar (`grup`) birlikte gelmez. Öğrenci yiyeceğin önünde yumruk düğmesine basar.
Doğru yiyecek `FIYAT` (5) para harcar ve can eksikse 1 can verir; para yetmezse de alınır ama can vermez. Yanlış yiyecek 2 para götürür ve Türkçesini gösterir; can gitmez.

## Patron

`PATRON_CAN` (9) vuruş. Üç cümlelik döngü: iki kez "I can ...!" (saldırır), sonra "I can't ...!" (`YORGUN` sn yorgun; en çok `PATRON_PENCERE` (3) vuruş). Yorgun değilken vuran geri itilir, can gitmez.

| Cümle | Saldırı | Doğru karşılık |
|---|---|---|
| I can jump! | yerden iki yana dalga | zıpla |
| I can fly! | gölge izler, durur, patron iner | gölgeden kaç |
| I can sing! | baş üstünden üç nota | zıplama |

Saldırı değince 1 can gider, cümlenin Türkçesi ve ne yapılacağı yazılır (`ipucu`).

## Çizim

Karakterler özgündür: yüzü olan çöp adamlar; kahramanın turuncu bilekliği ve Dolabım'da seçilen kıyafeti vardır (evcil hayvan yok).
Yerel ölçü `js/kiyafet.js` "insan" ölçüsüdür (ayak y = 0, boy 50), `BOY` ile büyütülür. Rakip gövdeleri donuk renktir, kıyafet rengiyle karışmaz.
Kan ve silah yoktur; yenilen rakip yıldız ve harflere dağılır. Her kısmın manzarası `BOLGE` içindedir; kısımlar `kapi` ile ayrılır. Yiyecekler emojidir.

## Test

`sokakTests` (`tests/CLAUDE.md`). Sınanmayan: gerçek telefon, öğrenciyle zorluk.
