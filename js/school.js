// Türk bayrağı ve okul (5. sınıf: AZİMLİ ORTAOKULU, 4. sınıf: AZİMLİ İLKOKULU). entities.js'ten sonra yüklenir (window.Entities'e eklenir).
(function () {
  "use strict";
  var T = window.CONFIG.TILE;
  // Sabit metin: toUpperCase i/İ sorununa yol açmasın
  var SCHOOL_NAMES = { 5: "AZİMLİ ORTAOKULU", 4: "AZİMLİ İLKOKULU" };
  function schoolName() { return SCHOOL_NAMES[window.Grades ? window.Grades.current : 5] || SCHOOL_NAMES[5]; }
  var RED = "#E30A17";

  // --- Türk bayrağı (2893 sayılı Kanun oranları; G = yükseklik, boy = 1,5 G) ---
  var cache = {};
  function flagImage(G) {
    var key = Math.round(G);
    if (cache[key]) return cache[key];
    var S = 4; // keskin görünsün diye büyük çizilir
    var cv = document.createElement("canvas");
    cv.width = Math.round(1.5 * G * S);
    cv.height = Math.round(G * S);
    var x = cv.getContext("2d");
    x.scale(S, S);
    x.fillStyle = RED;
    x.fillRect(0, 0, 1.5 * G, G);
    var cx = 0.5 * G, cy = 0.5 * G;
    x.fillStyle = "#FFFFFF";
    x.beginPath(); x.arc(cx, cy, 0.25 * G, 0, Math.PI * 2); x.fill();
    x.fillStyle = RED;
    x.beginPath(); x.arc(cx + 0.0625 * G, cy, 0.2 * G, 0, Math.PI * 2); x.fill();
    // Yıldız: bir ucu hilale (sola) bakar
    var R = 0.125 * G;
    var sx = cx + 0.0625 * G - 0.2 * G + G / 3 + R;
    var r = R * 0.381966;
    x.fillStyle = "#FFFFFF";
    x.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = Math.PI + i * Math.PI / 5, q = i % 2 === 0 ? R : r;
      x.lineTo(sx + Math.cos(a) * q, cy + Math.sin(a) * q);
    }
    x.closePath();
    x.fill();
    cache[key] = cv;
    return cv;
  }

  // Göndere sol kenarından bağlı, hafif dalgalanan bayrak
  function drawTurkishFlag(ctx, x, y, G, t) {
    var img = flagImage(G), w = 1.5 * G, n = 24, sw = img.width / n, dw = w / n;
    for (var i = 0; i < n; i++) {
      var u = i / n;
      var dy = Math.sin(t * 4 - u * 5) * G * 0.06 * u;
      ctx.drawImage(img, i * sw, 0, sw, img.height, x + i * dw, y + dy, dw + 0.6, G);
    }
  }

  // --- Okul --- x: sol kenar, baseY: zemin
  function School(x, baseY) {
    this.w = T * 8;
    this.h = T * 6;
    this.x = x;
    this.baseY = baseY;
    this.y = baseY - this.h;
    var dw = 54, dh = 74;
    this.door = { x: x + this.w / 2 - dw / 2, y: baseY - dh, w: dw, h: dh };
    this.open = false;    // kilit açıldı mı
    this.doorK = 0;       // 0 kapalı, 1 açık
    this.doorTarget = 0;
    this.t = 0;
  }

  School.prototype.update = function (dt) {
    this.t += dt;
    var d = this.doorTarget - this.doorK, s = dt * 2.5;
    this.doorK += Math.max(-s, Math.min(s, d));
  };

  School.prototype.draw = function (ctx) {
    var x = this.x, y = this.y, w = this.w, h = this.h, by = this.baseY;
    var i, j;
    ctx.save();

    // Çatı gönderi ve bayrak
    ctx.fillStyle = "#DDE3EA";
    ctx.fillRect(x + w / 2 - 2, y - 72, 4, 60);
    drawTurkishFlag(ctx, x + w / 2 + 2, y - 70, 32, this.t + 1);

    // Duvar
    ctx.fillStyle = "#FBE9C6";
    ctx.fillRect(x, y + 18, w, h - 18);
    ctx.fillStyle = "#EBD3A2";
    ctx.fillRect(x, by - 22, w, 22);
    ctx.strokeStyle = "#B9935A"; ctx.lineWidth = 2;
    ctx.strokeRect(x, y + 18, w, h - 18);

    // Çatı
    ctx.fillStyle = "#2F7F8C";
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 22); ctx.lineTo(x + 16, y - 12);
    ctx.lineTo(x + w - 16, y - 12); ctx.lineTo(x + w + 12, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#1C5660"; ctx.stroke();

    // Pencereler
    for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) {
      var wx = x + 16 + (i % 2) * 48 + (i > 1 ? w / 2 + 30 : 0);
      var wy = y + 80 + j * 64;
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(wx - 3, wy - 3, 40, 46);
      ctx.fillStyle = "#8FD3F4"; ctx.fillRect(wx, wy, 34, 40);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.moveTo(wx + 4, wy + 34); ctx.lineTo(wx + 22, wy + 4);
      ctx.lineTo(wx + 30, wy + 4); ctx.lineTo(wx + 12, wy + 34);
      ctx.fill();
      ctx.strokeStyle = "#5C8FA8"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 17, wy); ctx.lineTo(wx + 17, wy + 40);
      ctx.moveTo(wx, wy + 20); ctx.lineTo(wx + 34, wy + 20);
      ctx.stroke();
    }

    // Tabela
    ctx.fillStyle = "#1D3F72";
    ctx.fillRect(x + 22, y + 30, w - 44, 36);
    ctx.strokeStyle = "#F2C14E"; ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 22, y + 30, w - 44, 36);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 22px 'Trebuchet MS', Verdana, Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(schoolName(), x + w / 2, y + 49, w - 56);

    // Kapı
    var d = this.door, half = d.w / 2;
    ctx.fillStyle = "#8A5A2B";
    ctx.fillRect(d.x - 6, d.y - 6, d.w + 12, d.h + 6);
    ctx.fillStyle = "#FFE9A8"; // iç ışık
    ctx.fillRect(d.x, d.y, d.w, d.h);
    var leaf = half * (1 - this.doorK * 0.85);
    ctx.fillStyle = "#B5652F";
    ctx.fillRect(d.x, d.y, leaf, d.h);
    ctx.fillRect(d.x + d.w - leaf, d.y, leaf, d.h);
    ctx.strokeStyle = "#6E3B17"; ctx.lineWidth = 1.5;
    ctx.strokeRect(d.x, d.y, leaf, d.h);
    ctx.strokeRect(d.x + d.w - leaf, d.y, leaf, d.h);
    if (!this.open) {
      var lx = d.x + half, ly = d.y + d.h / 2;
      ctx.strokeStyle = "#5B4A1E"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, ly - 4, 6, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#F2B632"; ctx.fillRect(lx - 9, ly - 4, 18, 14);
      ctx.strokeStyle = "#8A6514"; ctx.lineWidth = 1.5; ctx.strokeRect(lx - 9, ly - 4, 18, 14);
    }
    ctx.restore();
  };

  window.Entities.School = School;
  window.Entities.schoolName = schoolName;
  window.Entities.drawTurkishFlag = drawTurkishFlag;
})();
