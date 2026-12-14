// Varlıklar ve dünya: oyuncu, düşmanlar, balonlar, platformlar, çizim.
// Global: window.Entities, window.World
(function () {
  "use strict";

  var C = window.CONFIG;
  var T = C.TILE;
  var BUBBLE_FONT = "bold 20px 'Trebuchet MS', Verdana, Arial, sans-serif";

  // ------------------------------------------------------------------
  // Yardımcılar
  // ------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function approach(v, target, delta) {
    if (v < target) return Math.min(v + delta, target);
    if (v > target) return Math.max(v - delta, target);
    return v;
  }

  function hash(c, r) {
    var h = (c * 374761393 + r * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function parseHex(hex) {
    var s = String(hex || "#4F8EF7").replace("#", "");
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    if (s.length !== 6 || isNaN(n)) n = 0x4F8EF7;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mix(a, b, t) {
    var A = typeof a === "string" ? parseHex(a) : a;
    var B = typeof b === "string" ? parseHex(b) : b;
    return [
      Math.round(A[0] + (B[0] - A[0]) * t),
      Math.round(A[1] + (B[1] - A[1]) * t),
      Math.round(A[2] + (B[2] - A[2]) * t)
    ];
  }

  function rgb(c, alpha) {
    if (alpha == null) return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + alpha + ")";
  }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2);
  }

  var measureCtx = null;
  function measureText(text) {
    try {
      if (!measureCtx) {
        var cv = document.createElement("canvas");
        measureCtx = cv.getContext("2d");
      }
      measureCtx.font = BUBBLE_FONT;
      var m = measureCtx.measureText(text);
      if (m && m.width > 0) return m.width;
    } catch (e) { /* tahmine düş */ }
    return String(text).length * 11.5;
  }

  // ------------------------------------------------------------------
  // Karo çarpışması (önce x, sonra y)
  // ------------------------------------------------------------------
  // x ekseninde hareket et ve # = karolarına (ve harita sol/sağ dışına) göre çöz.
  function moveX(e, dx, world) {
    if (!dx) return false;
    e.x += dx;
    var r0 = Math.floor(e.y / T);
    var r1 = Math.floor((e.y + e.h - 0.001) / T);
    var r, col;
    if (dx > 0) {
      col = Math.floor((e.x + e.w - 0.001) / T);
      for (r = r0; r <= r1; r++) {
        if (world.isFullSolid(col, r)) { e.x = col * T - e.w; return true; }
      }
    } else {
      col = Math.floor(e.x / T);
      for (r = r0; r <= r1; r++) {
        if (world.isFullSolid(col, r)) { e.x = (col + 1) * T; return true; }
      }
    }
    return false;
  }

  // y ekseninde hareket et. Döner: { landed, ground (null|"tile"|nesne), bumped }
  // oneWay: üstten katı yüzeyler listesi (x, y, w, prevY)
  function moveY(e, dy, world, oneWay) {
    var res = { landed: false, ground: null, bumped: false };
    if (!dy) return res;
    var prevBottom = e.y + e.h;
    e.y += dy;
    var c0 = Math.floor(e.x / T);
    var c1 = Math.floor((e.x + e.w - 0.001) / T);
    var c;
    if (dy > 0) {
      var bestTop = Infinity;
      var bestGround = null;
      var row = Math.floor((e.y + e.h - 0.001) / T);
      var rowTop = row * T;
      if (prevBottom <= rowTop + 0.5) {
        for (c = c0; c <= c1; c++) {
          if (world.isFullSolid(c, row) || world.isOneWayTile(c, row)) { bestTop = rowTop; bestGround = "tile"; break; }
        }
      }
      if (oneWay) {
        for (var i = 0; i < oneWay.length; i++) {
          var s = oneWay[i];
          if (!s.isSurface()) continue;
          if (e.x + e.w <= s.x || e.x >= s.x + s.w) continue;
          var prevTop = s.prevY == null ? s.y : s.prevY;
          if (prevBottom <= Math.max(s.y, prevTop) + 1 && e.y + e.h >= s.y && s.y < bestTop) {
            bestTop = s.y;
            bestGround = s;
          }
        }
      }
      if (bestGround) {
        e.y = bestTop - e.h;
        res.landed = true;
        res.ground = bestGround;
      }
    } else {
      // Kafa çarpması: birden çok katı karo varsa gövdenin ortasına en yakın olanı say
      var rowU = Math.floor(e.y / T);
      var mid = e.x + e.w / 2, bestD = Infinity;
      for (c = c0; c <= c1; c++) {
        if (!world.isFullSolid(c, rowU)) continue;
        var dc = Math.abs((c + 0.5) * T - mid);
        if (dc < bestD) { bestD = dc; res.bumpCol = c; res.bumpRow = rowU; }
        res.bumped = true;
      }
      if (res.bumped) e.y = (rowU + 1) * T;
    }
    return res;
  }

  // ------------------------------------------------------------------
  // Oyuncu: "Kelime Kuşu"
  // ------------------------------------------------------------------
  function Player(x, y) {
    this.w = C.PLAYER_W;
    this.h = C.PLAYER_H;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.ground = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.canCut = false;
    this.invuln = 0;
    this.anim = 0;
    this.flap = 0;
    // Olay bayrakları (Game okur ve sıfırlar)
    this.hurt = false;
    this.fellOut = false;
    this.jumped = false;
    this.stomped = false; // ek: düşman ezildi (puan/ses için isteğe bağlı)
    this.brickBroken = false; // ek: kafayla tuğla kırıldı (ses için)
    this.landed = false;      // ek: hızlı düşüşten sonra yere indi (ses için)
    this.crumbled = false;    // ek: çöken bloğa yeni basıldı (ses için)
    this.grew = false;        // ek: hamburger yedi (ses için)
    this.starsGot = 0;        // ek: bu karede toplanan yıldız
    this.big = false;
    this.scaleK = 1;          // çizim ölçeği (yumuşak geçiş)
    this._outReported = false;
  }

  // Büyüme / küçülme. Kutu tek karoluk geçitlerden sığacak kadar büyür; çizim daha büyüktür.
  Player.prototype.setBig = function (on, world) {
    on = !!on;
    if (on === this.big) return;
    this.big = on;
    var w = on ? C.BIG_W : C.PLAYER_W, h = on ? C.BIG_H : C.PLAYER_H;
    this.x += (this.w - w) / 2;
    if (this.onGround || !on) this.y += this.h - h; // ayaklar yerinde; havada büyürken baş yerinde kalır
    this.w = w;
    this.h = h;
    if (on && world) {
      // Duvara gömülme olmasın
      var r0 = Math.floor(this.y / T), r1 = Math.floor((this.y + h - 0.001) / T);
      for (var r = r0; r <= r1; r++) {
        var cl = Math.floor(this.x / T), cr = Math.floor((this.x + w - 0.001) / T);
        if (cl === cr) continue;
        if (world.isFullSolid(cl, r)) this.x = (cl + 1) * T;
        else if (world.isFullSolid(cr, r)) this.x = cr * T - w;
      }
    }
  };

  Player.prototype.update = function (dt, world) {
    var I = window.Input || {};
    this.anim += dt;
    this.scaleK = approach(this.scaleK, this.big ? 1.35 : 1, dt * 1.6);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    if (this.y > world.pixelHeight + 100) {
      if (!this._outReported) {
        this._outReported = true;
        this.fellOut = true;
      }
      return;
    }

    // Hareketli platform üstündeysek platformla birlikte taşın
    if (this.ground && this.ground !== "tile" && this.ground.isSurface && this.ground.isSurface()) {
      var g = this.ground;
      if (g.dx) moveX(this, g.dx, world);
      this.y = g.y - this.h;
    }

    // Yatay
    var dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (dir !== 0) this.facing = dir;
    var accel = this.onGround ? C.ACCEL : C.AIR_ACCEL;
    this.vx = approach(this.vx, dir * C.RUN_SPEED, accel * dt);

    // Zıplama: jump buffer + coyote time
    if (this.onGround) this.coyote = C.COYOTE;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (I.jumpPressed) this.jumpBuffer = C.JUMP_BUFFER;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = C.JUMP_VELOCITY;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.ground = null;
      this.canCut = true;
      this.jumped = true;
      this.flap = 0.35;
      this.jumpFromX = this.x + this.w / 2; // zıplamanın başladığı yer (balon seçimi için)
      this.jumpFromVx = this.vx;            // zıplamadaki yatay hız: koşarak zıplayan balona vurmaz
    }

    // Değişken zıplama yüksekliği
    if (this.canCut && !I.jump && this.vy < 0) {
      this.vy *= C.JUMP_CUT;
      this.canCut = false;
    }
    if (this.vy >= 0) this.canCut = false;

    // Yerçekimi
    this.vy = Math.min(this.vy + C.GRAVITY * dt, C.MAX_FALL);

    // Önce x, sonra y
    if (moveX(this, this.vx * dt, world)) this.vx = 0;
    var res = moveY(this, this.vy * dt, world, world.oneWay);
    if (res.landed) {
      if (!this.onGround && this.vy > 420) this.landed = true;
      this.vy = 0;
      this.onGround = true;
      this.ground = res.ground;
      if (res.ground && res.ground.trigger) {
        if (res.ground.state === "solid") this.crumbled = true;
        res.ground.trigger();
      }
    } else {
      this.onGround = false;
      this.ground = null;
      if (res.bumped && this.vy < 0) {
        this.vy = 0;
        var hit = world.breakBrick(res.bumpCol, res.bumpRow);
        if (hit) this.brickBroken = true;
        if (hit === "M") { this.grew = true; this.setBig(true, world); }
      }
    }

    if (this.flap > 0) this.flap = Math.max(0, this.flap - dt);

    // Dikenler
    if (this.invuln <= 0) {
      for (var i = 0; i < world.spikes.length; i++) {
        if (overlaps(this, world.spikes[i])) { this.takeHit(world.spikes[i]); break; }
      }
    }
  };

  // Hasar: bayrak + kısa geri tepme + dokunulmazlık (tekrar tekrar hasarı önler)
  Player.prototype.takeHit = function (src) {
    if (this.invuln > 0) return;
    this.hurt = true;
    this.invuln = C.INVULN;
    var sc = src ? src.x + src.w / 2 : this.x;
    var away = (this.x + this.w / 2) < sc ? -1 : 1;
    this.vx = away * C.RUN_SPEED * 1.1;
    this.vy = C.STOMP_BOUNCE * 0.8;
    this.onGround = false;
    this.ground = null;
    this.canCut = false;
  };

  Player.prototype.draw = function (ctx) {
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return; // yanıp sönme
    var cx = this.x + this.w / 2;
    var by = this.y + this.h;
    var walking = this.onGround && Math.abs(this.vx) > 20;
    var ph = this.anim * 13;
    var bob = walking ? -Math.abs(Math.sin(ph)) * 3 : 0;
    var tilt = walking ? Math.sin(ph) * 0.13 : (this.onGround ? 0 : clamp(this.vy / 2500, -0.18, 0.18));
    var airborne = !this.onGround;

    ctx.save();
    ctx.translate(cx, by + bob);
    ctx.scale(this.facing, 1);
    ctx.rotate(tilt);
    var pose = this.pose; // 4. sınıf duruşu (drawPlayer yazar); yoksa eski çizim
    capa(this, ctx, "ayak", 0, 0);
    capa(this, ctx, "bas", 2, -36);
    capa(this, ctx, "sirt", -13, -18);

    // Bacaklar
    ctx.strokeStyle = "#D9631E";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    var l1 = walking ? Math.sin(ph) * 3 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, -5); ctx.lineTo(-4 + l1, 0); ctx.lineTo(-1 + l1, 0);
    ctx.moveTo(4, -5); ctx.lineTo(4 - l1, 0); ctx.lineTo(7 - l1, 0);
    ctx.stroke();

    // Kuyruk tüyleri
    ctx.fillStyle = "#F07C1B";
    ctx.beginPath();
    ctx.moveTo(-13, -16); ctx.lineTo(-21, -20); ctx.lineTo(-19, -13); ctx.lineTo(-22, -9); ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    giy(this, ctx, "sirtArka", "kus", 0, 0);

    // Gövde
    ellipse(ctx, 0, -17, 15, 14.5);
    ctx.fillStyle = "#FFB12E";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#C9620F";
    ctx.stroke();

    // Karın
    ellipse(ctx, 3, -11, 9.5, 7);
    ctx.fillStyle = "#FFE9AE";
    ctx.fill();
    giy(this, ctx, "ayak", "kus", -4 + l1, 0); // gövde ayakların üstünü örttüğü için bot gövdeden sonra
    giy(this, ctx, "ayak", "kus", 4 - l1, 0);
    giy(this, ctx, "sirtOn", "kus", 0, 0);
    giy(this, ctx, "boyun", "kus", 0, 0);

    // Tepe tüyleri
    ctx.fillStyle = "#FF7F1F";
    ellipse(ctx, -2, -32, 2.8, 5.5, -0.35); ctx.fill();
    ellipse(ctx, 3, -32.5, 2.4, 4.8, 0.3); ctx.fill();

    // Kanat (havada çırpar)
    var wingAng;
    if (airborne) wingAng = -0.4 + Math.sin(this.anim * 32) * 0.85;
    else if (walking) wingAng = Math.sin(ph) * 0.25;
    else wingAng = Math.sin(this.anim * 2.5) * 0.08;
    var wingUp = pose ? Math.max(pose.wave, pose.dance) : 0;
    if (wingUp) { // kanat sallama ya da dansta kanat açma: kanat sırttan yukarı kalkar, başın arkasından görünür
      var up = pose.dance ? 2.3 + Math.sin(pose.danceT * 30) * 0.35 : 2.2 + Math.sin(pose.waveT * 14) * 0.45;
      wingAng += (up - wingAng) * wingUp;
    }
    ctx.save();
    ctx.translate(-5 - 4 * wingUp, -18 - 6 * wingUp);
    ctx.rotate(wingAng);
    if (wingUp) ctx.scale(1 + 0.25 * wingUp, 1 + 0.25 * wingUp);
    capa(this, ctx, "el", -3, 10);
    ellipse(ctx, -3, 3, 5, 8, 0.25);
    ctx.fillStyle = "#F28A1E";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#C9620F";
    ctx.stroke();
    ctx.restore();

    // Gözler (büyük)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#5A3311";
    ctx.lineWidth = 1.2;
    ellipse(ctx, 2.5, -21, 5.6, 6.4); ctx.fill(); ctx.stroke();
    ellipse(ctx, 10.5, -20.5, 4.6, 5.6); ctx.fill(); ctx.stroke();
    if (pose && pose.blink) { // göz kırpma: tüy rengi kapak + kapalı göz çizgisi
      ctx.fillStyle = "#FFB12E";
      ellipse(ctx, 2.5, -21, 5.6, 6.4); ctx.fill(); ctx.stroke();
      ellipse(ctx, 10.5, -20.5, 4.6, 5.6); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-1.5, -20.5); ctx.quadraticCurveTo(2.5, -17.8, 6.5, -20.5);
      ctx.moveTo(7, -20); ctx.quadraticCurveTo(10.5, -17.6, 14, -20);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#1E1A2E";
      var look = airborne ? (this.vy < 0 ? -1.5 : 1) : 0;
      ellipse(ctx, 4, -20.5 + look, 3, 3.4); ctx.fill();
      ellipse(ctx, 11.5, -20 + look, 2.5, 3); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ellipse(ctx, 5, -22 + look, 1.2, 1.2); ctx.fill();
      ellipse(ctx, 12.3, -21.4 + look, 1, 1); ctx.fill();
    }

    giy(this, ctx, "yuz", "kus", 0, 0);

    // Gaga
    ctx.fillStyle = "#FF5B3A";
    ctx.beginPath();
    ctx.moveTo(13, -16); ctx.lineTo(21, -13.5); ctx.lineTo(13, -11);
    ctx.closePath();
    ctx.fill();

    // Yanak
    ctx.fillStyle = "rgba(255,120,140,0.55)";
    ellipse(ctx, 5, -13.5, 2.6, 1.8); ctx.fill();
    giy(this, ctx, "bas", "kus", 0, 0);

    ctx.restore();
  };

  // ------------------------------------------------------------------
  // Düşman
  // ------------------------------------------------------------------
  function Enemy(x, y, fast) {
    this.fast = !!fast;
    this.w = 30;
    this.h = 26;
    this.x = x;
    this.y = y;
    this.vy = 0;
    this.dir = -1;
    this.speed = fast ? C.ENEMY_FAST : C.ENEMY_SLOW;
    this.alive = true;     // false olunca listeden çıkar
    this.squashed = false;
    this.squashTimer = 0;
    this.anim = Math.random() * 10;
    this.onGround = false;
  }

  Enemy.prototype.squash = function () {
    this.squashed = true;
    this.squashTimer = 0.5;
  };

  Enemy.prototype.update = function (dt, world) {
    this.anim += dt;
    if (this.squashed) {
      this.squashTimer -= dt;
      if (this.squashTimer <= 0) this.alive = false;
      return;
    }

    // Önünde duvar ya da boşluk varsa dön
    if (this.onGround) {
      var frontX = this.dir > 0 ? this.x + this.w + 1 : this.x - 1;
      var col = Math.floor(frontX / T);
      var bodyRow = Math.floor((this.y + this.h * 0.5) / T);
      var footRow = Math.floor((this.y + this.h + 1) / T);
      if (world.isSolid(col, bodyRow) || !world.isSolid(col, footRow)) this.dir = -this.dir;
    }

    var dx = this.dir * this.speed * dt;
    this.x += dx;
    // Duvar çözümü (karo + harita kenarı)
    var r0 = Math.floor(this.y / T);
    var r1 = Math.floor((this.y + this.h - 0.001) / T);
    var c = dx > 0 ? Math.floor((this.x + this.w - 0.001) / T) : Math.floor(this.x / T);
    for (var r = r0; r <= r1; r++) {
      if (world.isSolid(c, r)) {
        this.x = dx > 0 ? c * T - this.w : (c + 1) * T;
        this.dir = -this.dir;
        break;
      }
    }

    // Basit yerçekimi (altındaki çöken blok düşerse düşman da düşer)
    this.vy = Math.min(this.vy + C.GRAVITY * dt, C.MAX_FALL);
    var prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    this.onGround = false;
    var row = Math.floor((this.y + this.h - 0.001) / T);
    if (this.vy > 0 && prevBottom <= row * T + 0.5) {
      var c0 = Math.floor(this.x / T), c1 = Math.floor((this.x + this.w - 0.001) / T);
      for (var cc = c0; cc <= c1; cc++) {
        if (world.isSolid(cc, row)) {
          this.y = row * T - this.h;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    }
    if (this.y > world.pixelHeight + 100) this.alive = false;
  };

  Enemy.prototype.draw = function (ctx) {
    var cx = this.x + this.w / 2;
    var by = this.y + this.h;
    var pal = this.palette;
    var body = pal ? pal.body : (this.fast ? "#FF6F61" : "#8F74F2");
    var dark = pal ? pal.dark : (this.fast ? "#B83A30" : "#5640B5");
    var light = pal ? pal.light : (this.fast ? "#FFB3A8" : "#C9B9FF");
    ctx.save();
    ctx.translate(cx, by);

    if (this.squashed) {
      ellipse(ctx, 0, -5, 17, 5);
      ctx.fillStyle = body; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = dark; ctx.stroke();
      ctx.strokeStyle = "#2A2140"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, -6); ctx.lineTo(-3, -6);
      ctx.moveTo(3, -6); ctx.lineTo(8, -6);
      ctx.stroke();
      ctx.restore();
      return;
    }

    var step = Math.sin(this.anim * (this.fast ? 18 : 10));
    var squish = 1 + step * 0.04;

    // Ayaklar
    ctx.fillStyle = dark;
    ellipse(ctx, -7, -2 - Math.max(0, step) * 2, 5, 3); ctx.fill();
    ellipse(ctx, 7, -2 - Math.max(0, -step) * 2, 5, 3); ctx.fill();

    // Gövde (yumuşak damla)
    ctx.save();
    ctx.scale(1 / squish, squish);
    ellipse(ctx, 0, -14, 15, 12.5);
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = dark; ctx.stroke();
    ellipse(ctx, -5, -19, 5, 3, -0.4);
    ctx.fillStyle = light; ctx.fill();
    ctx.restore();

    // Süs: yavaşta yaprak filizi, hızlıda iki anten
    if (this.fast) {
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -25); ctx.lineTo(-7, -32);
      ctx.moveTo(4, -25); ctx.lineTo(7, -32);
      ctx.stroke();
      ctx.fillStyle = "#FFD23F";
      ellipse(ctx, -7, -33, 2.5, 2.5); ctx.fill();
      ellipse(ctx, 7, -33, 2.5, 2.5); ctx.fill();
    } else {
      ctx.strokeStyle = "#3C8D2F"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -31); ctx.stroke();
      ctx.fillStyle = "#6BCB4B";
      ellipse(ctx, 4, -32, 5, 2.6, -0.5); ctx.fill();
    }

    // Gözler (yürüme yönüne bakar)
    var lk = this.dir * 1.6;
    ctx.fillStyle = "#FFFFFF";
    ellipse(ctx, -5, -15, 4.5, 5); ctx.fill();
    ellipse(ctx, 5, -15, 4.5, 5); ctx.fill();
    ctx.fillStyle = "#2A2140";
    ellipse(ctx, -5 + lk, -14.5, 2.3, 2.8); ctx.fill();
    ellipse(ctx, 5 + lk, -14.5, 2.3, 2.8); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ellipse(ctx, -4.2 + lk, -15.6, 0.9, 0.9); ctx.fill();
    ellipse(ctx, 5.8 + lk, -15.6, 0.9, 0.9); ctx.fill();
    // Küçük ağız
    ctx.strokeStyle = "#2A2140"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lk, -9, 2.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    ctx.restore();
  };

  // ------------------------------------------------------------------
  // Kelime balonu
  // ------------------------------------------------------------------
  function WordBubble(cx, cy) {
    this.cx = cx;
    this.cy = cy;
    this.text = "";
    this.word = null;
    this.state = "idle";
    this.cooldown = 0;
    this.wrongTimer = 0;
    this.correctTimer = 0;
    this.t = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.h = T;
    this.w = T * 1.5;
    this.x = cx - this.w / 2;
    this.y = cy - this.h / 2;
  }

  WordBubble.prototype.setText = function (text, word) {
    this.text = text == null ? "" : String(text);
    this.word = word || null;
    var tw = measureText(this.text);
    this.w = Math.max(T * 1.5, Math.ceil(tw) + 28);
    this.h = T;
    this.x = this.cx - this.w / 2;
    this.y = this.cy - this.h / 2;
  };

  WordBubble.prototype.flashWrong = function () {
    this.wrongTimer = 0.45;
    this.cooldown = C.WRONG_COOLDOWN;
  };

  WordBubble.prototype.markCorrect = function () {
    if (this.state !== "idle") return;
    this.state = "correct";
    this.correctTimer = 0.4;
  };

  WordBubble.prototype.update = function (dt) {
    this.t += dt;
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.wrongTimer > 0) this.wrongTimer = Math.max(0, this.wrongTimer - dt);
    if (this.state === "correct") {
      this.correctTimer -= dt;
      if (this.correctTimer <= 0) { this.correctTimer = 0; this.state = "gone"; }
    }
  };

  WordBubble.prototype.draw = function (ctx) {
    if (this.state === "gone" || !this.text) return;
    var fy = Math.sin(this.t * 2.2 + this.phase) * 4;
    var shake = this.wrongTimer > 0 ? Math.sin(this.t * 70) * 5 * (this.wrongTimer / 0.45) : 0;
    var w = this.w, h = this.h;
    var fill = "#FFFFFF", stroke = "#2C3E57", txt = "#1B2636";
    if (this.bonus) { fill = "#FFE58A"; stroke = "#B8860B"; }
    var alpha = 1, scale = 1;

    if (this.state === "correct") {
      var k = 1 - this.correctTimer / 0.4;
      scale = 1 + 0.35 * k;
      alpha = 1 - k * 0.9;
      fill = "#CFF7C8"; stroke = "#2E9E44"; txt = "#145A22";
    } else if (this.wrongTimer > 0) {
      fill = "#FFD9D6"; stroke = "#E0362C"; txt = "#8A1810";
    } else if (this.cooldown > 0) {
      alpha = 0.45;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(this.cx + shake, this.cy + fy);
    ctx.scale(scale, scale);

    // İp
    ctx.strokeStyle = "rgba(44,62,87,0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.quadraticCurveTo(4, h / 2 + 8, -1, h / 2 + 15);
    ctx.stroke();

    // Doğru: yeşil parlama halkası
    if (this.state === "correct") {
      ctx.fillStyle = "rgba(90,220,110,0.35)";
      rrect(ctx, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 18);
      ctx.fill();
    }

    // Gölge
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    rrect(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 13);
    ctx.fill();

    // Kutu
    rrect(ctx, -w / 2, -h / 2, w, h, 13);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Parıltı
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ellipse(ctx, -w / 2 + 12, -h / 2 + 7, 6, 2.5, -0.2);
    ctx.fill();

    // Metin
    ctx.fillStyle = txt;
    ctx.font = BUBBLE_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.text, 0, 1);

    ctx.restore();
  };

  // ------------------------------------------------------------------
  // Hareketli platform (üstten katı)
  // ------------------------------------------------------------------
  function MovingPlatform(x, y, vertical) {
    this.vertical = !!vertical;
    this.x = x;
    this.y = y;
    this.w = T * 3;
    this.h = 16;
    this.x0 = x;
    this.y0 = y;
    this.prevY = y;
    this.dx = 0;
    this.dy = 0;
    this.dir = this.vertical ? -1 : 1;
    this.range = this.vertical ? T * 3 : T * 4;
    this.speed = C.MOVING_PLATFORM_SPEED;
  }

  MovingPlatform.prototype.isSurface = function () { return true; };

  MovingPlatform.prototype.update = function (dt) {
    var ox = this.x, oy = this.y;
    this.prevY = this.y;
    var d = this.dir * this.speed * dt;
    if (this.vertical) {
      this.y += d;
      if (this.y <= this.y0 - this.range) { this.y = this.y0 - this.range; this.dir = 1; }
      if (this.y >= this.y0) { this.y = this.y0; this.dir = -1; }
    } else {
      this.x += d;
      if (this.x >= this.x0 + this.range) { this.x = this.x0 + this.range; this.dir = -1; }
      if (this.x <= this.x0) { this.x = this.x0; this.dir = 1; }
    }
    this.dx = this.x - ox;
    this.dy = this.y - oy;
  };

  MovingPlatform.prototype.draw = function (ctx) {
    var x = this.x, y = this.y, w = this.w, h = this.h;
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    rrect(ctx, x + 2, y + 4, w, h, 6); ctx.fill();
    rrect(ctx, x, y, w, h, 6);
    ctx.fillStyle = "#2FB3A6"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#1C7A71"; ctx.stroke();
    ctx.fillStyle = "#7BE3D6";
    rrect(ctx, x + 4, y + 2, w - 8, 4, 2); ctx.fill();
    // Yön okları
    ctx.fillStyle = "#E8FFFB";
    for (var i = 0; i < 3; i++) {
      var ax = x + T * i + T / 2, ay = y + h / 2 + 2;
      ctx.beginPath();
      if (this.vertical) {
        ctx.moveTo(ax - 4, ay + 2); ctx.lineTo(ax, ay - 3); ctx.lineTo(ax + 4, ay + 2);
      } else {
        ctx.moveTo(ax - 2, ay - 4); ctx.lineTo(ax + 3, ay); ctx.lineTo(ax - 2, ay + 4);
      }
      ctx.closePath();
      ctx.fill();
    }
  };

  // ------------------------------------------------------------------
  // Çöken blok (üstten katı): titrer -> düşer -> geri gelir
  // ------------------------------------------------------------------
  function CrumbleBlock(x, y) {
    this.x0 = x;
    this.y0 = y;
    this.x = x;
    this.y = y;
    this.w = T;
    this.h = T;
    this.prevY = y;
    this.state = "solid"; // solid | shaking | falling
    this.timer = 0;
    this.vy = 0;
    this.appear = 1;      // geri gelince belirme (0..1)
  }

  CrumbleBlock.prototype.isSurface = function () {
    return this.state === "solid" || this.state === "shaking";
  };

  CrumbleBlock.prototype.trigger = function () {
    if (this.state === "solid") {
      this.state = "shaking";
      this.timer = C.CRUMBLE_DELAY;
    }
  };

  CrumbleBlock.prototype.update = function (dt) {
    this.prevY = this.y;
    if (this.appear < 1) this.appear = Math.min(1, this.appear + dt * 3);
    if (this.state === "shaking") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "falling";
        this.timer = C.CRUMBLE_RESPAWN;
        this.vy = 0;
      }
    } else if (this.state === "falling") {
      this.vy = Math.min(this.vy + C.GRAVITY * 0.6 * dt, C.MAX_FALL);
      this.y += this.vy * dt;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "solid";
        this.x = this.x0;
        this.y = this.y0;
        this.prevY = this.y0;
        this.vy = 0;
        this.appear = 0;
      }
    }
  };

  CrumbleBlock.prototype.draw = function (ctx) {
    if (this.state === "falling" && this.y > this.y0 + 600) return;
    var ox = 0;
    if (this.state === "shaking") ox = Math.sin(this.timer * 90) * 2;
    var x = this.x + ox, y = this.y;
    ctx.save();
    var a = this.appear;
    if (this.state === "falling") a = Math.max(0, 1 - (this.y - this.y0) / 300);
    ctx.globalAlpha = a;
    rrect(ctx, x + 1, y + 1, T - 2, T - 2, 5);
    ctx.fillStyle = "#E7BF73"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#A5782D"; ctx.stroke();
    ctx.fillStyle = "#F6DDA3";
    ctx.fillRect(x + 5, y + 4, T - 10, 4);
    // Çatlaklar
    ctx.strokeStyle = "#9A6B22"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 10); ctx.lineTo(x + 16, y + 18); ctx.lineTo(x + 13, y + 26);
    ctx.moveTo(x + 16, y + 18); ctx.lineTo(x + 25, y + 21); ctx.lineTo(x + 28, y + 30);
    ctx.moveTo(x + 24, y + 8); ctx.lineTo(x + 22, y + 14);
    ctx.stroke();
    ctx.restore();
  };

  // ------------------------------------------------------------------
  // Bitiş bayrağı
  // ------------------------------------------------------------------
  function Flag(x, y) {
    // x, y: F karosunun sol-üst köşesi. Direk 3 karo yüksekliğinde, karonun altına oturur.
    this.tileX = x;
    this.baseY = y + T;
    this.w = 20;
    this.h = T * 5; // direğin tamamı: üstünden aşılamaz, yükseğe değen çok puan alır
    this.x = x + T / 2 - this.w / 2;
    this.y = this.baseY - this.h;
    this.open = false;
    this.t = 0;
  }

  Flag.prototype.update = function (dt) { this.t += dt; };

  Flag.prototype.draw = function (ctx) {
    // Türk bayrağı her zaman göndere tam çekili ve renkli çizilir (kilit okul kapısında gösterilir).
    var px = this.tileX + T / 2 - 2;
    var by = this.baseY;
    var top = by - T * 5;
    ctx.fillStyle = "#6B7A8F";
    rrect(ctx, px - 10, by - 10, 24, 10, 3); ctx.fill();
    ctx.fillStyle = "#F3F6FA";
    ctx.fillRect(px, top, 4, by - top - 8);
    ctx.strokeStyle = "#5D6878"; ctx.lineWidth = 1;
    ctx.strokeRect(px, top, 4, by - top - 8);
    ellipse(ctx, px + 2, top, 4.5, 4.5);
    ctx.fillStyle = "#FFD23F"; ctx.fill();
    if (window.Entities.drawTurkishFlag) window.Entities.drawTurkishFlag(ctx, px + 4, top + 5, 48, this.t);
  };

  // ------------------------------------------------------------------
  // Dünya
  // ------------------------------------------------------------------
  function World() {
    this.cols = 0;
    this.rows = 0;
    this.pixelWidth = 0;
    this.pixelHeight = 0;
    this.tiles = [];          // satır dizisi; her biri karakter dizisi ("#", "=", ".")
    this.crumbleAt = {};      // "c,r" -> CrumbleBlock
    this.player = null;
    this.enemies = [];
    this.bubbles = [];
    this.platforms = [];      // hareketli platformlar
    this.crumbles = [];       // çöken bloklar (ek liste)
    this.oneWay = [];         // platforms + crumbles (üstten katı yüzeyler)
    this.spikes = [];
    this.flag = null;
    this.spawn = { x: 0, y: 0 };
    this.camera = { x: 0, y: 0 };
    this.baseRow = 0;         // gökyüzü satırı sayısı (asıl 15 satırlık harita buradan başlar)
    this.school = null;
    this.particles = [];      // kırılan tuğla parçaları
    this.entering = null;     // okula giriş sahnesi
    this.stars = [];          // gökyüzünde toplanan yıldızlar
    this.popups = [];         // yükselip kaybolan yazılar (+100 gibi)
    this.bonusSigns = [];     // bonus sorusu tabelaları (Game doldurur)
    this.teachers = [];       // yardımcı öğretmen (js/teacher.js; yalnız 4. sınıf)
    this.time = 0;
    this.level = null;
    this.safe = [];           // çukura düşünce dönülecek güvenli yerler: { t, cx, footY } (recordSafe)
    this.safeT = -1;          // son kayıt zamanı
    this.groundFor = 0;       // oyuncunun karo zeminde kesintisiz durduğu süre (s)
    this.checkpoints = [];    // aşama ortasındaki kontrol noktaları (updateCheckpoints)
    this.checkpointHit = null; // bu karede açılan kontrol noktası (Game ses çalar ve sıfırlar)
  }

  World.fromLevel = function (level) {
    var w = new World();
    var map = (level && level.map) || [];
    w.level = level || null;
    w.rows = map.length;
    var cols = 0, r, c;
    for (r = 0; r < map.length; r++) cols = Math.max(cols, String(map[r]).length);
    w.cols = cols;
    w.pixelWidth = cols * T;
    w.pixelHeight = w.rows * T;
    w.baseRow = (level && level.skyRows) || 0;

    var spawnFound = false;
    for (r = 0; r < w.rows; r++) {
      var line = String(map[r]);
      var row = [];
      for (c = 0; c < cols; c++) {
        var ch = c < line.length ? line.charAt(c) : ".";
        var tx = c * T, ty = r * T;
        var tile = ".";
        switch (ch) {
          case "#": tile = "#"; break;
          case "=": tile = "="; break;
          case "S": tile = "S"; break;
          case "-": tile = "-"; break;
          case "M": tile = "M"; break;
          case "Y": tile = "Y"; break; // sarmaşık tuğlası (js/vine.js)
          case "*":
            w.stars.push({ x: tx + 6, y: ty + 6, w: T - 12, h: T - 12, taken: false });
            break;
          case "B": {
            var bb = new WordBubble(tx + T / 2, ty + T / 2);
            bb.bonus = true;
            w.bubbles.push(bb);
            break;
          }
          case "G": tile = "G"; break;
          case "C": {
            var cb = new CrumbleBlock(tx, ty);
            w.crumbles.push(cb);
            w.crumbleAt[c + "," + r] = cb;
            break;
          }
          case "^":
            w.spikes.push({ x: tx + 5, y: ty + 18, w: T - 10, h: T - 18, col: c, row: r });
            break;
          case "P":
            w.spawn = { x: tx + (T - C.PLAYER_W) / 2, y: ty + T - C.PLAYER_H };
            spawnFound = true;
            break;
          case "F":
            w.flag = new Flag(tx, ty);
            if (window.Entities.School) w.school = new window.Entities.School(tx + T * 3, ty + T);
            break;
          case "W":
            w.bubbles.push(new WordBubble(tx + T / 2, ty + T / 2));
            break;
          case "e":
          case "E": {
            var en = new Enemy(0, 0, ch === "E");
            en.x = tx + (T - en.w) / 2;
            en.y = ty + T - en.h;
            w.enemies.push(en);
            break;
          }
          case "H":
            w.platforms.push(new MovingPlatform(tx, ty, false));
            break;
          case "V":
            w.platforms.push(new MovingPlatform(tx, ty, true));
            break;
          default:
            break;
        }
        row.push(tile);
      }
      w.tiles.push(row);
    }
    if (!spawnFound) {
      w.spawn = { x: T + (T - C.PLAYER_W) / 2, y: (w.rows - 3) * T };
    }
    w.bubbles.sort(function (a, b) { return a.cx - b.cx; });
    w.oneWay = w.platforms.concat(w.crumbles);

    // Aşama kapıları (G sütunları)
    var gcols = {};
    for (r = 0; r < w.rows; r++) {
      for (c = 0; c < cols; c++) {
        if (w.tiles[r][c] !== "G") continue;
        if (!gcols[c]) gcols[c] = { col: c, top: r, bottom: r, open: false, fade: 0 };
        gcols[c].top = Math.min(gcols[c].top, r);
        gcols[c].bottom = Math.max(gcols[c].bottom, r);
      }
    }
    w.gates = Object.keys(gcols).map(function (k) { return gcols[k]; }).sort(function (a, b) { return a.col - b.col; });
    w.gateOpenCols = {};

    // Kontrol noktaları (yer js/stages.js findCheckpoints): x direğin sütunu, footY zemin
    if (window.Stages && typeof window.Stages.findCheckpoints === "function" && level && level.regions) {
      w.checkpoints = window.Stages.findCheckpoints(level).map(function (k) {
        return { region: k.region, col: k.col, row: k.row, x: k.col * T, footY: (k.row + 1) * T, on: false, k: 0 };
      });
    }

    w.player = new Player(w.spawn.x, w.spawn.y);
    w.snapCamera();
    return w;
  };

  World.prototype.tileAt = function (col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return ".";
    return this.tiles[row][col];
  };

  // #, = ve S (her yönden katı); harita dışı sol/sağ katı, üst ve alt boş.
  // Kapalı kapının üstü de katıdır: gökyüzünden aşılamaz.
  World.prototype.isFullSolid = function (col, row) {
    if (col < 0 || col >= this.cols) return true;
    if (row < 0) return this.tiles[0][col] === "G" && !this.gateOpenCols[col];
    if (row >= this.rows) return false;
    var t = this.tiles[row][col];
    if (t === "G") return !this.gateOpenCols[col];
    return t === "#" || t === "=" || t === "S" || t === "M" || t === "Y";
  };

  // "-" : yalnızca üstten basılan gökyüzü platformu (alttan içinden geçilir)
  World.prototype.isOneWayTile = function (col, row) {
    return this.tileAt(col, row) === "-";
  };

  // Alttan kafa vurulan tuğlayı (ya da hamburgeri) kırar. Kırılan karonun karakterini döndürür, yoksa false.
  World.prototype.breakBrick = function (col, row) {
    var kind = this.tileAt(col, row);
    if (kind !== "=" && kind !== "M") return false;
    this.tiles[row][col] = ".";
    var burger = ["#E0A04A", "#6FBF3F", "#8A4B24", "#FFD23F"];
    for (var i = 0; i < 8; i++) {
      this.particles.push({
        x: col * T + T * (0.25 + 0.5 * (i % 2)), y: row * T + T * (0.2 + 0.2 * Math.floor(i / 2)),
        vx: (i % 2 ? 1 : -1) * (60 + Math.random() * 130), vy: -180 - Math.random() * 260,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, size: 7 + Math.random() * 6, life: 0.9,
        color: kind === "M" ? burger[i % 4] : null
      });
    }
    return kind;
  };

  World.prototype.addPopup = function (x, y, text, color) {
    this.popups.push({ x: x, y: y, text: text, color: color || "#FFD23F", life: 1.4 });
  };

  World.prototype.updateParticles = function (dt) {
    this.particles = this.particles.filter(function (p) {
      p.life -= dt;
      p.vy += C.GRAVITY * 0.7 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      return p.life > 0;
    });
    this.popups = this.popups.filter(function (p) {
      p.life -= dt;
      p.y -= 45 * dt;
      return p.life > 0;
    });
  };

  World.prototype.drawPopups = function (ctx) {
    this.popups.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.font = "bold 24px 'Trebuchet MS', Verdana, Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeStyle = "#1D2050";
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  };

  World.prototype.drawStars = function (ctx) {
    var minX = this.camera.x - T, maxX = this.camera.x + C.WIDTH + T, t = this.time;
    this.stars.forEach(function (s) {
      if (s.taken || s.x < minX || s.x > maxX) return;
      var cx = s.x + s.w / 2, cy = s.y + s.h / 2 + Math.sin(t * 3 + s.x) * 2;
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? 12 : 5.4;
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#FFD23F"; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = "#B97A06"; ctx.stroke();
    });
  };

  // Bonus sorusu tabelası: orta platformun altında asılı durur
  World.prototype.drawBonusSigns = function (ctx) {
    this.bonusSigns.forEach(function (s) {
      ctx.save();
      ctx.font = "bold 18px 'Trebuchet MS', Verdana, Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var w = ctx.measureText(s.text).width + 28;
      ctx.strokeStyle = "#8E6130"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - w / 4, s.y - 22); ctx.lineTo(s.x - w / 4, s.y);
      ctx.moveTo(s.x + w / 4, s.y - 22); ctx.lineTo(s.x + w / 4, s.y);
      ctx.stroke();
      rrect(ctx, s.x - w / 2, s.y, w, 34, 9);
      ctx.fillStyle = s.done ? "#DDF3DC" : "#FFF1B8"; ctx.fill();
      ctx.strokeStyle = s.done ? "#2E9E44" : "#B8860B"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#3A2A05";
      ctx.fillText(s.text, s.x, s.y + 18);
      ctx.restore();
    });
  };

  // Bayrağa hangi yükseklikten değildi: 100-500 puan
  World.prototype.flagPoints = function () {
    var p = this.player, f = this.flag;
    if (!f) return 0;
    var head = f.baseY - p.y;                      // başın yerden yüksekliği (yerde 30, tam zıplamada ~145)
    var k = clamp((head - 40) / 95, 0, 1);
    return 100 + Math.floor(k * 4 + 0.0001) * 100;
  };

  World.prototype.drawParticles = function (ctx) {
    this.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2.5);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color || "#D0643F";
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
      ctx.strokeStyle = p.color ? "#5E3514" : "#9E4528"; ctx.lineWidth = 1;
      ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
      ctx.restore();
    });
  };

  // ------------------------------------------------------------------
  // Okula giriş sahnesi: karakter kapıya yürür, içeri girer, kapı kapanır.
  // ------------------------------------------------------------------
  // holdFlag: bayrak direğine değildiyse önce kısa süre direkte durur
  World.prototype.startEntering = function (holdFlag) {
    if (this.entering || !this.school) return false;
    this.entering = { phase: holdFlag ? "flag" : "walk", t: 0, k: 0 };
    var p = this.player;
    if (holdFlag && this.flag) {
      p.x = this.flag.x + this.flag.w / 2 - p.w;   // direğin solunda
      p.facing = 1;
      p.vx = p.vy = 0;
      p.onGround = false;
    }
    p.invuln = 0;
    p.hurt = p.fellOut = false;
    this.selectable = null;
    this.bubbles.forEach(function (b) { b.highlight = false; });
    return true;
  };

  // Sahne bitince true döner
  World.prototype.updateEntering = function (dt) {
    var s = this.entering, p = this.player, sc = this.school;
    this.time += dt;
    s.t += dt;
    p.anim += dt;
    this.updateParticles(dt);
    if (this.flag) this.flag.update(dt, this);
    var target = sc.door.x + sc.door.w / 2 - p.w / 2;
    sc.doorTarget = s.phase === "close" ? 0 : 1;
    sc.update(dt);
    if (s.phase === "flag") {
      if (s.t > 0.8) { s.phase = "walk"; s.t = 0; }
    } else if (s.phase === "walk") {
      var dx = target - p.x;
      p.facing = dx < 0 ? -1 : 1;
      p.vx = p.facing * 170;
      moveX(p, Math.abs(dx) < 170 * dt ? dx : p.vx * dt, this);
      p.vy = Math.min(p.vy + C.GRAVITY * dt, C.MAX_FALL);
      var res = moveY(p, p.vy * dt, this, this.oneWay);
      if (res.landed || res.bumped) p.vy = 0;
      p.onGround = res.landed;
      var there = Math.abs(target - p.x) < 1 && p.onGround;
      if (!there && s.t > 5) { p.x = target; p.y = sc.baseY - p.h; there = true; } // güvenlik
      if (there) p.vx = 0;
      // 4. sınıfta kapı önünde kısa sevinç dansı (yalnız çizim; drawPlayer / animPlayer)
      if (there && sc.doorK >= 0.99) { s.phase = this.level && this.level.bg ? "dance" : "in"; s.t = 0; p.vy = 0; p.onGround = true; }
    } else if (s.phase === "dance") {
      p.vx = 0;
      if (s.t >= ANIM.DANCE_T) { s.phase = "in"; s.t = 0; }
    } else if (s.phase === "in") {
      p.vx = 60; // yürüme görüntüsü
      s.k = Math.min(1, s.t / 0.8);
      if (s.k >= 1) { s.phase = "close"; s.t = 0; }
    }
    this.updateCamera(dt);
    return s.phase === "close" && s.t > 0.7;
  };

  // ------------------------------------------------------------------
  // 4. sınıf canlandırması (yalnız çizim): ezilme/uzama, koşu tozu, duruş (göz kırpma, el sallama),
  // okul kapısında sevinç dansı. Fizik, kutu ve Player.update değişmez. Durum world._anim içindedir;
  // zaman world.time'dan alınır, world.update çağrılmayan (donmuş) durumlarda hiçbir şey ilerlemez.
  // ------------------------------------------------------------------
  var ANIM = {
    LAND_T: 0.15, LAND_X: 1.2, LAND_Y: 0.8, LAND_MIN_VY: 60, // iniş: 0,15 sn genişle/basıl -> 1
    JUMP_X: 0.92, JUMP_Y: 1.1,                                 // yükselirken hafif uzama (vy ile orantılı)
    DUST_VX: 120, DUST_EVERY: 0.12, DUST_MAX: 6, DUST_LIFE: 0.4,
    IDLE_BLINK: 2.5, BLINK_GAP: [3, 4], BLINK_T: 0.12,         // 2,5 sn durunca 3-4 sn'de bir kırpma
    IDLE_WAVE: 6, WAVE_T: 1,                                   // 6 sn durunca bir kez ~1 sn el sallama
    DANCE_T: 0.7, DANCE_HOP: 9                                 // okul kapısında dans (sn, zıplama px)
  };

  // p._capa: karakterin nokta konumları; kıyafet (giy) ve evcil hayvan (js/hayvan.js) bunu kullanmaz. Üç çizim türü
  // (kuş, drawAvatar, drawPixelAvatar) çizerken bas / el / ayak / sirt noktalarını DÜNYA koordinatında
  // yazar; şimdilik hiçbir yer okumaz. capaBase: drawPlayer girişindeki dönüşümün tersi (cihaz -> dünya).
  var capaBase = null;
  function capa(p, ctx, key, x, y) {
    if (!capaBase || !ctx.getTransform) return;
    var m = ctx.getTransform(), b = capaBase;
    var dx = m.a * x + m.c * y + m.e, dy = m.b * x + m.d * y + m.f;
    var c = p._capa || (p._capa = {}), o = c[key] || (c[key] = { x: 0, y: 0 });
    o.x = b.a * dx + b.c * dy + b.e;
    o.y = b.b * dx + b.d * dy + b.f;
  }

  // Kıyafet kancası (js/kiyafet.js): karakterin yerel koordinatında tek parça çizer; kıyafet yoksa hiçbir şey yapmaz.
  // parca: sirtArka | ayak | sirtOn | boyun | yuz | bas; govde: insan | kus; arka: tırmanırken arkadan görünüş
  function giy(p, ctx, parca, govde, x, y, arka) {
    if (!p.kiyafet || !window.Kiyafet) return;
    window.Kiyafet.ciz(ctx, p, parca, govde, x, y, arka);
  }

  // Bir çizim karesinin canlandırma adımı: world._anim'i ilerletir, p.pose'u yazar, ölçeği döndürür.
  function animPlayer(w, p) {
    var a = w._anim;
    if (!a) {
      a = w._anim = { t: w.time, air: !p.onGround, vy: p.vy, land: -1, idle: 0, x: p.x, y: p.y,
        blinkAt: ANIM.IDLE_BLINK, blinkT: -1, blinkN: 0, dust: [], dustT: 0, dustN: 0,
        sx: 1, sy: 1, oy: 0, flip: false };
    }
    var dt = w.time - a.t;
    a.t = w.time;
    if (!(dt > 0 && dt <= 0.25)) dt = 0; // donmuş ya da sıçramış zaman: ilerleme yok
    var climb = !!p.climbing, i;
    if (dt > 0) {
      // Havadan yere iniş
      if (p.onGround && a.air && a.vy > ANIM.LAND_MIN_VY && !climb) a.land = w.time;
      a.air = !p.onGround;
      a.vy = p.vy;
      // Hareketsizlik
      var still = p.onGround && !climb && !w.entering && Math.abs(p.vx) < 5 &&
        Math.abs(p.x - a.x) < 0.5 && Math.abs(p.y - a.y) < 0.5;
      a.x = p.x; a.y = p.y;
      if (still) a.idle += dt;
      else { a.idle = 0; a.blinkAt = ANIM.IDLE_BLINK; a.blinkT = -1; a.blinkN = 0; }
      if (a.idle >= a.blinkAt) { a.blinkT = a.idle; a.blinkAt = a.idle + ANIM.BLINK_GAP[a.blinkN++ % 2]; }
      // Koşu tozu
      var live = [];
      for (i = 0; i < a.dust.length; i++) if (w.time - a.dust[i].t < ANIM.DUST_LIFE) live.push(a.dust[i]);
      a.dust = live;
      if (p.onGround && !climb && Math.abs(p.vx) > ANIM.DUST_VX) {
        a.dustT += dt;
        if (a.dustT >= ANIM.DUST_EVERY) {
          a.dustT = Math.min(a.dustT - ANIM.DUST_EVERY, ANIM.DUST_EVERY);
          if (a.dust.length < ANIM.DUST_MAX) {
            var back = p.vx > 0 ? -1 : 1;
            a.dust.push({ x: p.x + p.w / 2 + back * p.w * 0.3, y: p.y + p.h, t: w.time, d: back, r: 3 + (a.dustN++ % 3) });
          }
        }
      } else a.dustT = ANIM.DUST_EVERY * 0.7; // koşmaya başlayınca ilk puf hemen gelsin
    }

    // Duruş (her karede durumdan hesaplanır)
    var pose = p.pose || (p.pose = { blink: false, wave: 0, waveT: 0, dance: 0, danceT: 0 });
    pose.blink = a.blinkT >= 0 && a.idle - a.blinkT < ANIM.BLINK_T;
    var wt = a.idle - ANIM.IDLE_WAVE;
    pose.waveT = Math.max(0, wt);
    pose.wave = wt >= 0 && wt < ANIM.WAVE_T ? Math.min(1, wt / 0.15, (ANIM.WAVE_T - wt) / 0.15) : 0;
    var s = w.entering, q = 0;
    pose.dance = 0; pose.danceT = 0;
    if (s && s.phase === "dance") {
      q = clamp(s.t / ANIM.DANCE_T, 0, 1);
      pose.danceT = s.t;
      pose.dance = Math.min(1, q / 0.12, (1 - q) / 0.12);
    }

    // Ölçek (ayak tabanına çapalı) ve dans ofseti
    var sx = 1, sy = 1, e;
    if (a.land >= 0 && w.time - a.land < ANIM.LAND_T) {
      e = 1 - (w.time - a.land) / ANIM.LAND_T;
      sx = 1 + (ANIM.LAND_X - 1) * e;
      sy = 1 + (ANIM.LAND_Y - 1) * e;
    } else if (!p.onGround && !climb && p.vy < 0) {
      e = clamp(-p.vy / Math.abs(C.JUMP_VELOCITY), 0, 1);
      sx = 1 + (ANIM.JUMP_X - 1) * e;
      sy = 1 + (ANIM.JUMP_Y - 1) * e;
    }
    a.oy = 0; a.flip = false;
    if (pose.dance) {
      var hop = Math.abs(Math.sin(q * Math.PI * 2)); // iki küçük zıplama
      a.oy = -hop * ANIM.DANCE_HOP;
      sy *= 1 + 0.06 * hop; sx *= 1 - 0.04 * hop;
      a.flip = Math.floor(q * 4) % 2 === 1;          // sağa-sola dönüp yine kapıya bakar
    }
    a.sx = sx; a.sy = sy;
    return a;
  }

  function drawDust(ctx, a, now) {
    if (!a.dust.length) return;
    ctx.save();
    for (var i = 0; i < a.dust.length; i++) {
      var d = a.dust[i], u = clamp((now - d.t) / ANIM.DUST_LIFE, 0, 1);
      ctx.globalAlpha = 0.55 * (1 - u);
      ctx.fillStyle = "#F4EEE2";
      ellipse(ctx, d.x + d.d * u * 10, d.y - 2 - u * 6, d.r * (1 + u * 0.9), d.r * (0.8 + u * 0.6));
      ctx.fill();
    }
    ctx.restore();
  }

  World.prototype.drawPlayer = function (ctx) {
    var p = this.player, s = this.entering;
    if (!p) return;
    var k = s ? s.k : 0;
    if (k >= 1) return;
    capaBase = ctx.getTransform ? ctx.getTransform().inverse() : null;
    if (!(this.level && this.level.bg)) { // 5. sınıf: eski çizim
      if (k <= 0 && p.scaleK === 1) p.draw(ctx);
      else {
        var cx0 = p.x + p.w / 2, by0 = p.y + p.h, z0 = p.scaleK * (1 - 0.3 * k);
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.translate(cx0, by0); ctx.scale(z0, z0); ctx.translate(-cx0, -by0);
        p.draw(ctx);
        ctx.restore();
      }
      capaBase = null;
      return;
    }
    var a = animPlayer(this, p);
    drawDust(ctx, a, this.time);
    var cx = p.x + p.w / 2, by = p.y + p.h, z = p.scaleK * (1 - 0.3 * k), f = p.facing;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(cx, by); ctx.scale(z, z); ctx.translate(-cx, -by);
    ctx.save();
    ctx.translate(cx, by + a.oy); ctx.scale(a.sx, a.sy); ctx.translate(-cx, -by);
    if (a.flip) p.facing = -f; // dansta dönme yalnız çizim içindir
    try { p.draw(ctx, true); } finally { p.facing = f; }
    ctx.restore();
    p.drawTag(ctx); // ad etiketi ezilip uzamaz
    ctx.restore();
    capaBase = null;
  };

  // Test kancası (yalnız okur): 4. sınıf canlandırma durumu
  World.prototype._animDurum = function () {
    var a = this._anim, pose = this.player && this.player.pose;
    return {
      olcekX: a ? a.sx : 1, olcekY: a ? a.sy : 1,
      toz: a ? a.dust.length : 0,
      durgun: a ? a.idle : 0,
      kirpma: !!(pose && pose.blink),
      salla: pose ? pose.wave : 0,
      dans: pose ? pose.dance : 0,
      dansY: a ? a.oy : 0
    };
  };

  // Sözleşme: # = ve aktif C; harita dışı sol/sağ katı, üst boş, alt boş
  World.prototype.isSolid = function (col, row) {
    if (col < 0 || col >= this.cols) return true;
    if (row < 0 || row >= this.rows) return false;
    var t = this.tiles[row][col];
    if (t === "#" || t === "=" || t === "S" || t === "M" || t === "Y") return true;
    if (t === "G") return !this.gateOpenCols[col];
    var cb = this.crumbleAt[col + "," + row];
    return !!(cb && cb.isSurface());
  };

  // pos: { x, y } (safeSpot) ya da yok: başlangıç / son açılan kapının sağı (spawn)
  World.prototype.respawnPlayer = function (pos) {
    var p = this.player;
    p.x = pos ? pos.x : this.spawn.x;
    p.y = pos ? pos.y : this.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.onGround = false;
    p.ground = null;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.canCut = false;
    p.invuln = C.INVULN;
    p._outReported = false;
    this.groundFor = 0;
    this.snapCamera();
  };

  // --- Güvenli yer (çukura düşünce geri dönülecek konum) ---
  var SAFE_EVERY = 0.25, SAFE_MAX = 60, SAFE_HOLD = 0.5;

  // World.update her karede çağırır: oyuncu karo zeminde en az SAFE_HOLD sn durduysa SAFE_EVERY sn'de bir kaydeder.
  // Hareketli platform, çöken blok (ground bir nesne), tırmanma, hasar ve okula giriş kaydedilmez.
  World.prototype.recordSafe = function (dt) {
    var p = this.player;
    if (!p) return;
    var ok = p.onGround && p.ground === "tile" && !p.climbing && !p.hurt && !p.fellOut && !this.entering;
    this.groundFor = ok ? this.groundFor + dt : 0;
    if (!ok || this.groundFor < SAFE_HOLD || this.time - this.safeT < SAFE_EVERY) return;
    this.safeT = this.time;
    this.safe.push({ t: this.time, cx: p.x + p.w / 2, footY: p.y + p.h });
    if (this.safe.length > SAFE_MAX) this.safe.shift();
  };

  // Kayıt şimdi hâlâ güvenli mi? Oyuncunun bugünkü boyuna göre { x, y } ya da null.
  World.prototype.safePos = function (s) {
    var p = this.player, w = p.w, h = p.h;
    var x = s.cx - w / 2, y = s.footY - h;
    if (x < this.spawn.x - 1) return null;                       // açılmış kapının gerisi değil
    if (x < 0 || x + w > this.pixelWidth || s.footY >= this.pixelHeight) return null;
    var fr = Math.round(s.footY / T), cc = Math.floor(s.cx / T);
    var self = this;
    function under(c) {                                          // ayak altı: katı karo ya da "-" (çöken blok değil)
      if (self.crumbleAt[c + "," + fr]) return false;
      return self.isFullSolid(c, fr) || self.isOneWayTile(c, fr);
    }
    if (!under(cc)) return null;
    var c0 = Math.floor(x / T), c1 = Math.floor((x + w - 0.001) / T);
    for (var r = Math.floor(y / T); r <= Math.floor((s.footY - 0.001) / T); r++) {
      for (var c = c0; c <= c1; c++) if (this.isSolid(c, r)) return null; // gövde karoya girmesin
    }
    var i;
    for (i = 0; i < this.spikes.length; i++) {
      var k = this.spikes[i];
      if (Math.abs(k.x + k.w / 2 - s.cx) < 2.5 * T && Math.abs(k.y + k.h - s.footY) < 2 * T) return null;
    }
    for (i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive || e.squashed || e.friendly) continue;
      if (Math.abs(e.x + e.w / 2 - s.cx) < 3 * T && Math.abs(e.y + e.h - s.footY) < 3 * T) return null;
    }
    for (i = 0; i < this.teachers.length; i++) {                 // öğretmen bulutuna konmaz (kart açılmasın)
      var tp = this.teachers[i].platform, tb = this.teachers[i].baseY;
      if (tp && Math.abs(s.footY - tb) < 3 && s.cx + w / 2 > tp.x && s.cx - w / 2 < tp.x + tp.w) return null;
    }
    return { x: x, y: y };
  };

  // back sn önceki (ya da daha eski, yoksa daha yeni) güvenli yer: { x, y, t } ya da null (spawn'a dönülür)
  World.prototype.safeSpot = function (back) {
    var list = this.safe;
    if (!list || !list.length || !this.player) return null;
    var lim = this.time - (back || 0), k = -1, i, pos;
    for (i = list.length - 1; i >= 0; i--) if (list[i].t <= lim) { k = i; break; }
    for (i = k; i >= 0; i--) if ((pos = this.safePos(list[i]))) { pos.t = list[i].t; return pos; }
    for (i = k + 1; i < list.length; i++) if ((pos = this.safePos(list[i]))) { pos.t = list[i].t; return pos; }
    return null;
  };

  // --- Kontrol noktası (aşama ortasındaki flama) ---
  // Oyuncunun ortası direği geçince açılır; spawn oraya taşınır (yalnız ileri). safePos spawn'ın gerisini kabul etmediği
  // için düşünce ya kontrol noktasından sonraki güvenli kayda ya da kontrol noktasına dönülür.
  World.prototype.checkpointSpawn = function (k) {
    return { x: k.x + (T - C.PLAYER_W) / 2, y: k.footY - C.PLAYER_H };
  };

  World.prototype.updateCheckpoints = function (dt) {
    var p = this.player;
    for (var i = 0; i < this.checkpoints.length; i++) {
      var k = this.checkpoints[i];
      if (k.on) { k.k = Math.min(1, k.k + dt * 1.6); continue; }
      if (!p || p.fellOut || this.entering || p.x + p.w / 2 < k.x + T / 2) continue;
      k.on = true;
      var s = this.checkpointSpawn(k);
      if (s.x > this.spawn.x) this.spawn = s;
      this.checkpointHit = k;
      this.addPopup(k.x + T / 2, k.footY - T * 2.6, "Kontrol noktası!", "#7CF0C8");
      for (var j = 0; j < 10; j++) {                 // kıvılcım
        var a = j / 10 * Math.PI * 2;
        this.particles.push({ x: k.x + T / 2, y: k.footY - T * 1.9, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 120,
          rot: a, vr: 6, size: 6, life: 0.7, color: j % 2 ? "#FFD23F" : "#3FD6A6" });
      }
    }
  };

  // Özgün çizim: ince ahşap direk, tepesinde küçük fener; direkte çatal kuyruklu flama.
  // Kapalıyken flama direğin dibinde ve soluk; açılınca yukarı kalkar, renklenir, fener yanar.
  World.prototype.drawCheckpoints = function (ctx) {
    var minX = this.camera.x - 2 * T, maxX = this.camera.x + C.WIDTH + T, t = this.time;
    for (var i = 0; i < this.checkpoints.length; i++) {
      var k = this.checkpoints[i];
      if (k.x < minX || k.x > maxX) continue;
      var px = k.x + T / 2 - 2, base = k.footY, top = base - T * 2.1, e = k.on ? 1 - Math.pow(1 - k.k, 3) : 0;
      ctx.save();
      // taban taşı
      ctx.fillStyle = "#7A6A58";
      rrect(ctx, px - 8, base - 6, 20, 6, 3); ctx.fill();
      // direk
      ctx.fillStyle = "#8A5A2E";
      ctx.fillRect(px, top, 4, base - top - 4);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(px, top, 1.5, base - top - 4);
      // flama: kapalıyken aşağıda, açılınca tepeye kalkar ve dalgalanır
      var fy = base - 22 - e * (base - top - 32), wave = Math.sin(t * 6 + i) * (2 + e * 2);
      ctx.beginPath();
      ctx.moveTo(px + 4, fy);
      ctx.quadraticCurveTo(px + 16, fy + 1 + wave * 0.5, px + 30, fy + 2 + wave);
      ctx.lineTo(px + 20, fy + 9 + wave * 0.6);
      ctx.lineTo(px + 30, fy + 16 + wave);
      ctx.quadraticCurveTo(px + 16, fy + 17 + wave * 0.5, px + 4, fy + 18);
      ctx.closePath();
      ctx.fillStyle = k.on ? "#21B88A" : "#A9B3BC";
      ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = k.on ? "#0E6B50" : "#6E7882"; ctx.stroke();
      // flamanın üstünde sarı şerit (açıkken)
      if (k.on) {
        ctx.beginPath();
        ctx.moveTo(px + 4, fy + 7);
        ctx.quadraticCurveTo(px + 14, fy + 8 + wave * 0.5, px + 22, fy + 9 + wave * 0.6);
        ctx.lineWidth = 3; ctx.strokeStyle = "#FFD23F"; ctx.stroke();
      }
      // fener
      var lx = px + 2, ly = top - 6;
      if (k.on) {
        var glow = 0.35 + 0.15 * Math.sin(t * 5 + i);
        var g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
        g.addColorStop(0, "rgba(255,220,120," + glow + ")");
        g.addColorStop(1, "rgba(255,220,120,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#4A3A2A";
      ctx.fillRect(lx - 6, ly - 9, 12, 3);
      ctx.fillRect(lx - 5, ly + 6, 10, 3);
      rrect(ctx, lx - 4.5, ly - 6, 9, 12, 2);
      ctx.fillStyle = k.on ? "#FFE58A" : "#5C6670"; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = "#4A3A2A"; ctx.stroke();
      ctx.restore();
    }
  };

  // Balon yalnızca oyuncu TAM ALTINDAN zıplayıp kafasını çarptığında seçilir:
  //  - oyuncu yukarı çıkıyor olmalı, gövdesinin ortası balonun ortasından aşağıda olmalı
  //  - zıplamaya balonun altından başlamış olmalı (koşarak/basamak çıkarken yandan
  //    gelip balona çarpmak seçim sayılmaz)
  // Yürürken, üstünden atlarken ya da üstüne düşerken balona değmek seçim sayılmaz.
  // Dur ve zıpla: koşarak (|vx| > BUBBLE_MAX_VX) başlayan zıplama balonun içinden geçer; canavardan kaçarken
  // ya da engelden atlarken yanlışlıkla seçim olmaz. Geçilen balon fastBubble'a yazılır (oyun ipucu gösterir).
  World.prototype.touchingBubble = function () {
    var p = this.player;
    this.fastBubble = null;
    if (!(p.vy < 0) || p.jumpFromX == null) return null;
    var fast = Math.abs(p.jumpFromVx || 0) > C.BUBBLE_MAX_VX;
    var pcy = p.y + p.h / 2;
    for (var i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (b.state !== "idle" || b.cooldown > 0 || !b.text) continue;
      if (p.jumpFromX < b.x - 4 || p.jumpFromX > b.x + b.w + 4) continue;
      if (overlaps(p, b) && pcy > b.cy) {
        if (fast) { this.fastBubble = b; continue; }
        return b;
      }
    }
    return null;
  };

  World.prototype.cameraTarget = function () {
    var p = this.player;
    var tx = p.x + p.w / 2 - C.WIDTH / 2 + p.facing * 40;
    return clamp(tx, 0, Math.max(0, this.pixelWidth - C.WIDTH));
  };

  World.prototype.snapCamera = function () {
    this.camera.x = this.cameraTarget();
    this.camera.y = this.maxCameraY();
    this.camera.y = this.cameraTargetY();
  };

  World.prototype.maxCameraY = function () { return Math.max(0, this.pixelHeight - C.HEIGHT); };

  // Dikey takip: ölü bölge içindeyken kamera oynamaz (yerde zıplarken ekran sabit kalır)
  World.prototype.cameraTargetY = function () {
    var py = this.player.y, sy = py - this.camera.y, ty = this.camera.y;
    if (sy < 250) ty = py - 250;
    else if (sy > 340) ty = py - 340;
    return clamp(ty, 0, this.maxCameraY());
  };

  World.prototype.updateCamera = function (dt) {
    var k = Math.min(1, dt * 6), ky = Math.min(1, dt * 9);
    this.camera.x += (this.cameraTarget() - this.camera.x) * k;
    this.camera.x = clamp(this.camera.x, 0, Math.max(0, this.pixelWidth - C.WIDTH));
    this.camera.y += (this.cameraTargetY() - this.camera.y) * ky;
    this.camera.y = clamp(this.camera.y, 0, this.maxCameraY());
  };

  World.prototype.update = function (dt) {
    this.time += dt;
    var i;
    for (i = 0; i < this.platforms.length; i++) this.platforms[i].update(dt, this);
    for (i = 0; i < this.crumbles.length; i++) this.crumbles[i].update(dt, this);

    var p = this.player;
    p.update(dt, this);

    for (i = 0; i < this.enemies.length; i++) this.enemies[i].update(dt, this);

    // Oyuncu - düşman
    for (i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.friendly) continue; // zararsız canavarlar (ilk bölümler) sadece süs
      if (!e.alive || e.squashed || !overlaps(p, e)) continue;
      var bottom = p.y + p.h;
      if (p.vy > 0 && bottom <= e.y + e.h / 2) {
        e.squash();
        p.y = e.y - p.h;
        p.vy = C.STOMP_BOUNCE;
        p.onGround = false;
        p.ground = null;
        p.canCut = false;
        p.stomped = true;
      } else if (p.invuln <= 0) {
        p.takeHit(e);
      }
    }
    var alive = [];
    for (i = 0; i < this.enemies.length; i++) if (this.enemies[i].alive) alive.push(this.enemies[i]);
    this.enemies = alive;
    this.recordSafe(dt);
    this.updateCheckpoints(dt);

    for (i = 0; i < this.teachers.length; i++) this.teachers[i].update(dt, this);
    for (i = 0; i < this.bubbles.length; i++) this.bubbles[i].update(dt, this);
    if (this.flag) this.flag.update(dt, this);
    if (this.school) {
      this.school.open = !!(this.flag && this.flag.open);
      this.school.doorTarget = this.school.open ? 1 : 0;
      this.school.update(dt);
    }
    this.updateParticles(dt);
    for (i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      if (!st.taken && overlaps(p, st)) {
        st.taken = true;
        p.starsGot++;
        this.addPopup(st.x + st.w / 2, st.y - 6, "+" + C.POINTS_STAR);
      }
    }

    // Yakındaki balon ve vurgusu
    this.selectable = this.selectableBubble();
    for (i = 0; i < this.bubbles.length; i++) this.bubbles[i].highlight = this.bubbles[i] === this.selectable;

    for (i = 0; i < this.gates.length; i++) {
      this.closeGateBehind(this.gates[i]);
      if (this.gates[i].open && this.gates[i].fade < 1) this.gates[i].fade = Math.min(1, this.gates[i].fade + dt * 1.5);
      else if (!this.gates[i].open && this.gates[i].fade > 0) this.gates[i].fade = Math.max(0, this.gates[i].fade - dt * 4);
    }

    this.updateCamera(dt);
  };

  // --- Çizim ---
  World.prototype.drawBackground = function (ctx, themeColor) {
    var W = C.WIDTH, H = C.HEIGHT;
    var base = parseHex(themeColor);
    var top = mix(mix(base, [120, 190, 255], 0.35), [255, 255, 255], 0.2);
    var bottom = mix(base, [255, 255, 255], 0.85);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(top));
    g.addColorStop(1, rgb(bottom));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var cam = this.camera.x;
    var up = this.maxCameraY() - this.camera.y; // yerden ne kadar yukarıdayız (px)

    // Güneş
    ctx.fillStyle = "rgba(255,246,190,0.85)";
    ellipse(ctx, W - 130 - cam * 0.02, 90 + up * 0.08, 38, 38); ctx.fill();

    // Katman 1: bulutlar (yavaş paralaks + hafif sürüklenme)
    var P = 1500;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (var i = 0; i < 15; i++) {
      var lay = Math.floor(i / 5); // 0: yerden görünen bulutlar, 1-2: gökyüzüne çıkınca görünenler
      var raw = (i % 5) * 300 + 60 + lay * 140 - cam * 0.15 + this.time * 6;
      var cx = ((raw % P) + P) % P - 150;
      if (cx < -160 || cx > W + 160) continue;
      var cy = 55 + (i % 3) * 42 + up * 0.45 - lay * 190;
      if (cy < -50 || cy > H + 50) continue;
      var s = 0.8 + (i % 2) * 0.35;
      ellipse(ctx, cx, cy, 34 * s, 18 * s); ctx.fill();
      ellipse(ctx, cx - 28 * s, cy + 6 * s, 22 * s, 13 * s); ctx.fill();
      ellipse(ctx, cx + 28 * s, cy + 5 * s, 24 * s, 14 * s); ctx.fill();
      ellipse(ctx, cx + 6 * s, cy - 12 * s, 20 * s, 14 * s); ctx.fill();
    }

    // Katman 2: tepeler (orta paralaks)
    var hillCol = mix(mix(base, [90, 185, 110], 0.6), [255, 255, 255], 0.35);
    var hillCol2 = mix(mix(base, [70, 160, 90], 0.65), [255, 255, 255], 0.15);
    this.drawHills(ctx, cam * 0.25, 360 + up * 0.4, 45, rgb(hillCol), 0.0045, 1.3);
    this.drawHills(ctx, cam * 0.4, 410 + up * 0.5, 35, rgb(hillCol2), 0.007, 4.1);
  };

  World.prototype.drawHills = function (ctx, off, baseY, amp, color, freq, seed) {
    var W = C.WIDTH, H = C.HEIGHT;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (var sx = 0; sx <= W + 16; sx += 16) {
      var wx = sx + off;
      var hy = baseY - (Math.sin(wx * freq + seed) * amp + Math.sin(wx * freq * 2.7 + seed * 2) * amp * 0.35);
      ctx.lineTo(sx, hy);
    }
    ctx.lineTo(W + 16, H);
    ctx.closePath();
    ctx.fill();
  };

  World.prototype.drawTiles = function (ctx) {
    var c0 = Math.max(0, Math.floor(this.camera.x / T) - 1);
    var c1 = Math.min(this.cols - 1, Math.ceil((this.camera.x + C.WIDTH) / T) + 1);
    var r0 = Math.max(0, Math.floor(this.camera.y / T) - 1);
    var r1 = Math.min(this.rows - 1, Math.ceil((this.camera.y + C.HEIGHT) / T) + 1);
    for (var r = r0; r <= r1; r++) {
      var row = this.tiles[r];
      for (var c = c0; c <= c1; c++) {
        var t = row[c];
        if (t === "#") this.drawGround(ctx, c, r);
        else if (t === "=") this.drawBrick(ctx, c, r);
        else if (t === "S") this.drawStone(ctx, c, r);
        else if (t === "-") this.drawPlank(ctx, c, r);
        else if (t === "M") this.drawBurger(ctx, c, r);
      }
    }
  };

  // Hamburger şeklindeki özel tuğla
  World.prototype.drawBurger = function (ctx, c, r) {
    var x = c * T, y = r * T + Math.sin(this.time * 3) * 1.2;
    ctx.save();
    ctx.fillStyle = "rgba(255,230,120,0.45)";
    ellipse(ctx, x + T / 2, y + T / 2, 22 + Math.sin(this.time * 4) * 2, 21); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = "#7A4A17";
    // alt ekmek
    rrect(ctx, x + 2, y + 26, T - 4, 9, 4); ctx.fillStyle = "#D9963F"; ctx.fill(); ctx.stroke();
    // köfte
    rrect(ctx, x + 1, y + 20, T - 2, 7, 3); ctx.fillStyle = "#7A4222"; ctx.fill();
    // peynir
    ctx.fillStyle = "#FFC933";
    ctx.beginPath(); ctx.moveTo(x + 2, y + 19); ctx.lineTo(x + T - 2, y + 19); ctx.lineTo(x + 26, y + 25); ctx.lineTo(x + 18, y + 20); ctx.lineTo(x + 9, y + 24); ctx.closePath(); ctx.fill();
    // marul
    ctx.fillStyle = "#6FBF3F";
    for (var i = 0; i < 5; i++) { ellipse(ctx, x + 4 + i * 7, y + 17.5, 5, 3.2); ctx.fill(); }
    // üst ekmek
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 16);
    ctx.quadraticCurveTo(x + 3, y + 1, x + T / 2, y + 1);
    ctx.quadraticCurveTo(x + T - 3, y + 1, x + T - 2, y + 16);
    ctx.closePath();
    ctx.fillStyle = "#E7A94F"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFF2CF";
    [[11, 8], [18, 5], [25, 8], [15, 12], [22, 12]].forEach(function (s) { ellipse(ctx, x + s[0], y + s[1], 1.8, 1.1); ctx.fill(); });
    ctx.restore();
  };

  // Kırılmaz taş blok
  World.prototype.drawStone = function (ctx, c, r) {
    var x = c * T, y = r * T;
    ctx.fillStyle = "#8E99A8"; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = "#B3BDC9"; ctx.fillRect(x, y, T, 5);
    ctx.strokeStyle = "#5F6B7A"; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
  };

  // Gökyüzü platformu: üstü ahşap, altı bulut
  World.prototype.drawPlank = function (ctx, c, r) {
    var x = c * T, y = r * T;
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ellipse(ctx, x + 9, y + 14, 12, 8); ctx.fill();
    ellipse(ctx, x + 27, y + 14, 12, 8); ctx.fill();
    ellipse(ctx, x + 18, y + 18, 13, 7); ctx.fill();
    ctx.fillStyle = "#C99352"; ctx.fillRect(x, y, T + 0.5, 11);
    ctx.fillStyle = "#E3B677"; ctx.fillRect(x, y, T + 0.5, 4);
    ctx.fillStyle = "#8E6130"; ctx.fillRect(x, y + 10, T + 0.5, 2);
    ctx.fillRect(x + T - 1, y + 2, 1.5, 9);
  };

  World.prototype.drawGround = function (ctx, c, r) {
    var x = c * T, y = r * T;
    var above = this.tileAt(c, r - 1);
    ctx.fillStyle = "#B8763D";
    ctx.fillRect(x, y, T + 0.5, T + 0.5);
    // Toprak benekleri
    ctx.fillStyle = "#9A5C2B";
    for (var i = 0; i < 3; i++) {
      var hx = hash(c * 3 + i, r), hy = hash(r * 5 + i, c + 7);
      ellipse(ctx, x + 5 + hx * (T - 10), y + 12 + hy * (T - 16), 2.6, 1.8); ctx.fill();
    }
    ctx.fillStyle = "#CE8B4E";
    ellipse(ctx, x + 6 + hash(c, r + 3) * (T - 12), y + 14 + hash(c + 9, r) * 14, 2, 1.3); ctx.fill();

    if (above !== "#" && above !== "=" && above !== "S" && above !== "M") {
      // Çimen
      ctx.fillStyle = "#4DB848";
      ctx.fillRect(x, y, T + 0.5, 10);
      ctx.fillStyle = "#77D965";
      ctx.fillRect(x, y, T + 0.5, 4);
      ctx.fillStyle = "#4DB848";
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      for (var k = 0; k < 6; k++) {
        var bx = x + k * 6;
        ctx.lineTo(bx + 3, y + 14 + hash(c * 6 + k, r) * 3);
        ctx.lineTo(bx + 6, y + 10);
      }
      ctx.closePath();
      ctx.fill();
      // Ufak çimen filizleri
      ctx.strokeStyle = "#3E9E3A";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      var gx = x + 6 + hash(c, r) * 22;
      ctx.moveTo(gx, y); ctx.lineTo(gx - 2, y - 4);
      ctx.moveTo(gx + 3, y); ctx.lineTo(gx + 4, y - 5);
      ctx.stroke();
    }
  };

  World.prototype.drawBrick = function (ctx, c, r) {
    var x = c * T, y = r * T;
    ctx.fillStyle = "#D0643F";
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = "#E37E57";
    ctx.fillRect(x, y, T, 3);
    // Derzler
    ctx.strokeStyle = "#F3CFAE";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + T / 2); ctx.lineTo(x + T, y + T / 2);
    ctx.moveTo(x, y + T - 1); ctx.lineTo(x + T, y + T - 1);
    var off = (r % 2) * (T / 4);
    ctx.moveTo(x + T / 2 - off, y); ctx.lineTo(x + T / 2 - off, y + T / 2);
    ctx.moveTo(x + T / 4 + off, y + T / 2); ctx.lineTo(x + T / 4 + off, y + T);
    ctx.moveTo(x + (3 * T) / 4 + off, y + T / 2); ctx.lineTo(x + (3 * T) / 4 + off, y + T);
    ctx.stroke();
    ctx.strokeStyle = "#9E4528";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
  };

  World.prototype.drawSpikes = function (ctx) {
    var minX = this.camera.x - T, maxX = this.camera.x + C.WIDTH + T;
    for (var i = 0; i < this.spikes.length; i++) {
      var s = this.spikes[i];
      var x = s.col * T, y = s.row * T;
      if (x < minX || x > maxX) continue;
      for (var k = 0; k < 3; k++) {
        var bx = x + k * 12;
        ctx.beginPath();
        ctx.moveTo(bx + 1, y + T);
        ctx.lineTo(bx + 6, y + T - 17);
        ctx.lineTo(bx + 11, y + T);
        ctx.closePath();
        ctx.fillStyle = "#E3E8F0";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#6F7B91";
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.moveTo(bx + 5, y + T - 3);
        ctx.lineTo(bx + 6, y + T - 14);
        ctx.lineTo(bx + 7, y + T - 3);
        ctx.closePath();
        ctx.fill();
      }
      // Uyarı rengi taban
      ctx.fillStyle = "#E5484D";
      ctx.fillRect(x + 1, y + T - 3, T - 2, 3);
    }
  };

  World.prototype.draw = function (ctx, themeColor) {
    ctx.save();
    this.drawBackground(ctx, themeColor || "#4F8EF7");

    ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));
    var minX = this.camera.x - 100, maxX = this.camera.x + C.WIDTH + 100;
    var i;
    function vis(o) { return o.x + o.w >= minX && o.x <= maxX; }

    this.drawTiles(ctx);
    for (i = 0; i < this.crumbles.length; i++) if (vis(this.crumbles[i])) this.crumbles[i].draw(ctx);
    for (i = 0; i < this.platforms.length; i++) if (vis(this.platforms[i])) this.platforms[i].draw(ctx);
    this.drawSpikes(ctx);
    this.drawGates(ctx);
    this.drawCheckpoints(ctx);
    if (this.school && vis(this.school)) this.school.draw(ctx);
    if (this.flag && vis(this.flag)) this.flag.draw(ctx);
    for (i = 0; i < this.teachers.length; i++) if (vis(this.teachers[i])) this.teachers[i].draw(ctx);
    for (i = 0; i < this.enemies.length; i++) if (vis(this.enemies[i])) this.enemies[i].draw(ctx);
    for (i = 0; i < this.bubbles.length; i++) if (vis(this.bubbles[i])) this.bubbles[i].draw(ctx);
    this.drawStars(ctx);
    this.drawBonusSigns(ctx);
    this.drawParticles(ctx);
    this.drawPopups(ctx);
    this.drawPlayer(ctx); // oyuncu en üstte: balonlar karakteri örtmesin

    ctx.restore();
  };

  // Canavar isim etiketi: enemy.name varsa başının üstünde küçük bir etiket çizilir.
  var baseEnemyDraw = Enemy.prototype.draw;
  Enemy.prototype.draw = function (ctx) {
    baseEnemyDraw.call(this, ctx);
    if (!this.name || this.squashed) return;
    ctx.save();
    ctx.font = "bold 13px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var tw = ctx.measureText(this.name).width;
    var w = tw + 12, h = 18;
    var cx = this.x + this.w / 2;
    var y = this.y - 30 - h; // anten/filizin üstünde
    rrect(ctx, cx - w / 2, y, w, h, 8);
    ctx.fillStyle = this.fast ? "rgba(184,58,48,0.92)" : "rgba(86,64,181,0.92)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(this.name, cx, y + h / 2 + 0.5);
    ctx.restore();
  };

  // Oyuncu isim etiketi: player.name varsa (giriş yapan öğrenci) kuşun başının üstünde yazılır.
  // ------------------------------------------------------------------
  // Oyuncunun yakınındaki balon: yalnızca vurgu ("Altından zıpla") için
  // ------------------------------------------------------------------
  World.prototype.selectableBubble = function () {
    var p = this.player;
    if (!p) return null;
    var pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    var best = null, bd = 1e9;
    for (var i = 0; i < this.bubbles.length; i++) {
      var b = this.bubbles[i];
      if (b.state !== "idle" || b.cooldown > 0 || !b.text) continue;
      var dx = Math.abs(b.cx - pcx);
      if (dx > b.w / 2 + 18) continue;
      var dy = b.cy - pcy;               // eksi: balon yukarıda
      if (dy < -150 || dy > 36) continue;
      var d = dx + Math.abs(dy) * 0.4;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  };

  var baseBubbleDraw = WordBubble.prototype.draw;
  WordBubble.prototype.draw = function (ctx) {
    if (this.highlight && this.state === "idle") {
      var pulse = 0.55 + 0.45 * Math.sin(Date.now() / 160);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.35 * pulse;
      ctx.fillStyle = "#FFD23F";
      rrect(ctx, this.x - 7, this.y - 7 + Math.sin(this.t * 2.2 + this.phase) * 4, this.w + 14, this.h + 14, 18);
      ctx.fill();
      ctx.restore();
    }
    baseBubbleDraw.call(this, ctx);
    if (this.highlight && this.state === "idle") {
      ctx.save();
      ctx.font = "bold 13px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var label = "↑ Altından zıpla";
      var tw = ctx.measureText(label).width + 12;
      var ty = this.y - 16 + Math.sin(this.t * 2.2 + this.phase) * 4;
      rrect(ctx, this.cx - tw / 2, ty - 9, tw, 18, 8);
      ctx.fillStyle = "#1D2050";
      ctx.fill();
      ctx.fillStyle = "#FFD23F";
      ctx.fillText(label, this.cx, ty + 0.5);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------------
  // Aşama kapıları
  // ------------------------------------------------------------------
  World.prototype.openGate = function (i) {
    var g = this.gates && this.gates[i];
    if (!g || g.open) return;
    g.open = true;
    this.gateOpenCols[g.col] = true;
  };

  // Oyuncu açık kapıdan tümüyle geçince kapı arkasından kapanır: biten aşamaya geri dönülmez.
  // Kapının sütununda canavar varsa o çekilene dek beklenir.
  World.prototype.closeGateBehind = function (g) {
    var p = this.player, x = g.col * T;
    if (!g.open || !p || p.fellOut || p.x < x + T + 4) return;
    if ((this.enemies || []).some(function (e) { return e.x < x + T && e.x + e.w > x; })) return;
    g.open = false;
    this.gateOpenCols[g.col] = false;
    this.gateClosed = true; // ses (game.js)
  };

  World.prototype.drawGates = function (ctx) {
    if (!this.gates) return;
    for (var i = 0; i < this.gates.length; i++) {
      var g = this.gates[i];
      if (g.open && g.fade >= 1) continue;
      var x = g.col * T, y0 = g.top * T, y1 = (g.bottom + 1) * T;
      if (x + T < this.camera.x - 40 || x > this.camera.x + C.WIDTH + 40) continue;
      ctx.save();
      var lift = g.fade * (y1 - y0); // açılırken yukarı kalkar, kapanırken iner
      ctx.globalAlpha = 1 - g.fade;
      ctx.translate(0, -lift);
      // direkler
      ctx.fillStyle = "#6B4A2B";
      ctx.fillRect(x + 2, y0, 6, y1 - y0);
      ctx.fillRect(x + T - 8, y0, 6, y1 - y0);
      // çizgili bariyer
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 8, y0, T - 16, y1 - y0);
      ctx.clip();
      for (var yy = y0 - T; yy < y1 + T; yy += 18) {
        ctx.fillStyle = ((yy - y0) / 18) % 2 === 0 ? "#FF9F2E" : "#FFF3D6";
        ctx.beginPath();
        ctx.moveTo(x + 8, yy); ctx.lineTo(x + T - 8, yy - 10);
        ctx.lineTo(x + T - 8, yy + 8); ctx.lineTo(x + 8, yy + 18);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // kilit
      var ly = y1 - T * 2.2;
      ctx.fillStyle = "#FFD23F";
      ctx.strokeStyle = "#8A5A00";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + T / 2, ly, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "16px 'Segoe UI Emoji', 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#000";
      ctx.fillText("🔒", x + T / 2, ly + 1);
      // tabela
      ctx.font = "bold 13px 'Segoe UI', Arial, sans-serif";
      var txt = "Aşama " + (i + 2);
      var tw = ctx.measureText(txt).width + 14;
      rrect(ctx, x + T / 2 - tw / 2, ly - 44, tw, 20, 8);
      ctx.fillStyle = "#1D2050"; ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(txt, x + T / 2, ly - 33.5);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------------
  // Eğlenceli canavarlar: uçan (arı / yarasa), zıplayan (kurbağamsı), hayalet
  // ------------------------------------------------------------------
  var MONSTER_PALETTES = [
    { body: "#8F74F2", dark: "#5640B5", light: "#C9B9FF" },
    { body: "#FF6F61", dark: "#B83A30", light: "#FFB3A8" },
    { body: "#4CC38A", dark: "#23815A", light: "#A8F0CD" },
    { body: "#3FA9F5", dark: "#1D6FB0", light: "#A9DBFF" },
    { body: "#FFB238", dark: "#B9740B", light: "#FFE0A3" },
    { body: "#F06FB4", dark: "#A8336F", light: "#FFC2E2" },
    { body: "#2EC4B6", dark: "#16837A", light: "#A5F1EA" }
  ];
  var ACCESSORIES = ["none", "party", "bow", "crown", "glasses", "cap", "flower"];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  function Monster(kind, x, y, opts) {
    opts = opts || {};
    this.kind = kind;            // "fly" | "hop" | "ghost"
    this.variant = opts.variant || (Math.random() < 0.5 ? "bee" : "bat");
    var size = { fly: [30, 22], hop: [28, 24], ghost: [28, 30] }[kind] || [28, 24];
    this.w = size[0]; this.h = size[1];
    this.x = x; this.y = y;
    this.x0 = x; this.y0 = y;
    this.vx = 0; this.vy = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.speed = opts.speed || 1;
    this.range = opts.range || T * 2.5;
    this.alive = true;
    this.squashed = false;
    this.squashTimer = 0;
    this.anim = Math.random() * 10;
    this.phase = Math.random() * Math.PI * 2;
    this.palette = opts.palette || pick(MONSTER_PALETTES);
    this.accessory = opts.accessory || pick(ACCESSORIES);
    this.friendly = !!opts.friendly;
    this.onGround = false;
    this.hopTimer = 0.5 + Math.random();
  }

  Monster.prototype.squash = function () { this.squashed = true; this.squashTimer = 0.5; };

  Monster.prototype.update = function (dt, world) {
    this.anim += dt;
    if (this.squashed) {
      this.squashTimer -= dt;
      this.y += dt * 120;
      if (this.squashTimer <= 0) this.alive = false;
      return;
    }
    var s = this.speed, t = this.anim;
    if (this.kind === "fly") {
      var prevX = this.x;
      this.x = this.x0 + Math.sin(t * 1.1 * s + this.phase) * this.range;
      this.y = this.y0 + Math.sin(t * 3.1 + this.phase) * 6;
      this.dir = this.x >= prevX ? 1 : -1;
    } else if (this.kind === "ghost") {
      var px = this.x;
      this.x = this.x0 + Math.sin(t * 0.55 * s + this.phase) * this.range * 0.6;
      this.y = this.y0 + Math.sin(t * 1.15 * s + this.phase) * T * 1.0;
      this.dir = this.x >= px ? 1 : -1;
    } else if (this.kind === "hop") {
      this.vy = Math.min(this.vy + C.GRAVITY * dt, C.MAX_FALL);
      if (this.onGround) {
        this.vx = 0;
        this.hopTimer -= dt;
        if (this.hopTimer <= 0) {
          // önündeki yer yoksa veya menzil dışına çıkacaksa yön değiştir
          var aheadCol = Math.floor((this.x + this.w / 2 + this.dir * T * 1.6) / T);
          var footRow = Math.floor((this.y + this.h + 2) / T);
          var outOfRange = Math.abs(this.x + this.dir * T * 1.6 - this.x0) > this.range;
          if (!world.isSolid(aheadCol, footRow) || world.isSolid(aheadCol, footRow - 1) || outOfRange) this.dir = -this.dir;
          this.vy = -500;
          this.vx = this.dir * 95 * s;
          this.onGround = false;
          this.hopTimer = (0.8 + Math.random() * 0.9) / Math.max(0.5, s);
        }
      }
      // yatay hareket + duvar
      this.x += this.vx * dt;
      var midRow = Math.floor((this.y + this.h / 2) / T);
      var frontCol = this.vx > 0 ? Math.floor((this.x + this.w) / T) : Math.floor(this.x / T);
      if (this.vx !== 0 && world.isSolid(frontCol, midRow)) {
        this.x = this.vx > 0 ? frontCol * T - this.w - 0.01 : (frontCol + 1) * T + 0.01;
        this.vx = -this.vx; this.dir = -this.dir;
      }
      // dikey
      var prevBottom = this.y + this.h;
      this.y += this.vy * dt;
      var row = Math.floor((this.y + this.h - 0.001) / T);
      if (this.vy > 0 && prevBottom <= row * T + 1) {
        var c0 = Math.floor(this.x / T), c1 = Math.floor((this.x + this.w - 0.001) / T);
        for (var cc = c0; cc <= c1; cc++) {
          if (world.isSolid(cc, row)) { this.y = row * T - this.h; this.vy = 0; this.onGround = true; break; }
        }
      }
      if (this.y > world.pixelHeight + 100) this.alive = false;
    }
  };

  function drawEyes(ctx, ex, ey, dir, size, friendly, dark) {
    for (var k = -1; k <= 1; k += 2) {
      var x = ex + k * size * 1.15;
      ctx.fillStyle = "#FFFFFF";
      ellipse(ctx, x, ey, size, size * 1.1); ctx.fill();
      ctx.fillStyle = "#2A2140";
      ellipse(ctx, x + dir * size * 0.35, ey + size * 0.1, size * 0.5, size * 0.6); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ellipse(ctx, x + dir * size * 0.5, ey - size * 0.25, size * 0.18, size * 0.18); ctx.fill();
    }
    ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    ctx.beginPath();
    if (friendly) {
      // mutlu kaşlar
      ctx.moveTo(ex - size * 1.9, ey - size * 1.5); ctx.quadraticCurveTo(ex - size * 1.15, ey - size * 1.9, ex - size * 0.4, ey - size * 1.5);
      ctx.moveTo(ex + size * 0.4, ey - size * 1.5); ctx.quadraticCurveTo(ex + size * 1.15, ey - size * 1.9, ex + size * 1.9, ey - size * 1.5);
    } else {
      // haylaz kaşlar
      ctx.moveTo(ex - size * 1.9, ey - size * 1.8); ctx.lineTo(ex - size * 0.4, ey - size * 1.3);
      ctx.moveTo(ex + size * 0.4, ey - size * 1.3); ctx.lineTo(ex + size * 1.9, ey - size * 1.8);
    }
    ctx.stroke();
  }

  function drawMouth(ctx, mx, my, friendly, w) {
    ctx.save();
    if (friendly) {
      ctx.strokeStyle = "#2A2140"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(mx, my - 1, w, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.fillStyle = "rgba(255,120,150,0.55)";
      ellipse(ctx, mx - w * 2.2, my - 2, 2.6, 1.6); ctx.fill();
      ellipse(ctx, mx + w * 2.2, my - 2, 2.6, 1.6); ctx.fill();
    } else {
      ctx.fillStyle = "#2A2140";
      ellipse(ctx, mx, my, w, w * 0.65); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.moveTo(mx - w * 0.7, my - w * 0.45); ctx.lineTo(mx - w * 0.35, my + w * 0.2); ctx.lineTo(mx, my - w * 0.45); ctx.fill();
      ctx.beginPath(); ctx.moveTo(mx + w * 0.05, my - w * 0.45); ctx.lineTo(mx + w * 0.4, my + w * 0.2); ctx.lineTo(mx + w * 0.75, my - w * 0.45); ctx.fill();
    }
    ctx.restore();
  }

  // Aksesuar: (x, y) başın tepe noktası
  function drawAccessory(ctx, kind, x, y, pal) {
    ctx.save();
    switch (kind) {
      case "party":
        ctx.fillStyle = "#FF5DA2";
        ctx.beginPath(); ctx.moveTo(x - 7, y + 2); ctx.lineTo(x + 7, y + 2); ctx.lineTo(x + 1, y - 15); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#FFD23F";
        ellipse(ctx, x + 1, y - 16, 3, 3); ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ellipse(ctx, x - 1, y - 4, 1.5, 1.5); ctx.fill(); ellipse(ctx, x + 2, y - 9, 1.3, 1.3); ctx.fill();
        break;
      case "bow":
        ctx.fillStyle = "#FF4F7B";
        ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x - 9, y - 8); ctx.lineTo(x - 9, y + 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x + 9, y - 8); ctx.lineTo(x + 9, y + 3); ctx.closePath(); ctx.fill();
        ellipse(ctx, x, y - 2, 3, 3); ctx.fill();
        break;
      case "crown":
        ctx.fillStyle = "#FFD23F"; ctx.strokeStyle = "#B88A00"; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 1); ctx.lineTo(x - 8, y - 8); ctx.lineTo(x - 4, y - 3); ctx.lineTo(x, y - 10);
        ctx.lineTo(x + 4, y - 3); ctx.lineTo(x + 8, y - 8); ctx.lineTo(x + 8, y + 1); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#FF4F7B"; ellipse(ctx, x, y - 3, 1.6, 1.6); ctx.fill();
        break;
      case "cap":
        ctx.fillStyle = "#3F7BF5";
        ctx.beginPath(); ctx.arc(x, y + 2, 8, Math.PI, 0); ctx.closePath(); ctx.fill();
        rrect(ctx, x - 2, y - 1, 14, 4, 2); ctx.fill();
        ctx.fillStyle = "#FFFFFF"; ellipse(ctx, x, y - 6, 1.6, 1.6); ctx.fill();
        break;
      case "flower":
        ctx.fillStyle = "#FFFFFF";
        for (var k = 0; k < 5; k++) {
          var a = k * Math.PI * 2 / 5;
          ellipse(ctx, x + 5 + Math.cos(a) * 3.6, y - 3 + Math.sin(a) * 3.6, 2.6, 2.6); ctx.fill();
        }
        ctx.fillStyle = "#FFD23F"; ellipse(ctx, x + 5, y - 3, 2.2, 2.2); ctx.fill();
        break;
      default: break;
    }
    ctx.restore();
  }

  Monster.prototype.draw = function (ctx) {
    var p = this.palette, cx = this.x + this.w / 2, by = this.y + this.h, t = this.anim;
    var fr = this.friendly;
    ctx.save();
    if (this.squashed) ctx.globalAlpha = Math.max(0, this.squashTimer / 0.5);
    ctx.translate(cx, by);
    var headTop = -this.h;

    if (this.kind === "fly") {
      var flap = Math.sin(t * 30) * 0.6;
      var isBee = this.variant === "bee";
      // kanatlar
      ctx.save();
      ctx.fillStyle = isBee ? "rgba(220,240,255,0.85)" : p.dark;
      ctx.strokeStyle = isBee ? "rgba(120,160,200,0.9)" : p.dark;
      ctx.lineWidth = 1;
      for (var k = -1; k <= 1; k += 2) {
        ctx.save();
        ctx.translate(k * 6, -this.h + 6);
        ctx.rotate(k * (-0.5 + flap));
        if (isBee) { ellipse(ctx, k * 6, -6, 8, 5); ctx.fill(); ctx.stroke(); }
        else {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * 16, -8); ctx.lineTo(k * 13, 0); ctx.lineTo(k * 16, 5); ctx.lineTo(k * 6, 4); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
      // gövde
      ellipse(ctx, 0, -this.h / 2, 15, 11);
      ctx.fillStyle = isBee ? "#FFD23F" : p.body; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = isBee ? "#8A5A00" : p.dark; ctx.stroke();
      if (isBee) {
        ctx.save();
        ellipse(ctx, 0, -this.h / 2, 15, 11); ctx.clip();
        ctx.fillStyle = "#2A2140";
        ctx.fillRect(-this.dir * 3 - 2, -this.h, 4, this.h);
        ctx.fillRect(-this.dir * 9 - 2, -this.h, 4, this.h);
        ctx.restore();
        // iğne
        ctx.fillStyle = "#2A2140";
        ctx.beginPath(); ctx.moveTo(-this.dir * 15, -this.h / 2 - 2); ctx.lineTo(-this.dir * 21, -this.h / 2); ctx.lineTo(-this.dir * 15, -this.h / 2 + 2); ctx.fill();
      } else {
        // yarasa kulakları
        ctx.fillStyle = p.body;
        ctx.beginPath(); ctx.moveTo(-8, -this.h + 3); ctx.lineTo(-6, -this.h - 5); ctx.lineTo(-2, -this.h + 1); ctx.fill();
        ctx.beginPath(); ctx.moveTo(8, -this.h + 3); ctx.lineTo(6, -this.h - 5); ctx.lineTo(2, -this.h + 1); ctx.fill();
      }
      drawEyes(ctx, this.dir * 3, -this.h / 2 - 2, this.dir, 3.4, fr, isBee ? "#8A5A00" : p.dark);
      drawMouth(ctx, this.dir * 3, -this.h / 2 + 5, fr, 3);
      headTop = -this.h - 4;
    } else if (this.kind === "hop") {
      var stretch = this.onGround ? 1 : 1.15;
      ctx.save();
      ctx.scale(1 / stretch, stretch);
      // ayaklar
      ctx.fillStyle = p.dark;
      ellipse(ctx, -9, -2, 6, 3); ctx.fill();
      ellipse(ctx, 9, -2, 6, 3); ctx.fill();
      // gövde
      ellipse(ctx, 0, -11, 14, 11);
      ctx.fillStyle = p.body; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = p.dark; ctx.stroke();
      ellipse(ctx, 0, -7, 8, 5);
      ctx.fillStyle = p.light; ctx.fill();
      // göz kabarcıkları
      ctx.fillStyle = p.body;
      ellipse(ctx, -6, -21, 6, 6); ctx.fill(); ctx.stroke();
      ellipse(ctx, 6, -21, 6, 6); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawEyes(ctx, this.dir * 1, -21 * stretch, this.dir, 3.6, fr, p.dark);
      drawMouth(ctx, this.dir * 2, -10, fr, 4);
      headTop = -27 * stretch;
    } else { // ghost
      ctx.globalAlpha *= 0.88;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.arc(0, -16, 14, Math.PI, 0);
      ctx.lineTo(14, -2);
      for (var w = 0; w < 4; w++) {
        var x1 = 14 - (w + 0.5) * 7, x2 = 14 - (w + 1) * 7;
        ctx.quadraticCurveTo(x1, -2 + (w % 2 === 0 ? 6 : -2) + Math.sin(t * 6 + w) * 2, x2, -2);
      }
      ctx.closePath();
      ctx.fillStyle = "#F7F9FF"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = p.body; ctx.stroke();
      ctx.globalAlpha = Math.min(1, ctx.globalAlpha / 0.88);
      drawEyes(ctx, this.dir * 2, -18, this.dir, 3.4, fr, p.dark);
      // dil
      if (!fr) {
        ctx.fillStyle = "#FF6F91";
        ellipse(ctx, this.dir * 3, -8, 3.4, 4.2); ctx.fill();
      } else {
        drawMouth(ctx, this.dir * 2, -9, true, 3.4);
      }
      headTop = -30;
    }
    if (!this.squashed) drawAccessory(ctx, this.accessory, 0, headTop, p);
    ctx.restore();

    // isim etiketi
    if (this.name && !this.squashed) drawNameTag(ctx, this.name, cx, this.y + headTop + this.h - (this.accessory === "none" ? 6 : 19), p);
  };

  function drawNameTag(ctx, name, cx, bottomY, pal) {
    ctx.save();
    ctx.font = "bold 13px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var w = ctx.measureText(name).width + 12, h = 18;
    var y = bottomY - h;
    rrect(ctx, cx - w / 2, y, w, h, 8);
    ctx.fillStyle = pal ? pal.dark : "#5640B5";
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(name, cx, y + h / 2 + 0.5);
    ctx.restore();
  }

  // Bölüme, istenen sayıda canavar olacak şekilde yeni canavarlar yerleştirir.
  // opts: { friendly, speed }
  World.prototype.populateMonsters = function (count, opts) {
    opts = opts || {};
    var self = this, speed = opts.speed || 1, friendly = !!opts.friendly;
    var palettes = MONSTER_PALETTES.slice();
    // Haritadaki yürüyen/koşan canavarların fazlası (3 aşama birleşince çoğalıyorlar)
    // aynı yerde zıplayan / uçan / hayalet canavara dönüştürülür: çeşitlilik olsun.
    var runs = 0, walks = 0, keep = [], conv = [];
    this.enemies.forEach(function (e) {
      if (e.kind) { keep.push(e); return; }
      if (e.fast ? runs++ < 4 : walks++ < 4) keep.push(e); else conv.push(e);
    });
    var convKinds = ["hop", "fly", "ghost"];
    conv.forEach(function (e, i) {
      var kind = convKinds[i % convKinds.length];
      var m = new Monster(kind, 0, 0, { speed: speed, friendly: friendly, range: T * 2 });
      var groundY = e.y + e.h;
      m.x = m.x0 = e.x + e.w / 2 - m.w / 2;
      if (kind === "hop") m.y = groundY - m.h;
      else m.y = groundY - T * (kind === "fly" ? 1.75 : 1.6) - m.h / 2;
      m.y0 = m.y;
      keep.push(m);
    });
    this.enemies = keep;
    if (this.enemies.length > count) this.enemies.length = count;
    this.enemies.forEach(function (e, i) {
      if (e.kind) return;
      e.speed *= speed;
      e.friendly = friendly;
      e.palette = palettes[i % palettes.length];
    });
    var need = count - this.enemies.length;
    if (need <= 0) return;

    function groundRow(c) {
      for (var r = self.baseRow; r < self.rows; r++) { // gökyüzü platformları ve hamburger zemin sayılmaz
        var t = self.tileAt(c, r);
        if (t === "#" || t === "=" || t === "S") return r;
      }
      return -1;
    }
    function emptyBox(c0, c1, r0, r1) {
      for (var c = c0; c <= c1; c++) for (var r = r0; r <= r1; r++) {
        if (c < 0 || c >= self.cols || r < 0 || r >= self.rows) return false;
        if (self.tileAt(c, r) !== ".") return false;
        if (self.crumbleAt[c + "," + r]) return false;
      }
      return true;
    }
    function spikeAt(c, r) {
      for (var i = 0; i < self.spikes.length; i++) if (self.spikes[i].col === c && self.spikes[i].row === r) return true;
      return false;
    }
    function nearGate(c) {
      for (var i = 0; i < self.gates.length; i++) if (Math.abs(self.gates[i].col - c) <= 3) return true;
      return false;
    }
    function clear(m) {
      var pad = 22;
      for (var i = 0; i < self.bubbles.length; i++) {
        var b = self.bubbles[i];
        if (m.x - pad < b.x + b.w && m.x + m.w + pad > b.x && m.y - pad < b.y + b.h && m.y + m.h + pad > b.y) return false;
      }
      for (var j = 0; j < self.enemies.length; j++) {
        var e = self.enemies[j];
        if (Math.abs(e.x - m.x) < T * 3 && Math.abs(e.y - m.y) < T * 2.5) return false;
      }
      for (var k = 0; k < self.platforms.length; k++) {
        var p = self.platforms[k];
        if (Math.abs(p.x0 + T * 2 - m.x) < T * 5) return false;
      }
      return true;
    }

    var startCol = Math.floor(this.spawn.x / T) + 9;
    var endCol = this.flag ? Math.floor(this.flag.x / T) - 3 : this.cols - 3;
    var span = Math.max(1, endCol - startCol);
    // Türler sırayla denenir: her bölümde çeşit çeşit canavar olsun
    var kinds = friendly ? ["fly", "ghost", "hop", "walk"] :
      (speed < 0.7 ? ["fly", "hop", "walk", "ghost"] : ["fly", "hop", "ghost", "walk", "fly", "run"]);
    var kindOffset = Math.floor(Math.random() * kinds.length);

    for (var k = 0; k < need; k++) {
      var placed = null;
      for (var attempt = 0; attempt < 40 && !placed; attempt++) {
        var c = attempt < 20
          ? startCol + Math.floor((k + 0.15 + Math.random() * 0.7) * span / need)
          : startCol + Math.floor(Math.random() * span);
        if (nearGate(c)) continue;
        var kind = kinds[(k + kindOffset + Math.floor(attempt / 4)) % kinds.length];
        var g = groundRow(c);
        var m = null;
        if (kind === "walk" || kind === "run" || kind === "hop") {
          if (g < 1) continue;
          var flat = true;
          for (var dc = -2; dc <= 2; dc++) {
            if (groundRow(c + dc) !== g || !emptyBox(c + dc, c + dc, g - 2, g - 1) || spikeAt(c + dc, g - 1)) { flat = false; break; }
          }
          if (!flat) continue;
          if (kind === "hop") {
            m = new Monster("hop", 0, 0, { speed: speed, friendly: friendly, range: T * 3 });
          } else {
            m = new Enemy(0, 0, kind === "run");
            m.speed *= speed;
            m.friendly = friendly;
            m.palette = pick(MONSTER_PALETTES);
          }
          m.x = c * T + (T - m.w) / 2;
          m.y = g * T - m.h;
          if (m.x0 !== undefined) { m.x0 = m.x; m.y0 = m.y; }
        } else {
          var base = g >= 0 ? g : self.baseRow + 13;
          var cy = kind === "fly"
            ? (friendly ? base * T - T * 4.2 : base * T - T * 1.75)
            : (friendly ? base * T - T * 3.6 : base * T - T * 1.6);
          var rowC = Math.floor(cy / T);
          if (!emptyBox(c - 2, c + 2, rowC - 1, rowC + (kind === "ghost" ? 1 : 0))) continue;
          m = new Monster(kind, 0, 0, { speed: speed, friendly: friendly, range: T * (kind === "fly" ? 2.2 : 2) });
          m.x = m.x0 = c * T + (T - m.w) / 2;
          m.y = m.y0 = cy - m.h / 2;
        }
        if (m && clear(m)) placed = m;
      }
      if (!placed) {
        // son çare: yüksekte uçan, zararsız olmayan küçük bir arı
        var fc = startCol + Math.floor(Math.random() * span);
        placed = new Monster("fly", 0, 0, { speed: speed, friendly: friendly, variant: "bee" });
        placed.x = placed.x0 = fc * T;
        placed.y = placed.y0 = T * (self.baseRow + 3);
      }
      this.enemies.push(placed);
    }
  };

  // Öğrenci avatarı (data/avatars.js): kuş yerine kodla çizilen sevimli bir insan karakter.
  function drawAvatar(p, ctx, a) {
    var cx = p.x + p.w / 2;
    var by = p.y + p.h;
    var walking = p.onGround && Math.abs(p.vx) > 20;
    var ph = p.anim * 13;
    var bob = walking ? -Math.abs(Math.sin(ph)) * 2.5 : 0;
    var climb = !!p.climbing, ck = climb ? Math.sin((p.climbT || 0) * 8) : 0;
    var air = !p.onGround && !climb;
    var sw = walking ? Math.sin(ph) : 0;

    ctx.save();
    ctx.translate(cx, by + bob);
    ctx.scale(p.facing, 1);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (!climb) giy(p, ctx, "sirtArka", "insan", 0, 0);

    var style = a.hairStyle || "short";
    // Uzun saçın arkada kalan kısmı (gövdeden önce çizilir)
    if (style === "long") {
      ctx.fillStyle = a.hair;
      rrect(ctx, -13.5, -46, 25, 27, 9); ctx.fill();
    } else if (style === "ponytail") {
      ctx.fillStyle = a.hair;
      ctx.beginPath();
      ctx.moveTo(-9, -45);
      ctx.quadraticCurveTo(-24 - sw * 2, -42, -19 - sw * 2, -23);
      ctx.quadraticCurveTo(-13, -28, -8, -36);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = a.shirt;
      ellipse(ctx, -11, -43, 2.6, 2.6); ctx.fill();
    } else if (style === "pigtails") {
      ctx.fillStyle = a.hair;
      ellipse(ctx, -14, -29 + sw, 4.2, 8, 0.2); ctx.fill();
      ellipse(ctx, 12.5, -29 - sw, 3.6, 7.5, -0.2); ctx.fill();
    } else if (style === "bob") {
      ctx.fillStyle = a.hair;
      rrect(ctx, -13, -46, 24.5, 19, 8); ctx.fill();
    }

    // Bacaklar + ayakkabılar
    var legs = [[-4, sw * 3], [4, -sw * 3]];
    legs.forEach(function (l, li) {
      ctx.save();
      if (climb) ctx.translate(0, -Math.max(0, li ? -ck : ck) * 5); // tırmanırken dizler sırayla çekilir
      ctx.fillStyle = a.pants;
      rrect(ctx, l[0] - 3 + l[1] * 0.3, -12, 6, 10, 2.5); ctx.fill();
      ctx.fillStyle = a.shoes;
      ellipse(ctx, l[0] + 1.5 + l[1] * 0.5, -1.8, 4.6, 2.4); ctx.fill();
      giy(p, ctx, "ayak", "insan", l[0] + l[1] * 0.5, 0, climb);
      ctx.restore();
    });

    // Kollar (gövdenin arkasındaki)
    var armAng = air ? -2.2 : sw * 0.6;
    var frontAng = air ? -2.4 : -sw * 0.6;
    var pose = climb ? null : p.pose; // 4. sınıf duruşu (drawPlayer yazar); yoksa eski çizim
    if (pose && pose.dance) { // sevinç dansı: iki kol V biçiminde açılır
      armAng += (2.3 + Math.sin(pose.danceT * 30) * 0.25 - armAng) * pose.dance;
      frontAng += (-2.3 - Math.sin(pose.danceT * 30) * 0.25 - frontAng) * pose.dance;
    } else if (pose && pose.wave) { // öndeki el kalkıp sallanır
      frontAng += (-2.4 + Math.sin(pose.waveT * 14) * 0.4 - frontAng) * pose.wave;
    }
    capa(p, ctx, "ayak", 0, 0);
    capa(p, ctx, "bas", 0, -51);
    capa(p, ctx, "sirt", -8.5, -18);
    if (climb) capa(p, ctx, "el", 5, -47);
    function arm(x, ang, front) {
      ctx.save();
      ctx.translate(x, -22);
      ctx.rotate(ang);
      if (front) capa(p, ctx, "el", 0, 8);
      ctx.fillStyle = a.shirt;
      rrect(ctx, -2.6, -1, 5.2, 7, 2.5); ctx.fill();
      ctx.fillStyle = a.skin;
      rrect(ctx, -2.2, 5, 4.4, 5, 2); ctx.fill();
      ctx.restore();
    }
    if (!climb) arm(-7.5, armAng);

    // Gövde (tişört)
    ctx.fillStyle = a.shirt;
    rrect(ctx, -8.5, -25, 17, 15, 5); ctx.fill();
    // yaka
    ctx.fillStyle = a.skinShade;
    ellipse(ctx, 0, -24.6, 3.6, 1.6); ctx.fill();

    if (!climb) giy(p, ctx, "sirtOn", "insan", 0, 0);
    if (!climb) arm(7.5, frontAng, true);

    // Boyun
    ctx.fillStyle = a.skinShade;
    rrect(ctx, -2.6, -28, 5.2, 4, 1.5); ctx.fill();
    if (!climb) giy(p, ctx, "boyun", "insan", 0, 0);

    // Kafa
    var hy = -38;
    ctx.fillStyle = a.skin;
    ellipse(ctx, 0, hy, 11.5, 12.5); ctx.fill();
    // kulaklar
    ellipse(ctx, -11, hy + 1, 2.3, 3.2); ctx.fill();
    ctx.fillStyle = a.skinShade;
    ellipse(ctx, -11, hy + 1, 1.1, 1.8); ctx.fill();

    // Sakal (yanak + çene) ve bıyık (varsa)
    var headAlpha = ctx.globalAlpha;
    ctx.save();
    ellipse(ctx, 0, hy, 11.5, 12.5); ctx.clip();
    ctx.globalAlpha *= a.beard ? 0.62 : 0;
    ctx.fillStyle = a.beard || a.skin;
    ctx.beginPath();
    ctx.moveTo(-11.6, hy + 2.5);
    ctx.quadraticCurveTo(-8, hy + 5.4, -3.5, hy + 5.4);
    ctx.quadraticCurveTo(1, hy + 4.2, 6, hy + 5.4);
    ctx.quadraticCurveTo(9.8, hy + 5.4, 11.6, hy + 2.5);
    ctx.lineTo(11.6, hy + 14);
    ctx.lineTo(-11.6, hy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = headAlpha;
    // ağız
    if (a.beard) {
      ctx.fillStyle = "#C98B7A";
      rrect(ctx, 0.5, hy + 6.6, 6, 2, 1); ctx.fill();
    } else {
      // gülümseme ve yanak
      ctx.strokeStyle = "#B5604F"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(3, hy + 4.6, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.fillStyle = "rgba(240,120,110,0.35)";
      ellipse(ctx, -4.6, hy + 4.2, 2.2, 1.5); ctx.fill();
      ellipse(ctx, 9.4, hy + 4.2, 1.8, 1.5); ctx.fill();
    }
    ctx.restore();

    // Saç: kısa, düz kesim (üstte düz, yanlarda kısa)
    ctx.fillStyle = a.hair;
    ctx.beginPath();
    ctx.moveTo(-11.8, hy - 1);
    ctx.quadraticCurveTo(-12.6, hy - 10, -8, hy - 13.2);
    ctx.lineTo(7, hy - 13.6);
    ctx.quadraticCurveTo(12.4, hy - 11, 11.8, hy - 3);
    ctx.quadraticCurveTo(10.5, hy - 7.5, 8, hy - 8.4);
    ctx.quadraticCurveTo(0, hy - 9.6, -6, hy - 8.4);
    ctx.quadraticCurveTo(-9.6, hy - 7.6, -10, hy - 1);
    ctx.closePath();
    ctx.fill();

    if (style !== "short") {
      // kâkül ve yanlardan inen tutam
      ctx.fillStyle = a.hair;
      ctx.beginPath();
      ctx.moveTo(-12, hy + 3);
      ctx.quadraticCurveTo(-13, hy - 12, 0, hy - 13.6);
      ctx.quadraticCurveTo(12.6, hy - 12, 11.8, hy - 2);
      ctx.quadraticCurveTo(8, hy - 8, 2, hy - 8.2);
      ctx.quadraticCurveTo(-6, hy - 8, -9, hy + 3);
      ctx.closePath(); ctx.fill();
      if (a.clip) {
        ctx.fillStyle = a.clip;
        ellipse(ctx, 6, hy - 10.5, 3, 1.9, -0.4); ctx.fill();
      }
    }

    // Kaşlar
    ctx.strokeStyle = a.hair;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3.6, hy - 3.6); ctx.lineTo(0.4, hy - 4.2);
    ctx.moveTo(4.2, hy - 4.2); ctx.lineTo(8.4, hy - 3.6);
    ctx.stroke();

    // Gözler
    var blink = p.pose ? p.pose.blink : (Math.floor(p.anim * 10) % 40) === 0;
    ctx.fillStyle = a.eyes;
    if (blink) {
      ctx.lineWidth = 1.3; ctx.strokeStyle = a.eyes;
      ctx.beginPath(); ctx.moveTo(-3, hy - 0.8); ctx.lineTo(0.2, hy - 0.8); ctx.moveTo(4.8, hy - 0.8); ctx.lineTo(8, hy - 0.8); ctx.stroke();
    } else {
      ellipse(ctx, -1.4, hy - 0.8, 1.7, 2); ctx.fill();
      ellipse(ctx, 6.4, hy - 0.8, 1.7, 2); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ellipse(ctx, -0.8, hy - 1.5, 0.6, 0.6); ctx.fill();
      ellipse(ctx, 7, hy - 1.5, 0.6, 0.6); ctx.fill();
    }

    // Burun
    ctx.strokeStyle = a.skinShade;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2.8, hy + 0.5); ctx.quadraticCurveTo(4.6, hy + 3.4, 2.6, hy + 3.8);
    ctx.stroke();

    if (!climb) {
      giy(p, ctx, "yuz", "insan", 0, 0);
      giy(p, ctx, "bas", "insan", 0, 0);
    } else { // arkadan görünüş
      ctx.fillStyle = a.hair;
      ellipse(ctx, 0, hy - 1, 11.9, 12.4); ctx.fill();
      giy(p, ctx, "sirtArka", "insan", 0, 0, true);
      giy(p, ctx, "boyun", "insan", 0, 0, true);
      giy(p, ctx, "bas", "insan", 0, 0, true);
      climbArms(ctx, ck, a.shirt, a.skin, -22);
    }

    ctx.restore();
  }

  // Tırmanan kollar: başın üstüne uzanır, sırayla çeker (k: -1..1)
  function climbArms(ctx, k, sleeve, skin, shoulder) {
    [-1, 1].forEach(function (d) {
      var reach = 25 + d * k * 8, x0 = d * 10, x1 = d * 5;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x0, shoulder); ctx.lineTo(d * 13, shoulder - reach * 0.5); ctx.lineTo(x1, shoulder - reach);
      ctx.lineWidth = 8; ctx.strokeStyle = "#1B1B24"; ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = sleeve || "#888"; ctx.stroke();
      ellipse(ctx, x1, shoulder - reach, 4, 4);
      ctx.fillStyle = skin; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = "#1B1B24"; ctx.stroke();
    });
  }

  // Piksel avatar (data/avatars5.js): satırlar bir kez küçük bir tuvale basılır, sonra parça parça çizilir.
  var PIXEL = 2;        // oyundaki piksel boyu
  var SHEET = 4;        // tuvaldeki piksel boyu (büyütülünce de net kalsın)
  var LEG_ROW = 20;     // bacakların başladığı satır

  // back: tırmanırken arkadan görünüş (yüz saçla, göğüs sırtın rengiyle kapanır)
  function pixelSheet(a, back) {
    var key = back ? "_back" : "_sheet";
    if (a[key]) return a[key];
    var rows = a.pixels, cv = document.createElement("canvas");
    cv.width = rows[0].length * SHEET;
    cv.height = rows.length * SHEET;
    var g = cv.getContext("2d");
    rows.forEach(function (line, r) {
      for (var c = 0; c < line.length; c++) {
        var ch = line.charAt(c);
        if (back && ch !== ".") ch = backChar(a, r, c, ch);
        var color = a.colors[ch];
        if (!color) continue;
        g.fillStyle = color;
        g.fillRect(c * SHEET, r * SHEET, SHEET, SHEET);
      }
    });
    a[key] = cv;
    return cv;
  }

  function backChar(a, r, c, ch) {
    var line = a.pixels[r], n = line.length, edge = line.charAt(line.search(/[^.]/));
    if (r < LEG_ROW - 8) { // baş: saç, ensede ten
      if (ch === edge && (r < 2 || line.charAt(c - 1) === "." || line.charAt(c + 1) === "." || c === 0 || c === n - 1)) return ch;
      return r <= 9 ? a.pixels[3].charAt(n / 2) : a.pixels[9].charAt(n / 2);
    }
    if (r < LEG_ROW - 1 && r > 12) {
      if (c < 2 || c > n - 3) return ".";              // yandaki eller (kollar yukarıda)
      if (c === 2 || c === n - 3) return edge;
      if (c > 4 && c < n - 5) return line.charAt(4);   // sırt
    }
    return ch;
  }

  function drawPixelAvatar(p, ctx, a) {
    var sheet = pixelSheet(a, p.climbing);
    var cols = a.pixels[0].length, rows = a.pixels.length, half = cols / 2;
    var walking = p.onGround && Math.abs(p.vx) > 20;
    var sw = walking ? Math.sin(p.anim * 13) : 0;
    var bob = walking ? -Math.abs(sw) * PIXEL : 0;
    function part(c0, r0, w, h, dx, dy) {
      ctx.drawImage(sheet, c0 * SHEET, r0 * SHEET, w * SHEET, h * SHEET,
        (c0 - half) * PIXEL + dx, (r0 - rows) * PIXEL + dy, w * PIXEL, h * PIXEL);
    }
    function leg(c0, k) {
      // Bir üst satır da çizilir: gövde yukarı oynayınca arada boşluk kalmaz
      var dx = k * 2, dy = -Math.max(0, k) * 4;
      part(c0, LEG_ROW, half, rows - LEG_ROW, dx, dy);
      if (!dy) part(c0 ? half : 3, LEG_ROW - 1, half - 3, 1, dx, 0);
    }
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    ctx.scale(p.facing < 0 ? -1 : 1, 1);
    var ck = p.climbing ? Math.sin((p.climbT || 0) * 8) : 0;
    var sleeve = a.colors[a.pixels[15].charAt(4)], skin = a.colors[a.pixels[17].charAt(2)] || "#F1C9A5";
    var pose = p.climbing ? null : p.pose; // 4. sınıf duruşu (drawPlayer yazar); yoksa eski çizim
    var wv = pose ? pose.wave : 0, dn = pose ? pose.dance : 0;
    capa(p, ctx, "ayak", 0, 0);
    capa(p, ctx, "bas", 0, -rows * PIXEL + bob);
    capa(p, ctx, "sirt", -(half - 3) * PIXEL, (13 - rows) * PIXEL + bob);
    if (p.climbing) capa(p, ctx, "el", 5, -43);
    else if (!wv && !dn) capa(p, ctx, "el", (half - 1) * PIXEL, (17 - rows) * PIXEL + bob);
    leg(0, p.climbing ? ck : p.onGround ? sw : -0.8);
    leg(half, p.climbing ? -ck : p.onGround ? -sw : 0.8);
    if (!wv && !dn) part(0, 0, cols, LEG_ROW, 0, bob);
    else {
      // Kol kalkınca yandaki el sütunları (13-18. satır, kenardan 2 sütun) çizilmez, yerine kalkık kol çizilir
      var hl = dn ? 2 : 0;
      part(0, 0, cols, 13, 0, bob);
      part(hl, 13, cols - hl - 2, LEG_ROW - 14, 0, bob);
      part(0, LEG_ROW - 1, cols, 1, 0, bob);
      var sy = (13 - rows) * PIXEL + bob + 1, sx = (half - 2) * PIXEL;
      if (dn) {
        var dk = Math.sin(pose.danceT * 30) * 0.25;
        pixelArm(ctx, -sx, sy, 2.3 + dk, sleeve, skin);
        pixelArm(ctx, sx, sy, -2.3 - dk, sleeve, skin);
        capa(p, ctx, "el", sx + 8, sy - 8);
      } else {
        var wa = -0.15 + (-2.6 + Math.sin(pose.waveT * 14) * 0.4 + 0.15) * wv;
        pixelArm(ctx, sx, sy, wa, sleeve, skin);
        capa(p, ctx, "el", sx - Math.sin(wa) * 11, sy + Math.cos(wa) * 11);
      }
    }
    if (pose && pose.blink) pixelBlink(ctx, a, half, rows, bob);
    if (p.climbing) climbArms(ctx, ck, sleeve, skin, -18);
    ctx.restore();
  }

  // Piksel avatarın kalkık kolu: omuzdan aşağı çizilip ang kadar döndürülür (piksel görünümlü dikdörtgenler)
  function pixelArm(ctx, x, y, ang, sleeve, skin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = "#1B1B24";
    ctx.fillRect(-3, -1, 6, 14);
    ctx.fillStyle = sleeve || "#888";
    ctx.fillRect(-2, 0, 4, 8);
    ctx.fillStyle = skin;
    ctx.fillRect(-2, 8, 4, 4);
    ctx.restore();
  }

  // Piksel avatarın gözleri: baş satırlarında (4-12), üstü ve altı açık renkli, en az bir yanı açık renkli
  // koyu pikseller. Bir kez bulunur (a._eyes); bulunamazsa ya da şüpheliyse kırpma çizilmez.
  function lum(color) {
    var c = parseHex(color);
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  }
  function pixelEyes(a) {
    if (a._eyes) return a._eyes;
    var rows = a.pixels, list = [];
    function L(r, c) {
      var ch = rows[r] && rows[r].charAt(c);
      return ch && ch !== "." && a.colors[ch] ? lum(a.colors[ch]) : -1;
    }
    for (var r = 4; r <= 12 && r < rows.length; r++) {
      for (var c = 1; c < rows[r].length - 1; c++) {
        var v = L(r, c);
        if (v < 0 || v > 0.3) continue;
        var up = L(r - 1, c) > 0.45 || L(r - 2, c) > 0.45, dn = L(r + 1, c) > 0.45 || L(r + 2, c) > 0.45;
        if (up && dn && (L(r, c - 1) > 0.45 || L(r, c + 1) > 0.45)) list.push({ r: r, c: c });
      }
    }
    if (list.length < 2 || list.length > 12) list = [];
    a._eyes = list;
    return list;
  }
  function pixelBlink(ctx, a, half, rows, bob) {
    var eyes = pixelEyes(a);
    if (!eyes.length) return;
    var low = 0;
    eyes.forEach(function (e) { low = Math.max(low, e.r); });
    eyes.forEach(function (e) {
      var skinCh = a.pixels[e.r - 1].charAt(e.c);
      if (lum(a.colors[skinCh] || "#000") <= 0.45) skinCh = a.pixels[e.r - 2].charAt(e.c);
      var x = (e.c - half) * PIXEL, y = (e.r - rows) * PIXEL + bob;
      ctx.fillStyle = a.colors[skinCh] || "#F1C9A5";
      ctx.fillRect(x, y, PIXEL, PIXEL);
      if (e.r === low) { // kapalı göz çizgisi
        ctx.fillStyle = a.colors[a.pixels[e.r].charAt(e.c)];
        ctx.fillRect(x, y + PIXEL / 2, PIXEL, PIXEL / 2);
      }
    });
  }

  // Öğrenciye göre insan avatarı üretir: tür ("kiz" / "erkek" / boş = nötr) saç biçimini,
  // addan hesaplanan sayı renkleri belirler (aynı öğrenci hep aynı avatarı alır).
  function makeAvatar(name, gender) {
    var h = 7, i;
    for (i = 0; i < String(name).length; i++) h = (h * 31 + String(name).charCodeAt(i)) >>> 0;
    function from(list) { var v = list[h % list.length]; h = (h * 2654435761 + 13) >>> 0; return v; }
    var skin = from([["#F2CDAE", "#DDAF8C"], ["#EDC3A1", "#D9A27E"], ["#D9A679", "#BF8A5E"], ["#F6D7BF", "#E2B99B"]]);
    var styles = gender === "kiz" ? ["long", "ponytail", "pigtails"] : (gender === "erkek" ? ["short"] : ["bob"]);
    return {
      skin: skin[0], skinShade: skin[1],
      hair: from(["#2A1C16", "#4A2E1C", "#6B4226", "#1F1B1A", "#8A5A2E"]),
      hairStyle: from(styles),
      eyes: from(["#3A2417", "#2E4A2B", "#27405E"]),
      shirt: from(["#E2574C", "#3F7BF5", "#2FA866", "#F2A22E", "#8F5BD6", "#19A7B0", "#E85C9A"]),
      pants: from(["#34405E", "#2E3B4E", "#5A4632", "#3D3D52"]),
      shoes: from(["#202022", "#B23A3A", "#2F5FA8", "#FFFFFF"]),
      clip: gender === "kiz" ? from(["#FFD23F", "#FF7FB0", "#7FD6FF"]) : null,
      beard: null
    };
  }

  var basePlayerDraw = Player.prototype.draw;
  // Tırmanırken gövde sağa sola salınır; asılı dururken kıpırdamaz
  function swayed(p, ctx, draw) {
    if (!p.climbing) { draw(); return; }
    var k = Math.sin((p.climbT || 0) * 8), cx = p.x + p.w / 2, by = p.y + p.h;
    ctx.save();
    ctx.translate(cx + k * 2, by); ctx.rotate(k * 0.09); ctx.translate(-cx, -by);
    draw();
    ctx.restore();
  }

  // noTag: ad etiketi çizilmez (4. sınıfta drawPlayer etiketi ezilme ölçeği dışında ayrıca çizer)
  Player.prototype.draw = function (ctx, noTag) {
    var av = this.avatar, self = this;
    if (av) {
      if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return; // yanıp sönme
      swayed(this, ctx, function () { (av.pixels ? drawPixelAvatar : drawAvatar)(self, ctx, av); });
    } else {
      swayed(this, ctx, function () { basePlayerDraw.call(self, ctx); });
    }
    if (!noTag) this.drawTag(ctx);
  };

  Player.prototype.drawTag = function (ctx) {
    var av = this.avatar;
    if (av && this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return; // avatar etiketi de yanıp söner
    if (!this.name) return;
    ctx.save();
    ctx.font = "bold 14px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var tw = ctx.measureText(this.name).width;
    var w = tw + 14, h = 20;
    var cx = this.x + this.w / 2;
    var y = this.y - (av ? 32 : 14) - h; // avatar kuştan uzun, etiket daha yukarıda
    if (this.kiyafet && window.Kiyafet) y -= window.Kiyafet.etiketPay(this); // yüksek şapka etiketin altında kalmasın
    rrect(ctx, cx - w / 2, y, w, h, 9);
    ctx.fillStyle = "rgba(34,139,58,0.95)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    // küçük üçgen işaret
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + h); ctx.lineTo(cx + 5, y + h); ctx.lineTo(cx, y + h + 6); ctx.closePath();
    ctx.fillStyle = "rgba(34,139,58,0.95)";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(this.name, cx, y + h / 2 + 0.5);
    ctx.restore();
  };

  window.Entities = {
    makeAvatar: makeAvatar,
    Player: Player,
    Enemy: Enemy,
    Monster: Monster,
    WordBubble: WordBubble,
    MovingPlatform: MovingPlatform,
    CrumbleBlock: CrumbleBlock,
    Flag: Flag
  };
  window.World = World;
})();
