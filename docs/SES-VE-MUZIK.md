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
  (4. sınıf, her bölümün kendi parçası). `TRACKS`: kök ses, dizi, tempo, tohum, akorlar; `lvl` parçalarında ayrıca
  `lead` / `pluck` dalga biçimi.
- `lvl` parçaları bir döngüyle üretilir: kök, dizi (`major`, `penta`, `mixo`, `lydian`), akor dizisi, tohum ve dalga bölüme
  göre döner; tempo 108'den 124'e çıkar. `penta` 7 basamaklı tutulur (iki basamak yinelenir), oktav hesabı değişmesin diye.
- `compose` parçanın dalga biçimlerini (`waves`) döndürür; `playNote` 6. parametreyle kullanır. Sonradan seçilen kare dalga
  sert olduğundan kısılır.
- `compose` tohuma göre 16 ölçülük ezgi (A A' B A) üretir: her açılışta aynıdır, özgündür. Var olan ezgi kopyalanmaz.
- `tick` notaları biraz önceden planlar. `Music.play(ad, hız)` aynı parça için kesmeden sürer; `null` susturur.
- Duruma göre (`syncMusic`): oyunda bölümün `music` alanı varsa ve `Music.has` tanıyorsa o parça (4. sınıf), yoksa
  `trackFor(Math.floor(run.index / 2))` tema parçası (5. sınıf); Kelime Canavarı dövüşünde `trackFor(ünite)`, canavarın canı 30'a inince 1,2 kat hızlı; süreli bölümde son 30 saniyede 1,2 kat hızlı;
  duraklatma, bölüm sonu ve oyun bittide sessiz; diğer ekranlarda `menu`.
- Sesli okuma sırasında müzik kısılır (`Music.duck`); bitince açılır, bitiş olayı gelmezse süreyle açılır.
- Sekme gizlenince susar.

## Ayarlar

"Ses" kapalıysa müzik dahil her şey susar. "Müzik" yalnız müziği kapatır; anahtar `kelimeKosusu.music`, ortaktır.

## Tuzaklar

- Yeni efekt: `Sound`'a ekle, `game.js` içindeki `REQUIRED.Sound` listesine ve CONTRACT'a yaz.
- Müzik ayrı `AudioContext` açmaz; hep `Sound.output(false)` kullanır.
