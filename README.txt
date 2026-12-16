KELİME KOŞUSU — Öğretmen Kılavuzu
=================================

MEB 5. ve 4. sınıf İngilizce dersleri için İngilizce–Türkçe kelime eşleştirmeli bir
2D platform oyunu. İnternet bağlantısı ve kurulum gerektirmez.


1) OYUNU AÇMA
-------------
- "ingilizce-platform-oyunu" klasöründeki index.html dosyasına çift tıklayın.
- Google Chrome veya Microsoft Edge önerilir (sesli okuma ve dokunmatik
  destek en iyi bu tarayıcılarda çalışır).
- Akıllı tahtada tam ekran için tarayıcıda F11 tuşuna basın.
- Klasörü USB belleğe kopyalayıp başka bilgisayarda da aynı şekilde
  açabilirsiniz. Klasördeki dosyaların yerini değiştirmeyin.
- Ses gelmezse: Ayarlar'dan sesin "Açık" olduğunu ve bilgisayarın sesinin
  kısık olmadığını kontrol edin. Tarayıcılar sesi ilk tıklamadan sonra açar.


GİRİŞLER
--------
Açılış ekranında üç giriş vardır: 5. Sınıf Öğrenci Girişi, 4. Sınıf Öğrenci
Girişi ve Öğretmen Girişi.

4. Sınıf Öğrenci Girişi:
- Öğrenci adını yazar. Yalnızca data/students4.js içindeki adlar girebilir;
  büyük/küçük harf önemli değildir. Aynı adlar canavarlara da verilir.
- Adın yazımını sonradan değiştirmeyin: ilerleme o ada bağlıdır.
- 10 ünite, 25 bölüm vardır (MEB 2018 programı; 2026-2027'de 4. sınıf bu
  programdadır): her ünitede 2 bölüm ve 1-5. ünitelerde ayrıca birer "⭐ Zor"
  bölüm. İçerik: data/words4.js, data/sentences4.js ve data/konusma4.js.
- Zor bölümler: haritada ünitenin 2. bölümünün hemen ardından gelir (1, 2, Z1,
  3, 4, Z2 ...), numara yerine ⭐ rozetle görünür. Zorunludur: ünitenin 2.
  bölümü geçilince önce zor bölüm açılır, sonraki ünite ancak zor bölüm
  geçilince açılır. Bu kuraldan önce ileri gitmiş öğrencilerin açık bölümleri
  kapanmaz (zor bölümleri de açık görünür, isterlerse oynarlar). Zor bölüm aynı
  ünitenin içeriğini sorar; harita daha uzun, kelime ve soru biraz fazla,
  canavarlar biraz daha hızlıdır. Süresi ve canı sonraki normal bölümünkidir.
- Müzeyyen Hoca her aşamada, yerden biraz yukarıda bir bulutta bekler. Öğrenci
  isterse zıplayıp yanına çıkar ve durur (ya da ekranda hocaya dokunur); ipucu
  ve İngilizce bilgi kartı açılır. Kartta İngilizce bilgi cümlesinin hemen altında
  Türkçesi yazar (data/words4.js, "tips" içinde "ceviri").
  Kart açıkken süre durur, can ve puan değişmez. Altından geçmek kartı açmaz.
- Her 4. sınıf bölümünün kendi manzarası (orman, şehir, bulutlar, deniz, çöl,
  kar, gün batımı, gece) ve kendi müziği vardır. Müzik manzaraya uyar: ormanda
  macera müziği ve kuş sesleri, şehirde funk ve uzak korna, bulutlarda hafif bir
  ezgi ve esinti, denizde dalga gibi sallanan müzik, dalga ve martı sesi, çölde
  western ve rüzgâr, karda çanlı kış valsi, gün batımında Latin, gecede gizemli
  müzik ve cırcır böceği. Ortam sesleri müziğin altında, kısık çalar. Aşama ilerledikçe
  müziğe davul ve ikinci ses eklenir; okul açılınca en canlı hâline gelir. Süre
  azaldıkça müzik kademeli hızlanır (yarısı kalınca, dörtte biri kalınca, son 30 sn).
- 4. sınıfta manzaraya uygun hava vardır (kar, yağmur, yaprak, ateşböceği ...).
  Doğru cevapta konfeti ve "Harika!" gibi yazılar, yanlışta duman, bölüm sonunda
  havai fişek çıkar. Ayarlar > "Efektler" ile kapatılabilir (5. sınıfta etkisizdir).
- 4. sınıfta bazı canavarlar ateş atar: sırtlarında mor bir tüp vardır; atmadan
  hemen önce turuncu parlarlar. Ateşe değmek 1 can götürür (yıldızı düşürmez).
  Ateşten zıplayarak kaçılır. 1. bölümde ateşçi az ve yavaştır, bölüm
  ilerledikçe ateşçi çoğalır ve daha sık atar.
- 4. sınıfta zorluk haritadaki ilk bölümden son bölüme azar azar artar: canavarlar hızlanır,
  ateş sıklaşır, bulunacak kelime, boşluk doldurma ve cümle sayısı artar, 10.
  bölümden sonra sorular iki yönde gelir. Canavar sayısı artmaz (sınıf mevcudu
  kadardır). Son bölümlerin haritaları biraz daha uzundur.
- 4. sınıfta bölümün süresi 1-4. bölümde 5 dakikadır (üç aşama birlikte);
  5. bölümde 9 dakika olur, sonra her bölümde 1 dakika artar (20. bölüm 24
  dakika). Süre biterse "Süre bitti" çıkar, bölüm yeniden denenir.
- 4. sınıfta can 1-4. bölümde 10, 5-10. bölümde 15, 11-20. bölümde 20'dir.
  Zor bölüm (Z1-Z5) süre ve canını kendinden sonraki normal bölümden alır
  (Z1: 5 dk; Z2: 9 dk; Z3: 11 dk; Z4: 13 dk; Z5: 15 dk).

5. Sınıf Öğrenci Girişi:
- Öğrenci adını yazar. Yalnızca data/students.js içindeki kayıtlı isimler
  kabul edilir. Büyük/küçük harf ve i/İ farkı önemli değildir.
- Kayıtlı olmayan bir isim yazılırsa giriş yapılmaz ve hata mesajı çıkar.
- Her öğrencinin ilerlemesi (yıldızlar, açılan bölümler) ayrı tutulur.
- Oyunda kuşun başının üstünde öğrencinin adı yazar. Öğrencinin kendi adı
  canavarlara verilmez.
- Bölüm haritasındaki "◀ Çıkış" ile öğrenci çıkış yapar.
- Adı data/avatars.js içinde bulunan öğrenci kuş yerine kendi avatarıyla
  oynar. Avatarlar kodla çizilir; renkleri bu dosyadan değişir.
- 5. sınıf öğrencilerinin piksel avatarları data/avatars5.js dosyasındadır.
  Adlar students.js ile aynı yazılmalıdır; orada olmayan öğrenci otomatik
  avatar alır.

Öğretmen (Admin) Girişi:
- Öğretmen girişi yalnız internetteki sitede yapılır; internet yokken ve
  index.html çift tıklanarak açıldığında rapor açılmaz.
- Şifre oyun dosyalarında yoktur. Değiştirmek için Vercel > Settings >
  Environment Variables > TEACHER_PASSWORD, ardından Redeploy.
  Büyük/küçük harf fark etmez.
- Rapor ekranında 5. Sınıf ve 4. Sınıf sekmeleri vardır. Her öğrenci için şunlar görünür: bitirdiği bölüm sayısı,
  toplam yıldız, toplam puan, deneme sayısı, yanlış cevap sayısı, son oynama
  tarihi ve her bölümde aldığı yıldız (bölüm numaralı sütunlar; 4. sınıfta zor
  bölümler "Z1".."Z5" adıyla ünitesinin yanında).
- 4. sınıf sekmesinde "Telaffuz" (🎤 söyleyerek · 🎧 dinleyerek) ve "Konuşma"
  (🗣 konuşarak · 👂 dinleyerek) sütunları kaç bölümün o aşamasının nasıl
  geçildiğini gösterir. Excel (CSV) dosyasında bunlar "Telaffuz (söyledi)",
  "Telaffuz (dinledi)", "Konuşma (konuştu)", "Konuşma (dinledi)" sütunlarıdır;
  zor bölümler "BZ1 yıldız" gibi sütunlardır (5. sınıf satırlarında boş kalır).
- Öneriler sekmesinde ve iç kayıtta zor bölümler 21-25 numarasıyla geçer
  (21 = Z1 ... 25 = Z5).
- "Düşme" sütunu çukura kaç kez düştüğünü gösterir; bölüm sütununda düştüyse
  yıldızın altında kırmızı "↓2" gibi bölümdeki düşme sayısı yazar.
- "Zorlandığı kelimeler" sütunu en çok yanlış yaptığı 5 kelimeyi (parantezde
  kaç kez) gösterir. 🔁 işaretli kelime henüz doğru bilinmedi: oyun onu sonraki
  bölümlerin Kelime Eşleştirme aşamasında yeniden sorar; doğru bilince işaret kalkar.
- "⬇ Excel (CSV)" butonu iki sınıfın raporunu Excel'de açılabilen tek dosya olarak indirir.
- Satırdaki "Sıfırla" butonu o öğrencinin ilerlemesini siler (onay sorulur).
  Listede olmayan 4. sınıf öğrencisinde "Sil" adı da rapordan kaldırır.
- "💬 Öneriler" sekmesi öğrencilerin yazdığı istek ve şikâyetleri gösterir
  (tarih, öğrenci, sınıf, bölüm; en yeni üstte, en çok 500 tane saklanır).

"Öğretmen" adıyla oyuna giriş (oyunu denemek için):
- 4. ya da 5. Sınıf Öğrenci Girişinde ad yerine "Öğretmen" yazılır; şifre
  satırı açılır. Şifre oyun dosyalarında yoktur: Vercel > Settings >
  Environment Variables > OGRETMEN_PASSWORD (Production, Sensitive), sonra Redeploy.
- Bu giriş raporu açmaz; rapor için "Öğretmen Girişi" düğmesi ve kendi şifresi kullanılır.
- Yalnız internetteki sitede çalışır. Can sınırsızdır, süre sınırı yoktur,
  bütün bölümler, dövüş seviyeleri ve eşyalar açıktır;
  ilerlemesi yalnız o cihazda kalır ve raporda görünmez. Yenilikler kutusunu öğrenciler gibi görür.

Yenilikler kutusu:
- Öğrenci bir bölüme girince, oyun başlamadan oyundaki yenilikleri kısaca gösteren bir kutu açılır
  (oyun ve süre bekler). "Tamam"a basınca o öğrenciye, yeni bir yenilik eklenene kadar bir daha açılmaz.

Günlük süre sınırı:
- Her öğrenci günde en çok 1,5 saat oynar (bütün cihazlar toplanır; internetsiz
  açılışta yalnız o cihaz sayılır). Sayılan süre bölüm oynanırken geçen süredir.
- Haritada "Bugün kalan" yazar; 5 dakika kala uyarı çıkar. Süre dolunca öğrenci
  çıkarılır, o gün yeniden giremez. Gün gece yarısı (cihazın saatiyle) yenilenir.

Kelime Canavarı (yalnız 4. sınıf):
- Bölüm haritasındaki "👊 Kelime Canavarı" butonuyla açılır. 10 seviye vardır; bir seviyeyi
  geçen sonrakini açar ("Öğretmen" adıyla girince hepsi açıktır). Her seviyenin arka planı farklıdır.
- 1. seviye 5 cümleyle geçilir, her seviyede 2 cümle artar (10. seviye 23 cümle).
  1. seviye 1. ünitenin, 10. seviye 10 ünitenin cümlelerini sorar.
- Canavar kelime fırlatır. Yeşil ✓ kelimeler cümlede vardır; öğrenci onları cümledeki
  sırayla toplar. Kırmızı ✗ kelimeler cümlede yoktur; çarparsa bir can gider.
- Sırası gelmemiş yeşile basan öğrenci ilk seferinde uyarılır, sonra her seferinde can kaybeder.
- F / X tuşu ya da 👊 butonu kırmızıyı kırar, canavarı kısa süre sersemletir.
- Dövüşten önce kuralları anlatan bir kart çıkar. Öğrencinin 15 canı vardır ("Öğretmen" sınırsız).
- Raporda "Kelime Canavarı" sütunu geçilen seviyeyi ve yıldızı gösterir; oynanan süre günlük 1,5 saate sayılır.

Sokak Kahramanı (yalnız 4. sınıf):
- Haritadaki "🥋 Sokak Kahramanı" butonuyla açılır. Tek bölümdür, art arda dört yer vardır:
  1 Sokak : "Find the one with a hat!" Kıyafetine bakıp doğru kişiyi bulur ve yener.
  2 Park  : "He is tall. He has a beard." Görünüşüne bakıp doğru kişiyi bulur.
  3 Market: "I want some milk, please." Doğru yiyeceği alır; topladığı parayla can kazanır.
  4 Patron: "I can jump!" derse korunur, "I can't jump!" derse vurur.
- Yanlış kişiye vurursa ilkinde uyarı alır, sonra can kaybeder. Markette yanlış yiyecek can değil para götürür.
- 15 can vardır. Can biterse öğrenci baştan değil, bulunduğu yerin başından devam eder.
- Dövüş: 👊 yumruk (F, X, J) ve 🦶 tekme (K, C) düğmeleri. Art arda basınca seri vurur; zıplarken ve
  koşarken başka hareketler çıkar. Rakipler de seri vurur; tekme kahramanı yere düşürür, sonra kalkar.
- Raporda "Sokak Kahramanı" sütunu biten yeri (ör. 3/4) ve bölüm bitince yıldızı gösterir.

Kayıp Kardeş (yalnız 4. sınıf):
- Haritadaki "🏰 Kayıp Kardeş" butonuyla açılır. 6 bölüm vardır (Yeşil Tepeler, Kütük Kale,
  Buz Mağaraları); her bölüm 1-2 ünitenin kelime ve cümlelerini sorar. Bir bölümü geçen sonrakini
  açar ("Öğretmen" adıyla girince hepsi açıktır). Hikâye: Sus Kralı kardeş Minik'i kaçırmıştır;
  6. bölümde öğrenci onu kurtarır. Bölümden önce kuralları anlatan bir kart çıkar.
- Çok katlı bir haritada merdivenlerle (▲ / ⬇) dolaşılır. Sandıklar İngilizce soruyla açılır
  (Türkçesinden İngilizcesini bul, resme bak, dinle ve bul); yanlışta sandık kapalı kalır, yeni soru gelir.
  Göz mağarasında boşluk doldurma, çıkış kapısında harfleri doğru sıraya dizme sorusu vardır.
- Düşmana arkasından sessizce yaklaşılırsa vuruş 3 kat güçlüdür; görünen öğrenci mağaraya saklanabilir.
  Altınla, anahtarla açılan dükkândan iksir ve büyü yüzüğü alınır. Dükkândaki ürün adı ve fiyatı İngilizcedir.
- 2., 4. ve 6. bölümde patron vardır: kalkanını kırmak için cümlenin boşluğuna uyan kelime küresine vurulur.
- Klavye: oklar / A D yürü, Boşluk / W zıpla, S / ↓ aşağı ve gir, F yumruk, K büyü, Q / E iksir, R yüzük değiştir.
- Can biterse "Tekrar Dene" son geçilen fenerden sürer; topladıkları kalır.
- Yıldız: hiç yenilmeden ve en çok 2 yanlışla 3, en çok 1 yenilgi ve 6 yanlışla 2, yoksa 1.
- Raporda "Kayıp Kardeş" sütunu yıldız alınan bölüm sayısını ve toplam yıldızı gösterir (ör. 🏰 2/6 · ★ 5);
  CSV'de "Kayıp Kardeş (bölüm)" ve "Kayıp Kardeş (yıldız)" sütunları vardır. Oynanan süre günlük 1,5 saate sayılır.

Dolabım (yalnız 4. sınıf; 5. sınıfta yoktur):
- Bölüm haritasındaki "🎒 Dolabım" butonuyla açılır. Öğrenci topladığı yıldızlarla
  açılan kıyafetleri ve evcil hayvanları karakterine takar. Düğmedeki "5/14",
  14 eşyadan 5'inin açık olduğunu gösterir.
- Eşyaya dokununca takılır, yeniden dokununca çıkar; İngilizce adı sesli okunur.
  Kilitli eşyada kaç yıldızda açılacağı yazar.
- Yıldız harcanmaz; toplam yıldız yettikçe eşya açılır ve açık kalır:
     3 kasket (cap)             34 taç (crown)
     6 atkı (scarf)             40 tavşan (rabbit)
    10 kedi (cat)               46 bot (boots)
    14 gözlük (glasses)         52 pelerin (cape)
    18 sırt çantası (backpack)  60 papağan (parrot)
    23 köpek (dog)              68 sihirbaz şapkası (wizard hat)
    28 şapka (hat)              75 altın pelerin (golden cape)
  75 yıldız, 25 bölümün hepsinde 3 yıldız demektir. Yeni açılan eşya bölüm
  sonunda "🎁 Yeni" diye yazar.
- Kıyafetler yalnız süstür. Evcil hayvan öğrencinin peşinden gelir ve bölümde bir
  kez, ilk yanlıştan sonra o sorunun doğru balonunu gösterir. Yanlış yine can
  götürür ve yıldızı düşürür.
- Seçim öğrencinin kaydındadır, internetteki sitede öbür cihazına da gelir.
  Raporda görünmez; "Sıfırla" seçimi de siler.
- "Öğretmen" adıyla girince bütün eşyalar açıktır.

Öneri ve istek sekmesi:
- Her bölümde bütün sorular bitince, bayrağa gitmeden önce "Öneri ve İstek"
  sekmesi açılır. Öğrenci en fazla 5 cümle (500 harf) yazıp gönderir ya da
  "Geç" der. Yalnız internetteki sitede açılır.

Öğrenci listesini değiştirme: data/students.js dosyasını Not Defteri ile açıp
window.STUDENTS listesine isim ekleyin ya da çıkarın (UTF-8 olarak kaydedin).

ÖNEMLİ: İnternetteki sitede (veritabanı bağlıysa) bütün cihazlardaki kayıtlar
ortaktır: rapor hangi cihazdan açılırsa açılsın herkesi gösterir. "Yenile" son
durumu getirir. İnternet kesilirse oyun cihaza kaydeder, sonra gönderir.
index.html çift tıklanarak açılırsa kayıt yalnız o bilgisayarda kalır.

Cihaz sınırı (internetteki sitede):
- Her öğrenci kendi adıyla en fazla 2 farklı cihazdan (telefon, tablet,
  bilgisayar) girebilir. 3. cihazda "Bu adla zaten 2 farklı cihazdan girilmiş"
  uyarısı çıkar.
- Bir cihazdan da en fazla 2 farklı adla girilebilir. 3. adda "Bu cihazdan zaten
  2 farklı adla girilmiş" uyarısı çıkar. Okul bilgisayarı ya da kardeşlerin
  ortak tableti gibi paylaşılan cihazlarda 3. öğrenci giremez.
- Raporda "Cihaz" sütunu öğrencinin girdiği cihazları gösterir (ör. "📱 2/2",
  "Android telefon · Chrome"). Aynı cihazdan başka bir öğrenci de girdiyse
  altında "ayrıca: ..." ile adı yazar.
- "Cihazları sil" butonu öğrencinin cihazlarını siler ve adını o cihazlardan
  çıkarır; ilerlemesi silinmez. Cihaz değiştiren öğrenci için kendi satırındaki
  butona basın. Bir cihazda 2 ad dolduğu için giremeyen öğrenci için o cihazı
  kullanan öbür öğrencilerden birinin ("ayrıca" yazan) satırındaki butona basın.
- Aynı cihazda başka tarayıcı açmak ya da tarayıcı verilerini silmek yeni cihaz
  sayılır.


2) OYUN NASIL OYNANIR
---------------------
YENİ: Her bölüm 3 aşamadan oluşur. Aşamalar arasında kilitli bir kapı vardır;
aşama bitince kapı açılır ve öğrenci sağa ilerler (düşerse açılan kapının
gerisine dönmez). Öğrenci geçince kapı arkasından kapanır; biten aşamaya
geri dönülemez:
  Aşama 1 - Kelime Eşleştirme : Türkçe/İngilizce kelimenin karşılığını seç.
  Aşama 2 - Boşluk Doldurma   : Cümledeki boşluğa gelen kelimeyi seç.
  Aşama 3 - Cümle Kurma       : Cümlenin kelimelerini doğru sırayla seç.
Seçim: Balonun ALTINDAN zıplayıp kafayla vurun. Üstünden atlamak, üstüne
düşmek ya da yanından geçmek seçim sayılmaz. Yakındaki
balon sarı parlar.
Dur ve zıpla: Balonun altında durup (ya da yavaş yürürken) zıplamak gerekir.
Koşarak zıplayan karakter balonun içinden geçer, kelime seçilmez; böylece
canavardan kaçarken ya da engelden atlarken yanlışlıkla can gitmez. İlk iki
seferde ekranda "Kelimeye vurmak için altında dur, sonra zıpla!" yazar.
Boşluk doldurma ve cümle kurma içerikleri data/sentences.js dosyasındadır.

Kaldığı yerden devam (4. sınıf): Öğrenci bir aşamayı bitirince kaydedilir.
Bölümden çıkarsa, günlük süresi dolarsa ya da canı biterse o bölüme girince
"Devam et" ya da "Baştan başla" seçebilir; haritadaki kartta "▶ 2. aşama" gibi
yazar. Devam edince canı tam olur, puanı ve önceki yanlışları sayılmaya devam
eder (yıldız için). Aşamanın ortasında çıkan o aşamanın başından sürdürür.
İnternetteki oyunda öteki cihazdan da devam edilebilir.

Tuğlalar ve gökyüzü: Tuğlalara alttan kafayla vurulunca kırılır. Ahşap
bulutlara basarak gökyüzüne çıkılabilir; bulutlar kırılmaz ve alttan içinden
geçilir. Gökyüzüne çıkmak zorunlu değildir. Bütün tuğlalar kırılsa bile bölüm
bitirilebilir.

Bölüm sonu: Üç aşama bitince okulun kilidi açılır. Öğrenci Türk bayrağının
yanındaki okula girerek bölümü bitirir (5. sınıf: AZİMLİ ORTAOKULU, 4. sınıf:
AZİMLİ İLKOKULU). Okula girerken süre durur.

Canavarlar: Her bölümde data/names.js listesindeki her ad için bir canavar
vardır (giriş yapan öğrencinin kendi adı hariç). Yürüyen, koşan, uçan (arı /
yarasa), zıplayan ve hayalet türleri vardır; şapka, taç, fiyonk gibi
süsleri rastgele değişir. Bir canavara dokunmak 1 can götürür; canavarın
üstüne zıplayıp basınca canavar ölür. İlk bölümlerdeki canavarlar yavaştır.

Aşamalarda:
- 1. aşamada ekranın üstünde bir kelime yazar. Örnek: "Bul: elma".
  Öğrenci, bu kelimenin İngilizcesini (apple) taşıyan balona altından zıplar.
- İleri bölümlerde soru ters yönde de gelebilir:
  "Find: apple → Türkçesi?" Bu durumda balonlarda Türkçe kelimeler yazar.
- 4. sınıfta üç soru türü daha vardır:
  "Resimdeki ne?" : Yalnız resim görünür, öğrenci İngilizcesini seçer.
  "Dinle ve bul"  : Kelime yalnız sesli okunur (2. bölümden başlayarak). Kutuya
                    dokununca yeniden okunur. Ses kapalıysa bu soru gelmez.
  "Harfleri topla": 3. aşamanın başında kelimenin harfleri sırayla toplanır
                    (ünite 1 Zor bölümünden başlayarak 1, ileride 2 kelime).
                    Puan kelime bitince verilir; yanlış harf 1 can götürür.
- Doğru balonda kelime ya da cümle sesli okunur ve puan kazanılır.
- Üstteki soru kutusunda 🔊 varsa kutuya dokununca soru sesli okunur (cevabı
  söylemez: "Bul" sorularında Türkçe kelime, cümle kurmada Türkçesi okunur).
- Yanlış balonda bir can gider ve doğru cevap birkaç saniye üstte gösterilir.
- Dikenler, canavarlar ve çukurlar da can kaybettirir. Çukura düşen öğrenci
  bir can kaybeder ve yaklaşık 10 saniye önce bulunduğu güvenli yerden devam
  eder (bölümün başına dönmez).
- Her aşamanın ortasında küçük bir kontrol noktası (fenerli, yeşil flamalı
  direk) vardır. Öğrenci yanından geçince flama kalkar ve fener yanar; bundan
  sonra düşerse en geriye bu noktaya döner.
- Art arda 5 doğru balon 1 can kazandırır ("+1 ❤️" yazısı çıkar). Can
  bölümün başlangıç canını aşmaz. Yanlış balon seriyi sıfırlar. Kelime
  Canavarı dövüşünde ve bonus/sarmaşık sorularında bu kural yoktur.
- Can sayısı: 5. sınıf 10; 4. sınıfta 1-4. bölümler 10, 5-10. bölümler 15,
  11-20. bölümler 20 can. "Öğretmen" sınırsız, Kelime Canavarı dövüşü 15 can.
- Canlar bitse ya da süre dolsa bile ceza yoktur; "Tekrar dene" ile bölüm
  yeniden başlar.

Yıldızlar:
  3 yıldız: hiç yanlış balon seçmeden, süre dolmadan bitirmek
  2 yıldız: en fazla 1 yanlış
  1 yıldız: bölümü bitirmek
Yıldızı yalnız yanlış balon düşürür; canavara çarpmak ya da düşmek düşürmez.
Bir bölümden en az 1 yıldız alınınca sonraki bölüm açılır (4. sınıfta 1-5.
ünitelerin 2. bölümünden sonra önce o ünitenin zor bölümü açılır).


3) KONTROLLER
-------------
Klavye:
  Sola / sağa git : Sol ok, sağ ok  veya  A, D
  Zıpla          : Boşluk, yukarı ok veya W  (uzun basınca daha yükseğe zıplar)
  Duraklat       : P veya Esc  (ekranda Devam, Yeniden başla, Harita, Çıkış)

Akıllı tahta / dokunmatik ekran / fare:
  Sol alttaki  ◀ ▶  butonları : yürümek
  Sağ alttaki  ▲   butonu     : zıplamak
  Sağ üstteki  ❚❚  butonu     : duraklatmak
Dokunmatik butonlar Ayarlar > "Dokunmatik butonları göster" ile gizlenebilir
(klavye kullanılan bilgisayarlarda ekranı sadeleştirir).

Telefon: Oyun hep yatay görünür. Telefon dik tutulursa görüntü yan döner; telefonu
  yan çevirin. Yalnız ad ve şifre yazılan ekranlar dik kalır (klavye için).

Telaffuz (4. sınıf): Bölüm sonunda öğrenci kelimeyi dinler (önce normal, sonra yavaş;
  🔊 Dinle ve 🐢 Yavaş dinle ile tekrar), mikrofona söyler; doğru
  anlaşılmadan okul açılmaz. Mikrofonu çalışmayan dinleyip seçerek geçer; raporda
  🎤 söyleyerek, 🎧 dinleyerek geçilen bölüm sayısıdır. js/config.js içindeki
  SPEECH_STAGE ile açılır; kapalıyken site adresine ?telaffuz=1 ekleyip deneyin.
  Sorulan kelime sayısı haritadaki 1. bölümde 2'dir, her bölümde 1 artar, en
  çok 10 olur (sonraki bölümlerde bu aşama daha uzun sürer).

Konuşma (4. sınıf): Telaffuzdan hemen sonra, okul açılmadan önce küçük mor bir
  canavar ünitenin temel kalıbıyla soru sorar (ör. "Can you swim?"); soru
  ekranda yazar, Türkçesi altında görünür ve sesli okunur. Öğrenci 🎤 Cevap ver
  ile cümleyle cevap verir (ör. "Yes, I can."). Tek kelime yetmez, cümle
  gerekir; küçük farklar (kısaltma, rakam, fazladan bir iki kelime) sorun
  olmaz. Soru sayısı ilk bölümlerde 1, sonra 2, son bölümlerde 3'tür.
  Yanlışta can ve puan gitmez; canavar "Şöyle diyebilirsin: ..." diye örnek
  cevap okur. Mikrofon çalışmazsa (izin yok, tarayıcı desteklemiyor, ses
  duyulmuyor) "Dinleyerek devam et" çıkar: öğrenci 4 cevaptan doğrusunu seçer
  (🔊 ile seçenekleri dinleyebilir; evet/hayır sorularında iki doğru cevap da
  kabul). Bu aşamada süre durur. Sonuç rapordaki "Konuşma" sütunundadır.
  Sorular data/konusma4.js dosyasındadır. "Where is the cup?" gibi açık uçlu
  sorularda doğru yer ekranda görünmediği için birkaç cevap kabul edilir;
  soruları gözden geçirmeniz önerilir.
  Mikrofon ve gizlilik koşulları telaffuzla aynıdır.

Site güncellemesi: Son sürümler kayda yeni alanlar (konuşma sonucu, Dolabım
  seçimi) ekler. Siteyi ve sunucuyu (api klasörü) birlikte yayımlayın (Vercel'e
  hepsi birden gider); yalnız oyun dosyaları güncellenirse bu bilgiler ortak
  kayda yazılmaz.

Süre, bonus ve avatar:
  5. sınıfta her bölümün süresi 4 dakikadır (js/config.js, LEVEL_TIME);
  4. sınıfta 1-4. bölüm 5 dakika, 5. bölüm 9 dakika, sonra her bölüm +1 dakika
  (LEVEL_TIME_4, LEVEL_TIME_4_FROM, LEVEL_TIME_4_EXTRA, LEVEL_TIME_4_STEP).
  Gökyüzü isteğe bağlıdır: yıldız 10, altın balonlu bonus sorusu 200 puan.
  Sarmaşık (her bölümün 1. aşaması, 4. ve 5. sınıf): filizli yeşil tuğlaya alttan vurun.
  Sarmaşıkta zıpla tuşunu basılı tutan tırmanır. Tepede doğru kelime 100 puan;
  düşen öğrenci o denemede geri çıkamaz.
  Bonusta yanlış cevap can götürmez. Yukarı çıkılmasa da bölüm biter.
  Hamburger ilk aşamanın ilerisinde, tuğlaların üstündedir: tuğlaya çıkıp zıplayın.
  Hamburger tuğlaya alttan vuran karakter büyür, can kaybedince küçülür.
  Aşamalar bitince bayrağa ne kadar yüksekten değilirse o kadar puan (100-500).
  Öğrenci avatarının türü data/genders.js dosyasındadır ("kiz" / "erkek");
  yeni öğrenciyi students.js ile birlikte oraya da yazın.

Müzik ve ses:
  Ayarlar > "Müzik" yalnız arka plan müziğini, "Ses" ise müzik dahil bütün
  sesleri açar ya da kapatır. Kelimeler okunurken müzik kendiliğinden kısılır.


4) KELİME EKLEME VE DEĞİŞTİRME
-------------------------------
Kelimeler data/words.js dosyasındadır. Dosyayı Not Defteri ile açabilirsiniz
(Not Defteri'nde kaydederken kodlama "UTF-8" olmalıdır; aksi hâlde ç, ğ, ı,
ö, ş, ü harfleri bozulur).

Her tema şu şekildedir:

  { id: "school", title: "Okul Hayatı", titleEn: "School Life", color: "#2F6FD6",
    words: [
      { en: "pencil", tr: "kurşun kalem", emoji: "✏️" },
      { en: "book", tr: "kitap", emoji: "📕" },
      ...
    ] },

Yeni bir kelime eklemek için ilgili temanın words listesine, diğer satırlar
gibi bir satır ekleyin. Örnek:

      { en: "apple", tr: "elma", emoji: "🍎" },

Kurallar:
- Her satırın sonunda virgül olmalı. Tırnak işaretleri (") eksik olmamalı.
- en: İngilizce kelime, küçük harfle (özel isimler hariç), en fazla 12 harf.
- tr: Türkçe karşılığı, tek ve net bir anlam, en fazla 14 harf.
- emoji: isteğe bağlıdır; istemezseniz  { en: "apple", tr: "elma" },  yazın.
- Aynı tema içinde aynı İngilizce ya da Türkçe kelime iki kez olmamalı.
- Her temada 20 kelime vardır; en az 18 önerilir (bölümler rastgele seçer).
- Bir kelimenin İngilizcesi ile Türkçesi aynı yazılmamalı.
- Tema id'lerini (school, classroom, personal, family, neighbourhood,
  world, nature, universe) ve sıralarını DEĞİŞTİRMEYİN.

Cümleler data/sentences.js dosyasındadır; her temada 6 boşluk doldurma (fill)
ve 6 cümle kurma (build) vardır. Örnek satırlar:

      { s: "I write with a ___.", a: "pencil", tr: "Kurşun kalemle yazarım." },
      { en: "This is my book.", tr: "Bu benim kitabım." },

- fill: Boşluk ___ (üç alt çizgi) ile yazılır. a (cevap), aynı temanın
  kelime listesindeki en ile harfi harfine aynı olmalı; değilse soru çıkmaz.
- fill: Aynı temadaki başka bir kelime de boşluğa uymamalı.
- build: Tek bir doğru sıra olmalı; en fazla 6 kelime önerilir. Bir kelime iki
  kez geçerse cümle oyunda çıkmaz. Cümle içinde virgül kullanmayın.

Değişiklikten sonra dosyayı kaydedip tarayıcıda sayfayı yenileyin (F5).
Oyun açılmazsa büyük olasılıkla bir virgül ya da tırnak eksiktir; F12 ile
açılan konsolda hata satırı görülebilir.


5) İLERLEMEYİ SIFIRLAMA
-----------------------
"Bütün ilerlemeleri sıfırla" butonu iki sınıftaki herkesi bütün cihazlarda
sıfırlar (iki kez onay ister, geri alınamaz). Önce Excel (CSV) indirin.

Öğretmen Girişi > rapor ekranında ilgili öğrencinin satırındaki "Sıfırla"
butonuna basın ve onaylayın. O öğrencinin tüm yıldızları silinir, yalnızca
1. bölüm açık kalır.
İlerleme o bilgisayardaki tarayıcıda saklanır. Farklı bir tarayıcıda ya da
gizli pencerede oyun baştan başlar. Tarayıcı geçmişi/site verileri
temizlenirse ilerleme de silinir.


6) BÖLÜMLERİN ZORLUK YAPISI
---------------------------
16 bölüm vardır; 8 temanın her biri için 2 bölüm:
  1–2   Okul Hayatı (School Life)
  3–4   Sınıf Hayatı (Classroom Life)
  5–6   Kişisel Hayat (Personal Life)
  7–8   Aile Hayatı (Family Life)
  9–10  Mahalle ve Şehir (Life in the Neighbourhood & City)
  11–12 Dünyada Yaşam: yiyecekler (Life in the World)
  13–14 Doğada Yaşam (Life in Nature)
  15–16 Evren ve Gelecek (Life in the Universe & Future)

Bölümler ilerledikçe zorluk kademeli olarak artar:
- Bulunacak kelime, boşluk doldurma ve cümle sayısı artar.
- Haritadaki balon sayısı arttıkça yanlış seçenekler çoğalır.
- Canavarlar hızlanır.
- İleri bölümlerde sorular karışık yönde gelir (TR→EN ve EN→TR).
- Her bölümde süre sınırı vardır; kalan süre ek puan kazandırır.
- Harita zorlaşır: çukurlar, dikenler, hızlı düşmanlar, hareketli ve
  çöken platformlar.
Her bölümün kelime sayısı ve karışık yönü js/levels.js dosyasında wordCount
ve mixed değerleriyle tanımlıdır. Süre bütün bölümlerde aynıdır (js/config.js,
LEVEL_TIME); oradaki timeLimit değeri kullanılmaz. Boşluk doldurma ve cümle
sayıları js/stages.js dosyasındadır.
