// Sarmaşık (isteğe bağlı bonus; 5. ve 4. sınıfın bütün bölümlerinin 1. aşamasında). Ayrıntı: docs/SARMASIK.md
//  - Yeşil sembollü tuğlaya (Y) alttan vurulunca sarmaşık büyür; öğrenci zıpla tuşunu basılı tutarak tırmanır.
//  - Tepedeki alan normal gökyüzünün üstündedir; zıplayarak ulaşılamaz. Düşen öğrenci geri çıkamaz (sarmaşık kurur).
// grades.js ve teacher.js'ten sonra yüklenir: 4. sınıf haritaları hazır olur, her haritada ayrı yer aranır.
(function () {
  "use strict";
  var C = window.CONFIG, T = C.TILE;
  var EXTRA = 14;          // haritanın üstüne eklenen satır
  var CLIMB = 190;         // tırmanma hızı (px/sn)
  var GROW = 620;          // büyüme hızı (px/sn)
  var GRAB = 16;           // sarmaşığa tutunma uzaklığı (px)

  var TOP = 9, LOW_STEP = 2; // tepe platformlarının satırı; alttaki basamağın zeminden yüksekliği
  var MAX_WORDS = 8;         // tepedeki en çok platform (kelime)

  // ---- Harita ----
  // İlk aşamanın ortasına en yakın uygun yer: zeminden 2 satır yukarıda ya da kuleye bitişik "-" basamak, onun 4 satır üstünde tuğla sırası,
  // sıranın ortasında yeşil tuğla (Y). Basamak kırılmaz: öbür tuğlalar kırılsa da Y'ye vurulabilir.
  function findSpot(lv) {
    var m = lv.map, W = m[0].length, base = lv.skyRows || 0, reg = lv.regions[0], R = m.length;
    var moving = {}, burger = -99, best = null, r, c, q;
    for (r = 0; r < R; r++) for (c = 0; c < W; c++) {
      var n = m[r][c] === "H" ? 7 : (m[r][c] === "V" ? 3 : 0);
      for (q = 0; q < n; q++) moving[c + q] = true;
      if (m[r][c] === "M" && c <= reg.end) burger = c;
    }
    function ground(col) {
      for (var y = base; y < R; y++) if (m[y][col] === "#") return y;
      return -1;
    }
    function clear(c0, c1, y0, y1) {
      for (var x = c0; x <= c1; x++) for (var y = y0; y <= y1; y++) {
        var t = (m[y] || "")[x];
        if (t !== "." && t !== "e" && t !== "E") return false;
      }
      return true;
    }
    function has(ch, c0, c1, y0, y1) {
      for (var x = c0; x <= c1; x++) for (var y = y0 || 0; y <= (y1 == null ? R - 1 : y1); y++) if ((m[y] || "")[x] === ch) return true;
      return false;
    }
    function edge(col) { var y = ground(col); return y < 0 ? R : y; } // çukur en alçak zemin sayılır
    var goal = (reg.start + reg.end) / 2;
    function consider(c, step, h, stack) { // stack: altına dizilen basamak sayısı
      var br = step - 4;
      if (c < reg.start + 8 || c > reg.end - 5 || br < base + 3 || Math.abs(c - burger) < 4) return;
      if ((lv.teacherSpots || []).some(function (s) { return Math.abs(s.col - c) < 7; })) return;
      if (moving[c - 1] || moving[c] || moving[c + 1]) return;
      if (!clear(c - 1, c + 1, br - 2, step)) return;
      for (var y = step + 1; y < h; y++) if (".eE=-".indexOf(m[y][c]) < 0) return;
      // Balon: sarmaşığın sütununda hiç; sıçrama yolunun yakınında yok (kafa tuğla yerine balona çarpmasın)
      if (has("W", c, c) || has("B", c, c) || has("W", c - 2, c + 2, br - 1, step + 1)) return;
      var planks = 0, r, t;
      for (r = 0; r < br; r++) {
        t = m[r][c];
        if (t === "-") planks++;
        else if (t === "=") planks += 2; // gökyüzü tuğlası yalnız ektir: sütundan kaldırılır
        else if (t !== "." && t !== "*") return;
      }
      // Yanına her iki yanda 1-2 tuğla
      var left = clear(c - 2, c - 2, br - 2, br + 1) && !moving[c - 2] ? 2 : 1;
      var right = clear(c + 2, c + 2, br - 2, br + 1) && !moving[c + 2] ? 2 : 1;
      var cost = Math.abs(c - goal) + planks + (4 - left - right) + (stack || 0) * 2;
      if (!best || cost < best.cost) best = { col: c, row: br, step: step, ground: h, left: left, right: right, stack: stack || 0, cost: cost };
    }
    for (c = reg.start; c <= reg.end; c++) {
      var h = ground(c);
      if (h < 0) continue;
      // Yerde basamak
      if (edge(c - 1) >= h && edge(c + 1) >= h) for (var n = 0; n < 3; n++) {
        if (clear(c - 1, c + 1, h - LOW_STEP * (n + 1), h - 1)) consider(c, h - LOW_STEP * (n + 1), h, n);
      }
      // Kulenin basamağına bitişik
      for (r = base; r < h - 1; r++) if (m[r][c - 2] === "-" || m[r][c + 2] === "-") consider(c, r, h);
    }
    return best;
  }

  function addVine(lv) {
    if (!lv || lv.vine || !lv.regions) return;
    var sp = findSpot(lv);
    if (!sp) { console.error("vine.js: sarmaşığa yer yok, bölüm " + lv.id); return; }
    var W = lv.map[0].length, reg = lv.regions[0], g = [], r, c, k;
    for (r = 0; r < EXTRA; r++) {
      g.push([]);
      for (c = 0; c < W; c++) g[r].push((lv.gateCols || []).indexOf(c) >= 0 ? "G" : ".");
    }
    g = g.concat(lv.map.map(function (row) { return row.split(""); }));
    var br = sp.row + EXTRA;
    for (c = sp.col - sp.left; c <= sp.col + sp.right; c++) g[br][c] = "=";
    for (k = 0; k <= sp.stack; k++) for (c = sp.col - 1; c <= sp.col + 1; c++) g[sp.step + EXTRA + k * LOW_STEP][c] = "-";
    g[br][sp.col] = "Y";
    for (r = 0; r < sp.ground + EXTRA; r++) if (g[r][sp.col] === "=") g[r][sp.col] = "."; // sarmaşığın yolu açık olsun

    // Tepe: sarmaşığın iki yanına 7 sütun arayla 5'lik platformlar (kenarda kısalır), her birinin 4 satır üstünde balon
    var spots = [];
    for (k = 0; spots.length < MAX_WORDS && k < 2 * MAX_WORDS; k++) {
      var d = (k % 2 ? 1 : -1) * Math.ceil(k / 2), mid = sp.col + d * 7;
      var c0 = Math.max(reg.start, mid - 2), c1 = Math.min(reg.end - 1, mid + 2);
      if (c1 - c0 < 2) continue;
      spots.push({ c0: c0, c1: c1, row: d % 2 ? TOP - 1 : TOP });
    }
    spots.sort(function (a, b) { return a.c0 - b.c0; });
    spots.forEach(function (s, i) {
      for (c = s.c0; c <= s.c1; c++) g[s.row][c] = "-";
      g[s.row - 1][s.c0] = g[s.row - 1][s.c1] = "*";
      var n = spots[i + 1];
      if (n) g[Math.min(s.row, n.row) - 3][s.c1 + 1] = "*"; // boşluğun üstünde
    });
    lv.map = g.map(function (row) { return row.join(""); });
    lv.skyRows = (lv.skyRows || 0) + EXTRA;
    if (lv.teacherSpots) lv.teacherSpots = lv.teacherSpots.map(function (s) { return { col: s.col, row: s.row + EXTRA }; });
    lv.vine = {
      col: sp.col, row: br, step: sp.step + EXTRA, ground: sp.ground + EXTRA, top: TOP, extra: EXTRA,
      bubbles: spots.map(function (s) { return { col: Math.floor((s.c0 + s.c1) / 2), row: s.row - 4 }; })
    };
  }
  (window.Grades ? window.Grades.list : [5]).forEach(function (g) {
    ((window.Grades ? window.Grades.get(g).levels : window.LEVELS) || []).forEach(addVine);
  });

  // ---- Sarmaşık ----
  // state: hidden -> growing -> grown -> arrived (tepeye çıkıldı) -> fallen (kurur, bir daha çıkılmaz)
  function Vine(spec) {
    this.spec = spec;
    this.x = spec.col * T + T / 2;
    this.topY = spec.top * T;
    this.brickY = spec.row * T + T / 2;
    this.groundY = spec.ground * T;
    this.tip = this.root = this.brickY;
    this.fallY = this.topY + T * 3;   // ayak bunun altına inerse düşmüş sayılır
    this.state = "hidden";
    this.t = 0;
    this.dry = 0;
    this.events = [];                 // Game okur: sprout | arrive | fall
  }

  Vine.prototype.sprout = function () {
    if (this.state !== "hidden") return;
    this.state = "growing";
    this.events.push("sprout");
  };

  Vine.prototype.climbable = function () { return this.state === "growing" || this.state === "grown"; };

  Vine.prototype.update = function (dt, world) {
    this.t += dt;
    var p = world.player;
    if (this.state === "growing") {
      this.tip = Math.max(this.topY, this.tip - GROW * dt);
      this.root = Math.min(this.groundY, this.root + GROW * 0.6 * dt);
      if (this.tip <= this.topY && this.root >= this.groundY) this.state = "grown";
    } else if (this.state === "arrived" && p.y + p.h > this.fallY) {
      this.state = "fallen";
      this.events.push("fall");
    }
    if (this.state === "fallen") this.dry = Math.min(1, this.dry + dt / 1.6);
  };

  // Tırmanma; oyuncuyu bu adımda sarmaşık yönettiyse true
  Vine.prototype.control = function (p, dt) {
    var I = window.Input || {}, cx = p.x + p.w / 2;
    if (!this.climbable() || I.left || I.right) { p.climbing = false; return false; }
    if (!p.climbing) {
      var inReach = p.y + p.h > this.tip && p.y < this.root;
      if (!I.jump || !inReach || Math.abs(cx - this.x) > GRAB) return false;
      p.climbing = true;
    }
    p.anim += dt;
    p.invuln = Math.max(0, p.invuln - dt);
    p.vx = p.vy = 0;
    p.onGround = false;
    p.ground = null;
    p.coyote = p.jumpBuffer = 0;
    p.canCut = false;
    var dx = this.x - cx, step = 320 * dt;
    p.x += Math.abs(dx) < step ? dx : (dx < 0 ? -step : step);
    if (I.jump) {
      var y0 = p.y;
      // El el üstünde: hız dalgalanır. Büyüyen ucu geçemez.
      p.climbT = (p.climbT || 0) + dt;
      var v = CLIMB * (0.6 + 0.65 * Math.abs(Math.sin(p.climbT * 8)));
      p.y = Math.min(p.y, Math.max(p.y - v * dt, this.tip - p.h - 1));
      if (p.y === y0) p.climbT -= dt; // ilerlemiyorsa asılı durur
    }
    if (this.state === "grown" && p.y + p.h <= this.topY) {
      p.y = this.topY - p.h - 1;
      p.climbing = false;
      this.state = "arrived";
      this.events.push("arrive");
    }
    return true;
  };

  Vine.prototype.draw = function (ctx, cam) {
    if (this.state === "hidden" || this.dry >= 1) return;
    var self = this;
    var y0 = this.tip + (this.root - this.tip) * this.dry, y1 = this.root;
    var a = Math.max(y0, cam.y - 40), b = Math.min(y1, cam.y + C.HEIGHT + 40);
    if (b <= a || this.x < cam.x - 60 || this.x > cam.x + C.WIDTH + 60) return;
    function sx(y) { return self.x + Math.sin(y * 0.045 + Math.sin(self.t * 1.5) * 0.3) * 5; }
    var dry = this.state === "fallen";
    ctx.save();
    ctx.globalAlpha *= 1 - this.dry * 0.5;
    ctx.lineCap = ctx.lineJoin = "round";
    [[9, dry ? "#5C4526" : "#1F6B33"], [5, dry ? "#8C6B3C" : "#3FA34D"]].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(sx(a), a);
      for (var y = a + 8; y < b; y += 8) ctx.lineTo(sx(y), y);
      ctx.lineTo(sx(b), b);
      ctx.lineWidth = s[0]; ctx.strokeStyle = s[1]; ctx.stroke();
    });
    for (var i = Math.ceil(a / 26); i * 26 < b; i++) {
      var ly = i * 26, d = i % 2 ? 1 : -1, sway = Math.sin(this.t * 2 + i) * 0.12;
      ctx.save();
      ctx.translate(sx(ly), ly);
      ctx.scale(d, 1);
      ctx.rotate(-0.45 + sway);
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(10, -10, 21, -1);
      ctx.quadraticCurveTo(11, 8, 2, 0);
      ctx.fillStyle = dry ? "#A98348" : (i % 3 ? "#5CC15E" : "#86D96B"); ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = dry ? "#5C4526" : "#1F6B33"; ctx.stroke();
      ctx.restore();
    }
    // Büyürken kıvrık uç
    if (this.state === "growing" && y0 === a) {
      ctx.beginPath();
      ctx.arc(sx(a) + 7, a, 7, Math.PI, Math.PI * 2.6);
      ctx.lineWidth = 4; ctx.strokeStyle = "#3FA34D"; ctx.stroke();
    }
    ctx.restore();
  };

  // Yeşil tuğla: üstünde filiz sembolü
  function drawVineBrick(ctx, c, r, t) {
    var x = c * T, y = r * T;
    ctx.save();
    ctx.fillStyle = "rgba(150,255,140," + (0.3 + 0.15 * Math.sin(t * 4)) + ")";
    ctx.fillRect(x - 3, y - 3, T + 6, T + 6);
    ctx.fillStyle = "#2E9E4F"; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = "#55C46F"; ctx.fillRect(x, y, T, 5);
    ctx.strokeStyle = "#166332"; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
    ctx.strokeStyle = "#F4FFE8"; ctx.fillStyle = "#F4FFE8"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 18, y + 29); ctx.quadraticCurveTo(x + 16, y + 22, x + 18, y + 16); ctx.stroke();
    [-1, 1].forEach(function (d) {
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 18);
      ctx.quadraticCurveTo(x + 18 + d * 2, y + 8, x + 18 + d * 12, y + 8);
      ctx.quadraticCurveTo(x + 18 + d * 12, y + 18, x + 18, y + 18);
      ctx.fill();
    });
    ctx.restore();
  }

  // ---- Dünyaya bağlama ----
  var World = window.World, P = window.Entities.Player.prototype, W = World.prototype;

  var baseFrom = World.fromLevel;
  World.fromLevel = function (level) {
    var w = baseFrom.call(World, level);
    w.vine = level && level.vine ? new Vine(level.vine) : null;
    return w;
  };

  var baseBreak = W.breakBrick;
  W.breakBrick = function (col, row) {
    if (!this.vine || this.tileAt(col, row) !== "Y") return baseBreak.call(this, col, row);
    this.tiles[row][col] = "=";               // parçacıklar için sıradan tuğla gibi kırılır
    baseBreak.call(this, col, row);
    this.particles.slice(-8).forEach(function (p, i) { p.color = i % 2 ? "#55C46F" : "#2E9E4F"; });
    this.vine.sprout();
    return "Y";
  };

  var basePlayer = P.update;
  P.update = function (dt, world) {
    if (world.vine && world.vine.control(this, dt)) return;
    basePlayer.call(this, dt, world);
  };
  var baseHit = P.takeHit;
  P.takeHit = function (src) { this.climbing = false; baseHit.call(this, src); };

  var baseUpdate = W.update;
  W.update = function (dt) {
    baseUpdate.call(this, dt);
    if (this.vine) this.vine.update(dt, this);
  };
  var baseRespawn = W.respawnPlayer;
  W.respawnPlayer = function () { this.player.climbing = false; return baseRespawn.apply(this, arguments); };

  var baseTiles = W.drawTiles;
  W.drawTiles = function (ctx) {
    baseTiles.call(this, ctx);
    var v = this.vine;
    if (!v) return;
    if (this.tileAt(v.spec.col, v.spec.row) === "Y") drawVineBrick(ctx, v.spec.col, v.spec.row, this.time);
    v.draw(ctx, this.camera);
  };
})();
