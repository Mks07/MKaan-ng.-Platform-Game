// Kayıp Kardeş (4. sınıf): 6 bölümün elle çizilmiş haritası ve denetimi. Global: window.KARDES_HARITA, window.KardesHarita
// Harita 10 satırdır: 9. satır zemin (tam '#'), 3. ve 6. satır delikli katlar. Karo harfleri ve kurallar: docs/KAYIP-KARDES.md.
// '.' boş, '#' katı, 'H' merdiven, 'P' başlangıç, 'X' çıkış kapısı, 'o' altın, 'K' sandık, 'S' dükkân, 'M' saklanma mağarası,
// 'E' göz mağarası, 'f' ateş, 'g' asker (devriye), 'z' asker (uyuyan), 'u' kukuleta, 'w' hayalet, 'c' kontrol noktası,
// 'B' patron, 'Q' kafes (yalnız 6. bölüm), '1'-'9' rehber tetikleyicisi (rehber[n-1]).
// `sandik`: K'lerin okuma sırasıyla içerik (sütun sütun soldan sağa, sütun içinde yukarıdan aşağı).
(function () {
  "use strict";

  var HARITA = [
    { no: 1, ad: "Yeşil Tepeler", en: "Green Hills", dunya: 0, renk: "#2E9E3A",
      uniteler: ["g4rules", "g4nation"], muzik: "lvl0",
      patron: null,
      sandik: ["anahtar", "altin", "kirmizi", "mavi"],
      rehber: [
        [ { en: "Save your little brother!", tr: "Küçük kardeşini kurtar!" },
          { en: "Climb the ladder.", tr: "Merdivene tırman." },
          { en: "Press up or down.", tr: "Yukarı ya da aşağı bas." } ],
        [ { en: "Hide in the cave.", tr: "Mağarada saklan." },
          { en: "Press down. Be quiet!", tr: "Aşağı bas. Sessiz ol!" } ],
        [ { en: "He is sleeping.", tr: "O uyuyor." },
          { en: "Hit him from behind!", tr: "Onu arkadan vur!" } ],
        [ { en: "Open the chest.", tr: "Sandığı aç." },
          { en: "Choose the right word.", tr: "Doğru kelimeyi seç." } ],
        [ { en: "Take this ring!", tr: "Bu yüzüğü al!" },
          { en: "Press the magic button.", tr: "Büyü düğmesine bas." } ],
        [ { en: "Open the shop with a key.", tr: "Dükkânı anahtarla aç." },
          { en: "Then go to the door.", tr: "Sonra kapıya git." } ]
      ],
      harita: [
        "....................................................................................................",
        "....................................................................................................",
        "....................oo..........................K.o.o.......................K...z...o...............",
        "..........##H##############.............##H##############.............##H##############.............",
        "............H.............................H.............................H...........................",
        "............H..2..M...3.o..z.......4..K.o.H..5......g...............o...H.....g.........f.g.........",
        "....##H######################################################...##H#############################....",
        "......H...........................................................H.................................",
        ".P.1..H..oo.........oo........g.......oo....o.o.......c...f...M...H...u...f.......K...c.6..S.o..X...",
        "####################################################################################################"
      ] },

    { no: 2, ad: "Yeşil Tepeler", en: "Green Hills", dunya: 0, renk: "#2E9E3A",
      uniteler: ["g4heroes"], muzik: "lvl8",
      patron: { tip: "nobetci", can: 100 },
      sandik: ["anahtar", "altin", "kirmizi", "altin", "mavi"],
      rehber: [
        [ { en: "Find the key and the door.", tr: "Anahtarı ve kapıyı bul." },
          { en: "Beat the guard!", tr: "Nöbetçiyi yen!" } ],
        [ { en: "Look! Eyes in the cave.", tr: "Bak! Mağarada gözler var." },
          { en: "Answer the question.", tr: "Soruyu cevapla." } ],
        [ { en: "The guard is behind the door.", tr: "Nöbetçi kapının arkasında." },
          { en: "Hit the right word ball!", tr: "Doğru kelime topuna vur!" } ]
      ],
      harita: [
        "........................................................................................................................",
        "........................................................................................................................",
        "............o.o.........................z.o.K...........................................o.K.............................",
        "........##H##########...........##H############...........##H############...........##H########...........####H###......",
        "..........H.......................H.........................H.........................H.......................H.........",
        "..........H....K..g.........o.o...H............M............H.f...u...K...o...........H.....z.................H.........",
        "...##H###################..########################...##H####################..###H##############......##H###########...",
        ".....H..................................................H.........................H......................H..............",
        ".P.1.H..oo..........M...g.....f.....c.2......g......E...H...o...K.o...g...S...g...H..c..f.....o..3..X....H......B.......",
        "########################################################################################################################"
      ] },

    { no: 3, ad: "Kütük Kale", en: "Log Castle", dunya: 1, renk: "#8B5A2B",
      uniteler: ["g4free", "g4day"], muzik: "lvl7",
      patron: null,
      sandik: ["anahtar", "kirmizi", "altin", "mavi", "altin"],
      rehber: [
        [ { en: "Find the door in the castle.", tr: "Kalede kapıyı bul." },
          { en: "Ghosts fly. Use magic!", tr: "Hayaletler uçar. Büyü kullan!" } ],
        [ { en: "Hot fire! Jump over it.", tr: "Sıcak ateş! Üstünden atla." },
          { en: "Drink a potion.", tr: "Bir iksir iç." } ]
      ],
      harita: [
        "........................................................................................................................",
        "........................................................................................................................",
        "..............o.K...............o.....z...............o.o............................K..z.....................E.........",
        "......######H######.........##H##########...........########H######.........####H##########...........####H######.......",
        "............H.................H.............................H...................H.........................H.............",
        "............H.......M.........H...w.K.....................f.H.w.o...............H..w..................o...H.K...........",
        "...#####H##############..####################...##H####################..#######################...#H###############....",
        "........H.........................................H.................................................H...................",
        ".P.1....H.oo......g.....o...f...........c.E...2...H....K..u.......M...g...c.o.f.......o.....S...g...H...f.......u.o..X..",
        "########################################################################################################################"
      ] },

    { no: 4, ad: "Kütük Kale", en: "Log Castle", dunya: 1, renk: "#8B5A2B",
      uniteler: ["g4science", "g4jobs"], muzik: "lvl15",
      patron: { tip: "buz", can: 120 },
      sandik: ["anahtar", "altin", "kirmizi", "altin", "mavi", "altin"],
      rehber: [
        [ { en: "Find the key and the door.", tr: "Anahtarı ve kapıyı bul." },
          { en: "Beat the Ice Shadow!", tr: "Buz Gölgesi'ni yen!" } ],
        [ { en: "Buy a ring in the shop.", tr: "Dükkândan bir yüzük al." } ],
        [ { en: "Be ready. Use your shield!", tr: "Hazır ol. Kalkanını kullan!" } ]
      ],
      harita: [
        "............................................................................................................................................",
        "............................................................................................................................................",
        "................o.o.....................K.....o...............o...f...z........................K....o.............E.........................",
        ".......###H##########............###H############...........####H##########...........####H##########........###H###..........####H###......",
        "..........H.........................H...........................H.........................H.....................H.................H.........",
        "..........H...K.......u.............H.z...o..M..................H...K...w...o...........M.H.......f.w...........Hu..o.............H.........",
        "...###H####################..##H#####################...##H####################..########################..##########......##H###########...",
        "......H........................H..........................H..................................................................H..............",
        ".P.1..H.....oo....g.....M...c..H..f.........w.....K...2...H...E.......g.....S...f....c......u.o.o.....K.g...f.........3.X....H......B.......",
        "############################################################################################################################################"
      ] },

    { no: 5, ad: "Buz Mağaraları", en: "Ice Caves", dunya: 2, renk: "#3A9FD6",
      uniteler: ["g4clothes"], muzik: "lvl5",
      patron: null,
      sandik: ["anahtar", "altin", "kirmizi", "mavi", "altin", "kirmizi"],
      rehber: [
        [ { en: "Walk in the ice caves.", tr: "Buz mağaralarında yürü." },
          { en: "Find the big door.", tr: "Büyük kapıyı bul." } ],
        [ { en: "Hide and wait.", tr: "Saklan ve bekle." },
          { en: "Go when they sleep.", tr: "Onlar uyuyunca git." } ],
        [ { en: "The shop is near.", tr: "Dükkân yakında." } ]
      ],
      harita: [
        "..................................................................................................................................",
        "..................................................................................................................................",
        "............o...K.o.............o.......z...................K...............o.....z...E.....................o.....K...............",
        "......###H###########.........###H#########..........###H########..........###H##########...........####H############.............",
        ".........H.......................H......................H.....................H.........................H.........................",
        ".........H..........w............Ho...K.....M...........H.f...w.o.............H.....K...w.............f.H...........g.............",
        "...##H###################..####################...##H################..######################...##H######################.........",
        ".....H..............................................H.............................................H...............................",
        ".P.1.H....oo..g.......M.....f.......E.....u...c.2...H.o...........K...g.........f.....o...M.c.3...H.......u...S.......f...o....X..",
        "##################################################################################################################################"
      ] },

    { no: 6, ad: "Buz Mağaraları", en: "Ice Caves", dunya: 2, renk: "#3A9FD6",
      uniteler: ["g4friends", "g4food"], muzik: "lvl13",
      patron: { tip: "kral", can: 150 },
      sandik: ["anahtar", "altin", "kirmizi", "altin", "mavi", "altin", "kirmizi", "mavi"],
      rehber: [
        [ { en: "Minik is here. Find him!", tr: "Minik burada. Onu bul!" },
          { en: "Beat King Hush!", tr: "Sus Kralı'nı yen!" } ],
        [ { en: "Open all the chests.", tr: "Bütün sandıkları aç." } ],
        [ { en: "Be brave! You can do it!", tr: "Cesur ol! Yapabilirsin!" } ]
      ],
      harita: [
        "......................................................................................................................................................",
        "......................................................................................................................................................",
        "............o.....o.....................K...................z.K.o...................o...K.f.......................z...K...............................",
        ".......###H##########..........###H##########..........###H##########..........###H##########...........####H############...............####H###......",
        "..........H.......................H.......................H.......................H.........................H...............................H.........",
        "..........H...K.....w.............H...z...o...............H.f...w.....K.........o.H...u.......M...........f.H...K.......o.g.................H.........",
        "...##H###################..######################...##H##################..######################...##H########################......##H###########...",
        ".....H................................................H...............................................H................................H..............",
        ".P.1.H..oo......g.....M...f...E.....c.......u.K...2...H.o.........M...g...c...f......E......w.....S...H.o.....c.....w.......f.o.3.X....H..B.........Q.",
        "######################################################################################################################################################"
      ] }
  ];

  var SATIR = 10, KAT_UST = 3, KAT_ALT = 6, ZEMIN = 9, ODA = 20;
  var NESNE = "PXoKSMEfgzuwcBQ123456789";
  var DUSMAN = "gzuw";
  var ICERIK = { anahtar: 1, altin: 1, kirmizi: 1, mavi: 1 };

  function sozcuk(s) { return String(s || "").split(/\s+/).filter(function (x) { return x; }).length; }

  // i: 0-5. Dönüş: { ok, hata:[], genislik, sayac:{K,S,M,E,X,B,Q,c,f,dusman,o,anahtar,rehber}, ulasilan, toplam }
  function dogrula(i) {
    var b = HARITA[i], hata = [];
    var sonuc = { ok: false, hata: hata, genislik: 0, sayac: {}, ulasilan: 0, toplam: 0 };
    if (!b) { hata.push("bölüm yok: " + i); return sonuc; }
    var h = b.harita || [];
    if (h.length !== SATIR) { hata.push("satır sayısı " + h.length); return sonuc; }
    var W = h[0].length, r, c, k;
    sonuc.genislik = W;
    for (r = 0; r < SATIR; r++) if (h[r].length !== W) hata.push("satır " + r + " genişliği " + h[r].length);
    if (hata.length) return sonuc;
    if (W < 90 || W > 150) hata.push("genişlik " + W + " (90-150 olmalı)");

    function at(r, c) {
      if (c < 0 || c >= W) return "#";
      if (r < 0) return ".";
      if (r >= SATIR) return "#";
      return h[r].charAt(c);
    }
    function kati(r, c) { return at(r, c) === "#"; }
    // Duruş hücresi: katı değil; altı katı ya da (kendisi merdiven değilken) merdiven tepesi.
    function durur(r, c) {
      if (r < 0 || r >= SATIR || c < 0 || c >= W || kati(r, c)) return false;
      if (kati(r + 1, c)) return true;
      return at(r + 1, c) === "H" && at(r, c) !== "H";
    }

    // Karolar ve sayaçlar
    var say = { K: 0, S: 0, M: 0, E: 0, X: 0, B: 0, Q: 0, c: 0, f: 0, dusman: 0, o: 0, P: 0, w: 0 };
    var nesneler = [], merdivenSutun = {}, tetik = [];
    for (c = 0; c < W; c++) {
      for (r = 0; r < SATIR; r++) {
        var ch = h[r].charAt(c);
        if (ch === "." || ch === "#") continue;
        if (ch === "H") { merdivenSutun[c] = true; continue; }
        if (NESNE.indexOf(ch) < 0) { hata.push("bilinmeyen karo '" + ch + "' " + c + "," + r); continue; }
        if (DUSMAN.indexOf(ch) >= 0) say.dusman++;
        if (say.hasOwnProperty(ch)) say[ch]++;
        if (ch >= "1" && ch <= "9") tetik.push({ n: +ch, c: c });
        nesneler.push({ ch: ch, r: r, c: c });
      }
    }
    for (c = 0; c < W; c++) if (h[ZEMIN].charAt(c) !== "#") { hata.push("zemin satırı " + ZEMIN + " tam '#' değil (" + c + ")"); break; }

    // Merdivenler: sütunda 3-5 ya da 6-8; alt ucunun altı katı
    for (c in merdivenSutun) {
      c = +c;
      var satirlar = [];
      for (r = 0; r < SATIR; r++) if (h[r].charAt(c) === "H") satirlar.push(r);
      var s = satirlar.join(",");
      if (s !== "3,4,5" && s !== "6,7,8") hata.push("merdiven " + c + " satırları " + s);
      if (s === "3,4,5" && !kati(KAT_ALT, c)) hata.push("merdiven " + c + " alt kata inmiyor");
    }

    // Nesne yerleşimi
    nesneler.forEach(function (n) {
      if (!durur(n.r, n.c)) hata.push("'" + n.ch + "' havada " + n.c + "," + n.r);
      if (merdivenSutun[n.c] && "KSMEXPBQ".indexOf(n.ch) >= 0) hata.push("'" + n.ch + "' merdiven sütununda " + n.c);
    });

    // Sayaç kuralları
    var no = b.no || i + 1;
    if (say.P !== 1) hata.push("P sayısı " + say.P);
    if (say.X !== 1) hata.push("X sayısı " + say.X);
    if (say.S !== 1) hata.push("dükkân sayısı " + say.S);
    if (say.K < 3) hata.push("sandık az: " + say.K);
    if (say.M < 1) hata.push("saklanma mağarası yok");
    if (no >= 2 && (say.E < 1 || say.E > 2)) hata.push("göz mağarası " + say.E + " (1-2 olmalı)");
    if (say.f < 3 || say.f > 6) hata.push("ateş " + say.f + " (3-6 olmalı)");
    if (say.dusman < 6 || say.dusman > 12) hata.push("düşman " + say.dusman + " (6-12 olmalı)");
    if (no >= 3 && say.w < 1) hata.push("hayalet yok");
    if (say.c < 2 || say.c > 3) hata.push("kontrol noktası " + say.c + " (2-3 olmalı)");
    if (no === 6 ? say.Q !== 1 : say.Q !== 0) hata.push("Q sayısı " + say.Q);
    if (b.patron ? say.B !== 1 : say.B !== 0) hata.push("B sayısı " + say.B);

    // Sandık içeriği ve anahtar-dükkân sırası
    var sandik = b.sandik || [];
    if (sandik.length !== say.K) hata.push("sandik listesi " + sandik.length + ", K sayısı " + say.K);
    var anahtar = 0, kSira = 0, dSira = 0;
    sandik.forEach(function (x) { if (!ICERIK[x]) hata.push("bilinmeyen sandık içeriği " + x); if (x === "anahtar") anahtar++; });
    if (anahtar < 1) hata.push("anahtar yok");
    var acilan = 0;
    nesneler.forEach(function (n) {
      if (n.ch === "K") { if (sandik[kSira] === "anahtar") acilan++; kSira++; }
      if (n.ch === "S") { dSira++; if (acilan < dSira) hata.push("dükkândan (" + n.c + ") önce anahtar yok"); }
    });

    // Rehber tetikleyicileri: her biri bir kez, soldan sağa 1, 2, 3...
    var rehber = b.rehber || [];
    if (tetik.length !== rehber.length) hata.push("tetikleyici " + tetik.length + ", rehber " + rehber.length);
    tetik.forEach(function (t, j) { if (t.n !== j + 1) hata.push("tetikleyici sırası: " + t.n + " (" + t.c + ")"); });
    if (no === 1 && rehber.length !== 6) hata.push("1. bölümde 6 rehber olmalı");
    if (no > 1 && (rehber.length < 2 || rehber.length > 3)) hata.push("rehber " + rehber.length + " (2-3 olmalı)");
    rehber.forEach(function (sat, j) {
      if (!sat || !sat.length || sat.length > 3) hata.push("rehber " + (j + 1) + " satır sayısı");
      (sat || []).forEach(function (x) {
        if (!x.en || !x.tr) hata.push("rehber " + (j + 1) + " boş satır");
        if (sozcuk(x.en) > 6 || sozcuk(x.tr) > 6) hata.push("rehber uzun: " + x.en);
      });
    });

    // Patron odası
    nesneler.forEach(function (n) {
      if (n.ch === "B" && (n.c < W - ODA || n.r !== ZEMIN - 1)) hata.push("B oda dışında ya da zeminde değil");
      if (n.ch === "Q" && n.c < W - 4) hata.push("Q odanın sağ ucunda değil");
      if (n.ch === "X" && b.patron && (n.c < W - ODA - 2 || n.c > W - ODA)) hata.push("X odanın girişinde değil (" + n.c + ")");
    });

    // BFS: duruş hücreleri üstünde
    function dus(r, c) { while (r < SATIR && !durur(r, c)) { if (kati(r, c)) return null; r++; } return r < SATIR ? [r, c] : null; }
    var gor = {}, kuyruk = [];
    function ekle(p) { if (!p) return; var a = p[0] + "," + p[1]; if (gor[a]) return; gor[a] = true; kuyruk.push(p); }
    nesneler.forEach(function (n) { if (n.ch === "P") ekle([n.r, n.c]); });
    while (kuyruk.length) {
      var p = kuyruk.shift(); r = p[0]; c = p[1];
      [-1, 1].forEach(function (d) {
        // yürüme (deliğe gelince düşme)
        if (!kati(r, c + d)) ekle(dus(r, c + d));
        // 2 hücreye kadar boşluk atlama
        for (k = 2; k <= 3; k++) {
          var bos = true;
          for (var j = 1; j < k; j++) if (kati(r, c + d * j)) bos = false;
          if (bos && durur(r, c + d * k)) ekle([r, c + d * k]);
        }
        // bir karo yükseğe zıplama
        if (kati(r, c + d) && !kati(r - 1, c) && durur(r - 1, c + d)) ekle([r - 1, c + d]);
      });
      // merdiven: tepeden aşağı, dipten yukarı
      if (at(r + 1, c) === "H" && at(r, c) !== "H") {
        var y = r + 1; while (at(y + 1, c) === "H") y++; ekle([y, c]);
      }
      if (at(r, c) === "H") {
        var u = r; while (at(u - 1, c) === "H") u--;
        if (!kati(u - 1, c)) ekle([u - 1, c]);
      }
    }
    nesneler.forEach(function (n) { sonuc.toplam++; if (gor[n.r + "," + n.c]) sonuc.ulasilan++; else if ("KSMEXBQc123456789".indexOf(n.ch) >= 0 || DUSMAN.indexOf(n.ch) >= 0) hata.push("ulaşılamıyor: '" + n.ch + "' " + n.c + "," + n.r); });
    if (sonuc.ulasilan < sonuc.toplam && !hata.length) hata.push("ulaşılamayan altın var");

    sonuc.sayac = { K: say.K, S: say.S, M: say.M, E: say.E, X: say.X, B: say.B, Q: say.Q, c: say.c, f: say.f,
      dusman: say.dusman, o: say.o, anahtar: anahtar, rehber: rehber.length };
    sonuc.ok = hata.length === 0;
    return sonuc;
  }

  window.KARDES_HARITA = HARITA;
  window.KardesHarita = { dogrula: dogrula };

  for (var i = 0; i < HARITA.length; i++) {
    var d = dogrula(i);
    if (!d.ok && window.console) console.error("KardesHarita B" + (i + 1) + ": " + d.hata.join("; "));
  }
})();
