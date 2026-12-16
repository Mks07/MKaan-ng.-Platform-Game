# Oyun akışı

Kural kodu `js/game.js`, gösterim `js/ui.js`. Fizik ve harita: `docs/HARITA-VE-FIZIK.md`.

## Durumlar

`boot`, `menu`, `login`, `report`, `map`, `settings`, `playing`, `paused`, `teacher`, `news`, `speech`, `talk`, `feedback`, `levelEnd`, `gameOver`;
Yarım kalan bölüm sorusu (4. sınıf): `devamSor`; Dolabım (4. sınıf): `dolap`; Kelime Canavarı (4. sınıf): `fightSelect`, `fightIntro`, `fight`, `fightEnd` (`docs/KELIME-CANAVARI.md`).
Bu dört durumu üç oyun paylaşır; hangisi oynandığını `arena` tutar: 'fight' Kelime Canavarı, 'sokak' Sokak Kahramanı (`docs/SOKAK-KAHRAMANI.md`),
'kardes' Kayıp Kardeş (`docs/KAYIP-KARDES.md`). Seçim ekranı (`fightSelect`) Kelime Canavarı ile Kayıp Kardeş'in ortağıdır (`secimArena`). Duraklatınca `pausedFrom` nereye dönüleceğini tutar.
Okula giriş ayrı durum değildir: `playing` sürerken `world.entering` doludur.

```
menu -> login -> map (öğrenci) | report (öğretmen)      menu <-> settings
map <-> dolap (Dolabım, yalnız 4. sınıf)
map -> devamSor -> startLevel     // yarım kalan bölüm, yalnız 4. sınıf
map -> startLevel -> playing <-> paused      playing <-> teacher (ipucu kartı)
startLevel -> news (yenilikler kartı, görülmemiş yenilik varsa) -> playing
playing -> speech (telaffuz) -> talk (konuşma) -> playing (okul açık)     // yalnız 4. sınıf
playing -> levelEnd | gameOver -> tekrar / sonraki / map
```

- Girişsiz harita açılmaz (`showMap` menüye döner). Haritadaki ve duraklat ekranındaki Çıkış `logout` yapar
  (ana menü; yarıda kalan bölüm deneme sayılmaz, kayıt değişmez).
- Ayarlar kapanınca her zaman menüye dönülür.
- Kilitli bölüm `onSelectLevel` içinde de reddedilir.

## Harita ve kilit

- Bölüm açık mı: `Grades.isOpen(level, kayit)`; `js/game.js` (`isOpen`) ve `js/ui.js` (`levelOpen`: harita kartı, rapor hücresi)
  bunu çağırır. Normal bölüm `id <= unlocked` ise açıktır.
- En az 1 yıldız sonraki bölümü açar: `winLevel` `SaveData.setLevelResult(id, yıldız, puan, level.unlockTo)` çağırır.
  `unlockTo` yoksa `id + 1`, `null` ise `unlocked` artmaz, sayıysa en az o bölüm açılır.
- **Zor bölümler (4. sınıf, ünite 1-5):** her ünitenin 2. bölümünden sonra haritada bir "⭐ Zor" bölüm gelir
  (sıra 1, 2, Z1, 3, 4, Z2, ..., 9, 10, Z5, 11..20; 25 kart). Zorunludur: ünitenin 2. bölümü (`unlockTo: null`) sonraki
  üniteyi açmaz; yıldızla zor bölümü açar (`stars[after] >= 1`). Zor bölüm geçilince `unlockTo` (sonraki ünitenin 1. bölümü) açılır.
  Kayıtta zaten ilerde olan öğrencide (`unlocked > after`) zor bölüm açıktır ve açık bölümleri kapanmaz.
  Alanlar (`id` 21-25, `label` "Z1".."Z5", `after`, `unlockTo`) ve zorluk: `docs/HARITA-VE-FIZIK.md`.
- Harita kartında zor bölümün numarası yerine ⭐ rozet ve altın çerçeve vardır (`.level-card.hard`).
- 4. sınıfta bölüm kartlarının üstünde "👊 Kelime Canavarı", "🥋 Sokak Kahramanı" (`docs/SOKAK-KAHRAMANI.md`), "🏰 Kayıp Kardeş"
  (`docs/KAYIP-KARDES.md`) ve "🎒 Dolabım 5/14" düğmeleri vardır (`#map-fight-row`; dördü birden varken `.dort`);
  her biri ayrı gizlenebilir. Dolap: `docs/KIYAFET-VE-HAYVAN.md`, "Dolap ekranı".
- Bölüm sonundaki "Sonraki" haritadaki sıradaki bölümü açar (`levels[run.index + 1]`); kilitliyse düğme gizlenir (`hasNext`),
  `onNext` de kilidi yeniden denetler ve kilitliyse haritaya döner.
- Bölümün kendi id'si kayıtta (`stars`, `best`, `falls`, `say`, `konus`), yanlış kelimede (`yanlis.lv`) ve öneride (`Bulut.feedback`)
  kullanılır; zor bölüm orada 21-25 olarak görünür.

## Kaldığı yerden devam (yalnız 4. sınıf)

- Aşama bitince (`phaseDone`, üçüncüden sonra `openFlag`; `devamYaz`) bölümün yarım kaydı yazılır ve eşitlenir: kayıtta `devam`
  (`docs/ICERIK-VE-KAYIT.md`). Haritaya dönmek, çıkış, sekmeyi kapatmak, günlük sürenin dolması ve oyunun bitmesi kaydı silmez.
  Aşama içindeki ilerleme saklanmaz: öğrenci o aşamanın başından sürdürür.
- Kaydı siler: bölümü bitirmek (`winLevel`) ve bölümü baştan başlatmak (`startLevel` ikinci değişkensiz; duraklattaki "Yeniden başla" da).
- Haritada kartın İngilizce adının yerinde "▶ 2. aşama", "▶ 3. aşama", "▶ Telaffuz" (telaffuz kapalıysa "▶ Okul") yazar. Karta basınca ya da
  bölüm sonundan "Sonraki" ile gelince `openDevam` sorar: Devam et / Baştan başla / Harita (P ya da Esc de harita).
- Oyun bittiyse ve kayıt varsa ana düğme "▶ 2. aşamadan devam et", yanında "↻ Baştan" olur.
- Devam (`devamKur`): biten aşamaların kapıları geride, oyuncu son kapının sağında (kapı arkasından kapanır), can tam. Puan ve **yanlış sayısı taşınır** (yarıda bırakmak
  yıldızı kurtarmaz; `markWrong` sayıyı hemen yazar). Süre, aşama bittiğinde kalan süredir ama en az kalan aşama başına bölüm süresinin 1/3'üdür.
  Geride kalan yıldızlar, bonus soruları ve sarmaşık kapalıdır (puan iki kez toplanmaz); yakındaki canavarlar kaldırılır.
  Üç aşama bitmişse telaffuzdan başlar.
- Oyun bitince yazılan yanlışlar (`run.raporlu`, kayıtta `r`) sonraki `recordAttempt`'te yeniden sayılmaz.

## Giriş

- Menüde 5. ve 4. sınıf için ayrı öğrenci girişi vardır (`loginGrade`); giriş `Grades.set` ile içeriği seçer.
- 4. sınıf listesi yalnız rakamlardan oluşuyorsa (`byNumber`) numara sorulur; baştaki sıfır yok sayılır, ekranda `No 7`
  yazar (`displayName`).
- 4. sınıf listesi boşsa (`openLogin`) en az 2 harfli her ad girebilir ve büyük harfle kaydedilir.
- İnternetteki sitede öğrenci girişi önce cihaz sınırını sorar (`Bulut.login`: ad başına 2 cihaz, cihaz başına 2 ad; `docs/ORTAK-KAYIT.md`),
  sonra `enterStudent`. Dosyadan açılınca sorulmaz.
- Öğrenci: `findStudent`, `normName` ile karşılaştırır (tr-TR büyük harf, `İ` yerine `I`, boşluk sadeleştirme) ve
  listedeki özgün yazımı döndürür. Ardından `SaveData.setUser`, `SaveData.markLogin`.
- Öğretmen: şifreyi yalnız sunucu denetler (`docs/ORTAK-KAYIT.md`; büyük/küçük harf ve i/İ fark etmez). Oyun dosyalarında şifre yoktur;
  `file://` ya da bağlantı yokken rapor açılmaz, nedeni giriş ekranında yazar.
- Öğretmen (bütün sınıfların öğrenci girişinde): ad `Birlestir.isOgretmen` ise (`Öğretmen`) şifre satırı açılır (`student-pass-row`).
  `ogretmenLogin` şifreyi sunucuya sorar (`OGRETMEN_PASSWORD`, `docs/ORTAK-KAYIT.md`); internetsiz giriş yoktur. `enterOgretmen`:
  `isOgretmen`, sınırsız can (`Infinity`, HUD'da ∞), bütün bölüm, dövüş seviyesi ve eşyalar açık, süre sınırı yok, eşitleme yok (kayıt yalnız cihazda).


## Yenilikler kutusu

Öğrenci bir bölüme girince (`startLevel` sonunda `openNews`), görmediği yenilik varsa oyun içinde 🆕 Yenilikler kartı açılır (`UI.showNews`, durum `news`).
- Kart açıkken oyun ve bölüm süresi durur; günlük süre sayılmaz. Tamam, Boşluk, P ya da Esc (0,5 sn sonra) kapatır (`closeNews`).
- İçerik `data/yenilikler.js` (`YENILIKLER`): öğrencinin görmediği en yeni 4 yenilik, en yeni üstte. `sinif` verilmişse yalnız o sınıfa.
- Kapatınca en yeni id öğrencinin anahtarına yazılır (`kelimeKosusu.yenilik.` + sınıf + `.` + ad; cihazda kalır, eşitlenmez).
  Daha yeni bir yenilik eklenene kadar o öğrenciye hiçbir bölümde açılmaz; başka cihazda ya da başka öğrencide yine çıkar.
- Öğretmen girişinde de açılır; kendi anahtarı vardır (`Birlestir.OGRETMEN_NAME`).
  Girişsiz oyunda açılmaz (`newsKey` boş). Bölüm haritasında kutu yoktur.
- Öğrencinin gördüğü her değişiklikten sonra yeni satır eklenip eklenmeyeceği kullanıcıya sorulur (`CLAUDE.md`).

## Günlük süre sınırı

- Öğrenci günde en çok `DAILY_LIMIT` saniye oynar. `trackPlayTime` yalnız bölüm sürerken sayar (`playing`, `teacher`, `speech`,
  `talk`, `feedback`); 10 saniyede bir `SaveData.addPlayTime` ile kayda (`gun`) yazar. Gün cihazın yerel tarihidir (`today`).
- Cihazlar eşitlemede toplanır (`docs/ORTAK-KAYIT.md`). Haritada kalan süre yazar; `DAILY_WARN` kala bildirim çıkar.
- Süre doluysa giriş reddedilir; bölüm sırasında dolarsa `timeUp`: kayıt yazılır, çıkış yapılır, öğrenci girişi hata
  metniyle açılır. Yarıda kalan bölüm deneme sayılmaz.

## Bölüm kurulumu (`startLevel`)

Tema bul, `World.fromLevel`, `checkWorld`, balonları `level.regions` ile `phaseBubbles`'a ayır (hepsi `gone`),
`run` oluştur, `populateMonsters`, `assignEnemyNames`, oyuncu adı ve avatarı, 4. sınıfta kıyafet ve evcil hayvan, `setupPhase(0)`.

`run` alanları: `index`, `level`, `theme`, `color`, `world`, `phases`, `phase`, `phaseBubbles`, `assign`;
aşama 1 `targets`, `qIndex`, `dir`; aşama 2 `fillQs`, `fIndex`; aşama 3 `sentences`, `sIndex`, `built`;
`learned`, `lives`, `score`, `errors`, `timeLimit`, `timeLeft`, `hintTimer`, `hintText`, `noticeTimer`, `noticeText`,
`allFound`, `resolved`, `wrongLock`, `falls` (çukura düşme), `geride` (önceden bitmiş aşama), `raporlu`, `devamVar` (kaldığı yerden devam), `wrongWords` (bu denemede yanlış yapılan `en`), `yardim` (hayvanın yardımı).

## Üç aşama (`setupPhase`, `handleBubble`)

| Aşama | Kaynak | Soru sayısı | Balonlar |
|---|---|---|---|
| 1 Kelime Eşleştirme | tema kelimeleri | `wordCount` | hedefler + bölgedeki **kalan bütün balonlar** çeldirici |
| 2 Boşluk Doldurma | `SENTENCES[tema].fill` | `fillCount` | cevaplar + aynı temadan çeldiriciler, hepsi `en` |
| 3 Cümle Kurma | `SENTENCES[tema].build` | `buildCount` cümle | cümlenin kelimeleri + `buildDistractors` çeldirici |

- `distractors` alanı okunmaz; aşama 1'de çeldirici sayısını haritadaki balon sayısı belirler.
- `mixed` yalnız aşama 1'i etkiler: her soruda yön rastgele seçilir, `refreshBubbleTexts` metinleri çevirir.
- **Soru türleri (4. sınıf, `level.turler`; `turSec`):** aşama 1'de her sorunun türü `run.dir`'dir. `mixed` 4. sınıfta okunmaz.

  | Tür | Hedef kutusu | Balonlar | Koşul (`turUygun`) |
  |---|---|---|---|
  | `tr2en` | Türkçe kelime | İngilizce | - |
  | `en2tr` | İngilizce kelime | Türkçe | - |
  | `resim` | "Resimdeki ne?" ve büyük emoji | İngilizce | emoji var, `resimYok` değil, kalan balonlarda aynı emojili başka kelime yok |
  | `dinle` | "Dinle ve bul", kelime yazmaz | İngilizce | `Sound.canSpeak()` |

  En az sorulmuş uygun tür seçilir; başka seçenek varsa tür art arda gelmez. Temada varsa hedeflerin en az ikisi resimlidir (`resimOne`).
  Dinle sorusu oyun sürerken okunur (`updateDinle`; kart açıkken değil), kutuya dokununca yinelenir; doğru cevaptan hemen sonra geliyorsa
  cevap ve yeni soru art arda okunur. Ses kapanırsa soru `tr2en`'e döner. Kutu cevabı ya da Türkçesini yazmamalıdır.
- **Harfleri topla (4. sınıf, `level.harfCount`; `harfSorulari`):** Cümle Kurma'nın başında 3-6 harfli kelimelerin harfleri sırayla toplanır.
  `run.sentences` içinde `{ harf: true, tokens: harfler, word }` olarak durur; balon yerleşimi cümleyle aynıdır. Çeldirici harf sayısı
  `buildDistractors` + 1 (balon yeterse). Yinelenen harfin hangi balonu seçilse olur. Puan ve seri kelime bitince **bir kez** sayılır; yanlış harf
  öbür yanlışlar gibidir (can, `errors`, `noteWord`). HUD'da aşama adı "Harfleri Topla", sayaç "Kelime 1/1".
- Aşama 2'de cevabı temanın `en` değerleriyle birebir eşleşmeyen soru elenir.
- Aşama 3'te `parseSentence` sondaki noktalama işaretini ayırır, tekrarlı kelimesi olan cümleyi eler. En az 2 kelime,
  en çok (bölge balon sayısı - `buildDistractors`). Her cümlede `setupSentence` balonları yeniden dağıtır.
- Aşama 3'te kelimeler yakın durur: `fillBubbles(..., near)` art arda gelen en yakın balonları seçer (`nearWindow`),
  sonra `compactSentence` onları bölgenin uygun sütunlarına (`sentenceSpots`: düz zemin, 6 satır boşluk; kapı, bayrak,
  diken, hareketli platform, öğretmen, sarmaşıktan 3 karo uzak) yarım karo arayla yan yana taşır. Yer yetmezse balonlar
  seçildikleri yerde kalır. Dizi en dar olanıdır; eşitlikte oyuncuya yakın olan seçilir. Yayılmayı arazi sınırlar
  (düz parçalar kısa); ölçüm `sentenceSpanTests`.
- Aşama 2 ya da 3'te uygun soru kalmazsa aşama atlanır (`phaseDone`).
- **Yanlış kelimeleri tekrar** (`reviewTargets`, `noteWord`): aşama 1 ve 2'de yanlış yapılan kelime (sorulan hedef ya da
  boşluğun cevabı) `SaveData.wrongWord` ile kayda yazılır (sınıfın kendi kaydı). Sonraki bir bölümün aşama 1'inde, tekrar bekleyen
  kelimeler hedeflerin 1-2 tanesinin yerine geçer: hedef sayısı değişmez, 3'ten az hedefte tekrar yok, 6 ve üstünde en çok 2.
  Kelime, kaydedildiği bölümün temasından alınır (`tr`, `emoji` o kelimenindir; kopyada `review` = o bölümün id'si);
  o bölümün kendisinde ve bu temanın bir kelimesiyle `en` ya da `tr` çakışırsa sorulmaz. HUD'da alt satırda "🔁 Tekrar".
  Doğru bilinince `SaveData.rightWord` tekrar listesinden düşürür; aynı denemede yanlış yapılmışsa düşürmez.
- Çukura düşmeler `run.falls` içinde sayılır, bitince ya da kaybedince `recordAttempt` bölüm başına kayda yazar.
- `fillBubbles` altında zemin olan balonlara öncelik verir, artan balonları gizler.

**Aşama bitince (`phaseDone`):** `openGate(k)`; kontrol noktası kapının 2 sütun sağı (en alttaki iki satırın zemin
olduğu varsayılır); ses, 3 sn bildirim, `setupPhase(k + 1)`. Oyuncu geçince kapı kapanır (`docs/HARITA-VE-FIZIK.md`). Son aşamada `openFlag`: 4. sınıfta telaffuz açıksa önce o aşama
(`docs/TELAFFUZ.md`), ardından konuşma aşaması (`docs/KONUSMA.md`; `talkOn` ise), sonra `closeCardAndUnlock` -> `unlockSchool`
(`allFound`, `flag.open`). HUD aşama yazısı telaffuzda "Aşama 4/5 · Telaffuz", konuşmada "Aşama 5/5 · Konuşma" olur.
`unlockSchool` ardından öneri sekmesini açar (aşağıda).

## Balon seçimi

- Kafa vurma (`touchingBubble`): oyuncu yükseliyor (`vy < 0`), zıplama balonun altından başlamış
  (`jumpFromX`, 4 px pay), gövde ortası balon ortasının altında. Yandan değmek ya da üstüne düşmek seçmez.
- Dur ve zıpla: zıplamadaki yatay hız (`jumpFromVx`) `BUBBLE_MAX_VX`'ten büyükse balon seçilmez, oyuncu içinden geçer
  (`world.fastBubble`). Kaçarken ya da engel atlarken yanlış seçimi önler. Oyun bölümde en çok 2 kez
  "🐢 Kelimeye vurmak için altında dur, sonra zıpla!" der (`run.fastHints`); bonus balonlar da bu kurala uyar.
- Yakındaki balon yalnızca vurgulanır (`world.selectable`); seçim hep kafa vurarak olur.

| Sonuç | Etki |
|---|---|
| Doğru (`markRight`) | `POINTS_CORRECT` puan (aşama 3'te her kelime için), sesli okuma, seri +1 (`streakLife`) |
| Yanlış (`markWrong`) | can -1, `errors` +1, 2 sn doğru cevap ipucu, `WRONG_COOLDOWN` bekleme (`wrongLock`), seri 0 |

**Evcil hayvanın yardımı (4. sınıf, hayvan takılıysa):** bölümde bir kez, ilk yanlıştan sonra hayvan o sorunun doğru balonunu gösterir; soru
değişince biter. Can, puan ve yıldız hesabı değişmez. Ayrıntı: `docs/KIYAFET-VE-HAYVAN.md`, "Yardım".

## Can, puan, yıldız

- Can kaybı: yanlış balon; canavar, diken ya da canavar ateşi (4. sınıf; `takeHit`, sonra `INVULN`); çukur (`fellOut`, sonra `respawnPlayer(world.safeSpot(RESPAWN_BACK))`).
- Çukura düşen oyuncu yaklaşık `RESPAWN_BACK` oyun saniyesi önceki güvenli yerden devam eder (iki sınıf; kurallar `docs/HARITA-VE-FIZIK.md`, "Düşünce dönüş"). Uygun yer yoksa başlangıçtan, son geçilen kontrol noktasından ya da son açılan kapının sağından (hangisi en ilerideyse; "Kontrol noktası" aynı belgede).
- Can kazanma (`streakLife`, iki sınıf): bölüm içinde art arda `STREAK_LIFE` doğru balon (`markRight`; eşleştirme, boşluk,
  cümlenin her kelimesi) +1 can verir; can `lives0(level)` değerini aşmaz. Her ödülde seri sıfırlanır, can doluysa can verilmez ama seri yine
  sıfırlanır. Yanlış balon seriyi sıfırlar; canavar, diken, çukur sıfırlamaz. Gökyüzü bonusu, sarmaşık, telaffuz ve konuşma seriye girmez; Kelime Canavarı
  dövüşünde yoktur. Kazanınca `Sound.grow` ve oyuncunun üstünde "+1 ❤️" yazısı (`addPopup`); HUD canı hemen gösterir.
  Ateş: `docs/ARKAPLAN-VE-ATES.md`; okula girerken ve duraklatmada zarar vermez.
- Süre bölümün tamamı içindir (üç aşama birlikte): 5. sınıf `LEVEL_TIME`, 4. sınıf `LEVEL_TIME_4`, 5. bölümden başlayarak bölüm bölüm artar (`level.timeLimit`, `buildLevels4`; `run.timeLimit`,
  değerler `docs/HARITA-VE-FIZIK.md`). Öğretmen girişinde süre yoktur.
- Can ya da süre biterse `gameOver` ("Süre bitti" / canlar bitti); puan ve yıldız kaydedilmez, deneme kaydedilir.
- Canavar ezmek ve tuğla kırmak puan vermez.
- Can her azaldığında büyümüş karakter küçülür (`shrinkPlayer`).
- Gökyüzü yıldızı `POINTS_STAR`, bonus sorusu `POINTS_BONUS`; `run.bonusPoints` içinde toplanır.
- `winLevel`: süre bonusu = yukarı yuvarlanan kalan saniye x `POINTS_PER_SECOND` (yalnız süreli bölümde).
- Yıldız: 0 yanlış 3; 1 yanlış 2; fazlası 1. Yıldızı **yalnız yanlış balon** düşürür.
- En az 1 yıldız sonraki bölümü açar (4. sınıfın zor bölüm kuralı: yukarıda "Harita ve kilit").

## Gökyüzü bonusu (isteğe bağlı)

`setupBonus` her bölgede bir soru kurar: tabelada Türkçe kelime, 3 altın balonda İngilizce seçenek. Doğru: puan ve
sesli okuma. Yanlış: yalnız o bonus kapanır; can ve `errors` değişmez. Hiç çıkılmasa da bölüm biter; aşamalar bittikten
sonra da seçilebilir. Bonus balonları (`b.bonus`) `phaseBubbles` içine girmez.

Sarmaşık bonusu: `docs/SARMASIK.md`.

## Müzeyyen Hoca (yalnız 4. sınıf)

Her aşama bölgesinde, yerden 2 satır yukarıdaki kendi bulutunda bir öğretmen bekler (`docs/HARITA-VE-FIZIK.md`).
- Öğretmen girişinde bütün bölümler açıktır: `loadSave` `isOgretmen` iken `unlocked` değerini en büyük bölüm id'sinin bir fazlasına (26) çıkarır; böylece zor bölümler de açıktır
(`unlocked > after`). Bu yalnız bellektedir, kayda yazılmaz.
- Oyuncu buluta çıkıp 0,3 sn durunca `openTeacher` kartı açar: ipucu (ilk harf, harf sayısı) ve ünite bilgisi
  (`tips`, sırayla): İngilizce cümle (sesli okunur), hemen altında Türkçesi (`ceviri`), sonra açıklama (`tr`). Yere inip yeniden çıkınca yine açılır.
- Altından geçmek, önünden zıplamak ya da bulutta koşmak kartı açmaz.
- Ekranda üstüne dokunmak ya da tıklamak her zaman açar (`tapTeacher`).
- Kart açıkken oyun ve süre durur; can, puan, yıldız değişmez. Anladım, Boşluk, P ya da Esc kapatır; 1 sn dokunulmazlık verir.

## Öneri ve istek

`openFeedback`: bölümde bir kez, `unlockSchool` içinde; yalnız `Bulut.enabled` ve giriş varken (öneri sunucuya gider).
Durum `feedback`: oyun ve süre durur, müzik sürer. Gönder (`sendFeedback`): en az 3 harf, en çok 5 cümle (`. ! ? …` ile
sayılır), 500 karakter; `Bulut.feedback` ile gider, oyuncunun üstünde teşekkür yazısı çıkar. Geç: `closeFeedback`.
Altta yapımcı adı yazar. Öğretmen raporunda "Öneriler" sekmesinde görünür.

## Okula giriş

`allFound` iken oyuncu bayrak kutusuna ya da okul kapısına değince `startEntering`. Bayrağa değildiyse önce `flagPoints` puanı
verilir (`run.flagPoints`) ve `flag` evresinde 0,8 sn direkte durulur. `updateEntering` evreleri:
`walk` (kapıya yürür; 5 sn'de varamazsa kapıya konur), yalnız 4. sınıfta `dance` (kısa sevinç dansı, `ANIM.DANCE_T`),
`in` (0,8 sn küçülüp kaybolur), `close` (0,7 sn kapı kapanır),
sonra `winLevel`. Bu sırada süre, hasar ve girdi durur; duraklatma çalışır. `showTouchButtons(false)` butonları gizler;
sahne bitince ve `startLevel`'da geri açılır.

## Ekranlar ve HUD

- Ekran adları (`SCREEN_IDS`): menu, student, admin, report, map, devam, settings, pause, levelend, gameover, teacher, speech, talk, feedback, fightsel, fightintro, dolap.
  `UI.showScreen(null)` hepsini kapatır.
- `pushHUD` oyun sürerken her adımda `UI.updateHUD` çağırır. Hedef şeridi önceliği: okula gir > ipucu > bildirim > soru.
- Can: `LIVES`; 4. sınıfta `LIVES_MID_FROM`. bölümden `LIVES_MID`, `LIVES_LATE_FROM`. bölümden `LIVES_LATE` (`level.lives`, `buildLevels4`); Öğretmen girişinde sınırsız (`lives0(level)`). Kelime Canavarı dövüşü `FIGHT_LIVES`. Gösterge: en çok 5 canda kalpler, fazlasında `❤️ × sayı` (`UI.updateHUD`).
- `target.key` değişmedikçe şerit yeniden çizilmez (`hudCache`). Metin 26 karakteri geçince `long`, 46'yı geçince `xlong`.
- Süre yalnız süreli bölümde görünür; son 10 saniyede uyarı rengi.
- **Hedefi dinleme**: soru kutusu (`kind: "ask"`) 🔊 gösterir; dokununca / tıklanınca `say` okunur (`renderTarget`).
  Cevabı vermesin diye okunan: Bul (Türkçe → İngilizce) ve sarmaşıkta Türkçe kelime (`tr-TR`), Find'da İngilizce kelime,
  Boşluk Doldurma'da boşluklu İngilizce cümle (boşluk "..."), Cümle Kurma'da cümlenin Türkçesi. İpucu ve bildirimde okuma yok.
  Yalnız bu kutu dokunma alır (`#hud` `pointer-events: none`); kutu odaklanmaz, klavye girdisi etkilenmez. Ses kapalıysa ya da
  speechSynthesis yoksa 🔊 görünmez, dokunma sessizdir.
- Bölüm sonu listesinde `learned` (kelimeler ve cümleler) sesli okuma butonuyla gösterilir.
  4. sınıfta kutlama (yıldız düşüşü, havai fişek) ve Ayarlar'daki "Efektler": `docs/EFEKTLER.md`.
  Bu bölümle dolapta eşya açıldıysa puanın altında "🎁 Yeni: ..." satırı çıkar (`docs/KIYAFET-VE-HAYVAN.md`, "Açılma").

## Girdi

| İş | Klavye | Dokunmatik |
|---|---|---|
| Yürü | oklar, A / D | `btn-left`, `btn-right` |
| Zıpla (uzun basınca yüksek) | Boşluk, yukarı ok, W | `btn-jump` |
| Duraklat | P, Esc (devam için de; dolabı da kapatır) | `btn-pause` |

Dövüş oyunlarında ayrıca yumruk (F, X, J; `btn-punch`) ve tekme / büyü (K, C; `btn-kick`); yalnız Kayıp Kardeş'te aşağı / gir (↓, S; `btn-down`),
iksirler (Q / 1, E / 2) ve halka değiştirme (R / 3). Tablo: `docs/KAYIP-KARDES.md`, "Kontroller"; imzalar `CONTRACT.md` (`Input`).

- Form alanında ve Ctrl/Alt/Meta ile basışlar yok sayılır. Çoklu dokunma ve butondan butona kaydırma desteklenir.
- `btn-pause` dokunmatik butonlar kapalıyken de görünür. Tercih anahtarı: `kelimeKosusu.touchButtons`.
- Pencere odağı gidince ya da sekme gizlenince `Input.reset`; sekme gizlenirse oyun duraklar.
- Takılı parmak (iOS Safari pointerup göndermeyebilir): ekranda başka parmak yokken (`isPrimary`) gelen dokunuş ve
  parmaksız `touchend` eski dokunma kayıtlarını siler (`dropStale`). `btn-jump` / `btn-punch` / `btn-kick` / `btn-down` her `pointerdown`'da
  `jumpPressed` / `punchPressed` / `kickPressed` / `downPressed` verir; birleşik durum takılı kalsa bile zıplama ölmez.

## Ses

Efektler, müzik ve ayarlar: `docs/SES-VE-MUZIK.md`. Tarayıcı sesi ilk etkileşimde açar (`unlock`).
Konuşma yerel sesi yeğler, hız 0,9. Ses kapalıysa hiçbiri çalmaz; tercih bütün öğrenciler için ortaktır.
