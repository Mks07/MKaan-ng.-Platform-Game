// 4. sınıf görsel efektleri (Efekt): sahneye göre hava (kar, ateşböceği, yaprak, kum, kabarcık, yağmur, kuş, tüy),
// doğru cevapta konfeti / parlama / seri yazısı / hafif titreme, yanlışta duman, bölüm sonunda havai fişek.
// World.prototype.drawBackground, draw ve update sarmalanır; efekt kapalıysa ya da bölümde level.bg yoksa (5. sınıf)
// eski işlevler aynen çalışır. Hava durumsuzdur: konum = f(tohum, i, world.time, kamera); dünya durunca donar.
// Rastgelelik tohumludur (Date / Math.random yok). entities.js, arkaplan.js ve vine.js'ten sonra yüklenir.
// Global: window.Efekt
(function () {
  "use strict";
  var C = window.CONFIG;
  var World = window.World;
  if (!C || !World || !World.prototype.draw || !World.prototype.update || !World.prototype.drawBackground) return;

  var W = C.WIDTH || 960, H = C.HEIGHT || 540;
  var TAU = Math.PI * 2;
  var KEY = "kelimeKosusu.efekt";
  var M = 40, SPAN = W + 2 * M;        // hava parçacıklarının yatay dönem genişliği (ekran + iki kenar payı)
  var KONFETI_MAX = 80;
  var RENK = ["#FF5D73", "#FFD23F", "#3EC1D3", "#7BD389", "#A06CD5", "#FF9F43"];
  var SERI_YAZI = { 2: "Güzel!", 3: "Harika!", 4: "Süper!" };

  // Sahne başına hava: arka (arka plan katmanı), on (ön plan), ek (martı / sürü / kâğıt / parıltı; arka katmanda)
  var HAVA = {
    kar: { arka: 24, on: 10, ek: 0 },
    gece: { arka: 14, on: 0, ek: 0 },
    orman: { arka: 12, on: 4, ek: 0 },
    col: { arka: 18, on: 0, ek: 0 },
    deniz: { arka: 14, on: 0, ek: 1 },
    sehir: { arka: 28, on: 0, ek: 4 },
    gunbatimi: { arka: 0, on: 0, ek: 7 },
    bulut: { arka: 8, on: 0, ek: 8 }
  };

  var baseDrawBackground = World.prototype.drawBackground;
  var baseDraw = World.prototype.draw;
  var baseUpdate = World.prototype.update;
  var sonDunya = null;

  // --- Ayar ---
  function oku() {
    try { return window.localStorage.getItem(KEY) !== "0"; } catch (e) { return true; }
  }
  var acikDeger = oku();

  function azHareket() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
    catch (e) { return false; }
  }

  function aktif(world) { return acikDeger && !!(world && world.level && world.level.bg); }

  // --- Tohumlu rastgelelik ---
  var tohum = 12345;
  var durum = tohum >>> 0;
  function rnd() {
    durum = (Math.imul(durum, 1664525) + 1013904223) >>> 0;
    return durum / 4294967296;
  }
  // Durumsuz karma: aynı (a, b) her zaman aynı [0, 1) değeri verir
  function hsh(a, b) {
    var x = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x632BE5AB, 0xC2B2AE35) ^ Math.imul(tohum | 0, 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D);
    x ^= x >>> 12; x = Math.imul(x, 0x297A2D39);
    x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  }
  function adKarma(s) {
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return h;
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  // Yatay konum: tabanın dönem içindeki yeri, kamera paralaksı (k) ve sürüklenme
  function px(base, k, cam, drift) { return mod(base * SPAN - cam * k + drift, SPAN) - M; }

  // --- Kare süresi: son 30 karenin ortalaması 1/40 sn'yi aşarsa hava yarıya iner ---
  // Yalnız arada world.update çağrılmış ve 0,25 sn'den kısa kareler sayılır (duraklatma, test adımları sayılmaz).
  var kareler = [], sonCizim = 0, guncellendi = false;
  function simdi() { return (window.performance && window.performance.now) ? window.performance.now() : 0; }
  function kareOlc() {
    var t = simdi();
    if (guncellendi && sonCizim && t > sonCizim) {
      var d = (t - sonCizim) / 1000;
      if (d <= 0.25) { kareler.push(d); if (kareler.length > 30) kareler.shift(); }
    }
    guncellendi = false;
    sonCizim = t;
  }
  function yarim() {
    if (kareler.length < 30) return false;
    var s = 0;
    for (var i = 0; i < kareler.length; i++) s += kareler[i];
    return s / kareler.length > 1 / 40;
  }
  function sayi(n) { return yarim() ? Math.ceil(n / 2) : n; }

  // --- Hava çizimleri (ctx ekran koordinatında; v: { t, cam, up, s: sahne karması }) ---
  function r(v, i, j) { return hsh(v.s * 131 + i, j); }

  function kar(ctx, v, n, on) {
    ctx.fillStyle = on ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.85)";
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var id = on ? 500 + i : i, a = r(v, id, 1), b = r(v, id, 2), c = r(v, id, 3);
      var k = on ? 1.1 : 0.2 + 0.2 * c;
      var vy = on ? 55 + 30 * c : 16 + 22 * c;
      var rad = on ? 2 + 0.5 * c : 1.1 + 1.3 * c;
      var x = px(a, k, v.cam, Math.sin(v.t * (0.6 + c) + b * TAU) * 14 + v.t * 6);
      var y = mod(b * (H + 20) + v.t * vy, H + 20) - 10;
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, TAU);
    }
    ctx.fill();
  }

  function gece(ctx, v, n) {
    for (var i = 0; i < n; i++) {
      var a = r(v, i, 1), b = r(v, i, 2), c = r(v, i, 3);
      var x = px(a, 0.35, v.cam, Math.sin(v.t * 0.4 + b * 6) * 30);
      var y = 250 + b * 210 + v.up * 0.3 + Math.sin(v.t * 0.7 + c * 6) * 14;
      if (y > H + 6) continue;
      var bl = 0.5 + 0.5 * Math.sin(v.t * (1.2 + c) + a * 20);
      bl = bl * bl;
      if (bl < 0.03) continue;
      ctx.globalAlpha = bl * 0.3;
      ctx.fillStyle = "#D8FF6A";
      ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
      ctx.globalAlpha = bl * 0.95;
      ctx.fillStyle = "#F4FFB0";
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
    }
  }

  // Döndürülmüş dörtgen (yaprak, kâğıt, tüy): save/restore olmadan köşeler hesaplanır
  function dortgen(ctx, x, y, ang, s, w) {
    var co = Math.cos(ang), si = Math.sin(ang);
    ctx.moveTo(x + co * s, y + si * s);
    ctx.lineTo(x - si * w, y + co * w);
    ctx.lineTo(x - co * s, y - si * s);
    ctx.lineTo(x + si * w, y - co * w);
    ctx.closePath();
  }

  var YAPRAK = ["#7FB24A", "#A7C957", "#E0A04A", "#C9733A"];
  function orman(ctx, v, n, on) {
    if (on) ctx.globalAlpha = 0.45;
    for (var i = 0; i < n; i++) {
      var id = on ? 500 + i : i, a = r(v, id, 1), b = r(v, id, 2), c = r(v, id, 3);
      var k = on ? 1.1 : 0.3 + 0.2 * c;
      var x = px(a, k, v.cam, v.t * (12 + 10 * c) + Math.sin(v.t * (0.8 + c) + b * TAU) * 22);
      var y = mod(b * (H + 30) + v.t * (on ? 40 + 15 * c : 18 + 16 * c), H + 30) - 15;
      var ang = v.t * (1 + c * 2) + a * TAU;
      ctx.fillStyle = YAPRAK[Math.floor(c * YAPRAK.length) % YAPRAK.length];
      ctx.beginPath();
      dortgen(ctx, x, y, ang, on ? 2.5 : 3.5 + 1.5 * c, on ? 1.2 : 1.8);
      ctx.fill();
    }
  }

  function col(ctx, v, n) {
    for (var i = 0; i < n; i++) {
      var a = r(v, i, 1), b = r(v, i, 2), c = r(v, i, 3);
      var len = 14 + 20 * c;
      ctx.fillStyle = (i % 2) ? "rgba(255,250,236,0.8)" : "rgba(160,110,60,0.5)"; // açık ve koyu toz: kum renginde kaybolmasın
      var x = px(a, 0.6, v.cam, -v.t * (160 + 140 * c));
      var y = 200 + b * 320 + v.up * 0.2 + Math.sin(v.t * 2 + a * 9) * 3;
      if (y > H) continue;
      ctx.fillRect(x, y, len, 2);
    }
  }

  function deniz(ctx, v, n, ek) {
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    var band = H * 0.6;
    for (var i = 0; i < n; i++) {
      var a = r(v, i, 1), b = r(v, i, 2), c = r(v, i, 3);
      var x = px(a, 0.5, v.cam, Math.sin(v.t * 1.3 + b * 6) * 6);
      var y = H + 10 - mod(b * band + v.t * (25 + c * 25), band) + v.up * 0.3;
      if (y > H + 6) continue;
      var rad = 1.5 + 2 * c;
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, TAU);
    }
    ctx.stroke();
    if (!ek) return;
    // Ara sıra bir martı gölgesi (16 sn'de bir, 8 sn sürer)
    var P = 16, ct = mod(v.t + 4, P), cyc = Math.floor((v.t + 4) / P);
    if (ct >= 8) return;
    var gx = -60 + ct / 8 * (W + 120);
    var gy = 105 + hsh(v.s + cyc, 9) * 70 + v.up * 0.1 + Math.sin(ct * 2) * 6;
    var f = Math.sin(v.t * 8) * 3;
    ctx.strokeStyle = "rgba(40,60,80,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy);
    ctx.quadraticCurveTo(gx - 6, gy - 6 - f, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 6 - f, gx + 12, gy);
    ctx.stroke();
  }

  function sehir(ctx, v, n, ek) {
    ctx.strokeStyle = "rgba(90,110,140,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = r(v, i, 1), b = r(v, i, 2), c = r(v, i, 3);
      var y = mod(b * (H + 40) + v.t * (520 + c * 160), H + 40) - 20;
      var x = px(a, 0.5, v.cam, -y * 0.29);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
    }
    ctx.stroke();
    // Uçuşan kâğıtlar
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    for (i = 0; i < ek; i++) {
      a = r(v, 300 + i, 1); b = r(v, 300 + i, 2); c = r(v, 300 + i, 3);
      var kx = px(a, 0.7, v.cam, v.t * (35 + 25 * c));
      var ky = 160 + b * 260 + Math.sin(v.t * (1 + c) + a * 7) * 18 + v.up * 0.3;
      if (ky > H) continue;
      dortgen(ctx, kx, ky, v.t * (2 + 2 * c) + b * 5, 3.5, 2.5);
    }
    ctx.fill();
  }

  // V düzeninde 5-7 kuşluk sürü: 20 sn'de bir, 12 sn'de geçer; yön her geçişte değişir
  function gunbatimi(ctx, v, ek) {
    var P = 20, D = 12, ct = mod(v.t + 6, P), cyc = Math.floor((v.t + 6) / P);
    if (ct >= D) return;
    var nb = Math.min(ek, 5 + Math.floor(hsh(v.s + cyc, 7) * 3));
    var dir = (cyc % 2) ? -1 : 1;
    var lx = dir > 0 ? -90 + ct / D * (W + 180) : W + 90 - ct / D * (W + 180);
    var ly = 70 + hsh(v.s + cyc, 8) * 80 + v.up * 0.15;
    ctx.strokeStyle = "rgba(70,40,60,0.6)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var j = 0; j < nb; j++) {
      var row = Math.ceil(j / 2), side = (j % 2) ? -1 : 1;
      var bx = lx - dir * row * 18, by = ly + side * row * 11;
      var f = Math.sin(v.t * 9 + j) * 2;
      ctx.moveTo(bx - 6, by - 3 - f);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + 6, by - 3 - f);
    }
    ctx.stroke();
  }

  function bulut(ctx, v, n, ek) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = r(v, i, 1), b = r(v, i, 2), c = r(v, i, 3);
      var sw = Math.sin(v.t * (0.7 + 0.4 * c) + a * TAU);
      var x = px(a, 0.3, v.cam, sw * 25);
      var y = mod(b * (H + 30) + v.t * (12 + 8 * c), H + 30) - 15;
      dortgen(ctx, x, y, 0.6 + sw * 0.5, 5, 1.6);
    }
    ctx.fill();
    // Parıltılar: yanıp sönen dört uçlu ışık
    ctx.fillStyle = "#FFFFFF";
    for (i = 0; i < ek; i++) {
      a = r(v, 300 + i, 1); b = r(v, 300 + i, 2); c = r(v, 300 + i, 3);
      var s = 0.5 + 0.5 * Math.sin(v.t * 2 + c * 20);
      if (s < 0.1) continue;
      var sx = px(a, 0.2, v.cam, 0), sy = 40 + b * 300 + v.up * 0.4;
      if (sy > H) continue;
      var z = 2 + s * 4;
      ctx.globalAlpha = s * 0.9;
      ctx.fillRect(sx - z, sy - 0.7, z * 2, 1.4);
      ctx.fillRect(sx - 0.7, sy - z, 1.4, z * 2);
    }
  }

  function havaV(world) {
    var bg = world.level.bg;
    return {
      t: world.time || 0,
      cam: (world.camera && world.camera.x) || 0,
      up: (typeof world.maxCameraY === "function" ? world.maxCameraY() : 0) - ((world.camera && world.camera.y) || 0),
      s: adKarma(String(bg)),
      bg: bg
    };
  }

  function havaArka(ctx, world) {
    var v = havaV(world), h = HAVA[v.bg];
    if (!h) return;
    var a0 = ctx.globalAlpha;
    switch (v.bg) {
      case "kar": kar(ctx, v, sayi(h.arka), false); break;
      case "gece": gece(ctx, v, sayi(h.arka)); break;
      case "orman": orman(ctx, v, sayi(h.arka), false); break;
      case "col": col(ctx, v, sayi(h.arka)); break;
      case "deniz": deniz(ctx, v, sayi(h.arka), h.ek); break;
      case "sehir": sehir(ctx, v, sayi(h.arka), sayi(h.ek)); break;
      case "gunbatimi": gunbatimi(ctx, v, h.ek); break;
      case "bulut": bulut(ctx, v, sayi(h.arka), sayi(h.ek)); break;
    }
    ctx.globalAlpha = a0;
  }

  // Ön plan: oyun alanının üstünde; alfa en çok 0,45, boy en çok 5 px
  function havaOn(ctx, world) {
    var v = havaV(world), h = HAVA[v.bg];
    if (!h || !h.on) return;
    var a0 = ctx.globalAlpha;
    if (v.bg === "kar") kar(ctx, v, sayi(h.on), true);
    else if (v.bg === "orman") orman(ctx, v, sayi(h.on), true);
    ctx.globalAlpha = a0;
  }

  // --- Şenlik (dünya başına world._fx) ---
  function fxOf(world) {
    if (!world._fx) world._fx = { konfeti: [], halka: [], yazi: [], duman: [], sarsinti: null };
    return world._fx;
  }

  // seri: bu doğruyla birlikte art arda doğru sayısı; 0 = bonus / sarmaşık (yalnız küçük konfeti)
  function dogru(world, x, y, seri) {
    if (!aktif(world)) return;
    try {
      var fx = fxOf(world);
      seri = seri | 0;
      var n = seri <= 0 ? 10 : Math.min(36, 16 + 4 * seri);
      for (var i = 0; i < n; i++) {
        var ang = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.1;
        var sp = (seri <= 0 ? 120 : 160) + rnd() * 200;
        fx.konfeti.push({
          x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          life: 0.9 + rnd() * 0.6, w: 4 + rnd() * 3, h: 3 + rnd() * 2,
          rot: rnd() * TAU, vr: (rnd() - 0.5) * 16, c: RENK[Math.floor(rnd() * RENK.length) % RENK.length]
        });
      }
      if (fx.konfeti.length > KONFETI_MAX) fx.konfeti.splice(0, fx.konfeti.length - KONFETI_MAX);
      if (seri <= 0) return;
      fx.halka.push({ x: x, y: y, t: 0 });
      if (seri >= 2) {
        var text = SERI_YAZI[seri] || "Mükemmel!";
        var cam = world.camera || { x: 0, y: 0 };
        var tx = x, ty = y - 55;
        // Can ödülü anı: "+1 ❤️" oyuncunun başından yükselir; yazı ekranın ortasına doğru yana kayar
        if (seri >= (C.STREAK_LIFE || 5)) tx = x + (x - cam.x > W / 2 ? -140 : 140);
        tx = Math.max(cam.x + 100, Math.min(cam.x + W - 100, tx)); // ekran kenarında kesilmesin
        ty = Math.max(cam.y + 70, ty);
        fx.yazi = [{ text: text, x: tx, y: ty, t: 0, dur: 1.1 }]; // yeni yazı öncekinin yerini alır
      }
      if (seri >= 3 && !azHareket()) {
        fx.sarsinti = { t: 0.15, dur: 0.15, amp: Math.min(2, 1 + 0.5 * (seri - 3)) };
      }
    } catch (e) { /* efekt oyunu bozmasın */ }
  }

  function yanlis(world, x, y) {
    if (!aktif(world)) return;
    try {
      var fx = fxOf(world);
      for (var i = 0; i < 7; i++) {
        fx.duman.push({
          x: x + (rnd() - 0.5) * 30, y: y + (rnd() - 0.5) * 14,
          vx: (rnd() - 0.5) * 30, vy: -25 - rnd() * 25, r0: 6 + rnd() * 5, t: 0, life: 0.7
        });
      }
      if (fx.duman.length > 21) fx.duman.splice(0, fx.duman.length - 21);
    } catch (e) { /* yok say */ }
  }

  function ilerlet(fx, dt) {
    var i, k = fx.konfeti, drag = Math.max(0, 1 - 1.5 * dt);
    for (i = k.length - 1; i >= 0; i--) {
      var p = k[i];
      p.life -= dt;
      if (p.life <= 0) { k.splice(i, 1); continue; }
      p.vy += 520 * dt;
      p.vx *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (i = fx.halka.length - 1; i >= 0; i--) { fx.halka[i].t += dt; if (fx.halka[i].t >= 0.25) fx.halka.splice(i, 1); }
    for (i = fx.yazi.length - 1; i >= 0; i--) { fx.yazi[i].t += dt; if (fx.yazi[i].t >= fx.yazi[i].dur) fx.yazi.splice(i, 1); }
    for (i = fx.duman.length - 1; i >= 0; i--) {
      var d = fx.duman[i];
      d.t += dt;
      if (d.t >= d.life) { fx.duman.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y += d.vy * dt;
    }
    if (fx.sarsinti) { fx.sarsinti.t -= dt; if (fx.sarsinti.t <= 0) fx.sarsinti = null; }
  }

  // Titreme ofseti: en çok amp (2 px), 0,15 sn'de söner; hareket azaltma açıksa hep 0
  function sarsinti(world) {
    var s = world && world._fx && world._fx.sarsinti;
    if (!s || s.t <= 0 || !aktif(world) || azHareket()) return { x: 0, y: 0 };
    var k = s.t / s.dur, ph = s.t * 157;
    return { x: s.amp * k * Math.cos(ph), y: s.amp * k * Math.sin(ph) };
  }

  function senlikCiz(ctx, world) {
    var fx = world._fx;
    if (!fx) return;
    var cam = world.camera || { x: 0, y: 0 };
    var i;
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    // Duman
    ctx.fillStyle = "rgb(150,150,160)";
    for (i = 0; i < fx.duman.length; i++) {
      var d = fx.duman[i], u = d.t / d.life;
      ctx.globalAlpha = 0.45 * (1 - u);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r0 * (1 + u), 0, TAU); ctx.fill();
    }
    // Parlama halkası (0,25 sn)
    ctx.strokeStyle = "#FFE680";
    for (i = 0; i < fx.halka.length; i++) {
      var h = fx.halka[i], q = h.t / 0.25;
      ctx.globalAlpha = 0.85 * (1 - q);
      ctx.lineWidth = 5 * (1 - q) + 1;
      ctx.beginPath(); ctx.arc(h.x, h.y, 28 + 34 * q, 0, TAU); ctx.stroke();
    }
    // Konfeti (dönüş: genişlik cos ile daralır)
    for (i = 0; i < fx.konfeti.length; i++) {
      var p = fx.konfeti[i], cw = p.w * Math.abs(Math.cos(p.rot)) + 0.8;
      ctx.globalAlpha = Math.min(1, p.life * 2.5);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - cw / 2, p.y - p.h / 2, cw, p.h);
    }
    // Seri yazıları: 22 px'ten 34 px'e büyür, yukarı süzülüp söner
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    for (i = 0; i < fx.yazi.length; i++) {
      var y = fx.yazi[i], g = Math.min(1, y.t / 0.25);
      var size = Math.round(22 + 12 * (1 - (1 - g) * (1 - g)));
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (y.t - 0.6) / 0.5));
      ctx.font = "bold " + size + "px 'Trebuchet MS', Verdana, Arial, sans-serif";
      ctx.lineWidth = 6; ctx.strokeStyle = "#1D2050";
      var yy = y.y - y.t * 40;
      ctx.strokeText(y.text, y.x, yy);
      ctx.fillStyle = "#FFD23F";
      ctx.fillText(y.text, y.x, yy);
    }
    ctx.restore();
  }

  // --- Havai fişek (bölüm sonu; dünyadan bağımsız, Efekt.tick ile ilerler) ---
  // Yıldız başına bir roket (1-3), 0,45 sn arayla; 0,7 sn yükselir, 24 kıvılcım 0,9-1,2 sn yaşar (toplam ~2,5 sn)
  var fisek = { roket: [], kiv: [] };

  function kutla(yildiz) {
    bitir();
    if (!acikDeger) return;
    var n = Math.max(1, Math.min(3, yildiz | 0));
    for (var i = 0; i < n; i++) {
      fisek.roket.push({
        bekle: i * 0.45, t: 0, sure: 0.7,
        x: W * (n === 1 ? 0.5 : 0.22 + 0.56 * i / (n - 1)) + (rnd() - 0.5) * 60,
        hedef: 110 + rnd() * 80, c: RENK[(i * 2 + Math.floor(rnd() * 2)) % RENK.length]
      });
    }
  }

  function patlat(ro) {
    for (var j = 0; j < 24; j++) {
      var ang = j / 24 * TAU + (rnd() - 0.5) * 0.2, sp = 110 + rnd() * 80;
      fisek.kiv.push({ x: ro.x, y: ro.hedef, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0.9 + rnd() * 0.3, c: ro.c });
    }
  }

  function tick(dt, world) {
    dt = Math.max(0, Math.min(0.25, +dt || 0));
    if (!acikDeger) { bitir(); return; }
    var i;
    for (i = fisek.roket.length - 1; i >= 0; i--) {
      var ro = fisek.roket[i];
      if (ro.bekle > 0) { ro.bekle -= dt; continue; }
      ro.t += dt;
      if (ro.t >= ro.sure) { patlat(ro); fisek.roket.splice(i, 1); }
    }
    var drag = Math.max(0, 1 - 1.2 * dt);
    for (i = fisek.kiv.length - 1; i >= 0; i--) {
      var k = fisek.kiv[i];
      k.life -= dt;
      if (k.life <= 0) { fisek.kiv.splice(i, 1); continue; }
      k.vy += 90 * dt;
      k.vx *= drag; k.vy *= drag;
      k.x += k.vx * dt; k.y += k.vy * dt;
    }
    if (world && world._fx) ilerlet(world._fx, dt); // bölüm sonunda konfeti havada donmasın
  }

  // Oyun tuvaline değil, bölüm sonu panelinin üstündeki #end-fx tuvaline çizilir (panel oyun tuvalini kapatır)
  var fisekKirli = false;
  function fisekCtx() {
    var c = document.getElementById("end-fx");
    return c && c.getContext ? c.getContext("2d") : null;
  }
  function fisekSil() {
    if (!fisekKirli) return;
    fisekKirli = false;
    var ctx = fisekCtx();
    if (ctx) ctx.clearRect(0, 0, W, H);
  }

  function fisekCiz() {
    if (!fisek.roket.length && !fisek.kiv.length) { fisekSil(); return; }
    var ctx = fisekCtx(), i;
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    fisekKirli = true;
    for (i = 0; i < fisek.roket.length; i++) {
      var ro = fisek.roket[i];
      if (ro.bekle > 0) continue;
      var u = ro.t / ro.sure, e = 1 - (1 - u) * (1 - u);
      var y = H + 10 - (H + 10 - ro.hedef) * e;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = ro.c;
      ctx.fillRect(ro.x - 1, y, 2, 18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#FFF6D0";
      ctx.fillRect(ro.x - 2, y - 2, 4, 4);
    }
    for (i = 0; i < fisek.kiv.length; i++) {
      var k = fisek.kiv[i];
      ctx.globalAlpha = Math.min(1, k.life / 0.5);
      ctx.fillStyle = k.c;
      ctx.fillRect(k.x - 1.5, k.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // Havai fişeği hemen temizler; world verilirse onun konfeti / yazı / dumanı da silinir
  function bitir(world) {
    fisek.roket.length = 0;
    fisek.kiv.length = 0;
    fisekSil();
    if (world && world._fx) world._fx = null;
  }

  // --- Sarmalamalar ---
  World.prototype.drawBackground = function (ctx, themeColor) {
    var res = baseDrawBackground.apply(this, arguments);
    if (aktif(this) && HAVA[this.level.bg]) {
      try { havaArka(ctx, this); } catch (e) { /* hava çizilemezse sahne yine görünür */ }
    }
    return res;
  };

  World.prototype.draw = function (ctx, themeColor) {
    if (!aktif(this)) return baseDraw.apply(this, arguments);
    kareOlc();
    sonDunya = this;
    var s = sarsinti(this);
    var kay = s.x !== 0 || s.y !== 0;
    ctx.save();
    if (kay) ctx.translate(s.x, s.y); // titreme yalnız çizimde; kamera değişmez
    try {
      baseDraw.apply(this, arguments);
      try {
        if (HAVA[this.level.bg]) havaOn(ctx, this);
        senlikCiz(ctx, this);
        fisekCiz();
      } catch (e) { /* yok say */ }
    } finally {
      ctx.restore();
    }
  };

  World.prototype.update = function (dt) {
    var res = baseUpdate.apply(this, arguments);
    guncellendi = true;
    if (fisek.roket.length || fisek.kiv.length) bitir(); // oyun sürüyorsa bölüm sonu fişeği kalmaz
    if (this._fx) {
      if (!aktif(this)) this._fx = null;
      else ilerlet(this._fx, dt);
    }
    return res;
  };

  function say(world) {
    world = world || sonDunya;
    var on = !!(world && aktif(world));
    var h = on && HAVA[world.level.bg];
    var fx = world && world._fx;
    var ek = 0;
    if (h && h.ek) ek = (world.level.bg === "sehir" || world.level.bg === "bulut") ? sayi(h.ek) : h.ek;
    return {
      hava: h ? sayi(h.arka) + ek : 0,
      onPlan: h ? sayi(h.on) : 0,
      konfeti: fx ? fx.konfeti.length : 0,
      yazi: fx ? fx.yazi.length : 0,
      fisek: acikDeger ? fisek.roket.length + fisek.kiv.length : 0,
      titreme: (fx && fx.sarsinti && !azHareket()) ? 1 : 0
    };
  }

  window.Efekt = {
    aktif: aktif,
    acik: function () { return acikDeger; },
    ayar: function (acik) {
      acikDeger = !!acik;
      try { window.localStorage.setItem(KEY, acikDeger ? "1" : "0"); } catch (e) { /* yok say */ }
      if (!acikDeger) bitir();
    },
    dogru: dogru,
    yanlis: yanlis,
    kutla: kutla,
    tick: tick,
    bitir: bitir,
    _tohum: function (n) { tohum = (n | 0) || 1; durum = tohum >>> 0; },
    _say: say,
    _sarsinti: function (world) { return sarsinti(world || sonDunya); }
  };
})();
