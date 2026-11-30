// Sarmaşık (isteğe bağlı bonus, şimdilik yalnız 5. sınıf 1. bölümün 1. aşaması). Ayrıntı: docs/SARMASIK.md
//  - Yeşil sembollü tuğlaya (Y) alttan vurulunca sarmaşık büyür; öğrenci zıpla tuşunu basılı tutarak tırmanır.
//  - Tepedeki alan normal gökyüzünün üstündedir; zıplayarak ulaşılamaz. Düşen öğrenci geri çıkamaz (sarmaşık kurur).
// teacher.js'ten sonra yüklenir: 4. sınıf haritaları kopyalanmış olur, onlara dokunulmaz.
(function () {
  "use strict";
  var C = window.CONFIG, T = C.TILE;
  var EXTRA = 14;          // haritanın üstüne eklenen satır
  var CLIMB = 190;         // tırmanma hızı (px/sn)
  var GROW = 620;          // büyüme hızı (px/sn)
  var GRAB = 16;           // sarmaşığa tutunma uzaklığı (px)

  // Tepedeki platformlar: [ilk sütun, uzunluk, satır]; her birinin 4 satır üstünde bir kelime balonu
  var SPOTS = [[0, 5, 9], [7, 5, 8], [14, 5, 9], [21, 5, 9], [28, 5, 9], [35, 5, 8], [42, 5, 9], [49, 3, 8]];

  // ---- Harita ----
  function addVine(lv, col, brickRow) {
    if (!lv || lv.vine) return;
    var W = lv.map[0].length, g = [], r, c;
    for (r = 0; r < EXTRA; r++) {
      g.push([]);
      for (c = 0; c < W; c++) g[r].push((lv.gateCols || []).indexOf(c) >= 0 ? "G" : ".");
    }
    g = g.concat(lv.map.map(function (row) { return row.split(""); }));
    var br = brickRow + EXTRA, ground = br;
    while (ground < g.length && g[ground][col] !== "#") ground++;
    for (r = 0; r < ground; r++) {
      var t = g[r][col];
      if (r === br ? t !== "=" : t !== ".") { console.error("vine.js: sütun uygun değil " + col + "," + r + " " + t); return; }
    }
    g[br][col] = "Y";
    SPOTS.forEach(function (s, i) {
      for (c = 0; c < s[1]; c++) g[s[2]][s[0] + c] = "-";
      g[s[2] - 1][s[0]] = g[s[2] - 1][s[0] + s[1] - 1] = "*";
      var n = SPOTS[i + 1];
      if (n) g[Math.min(s[2], n[2]) - 3][s[0] + s[1]] = "*"; // boşluğun üstünde
    });
    lv.map = g.map(function (row) { return row.join(""); });
    lv.skyRows = (lv.skyRows || 0) + EXTRA;
    var top = SPOTS.filter(function (s) { return col >= s[0] && col < s[0] + s[1]; })[0];
    lv.vine = {
      col: col, row: br, ground: ground, top: top[2], extra: EXTRA,
      bubbles: SPOTS.map(function (s) { return { col: s[0] + Math.floor(s[1] / 2), row: s[2] - 4 }; })
    };
  }
  var l5 = window.Grades ? window.Grades.get(5).levels : window.LEVELS;
  addVine(l5 && l5[0], 23, 22);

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
    // Büyüyen ucu geçemez
    if (I.jump) p.y = Math.min(p.y, Math.max(p.y - CLIMB * dt, this.tip - p.h - 1));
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
  W.respawnPlayer = function () { this.player.climbing = false; baseRespawn.call(this); };

  var baseTiles = W.drawTiles;
  W.drawTiles = function (ctx) {
    baseTiles.call(this, ctx);
    var v = this.vine;
    if (!v) return;
    if (this.tileAt(v.spec.col, v.spec.row) === "Y") drawVineBrick(ctx, v.spec.col, v.spec.row, this.time);
    v.draw(ctx, this.camera);
  };
})();
