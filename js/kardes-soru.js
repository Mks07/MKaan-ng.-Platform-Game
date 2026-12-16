// js/kardes-soru.js — Kayıp Kardeş (4. sınıf): soru üretimi ve canvas kartları (window.KardesSoru).
// Veri: window.THEMES_4 (data/words4.js), window.SENTENCES_4 (data/sentences4.js).
// Kartlar 960x540 mantıksal koordinatta çizilir; x 150-810 aralığında kalır (alt köşeler dokunmatik düğmelerin).
// Kart türleri: secim (3 seçenekli soru), harf (harf dizme), dukkan (Nane'nin dükkânı), rehber (Işıl'ın konuşma kutusu).
(function () {
  "use strict";

  var FONT = "sans-serif";
  var TAU = Math.PI * 2;
  var KX = 150, KW = 660;           // kart yatay sınırı
  var KONTUR = "#1E2235";

  var KS = {};
  KS.rnd = Math.random;              // testler belirlenimli olsun diye değiştirebilir

  // ---------- Yardımcılar ----------
  function rasgele(n) { return Math.floor(KS.rnd() * n); }
  function karistir(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = rasgele(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function kucuk(s) { return String(s || "").toLowerCase(); }
  function sozcukler(s) { return kucuk(s).split(/[\s\-]+/).filter(function (x) { return x; }); }
  function ortakSozcuk(a, b) {
    var sa = sozcukler(a), sb = sozcukler(b);
    for (var i = 0; i < sa.length; i++) if (sb.indexOf(sa[i]) >= 0) return true;
    return false;
  }
  function temaBul(id) {
    var t = window.THEMES_4 || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i];
    return null;
  }
  function liste(u) { return u == null ? [] : (Object.prototype.toString.call(u) === "[object Array]" ? u : [u]); }

  // ---------- Kelimeler ----------
  KS.kelimeler = function (uniteler) {
    var sonuc = [], gorulen = {};
    liste(uniteler).forEach(function (id) {
      var t = temaBul(id);
      if (!t || !t.words) return;
      t.words.forEach(function (w) {
        if (!w || !w.en || !w.tr || gorulen[kucuk(w.en)]) return;
        gorulen[kucuk(w.en)] = true;
        var k = { en: w.en, tr: w.tr, unite: id };
        if (w.emoji) k.emoji = w.emoji;
        if (w.resimYok) k.resimYok = true;
        sonuc.push(k);
      });
    });
    return sonuc;
  };

  // hedefe uymayan (çeldirici olabilecek) kelimeler: önce aynı üniteden
  function celdiriciler(hedef, havuz, n, resim) {
    function uygun(w) {
      if (kucuk(w.en) === kucuk(hedef.en)) return false;
      if (kucuk(w.tr) === kucuk(hedef.tr)) return false;
      if (ortakSozcuk(w.en, hedef.en)) return false;
      if (resim && w.emoji && w.emoji === hedef.emoji) return false;
      return true;
    }
    var ayni = karistir(havuz.filter(function (w) { return w.unite === hedef.unite && uygun(w); }));
    var diger = karistir(havuz.filter(function (w) { return w.unite !== hedef.unite && uygun(w); }));
    var secilen = [];
    ayni.concat(diger).forEach(function (w) {
      if (secilen.length >= n) return;
      for (var i = 0; i < secilen.length; i++) {
        if (kucuk(secilen[i].tr) === kucuk(w.tr) || ortakSozcuk(secilen[i].en, w.en)) return;
      }
      secilen.push(w);
    });
    return secilen;
  }

  var sonKelimeler = [];
  function hedefSec(havuz) {
    var taze = havuz.filter(function (w) { return sonKelimeler.indexOf(w.en) < 0; });
    var w = (taze.length ? taze : havuz)[rasgele((taze.length ? taze : havuz).length)];
    sonKelimeler.push(w.en);
    if (sonKelimeler.length > Math.min(6, Math.floor(havuz.length / 2))) sonKelimeler.shift();
    return w;
  }

  var tipSirasi = [];
  KS.kelimeSorusu = function (uniteler, tip) {
    var havuz = KS.kelimeler(uniteler);
    if (!havuz.length) return null;
    var resimli = havuz.filter(function (w) { return w.emoji && !w.resimYok; });
    if (!tip) {
      if (!tipSirasi.length) tipSirasi = karistir(["tr", "resim", "dinle"]);
      tip = tipSirasi.shift();
    }
    if (tip === "resim" && !resimli.length) tip = "tr";
    var w = hedefSec(tip === "resim" ? resimli : havuz);
    var cel = celdiriciler(w, havuz, 2, tip === "resim");
    var secenekler = karistir([w].concat(cel)).map(function (x) { return x.en; });
    var trler = {};
    [w].concat(cel).forEach(function (x) { trler[x.en] = x.tr; });
    var q = {
      tip: tip, en: w.en, tr: w.tr, emoji: w.emoji || "",
      secenekler: secenekler, dogru: secenekler.indexOf(w.en),
      trler: secenekler.map(function (e) { return trler[e]; }),
      ses: w.en
    };
    if (tip === "tr") { q.baslik = "Which word? · Hangisi?"; q.soru = w.tr; q.soruTr = "İngilizcesi hangisi?"; }
    else if (tip === "resim") { q.baslik = "What is this? · Bu ne?"; q.soru = w.emoji; q.soruTr = "Resimdeki ne?"; }
    else { q.baslik = "Listen! · Dinle!"; q.soru = "🔊"; q.soruTr = "Duyduğun kelimeyi seç."; }
    return q;
  };

  KS.cumleSorusu = function (uniteler) {
    var havuz = KS.kelimeler(uniteler);
    var adaylar = [];
    liste(uniteler).forEach(function (id) {
      var s = window.SENTENCES_4 && window.SENTENCES_4[id];
      if (!s || !s.fill) return;
      s.fill.forEach(function (f) {
        if (!f || !f.s || f.s.split("___").length !== 2) return;
        for (var i = 0; i < havuz.length; i++) {
          if (havuz[i].unite === id && havuz[i].en === f.a) { adaylar.push({ f: f, w: havuz[i] }); return; }
        }
      });
    });
    if (!adaylar.length) return null;
    var taze = adaylar.filter(function (a) { return sonKelimeler.indexOf(a.f.s) < 0; });
    var a = (taze.length ? taze : adaylar)[rasgele((taze.length ? taze : adaylar).length)];
    sonKelimeler.push(a.f.s);
    if (sonKelimeler.length > 6) sonKelimeler.shift();
    var cel = celdiriciler(a.w, havuz, 2, false);
    var secenekler = karistir([a.w].concat(cel)).map(function (x) { return x.en; });
    return {
      tip: "cumle", baslik: "Fill the gap · Boşluğu doldur", soru: a.f.s, tr: a.f.tr, en: a.w.en, kelimeTr: a.w.tr,
      secenekler: secenekler, dogru: secenekler.indexOf(a.w.en), ses: a.f.s.replace("___", a.w.en)
    };
  };

  KS.harfSorusu = function (uniteler, fazla) {
    var havuz = KS.kelimeler(uniteler).filter(function (w) { return /^[A-Za-z]{3,7}$/.test(w.en); });
    if (!havuz.length) return null;
    var w = hedefSec(havuz);
    var harfler = w.en.toUpperCase().split("");
    var ABC = "ABCDEFGHIJKLMNOPRSTUVWYZ";
    for (var i = 0; i < (fazla == null ? 2 : fazla); i++) {
      var h; do { h = ABC.charAt(rasgele(ABC.length)); } while (harfler.indexOf(h) >= 0 && ABC.length > harfler.length);
      harfler.push(h);
    }
    var kar = karistir(harfler.slice());
    // karışım kelimenin kendisini vermesin
    if (kar.slice(0, w.en.length).join("") === w.en.toUpperCase() && kar.length > 1) { var t = kar[0]; kar[0] = kar[kar.length - 1]; kar[kar.length - 1] = t; }
    return { en: w.en, tr: w.tr, emoji: w.emoji && !w.resimYok ? w.emoji : "", harfler: kar };
  };

  // ---------- Çizim yardımcıları ----------
  function yol(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function kutu(ctx, x, y, w, h, r, dolgu, kenar, kalin) {
    yol(ctx, x, y, w, h, r);
    if (dolgu) { ctx.fillStyle = dolgu; ctx.fill(); }
    if (kenar) { ctx.strokeStyle = kenar; ctx.lineWidth = kalin || 3; ctx.stroke(); }
  }
  function yazi(ctx, s, x, y, px, renk, hiza, kalin, enFazla) {
    var boy = px;
    ctx.textAlign = hiza || "center"; ctx.textBaseline = "middle";
    ctx.font = (kalin === false ? "" : "bold ") + boy + "px " + FONT;
    if (enFazla) {
      while (boy > 14 && ctx.measureText(s).width > enFazla) { boy -= 2; ctx.font = (kalin === false ? "" : "bold ") + boy + "px " + FONT; }
    }
    ctx.fillStyle = renk || "#fff";
    ctx.fillText(s, x, y);
  }
  function sar(ctx, s, enFazla) {
    var w = String(s).split(" "), satir = [], cur = "";
    for (var i = 0; i < w.length; i++) {
      var dene = cur ? cur + " " + w[i] : w[i];
      if (cur && ctx.measureText(dene).width > enFazla) { satir.push(cur); cur = w[i]; } else cur = dene;
    }
    if (cur) satir.push(cur);
    return satir;
  }
  function emoji(ctx, e, x, y, px) {
    ctx.font = px + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000";
    ctx.fillText(e, x, y + px * 0.05);
  }
  function panel(ctx, x, y, w, h, renk) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.35)"; yol(ctx, x + 6, y + 8, w, h, 22); ctx.fill();
    kutu(ctx, x, y, w, h, 22, "#FFF8E7", KONTUR, 5);
    ctx.restore();
    if (renk) { yol(ctx, x + 10, y + 10, w - 20, 42, 14); ctx.fillStyle = renk; ctx.fill(); }
  }
  function icinde(b, x, y) { return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }
  function dugme(ctx, b, metin, renk, secili, px) {
    var bas = b.bas > 0 ? 3 : 0;
    kutu(ctx, b.x, b.y + 5, b.w, b.h - 5, 14, "rgba(0,0,0,0.25)");
    kutu(ctx, b.x, b.y + bas, b.w, b.h - 5, 14, renk, secili ? "#FFC400" : KONTUR, secili ? 6 : 3);
    yazi(ctx, metin, b.x + b.w / 2, b.y + bas + (b.h - 5) / 2, px || 24, "#fff", "center", true, b.w - 16);
  }

  // ---------- Karakterler ----------
  // Işıl: uçan küçük fener (sarı ışık, iki göz, ağız yok). (x,y) merkez, r ölçek (~1 = 40 px boy).
  KS.cizIsil = function (ctx, x, y, r, t) {
    r = r || 1; t = t || 0;
    var sal = Math.sin(t * 3) * 3 * r;
    ctx.save();
    ctx.translate(x, y + sal);
    var g = ctx.createRadialGradient(0, 0, 4 * r, 0, 0, 46 * r);
    g.addColorStop(0, "rgba(255,240,140,0.95)"); g.addColorStop(0.5, "rgba(255,220,80,0.45)"); g.addColorStop(1, "rgba(255,220,80,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46 * r, 0, TAU); ctx.fill();
    // kanatçıklar
    var cir = Math.sin(t * 18) * 0.35;
    ctx.fillStyle = "rgba(220,245,255,0.9)"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2 * r;
    [-1, 1].forEach(function (s) {
      ctx.save(); ctx.scale(s, 1); ctx.rotate(-0.4 + cir);
      ctx.beginPath(); ctx.ellipse(20 * r, -8 * r, 13 * r, 7 * r, -0.3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    });
    // kulp
    ctx.strokeStyle = "#7A5A1E"; ctx.lineWidth = 3 * r;
    ctx.beginPath(); ctx.arc(0, -20 * r, 7 * r, Math.PI, TAU); ctx.stroke();
    // kapak ve taban
    kutu(ctx, -15 * r, -22 * r, 30 * r, 7 * r, 3 * r, "#B8862B", KONTUR, 2 * r);
    kutu(ctx, -15 * r, 15 * r, 30 * r, 7 * r, 3 * r, "#B8862B", KONTUR, 2 * r);
    // ışıklı gövde
    var gg = ctx.createLinearGradient(0, -15 * r, 0, 15 * r);
    gg.addColorStop(0, "#FFF6B0"); gg.addColorStop(1, "#FFC928");
    kutu(ctx, -12 * r, -15 * r, 24 * r, 30 * r, 8 * r, gg, KONTUR, 2 * r);
    // gözler (göz kırpma)
    var kirp = (t % 3.2) > 3.06;
    ctx.fillStyle = KONTUR;
    [-5, 5].forEach(function (dx) {
      ctx.beginPath();
      if (kirp) ctx.rect((dx - 3) * r, -1 * r, 6 * r, 1.6 * r);
      else ctx.ellipse(dx * r, 0, 2.6 * r, 3.8 * r, 0, 0, TAU);
      ctx.fill();
    });
    if (!kirp) {
      ctx.fillStyle = "#fff";
      [-5, 5].forEach(function (dx) { ctx.beginPath(); ctx.arc((dx + 0.9) * r, -1.4 * r, 1 * r, 0, TAU); ctx.fill(); });
    }
    ctx.restore();
  };

  // Nane: yeşil kaplumbağa, sırt çantası önünde tezgâha açılmış. (x,y) tezgâhın alt ortası, s ölçek (~1 = 150 px en).
  KS.cizNane = function (ctx, x, y, s, t) {
    s = s || 1; t = t || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineWidth = 3; ctx.strokeStyle = KONTUR;
    var nefes = Math.sin(t * 2) * 1.5;
    // kabuk (arkada)
    ctx.fillStyle = "#3E8E41";
    ctx.beginPath(); ctx.ellipse(10, -92 + nefes, 56, 46, 0, Math.PI, TAU); ctx.lineTo(66, -84 + nefes); ctx.lineTo(-46, -84 + nefes); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6CBF5A"; ctx.lineWidth = 2;
    [[-14, -112], [14, -122], [40, -108], [2, -96], [28, -94]].forEach(function (p) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) { var a = i * TAU / 6; ctx.lineTo(p[0] + Math.cos(a) * 10, p[1] + nefes + Math.sin(a) * 9); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    // çanta askısı
    ctx.strokeStyle = "#8A5A3B"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-30, -124 + nefes); ctx.quadraticCurveTo(-48, -90, -36, -64); ctx.stroke();
    // baş
    ctx.lineWidth = 3; ctx.strokeStyle = KONTUR; ctx.fillStyle = "#7FCB6E";
    ctx.beginPath(); ctx.ellipse(-46, -118 + nefes, 24, 21, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-36, -98 + nefes, 12, 14, 0, 0, TAU); ctx.fill(); // boyun
    // gözler
    var kirp = (t % 4) > 3.86;
    [-56, -40].forEach(function (gx) {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(gx, -124 + nefes, 6.5, 0, TAU); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = KONTUR; ctx.beginPath();
      if (kirp) ctx.rect(gx - 5, -125 + nefes, 10, 2); else ctx.arc(gx - 1, -123 + nefes, 3.2, 0, TAU);
      ctx.fill();
    });
    // gülümseme ve yanak
    ctx.strokeStyle = KONTUR; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(-48, -112 + nefes, 9, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    ctx.fillStyle = "rgba(255,120,120,0.5)"; ctx.beginPath(); ctx.arc(-30, -110 + nefes, 4, 0, TAU); ctx.fill();
    // kollar tezgâhta
    ctx.fillStyle = "#7FCB6E"; ctx.strokeStyle = KONTUR; ctx.lineWidth = 2.5;
    [-34, 46].forEach(function (ax) { ctx.beginPath(); ctx.ellipse(ax, -70, 12, 8, 0, 0, TAU); ctx.fill(); ctx.stroke(); });
    // tezgâh: açılmış sırt çantası
    ctx.lineWidth = 3;
    kutu(ctx, -74, -66, 156, 18, 6, "#C98A4B", KONTUR, 3);             // kapak = tezgâh üstü
    kutu(ctx, -64, -50, 136, 50, 10, "#A9682F", KONTUR, 3);            // çanta gövdesi
    kutu(ctx, -24, -38, 56, 26, 6, "#C98A4B", KONTUR, 2.5);            // cep
    ctx.fillStyle = "#FFD23F"; ctx.beginPath(); ctx.arc(4, -25, 4, 0, TAU); ctx.fill(); ctx.stroke(); // toka
    ctx.restore();
  };

  // ---------- Kart ----------
  var K = { acik: false };
  var d = null, cb = null, tur = null, olay = [], zaman = 0;
  var oncekiSol = false, oncekiSag = false, ilkKare = false; // ilkKare: kart yeni açıldı, basılı tuş kenar sayılmaz
  var st = {};   // türe özgü durum
  var B = {};    // dokunma kutuları (son çizimden)

  function bildir(type, data) { var o = { type: type }; if (data !== undefined) o.data = data; olay.push(o); }

  function turBul(x) {
    if (x && (x.kart === "secim" || x.kart === "harf" || x.kart === "dukkan" || x.kart === "rehber")) return x.kart;
    if (x && (x.tip === "secim" || x.tip === "harf" || x.tip === "dukkan" || x.tip === "rehber")) return x.tip;
    if (x && x.secenekler) return "secim";
    if (x && x.harfler) return "harf";
    if (x && x.urunler) return "dukkan";
    if (x && x.satirlar) return "rehber";
    return null;
  }

  K.ac = function (veri, geri) {
    d = veri || {}; cb = geri || null; tur = turBul(d); st = {}; B = {};
    ilkKare = true;
    if (!tur) { K.acik = false; return false; }
    K.acik = true;
    if (tur === "secim") {
      st.sec = 0; st.cevap = null; st.bekle = 0;
      if (d.tip === "dinle" && d.ses) bildir("say", d.ses);
    } else if (tur === "harf") {
      st.hedef = String(d.en).toUpperCase(); st.girilen = ""; st.kul = d.harfler.map(function () { return false; });
      st.sal = d.harfler.map(function () { return 0; }); st.sec = 0; st.bitti = 0;
    } else if (tur === "dukkan") {
      st.sec = 0; st.mesaj = { en: "Welcome! What do you want?", tr: "Hoş geldin! Ne istersin?" };
      bildir("say", st.mesaj.en);
    } else if (tur === "rehber") {
      st.i = 0; st.sec = 0;
      if (d.satirlar && d.satirlar[0]) bildir("say", d.satirlar[0].en);
      else { K.acik = false; return false; }
    }
    return true;
  };

  function bitir(a, b) {
    var f = cb;
    K.acik = false; tur = null; cb = null;
    if (f) f(a, b);
  }
  K.kapat = function () { K.acik = false; tur = null; cb = null; d = null; };

  K.olaylar = function () { var o = olay; olay = []; return o; };

  // --- eylemler ---
  function secimCevap(i) {
    if (st.cevap || i < 0 || i >= d.secenekler.length) return;
    var ok = i === d.dogru;
    st.cevap = { i: i, ok: ok }; st.sec = i;
    st.bekle = ok ? 0.7 : 1.2;
    bildir(ok ? "right" : "wrong");
    bildir("say", d.tip === "cumle" && d.ses ? d.ses : d.en);
  }
  function harfBas(i) {
    if (st.bitti || i < 0 || i >= d.harfler.length || st.kul[i]) return;
    var bekl = st.hedef.charAt(st.girilen.length);
    if (d.harfler[i] === bekl) {
      st.kul[i] = true; st.girilen += bekl; bildir("click");
      if (st.girilen.length === st.hedef.length) { st.bitti = 0.9; bildir("right"); bildir("say", d.en); }
      else harfSecIlerle(1);
    } else {
      st.sal[i] = 0.4; bildir("wrong");
      if (d.onYanlis) d.onYanlis();
    }
  }
  function harfSecIlerle(yon) {
    var n = d.harfler.length;
    for (var k = 0; k < n; k++) {
      if (!st.kul[st.sec]) return;
      st.sec = (st.sec + yon + n) % n;
    }
  }
  function altinNe() { return typeof d.altin === "function" ? d.altin() : (d.altin || 0); }
  function dukkanAl() {
    var u = d.urunler[st.sec];
    if (!u) return;
    if (u.satildi) { st.mesaj = { en: "SOLD! You have it.", tr: "Satıldı, bu sende var." }; bildir("wrong"); return; }
    var ok = d.onAl ? !!d.onAl(u.id) : false;
    if (ok) {
      if (typeof d.altin === "number") d.altin = Math.max(0, d.altin - (u.fiyat || 0));
      st.mesaj = { en: "Here you are!", tr: "Buyur, al bakalım!" };
      bildir("say", "Here you are!");
    } else {
      st.mesaj = { en: "You need more gold.", tr: "Daha çok altın gerek." };
      bildir("wrong"); bildir("say", "You need more gold.");
    }
  }
  function dukkanBilgi() {
    var u = d.urunler[st.sec];
    if (!u) return;
    st.mesaj = { en: u.en + " · " + (u.fiyatEn || ""), tr: (u.tr || "") + " · " + (u.fiyat || 0) + " altın" };
    bildir("say", u.en);
    if (d.onBilgi) d.onBilgi(u.id);
  }
  function rehberIleri() {
    st.i++;
    if (st.i >= d.satirlar.length) { bitir(false); return; }
    bildir("click"); bildir("say", d.satirlar[st.i].en);
  }

  K.update = function (dt, input) {
    input = input || {};
    if (ilkKare) { oncekiSol = !!input.left; oncekiSag = !!input.right; ilkKare = false; } // açılırken basılı ◀▶ seçimi kaydırmasın
    var sol = !!input.left && !oncekiSol, sag = !!input.right && !oncekiSag;
    oncekiSol = !!input.left; oncekiSag = !!input.right;
    zaman += dt || 0;
    if (!K.acik) return;
    var onay = !!(input.punchPressed || input.jumpPressed);
    if (tur === "secim") {
      if (st.cevap) {
        st.bekle -= dt;
        if (st.bekle <= 0) bitir(st.cevap.ok, st.cevap.i);
        return;
      }
      var n = d.secenekler.length;
      if (sol) { st.sec = (st.sec - 1 + n) % n; bildir("click"); }
      if (sag) { st.sec = (st.sec + 1) % n; bildir("click"); }
      if (onay) secimCevap(st.sec);
    } else if (tur === "harf") {
      for (var i = 0; i < st.sal.length; i++) if (st.sal[i] > 0) st.sal[i] = Math.max(0, st.sal[i] - dt);
      if (st.bitti) { st.bitti -= dt; if (st.bitti <= 0) bitir(true); return; }
      var m = d.harfler.length;
      if (sol) { st.sec = (st.sec - 1 + m) % m; harfSecIlerle(-1); bildir("click"); }
      if (sag) { st.sec = (st.sec + 1) % m; harfSecIlerle(1); bildir("click"); }
      if (onay) harfBas(st.sec);
    } else if (tur === "dukkan") {
      var u = d.urunler.length;
      if (sol) { st.sec = (st.sec - 1 + u) % u; bildir("click"); }
      if (sag) { st.sec = (st.sec + 1) % u; bildir("click"); }
      if (input.kickPressed) dukkanBilgi();
      if (onay) dukkanAl();
      if (input.downPressed) bitir();
    } else if (tur === "rehber") {
      if (sol || sag) { st.sec = 1 - st.sec; bildir("click"); }
      if (onay) { if (st.sec === 0) rehberIleri(); else bitir(true); }
    }
  };

  K.tap = function (x, y) {
    if (!K.acik) return false;
    if (tur === "secim") {
      if (icinde(B.ses, x, y) && d.ses) { bildir("say", d.tip === "cumle" ? d.ses : d.en); return true; }
      if (!st.cevap) for (var i = 0; i < (B.sec || []).length; i++) if (icinde(B.sec[i], x, y)) { secimCevap(i); return true; }
    } else if (tur === "harf") {
      for (var j = 0; j < (B.harf || []).length; j++) if (icinde(B.harf[j], x, y)) { st.sec = j; harfBas(j); return true; }
      if (icinde(B.ses, x, y)) { bildir("say", d.en); return true; }
    } else if (tur === "dukkan") {
      for (var k = 0; k < (B.urun || []).length; k++) if (icinde(B.urun[k], x, y)) {
        if (st.sec !== k) { st.sec = k; bildir("click"); } else dukkanBilgi();
        return true;
      }
      if (icinde(B.al, x, y)) { dukkanAl(); return true; }
      if (icinde(B.bilgi, x, y)) { dukkanBilgi(); return true; }
      if (icinde(B.cik, x, y)) { bitir(); return true; }
    } else if (tur === "rehber") {
      if (icinde(B.tamam, x, y)) { st.sec = 0; rehberIleri(); return true; }
      if (icinde(B.gec, x, y)) { bitir(true); return true; }
      if (icinde(B.kutu, x, y)) return true;
      return false; // rehber kutusu dışındaki dokunma oyuna kalsın
    }
    return true;
  };

  // --- çizimler ---
  function cizSecim(ctx) {
    var px = KX, py = 34, pw = KW, ph = 362;
    panel(ctx, px, py, pw, ph, d.tip === "cumle" ? "#7A3FB0" : "#2F6FD6");
    yazi(ctx, d.baslik || "Choose · Seç", px + pw / 2, py + 31, 24, "#fff", "center", true, pw - 40);
    B.ses = null;
    var qy = 150;
    if (d.tip === "tr") {
      yazi(ctx, d.soru, px + pw / 2, qy - 14, 44, KONTUR, "center", true, pw - 60);
      yazi(ctx, d.soruTr || "", px + pw / 2, qy + 32, 22, "#5A5F7A", "center", false, pw - 60);
    } else if (d.tip === "resim") {
      emoji(ctx, d.soru, px + pw / 2, qy - 4, 84);
    } else if (d.tip === "dinle") {
      B.ses = { x: px + pw / 2 - 60, y: qy - 52, w: 120, h: 84 };
      var nab = 1 + Math.sin(zaman * 5) * 0.03;
      ctx.save(); ctx.translate(px + pw / 2, qy - 10); ctx.scale(nab, nab); ctx.translate(-(px + pw / 2), -(qy - 10));
      dugme(ctx, B.ses, "", "#F08A24", false); emoji(ctx, "🔊", px + pw / 2, qy - 12, 48);
      ctx.restore();
      yazi(ctx, "Tap to listen again · Tekrar dinle", px + pw / 2, qy + 48, 20, "#5A5F7A", "center", false, pw - 60);
    } else {
      ctx.font = "bold 30px " + FONT;
      var satirlar = sar(ctx, d.soru, pw - 70);
      var boy = satirlar.length > 2 ? 26 : 30;
      ctx.font = "bold " + boy + "px " + FONT;
      satirlar = sar(ctx, d.soru, pw - 70);
      var y0 = qy - 6 - (satirlar.length - 1) * (boy + 6) / 2;
      satirlar.forEach(function (s, i) { yazi(ctx, s, px + pw / 2, y0 + i * (boy + 6), boy, KONTUR, "center", true, pw - 50); });
      B.ses = { x: px + pw - 64, y: py + 58, w: 50, h: 50 };
      kutu(ctx, B.ses.x, B.ses.y, 50, 50, 12, "#FFE3B8", KONTUR, 2); emoji(ctx, "🔊", B.ses.x + 25, B.ses.y + 25, 26);
    }
    // geri bildirim satırı
    if (st.cevap) {
      var dog = d.secenekler[d.dogru], trs = d.tip === "cumle" ? d.tr : (d.trler ? d.trler[d.dogru] : d.tr);
      if (st.cevap.ok) yazi(ctx, "✔ Great! · Harika!", px + pw / 2, 250, 26, "#1E8C3A", "center", true, pw - 40);
      else yazi(ctx, "✔ " + dog + "  =  " + trs, px + pw / 2, 250, 24, "#1E8C3A", "center", true, pw - 40);
    }
    // seçenekler
    var n = d.secenekler.length, gap = 16, bw = (pw - 40 - gap * (n - 1)) / n, bh = 84, by = py + ph - bh - 18;
    B.sec = [];
    for (var i = 0; i < n; i++) {
      var b = { x: px + 20 + i * (bw + gap), y: by, w: bw, h: bh };
      B.sec.push(b);
      var renk = "#3A5BD9";
      if (st.cevap) {
        if (i === d.dogru) renk = "#22A447";
        else if (i === st.cevap.i) renk = "#D9372B";
        else renk = "#8A8FA8";
      }
      var sall = st.cevap && !st.cevap.ok && i === st.cevap.i ? Math.sin(zaman * 40) * 5 * Math.max(0, st.bekle - 0.6) : 0;
      ctx.save(); ctx.translate(sall, 0);
      dugme(ctx, b, d.secenekler[i], renk, !st.cevap && i === st.sec, 26);
      if (st.cevap && i === d.dogru && !st.cevap.ok && d.trler) {
        yazi(ctx, d.trler[i], b.x + b.w / 2, b.y - 14, 18, "#1E8C3A", "center", true, b.w);
      }
      ctx.restore();
    }
  }

  function cizHarf(ctx) {
    var px = KX, py = 34, pw = KW, ph = 362;
    panel(ctx, px, py, pw, ph, "#C0392B");
    yazi(ctx, "Spell the word · Kelimeyi diz", px + pw / 2, py + 31, 24, "#fff", "center", true, pw - 40);
    var cy = 125;
    if (d.emoji) {
      emoji(ctx, d.emoji, px + pw / 2 - 90, cy, 60);
      yazi(ctx, d.tr, px + pw / 2 + 10, cy, 34, KONTUR, "left", true, 260);
    } else {
      yazi(ctx, d.tr, px + pw / 2, cy, 40, KONTUR, "center", true, pw - 80);
    }
    // boş kutular
    var n = st.hedef.length, kw = 56, kg = 10, tw = n * kw + (n - 1) * kg, kx = px + (pw - tw) / 2, ky = 172;
    for (var i = 0; i < n; i++) {
      var dolu = i < st.girilen.length;
      kutu(ctx, kx + i * (kw + kg), ky, kw, 64, 10, dolu ? (st.bitti ? "#C9F2D2" : "#FFFFFF") : "#ECE6D6", i === st.girilen.length && !st.bitti ? "#FF9F1C" : KONTUR, i === st.girilen.length && !st.bitti ? 4 : 3);
      if (dolu) yazi(ctx, st.girilen.charAt(i), kx + i * (kw + kg) + kw / 2, ky + 33, 34, KONTUR);
    }
    // harf düğmeleri
    var m = d.harfler.length, bg = 8, bw = Math.min(64, (pw - 40 - bg * (m - 1)) / m), btw = m * bw + (m - 1) * bg;
    var bx = px + (pw - btw) / 2, by = 290;
    B.harf = [];
    for (var j = 0; j < m; j++) {
      var b = { x: bx + j * (bw + bg), y: by, w: bw, h: 76 };
      B.harf.push(b);
      var sal = st.sal[j] > 0 ? Math.sin(st.sal[j] * 60) * 7 : 0;
      ctx.save(); ctx.translate(sal, 0);
      if (st.kul[j]) { kutu(ctx, b.x, b.y + 5, b.w, b.h - 5, 14, "#D8D3C4", "#B9B3A3", 2); }
      else dugme(ctx, b, d.harfler[j], st.sal[j] > 0 ? "#D9372B" : "#F08A24", j === st.sec && !st.bitti, 32);
      ctx.restore();
    }
    if (st.bitti) yazi(ctx, "✔ " + d.en + "!", px + pw / 2, 262, 24, "#1E8C3A");
    B.ses = null;
  }

  function cizDukkan(ctx) {
    var px = KX, py = 34, pw = KW, ph = 366;
    panel(ctx, px, py, pw, ph, "#2E9E3A");
    yazi(ctx, "SHOP 🔑 · Dükkân", px + 22, py + 31, 24, "#fff", "left", true, 300);
    // altın göstergesi
    kutu(ctx, px + pw - 168, py + 14, 148, 34, 12, "#FFF1C2", KONTUR, 2);
    yazi(ctx, "🪙 " + altinNe() + " gold", px + pw - 94, py + 32, 22, "#7A5A00", "center", true, 136);
    // mesaj satırı
    var m = st.mesaj || {};
    var kotu = m.en === "You need more gold." || /^SOLD/.test(m.en || "");
    yazi(ctx, m.en || "", px + pw / 2, py + 72, 24, kotu ? "#C0392B" : KONTUR, "center", true, pw - 40);
    yazi(ctx, m.tr || "", px + pw / 2, py + 98, 18, "#5A5F7A", "center", false, pw - 40);
    // Nane
    KS.cizNane(ctx, px + 92, py + ph - 20, 0.95, zaman);
    yazi(ctx, "Nane", px + 92, py + ph - 8, 16, "#2E6B2F");
    // ürünler
    B.urun = [];
    var ux = px + 186, uw = 288, uy = py + 118, uh = 56, ug = 4;
    d.urunler.forEach(function (u, i) {
      var b = { x: ux, y: uy + i * (uh + ug), w: uw, h: uh };
      B.urun.push(b);
      var secili = i === st.sec;
      kutu(ctx, b.x, b.y, b.w, b.h, 12, u.satildi ? "#E4E0D4" : (secili ? "#FFF3C4" : "#FFFFFF"), secili ? "#FF9F1C" : KONTUR, secili ? 5 : 2);
      if (u.renk) { ctx.fillStyle = u.renk; ctx.beginPath(); ctx.arc(b.x + 30, b.y + uh / 2, 21, 0, TAU); ctx.fill(); }
      emoji(ctx, u.ikon || "❔", b.x + 30, b.y + uh / 2, 30);
      yazi(ctx, u.en, b.x + 58, b.y + 19, 22, u.satildi ? "#8A8FA8" : KONTUR, "left", true, 150);
      if (u.satildi) {
        ctx.save(); ctx.translate(b.x + b.w - 50, b.y + uh / 2); ctx.rotate(-0.15);
        kutu(ctx, -40, -15, 80, 30, 6, "#D9372B", "#7A1A12", 2); yazi(ctx, "SOLD", 0, 1, 20, "#fff"); ctx.restore();
      } else {
        yazi(ctx, u.fiyatEn || (u.fiyat + ""), b.x + 58, b.y + 41, 17, "#7A5A00", "left", true, 220);
      }
    });
    // düğmeler
    var dx = px + pw - 170, dw = 150;
    B.al = { x: dx, y: uy, w: dw, h: 76 };
    B.bilgi = { x: dx, y: uy + 80, w: dw, h: 76 };
    B.cik = { x: dx, y: uy + 160, w: dw, h: 76 };
    dugme(ctx, B.al, "BUY · Satın al", "#22A447", false, 22);
    dugme(ctx, B.bilgi, "INFO · Bilgi", "#2F6FD6", false, 22);
    dugme(ctx, B.cik, "EXIT · Çık ⬇", "#8A5A3B", false, 22);
  }

  function cizRehber(ctx) {
    var x = KX, y = 68, w = KW, h = 150; // üstte (HUD altında): alttaki dokunmatik düğmeler örtmesin
    B.kutu = { x: x, y: y, w: w, h: h };
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.35)"; yol(ctx, x + 5, y + 6, w, h, 20); ctx.fill();
    kutu(ctx, x, y, w, h, 20, "rgba(22,28,58,0.95)", "#FFD84A", 4);
    // portre
    var g = ctx.createRadialGradient(x + 66, y + 75, 6, x + 66, y + 75, 58);
    g.addColorStop(0, "#3A3F78"); g.addColorStop(1, "#1A1F44");
    kutu(ctx, x + 12, y + 14, 108, 122, 16, g, "#FFD84A", 2);
    KS.cizIsil(ctx, x + 66, y + 72, 1.35, zaman);
    yazi(ctx, "Işıl", x + 66, y + 124, 16, "#FFE680");
    ctx.restore();
    var s = d.satirlar[st.i] || { en: "", tr: "" };
    var tx = x + 136, tw = w - 150;
    yazi(ctx, s.en, tx, y + 32, 28, "#FFFFFF", "left", true, tw);
    yazi(ctx, s.tr, tx, y + 66, 22, "#BFD3FF", "left", false, tw);
    if (d.satirlar.length > 1) yazi(ctx, (st.i + 1) + "/" + d.satirlar.length, tx, y + 110, 18, "#8C96C8", "left", true);
    B.tamam = { x: x + w - 340, y: y + 82, w: 160, h: 64 };
    B.gec = { x: x + w - 170, y: y + 82, w: 160, h: 64 };
    dugme(ctx, B.tamam, "OK · Tamam", "#22A447", st.sec === 0, 22);
    dugme(ctx, B.gec, "SKIP · Geç", "#6B7190", st.sec === 1, 22);
  }

  K.draw = function (ctx) {
    if (!K.acik || !d) return;
    ctx.save();
    if (tur !== "rehber") { ctx.fillStyle = "rgba(10,12,30,0.45)"; ctx.fillRect(0, 0, 960, 540); }
    if (tur === "secim") cizSecim(ctx);
    else if (tur === "harf") cizHarf(ctx);
    else if (tur === "dukkan") cizDukkan(ctx);
    else if (tur === "rehber") cizRehber(ctx);
    ctx.restore();
  };

  // test ve hata ayıklama için: açık kartın türü ve durumu
  K.tur = function () { return K.acik ? tur : null; };
  K.durum = function () { return st; };

  KS.Kart = K;
  window.KardesSoru = KS;
})();
