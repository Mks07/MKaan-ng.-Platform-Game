# Kayıp Kardeş (4. sınıf, çok katlı gizlilik ve kelime oyunu)

Kod: `js/kardes.js` (`Kardes`: kurallar, fizik, düşmanlar, patron, çizim, HUD), `js/kardes-harita.js` (`KARDES_HARITA`, `KardesHarita.dogrula`),
`js/kardes-soru.js` (`KardesSoru`: soru üretimi ve canvas kartları), `js/game.js` (`openKardesSelect`, `startKardes`, `endKardes`, `kardesYildiz`, `arena`).
İmza: `CONTRACT.md`. Neden: `docs/gelistirmeler/0063-kayip-kardes.md`.

Bir telefon oyununun mekaniklerinden (merdivenli katlar, arkadan sessiz vuruş, saklanma, büyü halkaları, anahtarlı dükkân) esinlenildi;
ad, karakter, çizim ve müzik özgündür. Bütün sorular 4. sınıf ünitelerinin kelime ve cümleleridir.

## Hikâye ve karakterler

"Sus Kralı (King Hush) kardeşin Minik'i kaçırdı ve kelimeleri sandıklara kilitledi. Kelimeleri bul, kapıları aç, Minik'i kurtar!"

| Karakter | Ne |
|---|---|
| Kahraman | Sokak Kahramanı'ndaki çöp adam (`Hareket` iskeleti), Dolabım kıyafetiyle (`Kiyafet.giydir`, `Kiyafet.ciz`); özgün işareti mavi atkı (`ATKI`), ölçek `BOY` |
| Işıl (rehber) | uçan küçük fener: sarı ışık, iki göz; kahramanın omzu yanında süzülür (`KardesSoru.cizIsil`) |
| Nane (dükkâncı) | sırt çantası tezgâha dönüşen yeşil kaplumbağa (`KardesSoru.cizNane`): "Welcome! What do you want?" |
| Gölge Asker (`asker`) | miğferli mor-gri; devriye (`g`) ya da uyuyan (`z`) |
| Sessiz Kukuleta (`kukuleta`, `u`) | hızlı, uzağı görür (görüş ×1.4), canı az |
| Fısıltı (`hayalet`, `w`) | süzülür, yarı saydam; yumruk 1/3 hasar verir, büyü tam; deliklerin üstünden geçer |
| Göz (`E`) | karanlık mağarada yanıp sönen gözler; cümle sorusu sorar |
| Minik | iki sarı topuzlu küçük çöp adam; 6. bölümde kafeste (`Q`) |

Kan ve silah yoktur: yenilen düşman yıldız ve harflere dağılır. Düşman değerleri `DUSMAN`, patronlar `PATRON` (`js/kardes.js` başı).

## Giriş ve bölümler

- Haritada "🏰 Kayıp Kardeş" (`map-kardes`, yalnız 4. sınıf, `kardesVar`), baştan açık. Basınca bölüm seçimi (`screen-fightsel`, 6 kart, 3 sütun;
  kart altında "Green Hills · 2 ünite"), sonra anlatım kartı (`screen-fightintro`, `rules-kardes`), "Başla" ile oyun.
- Kelime Canavarı'nın durumlarını (`fightSelect`, `fightIntro`, `fight`, `paused`, `fightEnd`) paylaşır; `arena` 'kardes', seçim ekranının
  hangi oyuna ait olduğunu `secimArena` tutar.
- Açılma (`kardesAcik`): 1. bölüm açık; n. bölüm, (n-1). bölüm yıldız aldıysa. Öğretmen girişinde hepsi açık.
- "Sonraki" bir sonraki bölümü anlatım kartıyla açar. Günlük süre sayılır (`flushPlayTime`).
- `window.Kardes` yoksa düğme gizlidir, oyunun geri kalanı etkilenmez. `REQUIRED`'a girmez.

| Bölüm | Dünya | Üniteler (`THEMES_4` id) | Patron (can) | Müzik |
|---|---|---|---|---|
| 1 | Yeşil Tepeler (Green Hills) | g4rules, g4nation | yok (eğitim bölümü) | lvl0 |
| 2 | Yeşil Tepeler | g4heroes | Pelerinli Nöbetçi `nobetci` (100) | lvl8 |
| 3 | Kütük Kale (Log Castle) | g4free, g4day | yok | lvl7 |
| 4 | Kütük Kale | g4science, g4jobs | Buz Gölgesi `buz` (120) | lvl15 |
| 5 | Buz Mağaraları (Ice Caves) | g4clothes | yok | lvl5 |
| 6 | Buz Mağaraları | g4friends, g4food | Sus Kralı `kral` (150) + kurtarma | lvl13 |

Müzik `KARDES_HARITA[i].muzik`, `Music` o parçayı tanımazsa `Music.trackFor` (`kardesMuzik`). Yeni müzik eklenmedi.

## Harita (`js/kardes-harita.js`)

Her bölüm 10 satırlık bir dizi metindir; karo `T` (48 px). 9. satır zemin (tam `#`), 3. ve 6. satır delikli katlardır; böylece üç yürüme
katı olur (ayak 2., 5. ve 8. satırda). 0. ve 1. satır hep boştur: üstlerine HUD biner. Harita `OY` px aşağıdan başlar.

| Harf | Anlam |
|---|---|
| `.` / `#` | boş / katı |
| `H` | merdiven; en üst `H` hücresinin üstünde durulur (tek yönlü) |
| `P` / `X` | başlangıç / çıkış kapısı |
| `o` | altın |
| `K` | sandık (içeriği `sandik` listesinden) |
| `S` | dükkân ("SHOP 🔑" levhalı mağara) |
| `M` / `E` | saklanma mağarası / göz mağarası |
| `f` | ateş |
| `g` / `z` / `u` / `w` | asker devriye / asker uyuyan / kukuleta / hayalet |
| `c` | kontrol noktası (taş fener) |
| `B` / `Q` | patron başlangıcı / kafes (yalnız 6. bölüm) |
| `1`-`9` | Işıl'ın konuşma tetikleyicisi (`rehber[n-1]`) |

Bölüm kaydı: `no, ad, en, dunya (0 tepe, 1 kale, 2 buz), renk, uniteler, muzik, patron, sandik, rehber, harita` (şekil `CONTRACT.md`).
`sandik` K'lerin okuma sırasıyladır: sütun sütun soldan sağa, sütun içinde yukarıdan aşağı.

**Harita kuralları** (`KardesHarita.dogrula(i)`; yüklenirken her bölüm denetlenir, hata konsola yazılır):

- 10 satır, eşit genişlik, genişlik 90-150; zemin satırı tam `#`; bilinmeyen harf yok.
- Merdiven sütunda 3-5 ya da 6-8. satırdadır; 3-5 merdiveninin altı katıdır (orta kata iner).
- Her nesne üstünde durulan hücrededir (altı `#` ya da merdiven tepesi). Sandık, dükkân, mağara, kapı, başlangıç, patron, kafes merdiven sütununda olmaz.
- Tek `P`, tek `X`, tek `S`; en az 3 sandık ve 1 anahtar; en az 1 saklanma mağarası; 2. bölümden 1-2 göz mağarası; 3-6 ateş; 6-12 düşman;
  3. bölümden en az 1 hayalet; 2-3 kontrol noktası; `Q` yalnız 6. bölümde; `B` yalnız patronlu bölümde.
- `sandik` uzunluğu K sayısına eşit, içerik `anahtar | altin | kirmizi | mavi`; dükkândan (okuma sırasında) önce en az bir anahtar sandığı.
- Tetikleyiciler soldan sağa 1, 2, 3...; sayısı `rehber` uzunluğuna eşit; 1. bölümde 6, sonrakilerde 2-3; her konuşma 1-3 satır, satır en çok 6 sözcük.
- Patron odası son 20 sütundur (`ODA`): `B` odada ve zeminde, `X` odanın girişinde, `Q` haritanın sağ ucunda.
- BFS (`P`'den, duruş hücrelerinde: yürüme, deliğe düşme, 2 hücreye kadar boşluk atlama, bir karo yükseğe zıplama, merdivenle iki yön):
  bütün nesnelere ulaşılır.
- Dönüş: `{ ok, hata, genislik, sayac: { K, S, M, E, X, B, Q, c, f, dusman, o, anahtar, rehber }, ulasilan, toplam }`.

| Bölüm | Genişlik | Sandık | Düşman (hayalet) | Göz | Ateş | Saklanma | Fener |
|---|---|---|---|---|---|---|---|
| 1 | 100 | 4 | 7 (0) | 0 | 3 | 2 | 2 |
| 2 | 120 | 5 | 8 (0) | 1 | 3 | 2 | 2 |
| 3 | 120 | 5 | 10 (3) | 2 | 4 | 2 | 2 |
| 4 | 140 | 6 | 11 (3) | 2 | 5 | 3 | 2 |
| 5 | 130 | 6 | 10 (3) | 2 | 5 | 3 | 2 |
| 6 | 150 | 8 | 12 (4) | 2 | 6 | 3 | 3 |

1. bölüm eğitimdir: tetikleyiciler sırayla merdiven, saklanma, arkadan vuruş (uyuyan asker), sandık, dalga halkasının verilmesi, dükkân ve kapıyı anlatır.
Zemine fazladan altın konmuştur: zeminden giden öğrenci de dükkânda iksir alabilsin.

## Mekanikler

### Hareket, merdiven, kamera

- Yürüme, zıplama (`JUMP`, ~82 px): kat aralığı 144 px olduğundan merdivensiz üst kata çıkılmaz. Ölüm çukuru ve düşme hasarı yok; kat deliğinden alt kata düşülür.
- Merdiven: ▲ (zıpla) ya da ⬇ ile tutunulur (merdiven sütununa 18 px yakınken); tutunurken yerçekimi yok, ▲ yukarı ⬇ aşağı (`CLIMB`).
  Tepede kat üstüne çıkılır; tepedeyken ⬇ iner. Merdivendeyken ◀▶ bırakır; merdivende vuruş ve büyü yok.
- Kamera yatay kahramanı izler (`kameraHedef`); patron odası kilitliyken (`odaKilit`) odaya sabitlenir: oda 20 karo, ekranın eni kadar, üç küre de görünür.
  Soru başlayınca (`soruBasla`) patronun söz balonu kapanır, soru kutusuyla çakışmaz. Dikey kamera (`camY`, `kameraYHedef`): dokunmatik düğmeler görünürken kahramanın ayağı
  düğmelerin üstünde kalsın diye harita en çok 110 px yukarı kayar (`dugmeUst`, `btn-left`'in ekrandaki yerinden); bilgisayarda kaymaz.
  Kayma en üst katın yüzeyini HUD şeridinin (`hudKutu().boy`) altına sokmaz; bu sınır düğmeye yer bırakmaktan önce gelir.
  Yatay telefonda (`h-520`) Kayıp Kardeş'in düğmeleri küçüktür (`#touch-controls.kardes`, `css/CLAUDE.md`): kayma azalır, düğmeler soru kartına binmez.
- Kapalı çıkış kapısı ve kilitli patron odası her katta görünmez duvardır (`engel`).

### Gizlilik ve görüş

Düşman durumları: `uyku` (Zz), `devriye`, `uyuklama`, `supheli` (?), `fark` (!), `saldiri`, `kayip`.

- Görüş (`gorur`): düşmanın baktığı yönde `GORUS` px (kukuletada ×1.4) ve aynı kat (dikey fark < `AYNI_KAT`); saklanan görülmez.
- Devriye ara ara (`UYUKLA_ARA` sn'de bir) `UYUKLA` sn uyuklar ("zzz"). Görünce `supheli` ("Who's there?"), `SUPHE` sn sonra hâlâ görüyorsa
  `fark` ("I see you!"): kovalar, yanına gelince `WINDUP` sn sonra vurur (`DUS_HASAR`, ardından `INVULN` dokunulmazlık).
- `fark`taki düşman kahramanı kaybederse (saklandı, kat değişti, uzaklaştı) `kayip` ("Where are you?"): iki yana bakınır, `KAYIP` sn sonra devriyeye döner.
- Uyuyan (`uyku`) yanından yürüyünce uyanmaz; başlangıçtan uzağa bakar (arkadan yaklaşılır). Devriyeler sola bakarak başlar.

### Dövüş ve arkadan vuruş

- 👊 yumruk serisi `Hareket.sec` / `Hareket.VURUS` (yumruk1-3, havada havaYumruk); hasar `HASAR` × hareketin hasar katı.
- **Arkadan vuruş**: düşmanın arkası dönükse, uyukluyor ya da şüpheliyse hasar ×`ARKADAN` ("BACK HIT! ×3"). Uyuyan düşman ilk yumrukta yenilir.
  Büyüde arkadan katı yoktur; büyü uyuyanı tek vuruşta yenmez.
- Vurulan düşman kahramanı fark eder. Yenilen düşman 3-5 altın ve bir kelime kartı düşürür (ünite kelimesi, emoji ve İngilizce okunur, Türkçesi altta),
  büyü gücünü `MP_YEN` artırır; kelime `learned`e girer.

### Saklanma

`M` mağarasının ağzında ⬇: kahraman içeri girer (`p.gizli`), karartılır, "Shh...". Saklanınca `fark`/`saldiri`daki düşmanlar `kayip`a geçer.
Saklıyken görülmez, vurulmaz, saldıramaz, büyü yapamaz. ⬇, ◀ ya da ▶ ile çıkılır.

### Can, büyü gücü, iksir

- HP `HP`, MP `MP`; kendiliğinden dolmaz. Öğretmen can kaybetmez (HUD'da "HP ∞").
- Kırmızı iksir HP +`IKSIR_HP`, mavi iksir MP +`IKSIR_MP` (tavan aşılmaz). HUD şişesine dokun ya da Q / E (1 / 2). Sayı 0 ise ya da gösterge
  doluysa içilmez. Her bölüm 1 kırmızı + 1 mavi iksirle başlar.

### Büyü halkaları

✨ düğmesi (`btn-kick`, K / C) etkin halkayı atar; etkin halka HUD'daki halka simgesine dokunarak ya da R (3) ile değişir. Atarken söylenir: "Shield!", "Wave!", "Fire!".

| Halka | MP | Etki |
|---|---|---|
| Kalkan (mavi) | `MPB.kalkan` | `KALKAN_SURE` sn hiç hasar yok, ateşten de korur (yanlış cevap cezasından korumaz) |
| Dalga (yeşil) | `MPB.dalga` | ileri `DALGA_YOL` px gider, düşmanlardan geçer, değdiği her düşmana `DALGA_HASAR` |
| Ateş (turuncu) | `MPB.ates` | ilk düşmanda (ya da duvarda) patlar, `ATES_ALAN` px içine `ATES_BUYU` |

MP yetmezse büyü çıkmaz ("MP!", `wrong`). Dalga halkasını 1. bölümde Işıl 5. konuşmada verir ("Take this ring!"); 2-6. bölümler dalgayla başlar.
Kalkan ve ateş halkası dükkândan alınır. Büyü patrona da değer (yalnız yorgunken hasar verir).

### Altın, sandık, anahtar, dükkân

- Altın `o`: +`ALTIN`. Sandık altını `SANDIK_ALTIN` aralığında.
- Sandık `K`: önünde ⬇ ya da 👊 → seçim kartı (oyun durur). Doğru: sandık açılır, içerik verilir (anahtar, altın, kırmızı ya da mavi iksir), kelime `learned`e girer.
  Yanlış: doğru şık yeşil yanar, Türkçesi görünür, `yanlis` +1, sandık kapalı kalır ve yeni soru gelir. İçerik kaybolmaz.
- Anahtar yalnız sandıktan çıkar; yalnız dükkân girişinde harcanır (her girişte 1). Çıkış kapısı anahtar istemez.
- Dükkân `S`: ⬇ ile girilir. Anahtar yoksa üst bantta "SHOP: 1 KEY · Dükkân: 1 anahtar". Varsa anahtar düşer, Nane'nin kartı açılır.
  Ürünler (`URUNLER`) İngilizce adla, fiyat İngilizce sayıyla: red potion / blue potion twenty gold, shield ring thirty gold, fire ring fifty gold.
  Sahip olunan halka "SOLD". BUY · Al (👊 / ▲), INFO · Bilgi (✨; Türkçe ad ve rakamla fiyat), EXIT · Çık (⬇). Altın yetmezse "You need more gold.",
  alınca "Here you are!". Çıkana kadar istenildiği kadar alınır.

### Ateş ve göz mağarası

- Ateş `f`: değince HP -`ATES_HASAR`, geri itme, "Hot! 🔥"; dokunulmazlık süresince yeniden can gitmez; kalkan korur.
- Göz mağarası `E`: içine girince (ya da ⬇) boşluk doldurma kartı (`SENTENCES_4[ünite].fill`, 3 seçenek). Doğru: "Good job!", +`GOZ_ALTIN` altın,
  gözler kaybolur. Yanlış: HP -`GOZ_HASAR` (canı 1'in altına indirmez), cümlenin Türkçesi üst bantta, ikinci soru; doğru bilinene kadar sürer.

### Rehber Işıl

Tetikleyici hücreye gelince (her biri bir kez) konuşma kutusu açılır, oyun durur: İngilizce cümle (okunur) ve Türkçesi, "OK · Tamam" (sonraki satır)
ve "SKIP · Geç" (kapatır). ◀▶ düğme seçer, 👊 / ▲ onaylar. Kutu ekranın üstündedir (dokunmatik düğmelerin altında kalmasın).

### Kontrol noktası ve yenilince devam

- Fener `c`: geçince yanar ("Checkpoint! 🏮"), anlık durum `kontrol` olarak saklanır (`anlik`).
- HP 0 → `lose`. Ölünce ilerleme korunur: altın, anahtar, iksir, halka ve etkin halka, öğrenilenler, açılan sandıklar, yenilen düşmanlar, alınan altınlar,
  görülen konuşmalar, temizlenen göz mağaraları, yanan fenerler, açılmış kapı. Yer son fenerdir (yoksa bölüm başı; `kontrol.fener` -1).
- "Tekrar Dene" (`arenaYeniden(true)`, yalnız yenilince): son fenerden, HP ve MP dolu, `olum` +1, `yanlis` taşınır. Patron tam canla döner, oda kilidi kalkar.
  Oyun bitti ekranı fenerden mi baştan mı sürdüğünü yazar (`UI.showGameOver({ reason: 'kardes', kontrol })`).
- Duraklatmadaki "Yeniden başla" ve kazandıktan sonra "Tekrar" bölümü sıfırdan başlatır. Bölümler arası envanter taşınmaz: her bölüm 0 altın,
  1+1 iksir ve (2. bölümden) dalga halkasıyla başlar. Bölüm ortası kayıt yoktur.

### Çıkış kapısı

`X`: büyük kapı, yakınken yanıp sönen "GO! ▶▶". Önünde ⬇ ya da 👊 → harf dizme kartı: emoji (yoksa yalnız Türkçesi) ve Türkçesi; ünite kelimesinin
harfleri karışık, 2 fazla harfle (6. bölümde 3). Harflere sırayla dokunulur ya da ◀▶ + 👊. Yanlış harf sallanır, `yanlis` +1. Bitince kelime okunur,
kapı açılır. Patronsuz bölümde bu bölümü bitirir; patronlu bölümde kapı patron odasının önündedir.

### Patron

- Kapıdan bir karo geçince oda arkadan kapanır (`odaKilit`), patron sözünü söyler (ör. "Shh! No words here!").
- Döngü: **saldırı** (`SALDIRI` sn, kalkanlı: kahramana koşar, değince geri çekilir, sıçrayıp iner ve iki yana yer dalgası atar; üstünden zıplanır;
  vuruş hasar vermez, "Shield!") → **soru** (patron havada süzülür, boşluklu cümleyi okur; odanın zemininde 3 kelime küresi baş hizasında).
- Doğru küreye 👊: "CRASH!", kalkan kırılır, patron `YORGUN` sn yerde, vurulabilir. Her yorgunlukta canının en çok 1/`PATRON_PAY`'ü gider (en az 3 soru).
  Yanlış küre patlar: HP -`KURE_HASAR`, `yanlis` +1, cümle ve Türkçesi görünür. `KURE_SURE` sn seçilmezse küreler söner, saldırı yeniden (can gitmez).
- Hız ve vuruş arası patrona göre (`PATRON`): nöbetçi en yavaş, Sus Kralı en hızlı. Patron yalnız zeminde koşar.
- Can 0: 2. ve 4. bölümde `win`.

### Kurtarma (6. bölüm)

Sus Kralı yenilince kafesin kilidi kırılır, Minik koşup sarılır, "Thank you! You are my hero!" (Türkçesi altta) okunur; `KURTAR_SURE` sn sonra `win`.
Bölüm sonu başlığı "Minik'i kurtardın! 🎉" (`state.kurtarildi`).

## Soru kartları (`KardesSoru.Kart`)

Kart açıkken oyun durur, girdi karta gider. Kart ilk karede basılı ◀▶'yi yalnız kaydeder (kenar sayılmaz). Kartlar 960x540 mantıksal alanda x 150-810 arasındadır.

| Kart | Kullanan | İçerik |
|---|---|---|
| `secim` · `tr` | sandık | Türkçe kelime → 3 İngilizce seçenek ("Which word? · Hangisi?") |
| `secim` · `resim` | sandık | emoji → İngilizce (emojisi olan, `resimYok` olmayan kelime) |
| `secim` · `dinle` | sandık | kelime okunur, yazılı İngilizce seçenekler; 🔊 yeniden okur |
| `secim` · `cumle` | göz mağarası, patron | boşluklu cümle + 3 kelime |
| `harf` | çıkış kapısı | harfleri sırayla diz |
| `dukkan` | dükkân | Nane'nin ürünleri |
| `rehber` | tetikleyici | Işıl'ın konuşması |

- Sandık soru türleri karışık sırayla döner (`tr`, `resim`, `dinle`); hep 3 seçenek. Çeldiriciler önce aynı üniteden, aynı Türkçeli ya da ortak sözcüklü olmayan kelimeler.
  Son sorulan kelimeler kısa süre yinelenmez.
- Cevapta doğru/yanlış sesi çıkar, kelime (cümlede tam cümle) okunur; sonuç doğruda 0.7, yanlışta 1.2 sn sonra bildirilir.
- Seçim ◀▶ + 👊 / ▲ ya da dokunarak.

## Kontroller

| İş | Klavye | Dokunmatik |
|---|---|---|
| Yürü | oklar, A / D | ◀ ▶ |
| Zıpla, merdivende yukarı, kartta onay | Boşluk, ↑, W | ▲ |
| Aşağı / gir (merdiven, mağara, sandık, dükkân, kapı; dükkânda çık) | ↓, S | ⬇ (`btn-down`) |
| Yumruk, kartta onay | F, X, J | 👊 |
| Büyü (dükkânda bilgi) | K, C | ✨ (`btn-kick`) |
| Kırmızı / mavi iksir | Q (1) / E (2) | HUD şişesine dokun |
| Halka değiştir | R (3) | HUD halkasına dokun |
| Duraklat | P, Esc | ❚❚ |

`UI.setFightMode(true, 'kardes')` ⬇ düğmesini gösterir ve 🦶'yı ✨ "Büyü" yapar; kapanınca 🦶 / "Tekme" geri gelir. Konum tuzağı: `css/CLAUDE.md`.
Canvas'a dokunma (`tapKardes` → `Engine.toLogical` → `Kardes.tap`): önce açık kart, yoksa HUD şişe ve halkaları.

## HUD ve bilgi kutuları (canvas)

- Üst şerit (`hudCiz`): solda HP (kırmızı) ve MP (mavi) çubukları, 🪙 altın, 🔑 anahtar, kırmızı ve mavi 🧪 şişeleri (sayılı), üç halka (etkin olan sarı
  çerçeveli, sahip olunmayan soluk, altında MP bedeli); ortada "1 · Green Hills · Yeşil Tepeler". Sağ üst DOM duraklat düğmesine boştur.
- Küçük ekranda şişe ve halka kutuları parmakla dokunulsun diye 1-1.5 kat büyür, şerit uzar (`hudOlcek`, `hudKutu`; `state.hudBoy`).
- Şeridin altında (`bilgiCiz`): patron adı ve can çubuğu, patron sorusu (süre çubuklu), yenilen düşmanın kelime kartı, üst bant mesajı
  (dükkân uyarısı, yanlış cevabın Türkçesi, kurtarma sözü). Bant üsttedir: altta dokunmatik düğmeler örter.

## Yıldız, puan, kayıt

- Yıldız (`kardesYildiz` game.js'te, aynısı `Kardes.yildiz`): ölüm 0 ve yanlış ≤ 2 → 3; ölüm ≤ 1 ve yanlış ≤ 6 → 2; yoksa 1. Öğretmende ölüm sayılmaz.
- Bölüm sonu (`endKardes`): `SaveData.setKardes(bölüm 1-6, yıldız)`, `syncNow`, `UI.showLevelEnd` (puan = altın × 5 + öğrenilen × 50, kelimeler `learned`).
- Kayıt alanı `kardes`: `{ "bölüm": yıldız }` (`docs/ICERIK-VE-KAYIT.md`); birleştirmede bölüm başına büyük yıldız (`docs/ORTAK-KAYIT.md`).
- Raporda "Kayıp Kardeş" sütunu `🏰 n/6 · ★ y` (n geçilen bölüm, y toplam yıldız); CSV "Kayıp Kardeş (bölüm)", "Kayıp Kardeş (yıldız)".

## Sabitler (`js/kardes.js` başı)

| Ad | Değer | Ne |
|---|---|---|
| `T`, `SATIR`, `OY`, `HUD_H` | 48, 10, 12, 60 | karo, satır, haritanın üst boşluğu, HUD boyu |
| `GRAV`, `SPEED`, `JUMP`, `CLIMB` | 1900, 230, -560, 170 | fizik |
| `BOY` | 1.15 | kahraman ölçeği (~58 px) |
| `HP`, `MP`, `MP_YEN` | 100, 50, 3 | can, büyü gücü, düşman yenince MP |
| `HASAR`, `ARKADAN`, `REACH` | 10, 3, 60 | yumruk, arkadan kat, erişim |
| `GORUS`, `AYNI_KAT` | 280, 40 | görüş, aynı kat farkı |
| `SUPHE`, `KAYIP`, `WINDUP` | 0.8, 2.5, 0.5 sn | şüphe, kayıp, saldırı öncesi |
| `UYUKLA_ARA`, `UYUKLA` | 9-14, 3 sn | devriyede uyuklama |
| `DUS_HASAR`, `INVULN` | 10, 1 sn | düşman vuruşu, dokunulmazlık |
| `MPB` | kalkan 10, dalga 8, ateş 15 | büyü bedeli |
| `KALKAN_SURE`, `DALGA_YOL`, `DALGA_HASAR` | 3 sn, 420, 20 | kalkan, dalga |
| `ATES_BUYU`, `ATES_ALAN` | 40, 60 | ateş halkası |
| `IKSIR_HP`, `IKSIR_MP` | 50, 30 | iksir |
| `ALTIN`, `SANDIK_ALTIN` | 2, 10-30 | altın |
| `ATES_HASAR`, `GOZ_ALTIN`, `GOZ_HASAR`, `KURE_HASAR` | 8, 15, 10, 10 | ateş, göz, küre |
| `YORGUN`, `SALDIRI`, `KURE_SURE`, `PATRON_PAY` | 5, 6, 14 sn, 3 | patron |
| `KURTAR_SURE` | 3 sn | kurtarma |
| `FIYAT` | kırmızı 20, mavi 20, kalkan 30, ateş 50 | dükkân |

Patronlar (`PATRON`): hız / vuruş arası nöbetçi 130 / 2.5 sn, buz 155 / 1.9 sn, kral 170 / 1.6 sn; değdikten sonra 1.2 sn geri çekilir.

## Ses

Olaylar (`Kardes.takeEvents`) `KARDES_SOUNDS` ile var olan seslere eşlenir (ör. `backhit` → brick, `chest` → correct, `spell` → shoot, `hide` → tick);
`say` İngilizce okunur, `gate`, `win`, `lose` ortak daldadır; `ogren` sessizdir. Yeni ses dosyası yoktur.

## Bilinen eksikler

- Patron soru kutusunda yanlış küreye vurunca cümlenin Türkçesi iki yerde (soru kutusu ve üst bant) görünür.
- `data/words4.js`'te "clean" kelimesi 🧹 emojisiyle gelir (içerik; dokunulmadı).

## Test

`kardesTests` (`tests/CLAUDE.md`). Sınanmayan: gerçek telefon, öğrenciyle zorluk ayarı.
