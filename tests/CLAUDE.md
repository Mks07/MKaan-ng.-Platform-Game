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
Sahneler: login, map, news, report (`-cok`: 24 öğrenci; 3: tablo aşağı kaydırılmış), teacher, card, talk, talklisten, ground, tower, sky, brick, school, schoolopen, enter, bonus, burger, big, flagjump, pause, feedback, vinebrick, vinegrow, vineclimb, vinetop, vineleft, climbers, avatars, avatars5, avatar5oyun (ve `shot-1-menu`).
Efekt sahneleri: `settings`, `shot4-1-senlik`, `shot4-1-levelend`, `shot4-1-dans`; hava: `shot4-1-ground` .. `shot4-8-ground`.
Kıyafet ve hayvan sahneleri (hepsi `shot4-1-...`, ad etiketi "Deneme"): `kiyafet` / `kiyafetkus` (eşya x duruş; insan, kuş), `kiyafetbuyuk` (yakından, etiketli),
`kiyafettirman` (arkadan), `kiyafetdans`, `hayvanlar` (tür x duruş), `hayvan` (oyun içi), `yardim`, `yardimuzak` (balon ekran dışında), `yardimcumle`.
Dolap sahneleri (`shot4-1-...`, ad "Deneme"): `dolap` (34 yıldız, giyili), `dolapson` (75 yıldız, listenin sonu), `levelendyeni` (bölüm sonunda "Yeni: scarf"). "Dolabım" düğmeli harita: `fightmap`.
Varsayılan çıktı: `%TEMP%/kelime-kosusu-test`. Görüntülerde ad etiketi olabilir; projeye koyma.

## Çıktıyı okuma

Çıktı `SONUÇ: GEÇTİ` (çıkış 0) ya da nedenleriyle `SONUÇ: KALDI` (çıkış 1) ile biter; koşullar `degerlendir.pl` içindedir:

- 16 bölümün hepsi `ok`; 4. sınıf haritalarını `teacherTests` denetler (`ogretmen: ok`, `aralik` en az 5); hiçbir satırda `HATA` ya da `ISTISNA` yok.
- `gok[...]` içinde ulaşılan/toplam eşit; `tugla` satırlarında sonuç parantezdeki beklenene eşit.
- `kilitliyken okul: state=playing entering=false`; gökyüzünde canavar 0, `KAM` yok.
- Her `oyna` satırında `son=levelEnd yanlis=0 kafaVurulamayan=0`, `zaman durdu=true`, `can=10` (`CONFIG.LIVES`).
- `konsol hatalari: 0`.
- `oyna4`: 4. sınıfın 25 bölümü (`oyna4 B1`..`B20`, `BZ1`..`BZ5`); `can=` `can gec` satırındaki `orta` bölümünden önce `LIVES`, ondan `LIVES_MID`,
  ilk bölümünden başlayarak `LIVES_LATE`; `BZk` bölüm 2k + 1'in canını alır.
- `oyna4 hayvan`: aynı 25 bölüm kıyafet ve dönüşümlü hayvanla (`oynaHayvan`), arada çizilerek; sondaki `hayvan=tür/true`: hayvan ve kıyafet bölüm sonunda hâlâ yerinde.
  Çizimi ya da güncellemesi hata veren hayvanı oyun kaldırır (`world.hayvan = null`): satır `hayvan=yok` olur.
- `can sinifa gore`: 4. sınıf B4/B5/B10/B11/B20/BZ2/BZ5 ve 5. sınıf B11/B16 başlangıç canı ve HUD (`livesTests`).
- `zor bolum` (`hardLevelTests`): eski kayıt kapanmaz (`eski=`), 2. bölüm geçilince Z1 açılır ama 3 açılmaz, "Sonraki" sırası `1>2>Z1>3`,
  `acilan=2,2,3` (zor bölüm `unlocked`'ı 22 değil 3 yapar), Z5 ve 11, `setLevelResult`'un `unlockTo` biçimleri (`kayit=2,2,3,3`),
  haritada 25 kart / 5 ⭐. Bu satır `unlockTo` unutulursa `unlocked`'ın kalıcı olarak 22-26'ya çıkmasını yakalar.
- `konusma icerik` (her ünitede en az 4, toplam en az 40 soru; `say` kalıba uyar, `wrong` uymaz), `konusma eslesme`, `konusma normal`
  (normalleştirme ve a/an), `konusma akis`, `konusma kayit` (dinleyerek geçme, `konus` kaydı ve birleştirme), `konusma sunucu`
  (`talkTests`, `talkServerTest`; beklenen değerler `degerlendir.pl`). `telaffuz akis` artık `bitti=talk/...` (telaffuzdan sonra konuşma) bekler.
- `dusunce donus`: çukura düşünce `RESPAWN_BACK` sn önceki yer (`geri=10.x`), can -1; ayak altı kırılınca, yakında canavar
  varken başka kayıt; kapı geride kalınca spawn (`respawnTests`; bu testte kontrol noktaları kaldırılır).
- `kontrol noktasi`: iki sınıfın her bölümünde her aşamada bir tane; gökte, zayıf zeminde, diken yanında, kenarda, bölge dışında 0;
  geçince açılır ve spawn ilerler, düşünce (gerideki kayıt geçmez) ona dönülür, spawn geri alınmaz, aşama bitince kapıya, sonra 2. aşamanınkine (`checkpointTests`).
  Görüntü: `shot-1-checkpoint` (kapalı), `shot-1-checkpoint2` (açık).
- `can kazanma`: 4 doğru 0, yanlış -1, sonra 4 doğru yine -1, 5. doğru +1 ve "+1" yazısı; can doluyken 5 doğru tavanı aşmaz, seri 0 (`streakTests`).
- `sifre`, `giris`, `rapor`, `ogretmen`, `ekran` satırları parantezdekine uyar.
- `icerik` satırları: 8 + 10 temanın ve bölümlerin hepsi `ok` (words, sentences, levels uyumu). Tek doğru cevap elle denetlenir.
- `yukseklik[4: 3: 2:]`: balonların zemine uzaklığı (satır). Çoğu 4 olmalı.
- `ates`: 4. sınıfın 25 bölümünde ateşçi var; parlar, atar (oyuncuya doğru, `Sound.shoot`), korumasızken `hasar=true`,
  korumalıyken `false/true` (can gitmez, ateş söner), duvarda söner; 5. sınıfta ve dost modda ateşçi 0.
- `zorluk`: 4. sınıfın 25 bölümü (`zor=5`, `sira=1,2,Z1,3,...`); normal bölümlerde genişlik, kelime, doldurma, cümle, çeldirici, hız, ateş payı
  azalmaz, bekleme artmaz; süre dakika listesi haritadaki sırayla (`sure=5,5,5,5,5,9,...,24`; zor bölüm sonraki normalin süresi, `time4`);
  `telaffuz=2,3,...,10` (`speechCount`), `konusma=1x7,2x7,3x11` (`talkCount`); `bg`/`music` tanımlı ve art arda aynı değil, `parca=25`.
  5. sınıfta `bg`/`music`/`fire` yok, süre 240.
- `ses`: her parça `ok` (9 genel + 25 bölüm parçası `lvl0..lvl24`), `farkli parca: n/n` ve n en az 34, satır sonundaki parantez beklenendir, `ayar dugmesi: false false`.
  `menu` / `theme*` satırlarının `sure` ve `rms` değeri `degerlendir.pl`deki eski imzaya eşit (5. sınıf müziği değişmedi).
  `lvl` satırı `stil=` ve `amb=` (sahne) taşır; stil sahneye uymalı (25/25). `rms=a/b/c/d` 4 yoğunluk düzeyidir (16000 Hz; dördü de
  yalnız ilk dörtte bir, `renderTo` `until`); dördü farklı olmalı, `farkli yogunluk: 100/100`. `stil sayisi` en az 8, komşu bölümde aynı stil / dizi / yakın tempo 0.
  `ortam cizimi (rms/olay/dugum)`: her sahne 12 sn çevrimdışı; `ortam duzeyi: ... altinda=true` (ortam müziğin en kısığının yarısından az);
  `ortam: sahne=8 uyum=25/25 basladi=true degisti=true kisik=true gece=true dugum=4..9 durdu=true tema=null gizli=true/true muzik kapali=true ses kapali=true`.
  `4. sinif yogunluk` aşamaya göre 0-3, `4. sinif hiz: 1 1.08 1.15 1.25 sure=300` (`startLevel(4)`: haritadaki 5. kart, B4), `yogunluk gecisi` ve `hiz gecisi` parça kesilmeden.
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
  25 haritasında (uzatılmış 17-20 ve zor bölümler dahil) kapı, okul (tuğlalı / tuğlasız / büyük), balon, gök, hamburger erişimi. `screenTests`: döndürme.
- `cloudTests`: `tests/sunucu.js` ile gerçek `api/kayit.js` ve bellekte Redis (`sunucu`, `istemci` satırları).
- `deviceTests`: ad başına 2 cihaz ve cihaz başına 2 ad; 3. cihaz / 3. adın girişi ve eşitlemesi, raporda "Cihaz" sütunu,
  "ayrıca", "Cihazları sil" (`cihaz sunucu`, `cihaz istemci`).
- `wait(n)` gerçek süre değil, n adımlık söz zinciridir. Sunucuya giden istek sayısı artarsa bekleme yetmeyebilir;
  sunucuya giden adımlarda `wait(200)` kullanılır.
- `newsTests`: yenilikler kartı (`yenilikler` satırı): haritada yok, bölüme girince `news` durumu ve süre durur, Tamam öğrenci başına saklar,
  başka öğrenciye ve daha yeni yenilikte yine açılır, `sinif` süzgeci. `step` açık kartı kapatır. Görüntü: `shot-1-news`.
- `readTests`: okuma desteği (`okuma destegi` satırı), sahte `speechSynthesis` ile (`fakeSpeech`, okunanlar `metin@hız`, `endSpeech` bitirir):
  telaffuz öncesi normal + yavaş, okurken mikrofon açılmaz, 🔊 / 🐢 düğmeleri, HUD hedef kutusuna tıklama, ses kapalı ve speechSynthesis yokken sessizlik.
- `devamTests` (uydurma ad): `devam` kayıt, rozet, soru kartı, devam (kapı, can, süre, puan, yanlış, geride kalanlar), oyun bitti; `devam sonu` telaffuz,
  telaffuzsuz okul, bitirme ve baştan başlama siler, çıkış korur, 5. sınıfta yok; `devam birlestir`; `devam sunucu` (gerçek `api/kayit.js`).
  Beklenen satırlar `degerlendir.pl`de tam metindir. Görüntü: `shot4-3-devam` (soru kartı), `shot4-1-devambitti`, `shot4-1-map` (rozet).
- `cumleYeriTest` (`cumle yeri`): uygun yer yokken balonlar haritadaki yerinde, üst üste gelen 0.
- `soruTurleriTests`: `soru turleri` 25 bölüm x 3 tur: izinli tür, balon dili, resim koşulu, kutunun cevabı göstermemesi, harf sayısı;
  `dinle sorusu` (sahte ses): okuma, dokununca yineleme, cevapla art arda, ses kapanınca yazılıya dönüş; `harf topla`: yinelenen harf, puan ve seri bir kez,
  yanlış harf. Görüntü: `shot4-N-resim`, `shot4-N-dinle` (N en az 2), `shot4-N-harf` (N en az 3; N haritadaki sıra).
- `sokakTests`: Sokak Kahramanı. `tur=ok/40` 20 kurulumda hedef tek ve renkli turlarda aynı eşyadan iki; `yanlis1/2=can/hata`; `saldiri=yerde/zıplarken` kaybedilen can.
  `hamle=` patronun saldırılarında giden can: dalga (duran, zıplayan), uçuş (duran, kaçan), nota (duran, zıplayan). `sokak oyuncu` basit oyuncunun süresi ve kaybı.
  `tekme butonu=` 🦶 ve 👊 görünür; `hareket=` art arda yumruk, tekme, karışık, havada tekme, havada yumruk, koşarken tekme; `kaldir=` yumruk3 doğru kişiyi
  havaya kaldırır, yere düşünce kalkar; `yere=` rakibin tekmesi: giden can / yerdeyken kımıldamaz / kalktı; `birlikte=` 3 ve 4 kişilik turda en çok saldıran.
  Görüntü: `shot4-N-sokak` (N. tur), `sokakyanlis`, `sokakintro`, `sokakbaslik` (N. kısım), `sokakpark` (N. tur), `sokakmarket` (2: yanlış), `sokakpatron` (1-6), `sokakhareket` (1-8 kahramanın vuruşları, 9 yere düştü, 10 rakip havada ve yenildi).
- `kardesTests`: Kayıp Kardeş (uydurma ad `DENEME KARDES`; `tohumla` ve `KardesSoru.rnd` ile belirlenimli; `Kardes._calm`, `_git`, `_kart`, `_cevapla`, `_dusmanKur` ile ışınlar,
  kartların bir kısmını gerçek girdiyle ◀▶ / 👊 cevaplar). Satırların hepsi `kardes ...` ile başlar, beklenen değerler `degerlendir.pl`de tam metindir:
  - `kardes harita B1`..`B6`: `KardesHarita.dogrula` sayaçları (harita değişirse `degerlendir.pl`deki `%kh` de değişir); `oyun=ok` `Kardes.start`'ın kurduğu dünya sayaçlarla aynı.
  - `giris` 5. sınıfta düğme yok, seçim 6 kart ve kilitler, anlatım, başlangıç can/MP, ⬇ ve ✨ düğmesi; `fizik` zıplama kata yetmez, merdiven yukarı / tepe / aşağı, delikten düşme;
    `gizlilik` uyuyan uyanmaz, görüş `supheli>fark`, saklanma `kayip`, sonra devriye, saklıyken hasar 0; `dovus` önden / arkadan / uyuklayana / uyuyana hasar, kelime kartı, altın.
  - `buyu=` kalkan (hasar/MP), dalga (hasar/değen/MP), ateş, MP yetmez, hayalet (yumruk 1/3); `iksir` kırmızı, mavi, boş, dolu, HUD'a dokunma (`Kardes.tap`).
  - `sandik` soru türleri, yanlışta kapalı ve yeni soru, doğruda içerik; `dukkan` anahtarsız / anahtarla, fiyatlar, satın alma, yetmeyen altın, çıkış; `ates` hasar, dokunulmazlık, kalkan;
    `rehber` oyun durur, Tamam, Geç, bir kez, 5. tetikleyicide dalga halkası; `yeniden` yenilince "Tekrar dene" son fenerden; `kapi` harf dizme ve bölüm sonu; `goz` (2. bölüm) yanlış / ikinci soru / doğru / can 1'in altına inmez.
  - `patron` (2. bölüm) kalkan, küreler, yorgunluk, süre, bitiş; `kurtar` (6. bölüm) kafes, Minik, başlık; `kayit` kayıt, birleştirme, `sanitize`, rapor hücresi, CSV iki sütun, gerçek `api/kayit.js`;
    `ogretmen` hepsi açık, can gitmez; `kardes sonrasi canavar`: Kelime Canavarı'nda ⬇ ve 🦶 gizli.
  Görüntü (ad "Deneme", kayıt çekimden sonra silinir): `shot4-N-kardessec` (ilk N-1 bölüm geçilmiş), `kardesintro` ve `kardes` (N. bölüm), `kardesmerdiven`, `kardessaklan`, `kardesgizli`,
  `kardessandik`, `kardesdinle`, `kardesdukkan`, `kardesharf`, `kardesrehber`, `kardesgoz` (N en az 2), `kardesbuyu` (1 kalkan, 2 dalga, 3 ateş), `kardesates`,
  `kardespatron` (2. bölüm; 1 saldırı, 2 küreler, 3 yorgun), `kardeskurtar` (6. bölüm). Telefonda `kardessandik`, `kardesdukkan`, `kardes` 740x360 ve 640x320'de; dik: `shot4-1-kardes-dik`.
- `fightTests`: Kelime Canavarı. `kelime canavari` kurallar ve akış (`uyari=havada/basış/can/uyarı/kurulan/yerde`), `kelime canavari seviye` 10 seviyenin hedefi, manzarası,
  kaydı, `kelime canavari hoca` açık seviye. `kelime canavari oyun`: basit oyuncu her seviyeyi oynar; `3:win/90sn/-4-0` = süre, kırmızıdan giden can, sıra hatasından giden can
  (ölçü için 60 canla başlar; toplam 15'i aşıyorsa seviye öğrenciye zordur). Görüntü: `shot4-N-fight` (N. seviye), `fightintro`, `fightuyari`, `fightsel`, `fightmap`.
- `fireTests`: 1. bölüm dünyasında elle konan ateşçi (`Ates.makeShooter`) ile `world.update`; duvar için küçük harita (`ates` satırı).
- `difficultyTests`: `Grades.get(4).levels` alanları bölümden bölüme (`zorluk` satırı). `hardLevelTests`: zor bölüm kilidi ve ilerleme (`zor bolum`).
- `talkTests`: konuşma aşaması, sahte tanıyıcı ve sahte `speechSynthesis` ile (içerik, eşleştirme, akış, dinleyerek geçme, kayıt);
  `talkServerTest`: `konus` alanı gerçek `api/kayit.js`'ten geçer. Görüntü: `shot4-1-talk` (mikrofonla), `shot4-17-talklisten` (dinleyerek seçme).
- `efektTests` (`efekt` satırı): 5. sınıfta etkisiz, 8 sahnede hava bütçesi, duraklatınca donma, seri yazıları, titreme, konfeti sınırı, ayar;
  aynı tohum ve girdiyle efekt açık / kapalı 300 karede oyuncu aynı (`fizik=true`). `animTests` (`canlandirma`): iniş, toz, kırpma, el sallama, dans.
  `levelEndFxTests` (`bolum sonu`): yıldız gecikmesi, kartlar, fişek (`tuval=çizildi/atlayınca silindi`), ayar düğmesi.
  Çizimde ilerleyen durum için `step` yerine `stepR` kullanılır. Animasyonların görünümü sınanmaz.
- `kiyafetTests` (`kiyafet` satırı): katalog, yuva, 10 eşya x 8 duruş x 2 gövde tuvali değiştirir. `Kiyafet.ciz` hatayı yuttuğu için `izliTuval` çağrıları izler:
  `hata=a/b` a: tuval hatası ya da geçersiz sayı, b: yarıda kalan çizim (son işlem fill / stroke değil). Tuval özetleri yalnız aynı çalıştırmada karşılaştırılır.
- `hayvanTests` (`hayvan` satırı): takip ve platform düz haritada, gerisi 4. sınıf 1. bölümde. `yardim=1/1/1`: üç aşamada gösterilen balon testin kendi hesabıyla aynı;
  `ikinci=false`: ikinci yanlışta yardım yok; `askida`: gökyüzü / sarmaşık; `uzak`: balon ekran dışında. `false@101`: 0 olan sıradaki tür / durum kaldı.
  İki testte `fizik`, `kural` (`tohumluOyna`): aynı tohum ve girdiyle eşya var / yok 300 karede oyuncu, kamera, can, puan, süre, hata ve Math.random sırası aynı.
- `dolapTests`: Dolabım; gerçek düğmelere tıklar, uydurma adlarla (`DENEME BİR`). Sonuç satırları:
  - `dolap birlestir`: `katalog` `Birlestir` ile `Kiyafet.KATALOG` aynı 14 eşya (testte elle yazılı; yeni eşyada güncelle), `esit` aynı tarihte sıradan bağımsız, `bosaltma` hepsini çıkarma kazanır, `saat` geri kalan saat.
  - `dolap ekran`: `kilitli=14/0` 0 ve 75 yıldızda; `kilitli tik` takılmaz ve yazılmaz / yine okunur; `kapat` P ile haritaya.
  - `dolap giris`: `baska` çıkış yapılmadan öğrenci değişince, kullanıcı değiştiği anda bile önceki seçim yok; `kilitli kayit` takılmaz ama kayıttan silinmez; `bolumde` oyuncuda / hayvanda.
  - `dolap sonu`: `iki` elle iki eşya, `canavar` aynı ekranı kullanan dövüş sonunda bildirim yok, `en cok` bir bölümle açılabilen eşya sayısı,
    `sigar` 740x360 / 640x320'de üç düğme ve bildirim panelin içinde (her eşyanın adıyla; `innerWidth` / `innerHeight` geçici değişir).
  - `dovuste hayvan`: dövüşte `Hayvan.kur` ve bölüm dünyasının çizimi çağrılmaz, `Game.run` null.
- `dolapServerTest` (`dolap sunucu`): gerçek `api/kayit.js`; öteki cihaz kodsuz `sync` isteğidir. `eski istemci` alanı göndermez, `eski sunucu` döndürmez: seçim kalır.
  `haritada` / `dolapta` hemen, `oyunda` haritaya dönünce uygulanır. Uydurma ad, sunucunun önbelleğine (`cache.ids`) eklenip silinir.
- `hocaTests`: Öğretmen girişi (iki sınıf) ve sınırsız can, öneri sekmesi (sunucu, gönderme, raporda sekme), günlük süre birleştirme ve sınırı
  (`gunluk birlestir`, `hoca sunucu`, `hoca istemci`, `gunluk sure` satırları; parantezdeki ya da `degerlendir.pl`deki değerler).
- `reviewTests`: yanlış kelime kaydı ve tekrarı, düşme sayısı, rapor sütunları, eski kayıt (`yanlis kelime` satırı: `hedef=n/n`
  hedef sayısı değişmedi), birleştirme ve 30 kelime sınırı (`yanlis birlestir`). Değerler `degerlendir.pl`dedir.
- `playLevel`: her bölümü uçtan uca oynar, okula girer.

## Sınamadıkları

Canavar çarpışması (listeler ve `w.shots` boşaltılır; ateş yalnız `fireTests`te), UI ekranlarının görünümü, gerçek telefonda yatay kilit, kulakla dinleme ve sesli okuma,
gerçek dokunmatik (yalnız `btn-jump` sahte olaylarla), mobil yerleşim, kıyafet ve hayvan çizimlerinin güzelliği (görüntüyle bakılır). Hareketli platform ve çöken blok `explore`'da durağandır.

## Tuzaklar

- `index.html` içindeki `<head>`, `<script src="js/bulut.js"></script>` ya da `<script src="js/game.js"></script>` yazımı değişirse düzenek bozulur.
- 4. sınıf turlarında önceki testten giriş yapmış öğrenci vardır; uzun oynatma günlük süreyi doldurursa çıkışa düşer ve sonraki testler bozulur (`playLevel` süreyi geri alır).
  `dolapTests` bu yüzden zincirin sonundadır: çıkış yapar ve dövüş ekranının kartlarını DOM'da bırakır.
- 27 satır ve 12 gök satırı (+ `lv.vine.extra`) `test.js`'te elle yazılıdır; `SKY_ROWS` değişirse güncelle.
