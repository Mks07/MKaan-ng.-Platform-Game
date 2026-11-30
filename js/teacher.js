// Müzeyyen Hoca: 4. sınıf bölümlerinde her aşamada bekleyen yardımcı öğretmen.
// Dokununca Game bir ipucu kartı açar (docs/OYUN-AKISI.md). entities.js'ten sonra yüklenir.
(function () {
  "use strict";
  var C = window.CONFIG, T = C.TILE;
  var NAME = "Müzeyyen Hoca";

  function ell(ctx, x, y, rx, ry) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
  // pts: [x, y] ya da [kontrolX, kontrolY, x, y]
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else if (p.length === 2) ctx.lineTo(p[0], p[1]);
      else ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.2; ctx.stroke(); }
  }

  // Uzun boylu (~102 px; öğrenci ~52 px), beyaz önlüklü, başörtülü, orta yaşlı kadın.
  // (cx, by): ayakların ortası. wave: 0-1, el sallama.
  function drawTeacher(ctx, cx, by, t, facing, wave) {
    var skin = "#EFC8A6", shade = "#CF9C76";
    var scarf = "#3E6E8E", scarfDark = "#2D536D", scarfLight = "#6C9DBD";
    var coat = "#FFFFFF", coatShade = "#E3E9F0", line = "#9FADBC";
    var br = Math.sin(t * 2) * 0.5; // nefes
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(facing < 0 ? -1 : 1, 1);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    // Ayakkabılar ve uzun etek
    ctx.fillStyle = "#3A2A2A";
    ell(ctx, -4.5, -2, 5.2, 2.6); ctx.fill();
    ell(ctx, 6, -2, 5.6, 2.6); ctx.fill();
    poly(ctx, [[-10.5, -30], [10.5, -30], [12.5, -4], [0, -2, -12.5, -4]], "#4A4E69");
    ctx.strokeStyle = "#3A3D55"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-3, -28); ctx.lineTo(-4, -4); ctx.moveTo(4, -28); ctx.lineTo(5, -4); ctx.stroke();

    // Arkadaki kol
    poly(ctx, [[-9, -69], [-17, -62, -15.5, -45], [-9, -42], [-7, -60]], coatShade, line);

    // Önlük: dizin altına iner
    poly(ctx, [[-8, -70 + br], [0, -73 + br, 8, -70 + br], [12.5, -66, 11.5, -50], [14, -17], [0, -13, -14, -17], [-11.5, -50], [-12.5, -66, -8, -70 + br]], coat, line, 1.4);
    poly(ctx, [[4, -68], [11, -66, 10.8, -50], [13, -17.6], [8, -15.4], [7, -50]], coatShade);
    // Ön açıklık, içteki bluz, düğmeler, cepler, yaka kalemleri
    poly(ctx, [[-4.5, -71], [4.5, -71], [0, -54]], "#7FB069");
    ctx.strokeStyle = line; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.2, -71); ctx.lineTo(0, -53.5); ctx.lineTo(5.2, -71);
    ctx.moveTo(0, -53.5); ctx.lineTo(0, -14.8);
    ctx.stroke();
    ctx.fillStyle = "#7C8B9D";
    [-48, -40, -32].forEach(function (y) { ell(ctx, 2.2, y, 1, 1); ctx.fill(); });
    ctx.strokeRect(5, -36, 6, 7);
    ctx.fillStyle = "#2F6FD6"; ctx.fillRect(5.6, -40, 1.6, 6);
    ctx.fillStyle = "#E2574C"; ctx.fillRect(8.2, -39.4, 1.6, 5.4);

    // Arkadaki elde kitap
    poly(ctx, [[-17, -54], [-4, -51.5], [-6, -35], [-19, -37.5]], "#C8553D", "#8E3726", 1);
    poly(ctx, [[-17, -54], [-15, -53.6], [-17, -37.1], [-19, -37.5]], "#FFF6E0");
    ctx.fillStyle = skin; ell(ctx, -8, -41, 3.4, 2.8); ctx.fill();

    // Omuzlara inen başörtüsü
    poly(ctx, [[-9.5, -78], [-13.5, -68, -11.5, -62], [0, -57, 11, -62.5], [13, -69, 9.5, -78]], scarf, scarfDark, 1);
    ctx.strokeStyle = scarfDark; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-8, -73); ctx.quadraticCurveTo(-2, -66, 9, -65);
    ctx.moveTo(9, -74); ctx.quadraticCurveTo(4, -68, -7, -63);
    ctx.stroke();

    // Baş: örtünün dışı
    var hy = -86 + br * 0.5;
    poly(ctx, [[-12.6, hy + 6], [-14.5, hy - 16, 0.5, hy - 15.5], [14, hy - 15, 12.6, hy + 5], [11, hy + 14, 1, hy + 14.5], [-10.5, hy + 14, -12.6, hy + 6]], scarf, scarfDark, 1.2);
    ctx.strokeStyle = scarfLight; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-9.5, hy - 5); ctx.quadraticCurveTo(-6.5, hy - 12.5, 1.5, hy - 13); ctx.stroke();
    // Yüz
    ctx.fillStyle = skin; ell(ctx, 1.4, hy + 1, 8.6, 10.2); ctx.fill();
    // Alındaki bone şeridi
    ctx.save(); ell(ctx, 1.4, hy + 1, 8.6, 10.2); ctx.clip();
    ctx.fillStyle = scarfDark; ell(ctx, 1.4, hy - 9.6, 10, 3.6); ctx.fill();
    ctx.restore();
    // Yanak; göz kenarı ve gülme çizgileri (orta yaş)
    ctx.fillStyle = "rgba(225,110,100,0.28)";
    ell(ctx, -3.6, hy + 4.2, 2.2, 1.5); ctx.fill();
    ell(ctx, 7.6, hy + 4.2, 1.9, 1.4); ctx.fill();
    ctx.strokeStyle = shade; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4.8, hy - 0.2); ctx.lineTo(-6.2, hy - 1);
    ctx.moveTo(-4.8, hy + 0.6); ctx.lineTo(-6.2, hy + 1);
    ctx.moveTo(-1.8, hy + 3.4); ctx.quadraticCurveTo(-2.8, hy + 5.2, -1.8, hy + 7);
    ctx.moveTo(6.8, hy + 3.4); ctx.quadraticCurveTo(7.8, hy + 5.2, 6.8, hy + 7);
    ctx.stroke();
    // Kaş
    ctx.strokeStyle = "#5A4334"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, hy - 3.2); ctx.quadraticCurveTo(-2, hy - 4.6, 0, hy - 3.5);
    ctx.moveTo(4.6, hy - 3.5); ctx.quadraticCurveTo(6.4, hy - 4.6, 8.2, hy - 3.2);
    ctx.stroke();
    // Göz
    ctx.fillStyle = "#3A2417";
    if (Math.floor(t * 10) % 37 === 0) {
      ctx.fillRect(-3.4, hy - 0.6, 3, 1); ctx.fillRect(4.8, hy - 0.6, 3, 1);
    } else {
      ell(ctx, -1.9, hy - 0.5, 1.4, 1.7); ctx.fill();
      ell(ctx, 6.2, hy - 0.5, 1.4, 1.7); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ell(ctx, -1.4, hy - 1.1, 0.5, 0.5); ctx.fill();
      ell(ctx, 6.7, hy - 1.1, 0.5, 0.5); ctx.fill();
    }
    // Burun ve gülümseme
    ctx.strokeStyle = shade; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(2.6, hy); ctx.quadraticCurveTo(4, hy + 2.8, 2.2, hy + 3.1); ctx.stroke();
    ctx.strokeStyle = "#B5483F"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(2.4, hy + 4.2, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    // Öndeki kol: yaklaşınca el sallar
    ctx.save();
    ctx.translate(10, -66);
    ctx.rotate(-0.12 - (wave || 0) * (2.2 + Math.sin(t * 7) * 0.25));
    poly(ctx, [[-3.6, -1], [0, -4, 3.8, -1], [4, 20], [-3.4, 20]], coat, line, 1.2);
    ctx.fillStyle = skin; ell(ctx, 0.3, 23, 3, 3.6); ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function Teacher(cx, baseY) {
    this.w = 34;
    this.h = 100;
    this.x = cx - this.w / 2;
    this.y = baseY - this.h;
    this.baseY = baseY;
    this.t = cx % 7;
    this.facing = -1;
    this.wave = 0;
    this.touched = false;   // oyuncu şu an değiyor mu
    this.armed = true;      // kart açıldıktan sonra oyuncu ayrılana dek yeniden açılmaz (Game false yapar)
    this.still = 0;         // değerken hareketsiz geçen süre (sn)
    this.lastKey = null;    // en son gösterilen soru (Game yazar)
  }

  Teacher.prototype.update = function (dt, world) {
    this.t += dt;
    var p = world.player, dx = p.x + p.w / 2 - (this.x + this.w / 2);
    if (Math.abs(dx) > 6) this.facing = dx < 0 ? -1 : 1;
    this.wave += ((Math.abs(dx) < 260 ? 1 : 0) - this.wave) * Math.min(1, dt * 5);
    this.touched = p.x < this.x + this.w && p.x + p.w > this.x && p.y < this.y + this.h && p.y + p.h > this.y;
    if (!this.touched) { this.armed = true; this.still = 0; }
    else this.still = Math.abs(p.vx) < 10 && p.onGround ? this.still + dt : 0;
  };

  Teacher.prototype.draw = function (ctx) {
    var cx = this.x + this.w / 2;
    drawTeacher(ctx, cx, this.baseY, this.t, this.facing, this.wave);
    ctx.save();
    ctx.font = "bold 14px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var label = "💡 " + NAME, w = ctx.measureText(label).width + 16;
    var y = this.baseY - 128 + Math.sin(this.t * 2.4) * 2;
    ctx.fillStyle = "rgba(138,43,110,0.95)";
    ctx.fillRect(cx - w / 2, y, w, 21);
    ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2; ctx.lineJoin = "round";
    ctx.strokeRect(cx - w / 2, y, w, 21);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(label, cx, y + 11);
    ctx.restore();
  };

  // Her aşama bölgesine bir öğretmen: düz, engelsiz, balon altına denk gelmeyen ilk uygun sütun.
  // Uygun yer bulunmazsa o aşamada öğretmen olmaz. Yer her açılışta aynıdır.
  function placeTeachers(world) {
    var lv = world.level || {}, base = world.baseRow, out = [];
    var moving = {}, spikes = {};
    world.platforms.forEach(function (p) {
      var c0 = Math.round(p.x0 / T), n = p.vertical ? 3 : 7;
      for (var q = -1; q <= n; q++) moving[c0 + q] = true;
    });
    world.spikes.forEach(function (s) { spikes[s.col] = true; });

    function ground(c) {
      if (c < 0 || c >= world.cols || moving[c] || spikes[c]) return -1;
      for (var r = base; r < world.rows; r++) {
        if (world.crumbleAt[c + "," + r]) return -1;
        if (world.tiles[r][c] === "#") return r;
        if (world.tiles[r][c] === "G") return -1;
      }
      return -1;
    }
    function fits(c, half, gap) {
      var h = ground(c);
      if (h < base + 4) return -1;
      for (var x = c - half; x <= c + half; x++) {
        if (ground(x) !== h) return -1;
        for (var r = h - 4; r < h; r++) if (world.tiles[r][x] !== ".") return -1;
      }
      for (var i = 0; i < world.bubbles.length; i++) {
        var b = world.bubbles[i];
        if (!b.bonus && Math.abs(b.cx / T - 0.5 - c) < gap) return -1;
      }
      if (world.flag && Math.abs(world.flag.x / T - c) < 4) return -1;
      return h;
    }

    var tries = [[2, 4], [1, 4], [1, 3], [1, 2]];
    (lv.regions || []).forEach(function (reg, ri) {
      for (var k = 0; k < tries.length; k++) {
        for (var c = reg.start + (ri === 0 ? 7 : 3); c <= reg.end - 4; c++) {
          var h = fits(c, tries[k][0], tries[k][1]);
          if (h < 0) continue;
          var tc = new Teacher(c * T + T / 2, h * T);
          tc.region = ri;
          out.push(tc);
          return;
        }
      }
    });
    world.teachers = out;
    return out;
  }

  // İpucu kartındaki portre
  function drawPortrait(canvas) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var k = canvas.height / 112;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawTeacher(ctx, canvas.width / k / 2 - 3, 109, 1.2, 1, 0.8);
  }

  window.Entities.Teacher = Teacher;
  window.Entities.teacherName = NAME;
  window.Entities.placeTeachers = placeTeachers;
  window.Entities.drawTeacherPortrait = drawPortrait;
})();
