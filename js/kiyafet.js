// Kıyafetler (Kiyafet): 4. sınıf karakterine takılan şapka, gözlük, atkı, pelerin, çanta ve botlar.
// Yalnız çizimdir: fizik, oyuncu kutusu ve kurallar değişmez. Çizim, entities.js içindeki giy() kancalarından
// karakterin yerel koordinatlarıyla çağrılır (ayak tabanı y = 0, yüz +x yönünde); ezilme, yön, dans ve büyüme
// kendiliğinden gelir. Hareket p.vx / p.vy / p.anim'den hesaplanır (Date / Math.random yok).
// Seçim bellektedir; player.kiyafet boşsa hiçbir şey çizilmez. entities.js'ten sonra yüklenir.
// Global: window.Kiyafet
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var KOSU = (window.CONFIG && window.CONFIG.RUN_SPEED) || 220;
  var KONTUR = "#1B1B24";

  // yildiz: açılması için gereken toplam yıldız; sıra katalog sırasıdır
  var KATALOG = [
    { id: "cap", yuva: "bas", en: "cap", tr: "kasket", yildiz: 3 },
    { id: "scarf", yuva: "boyun", en: "scarf", tr: "atkı", yildiz: 6 },
    { id: "cat", yuva: "hayvan", en: "cat", tr: "kedi", yildiz: 10 },
    { id: "glasses", yuva: "yuz", en: "glasses", tr: "gözlük", yildiz: 14 },
    { id: "backpack", yuva: "sirt", en: "backpack", tr: "sırt çantası", yildiz: 18 },
    { id: "dog", yuva: "hayvan", en: "dog", tr: "köpek", yildiz: 23 },
    { id: "hat", yuva: "bas", en: "hat", tr: "şapka", yildiz: 28 },
    { id: "crown", yuva: "bas", en: "crown", tr: "taç", yildiz: 34 },
    { id: "rabbit", yuva: "hayvan", en: "rabbit", tr: "tavşan", yildiz: 40 },
    { id: "boots", yuva: "ayak", en: "boots", tr: "bot", yildiz: 46 },
    { id: "cape", yuva: "sirt", en: "cape", tr: "pelerin", yildiz: 52 },
    { id: "parrot", yuva: "hayvan", en: "parrot", tr: "papağan", yildiz: 60 },
    { id: "wizard-hat", yuva: "bas", en: "wizard hat", tr: "sihirbaz şapkası", yildiz: 68 },
    { id: "golden-cape", yuva: "sirt", en: "golden cape", tr: "altın pelerin", yildiz: 75 }
  ];
  var YUVALAR = ["bas", "yuz", "boyun", "sirt", "ayak", "hayvan"];
  var secim = {};

  function bul(id) {
    for (var i = 0; i < KATALOG.length; i++) if (KATALOG[i].id === id) return KATALOG[i];
    return null;
  }

  // Geçerli alanların kopyası: yuva tanınmalı, eşya o yuvanın olmalı
  function temiz(s, hayvansiz) {
    var o = {};
    YUVALAR.forEach(function (y) {
      var e = s && typeof s === "object" ? bul(s[y]) : null;
      if (e && e.yuva === y && !(hayvansiz && y === "hayvan")) o[y] = e.id;
    });
    return o;
  }

  // Eşya bu toplam yıldızla açık mı
  function acik(id, yildiz) {
    var e = bul(id);
    return !!e && yildiz >= e.yildiz;
  }
  // Seçimin kopyası: kilitli ve geçersiz eşyalar atılır
  function suz(s, yildiz) {
    var o = temiz(s);
    Object.keys(o).forEach(function (y) { if (!acik(o[y], yildiz)) delete o[y]; });
    return o;
  }
  // Toplam yıldız once'den sonra'ya çıkınca açılan eşyalar (katalog sırasıyla)
  function yeniler(once, sonra) {
    return KATALOG.filter(function (e) { return once < e.yildiz && e.yildiz <= sonra; });
  }

  function tak(id) {
    var e = bul(id);
    if (!e) return false;
    secim[e.yuva] = e.id;
    return true;
  }

  function giydir(player, s) {
    if (!player) return;
    var o = temiz(s, true);
    player.kiyafet = Object.keys(o).length ? o : null;
  }

  // ------------------------------------------------------------------
  // Çizim yardımcıları
  // ------------------------------------------------------------------
  function boya(ctx, renk, kalin) { // doldur + koyu kontur
    ctx.fillStyle = renk; ctx.fill();
    ctx.strokeStyle = KONTUR; ctx.lineWidth = kalin || 1.6; ctx.stroke();
  }
  function cizgi(ctx, renk, kalin) { ctx.strokeStyle = renk; ctx.lineWidth = kalin; ctx.stroke(); }
  function elips(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function yol(ctx, n, kapali) { // [x, y] = çizgi, [kx, ky, x, y] = eğri
    ctx.beginPath();
    ctx.moveTo(n[0][0], n[0][1]);
    for (var i = 1; i < n.length; i++) {
      if (n[i].length === 4) ctx.quadraticCurveTo(n[i][0], n[i][1], n[i][2], n[i][3]);
      else ctx.lineTo(n[i][0], n[i][1]);
    }
    if (kapali !== false) ctx.closePath();
  }
  function yildiz(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    ctx.closePath();
  }

  // Kumaşın hali: hiz 0..1 (geriye savrulma), dalga (uç salınımı), kalk (düşerken yukarı kalkma)
  function kumas(p) {
    var hiz = Math.min(1, Math.abs(p.vx || 0) / KOSU), an = p.anim || 0;
    if (p.climbing) return { hiz: 0, dalga: Math.sin((p.climbT || 0) * 8) * 1.5, kalk: 0 };
    return {
      hiz: hiz,
      dalga: Math.sin(an * (3 + (hiz > 0.1 ? 9 : 0))) * (0.6 + hiz * 1.8),
      kalk: p.onGround ? 0 : Math.max(-0.4, Math.min(1, (p.vy || 0) / 500))
    };
  }

  // ------------------------------------------------------------------
  // Baş: başlangıç noktası şapkanın alına oturduğu çizginin ortası, ön taraf +x
  // ------------------------------------------------------------------
  var BAS = {
    cap: function (ctx, p, arka) {
      if (arka) { // arkadan: ayar kayışı ve açıklığı
        yol(ctx, [[-13.2, 2], [-14, -13.4, 0, -13.6], [14, -13.4, 13.2, 2], [0, 5, -13.2, 2]]); boya(ctx, "#2F7DE1");
        yol(ctx, [[-5, 3.2], [-4.5, -3, 0, -3], [4.5, -3, 5, 3.2]], false); cizgi(ctx, KONTUR, 1.4);
      } else {
        yol(ctx, [[-13.4, 1], [-14, -13.4, -0.5, -13.6], [13, -13.4, 13, 0.6], [0, -1.6, -13.4, 1]]); boya(ctx, "#2F7DE1");
        yol(ctx, [[0.5, -13], [12.4, -12, 12.4, -0.2], [7, -1.2, 1.6, -0.9], [3.2, -8, 0.5, -13]]); // beyaz ön parça
        ctx.fillStyle = "#FFFFFF"; ctx.fill();
        yol(ctx, [[-13.4, 1], [-14, -13.4, -0.5, -13.6], [13, -13.4, 13, 0.6]], false); cizgi(ctx, KONTUR, 1.6);
        yol(ctx, [[3, -0.6], [14, -3.6, 23, 1.4], [24.6, 4, 21.4, 3.9], [13, 0.4, 3.4, 2], [1.6, 1, 3, -0.6]]); boya(ctx, "#1F5DB5");
      }
      elips(ctx, -0.5, -13.8, 2, 1.4); boya(ctx, "#1F5DB5", 1.2);
    },
    hat: function (ctx) {
      yol(ctx, [[-12.6, 0], [-12.4, -15, -8, -15.6], [0, -17.4, 8, -15.6], [12.4, -15, 12.6, 0]]); boya(ctx, "#F0CD84");
      yol(ctx, [[-12.5, -5.6], [0, -2.6, 12.5, -5.6], [12.7, 0.5], [-12.7, 0.5]]); // kurdele
      ctx.fillStyle = "#1FA39A"; ctx.fill();
      yol(ctx, [[-12.6, 0], [-12.4, -15, -8, -15.6], [0, -17.4, 8, -15.6], [12.4, -15, 12.6, 0]], false); cizgi(ctx, KONTUR, 1.6);
      yol(ctx, [[-21, -1.6], [-13, -1, -12.4, -1.8], [0, 1.4, 12.4, -1.8], [13, -1, 21, -1.6], [23, 0.6, 18, 2], [0, 5.6, -18, 2], [-23, 0.6, -21, -1.6]]);
      boya(ctx, "#F0CD84");
    },
    crown: function (ctx) {
      yol(ctx, [[-12.6, -1.5], [-14.6, -12], [-10, -8], [-7.2, -13.6], [-3.4, -8], [0, -15], [3.4, -8], [7.2, -13.6], [10, -8], [14.6, -12], [12.6, -1.5], [0, 2.4, -12.6, -1.5]]);
      boya(ctx, "#FFC92B", 1.7);
      yol(ctx, [[-12.4, -4.2], [0, -0.6, 12.4, -4.2]], false); cizgi(ctx, "#D98E04", 1.2);
      [[-14.6, -12.4, "#FFF3B8"], [-7.2, -14, "#FFF3B8"], [0, -15.6, "#FF5D73"], [7.2, -14, "#FFF3B8"], [14.6, -12.4, "#FFF3B8"]].forEach(function (t) {
        elips(ctx, t[0], t[1], 1.8, 1.8); boya(ctx, t[2], 1.1);
      });
      elips(ctx, 0.4, -4.8, 2.1, 2.1); boya(ctx, "#E5304F", 1);
      elips(ctx, -7, -5, 1.4, 1.4); ctx.fillStyle = "#2F9BE8"; ctx.fill();
      elips(ctx, 7.6, -5, 1.4, 1.4); ctx.fillStyle = "#2F9BE8"; ctx.fill();
    },
    "wizard-hat": function (ctx) {
      // ucu geriye kıvrık uzun külah
      yol(ctx, [[-12.8, 0], [-8, -14, -5.6, -24], [-6.4, -29, -14.6, -29.4], [-8, -35.4, 0, -31.4], [5, -28, 12.8, 0]]); boya(ctx, "#6A3FC8", 1.7);
      yol(ctx, [[-12.6, -0.5], [-11.2, -5], [0, -1.6, 11.6, -5], [12.7, -0.5]]); ctx.fillStyle = "#FFC92B"; ctx.fill();
      yol(ctx, [[-11.2, -5], [0, -1.6, 11.6, -5]], false); cizgi(ctx, KONTUR, 1.1);
      yildiz(ctx, 2.6, -11.6, 4.4); ctx.fillStyle = "#FFE14D"; ctx.fill();
      yildiz(ctx, -4.4, -17, 2.4); ctx.fill();
      yildiz(ctx, 1, -23, 2.4); ctx.fill();
      yol(ctx, [[-21, -1], [-13, -0.8, -12.6, -1.6], [0, 1.6, 12.6, -1.6], [13, -0.8, 21, -1], [23, 1.2, 18, 2.4], [0, 6, -18, 2.4], [-23, 1.2, -21, -1]]);
      boya(ctx, "#5630AB");
    }
  };
  // Alın çizgisinin yeri ve ölçek; tepe: en üst noktanın bu çizgiden yüksekliği (etiket payı)
  var BAS_YER = { insan: { x: 0, y: -45, kx: 1, ky: 1 }, kus: { x: 1.2, y: -28.2, kx: 0.9, ky: 0.92 } };
  var TEPE = { cap: 15.5, hat: 19, crown: 18.5, "wizard-hat": 36 };
  var ETIKET_ALT = { insan: 56, kus: 38 }; // ad etiketi okunun ayak tabanından yüksekliği (drawTag)

  function ciz_bas(ctx, p, id, govde, x, y, arka) {
    var b = BAS_YER[govde];
    ctx.translate(b.x + x, b.y + y - (id === "hat" || id === "wizard-hat" ? 1.5 : 0)); // geniş kenar gözü örtmesin
    ctx.scale(b.kx, b.ky);
    BAS[id](ctx, p, arka);
  }

  // ------------------------------------------------------------------
  // Yüz, boyun, ayak
  // ------------------------------------------------------------------
  function ciz_gozluk(ctx, govde) {
    var g = govde === "kus"
      ? { a: [2, -21, 6.1, 7], b: [12, -20.5, 4.5, 6.2], sap: [[-4.2, -22], [-13, -23.5]] }
      : { a: [-2.2, -38.6, 4.3, 4.3], b: [7, -38.6, 4, 4.3], sap: [[-6.4, -39], [-11, -39.6]] };
    var kalin = govde === "kus" ? 2 : 1.7;
    yol(ctx, g.sap, false); cizgi(ctx, "#D81E5B", kalin + 0.2);
    [g.a, g.b].forEach(function (c) {
      elips(ctx, c[0], c[1], c[2], c[3]);
      ctx.fillStyle = "rgba(205,240,255,0.22)"; ctx.fill();
      cizgi(ctx, "#D81E5B", kalin);
    });
  }

  function atkiUcu(ctx, x0, y0, x1, y1, en) { // çizgili uç: (x0,y0)'dan (x1,y1)'e, en genişliğinde
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L * en / 2, ny = dx / L * en / 2;
    function nokta(t, s) { return [x0 + dx * t + nx * s, y0 + dy * t + ny * s]; }
    yol(ctx, [nokta(0, 1), nokta(1, 1), nokta(1, -1), nokta(0, -1)]); boya(ctx, "#FF8A2B");
    [0.35, 0.72].forEach(function (t) {
      yol(ctx, [nokta(t, 0.8), nokta(t, -0.8)], false); cizgi(ctx, "#FFFFFF", 1.8);
    });
  }
  function ciz_atki(ctx, p, govde, arka) {
    var k = kumas(p), kus = govde === "kus";
    var ux = -k.hiz * 6 - k.dalga * 0.5, uy = -k.hiz * 6 - k.kalk * 8 + k.dalga;
    ctx.lineCap = "butt";
    if (arka) {
      yol(ctx, [[-9, -27], [0, -23.5, 9, -27], [9.6, -22.5], [0, -18, -9.6, -22.5]]); boya(ctx, "#FF8A2B");
      atkiUcu(ctx, -3, -21, -4 + k.dalga * 0.4, -9, 5.4);
    } else if (kus) {
      atkiUcu(ctx, -13, -11, -23 + ux * 0.6, -6 + uy, 5);               // sırtta uçuşan uç
      yol(ctx, [[-15.4, -13.6], [1, -5, 15, -11.6], [14.6, -7, 11.6, -5.6], [0, -0.6, -13.6, -8.6], [-15.4, -10, -15.4, -13.6]]); boya(ctx, "#FF8A2B");
      [[[-7.5, -9.6], [-8.6, -6.4]], [[0, -7.4], [-0.2, -4]], [[7.5, -7.9], [8.6, -5]]].forEach(function (c) { yol(ctx, c, false); cizgi(ctx, "#FFFFFF", 1.8); });
    } else {
      atkiUcu(ctx, -8, -24, -18 + ux, -17 + uy, 5);
      atkiUcu(ctx, 3.6, -22, 4.4 + k.dalga * 0.4, -10.5, 5.6);
      yol(ctx, [[-10, -27.5], [0, -22.6, 10, -27.5], [11, -24, 9.4, -22.2], [0, -17.6, -9.4, -22.2], [-11, -24, -10, -27.5]]); boya(ctx, "#FF8A2B");
      [[[-5.4, -25], [-6, -21.4]], [[0.2, -24], [0, -20.6]], [[5.6, -25], [6.2, -21.4]]].forEach(function (c) { yol(ctx, c, false); cizgi(ctx, "#FFFFFF", 1.8); });
    }
  }

  function ciz_bot(ctx, govde, x, y) { // (x, y): ayak tabanının ortası
    ctx.translate(x, y);
    if (govde === "kus") ctx.scale(0.92, 0.8);
    yol(ctx, [[-3.8, -9.6], [3.4, -9.6], [3.6, -5.2], [7.6, -4.8, 7.6, -1], [7.6, 0.2], [-3.8, 0.2]]); boya(ctx, "#E23B3B", 1.4);
    yol(ctx, [[-4, -0.4], [7.6, -0.4]], false); cizgi(ctx, "#5E1420", 1.6); // taban
    yol(ctx, [[-4.4, -9.4], [4, -9.4]], false); cizgi(ctx, KONTUR, 3.6);
    yol(ctx, [[-3.6, -9.4], [3.2, -9.4]], false); cizgi(ctx, "#FFD9D2", 1.8); // ağız kıvrımı
  }

  // ------------------------------------------------------------------
  // Sırt: pelerinler ve çanta (sirtArka gövdenin arkasında, sirtOn önünde)
  // ------------------------------------------------------------------
  var PELERIN = {
    cape: { renk: "#D92B3A", golge: "#A3172A", kenar: null },
    "golden-cape": { renk: "#FFC21A", golge: "#E08A00", kenar: "#FFFFFF" }
  };
  function ciz_pelerin(ctx, p, id, govde, arka) {
    var r = PELERIN[id], k = kumas(p), kus = govde === "kus";
    if (arka) { // sırt görünüşü: omuzdan dize, iki yana hafif açık
      var d = k.dalga;
      yol(ctx, [[-8, -26.5], [0, -24.5, 8, -26.5], [12, -16, 14 + d, -4.5], [7 + d, -1.5, 4.6 + d, -4.5], [d, -1.5, -4.6 + d, -4.5], [-7 + d, -1.5, -14 + d, -4.5], [-12, -16, -8, -26.5]]);
      boya(ctx, r.renk);
      yol(ctx, [[-4, -18], [-6, -10, -5 + d, -6]], false); cizgi(ctx, r.golge, 1.4);
      yol(ctx, [[4, -18], [6, -10, 5 + d, -6]], false); cizgi(ctx, r.golge, 1.4);
      if (r.kenar) {
        yol(ctx, [[-13 + d, -5.5], [d, -2.5, 13 + d, -5.5]], false); cizgi(ctx, KONTUR, 4.6); cizgi(ctx, r.kenar, 2.6);
        yildiz(ctx, 0, -14.5, 5); boya(ctx, "#FFFFFF", 1.2);
      }
      return;
    }
    // Yandan: omuzdan geriye; koşunca savrulur, düşerken etek kalkar
    var ox = kus ? -6 : -5, oy = kus ? -27 : -25.5;
    var ex = (kus ? -25 : -19) - k.hiz * 9, ey = (kus ? -3.5 : -3) - k.hiz * 7 - Math.max(0, k.kalk) * 9 + k.dalga;
    var onx = kus ? 2 : 10.5, ony = (kus ? -3.5 : -4) - k.hiz * 2;
    var mx = (ex + onx) / 2, my = (ey + ony) / 2;
    yol(ctx, [[kus ? 2 : 8, oy], [onx + 1, (oy + ony) / 2, onx, ony], [(mx + onx) / 2, my + 4 - k.dalga, mx, my], [(mx + ex) / 2, my + 4 + k.dalga, ex, ey], [(ox + ex) / 2 - (kus ? 8 : 5), oy + (kus ? 4 : 7) - k.hiz * 2 + k.dalga, ox - 2, oy]]);
    boya(ctx, r.renk, 1.7);
    yol(ctx, [[ox - 4, oy + 5], [ox - 8 - k.hiz * 4, oy + 12, ex * 0.72 + mx * 0.28, ey * 0.72 + my * 0.28 - 2]], false); cizgi(ctx, r.golge, 1.5);
    if (r.kenar) { // altın pelerin: beyaz kürk etek ve pırıltı
      yol(ctx, [[onx, ony], [(mx + onx) / 2, my + 4 - k.dalga, mx, my], [(mx + ex) / 2, my + 4 + k.dalga, ex, ey]], false);
      cizgi(ctx, KONTUR, 5.4); cizgi(ctx, r.kenar, 3);
      var t = (p.anim || 0) * 2.2;
      [[0.35, 0], [0.75, 2.1]].forEach(function (s) {
        var q = 0.5 + 0.5 * Math.sin(t + s[1]);
        yildiz(ctx, ox + (ex - ox) * s[0] - 3, oy + (ey - oy) * s[0] + 1, 1.8 + q * 1.8); ctx.fillStyle = "#FFFFFF"; ctx.fill();
      });
    }
  }
  function ciz_pelerinOn(ctx, id, govde) { // yaka ve toka
    var r = PELERIN[id];
    if (govde === "kus") {
      yol(ctx, [[-13.8, -18.5], [-9, -9, 5, -7.4]], false); cizgi(ctx, KONTUR, 5.2); cizgi(ctx, r.kenar || r.renk, 2.8);
      elips(ctx, 6, -7, 2.8, 2.8); boya(ctx, r.kenar ? "#E5304F" : "#FFC92B", 1.3);
    } else {
      yol(ctx, [[-8.4, -25.4], [0, -19, 8.4, -25.4]], false); cizgi(ctx, KONTUR, 5); cizgi(ctx, r.kenar || r.renk, 2.8);
      elips(ctx, 0.4, -20.6, 2.5, 2.5); boya(ctx, r.kenar ? "#E5304F" : "#FFC92B", 1.2);
    }
  }

  function kutu(ctx, x, y, w, h, r) {
    yol(ctx, [[x + r, y], [x + w - r, y], [x + w, y, x + w, y + r], [x + w, y + h - r], [x + w, y + h, x + w - r, y + h], [x + r, y + h], [x, y + h, x, y + h - r], [x, y + r], [x, y, x + r, y]]);
  }
  function ciz_canta(ctx, p, govde, arka) {
    var k = kumas(p), kus = govde === "kus", zip = k.dalga * k.hiz * 0.4;
    if (arka) {
      yol(ctx, [[-3, -25], [0, -29, 3, -25]], false); cizgi(ctx, KONTUR, 2);
      kutu(ctx, -10, -26, 20, 20, 5); boya(ctx, "#3D7BE8");
      kutu(ctx, -7, -15, 14, 8, 2.5); boya(ctx, "#FFC92B", 1.3);
      yol(ctx, [[-8.6, -18.4], [0, -16.6, 8.6, -18.4]], false); cizgi(ctx, KONTUR, 1.2);
      return;
    }
    var x = kus ? -24.5 : -19, y = (kus ? -28 : -28.5) + zip;
    yol(ctx, [[x + 7, y + 1], [x + 9, y - 4, x + 12, y + 1]], false); cizgi(ctx, KONTUR, 2); // tutma yeri
    kutu(ctx, x, y, 17, 21.5, 6); boya(ctx, "#3D7BE8");
    kutu(ctx, x - 2.4, y + 10, 8, 9, 2.6); boya(ctx, "#FFC92B", 1.4);                    // dış cep
    yol(ctx, [[x + 1, y + 7], [x + 14, y + 7]], false); cizgi(ctx, KONTUR, 1.2);
  }
  function ciz_aski(ctx, govde) {
    var n = govde === "kus" ? [[[-9.6, -25.6], [0.5, -14, -7.6, -5.4]]] : [[[-5, -25], [-4.2, -11]], [[4.6, -25], [4, -11]]];
    n.forEach(function (a) { yol(ctx, a, false); cizgi(ctx, KONTUR, 4.6); cizgi(ctx, "#3D7BE8", 2.4); });
  }

  // parca: sirtArka | ayak | sirtOn | boyun | yuz | bas; govde: insan | kus; arka: arkadan görünüş (tırmanma)
  var hataYazildi = false;
  function ciz(ctx, p, parca, govde, x, y, arka) {
    var k = p && p.kiyafet;
    if (!k) return;
    var id = k[parca === "sirtArka" || parca === "sirtOn" ? "sirt" : parca];
    if (!id) return;
    // Çizimler kendi içinde save / restore yapmaz: hata olsa da tek restore yeter
    ctx.save();
    try {
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      x = x || 0; y = y || 0;
      if (parca === "bas") ciz_bas(ctx, p, id, govde, x, y, arka);
      else if (parca === "ayak") ciz_bot(ctx, govde, x, y);
      else {
        ctx.translate(x, y);
        if (parca === "yuz") ciz_gozluk(ctx, govde);
        else if (parca === "boyun") ciz_atki(ctx, p, govde, arka);
        else if (parca === "sirtArka") { if (id === "backpack") ciz_canta(ctx, p, govde, arka); else ciz_pelerin(ctx, p, id, govde, arka); }
        else if (parca === "sirtOn") { if (id === "backpack") ciz_aski(ctx, govde); else ciz_pelerinOn(ctx, id, govde); }
      }
    } catch (e) { // kıyafet çizilemezse karakter yine çizilir; hata bir kez yazılır
      if (!hataYazildi) { hataYazildi = true; console.error("kiyafet.js:", e); }
    }
    ctx.restore();
    ctx.beginPath();
  }

  // Ad etiketinin yukarı kayması (px): yüksek şapka etiketin altında kalmasın
  function etiketPay(p) {
    var id = p && p.kiyafet && p.kiyafet.bas;
    if (!id || !TEPE[id] || (p.avatar && p.avatar.pixels)) return 0;
    var g = p.avatar ? "insan" : "kus", b = BAS_YER[g];
    return Math.max(0, Math.ceil(TEPE[id] * b.ky - b.y + 2 - ETIKET_ALT[g]));
  }

  window.Kiyafet = {
    KATALOG: KATALOG,
    YUVALAR: YUVALAR,
    bul: bul,
    acik: acik,
    suz: suz,
    yeniler: yeniler,
    tak: tak,
    cikar: function (yuva) { delete secim[yuva]; },
    sec: function (s) { secim = temiz(s); },
    secili: function () { return temiz(secim); },
    giydir: giydir,
    ciz: ciz,
    etiketPay: etiketPay
  };
})();
