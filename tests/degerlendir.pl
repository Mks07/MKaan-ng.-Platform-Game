# Test çıktısını değerlendirir: perl degerlendir.pl <test|ses> sonuc.txt
# Başarısızsa nedenleri yazar ve 1 ile çıkar.
use strict;
my ($mode, $file) = @ARGV;
open(my $h, '<', $file) or die "dosya yok: $file\n";
my @l = <$h>;
close $h;
s/\r?\n$// for @l;
my $all = join("\n", @l);
$all =~ s/&gt;/>/g;
my @bad;
# ($$) prototipi sart: yoksa basarisiz regex bos liste dondurur ve denetim hep gecer
sub need($$) { my ($ok, $why) = @_; push @bad, $why unless $ok; }

need($all !~ /HATA|ISTISNA/, "HATA ya da ISTISNA satırı var");
need($all =~ /^konsol hatalari: 0\s*$/m, "konsol hatası var ya da test yarıda kaldı");

if ($mode eq 'test') {
  my $ok = () = $all =~ /^B\d+: ok /mg;
  need($ok == 16, "harita testi: $ok/16");
  my ($lives) = $all =~ /^can sabiti: (\d+)/m;
  need(defined $lives, "can sabiti satırı yok");
  $lives = -1 unless defined $lives;
  my $oy = () = $all =~ /^oyna B\d+: son=levelEnd yanlis=0 kafaVurulamayan=0 .*zaman durdu=true can=$lives\s*$/mg;
  need($oy == 16, "baştan sona oynama: $oy/16");
  while ($all =~ /gok\[([^\]]*)\]/g) {
    my $g = $1;
    while ($g =~ /(\d+)\/(\d+)/g) { need($1 == $2 && $2 > 0, "gökyüzüne ulaşılamıyor: $g"); }
  }
  my $icerik = () = $all =~ /^icerik (?!bolumler)\w+: ok/mg;
  need($icerik == 18, "içerik testi: $icerik/18 tema");
  need($all =~ /^bulut kod: ayri=true harf=true adsiz=true/m, "öğrenci kodları");
  need($all =~ m{^dokunmatik ziplama: ilk=true ikinci=true birakinca=false/false ucuncu=true iki parmak=true/true biri kalkinca=true hepsi=false\s*$}m, "dokunmatik zıplama (takılı parmak)");
  need($all =~ m{^dur ve zipla: duran=true/false yavas=true/false kosan=false/true\s*$}m, "dur ve zıpla (koşarak zıplayan balona vurmaz)");
  # Cümle Kurma yakınlığı: cümleler rastgele seçildiği için ortalama oynar (ölçülen 35-44); eski dağılım ~70
  for my $g (5, 4) {
    need($all =~ /^cumle yakinligi $g: bolum=(\d+) ort=(\d+) /m && $1 > 0 && $2 <= 55, "cümle kelimeleri yakın ($g. sınıf)");
  }
  need($all =~ /^birlestir: 3,3,2,700,7,3,6,7 /m && $all =~ /^bozuk veri: 41,3,1,1000000,0, /m, "kayıt birleştirme");
  need($all =~ /^sunucu: dbsiz=503 listedisi=404 iki cihaz=7\/3 silinemez=0\/3 rapor=200\/1 yanlis=401 dosyadaki sifre=401 tanimsiz=503\/sifre-tanimsiz 503 sifresiz sifirla=401 sifirla=1 eski geri gelmez=0\/1 yeni=1 eski numara=true digerleri=true cok deneme=429 buyuk=400/m, "ortak kayıt sunucusu");
  need($all =~ /^istemci: ilk=1 baska cihazdan=4\/5 cevrimdisi=bekliyor\/1\/5 sonra=0 sunucuda=5\/4 yanlis sifre=admin rapor=report\/true satir=4 \/ 25 sifirlandi=0 \/ 25\/1 internetsiz rapor=admin\/true/m, "ortak kayıt istemcisi");
  need($all =~ m{^cihaz sunucu: bir=200 iki=200 ayni=200 ucuncu=403/cihaz-sinir ucuncu sync=403 kodsuz sync=200 bozuk=400 listedisi=404 ikinci ad=200 ucuncu ad=403/ad-sinir/true ucuncu ad sync=403 raporda=2/Windows · Edgeb/2 adlar=2/2 sifresiz sil=401 sil=200 cihazda kalan=1/true ad acildi=200 sonra=200\s*$}m, "cihaz sınırı sunucusu");
  need($all =~ m{^cihaz istemci: dolu=student/true sutun=📱 2/2/2 silindi=true giris=map kayitli=1/true/true cihaz adlari=2 ucuncu ad=student/true ayrica=true\s*$}m, "cihaz sınırı istemcisi");
  need($all =~ /^eski numara raporda: 0 /m && $all =~ /^eski numara kaydi: 0 \(0\) adli: (\d+) \(\1\)/m, "eski numaralar");
  need($all =~ /^toplu sifirlama: sifresiz=401 vazgecince=2\/9 kayit=true kirli=0 cihaz=1 ekran=report eski cihaz=1\s*$/m, "toplu sıfırlama");
  need($all =~ m{^gunluk birlestir: 900/600/0 }m, "günlük süre birleştirme");
  need($all =~ m{^yanlis kelime: kayit=1/1/1 ayni denemede=1 tekrar=1/true hedef=(\d+)/\1 balonda=true hud=true dogru=0/1 sonra=0 dusme=2/2 durum=gameOver rapor=↓2/true/2 eski=\{\}/\{\}/0/true\s*$}m, "yanlış kelime tekrarı ve düşme sayısı");
  need($all =~ m{^yanlis birlestir: cat=2/0 dog=true dusme=5/1 ters=true eskiyle=1/2 sinir=30/20 bozuk=0\s*$}m, "yanlış kelime ve düşme birleştirme");
  need($all =~ m{^hoca sunucu: hoca yanlis=401 hoca=200 ogretmen sifresiyle=401 listedisi=404 bos=400 oneri=200 raporda=1/3\s*$}m, "Öğretmen ve öneri sunucusu");
  need($all =~ m{^yenilikler: veri=\d+/true/true harita=map/true bolumde=news/news/[1-4] sure durdu=true tamam=playing/null/true tekrar=playing baska=news yeni=news/1/true\s*$}m, "Yenilikler kartı (bölüme girince)");
  need($all =~ m{^hoca istemci: 5\. sinifta=false/student/true ogretmen5=5/0/playing/Infinity/❤️ × ∞ sifre satiri=true yanlis=student/true giris=map/true kilitli=0/25 yenilik=news/[1-4] sinif=4 can=Infinity/true oneri ekrani=feedback/feedback/true alti cumle=feedback/true gonderince=playing/true sunucuda=2/0 rapor sekmesi=2/Öğretmen/true\s*$}m, "Öğretmen girişi (5. ve 4. sınıf, sınırsız can) ve öneri sekmesi");
  need(index("\n$all\n", "\n" . q~devam: ilk=playing bitmeden=false/false kayit=1/1/0/true/20 sonraki yanlis=2 rozet=▶ 2. aşama sor=devamSor/devam/▶ 2. aşamadan devam et/false vazgec=map/true devam=playing/1/true/true can=true yanlis=2 puan=true sure=true canavar=0/true geride=false/false/0/2/null/false kontrol sessiz=true iki=2 oyun bitti=gameOver/▶ 3. aşamadan devam et/true rapor=0,0>1,3 e/r=3/3 surdu=2/true/true/3/true~) >= 0, "kaldığı yerden devam");
  need(index("\n$all\n", "\n" . q~devam sonu: uc=3/true rozet=▶ Telaffuz telaffuz=speech/-1/-1 kapi=true telaffuzsuz=▶ Okul okul=true/true kazandi=1,3>2,3 yildiz=1 silindi=true/0 bastan=0/false/0/0 yeniden=0/false cikis=true sinif5=1/null~) >= 0, "devam: telaffuz, bitirme, baştan başlama");
  need(index("\n$all\n", "\n" . q~devam birlestir: sonraki=true silme=true ayri=true eski={} alansiz=true bozuk={"3":{"p":3,"e":0,"r":0,"s":0,"z":86400,"t":"2026-01-01T10:00:00.000Z"}} sifirlama={}~) >= 0, "devam kaydının birleştirilmesi");
  need(index("\n$all\n", "\n" . q~devam sunucu: 200 0/2/500~) >= 0, "devam kaydı sunucuda");
  need($all =~ m{^soru turleri: ok resim=true dinle=true en2tr=true tr2en=true harf=0,0,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2 }m, "soru türleri (4. sınıf)");
  need($all =~ m{^dinle sorusu: okundu=true dokun=true sirayla=true ses kapaninca=tr2en/true ses yokken dinle=0 sinif5=false/2\s*$}m, "dinle sorusu");
  need($all =~ m{^harf topla: kutu=true/true/Kelime 1/1 yanlis=-1/1/true ara=0/0 bitti=100/1/1 okundu=true sirada=1/true cumle=Cümle 1/2\s*$}m, "harfleri topla");
  need($all =~ m{^cumle yeri: true/true ust uste=0\s*$}m, "Cümle Kurma balonları üst üste");
  need($all =~ m{^sokak: 5\. sinif gizli=true anlatim=fightIntro/true/true basla=fight/15/13/6511 tur=ok/40 yanlis1=15/1/true/true/true yanlis2=14/2 uzak=2/3 dogru=3/1/1/0 para=4 kacan=0 saldiri=1/0 tekme butonu=true/true hareket=yumruk1,yumruk2,yumruk3 tekme1,tekme2,tekme3 yumruk1\+tekme1 havaTekme havaYumruk ucan kaldir=yumruk3>ucus/true>(?:dur|bekle)/false/2 yere=1/true/true birlikte=1/2 yeniden=fight/0/15 kaybetti=fightEnd/gameover market=market/10/18/true/true al=11/13/1 sira=1 patron=true/9 hamle=1,0,1,0,0,1 cant=true/3 devam=fight/1/18/7/15/true oyna=win/true son=fightEnd/levelend kayit=\{"k":4,"y":3\} birlestir=\{"k":4,"y":3\}\{"k":4,"y":0\}\{"k":0,"y":0\}\s*$}m, "Sokak Kahramanı");
  need($all =~ m{^sokak oyuncu: \d+ sn \(kisim sonlari \d+,\d+,\d+\), can -[0-9], }m, "Sokak Kahramanı: basit oyuncu");
  need($all =~ m{^sokak sonrasi canavar: fight/0/0 tekme butonu=false\s*$}m, "Sokak Kahramanı'ndan sonra Kelime Canavarı");
  # Kayıp Kardeş (kardesTests): harita sayaçları KardesHarita.dogrula ile; harita değişirse buradaki sayılar da değişir
  my %kh = (1 => 'genislik=100 sandik=4 anahtar=1 dukkan=1 gizlen=2 goz=0 ates=3 dusman=7 fener=2 rehber=6 ulasilan=44/44 patron=yok kafes=0',
            2 => 'genislik=120 sandik=5 anahtar=1 dukkan=1 gizlen=2 goz=1 ates=3 dusman=8 fener=2 rehber=3 ulasilan=40/40 patron=nobetci kafes=0',
            3 => 'genislik=120 sandik=5 anahtar=1 dukkan=1 gizlen=2 goz=2 ates=4 dusman=10 fener=2 rehber=2 ulasilan=42/42 patron=yok kafes=0',
            4 => 'genislik=140 sandik=6 anahtar=1 dukkan=1 gizlen=3 goz=2 ates=5 dusman=11 fener=2 rehber=3 ulasilan=48/48 patron=buz kafes=0',
            5 => 'genislik=130 sandik=6 anahtar=1 dukkan=1 gizlen=3 goz=2 ates=5 dusman=10 fener=2 rehber=3 ulasilan=46/46 patron=yok kafes=0',
            6 => 'genislik=150 sandik=8 anahtar=1 dukkan=1 gizlen=3 goz=2 ates=6 dusman=12 fener=3 rehber=3 ulasilan=54/54 patron=kral kafes=1');
  for my $b (1 .. 6) { need(index("\n$all\n", "\nkardes harita B$b: ok $kh{$b} oyun=ok\n") >= 0, "Kayıp Kardeş haritası B$b"); }
  need($all =~ m{^kardes giris: 5\. sinif gizli=true secim=fightSelect/6 kartlar kilit=false,true,true,true,true,true anlatim=fightIntro/true basla=fight/100/50 asagi butonu=true buyu=✨ halka=false/null\s*$}m, "Kayıp Kardeş: giriş");
  need($all =~ m{^kardes fizik: zipla(?:&lt;|<)kat=true merdiven yukari=true tepe=true asagi=true delik dus=true\s*$}m, "Kayıp Kardeş: fizik ve merdiven");
  need($all =~ m{^kardes gizlilik: uyuyan uyanmaz=true gorus=supheli>fark saklan=true/kayip kayip>devriye=true saklida hasar=0 cikis=true\s*$}m, "Kayıp Kardeş: gizlilik");
  need($all =~ m{^kardes dovus: on=10 arka=30 uyuklayan=30 uyuyan=oldu kelime karti=true/1 altin>0=true mp=50\s*$}m, "Kayıp Kardeş: dövüş ve arkadan vuruş");
  need($all =~ m{^kardes buyu: kalkan=0/40/true dalga=20/2/42 ates=40/oldu/38 mp yetmez=yok hayalet yumruk=3/dalga=20\s*$}m, "Kayıp Kardeş: büyü");
  need($all =~ m{^kardes iksir: hp=50>100 mp=10>40 sayi=0/0 bos=degismez dolu=1 dokunma=true/90/0\s*$}m, "Kayıp Kardeş: iksir");
  need($all =~ m{^kardes sandik: soru=secim/3 tipler=dinle,resim,tr yanlis=kapali/1/yeni dogru=acik/anahtar\+1 kart=false\s*$}m, "Kayıp Kardeş: sandık");
  need($all =~ m{^kardes dukkan: anahtarsiz=kapali/SHOP: 1 KEY anahtarla=acik/0 fiyat=twenty,twenty,thirty,fifty al=kalkan/-30 yetmez=false/10 cik=true\s*$}m, "Kayıp Kardeş: dükkân");
  need($all =~ m{^kardes ates: hasar=8 tekrar=0 kalkanla=0\s*$}m, "Kayıp Kardeş: ateş");
  need($all =~ m{^kardes goz: soru=secim/cumle yanlis=-10/ikinci dogru=\+15/kayboldu dusurmez=1\s*$}m, "Kayıp Kardeş: göz mağarası");
  need($all =~ m{^kardes rehber: acildi/durdu=true tamam=2\.satir gec=kapandi tekrar=acilmaz halka=false>true/dalga\s*$}m, "Kayıp Kardeş: rehber");
  need($all =~ m{^kardes kapi: kart=harf yanlis harf=1 dogru=win/fightEnd/levelend kapi=true\s*$}m, "Kayıp Kardeş: çıkış kapısı");
  need($all =~ m{^kardes patron: oda=true/giris/nobetci kalkanli hasar=0 soru=soru/3 yanlis kure=-10/1 dogru kure=kirik/yorgun vurus=10 sure doldu=saldiri bitti=win/fightEnd/levelend\s*$}m, "Kayıp Kardeş: patron");
  need($all =~ m{^kardes kurtar: kafes=kilit>acik kurtarildi=true son=fightEnd/levelend baslik=Minik'i kurtardın! 🎉 sonraki=false\s*$}m, "Kayıp Kardeş: kurtarma");
  need($all =~ m{^kardes yeniden: kaybetti=fightEnd/gameover fener=54/54 yandi=true altin korundu=true hp=100 olum=1 durum=fight\s*$}m, "Kayıp Kardeş: fenerden yeniden");
  need($all =~ m{^kardes kayit: kayit=\{"1":3\} birlestir=\{"1":3,"2":1\} temiz=\{"1":3,"3":2\}\{\} rapor=🏰 2/6 · ★ 4 csv=2/4/true sunucu=200/\{"1":3,"2":1,"3":2\}\s*$}m, "Kayıp Kardeş: kayıt, rapor, sunucu");
  need($all =~ m{^kardes ogretmen: hp sabit=true hepsi acik=true bolum=4/fight\s*$}m, "Kayıp Kardeş: Öğretmen");
  need($all =~ m{^kardes sonrasi canavar: fight/0/0 tekme butonu=false asagi butonu=false buyu=false\s*$}m, "Kayıp Kardeş'ten sonra Kelime Canavarı");
  need($all =~ m{^kelime canavari: 5\. sinif buton=false 4\. sinif buton=true secim=fightSelect/10/9 kilitli=map anlatim=fightIntro/fightintro/5/15 bekler=true dovus=fight/0 can=15 hedef=5/5 yumruk butonu=true sakin=0 yumruk=true/true/true/0 uzak=true kirar=0/1 yesil=2/15 uyari=0/1/15/true/0/1 sirasiz=15/14/0 kirmizi=13/1 cumle=20/1/null kazandi=win/5 son=fightEnd/levelend/true kelime=5 buton=true kayit=\{"1":3\} tekrar=fight/0/true sonraki=fight/1/7 duraklat=paused/pause devam=fight kaybetti=fightEnd/gameover/true harita=map yumruk butonu=true acik=2\s*$}m, "Kelime Canavarı dövüşü");
  need($all =~ m{^kelime canavari seviye: hedef=5,7,9,11,13,15,17,19,21,23 manzara=10 sorun=yok kayit=10/true birlestir=\{"1":2,"2":3,"3":1\} sinir=\{"1":3\} eski=\{\}\s*$}m, "Kelime Canavarı seviyeleri");
  need($all =~ m{^kelime canavari hoca: fightSelect/10/Infinity/Infinity yildiz,puan=3,0,3,0\s*$}m, "Öğretmen: bütün dövüş seviyeleri açık, can sınırsız");

  need($all =~ m{^gunluk sure: dolu giris=student/true harita=map/true uyari=true bitince=login/student/true saniye=\d+ sayac=5400\s*$}m, "günlük süre sınırı");
  need($all =~ /^telaffuz ayari: true/m, "telaffuz ayarı");
  need($all =~ /^telaffuz kelime: ok en az (\d+)/m && $1 >= 4, "telaffuz kelimeleri");
  need($all =~ m{^eslesme: true,true,true,true,true,true,true / false,false,false,false,false,false,false\s*$}m, "telaffuz karşılaştırma");
  need($all =~ m{^telaffuz akis: speech/speech sure=true kilitli=true kelime=2 yanlis=0/1 can=true hata=0 duyulan=true sessiz=1 teklif=false teklifsiz gecilemez=true dogru=1 puan=100 dortte ayni=true beste degisti=true bitti=talk/false/false\s*$}m, "telaffuz akışı");
  need($all =~ m{^telaffuz kayit: konusmadan sonra=playing/true/true son=levelEnd kayit=2 ileri bolumde kelime=([3-9]|10)/\1 izinsiz teklif=true dinleme=listen/4 gizli=true yanlis secim=0 can=true gecti=true/true kayit=1 dinlerken=true haritaya cikis=true 5\. sinif=false/true\s*$}m, "telaffuz yedek yolu ve kaydı");
  # Konuşma aşaması (4. sınıf, data/konusma4.js; talkTests)
  need($all =~ m{^konusma icerik: ok unite=10 soru=(\d+) en az=(\d+)\s*$}m && $1 >= 40 && $2 >= 4, "Konuşma içeriği (her ünitede en az 4 soru, cevaplar kalıba uyar, çeldiriciler uymaz)");
  need($all =~ m{^konusma eslesme: true(?:,true){9} / false(?:,false){9}\s*$}m, "Konuşma cümle karşılaştırma");
  need($all =~ m{^konusma normal: it is seven oclock\|i cannot i am ok\|she is a actress\|what is twelve oclock a/an: She is an actress\.\|I have a cup\.\|An orange\s*$}m, "Konuşma normalleştirme ve a/an");
  need($all =~ m{^konusma akis: durum=talk/talk kilitli=true soru=1/1 okudu=true/talk okurken mikrofon=0/true sure durdu=true dinledi=1 yanlis=0/1 can=true hata=0 puan=0 duyulan=true ipucu=true uzgun=sad sessiz=1/1 dogru=100 sevindi=happy hemen acilmaz=false bitti=playing/true/true son=levelEnd kayit=2\s*$}m, "Konuşma akışı");
  need($all =~ m{^konusma kayit: ileri=talk soru=3/3 izinsiz teklif=true dinleme=listen/4/4 mikrofon gizli=true yanlis secim=0 can=true hata=0 secenek okundu=true secenek=3/3 kabul=3/3 evet-hayir=true gecti=true/true kayit=1 en iyisi=2 dinlerken=true haritaya=map 5\. sinif=false/true birlestir=\{"1":2,"2":2,"3":1\} sinir=\{"1":2,"2":0\} eski=\{\}\s*$}m, "Konuşma dinleyerek geçme, kayıt ve birleştirme");
  need($all =~ m{^konusma sunucu: 200 \{"3":2,"4":2,"5":2\}\s*$}m, "Konuşma kaydı sunucuda");
  need($all =~ m{^okuma destegi: once=true okurken mikrofon=0/true okuma bitince=1/true dugmeler=true yavas/normal=W.0\.6,W.0\.9 hedef=true/true dokunma=auto/none tik=true bosluk=true ipucu=false/0 ses kapali=0/false ses kapali telaffuz=0/1 yok=false/0\s*$}m, "okuma desteği");
  my $ib = () = $all =~ /^icerik bolumler: ok/mg;
  need($ib == 2, "bölümlerde yeterli soru yok");
  # 4. sınıf: LIVES_MID_FROM. bölümden LIVES_MID, LIVES_LATE_FROM. bölümden LIVES_LATE can
  my ($late, $from, $mid, $midfrom) = $all =~ /^can gec: (\d+) (\d+) orta: (\d+) (\d+)/m;
  need(defined $mid, "can gec satırı yok");
  $late = -1 unless defined $late; $from = 99 unless defined $from;
  $mid = -1 unless defined $mid; $midfrom = 99 unless defined $midfrom;
  # 25 bölüm: 20 normal (B1..B20) ve ünite 1-5'in zor bölümü (BZ1..BZ5); zor bölüm k, sonraki normal bölümün (2k+1) canını alır
  my $oy4 = 0;
  while ($all =~ /^oyna4 B(Z?)(\d+): son=levelEnd yanlis=0 kafaVurulamayan=0 .*zaman durdu=true can=(\d+)\s*$/mg) {
    my $id = $1 ? 2 * $2 + 1 : $2;
    $oy4++ if $3 == ($id >= $from ? $late : $id >= $midfrom ? $mid : $lives);
  }
  need($oy4 == 25, "4. sınıf baştan sona oynama: $oy4/25");
  need($all =~ m{^can sinifa gore: 4B4=$lives/true 4B5=$mid/true 4B10=$mid/true 4B11=$late/true 4B20=$late/true 4BZ2=$mid/true 4BZ5=$late/true 5B11=$lives/true 5B16=$lives/true\s*$}m, "4. sınıf 5+ bölümde $mid, 11+ bölümde $late can, 5. sınıfta $lives");
  need($all =~ m{^dusunce donus: sutun=1[2-6] can=-1 geri=10\.\d yerinde=true spawn=false kirik=-1/true/true canavar=true eskisi yok=true kapi=-1/true/true\s*$}m, "çukura düşünce güvenli yerden dönüş");
  need($all =~ m{^kapi kapanir: sinif5=32/32/32/32 sinif4=50/50/50/50 canavar=true/false\s*$}m, "geçilen kapı arkadan kapanır");
  need($all =~ m{^kontrol noktasi: sinif5=16/16 gok=0 zayif=0 diken=0 kenar=0 disarda=0 sinif4=25/25 gok=0 zayif=0 diken=0 kenar=0 disarda=0 gecince=false/true spawn=true dusus=-1/true ileri=true asama=1/true ikinci=true/true\s*$}m, "kontrol noktası");
  need($all =~ m{^can kazanma: dort=0 yanlis=-1 sifirdan4=-1 bes=0 yazi=true tavan=(\d+)/\1 seri=0 asama=\d\s*$}m, "art arda doğru cevapla can kazanma");
  need($all =~ /^sifre: oyunda=false dosyadan=admin\/true bos=admin/m, "öğretmen şifresi");
  need($all =~ m{^durakta cikis: playing paused/pause menu/menu kullanici=\S* kayit=true hud=false duraklat=false}m, "duraklat ekranında çıkış");
  need($all =~ /^giris basliklari: true true/m, "giriş başlıkları");
  need($all =~ /^5 kayitsiz: student 5 kayitli: map bolum=16/m, "5. sınıf girişi");
  need($all =~ /^4 kayitsiz: student,student,student,student etiket=Adını yaz:/m && $all =~ /^4 giris: map ad=true bolum=25 kart=25/m && $all =~ /^4 acilan=1 \(1\) 4 tekrar: map acilan=2 \(2\) kullanici=1 /m, "4. sınıf girişi ya da kaydı");
  need($all =~ m{^okul adi: AZİMLİ ORTAOKULU / AZİMLİ İLKOKULUs*$}m, "okul adı");
  need($all =~ /^cikista sinif=5 /m && $all =~ /^5 etiketi: Adını yaz: hepsi: (\d+) ogrenci=\1\s*$/m && $all =~ /^4 canavar: true turu yazilmamis=\d+ fazla=0/m, "çıkış ya da giriş etiketi");
  need($all =~ /^rapor: 4=(\d+)\/25 \(\1\/25\) 5=true\/16 /m && $all =~ /^silinince: 0 /m, "iki sınıflı rapor");
  need($all =~ /^5\. sinifta ogretmen: 0 /m && $all =~ /^ogretmen: ok ceviri=40 aralik=(\d+) sayi=(?:3,){24}3\s*$/m && $1 >= 5 && $all =~ /^kart acilmayan bolum: 0\s*$/m, "Müzeyyen Hoca yerleşimi ya da ipuçları");
  need($all =~ /^ogretmen karti: playing altindan=playing\/true kosarken=playing cikinca=teacher\/teacher ayak=true sure durdu=true metin=true ceviri=true clue=false ustundeyken=playing yeniden=teacher dokununca=teacher bosluk=playing can=0 puan=0/m, "Müzeyyen Hoca kartı");
  need($all =~ /^ekran: menu=true 844x390 olcek=0\.722 orta=480,270 giris=false ogretmen=false donus=true bilgisayar=false/m, "yatay ekran");
  need($all =~ /^tugla alttan: 2 \(2 beklenir\), iki karo arasi: 2 \(2\), ustten: 3 \(3\), bos ziplama: 3 /m, "tuğla kırma");
  need($all =~ /^yandan: 3 \(3\)/m && $all =~ /^yeniden kurulum: 3 \(3\)/m, "tuğla: yandan / yeniden kurulum");
  need($all =~ /^kilitliyken okul: state=playing entering=false/m, "kilitli okula girildi");
  need($all =~ /^hamburger: buyuk=true kutu=28x35 yerde=true ayak=468 \(468\) karo=\.\s*$/m, "hamburger büyütmüyor");
  need($all =~ /^kuculme: buyuk=false kutu=24x30 ayak=468/m, "küçülme");
  need($all =~ /hasar buyuk=false can=4/ && $all =~ /dusme buyuk=false can=3/, "can kaybında küçülme");
  need($all =~ /^yildiz: \+10 /m, "yıldız puanı");
  need($all =~ /^bonus sayisi: 3 /m && $all =~ /^bonus dogru: \+200 \(200\) can degisimi=0/m && $all =~ /^bonus yanlis: \+0 \(0\) can degisimi=0 kapandi=true hata=0/m && $all =~ /^sonda bonus: \+200/m, "bonus sorusu");
  need($all =~ /^bayrak yerden: 100\/levelEnd\/true \(100\) ziplayarak: [45]00\/levelEnd\/true/m, "bayrak puanı");
  need($all =~ /^kilitliyken bayrak: puan=0 giris=false/m, "kilitliyken bayrak puanı");
  need($all =~ /^avatar: cizilen=90 /m && $all =~ /^turu yazilmamis ogrenci: 0 fazla: 0/m, "avatar ya da genders.js eksik");
  need($all =~ m{^piksel avatar: ([1-9]\d*)/\1 bozuk=0 listede yok=0 cizilmeyen=0 4\. sinifta=0}m, "piksel avatar (avatars5.js)");
  need($all =~ m{^sarmasik: tuglasiz=hidden/true vurunca=growing buyudu=grown kosarken=false asili=true birakti=true/grown tepe=arrived ayakta=true kelime=[78] hud=true hedefte=0 dogru=\+100/1 yanlis=\+0/2 can=0 hata=0 bitti=true/[67] kalan=0 asama=0/0 dusunce=fallen/true can=0 tekrar=fallen/true hasar=true yeniden=hidden/0 buyuk=arrived sinif5=16/16 orta=[\d,]+ sinif4=25/25 orta=[\d,]+\s*$}m, "sarmaşık");
  need($all =~ m{^ates: 4\. sinif=25/25 ilk bolum=([1-9]\d*) parlama=true atis=([1-9]\d*) yon=true ses=([1-9]\d*) hasar=true korumali=false/true duvar=true/true 5\. sinif=0 dost=0/([1-9]\d*)\s*$}m, "ateş atan canavarlar");
  # 4. sınıf: haritadaki sıra 1,2,Z1,3,4,Z2,...; süre bölüm numarasına göre, zor bölüm sonraki normal bölümün süresini alır
  need($all =~ m{^zorluk: bolum=25 zor=5 sira=1,2,Z1,3,4,Z2,5,6,Z3,7,8,Z4,9,10,Z5,11,12,13,14,15,16,17,18,19,20 genislik=(\d+)\.\.(\d+) kelime=4\.\.9 doldurma=2\.\.4 cumle=1\.\.3 celdirici=0\.\.2 hiz=0\.5\.\.1\.1 pay=0\.15\.\.0\.4 bekleme=4\.\.2\.2 sure=5,5,5,5,5,9,9,10,11,11,12,13,13,14,15,15,16,17,18,19,20,21,22,23,24 telaffuz=2,3,4,5,6,7,8,9(?:,10){17} konusma=(?:1,){7}(?:2,){7}3(?:,3){10} sahne=8 parca=25 5\. sinif=16/16\s*$}m && $2 > $1, "4. sınıf zorluk eğrisi");
  need($all =~ m{^zor bolum: eski=1110/111110 2 gecince=01 yeni=1>2>Z1>3 acilan=2,2,3 z1 sonra=100 z5=1/10>11 kayit=2,2,3,3 kart=25/5/⭐ acik=1,2,⭐\s*$}m, "4. sınıf zor bölümleri (kilit, ilerleme, harita)");
  # 4. sınıf görsel efektleri (js/efekt.js; efektTests): 5. sınıfta etkisiz, 8 sahnede hava bütçe içinde (hava <= 36, ön plan <= 10),
  # duraklatınca donar, seri yazıları sırayla, titreme yalnız seri >= 3 ve <= 2 px (kamera değişmez), konfeti <= 80,
  # yanlışta yalnız duman, ayar kapalıyken hava 0, efekt açık / kapalı aynı girdiyle 300 karede oyuncu kutusu ve hızı eşit
  need($all =~ m{^efekt: sinif5=false/0/true sahne=8 (?:\w+=\d+(?:\+\d+)?,){7}\w+=\d+(?:\+\d+)? butce=true duraklat=paused/true/true/true seri=-,Güzel!,Harika!,Süper!,Mükemmel! sonra=-,Güzel! titreme=00111/0 sarsinti=true kamera=true yanlis=duman7/yazi0/titreme0 konfeti=(\d+)/true oyunda en cok=\d+ ayar=true/true fizik=true efekt=true/true\s*$}m && $1 <= 80, "görsel efektler (4. sınıf)");
  # 4. sınıf canlandırması (World._animDurum; animTests): iniş ezilmesi, koşu tozu (<= 6), 2,5 sn kırpma, 6 sn el sallama, okulda dans
  need($all =~ m{^canlandirma: inis=true/0\.\d+ sonra=1 toz=[1-6]/true kirpma=true\@\d+\.\d salla=true\@\d+\.\d dans=true/[01]\.\d\d evre=flag>walk>dance>in>close son=levelEnd sinif5=true/true\s*$}m, "karakter canlandırması (4. sınıf)");
  # Kıyafet (js/kiyafet.js; kiyafetTests): katalog sırası ve yıldızı, yuva kuralları, varsayılan boş, 5. sınıfta yok, 10 eşya iki gövdede 8 duruşta çizilir
  # (hata=tuval hatası/yarıda kalan çizim), piksel avatarda çağrılmaz, çıkarınca çizim eski hâline döner, aynı tohumla 300 kare aynı
  need($all =~ m{^kiyafet: katalog=14/true yuva=true varsayilan=true/true sinif5=true/true ciz=10/10 govde=2 arka=true hata=0/0 piksel=true etiket=true geri=true fizik=true\s*$}m, "kıyafetler (4. sınıf)");
  # Evcil hayvan (js/hayvan.js; hayvanTests): takip, durma, platform, sarmaşık, düşme, okul; yardım üç aşamada testin kendi bulduğu balonu gösterir,
  # ikinci yanlışta yok, gökyüzü / sarmaşıkta askıda, telaffuzda ve can bitince yok; hayvan varken oyuncu, can, puan, süre, hata aynı
  need($all =~ m{^hayvan: tur=4/4 takip=true durunca=true platform=true tirman=true dusunce=true okul=true/levelEnd sevinc=true uzgun=true bonus=true/true yardim=1/1/1 bitis=true ikinci=false uzak=true askida=true/true konusma=true olum=true duraklat=true sinif5=true fizik=true kural=true\s*$}m, "evcil hayvan (4. sınıf)");
  # Dolabım (js/birlestir.js dolap, js/game.js dolap*, js/ui.js showDolap; dolapTests, dolapServerTest)
  need($all =~ m{^dolap birlestir: katalog=14/true sonraki=true ters=true bosaltma=true esit=true alansiz=true epoch=true bozuk=true saat=true\s*$}m, "Dolabım kaydı ve birleştirme");
  need($all =~ m{^dolap ekran: sinif5=false dugme=true kart=14 kilitli=14/0 kilit yazisi=true kilitli tik=true/true tak=true cikar=true ayni yuva=true okundu=true onizleme=true kapat=map/map\s*$}m, "Dolabım ekranı (kilit, takma, çıkarma, okuma)");
  need($all =~ m{^dolap giris: cikista=true baska=true geri=true kilitli kayit=true sinif5=true bolumde=true/true\s*$}m, "Dolabım seçimi öğrenciye özel değil ya da bölümde yok");
  need($all =~ m{^dolap sonu: yeni=scarf tekrar=0 iki=2 canavar=0 en cok=1 sigar=true/true\s*$}m, "bölüm sonunda yeni eşya bildirimi");
  need($all =~ m{^dolap sunucu: iki cihaz=true eski istemci=true eski sunucu=true sifirla=true haritada=true oyunda=true dolapta=true hoca=14/true\s*$}m, "Dolabım seçimi ortak kayıtta");
  need($all =~ m{^dovuste hayvan: kur=0 ciz=0 run=true\s*$}m, "Kelime Canavarı dövüşünde evcil hayvan");
  # 25 bölüm hayvan ve kıyafetle: sonunda hayvan hâlâ var (hata veren hayvan kaldırılır), can sayısı hayvansız turla aynı
  my ($oyh, %tur) = (0);
  while ($all =~ m{^oyna4 hayvan B(Z?)(\d+): son=levelEnd yanlis=0 kafaVurulamayan=0 .*zaman durdu=true can=(\d+) hayvan=(cat|dog|rabbit|parrot)/true\s*$}mg) {
    my $id = $1 ? 2 * $2 + 1 : $2;
    if ($3 == ($id >= $from ? $late : $id >= $midfrom ? $mid : $lives)) { $oyh++; $tur{$4} = 1; }
  }
  need($oyh == 25 && keys(%tur) == 4, "4. sınıf evcil hayvanla baştan sona: $oyh/25");
  # Bölüm sonu kutlaması (levelEndFxTests): yıldız düşüşü yıldız sesiyle aynı an (Sound.starDelay), 12 kelimede son kart 4.1s, havai fişek, dokununca atlama; 5. sınıfta yok
  need($all =~ m{^bolum sonu: fx=true yildiz=3 gecikme=[\d.]+/[\d.]+ uyum=true kart=12/4\.1s fisek=true/true durum=levelEnd atla=true/0 tuval=true/false sinif5=false/0/0 ayar satiri=true tikla=true/(?:true|false) geri=true\s*$}m, "bölüm sonu kutlaması ve Efektler ayarı");
  my ($m) = $all =~ /^gokyuzunde canavar\/toplam: (.*)$/m;
  need(defined $m && $m !~ /KAM/ && $m !~ /(?:^| )[1-9]\d*\//, "gökyüzünde canavar ya da kamera sorunu");
} else {
  my $p = () = $all =~ /^ok (?:menu|theme\d) /mg;
  need($p == 9, "parça: $p/9");
  my $p4 = () = $all =~ /^ok lvl\d+ /mg;
  need($p4 == 25, "4. sınıf bölüm parçası: $p4/25");
  # 9 genel + 25 bölüm (4. sınıf) parçası; hepsinin imzası farklı olmalı
  need($all =~ /^farkli parca: (\d+)\/\1\b/m && $1 >= 34, "parçalar farklı değil ya da 34'ten az");
  # 4. sınıf parçasının stili sahnesinden gelir (amb = sahne)
  my %stilSahne = (orman => "macera", sehir => "funk", bulut => "hava", deniz => "dalga", col => "western", kar => "kis",
    gunbatimi => "latin", gece => "gizem");
  my $uy = 0;
  while ($all =~ /^ok lvl\d+ stil=(\w+) amb=(\w+) /mg) { $uy++ if ($stilSahne{$2} // "") eq $1; }
  need($uy == 25, "4. sınıf parçasının stili sahnesine uymuyor: $uy/25");
  # 5. sınıf ve menü parçaları değişmemeli: süre ve imza, stilli 4. sınıf parçalarından önceki ölçümle aynı
  my %eski = (menu => '40.0 0.07470', theme0 => '33.1 0.07567', theme1 => '34.3 0.07768', theme2 => '32.0 0.07699',
    theme3 => '35.6 0.07670', theme4 => '32.5 0.07604', theme5 => '31.5 0.07533', theme6 => '36.9 0.07665', theme7 => '38.4 0.07600');
  for my $t (sort keys %eski) {
    my ($s, $r) = split / /, $eski{$t};
    need($all =~ /^ok $t sure=\Q$s\E tepe=\S+ rms=\Q$r\E /m, "5. sınıf parçası değişti: $t");
  }
  # 4. sınıf: her ok satırı 4 yoğunluğun birbirinden farklı olduğunu da denetler; bütün düzeyler ayrıca farklı
  need($all =~ m{^farkli yogunluk: 100/100\s*$}m, "yoğunluk düzeyleri farklı değil");
  need($all =~ /^stil sayisi: (\d+) komsu ayni stil=0 dizi=0 yakin tempo=0\s*$/m && $1 >= 8, "stil çeşidi ya da komşu bölümler");
  need($all =~ m{^4\. sinif yogunluk: lvl4\@1/0 lvl4\@1/1 lvl4\@1/2 lvl4\@1/3\s*$}m, "yoğunluk aşamaya göre değil");
  need($all =~ m{^4\. sinif hiz: 1 1\.08 1\.15 1\.25 sure=300\s*$}m, "4. sınıf kademeli hız");
  need($all =~ m{^yogunluk gecisi: ad=lvl4 yogunluk=0>3 kesilmedi=true davul=true }m, "yoğunluk geçişi (kesilmeden)");
  need($all =~ m{^hiz gecisi: ara=true son=1\.25 kesilmedi=true\s*$}m, "yumuşak hız geçişi");
  # Ortam sesi: lvl* parçasıyla başlar, parça değişince değişir, duck ile kısılır; null, tema, gizli sekme, müzik / ses kapalıyken susar
  need($all =~ m{^ortam: sahne=8 uyum=25/25 basladi=true degisti=true kisik=true gece=true dugum=[4-9] durdu=true tema=null gizli=true/true muzik kapali=true ses kapali=true\s*$}m, "ortam sesi");
  need($all =~ /^ortam duzeyi: .* altinda=true\s*$/m, "ortam sesi müzikten kısık değil");
  need($all =~ /^baglam: running/m, "ses bağlamı çalışmıyor");
  my $n = 0;
  while ($all =~ /^(.+) \((>0|0)\): (\d+)\s*$/mg) {
    $n++;
    need($2 eq '0' ? $3 == 0 : $3 > 0, "müzik: $1 = $3");
  }
  need($n == 6, "müzik denetimi: $n/6 satır");
  need($all =~ /^menude: menu\@1\s*$/m && $all =~ /^bolum 11: theme5\@1\s*$/m && $all =~ /^son 30 sn: theme5\@1\.2/m && $all =~ /^duraklat: null\@/m, "duruma göre parça");
  need($all =~ /geri sayim sesi: 2 \(2\)/, "geri sayım sesi");
  need($all =~ /^ayar dugmesi: false false/m, "müzik ayar düğmesi");
}

if (@bad) {
  my %s;
  print "\nSONUÇ: KALDI\n";
  print "  - $_\n" for grep { !$s{$_}++ } @bad;
  exit 1;
}
print "\nSONUÇ: GEÇTİ\n";
