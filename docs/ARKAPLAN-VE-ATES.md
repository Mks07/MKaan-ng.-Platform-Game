# Arka plan sahneleri ve ateş atan canavarlar (4. sınıf)

Kod: `js/arkaplan.js` (`Arkaplan`), `js/ates.js` (`Ates`). İmzalar: `CONTRACT.md`. Bölüm alanlarının (`bg`, `fire`) değerleri
ve sabitler: `docs/HARITA-VE-FIZIK.md`. Gerekçe: `docs/gelistirmeler/0042-4-sinif-cesitlilik-ates-zorluk.md`.

İkisi de yalnız 4. sınıfta çalışır: `buildLevels4` bölüme `bg` ve `fire` yazar; 5. sınıf bölümlerinde bu alanlar yoktur ve
sarmalanan işlevler eskisi gibi davranır. Yükleme: `js/teacher.js` -> `js/arkaplan.js` -> `js/ates.js` -> `js/vine.js`.

## Arka plan sahneleri (`js/arkaplan.js`)

`volkan` ve `uzay` yalnız Kelime Canavarı dövüşündedir (`Arkaplan.dovus`); `Arkaplan.sahneler` bölümlerin 8 sahnesidir. Dövüş, sahneyi
dünya olmadan `Arkaplan.ciz` ile çizer (`ust`: manzara bu kadar yukarı kayar).

- `World.prototype.drawBackground` sarmalanır. `level.bg` yoksa ya da tanınmazsa eski çizim (`baseDrawBackground`) çalışır;
  sahne kurulurken hata olursa da eskisine döner.
- 8 sahne (`SCENES`): `orman`, `sehir`, `bulut`, `deniz`, `col`, `kar`, `gunbatimi`, `gece`. Bölümlere haritadaki sırayla verilir
  (`grades.js` `BGS[p % 8]`, p = `order - 1`; zor bölümler de sıraya girer). Aynı sahne 8 bölümde bir gelir.
- Bölümün müziği ve ortam sesi sahneden gelir (orman macera + kuş, çöl western + rüzgâr, deniz dalga + martı ...):
  `docs/SES-VE-MUZIK.md`, "Stiller" ve "Ortam sesi". `Music.sahneler` bu listeyle aynı sırada olmalıdır.
- Sahne: `sky` (gökyüzü renk durakları), `sun` (güneş ya da ay), `floats` (yüzen bulut, ada, kuş, tekne), `steps`
  (katman şeritleri ve kare başı efektler `fx`, çizim sırasıyla), isteğe bağlı `pre` (ör. gece yıldızları).
- Paralaks eski mantıktadır: yatay `camera.x x k`, dikey `(maxCameraY - camera.y) x f`; uzak katman az, yakın katman çok kayar.
- Durağan katmanlar sahne başına bir kez ekran dışı canvas'a çizilir (`makeCanvas`), her karede `drawImage` ile yan yana
  döşenir; dikiş görünmesin diye aygıt pikseline oturtulur. Önbellek yalnız geçerli sahneyi tutar; anahtar sahne adı +
  ölçek (`Engine.dpr`, en çok 2). `Arkaplan.temizle()` önbelleği boşaltır.
- Rastgelelik tohumludur (sahne adından): sahne her açılışta aynı görünür.
- Görseller kodla çizilir; hazır görsel yoktur. Oyun alanı (karolar, balonlar) okunaklı kalsın diye renkler yumuşaktır.

## Ateş atan canavarlar (`js/ates.js`)

**Kim ateşçi olur (`populateMonsters` sarmalanır):** bölümde `level.fire` varsa ve canavarlar dost değilse, yerdeki
canavarlar (yürüyen / koşan `Enemy` ve zıplayan `hop`; uçan ve hayalet olmaz, `canShoot`) arasından
`round(sayı x fire.share)` tanesi (en az 1) rastgele seçilir (`makeShooter`). İlk bekleme `fire.cooldown`'ın 0,4-1,2 katıdır
(hepsi birden atmasın). Canavar sayısı değişmez.

**Ne zaman atar (`updateFire`, `World.update`'ten sonra):**
- Bekleme (`fireCd`) bitince, oyuncu yatayda 9, dikeyde 2 karo içindeyse ve canavar ekranda görünüyorsa `FIRE_WARN` süresince
  uyarır (`fireWarn`), sonra oyuncuya doğru ateş eder (`fireFrom`, `Sound.shoot`). Yeni bekleme `fire.cooldown`'ın 0,85-1,15 katı.
- Aynı anda en çok `FIRE_MAX` ateş. Ezilen ya da ölen canavar atmaz. Okula girerken (`world.entering`) yeni uyarı başlamaz.

**Ateş (`Shot`):** `FIRE_SPEED` ile yatay gider, hafif dalgalanır; önü katı karoya (`isSolid`) değince ya da `FIRE_LIFE`
dolunca söner (kısa halka). Oyuncuya değince söner; oyuncu dokunulmaz değilse `takeHit`: `player.hurt` -> `updatePlaying`
-> `loseLife` (can -1, büyükse küçülür, `INVULN`). Ateş yıldız düşürmez. Ezilemez, tuğla kırmaz.

**Hasar yok:** okula girerken; duraklatmada ve kartlar açıkken dünya güncellenmez. Düşüp yeniden doğunca
(`respawnPlayer`) uçan ateşler silinir. Ateşler `world.shots` içindedir.

**Görünüm:** ateşçinin sırtında eğik mor tüp ve ucunda mor köz; uyarıda köz büyüyüp turuncu olur, canavarın çevresinde
turuncu hale yanıp söner (`drawMark`, `Enemy` / `Monster` `draw` sarmalanır). Ateş: dönen mor dört uçlu yıldız, turuncu
orta, arkasında noktalı iz. Ateşler `drawParticles` sarmalanarak parçacıklardan sonra, oyuncudan önce çizilir.

## Tuzaklar

- 5. sınıf bölümüne `bg` ya da `fire` koymak 5. sınıfı da değiştirir.
- Yeni sahne: `SCENES`'e ekle ve `BGS` listesine adını yaz; ad yalnız birinde olursa bölüm eski arka planı çizer.
  `js/music.js` içindeki `SCENES`, `SCENE_STYLE`, `AMB` de aynı adı almalıdır (`docs/SES-VE-MUZIK.md`).
  Havası `js/efekt.js` `HAVA` tablosunda ve `havaArka` içindedir (`docs/EFEKTLER.md`); yoksa sahne havasız çizilir.
- Ateş menzili ve boyutu (`RANGE_X`, `RANGE_Y`, `SIZE`) dosya içi sabittir, `CONFIG`'te değildir.
