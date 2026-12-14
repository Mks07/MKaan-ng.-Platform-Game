# Harita ve fizik

Fizik sabitlerinin **değerleri yalnız bu belgede** ve `js/config.js`'te yazılıdır.

## Harita zinciri

```
levels.js (elle, 15 satır) -> stages.js (3 aşama yan yana, 15 satır)
  -> sky.js (üste 12 satır = 27 satır; sağa okul alanı) -> vine.js (üste sarmaşık satırları) -> World.fromLevel
4. sınıf: sky.js sonrası kopya -> grades.js (stretchLevel, addTeacherSpots, zorluk alanları)
```

Dönüşüm yükleme anında, LEVELS üzerinde yerinde yapılır. `level.skyRows` dünyada `world.baseRow` olur:
elle çizilen haritanın 0. satırı oyunda `baseRow` numaralı satırdır.

## Karo tablosu

Satır 0 en üsttedir. "Katı" sütunu oyuncu içindir (`isFullSolid`).

| Kar. | Anlam | Katı | Kim koyar |
|---|---|---|---|
| `.` | boş | hayır | - |
| `#` | zemin | evet | levels, stages, sky |
| `=` | kırılır tuğla; alttan kafa vurunca `breakBrick` | evet | levels, sky |
| `S` | kırılmaz taş | evet | stages (`=` yerine) |
| `-` | tek yönlü ahşap bulut | yalnız üstten | sky |
| `M` | hamburger tuğla: alttan kırılınca `setBig` (bölümde 1 tane; ilk aşamanın ilerisinde, bir tuğla sırasının 4 satır üstünde; tuğlalar kırılsa da yanındaki `-` basamaktan yetişilir) | evet | sky (`placeBurger`) |
| `Y` | sarmaşık tuğlası (`docs/SARMASIK.md`; her bölümde 1 tane, 1. aşamada) | evet | vine |
| `B` | gökyüzü bonus balonu (bölgede 3 tane) | - | sky |
| `*` | toplanan yıldız (`POINTS_STAR`) | - | sky |
| `G` | aşama kapısı sütunu | kapalıyken (göğün üstünde de) | stages, sky |
| `C` | çöken blok (nesne): titrer, düşer, geri gelir | üstten | levels |
| `^` | diken (karodan küçük kutu) | hayır, hasar | levels |
| `P` | başlangıç (son haritada 1 tane) | - | levels |
| `F` | bayrak (son haritada 1 tane); okul 3 karo sağında | - | levels |
| `W` | balon merkezi | - | levels (stages taşıyabilir) |
| `e` / `E` | yavaş / hızlı düşman | - | levels |
| `H` | yatay platform sol ucu: 3 karo, 4 karo sağa gider | üstten | levels |
| `V` | dikey platform sol ucu: 3 karo, 3 karo yukarı gider | üstten | levels |

## stages.js

- Aşama 1: bölümün kendi haritası. Aşama 2: aynası (`mirror`; `H` ve `V` sol ucu yeniden hesaplanır).
  Aşama 3: temanın diğer bölümünün haritası (`pairIndex`).
- Aralarında 6 sütunluk düz geçit (`connector`); kapı geçidin 2 numaralı sütunundadır (0'dan sayarak).
- Oyuncu açık kapıdan tümüyle geçince kapı arkasından kapanır (`closeGateBehind`; iki sınıf): biten aşamaya dönülmez.
  Sütununda canavar varsa o çekilene dek açık kalır. Sesi `updatePlaying` çalar (`world.gateClosed`).
- `fixBubbles`: balonun 2-4 satır altında kırılmaz dayanak (`#`, `S`, `C`) ister. Düz zemin genişliği tercihi
  5, 3, 1 karo (`TIERS`). Uymayan balon bölge içinde taşınır; taşınamayıp tuğlaya dayanan kalırsa o tuğlalar `S` olur.
  Ardından balonlar, yer varsa zeminin 4 satır üstüne (kafayla yetişilen en yüksek güvenli satır) alınır.
- `Stages.findCheckpoints(level)`: kontrol noktalarının yeri (aşağıda "Kontrol noktası"). Haritaya karo yazmaz;
  harita bütün dönüşümlerden sonra hazır olduğu için `World.fromLevel` çağırır.

Bölüme eklediği alanlar:

| Alan | Değer (bölüm id'sine göre) |
|---|---|
| `regions`, `gateCols` | aşama sütun aralıkları, kapı sütunları |
| `timeLimit` | hep `LEVEL_TIME` (`levels.js` değeri okunmaz) |
| `fillCount` | 1-6: 2; 7-12: 3; 13-16: 4 |
| `buildCount` | 1-8: 1; 9-16: 2 |
| `buildDistractors` | 1-6: 0; 7-12: 1; 13-16: 2 |
| `monsterSpeed` | 1-3: 0,5; 4-6: 0,6; 7-10: 0,8; 11-16: 1 |
| `monsterFriendly` | hep `false` |

## sky.js

- `SKY_ROWS` 12 satır ekler; `SCHOOL_COLS` ile bayraktan sonra en az 18 düz sütun sağlar; kapıları göğe uzatır.
- Üretim `lv.id` ve bölge sırasından tohumlanır (`rng`): harita her açılışta **aynıdır**.
- Her bölgede bir tırmanma kulesi: 2 satır arayla 3'lük `-`. Kuleden iki yana yol (`path`): 3-5 karoluk `-`,
  1-2 karo boşluk, satırlar 5-10 arası. 4 ve üstü karoluk parçanın 4 satır üstünde kırılır `=`.
- Kulenin yeterli yeri olan ilk yanına bonus alanı: aynı satırda 3 tane 5'lik platform, 4 satır üstlerinde `B`.
  Diğer parçaların iki ucuna `*`.
- Yerde bölge başına en çok 2 sıra, zeminden 4 satır yukarıda 3'lük `=`.
- Balonlardan ve hareketli platform sütunlarından kaçınır (kulenin son çare denemesi balona yaklaşabilir).
  Kuleye yer yoksa o bölge gökyüzüsüz ve ek tuğlasız kalır.
- **Değişmez:** yol `-` ile kurulur; `=` yalnız ektir. Bütün tuğlalar kırılsa da bölüm geçilir (test denetler).

## 4. sınıf haritaları (js/grades.js)

`addTeacherSpots`, 5. sınıf haritasının kopyasında her aşamaya 6 sütun düz alan ekler ve ortasına zeminden 2 satır yukarıya
3'lük `-` (Müzeyyen Hoca'nın bulutu) koyar; `regions` ve `gateCols` kaydırılır. Hoca her engelden en az 5 sütun uzaktadır.
Gökyüzü yolunun boşluğuna denk gelirse yol köprüyle sürer. Yerler `lv.teacherSpots` içindedir.

**Uzatma (`stretchLevel`):** 17-20. bölümler 13-16. haritaları yineler; `addTeacherSpots`'tan **önce** her aşamaya
`max(6 x j, önceki bölümün aynı aşama genişliği - kendi genişliği)` sütun eklenir (j = 1..4, 17. bölümde 1).
Eklenen sütunlar bölgeye yayılmış birkaç düz, temiz sütunun çoğaltılmasıdır: altında yalnız zemin, göğe kadar boş,
iki yanı aynı yükseklikte, hareketli platformdan ve bayraktan uzak. Gökyüzü yolunun aralığında yalnız üstünde `-`
olan sütun çoğaltılır (tahta uzar, boşluk genişlemez). Balon, yıldız, canavar çoğaltılmaz; `regions` ve `gateCols` kayar.
Böylece hiçbir aşama bir önceki bölümünkinden kısa değildir.

**Zor bölümler (ünite 1-5):** ünite k'nin 2. bölümünden (id 2k) sonra haritaya "⭐ Zor" bölüm girer. Haritası bir sonraki
ünitenin 2. haritasıdır (`L5[2k + 1]`, 5. sınıf haritası); `stretchLevel` her aşamaya 8 sütun ekler, sonra `addTeacherSpots`.
LEVELS haritadaki sıradadır: 1, 2, Z1, 3, 4, Z2, 5, 6, Z3, 7, 8, Z4, 9, 10, Z5, 11..20 (25 bölüm).

| Alan | Normal bölüm | Zor bölüm (ünite k) |
|---|---|---|
| `id` | 1-20 | 20 + k (21-25) |
| `label` | "1".."20" | "Z1".."Z5" |
| `name` | ünite adı + 1 / 2 | ünite adı + " ⭐ Zor" |
| `order` | haritadaki sıra 1..25 (p = `order` - 1) | aynı |
| `hard`, `after`, `unlockTo` | yok; ünite 1-5'in 2. bölümünde `unlockTo: null` | `true`, 2k, 2k + 1 |
| `speechCount` | `min(10, p + 2)` (telaffuz kelimesi) | aynı |
| `talkCount` | p < 7: 1; p < 14: 2; sonra 3 (konuşma sorusu) | aynı |
| `turler`, `harfCount` | soru türleri ve harf toplama kelimesi (`docs/ICERIK-VE-KAYIT.md`) | aynı |

Kilit kuralı: `docs/OYUN-AKISI.md`, "Harita ve kilit".

**Zorluk eğrisi (`buildLevels4`):** normal bölümlerde x = p / 24 (haritadaki ilk bölüm 0, son bölüm 1), `lerp` ile doğrusal; azalmaz.
Zor bölüm, kendinden sonraki normal bölümün (`unlockTo`) değerlerinden biraz zordur: `monsterSpeed` +0,1, `fire.share` +0,05,
`fire.cooldown` -0,3 (en az 1 sn); kelime ve soru sayıları `docs/ICERIK-VE-KAYIT.md`.

| Alan | ilk bölüm -> son bölüm |
|---|---|
| `timeLimit` | bölüm numarasına (id) göre: `LEVEL_TIME_4`; `LEVEL_TIME_4_FROM`. bölümden `+ LEVEL_TIME_4_EXTRA`, sonra her bölüm `+ LEVEL_TIME_4_STEP`. Zor bölüm sonraki normal bölümün (`unlockTo`) süresini alır |
| `lives` | bölüm numarasına göre (`LIVES_MID`, `LIVES_LATE`; tablo aşağıda); zor bölüm sonraki normal bölümün canını alır |
| `bg` | sıraya göre: `orman`, `sehir`, `bulut`, `deniz`, `col`, `kar`, `gunbatimi`, `gece` döner (`BGS[p % 8]`; `docs/ARKAPLAN-VE-ATES.md`) |
| `music` | `lvl0` .. `lvl24`, `"lvl" + p`; stil sahneden gelir (`docs/SES-VE-MUZIK.md`) |
| `fire.share` | 0,15 -> 0,40 (ateşçi olabilen canavarların oranı, en az 1) |
| `fire.cooldown` | 4 -> 2,2 sn |
| `monsterSpeed` | 0,5 -> 1,1 |

Kelime ve soru sayıları (`wordCount`, `fillCount`, `buildCount`, `buildDistractors`, `mixed`): `docs/ICERIK-VE-KAYIT.md`.
Canavar sayısı değişmez (ad listesi; aşağıda "Canavar yerleşimi").

## Fizik sabitleri (`CONFIG`)

| Sabit | Değer | Sabit | Değer |
|---|---|---|---|
| `WIDTH` x `HEIGHT` | 960 x 540 | `TILE` | 36 |
| `GRAVITY` | 1800 | `MAX_FALL` | 900 |
| `RUN_SPEED` | 220 | `ACCEL` / `AIR_ACCEL` | 1600 / 1100 |
| `JUMP_VELOCITY` | -660 (testte ~115 px) | `JUMP_CUT` | 0,45 |
| `COYOTE` | 0,1 sn | `JUMP_BUFFER` | 0,12 sn |
| `STOMP_BOUNCE` | -480 | `PLAYER_W` x `PLAYER_H` | 24 x 30 |
| `INVULN` | 1,5 sn | `LIVES` | 10 |
| `LIVES_MID` / `LIVES_MID_FROM`, `LIVES_LATE` / `LIVES_LATE_FROM` | 15 can / 5. bölüm, 20 can / 11. bölüm (yalnız 4. sınıf; Z2 15, Z5 20) | `RESPAWN_BACK` | 10 sn (düşünce dönülen geçmiş) |
| `ENEMY_SLOW` / `ENEMY_FAST` | 50 / 110 | `MOVING_PLATFORM_SPEED` | 60 |
| `CRUMBLE_DELAY` | 0,5 sn | `CRUMBLE_RESPAWN` | 3 sn |
| `WRONG_COOLDOWN` | 1,5 sn | `POINTS_CORRECT` | 100 |
| `BUBBLE_MAX_VX` | 110 px/s (`RUN_SPEED`'in yarısı) | | |
| `POINTS_PER_SECOND` | 5 | `LEVEL_TIME` / `LEVEL_TIME_4` | 240 sn (5. sınıf) / 300 sn (4. sınıf, 1-4. bölüm) |
| `LEVEL_TIME_4_FROM` / `LEVEL_TIME_4_EXTRA` / `LEVEL_TIME_4_STEP` | 5. bölüm / +240 sn / her bölüm +60 sn (5. bölüm 9 dk ... 20. bölüm 24 dk; Z1 5, Z2 9, Z3 11, Z4 13, Z5 15 dk) | | |
| `FIRE_SPEED` | 150 px/s (ateşin yatay hızı) | `FIRE_WARN` | 0,5 sn (atmadan önce uyarı) |
| `FIRE_LIFE` | 3 sn (ateşin en uzun ömrü) | `FIRE_MAX` | 8 (aynı anda en çok ateş) |
| `BIG_W` x `BIG_H` | 28 x 35 | `POINTS_BONUS` / `POINTS_STAR` / `POINTS_VINE` | 200 / 10 / 100 |
| `STREAK_LIFE` | 5 (art arda doğru cevapla +1 can; `docs/OYUN-AKISI.md`) | | |

## Çarpışma

- Önce `moveX`, sonra `moveY`. Kafa birden çok karoya çarparsa gövde ortasına en yakın karo sayılır (`bumpCol`, `bumpRow`).
- `isFullSolid`: `#`, `=`, `S`, `M`, `Y`, kapalı `G`; sol ve sağ dış katı. Harita üstünde yalnız kapalı kapı sütunu katı.
- `isSolid` (canavar ve yerleşim): aynı karolar + ayakta duran `C`; harita üstü ve altı boş.
- `isOneWayTile`: yalnız `-`. Canavarlar `-` karosunu görmez, içinden geçer.
- Üstten basılan nesneler `world.oneWay` listesindedir (platformlar, çöken bloklar).
- `pixelHeight + 100` altına inen oyuncu `fellOut` olur.

## Düşünce dönüş (güvenli yer)

- `recordSafe` (`World.update`, oyuncu ve canavar çarpışmasından sonra): oyuncu karo zeminde (`ground === "tile"`; hareketli platform ve
  çöken blok değil), tırmanmıyor, hasarsız ve en az 0,5 sn kesintisiz yerdeyken 0,25 sn'de bir `{ t, cx, footY }` kaydeder; en çok 60 kayıt.
- `safeSpot(geri)`: `t <= time - geri` olan en yeni kayıttan başlar, uygun değilse daha eskiye, sonra daha yeniye bakar.
- `safePos` şunları ister: ayak ortasının altındaki karo hâlâ katı ya da `-` (kırılmış `=` ve çöken blok olmaz), gövde katı karoya
  girmez, yatayda 2,5 karo içinde diken, 3 karo içinde düşman (dost olmayan, ezilmemiş) yok, öğretmen bulutu değil,
  kaydın x'i `spawn.x`'ten küçük değil (açılmış kapının ya da geçilmiş kontrol noktasının gerisine dönülmez). Konum oyuncunun o anki boyuna göre: `x = cx - w/2`, `y = footY - h`.
- Uygun kayıt yoksa `null`; `respawnPlayer` spawn'a (başlangıç, son kontrol noktası ya da son açılan kapının sağı) koyar. `js/vine.js` ve `js/ates.js` sarmalayıcıları konumu geçirir.

## Kontrol noktası (iki sınıf)

- Her aşamada bir tane, aşamanın ortasına en yakın uygun sütunda (`Stages.findCheckpoints`). Yer bulunamayan aşama atlanır
  (bugün 16 + 25 bölümün hepsinde her aşamada var; test denetler).
- Uygun sütun: asıl haritada (gökyüzü satırları değil) yukarıdan ilk dolu karo `#` ya da `S` (kırılır `=`, çöken blok, hamburger değil);
  üstündeki 3 satır boş; iki yanda 3'er sütun aynı yükseklikte zemin (olmazsa 2'şer). Yakınında olmaz: diken, çöken blok, kapı, sarmaşık,
  hamburger, başlangıç (3 sütun), hareketli platform yolu, öğretmen bulutu (5 sütun), bayrak ve okul alanı. Bölgenin ilk ve son 4 sütununa konmaz.
- `World.updateCheckpoints`: oyuncunun ortası direği geçince (`x` yeter; gökyüzünden geçmek de sayılır) açılır, `world.spawn` direğin dibine
  taşınır, yalnız ileri. Game `checkpointHit` ile `Sound.collect` çalar; dünya "Kontrol noktası!" yazısı ve kıvılcım bırakır.
- Aşama bitince `phaseDone` spawn'ı kapının sağına alır, o da yalnız ileri. Böylece düşen oyuncu en geriye son geçilen kontrol noktasına ya da kapıya döner.
- Görünüş (`drawCheckpoints`): ince ahşap direk, tepede küçük fener, çatal kuyruklu flama. Kapalıyken flama dipte ve gri, fener sönük;
  açılınca flama tepeye kalkar, yeşil-sarı olur, fener yanar. Katı değildir, çarpışma yok. Çizim sırası kapılardan hemen sonra.

## Varlıklar (`js/entities.js`)

- `Player`: olay bayrakları `hurt`, `fellOut`, `jumped`, `stomped`, `brickBroken`, `crumbled`, `landed`; `name`, `avatar`.
  Avatarda `pixels` varsa `drawPixelAvatar` (bacaklar ayrı oynar, yöne göre aynalanır), yoksa `drawAvatar`; avatar yoksa (girişsiz) kuş çizilir. `setBig` kutuyu büyütür; `scaleK` çizim ölçeğidir (1,35).
- `Enemy`: yürüyen / koşan; kenarda ve duvarda döner. `Monster`: `fly` (arı, yarasa), `hop`, `ghost`.
- Üstten basınca `squash`; diğer temas `takeHit`.
- `WordBubble`: `idle`, `correct`, `gone`; genişliği metne göre (`setText`).
- `MovingPlatform`, `CrumbleBlock`: üstten katı, `isSurface`.
- `Flag`: direk 5 karo çizilir, temas kutusu da 5 karodur (üstünden aşılamaz); `flagPoints` yüksekliğe göre 100-500 verir; bayrak her zaman renklidir. Kilit okul kapısında görünür.
- `School` (`js/school.js`): 8 x 6 karo; `door`, `open`, `doorK`, `doorTarget`. Tabela `SCHOOL_NAMES` sabitidir
  (5. sınıf AZİMLİ ORTAOKULU, 4. sınıf AZİMLİ İLKOKULU). Bayrak oranları `flagImage` içindedir (2893 sayılı Kanun); değiştirme.
- Kırılan tuğla 8 parçacık bırakır (`updateParticles`, `drawParticles`).
- Ateş atan canavar ve ateş (4. sınıf, `js/ates.js`): yatay gider, katı karoda (`isSolid`) ya da `FIRE_LIFE` dolunca
  söner, oyuncuya değince `takeHit`. Kurallar: `docs/ARKAPLAN-VE-ATES.md`.

## Canavar yerleşimi (`populateMonsters`)

- Sayı = `enemyNameList` uzunluğu (`ENEMY_NAMES`, giriş yapan öğrenci hariç); her canavar ayrı ad alır (`assignEnemyNames`).
- Haritadan en çok 4 yürüyen + 4 koşan kalır; fazlası hop / fly / ghost olur. Eksikler rastgele yerleştirilir:
  kapı, balon, platform ve başlangıçtan uzak; yürüyen ve zıplayan düz zemin ister. 40 denemede yer bulunmazsa
  asıl haritanın üst kısmına arı konur.
- Zemin araması `baseRow`'dan başlar: gökyüzü katmanına canavar yerleşmez. Hamburger (`M`) zemin sayılmaz.

## Kamera ve çizim

- Yatay: oyuncuyu yumuşak izler. Dikey: oyuncu ekranda 250-340 px arasındaysa kamera oynamaz (`cameraTargetY`).
  `snapCamera` anında yerleştirir; `maxCameraY` zemin görünümüdür.
- Sıra: arka plan (paralaks; 4. sınıfta `level.bg` sahnesi, `js/arkaplan.js`), karolar, çöken bloklar, platformlar,
  dikenler, kapılar, okul, bayrak, canavarlar (ateşçide sırt tüpü ve uyarı halesi), balonlar, parçacıklar ve ateşler
  (`drawParticles` sarmalanır), oyuncu (en üstte; okula girerken `drawPlayer` soldurur).
  4. sınıfta hava arka plandan hemen sonra, ön plan havası ve cevap efektleri en son çizilir (`docs/EFEKTLER.md`).
