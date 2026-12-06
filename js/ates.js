// Ateş atan canavarlar (yalnız 4. sınıf; bölümde level.fire = { share, cooldown } varsa).
// Global: window.Ates. entities.js, school.js, teacher.js'ten sonra; vine.js'ten ÖNCE yüklenir.
// World / Enemy / Monster işlevlerini sarmalar; level.fire yoksa hiçbir şey değişmez.
(function () {
  "use strict";

  var C = window.CONFIG || {};
  var T = C.TILE || 40;
  var E = window.Entities, World = window.World;
  if (!E || !World) return;
  var W = World.prototype;

  function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }
  var SPEED = num(C.FIRE_SPEED, 150), WARN = num(C.FIRE_WARN, 0.5);
  var LIFE = num(C.FIRE_LIFE, 3), MAX = num(C.FIRE_MAX, 8);
  var RANGE_X = T * 9, RANGE_Y = T * 2; // oyuncu bu kutunun içindeyse ateş açılır
  var SIZE = 14;

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function shotsOf(w) { return w.shots || (w.shots = []); }

  // Yerdeki canavarlar ateşçi olabilir: yürüyen / koşan (Enemy) ve zıplayan (hop). Uçan ve hayalet olmaz.
  function canShoot(e) { return !!e && e.alive && !e.squashed && !e.friendly && (!e.kind || e.kind === "hop"); }

  // ------------------------------------------------------------------
  // Ateş: dönen mor-turuncu kıvılcım; yatay gider, katı karoda ya da ömrü bitince söner
  // ------------------------------------------------------------------
  function Shot(cx, cy, dir) {
    this.w = SIZE; this.h = SIZE;
    this.x = cx - SIZE / 2; this.y = cy - SIZE / 2;
    this.dir = dir < 0 ? -1 : 1;
    this.vx = this.dir * SPEED;
    this.life = LIFE;
    this.t = 0;
    this.alive = true;
    this.fade = 0;          // sönme animasyonu (s); > 0 iken artık değmez
    this.trail = [];        // kısa iz
  }
  Shot.prototype.die = function () { if (this.fade <= 0) this.fade = 0.25; };
  Shot.prototype.update = function (dt, world) {
    this.t += dt;
    if (this.fade > 0) {
      this.fade -= dt;
      if (this.fade <= 0) this.alive = false;
      return;
    }
    this.trail.unshift({ x: this.x + SIZE / 2, y: this.y + SIZE / 2 });
    if (this.trail.length > 6) this.trail.length = 6;
    this.x += this.vx * dt;
    this.y += Math.sin(this.t * 9) * 12 * dt; // hafif dalga
    this.life -= dt;
    var cx = this.x + SIZE / 2, cy = this.y + SIZE / 2;
    var front = cx + this.dir * SIZE / 2;
    if (this.life <= 0 || world.isSolid(Math.floor(front / T), Math.floor(cy / T))) this.die();
  };
  Shot.prototype.draw = function (ctx) {
    var cx = this.x + SIZE / 2, cy = this.y + SIZE / 2, i;
    ctx.save();
    if (this.fade > 0) {
      // sönme: büyüyüp kaybolan halka
      var k = 1 - this.fade / 0.25;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = "#C77DFF"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 4 + k * 10, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return;
    }
    for (i = 0; i < this.trail.length; i++) {
      var p = this.trail[i];
      ctx.globalAlpha = 0.5 * (1 - i / this.trail.length);
      ctx.fillStyle = i % 2 ? "#FFA94D" : "#B266FF";
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 - i * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.translate(cx, cy);
    ctx.rotate(this.t * 10 * this.dir);
    // dış: mor dört uçlu yıldız
    ctx.fillStyle = "#9B4DFF";
    ctx.beginPath();
    for (i = 0; i < 8; i++) {
      var r = i % 2 ? 3 : 9, a = i * Math.PI / 4;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    // iç: turuncu çekirdek ve açık nokta
    ctx.fillStyle = "#FF9A3D";
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFF1C9";
    ctx.beginPath(); ctx.arc(-1, -1, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // Ateşçi canavarı ateşe hazırlar (Game ya da test elle de çağırabilir)
  function makeShooter(e, cooldown) {
    e.shooter = true;
    e.fireCd = cooldown * (0.4 + Math.random() * 0.8); // başlangıç rastgele: hepsi birden atmasın
    e.fireWarn = 0;
  }

  // ---- Canavar yerleşimi: ateşçileri seç ----
  var basePopulate = W.populateMonsters;
  if (basePopulate) {
    W.populateMonsters = function (count, opts) {
      var res = basePopulate.apply(this, arguments);
      var fire = this.level && this.level.fire;
      if (!fire || (opts && opts.friendly)) return res; // dost canavarlar ateş atmaz
      var cd = Math.max(0.5, num(fire.cooldown, 3));
      var cands = this.enemies.filter(canShoot);
      if (!cands.length) return res;
      var n = Math.max(1, Math.min(cands.length, Math.round(cands.length * Math.max(0, num(fire.share, 0.2)))));
      for (var i = cands.length - 1; i > 0; i--) { // karıştır
        var j = Math.floor(Math.random() * (i + 1)), tmp = cands[i];
        cands[i] = cands[j]; cands[j] = tmp;
      }
      for (var k = 0; k < n; k++) makeShooter(cands[k], cd);
      return res;
    };
  }

  // Oyuncu ateş menzilinde ve canavar ekranda görünüyor mu?
  function inRange(world, e) {
    var p = world.player, cam = world.camera || { x: 0, y: 0 };
    if (!p) return false;
    var dx = (p.x + p.w / 2) - (e.x + e.w / 2), dy = (p.y + p.h / 2) - (e.y + e.h / 2);
    if (Math.abs(dx) > RANGE_X || Math.abs(dy) > RANGE_Y) return false;
    var cw = C.WIDTH || 960, ch = C.HEIGHT || 540;
    return e.x + e.w > cam.x && e.x < cam.x + cw && e.y + e.h > cam.y && e.y < cam.y + ch;
  }

  function fireFrom(world, e) {
    var p = world.player, shots = shotsOf(world);
    var dir = (p.x + p.w / 2) >= (e.x + e.w / 2) ? 1 : -1;
    var s = new Shot(e.x + e.w / 2 + dir * (e.w / 2), e.y + e.h * 0.45, dir);
    shots.push(s);
    if (window.Sound && window.Sound.shoot) { try { window.Sound.shoot(); } catch (er) { /* sessiz geç */ } }
    return s;
  }

  // Ateşçi zamanlayıcıları, ateşlerin ilerlemesi ve oyuncuya değmesi
  function updateFire(world, dt) {
    var shots = shotsOf(world), p = world.player, fire = world.level && world.level.fire;
    var cd = fire ? Math.max(0.5, num(fire.cooldown, 3)) : 3, i;
    for (i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (!e.shooter) continue;
      if (!canShoot(e)) { e.fireWarn = 0; continue; }
      if (e.fireWarn > 0) {
        e.fireWarn -= dt;
        if (e.fireWarn <= 0) {
          e.fireWarn = 0;
          if (p && shots.length < MAX) fireFrom(world, e);
          e.fireCd = cd * (0.85 + Math.random() * 0.3);
        }
        continue;
      }
      if (e.fireCd > 0) e.fireCd -= dt;
      if (e.fireCd <= 0 && shots.length < MAX && !world.entering && inRange(world, e)) e.fireWarn = WARN;
    }
    for (i = 0; i < shots.length; i++) {
      var s = shots[i];
      s.update(dt, world);
      if (s.fade > 0 || !p || world.entering) continue;
      if (overlaps(s, p)) {
        if (p.invuln <= 0) p.takeHit(s); // can kaybı: p.hurt -> Game.loseLife (büyükse küçülür)
        s.die();
      }
    }
    var left = [];
    for (i = 0; i < shots.length; i++) if (shots[i].alive) left.push(shots[i]);
    world.shots = left;
  }

  var baseUpdate = W.update;
  W.update = function (dt) {
    baseUpdate.call(this, dt);
    updateFire(this, dt);
  };

  // Düşüp yeniden doğunca uçan ateşler temizlenir
  var baseRespawn = W.respawnPlayer;
  W.respawnPlayer = function () {
    if (this.shots) this.shots.length = 0;
    return baseRespawn.apply(this, arguments);
  };

  // ---- Çizim ----
  // Ateşler canavarlardan ve balonlardan sonra, oyuncudan önce (drawParticles kamera dönüşümü içinde çağrılır)
  var baseParticles = W.drawParticles;
  W.drawParticles = function (ctx) {
    baseParticles.call(this, ctx);
    var shots = this.shots;
    if (!shots || !shots.length) return;
    var minX = this.camera.x - 60, maxX = this.camera.x + (C.WIDTH || 960) + 60;
    for (var i = 0; i < shots.length; i++) {
      var s = shots[i];
      if (s.x + s.w >= minX && s.x <= maxX) s.draw(ctx);
    }
  };

  // Ateşçi işareti: sırtında eğik küçük bir "kıvılcım tüpü" (ucunda mor köz);
  // uyarı süresinde köz büyür, canavarın çevresinde turuncu hale yanıp söner.
  function drawMark(ctx, e, behind) {
    var cx = e.x + e.w / 2, by = e.y + e.h, back = -(e.dir || 1);
    var warn = e.fireWarn > 0 ? 1 - e.fireWarn / WARN : 0;
    var t = e.anim || 0;
    ctx.save();
    ctx.translate(cx, by);
    if (behind) {
      // tüp
      var bx = back * 9, top = -e.h + 2;
      ctx.save();
      ctx.translate(bx, top + 6);
      ctx.rotate(back * 0.45);
      ctx.fillStyle = "#5B3A8C";
      ctx.strokeStyle = "#2A2140"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.rect(-3.5, -12, 7, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7E57C2";
      ctx.beginPath(); ctx.rect(-5, -14, 10, 3.5); ctx.fill(); ctx.stroke();
      // köz
      var r = 2.6 + Math.sin(t * 6) * 0.5 + warn * 3.5;
      ctx.fillStyle = warn > 0 ? "#FF9A3D" : "#C77DFF";
      ctx.beginPath(); ctx.arc(0, -17 - warn * 2, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (warn > 0) {
      // uyarı halesi
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(warn * Math.PI * 4));
      ctx.strokeStyle = "#FF9A3D"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -e.h / 2, e.w / 2 + 6, e.h / 2 + 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function wrapDraw(proto) {
    var base = proto.draw;
    proto.draw = function (ctx) {
      var mark = this.shooter && !this.squashed && this.alive;
      if (mark) drawMark(ctx, this, true);
      base.call(this, ctx);
      if (mark) drawMark(ctx, this, false);
    };
  }
  if (E.Enemy) wrapDraw(E.Enemy.prototype);
  if (E.Monster) wrapDraw(E.Monster.prototype);

  window.Ates = {
    Shot: Shot,
    makeShooter: makeShooter,
    canShoot: canShoot,
    inRange: inRange,
    fireFrom: fireFrom,
    update: updateFire
  };
})();
