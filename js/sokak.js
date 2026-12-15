// Sokak Kahramanı (4. sınıf): tek bölüm, art arda 4 kısım. Global: window.Sokak
// 1 Sokak: "Find the one with a hat!" kıyafetinden, 2 Park: "He is tall. He has a beard." görünüşünden doğru kişiyi bul ve yen.
// 3 Market: "I want some milk, please." doğru yiyeceği al (para harcanır, can verir).
// 4 Patron: "I can jump!" derse saldırır, "I can't jump!" derse yorulmuştur ve vurulabilir.
// Arayüzü js/fight.js (Fight) ile aynıdır: start, update, draw, takeEvents, state. Kurallar: docs/SOKAK-KAHRAMANI.md.
(function () {
  "use strict";

  var W = 960, H = 540, GROUND = 396, TAU = Math.PI * 2;
  var GRAV = 1900, SPEED = 270, JUMP = -720;
  var BOY = 1.9;                           // karakter ölçeği: yerel boy 50 (js/kiyafet.js "insan" ölçüsü)
  var REACH = 82, KICK_REACH = 100;      // yumruk ve tekmenin erişimi; vuruşların süresi js/hareket.js (Hareket.VURUS)
  var HITS = 3, STREAK = 3;                // yenmek için vuruş; art arda bu kadar ilk denemede doğru = süper vuruş
  var INVULN = 1.4, WRONG_REST = 1, WARN_TIME = 4;
  var WINDUP = 0.7, HIT_RANGE = 66;       // rakip: "!" süresi, vuruş menzili
  var YAVAS = 1.5;                         // rakibin vuruşları oyuncununkinden bu kat yavaş
  var SERILER = [["yumruk1"], ["yumruk1", "yumruk2"], ["tekme1"], ["yumruk1", "tekme1"]]; // rakibin saldırısı; tekme ve serinin sonu yere düşürür
  var YERDE = 0.75;                        // yere düşen oyuncu bu kadar sn sonra kalkar
  var REPEAT = 8;                          // tarif bu kadar saniyede bir yeniden okunur
  var ARENA = 760;                         // turlar arası yol
  var KONTUR = "#1d2050";

  var RENK = {
    red: { tr: "kırmızı", k: "#E5393B" }, blue: { tr: "mavi", k: "#2F7DE1" },
    green: { tr: "yeşil", k: "#34A853" }, yellow: { tr: "sarı", k: "#FFC92B" }
  };
  // en: tarifte ("with ..."); ad: renk araya girsin diye isim; a: tekil mi; li: Türkçesi; grup: aynı turda karışmasın
  var ESYA = {
    hat: { ad: "hat", a: true, li: "şapkalı", tr: "şapka", grup: "bas" },
    sunglasses: { ad: "sunglasses", li: "güneş gözlüklü", tr: "güneş gözlüğü", grup: "yuz", renksiz: true },
    gloves: { ad: "gloves", li: "eldivenli", tr: "eldivenler", grup: "el" },
    boots: { ad: "boots", li: "botlu", tr: "botlar", grup: "ayak" },
    coat: { ad: "coat", a: true, li: "kabanlı", tr: "kaban", grup: "govde" },
    trousers: { ad: "trousers", li: "pantolonlu", tr: "pantolon", grup: "bacak" },
    umbrella: { ad: "umbrella", a: true, li: "şemsiyeli", tr: "şemsiye", grup: "ust" }
  };
  // renkli: tarifte renk de söylenir; aynı eşyanın başka rengi ve aynı rengin başka eşyası da gelir
  var TURLAR = [{ n: 3 }, { n: 3 }, { n: 4 }, { n: 4 }, { n: 4, renkli: true }, { n: 4, renkli: true }];
  var KISIM = [
    { ad: "Sokak", en: "Street", not: "Kıyafetine bak, doğru kişiyi bul!" },
    { ad: "Park", en: "Park", not: "Boyuna, saçına, yüzüne bak, doğru kişiyi bul!" },
    { ad: "Market", en: "Market", not: "İstenen yiyeceğin önünde 👊 bas: can kazan!" },
    { ad: "Patron", en: "The Boss", not: "\"can\" derse korun, \"can't\" derse vur!" }
  ];

  // ---------- Kısım 2: görünüş. Rakiplerin hepsi "He": kız ya da başörtülü rakibe vurulmaz
  var GORUNUS = {
    curly: { en: "has curly hair", ben: "I have curly hair", tr: "kıvırcık saçlı" },
    longhair: { en: "has long hair", ben: "I have long hair", tr: "uzun saçlı" },
    beard: { en: "has a beard", ben: "I have a beard", tr: "sakallı" },
    moustache: { en: "has a moustache", ben: "I have a moustache", tr: "bıyıklı" },
    bald: { en: "is bald", ben: "I am bald", tr: "kel" },
    blonde: { en: "has blonde hair", ben: "I have blonde hair", tr: "sarı saçlı" }
  };
  var BOYLAR = { tall: { tr: "uzun boylu", k: 1.22 }, short: { tr: "kısa boylu", k: 0.78 } };
  var PARK = [{ n: 3 }, { n: 4 }, { n: 4, boylu: true }, { n: 4, boylu: true }, { n: 4, boylu: true }]; // boylu: tarifte boy da söylenir
  var SAC = ["#3b2417", "#1f1f2b", "#6B3A1E"], SARI = "#F5C542"; // sarı yalnız "blonde"

  // ---------- Kısım 3: market. grup: resmi karışabilecekler aynı rafta olmaz
  var YIYECEK = {
    bread: { en: "some bread", tr: "ekmek", e: "🍞" }, cheese: { en: "some cheese", tr: "peynir", e: "🧀" },
    milk: { en: "some milk", tr: "süt", e: "🥛" }, honey: { en: "some honey", tr: "bal", e: "🍯" },
    fish: { en: "some fish", tr: "balık", e: "🐟" }, salad: { en: "some salad", tr: "salata", e: "🥗" },
    soup: { en: "some soup", tr: "çorba", e: "🍲", grup: "tabak" }, pasta: { en: "some pasta", tr: "makarna", e: "🍝", grup: "tabak" },
    tea: { en: "some tea", tr: "çay", e: "🍵", grup: "sicak" }, coffee: { en: "some coffee", tr: "kahve", e: "☕", grup: "sicak" },
    apple: { en: "an apple", tr: "elma", e: "🍎" }, sandwich: { en: "a sandwich", tr: "sandviç", e: "🥪" }, cupcake: { en: "a cupcake", tr: "kek", e: "🧁" }
  };
  var SIPARIS = [1, 1, 2, 2], RAF = 5, FIYAT = 5; // siparişteki yiyecek sayısı; raftaki yiyecek; bir yiyeceğin parası

  // ---------- Kısım 4: patron
  var HAMLE = {
    jump: { tr: "Zıplayabilirim!", ipucu: "Yerden gelen dalganın üstünden zıpla!" },
    fly: { tr: "Uçabilirim!", ipucu: "Yerdeki gölgeden uzaklaş!" },
    sing: { tr: "Şarkı söyleyebilirim!", ipucu: "Notalar yukarıdan geçer: zıplama!" }
  };
  var YAPAMAZ = { jump: "Zıplayamam!", fly: "Uçamam!", sing: "Şarkı söyleyemem!" };
  var PATRON_CAN = 9, PATRON_PENCERE = 3, PATRON_BOY = 3.3; // pencere: bir "can't" süresinde en çok vuruş
  var YORGUN = 5;
  var TEN = ["#59607c", "#6d5a86", "#4d6b74"]; // rakiplerin gövdesi: kıyafet renkleriyle karışmaz

  var s = null;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function karistir(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function ev(type, data) { s.events.push({ type: type, data: data }); }
  function popup(x, y, text, color) { s.popups.push({ x: x, y: y, text: text, color: color || "#fff", t: 1.2 }); }

  // "a red hat", "an umbrella", "blue gloves"
  function adi(o, renkli) {
    var e = ESYA[o.esya], t = (renkli ? o.renk + " " : "") + e.ad;
    return e.a ? (/^[aeiou]/.test(t) ? "an " : "a ") + t : t;
  }
  function buyuk(t) { return t.charAt(0).toLocaleUpperCase("tr-TR") + t.slice(1); }
  function liste(a, ve) { return a.length < 2 ? a[0] : a.slice(0, -1).join(", ") + ve + a[a.length - 1]; }
  function tarif(tur) {
    if (tur.tip === "market") return "I want " + liste(tur.istek.map(function (y) { return YIYECEK[y].en; }), " and ") + ", please.";
    if (tur.tip === "park") {
      var h = tur.hedef;
      return (tur.boylu ? "He is " + h.boy + ". " : "") + "He " + GORUNUS[h.oz].en + ". Find him!";
    }
    return "Find the one with " + adi(tur.hedef, tur.renkli) + "!";
  }
  // Yanlış seçilen rakibin kendini tanıtması
  function cevap(e, tur) {
    if (tur.tip === "park") return "No! " + (tur.boylu ? "I am " + e.boy + ". " : "") + GORUNUS[e.oz].ben + "!";
    return "No! I have " + adi(e, tur.renkli) + "!";
  }
  function tarifTr(tur) {
    if (tur.tip === "market") return buyuk(liste(tur.istek.map(function (y) { return YIYECEK[y].tr; }), " ve ")) + " istiyorum, lütfen.";
    if (tur.tip === "park") return buyuk((tur.boylu ? BOYLAR[tur.hedef.boy].tr + " ve " : "") + GORUNUS[tur.hedef.oz].tr + " olanı bul!");
    var t = (tur.renkli ? RENK[tur.hedef.renk].tr + " " : "") + ESYA[tur.hedef.esya].li + " olanı bul!";
    return buyuk(t);
  }

  // ---------- Turların kurulması ----------
  function sokakTurlari() {
    var renkler = Object.keys(RENK), hepsi = Object.keys(ESYA);
    var boyali = karistir(hepsi.filter(function (e) { return !ESYA[e].renksiz; }));
    var sonlar = boyali.slice(0, 2), ilkler = karistir(hepsi.filter(function (e) { return sonlar.indexOf(e) < 0; }));
    return TURLAR.map(function (t, i) {
      var esya = t.renkli ? sonlar.pop() : ilkler[i], hedef = { esya: esya, renk: pick(renkler) }, liste = [hedef];
      var grup = {};
      grup[ESYA[esya].grup] = true;
      if (t.renkli) {
        var baska = karistir(renkler.filter(function (r) { return r !== hedef.renk; }));
        liste.push({ esya: esya, renk: baska[0] });
      }
      karistir(hepsi.slice()).forEach(function (e) {
        if (liste.length >= t.n || grup[ESYA[e].grup] || (t.renkli && ESYA[e].renksiz)) return;
        grup[ESYA[e].grup] = true;
        // renkli turda üçüncü rakip hedefin renginde başka eşya giyer
        liste.push({ esya: e, renk: t.renkli && liste.length === 2 ? hedef.renk : pick(renkler) });
      });
      return { tip: 'sokak', renkli: !!t.renkli, hedef: hedef, liste: karistir(liste) };
    });
  }

  // Park: 2. turdan sonra tarif iki özelliktir; aynı boyun başka özelliği ve aynı özelliğin başka boyu da gelir
  function parkTurlari() {
    var hepsi = karistir(Object.keys(GORUNUS));
    return PARK.map(function (t, i) {
      var oz = hepsi[i], boy = pick(['tall', 'short']), ters = boy === 'tall' ? 'short' : 'tall', hedef = { oz: oz, boy: boy };
      var baska = karistir(hepsi.filter(function (o) { return o !== oz; })), liste = [hedef];
      if (t.boylu) liste.push({ oz: oz, boy: ters }, { oz: baska[0], boy: boy }, { oz: baska[1], boy: ters });
      else while (liste.length < t.n) liste.push({ oz: baska[liste.length - 1], boy: null });
      if (!t.boylu) hedef.boy = null;
      return { tip: 'park', boylu: !!t.boylu, hedef: hedef, liste: karistir(liste) };
    });
  }

  function marketTurlari() {
    var sira = karistir(Object.keys(YIYECEK)), k = 0;
    return SIPARIS.map(function (n) {
      var istek = [], raf, grup = {};
      function uygun(y) { var g = YIYECEK[y].grup; if (g && grup[g]) return false; if (g) grup[g] = true; return true; }
      while (istek.length < n) { var y = sira[k++ % sira.length]; if (istek.indexOf(y) < 0 && uygun(y)) istek.push(y); }
      raf = istek.slice();
      karistir(Object.keys(YIYECEK)).forEach(function (o) { if (raf.length < RAF && raf.indexOf(o) < 0 && uygun(o)) raf.push(o); });
      return { istek: istek, raf: karistir(raf) };
    });
  }

  // Bütün yol: kısımlar art arda; her kısmın sonunda sonrakinin kapısı
  function kur() {
    var turlar = [], bas = 0, market = { tip: 'market', siparis: marketTurlari() };
    market.istek = market.siparis[0].istek;
    s.kisimlar = [sokakTurlari(), parkTurlari(), [market], [{ tip: 'patron' }]].map(function (l, k) {
      var o = { bas: bas, ilk: turlar.length, sayi: l.length };
      l.forEach(function (t, i) { t.kisim = k; t.no = i + 1; t.x = bas + (k ? 120 : 200) + i * ARENA; turlar.push(t); });
      bas = o.son = l[l.length - 1].x + W + 60;
      return o;
    });
    return turlar;
  }

  // opts: { lives, name, kisim (0-3: buradan başla), kayip, para, learned } son dördü: yenilince ulaşılan kısımdan devam
  function start(opts) {
    opts = opts || {};
    s = {
      t: 0, over: null, overT: 0, name: opts.name || "",
      p: { x: 120, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, anim: 0, punchT: 0, punchCd: 0, kick: false, hitDone: true, hamle: null, acitT: 0, yerdeT: 0,
           invuln: 0, lives: opts.lives || 15, maxLives: opts.lives || 15, kiyafet: null, avatar: {} },
      turlar: null, kisimlar: null, tur: 0, asama: "yol",   // yol | dovus | market | patron
      kisim: opts.kisim || 0, baslikT: 3.5,
      kayip: opts.kayip || 0,                // önceki denemelerde giden can (yıldız hesabı)
      raf: [], boss: null, dalga: [], nota: [], ipucu: null, ipucuT: 0, satici: "", saticiT: 0,
      enemies: [], coins: [], pieces: [], popups: [], fx: [],
      cam: 0, para: opts.para || 0, learned: (opts.learned || []).slice(),
      hata: 0,        // yanlış rakibe vurma (ilki uyarı)
      turHata: 0, seri: 0, warnT: 0, trGoster: false, wrongCd: 0, sayT: 0, saldirT: 2.5, combo: 0, comboT: 0, comboTus: null,
      events: []
    };
    s.turlar = kur();
    s.tur = s.kisimlar[s.kisim].ilk;
    s.p.x = s.turlar[s.tur].x - 80;
    s.cam = s.p.x - 120;
    if (window.Kiyafet && window.Kiyafet.giydir) window.Kiyafet.giydir(s.p, window.Kiyafet.secili());
    return s;
  }

  function tur() { return s.turlar[s.tur] || null; }

  function turBaslat() {
    var t = tur();
    s.asama = t.tip === "market" || t.tip === "patron" ? t.tip : "dovus";
    s.turHata = 0;
    s.trGoster = false;
    s.baslikT = Math.min(s.baslikT, 1.8);
    if (t.tip === "market") { siparisVer(0); return; }
    if (t.tip === "patron") { patronGel(); return; }
    s.saldirT = 3;
    s.sayT = REPEAT;
    var ara = 520 / t.liste.length;
    s.enemies = t.liste.map(function (o, i) {
      var yer = t.x + 350 + i * ara + rand(-14, 14);
      return { esya: o.esya, renk: o.renk, oz: o.oz, boy: o.boy, k: o.boy ? BOYLAR[o.boy].k : 1, sac: o.oz === "blonde" ? SARI : pick(SAC), hedef: o === t.hedef, x: t.x + W + 60 + i * 70, yer: yer, y: GROUND, vy: 0, face: -1, anim: rand(0, 5), vx: 0, taraf: 1, seri: null, sira: 0, hamleAd: null, hamleT: 0,
               ten: TEN[i % TEN.length], hp: HITS, hurtT: 0, itme: 0, durum: "gel", dT: 0, laf: "", lafT: 0, ph: rand(0, TAU) };
    });
    ev("say", tarif(t));
  }

  // ---------- Vuruş ----------
  // Yumruğun değeceği rakip: baktığı yönde en yakını; hedef bir kez bulunduysa önce o
  function secilen() {
    var p = s.p, best = null, bd = 1e9;
    s.enemies.forEach(function (e) {
      if (e.durum === "kac" || e.durum === "gel" || e.durum === "dus" || Math.abs(e.y - p.y) > 110) return;
      var d = (e.x - p.x) * p.face;
      if (d < -14 || d > (p.kick ? KICK_REACH : REACH)) return;
      if (e.hedef && e.hp < HITS) d -= 200;
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  }

  function vur(e) {
    var p = s.p, t = tur();
    if (!e.hedef) {
      if (s.wrongCd > 0) return;
      s.wrongCd = WRONG_REST;
      s.hata++;
      s.turHata++;
      s.seri = 0;
      s.trGoster = true;
      e.laf = cevap(e, t);
      e.lafT = 2.8;
      e.itme = p.face * 120;
      if (s.hata === 1) { s.warnT = WARN_TIME; ev("early"); }
      else { ev("wrong"); canGit(); }
      return;
    }
    var super_ = s.seri >= STREAK && e.hp === HITS;
    if (e.hp === HITS) {
      ev("right");
      popup(e.x + p.face * 30, GROUND - 165, super_ ? "SÜPER VURUŞ!" : "✓ Doğru!", super_ ? "#FFE066" : "#9CF07A");
    }
    var V = window.Hareket.VURUS[p.hamle] || { hasar: 1, itme: 240 };
    e.hp = super_ ? 0 : Math.max(0, e.hp - V.hasar);
    e.hurtT = 0.25;
    e.itme = p.face * V.itme;
    e.hamleAd = null;
    yildiz(e.x - p.face * 10, e.y - (p.kick ? 62 : 76), super_ ? 9 : 5);
    ev(p.kick ? "kick" : "hit");
    if (e.hp <= 0) { yenildi(e, super_); return; }
    if (V.cak && e.y < GROUND - 10) { e.vy = 950; e.durum = "ucus"; }                    // havadakini yere çarpar
    else if (V.kaldir) { e.vy = -V.kaldir; e.y = Math.min(e.y, GROUND - 1); e.durum = "ucus"; } // havaya kaldırır
    else if (e.durum !== "ucus") { e.durum = "bekle"; e.dT = 0.5; }
  }

  // Yenilen rakip geriye uçar, yere düşünce yıldız ve harflere dağılır (patla)
  function patla(e) {
    var harf = (e.oz || ESYA[e.esya].ad).toUpperCase();
    e.gone = true;
    toz(e.x, 6);
    for (var i = 0; i < 22; i++) {
      s.pieces.push({ ch: i % 3 ? "★" : harf.charAt((i / 3) % harf.length), x: e.x, y: GROUND - rand(20, 90), vx: rand(-260, 260), vy: rand(-520, -160), t: 1.3,
                      c: pick([e.renk ? RENK[e.renk].k : "#FF8A2B", "#FFD54F", "#ffffff"]) });
    }
  }

  function yenildi(e, super_) {
    var t = tur(), i;
    e.durum = "dus"; e.dT = 0.65; e.vy = -520; e.y = Math.min(e.y, GROUND - 1); e.itme = s.p.face * 560; e.don2 = 0;
    for (i = 0; i < (super_ ? 6 : 4); i++) s.coins.push({ x: e.x + rand(-60, 60), y: GROUND - 60, vy: rand(-300, -120), t: 0 });
    s.seri = s.turHata ? 0 : s.seri + 1;
    s.learned.push({ en: tarif(t), tr: tarifTr(t) });
    s.enemies.forEach(function (o) { if (o !== e) { o.durum = "kac"; o.laf = pick(["Oh no!", "Run!", "Bye!"]); o.lafT = 1.5; } });
    s.warnT = 0;
    ev("down");
    turBitti();
  }

  function turBitti() {
    var once = tur().kisim;
    s.tur++;
    s.asama = "yol";
    if (!tur() || tur().kisim !== once) ev("kisim", once + 1); // biten kısım (1-4)
  }

  // ---------- Kısım 3: market ----------
  function siparisVer(i) {
    var t = tur(), o = t.siparis[i];
    t.sira = i;
    t.istek = o.istek;
    t.alinan = [];
    s.trGoster = false;
    s.turHata = 0;
    s.raf = o.raf.map(function (y, n) { return { y: y, x: t.x + 230 + n * 118 }; });
    s.satici = i ? "What else?" : "What would you like?";
    s.saticiT = 2.5;
    s.sayT = REPEAT;
    ev("say", tarif(t));
  }

  function yiyecekSec() {
    var best = null, bd = 56;
    s.raf.forEach(function (r) { var d = Math.abs(r.x - s.p.x); if (!r.alindi && d < bd) { bd = d; best = r; } });
    return best;
  }

  function yiyecekAl(r) {
    var t = tur(), y = YIYECEK[r.y], p = s.p;
    if (t.istek.indexOf(r.y) < 0) { // can gitmez, para gider
      if (s.wrongCd > 0) return;
      s.wrongCd = WRONG_REST;
      s.trGoster = true;
      s.turHata++;
      s.para = Math.max(0, s.para - 2);
      s.satici = "No, that is " + y.en.replace("some ", "") + ".";
      s.saticiT = 2.8;
      popup(r.x, GROUND - 170, "-2 🪙", "#FF8A80");
      ev("early");
      return;
    }
    r.alindi = true;
    t.alinan.push(r.y);
    var can = s.para >= FIYAT && p.lives < p.maxLives;
    s.para = Math.max(0, s.para - FIYAT);
    if (can) p.lives++;
    popup(r.x, GROUND - 170, can ? "+1 ❤️" : "✓ " + r.y, "#9CF07A");
    s.satici = "Here you are!";
    s.saticiT = 1.6;
    ev(can ? "heart" : "right");
    if (t.alinan.length < t.istek.length) return;
    s.learned.push({ en: tarif(t), tr: tarifTr(t) });
    if (t.sira + 1 < t.siparis.length) { s.bekle = 1.3; return; }
    s.satici = "Thank you! Goodbye!";
    s.saticiT = 3;
    turBitti();
  }

  // ---------- Kısım 4: patron ----------
  function patronGel() {
    var t = tur();
    s.boss = { x: t.x + W + 120, yer: t.x + 740, y: GROUND, vy: 0, vx: 0, face: -1, anim: 0, hp: PATRON_CAN, durum: "gel", dT: 0, ten: "#7a3b55",
               hurtT: 0, sayac: 0, pencere: 0, soz: "", fiil: null, son: null, ogren: {} };
  }

  function patronSoyle() {
    var b = s.boss, yorgun = b.sayac >= 2, secenek = Object.keys(HAMLE).filter(function (h) { return h !== b.son; });
    b.fiil = pick(secenek);
    b.son = b.fiil;
    b.soz = yorgun ? "I can't " + b.fiil + "!" : "I can " + b.fiil + "!";
    b.yorgun = yorgun;
    b.durum = "soyle";
    b.dT = yorgun ? 0.7 : 1.5 - (PATRON_CAN - b.hp) * 0.04;
    if (yorgun) { b.sayac = 0; b.pencere = 0; } else b.sayac++;
    if (!b.ogren[b.soz]) { b.ogren[b.soz] = true; s.learned.push({ en: b.soz, tr: yorgun ? YAPAMAZ[b.fiil] : HAMLE[b.fiil].tr }); }
    ev("say", b.soz);
  }

  function patronVurdu() { // saldırı değdi: can gider, cümlenin anlamı ve ne yapılacağı yazılır
    var b = s.boss;
    if (s.p.invuln > 0 || s.over) return;
    s.ipucu = [b.soz + " = " + HAMLE[b.fiil].tr, HAMLE[b.fiil].ipucu];
    s.ipucuT = 3.5;
    vurul(s.p.x < b.x ? -1 : 1, true);
  }

  function patronaVur() {
    var b = s.boss, p = s.p, d = (b.x - p.x) * p.face;
    if (b.y < GROUND - 40 || d < -50 || d > REACH + 40) return false;
    if (b.durum !== "yorgun") {
      popup(p.x, p.y - 130, "Şimdi değil! \"can't\" bekle", "#FFE066");
      s.itme = -p.face * 420;
      ev("windup");
      return true;
    }
    b.hp--;
    b.pencere++;
    b.hurtT = 0.25;
    ev(p.kick ? "kick" : "hit");
    popup(b.x, GROUND - 200, "Pat!", "#FFE066");
    if (b.hp <= 0) {
      b.durum = "bitti";
      b.soz = "OK! You are a hero!";
      s.dalga = []; s.nota = [];
      for (var i = 0; i < 40; i++) s.pieces.push({ ch: i % 4 ? "★" : pick(["C", "A", "N"]), x: b.x, y: GROUND - rand(40, 170), vx: rand(-420, 420), vy: rand(-700, -200), t: 2, c: pick(["#FFD54F", "#FF8A2B", "#ffffff"]) });
      ev("say", b.soz);
      ev("kisim", 4);
      s.over = "win"; s.overT = -0.9; // son söz okunsun
      ev("win");
    } else if (b.pencere >= PATRON_PENCERE) { b.durum = "dinlen"; b.dT = 0.8; b.soz = ""; }
    return true;
  }

  function patron(dt) {
    var b = s.boss, p = s.p, t = tur();
    if (!b) return;
    b.anim += dt;
    if (b.hurtT > 0) b.hurtT -= dt;
    b.vx = 0;
    if (b.durum !== "hamle" && b.durum !== "gel") b.face = p.x < b.x ? -1 : 1;
    b.dT -= dt;
    if (b.durum === "gel") { b.x -= 200 * dt; b.vx = -200; if (b.x <= b.yer) { b.durum = "dinlen"; b.dT = 1; } }
    else if (b.durum === "dinlen") { if (b.dT <= 0) patronSoyle(); }
    else if (b.durum === "soyle") {
      if (b.dT <= 0) {
        b.asama = 0;
        if (b.yorgun) { b.durum = "yorgun"; b.dT = YORGUN; }
        else { b.durum = "hamle"; b.dT = b.fiil === "sing" ? 0 : 0.9; b.vy = b.fiil === "jump" ? -900 : b.fiil === "fly" ? -1100 : 0; if (b.vy) ev("jump"); }
      }
    } else if (b.durum === "yorgun") { if (b.dT <= 0) { b.durum = "dinlen"; b.dT = 0.5; b.soz = ""; } }
    else if (b.durum === "hamle" && b.fiil === "jump") {
      b.vy += 2000 * dt; b.y += b.vy * dt;
      if (b.y >= GROUND) {
        b.y = GROUND; ev("down");
        s.dalga.push({ x: b.x - 40, v: -400 }, { x: b.x + 40, v: 400 });
        b.durum = "dinlen"; b.dT = 1.7;
      }
    } else if (b.durum === "hamle" && b.fiil === "fly") {
      if (b.asama === 0) { b.y += b.vy * dt; if (b.y < -60) { b.asama = 1; b.dT = 1; b.x = p.x; } }
      else if (b.asama === 1) { b.x += Math.max(-330 * dt, Math.min(330 * dt, p.x - b.x)); if (b.dT <= 0) { b.asama = 2; b.dT = 0.65; } } // gölge izler
      else if (b.asama === 2) { if (b.dT <= 0) { b.asama = 3; b.vy = 1300; } }                                                   // gölge durur: kaç
      else {
        b.y += b.vy * dt;
        if (b.y >= GROUND) { b.y = GROUND; ev("down"); if (Math.abs(p.x - b.x) < 80) patronVurdu(); b.durum = "dinlen"; b.dT = 1.2; }
      }
    } else if (b.durum === "hamle") { // sing: baş üstünden geçen üç nota
      if (b.dT <= 0 && b.asama < 3) { s.nota.push({ x: b.x + b.face * 50, y: GROUND - 134, v: b.face * 340 }); b.asama++; b.dT = 0.5; ev("throw"); }
      if (b.asama >= 3 && b.dT <= 0) { b.durum = "dinlen"; b.dT = 1.6; }
    }
    b.x = b.durum === "gel" ? b.x : Math.max(t.x + 70, Math.min(t.x + W - 70, b.x));
    s.dalga.forEach(function (d) { d.x += d.v * dt; if (Math.abs(d.x - p.x) < 24 && p.y > GROUND - 26) patronVurdu(); });
    s.nota.forEach(function (d) { d.x += d.v * dt; if (Math.abs(d.x - p.x) < 26 && p.y - 95 < d.y + 14) patronVurdu(); });
    function icinde(d) { return d.x > t.x - 60 && d.x < t.x + W + 60; }
    s.dalga = s.dalga.filter(icinde);
    s.nota = s.nota.filter(icinde);
  }

  // Vuruş ve toz efekti
  function yildiz(x, y, n) {
    s.fx.push({ tip: "p", x: x, y: y, t: 0.18, T: 0.18 });
    for (var i = 0; i < n; i++) s.fx.push({ tip: "y", x: x, y: y, vx: rand(-280, 280), vy: rand(-320, 80), t: 0.45, T: 0.45 });
  }
  function toz(x, n) {
    for (var i = 0; i < n; i++) s.fx.push({ tip: "t", x: x + rand(-30, 30), y: GROUND - 4, vx: rand(-90, 90), vy: rand(-60, -10), t: 0.6, T: 0.6, r: rand(6, 11) });
  }

  // Oyuncu vuruldu: can gider, geri itilir; yere: düşer ve YERDE sn sonra kalkar
  function vurul(yon, yere) {
    var p = s.p;
    if (p.invuln > 0 || s.over) return false;
    canGit();
    p.acitT = 0.3;
    p.hamle = null; p.punchT = 0;
    s.itme = yon * (yere ? 460 : 300);
    yildiz(p.x - yon * 6, p.y - 70, 4);
    if (yere) { p.yerdeT = YERDE; if (p.onGround) { p.vy = -360; p.onGround = false; } ev("thud"); }
    return true;
  }

  function canGit() {
    var p = s.p;
    if (p.invuln > 0 || s.over) return;
    p.lives--;
    p.invuln = INVULN;
    ev("hurt");
    if (p.lives <= 0) { s.over = "lose"; s.overT = 0; ev("lose"); }
  }

  // ---------- Güncelleme ----------
  function update(dt, input) {
    if (!s) return null;
    var p = s.p;
    s.t += dt;
    p.anim += dt;
    s.popups.forEach(function (x) { x.t -= dt; x.y -= 30 * dt; });
    s.popups = s.popups.filter(function (x) { return x.t > 0; });
    s.pieces.forEach(function (c) { c.t -= dt; c.vy += GRAV * 0.5 * dt; c.x += c.vx * dt; c.y = Math.min(GROUND - 6, c.y + c.vy * dt); });
    s.pieces = s.pieces.filter(function (c) { return c.t > 0; });
    s.fx.forEach(function (c) { c.t -= dt; if (c.vx != null) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(0.05, dt); } });
    s.fx = s.fx.filter(function (c) { return c.t > 0; });
    if (s.over) {
      s.overT += dt;
      p.vx = 0;
      if (!p.onGround) { p.vy += GRAV * dt; p.y = Math.min(GROUND, p.y + p.vy * dt); p.onGround = p.y >= GROUND; }
      return s.overT > 1.8 ? s.over : null;
    }
    if (s.warnT > 0) s.warnT -= dt;
    if (s.wrongCd > 0) s.wrongCd -= dt;
    if (s.baslikT > 0) s.baslikT -= dt;
    if (s.ipucuT > 0) s.ipucuT -= dt;
    if (s.saticiT > 0) s.saticiT -= dt;
    if (s.comboT > 0) s.comboT -= dt; else s.combo = 0;

    // Oyuncu
    if (p.acitT > 0) p.acitT -= dt;
    var dusuk = p.yerdeT > 0;
    if (dusuk && p.onGround) p.yerdeT -= dt;
    var dir = dusuk ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.vx = dir * SPEED;
    if (dir && !(p.punchT > 0)) p.face = dir;
    if (input.jumpPressed && p.onGround && !dusuk) { p.vy = JUMP; p.onGround = false; ev("jump"); }
    if (!input.jump && p.vy < 0) p.vy *= 0.88;
    p.vy += GRAV * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND) { if (!p.onGround) { ev("land"); if (dusuk) toz(p.x, 5); } p.y = GROUND; p.vy = 0; p.onGround = true; }
    var t = tur(), sol = s.cam + 24, sag = t && s.asama !== "yol" ? t.x + W - 24 : 1e9;
    if (Math.abs(s.itme || 0) > 5) s.itme *= Math.pow(0.002, dt); else s.itme = 0;
    p.x = Math.max(sol, Math.min(sag, p.x + (p.vx + s.itme) * dt));
    if (p.invuln > 0) p.invuln -= dt;
    if (p.punchCd > 0) p.punchCd -= dt;
    if (p.punchT > 0) p.punchT -= dt;

    // Kamera: yalnız ileri; tur sürerken durur
    var hedefCam = s.asama !== "yol" ? t.x : Math.min(t.x, Math.max(s.cam, p.x - 360));
    s.cam += Math.max(-600 * dt, Math.min(600 * dt, hedefCam - s.cam));
    if (s.asama === "yol" && t.kisim !== s.kisim && p.x > s.kisimlar[t.kisim].bas) { s.kisim = t.kisim; s.baslikT = 3.5; ev("gate"); }
    if (s.asama === "yol" && p.x > t.x + 170) turBaslat();

    // Vuruş: aynı düğmeye art arda basınca seri (js/hareket.js); havada hava vuruşu, koşarken tekme uçan tekmedir
    var Hr = window.Hareket, tus = dusuk ? null : input.kickPressed ? "tekme" : input.punchPressed ? "yumruk" : null;
    if (tus && p.punchCd <= 0) {
      s.combo = s.comboT > 0 && s.comboTus === tus ? s.combo + 1 : 0;
      s.comboTus = tus;
      s.comboT = 0.8;
      var ad = Hr.sec(tus, s.combo, !p.onGround, p.onGround && Math.abs(p.vx) > 25), Vs = Hr.VURUS[ad];
      p.hamle = ad;
      p.kick = !!Vs.tekme;
      p.punchT = Vs.sure;
      p.punchCd = Vs.sure * 0.8;
      p.hitDone = false;
      if (Vs.sicra && p.onGround) { p.vy = Vs.sicra; p.onGround = false; }
      if (Vs.dal && !p.onGround) p.vy = Math.max(p.vy, Vs.dal);
      ev("punch");
    }
    var Vn = p.hamle && p.punchT > 0 ? Hr.VURUS[p.hamle] : null, un = Vn ? 1 - p.punchT / Vn.sure : 0;
    if (Vn && Vn.ileri) p.x = Math.max(sol, Math.min(sag, p.x + p.face * Vn.ileri * dt * (1 - un)));
    if (!Vn) p.hamle = null;
    var vurAn = !!Vn && !p.hitDone && un >= Vn.vurus;
    if (vurAn && s.asama === "market") {
      var y = s.bekle > 0 ? null : yiyecekSec();
      p.hitDone = true;
      if (y) yiyecekAl(y);
    } else if (vurAn && s.asama === "patron") {
      if (patronaVur()) p.hitDone = true;
      if (s.over) return null;
    } else if (vurAn) {
      var e = secilen();
      if (e) { p.hitDone = true; vur(e); if (s.over) return null; }
    }

    // Tarif: ara ara yeniden okunur
    if (s.asama === "market" && s.bekle > 0) { s.bekle -= dt; if (s.bekle <= 0) siparisVer(tur().sira + 1); }
    if (s.asama === "patron") { patron(dt); if (s.over) return null; }
    if (s.asama === "dovus" || (s.asama === "market" && !(s.bekle > 0))) {
      s.sayT -= dt;
      if (s.sayT <= 0) { s.sayT = REPEAT; ev("say", tarif(tur())); }
    }

    rakipler(dt);
    s.coins.forEach(function (c) {
      c.t += dt;
      c.vy += GRAV * 0.5 * dt;
      c.y += c.vy * dt;
      if (c.y > GROUND - 14) { c.y = GROUND - 14; c.vy *= -0.4; }
      // Kısa süre sonra oyuncuya uçar: geri dönüp toplamak gerekmez
      if (c.t > 0.7) { c.x += (p.x - c.x) * Math.min(1, dt * 9); c.y += (p.y - 50 - c.y) * Math.min(1, dt * 9); }
      if (c.t > 0.5 && Math.abs(c.x - p.x) < 34) { c.gone = true; s.para++; ev("coin"); }
    });
    s.coins = s.coins.filter(function (c) { return !c.gone; });
    return null;
  }

  function rakipler(dt) {
    var p = s.p, t = tur(), saldiran = [];
    s.enemies.forEach(function (e) {
      if (e.durum === "yaklas" || e.durum === "uyar" || e.durum === "hamle") saldiran.push(e);
    });
    var maks = t && t.liste && t.liste.length >= 4 ? 2 : 1; // kalabalık turda iki rakip birlikte saldırır
    if (s.asama === "dovus" && saldiran.length < maks) {
      s.saldirT -= dt;
      if (s.saldirT <= 0) {
        var hazir = s.enemies.filter(function (e) { return e.durum === "dur"; });
        if (hazir.length) {
          var a = pick(hazir);
          a.durum = "yaklas"; a.dT = 2.5;
          a.taraf = saldiran.length ? -saldiran[0].taraf : (a.x < p.x ? -1 : 1); // ikincisi öbür yandan gelir
        }
        s.saldirT = saldiran.length ? rand(1.2, 2) : rand(1.8, 3);
      }
    }
    function baslat(e) { e.hamleAd = e.seri[e.sira]; e.hamleT = 0; e.vurdu = false; }
    s.enemies.forEach(function (e) {
      var eski = e.x;
      e.anim += dt;
      if (e.lafT > 0) e.lafT -= dt;
      if (e.hurtT > 0) e.hurtT -= dt;
      if (Math.abs(e.itme) > 5) { e.x += e.itme * dt; e.itme *= Math.pow(0.002, dt); }
      // Havada: vuruşla kalktı ya da yenildi
      if (e.y < GROUND || e.vy < 0) {
        e.vy += GRAV * dt; e.y += e.vy * dt;
        if (e.y >= GROUND) {
          e.y = GROUND; e.vy = 0;
          if (e.durum === "ucus") { e.durum = "yerde"; e.dT = 0.7; toz(e.x, 5); ev("thud"); }
        }
      }
      var dx = p.x - e.x, yon = dx < 0 ? -1 : 1;
      function yuru(x, hiz) { var d = x - e.x; e.x += Math.max(-hiz * dt, Math.min(hiz * dt, d)); return Math.abs(d) < 4; }
      if (e.durum === "dus") { e.don2 = (e.don2 || 0) - dt * 9; e.dT -= dt; if (e.dT <= 0 || (e.y >= GROUND && e.dT < 0.4)) patla(e); }
      else if (e.durum === "ucus") { /* düşüyor */ }
      else if (e.durum === "yerde") { e.dT -= dt; if (e.dT <= 0) { e.durum = "bekle"; e.dT = 0.35; } }
      else if (e.durum === "gel") { if (yuru(e.yer, 300)) e.durum = "dur"; }
      else if (e.durum === "dur") { yuru(e.yer + Math.sin(s.t * 0.9 + e.ph) * 26, 60); e.face = yon; }
      else if (e.durum === "bekle") { e.dT -= dt; if (e.dT <= 0) e.durum = "dur"; }
      else if (e.durum === "yaklas") {
        e.face = yon;
        e.dT -= dt;
        var hx = p.x + e.taraf * 54;
        yuru(hx, 160);
        if (Math.abs(dx) < 62 || Math.abs(hx - e.x) < 8) { e.durum = "uyar"; e.dT = WINDUP; e.face = yon; ev("windup"); }
        else if (e.dT <= 0) e.durum = "dur";
      } else if (e.durum === "uyar") {
        e.dT -= dt;
        if (e.dT <= 0) { e.durum = "hamle"; e.seri = pick(SERILER); e.sira = 0; baslat(e); }
      } else if (e.durum === "hamle") {
        var V = window.Hareket.VURUS[e.hamleAd], sure = V.sure * YAVAS, u;
        e.hamleT += dt;
        u = e.hamleT / sure;
        if (u < 0.5) e.x += e.face * (V.tekme ? 70 : 100) * dt;
        if (!e.vurdu && u >= V.vurus) {
          e.vurdu = true;
          var m = (p.x - e.x) * e.face, son = e.sira === e.seri.length - 1;
          if (m > -20 && m < HIT_RANGE + (V.tekme ? 18 : 0) && p.y > GROUND - 45) vurul(e.face, !!V.tekme || (son && e.seri.length > 1));
        }
        if (u >= 1) {
          e.sira++;
          if (e.sira < e.seri.length) baslat(e);
          else { e.durum = "dur"; e.hamleAd = null; }
        }
      } else if (e.durum === "kac") { e.face = 1; e.x += 420 * dt; if (e.x > s.cam + W + 80) e.gone = true; }
      e.vx = dt ? (e.x - eski) / dt : 0;
      if (s.asama === "dovus" && e.durum !== "gel" && e.durum !== "dus") e.x = Math.max(tur().x + 30, Math.min(tur().x + W - 30, e.x));
    });
    s.enemies = s.enemies.filter(function (e) { return !e.gone; });
  }

  // ---------- Çizim: sokak ----------
  function mod(a, n) { return ((a % n) + n) % n; }
  function tohum(i) { var x = Math.sin(i * 91.7 + 3.1) * 4375.85; return x - Math.floor(x); }
  function dik(ctx, x, y, w, h, renk) { ctx.fillStyle = renk; ctx.fillRect(x, y, w, h); }

  var EV = [["#F7D9A8", "#C8553D"], ["#CFE5D6", "#3F7D6E"], ["#F3C4C0", "#7A4B8C"], ["#D8DCF3", "#3C5A99"], ["#FBE9B7", "#A8622E"]];
  function ev_(ctx, x, i) {
    var r = EV[i % EV.length], w = 250 + tohum(i) * 60, h = 130 + tohum(i + 9) * 40, y = GROUND - 22 - h, q;
    ctx.lineWidth = 4; ctx.strokeStyle = KONTUR; ctx.lineJoin = "round";
    dik(ctx, x, y, w, h, r[0]); ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 30, y - 74); ctx.lineTo(x + w - 30, y - 74); ctx.lineTo(x + w + 18, y); ctx.closePath();
    ctx.fillStyle = r[1]; ctx.fill(); ctx.stroke();
    dik(ctx, x + w * 0.7, y - 98, 24, 30, "#B5684A"); ctx.strokeRect(x + w * 0.7, y - 98, 24, 30);
    for (q = 0; q < 2; q++) { // pencereler ve saksı
      var px = x + 22 + q * (w - 94), py = y + 24;
      dik(ctx, px, py, 50, 44, "#BFE8FF"); ctx.lineWidth = 3; ctx.strokeRect(px, py, 50, 44);
      ctx.beginPath(); ctx.moveTo(px + 25, py); ctx.lineTo(px + 25, py + 44); ctx.moveTo(px, py + 22); ctx.lineTo(px + 50, py + 22); ctx.stroke();
      dik(ctx, px - 4, py + 48, 58, 9, "#A8622E");
      ctx.fillStyle = ["#FF7C8A", "#FFD54F", "#FFFFFF"][i % 3];
      for (var f = 0; f < 4; f++) { ctx.beginPath(); ctx.arc(px + 5 + f * 13, py + 45, 5, 0, TAU); ctx.fill(); }
    }
    var kx = x + w / 2 - 21, ky = GROUND - 22 - 78;
    dik(ctx, kx, ky, 42, 78, r[1]); ctx.strokeRect(kx, ky, 42, 78);
    ctx.fillStyle = "#FFD54F"; ctx.beginPath(); ctx.arc(kx + 33, ky + 42, 3.5, 0, TAU); ctx.fill();
  }

  function agac(ctx, x, b) {
    dik(ctx, x - 7, GROUND - 22 - 70 * b, 14, 70 * b, "#8A5A3B");
    ctx.fillStyle = "#4FA05A"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, GROUND - 22 - 100 * b, 42 * b, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6FBF73"; ctx.beginPath(); ctx.arc(x - 12 * b, GROUND - 22 - 112 * b, 16 * b, 0, TAU); ctx.fill();
  }

  function drawStreet(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, GROUND), c = s.cam, i, x;
    g.addColorStop(0, "#6EC3F4"); g.addColorStop(1, "#DDF3FF");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#F6FBFF";
    for (i = 0; i < 5; i++) {
      x = mod(i * 260 - c * 0.1 + s.t * 6, 1300) - 150;
      var y = 60 + tohum(i) * 90;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.arc(x + 30, y - 12, 30, 0, TAU); ctx.arc(x + 62, y, 22, 0, TAU); ctx.fill();
      ctx.fillRect(x, y, 62, 22);
    }
    // Uzak şehir
    for (i = 0; i < 16; i++) {
      x = mod(i * 80 - c * 0.22, 1280) - 100;
      var h = 90 + tohum(i + 30) * 130;
      dik(ctx, x, GROUND - 22 - h, 66, h, i % 2 ? "#A9CDEB" : "#9BC0E2");
    }
    dik(ctx, 0, GROUND - 62, W, 42, "#7CC17A");
    s.kisimlar.forEach(function (k, n) {
      if (k.son < c || k.bas > c + W) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(k.bas - c, 0, k.son - k.bas, H); ctx.clip();
      BOLGE[n](ctx, k, c);
      ctx.restore();
    });
    s.kisimlar.forEach(function (k, n) { if (KISIM[n + 1]) kapi(ctx, k.son - c, KISIM[n + 1].ad.toUpperCase(), KAPI[n]); });
  }

  var KAPI = ["#2E9E3A", "#E0662B", "#7a3b9a"];
  // Kısımların manzarası: k kısım (bas, son), c kamera
  var BOLGE = [
    function (ctx, k, c) { // ev sokağı
      for (var i = Math.max(0, Math.floor(c / 420) - 1), n = i + 5; i < n; i++) {
        var x = i * 420 + 40;
        if (x + 320 < k.son - 130) ev_(ctx, x - c, i);
        if (x + 360 < k.son - 130) agac(ctx, x + 358 - c, 0.9 + tohum(i) * 0.3);
      }
      yol(ctx, c);
    },
    function (ctx, k, c) { // park: ağaçlar, banklar, gölet
      dik(ctx, 0, GROUND - 90, W, 70, "#63B562");
      for (var i = Math.floor((c - k.bas) / 230) - 1, n = i + 7; i < n; i++) {
        var x = k.bas + i * 230 + 130;
        if (i < 0 || x > k.son - 130) continue;
        agac(ctx, x - c, 1.05 + tohum(i) * 0.5);
        if (i % 3 === 1) bank(ctx, x + 70 - c);
        if (i % 3 === 2) { ctx.fillStyle = "#7CCBF2"; ctx.strokeStyle = "#E9F7FF"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x + 118 - c, GROUND - 46, 74, 13, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      }
      dik(ctx, 0, GROUND - 22, W, 50, "#EBD3A0");
      dik(ctx, 0, GROUND + 28, W, H, "#5DAE5B");
      for (i = 0; i < 24; i++) {
        var fx = mod(i * 97 - c, 2328) - 60;
        dik(ctx, fx, GROUND + 60 + tohum(i) * 70, 3, 9, "#3F8F45");
        ctx.fillStyle = ["#FF7C8A", "#FFD54F", "#ffffff"][i % 3]; ctx.beginPath(); ctx.arc(fx + 1, GROUND + 58 + tohum(i) * 70, 5, 0, TAU); ctx.fill();
      }
    },
    function (ctx, k, c) { yol(ctx, c); dukkan(ctx, s.turlar[s.kisimlar[2].ilk].x - c); },
    function (ctx, k, c) { // akşam meydanı
      var g = ctx.createLinearGradient(0, 0, 0, GROUND);
      g.addColorStop(0, "#5B4B9A"); g.addColorStop(1, "#FFB27A");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#FFE3A3"; ctx.beginPath(); ctx.arc(k.bas + 560 - c, 190, 62, 0, TAU); ctx.fill();
      for (var i = 0; i < 16; i++) dik(ctx, k.bas + i * 82 - c, GROUND - 22 - (70 + tohum(i + 50) * 150), 70, 240, i % 2 ? "#4A3D7C" : "#54468C");
      for (i = 0; i < 5; i++) { // sokak lambaları ve bayrak ipi
        var x = k.bas + 130 + i * 240 - c;
        dik(ctx, x, GROUND - 200, 8, 180, KONTUR);
        daire(ctx, x + 4, GROUND - 206, 15, "#FFF3C4", 3);
        for (var q = 0; q < 7; q++) {
          var px = x + 24 + q * 30, py = GROUND - 186 + Math.sin(q / 6 * Math.PI) * 22;
          ctx.fillStyle = ["#FF7C8A", "#FFD54F", "#7CCBF2"][q % 3];
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 20, py); ctx.lineTo(px + 10, py + 20); ctx.fill();
        }
      }
      dik(ctx, 0, GROUND - 22, W, H, "#8D7FB5");
      ctx.strokeStyle = "rgba(29,32,80,0.25)"; ctx.lineWidth = 2; ctx.beginPath();
      for (x = -mod(c, 90); x < W + 90; x += 90) { ctx.moveTo(x + 30, GROUND - 22); ctx.lineTo(x - 60, H); }
      for (i = 0; i < 4; i++) { ctx.moveTo(0, GROUND - 22 + i * i * 14 + 18); ctx.lineTo(W, GROUND - 22 + i * i * 14 + 18); }
      ctx.stroke();
    }
  ];

  function yol(ctx, c) { // kaldırım ve asfalt
    var x;
    dik(ctx, 0, GROUND - 22, W, 42, "#D9DCE6");
    ctx.strokeStyle = "rgba(29,32,80,0.16)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (x = -mod(c, 60); x < W; x += 60) { ctx.moveTo(x + 12, GROUND - 22); ctx.lineTo(x, GROUND + 20); }
    ctx.stroke();
    dik(ctx, 0, GROUND + 20, W, 8, "#A5A9BA");
    dik(ctx, 0, GROUND + 28, W, H, "#5B6070");
    for (x = -mod(c, 140); x < W; x += 140) dik(ctx, x, GROUND + 80, 76, 8, "#F4F1D0");
  }

  function bank(ctx, x) {
    ctx.lineWidth = 3; ctx.strokeStyle = KONTUR;
    [[0, -64, 92, 9], [0, -50, 92, 9], [-4, -36, 100, 9]].forEach(function (r) { dik(ctx, x + r[0], GROUND - 4 + r[1], r[2], r[3], "#B5733F"); ctx.strokeRect(x + r[0], GROUND - 4 + r[1], r[2], r[3]); });
    dik(ctx, x + 8, GROUND - 31, 7, 14, KONTUR); dik(ctx, x + 78, GROUND - 31, 7, 14, KONTUR);
  }

  // Pazar tezgâhı: tente, raf ve satıcı. x: turun ekrandaki başı
  function dukkan(ctx, x) {
    var l = x + 165, w = 720, i;
    ctx.lineWidth = 4; ctx.strokeStyle = KONTUR; ctx.lineJoin = "round";
    dik(ctx, l, GROUND - 222, w, 200, "#FFE9C2"); ctx.strokeRect(l, GROUND - 222, w, 200);
    for (i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff" : "#E5393B";
      ctx.beginPath(); ctx.moveTo(l - 10 + i * 61.7, GROUND - 250); ctx.lineTo(l - 10 + (i + 1) * 61.7, GROUND - 250); ctx.lineTo(l - 10 + (i + 1) * 61.7, GROUND - 214);
      ctx.arc(l - 10 + (i + 0.5) * 61.7, GROUND - 214, 30.8, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    }
    // Satıcı tezgâhın arkasında
    adam(ctx, { x: x + s.cam + 808, y: GROUND - 34, face: -1 }, function () {
      var d = { ayak: [[4, 0], [-4, 0]], el: [[13, -20 + Math.sin(s.t * 3)], [-11, -16]] };
      govde(ctx, d, "#F3C9A0");
      kapali(ctx, [[-6, -26], [6, -26], [8, -6], [-8, -6]], "#2E9E3A");
      cizgi(ctx, [[0, -24], d.el[0]], "#F3C9A0", 4);
      yuz(ctx, false);
      kapali(ctx, [[-10, -45], [-12, -56], [-4, -61], [4, -60], [11, -56], [10, -45]], "#ffffff");
    });
    dik(ctx, l, GROUND - 84, w, 62, "#B5733F"); ctx.lineWidth = 4; ctx.strokeRect(l, GROUND - 84, w, 62);
    dik(ctx, l - 8, GROUND - 92, w + 16, 14, "#8A5A3B"); ctx.strokeRect(l - 8, GROUND - 92, w + 16, 14);
  }

  function rafCiz(ctx) {
    var sec = s.asama === "market" && !(s.bekle > 0) ? yiyecekSec() : null;
    s.raf.forEach(function (r) {
      var x = r.x - s.cam, y = GROUND - 128;
      if (r.alindi || x < -60 || x > W + 60) return;
      daire(ctx, x, y, r === sec ? 37 : 32, "#ffffff", 3);
      if (r === sec) { ctx.strokeStyle = "#FFB300"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 37, 0, TAU); ctx.stroke(); }
      ctx.font = "38px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000";
      ctx.fillText(YIYECEK[r.y].e, x, y + 2);
    });
  }

  function kapi(ctx, x, ad, renk) {
    if (x > W + 260 || x < -260) return;
    ctx.lineWidth = 4; ctx.strokeStyle = KONTUR;
    [-70, 60].forEach(function (d) { dik(ctx, x + d, GROUND - 172, 20, 150, "#8A5A3B"); ctx.strokeRect(x + d, GROUND - 172, 20, 150); });
    dik(ctx, x - 94, GROUND - 212, 198, 48, renk); ctx.strokeRect(x - 94, GROUND - 212, 198, 48);
    ctx.fillStyle = "#fff"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ad, x + 5, GROUND - 187);
  }

  // ---------- Çizim: çöp adamlar (yerel koordinat: ayak y = 0, boy 50, yüz +x) ----------
  function cizgi(ctx, n, renk, kalin) {
    ctx.beginPath(); ctx.moveTo(n[0][0], n[0][1]);
    for (var i = 1; i < n.length; i++) ctx.lineTo(n[i][0], n[i][1]);
    ctx.strokeStyle = KONTUR; ctx.lineWidth = kalin + 2.6; ctx.stroke();
    ctx.strokeStyle = renk; ctx.lineWidth = kalin; ctx.stroke();
  }
  function kapali(ctx, n, renk) {
    ctx.beginPath(); ctx.moveTo(n[0][0], n[0][1]);
    for (var i = 1; i < n.length; i++) ctx.lineTo(n[i][0], n[i][1]);
    ctx.closePath(); ctx.fillStyle = renk; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function daire(ctx, x, y, r, renk, kontur) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = renk; ctx.fill();
    if (kontur) { ctx.strokeStyle = KONTUR; ctx.lineWidth = kontur; ctx.stroke(); }
  }

  // Poz (js/hareket.js): vuruşun anı ya da duruş; o._poz ile yumuşak geçer. Döner: Hareket.cizim sonucu { ayak, el, don, kay, sx, hava }
  function poz(o, vurus, u, durum) {
    var H = window.Hareket, hava = vurus ? !!H.VURUS[vurus].hava : durum === "ucus";
    return H.cizim(H.yumusat(o, vurus ? H.vurusPozu(vurus, Math.min(1, u)) : H.durusPozu(durum, o.anim), s.t), hava);
  }
  function yuruyus(o, savas) { return Math.abs(o.vx) > 25 ? "kos" : savas ? "gard" : "bekle"; }

  // Eklemli çöp adam. ek: bacak (bacak eşyası), arka (gövdenin arkası), bas (kafadan sonra), on (en önde); kolYok: ön kol çizilmez
  function iskelet(ctx, P, renk, ek) {
    var H = window.Hareket;
    ek = ek || {};
    ctx.save();
    if (P.sx !== 1) ctx.scale(Math.abs(P.sx) < 0.2 ? (P.sx < 0 ? -0.2 : 0.2) : P.sx, 1); // kendi ekseninde dönüş
    ctx.translate(P.kay[0], P.kay[1]);
    if (P.hava) { ctx.translate(0, -25); ctx.rotate(P.don); ctx.translate(0, 25); }
    function bacak(i) { var a = P.ayak[i]; cizgi(ctx, [H.KALCA, H.diz(a), a], renk, 4.4); }
    function kol(i) { var el = P.el[i]; cizgi(ctx, [H.OMUZ, H.dirsek(el), el], renk, 4); }
    bacak(1); bacak(0);
    if (ek.bacak) ek.bacak();
    if (!P.hava) { ctx.translate(H.KALCA[0], H.KALCA[1]); ctx.rotate(P.don); ctx.translate(-H.KALCA[0], -H.KALCA[1]); }
    if (ek.arka) ek.arka();
    kol(1);
    cizgi(ctx, [[0, -26], [0, -14]], renk, 5);
    daire(ctx, 0, -37, 11, renk, 1.6);
    if (ek.bas) ek.bas();
    if (!ek.kolYok) kol(0);
    if (ek.on) ek.on();
    ctx.restore();
  }

  // Duruş: ayaklar, dizler ve eller. vur: 0 yok, 1 yumruk, 2 tekme, 3 gerilme ("!")
  function durus(o, vur) {
    var kos = Math.abs(o.vx) > 25, f = o.anim * (kos ? 13 : 3), k = Math.sin(f), d = {};
    d.ayak = kos ? [[k * 11, -Math.max(0, Math.cos(f)) * 5], [-k * 11, -Math.max(0, -Math.cos(f)) * 5]] : [[5, 0], [-5, 0]];
    d.el = kos ? [[-k * 11, -15], [k * 11, -15]] : [[12, -17 + k], [-10, -15 - k]];
    if (o.y < GROUND) d.ayak = [[8, -6], [-7, -3]];
    if (vur === 1) d.el = [[25, -24], [-7, -19]];
    if (vur === 2) d.ayak = [[25, -17], [-5, 0]];
    if (vur === 3) d.el = [[-14, -29], [13, -22]];
    return d;
  }

  function govde(ctx, d, renk) {
    cizgi(ctx, [[0, -12], d.ayak[1]], renk, 4.4);
    cizgi(ctx, [[0, -24], d.el[1]], renk, 4);
    cizgi(ctx, [[0, -26], [0, -12]], renk, 5);
    cizgi(ctx, [[0, -12], d.ayak[0]], renk, 4.4);
    daire(ctx, 0, -37, 11, renk, 1.6);
  }

  function yuz(ctx, kotu) {
    daire(ctx, 1.5, -38, 2.6, "#fff"); daire(ctx, 7.5, -38, 2.6, "#fff");
    daire(ctx, 2.4, -38, 1.3, KONTUR); daire(ctx, 8.3, -38, 1.3, KONTUR);
    ctx.strokeStyle = kotu ? "#fff" : KONTUR; ctx.lineWidth = 1.5; ctx.beginPath();
    if (kotu) { ctx.moveTo(-1.5, -42.5); ctx.lineTo(3.5, -40.8); ctx.moveTo(10.2, -42.5); ctx.lineTo(6, -40.8); ctx.moveTo(1.5, -31.5); ctx.lineTo(7.5, -32.4); }
    else ctx.arc(4.5, -34, 3.2, 0.2, Math.PI - 0.3);
    ctx.stroke();
  }

  // Kıyafet. kisim: "bacak" (bot, pantolon; bacakla) ya da "govde" (gövdeyle döner). d: { ayak, el }
  function esyaCiz(ctx, e, d, kisim) {
    var c = RENK[e.renk].k, H = window.Hareket;
    if ((e.esya === "boots" || e.esya === "trousers") !== (kisim === "bacak")) return;
    if (e.esya === "hat") {
      kapali(ctx, [[-9, -45], [-7.5, -58], [7.5, -58], [9, -45]], c);
      dik(ctx, -8.6, -49.5, 17.2, 3.4, "#fff");
      kapali(ctx, [[-16, -46], [16, -46], [16, -43], [-16, -43]], c);
    } else if (e.esya === "sunglasses") {
      kapali(ctx, [[-3, -41.5], [4, -41.5], [4, -35.5], [-2, -35.5]], "#12131c");
      kapali(ctx, [[5.6, -41.5], [12, -41.5], [11.4, -35.5], [5.6, -35.5]], "#12131c");
      cizgi(ctx, [[-3, -40.5], [-10.5, -39.5]], "#12131c", 0.6);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, -37); ctx.lineTo(1.5, -40); ctx.moveTo(7.5, -37); ctx.lineTo(9.7, -40); ctx.stroke();
    } else if (e.esya === "gloves") d.el.forEach(function (h) { daire(ctx, h[0], h[1], 5.4, c, 1.6); });
    else if (e.esya === "boots") d.ayak.forEach(function (a) {
      kapali(ctx, [[a[0] - 4.4, a[1] - 11], [a[0] + 3.6, a[1] - 11], [a[0] + 3.8, a[1] - 5], [a[0] + 9, a[1] - 3.6], [a[0] + 9, a[1] + 0.8], [a[0] - 4.4, a[1] + 0.8]], c);
      dik(ctx, a[0] - 3.6, a[1] - 10.4, 6.6, 2, "#fff");
    });
    else if (e.esya === "coat") {
      kapali(ctx, [[-7, -26.5], [7, -26.5], [9.5, -5], [-9.5, -5]], c);
      cizgi(ctx, [H.OMUZ, H.dirsek(d.el[0]), d.el[0]], c, 5);
      ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1, -25); ctx.lineTo(1.5, -5); ctx.stroke();
      [-20, -14.5, -9].forEach(function (y) { daire(ctx, 4, y, 1.1, "#fff"); });
    } else if (e.esya === "trousers") {
      d.ayak.forEach(function (a) { cizgi(ctx, [H.KALCA, H.diz(a), [a[0] * 0.9, a[1] - 2.4]], c, 7.4); });
      kapali(ctx, [[-5.4, -16], [5.4, -16], [5.4, -10], [-5.4, -10]], c);
    } else if (e.esya === "umbrella") {
      var h = d.el[0];
      cizgi(ctx, [[h[0], h[1] + 2], [h[0], -55]], "#8A5A3B", 1.6);
      ctx.beginPath(); ctx.moveTo(h[0] - 25, -53); ctx.quadraticCurveTo(h[0], -86, h[0] + 25, -53);
      for (var i = 2; i >= 0; i--) ctx.quadraticCurveTo(h[0] - 25 + i * 16.7 + 8.3, -58, h[0] - 25 + i * 16.7, -53);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }

  // Görünüş (park): saç, sakal, başörtüsü. arka: gövdeden önce çizilen parça
  function gorunusCiz(ctx, e, arka) {
    var c = e.sac, i;
    if (e.oz === "longhair") {
      if (arka) kapali(ctx, [[-12, -42], [-15, -18], [-5, -15], [2, -24], [8, -44]], c);
      else { ctx.beginPath(); ctx.arc(0, -38, 12.6, Math.PI * 0.98, Math.PI * 1.82); ctx.quadraticCurveTo(2, -45, -6, -38); ctx.closePath(); boyaK(ctx, c); }
    } else if (e.oz === "curly") {
      if (arka) return;
      for (i = 0; i < 8; i++) { var a = Math.PI * (0.86 + i * 0.125); daire(ctx, Math.cos(a) * 12, -39 + Math.sin(a) * 12, 5.4, c, 1.4); }
      for (i = 0; i < 4; i++) daire(ctx, -8 + i * 4.6, -47.5, 4.4, c);
    } else if (!arka) {
      if (e.oz === "bald") { ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, -37, 8, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke(); return; }
      ctx.beginPath(); ctx.arc(0, -38, 11.8, Math.PI * 0.98, Math.PI * 1.9); ctx.quadraticCurveTo(0, -46, -11, -39); ctx.closePath(); boyaK(ctx, c); // kısa saç
      if (e.oz === "beard") { kapali(ctx, [[-6, -35], [0, -33.4], [10.6, -35], [9, -26], [3.5, -20], [-4, -26]], c); dik(ctx, 2, -31.6, 6, 1.8, "#ffffff"); }
      if (e.oz === "moustache") kapali(ctx, [[4.6, -34.6], [13.6, -36], [11, -30.8], [4.6, -32.4], [-1.8, -30.8], [-4, -36]], c);
    }
  }
  function boyaK(ctx, c) { ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.stroke(); }

  function adam(ctx, o, ic) {
    ctx.save();
    ctx.translate(o.x - s.cam, o.y);
    var b = BOY * (o.k || 1);
    ctx.scale(b * (o.face < 0 ? -1 : 1), b);
    if (o.don2) { ctx.translate(0, -25); ctx.rotate(o.don2); ctx.translate(0, 25); } // yenilen rakip dönerek uçar
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ic();
    ctx.restore();
  }

  function rakipCiz(ctx, e) {
    var renk = e.hurtT > 0 ? "#FFC4CC" : e.ten, savas = s.asama === "dovus", P;
    if (e.durum === "hamle" && e.hamleAd) P = poz(e, e.hamleAd, e.hamleT / (window.Hareket.VURUS[e.hamleAd].sure * YAVAS));
    else P = poz(e, null, 0, e.durum === "dus" || e.durum === "ucus" ? "ucus" : e.durum === "yerde" ? "yerde" : e.durum === "uyar" ? "geril" :
                 e.durum === "bekle" && e.hurtT > 0 ? "acit" : yuruyus(e, savas));
    var d = { ayak: P.ayak, el: P.el };
    adam(ctx, e, function () {
      iskelet(ctx, P, renk, {
        bacak: function () { if (!e.oz) esyaCiz(ctx, e, d, "bacak"); },
        arka: function () { if (e.oz) gorunusCiz(ctx, e, true); },
        kolYok: e.esya === "coat",
        on: function () { yuz(ctx, true); if (e.oz) gorunusCiz(ctx, e, false); else esyaCiz(ctx, e, d, "govde"); }
      });
    });
    var x = e.x - s.cam, ust = e.y - (e.esya === "umbrella" ? 150 : e.esya === "hat" ? 122 : 108 * (e.k || 1));
    if (e.durum === "uyar") yazi(ctx, "!", x, ust - 10, 40, "#FFE066");
    if (e.hedef && e.hp < HITS) for (var i = 0; i < HITS; i++) dik(ctx, x - 27 + i * 19, ust, 16, 7, i < e.hp ? "#66bb6a" : "#3b1f1f");
  }

  function patronCiz(ctx) {
    var b = s.boss;
    if (!b) return;
    var t = tur();
    if (b.durum === "hamle" && b.fiil === "fly" && b.asama) { // ineceği yerin gölgesi
      ctx.fillStyle = b.asama > 1 && Math.floor(s.t * 10) % 2 ? "rgba(229,57,59,0.7)" : "rgba(0,0,0,0.4)";
      ctx.beginPath(); ctx.ellipse(b.x - s.cam, GROUND + 3, 80, 15, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#FFE066"; ctx.lineWidth = 4; ctx.stroke();
      yazi(ctx, "▼", b.x - s.cam, GROUND - 190 + Math.sin(s.t * 10) * 8, 34, "#FFE066");
    } else { ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(b.x - s.cam, GROUND + 3, 58, 12, 0, 0, TAU); ctx.fill(); }
    var yorgun = b.durum === "yorgun" || b.durum === "bitti", P;
    P = poz(b, null, 0, b.hurtT > 0 ? "acit" : yorgun ? "yorgun" : b.durum === "hamle" && b.fiil === "fly" ? "ucus" : b.y < GROUND - 40 ? "zipla" :
            b.durum === "soyle" || (b.durum === "hamle" && b.fiil === "sing") ? "geril" : yuruyus(b, true));
    if (b.durum === "hamle" && b.fiil === "fly") { var f = Math.sin(s.t * 24) * 6; P.el = [[17, -31 + f], [-17, -31 + f]]; }
    b.k = PATRON_BOY / BOY;
    adam(ctx, b, function () {
      var renk = b.hurtT > 0 ? "#ffffff" : b.ten;
      iskelet(ctx, P, renk, {
        arka: function () { kapali(ctx, [[-5, -27], [4, -27], [2, -6], [-16, -3 + Math.sin(s.t * 4)]], "#FFB300"); }, // pelerin
        on: function () {
          daire(ctx, 1, -19, 4.4, "#FFB300", 1.3);
          yuz(ctx, b.durum !== "bitti");
          kapali(ctx, [[-9.5, -45], [-12, -57], [-6, -51], [0, -59], [6, -51], [12, -57], [9.5, -45]], "#FFD54F"); // taç
        }
      });
    });
    var x = b.x - s.cam;
    if (b.durum === "yorgun") for (var i = 0; i < 4; i++) { var a = s.t * 5 + i * Math.PI / 2; yazi(ctx, "★", x + Math.cos(a) * 52, GROUND - 205 + Math.sin(a) * 9, 22, "#FFE066"); }
    s.dalga.forEach(function (o) {
      var ox = o.x - s.cam;
      ctx.fillStyle = "#FF8A2B"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ox - 26, GROUND + 4); ctx.quadraticCurveTo(ox - 8, GROUND - 2, ox + (o.v > 0 ? 12 : -12), GROUND - 42); ctx.quadraticCurveTo(ox + 10, GROUND - 10, ox + 26, GROUND + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    s.nota.forEach(function (o) { yazi(ctx, "♫", o.x - s.cam, o.y + Math.sin(s.t * 9) * 3, 46, "#FF7CC8"); });
    if (t && b.soz && b.durum !== "gel" && !(b.fiil === "fly" && b.durum === "hamle" && b.asama)) {
      ctx.save(); ctx.translate(Math.max(170, Math.min(W - 170, x)), 150); ctx.scale(1.5, 1.5); ctx.translate(-480, 0); balon(ctx, b.soz, 480, 0); ctx.restore();
    }
  }

  function oyuncuCiz(ctx) {
    var p = s.p, K = window.Kiyafet;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0 && !s.over) return;
    var P = p.hamle && p.punchT > 0 ? poz(p, p.hamle, 1 - p.punchT / window.Hareket.VURUS[p.hamle].sure)
          : poz(p, null, 0, s.over === "lose" || p.yerdeT > 0 ? "yerde" : p.acitT > 0 ? "acit" : !p.onGround ? "zipla" : yuruyus(p, s.asama === "dovus" || s.asama === "patron"));
    var vur = p.punchT > 0 && !p.kick;
    function giy(parca, x, y) { if (K && K.ciz) K.ciz(ctx, p, parca, "insan", x || 0, y || 0); }
    if (s.seri >= STREAK) { // süper vuruş hazır: parlama
      ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(s.t * 8);
      daire(ctx, p.x - s.cam, p.y - 48, 62, "#FFE066"); ctx.restore();
    }
    adam(ctx, p, function () {
      iskelet(ctx, P, "#ffffff", {
        bacak: function () { P.ayak.forEach(function (a) { giy("ayak", a[0], a[1]); }); },
        arka: function () { giy("sirtArka"); },
        bas: function () { giy("sirtOn"); giy("boyun"); },
        on: function () {
          daire(ctx, P.el[0][0], P.el[0][1], vur ? 5 : 3.4, "#FF8A2B", 1.4); // turuncu bileklik: kahramanın işareti
          yuz(ctx, false);
          giy("yuz"); giy("bas");
        }
      });
    });
    if (s.name && !s.over && s.asama !== "market") {
      var pay = p.kiyafet && p.kiyafet.bas ? 46 : 18;
      etiket(ctx, s.name, p.x - s.cam, p.y - 94 - pay);
    }
  }

  // ---------- Çizim: yazılar ----------
  function yazi(ctx, t, x, y, px, renk) {
    ctx.font = "bold " + px + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 5; ctx.strokeText(t, x, y);
    ctx.fillStyle = renk; ctx.fillText(t, x, y);
  }
  function etiket(ctx, t, x, y) {
    ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var w = ctx.measureText(t).width + 12;
    dik(ctx, x - w / 2, y - 10, w, 20, "rgba(0,0,0,0.5)");
    ctx.fillStyle = "#fff"; ctx.fillText(t, x, y + 1);
  }
  function balon(ctx, t, x, y) {
    ctx.font = "bold 18px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var w = ctx.measureText(t).width + 22;
    x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    ctx.fillStyle = "#fff"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 3;
    ctx.fillRect(x - w / 2, y - 16, w, 32); ctx.strokeRect(x - w / 2, y - 16, w, 32);
    ctx.fillStyle = KONTUR; ctx.fillText(t, x, y + 1);
  }

  function drawHUD(ctx) {
    var p = s.p, t = tur(), cx = W / 2;
    ctx.save();
    ctx.textBaseline = "middle"; ctx.textAlign = "left";
    dik(ctx, 14, 14, 150, 68, "rgba(0,0,0,0.45)");
    ctx.font = "bold 22px sans-serif"; ctx.fillStyle = "#fff";
    ctx.fillText("❤️ × " + (p.lives === Infinity ? "∞" : Math.max(0, p.lives)), 26, 33);
    ctx.fillText("🪙 × " + s.para, 26, 63);
    dik(ctx, W - 250, 14, 160, 68, "rgba(0,0,0,0.45)");
    ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#FFD54F";
    var kt = t || s.turlar[s.turlar.length - 1];
    ctx.fillText((kt.kisim + 1) + ". " + KISIM[kt.kisim].ad + (kt.tip === "patron" ? "" : " " + (kt.tip === "market" ? (kt.sira || 0) + 1 : kt.no) + "/" + (kt.tip === "market" ? kt.siparis.length : s.kisimlar[kt.kisim].sayi)), W - 238, 33);
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif";
    if (kt.tip === "patron") {
      dik(ctx, W - 238, 54, 136, 16, "#3b1f1f");
      if (s.boss) dik(ctx, W - 238, 54, 136 * Math.max(0, s.boss.hp) / PATRON_CAN, 16, "#ef5350");
    } else if (kt.tip === "market") ctx.fillText("1 yiyecek: " + FIYAT + " 🪙", W - 238, 63);
    else ctx.fillText(s.seri >= STREAK ? "⚡ Süper vuruş!" : "Seri: " + "★★★".slice(0, s.seri) + "☆☆☆".slice(0, STREAK - s.seri), W - 238, 63);
    // Tarif
    if ((s.asama === "dovus" || s.asama === "market") && t && !s.over) {
      dik(ctx, cx - 306, 14, 530, s.trGoster ? 70 : 48, "rgba(255,255,255,0.95)");
      ctx.textAlign = "center"; ctx.fillStyle = KONTUR;
      var ty = "🔊 " + tarif(t), px = 25;
      do { ctx.font = "bold " + (--px) + "px sans-serif"; } while (px > 15 && ctx.measureText(ty).width > 512);
      ctx.fillText(ty, cx - 41, 39);
      if (s.trGoster) { ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#6a1b9a"; ctx.fillText(tarifTr(t), cx - 40, 69); }
    } else if (!s.over && s.asama === "yol" && s.baslikT <= 0 && Math.floor(s.t * 2.5) % 3) yazi(ctx, "İlerle ▶", W - 130, 210, 30, "#FFE066");
    if (s.warnT > 0 && !s.over) {
      dik(ctx, cx - 300, 98, 600, 62, "#fff3c4"); ctx.strokeStyle = "#f9a825"; ctx.lineWidth = 4; ctx.strokeRect(cx - 300, 98, 600, 62);
      ctx.textAlign = "center"; ctx.fillStyle = "#7a3b00";
      ctx.font = "bold 21px sans-serif"; ctx.fillText("⚠️ Yanlış kişi! Tarifi dinle, kişilere iyi bak.", cx, 118);
      ctx.font = "bold 17px sans-serif"; ctx.fillText("Bir daha yanlış kişiye vurursan canın gider.", cx, 143);
    }
    if (s.ipucuT > 0 && s.ipucu && !s.over) {
      ctx.globalAlpha = Math.min(1, s.ipucuT * 2);
      dik(ctx, cx - 310, 14, 530, 70, "#fff3c4"); ctx.strokeStyle = "#f9a825"; ctx.lineWidth = 4; ctx.strokeRect(cx - 310, 14, 530, 70);
      ctx.textAlign = "center"; ctx.fillStyle = "#7a3b00";
      ctx.font = "bold 20px sans-serif"; ctx.fillText(s.ipucu[0], cx - 45, 36);
      ctx.font = "bold 18px sans-serif"; ctx.fillText(s.ipucu[1], cx - 45, 64);
      ctx.globalAlpha = 1;
    }
    if (s.saticiT > 0 && !s.over) balon(ctx, s.satici, s.turlar[s.kisimlar[2].ilk].x + 790 - s.cam, GROUND - 168);
    // Kısım başlığı
    if (s.baslikT > 0 && !s.over && !(s.warnT > 0)) {
      var kb = KISIM[s.kisim], by = s.asama === "yol" ? 0 : 92; // tur başlayınca tarifin altına iner
      ctx.globalAlpha = Math.min(1, s.baslikT * 2);
      dik(ctx, cx - 306, 10 + by, 530, 84, "rgba(29,32,80,0.92)");
      yazi(ctx, (s.kisim + 1) + ". " + kb.ad + " · " + kb.en, cx - 41, 36 + by, 30, "#FFE066");
      ctx.font = "bold 19px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(kb.not, cx - 41, 72 + by);
      ctx.globalAlpha = 1;
    }
    s.popups.forEach(function (o) { ctx.globalAlpha = Math.min(1, o.t * 2); yazi(ctx, o.text, o.x - s.cam, o.y, 24, o.color); });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Vuruş anı (p: parlama, y: yıldız) ve toz (t)
  function fxCiz(ctx) {
    s.fx.forEach(function (c) {
      var a = c.t / c.T, x = c.x - s.cam;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      if (c.tip === "p") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, c.y, 10 + (1 - a) * 26, 0, TAU); ctx.stroke(); }
      else if (c.tip === "y") yazi(ctx, "✦", x, c.y, 18 + a * 8, "#FFE066");
      else { ctx.fillStyle = "rgba(225,222,235,0.9)"; ctx.beginPath(); ctx.arc(x, c.y, c.r * (1.6 - a * 0.6), 0, TAU); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  }

  function draw(ctx) {
    if (!s || !ctx) return;
    ctx.save();
    drawStreet(ctx);
    // Vuruşun değeceği rakibin ayağında işaret
    var sec = s.asama === "dovus" && !s.over ? secilen() : null;
    s.enemies.concat([s.p]).forEach(function (o) {
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(o.x - s.cam, GROUND + 3, 30, 7, 0, 0, TAU); ctx.fill();
      if (o === sec) { ctx.strokeStyle = "#FFE066"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(o.x - s.cam, GROUND + 3, 38, 10, 0, 0, TAU); ctx.stroke(); }
    });
    rafCiz(ctx);
    patronCiz(ctx);
    s.enemies.forEach(function (e) { rakipCiz(ctx, e); });
    s.enemies.forEach(function (e) { // balonlar en üstte: kısa rakibinkini uzun rakip örtmesin
      if (e.lafT > 0 && e.laf) balon(ctx, e.laf, e.x - s.cam, e.y - (e.esya === "umbrella" ? 172 : 150));
    });
    s.coins.forEach(function (c) { daire(ctx, c.x - s.cam, c.y, 10, "#FFC92B", 2.4); daire(ctx, c.x - s.cam, c.y, 5, "#FFE89A"); });
    oyuncuCiz(ctx);
    fxCiz(ctx);
    s.pieces.forEach(function (c) { ctx.globalAlpha = Math.min(1, c.t * 2); yazi(ctx, c.ch, c.x - s.cam, c.y, 22, c.c); });
    ctx.globalAlpha = 1;
    drawHUD(ctx);
    ctx.restore();
  }

  window.Sokak = {
    start: start,
    update: update,
    draw: draw,
    takeEvents: function () { var e = s ? s.events : []; if (s) s.events = []; return e; },
    get state() { return s; },
    // Test: rakipler saldırmaz
    _calm: function () { if (s) s.saldirT = 1e9; },
    _tarif: tarif, _tarifTr: tarifTr, _adi: adi,
    GROUND: GROUND, HITS: HITS, ESYA: ESYA, RENK: RENK, KISIM: KISIM, YIYECEK: YIYECEK, GORUNUS: GORUNUS, PATRON_CAN: PATRON_CAN, FIYAT: FIYAT, _cevap: cevap
  };
})();
