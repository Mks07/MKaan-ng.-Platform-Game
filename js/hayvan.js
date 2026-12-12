// Evcil hayvan (Hayvan; 4. sınıf, yalnız süs + yardım): kedi, köpek, tavşan oyuncunun ayak izinden yürür, papağan omuz
// hizasında uçar. Doğruda sevinir, yanlışta üzülür; Game, goster(balon) deyince balonun üstüne oturup aşağıyı gösterir,
// balon ekran dışındaysa ekran kenarında okla yönü gösterir.
// Oyuncuyu, kamerayı ve dünyayı YALNIZ OKUR: fizik, can, puan, süre değişmez. Zaman dt ile ilerler (dünya durunca donar);
// Math.random ve Date yok. Durum world.hayvan içindedir; kurulmadıysa sarmalanan işlevler aynen çalışır.
// entities.js, vine.js ve efekt.js'ten sonra yüklenir. Global: window.Hayvan
(function () {
  "use strict";
  var C = window.CONFIG, World = window.World;
  if (!C || !World || !World.prototype.update || !World.prototype.updateEntering ||
      !World.prototype.respawnPlayer || !World.prototype.drawPlayer) return;

  var T = C.TILE, W = C.WIDTH || 960, H = C.HEIGHT || 540, TAU = Math.PI * 2;
  var TURLER = ["cat", "dog", "rabbit", "parrot"];
  var ARA = 34;                   // oyuncunun bu kadar gerisinden gelir (px)
  var ARA_MIN = 22, ARA_MAX = 60; // oyuncu dururken yanında bu aralıkta bekler
  var IZ_MAX = 120, IZ_ADIM = 4;  // ayak izi: en çok nokta, iki nokta arası (px)
  var UZAK = 6 * T;               // bundan uzakta kalırsa oyuncunun yanına ışınlanır
  var HIZ_MIN = 320, HIZ_MAX = 800, YURU = 130; // izde yetişme ve yana çekilme hızı (px/sn)
  var ATLA_T = 0.45, BELIR_T = 0.25, SEVIN_T = 0.9, UZUL_T = 1.2, UZUL_BEKLE = 0.6;
  var KENAR = 60, UST = 130, ALT = 200; // ekran kenarındaki rozetin payları (üstte HUD, altta dokunmatik düğmeler)
  var ETIKET = 26;                // balonun üstündeki "Altından zıpla" etiketinin payı
  var OMUZ_X = 32, OMUZ_Y = 15;   // papağanın oyuncunun ortasına / ayağına uzaklığı

  function kis(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function uzaklik(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function ucar(h) { return h.tur === "parrot"; }

  // ---- Zemin sorguları (yalnız okur) ----
  // (x, y) noktasında ayak altı dolu mu: karo, "-" ya da üstten katı nesne
  function destek(w, x, y) {
    var r = Math.round(y / T), c = Math.floor(x / T);
    if (Math.abs(r * T - y) < 2 && r < w.rows && (w.isFullSolid(c, r) || w.isOneWayTile(c, r))) return true;
    for (var i = 0; i < w.oneWay.length; i++) {
      var s = w.oneWay[i];
      if (x >= s.x && x <= s.x + s.w && Math.abs(s.y - y) < 3 && s.isSurface()) return true;
    }
    return false;
  }
  function duvar(w, x, y, yari, boy) {
    var r0 = Math.floor((y - boy) / T), r1 = Math.floor((y - 3) / T);
    var c0 = Math.floor((x - yari) / T), c1 = Math.floor((x + yari) / T);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) if (w.isFullSolid(c, r)) return true;
    return false;
  }
  function durabilir(w, x, y) {
    if (x < 14 || x > w.pixelWidth - 14) return false;
    if (!destek(w, x - 7, y) || !destek(w, x + 7, y) || duvar(w, x, y, 10, 24)) return false;
    for (var i = 0; i < w.spikes.length; i++) {
      var s = w.spikes[i];
      if (x + 12 > s.x && x - 12 < s.x + s.w && Math.abs(s.y + s.h - y) < 6) return false;
    }
    return true;
  }
  // Oyuncunun yanında, aynı zeminde duracak yer; yon: önce denenecek taraf
  function yanYer(w, p, yon) {
    var cx = p.x + p.w / 2, y = p.y + p.h, d = [ARA, 29, 24, 16];
    for (var i = 0; i < d.length; i++) {
      if (durabilir(w, cx + yon * d[i], y)) return cx + yon * d[i];
      if (durabilir(w, cx - yon * d[i], y)) return cx - yon * d[i];
    }
    return cx;
  }

  // ---- Ayak izi: { x, y (ayak), yer (yerde), tir (tırmanıyor), plat (hareketli platform) }; son nokta hep oyuncudur ----
  function hareketli(g) { return g && g !== "tile" && g.dx != null ? g : null; } // çöken blok değil
  function nokta(p) {
    return { x: p.x + p.w / 2, y: p.y + p.h, yer: !!p.onGround, tir: !!p.climbing, plat: p.onGround ? hareketli(p.ground) : null };
  }
  function yerinde(iz, u) { // u = sıra + kesir
    var i = Math.min(iz.length - 1, Math.floor(u)), a = iz[i], b = iz[Math.min(iz.length - 1, i + 1)], f = u - i;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, yer: a.yer && (b.yer || f < 0.001), tir: a.tir || b.tir };
  }

  // İzi sıfırla: hayvan oyuncunun yanında (yer yoksa arkasında) başlar
  function izKur(w, h) {
    var p = w.player, bas = nokta(p);
    if (!p.climbing) {
      bas.x = yanYer(w, p, -p.facing || -1);
      bas.yer = destek(w, bas.x, bas.y);
    }
    h.iz = [bas, nokta(p)];
    h.u = 0;
    h.ix = bas.x; h.iy = bas.y;
    h.yan = -p.facing || -1;
    h.yanT = 0;
    h.vDus = 0;
    if (ucar(h)) omuz(w, h, 1);
  }

  function izYaz(w, h) {
    var p = w.player, iz = h.iz, i;
    for (i = 0; i < iz.length; i++) if (iz[i].plat) { iz[i].x += iz[i].plat.dx; iz[i].y = iz[i].plat.y; } // platformla taşınır
    if (p.y + p.h > w.pixelHeight) return; // dünya altı yazılmaz
    var s = nokta(p), onceki = iz[iz.length - 1], k = iz[iz.length - 2];
    // Yerinde zıplayıp aynı yere inince havadaki ilmek silinir (hayvan yerde bekler)
    if (s.yer && !onceki.yer && !onceki.tir) {
      for (i = iz.length - 2; i >= 0 && !iz[i].yer && !iz[i].tir; i--) { /* kalkış noktasını ara */ }
      if (i >= 0 && iz[i].yer && i >= h.u && Math.abs(iz[i].x - s.x) < 12 && Math.abs(iz[i].y - s.y) < 3) {
        iz.length = i + 1;
        iz.push(s);
        return;
      }
    }
    if (k && uzaklik(k.x, k.y, s.x, s.y) < IZ_ADIM && k.yer === s.yer && k.tir === s.tir) iz[iz.length - 1] = s;
    else iz.push(s);
    var n = iz.length - IZ_MAX;
    if (n > 0) { iz.splice(0, n); h.u = Math.max(0, h.u - n); }
  }

  // Sondan ara kadar gerideki yer. Yalnız yatay yol (tırmanırken dikey de) sayılır: yerinde zıplamak hayvanı oynatmaz.
  // tam: gerçek uzunluk (dik düşüşte)
  function geride(iz, ara, tam) {
    var top = 0;
    for (var i = iz.length - 1; i > 0; i--) {
      var a = iz[i - 1], b = iz[i], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      var d = tam ? Math.sqrt(dx * dx + dy * dy) : dx + (a.tir && b.tir ? dy : 0);
      if (d > 0 && top + d >= ara) return i - (ara - top) / d;
      top += d;
    }
    return 0;
  }

  function izdeYuru(h, hedef, adim) {
    var iz = h.iz;
    while (h.u < hedef && adim > 0) {
      var i = Math.floor(h.u), son = Math.min(hedef, i + 1);
      var a = yerinde(iz, h.u), b = yerinde(iz, son), d = uzaklik(a.x, a.y, b.x, b.y);
      if (d <= adim) { h.u = son; adim -= d; }
      else { h.u += (son - h.u) * adim / d; adim = 0; }
    }
  }

  // Yerde yürüyen hayvanın izdeki yeri (h.ix, h.iy)
  function yerAdim(w, h, dt) {
    var p = w.player, iz = h.iz, s = w.entering;
    izYaz(w, h);
    h.u = Math.min(h.u, iz.length - 1);
    var cx = p.x + p.w / 2, fy = p.y + p.h, q = yerinde(iz, h.u);
    var dayali = q.yer && destek(w, q.x, q.y);

    // Direkte asılı oyuncu (okula giriş): hayvan peşinden uçmaz, altındaki zemine iner
    if (s && s.phase === "flag") {
      if (!dayali && q.y < w.pixelHeight) {
        h.vDus = Math.min(C.MAX_FALL, h.vDus + C.GRAVITY * dt);
        var yy = q.y + h.vDus * dt, r = Math.ceil((q.y - 0.5) / T) * T;
        if (yy >= r && destek(w, q.x, r)) { yy = r; h.vDus = 0; }
        h.iz = iz = [{ x: q.x, y: yy, yer: destek(w, q.x, yy), tir: false, plat: null }, nokta(p)];
        h.u = 0;
        q = iz[0];
      }
      h.ix = q.x; h.iy = q.y; h.yerde = q.yer; h.tirman = false;
      return;
    }

    var durgun = p.onGround && !p.climbing && Math.abs(p.vx) < 5;
    h.durgunT = durgun ? h.durgunT + dt : 0;
    if (!durgun) h.cekil = false;
    var hedef = geride(iz, ARA, false), g = yerinde(iz, hedef);
    if (h.durgunT > 0.06) {
      var dx = q.x - cx;
      if (!dayali || Math.abs(q.y - fy) > 6) hedef = iz.length - 1;   // havada ya da başka katta: oyuncunun yanına gel
      else if (Math.abs(dx) < ARA_MAX && (h.cekil || Math.abs(dx) < ARA_MIN || !durabilir(w, q.x, q.y))) { // üst üste ya da kenarda: yana çekil
        var yx = yanYer(w, p, Math.abs(dx) < 3 ? h.yan : (dx < 0 ? -1 : 1)), ad = YURU * dt;
        var nx = Math.abs(yx - q.x) <= ad ? yx : q.x + (yx < q.x ? -ad : ad);
        h.iz = iz = [{ x: nx, y: fy, yer: true, tir: false, plat: hareketli(p.ground) }, nokta(p)];
        h.u = hedef = 0;
        h.cekil = nx !== yx; // başladığı çekilmeyi bitirir
      }
    } else if (!g.yer && !g.tir && !p.onGround && !p.climbing && Math.abs(p.vx) < 20) {
      hedef = Math.max(hedef, geride(iz, ARA, true));                 // dik düşüşte havada asılı kalma
    }
    if (hedef > h.u) {
      var a0 = yerinde(iz, h.u), b0 = yerinde(iz, hedef);
      izdeYuru(h, hedef, kis(uzaklik(a0.x, a0.y, b0.x, b0.y) * 12, HIZ_MIN, HIZ_MAX) * dt);
    }
    q = yerinde(iz, h.u);
    h.ix = q.x; h.iy = q.y;
    h.yerde = q.yer;
    h.tirman = q.tir && !q.yer;
    var pl = q.yer && iz[Math.floor(h.u)].plat;
    h.tasi = pl ? pl.dx : 0;
  }

  // Papağan: omuz hizası; duvar varsa öbür yan. k: yaklaşma payı (0-1)
  function omuz(w, h, k) {
    var p = w.player, cx = p.x + p.w / 2, y = p.y + p.h - OMUZ_Y;
    function bos(yan) {
      var x = cx + yan * OMUZ_X;
      return x > 12 && x < w.pixelWidth - 12 && !duvar(w, x, y, 9, 26);
    }
    var yan = bos(h.yan) ? h.yan : (bos(-h.yan) ? -h.yan : 0);
    var hy = p.y + p.h > w.pixelHeight ? h.iy : y + Math.sin(h.t * 3) * 2; // çukura inmez
    h.ix += (cx + yan * OMUZ_X - h.ix) * k;
    h.iy += (hy - h.iy) * k;
  }
  function havaAdim(w, h, dt) {
    var ters = -w.player.facing;
    // Yön değişince hemen öbür yana geçmez (sağa sola basınca savrulmasın)
    if (ters !== h.yan) { h.yanT += dt; if (h.yanT > 0.35) { h.yan = ters; h.yanT = 0; } } else h.yanT = 0;
    omuz(w, h, 1 - Math.exp(-11 * dt));
    h.yerde = false; h.tirman = false;
  }
  function takipAdim(w, h, dt) { if (ucar(h)) havaAdim(w, h, dt); else yerAdim(w, h, dt); }

  // ---- Yardım yeri ----
  function balonY(b) { return b.y + Math.sin(b.t * 2.2 + b.phase) * 4; } // WordBubble.draw ile aynı salınım

  // Balon görünüyorsa üstü, değilse ekran kenarında rozet
  function yardimYeri(w, h, b, dt) {
    var kx = Math.round(w.camera.x), ky = Math.round(w.camera.y), sx = b.cx - kx, sy = b.y - ky, x, y;
    var pay = h.disi ? 56 : 36; // sınırda gidip gelmesin
    var disi = sx < pay || sx > W - pay || sy < 100 || sy > H - 10;
    h.kalk += ((b.highlight ? ETIKET : 0) - h.kalk) * (1 - Math.exp(-12 * dt));
    if (!disi) { x = b.cx - 10; y = balonY(b) - h.kalk - 1; }
    else {
      var rx = kis(sx, KENAR, W - KENAR), ry = kis(sy - 34, UST, H - ALT);
      // Rozet başka bir balonun yazısını örtmesin: yukarı kayar
      for (var k = 0; k < 3; k++) for (var i = 0; i < w.bubbles.length; i++) {
        var e = w.bubbles[i], ey = e.cy - ky, ust = ey - e.h / 2 - 32;
        if (e.state !== "idle" || !e.text || ust < 110) continue;
        if (Math.abs(e.cx - kx - rx) < e.w / 2 + 28 && Math.abs(ey - ry) < e.h / 2 + 30) ry = ust;
      }
      h.rozetY = h.disi ? h.rozetY + (ry - h.rozetY) * (1 - Math.exp(-10 * dt)) : ry;
      x = kx + rx; y = ky + h.rozetY + 14;
      h.aci = Math.atan2(sy + b.h / 2 - h.rozetY, sx - rx);
    }
    if (h.disi !== null && h.disi !== disi) { h.kaymaX = h.x - x; h.kaymaY = h.y - y; } // rozet <-> balon geçişi sıçramasın
    h.disi = disi;
    var s = Math.exp(-9 * dt);
    h.kaymaX *= s; h.kaymaY *= s;
    return { x: x + h.kaymaX, y: y + h.kaymaY };
  }

  function atla(h, mod) { h.mod = mod; h.atT = 0; h.ax = h.x; h.ay = h.y; }
  function git(h) {
    h.gosterilen = h.hedef;
    h.disi = null; h.kalk = h.kaymaX = h.kaymaY = 0;
    atla(h, "git");
  }
  function atlaYeri(h, x, y) { // yay çizerek (x, y)'ye; varınca true
    var k = kis(h.atT / ATLA_T, 0, 1), e = k * k * (3 - 2 * k);
    var yay = (26 + uzaklik(h.ax, h.ay, x, y) * 0.12) * 4 * k * (1 - k);
    h.x = h.ax + (x - h.ax) * e;
    h.y = h.ay + (y - h.ay) * e - yay;
    return k >= 1;
  }
  function yanina(w, h) { // ışınlan
    izKur(w, h);
    h.mod = "takip"; h.disi = null;
    h.x = h.ix; h.y = h.iy; h.belir = 0; h.hiz = 0;
    h.isin++;
  }
  function uzakta(w, h) { var p = w.player; return uzaklik(h.x, h.y, p.x + p.w / 2, p.y + p.h) > UZAK; }
  function don(w, h) { if (uzakta(w, h)) yanina(w, h); else { izKur(w, h); atla(h, "don"); } }

  // ---- Adım ----
  function ilerlet(w, dt) {
    var h = w.hayvan, p = w.player, s = w.entering;
    if (!h || !p || !(dt > 0)) return;
    h.t += dt;
    h.pozT += dt;
    h.sevinT = Math.max(0, h.sevinT - dt);
    h.uzulT = Math.max(0, h.uzulT - dt);
    h.belir = Math.min(1, h.belir + dt / BELIR_T);
    var x0 = h.x, y0 = h.y, isin = h.isin, y;

    if (s) {
      h.hedef = null;
      if (h.mod === "git" || h.mod === "yardim" || h.mod === "bekle") don(w, h);
      if (s.phase === "in" || s.phase === "close") { // oyuncuyla birlikte kapıdan girer
        if (h.mod !== "kapi") { h.mod = "kapi"; h.kx = h.x; h.ky = h.y; }
        var k = s.phase === "close" ? 1 : kis(s.t / 0.6, 0, 1);
        h.x = h.kx + (p.x + p.w / 2 - h.kx) * k;
        h.y = h.ky + (p.y + p.h - h.ky) * k;
        h.alfa = s.phase === "close" ? 0 : 1 - s.k;
      }
    } else if (h.hedef && h.hedef.state !== "idle") h.hedef = null;

    switch (h.mod) {
      case "takip":
      case "don":
        if (h.hedef && h.uzulT <= UZUL_T - UZUL_BEKLE) { git(h); break; }
        takipAdim(w, h, dt);
        if (h.mod === "don") {
          h.atT += dt;
          if (atlaYeri(h, h.ix, h.iy)) h.mod = "takip";
        } else {
          h.x = h.ix; h.y = h.iy;
          if (uzakta(w, h) && p.y + p.h <= w.pixelHeight) yanina(w, h);
        }
        break;
      case "git":
      case "yardim":
        if (!h.hedef) { h.mod = "bekle"; h.atT = 0; break; }
        if (h.hedef !== h.gosterilen) git(h);
        y = yardimYeri(w, h, h.hedef, dt);
        if (h.mod === "git") { h.atT += dt; if (atlaYeri(h, y.x, y.y)) h.mod = "yardim"; }
        else { h.x = y.x; h.y = y.y; }
        break;
      case "bekle": // yardım bitti: sevincini bitirir, oyuncu yere basınca yanına döner
        h.atT += dt;
        if (h.hedef) { git(h); break; }
        if (h.sevinT > 0 && h.atT < SEVIN_T) break;
        if (!p.onGround && !p.climbing && h.atT < SEVIN_T + 0.8) break;
        don(w, h);
        break;
    }
    if (h.isin !== isin) { x0 = h.x; y0 = h.y; } // ışınlanma hız sayılmaz
    else if (h.mod === "takip") x0 += h.tasi;     // platformla taşınmak yürümek sayılmaz
    pozla(w, h, h.x - x0, h.y - y0, dt);
  }

  function pozla(w, h, dx, dy, dt) {
    var p = w.player, v = Math.abs(dx) / dt, poz, mod = h.mod;
    h.hiz += (Math.min(v, 400) - h.hiz) * Math.min(1, dt * 18);
    h.yol += Math.sqrt(dx * dx + dy * dy);
    h.vy = dy / dt;
    if (mod === "yardim" || mod === "bekle") {
      h.yon = h.disi && Math.cos(h.aci) < 0 ? -1 : 1;
      poz = "goster";
    } else if (mod === "git" || mod === "don") {
      if (Math.abs(dx) > 0.4) h.yon = dx < 0 ? -1 : 1;
      poz = ucar(h) ? "kos" : "zipla";
    } else {
      if (v > 25) h.yon = dx < 0 ? -1 : 1;
      else if (h.hiz < 12 && mod === "takip") { // durunca oyuncuya bakar
        var d = p.x + p.w / 2 - h.x;
        if (Math.abs(d) > 8) h.yon = d < 0 ? -1 : 1;
      }
      if (mod === "takip" && h.tirman) poz = "tirman";
      else if (mod === "takip" && !h.yerde && !ucar(h)) poz = "zipla";
      else poz = h.hiz > (ucar(h) ? 60 : 14) ? "kos" : "dur";
    }
    if (w.entering && w.entering.phase === "dance") poz = "sevin";
    else if (h.sevinT > 0 && poz !== "tirman") poz = "sevin";
    else if (h.uzulT > 0 && (poz === "dur" || poz === "kos")) poz = "uzul";
    if (poz !== h.poz) { h.poz = poz; h.pozT = 0; }
  }

  // ---- Çizim ----
  var RENK = {
    cat: { ana: "#93A4C4", koyu: "#5B6A8C", acik: "#F4F6FB", cizgi: "#262B40", ic: "#FF9DB5" },
    dog: { ana: "#E2A65B", koyu: "#8A5127", acik: "#FFF1DA", cizgi: "#3A2212", ic: "#FF8FA3" },
    rabbit: { ana: "#FFFFFF", koyu: "#E3DDEB", acik: "#F4ECF5", cizgi: "#4A3F58", ic: "#FFA9C0" },
    parrot: { ana: "#E8323C", koyu: "#2C7BE5", acik: "#FFFFFF", cizgi: "#35131C", ic: "#FFCF33" }
  };
  function elips(ctx, x, y, rx, ry, don) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, don || 0, 0, TAU); }
  function boya(ctx, renk, cizgi, kalin) {
    ctx.fillStyle = renk; ctx.fill();
    if (cizgi) { ctx.strokeStyle = cizgi; ctx.lineWidth = kalin || 1.8; ctx.stroke(); }
  }
  // Kırık çizgi(ler): her parça [x0, y0, x1, y1]
  function cizgiler(ctx, renk, kalin, liste) {
    ctx.beginPath();
    liste.forEach(function (n) { ctx.moveTo(n[0], n[1]); ctx.lineTo(n[2], n[3]); });
    ctx.strokeStyle = renk; ctx.lineWidth = kalin; ctx.stroke();
  }
  function egri(ctx, renk, kalin, x0, y0, cx, cy, x1, y1) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.strokeStyle = renk; ctx.lineWidth = kalin; ctx.stroke();
  }
  // Konturlu kalın çizgi (bacak, kuyruk)
  function uzuv(ctx, R, renk, kalin, x0, y0, cx, cy, x1, y1) {
    egri(ctx, R.cizgi, kalin + 3, x0, y0, cx, cy, x1, y1);
    egri(ctx, renk, kalin, x0, y0, cx, cy, x1, y1);
  }
  function bacak(ctx, R, renk, kalin, x0, y0, x1, y1) { uzuv(ctx, R, renk, kalin, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1); }
  function gozyasi(ctx, x, y, t) {
    y += ((t * 1.3) % 1) * 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3.6, y + 5, x, y + 5.4); ctx.quadraticCurveTo(x + 3.6, y + 5, x, y);
    boya(ctx, "#59B8FF", "#1D6FB0", 0.8);
  }

  // Baş (yerel 0,0 = baş ortası, sağa bakar). arka: ensesi görünür (tırmanış)
  function bas(ctx, tur, R, s, arka) {
    var dus = s.poz === "uzul", sev = s.poz === "sevin", hizli = s.poz === "kos" || s.poz === "zipla";
    var sal = Math.sin(s.t * 12) * (s.poz === "kos" || sev ? 0.14 : 0.02), yan;
    var kopek = tur === "dog", kedi = tur === "cat";
    for (yan = -1; yan <= 1 && !kopek; yan += 2) { // kulaklar başın arkasında
      ctx.save();
      if (kedi) {
        ctx.translate(yan * 5, -4.5);
        ctx.rotate(yan * (dus ? 0.95 : 0.12) + sal * 0.5);
        ctx.beginPath(); ctx.moveTo(-4, 1.5); ctx.lineTo(yan * 1.2, -9.5); ctx.lineTo(4, 1.5); ctx.closePath();
        boya(ctx, R.ana, R.cizgi);
        if (!arka) { ctx.beginPath(); ctx.moveTo(-1.8, 0); ctx.lineTo(yan * 0.8, -5.8); ctx.lineTo(1.8, 0); ctx.closePath(); boya(ctx, R.ic); }
      } else {
        ctx.translate(yan * 3.6 - (arka ? 0 : 0.5), -5.5);
        ctx.rotate(yan * (dus ? 1.9 : 0.16) - (hizli && !arka ? 0.45 : 0) + sal);
        elips(ctx, 0, -8, 3.2, 8.6); boya(ctx, R.ana, R.cizgi);
        if (!arka) { elips(ctx, 0, -7.6, 1.4, 5.8); boya(ctx, R.ic); }
      }
      ctx.restore();
    }
    elips(ctx, 0, 0, 9, 7.9); boya(ctx, R.ana, R.cizgi);
    if (kedi) { // alın çizgileri
      cizgiler(ctx, R.koyu, 1.7, [[-2.6, -6.4, -2, -3.8], [0.8, -6.8, 0.8, -3.8], [4.2, -6.2, 3.6, -3.8]]);
      if (arka) cizgiler(ctx, R.koyu, 1.7, [[-6, 1, -3, 1.5], [6, 1, 3, 1.5]]);
    }
    if (!arka) yuz(ctx, R, s, kopek, kedi, dus, sev);
    if (kopek) for (yan = -1; yan <= 1; yan += 2) { // sarkık kulaklar
      if (yan > 0 && !arka) continue; // yandan bakışta yalnız yakın kulak
      ctx.save();
      ctx.translate(yan * 7, -4.8);
      ctx.rotate(-yan * ((dus ? -0.05 : 0.25) + (hizli ? 0.5 : 0) + (sev ? 0.9 : 0)) + sal);
      elips(ctx, 0, 5.6, 3.5, 7); boya(ctx, R.koyu, R.cizgi);
      ctx.restore();
    }
  }

  function yuz(ctx, R, s, kopek, kedi, dus, sev) {
    var gx = [kopek ? -0.3 : -0.2, 6], kirp = s.poz === "dur" && s.t % 3.4 < 0.12;
    if (kopek) {
      elips(ctx, -0.6, -1.4, 3.4, 4.2, 0.2); boya(ctx, R.koyu); // göz lekesi
      elips(ctx, 6.4, 3.2, 5, 3.9); boya(ctx, R.acik, R.cizgi, 1.3);
    } else if (kedi) { elips(ctx, 3.8, 3.6, 4.6, 3.2); boya(ctx, R.acik); }
    gx.forEach(function (x, i) {
      var renk = kopek && i === 0 ? R.acik : R.cizgi; // köpeğin koyu lekesinde açık çizgi
      if (sev) egri(ctx, renk, 1.7, x - 2, -0.1, x, -3.9, x + 2, -0.1);
      else if (kirp) cizgiler(ctx, renk, 1.7, [[x - 1.8, -0.8, x + 1.8, -0.8]]);
      else {
        elips(ctx, x, -0.9, 2, 2.5); boya(ctx, "#14131F", kopek && i === 0 ? R.acik : null, 0.9);
        elips(ctx, x + 0.7, -1.8, 0.85, 0.85); boya(ctx, "#FFFFFF");
      }
      if (dus) cizgiler(ctx, renk, 1.5, [i ? [x + 2.4, -3.3, x - 1, -5] : [x - 2.4, -3.3, x + 1, -5]]);
    });
    if (kopek) {
      if (!dus) { elips(ctx, 7.4, sev ? 7.8 : 7.2, 1.9, 2.6); boya(ctx, R.ic, R.cizgi, 1); }
      egri(ctx, R.cizgi, 1.2, 4, dus ? 6.2 : 5.4, 7.4, dus ? 3.8 : 7, 10, dus ? 5.8 : 5);
      elips(ctx, 9.4, 0.9, 2.2, 1.7); boya(ctx, "#1C1418");
    } else {
      elips(ctx, 3.6, 2.3, 1.5, 1.1); boya(ctx, "#FF7D9C");
      if (dus) egri(ctx, R.cizgi, 1.2, 1.4, 5.8, 3.6, 3.6, 5.8, 5.8);
      else { egri(ctx, R.cizgi, 1.2, 0.9, 4.2, 2.4, 6, 3.6, 4); egri(ctx, R.cizgi, 1.2, 3.6, 4, 4.8, 6, 6.3, 4.2); }
      if (kedi) cizgiler(ctx, R.cizgi, 0.9, [[-3.4, 2.6, -10.5, 1.2], [-3.4, 4.2, -10, 5.2], [7.8, 2.6, 13, 1.4], [7.8, 4.2, 12.6, 5.4]]); // bıyık
      else {
        if (!dus) { ctx.beginPath(); ctx.rect(2.4, 5, 2.4, 2.4); boya(ctx, "#FFFFFF", R.cizgi, 0.8); }
        elips(ctx, -3.6, 3, 2.1, 1.4); boya(ctx, "rgba(255,130,165,0.55)");
      }
    }
    if (dus) gozyasi(ctx, -1.4, 1.6, s.pozT);
  }

  function kuyruk(ctx, tur, R, s, x, y) {
    var sal = Math.sin(s.t * (tur === "dog" ? 16 : 3.4)), dus = s.poz === "uzul";
    if (tur === "rabbit") { elips(ctx, x - 1.5, y, 4, 3.8); boya(ctx, R.ana, R.cizgi); }
    else if (tur === "dog") {
      if (dus) uzuv(ctx, R, R.ana, 3, x, y, x - 5, y + 2, x - 6, y + 7);
      else uzuv(ctx, R, R.ana, 3.2, x, y, x - 6, y - 2, x - 7 + sal * 2.5, y - 9);
    } else if (dus) uzuv(ctx, R, R.ana, 3, x, y, x - 8, y + 2, x - 11, y + 8);
    else {
      uzuv(ctx, R, R.ana, 3, x, y, x - 11 - sal, y + 2, x - 8 + sal * 2.5, y - 13);
      cizgiler(ctx, R.koyu, 3, [[x - 8.4 + sal * 2, y - 10.5, x - 8 + sal * 2.5, y - 13]]);
    }
  }

  function dortAyak(ctx, tur, R, s) {
    var poz = s.poz, tavsan = tur === "rabbit", i, f;
    ctx.lineCap = ctx.lineJoin = "round";
    if (poz === "tirman") { // arkadan: ön ve arka ayaklar sırayla uzanır
      var k = Math.sin(s.yol * 0.22) * 4;
      var el0 = tur === "dog" ? 13 : 9.5; // köpeğin sarkık kulakları patileri örtmesin
      bacak(ctx, R, R.ana, 3.4, -5, -14, -el0, -22 + k); bacak(ctx, R, R.ana, 3.4, 5, -14, el0, -22 - k);
      bacak(ctx, R, R.ana, 3.6, -4, -6, -7, -2 - k * 0.6); bacak(ctx, R, R.ana, 3.6, 4, -6, 7, -2 + k * 0.6);
      elips(ctx, 0, -10.5, 6.8, 8.4); boya(ctx, R.ana, R.cizgi);
      if (tur === "cat") cizgiler(ctx, R.koyu, 1.8, [[-5, -11, -1.8, -10], [5, -11, 1.8, -10], [-4.6, -7.4, -1.8, -6.6], [4.6, -7.4, 1.8, -6.6]]);
      if (tavsan) { elips(ctx, 0, -4.5, 3.8, 3.6); boya(ctx, R.ana, R.cizgi); }
      else uzuv(ctx, R, R.ana, 2.8, 0, -4, 6, 0, 4 + Math.sin(s.t * 4) * 2, 6);
      ctx.save(); ctx.translate(0, -21); bas(ctx, tur, R, s, true); ctx.restore();
      return;
    }
    if (poz === "sevin" || poz === "goster") { // dik oturur
      var gos = poz === "goster";
      if (!gos) ctx.translate(0, -Math.abs(Math.sin(s.pozT * 10)) * 8);
      kuyruk(ctx, tur, R, s, -5, -5);
      bacak(ctx, R, R.ana, 3.6, -4, -4, -5.5, -1.8); bacak(ctx, R, R.ana, 3.6, 4, -4, 5.5, -1.8);
      if (!gos) {
        var el = Math.sin(s.pozT * 20) * 1.6;
        bacak(ctx, R, R.ana, 3.4, -5, -12, -12, -19 + el); bacak(ctx, R, R.ana, 3.4, 5, -12, 12.5, -18 - el);
      }
      elips(ctx, 0, -9, 7, 7.8); boya(ctx, R.ana, R.cizgi);
      elips(ctx, 1.4, -7.4, 4.2, 5); boya(ctx, R.acik);
      if (tur === "dog") egri(ctx, "#E23B3B", 2.6, -5.5, -13.4, 1, -10.6, 6.4, -13);
      ctx.save();
      ctx.translate(1, gos ? -19.5 : -20.5); ctx.rotate(gos ? 0.2 : -0.08);
      bas(ctx, tur, R, s);
      ctx.restore();
      if (gos) { // patisiyle aşağıyı gösterir
        bacak(ctx, R, R.ana, 3.2, -3.5, -9.5, -3, -4);
        uzuv(ctx, R, R.ana, 3.4, 4, -11, 12, -10, 12.5, -2 + Math.sin(s.t * 7) * 1.2);
      }
      return;
    }
    // Dört ayak üstünde: dur, kos, zipla, uzul
    var kos = poz === "kos", zipla = poz === "zipla", dus = poz === "uzul";
    f = s.yol * (tavsan ? 0.065 : 0.11);
    if (zipla) { ctx.translate(0, -9); ctx.rotate(kis(s.vy / 1400, -0.4, 0.4)); ctx.translate(0, 9); }
    else if (kos) ctx.translate(0, -Math.abs(Math.sin(f)) * (tavsan ? 6 : 1.8));
    var nefes = poz === "dur" ? Math.sin(s.t * 2.6) * 0.4 : 0;
    kuyruk(ctx, tur, R, s, -11, -10.5);
    var ay = [[-8.5, 0], [2.5, Math.PI], [-5, Math.PI * 0.85], [6, Math.PI * 0.15]]; // önce uzaktaki iki bacak
    for (i = 0; i < 4; i++) {
      var ax = ay[i][0], uc = 0, uy = 0;
      if (zipla) { uc = ax < 0 ? -5.5 : 6; uy = -2.5; }
      else if (kos && tavsan) uc = Math.abs(Math.sin(f)) * (ax < 0 ? -5 : 5);
      else if (kos) { uc = Math.sin(f * 2 + ay[i][1]) * 5; uy = -Math.max(0, Math.cos(f * 2 + ay[i][1])) * 2; }
      bacak(ctx, R, i < 2 ? R.koyu : R.ana, 3.4, ax, -7, ax + uc, -2 + uy);
    }
    elips(ctx, -2.2, -10 - nefes * 0.5, 10, 6.4 + nefes * 0.5); boya(ctx, R.ana, R.cizgi);
    elips(ctx, -1, -7.6, 6.4, 2.8); boya(ctx, R.acik);
    if (tur === "cat") cizgiler(ctx, R.koyu, 1.9, [[-8.6, -13.6, -8, -10.8], [-4.6, -14.8, -4, -11.2], [-0.6, -14.6, 0, -11.2]]);
    if (tur === "dog") { elips(ctx, -6, -12.4, 4, 2.6, -0.3); boya(ctx, R.koyu); egri(ctx, "#E23B3B", 2.8, 1.6, -15, 5, -10.4, 8.6, -10); }
    ctx.save();
    ctx.translate(6.5 + (dus ? 1 : 0), -18.5 + (dus ? 4 : 0) - nefes);
    ctx.rotate(dus ? 0.28 : (kos ? Math.sin(f * 2) * 0.05 : 0));
    bas(ctx, tur, R, s);
    ctx.restore();
  }

  function kanat(ctx, R, aci, boy) {
    ctx.save();
    ctx.rotate(aci); ctx.scale(boy, 1);
    ctx.beginPath(); ctx.moveTo(1, -4); ctx.quadraticCurveTo(-9, -7, -18, -1); ctx.quadraticCurveTo(-12, 1, -14, 4); ctx.quadraticCurveTo(-8, 3, -8, 6); ctx.quadraticCurveTo(-1, 6, 2, 2); ctx.closePath();
    boya(ctx, R.koyu, R.cizgi);
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(-5, -5, -9, -3.6); ctx.quadraticCurveTo(-7, 1, -6.5, 4); ctx.quadraticCurveTo(-1, 5, 1.4, 1.6); ctx.closePath();
    boya(ctx, R.ic);
    ctx.beginPath(); ctx.moveTo(0.4, -3); ctx.quadraticCurveTo(-3, -4.4, -4.6, -3.6); ctx.quadraticCurveTo(-3.4, 1, -3, 3.8); ctx.quadraticCurveTo(0, 3.6, 1.4, 1.4); ctx.closePath();
    boya(ctx, R.ana);
    ctx.restore();
  }

  function papagan(ctx, R, s) {
    var poz = s.poz, dus = poz === "uzul", sev = poz === "sevin", tun = poz === "goster", kos = poz === "kos";
    var cirp = Math.sin(s.t * (kos || sev ? 26 : 17));
    ctx.lineCap = ctx.lineJoin = "round";
    if (sev) ctx.translate(0, -Math.abs(Math.sin(s.pozT * 9)) * 8);
    ctx.translate(0, -13);
    ctx.rotate(tun ? 0.05 : (kos ? 0.42 : 0.16));
    if (!tun) { ctx.save(); ctx.translate(1, -3.5); kanat(ctx, R, cirp * 0.8 + 0.55 - (dus ? 0.5 : 0), 0.85); ctx.restore(); } // uzak kanat
    ctx.save(); // kuyruk
    ctx.translate(-3, 6); ctx.rotate(tun ? 0.9 : 0.35);
    ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(-3.4, 11); ctx.lineTo(0, 16); ctx.lineTo(2.6, 11); ctx.lineTo(3, -2); ctx.closePath(); boya(ctx, R.koyu, R.cizgi);
    ctx.beginPath(); ctx.moveTo(-1.4, -2); ctx.lineTo(-0.6, 11); ctx.lineTo(2, 9); ctx.lineTo(2.4, -2); ctx.closePath(); boya(ctx, R.ana);
    ctx.restore();
    cizgiler(ctx, "#4A4A58", 2.2, [[-1.5, 8, -1.5, 12], [3, 8, 3, 12]]);
    elips(ctx, 0.5, 1, 7, 8.8, 0.12); boya(ctx, R.ana, R.cizgi);
    ctx.save(); // baş
    ctx.translate(4, -9 + (dus ? 2.5 : 0)); ctx.rotate((dus ? 0.4 : (tun ? 0.3 : 0)) - (kos ? 0.3 : 0));
    elips(ctx, 0, 0, 7, 6.6); boya(ctx, R.ana, R.cizgi);
    elips(ctx, 2.9, 0.4, 3.7, 4); boya(ctx, R.acik);
    ctx.beginPath(); ctx.moveTo(6.4, 2.6); ctx.lineTo(9.6, 4); ctx.lineTo(6.4, 5.8); ctx.closePath(); boya(ctx, "#2E2A36", R.cizgi, 1); // alt gaga
    ctx.beginPath(); ctx.moveTo(5.2, -3.8); ctx.quadraticCurveTo(13.4, -4.2, 12, 5.8); ctx.quadraticCurveTo(9.6, 2.2, 5.6, 2.8); ctx.closePath(); boya(ctx, "#FFE2A6", R.cizgi, 1.5);
    if (sev) egri(ctx, R.cizgi, 1.7, 0.8, 0.2, 2.7, -3.2, 4.6, 0);
    else {
      elips(ctx, 2.7, -0.6, 1.8, 2.1); boya(ctx, "#14131F");
      elips(ctx, 3.3, -1.4, 0.75, 0.75); boya(ctx, "#FFFFFF");
      if (dus) { cizgiler(ctx, R.cizgi, 1.5, [[0, -2.6, 4, -4.6]]); gozyasi(ctx, 1.6, 1.6, s.pozT); }
    }
    ctx.restore();
    // Yakın kanat: tünerken aşağıyı gösterir
    ctx.translate(tun ? 3 : -0.5, -2);
    if (tun) kanat(ctx, R, -2.15 + Math.sin(s.t * 7) * 0.1, 0.8);
    else kanat(ctx, R, cirp * 0.95 + 0.25 - (dus ? 0.6 : 0), 1);
  }

  function kalp(ctx, x, y, b) {
    ctx.beginPath(); ctx.moveTo(x, y + b);
    ctx.bezierCurveTo(x - b * 1.8, y - b * 0.2, x - b * 0.9, y - b * 1.4, x, y - b * 0.4);
    ctx.bezierCurveTo(x + b * 0.9, y - b * 1.4, x + b * 1.8, y - b * 0.2, x, y + b);
    boya(ctx, "#FF4F74", "#7A1330", 1.1);
  }
  // Sarı ok (x, y: ortası; aci 0 = sağ)
  function ok(ctx, x, y, aci) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(aci); ctx.scale(1.15, 1.15);
    ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, -8); ctx.lineTo(0, -3.4); ctx.lineTo(-8, -3.4); ctx.lineTo(-8, 3.4); ctx.lineTo(0, 3.4); ctx.lineTo(0, 8); ctx.closePath();
    boya(ctx, "#FFD23F", "#1D2050", 2.4);
    ctx.restore();
  }

  // Bir hayvan; (0, 0) = ayak ortası. s: { poz, pozT, t, yol, vy, yon }
  function figur(ctx, tur, s) {
    var R = RENK[tur];
    if (!R) return;
    ctx.save();
    ctx.scale(s.yon || 1, 1);
    if (tur === "parrot") papagan(ctx, R, s); else dortAyak(ctx, tur, R, s);
    ctx.restore();
    if (s.poz !== "sevin") return;
    var u = (s.pozT * 1.2) % 1;
    ctx.save();
    ctx.globalAlpha *= 1 - u * u;
    kalp(ctx, 15 + Math.sin(u * 5) * 2, -32 - u * 12, 3.4);
    ctx.restore();
  }

  function ciz(ctx, w) {
    var h = w.hayvan, s = w.entering, i, b;
    if (h.alfa <= 0) return;
    var rozet = h.disi && (h.mod === "yardim" || h.mod === "git"), by = h.y - 14;
    ctx.globalAlpha *= h.alfa;
    // Balon yazısını örtmez: hayvan öteki balonların arkasından geçer, yalnız gösterdiği balonun üstünde oturur
    for (i = 0; i < w.bubbles.length; i++) {
      b = w.bubbles[i];
      if (b.state !== "idle" || !b.text || (b === h.gosterilen && h.mod === "yardim")) continue;
      if (Math.abs(b.cx - h.x) > b.w / 2 + 50 || h.y < b.y - 10 || h.y - 66 > b.y + b.h) continue;
      ctx.beginPath();
      ctx.rect(h.x - 300, h.y - 300, 600, 600);
      ctx.rect(b.x - 2, balonY(b) - 2, b.w + 4, b.h + 4);
      ctx.clip("evenodd");
    }
    if (h.belir < 1) { // ışınlanınca küçük bulut
      ctx.fillStyle = "rgba(255,255,255," + 0.6 * (1 - h.belir) + ")";
      for (i = 0; i < 5; i++) {
        elips(ctx, h.x + Math.cos(i * 1.26) * (8 + 14 * h.belir), h.y - 12 + Math.sin(i * 1.26) * (8 + 10 * h.belir), 6, 6);
        ctx.fill();
      }
    }
    if (rozet) {
      elips(ctx, h.x, by, 25, 25); boya(ctx, "rgba(255,255,255,0.92)", "#1D2050", 2.5);
      var m = 37 + Math.sin(h.t * 6) * 3;
      ok(ctx, h.x + Math.cos(h.aci) * m, by + Math.sin(h.aci) * m, h.aci);
    } else if (h.mod === "yardim" && h.poz !== "sevin") ok(ctx, h.x + 25, by + 1 + Math.sin(h.t * 6) * 3, Math.PI / 2);
    var z = (0.4 + 0.6 * h.belir) * (s ? 1 - 0.3 * s.k : 1) * (rozet ? (h.tur === "rabbit" ? 0.88 : 0.95) : 1);
    ctx.translate(h.x, h.y + (rozet ? (h.tur === "rabbit" ? 4 : 2) : 0));
    ctx.scale(z, z);
    figur(ctx, h.tur, h);
  }

  // ---- Dışarıya ----
  // tur: cat | dog | rabbit | parrot; başka değer hayvanı kaldırır. Yalnız 4. sınıf (level.bg).
  function kur(w, tur) {
    if (!w) return;
    w.hayvan = null;
    if (TURLER.indexOf(tur) < 0 || !w.player || !(w.level && w.level.bg)) return;
    var h = {
      tur: tur, mod: "takip", poz: "dur", pozT: 0, t: 0, x: 0, y: 0, yon: w.player.facing || 1,
      iz: [], u: 0, ix: 0, iy: 0, yan: -1, yanT: 0, yerde: true, tirman: false, durgunT: 0, cekil: false, tasi: 0, vDus: 0,
      hiz: 0, yol: 0, vy: 0, belir: 1, alfa: 1, sevinT: 0, uzulT: 0,
      hedef: null, gosterilen: null, disi: null, aci: 0, kalk: 0, kaymaX: 0, kaymaY: 0, rozetY: 0,
      atT: 0, ax: 0, ay: 0, kx: 0, ky: 0, isin: 0, sayDogru: 0, sayYanlis: 0
    };
    izKur(w, h);
    h.x = h.ix; h.y = h.iy;
    w.hayvan = h;
  }
  function dogru(w) {
    var h = w && w.hayvan;
    if (!h) return;
    h.sevinT = SEVIN_T; h.uzulT = 0; h.sayDogru++;
  }
  function yanlis(w) {
    var h = w && w.hayvan;
    if (!h) return;
    h.uzulT = UZUL_T; h.sevinT = 0; h.sayYanlis++;
  }
  // Her adımda çağrılabilir; null yardımı bitirir / askıya alır
  function goster(w, balon) {
    var h = w && w.hayvan;
    if (h) h.hedef = balon || null;
  }

  // Test kancası (yalnız okur)
  function durum(w) {
    var h = w && w.hayvan;
    if (!h) return null;
    var y = h.mod === "yardim" || h.mod === "git";
    return {
      tur: h.tur, mod: h.mod, poz: h.poz, x: h.x, y: h.y, yon: h.yon, alfa: h.alfa,
      yardim: y, balon: y ? h.gosterilen : null, ekranDisi: y && !!h.disi, aci: h.aci,
      yerde: h.mod === "takip" && !ucar(h) && destek(w, h.x, h.y),
      duvarda: h.mod === "takip" && duvar(w, h.x, h.y, 5, 18),
      iz: h.iz.length, isin: h.isin, dogru: h.sayDogru, yanlis: h.sayYanlis
    };
  }

  // ---- Sarmalamalar: hayvan hatası oyunu durdurmaz, hayvan kaldırılır ----
  function korumali(w, fn, a) {
    if (!w.hayvan) return;
    try { fn(w, a); } catch (e) { w.hayvan = null; console.error("hayvan.js:", e); }
  }
  var PR = World.prototype;
  var tabanUpdate = PR.update, tabanGiris = PR.updateEntering, tabanDonus = PR.respawnPlayer, tabanCiz = PR.drawPlayer;
  PR.update = function (dt) {
    var r = tabanUpdate.apply(this, arguments);
    korumali(this, ilerlet, dt);
    return r;
  };
  PR.updateEntering = function (dt) {
    var r = tabanGiris.apply(this, arguments);
    korumali(this, ilerlet, dt);
    return r;
  };
  PR.respawnPlayer = function () {
    var r = tabanDonus.apply(this, arguments);
    korumali(this, function (w) { w.hayvan.hedef = null; yanina(w, w.hayvan); });
    return r;
  };
  PR.drawPlayer = function (ctx) {
    korumali(this, function (w) {
      ctx.save();
      try { ciz(ctx, w); } finally { ctx.restore(); }
    });
    return tabanCiz.apply(this, arguments);
  };

  window.Hayvan = { TURLER: TURLER, kur: kur, dogru: dogru, yanlis: yanlis, goster: goster, _durum: durum, _figur: figur };
})();
