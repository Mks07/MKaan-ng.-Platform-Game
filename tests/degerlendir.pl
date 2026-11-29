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
  need($icerik == 8, "içerik testi: $icerik/8 tema");
  need($all =~ /^icerik bolumler: ok/m, "bölümlerde yeterli soru yok");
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
  my ($m) = $all =~ /^gokyuzunde canavar\/toplam: (.*)$/m;
  need(defined $m && $m !~ /KAM/ && $m !~ /(?:^| )[1-9]\d*\//, "gökyüzünde canavar ya da kamera sorunu");
} else {
  my $p = () = $all =~ /^ok (?:menu|theme\d) /mg;
  need($p == 9, "parça: $p/9");
  need($all =~ /^farkli parca: 9\/9/m, "parçalar farklı değil");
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
