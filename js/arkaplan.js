// Bölüm manzaraları: 4. sınıf bölümlerinde level.bg alanına göre özel arka plan (orman, şehir, bulut, deniz, çöl, kar,
// gün batımı, gece). World.prototype.drawBackground sarmalanır; bg yoksa (5. sınıf) eski çizim aynen çalışır.
// Durağan katmanlar sahne başına bir kez ekran dışı canvas'a çizilir, her karede drawImage ile döşenir.
// entities.js'ten sonra yüklenir. Global: window.Arkaplan
(function () {
  "use strict";
  var C = window.CONFIG;
  var World = window.World;
  if (!C || !World || !World.prototype.drawBackground) return;

  var W = C.WIDTH, H = C.HEIGHT;
  var TW = W;              // yatay döşeme genişliği (katmanlar bu genişlikte kesintisiz tekrarlanır)
  var SKYUP = 260;         // gökyüzü geçişinin ekran üstünden ne kadar yukarı uzandığı (px)
  var FP = 1600;           // yüzen süslerin (bulut, ada, kuş) yatay dönem uzunluğu
  var TAU = Math.PI * 2;

  var baseDrawBackground = World.prototype.drawBackground;

  // --- Yardımcılar ---
  function mod(a, n) { return ((a % n) + n) % n; }

  // Tohumlu (deterministik) rastgele üretici: aynı sahne her açılışta aynı görünür
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a * 1664525 + 1013904223) >>> 0;
      return a / 4294967296;
    };
  }
  function between(R, a, b) { return a + R() * (b - a); }
  function pick(R, list) { return list[Math.floor(R() * list.length) % list.length]; }

  // waves: [[tam tur sayısı, genlik, faz], ...]; tam tur sayısı tamsayı olduğundan TW'de kesintisiz döner
  function waveY(x, base, waves) {
    var y = base;
    for (var i = 0; i < waves.length; i++) y -= Math.sin(TAU * waves[i][0] * x / TW + waves[i][2]) * waves[i][1];
    return y;
  }

  function ridge(g, base, waves, color, bottom) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, bottom);
    for (var x = 0; x <= TW; x += 8) g.lineTo(x, waveY(x, base, waves));
    g.lineTo(TW, bottom);
    g.closePath();
    g.fill();
  }

  // Kenara taşan şekli öbür kenarda da çizer (kesintisiz döşeme)
  function wrapDraw(x, r, fn) {
    fn(x);
    if (x - r < 0) fn(x + TW);
    if (x + r > TW) fn(x - TW);
  }

  function circle(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }

  // Ekran dışı canvas: mantıksal w x h boyutunda, s ölçeğinde
  function makeCanvas(w, h, s, fn) {
    var cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w * s));
    cv.height = Math.max(1, Math.ceil(h * s));
    var g = cv.getContext("2d");
    g.scale(s, s);
    fn(g);
    return { cv: cv, w: w, h: h };
  }

  // --- Çizim parçaları (yalnız önbellek kurulurken çağrılır) ---
  function roundTree(g, x, gy, h, crown, trunk, light) {
    g.fillStyle = trunk;
    g.fillRect(x - h * 0.06, gy - h * 0.45, h * 0.12, h * 0.45 + 2);
    g.fillStyle = crown;
    g.beginPath();
    circle(g, x, gy - h * 0.68, h * 0.28);
    circle(g, x - h * 0.19, gy - h * 0.5, h * 0.21);
    circle(g, x + h * 0.19, gy - h * 0.52, h * 0.22);
    g.fill();
    if (light) {
      g.fillStyle = light;
      g.beginPath();
      circle(g, x - h * 0.08, gy - h * 0.76, h * 0.12);
      g.fill();
    }
  }

  function pine(g, x, gy, h, col, trunk, snow) {
    g.fillStyle = trunk;
    g.fillRect(x - h * 0.05, gy - h * 0.18, h * 0.1, h * 0.18 + 2);
    for (var i = 0; i < 3; i++) {
      var ty = gy - h * (0.15 + i * 0.27), w = h * (0.36 - i * 0.08), th = h * 0.42;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x - w, ty); g.lineTo(x, ty - th); g.lineTo(x + w, ty);
      g.closePath(); g.fill();
      if (snow) {
        g.fillStyle = snow;
        g.beginPath();
        g.moveTo(x - w * 0.42, ty - th * 0.58);
        g.lineTo(x, ty - th);
        g.lineTo(x + w * 0.42, ty - th * 0.58);
        g.lineTo(x + w * 0.15, ty - th * 0.5);
        g.lineTo(x - w * 0.1, ty - th * 0.6);
        g.closePath(); g.fill();
      }
    }
  }

  function cactus(g, x, gy, h, col) {
    g.strokeStyle = col;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = h * 0.2;
    g.beginPath();
    g.moveTo(x, gy + 4); g.lineTo(x, gy - h);
    g.moveTo(x, gy - h * 0.42); g.lineTo(x - h * 0.3, gy - h * 0.42); g.lineTo(x - h * 0.3, gy - h * 0.72);
    g.moveTo(x, gy - h * 0.55); g.lineTo(x + h * 0.28, gy - h * 0.55); g.lineTo(x + h * 0.28, gy - h * 0.86);
    g.stroke();
  }

  // Bina: gövde, pencere ızgarası, çatı süsü
  function building(g, R, x, gy, w, h, col, lit, dark, litRate) {
    g.fillStyle = col;
    g.fillRect(x, gy - h, w, h + 2);
    var roof = Math.floor(R() * 4);
    if (roof === 0) { g.fillRect(x + w * 0.45, gy - h - 22, 2, 22); }                       // anten
    else if (roof === 1) { g.fillRect(x + w * 0.2, gy - h - 12, w * 0.3, 12); }             // su deposu
    else if (roof === 2) { g.fillRect(x + w * 0.15, gy - h - 10, w * 0.7, 10); }            // kademeli çatı
    var ww = 6, wh = 8, gx = 6, gyp = 8;
    var cols = Math.floor((w - 8) / (ww + gx)), rows = Math.floor((h - 12) / (wh + gyp));
    var ox = x + (w - cols * (ww + gx) + gx) / 2;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var on = R() < litRate;
        if (!on && !dark) continue;
        g.fillStyle = on ? lit : dark;
        g.fillRect(ox + c * (ww + gx), gy - h + 10 + r * (wh + gyp), ww, wh);
      }
    }
  }

  function mountain(g, x, gy, w, h, col, cap) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - w / 2, gy);
    g.lineTo(x - w * 0.08, gy - h * 0.96);
    g.lineTo(x, gy - h);
    g.lineTo(x + w * 0.1, gy - h * 0.93);
    g.lineTo(x + w / 2, gy);
    g.closePath(); g.fill();
    if (!cap) return;
    var k = 0.32; // tepenin karlı kısmı
    var ly = gy - h * (1 - k);
    var lx = x - w * 0.5 * k * 1.08, rx = x + w * 0.5 * k * 0.98;
    g.fillStyle = cap;
    g.beginPath();
    g.moveTo(lx, ly);
    g.lineTo(x - w * 0.08, gy - h * 0.96);
    g.lineTo(x, gy - h);
    g.lineTo(x + w * 0.1, gy - h * 0.93);
    g.lineTo(rx, ly);
    g.lineTo(x + w * 0.07, ly - h * 0.06);
    g.lineTo(x, ly + h * 0.02);
    g.lineTo(x - w * 0.07, ly - h * 0.07);
    g.closePath(); g.fill();
  }

  function house(g, x, gy, w, h, wall, roof, win) {
    g.fillStyle = wall;
    g.fillRect(x - w / 2, gy - h, w, h + 2);
    g.fillStyle = roof;
    g.beginPath();
    g.moveTo(x - w / 2 - 4, gy - h); g.lineTo(x, gy - h - h * 0.7); g.lineTo(x + w / 2 + 4, gy - h);
    g.closePath(); g.fill();
    g.fillStyle = win;
    g.fillRect(x - w * 0.3, gy - h * 0.72, w * 0.2, h * 0.3);
    g.fillRect(x + w * 0.1, gy - h * 0.72, w * 0.2, h * 0.3);
  }

  // Bulut kümesi bandı: üst üste yuvarlaklar, altı düz dolgu
  function cloudBank(g, R, base, waves, col, shade, bottom) {
    var pts = [], x;
    for (x = 0; x < TW; x += between(R, 34, 52)) pts.push([x, waveY(x, base, waves), between(R, 26, 46)]);
    var pass = function (color, dy) {
      g.fillStyle = color;
      g.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        wrapDraw(p[0], p[2], function (px) { circle(g, px, p[1] + dy, p[2]); });
      }
      g.fill();
      g.fillRect(0, base + dy, TW, bottom - base);
    };
    pass(shade, 7);
    pass(col, 0);
  }

  // --- Küçük görseller (sprite) ---
  function spriteCloud(s, col, shade) {
    return makeCanvas(180, 84, s, function (g) {
      [[shade, 5], [col, 0]].forEach(function (p) {
        g.fillStyle = p[0];
        g.beginPath();
        g.ellipse(90, 56 + p[1], 72, 20, 0, 0, TAU);
        circle(g, 58, 48 + p[1], 26);
        circle(g, 94, 36 + p[1], 34);
        circle(g, 128, 48 + p[1], 24);
        g.fill();
      });
    });
  }

  function spriteIsland(s) {
    return makeCanvas(150, 124, s, function (g) {
      g.fillStyle = "#C2A88C";
      g.beginPath();
      g.moveTo(18, 52);
      g.quadraticCurveTo(40, 92, 72, 120);
      g.quadraticCurveTo(96, 92, 132, 52);
      g.closePath(); g.fill();
      g.fillStyle = "#AE937A";
      g.fillRect(40, 70, 52, 4);
      g.fillRect(56, 88, 30, 4);
      g.fillStyle = "#A6D896";
      g.beginPath(); g.ellipse(75, 52, 60, 12, 0, 0, TAU); g.fill();
      roundTree(g, 98, 50, 40, "#8DC97F", "#9C8266", "#A9DA9C");
      g.fillStyle = "#FFF3B0";
      g.beginPath(); circle(g, 46, 46, 2.5); circle(g, 58, 48, 2.5); g.fill();
    });
  }

  function spriteBird(s, col) {
    return makeCanvas(24, 12, s, function (g) {
      g.strokeStyle = col; g.lineWidth = 2; g.lineCap = "round";
      g.beginPath();
      g.moveTo(2, 8); g.quadraticCurveTo(7, 2, 12, 8); g.quadraticCurveTo(17, 2, 22, 8);
      g.stroke();
    });
  }

  function spriteSun(s, r, col, glow) {
    var R2 = r * 2.2;
    return makeCanvas(R2 * 2, R2 * 2, s, function (g) {
      var gr = g.createRadialGradient(R2, R2, r * 0.8, R2, R2, R2);
      gr.addColorStop(0, glow);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, R2 * 2, R2 * 2);
      g.fillStyle = col;
      g.beginPath(); circle(g, R2, R2, r); g.fill();
    });
  }

  function spriteMoon(s, r) {
    var R2 = r * 2.4;
    return makeCanvas(R2 * 2, R2 * 2, s, function (g) {
      // Önce hilal, sonra arkasına parıltı (destination-over)
      g.fillStyle = "#FFF4CC";
      g.beginPath(); circle(g, R2, R2, r); g.fill();
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); circle(g, R2 + r * 0.45, R2 - r * 0.25, r * 0.85); g.fill();
      g.globalCompositeOperation = "destination-over";
      var gr = g.createRadialGradient(R2, R2, r * 0.6, R2, R2, R2);
      gr.addColorStop(0, "rgba(255,244,204,0.30)");
      gr.addColorStop(1, "rgba(255,244,204,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, R2 * 2, R2 * 2);
      g.globalCompositeOperation = "source-over";
    });
  }

  function spriteBoat(s) {
    return makeCanvas(64, 64, s, function (g) {
      g.fillStyle = "#8A6B55";
      g.fillRect(31, 10, 2, 40);
      g.fillStyle = "#FFFFFF";
      g.beginPath(); g.moveTo(34, 10); g.lineTo(34, 46); g.lineTo(56, 46); g.closePath(); g.fill();
      g.fillStyle = "#F6D58A";
      g.beginPath(); g.moveTo(30, 16); g.lineTo(30, 46); g.lineTo(14, 46); g.closePath(); g.fill();
      g.fillStyle = "#F3EEE4";
      g.beginPath(); g.moveTo(8, 49); g.lineTo(58, 49); g.lineTo(50, 58); g.lineTo(15, 58); g.closePath(); g.fill();
      g.fillStyle = "#E57E66";
      g.fillRect(11, 51, 44, 3);
    });
  }

  function spriteStars(s, seed) {
    var R = rng(seed);
    return makeCanvas(480, 320, s, function (g) {
      for (var i = 0; i < 46; i++) {
        var x = between(R, 2, 478), y = between(R, 2, 318), r = between(R, 0.6, 1.5);
        g.fillStyle = "rgba(255,255,240," + between(R, 0.45, 0.95).toFixed(2) + ")";
        g.beginPath(); circle(g, x, y, r); g.fill();
      }
    });
  }

  // --- Sahneler ---
  // sky: [[konum 0-1, renk]] (0 = en yüksek gökyüzü, SKYUP/(H+SKYUP) civarı = ekran üstü), sun: güneş/ay,
  // floats: yüzen süsler, steps: katmanlar (strip) ve kare başı efektler (fx) çizim sırasıyla.
  // strip: top = katmanın yerdeki (up=0) ekran üstü, bottom = altında düz renk başlayan y, k/f = yatay/dikey paralaks.
  var SCENES = {
    orman: function (s, R) {
      return {
        sky: [[0, "#7DBBE6"], [0.3, "#A6D7F0"], [1, "#E3F3D6"]],
        sun: { sp: spriteSun(s, 34, "#FFF6C8", "rgba(255,246,200,0.45)"), x: 790, y: 92 },
        floats: [
          { sp: spriteCloud(s, "#FFFFFF", "#E4EEF5"), n: 9, y0: -400, y1: 80, k: 0.15, f: 0.45, drift: 6, sc0: 0.7, sc1: 1.2 },
          { sp: spriteBird(s, "#6B8A7A"), n: 4, y0: 70, y1: 170, k: 0.2, f: 0.4, drift: 22, sc0: 0.8, sc1: 1.1, bob: 2 }
        ],
        steps: [
          { top: 230, bottom: 380, k: 0.1, f: 0.3, fill: "#B4DCBA", draw: function (g) {
            var wv = [[2, 14, 0.5], [5, 6, 1.7]];
            ridge(g, 340, wv, "#B4DCBA", 380);
            g.beginPath();
            for (var x = 0; x < TW; x += 20) {
              var r = between(R, 12, 22), y = waveY(x, 340, wv) - 4;
              wrapDraw(x, r, function (px) { circle(g, px, y, r); });
            }
            g.fill();
          } },
          { top: 250, bottom: 430, k: 0.25, f: 0.4, fill: "#93C99C", draw: function (g) {
            var wv = [[3, 12, 1.1], [7, 5, 0.2]];
            ridge(g, 400, wv, "#93C99C", 430);
            for (var x = 10; x < TW; x += between(R, 30, 50)) {
              var h = between(R, 70, 115), gy = waveY(x, 400, wv) + 4;
              var round = R() < 0.5;
              wrapDraw(x, h * 0.4, function (px) {
                if (round) roundTree(g, px, gy, h, "#84BF8E", "#9F8D72", null);
                else pine(g, px, gy, h, "#7BB888", "#9F8D72", null);
              });
            }
          } },
          { top: 290, bottom: 490, k: 0.4, f: 0.5, fill: "#79B686", draw: function (g) {
            var wv = [[2, 10, 2.3], [5, 4, 0.9]];
            ridge(g, 462, wv, "#79B686", 490);
            for (var x = 40; x < TW; x += between(R, 95, 140)) {
              var h = between(R, 120, 170), gy = waveY(x, 462, wv) + 6;
              wrapDraw(x, h * 0.4, function (px) { roundTree(g, px, gy, h, "#6DAD7C", "#86705A", "#80BD8D"); });
            }
          } }
        ]
      };
    },

    sehir: function (s, R) {
      return {
        sky: [[0, "#84BCE8"], [0.3, "#A6D2F2"], [1, "#F3EBDC"]],
        sun: { sp: spriteSun(s, 32, "#FFF3C4", "rgba(255,243,196,0.45)"), x: 180, y: 96 },
        floats: [
          { sp: spriteCloud(s, "#FFFFFF", "#E6ECF3"), n: 8, y0: -400, y1: 70, k: 0.15, f: 0.45, drift: 6, sc0: 0.7, sc1: 1.2 },
          { sp: spriteBird(s, "#71819A"), n: 3, y0: 60, y1: 150, k: 0.2, f: 0.4, drift: 20, sc0: 0.8, sc1: 1, bob: 2 }
        ],
        steps: [
          { top: 160, bottom: 400, k: 0.1, f: 0.3, fill: "#C6D2E3", draw: function (g) {
            for (var x = 0; x < TW; ) {
              var w = between(R, 40, 80), h = between(R, 90, 200), bx = x;
              var seed = Math.floor(R() * 1e9);
              wrapDraw(bx + w / 2, w / 2 + 2, function (cx) {
                building(g, rng(seed), cx - w / 2, 400, w, h, "#C6D2E3", "#E2E9F3", null, 0.35);
              });
              x += w + between(R, 2, 10);
            }
          } },
          { top: 180, bottom: 446, k: 0.25, f: 0.4, fill: "#A4B5CD", draw: function (g) {
            for (var x = 0; x < TW; ) {
              var w = between(R, 50, 100), h = between(R, 110, 235), bx = x;
              var seed = Math.floor(R() * 1e9);
              wrapDraw(bx + w / 2, w / 2 + 2, function (cx) {
                building(g, rng(seed), cx - w / 2, 446, w, h, "#A4B5CD", "#FFF0B5", "#B7C5D9", 0.35);
              });
              x += w + between(R, 6, 22);
            }
          } },
          { top: 380, bottom: 492, k: 0.4, f: 0.5, fill: "#97ABC6", draw: function (g) {
            g.fillStyle = "#97ABC6";
            g.fillRect(0, 486, TW, 10);
            for (var x = 20; x < TW; x += between(R, 70, 110)) {
              var isTree = R() < 0.45, w = between(R, 50, 76), h = between(R, 36, 56), th = between(R, 60, 80);
              wrapDraw(x, 50, function (px) {
                if (isTree) roundTree(g, px, 490, th, "#8DC197", "#8E7D66", "#9FCDA8");
                else house(g, px, 490, w, h, "#97ABC6", "#8598B5", "#FFEFB0");
              });
            }
          } }
        ]
      };
    },

    bulut: function (s, R) {
      return {
        sky: [[0, "#6DB4EE"], [0.3, "#92CDF6"], [1, "#E6F6FF"]],
        sun: { sp: spriteSun(s, 34, "#FFF8D6", "rgba(255,250,215,0.5)"), x: 800, y: 86 },
        floats: [
          { sp: spriteCloud(s, "#FFFFFF", "#DCEBF7"), n: 14, y0: -420, y1: 150, k: 0.15, f: 0.45, drift: 7, sc0: 0.7, sc1: 1.5 },
          { sp: spriteIsland(s), n: 3, y0: 150, y1: 240, k: 0.08, f: 0.32, drift: 3, sc0: 0.5, sc1: 0.75, bob: 3 },
          { sp: spriteIsland(s), n: 4, y0: -330, y1: 40, k: 0.12, f: 0.42, drift: 4, sc0: 0.7, sc1: 1, bob: 4 }
        ],
        steps: [
          { top: 290, bottom: 420, k: 0.1, f: 0.3, fill: "#DDEEFB", draw: function (g) {
            cloudBank(g, R, 370, [[2, 10, 0.3], [5, 5, 1.2]], "#DDEEFB", "#CBE2F5", 420);
          } },
          { top: 330, bottom: 470, k: 0.25, f: 0.4, fill: "#EAF5FD", draw: function (g) {
            cloudBank(g, R, 420, [[3, 10, 2.1], [4, 6, 0.4]], "#EAF5FD", "#D3E6F5", 470);
          } },
          { top: 380, bottom: 520, k: 0.4, f: 0.5, fill: "#F8FCFF", draw: function (g) {
            cloudBank(g, R, 472, [[2, 8, 1.4], [6, 5, 2.6]], "#F8FCFF", "#DCEAF6", 520);
          } }
        ]
      };
    },

    deniz: function (s, R) {
      var boat = spriteBoat(s);
      var boatX = between(R, 0, FP);
      return {
        sky: [[0, "#6AB7E8"], [0.3, "#8DCFF0"], [1, "#E2F5FA"]],
        sun: { sp: spriteSun(s, 36, "#FFF5C6", "rgba(255,245,198,0.5)"), x: 760, y: 110 },
        floats: [
          { sp: spriteCloud(s, "#FFFFFF", "#E1EEF5"), n: 9, y0: -400, y1: 90, k: 0.15, f: 0.45, drift: 6, sc0: 0.7, sc1: 1.2 },
          { sp: spriteBird(s, "#6A8090"), n: 5, y0: 90, y1: 210, k: 0.2, f: 0.4, drift: 18, sc0: 0.7, sc1: 1.1, bob: 3 }
        ],
        steps: [
          { top: 300, bottom: H + 40, k: 0.1, f: 0.3, fill: "#4FA3CF", draw: function (g) {
            // Ufuktaki adacıklar
            g.fillStyle = "#A6CBC4";
            for (var i = 0; i < 3; i++) {
              var ix = between(R, 0, TW), iw = between(R, 60, 130), ih = between(R, 12, 26);
              wrapDraw(ix, iw, function (px) { g.beginPath(); g.ellipse(px, 346, iw, ih, 0, Math.PI, TAU); g.fill(); });
            }
            var gr = g.createLinearGradient(0, 345, 0, H + 40);
            gr.addColorStop(0, "#7CC6E2");
            gr.addColorStop(1, "#4FA3CF");
            g.fillStyle = gr;
            g.fillRect(0, 345, TW, H + 40 - 345);
            g.fillStyle = "rgba(235,250,255,0.9)";
            g.fillRect(0, 345, TW, 2);
            // Dalga çizgileri: ufka yakın kısa ve sık, öne doğru uzun ve seyrek
            g.strokeStyle = "rgba(255,255,255,0.45)";
            g.lineCap = "round";
            for (var y = 356, gap = 8; y < H + 30; y += gap, gap += 3) {
              g.lineWidth = 1 + (y - 345) / 120;
              g.beginPath();
              for (var x = between(R, 0, 60); x < TW; x += between(R, 50, 120)) {
                var len = 8 + (y - 345) * 0.12 + R() * 14, lx = x;
                wrapDraw(lx, len, function (px) { g.moveTo(px, y); g.quadraticCurveTo(px + len / 2, y - 3, px + len, y); });
              }
              g.stroke();
            }
          } },
          { fx: function (ctx, v) {
            // Uzakta yavaşça süzülen yelkenli
            var x = mod(boatX - v.cam * 0.12 - v.time * 9, FP) - 200;
            if (x < -60 || x > W + 60) return;
            var y = 368 + v.up * 0.3 + Math.sin(v.time * 1.6) * 1.5;
            ctx.drawImage(boat.cv, x - 24, y - 48, 48, 48);
          } },
          { top: 440, bottom: 500, k: 0.4, f: 0.5, fill: "#F1DEB2", draw: function (g) {
            var wv = [[2, 6, 0.7], [5, 3, 2.2]];
            ridge(g, 478, wv, "#F1DEB2", 500);
            // Kıyıdaki köpük çizgisi
            g.strokeStyle = "rgba(255,255,255,0.85)";
            g.lineWidth = 3;
            g.beginPath();
            for (var x = 0; x <= TW; x += 8) { var y = waveY(x, 478, wv) + 1; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
            g.stroke();
            g.strokeStyle = "#A9C98A";
            g.lineWidth = 2;
            g.beginPath();
            for (var t = 30; t < TW; t += between(R, 80, 160)) {
              var ty = waveY(t, 478, wv) + 6;
              g.moveTo(t, ty); g.lineTo(t - 4, ty - 10);
              g.moveTo(t + 3, ty); g.lineTo(t + 3, ty - 12);
              g.moveTo(t + 6, ty); g.lineTo(t + 10, ty - 9);
            }
            g.stroke();
          } }
        ]
      };
    },

    col: function (s, R) {
      return {
        sky: [[0, "#F2B27F"], [0.3, "#F7C995"], [1, "#FCEBC8"]],
        sun: { sp: spriteSun(s, 46, "#FFF7DA", "rgba(255,247,215,0.55)"), x: 700, y: 108 },
        floats: [
          { sp: spriteCloud(s, "#FFF4E4", "#F7E2C6"), n: 5, y0: -380, y1: 50, k: 0.15, f: 0.45, drift: 5, sc0: 0.6, sc1: 1 }
        ],
        steps: [
          { top: 250, bottom: 390, k: 0.1, f: 0.3, fill: "#E8BB92", draw: function (g) {
            g.fillStyle = "#E8BB92";
            for (var i = 0; i < 4; i++) {
              var mx = between(R, 0, TW), mw = between(R, 90, 170), mh = between(R, 50, 95);
              wrapDraw(mx, mw / 2 + 20, function (px) {
                g.beginPath();
                g.moveTo(px - mw / 2 - 22, 372);
                g.lineTo(px - mw / 2, 372 - mh);
                g.lineTo(px + mw / 2, 372 - mh);
                g.lineTo(px + mw / 2 + 22, 372);
                g.closePath(); g.fill();
              });
            }
            ridge(g, 368, [[2, 6, 0.4], [4, 3, 1.9]], "#E8BB92", 390);
          } },
          { top: 300, bottom: 440, k: 0.25, f: 0.4, fill: "#EFCD9A", draw: function (g) {
            ridge(g, 412, [[2, 16, 1.3], [3, 9, 0.2]], "#EFCD9A", 440);
          } },
          { top: 350, bottom: 495, k: 0.4, f: 0.5, fill: "#E6BE88", draw: function (g) {
            var wv = [[1, 10, 2.0], [3, 9, 0.6]];
            ridge(g, 466, wv, "#E6BE88", 495);
            for (var x = 60; x < TW; x += between(R, 110, 190)) {
              var h = between(R, 50, 88), gy = waveY(x, 466, wv) + 4;
              wrapDraw(x, h * 0.4, function (px) { cactus(g, px, gy, h, "#96B27C"); });
            }
          } }
        ]
      };
    },

    kar: function (s, R) {
      var flakes = [];
      for (var i = 0; i < 70; i++) {
        flakes.push({ x: between(R, 0, W + 40), y: between(R, 0, H + 20), r: between(R, 1.2, 2.8),
          v: between(R, 22, 48), ph: between(R, 0, TAU) });
      }
      return {
        sky: [[0, "#9CC1E5"], [0.3, "#BAD6EF"], [1, "#EEF4FA"]],
        sun: { sp: spriteSun(s, 28, "#FFFDF2", "rgba(255,255,245,0.5)"), x: 210, y: 100 },
        floats: [
          { sp: spriteCloud(s, "#F8FAFD", "#E1E8F1"), n: 8, y0: -400, y1: 70, k: 0.15, f: 0.45, drift: 5, sc0: 0.7, sc1: 1.2 }
        ],
        steps: [
          { top: 150, bottom: 390, k: 0.1, f: 0.3, fill: "#B4C6DD", draw: function (g) {
            var i, x;
            for (i = 0; i < 5; i++) {
              x = i * TW / 5 + between(R, -30, 30);
              var w1 = between(R, 240, 320), h1 = between(R, 120, 160);
              wrapDraw(x, w1 / 2, function (px) { mountain(g, px, 380, w1, h1, "#C7D5E7", "#F4F8FC"); });
            }
            for (i = 0; i < 6; i++) {
              x = i * TW / 6 + between(R, 0, 60);
              var w2 = between(R, 200, 300), h2 = between(R, 140, 210);
              wrapDraw(x, w2 / 2, function (px) { mountain(g, px, 384, w2, h2, "#B4C6DD", "#FBFDFF"); });
            }
            g.fillStyle = "#B4C6DD";
            g.fillRect(0, 380, TW, 12);
          } },
          { top: 290, bottom: 452, k: 0.25, f: 0.4, fill: "#E2ECF6", draw: function (g) {
            var wv = [[2, 10, 0.8], [5, 5, 2.4]];
            ridge(g, 424, wv, "#E2ECF6", 452);
            for (var x = 10; x < TW; x += between(R, 34, 70)) {
              var h = between(R, 45, 78), gy = waveY(x, 424, wv) + 4;
              wrapDraw(x, h * 0.4, function (px) { pine(g, px, gy, h, "#8AABB8", "#9A8C80", "#F7FAFD"); });
            }
          } },
          { top: 340, bottom: 500, k: 0.4, f: 0.5, fill: "#F4F8FC", draw: function (g) {
            var wv = [[2, 8, 2.0], [4, 5, 0.3]];
            for (var x = 50; x < TW; x += between(R, 120, 200)) {
              var h = between(R, 85, 125), gy = waveY(x, 472, wv) + 8;
              wrapDraw(x, h * 0.4, function (px) { pine(g, px, gy, h, "#7FA2B0", "#8D7E70", "#FBFDFF"); });
            }
            ridge(g, 472, wv, "#F4F8FC", 500);
          } },
          { fx: function (ctx, v) {
            // Yağan kar: tek yol, tek dolgu
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            ctx.beginPath();
            for (var i = 0; i < flakes.length; i++) {
              var f = flakes[i];
              var x = mod(f.x - v.cam * 0.3 + Math.sin(v.time * 0.8 + f.ph) * 12, W + 40) - 20;
              var y = mod(f.y + v.time * f.v + v.up * 0.5, H + 20) - 10;
              circle(ctx, x, y, f.r);
            }
            ctx.fill();
          } }
        ]
      };
    },

    gunbatimi: function (s, R) {
      var leafCols = ["#E98E4E", "#DD6F4F", "#EDB65A", "#D99A48"];
      var leaves = [];
      for (var i = 0; i < 14; i++) {
        leaves.push({ x: between(R, 0, W + 40), y: between(R, 0, H + 20), v: between(R, 18, 34),
          ph: between(R, 0, TAU), c: pick(R, leafCols) });
      }
      return {
        sky: [[0, "#9884C8"], [0.3, "#EE96B1"], [0.65, "#F7AF7B"], [1, "#FCD99A"]],
        sun: { sp: spriteSun(s, 70, "#FFE6A6", "rgba(255,222,150,0.5)"), x: 600, y: 318 },
        floats: [
          { sp: spriteCloud(s, "#FBD3D9", "#F1B4C3"), n: 8, y0: -400, y1: 120, k: 0.15, f: 0.45, drift: 5, sc0: 0.7, sc1: 1.3 },
          { sp: spriteBird(s, "#8E5F6E"), n: 3, y0: 90, y1: 180, k: 0.2, f: 0.4, drift: 18, sc0: 0.8, sc1: 1, bob: 2 }
        ],
        steps: [
          { top: 300, bottom: 412, k: 0.1, f: 0.3, fill: "#E4A493", draw: function (g) {
            ridge(g, 382, [[2, 14, 0.1], [5, 6, 1.4]], "#E4A493", 412);
          } },
          { top: 300, bottom: 452, k: 0.25, f: 0.4, fill: "#D29579", draw: function (g) {
            var wv = [[3, 10, 0.9], [7, 4, 2.7]];
            ridge(g, 424, wv, "#D29579", 452);
            for (var x = 10; x < TW; x += between(R, 34, 58)) {
              var h = between(R, 55, 88), gy = waveY(x, 424, wv) + 4, c = pick(R, leafCols);
              wrapDraw(x, h * 0.4, function (px) { roundTree(g, px, gy, h, c, "#946452", null); });
            }
          } },
          { top: 330, bottom: 500, k: 0.4, f: 0.5, fill: "#C38A6C", draw: function (g) {
            var wv = [[2, 9, 1.7], [4, 5, 0.5]];
            ridge(g, 472, wv, "#C38A6C", 500);
            for (var x = 60; x < TW; x += between(R, 130, 200)) {
              var h = between(R, 110, 150), gy = waveY(x, 472, wv) + 6, c = pick(R, leafCols);
              wrapDraw(x, h * 0.4, function (px) { roundTree(g, px, gy, h, c, "#83594A", "rgba(255,225,160,0.45)"); });
            }
          } },
          { fx: function (ctx, v) {
            // Süzülen yapraklar
            for (var i = 0; i < leaves.length; i++) {
              var l = leaves[i];
              var x = mod(l.x - v.cam * 0.35 + Math.sin(v.time * 1.3 + l.ph) * 18, W + 40) - 20;
              var y = mod(l.y + v.time * l.v + v.up * 0.5, H + 20) - 10;
              ctx.fillStyle = l.c;
              ctx.beginPath();
              ctx.ellipse(x, y, 4, 2.2, v.time * 2 + l.ph, 0, TAU);
              ctx.fill();
            }
          } }
        ]
      };
    },

    gece: function (s, R) {
      var stars = spriteStars(s, 77);
      var tw = [];
      for (var i = 0; i < 16; i++) tw.push({ x: between(R, 0, W), y: between(R, 0, 300), ph: between(R, 0, TAU), sp: between(R, 1.5, 3.5) });
      return {
        sky: [[0, "#0F1838"], [0.3, "#1C2B58"], [1, "#405288"]],
        sun: { sp: spriteMoon(s, 30), x: 770, y: 96 },
        floats: [
          { sp: spriteCloud(s, "rgba(92,110,160,0.55)", "rgba(70,86,135,0.45)"), n: 5, y0: -380, y1: 70, k: 0.15, f: 0.45, drift: 4, sc0: 0.8, sc1: 1.3 }
        ],
        pre: function (ctx, v) {
          // Yıldız alanı (iki yönde döşenir) ve parlayıp sönen yıldızlar
          var ox = mod(v.cam * 0.03, 480), oy = mod(v.up * 0.15, 320);
          for (var y = oy - 320; y < H; y += 320) {
            for (var x = -ox; x < W; x += 480) ctx.drawImage(stars.cv, x, y, 480, 320);
          }
          ctx.fillStyle = "#FFFBE6";
          for (var i = 0; i < tw.length; i++) {
            var t = tw[i], a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(v.time * t.sp + t.ph));
            var sx = mod(t.x - v.cam * 0.03, W), sy = t.y + v.up * 0.15;
            if (sy > H) continue;
            ctx.globalAlpha = a;
            ctx.fillRect(sx - 1, sy - 1, 2.4, 2.4);
          }
          ctx.globalAlpha = 1;
        },
        steps: [
          { top: 300, bottom: 420, k: 0.1, f: 0.3, fill: "#34477D", draw: function (g) {
            ridge(g, 388, [[2, 16, 0.6], [5, 6, 2.0]], "#34477D", 420);
          } },
          { top: 330, bottom: 460, k: 0.25, f: 0.4, fill: "#2E4174", draw: function (g) {
            var wv = [[3, 10, 1.6], [6, 4, 0.3]];
            ridge(g, 432, wv, "#2E4174", 460);
            for (var x = 30; x < TW; x += between(R, 60, 120)) {
              var gy = waveY(x, 432, wv) + 4;
              if (R() < 0.45) {
                var w = between(R, 26, 36), hh = between(R, 18, 26);
                wrapDraw(x, w, function (px) { house(g, px, gy, w, hh, "#283A6C", "#22335F", "#FFD98A"); });
              } else {
                var ph = between(R, 40, 64);
                wrapDraw(x, ph * 0.4, function (px) { pine(g, px, gy, ph, "#293B6C", "#293B6C", null); });
              }
            }
          } },
          { top: 400, bottom: 505, k: 0.4, f: 0.5, fill: "#2B3D6E", draw: function (g) {
            ridge(g, 478, [[2, 8, 2.4], [4, 5, 1.1]], "#2B3D6E", 505);
          } }
        ]
      };
    },

    // Yalnız Kelime Canavarı dövüşünde (bölümlerde ve müzikte yoktur; js/fight.js LEVELS)
    volkan: function (s, R) {
      var koz = [];
      for (var i = 0; i < 26; i++) koz.push({ x: between(R, 0, W), y: between(R, 0, H), v: between(R, 20, 55), ph: between(R, 0, TAU), r: between(R, 1.2, 3) });
      return {
        sky: [[0, "#2A1230"], [0.3, "#5B1F3A"], [0.7, "#B4452F"], [1, "#F08A3C"]],
        floats: [
          { sp: spriteCloud(s, "rgba(70,40,60,0.75)", "rgba(45,25,45,0.7)"), n: 8, y0: -300, y1: 120, k: 0.15, f: 0.45, drift: 7, sc0: 0.8, sc1: 1.5 }
        ],
        steps: [
          { top: 150, bottom: 420, k: 0.1, f: 0.3, fill: "#5A2A36", draw: function (g) {
            // Yanardağ: kesik koni, krater ve akan lav
            [[250, 330, 190], [690, 420, 235]].forEach(function (p) {
              var x = p[0], w = p[1], h = p[2], gy = 410;
              g.fillStyle = "#6E3340";
              g.beginPath();
              g.moveTo(x - w / 2, gy); g.quadraticCurveTo(x - 46, gy - h * 0.5, x - 34, gy - h);
              g.lineTo(x + 34, gy - h); g.quadraticCurveTo(x + 46, gy - h * 0.5, x + w / 2, gy);
              g.closePath(); g.fill();
              g.fillStyle = "#FF9A3D";
              g.beginPath(); g.ellipse(x, gy - h, 34, 7, 0, 0, TAU); g.fill();
              g.strokeStyle = "#FF7A2E"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
              g.beginPath();
              g.moveTo(x - 10, gy - h + 4); g.lineTo(x - 18, gy - h * 0.66); g.lineTo(x - 4, gy - h * 0.42); g.lineTo(x - 22, gy - h * 0.15);
              g.moveTo(x + 14, gy - h + 4); g.lineTo(x + 22, gy - h * 0.72);
              g.stroke();
              g.strokeStyle = "#FFD36B"; g.lineWidth = 3;
              g.beginPath();
              g.moveTo(x - 10, gy - h + 4); g.lineTo(x - 18, gy - h * 0.66); g.lineTo(x - 4, gy - h * 0.42);
              g.stroke();
            });
            ridge(g, 400, [[2, 10, 0.6], [5, 5, 1.2]], "#5A2A36", 420);
          } },
          { top: 360, bottom: 505, k: 0.3, f: 0.45, fill: "#43202C", draw: function (g) {
            ridge(g, 450, [[3, 20, 0.2], [7, 9, 1.9]], "#43202C", 505);
          } },
          { fx: function (ctx, v) {
            // Yükselen közler
            ctx.fillStyle = "#FFC163";
            for (var i = 0; i < koz.length; i++) {
              var p = koz[i];
              ctx.globalAlpha = 0.45 + 0.4 * Math.sin(v.time * 3 + p.ph);
              ctx.beginPath();
              ctx.arc(mod(p.x + Math.sin(v.time + p.ph) * 16, W), mod(p.y - v.time * p.v, H), p.r, 0, TAU);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          } }
        ]
      };
    },

    uzay: function (s, R) {
      var stars = spriteStars(s, 131);
      var gezegen = makeCanvas(260, 170, s, function (g) {
        g.save();
        g.translate(130, 85); g.rotate(-0.28);
        g.strokeStyle = "#F3D9A4"; g.lineWidth = 9;
        g.beginPath(); g.ellipse(0, 0, 112, 26, 0, 0, TAU); g.stroke();
        g.fillStyle = "#E39A6B";
        g.beginPath(); circle(g, 0, 0, 58); g.fill();
        g.fillStyle = "#F0B98C"; g.fillRect(-54, -20, 108, 9);
        g.fillStyle = "#CC7F56"; g.fillRect(-52, 16, 104, 8);
        g.strokeStyle = "#F3D9A4";
        g.beginPath(); g.ellipse(0, 0, 112, 26, 0, 0, Math.PI); g.stroke();
        g.restore();
      });
      var dunya = makeCanvas(110, 110, s, function (g) {
        g.fillStyle = "#4C9BE8"; g.beginPath(); circle(g, 55, 55, 50); g.fill();
        g.save(); g.beginPath(); circle(g, 55, 55, 50); g.clip();
        g.fillStyle = "#6CC27A";
        g.beginPath(); g.ellipse(36, 40, 24, 15, 0.5, 0, TAU); g.ellipse(76, 68, 20, 24, -0.3, 0, TAU); g.ellipse(48, 92, 18, 9, 0, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.beginPath(); g.ellipse(64, 26, 26, 5, 0.2, 0, TAU); g.ellipse(30, 70, 22, 4, -0.1, 0, TAU); g.fill();
        g.restore();
      });
      return {
        sky: [[0, "#0B0A24"], [0.3, "#171240"], [1, "#43307A"]],
        sun: { sp: gezegen, x: 690, y: 190 },
        floats: [{ sp: dunya, n: 1, y0: 190, y1: 200, k: 0, f: 0.2, drift: 0, sc0: 0.9, sc1: 0.9, bob: 4 }],
        pre: function (ctx, v) {
          for (var y = 0; y < H; y += 320) for (var x = 0; x < W; x += 480) ctx.drawImage(stars.cv, x, y, 480, 320);
          // Ara sıra geçen kayan yıldız
          var t = mod(v.time, 7);
          if (t < 1) {
            ctx.strokeStyle = "rgba(255,255,255," + (1 - t).toFixed(2) + ")";
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(180 + t * 420, 70 + t * 110); ctx.lineTo(130 + t * 420, 57 + t * 110); ctx.stroke();
          }
        },
        steps: [
          { top: 340, bottom: 440, k: 0.1, f: 0.3, fill: "#6F6796", draw: function (g) {
            ridge(g, 400, [[2, 16, 0.4], [5, 7, 1.7]], "#6F6796", 440);
          } },
          { top: 390, bottom: 505, k: 0.3, f: 0.45, fill: "#8E87B0", draw: function (g) {
            ridge(g, 458, [[2, 12, 2.0], [3, 7, 0.9]], "#8E87B0", 505);
            g.fillStyle = "#7B739F";
            for (var x = 50; x < TW - 60; x += between(R, 90, 150)) { g.beginPath(); g.ellipse(x, between(R, 474, 492), between(R, 16, 32), between(R, 4, 7), 0, 0, TAU); g.fill(); }
          } }
        ]
      };
    }
  };

  // --- Önbellek: yalnız geçerli sahne tutulur; sahne ya da ekran yoğunluğu değişince yeniden kurulur ---
  var cache = null;
  var DOVUS = ["volkan", "uzay"];

  function cacheScale() {
    var d = (window.Engine && window.Engine.dpr) || window.devicePixelRatio || 1;
    return Math.max(1, Math.min(2, d)); // bellek için en çok 2x; arka plan yumuşak olduğundan fark edilmez
  }

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h;
  }

  function build(bg, s) {
    var R = rng(hashStr(bg));
    var sc = SCENES[bg](s, R);
    var i, j;
    for (i = 0; i < sc.steps.length; i++) {
      var L = sc.steps[i];
      if (!L.draw) continue;
      L.h = L.bottom - L.top + 2;
      (function (L) {
        L.img = makeCanvas(TW, L.h, s, function (g) {
          g.translate(0, -L.top);
          L.draw(g);
          // Alt kenar düz dolgu: kare başı dolguyla arada saydam çizgi kalmasın
          g.fillStyle = L.fill;
          g.fillRect(0, L.bottom - 1, TW, 4);
        });
      })(L);
      L.draw = null; // kurulum bitti; yollar bir daha çizilmez
    }
    // Yüzen süslerin tohumlu yerleri
    for (i = 0; i < sc.floats.length; i++) {
      var F = sc.floats[i];
      F.items = [];
      for (j = 0; j < F.n; j++) {
        F.items.push({ x: between(R, 0, FP), y: between(R, F.y0, F.y1),
          sc: between(R, F.sc0, F.sc1), ph: between(R, 0, TAU) });
      }
    }
    var stops = sc.sky;
    var top = SKYUP / (H + SKYUP);
    // Gökyüzü renk duraklarının ekran yüksekliğine oranı (0 = en yüksek gök)
    sc.skyStops = stops.map(function (p) { return [p[0] <= 0.3 ? p[0] / 0.3 * top : top + (p[0] - 0.3) / 0.7 * (1 - top), p[1]]; });
    return { key: bg + "|" + s, scene: sc };
  }

  function getScene(bg) {
    var s = cacheScale();
    var key = bg + "|" + s;
    if (!cache || cache.key !== key) cache = build(bg, s);
    return cache.scene;
  }

  // --- Kare başı çizim ---
  function drawSky(ctx, sc, up) {
    var o = up * 0.3;
    var g = ctx.createLinearGradient(0, -SKYUP + o, 0, H + o);
    for (var i = 0; i < sc.skyStops.length; i++) g.addColorStop(Math.max(0, Math.min(1, sc.skyStops[i][0])), sc.skyStops[i][1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawFloats(ctx, F, v) {
    var sp = F.sp;
    for (var i = 0; i < F.items.length; i++) {
      var it = F.items[i];
      var w = sp.w * it.sc, h = sp.h * it.sc;
      var x = mod(it.x - v.cam * F.k + v.time * F.drift, FP) - 300;
      if (x + w / 2 < 0 || x - w / 2 > W) continue;
      var y = it.y + v.up * F.f + (F.bob ? Math.sin(v.time * 1.2 + it.ph) * F.bob : 0);
      if (y + h / 2 < 0 || y - h / 2 > H) continue;
      ctx.drawImage(sp.cv, x - w / 2, y - h / 2, w, h);
    }
  }

  function drawStrip(ctx, L, v) {
    var y = L.top + v.up * L.f;
    if (y >= H) return;
    var dpr = (window.Engine && window.Engine.dpr) || 1;
    var x = -mod(v.cam * L.k, TW);
    x = Math.round(x * dpr) / dpr;           // aygıt pikseline oturt: döşeme dikişi görünmesin
    y = Math.round(y * dpr) / dpr;
    ctx.drawImage(L.img.cv, x, y, TW, L.h);
    ctx.drawImage(L.img.cv, x + TW, y, TW, L.h);
    var by = y + L.h - 2;
    if (by < H) { ctx.fillStyle = L.fill; ctx.fillRect(0, by, W, H - by); }
  }

  // Dünyasız sahne (Kelime Canavarı). v: { time, cam, ust }; ust: manzara bu kadar yukarı çizilir (zemini yüksek sahneler)
  function ciz(ctx, bg, v) {
    if (!SCENES.hasOwnProperty(bg)) return false;
    var sc;
    try { sc = getScene(bg); } catch (e) { cache = null; return false; }
    drawScene(ctx, sc, { cam: v.cam || 0, up: 0, time: v.time || 0 }, v.ust || 0);
    return true;
  }

  World.prototype.drawBackground = function (ctx, themeColor) {
    var bg = this.level && this.level.bg;
    if (!bg || !SCENES.hasOwnProperty(bg)) return baseDrawBackground.call(this, ctx, themeColor);
    var sc;
    try { sc = getScene(bg); } catch (e) {
      cache = null;
      return baseDrawBackground.call(this, ctx, themeColor);
    }
    var v = { cam: this.camera.x, up: this.maxCameraY() - this.camera.y, time: this.time || 0 };
    drawScene(ctx, sc, v, 0);
  };

  function drawScene(ctx, sc, v, ust) {
    drawSky(ctx, sc, v.up);
    if (sc.pre) sc.pre(ctx, v);
    if (ust) { ctx.save(); ctx.translate(0, -ust); }
    if (sc.sun) {
      var sp = sc.sun.sp;
      var sx = sc.sun.x - v.cam * 0.02, sy = sc.sun.y + v.up * 0.08 + (sc.sun.y < 220 ? ust : 0);
      if (sy - sp.h / 2 < H) ctx.drawImage(sp.cv, sx - sp.w / 2, sy - sp.h / 2, sp.w, sp.h);
    }
    for (var i = 0; i < sc.floats.length; i++) drawFloats(ctx, sc.floats[i], v);
    for (i = 0; i < sc.steps.length; i++) {
      var L = sc.steps[i];
      if (L.fx) L.fx(ctx, v);
      else drawStrip(ctx, L, v);
    }
    if (ust) ctx.restore();
  }

  window.Arkaplan = {
    sahneler: Object.keys(SCENES).filter(function (k) { return DOVUS.indexOf(k) < 0; }), // bölüm manzaraları
    dovus: DOVUS.slice(),   // yalnız dövüşte kullanılanlar
    ciz: ciz,
    temizle: function () { cache = null; }
  };
})();
