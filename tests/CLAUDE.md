# tests/ - test ve ekran görüntüsü (tek kaynak)

Gerekenler: Git Bash, perl, cygpath, Microsoft Edge. Node gerekmez. Oyun dosyaları değişmez.

```
bash tests/calistir.sh test                      # bütün testler
bash tests/calistir.sh ses                       # müzik ve efektler (~60 sn, gerçek zaman)
bash tests/calistir.sh shot-1-school shot-9-sky  # görüntü: shot-<bölüm>-<sahne>
WS=740,360 bash tests/calistir.sh shot-4-sky     # başka pencere boyutu
TEST_OUT=/yol bash tests/calistir.sh test        # başka çıktı klasörü
```

4. sınıf: `shot4-<bölüm>-<sahne>`. Dik telefon (döndürülmüş): sona `-dik`, `WS=500,900`.
Sahneler: login, map, news, report, teacher, card, ground, tower, sky, brick, school, schoolopen, enter, bonus, burger, big, flagjump, pause, feedback, vinebrick, vinegrow, vineclimb, vinetop, vineleft, climbers, avatars, avatars5, avatar5oyun (ve `shot-1-menu`).
Varsayılan çıktı: `%TEMP%/kelime-kosusu-test`. Görüntülerde ad etiketi olabilir; projeye koyma.

## Çıktıyı okuma

Çıktı `SONUÇ: GEÇTİ` (çıkış 0) ya da nedenleriyle `SONUÇ: KALDI` (çıkış 1) ile biter; koşullar `degerlendir.pl` içindedir:

- 16 bölümün hepsi `ok`; 4. sınıf haritalarını `teacherTests` denetler (`ogretmen: ok`, `aralik` en az 5); hiçbir satırda `HATA` ya da `ISTISNA` yok.
- `gok[...]` içinde ulaşılan/toplam eşit; `tugla` satırlarında sonuç parantezdeki beklenene eşit.
- `kilitliyken okul: state=playing entering=false`; gökyüzünde canavar 0, `KAM` yok.
- Her `oyna` satırında `son=levelEnd yanlis=0 kafaVurulamayan=0`, `zaman durdu=true`, `can=10` (`CONFIG.LIVES`).
- `konsol hatalari: 0`.
- `oyna4`: 4. sınıfın 20 bölümü; `can=` 1-10. bölümde `LIVES`, `can gec` satırındaki bölümden başlayarak `LIVES_LATE`.
- `can sinifa gore`: 4. sınıf B10/B11/B20 ve 5. sınıf B11/B16 başlangıç canı ve HUD (`livesTests`).
- `dusunce donus`: çukura düşünce `RESPAWN_BACK` sn önceki yer (`geri=10.x`), can -1; ayak altı kırılınca, yakında canavar
  varken başka kayıt; kapı geride kalınca spawn (`respawnTests`; bu testte kontrol noktaları kaldırılır).
- `kontrol noktasi`: iki sınıfın her bölümünde her aşamada bir tane; gökte, zayıf zeminde, diken yanında, kenarda, bölge dışında 0;
  geçince açılır ve spawn ilerler, düşünce (gerideki kayıt geçmez) ona dönülür, spawn geri alınmaz, aşama bitince kapıya, sonra 2. aşamanınkine (`checkpointTests`).
  Görüntü: `shot-1-checkpoint` (kapalı), `shot-1-checkpoint2` (açık).
- `can kazanma`: 4 doğru 0, yanlış -1, sonra 4 doğru yine -1, 5. doğru +1 ve "+1" yazısı; can doluyken 5 doğru tavanı aşmaz, seri 0 (`streakTests`).
- `sifre`, `giris`, `rapor`, `ogretmen`, `ekran` satırları parantezdekine uyar.
- `icerik` satırları: 8 + 10 temanın ve bölümlerin hepsi `ok` (words, sentences, levels uyumu). Tek doğru cevap elle denetlenir.
- `yukseklik[4: 3: 2:]`: balonların zemine uzaklığı (satır). Çoğu 4 olmalı.
- `ates`: 4. sınıfın 20 bölümünde ateşçi var; parlar, atar (oyuncuya doğru, `Sound.shoot`), korumasızken `hasar=true`,
  korumalıyken `false/true` (can gitmez, ateş söner), duvarda söner; 5. sınıfta ve dost modda ateşçi 0.
- `zorluk`: 4. sınıfın 20 bölümünde genişlik, kelime, doldurma, cümle, çeldirici, hız, ateş payı azalmaz; bekleme artmaz;
  süre 300; `bg`/`music` tanımlı ve art arda aynı değil. 5. sınıfta `bg`/`music`/`fire` yok, süre 240.
- `ses`: her parça `ok` (9 genel + 20 bölüm parçası `lvl0..lvl19`), `farkli parca: n/n` ve n en az 29, satır sonundaki parantez beklenendir, `ayar dugmesi: false false`.
  `menu` / `theme*` satırlarının `sure` ve `rms` değeri `degerlendir.pl`deki eski imzaya eşit (5. sınıf müziği değişmedi).
  `lvl` satırında `rms=a/b/c/d` 4 yoğunluk düzeyidir (16000 Hz; 0-2 yalnız ilk dörtte bir); dördü farklı olmalı,
  `farkli yogunluk: 80/80`. `stil sayisi` en az 8, komşu bölümde aynı stil / dizi / yakın tempo 0.
  `4. sinif yogunluk` aşamaya göre 0-3, `4. sinif hiz: 1 1.08 1.15 1.25`, `yogunluk gecisi` ve `hiz gecisi` parça kesilmeden.
  Satırlar anında yazılır; süre aşılırsa çıktı yarıda kalır (`cizim suresi` satırına bak).

## Nasıl çalışır

`calistir.sh`, `index.html`'den geçici `test.html` üretir: `<base>` ve hata yakalayıcı (`__errs`) ekler,
`Engine.start`'ı `__u`/`__r` kancasına çevirir, sona `test.js`'i koyar. `test.js` kareleri elle yürütür.

- `staticTests`: satır sayısı ve uzunluk, P/F, okul alanı, kapıların aşılamaması, tuğlalı ve tuğlasız
  ulaşılabilirlik (gerçek `Player.update` ile `explore`; hamburgere vurma tuğlalı ve tuğlasız, `hamburger=sütun/kapı`), balon erişimi, gökyüzü erişimi (yalnız rapor).
- `touchTests`: `btn-jump`'a sahte PointerEvent; pointerup gelmeyen parmaktan sonra zıplama ve iki parmak (`dokunmatik ziplama` satırı).
- `sentenceSpanTests`: her bölümde Cümle Kurma balonlarının yayıldığı sütun sayısı (`cumle yakinligi` satırı: `ort` en çok 55;
  cümle rastgele olduğundan sayılar her çalıştırmada biraz değişir).
- `bubbleSpeedTests`: duran / yavaş / koşan oyuncu balonun altından zıplar (`dur ve zipla` satırı: vurdu/içinden geçti).
- `featureTests`: hamburger, küçülme, yıldız, bonus, bayrak puanı, avatar, piksel avatar (`piksel avatar: n/n`, kalanlar 0).
- `vineTests`: sarmaşık (`sarmasik` satırı): akış; iki sınıfın bütün bölümlerinde yer, vurma, tırmanma. `orta=` aşama içindeki yüzde.
- `brickTests`: tuğla yalnız alttan kırılır. `lockedTest`: kilitli okul, kamera, gökte canavar yok.
- `gradeTests`: girişler, duraklatta çıkış, şifre, ayrı kayıt, rapor. `teacherTests`: Müzeyyen Hoca; ayrıca 4. sınıfın
  20 haritasında (uzatılmış 17-20 dahil) kapı, okul (tuğlalı / tuğlasız / büyük), balon, gök, hamburger erişimi. `screenTests`: döndürme.
- `cloudTests`: `tests/sunucu.js` ile gerçek `api/kayit.js` ve bellekte Redis (`sunucu`, `istemci` satırları).
- `deviceTests`: ad başına 2 cihaz ve cihaz başına 2 ad; 3. cihaz / 3. adın girişi ve eşitlemesi, raporda "Cihaz" sütunu,
  "ayrıca", "Cihazları sil" (`cihaz sunucu`, `cihaz istemci`).
- `wait(n)` gerçek süre değil, n adımlık söz zinciridir. Sunucuya giden istek sayısı artarsa bekleme yetmeyebilir;
  sunucuya giden adımlarda `wait(200)` kullanılır.
- `newsTests`: yenilikler kartı (`yenilikler` satırı): haritada yok, bölüme girince `news` durumu ve süre durur, Tamam öğrenci başına saklar,
  başka öğrenciye ve daha yeni yenilikte yine açılır, `sinif` süzgeci. `step` açık kartı kapatır. Görüntü: `shot-1-news`.
- `readTests`: okuma desteği (`okuma destegi` satırı), sahte `speechSynthesis` ile (`fakeSpeech`, okunanlar `metin@hız`, `endSpeech` bitirir):
  telaffuz öncesi normal + yavaş, okurken mikrofon açılmaz, 🔊 / 🐢 düğmeleri, HUD hedef kutusuna tıklama, ses kapalı ve speechSynthesis yokken sessizlik.
- `fightTests`: Kelime Canavarı (`kelime canavari` satırı). Görüntü sahneleri: `shot4-1-fight`, `fightsel`, `fightmap`.
- `fireTests`: 1. bölüm dünyasında elle konan ateşçi (`Ates.makeShooter`) ile `world.update`; duvar için küçük harita (`ates` satırı).
- `difficultyTests`: `Grades.get(4).levels` alanları bölümden bölüme (`zorluk` satırı).
- `hocaTests`: Müzeyyen Hoca girişi ve 30 can, öneri sekmesi (sunucu, gönderme, raporda sekme), günlük süre birleştirme ve sınırı
  (`gunluk birlestir`, `hoca sunucu`, `hoca istemci`, `gunluk sure` satırları; parantezdeki ya da `degerlendir.pl`deki değerler).
- `reviewTests`: yanlış kelime kaydı ve tekrarı, düşme sayısı, rapor sütunları, eski kayıt (`yanlis kelime` satırı: `hedef=n/n`
  hedef sayısı değişmedi), birleştirme ve 30 kelime sınırı (`yanlis birlestir`). Değerler `degerlendir.pl`dedir.
- `playLevel`: her bölümü uçtan uca oynar, okula girer.

## Sınamadıkları

Canavar çarpışması (listeler ve `w.shots` boşaltılır; ateş yalnız `fireTests`te), UI ekranlarının görünümü, gerçek telefonda yatay kilit, kulakla dinleme ve sesli okuma,
gerçek dokunmatik (yalnız `btn-jump` sahte olaylarla), mobil yerleşim. Hareketli platform ve çöken blok `explore`'da durağandır.

## Tuzaklar

- `index.html` içindeki `<head>`, `<script src="js/bulut.js"></script>` ya da `<script src="js/game.js"></script>` yazımı değişirse düzenek bozulur.
- 27 satır ve 12 gök satırı (+ `lv.vine.extra`) `test.js`'te elle yazılıdır; `SKY_ROWS` değişirse güncelle.
