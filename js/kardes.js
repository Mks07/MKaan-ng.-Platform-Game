// Kayıp Kardeş (4. sınıf): çok katlı, merdivenli, gizlilik ve büyü oyunu. Global: window.Kardes
// Harita js/kardes-harita.js (window.KARDES_HARITA), sorular ve kartlar js/kardes-soru.js (window.KardesSoru) çalışma anında okunur.
// Arayüzü Sokak / Fight ile aynıdır: start, update, draw, takeEvents, state; ayrıca tap. Kurallar: docs/KAYIP-KARDES.md.
// Kahraman js/hareket.js iskeleti ve js/kiyafet.js (Kiyafet.ciz) ile bu dosyanın içinde çizilir.
(function () {
  "use strict";

  // ---------- Sabitler ----------
  var W = 960, H = 540, TAU = Math.PI * 2;
  var T = 48, SATIR = 10, OY = 12, HUD_H = 60;  // karo; harita satırı; harita 12 px aşağıda başlar (0. ve 1. satır hep boş: üstlerine HUD biner;
                                                // zemin y=444'te kalır, dokunmatik düğmeler kahramanı örtmez); HUD yüksekliği
  var GRAV = 1900, SPEED = 230, JUMP = -560, CLIMB = 170, DUSME_HIZ = 1000;
  var BOY = 1.15;                                // kahramanın ölçeği (yerel boy 50 -> ~58 px)
  var PW = 11, PH = 54;                          // kahramanın çarpışma kutusu: yarım en, boy
  var HP = 100, MP = 50, MP_YEN = 3;             // can, büyü gücü; düşman yenince MP artışı
  var HASAR = 10, ARKADAN = 3, REACH = 60;       // yumruk hasarı (Hareket.VURUS hasar katıyla), arkadan kat, erişim
  var GORUS = 280, AYNI_KAT = 40;                // görüş uzaklığı; aynı kat sayılan dikey fark
  var SUPHE = 0.8, KAYIP = 2.5, WINDUP = 0.5;    // "?" süresi; izini kaybedince devriyeye dönüş; "!" süresi
  var UYUKLA_ARA = [9, 14], UYUKLA = 3;          // devriyede ara ara 3 sn uyuklama
  var DUS_HASAR = 10, DUS_ERIM = 56, DUS_ARA = 1.1, INVULN = 1;
  var MPB = { kalkan: 10, dalga: 8, ates: 15 };  // büyülerin MP bedeli
  var KALKAN_SURE = 3, DALGA_YOL = 420, DALGA_HIZ = 560, DALGA_HASAR = 20;
  var ATES_YOL = 520, ATES_HIZ = 480, ATES_BUYU = 40, ATES_ALAN = 60;
  var IKSIR_HP = 50, IKSIR_MP = 30;
  var ALTIN = 2, SANDIK_ALTIN = [10, 30];
  var ATES_HASAR = 8, GOZ_ALTIN = 15, GOZ_HASAR = 10, KURE_HASAR = 10;
  var YORGUN = 5, SALDIRI = 6, KURE_SURE = 14, PATRON_PAY = 3; // yorgunluk başına en çok canın 1/3'ü gider
  var KURTAR_SURE = 3;
  var FIYAT = { kirmizi: 20, mavi: 20, kalkan: 30, ates: 50 };
  var URUNLER = [
    { id: "kirmizi", en: "red potion", tr: "kırmızı iksir", fiyat: 20, fiyatEn: "twenty gold", ikon: "🧪", renk: "#E53935" },
    { id: "mavi", en: "blue potion", tr: "mavi iksir", fiyat: 20, fiyatEn: "twenty gold", ikon: "🧪", renk: "#2F7DE1" },
    { id: "kalkan", en: "shield ring", tr: "kalkan yüzüğü", fiyat: 30, fiyatEn: "thirty gold", ikon: "💍", renk: "#3D8BFF" },
    { id: "ates", en: "fire ring", tr: "ateş yüzüğü", fiyat: 50, fiyatEn: "fifty gold", ikon: "💍", renk: "#FF8A2B" }
  ];
  var HALKALAR = ["kalkan", "dalga", "ates"];
  var HALKA_RENK = { kalkan: "#3D8BFF", dalga: "#34C759", ates: "#FF8A2B" };
  var HALKA_SOZ = { kalkan: "Shield!", dalga: "Wave!", ates: "Fire!" };
  var DUSMAN = {
    asker: { ad: "Gölge Asker", hp: 30, hiz: 55, kos: 135, gorus: 1 },
    kukuleta: { ad: "Sessiz Kukuleta", hp: 24, hiz: 85, kos: 180, gorus: 1.4 },
    hayalet: { ad: "Fısıltı", hp: 30, hiz: 45, kos: 115, gorus: 1 }
  };
  var HARF_DUSMAN = { g: ["asker", "devriye"], z: ["asker", "uyku"], u: ["kukuleta", "devriye"], w: ["hayalet", "devriye"] };
  var PATRON = {
    nobetci: { ad: "Pelerinli Nöbetçi", can: 100, hiz: 130, ara: 2.5, soz: "Go back! This is my door!", ten: "#5a4a72", pelerin: "#6B3FA0" },
    buz: { ad: "Buz Gölgesi", can: 120, hiz: 155, ara: 1.9, soz: "Brr! I am the ice shadow!", ten: "#4d6f99", pelerin: "#7FD3F5" },
    kral: { ad: "Sus Kralı", can: 150, hiz: 170, ara: 1.6, soz: "Shh! No words here!", ten: "#3a2a4e", pelerin: "#3B1F5C" }
  };
  var BOLUMLER = [
    { ad: "Yeşil Tepeler", en: "Green Hills", renk: "#2E9E3A", uniteSayisi: 2 },
    { ad: "Yeşil Tepeler", en: "Green Hills", renk: "#2E9E3A", uniteSayisi: 1 },
    { ad: "Kütük Kale", en: "Log Castle", renk: "#8B5A2B", uniteSayisi: 2 },
    { ad: "Kütük Kale", en: "Log Castle", renk: "#8B5A2B", uniteSayisi: 2 },
    { ad: "Buz Mağaraları", en: "Ice Caves", renk: "#2F8FC2", uniteSayisi: 1 },
    { ad: "Buz Mağaraları", en: "Ice Caves", renk: "#2F8FC2", uniteSayisi: 2 }
  ];
  var KONTUR = "#1d2050", ATKI = "#2F7DE1";

  var s = null;

  // ---------- Yardımcılar ----------
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function sgn(x) { return x < 0 ? -1 : 1; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function tohum(i) { var x = Math.sin(i * 91.7 + 3.1) * 4375.85; return x - Math.floor(x); }
  function kopya(o) { return JSON.parse(JSON.stringify(o)); }

  // Olaylar: right / wrong / say aynı karede iki kez çıkmaz; aynı söz 0.6 sn içinde yinelenmez
  function ev(type, data) {
    if (type === "right" || type === "wrong" || type === "say" || type === "click") {
      for (var i = 0; i < s.events.length; i++) if (s.events[i].type === type && s.events[i].data === data) return;
    }
    if (type === "say") {
      if (!data || (s.sonSay === data && s.t - s.sonSayT < 0.6)) return;
      s.sonSay = data; s.sonSayT = s.t;
    }
    s.events.push(data === undefined ? { type: type } : { type: type, data: data });
  }
  function popup(x, y, text, color, px) { s.popups.push({ x: x, y: y, text: text, color: color || "#fff", t: 1.3, px: px || 24 }); }
  function bant(en, tr, t) { s.bant = { en: en, tr: tr || "", t: t || 2.6 }; }

  // ---------- Soru katmanı (js/kardes-soru.js) ----------
  function KS() { return window.KardesSoru || null; }
  function Kart() { var k = KS(); return k && k.Kart ? k.Kart : null; }
  function kartAcik() { var K = Kart(); return !!(K && K.acik); }
  function kelimeler() {
    var k = KS();
    if (k && k.kelimeler) return k.kelimeler(s.uniteler) || [];
    var l = [];
    (window.THEMES_4 || []).forEach(function (t) { if (s.uniteler.indexOf(t.id) >= 0) l = l.concat(t.words); });
    return l;
  }
  // Kart açılır; modül yoksa doğru sayılır (oyun kilitlenmez)
  function kartAc(tur, d, cb) {
    var K = Kart();
    if (!d) { cb(tur === "rehber" ? false : true, d && d.dogru); return; }
    if (tur !== "secim") d.tip = tur; else d.kart = "secim";
    s.kart = { tur: tur, d: d, cb: cb };
    if (!K || !K.ac(d, function (a, b) { if (s && s.kart && s.kart.d === d) s.kart = null; cb(a, b); })) {
      s.kart = null;
      if (tur === "secim") cb(true, d.dogru); else if (tur === "harf") cb(true); else if (tur === "rehber") cb(false); else cb();
    }
  }
  function kartKapat() { var K = Kart(); if (K && K.acik) K.kapat(); s.kart = null; }
  function kartOlaylari() { var K = Kart(); if (K && K.olaylar) K.olaylar().forEach(function (o) { ev(o.type, o.data); }); }

  // ---------- Harita ----------
  function haritaVeri(i) {
    var l = window.KARDES_HARITA;
    if (l && l[i]) return l[i];
    var bos = []; // yedek: düz zemin
    for (var r = 0; r < SATIR; r++) bos.push(r === 9 ? Array(41).join("#") : r === 8 ? ".P" + Array(36).join(".") + "X.." : Array(41).join("."));
    return { no: i + 1, ad: BOLUMLER[i] ? BOLUMLER[i].ad : "", en: BOLUMLER[i] ? BOLUMLER[i].en : "", dunya: Math.floor(i / 2), uniteler: [], patron: null, sandik: [], rehber: [], harita: bos };
  }

  function hucre(c, r) {
    if (c < 0 || c >= s.gen) return "#";
    if (r < 0) return ".";
    if (r >= SATIR) return "#";
    return s.grid[r][c];
  }
  function kati(c, r) { return hucre(c, r) === "#"; }
  function merd(c, r) { return hucre(c, r) === "H"; }
  function tepe(c, r) { return merd(c, r) && !merd(c, r - 1); }
  function durulur(c, r) { return kati(c, r) || tepe(c, r); }
  function sutun(x) { return Math.floor(x / T); }

  function haritaKur(Hd) {
    var rows = Hd.harita || [], gen = 0, c, r;
    rows.forEach(function (x) { gen = Math.max(gen, x.length); });
    s.gen = gen;
    s.grid = [];
    for (r = 0; r < SATIR; r++) { var sat = (rows[r] || ""), a = []; for (c = 0; c < gen; c++) a.push(sat.charAt(c) || "."); s.grid.push(a); }
    s.baslangic = { x: T * 1.5, y: T * 9 };
    // Okuma sırası: sütun sütun soldan sağa, sütunda yukarıdan aşağı (sandık içerikleri bu sırayla)
    for (c = 0; c < gen; c++) {
      for (r = 0; r < SATIR; r++) {
        var ch = s.grid[r][c];
        if (ch === "." || ch === "#" || ch === "H") continue;
        s.grid[r][c] = ".";
        var o = { c: c, r: r, x: (c + 0.5) * T, y: (r + 1) * T };
        if (ch === "P") s.baslangic = { x: o.x, y: o.y };
        else if (ch === "X") { o.acik = false; s.kapi = o; }
        else if (ch === "o") { o.id = s.paralar.length; s.paralar.push(o); }
        else if (ch === "K") { o.id = s.sandiklar.length; o.icerik = (Hd.sandik || [])[o.id] || "altin"; o.acik = false; s.sandiklar.push(o); }
        else if (ch === "S") { o.tip = "S"; s.magaralar.push(o); }
        else if (ch === "M") { o.tip = "M"; s.magaralar.push(o); }
        else if (ch === "E") { o.tip = "E"; o.id = s.gozler.length; o.temiz = false; o.ph = tohum(c) * 4; s.magaralar.push(o); s.gozler.push(o); }
        else if (ch === "f") s.atesler.push(o);
        else if (ch === "c") { o.id = s.fenerler.length; o.yandi = false; s.fenerler.push(o); }
        else if (ch === "B") s.patronYer = o;
        else if (ch === "Q") { o.acik = false; s.kafes = o; }
        else if (ch >= "1" && ch <= "9") { o.n = +ch; s.tetik.push(o); }
        else if (HARF_DUSMAN[ch]) s.dusmanYer.push({ ch: ch, c: c, r: r });
      }
    }
    // Merdivenler: sütundaki ardışık H dizileri { ust, alt }
    s.merdiven = {};
    for (c = 0; c < gen; c++) {
      for (r = 0; r < SATIR; r++) {
        if (s.grid[r][c] !== "H" || (r > 0 && s.grid[r - 1][c] === "H")) continue;
        var alt = r;
        while (alt + 1 < SATIR && s.grid[alt + 1][c] === "H") alt++;
        (s.merdiven[c] = s.merdiven[c] || []).push({ c: c, ust: r, alt: alt });
      }
    }
    // Patron odası: son 20 sütun
    if (Hd.patron) s.oda = { bas: Math.max(0, gen - 20) * T, son: gen * T };
  }

  function merdivenBul(c, y, ustDahil) {
    var l = s.merdiven[c] || [];
    for (var i = 0; i < l.length; i++) {
      var m = l[i];
      if ((ustDahil ? y >= m.ust * T - 2 : y > m.ust * T + 2) && y <= (m.alt + 1) * T + 2) return m;
    }
    return null;
  }

  // Devriye sınırı: aynı katta yürünebilen hücreler (en çok 7 hücre öteye); hayalet deliklerin üstünden süzülür
  function sinir(c, r, hayalet) {
    function yurunur(cc) { return !kati(cc, r) && (hayalet || durulur(cc, r + 1)); }
    var a = c, b = c;
    while (a - 1 >= 0 && c - (a - 1) <= 7 && yurunur(a - 1)) a--;
    while (b + 1 < s.gen && (b + 1) - c <= 7 && yurunur(b + 1)) b++;
    var sol = a * T + 16, sag = (b + 1) * T - 16;
    if (s.kapi && s.kapi.x > (c + 0.5) * T) sag = Math.min(sag, s.kapi.x - 40);
    return [sol, sag];
  }

  function dusmanYap(tip, c, r, durum, id) {
    var D = DUSMAN[tip] || DUSMAN.asker, sn = sinir(c, r, tip === "hayalet");
    return { id: id, tip: tip, x: (c + 0.5) * T, y: (r + 1) * T, vx: 0, face: -1, anim: rand(0, 5), hp: D.hp, maxHp: D.hp,
             durum: durum || "devriye", dT: 0, sol: sn[0], sag: sn[1], uyuklaT: rand(UYUKLA_ARA[0], UYUKLA_ARA[1]),
             balon: "", balonT: 0, hurtT: 0, itme: 0, cd: 0, vurusT: 0, olu: false, ph: rand(0, TAU) };
  }

  // ---------- Başlat ----------
  // opts: { bolum 0-5, lives 100|Infinity, name, kontrol, olum, yanlis }
  function start(opts) {
    opts = opts || {};
    var i = Math.max(0, Math.min(5, opts.bolum || 0)), Hd = haritaVeri(i);
    if (kartAcik()) Kart().kapat();
    s = {
      t: 0, bolum: i, veri: Hd, dunya: Hd.dunya || 0, uniteler: (Hd.uniteler || []).slice(), name: opts.name || "",
      ogretmen: opts.lives === Infinity, over: null, overT: 0, events: [], sonSay: "", sonSayT: -9,
      p: { x: 0, y: 0, vx: 0, vy: 0, onGround: true, face: 1, anim: 0, hp: HP, maxHp: HP, mp: MP, maxMp: MP,
           merdiven: false, merdC: -1, gizli: false, gizliT: 0, invuln: 0, kalkanT: 0, punchT: 0, punchCd: 0, hamle: null, hitDone: true,
           acitT: 0, buyuT: 0, havaT: 0, kiyafet: null, avatar: {} },
      grid: null, gen: 0, paralar: [], sandiklar: [], magaralar: [], gozler: [], atesler: [], fenerler: [], tetik: [], dusmanYer: [],
      kapi: null, kafes: null, patronYer: null, oda: null, odaKilit: false,
      dusman: [], altin: 0, anahtar: 0, iksir: { k: 1, m: 1 }, halka: { kalkan: false, dalga: i > 0, ates: false }, etkin: i > 0 ? "dalga" : null,
      learned: [], yanlis: opts.yanlis || 0, olum: opts.olum || 0, kontrol: null, sonFener: -1,
      alinanPara: {}, olen: {}, rehberGoruldu: {}, patron: null, kart: null, cam: 0, camY: 0,
      mermi: [], sok: [], coins: [], pieces: [], popups: [], fx: [], bant: null, kelimeKart: null, kurtar: null, kurtarildi: false,
      combo: 0, comboT: 0, isil: { x: 0, y: 0 }, calm: false, soruSira: 0, minik: null
    };
    haritaKur(Hd);
    s.dusman = s.dusmanYer.map(function (d, n) {
      var a = HARF_DUSMAN[d.ch], e = dusmanYap(a[0], d.c, d.r, a[1], n);
      if (a[1] === "uyku") e.face = e.x >= s.baslangic.x ? 1 : -1; // uyuyan başlangıçtan uzağa bakar: arkadan yaklaşılır
      return e;
    });
    if (Hd.patron && s.patronYer) patronKur(Hd.patron);
    if (s.kafes) s.minik = { x: s.kafes.x, y: s.kafes.y, face: -1, vx: 0, anim: 0 };
    s.p.x = s.baslangic.x; s.p.y = s.baslangic.y;
    if (opts.kontrol) geriYukle(opts.kontrol);
    s.isil.x = s.p.x - 30; s.isil.y = s.p.y - 70;
    s.cam = kameraHedef(); s.camY = kameraYHedef();
    if (window.Kiyafet && window.Kiyafet.giydir) window.Kiyafet.giydir(s.p, window.Kiyafet.secili());
    return s;
  }

  // ---------- Kontrol noktası ----------
  function anlik(fener) {
    var f = fener >= 0 ? s.fenerler[fener] : null;
    return {
      fener: fener, x: f ? f.x : s.baslangic.x, y: f ? f.y : s.baslangic.y,
      altin: s.altin, anahtar: s.anahtar, iksir: { k: s.iksir.k, m: s.iksir.m }, halka: kopya(s.halka), etkin: s.etkin,
      acilan: s.sandiklar.filter(function (k) { return k.acik; }).map(function (k) { return k.id; }),
      olen: Object.keys(s.olen).map(Number), para: Object.keys(s.alinanPara).map(Number),
      learned: kopya(s.learned), rehber: Object.keys(s.rehberGoruldu).map(Number),
      goz: s.gozler.filter(function (g) { return g.temiz; }).map(function (g) { return g.id; }),
      fenerler: s.fenerler.filter(function (o) { return o.yandi; }).map(function (o) { return o.id; }),
      kapiAcik: !!(s.kapi && s.kapi.acik)
    };
  }
  function geriYukle(k) {
    s.p.x = k.x; s.p.y = k.y;
    s.sonFener = k.fener == null ? -1 : k.fener;
    s.altin = k.altin || 0; s.anahtar = k.anahtar || 0;
    if (k.iksir) s.iksir = { k: k.iksir.k || 0, m: k.iksir.m || 0 };
    if (k.halka) s.halka = kopya(k.halka);
    if (k.etkin !== undefined) s.etkin = k.etkin;
    (k.acilan || []).forEach(function (id) { if (s.sandiklar[id]) s.sandiklar[id].acik = true; });
    (k.olen || []).forEach(function (id) { s.olen[id] = true; s.dusman.forEach(function (e) { if (e.id === id) e.olu = true; }); });
    s.dusman = s.dusman.filter(function (e) { return !e.olu; });
    (k.para || []).forEach(function (id) { s.alinanPara[id] = true; });
    s.learned = kopya(k.learned || []);
    (k.rehber || []).forEach(function (n) { s.rehberGoruldu[n] = true; });
    (k.goz || []).forEach(function (id) { if (s.gozler[id]) s.gozler[id].temiz = true; });
    (k.fenerler || []).forEach(function (id) { if (s.fenerler[id]) s.fenerler[id].yandi = true; });
    if (k.kapiAcik && s.kapi) s.kapi.acik = true;
    s.kontrol = kopya(k);
  }

  // ---------- Hasar ----------
  function kaybet() {
    if (s.over) return;
    kartKapat();
    var k = anlik(s.sonFener); // eşyalar korunur, yer son fener (yoksa başlangıç)
    s.kontrol = k;
    s.over = "lose"; s.overT = 0;
    ev("lose");
  }
  // Düşman, ateş: dokunulmazlık ve kalkan korur
  function vurul(n, yon, neden) {
    var p = s.p;
    if (s.over || p.invuln > 0 || p.gizli) return false;
    if (p.kalkanT > 0) { popup(p.x, p.y - 80, "Shield!", "#8EC5FF"); p.invuln = 0.4; return false; }
    p.invuln = INVULN;
    p.acitT = 0.3;
    p.hamle = null; p.punchT = 0;
    s.itme = (yon || -p.face) * 320;
    if (p.merdiven) { p.merdiven = false; }
    fxYildiz(p.x - (yon || 0) * 6, p.y - 40, 4);
    if (neden === "ates") { popup(p.x, p.y - 80, "Hot! 🔥", "#FF9A3C"); ev("fire"); }
    else ev("hurt");
    if (!s.ogretmen) { p.hp = Math.max(0, p.hp - n); if (p.hp <= 0) kaybet(); }
    return true;
  }
  // Yanlış cevap cezası: kalkan ve dokunulmazlık korumaz. olumsuz: canı 1'in altına indirmez (göz mağarası)
  function ceza(n, olumsuz) {
    var p = s.p;
    if (s.ogretmen || s.over) return;
    p.hp = Math.max(olumsuz ? Math.min(p.hp, 1) : 0, p.hp - n);
    p.acitT = 0.3;
    popup(p.x, p.y - 80, "-" + n, "#FF8A80");
    ev("hurt");
    if (p.hp <= 0) kaybet();
  }

  // ---------- Düşmanlar ----------
  function balon(e, t, sure) { e.balon = t; e.balonT = sure || 1.6; }
  function gorur(e) {
    var p = s.p;
    if (p.gizli || s.over || Math.abs(p.y - e.y) >= AYNI_KAT) return false;
    var d = (p.x - e.x) * e.face;
    return d > -6 && d < GORUS * (DUSMAN[e.tip] || DUSMAN.asker).gorus;
  }
  function farkEt(e) { e.durum = "fark"; e.face = sgn(s.p.x - e.x); e.cd = 0.4; balon(e, "I see you!", 1.4); }

  function dusmanGuncelle(e, dt) {
    var p = s.p, D = DUSMAN[e.tip] || DUSMAN.asker, eski = e.x, dx = p.x - e.x, ayni = Math.abs(p.y - e.y) < AYNI_KAT;
    e.anim += dt;
    if (e.balonT > 0) e.balonT -= dt;
    if (e.hurtT > 0) e.hurtT -= dt;
    if (e.cd > 0) e.cd -= dt;
    if (e.vurusT > 0) e.vurusT -= dt;
    if (Math.abs(e.itme) > 5) { e.x += e.itme * dt; e.itme *= Math.pow(0.003, dt); } else e.itme = 0;
    function yuru(hedef, hiz) { var d = hedef - e.x; e.x += Math.max(-hiz * dt, Math.min(hiz * dt, d)); }
    if (e.durum === "uyku") { /* uyur; yanından geçen uyandırmaz */ }
    else if (e.durum === "devriye") {
      e.x += e.face * D.hiz * dt;
      if (e.x <= e.sol) e.face = 1; else if (e.x >= e.sag) e.face = -1;
      e.uyuklaT -= dt;
      if (e.uyuklaT <= 0) { e.durum = "uyuklama"; e.dT = UYUKLA; balon(e, "zzz", UYUKLA); }
      else if (gorur(e)) { e.durum = "supheli"; e.dT = SUPHE; balon(e, "Who's there?", 1.4); }
    } else if (e.durum === "uyuklama") {
      e.dT -= dt;
      if (e.dT <= 0) { e.durum = "devriye"; e.uyuklaT = rand(UYUKLA_ARA[0], UYUKLA_ARA[1]); }
    } else if (e.durum === "supheli") {
      e.dT -= dt;
      if (e.dT <= 0) { if (gorur(e)) farkEt(e); else e.durum = "devriye"; }
    } else if (e.durum === "fark") {
      e.face = sgn(dx);
      if (p.gizli || !ayni || Math.abs(dx) > GORUS * 1.6) { e.durum = "kayip"; e.dT = KAYIP; e.bakT = 0.8; balon(e, "Where are you?", 1.6); }
      else {
        yuru(Math.max(e.sol, Math.min(e.sag, p.x - sgn(dx) * 34)), D.kos);
        if (!s.calm && Math.abs(dx) < 46 && e.cd <= 0) { e.durum = "saldiri"; e.dT = WINDUP; }
      }
    } else if (e.durum === "saldiri") {
      e.dT -= dt;
      if (e.dT <= 0) {
        e.vurusT = 0.3;
        if (!s.calm && ayni && Math.abs(dx) < DUS_ERIM && (p.x - e.x) * e.face > -10) vurul(DUS_HASAR, e.face);
        e.durum = "fark"; e.cd = DUS_ARA;
      }
    } else if (e.durum === "kayip") {
      e.dT -= dt; e.bakT -= dt;
      if (e.bakT <= 0) { e.face = -e.face; e.bakT = 0.8; }
      if (e.dT < KAYIP - 0.5 && gorur(e)) farkEt(e);
      else if (e.dT <= 0) { e.durum = "devriye"; e.uyuklaT = rand(UYUKLA_ARA[0], UYUKLA_ARA[1]); }
    }
    e.x = Math.max(e.sol, Math.min(e.sag, e.x));
    e.vx = dt ? (e.x - eski) / dt : 0;
  }

  // Düşmana vuruş. kaynak: "yumruk" (V: Hareket.VURUS kaydı) | "dalga" | "ates". Döner: verilen hasar
  function dusmanaVur(e, kaynak, V) {
    var p = s.p, n, arka = false;
    if (e.olu) return 0;
    if (kaynak === "yumruk") {
      if (e.durum === "uyku") {
        n = e.hp;
        popup(e.x, e.y - 90, "BACK HIT! ×" + ARKADAN, "#FFE066", 26);
        ev("backhit");
      } else {
        arka = (p.x - e.x) * e.face < 0 || e.durum === "uyuklama" || e.durum === "supheli";
        n = HASAR * ((V && V.hasar) || 1) * (arka ? ARKADAN : 1);
        if (e.tip === "hayalet") n = Math.round(n / 3);
        if (arka) { popup(e.x, e.y - 90, "BACK HIT! ×" + ARKADAN, "#FFE066", 26); ev("backhit"); } else ev("hit");
      }
    } else { n = kaynak === "dalga" ? DALGA_HASAR : ATES_BUYU; ev("hit"); }
    e.hp = Math.max(0, e.hp - n);
    e.hurtT = 0.25;
    e.itme = sgn(e.x - p.x) * (kaynak === "yumruk" ? 220 : 160);
    e.son = n;
    fxYildiz(e.x, e.y - 38, arka ? 8 : 5);
    if (e.hp <= 0) { yen(e); return n; }
    if (e.durum !== "saldiri" && e.durum !== "fark") farkEt(e);
    return n;
  }

  function kelimeSec() {
    var l = kelimeler(), ogr = {};
    s.learned.forEach(function (w) { ogr[w.en] = true; });
    var taze = l.filter(function (w) { return !ogr[w.en]; });
    return pick(taze.length ? taze : l) || null;
  }
  function ogren(w) {
    if (!w) return;
    for (var i = 0; i < s.learned.length; i++) if (s.learned[i].en === w.en) return;
    var o = { en: w.en, tr: w.tr };
    if (w.emoji) o.emoji = w.emoji;
    s.learned.push(o);
    ev("ogren", o);
  }

  // Yenilen düşman yıldız ve harflere dağılır; altın ve kelime kartı düşürür
  function yen(e) {
    var w = kelimeSec(), harf = (w ? w.en : "ABC").toUpperCase().replace(/[^A-Z]/g, "") || "ABC", i;
    e.olu = true;
    s.olen[e.id] = true;
    for (i = 0; i < 22; i++) {
      s.pieces.push({ ch: i % 3 ? "★" : harf.charAt((i / 3) % harf.length), x: e.x, y: e.y - rand(20, 60), vx: rand(-260, 260), vy: rand(-520, -160), t: 1.3,
                      c: pick(["#B9A8FF", "#FFD54F", "#ffffff"]) });
    }
    var n = 3 + Math.floor(Math.random() * 3);
    for (i = 0; i < n; i++) s.coins.push({ x: e.x + rand(-30, 30), y: e.y - 40, vy: rand(-380, -180), vx: rand(-90, 90), t: 0, zemin: e.y });
    s.p.mp = Math.min(s.p.maxMp, s.p.mp + MP_YEN);
    if (w) {
      s.kelimeKart = { en: w.en, tr: w.tr, emoji: w.emoji || "", t: 2.6 };
      ev("say", w.en);
      ogren(w);
    }
    ev("down");
  }

  // ---------- Patron ----------
  function patronKur(pd) {
    var P = PATRON[pd.tip] || PATRON.nobetci, y = s.patronYer;
    s.patron = { tip: pd.tip, ad: P.ad, x: y.x, y: y.y, zemin: y.y, ev: y.x, hp: pd.can || P.can, maxHp: pd.can || P.can, durum: "bekle", dT: 0,
                 face: -1, vx: 0, vy: 0, havada: false, kalkan: true, anim: 0, hurtT: 0, ziplaT: 1.5, kureler: [], soru: null, soruT: 0,
                 trGoster: false, pay: 0, balon: "", balonT: 0, cd: 0, _poz: null };
  }
  function patronBasla() {
    var b = s.patron;
    b.durum = "giris"; b.dT = 1.6; b.balon = PATRON[b.tip].soz; b.balonT = 2.2;
    ev("say", PATRON[b.tip].soz);
  }
  function saldiriBasla() { var b = s.patron; b.durum = "saldiri"; b.dT = SALDIRI; b.kalkan = true; b.ziplaT = 1.4; b.kureler = []; b.soru = null; }
  function soruBasla() {
    var b = s.patron, k = KS(), q = k && k.cumleSorusu ? k.cumleSorusu(s.uniteler) : null;
    if (!q) q = { tip: "cumle", soru: "I am a ___.", tr: "Ben bir kahramanım.", en: "hero", secenekler: ["hero", "cat", "red"], dogru: 0, ses: "I am a hero." };
    b.durum = "soru"; b.soru = q; b.soruT = KURE_SURE; b.trGoster = false; b.havada = false; b.vy = 0; b.balonT = 0; // söz balonu soru kutusuyla çakışmasın
    var a = s.oda.bas + 3.5 * T, z = s.oda.son - 2.5 * T, adim = (z - a) / 2;
    b.kureler = q.secenekler.map(function (w, i) { return { x: a + i * adim, y: b.zemin, en: w, dogru: i === q.dogru, olu: false, ph: i * 2 }; });
    ev("say", q.soru.replace(/_+/g, "..."));
  }
  function kureVur(k) {
    var b = s.patron;
    if (k.dogru) {
      popup(b.x, b.y - 130, "CRASH!", "#8EE8FF", 34);
      ev("right");
      ev("say", b.soru.ses || b.soru.soru.replace(/_+/g, b.soru.en));
      if (b.soru.ses) ogren({ en: b.soru.ses, tr: b.soru.tr });
      b.kalkan = false; b.durum = "yorgun"; b.dT = YORGUN; b.pay = 0; b.kureler = []; b.vy = 0;
      for (var i = 0; i < 14; i++) s.fx.push({ tip: "cam", x: b.x, y: b.y - 50, vx: rand(-300, 300), vy: rand(-380, 60), t: 0.8, T: 0.8 });
    } else {
      k.olu = true;
      s.fx.push({ tip: "patla", x: k.x, y: k.y - 30, t: 0.45, T: 0.45, r: 50 });
      s.yanlis++;
      ev("wrong");
      ceza(KURE_HASAR);
      b.trGoster = true;
      bant(b.soru.ses || b.soru.soru, b.soru.tr, 3);
    }
  }
  // Döner: true vuruş patrona değdi
  function patronaVur(n) {
    var b = s.patron;
    if (!b || b.durum === "yenik" || b.durum === "bekle") return false;
    if (b.durum !== "yorgun") { popup(b.x, b.y - 120, "Shield!", "#8EC5FF"); ev("hit"); return true; }
    var pay = Math.ceil(b.maxHp / PATRON_PAY);
    n = Math.min(n, Math.max(0, pay - b.pay));
    b.pay += n;
    b.hp = Math.max(0, b.hp - n);
    b.hurtT = 0.25;
    fxYildiz(b.x, b.y - 60, 6);
    popup(b.x, b.y - 120, "-" + n, "#FFE066");
    ev("hit");
    if (b.hp <= 0) patronYenildi();
    else if (b.pay >= pay) { b.dT = Math.min(b.dT, 0.4); } // bu yorgunluğun payı bitti: kalkar
    return true;
  }
  function patronYenildi() {
    var b = s.patron, i;
    b.durum = "yenik"; b.dT = 0; b.kureler = []; s.sok = [];
    for (i = 0; i < 40; i++) s.pieces.push({ ch: i % 4 ? "★" : pick(["S", "H", "!"]), x: b.x, y: b.y - rand(30, 110), vx: rand(-420, 420), vy: rand(-700, -200), t: 2, c: pick(["#FFD54F", "#C9A8FF", "#ffffff"]) });
    ev("say", "Oh no!");
    if (s.kafes) { s.kurtar = { t: 0, faz: "kilit" }; return; }
    s.over = "win"; s.overT = -1; ev("win");
  }

  function patronGuncelle(dt) {
    var b = s.patron, p = s.p;
    if (!b) return;
    b.anim += dt;
    if (b.hurtT > 0) b.hurtT -= dt;
    if (b.balonT > 0) b.balonT -= dt;
    if (b.cd > 0) b.cd -= dt;
    var eski = b.x, ayni = Math.abs(p.y - b.zemin) < AYNI_KAT, sol = s.oda.bas + T, sag = s.oda.son - T;
    if (b.durum === "bekle" || b.durum === "yenik") { b.vx = 0; return; }
    if (b.durum !== "yorgun") b.face = sgn(p.x - b.x);
    if (b.durum === "giris") { b.dT -= dt; if (b.dT <= 0) saldiriBasla(); }
    else if (b.durum === "saldiri") {
      b.dT -= dt;
      // Kovalar; değdikten sonra (cd) geri çekilir: duran çocuk her saniye can kaybetmesin. Hız ve ara patrona göre (PATRON)
      var PP = PATRON[b.tip] || PATRON.nobetci, geri = b.cd > PP.ara - 1.2;
      var hedef = ayni ? (geri ? p.x - sgn(p.x - b.x) * 240 : p.x) : (s.oda.bas + s.oda.son) / 2 + Math.sin(s.t) * 150;
      b.x += Math.max(-PP.hiz * dt, Math.min(PP.hiz * dt, hedef - b.x));
      b.ziplaT -= dt;
      if (b.ziplaT <= 0 && !b.havada) { b.havada = true; b.vy = -520; ev("jump"); }
      if (!s.calm && !b.havada && ayni && Math.abs(p.x - b.x) < 40 && b.cd <= 0) { vurul(DUS_HASAR, sgn(p.x - b.x)); b.cd = PP.ara; }
      if (b.dT <= 0 && !b.havada) soruBasla();
    } else if (b.durum === "soru") {
      b.soruT -= dt;
      b.y += ((b.zemin - 60 + Math.sin(s.t * 2.5) * 6) - b.y) * Math.min(1, dt * 4);
      if (b.soruT <= 0) { b.y = b.zemin; saldiriBasla(); }
    } else if (b.durum === "yorgun") {
      b.y = Math.min(b.zemin, b.y + 400 * dt);
      b.dT -= dt;
      if (b.dT <= 0) { b.y = b.zemin; saldiriBasla(); b.balon = "Grr!"; b.balonT = 1; }
    }
    if (b.havada) {
      b.vy += GRAV * dt; b.y += b.vy * dt;
      if (b.y >= b.zemin) {
        b.y = b.zemin; b.havada = false; b.vy = 0; b.ziplaT = 2; ev("land");
        s.sok.push({ x: b.x - 30, v: -340 }, { x: b.x + 30, v: 340 });
      }
    }
    b.x = Math.max(sol, Math.min(sag, b.x));
    b.vx = dt ? (b.x - eski) / dt : 0;
    // Yer dalgaları: üstünden zıpla
    s.sok.forEach(function (d) {
      d.x += d.v * dt;
      if (!s.calm && Math.abs(d.x - p.x) < 22 && Math.abs(p.y - b.zemin) < 4 && p.onGround) vurul(DUS_HASAR, sgn(d.v));
    });
    s.sok = s.sok.filter(function (d) { return d.x > s.oda.bas + 10 && d.x < s.oda.son - 10; });
  }

  // ---------- Kurtarma (6. bölüm) ----------
  function kurtarGuncelle(dt) {
    var k = s.kurtar, m = s.minik, p = s.p;
    k.t += dt;
    if (k.faz === "kilit" && k.t > 0.9) {
      k.faz = "kos"; s.kafes.acik = true; ev("gate");
      for (var i = 0; i < 10; i++) s.fx.push({ tip: "y", x: s.kafes.x, y: s.kafes.y - 40, vx: rand(-280, 280), vy: rand(-320, 80), t: 0.6, T: 0.6 });
    } else if (k.faz === "kos") {
      var d = p.x - m.x;
      m.face = sgn(d);
      m.x += Math.max(-170 * dt, Math.min(170 * dt, d - sgn(d) * 26));
      m.vx = 170;
      if (Math.abs(d) < 30 || k.t > 6) {
        k.faz = "saril"; k.t = 0; m.vx = 0; s.kurtarildi = true;
        ev("say", "Thank you! You are my hero!");
        bant("Thank you! You are my hero!", "Teşekkürler! Sen benim kahramanımsın!", KURTAR_SURE + 2);
      }
    } else if (k.faz === "saril" && k.t >= KURTAR_SURE) { k.faz = "bitti"; s.over = "win"; s.overT = 0; ev("win"); }
    if (m) m.anim += dt;
  }

  // ---------- Etkileşimler ----------
  function yakin(o, r) { return Math.abs(s.p.x - o.x) < (r || 30) && Math.abs(s.p.y - o.y) < 10; }

  function sandikAc(k) {
    var q = KS() && KS().kelimeSorusu ? KS().kelimeSorusu(s.uniteler) : null;
    kartAc("secim", q, function (dogru) {
      if (!s || s.over) return;
      if (dogru) {
        k.acik = true;
        ev("chest");
        if (q) ogren({ en: q.en, tr: q.tr, emoji: q.emoji });
        sandikIcerik(k);
      } else { s.yanlis++; sandikAc(k); } // yanlış: kapalı kalır, yeni soru
    });
  }
  function sandikIcerik(k) {
    var x = k.x, y = k.y - 60;
    if (k.icerik === "anahtar") { s.anahtar++; ev("key"); popup(x, y, "🔑 +1", "#FFE066"); }
    else if (k.icerik === "kirmizi") { s.iksir.k++; ev("coin"); popup(x, y, "🧪 +1", "#FF8A80"); }
    else if (k.icerik === "mavi") { s.iksir.m++; ev("coin"); popup(x, y, "🧪 +1", "#8EC5FF"); }
    else { var n = SANDIK_ALTIN[0] + Math.floor(Math.random() * (SANDIK_ALTIN[1] - SANDIK_ALTIN[0] + 1)); s.altin += n; ev("coin"); popup(x, y, "+" + n + " 🪙", "#FFE066"); }
  }

  function dukkanAc() {
    if (s.anahtar <= 0) { bant("SHOP: 1 KEY", "Dükkân: 1 anahtar", 2.6); ev("wrong"); return; }
    s.anahtar--;
    ev("key");
    var d = {
      urunler: urunListe(),
      altin: function () { return s.altin; },
      onAl: function (id) {
        var u = null;
        URUNLER.forEach(function (x) { if (x.id === id) u = x; });
        if (!u || s.altin < u.fiyat || ((id === "kalkan" || id === "ates") && s.halka[id])) return false;
        s.altin -= u.fiyat;
        if (id === "kirmizi") s.iksir.k++;
        else if (id === "mavi") s.iksir.m++;
        else { s.halka[id] = true; if (!s.etkin) s.etkin = id; }
        ev("buy");
        d.urunler.forEach(function (x, i) { x.satildi = d.urunler[i].id === "kalkan" || d.urunler[i].id === "ates" ? !!s.halka[x.id] : false; });
        return true;
      },
      onBilgi: function () {}
    };
    kartAc("dukkan", d, function () {});
  }
  function urunListe() {
    return URUNLER.map(function (u) {
      var o = kopya(u);
      o.satildi = (u.id === "kalkan" || u.id === "ates") && !!s.halka[u.id];
      return o;
    });
  }

  function gozAc(g) {
    var q = KS() && KS().cumleSorusu ? KS().cumleSorusu(s.uniteler) : null;
    kartAc("secim", q, function (dogru) {
      if (!s || s.over) return;
      if (dogru) {
        g.temiz = true; s.altin += GOZ_ALTIN;
        ev("coin"); // "Good job!" yalnız yazıyla: kartın okuduğu cümle kesilmesin
        popup(g.x, g.y - 70, "Good job! +" + GOZ_ALTIN + " 🪙", "#FFE066");
        if (q && q.ses) ogren({ en: q.ses, tr: q.tr });
      } else {
        s.yanlis++;
        ceza(GOZ_HASAR, true);
        if (q) bant(q.ses || q.soru, q.tr, 3);
        gozAc(g); // ikinci soru
      }
    });
  }

  function kapiSor() {
    var k = KS(), d = k && k.harfSorusu ? k.harfSorusu(s.uniteler, s.bolum === 5 ? 3 : 2) : null;
    if (d) d.onYanlis = function () { s.yanlis++; };
    kartAc("harf", d, function (ok) {
      if (!s || s.over || !ok) return;
      if (d) ogren({ en: d.en, tr: d.tr, emoji: d.emoji });
      kapiAcildi();
    });
  }
  function kapiAcildi() {
    s.kapi.acik = true;
    ev("gate");
    popup(s.kapi.x, s.kapi.y - 120, "GO! ▶▶", "#FFE066", 30);
    if (!s.patron) { s.over = "win"; s.overT = 0; ev("win"); }
  }

  function rehberAc(t) {
    s.rehberGoruldu[t.n] = true;
    var satir = (s.veri.rehber || [])[t.n - 1];
    if (s.bolum === 0 && t.n === 5 && !s.halka.dalga) { // Işıl dalga halkasını verir
      s.halka.dalga = true; s.etkin = "dalga";
      popup(s.p.x, s.p.y - 90, "💍 Wave ring!", "#7CF29A", 26);
      ev("key");
    }
    if (satir && satir.length) kartAc("rehber", { satirlar: satir }, function () {});
  }

  function saklan(m) {
    var p = s.p;
    p.gizli = true; p.gizliT = 0; p.x = m.x; p.vx = 0; s.itme = 0;
    popup(m.x, m.y - 90, "Shh...", "#C9D2FF");
    ev("hide");
    s.dusman.forEach(function (e) { if (e.durum === "fark" || e.durum === "saldiri") { e.durum = "kayip"; e.dT = KAYIP; e.bakT = 0.8; balon(e, "Where are you?", 1.6); } });
  }
  function cik() { s.p.gizli = false; ev("hide"); }

  // ⬇ ya da 👊 ile açılan şey (yalnız yerdeyken). punch: yalnız sandık ve kapı
  function etkilesim(punch) {
    var p = s.p, i, o;
    if (!p.onGround || p.merdiven) return false;
    for (i = 0; i < s.sandiklar.length; i++) { o = s.sandiklar[i]; if (!o.acik && yakin(o, 34)) { sandikAc(o); return true; } }
    if (s.kapi && !s.kapi.acik && yakin(s.kapi, 60)) { kapiSor(); return true; }
    if (punch) return false;
    for (i = 0; i < s.magaralar.length; i++) {
      o = s.magaralar[i];
      if (!yakin(o, 28)) continue;
      if (o.tip === "M") { saklan(o); return true; }
      if (o.tip === "S") { dukkanAc(); return true; }
      if (o.tip === "E" && !o.temiz) { gozAc(o); return true; }
    }
    return false;
  }

  // ---------- Büyü ve iksir ----------
  function buyu() {
    var p = s.p, h = s.etkin;
    if (p.merdiven || p.gizli) return;
    if (!h || !s.halka[h]) { popup(p.x, p.y - 80, "💍 ?", "#ffffff"); return; }
    if (p.mp < MPB[h]) { ev("wrong"); popup(p.x, p.y - 80, "MP!", "#8EC5FF"); return; }
    p.mp -= MPB[h];
    p.buyuT = 0.35;
    ev("spell");
    ev("say", HALKA_SOZ[h]);
    if (h === "kalkan") p.kalkanT = KALKAN_SURE;
    else s.mermi.push({ tip: h, x: p.x + p.face * 20, y: p.y - 30, zemin: p.y, v: p.face * (h === "dalga" ? DALGA_HIZ : ATES_HIZ), yol: 0, vurulan: [] });
  }
  function patlat(m) {
    m.bitti = true;
    s.fx.push({ tip: "patla", x: m.x, y: m.y, t: 0.5, T: 0.5, r: ATES_ALAN + 10 });
    ev("fire");
    s.dusman.forEach(function (e) { if (!e.olu && Math.abs(e.x - m.x) < ATES_ALAN && Math.abs(e.y - m.zemin) < 60) dusmanaVur(e, "ates"); });
    var b = s.patron;
    if (b && s.odaKilit && Math.abs(b.x - m.x) < ATES_ALAN + 20 && Math.abs(b.y - m.zemin) < 90) patronaVur(ATES_BUYU);
  }
  function mermiGuncelle(dt) {
    s.mermi.forEach(function (m) {
      if (m.bitti) return;
      m.x += m.v * dt; m.yol += Math.abs(m.v) * dt;
      var duvar = kati(sutun(m.x), Math.floor(m.y / T));
      if (m.tip === "dalga") {
        if (m.yol > DALGA_YOL || duvar) { m.bitti = true; return; }
        s.dusman.forEach(function (e) {
          if (e.olu || m.vurulan.indexOf(e) >= 0 || Math.abs(e.x - m.x) > 30 || Math.abs(e.y - m.zemin) > 44) return;
          m.vurulan.push(e); dusmanaVur(e, "dalga");
        });
        var b = s.patron;
        if (b && s.odaKilit && m.vurulan.indexOf(b) < 0 && Math.abs(b.x - m.x) < 44 && Math.abs(b.y - m.zemin) < 90) { m.vurulan.push(b); patronaVur(DALGA_HASAR); }
      } else {
        if (m.yol > ATES_YOL || duvar) { patlat(m); return; }
        var deg = s.dusman.some(function (e) { return !e.olu && Math.abs(e.x - m.x) < 26 && Math.abs(e.y - m.zemin) < 44; });
        var bp = s.patron && s.odaKilit && s.patron.durum !== "yenik" && Math.abs(s.patron.x - m.x) < 40 && Math.abs(s.patron.y - m.zemin) < 90;
        if (deg || bp) patlat(m);
      }
    });
    s.mermi = s.mermi.filter(function (m) { return !m.bitti; });
  }
  function iksirIc(tur) {
    var p = s.p;
    if (tur === "k") {
      if (s.iksir.k <= 0 || p.hp >= p.maxHp) return false;
      s.iksir.k--; p.hp = Math.min(p.maxHp, p.hp + IKSIR_HP);
      popup(p.x, p.y - 80, "+" + IKSIR_HP + " HP", "#FF8A80");
    } else {
      if (s.iksir.m <= 0 || p.mp >= p.maxMp) return false;
      s.iksir.m--; p.mp = Math.min(p.maxMp, p.mp + IKSIR_MP);
      popup(p.x, p.y - 80, "+" + IKSIR_MP + " MP", "#8EC5FF");
    }
    ev("coin");
    return true;
  }
  function halkaDegis(h) {
    if (h) { if (s.halka[h]) { s.etkin = h; ev("click"); } return; }
    var sahip = HALKALAR.filter(function (x) { return s.halka[x]; });
    if (!sahip.length) return;
    s.etkin = sahip[(sahip.indexOf(s.etkin) + 1) % sahip.length];
    ev("click");
  }

  // ---------- Kahraman: hareket ve fizik ----------
  function fizik(dt, input) {
    var p = s.p;
    if (p.gizli) {
      p.gizliT += dt;
      p.vx = 0;
      if (p.gizliT > 0.25 && (input.downPressed || input.left || input.right)) cik();
      return;
    }
    if (p.merdiven) { tirman(dt, input); return; }
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.vx = dir * SPEED;
    if (dir && !(p.punchT > 0)) p.face = dir;
    // Merdivene tutun: ▲ ya da ⬇
    var c = sutun(p.x), yakinMerd = Math.abs(p.x - (c + 0.5) * T) < 18;
    if (yakinMerd && input.jumpPressed) { var m = merdivenBul(c, p.y, false); if (m) { tutun(m); return; } }
    if (yakinMerd && input.down && !(input.downPressed && etkilesimVar())) {
      var m2 = merdivenBul(c, p.y + 4, true);
      if (m2 && (p.y < (m2.alt + 1) * T - 2)) { tutun(m2); p.y += 2; return; }
    }
    if (input.jumpPressed && p.onGround) { p.vy = JUMP; p.onGround = false; ev("jump"); }
    if (!input.jump && p.vy < 0) p.vy *= 0.88;
    tasi(dt);
  }
  function etkilesimVar() {
    return s.magaralar.some(function (o) { return yakin(o, 28); }) || s.sandiklar.some(function (o) { return !o.acik && yakin(o, 34); }) ||
           !!(s.kapi && !s.kapi.acik && yakin(s.kapi, 60));
  }
  function tutun(m) {
    var p = s.p;
    p.merdiven = true; p.merdC = m.c; p.x = (m.c + 0.5) * T; p.vx = 0; p.vy = 0; p.onGround = false; p.hamle = null; p.punchT = 0;
  }
  function tirman(dt, input) {
    var p = s.p, c = p.merdC, yon = (input.jump ? -1 : 0) + (input.down ? 1 : 0);
    var m = merdivenBul(c, p.y, true);
    p.x += ((c + 0.5) * T - p.x) * Math.min(1, dt * 14);
    if (!m) { p.merdiven = false; return; }
    if (!yon && (input.left || input.right)) { p.merdiven = false; p.face = input.right ? 1 : -1; return; } // bırak
    p.vy = yon * CLIMB;
    p.anim += yon ? dt : 0;
    var ny = p.y + p.vy * dt;
    if (yon < 0 && ny <= m.ust * T) { ny = m.ust * T; p.merdiven = false; p.onGround = true; p.vy = 0; }
    else if (yon > 0 && ny >= (m.alt + 1) * T) {
      ny = (m.alt + 1) * T; p.merdiven = false; p.vy = 0;
      p.onGround = durulur(c, m.alt + 1);
    }
    p.y = ny;
  }
  // Karo çarpışmalı hareket: önce yatay, sonra dikey. # katı; tepe H tek yönlü
  function tasi(dt) {
    var p = s.p, c, r, i;
    if (Math.abs(s.itme || 0) > 5) s.itme *= Math.pow(0.003, dt); else s.itme = 0;
    var vx = p.vx + s.itme, nx = p.x + vx * dt, r0 = Math.floor((p.y - PH) / T), r1 = Math.floor((p.y - 1) / T);
    if (vx > 0) { c = sutun(nx + PW); for (r = r0; r <= r1; r++) if (kati(c, r)) { nx = c * T - PW - 0.01; break; } }
    else if (vx < 0) { c = sutun(nx - PW); for (r = r0; r <= r1; r++) if (kati(c, r)) { nx = (c + 1) * T + PW + 0.01; break; } }
    p.x = engel(nx);
    var eskiVy = p.vy;
    p.vy = Math.min(DUSME_HIZ, p.vy + GRAV * dt);
    var ny = p.y + p.vy * dt, c0 = sutun(p.x - PW), c1 = sutun(p.x + PW), indi = false;
    if (p.vy > 0) {
      var rr = Math.floor(ny / T);
      if (rr * T >= p.y - 1) {
        for (c = c0; c <= c1; c++) if (kati(c, rr) || (tepe(c, rr) && p.y <= rr * T + 1)) { indi = true; break; }
        if (indi) { ny = rr * T; p.vy = 0; }
      }
    } else if (p.vy < 0) {
      var hr = Math.floor((ny - PH) / T);
      for (c = c0; c <= c1; c++) if (kati(c, hr)) { ny = (hr + 1) * T + PH; p.vy = 0; break; }
    }
    if (indi && !p.onGround && eskiVy > 280) ev("land");
    p.onGround = indi;
    p.y = Math.min(ny, SATIR * T);
  }
  // Kapı ve patron odası: görünmez duvar
  function engel(x) {
    var k = s.kapi;
    if (!k) return x;
    if (s.odaKilit) return Math.max(k.x + 30, x);
    if (!k.acik) return Math.min(k.x - 14, x);
    return x;
  }

  // ---------- Güncelleme ----------
  // Patron odası kilitliyken (oda 20 karo = ekran eni) kamera odaya sabitlenir: üç küre de görünür
  function kameraHedef() { return s.odaKilit && s.oda ? Math.max(0, s.oda.son - W) : Math.max(0, Math.min(s.gen * T - W, s.p.x - 380)); }
  // Dikey kamera: kahramanın ayağı dokunmatik düğmelerin üstünde kalsın (küçük ekranda düğmeler tuvale göre büyür).
  // Düğme yoksa (bilgisayar) 0: harita yerinde durur.
  function dugmeUst() {
    if (s._duT != null && s._du < H && Math.abs(s.t - s._duT) < 0.5) return s._du; // düğme yokken her seferinde bak (yeni açılmış olabilir)
    s._duT = s.t;
    var E = window.Engine, c = E && E.canvas, el = document.getElementById("btn-left"), v = H;
    try {
      if (c && el && !el.classList.contains("hidden") && E.scale) {
        var r = el.getBoundingClientRect(), X = window.Ekran && window.Ekran.toApp ? window.Ekran.toApp : function (x, y) { return { x: x, y: y }; };
        if (r.width) [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]].forEach(function (k) {
          var a = X(k[0], k[1]);
          v = Math.min(v, (a.y - (parseFloat(c.style.top) || 0)) / E.scale);
        });
      }
    } catch (e) { v = H; }
    s._du = Math.max(300, v);
    return s._du;
  }
  // Üst sınır: en üst katın (3. satır) yüzeyi HUD şeridinin altında kalır (küçük ekranda HUD büyür, hudKutu)
  function kameraYHedef() {
    var tavan = Math.min(110, 3 * T + OY - hudKutu().boy - 6);
    return Math.max(0, Math.min(tavan, s.p.y + OY - (dugmeUst() - 12)));
  }

  function efektler(dt) {
    s.popups.forEach(function (x) { x.t -= dt; x.y -= 30 * dt; });
    s.popups = s.popups.filter(function (x) { return x.t > 0; });
    s.pieces.forEach(function (c) { c.t -= dt; c.vy += GRAV * 0.5 * dt; c.x += c.vx * dt; c.y += c.vy * dt; });
    s.pieces = s.pieces.filter(function (c) { return c.t > 0; });
    s.fx.forEach(function (c) { c.t -= dt; if (c.vx != null) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(0.05, dt); } });
    s.fx = s.fx.filter(function (c) { return c.t > 0; });
    if (s.bant) { s.bant.t -= dt; if (s.bant.t <= 0) s.bant = null; }
    if (s.kelimeKart) { s.kelimeKart.t -= dt; if (s.kelimeKart.t <= 0) s.kelimeKart = null; }
    // Işıl kahramanın omzu yanında süzülür
    var hx = s.p.x - s.p.face * 30, hy = s.p.y - 74 + Math.sin(s.t * 2.2) * 5;
    s.isil.x += (hx - s.isil.x) * Math.min(1, dt * 5);
    s.isil.y += (hy - s.isil.y) * Math.min(1, dt * 5);
  }

  function update(dt, input) {
    if (!s) return null;
    input = input || {};
    dt = Math.min(dt || 0, 1 / 30);
    var p = s.p, i;
    s.t += dt;
    p.anim += dt;
    efektler(dt);
    if (s.over) {
      s.overT += dt;
      if (s.kurtar && s.minik) s.minik.anim += dt;
      return s.overT > 1.8 ? s.over : null;
    }
    // Kart açıkken oyun durur; girdi karta gider
    var K = Kart();
    if (K && K.acik) {
      K.update(dt, input);
      kartOlaylari();
      if (!K.acik) s.kart = null;
      return null;
    }
    kartOlaylari();
    s.kart = null;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.kalkanT > 0) p.kalkanT -= dt;
    if (p.acitT > 0) p.acitT -= dt;
    if (p.buyuT > 0) p.buyuT -= dt;
    if (p.punchCd > 0) p.punchCd -= dt;
    if (p.punchT > 0) p.punchT -= dt;
    if (s.comboT > 0) s.comboT -= dt; else s.combo = 0;

    if (s.kurtar) {
      kurtarGuncelle(dt);
      p.vx = 0; tasi(dt);
      coinGuncelle(dt);
      s.cam += (kameraHedef() - s.cam) * Math.min(1, dt * 6);
      s.camY += (kameraYHedef() - s.camY) * Math.min(1, dt * 6);
      return null;
    }

    // İksir ve halka
    if (input.hpPressed) iksirIc("k");
    if (input.mpPressed) iksirIc("m");
    if (input.ringPressed) halkaDegis();

    // ⬇ ve 👊 ile etkileşim
    var kullan = false;
    if (input.downPressed && !p.gizli && !p.merdiven) kullan = etkilesim(false);
    if (!kullan && input.punchPressed && !p.gizli && !p.merdiven && etkilesim(true)) { kullan = true; input = kopyaGirdi(input, "punchPressed"); }
    if (kartAcik()) return null;
    fizik(dt, kullan ? kopyaGirdi(input, "downPressed") : input);

    // Yumruk serisi (js/hareket.js); merdivende ve saklıyken yok
    var Hr = window.Hareket;
    if (input.punchPressed && !kullan && p.punchCd <= 0 && !p.merdiven && !p.gizli && Hr) {
      s.combo = s.comboT > 0 ? s.combo + 1 : 0;
      s.comboT = 0.8;
      var ad = Hr.sec("yumruk", s.combo, !p.onGround, false), Vs = Hr.VURUS[ad];
      p.hamle = ad; p.punchT = Vs.sure; p.punchCd = Vs.sure * 0.8; p.hitDone = false;
      if (Vs.dal && !p.onGround) p.vy = Math.max(p.vy, Vs.dal);
      ev("punch");
    }
    if (input.kickPressed) buyu();
    var Vn = Hr && p.hamle && p.punchT > 0 ? Hr.VURUS[p.hamle] : null, un = Vn ? 1 - p.punchT / Vn.sure : 0;
    if (!Vn) p.hamle = null;
    if (Vn && !p.hitDone && un >= Vn.vurus) { p.hitDone = true; vurusAni(Vn); if (s.over) return null; }

    // Düşmanlar, patron, mermiler
    s.dusman.forEach(function (e) { if (!e.olu) dusmanGuncelle(e, dt); });
    s.dusman = s.dusman.filter(function (e) { return !e.olu; });
    if (s.patron && s.odaKilit) patronGuncelle(dt);
    if (s.kurtar || s.over) return null;
    mermiGuncelle(dt);
    coinGuncelle(dt);
    dunyaGuncelle(dt);
    s.cam += (kameraHedef() - s.cam) * Math.min(1, dt * 8);
    s.camY += (kameraYHedef() - s.camY) * Math.min(1, dt * 5);
    return null;
  }
  function kopyaGirdi(input, sil) { var o = {}; for (var k in input) o[k] = input[k]; o[sil] = false; return o; }

  // Vuruş anı: önce patron küresi, sonra patron, sonra düşman
  function vurusAni(V) {
    var p = s.p, b = s.patron, i;
    if (b && s.odaKilit && b.durum === "soru") {
      for (i = 0; i < b.kureler.length; i++) {
        var k = b.kureler[i];
        if (!k.olu && Math.abs(k.x - p.x) < 52 && Math.abs(p.y - k.y) < 30) { kureVur(k); return; }
      }
    }
    if (b && s.odaKilit && b.durum !== "yenik") {
      var d = (b.x - p.x) * p.face;
      if (d > -16 && d < REACH + 24 && Math.abs(b.y - p.y) < 90) { patronaVur(HASAR * (V.hasar || 1)); return; }
    }
    var e = hedefDusman();
    if (e) dusmanaVur(e, "yumruk", V);
  }
  function hedefDusman() {
    var p = s.p, best = null, bd = 1e9;
    s.dusman.forEach(function (e) {
      if (e.olu || Math.abs(e.y - p.y) > 44) return;
      var d = (e.x - p.x) * p.face;
      if (d < -12 || d > REACH) return;
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  }

  function coinGuncelle(dt) {
    var p = s.p;
    s.coins.forEach(function (c) {
      c.t += dt;
      if (c.t < 0.6) { c.vy += GRAV * 0.5 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > c.zemin - 10) { c.y = c.zemin - 10; c.vy *= -0.4; } }
      else { c.x += (p.x - c.x) * Math.min(1, dt * 9); c.y += (p.y - 30 - c.y) * Math.min(1, dt * 9); }
      if (c.t > 0.5 && Math.abs(c.x - p.x) < 30 && Math.abs(c.y - (p.y - 30)) < 40) { c.gone = true; s.altin++; ev("coin"); }
    });
    s.coins = s.coins.filter(function (c) { return !c.gone; });
  }

  function dunyaGuncelle(dt) {
    var p = s.p, ustu = p.y - PH;
    // Altın
    s.paralar.forEach(function (o) {
      if (s.alinanPara[o.id] || Math.abs(o.x - p.x) > 24 || o.y - 24 < ustu - 10 || o.y - 24 > p.y + 4) return;
      s.alinanPara[o.id] = true; s.altin += ALTIN; ev("coin");
      popup(o.x, o.y - 40, "+" + ALTIN, "#FFE066", 20);
    });
    // Ateş
    s.atesler.forEach(function (f) {
      if (Math.abs(f.x - p.x) < 16 + PW && p.y > f.y - 34 && ustu < f.y) vurul(ATES_HASAR, sgn(p.x - f.x) || -p.face, "ates");
    });
    // Kontrol noktası
    s.fenerler.forEach(function (f) {
      if (f.yandi || Math.abs(f.x - p.x) > 24 || Math.abs(f.y - p.y) > 30) return;
      f.yandi = true; s.sonFener = f.id; s.kontrol = anlik(f.id);
      ev("checkpoint");
      popup(f.x, f.y - 90, "Checkpoint! 🏮", "#FFE066");
    });
    // Göz mağarası: girince soru
    s.gozler.forEach(function (g) { if (!g.temiz && !kartAcik() && !p.gizli && Math.abs(g.x - p.x) < 14 && Math.abs(g.y - p.y) < 6) gozAc(g); });
    // Rehber tetikleyicisi
    if (!s.calm) s.tetik.forEach(function (t) {
      if (s.rehberGoruldu[t.n] || kartAcik() || sutun(p.x) !== t.c || Math.abs(t.y - p.y) > T) return;
      rehberAc(t);
    });
    // Patron odası: kapıdan geçince arkadan kapanır
    if (s.patron && s.kapi && s.kapi.acik && !s.odaKilit && p.x > s.kapi.x + T) {
      s.odaKilit = true; ev("gate");
      patronBasla();
    }
  }

  // ---------- Dokunma (mantıksal 960x540) ----------
  // HUD'daki şişe ve halka kutuları. Küçük ekranda (tuval 960'tan dar görünürken) büyür: parmakla dokunulabilsin
  function hudOlcek() {
    var c = window.Engine && window.Engine.canvas, cw = c && c.clientWidth;
    return cw ? Math.max(1, Math.min(1.5, 0.9 * W / cw)) : 1;
  }
  function hudKutu() {
    var k = hudOlcek(), w = Math.round(44 * k), g = Math.round(4 * k), x = 236, o = { olcek: k };
    o.k = { x: x, y: 8, w: w, h: w }; x += w + g;
    o.m = { x: x, y: 8, w: w, h: w }; x += w + Math.round(12 * k);
    HALKALAR.forEach(function (h) { o[h] = { x: x, y: 8, w: w, h: w }; x += w + g; });
    o.son = x; o.boy = Math.max(HUD_H, 8 + w + 6);
    return o;
  }
  function icinde(b, x, y) { return x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4; }
  function tap(x, y) {
    if (!s) return false;
    var K = Kart();
    if (K && K.acik) return !!K.tap(x, y);
    if (s.over || s.kurtar) return false;
    var HK = hudKutu();
    if (icinde(HK.k, x, y)) { iksirIc("k"); return true; }
    if (icinde(HK.m, x, y)) { iksirIc("m"); return true; }
    for (var i = 0; i < HALKALAR.length; i++) if (icinde(HK[HALKALAR[i]], x, y)) { halkaDegis(HALKALAR[i]); return true; }
    return false;
  }

  // =====================================================================
  // ---------- Çizim ----------
  // =====================================================================
  function dik(ctx, x, y, w, h, renk) { ctx.fillStyle = renk; ctx.fillRect(x, y, w, h); }
  function daire(ctx, x, y, r, renk, kontur) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = renk; ctx.fill();
    if (kontur) { ctx.strokeStyle = KONTUR; ctx.lineWidth = kontur; ctx.stroke(); }
  }
  function yuvarlak(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function yazi(ctx, t, x, y, px, renk) {
    ctx.font = "bold " + px + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 5; ctx.strokeText(t, x, y);
    ctx.fillStyle = renk; ctx.fillText(t, x, y);
  }
  function balonCiz(ctx, t, x, y) {
    ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var w = ctx.measureText(t).width + 18;
    x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
    ctx.fillStyle = "#fff"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2.5;
    yuvarlak(ctx, x - w / 2, y - 14, w, 28, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y + 13); ctx.lineTo(x, y + 22); ctx.lineTo(x + 6, y + 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    dik(ctx, x - 5, y + 11, 10, 3, "#fff");
    ctx.fillStyle = KONTUR; ctx.fillText(t, x, y + 1);
  }
  function SX(x) { return x - s.cam; }
  function SY(y) { return y + OY - (s.camY || 0); }

  // ---------- Gökyüzü ve uzak manzara (parallax) ----------
  var GOK = [
    { ust: "#79C6F2", alt: "#DDF3FF", uzak: "#9CC8C4", yakin: "#7DBA7A" },
    { ust: "#4A3466", alt: "#F0A66A", uzak: "#6A4A6E", yakin: "#5A3A3A" },
    { ust: "#1E3358", alt: "#7BA7D6", uzak: "#9EC3E6", yakin: "#C9E3F5" }
  ];
  function gokCiz(ctx) {
    var G = GOK[s.dunya] || GOK[0], c = s.cam, i, x, y;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, G.ust); g.addColorStop(1, G.alt);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (s.dunya === 1) { daire(ctx, 760 - c * 0.02, 150, 46, "rgba(255,226,160,0.9)"); }
    if (s.dunya === 2) for (i = 0; i < 40; i++) { daire(ctx, mod(tohum(i) * 1400 - c * 0.05, W), 70 + tohum(i + 7) * 200, 1.4 + tohum(i + 3) * 1.4, "rgba(255,255,255,0.8)"); }
    // bulutlar
    ctx.fillStyle = s.dunya === 2 ? "rgba(230,240,255,0.35)" : s.dunya === 1 ? "rgba(255,210,190,0.45)" : "rgba(255,255,255,0.92)";
    for (i = 0; i < 6; i++) {
      x = mod(i * 240 - c * 0.08 + s.t * 5, 1440) - 160; y = 90 + tohum(i) * 110;
      ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.arc(x + 26, y - 10, 26, 0, TAU); ctx.arc(x + 54, y, 19, 0, TAU); ctx.fill();
      ctx.fillRect(x, y, 54, 19);
    }
    // uzak sıra
    ctx.fillStyle = G.uzak;
    if (s.dunya === 0) { // yuvarlak tepeler
      for (i = -1; i < 8; i++) { x = mod(i * 190 - c * 0.15, 1520) - 200; ctx.beginPath(); ctx.ellipse(x, 470, 150, 170 + tohum(i + 20) * 80, 0, Math.PI, TAU); ctx.fill(); }
    } else if (s.dunya === 1) { // kale kuleleri
      for (i = 0; i < 9; i++) {
        x = mod(i * 170 - c * 0.15, 1530) - 200; var h = 170 + tohum(i + 40) * 120;
        ctx.fillRect(x, H - h, 70, h);
        for (var q = 0; q < 4; q++) ctx.fillRect(x - 6 + q * 22, H - h - 16, 14, 16);
        daire(ctx, x + 35, H - h + 40, 8, "rgba(255,200,90,0.7)"); ctx.fillStyle = G.uzak;
      }
    } else { // buz dağları
      for (i = -1; i < 9; i++) {
        x = mod(i * 170 - c * 0.15, 1530) - 200; var hh = 220 + tohum(i + 60) * 140;
        ctx.beginPath(); ctx.moveTo(x - 110, H); ctx.lineTo(x, H - hh); ctx.lineTo(x + 110, H); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.moveTo(x - 28, H - hh + 60); ctx.lineTo(x, H - hh); ctx.lineTo(x + 28, H - hh + 60); ctx.closePath(); ctx.fill();
        ctx.fillStyle = G.uzak;
      }
    }
    // yakın sıra
    ctx.fillStyle = G.yakin;
    for (i = -1; i < 10; i++) {
      x = mod(i * 140 - c * 0.3, 1540) - 220;
      if (s.dunya === 1) ctx.fillRect(x, H - 120 - tohum(i) * 40, 110, 200);
      else { ctx.beginPath(); ctx.ellipse(x, H, 110, 90 + tohum(i + 5) * 60, 0, Math.PI, TAU); ctx.fill(); }
    }
    if (s.dunya === 1) { ctx.fillStyle = "rgba(40,22,14,0.35)"; ctx.fillRect(0, OY, W, H); } // kale içi: koyu ahşap duvar
    if (s.dunya === 2) { ctx.fillStyle = "rgba(20,40,80,0.28)"; ctx.fillRect(0, OY, W, H); }
  }

  // Arka duvar süsleri: kalede meşale, mağarada sarkıt yok (karoda)
  function arkaSus(ctx, c0, c1) {
    if (s.dunya !== 1) return;
    for (var c = c0; c <= c1; c++) {
      if (mod(c, 6) !== 2) continue;
      [1, 4, 7].forEach(function (r) {
        if (hucre(c, r) !== "." || hucre(c, r + 1) !== "." ) return;
        var x = SX((c + 0.5) * T), y = SY(r * T + 20), f = Math.sin(s.t * 13 + c) * 2;
        var g = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 46);
        g.addColorStop(0, "rgba(255,190,90,0.55)"); g.addColorStop(1, "rgba(255,190,90,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 10, 46, 0, TAU); ctx.fill();
        dik(ctx, x - 3, y - 4, 6, 18, "#5A3A1E");
        dik(ctx, x - 7, y - 8, 14, 6, "#3B2414");
        ctx.fillStyle = "#FF8A2B"; ctx.beginPath(); ctx.moveTo(x - 7, y - 8); ctx.quadraticCurveTo(x + f, y - 32, x + 7, y - 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#FFE066"; ctx.beginPath(); ctx.moveTo(x - 3, y - 8); ctx.quadraticCurveTo(x - f, y - 22, x + 3, y - 8); ctx.closePath(); ctx.fill();
      });
    }
  }

  // ---------- Karolar ----------
  function karoTepe(ctx, x, y, c, r, ust, sol, sag) {
    dik(ctx, x, y, T, T, "#8A9384");
    ctx.fillStyle = "#9DA696";
    for (var i = 0; i < 3; i++) { var a = tohum(c * 13 + r * 7 + i); ctx.beginPath(); ctx.ellipse(x + 8 + a * 32, y + 14 + i * 12, 8 + a * 4, 5, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = "#6E7769"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + T - 1); ctx.lineTo(x + T, y + T - 1); ctx.stroke();
    if (ust) {
      dik(ctx, x, y, T, 11, "#5BBE4B"); dik(ctx, x, y + 11, T, 4, "#3F8E36");
      ctx.fillStyle = "#5BBE4B";
      for (var b = 0; b < 4; b++) { var bx = x + 4 + b * 12; ctx.beginPath(); ctx.moveTo(bx, y + 1); ctx.lineTo(bx + 3, y - 5 - tohum(c + b) * 3); ctx.lineTo(bx + 6, y + 1); ctx.fill(); }
      if (tohum(c * 3.1 + r) > 0.72) egrelti(ctx, x + 10 + tohum(c) * 26, y + 2);
    }
    if (sol) dik(ctx, x, y, 3, T, "#5E6659");
    if (sag) dik(ctx, x + T - 3, y, 3, T, "#5E6659");
  }
  function egrelti(ctx, x, y) {
    ctx.strokeStyle = "#2E8B3A"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    [-0.9, -0.45, 0, 0.45, 0.9].forEach(function (a) {
      var ex = x + Math.sin(a) * 18, ey = y - Math.cos(a) * 16;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(a) * 6, y - 12, ex, ey); ctx.stroke();
      for (var k = 1; k < 4; k++) { var px = x + (ex - x) * k / 4, py = y + (ey - y) * k / 4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py - 3); ctx.moveTo(px, py); ctx.lineTo(px + 4, py - 3); ctx.stroke(); }
    });
  }
  function karoKale(ctx, x, y, c, r, ust, sol, sag) {
    dik(ctx, x, y, T, T, "#6B421E");
    for (var k = 0; k < 2; k++) {
      var ly = y + k * 24;
      dik(ctx, x, ly + 2, T, 20, "#A66A32");
      dik(ctx, x, ly + 5, T, 3, "#C68645");
      dik(ctx, x, ly + 18, T, 3, "#7A4A22");
      if (tohum(c * 5 + r * 3 + k) > 0.7) { ctx.strokeStyle = "#6B421E"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x + 14 + tohum(c + k) * 20, ly + 12, 4, 2.5, 0, 0, TAU); ctx.stroke(); }
      if (sol) { daire(ctx, x + 6, ly + 12, 9, "#C98A4B", 1.5); ctx.strokeStyle = "#8A5A2B"; ctx.beginPath(); ctx.arc(x + 6, ly + 12, 5, 0, TAU); ctx.stroke(); }
      if (sag) { daire(ctx, x + T - 6, ly + 12, 9, "#C98A4B", 1.5); ctx.strokeStyle = "#8A5A2B"; ctx.beginPath(); ctx.arc(x + T - 6, ly + 12, 5, 0, TAU); ctx.stroke(); }
    }
    if (ust) { dik(ctx, x, y, T, 6, "#D9A564"); dik(ctx, x, y + 6, T, 2, "#7A4A22"); }
  }
  function karoBuz(ctx, x, y, c, r, ust, sol, sag, alt) {
    dik(ctx, x, y, T, T, "#A8DDF2");
    ctx.strokeStyle = "#7CBFDD"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 16); ctx.lineTo(x + T, y + 16); ctx.moveTo(x, y + 32); ctx.lineTo(x + T, y + 32);
    var o = mod(c, 2) ? 12 : 30;
    ctx.moveTo(x + o, y); ctx.lineTo(x + o, y + 16); ctx.moveTo(x + (o + 18) % T, y + 16); ctx.lineTo(x + (o + 18) % T, y + 32); ctx.moveTo(x + o, y + 32); ctx.lineTo(x + o, y + T);
    ctx.stroke();
    dik(ctx, x + 4, y + 4, 10, 3, "rgba(255,255,255,0.7)");
    if (ust) {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.moveTo(x, y + 9);
      for (var i = 0; i <= 4; i++) ctx.quadraticCurveTo(x + i * 12 - 6, y - 5 - tohum(c * 4 + i) * 3, x + i * 12, y + 4);
      ctx.lineTo(x + T, y + 10); ctx.lineTo(x, y + 10); ctx.closePath(); ctx.fill();
    }
    if (alt && tohum(c * 7 + r) > 0.55) { // sarkıt
      ctx.fillStyle = "rgba(220,245,255,0.95)"; ctx.beginPath(); ctx.moveTo(x + 14, y + T); ctx.lineTo(x + 20, y + T + 16); ctx.lineTo(x + 26, y + T); ctx.closePath(); ctx.fill();
    }
    if (sol) dik(ctx, x, y, 2, T, "#6FAFCF");
    if (sag) dik(ctx, x + T - 2, y, 2, T, "#6FAFCF");
  }
  function merdivenCiz(ctx, x, y, ust) {
    var ray = s.dunya === 2 ? "#E6F6FF" : s.dunya === 1 ? "#5A3A1E" : "#8A5A3B", bas = s.dunya === 2 ? "#9CCBE6" : s.dunya === 1 ? "#C98A4B" : "#C08A55";
    dik(ctx, x + 8, y - (ust ? 6 : 0), 6, T + (ust ? 6 : 0), ray); dik(ctx, x + T - 14, y - (ust ? 6 : 0), 6, T + (ust ? 6 : 0), ray);
    for (var k = 0; k < 4; k++) { dik(ctx, x + 10, y + 6 + k * 12, T - 20, 5, bas); }
    ctx.strokeStyle = KONTUR; ctx.lineWidth = 1; ctx.strokeRect(x + 8, y - (ust ? 6 : 0), 6, T + (ust ? 6 : 0)); ctx.strokeRect(x + T - 14, y - (ust ? 6 : 0), 6, T + (ust ? 6 : 0));
  }
  function karoCiz(ctx) {
    var c0 = Math.max(0, Math.floor(s.cam / T) - 1), c1 = Math.min(s.gen - 1, Math.ceil((s.cam + W) / T) + 1), c, r;
    arkaSus(ctx, c0, c1);
    var f = [karoTepe, karoKale, karoBuz][s.dunya] || karoTepe;
    for (c = c0; c <= c1; c++) {
      for (r = 0; r < SATIR; r++) {
        var ch = s.grid[r][c], x = Math.round(SX(c * T)), y = SY(r * T);
        if (ch === "#") f(ctx, x, y, c, r, !kati(c, r - 1) && !merd(c, r - 1), !kati(c - 1, r) && c > 0, !kati(c + 1, r) && c < s.gen - 1, !kati(c, r + 1));
        else if (ch === "H") merdivenCiz(ctx, x, y, tepe(c, r));
      }
      // Zeminin altı ekranın sonuna kadar (OY kadar yukarı kaydırıldı)
      for (var yy = SY(SATIR * T); yy < H; yy += T) f(ctx, Math.round(SX(c * T)), yy, c, SATIR, false, !kati(c - 1, SATIR - 1) && c > 0, !kati(c + 1, SATIR - 1) && c < s.gen - 1, false);
    }
  }

  // ---------- Nesneler ----------
  var KAYA = ["#7D8576", "#7A4E28", "#8CC6E3"];
  function magaraCiz(ctx, o) {
    var x = SX(o.x), y = SY(o.y);
    if (x < -80 || x > W + 80) return;
    ctx.lineWidth = 3; ctx.strokeStyle = KONTUR;
    ctx.fillStyle = KAYA[s.dunya] || KAYA[0];
    ctx.beginPath(); ctx.moveTo(x - 42, y); ctx.quadraticCurveTo(x - 44, y - 78, x, y - 80); ctx.quadraticCurveTo(x + 44, y - 78, x + 42, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.ellipse(x - 16, y - 56, 10, 6, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "#0d0b18";
    ctx.beginPath(); ctx.moveTo(x - 21, y); ctx.lineTo(x - 21, y - 34); ctx.arc(x, y - 34, 21, Math.PI, TAU); ctx.lineTo(x + 21, y); ctx.closePath(); ctx.fill();
    if (o.tip === "S") {
      if (KS() && KS().cizNane) { ctx.save(); ctx.beginPath(); ctx.rect(x - 21, y - 56, 42, 56); ctx.clip(); KS().cizNane(ctx, x + 4, y + 10, 0.3, s.t); ctx.restore(); }
      dik(ctx, x - 42, y - 106, 84, 26, "#B5733F"); ctx.strokeStyle = KONTUR; ctx.lineWidth = 2.5; ctx.strokeRect(x - 42, y - 106, 84, 26);
      dik(ctx, x - 30, y - 80, 4, 8, "#5A3A1E"); dik(ctx, x + 26, y - 80, 4, 8, "#5A3A1E");
      ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#FFF3C4"; ctx.fillText("SHOP 🔑", x, y - 92);
    } else if (o.tip === "E" && !o.temiz) {
      var acik = mod(s.t + o.ph, 3) < 2.4 && mod(s.t * 1.7 + o.ph, 2.9) > 0.15;
      if (acik) {
        [-8, 8].forEach(function (d) { ctx.fillStyle = "#FFE14D"; ctx.beginPath(); ctx.ellipse(x + d, y - 28, 5.5, 4, 0, 0, TAU); ctx.fill(); daire(ctx, x + d + 1, y - 28, 2, "#1d1020"); });
        var g = ctx.createRadialGradient(x, y - 28, 2, x, y - 28, 26); g.addColorStop(0, "rgba(255,225,77,0.35)"); g.addColorStop(1, "rgba(255,225,77,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 28, 26, 0, TAU); ctx.fill();
      }
    }
    if (yakin(o, 28) && !s.p.gizli && !(o.tip === "E" && o.temiz)) yazi(ctx, "⬇", x, y - (o.tip === "S" ? 122 : 96) + Math.sin(s.t * 6) * 4, 24, "#FFE066");
  }
  function sandikCiz(ctx, k) {
    var x = SX(k.x), y = SY(k.y);
    if (x < -40 || x > W + 40) return;
    ctx.lineWidth = 2.5; ctx.strokeStyle = KONTUR;
    if (k.acik) {
      dik(ctx, x - 19, y - 44, 38, 10, "#7A4520"); ctx.strokeRect(x - 19, y - 44, 38, 10);
      dik(ctx, x - 18, y - 26, 36, 26, "#9A5B2A"); ctx.strokeRect(x - 18, y - 26, 36, 26);
      dik(ctx, x - 15, y - 26, 30, 6, "#3a2010");
    } else {
      yuvarlak(ctx, x - 19, y - 38, 38, 14, 6); ctx.fillStyle = "#B06A30"; ctx.fill(); ctx.stroke();
      dik(ctx, x - 18, y - 26, 36, 26, "#9A5B2A"); ctx.strokeRect(x - 18, y - 26, 36, 26);
      dik(ctx, x - 18, y - 28, 36, 4, "#FFC92B");
      dik(ctx, x - 4, y - 30, 8, 10, "#FFC92B"); ctx.strokeRect(x - 4, y - 30, 8, 10);
      if (yakin(k, 34)) yazi(ctx, "⬇ 👊", x, y - 62 + Math.sin(s.t * 6) * 4, 20, "#FFE066");
    }
  }
  function paraCiz(ctx, o) {
    if (s.alinanPara[o.id]) return;
    var x = SX(o.x), y = SY(o.y - 24 + Math.sin(s.t * 3 + o.c) * 3), w = Math.abs(Math.cos(s.t * 2.5 + o.c)) * 9 + 2;
    if (x < -20 || x > W + 20) return;
    ctx.fillStyle = "#FFC92B"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, w, 10, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFE89A"; ctx.beginPath(); ctx.ellipse(x, y, w * 0.45, 5, 0, 0, TAU); ctx.fill();
  }
  function atesCiz(ctx, f) {
    var x = SX(f.x), y = SY(f.y);
    if (x < -40 || x > W + 40) return;
    dik(ctx, x - 16, y - 6, 32, 6, "#4a3a3a");
    [[-9, 0], [9, 0.7], [0, 1.4]].forEach(function (a, i) {
      var h = 26 + Math.sin(s.t * 14 + a[1] * 3) * 6 + (i === 2 ? 8 : 0), b = a[0];
      ctx.fillStyle = i === 2 ? "#FF6A1A" : "#FF9A2B";
      ctx.beginPath(); ctx.moveTo(x + b - 10, y - 4); ctx.quadraticCurveTo(x + b - 8, y - h * 0.6, x + b + Math.sin(s.t * 9 + i) * 3, y - h); ctx.quadraticCurveTo(x + b + 8, y - h * 0.6, x + b + 10, y - 4); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = "#FFE066"; ctx.beginPath(); ctx.moveTo(x - 5, y - 4); ctx.quadraticCurveTo(x, y - 22 - Math.sin(s.t * 17) * 3, x + 5, y - 4); ctx.closePath(); ctx.fill();
  }
  function fenerCiz(ctx, f) {
    var x = SX(f.x), y = SY(f.y);
    if (x < -40 || x > W + 40) return;
    if (f.yandi) {
      var g = ctx.createRadialGradient(x, y - 48, 2, x, y - 48, 48); g.addColorStop(0, "rgba(255,220,110,0.7)"); g.addColorStop(1, "rgba(255,220,110,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 48, 48, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = KONTUR; ctx.lineWidth = 2;
    dik(ctx, x - 12, y - 10, 24, 10, "#8E8E9A"); ctx.strokeRect(x - 12, y - 10, 24, 10);
    dik(ctx, x - 5, y - 36, 10, 26, "#A3A3AE"); ctx.strokeRect(x - 5, y - 36, 10, 26);
    dik(ctx, x - 12, y - 58, 24, 22, f.yandi ? "#FFE066" : "#3b3b48"); ctx.strokeRect(x - 12, y - 58, 24, 22);
    dik(ctx, x - 2, y - 58, 4, 22, "#8E8E9A");
    ctx.fillStyle = "#8E8E9A"; ctx.beginPath(); ctx.moveTo(x - 17, y - 58); ctx.lineTo(x, y - 72); ctx.lineTo(x + 17, y - 58); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function kapiCiz(ctx) {
    var k = s.kapi;
    if (!k) return;
    var x = SX(k.x), y = SY(k.y), kapali = !k.acik || (s.odaKilit && !(s.patron && s.patron.durum === "yenik"));
    if (x < -120 || x > W + 120) return;
    ctx.lineWidth = 3; ctx.strokeStyle = KONTUR;
    ctx.fillStyle = s.dunya === 2 ? "#BFE6F7" : "#8C8C99";
    ctx.beginPath(); ctx.moveTo(x - 46, y); ctx.lineTo(x - 46, y - 82); ctx.arc(x, y - 82, 46, Math.PI, TAU); ctx.lineTo(x + 46, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 34, y); ctx.lineTo(x - 34, y - 82); ctx.arc(x, y - 82, 34, Math.PI, TAU); ctx.lineTo(x + 34, y); ctx.closePath();
    if (kapali) {
      ctx.fillStyle = "#8A5A2B"; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#5A3A1E"; ctx.lineWidth = 2; ctx.beginPath();
      for (var i = -2; i <= 2; i++) { ctx.moveTo(x + i * 13, y); ctx.lineTo(x + i * 13, y - 82 - Math.sqrt(Math.max(0, 34 * 34 - i * 13 * i * 13))); }
      ctx.stroke();
      dik(ctx, x - 34, y - 70, 68, 6, "#3b3b48"); dik(ctx, x - 34, y - 30, 68, 6, "#3b3b48");
      daire(ctx, x + 10, y - 50, 4, "#FFC92B", 1.5); daire(ctx, x - 10, y - 50, 4, "#FFC92B", 1.5);
    } else { ctx.fillStyle = "#120d1c"; ctx.fill(); ctx.stroke(); }
    if (!k.acik && Math.abs(s.p.x - k.x) < 360 && mod(s.t, 0.8) < 0.55) yazi(ctx, "GO! ▶▶", x - 10, y - 150, 30, "#FFE066");
    if (!k.acik && yakin(k, 60)) yazi(ctx, "⬇ 👊", x, y - 186 + Math.sin(s.t * 6) * 4, 22, "#FFE066");
  }
  function kafesCiz(ctx) {
    var k = s.kafes;
    if (!k) return;
    var x = SX(k.x), y = SY(k.y);
    if (x < -100 || x > W + 100) return;
    if (!k.acik && s.minik) minikCiz(ctx);
    ctx.strokeStyle = "#5b5b6e"; ctx.lineWidth = 4;
    dik(ctx, x - 32, y - 84, 64, 8, "#5b5b6e"); dik(ctx, x - 34, y - 6, 68, 6, "#5b5b6e");
    ctx.beginPath();
    for (var i = 0; i < 7; i++) { var bx = x - 28 + i * 9.3; if (k.acik && i > 0 && i < 6) continue; ctx.moveTo(bx, y - 78); ctx.lineTo(bx, y - 6); }
    ctx.stroke();
    if (!k.acik) { dik(ctx, x - 7, y - 46, 14, 12, "#FFC92B"); ctx.strokeStyle = KONTUR; ctx.lineWidth = 2; ctx.strokeRect(x - 7, y - 46, 14, 12); ctx.beginPath(); ctx.arc(x, y - 46, 5, Math.PI, TAU); ctx.stroke(); }
  }

  // ---------- Çöp adam iskeleti (js/sokak.js çizim kalıbı) ----------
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
  function poz(o, vurus, u, durum) {
    var Hr = window.Hareket, hava = vurus ? !!Hr.VURUS[vurus].hava : durum === "ucus";
    return Hr.cizim(Hr.yumusat(o, vurus ? Hr.vurusPozu(vurus, Math.min(1, u)) : Hr.durusPozu(durum, o.anim), s.t), hava);
  }
  function iskelet(ctx, P, renk, ek) {
    var Hr = window.Hareket;
    ek = ek || {};
    ctx.save();
    if (P.sx !== 1) ctx.scale(Math.abs(P.sx) < 0.2 ? (P.sx < 0 ? -0.2 : 0.2) : P.sx, 1);
    ctx.translate(P.kay[0], P.kay[1]);
    if (P.hava) { ctx.translate(0, -25); ctx.rotate(P.don); ctx.translate(0, 25); }
    function bacak(i) { var a = P.ayak[i]; cizgi(ctx, [Hr.KALCA, Hr.diz(a), a], renk, 4.4); }
    function kol(i) { var el = P.el[i]; cizgi(ctx, [Hr.OMUZ, Hr.dirsek(el), el], renk, 4); }
    bacak(1); bacak(0);
    if (ek.bacak) ek.bacak();
    if (!P.hava) { ctx.translate(Hr.KALCA[0], Hr.KALCA[1]); ctx.rotate(P.don); ctx.translate(-Hr.KALCA[0], -Hr.KALCA[1]); }
    if (ek.arka) ek.arka();
    kol(1);
    cizgi(ctx, [[0, -26], [0, -14]], renk, 5);
    if (!ek.basYok) daire(ctx, 0, -37, 11, renk, 1.6);
    if (ek.bas) ek.bas();
    kol(0);
    if (ek.on) ek.on();
    ctx.restore();
  }
  function yuz(ctx, kotu) {
    daire(ctx, 1.5, -38, 2.6, "#fff"); daire(ctx, 7.5, -38, 2.6, "#fff");
    daire(ctx, 2.4, -38, 1.3, KONTUR); daire(ctx, 8.3, -38, 1.3, KONTUR);
    ctx.strokeStyle = kotu ? "#fff" : KONTUR; ctx.lineWidth = 1.5; ctx.beginPath();
    if (kotu) { ctx.moveTo(-1.5, -42.5); ctx.lineTo(3.5, -40.8); ctx.moveTo(10.2, -42.5); ctx.lineTo(6, -40.8); ctx.moveTo(1.5, -31.5); ctx.lineTo(7.5, -32.4); }
    else ctx.arc(4.5, -34, 3.2, 0.2, Math.PI - 0.3);
    ctx.stroke();
  }
  function adam(ctx, o, k, ic) {
    ctx.save();
    ctx.translate(SX(o.x), SY(o.y));
    ctx.scale(k * (o.face < 0 ? -1 : 1), k);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ic();
    ctx.restore();
  }
  function yuruyus(o) { return Math.abs(o.vx) > 25 ? "kos" : "bekle"; }

  // ---------- Kahraman ----------
  function atkiCiz(ctx, arka) {
    var dal = Math.sin(s.t * 9) * 2.5, hiz = Math.min(1, Math.abs(s.p.vx) / SPEED);
    if (arka) kapali(ctx, [[-3, -27], [-14 - hiz * 6, -27 + dal], [-18 - hiz * 8, -21 + dal], [-4, -23]], ATKI);
    else { kapali(ctx, [[-7, -28.5], [7, -28.5], [7, -24], [-7, -24]], ATKI); kapali(ctx, [[2, -25], [6, -25], [7, -15], [3, -16]], ATKI); }
  }
  function kahramanCiz(ctx) {
    var p = s.p, K = window.Kiyafet, Hr = window.Hareket, P;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0 && !s.over && p.invuln < INVULN - 0.05) return;
    function giy(parca, x, y, arka) { if (K && K.ciz) K.ciz(ctx, p, parca, "insan", x || 0, y || 0, arka); }
    ctx.save();
    if (p.gizli) ctx.globalAlpha = 0.35;
    if (p.merdiven) { // tırmanma: arkadan görünüş
      var k = Math.sin(p.y * 0.12);
      P = { ayak: [[5, -3 + k * 4], [-5, -3 - k * 4]], el: [[8, -44 + k * 4], [-8, -44 - k * 4]], don: 0, kay: [0, 0], sx: 1, hava: false };
      adam(ctx, { x: p.x, y: p.y, face: 1 }, BOY, function () {
        iskelet(ctx, P, "#ffffff", {
          bacak: function () { P.ayak.forEach(function (a) { giy("ayak", a[0], a[1], true); }); },
          bas: function () { giy("sirtOn", 0, 0, true); kapali(ctx, [[-7, -28.5], [7, -28.5], [7, -24], [-7, -24]], ATKI); giy("boyun", 0, 0, true); },
          on: function () { giy("sirtArka", 0, 0, true); giy("bas", 0, 0, true); }
        });
      });
    } else {
      var Vn = p.hamle && p.punchT > 0 && Hr.VURUS[p.hamle];
      P = Vn ? poz(p, p.hamle, 1 - p.punchT / Vn.sure)
             : poz(p, null, 0, s.over === "lose" ? "yerde" : p.acitT > 0 ? "acit" : p.buyuT > 0 ? "geril" : !p.onGround ? "zipla" : yuruyus(p));
      if (p.buyuT > 0) P.el = [[24, -30], [-8, -20]];
      adam(ctx, p, BOY, function () {
        iskelet(ctx, P, "#ffffff", {
          bacak: function () { P.ayak.forEach(function (a) { giy("ayak", a[0], a[1]); }); },
          arka: function () { giy("sirtArka"); atkiCiz(ctx, true); },
          bas: function () { giy("sirtOn"); atkiCiz(ctx, false); giy("boyun"); },
          on: function () {
            if (s.etkin && s.halka[s.etkin]) { ctx.strokeStyle = HALKA_RENK[s.etkin]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.el[0][0], P.el[0][1], 3.2, 0, TAU); ctx.stroke(); }
            yuz(ctx, false); giy("yuz"); giy("bas");
          }
        });
      });
    }
    ctx.restore();
    var x = SX(p.x), y = SY(p.y);
    if (p.kalkanT > 0) {
      ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(s.t * 10);
      daire(ctx, x, y - 30, 42, "#7FB8FF"); ctx.globalAlpha = 0.9; ctx.strokeStyle = "#CFE6FF"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 30, 42, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (p.gizli) yazi(ctx, "Shh...", x, y - 96, 20, "#C9D2FF");
  }

  function isilCiz(ctx) {
    var x = SX(s.isil.x), y = SY(s.isil.y), k = KS();
    if (k && k.cizIsil) { k.cizIsil(ctx, x, y, 0.42, s.t); return; }
    var g = ctx.createRadialGradient(x, y, 2, x, y, 22); g.addColorStop(0, "rgba(255,240,140,0.9)"); g.addColorStop(1, "rgba(255,220,80,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill();
    yuvarlak(ctx, x - 6, y - 8, 12, 16, 4); ctx.fillStyle = "#FFD54F"; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.stroke();
    daire(ctx, x - 2.5, y - 1, 1.3, KONTUR); daire(ctx, x + 2.5, y - 1, 1.3, KONTUR);
  }

  // ---------- Düşmanlar ----------
  function dusmanCiz(ctx, e) {
    var x = SX(e.x), y = SY(e.y);
    if (x < -80 || x > W + 80) return;
    var uyur = e.durum === "uyku" || e.durum === "uyuklama";
    if (e.tip === "hayalet") hayaletCiz(ctx, e);
    else {
      var P, renk = e.hurtT > 0 ? "#FFC4CC" : e.tip === "asker" ? "#6E6385" : "#3A3550";
      if (e.vurusT > 0) P = poz(e, "yumruk1", 1 - e.vurusT / 0.3);
      else P = poz(e, null, 0, uyur ? "yorgun" : e.durum === "saldiri" ? "geril" : e.hurtT > 0 ? "acit" : e.durum === "fark" ? (Math.abs(e.vx) > 25 ? "kos" : "gard") : yuruyus(e));
      adam(ctx, e, e.tip === "kukuleta" ? 1.1 : 1.15, function () {
        iskelet(ctx, P, renk, {
          arka: function () { if (e.tip === "kukuleta") kapali(ctx, [[-4, -28], [4, -28], [6, -4], [-14, -2 + Math.sin(s.t * 5 + e.ph) * 1.5]], "#2B2740"); },
          on: function () {
            if (e.tip === "asker") { // miğfer
              ctx.beginPath(); ctx.arc(0, -39, 12.5, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = "#8E90A8"; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.stroke();
              kapali(ctx, [[-14, -40], [14, -40], [14, -37], [-14, -37]], "#6F7290");
              kapali(ctx, [[-2, -51], [2, -51], [1, -58], [-6, -56]], "#9A6BD1");
              if (uyur) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1, -34); ctx.lineTo(5, -34); ctx.moveTo(7, -34); ctx.lineTo(10, -34); ctx.stroke(); }
              else { daire(ctx, 3, -34, 1.8, "#FFE14D"); daire(ctx, 8.5, -34, 1.8, "#FFE14D"); }
            } else { // kukuleta: başı örten başlık, yalnız gözler
              ctx.beginPath(); ctx.moveTo(-13, -30); ctx.quadraticCurveTo(-14, -52, 2, -54); ctx.quadraticCurveTo(14, -50, 13, -30); ctx.closePath();
              ctx.fillStyle = "#2B2740"; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.beginPath(); ctx.ellipse(4, -38, 8, 7, 0, 0, TAU); ctx.fillStyle = "#120f1c"; ctx.fill();
              if (!uyur) { daire(ctx, 2, -38, 1.7, "#E8F0FF"); daire(ctx, 7, -38, 1.7, "#E8F0FF"); }
            }
          }
        });
      });
    }
    var ust = y - (e.tip === "hayalet" ? 86 : 74);
    if (e.hp < e.maxHp || e.durum === "fark" || e.durum === "saldiri") {
      dik(ctx, x - 22, ust - 2, 44, 7, "#3b1f1f"); dik(ctx, x - 22, ust - 2, 44 * e.hp / e.maxHp, 7, "#ef5350");
      ctx.strokeStyle = KONTUR; ctx.lineWidth = 1.5; ctx.strokeRect(x - 22, ust - 2, 44, 7);
    }
    if (e.durum === "uyku" || e.durum === "uyuklama") {
      for (var i = 0; i < 3; i++) { var u = mod(s.t * 0.7 + i / 3, 1); ctx.globalAlpha = 1 - u; yazi(ctx, "z", x + 10 + u * 18, ust - 10 - u * 26, 14 + i * 3, "#ffffff"); }
      ctx.globalAlpha = 1;
    } else if (e.durum === "supheli") yazi(ctx, "?", x, ust - 16, 30, "#FFE066");
    else if (e.durum === "saldiri" || (e.durum === "fark" && e.balonT > 0.9)) yazi(ctx, "!", x, ust - 16, 34, "#FF4D4D");
  }
  function dusmanBalon(ctx, e) {
    if (!(e.balonT > 0) || !e.balon || e.balon === "zzz" && e.durum !== "uyuklama") return;
    var x = SX(e.x);
    if (x < -80 || x > W + 80) return;
    balonCiz(ctx, e.balon, x, SY(e.y) - (e.tip === "hayalet" ? 128 : 116));
  }
  function hayaletCiz(ctx, e) {
    var x = SX(e.x), y = SY(e.y) - 12 + Math.sin(s.t * 2.5 + e.ph) * 6, f = e.face;
    ctx.save();
    ctx.globalAlpha = e.hurtT > 0 ? 0.9 : 0.62;
    ctx.translate(x, y); ctx.scale(f, 1);
    ctx.fillStyle = e.hurtT > 0 ? "#FFE0E8" : "#D9D2FF"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.quadraticCurveTo(-22, -64, 2, -64); ctx.quadraticCurveTo(24, -62, 18, -8);
    for (var i = 0; i < 4; i++) ctx.quadraticCurveTo(18 - i * 9 - 4.5, -8 + (i % 2 ? -8 : 8) + Math.sin(s.t * 6 + i) * 2, 18 - (i + 1) * 9, -8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1;
    var uyur = e.durum === "uyku" || e.durum === "uyuklama";
    if (uyur) { ctx.strokeStyle = KONTUR; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -42); ctx.lineTo(5, -42); ctx.moveTo(9, -42); ctx.lineTo(15, -42); ctx.stroke(); }
    else { daire(ctx, 2, -42, 3.4, "#2a2050"); daire(ctx, 12, -42, 3.4, "#2a2050"); }
    ctx.beginPath(); ctx.ellipse(7, -30, 3, 4, 0, 0, TAU); ctx.fillStyle = "#2a2050"; ctx.fill();
    ctx.restore();
  }

  // ---------- Patron ----------
  function patronCiz(ctx) {
    var b = s.patron;
    if (!b || b.durum === "yenik") return;
    var x = SX(b.x), y = SY(b.y);
    if (x < -140 || x > W + 140) return;
    var P = poz(b, null, 0, b.hurtT > 0 ? "acit" : b.durum === "yorgun" ? "yorgun" : b.havada ? "zipla" : b.durum === "soru" ? "ucus" : b.durum === "giris" ? "geril" : Math.abs(b.vx) > 25 ? "kos" : "gard");
    var PD = PATRON[b.tip] || PATRON.nobetci;
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(x, SY(b.zemin) + 2, 42, 9, 0, 0, TAU); ctx.fill();
    adam(ctx, b, 1.75, function () {
      var renk = b.hurtT > 0 ? "#ffffff" : PD.ten, dal = Math.sin(s.t * 4) * 1.5;
      iskelet(ctx, P, renk, {
        arka: function () {
          if (b.tip === "buz") { // kristal pelerin
            kapali(ctx, [[-5, -27], [4, -27], [2, -2], [-6, -8], [-10, 0 + dal], [-14, -10], [-18, -2 + dal]], PD.pelerin);
            kapali(ctx, [[-8, -20], [-11, -10], [-6, -12]], "#E6FAFF");
          } else kapali(ctx, [[-5, -27], [4, -27], [3, b.tip === "kral" ? 2 : -4], [-20, b.tip === "kral" ? 4 : -1 + dal]], PD.pelerin);
        },
        on: function () {
          if (b.tip === "nobetci") { // maske
            kapali(ctx, [[-4, -45], [11, -45], [12, -34], [3, -30], [-4, -34]], "#F2F2F7");
            dik(ctx, 1, -40, 4, 2, KONTUR); dik(ctx, 7, -40, 4, 2, KONTUR);
          } else if (b.tip === "buz") {
            yuz(ctx, b.durum !== "yorgun");
            kapali(ctx, [[-10, -46], [-7, -56], [-3, -47], [1, -60], [5, -47], [9, -56], [11, -46]], "#BFF0FF");
          } else { // Sus Kralı: tacı üstü çizili harflerden, ağzında 🤫
            ctx.font = "13px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🤫", 4, -36);
            ctx.font = "bold 9px sans-serif"; ctx.fillStyle = "#FFD54F"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2;
            ["A", "B", "C"].forEach(function (h, i) { ctx.strokeText(h, -7 + i * 7, -53 + (i === 1 ? -3 : 0)); ctx.fillText(h, -7 + i * 7, -53 + (i === 1 ? -3 : 0)); });
            ctx.strokeStyle = "#E53935"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-12, -53); ctx.lineTo(12, -54); ctx.stroke();
          }
        }
      });
    });
    if (b.kalkan && b.durum !== "bekle") {
      ctx.save(); ctx.globalAlpha = 0.28 + 0.1 * Math.sin(s.t * 6);
      daire(ctx, x, y - 46, 64, b.tip === "buz" ? "#BFF0FF" : "#B9A8FF"); ctx.globalAlpha = 0.85;
      ctx.strokeStyle = "#E8E0FF"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 46, 64, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (b.durum === "yorgun") for (var i = 0; i < 4; i++) { var a = s.t * 5 + i * Math.PI / 2; yazi(ctx, "★", x + Math.cos(a) * 30, y - 104 + Math.sin(a) * 7, 18, "#FFE066"); }
    if (b.balonT > 0 && b.balon) balonCiz(ctx, b.balon, x, y - 130);
  }
  function kureCiz(ctx) {
    var b = s.patron;
    if (!b || b.durum !== "soru") return;
    b.kureler.forEach(function (k, i) {
      if (k.olu) return;
      var x = SX(k.x), y = SY(k.y) - 72 + Math.sin(s.t * 3 + k.ph) * 4; // baş hizasında: dokunmatik düğmelerin üstünde
      ctx.font = "bold 17px sans-serif";
      var r = Math.max(30, ctx.measureText(k.en).width / 2 + 10);
      var g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 3, x, y, r);
      g.addColorStop(0, "#ffffff"); g.addColorStop(1, ["#8FD3FF", "#C9A8FF", "#9CF07A"][i % 3]);
      ctx.save(); ctx.globalAlpha = 0.35; daire(ctx, x, y, r + 8 + Math.sin(s.t * 5) * 3, "#FFF6B0"); ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = KONTUR; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(k.en, x, y + 1);
      if (Math.abs(s.p.x - k.x) < 52 && Math.abs(s.p.y - k.y) < 30) yazi(ctx, "👊", x, y - r - 18, 22, "#FFE066");
    });
  }
  function minikCiz(ctx) {
    var m = s.minik;
    if (!m) return;
    var P = poz(m, null, 0, s.kurtar && s.kurtar.faz === "saril" ? "geril" : Math.abs(m.vx) > 25 && s.kurtar && s.kurtar.faz === "kos" ? "kos" : "bekle");
    if (s.kurtar && s.kurtar.faz === "saril") P.el = [[14, -26], [12, -22]];
    adam(ctx, m, 0.75, function () {
      iskelet(ctx, P, "#FFF4E0", {
        bas: function () { daire(ctx, -9, -46, 5, "#FFD23F", 1.4); daire(ctx, 9, -46, 5, "#FFD23F", 1.4); },
        on: function () { yuz(ctx, false); kapali(ctx, [[-6, -27], [6, -27], [5, -24], [-5, -24]], "#FF7CA8"); }
      });
    });
  }

  // ---------- Mermiler ve efektler ----------
  function fxYildiz(x, y, n) {
    s.fx.push({ tip: "p", x: x, y: y, t: 0.18, T: 0.18 });
    for (var i = 0; i < n; i++) s.fx.push({ tip: "y", x: x, y: y, vx: rand(-280, 280), vy: rand(-320, 80), t: 0.45, T: 0.45 });
  }
  function mermiCiz(ctx) {
    s.mermi.forEach(function (m) {
      var x = SX(m.x), y = SY(m.y), f = sgn(m.v);
      if (m.tip === "dalga") {
        ctx.save(); ctx.globalAlpha = Math.max(0.3, 1 - m.yol / DALGA_YOL);
        ctx.strokeStyle = "#34C759"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x - f * 14, y, 24, -0.9, 0.9); if (f < 0) { ctx.beginPath(); ctx.arc(x + 14, y, 24, Math.PI - 0.9, Math.PI + 0.9); } ctx.stroke();
        ctx.strokeStyle = "#C8FFD4"; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      } else {
        var g = ctx.createRadialGradient(x, y, 2, x, y, 18); g.addColorStop(0, "#FFF3A0"); g.addColorStop(0.5, "#FF8A2B"); g.addColorStop(1, "rgba(255,80,20,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 18, 0, TAU); ctx.fill();
        for (var i = 1; i < 4; i++) daire(ctx, x - f * i * 9, y + Math.sin(s.t * 20 + i) * 3, 6 - i, "rgba(255,138,43," + (0.6 - i * 0.15) + ")");
      }
    });
    s.sok.forEach(function (d) {
      var x = SX(d.x), y = SY(s.patron.zemin);
      ctx.fillStyle = "#B9A8FF"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.quadraticCurveTo(x - 6, y - 4, x + (d.v > 0 ? 10 : -10), y - 34); ctx.quadraticCurveTo(x + 8, y - 8, x + 22, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  }
  function fxCiz(ctx) {
    s.fx.forEach(function (c) {
      var a = c.t / c.T, x = SX(c.x), y = SY(c.y);
      ctx.globalAlpha = Math.min(1, a * 1.6);
      if (c.tip === "p") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 10 + (1 - a) * 26, 0, TAU); ctx.stroke(); }
      else if (c.tip === "y") yazi(ctx, "✦", x, y, 18 + a * 8, "#FFE066");
      else if (c.tip === "cam") yazi(ctx, "◆", x, y, 14, "#CFF3FF");
      else if (c.tip === "patla") {
        var r = c.r * (1.2 - a * 0.7);
        var g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, "rgba(255,240,150,0.95)"); g.addColorStop(0.6, "rgba(255,120,30,0.7)"); g.addColorStop(1, "rgba(255,80,20,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    s.pieces.forEach(function (c) { ctx.globalAlpha = Math.min(1, c.t * 2); yazi(ctx, c.ch, SX(c.x), SY(c.y), 22, c.c); });
    ctx.globalAlpha = 1;
    s.coins.forEach(function (c) { daire(ctx, SX(c.x), SY(c.y), 8, "#FFC92B", 2); daire(ctx, SX(c.x), SY(c.y), 4, "#FFE89A"); });
    s.popups.forEach(function (o) { ctx.globalAlpha = Math.min(1, o.t * 2); yazi(ctx, o.text, SX(o.x), SY(o.y), o.px, o.color); });
    ctx.globalAlpha = 1;
  }

  // ---------- HUD (canvas; sağ üst DOM duraklat düğmesine boş) ----------
  function cubuk(ctx, x, y, w, h, oran, renk, metin) {
    yuvarlak(ctx, x, y, w, h, 5); ctx.fillStyle = "#2a1a1a"; ctx.fill();
    if (oran > 0) { yuvarlak(ctx, x, y, Math.max(10, w * Math.min(1, oran)), h, 5); ctx.fillStyle = renk; ctx.fill(); }
    yuvarlak(ctx, x, y, w, h, 5); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(metin, x + 6, y + h / 2 + 1);
  }
  function sise(ctx, b0, renk, n) {
    var k = b0.w / 44, b = { x: 0, y: 0, w: 44, h: 44 };
    ctx.save(); ctx.translate(b0.x, b0.y); ctx.scale(k, k);
    yuvarlak(ctx, b.x, b.y, b.w, b.h, 9); ctx.fillStyle = n > 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)"; ctx.fill();
    var x = b.x + b.w / 2, y = b.y + 24;
    ctx.save(); if (!n) ctx.globalAlpha = 0.4;
    dik(ctx, x - 3, y - 17, 6, 7, "#ddd"); dik(ctx, x - 4, y - 20, 8, 4, "#8A5A3B");
    daire(ctx, x, y, 10, renk, 1.8); daire(ctx, x - 3, y - 3, 3, "rgba(255,255,255,0.7)");
    ctx.restore();
    ctx.font = "bold 13px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText("×" + n, b.x + b.w - 1, b.y + b.h - 6);
    ctx.restore();
  }
  function hudCiz(ctx) {
    var p = s.p, i, HK = hudKutu();
    s.hudBoy = HK.boy;
    ctx.save();
    var g = ctx.createLinearGradient(0, 0, 0, HK.boy); g.addColorStop(0, "rgba(10,12,30,0.78)"); g.addColorStop(1, "rgba(10,12,30,0.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HK.boy);
    cubuk(ctx, 12, 9, 150, 17, p.hp / p.maxHp, "#E53935", "HP " + (s.ogretmen ? "∞" : Math.ceil(p.hp)));
    cubuk(ctx, 12, 33, 150, 17, p.mp / p.maxMp, "#2F7DE1", "MP " + Math.floor(p.mp));
    ctx.font = "bold 17px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#FFE066";
    ctx.fillText("🪙 " + s.altin, 172, 18);
    ctx.fillStyle = "#fff"; ctx.fillText("🔑 " + s.anahtar, 172, 43);
    sise(ctx, HK.k, "#E53935", s.iksir.k);
    sise(ctx, HK.m, "#2F7DE1", s.iksir.m);
    HALKALAR.forEach(function (h) {
      var b0 = HK[h], var_ = !!s.halka[h], b = { x: 0, y: 0, w: 44, h: 44 }, x = 22, y = 22;
      ctx.save(); ctx.translate(b0.x, b0.y); ctx.scale(b0.w / 44, b0.w / 44);
      yuvarlak(ctx, b.x, b.y, b.w, b.h, 9); ctx.fillStyle = "rgba(255,255,255," + (var_ ? 0.16 : 0.05) + ")"; ctx.fill();
      if (s.etkin === h && var_) { ctx.strokeStyle = "#FFE066"; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.save(); ctx.globalAlpha = var_ ? 1 : 0.22;
      ctx.strokeStyle = KONTUR; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, y - 2, 12, 0, TAU); ctx.stroke();
      ctx.strokeStyle = HALKA_RENK[h]; ctx.lineWidth = 6; ctx.stroke();
      daire(ctx, x, y - 15, 4, "#ffffff", 1.2);
      ctx.restore();
      if (var_) { ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#cfe0ff"; ctx.fillText(MPB[h] + "", x, b.y + b.h - 5); }
      ctx.restore();
    });
    var V = s.veri, ad = (s.bolum + 1) + " · " + (V.en || "") + " · " + (V.ad || "");
    var bas = HK.son + 8, son = W - 80 * HK.olcek, px = 20; // sağda DOM duraklat düğmesi (küçük ekranda tuvale göre büyür)
    do { ctx.font = "bold " + (--px) + "px sans-serif"; } while (px > 12 && ctx.measureText(ad).width > son - bas);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#FFE066";
    ctx.fillText(ad, (bas + son) / 2, 30);
    ctx.restore();
  }

  // Ekrandaki bilgi kutuları: patron canı ve sorusu, kelime kartı, alt bant
  function bilgiCiz(ctx) {
    var b = s.patron, cx = W / 2, HUD_H = s.hudBoy || 60; // HUD küçük ekranda uzar (hudKutu)
    ctx.save();
    if (b && s.odaKilit && b.durum !== "yenik") {
      ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      yazi(ctx, b.ad, cx, HUD_H + 14, 15, "#FFE066");
      dik(ctx, cx - 150, HUD_H + 26, 300, 12, "#3b1f1f"); dik(ctx, cx - 150, HUD_H + 26, 300 * b.hp / b.maxHp, 12, "#ef5350");
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(cx - 150, HUD_H + 26, 300, 12);
      if (b.durum === "soru" && b.soru) {
        var y0 = HUD_H + 46, h = b.trGoster ? 74 : 50;
        yuvarlak(ctx, cx - 320, y0, 640, h, 12); ctx.fillStyle = "rgba(255,255,255,0.96)"; ctx.fill(); ctx.strokeStyle = KONTUR; ctx.lineWidth = 3; ctx.stroke();
        var t = "🔊 " + b.soru.soru, px = 25;
        do { ctx.font = "bold " + (--px) + "px sans-serif"; } while (px > 15 && ctx.measureText(t).width > 600);
        ctx.fillStyle = KONTUR; ctx.fillText(t, cx, y0 + 25);
        if (b.trGoster) { ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#6a1b9a"; ctx.fillText(b.soru.tr, cx, y0 + 56); }
        dik(ctx, cx - 316, y0 + h - 6, 632 * Math.max(0, b.soruT / KURE_SURE), 4, "#FFB300");
      }
    }
    if (s.kelimeKart) {
      var k = s.kelimeKart, ky = HUD_H + (b && s.odaKilit ? 130 : 14);
      ctx.globalAlpha = Math.min(1, k.t * 2.5);
      yuvarlak(ctx, cx - 160, ky, 320, 62, 14); ctx.fillStyle = "#FFFDF2"; ctx.fill(); ctx.strokeStyle = "#FFB300"; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = KONTUR;
      ctx.font = "bold 26px sans-serif"; ctx.fillText((k.emoji ? k.emoji + " " : "") + k.en, cx, ky + 23);
      ctx.font = "bold 16px sans-serif"; ctx.fillStyle = "#6a1b9a"; ctx.fillText(k.tr, cx, ky + 48);
      ctx.globalAlpha = 1;
    }
    if (s.bant) {
      // Üstte: altta dokunmatik düğmeler örter. Kelime kartı ve patron kutusu varsa onların altında
      var by = HUD_H + (b && s.odaKilit && b.durum !== "yenik" ? 130 : 10) + (s.kelimeKart ? 70 : 0);
      ctx.globalAlpha = Math.min(1, s.bant.t * 2.5);
      yuvarlak(ctx, cx - 280, by, 560, s.bant.tr ? 66 : 44, 12); ctx.fillStyle = "rgba(29,32,80,0.92)"; ctx.fill(); ctx.strokeStyle = "#FFE066"; ctx.lineWidth = 3; ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var tt = s.bant.en, q = 23;
      do { ctx.font = "bold " + (--q) + "px sans-serif"; } while (q > 14 && ctx.measureText(tt).width > 530);
      ctx.fillStyle = "#FFE066"; ctx.fillText(tt, cx, by + 22);
      if (s.bant.tr) { ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(s.bant.tr, cx, by + 48); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function draw(ctx) {
    if (!s || !ctx) return;
    ctx.save();
    gokCiz(ctx);
    karoCiz(ctx);
    s.magaralar.forEach(function (o) { magaraCiz(ctx, o); });
    s.fenerler.forEach(function (o) { fenerCiz(ctx, o); });
    kapiCiz(ctx);
    kafesCiz(ctx);
    s.sandiklar.forEach(function (o) { sandikCiz(ctx, o); });
    s.paralar.forEach(function (o) { paraCiz(ctx, o); });
    s.atesler.forEach(function (o) { atesCiz(ctx, o); });
    kureCiz(ctx);
    s.dusman.forEach(function (e) { dusmanCiz(ctx, e); });
    patronCiz(ctx);
    if (s.kafes && s.kafes.acik) minikCiz(ctx);
    kahramanCiz(ctx);
    isilCiz(ctx);
    mermiCiz(ctx);
    fxCiz(ctx);
    s.dusman.forEach(function (e) { dusmanBalon(ctx, e); });
    hudCiz(ctx);
    if (!kartAcik()) bilgiCiz(ctx);
    var K = Kart();
    if (K && K.acik && K.draw) K.draw(ctx);
    ctx.restore();
  }

  // ---------- Dışa açılan ----------
  function yildiz() {
    var o = s.ogretmen ? 0 : s.olum;
    if (o === 0 && s.yanlis <= 2) return 3;
    if (o <= 1 && s.yanlis <= 6) return 2;
    return 1;
  }

  window.Kardes = {
    start: start,
    update: update,
    draw: draw,
    tap: tap,
    takeEvents: function () { var e = s ? s.events : []; if (s) s.events = []; return e; },
    get state() { return s; },
    get BOLUMLER() {
      var l = window.KARDES_HARITA;
      if (!l || !l.length) return BOLUMLER;
      return l.map(function (h, i) { return { ad: h.ad, en: h.en, renk: h.renk || (BOLUMLER[i] || {}).renk, uniteSayisi: (h.uniteler || []).length }; });
    },
    SABIT: {
      HASAR: HASAR, ARKADAN: ARKADAN, GORUS: GORUS, SUPHE: SUPHE, KAYIP: KAYIP, WINDUP: WINDUP, IKSIR_HP: IKSIR_HP, IKSIR_MP: IKSIR_MP,
      MP: MPB, FIYAT: FIYAT, ATES_HASAR: ATES_HASAR, GOZ_ALTIN: GOZ_ALTIN, GOZ_HASAR: GOZ_HASAR, KURE_HASAR: KURE_HASAR, YORGUN: YORGUN,
      T: T, OY: OY, HUD_H: HUD_H, JUMP: JUMP, GRAV: GRAV, SPEED: SPEED, CLIMB: CLIMB, HP: HP, MPMAX: MP, DUS_HASAR: DUS_HASAR, INVULN: INVULN,
      KALKAN_SURE: KALKAN_SURE, DALGA_YOL: DALGA_YOL, DALGA_HASAR: DALGA_HASAR, ATES_BUYU: ATES_BUYU, ATES_ALAN: ATES_ALAN,
      ALTIN: ALTIN, SALDIRI: SALDIRI, KURE_SURE: KURE_SURE, PATRON_PAY: PATRON_PAY, MP_YEN: MP_YEN
    },
    URUNLER: URUNLER,
    DUSMAN: DUSMAN,
    PATRON: PATRON,
    yildiz: function () { return s ? yildiz() : 0; },
    // ---------- Test yardımcıları ----------
    // Düşmanlar ve patron saldırmaz, rehber tetikleyicileri susar
    _calm: function () { if (s) s.calm = true; },
    // Kahramanı (sutun, satir) hücresine koyar: ayak hücrenin altında
    _git: function (sutun_, satir) {
      if (!s) return;
      var p = s.p;
      p.x = (sutun_ + 0.5) * T; p.y = (satir + 1) * T; p.vx = 0; p.vy = 0; s.itme = 0;
      p.merdiven = false; p.gizli = false; p.onGround = durulur(sutun_, satir + 1);
      s.cam = kameraHedef(); s.camY = kameraYHedef();
      s.isil.x = p.x - 30; s.isil.y = p.y - 70;
    },
    // Açık kart: { tur: 'secim'|'harf'|'dukkan'|'rehber', d } ya da null
    _kart: function () { return s && s.kart && kartAcik() ? { tur: s.kart.tur, d: s.kart.d } : null; },
    // Açık kartı cevaplar. secim: doğru/yanlış şık; harf: dogru ise bitir, değilse bir yanlış harf; rehber: dogru = OK (son), değil = SKIP; dukkan: çık
    _cevapla: function (dogru) {
      if (!s || !s.kart || !kartAcik()) return false;
      var k = s.kart, d = k.d, cb = k.cb;
      if (k.tur === "harf" && !dogru) { if (d.onYanlis) d.onYanlis(); ev("wrong"); return true; }
      kartKapat();
      if (k.tur === "secim") cb(!!dogru, dogru ? d.dogru : (d.dogru + 1) % d.secenekler.length);
      else if (k.tur === "harf") cb(true);
      else if (k.tur === "rehber") cb(!dogru);
      else cb();
      return true;
    },
    // Düşman kurar ve döner. durum: uyku | devriye | uyuklama | supheli | fark | kayip (yoksa devriye)
    _dusmanKur: function (tip, sutun_, satir, durum) {
      if (!s) return null;
      var e = dusmanYap(tip, sutun_, satir, durum || "devriye", "t" + s.dusman.length);
      if (e.durum === "uyuklama") e.dT = UYUKLA;
      if (e.durum === "supheli") e.dT = SUPHE;
      if (e.durum === "kayip") { e.dT = KAYIP; e.bakT = 0.8; }
      s.dusman.push(e);
      return e;
    }
  };
})();
