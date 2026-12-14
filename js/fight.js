// Kelime Canavarı (4. sınıf): 10 seviyeli çöp adam dövüşü. Global: window.Fight
// Canavar İngilizce kelimeler fırlatır: kurulan cümlede geçenler yeşil (✓), geçmeyenler kırmızı (✗).
// Oyuncu yeşilleri cümledeki sırayla toplar; kırmızı kelime değerse can gider. Yerdeki sırası gelmemiş yeşile basmak
// dövüşte ilk kez uyarı çıkarır, sonrakilerde can götürür. Yumruk kırmızıyı kırar, canavarı kısa süre sersemletir; canavar yalnız kurulan cümleyle zayıflar.
// Kurallar ve sayılar: docs/KELIME-CANAVARI.md. Oyun akışı (durumlar, ekranlar, kayıt): js/game.js.
(function () {
  "use strict";

  var W = 960, H = 540, GROUND = 400, LEFT = 30, RIGHT = 930; // zemin yüksekte: dokunmatik butonlar yerdeki kelimeleri örtmesin
  var GRAV = 1900, SPEED = 260, JUMP = -760;
  var P_W = 26, P_H = 84;                 // oyuncu kutusu (ayak noktasının çevresinde)
  var M_W = 120, M_H = 230;               // canavar gövdesi
  var MONSTER_HP = 100;                   // can çubuğu yüzdesi: kurulan cümle / hedef
  var PUNCH_TIME = 0.16, PUNCH_COOLDOWN = 0.32, PUNCH_REACH = 64;
  var STUN = 1.5, STUN_REST = 3;          // sersemleme süresi ve ardından yeniden sersemlemeden geçen süre
  var INVULN = 1.2, MAX_GREEN = 3, WORD_LIFE = 10, HINT_AFTER = 7;
  var NEED_EVERY = 2;                     // sıradaki kelime ortada yokken en çok bu kadar başka kelime atılır
  var WARN_TIME = 4;                      // sıra uyarısının ekranda kalma süresi
  var RED_GAP = 2.8, RED_GAP_STEP = 0.03; // iki kırmızı arasında en az süre (s), her seviyede azalma
  var GREEN_GAP = 54;                     // yeşillerin arası: oyuncu (P_W) araya basabilsin
  var GREEN_L = 60, GREEN_R = 450;        // yeşil kelimelerin düştüğü aralık (canavar buraya girmez)

  // Seviyeler: manzara (js/arkaplan.js) ve zemin renkleri [üst, toprak]
  var LEVELS = [
    { bg: "orman", ad: "Orman", en: "Forest", zemin: ["#5c9e3a", "#6b4a2f"] },
    { bg: "sehir", ad: "Şehir", en: "City", zemin: ["#8d95a3", "#5b6270"] },
    { bg: "deniz", ad: "Deniz", en: "Sea", zemin: ["#f3dca0", "#d9b873"] },
    { bg: "col", ad: "Çöl", en: "Desert", zemin: ["#e2a95c", "#b97a3c"] },
    { bg: "kar", ad: "Kar", en: "Snow", zemin: ["#ffffff", "#9db7cf"] },
    { bg: "gunbatimi", ad: "Gün batımı", en: "Sunset", zemin: ["#b5733f", "#70432f"] },
    { bg: "bulut", ad: "Gökyüzü", en: "Sky", zemin: ["#ffffff", "#a9c8ea"] },
    { bg: "gece", ad: "Gece", en: "Night", zemin: ["#3f6b52", "#1f2a45"] },
    { bg: "volkan", ad: "Volkan", en: "Volcano", zemin: ["#ff7a2e", "#2e151d"] },
    { bg: "uzay", ad: "Uzay", en: "Space", zemin: ["#c9c3e0", "#5b5380"] }
  ];

  var s = null; // dövüşün bütün durumu

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function textW(t, px) { return 34 + String(t).length * px * 0.58; } // ✓ / ✗ işaretine yer

  function playerBox() { return { x: s.p.x - P_W / 2, y: s.p.y - P_H, w: P_W, h: P_H }; }
  function monsterBox() { return { x: s.m.x - M_W / 2, y: GROUND - M_H, w: M_W, h: M_H }; }

  function ev(name, data) { s.events.push({ type: name, data: data }); }

  function popup(x, y, text, color) { s.popups.push({ x: x, y: y, text: text, color: color || "#fff", t: 1.1 }); }

  // ---------- Kurulum ----------
  // opts: { level (0-9), goal, sentences: [{ tokens, punct, en, tr }], words: [en], lives, name, color }
  function start(opts) {
    var letters = (opts.words || []).join("").replace(/[^A-Za-z]/g, "").toUpperCase() || "WORDS";
    var sentences = (opts.sentences || []).slice();
    if (!sentences.length) sentences.push({ tokens: ["I", "can", "win"], punct: "!", en: "I can win!", tr: "Kazanabilirim!" });
    var level = Math.max(0, Math.min(LEVELS.length - 1, opts.level || 0));
    s = {
      t: 0,
      level: level,
      goal: opts.goal || sentences.length, // seviyeyi geçmek için kurulacak cümle
      over: null,            // null | "win" | "lose"
      overT: 0,
      color: opts.color || "#6a3fc4",
      name: opts.name || "",
      words: (opts.words || []).filter(function (w) { return w && w.length <= 12; }),
      sentences: sentences,
      sIndex: 0,
      built: 0,
      learned: [],
      p: { x: 180, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, punchT: 0, punchCd: 0, invuln: 0,
           lives: opts.lives || 15, maxLives: opts.lives || 15, walk: 0, hitDone: false },
      m: { x: 760, hp: MONSTER_HP, dir: -1, hurtT: 0, throwT: 1.6, throwAnim: 0, stunT: 0, stunCd: 0, letters: letters },
      shots: [],             // fırlatılan kelimeler
      drops: [],             // yere düşen yeşil kelimeler
      popups: [],
      pieces: [],            // canavar yenilince saçılan harfler
      wrong: 0,              // değen kırmızı kelime
      early: 0,              // sırası gelmeden basılan yeşil kelime (ilki uyarı, sonrası can)
      warnT: 0,              // sıra uyarısı ekranda
      hits: 0,
      punches: 0,
      since: 0,              // sıradaki kelime ortada yokken atılan kelime sayısı
      waitT: 0,              // gereken kelime toplanmayalı ne kadar oldu (ipucu)
      redT: -9,              // son kırmızının atıldığı an
      events: []
    };
    return s;
  }

  function sentence() { return s.sentences[s.sIndex % s.sentences.length]; }
  function needed() { var c = sentence(); return c.tokens[s.built]; }
  function live(a) { return a.filter(function (x) { return !x.gone; }); }
  // Ortadaki (havada ya da yerde) yeşil kelimeler
  function greens() { return live(s.drops).concat(live(s.shots).filter(function (x) { return x.good; })); }

  // ---------- Canavarın atışı ----------
  // Kırmızı olabilecek kelimeler: hiçbir parçası kurulan cümlede geçmeyenler
  function wrongWords() {
    var low = sentence().tokens.map(function (t) { return t.toLowerCase(); });
    return s.words.filter(function (w) {
      return !w.toLowerCase().split(/[^a-z']+/).some(function (p) { return p && low.indexOf(p) >= 0; });
    });
  }

  function nextGreen() {
    var out = greens(), need = needed();
    function has(t) { return out.some(function (g) { return g.token === t; }); }
    if (!has(need)) {
      if (s.since >= NEED_EVERY || Math.random() < 0.5) { s.since = 0; return need; }
      s.since++;
    }
    if (out.length >= MAX_GREEN - 1 || Math.random() > 0.35) return null; // sıradaki kelimeye hep yer kalır
    var rest = sentence().tokens.filter(function (t, i) { return i > s.built && !has(t); });
    return rest.length ? pick(rest) : null;
  }

  // Öbür yeşillerin üstüne düşmeyen yer
  function freeSpot(w) {
    var out = greens(), best = -1e9, bx = rand(GREEN_L, GREEN_R);
    for (var i = 0; i < 24; i++) {
      var x = rand(GREEN_L, GREEN_R), gap = 1e9;
      gap = Math.abs(x - s.p.x) - (P_W + w) / 2 + 20; // oyuncunun tepesine de düşmesin
      out.forEach(function (g) { gap = Math.min(gap, Math.abs(x - (g.tx == null ? g.x : g.tx)) - (g.w + w) / 2); });
      if (gap >= GREEN_GAP) return x;
      if (gap > best) { best = gap; bx = x; }
    }
    return bx;
  }

  function progress() { return Math.min(1, s.learned.length / s.goal); }

  function throwWord() {
    var m = s.m, p = s.p, hx = m.x - 70, hy = GROUND - 175, pr = progress(), lv = s.level;
    var token = nextGreen(), wrong = token ? null : wrongWords();
    if (!token) {
      // Kırmızılar arası en az süre: yüksek seviye uzun sürer, 15 can yetsin
      if (!wrong.length || s.t - s.redT < RED_GAP - lv * RED_GAP_STEP) return;
      s.redT = s.t;
    }
    var shot = { text: token || pick(wrong), token: token, good: !!token, h: 30, kind: "arc", spin: 0 };
    shot.w = textW(shot.text, token ? 20 : 18);
    if (!token) {
      var kinds = lv < 2 ? ["low", "low", "arc"] : lv < 5 ? ["low", "arc", "high", "arc"] : ["low", "arc", "high", "arc", "low"];
      shot.kind = pick(kinds);
    }
    if (shot.kind === "arc") { // yeşil boş yere, kırmızı oyuncunun bulunduğu yere düşer
      var T = token ? rand(1.2, 1.5) : rand(1.05, 1.3) - lv * 0.02, g = 900;
      var tx = token ? freeSpot(shot.w) : p.x + rand(-70, 70);
      shot.x = hx; shot.y = hy; shot.g = g; shot.tx = tx;
      shot.vx = (tx - hx) / T;
      shot.vy = (GROUND - 15 - hy - 0.5 * g * T * T) / T;
    } else {
      shot.x = hx; shot.y = GROUND - (shot.kind === "low" ? 40 : 118);
      shot.vx = -(rand(270, 340) + lv * 8 + pr * 40); shot.vy = 0; shot.g = 0;
    }
    s.shots.push(shot);
    m.throwAnim = 0.35;
    ev("throw");
  }

  // ---------- Yeşil kelimeye dokunma ----------
  function touchGreen(d) {
    if (d.token !== needed()) { // sırası gelmedi: kelime yerinde kalır; oyuncu üstünden ayrılmadan ikinci kez sayılmaz
      if (d.on || s.p.invuln > 0) return;
      s.early++;
      popup(d.x, GROUND - 110, "Sırası değil!", "#FFE066");
      if (s.early === 1) { s.warnT = WARN_TIME; s.p.invuln = INVULN; ev("early", d.token); }
      else { ev("wrong", d.token); hurt(); }
      return;
    }
    d.gone = true;
    var c = sentence();
    s.built++;
    s.waitT = 0;
    s.since = 0;
    ev("collect", d.token);
    popup(d.x, GROUND - 110, d.token, "#9CF07A");
    if (s.built < c.tokens.length) return;
    s.learned.push({ en: c.en, tr: c.tr });
    s.sIndex++;
    s.built = 0;
    s.drops.concat(s.shots).forEach(function (x) { x.gone = true; }); // eski cümlenin renkleri geçersiz
    s.m.hp = MONSTER_HP * (1 - progress());
    s.m.hurtT = 0.5;
    s.m.throwT = Math.max(s.m.throwT, 1);
    ev("sentence", c.tokens.join(" ") + c.punct);
    popup(s.m.x, GROUND - M_H - 30, "Harika cümle! " + s.learned.length + "/" + s.goal, "#FFE066");
    if (s.learned.length >= s.goal) win();
  }

  function hurt() {
    var p = s.p;
    if (p.invuln > 0 || s.over) return;
    p.lives--;
    p.invuln = INVULN;
    s.hits++;
    ev("hurt");
    if (p.lives <= 0) lose();
  }

  function win() {
    s.over = "win";
    s.overT = 0;
    s.shots = [];
    for (var i = 0; i < 46; i++) {
      s.pieces.push({ ch: s.m.letters.charAt(i % s.m.letters.length), x: s.m.x + rand(-50, 50), y: GROUND - rand(20, M_H),
                      vx: rand(-260, 260), vy: rand(-620, -150), r: rand(-6, 6), a: 0 });
    }
    ev("win");
  }

  function lose() {
    s.over = "lose";
    s.overT = 0;
    ev("lose");
  }

  // ---------- Güncelleme ----------
  // input: { left, right, jumpPressed, jump, punchPressed }. Bitti mi: "win" | "lose" | null (sahne bitince)
  function update(dt, input) {
    if (!s) return null;
    s.t += dt;
    var p = s.p, m = s.m;
    s.popups.forEach(function (x) { x.t -= dt; x.y -= 30 * dt; });
    s.popups = s.popups.filter(function (x) { return x.t > 0; });
    if (s.warnT > 0) s.warnT -= dt;

    if (s.over) {
      s.overT += dt;
      s.pieces.forEach(function (c) { c.vy += GRAV * 0.5 * dt; c.x += c.vx * dt; c.y = Math.min(GROUND - 4, c.y + c.vy * dt); c.a += c.r * dt; if (c.y >= GROUND - 4) c.vx *= 0.9; });
      if (p.y < GROUND) { p.vy += GRAV * dt; p.y = Math.min(GROUND, p.y + p.vy * dt); }
      return s.overT > 1.8 ? s.over : null;
    }

    // Oyuncu
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.vx = dir * SPEED;
    if (dir) { p.face = dir; p.walk += dt * 10; }
    if (input.jumpPressed && p.onGround) { p.vy = JUMP; p.onGround = false; ev("jump"); }
    if (!input.jump && p.vy < 0) p.vy *= 0.88; // erken bırakılırsa alçak zıplar
    p.vy += GRAV * dt;
    p.x = Math.max(LEFT + P_W / 2, Math.min(RIGHT - P_W / 2, p.x + p.vx * dt));
    p.y += p.vy * dt;
    if (p.y >= GROUND) { if (!p.onGround) ev("land"); p.y = GROUND; p.vy = 0; p.onGround = true; }
    if (p.invuln > 0) p.invuln -= dt;
    if (p.punchCd > 0) p.punchCd -= dt;
    if (p.punchT > 0) p.punchT -= dt;

    // Canavarın gövdesi oyuncuyu iter (can götürmez)
    var mb = monsterBox(), pb = playerBox();
    if (overlap(pb, mb)) {
      if (p.x < m.x) p.x = mb.x - P_W / 2; else p.x = mb.x + mb.w + P_W / 2;
      p.x = Math.max(LEFT + P_W / 2, Math.min(RIGHT - P_W / 2, p.x));
    }

    // Yumruk
    if (input.punchPressed && p.punchCd <= 0) {
      p.punchT = PUNCH_TIME;
      p.punchCd = PUNCH_COOLDOWN;
      p.hitDone = false;
      s.punches++;
      ev("punch");
    }
    if (p.punchT > 0 && !p.hitDone) {
      var fist = { x: p.face > 0 ? p.x : p.x - PUNCH_REACH, y: p.y - 70, w: PUNCH_REACH, h: 30 };
      // Yumruk kırmızı kelimeyi kırar; yeşile dokunmaz
      s.shots.forEach(function (sh) {
        if (!sh.gone && !sh.good && overlap(fist, { x: sh.x - sh.w / 2, y: sh.y - sh.h / 2, w: sh.w, h: sh.h })) {
          sh.gone = true; p.hitDone = true; ev("smash", sh.text); popup(sh.x, sh.y - 20, "Pat!", "#fff");
        }
      });
      if (!p.hitDone && overlap(fist, { x: mb.x, y: mb.y + 30, w: mb.w, h: mb.h - 30 })) {
        p.hitDone = true;
        m.hurtT = 0.3;
        m.x = Math.min(RIGHT - M_W / 2, m.x + 26 * p.face);
        ev("hit");
        if (m.stunCd <= 0) {
          m.stunT = STUN;
          m.stunCd = STUN + STUN_REST;
          popup(m.x, GROUND - M_H - 10, "Sersemledi!", "#FFB74D");
        }
      }
    }

    // Canavar: ileri geri yürür, oyuncu yaklaşınca biraz kaçar; sersemken durur ve atmaz
    if (m.stunCd > 0) m.stunCd -= dt;
    if (m.hurtT > 0) m.hurtT -= dt;
    if (m.throwAnim > 0) m.throwAnim -= dt;
    if (m.stunT > 0) m.stunT -= dt;
    else {
      var near = Math.abs(p.x - m.x) < 150;
      var mspeed = 45 + s.level * 3 + progress() * 30;
      if (near && Math.random() < 0.01) m.dir = p.x < m.x ? 1 : -1;
      m.x += m.dir * mspeed * dt;
      m.throwT -= dt;
      if (m.throwT <= 0) { throwWord(); m.throwT = rand(1.1, 1.6) * (1 - s.level * 0.02) * (1 - 0.1 * progress()); }
    }
    if (m.x < 570) { m.x = 570; m.dir = Math.abs(m.dir); } // sola hiç geçmez: yeşil kelimelere yol açık kalır
    if (m.x > RIGHT - M_W / 2) { m.x = RIGHT - M_W / 2; m.dir = -Math.abs(m.dir); }

    // Fırlatılan kelimeler
    pb = playerBox();
    s.shots.forEach(function (sh) {
      if (sh.gone || s.over) return;
      sh.vy += sh.g * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.spin += dt * (sh.kind === "arc" ? 5 : 0);
      if (sh.y > GROUND - 16 && sh.kind === "arc") {
        sh.gone = true;
        ev("thud");
        if (sh.good) s.drops.push({ token: sh.token, x: sh.x, y: GROUND - 16, w: sh.w, h: 32, life: WORD_LIFE, gone: false,
                                    on: overlap(pb, { x: sh.x - sh.w / 2, y: GROUND - 32, w: sh.w, h: 32 }) }); // üstüne düştüyse ceza yok
        return;
      }
      if (sh.x < -100 || sh.x > W + 100) sh.gone = true;
      if (sh.gone || !overlap(pb, { x: sh.x - sh.w / 2 + 6, y: sh.y - sh.h / 2 + 4, w: sh.w - 12, h: sh.h - 8 })) return;
      if (sh.good) { if (sh.token === needed()) touchGreen(sh); return; } // havada yalnız sıradaki kelime sayılır
      if (p.invuln > 0) return;
      sh.gone = true;
      s.wrong++;
      popup(p.x, p.y - P_H - 20, sh.text + " ✗", "#FF8A80");
      hurt();
    });

    // Yerdeki yeşil kelimeler
    s.waitT += dt;
    s.drops.forEach(function (d) {
      if (d.gone || s.over) return;
      d.life -= dt;
      if (d.life <= 0) { d.gone = true; return; }
      var on = overlap(pb, { x: d.x - d.w / 2, y: d.y - d.h / 2, w: d.w, h: d.h });
      if (on) touchGreen(d);
      d.on = on;
    });
    s.shots = live(s.shots);
    s.drops = live(s.drops);
    return null;
  }

  // ---------- Çizim ----------
  var UST = 100; // dövüş zemini platform oyunundan yüksekte: manzara bu kadar yukarı çizilir
  function drawBackground(ctx) {
    var lv = LEVELS[s.level], A = window.Arkaplan;
    if (!(A && A.ciz && A.ciz(ctx, lv.bg, { time: s.t, cam: s.level * 90, ust: UST }))) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#2b1d5c");
      g.addColorStop(1, "#d97a5b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = lv.zemin[1];
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = lv.zemin[0];
    ctx.fillRect(0, GROUND, W, 12);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, GROUND + 12, W, 3);
  }

  function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  function drawPlayer(ctx) {
    var p = s.p;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0 && !s.over) return;
    // Önce koyu çevre: beyaz çöp adam açık renkli manzarada da seçilsin
    drawStick(ctx, "#1d2050", 11, 3);
    drawStick(ctx, "#ffffff", 6, 0);
  }

  function drawStick(ctx, color, width, pad) {
    var p = s.p, x = p.x, y = p.y;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    var dead = s.over === "lose";
    if (dead) { ctx.translate(x, y); ctx.rotate(-Math.PI / 2 * Math.min(1, s.overT * 2) * p.face); ctx.translate(-x, -y); }
    var sw = p.onGround && p.vx ? Math.sin(p.walk) * 14 : 0;
    var hipY = y - 34, neckY = y - 62;
    // Bacaklar
    line(ctx, x, hipY, x + sw, y);
    line(ctx, x, hipY, x - sw, y);
    if (!p.onGround) { line(ctx, x, hipY, x + 10, y - 8); }
    // Gövde
    line(ctx, x, hipY, x, neckY);
    // Kollar: yumrukta öndeki kol uzanır
    var f = p.face;
    if (p.punchT > 0) {
      line(ctx, x, neckY + 6, x + f * 46, neckY + 4);
      ctx.fillStyle = pad ? color : "#FFD54F";
      ctx.beginPath(); ctx.arc(x + f * 50, neckY + 4, 8 + pad, 0, Math.PI * 2); ctx.fill();
    } else {
      line(ctx, x, neckY + 6, x + f * 18, neckY + 22);
      line(ctx, x + f * 18, neckY + 22, x + f * 26, neckY + 6);
    }
    line(ctx, x, neckY + 6, x - f * 16, neckY + 28);
    // Baş
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y - 75, 12 + pad, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b1d5c";
    ctx.beginPath(); ctx.arc(x + f * 5, y - 77, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (s.name && !dead && !pad) {
      ctx.save();
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      var tw = ctx.measureText(s.name).width + 12;
      ctx.fillRect(x - tw / 2, y - P_H - 30, tw, 20);
      ctx.fillStyle = "#fff";
      ctx.fillText(s.name, x, y - P_H - 15);
      ctx.restore();
    }
  }

  // Harflerle çizilen uzuv
  function letterLimb(ctx, x1, y1, x2, y2, seed) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), n = Math.max(2, Math.floor(len / 15));
    ctx.strokeStyle = "#2b1d5c";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    for (var i = 0; i <= n; i++) {
      var k = i / n, L = s.m.letters;
      ctx.strokeText(L.charAt((seed + i) % L.length), x1 + dx * k, y1 + dy * k);
      ctx.fillText(L.charAt((seed + i) % L.length), x1 + dx * k, y1 + dy * k);
    }
  }

  function drawMonster(ctx) {
    var m = s.m, x = m.x, y = GROUND;
    if (s.over === "win") return;
    var shake = m.hurtT > 0 ? rand(-4, 4) : 0;
    var bob = Math.sin(s.t * 3) * 4;
    x += shake;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = m.hurtT > 0 ? "#ffffff" : "#FFB74D";
    var hip = y - 92 + bob, neck = y - 178 + bob, step = Math.sin(s.t * 4) * 12;
    letterLimb(ctx, x, hip, x - 34 + step, y - 10, 1);
    letterLimb(ctx, x, hip, x + 34 - step, y - 10, 5);
    ctx.fillStyle = m.hurtT > 0 ? "#ffffff" : "#FF8A65";
    letterLimb(ctx, x, hip, x, neck, 9);
    ctx.fillStyle = m.hurtT > 0 ? "#ffffff" : "#FFD54F";
    var throwing = m.throwAnim > 0;
    letterLimb(ctx, x, neck + 12, throwing ? x - 74 : x - 54, throwing ? neck - 22 : neck + 52, 13);
    letterLimb(ctx, x, neck + 12, x + 54, neck + 48 + Math.sin(s.t * 5) * 8, 17);
    // Baş
    ctx.fillStyle = "#8e44ad";
    ctx.strokeStyle = "#FFD54F";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, neck - 34, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Kızgın gözler ve ağız
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(x - 14, neck - 40, 8, 0, Math.PI * 2); ctx.arc(x + 12, neck - 40, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b1d5c";
    ctx.beginPath(); ctx.arc(x - 16, neck - 38, 4, 0, Math.PI * 2); ctx.arc(x + 10, neck - 38, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b1d5c";
    ctx.lineWidth = 4;
    line(ctx, x - 26, neck - 54, x - 6, neck - 48);
    line(ctx, x + 24, neck - 54, x + 4, neck - 48);
    ctx.font = "bold 16px sans-serif";
    ctx.fillStyle = "#FFD54F";
    ctx.fillText("ABC", x - 2, neck - 18);
    if (m.stunT > 0) { // sersem: başının çevresinde dönen yıldızlar
      ctx.font = "bold 22px sans-serif";
      for (var i = 0; i < 4; i++) {
        var a = s.t * 5 + i * Math.PI / 2;
        ctx.fillText("★", x + Math.cos(a) * 44, neck - 76 + Math.sin(a) * 9);
      }
    }
    ctx.restore();
  }

  function tag(ctx, x, y, w, h, text, fill, border, size) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    var r = 9;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + r, y - h / 2);
    ctx.arcTo(x + w / 2, y - h / 2, x + w / 2, y + h / 2, r);
    ctx.arcTo(x + w / 2, y + h / 2, x - w / 2, y + h / 2, r);
    ctx.arcTo(x - w / 2, y + h / 2, x - w / 2, y - h / 2, r);
    ctx.arcTo(x - w / 2, y - h / 2, x + w / 2, y - h / 2, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1d2050";
    ctx.font = "bold " + size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 1);
  }

  function drawWords(ctx) {
    ctx.save();
    s.shots.forEach(function (sh) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(Math.sin(sh.spin) * 0.25);
      tag(ctx, 0, 0, sh.w, sh.h, (sh.good ? "✓ " : "✗ ") + sh.text, sh.good ? "#d7f5d9" : "#ffdfe0", sh.good ? "#2e9e3a" : "#e53935", sh.good ? 20 : 18);
      ctx.restore();
    });
    var need = needed(), hint = s.waitT > HINT_AFTER;
    s.drops.forEach(function (d) {
      var glow = hint && d.token === need && Math.floor(s.t * 4) % 2 === 0;
      ctx.globalAlpha = d.life < 2 ? Math.max(0.2, d.life / 2) : 1;
      tag(ctx, d.x, d.y, d.w, d.h, "✓ " + d.token, glow ? "#fff59d" : "#d7f5d9", glow ? "#f9a825" : "#2e9e3a", 20);
      ctx.globalAlpha = 1;
    });
    ctx.restore();
  }

  function drawHUD(ctx) {
    var p = s.p, m = s.m, c = sentence();
    ctx.save();
    ctx.textBaseline = "middle";
    // Can
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(14, 14, 130, 40);
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.fillText("❤️ × " + (p.lives === Infinity ? "∞" : Math.max(0, p.lives)), 26, 35);
    // Canavarın canı
    var bx = W - 370, bw = 250; // sağ üstteki duraklat butonuna yer
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(bx - 10, 14, bw + 20, 46);
    ctx.font = "bold 13px sans-serif";
    ctx.fillStyle = "#FFD54F";
    ctx.fillText("👾 SEVİYE " + (s.level + 1), bx, 25);
    ctx.fillStyle = "#3b1f1f";
    ctx.fillRect(bx, 34, bw, 16);
    ctx.fillStyle = m.hp > 50 ? "#66bb6a" : m.hp > 25 ? "#ffa726" : "#ef5350";
    ctx.fillRect(bx, 34, bw * m.hp / MONSTER_HP, 16);
    // Her cümle çubuktan bir parça götürür
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (var q = 1; q < s.goal; q++) ctx.fillRect(bx + bw * q / s.goal - 1, 34, 2, 16);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.fillText("Cümle " + s.learned.length + "/" + s.goal, bx + bw, 25);
    // Cümle kutusu
    var cx = W / 2, top = 92; // can çubuğunun altında
    ctx.fillStyle = "rgba(255,255,255,0.93)";
    ctx.fillRect(cx - 300, top - 26, 600, 74);
    ctx.textAlign = "center";
    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = "#6a1b9a";
    ctx.fillText("Cümleyi kur: " + c.tr, cx, top - 8);
    var parts = c.tokens.map(function (t, i) { return i < s.built ? t : "___"; });
    ctx.font = "bold 26px sans-serif";
    ctx.fillStyle = "#1d2050";
    ctx.fillText(parts.join(" ") + c.punct, cx, top + 24);
    // Açılış ipucu
    if (s.t < 4 && !s.over && s.warnT <= 0) {
      ctx.font = "bold 18px sans-serif";
      ctx.globalAlpha = Math.min(1, 4 - s.t);
      ctx.fillStyle = "rgba(29,32,80,0.8)";
      ctx.fillRect(cx - 400, 145, 800, 28);
      ctx.fillStyle = "#fff";
      ctx.fillText("Yeşil ✓ kelimeleri cümledeki sırayla topla! Kırmızı ✗ can götürür: kaç ya da 👊 kır.", cx, 160);
      ctx.globalAlpha = 1;
    }
    // İlk sıra hatasında uyarı
    if (s.warnT > 0 && !s.over) {
      ctx.globalAlpha = Math.min(1, s.warnT * 2);
      ctx.fillStyle = "#fff3c4";
      ctx.strokeStyle = "#f9a825";
      ctx.lineWidth = 4;
      ctx.fillRect(cx - 300, 150, 600, 62);
      ctx.strokeRect(cx - 300, 150, 600, 62);
      ctx.fillStyle = "#7a3b00";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText("⚠️ Dikkat! Kelimeleri cümledeki sırayla topla.", cx, 170);
      ctx.font = "bold 17px sans-serif";
      ctx.fillText("Bir daha sırayı bozarsan canın gider. Öbür kelimelerin üstünden zıpla!", cx, 195);
      ctx.globalAlpha = 1;
    }
    // Uçan yazılar
    s.popups.forEach(function (x) {
      ctx.globalAlpha = Math.min(1, x.t * 2);
      ctx.font = "bold 20px sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText(x.text, x.x + 2, x.y + 2);
      ctx.fillStyle = x.color;
      ctx.fillText(x.text, x.x, x.y);
    });
    ctx.globalAlpha = 1;
    // Saçılan harfler
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#FFB74D";
    s.pieces.forEach(function (c2) {
      ctx.save(); ctx.translate(c2.x, c2.y); ctx.rotate(c2.a); ctx.fillText(c2.ch, 0, 0); ctx.restore();
    });
    ctx.restore();
  }

  function draw(ctx) {
    if (!s || !ctx) return;
    drawBackground(ctx);
    drawMonster(ctx);
    drawWords(ctx);
    drawPlayer(ctx);
    drawHUD(ctx);
  }

  // Oyunun okuduğu olaylar (ses vb.); okununca silinir
  function takeEvents() { var e = s ? s.events : []; if (s) s.events = []; return e; }

  window.Fight = {
    start: start,
    update: update,
    draw: draw,
    takeEvents: takeEvents,
    get state() { return s; },
    // Test: canavarın atışını ve hareketini durdurur
    _calm: function () { if (s) { s.m.throwT = 1e9; s.m.dir = 0; } },
    _throw: function () { throwWord(); },
    GROUND: GROUND, MONSTER_HP: MONSTER_HP, LEVELS: LEVELS
  };
})();
