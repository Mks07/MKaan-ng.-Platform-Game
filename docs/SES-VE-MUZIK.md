# Ses ve müzik

Hazır ses dosyası yok; hepsi WebAudio ile üretilir. İmzalar: `CONTRACT.md`. Test: `bash tests/calistir.sh ses`.

## Katmanlar

```
Sound (js/audio.js): AudioContext, ana ses düzeyi, efektler, sesli okuma
  Sound.output(create) -> { ctx, master }   (create === false: bağlam yoksa oluşturmaz)
Music (js/music.js): aynı bağlama kendi ses düğümüyle bağlanır
Game.syncMusic: her adımda duruma göre parçayı ister
```

Tarayıcı sesi ilk etkileşimden sonra açar (`Sound.unlock`); müzik o ana kadar sessizce bekler.

## Efektler

| Efekt | Ne zaman |
|---|---|
| `jump`, `land` | zıplama; hızlı düşüşten sonra yere inme (`player.landed`) |
| `brick`, `stomp`, `crumble` | tuğla kırma; canavar ezme; çöken bloğa ilk basış (`player.crumbled`) |
| `correct`, `wrong` | balon seçimi |
| `hurt`, `fall` | canavar/diken hasarı; çukura düşme |
| `gate` | aşama bitip kapı açılınca |
| `school` | okula giriş sahnesi başında (zil) |
| `grow`, `shrink` | hamburgerle büyüme; can kaybında küçülme |
| `collect`, `flag` | gökyüzü yıldızı; bayrağa değme |
| `win`, `star(i)` | bölüm sonu; kazanılan her yıldız için gecikmeli |
| `lose`, `tick`, `click` | oyun bitti; son 10 saniyede her saniye; arayüz |
| `shoot` | canavar ateş atınca (4. sınıf, `js/ates.js` `fireFrom`) |

## Müzik

- 34 parça: `menu`, `theme0`-`theme7` (5. sınıf, bölüm çifti sırasıyla; `Music.trackFor`) ve `lvl0`-`lvl24`
  (4. sınıf, haritadaki her bölümün kendi parçası, zor bölümler dahil; bölümün `music` alanı `"lvl" + sıra`).
- İki üretim yolu vardır:
  - `composeClassic` (`menu`, `theme*`): sekizlik ızgara, `TRACKS` kök, dizi, tempo, tohum, akor; ortak bas, kırık akor,
    hafif vurmalı. Yoğunluk yoktur. Bu parçalar değiştirilmez; ses testi süre ve imzalarını sabit değerle karşılaştırır.
  - `composeStyle` (`lvl*`): on altılık ızgara, bölümün stili (`STYLES`), yoğunluk düzeyi (0-3). Önbellek `ad|düzey`.
- `compose(ad, düzey)` ikisinden birini seçer. Her ikisi de tohuma göre 16 ölçülük ezgi (A A' B A) üretir: her açılışta
  aynıdır, özgündür. Var olan ezgi kopyalanmaz.
- Diziler (`MODES`): `major`, `lydian`, `mixo`, `dorian`, `penta`, `aeolian`, `harmMinor`, `pentaMinor`, `blues`.
  Hepsi 7 basamaklıdır (pentatoniklerde basamak yinelenir), oktav hesabı değişmesin diye. `pentaMinor` ve `blues`
  parçalarında bas ve eşlik ayrı diziden çalar (`HARM`: `aeolian`, `mixo`).

### Stiller (yalnız 4. sınıf)

Stil bölümün sahnesinden gelir (`SCENE_STYLE`): müzik manzarayla aynı konsepttedir. `SCENES` `grades.js` `BGS` ile aynı sıradadır;
p. bölümün sahnesi ve stili `SCENES[p % 8]`'inkidir (`docs/ARKAPLAN-VE-ATES.md`).
Her stilde: ezgi ritimleri (sonuncusu cümle sonu), bas kalıbı, eşlik kalıbı, davul kalıbı, dalga biçimleri
(ezgi, eşlik, bas, kontrmelodi), swing oranı (0,5 düz, 0,67 üçleme sekizlik).

| Sahne | Stil | Ölçü / swing | Tanıtan öğe |
|---|---|---|---|
| `orman` | `macera` | 4/4 düz | yükselen noktalı ezgi, sekizlik oktav bas, 3-3-2 akor vuruşu |
| `sehir` | `funk` | 4/4 hafif swing (0,6) | oktav sıçrayan senkoplu bas, kısa yedili akor, açık zil |
| `bulut` | `hava` | 4/4 düz | havadar ezgi, arp gibi yayılan eşlik, hafif davul |
| `deniz` | `dalga` | 4/4 üçleme (0,67, 6/8 hissi) | sinüs ezgi, beşik gibi sallanan kırık akor |
| `col` | `western` | 4/4 düz | dörtnala (`GALLOP`: "da-da-dum") bas ve zil, ıslık gibi sinüs ezgi, "bum-çak" akor |
| `kar` | `kis` | 3/4 düz (vals) | çan tınılı ezgi (`bell`), 2 ve 3'te tek tek akor sesleri, kızak zili gibi zil |
| `gunbatimi` | `latin` | 4/4 düz | 3-2 clave (her düzeyde), tumbao bas, montuno eşlik |
| `gece` | `gizem` | 4/4 düz | seyrek ezgi, uzun bas, yumuşak eşlik, ara on altılıklarda zil |

- `bell` dalgası: ses bağlamı başına bir kez kurulan `PeriodicWave` (temel + 3., 4. ve 6. kısmi; `bellWave`), tek osilatör,
  hızlı atak ve 0,3-0,9 sn sönüm.
- `LVL` tablosu (25 satır) bölüme tempo (86-156), dizi, kök ve akor dizisi (`PROGS`, 9 dizi; 8. "kır" I-IV-I-V) verir; tohum
  `211 + p x 37`. Komşu bölümlerde stil ve dizi aynı değildir, tempo en az 12 farklıdır. Aynı sahne 8 bölümde bir döner ve her
  dönüşünde başka dizi, kök ve genelde 6-8 bpm daha hızlı tempoyla gelir. Tablonun kendisi `js/music.js` içindedir.

### Ortam sesi (yalnız 4. sınıf)

`lvl*` parçasının `amb` alanı (sahne adı) varsa parçayla birlikte ortam sesi çalar (`ambStart` `tick`'te parça başlarken, 2 sn'de açılır;
`halt` ile `ambStop`). Müziğin altında, kendi kazancıyla (`amb.bus`) ana çıkışa bağlanır; okuma sırasında (`duck`) 0,25'e kısılır.

| Sahne | Sürekli katman | Olay sesi (aralık) |
|---|---|---|
| `orman` | yaprak hışırtısı (yüksek geçiren gürültü) | kuş cıvıltısı (1,8-5 sn) |
| `sehir` | 240 Hz uzak uğultu | uzak korna (9-18 sn) |
| `bulut` | esinti (bant geçiren) | - |
| `deniz` | dalga: 6-9 sn'de kabarıp çekilen gürültü | martı (7-14 sn) |
| `col` | rüzgâr (bant geçiren, güçlü) | - |
| `kar` | dar, hafif rüzgâr | - |
| `gunbatimi` | yok | - |
| `gece` | - | cırcır böceği (0,8-1,05 sn) |

- Sürekli katman 4 düğümdür: paylaşılan tohumlu 4 sn pembe gürültü tamponu (`noiseBuffer`, bağlam başına bir kez, `ac.__kkNoise`)
  -> `BiquadFilter` -> kazanç -> `amb.bus`. LFO düğümü yoktur; rüzgâr ve dalga değişimi `ambTick`'in önceden zamanladığı kazanç ve
  frekans rampalarıdır.
- Olay sesleri (`AMB_EVENTS`) lookahead içinde seyrek zamanlanır: kuş, martı, cırcır 2, korna 3 düğüm. Eşzamanlı en çok 7 düğüm.
- Düzey: ortamın en yüksek rms'i (0,0079) müziğin en kısığının (0,0245) yarısından azdır (ses testi `ortam duzeyi`).
- `renderTo` ortam sesi yazmaz; test için `ortamTo` ayrı yazar. `menu`, `theme*` ve 5. sınıfta ortam sesi yoktur.

### Yoğunluk

| Düzey | Ne zaman (`syncMusic`) | Eklenen |
|---|---|---|
| 0 | 1. aşama | ezgi, sade bas (yarım ölçü), eşlik, hafif davul (`k0`), clave |
| 1 | 2. aşama | sekizlik zil, tam bas kalıbı, davul kalıbı |
| 2 | 3. aşama | on altılık zil (ya da stilin kalıbı), trampet, kontrmelodi |
| 3 | aşamalar bitti, okula koşu (`run.allFound`) | her 4 ölçüde dolgu ve zil vuruşu, dolu davul (`k3`, açık zil) |

- Davul sesleri (`kick`, `snare`, `hat`, `ohat`, `crash`, `clave`) ses bağlamı başına bir kez kodla üretilen kısa
  tamponlardır (`drumBuffers`): tohumlu beyaz gürültü, zarf ve ses düzeyi tamponun içindedir. Her vuruş tek düğümdür
  (filtre ve kazanç düğümü yok), eski telefonlar için. Ezgi, bas, eşlik ve kontrmelodi osilatör + kazançtır (`playStyled`).
- Swing, olay zamanına vuruş içindeki konuma göre eklenen kaymadır (`swingShift`); ızgara değişmez.

### Çalma

- `tick` notaları biraz önceden planlar (`LOOKAHEAD`). `Music.play(ad, hız, yoğunluk)` aynı parça için kesmeden sürer;
  `null` susturur.
- Yoğunluk değişince parça durmaz: bir sonraki ölçü başında yeni düzeyin olay dizisine geçilir, yeri o anki adımdan
  bulunur. Düzeylerin hepsi aynı uzunluktadır.
- Hız değişimi yumuşaktır: çalan hız (`playing.tp`) her `tick`te hedefe %20 yaklaşır (yaklaşık 1-1,5 sn).
- Duruma göre (`syncMusic`):
  - 4. sınıf (bölümün `music` alanı var ve `Music.has` tanıyor): o parça; yoğunluk `run.allFound` ise 3, değilse
    `run.phase` (0-2). Hız kalan süreye göre kademeli: kalan / süre <= 0,5 ise 1,08; <= 0,25 ise 1,15; son 30 saniyede 1,25.
    Süresiz bölümde (Öğretmen girişi) hız 1.
  - 5. sınıf: `trackFor(Math.floor(run.index / 2))` tema parçası; süreli bölümde son 30 saniyede 1,2 kat hızlı.
  - Kelime Canavarı dövüşünde `trackFor(ünite)`, canavarın canı 30'a inince 1,2 kat hızlı.
  - Duraklatma, telaffuz, konuşma, bölüm sonu ve oyun bittide sessiz (ortam sesi de); diğer ekranlarda `menu`.
- Sesli okuma sırasında müzik kısılır (`Music.duck`); bitince açılır, bitiş olayı gelmezse süreyle açılır.
  Art arda okumada (`Sound.speakSeq`, telaffuz: normal + yavaş) süre bütün parçaların toplamıdır; kesilen eski okumanın bitişi müziği açmaz.
- Sekme gizlenince susar.

## Ayarlar

"Ses" kapalıysa müzik dahil her şey susar. "Müzik" yalnız müziği kapatır; anahtar `kelimeKosusu.music`, ortaktır.

## Tuzaklar

- Yeni efekt: `Sound`'a ekle, `game.js` içindeki `REQUIRED.Sound` listesine ve CONTRACT'a yaz.
- Müzik ayrı `AudioContext` açmaz; hep `Sound.output(false)` kullanır.
- `menu` ve `theme*` için `composeClassic` ve `playNote` değişirse 5. sınıf müziği değişir ve ses testi kalır
  (`degerlendir.pl` içindeki eski imzalar). Yeni çeşitlilik yalnız `STYLES` / `LVL` ile eklenir.
- Ses testi parçaları çevrimdışı çizer; 4. sınıf parçaları 4 düzeyle çizilir ve 25 parça tarayıcının 60 sn'sine sığsın diye
  hepsi yalnız ilk dörtte birdir (`renderTo`'nun `until` değeri: sonrası düğüm kurmaz). Stil, parça ya da düğüm sayısı çok
  artarsa `cizim suresi` satırına bak.
- Yeni sahne: `SCENES`, `SCENE_STYLE` ve `AMB`'ye (yoksa `null`) ekle; `grades.js` `BGS` ve `Arkaplan` sahneleriyle aynı adı kullan.
  `degerlendir.pl` içindeki sahne-stil eşlemesi de güncellenir.
- Ortam sesi eski telefonlar için seyrektir; olay ya da sürekli katman eklerken eşzamanlı düğüm sayısını (`ortam` satırı `dugum=`) koru.
