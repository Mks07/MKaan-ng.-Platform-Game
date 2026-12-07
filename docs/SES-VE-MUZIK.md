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

- 29 parça: `menu`, `theme0`-`theme7` (5. sınıf, bölüm çifti sırasıyla; `Music.trackFor`) ve `lvl0`-`lvl19`
  (4. sınıf, her bölümün kendi parçası; bölümün `music` alanı).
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

Her stilde: ezgi ritimleri (sonuncusu cümle sonu), bas kalıbı, eşlik kalıbı, davul kalıbı, dalga biçimleri
(ezgi, eşlik, bas, kontrmelodi), swing oranı (0,5 düz, 0,67 üçleme sekizlik).

| Stil | Ölçü / swing | Tanıtan öğe |
|---|---|---|
| `mars` | 4/4 düz | noktalı ezgi, bas her vuruşta kök-5'li, 2 ve 4'te akor, trampet çevirmesi |
| `balad` | 3/4 düz (vals) | uzun sinüs ezgi, ölçü başında bas, 2 ve 3'te akor |
| `chip` | 4/4 düz | on altılık arpej, oktav sıçrayan bas, kare dalga |
| `reggae` | 4/4 düz | zayıf zamanlarda kısa akor, 3. vuruşta davul (one drop), ağır tempo |
| `polka` | 4/4 düz | bas 1 ve 3, akor "pa-pa" ara sekizliklerde, hızlı |
| `swing` | 4/4 swing | yürüyen bas, Charleston akoru, ride kalıbı |
| `latin` | 4/4 düz | 3-2 clave (her düzeyde), tumbao bas, montuno eşlik |
| `rock` | 4/4 düz | sekizlik kök bas, 3-3-2 güç akoru (testere dalga), gürültü trampet |
| `blues` | 4/4 swing | boogie bas (kök-3-5-6-b7), blues dizisi |
| `disko` | 4/4 düz | her vuruşta davul, açık zil ara sekizliklerde, oktav bas |

`LVL` tablosu bölümlere stil, tempo (88-150), dizi, kök ve akor dizisi (`PROGS`) verir. Komşu bölümlerde stil ve dizi
aynı değildir, tempo en az 12 farklıdır; sonraki bölümler biraz daha hızlıdır. Tablonun kendisi `js/music.js` içindedir.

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
    Süresiz bölümde (Müzeyyen Hoca) hız 1.
  - 5. sınıf: `trackFor(Math.floor(run.index / 2))` tema parçası; süreli bölümde son 30 saniyede 1,2 kat hızlı.
  - Kelime Canavarı dövüşünde `trackFor(ünite)`, canavarın canı 30'a inince 1,2 kat hızlı.
  - Duraklatma, telaffuz, bölüm sonu ve oyun bittide sessiz; diğer ekranlarda `menu`.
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
- Ses testi parçaları çevrimdışı çizer; 4. sınıf parçaları 4 düzeyle çizildiğinden süre uzundur (tarayıcı 60 sn açık
  kalır). Stil ya da düğüm sayısı çok artarsa `cizim suresi` satırına bak.
