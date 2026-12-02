// Kelime Canavarı (4. sınıf): çöp adam dövüşü. Global: window.Fight
// Canavar ünitenin İngilizce kelimelerini fırlatır; çarpan kelime can götürür. Oyuncu kaçar, yumruk atar.
// Her yumrukta canavardan bir kelime düşer; ekrandaki Türkçe cümlenin İngilizcesi yerdeki kelimeler doğru
// sırayla toplanarak kurulur. Yanlış kelime can götürür. Canavarın canı (yumruk + kurulan cümle) bitince kazanılır.
// Kurallar ve sayılar: docs/KELIME-CANAVARI.md. Oyun akışı (durumlar, ekranlar): js/game.js.
(function () {
  "use strict";

  var W = 960, H = 540, GROUND = 400, LEFT = 30, RIGHT = 930; // zemin yüksekte: dokunmatik butonlar yerdeki kelimeleri örtmesin
  var GRAV = 1900, SPEED = 260, JUMP = -760;
  var P_W = 26, P_H = 84;                 // oyuncu kutusu (ayak noktasının çevresinde)
  var M_W = 120, M_H = 230;               // canavar gövdesi
  var MONSTER_HP = 100, PUNCH_DMG = 3, SENTENCE_DMG = 25;
  var PUNCH_TIME = 0.16, PUNCH_COOLDOWN = 0.32, PUNCH_REACH = 64;
  var INVULN = 1.2, MAX_GROUND = 3, WORD_LIFE = 10, HINT_AFTER = 7;

  var s = null; // dövüşün bütün durumu

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function textW(t, px) { return 16 + String(t).length * px * 0.58; }

  function playerBox() { return { x: s.p.x - P_W / 2, y: s.p.y - P_H, w: P_W, h: P_H }; }
  function monsterBox() { return { x: s.m.x - M_W / 2, y: GROUND - M_H, w: M_W, h: M_H }; }

  function ev(name, data) { s.events.push({ type: name, data: data }); }

  function popup(x, y, text, color) { s.popups.push({ x: x, y: y, text: text, color: color || "#fff", t: 1.1 }); }

  // ---------- Kurulum ----------
  // opts: { sentences: [{ tokens, punct, en, tr }], words: [en], lives, name, color }
  function start(opts) {
    var letters = (opts.words || []).join("").replace(/[^A-Za-z]/g, "").toUpperCase() || "WORDS";
    s = {
      t: 0,
      over: null,            // null | "win" | "lose"
      overT: 0,
      color: opts.color || "#6a3fc4",
      name: opts.name || "",
      words: (opts.words || []).filter(function (w) { return w && w.length <= 12; }),
      sentences: (opts.sentences || []).slice(),
      sIndex: 0,
      built: 0,
      learned: [],
      p: { x: 180, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, punchT: 0, punchCd: 0, invuln: 0,
           lives: opts.lives || 5, maxLives: opts.lives || 5, walk: 0, hitDone: false },
      m: { x: 760, hp: MONSTER_HP, dir: -1, hurtT: 0, throwT: 1.6, throwAnim: 0, hitCd: 0, letters: letters },
      shots: [],             // fırlatılan kelimeler
      drops: [],             // yere düşen kelimeler
      popups: [],
      pieces: [],            // canavar yenilince saçılan harfler
      wrong: 0,
      hits: 0,
      punches: 0,
      waitT: 0,              // gereken kelime toplanmayalı ne kadar oldu (ipucu)
      events: []
    };
    if (!s.sentences.length) s.sentences.push({ tokens: ["I", "can", "win"], punct: "!", en: "I can win!", tr: "Kazanabilirim!" });
    return s;
  }

  function sentence() { return s.sentences[s.sIndex % s.sentences.length]; }
  function needed() { var c = sentence(); return c.tokens[s.built]; }

  // ---------- Canavarın atışı ----------
  function throwWord() {
    var m = s.m, p = s.p, text = pick(s.words.length ? s.words : ["word"]);
    var hpRate = m.hp / MONSTER_HP;
    var hx = m.x - 70, hy = GROUND - 175;
    var kinds = hpRate > 0.66 ? ["low", "low", "arc"] : hpRate > 0.33 ? ["low", "arc", "high", "arc"] : ["low", "arc", "high", "arc", "low"];
    var kind = pick(kinds), speed = rand(300, 380) + (1 - hpRate) * 120;
    var shot = { text: text, w: textW(text, 18), h: 30, kind: kind, spin: 0 };
    if (kind === "low") { shot.x = hx; shot.y = GROUND - 40; shot.vx = -speed; shot.vy = 0; shot.g = 0; }
    else if (kind === "high") { shot.x = hx; shot.y = GROUND - 118; shot.vx = -speed; shot.vy = 0; shot.g = 0; }
    else { // oyuncunun bulunduğu yere düşen yay
      var T = rand(1.0, 1.3), g = 900, tx = p.x + rand(-30, 30);
      shot.x = hx; shot.y = hy; shot.g = g;
      shot.vx = (tx - hx) / T;
      shot.vy = (GROUND - 15 - hy - 0.5 * g * T * T) / T;
    }
    s.shots.push(shot);
    m.throwAnim = 0.35;
    ev("throw");
  }

  // ---------- Düşen kelimeler ----------
  function dropWord() {
    var c = sentence(), need = needed();
    var onGround = s.drops.filter(function (d) { return !d.gone; });
    if (onGround.length >= MAX_GROUND) return;
    var hasNeed = onGround.some(function (d) { return d.token === need; });
    var token;
    if (!hasNeed && Math.random() < 0.65) token = need;
    else {
      // Çeldirici: cümlenin sıradaki olmayan kelimeleri ya da ünite kelimeleri (tek kelimelik)
      var pool = c.tokens.filter(function (t, i) { return i > s.built && t !== need; })
        .concat(s.words.filter(function (w) { return w.indexOf(" ") < 0 && c.tokens.indexOf(w) < 0; }));
      pool = pool.filter(function (t) { return !onGround.some(function (d) { return d.token === t; }); });
      token = pool.length ? pick(pool) : need;
      if (!hasNeed && onGround.length === MAX_GROUND - 1) token = need; // gereken kelime hep yerde bulunabilsin
    }
    var x = s.m.x - 60;
    s.drops.push({ token: token, x: x, y: GROUND - 150, vx: -rand(120, 330), vy: -rand(200, 420), w: textW(token, 20), h: 32,
                   landed: false, life: WORD_LIFE, gone: false });
  }

  function collect(d) {
    d.gone = true;
    var c = sentence();
    if (d.token === needed()) {
      s.built++;
      s.waitT = 0;
      ev("collect", d.token);
      popup(d.x, GROUND - 110, d.token, "#9CF07A");
      if (s.built >= c.tokens.length) {
        s.learned.push({ en: c.en, tr: c.tr });
        damage(SENTENCE_DMG);
        ev("sentence", c.tokens.join(" ") + c.punct);
        popup(s.m.x, GROUND - M_H - 30, "Harika cümle! -" + SENTENCE_DMG, "#FFE066");
        s.sIndex++;
        s.built = 0;
        s.drops.forEach(function (x) { x.gone = true; });
      }
    } else {
      s.wrong++;
      ev("wrong", needed());
      popup(d.x, GROUND - 110, "Sıradaki: " + needed(), "#FF8A80");
      hurt();
    }
  }

  function damage(n) {
    var m = s.m;
    m.hp = Math.max(0, m.hp - n);
    m.hurtT = 0.3;
    if (m.hp <= 0 && !s.over) win();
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
      // Yumruk fırlatılan kelimeyi kırar
      s.shots.forEach(function (sh) {
        if (!sh.gone && overlap(fist, { x: sh.x - sh.w / 2, y: sh.y - sh.h / 2, w: sh.w, h: sh.h })) {
          sh.gone = true; p.hitDone = true; ev("smash", sh.text); popup(sh.x, sh.y - 20, "Pat!", "#fff");
        }
      });
      if (!p.hitDone && m.hitCd <= 0 && overlap(fist, { x: mb.x, y: mb.y + 30, w: mb.w, h: mb.h - 30 })) {
        p.hitDone = true;
        m.hitCd = 0.25;
        m.x = Math.min(RIGHT - M_W / 2, m.x + 26 * p.face);
        damage(PUNCH_DMG);
        ev("hit");
        popup(m.x, GROUND - M_H - 10, "-" + PUNCH_DMG, "#FFB74D");
        if (!s.over) dropWord();
      }
    }

    // Canavar: ileri geri yürür, oyuncu yaklaşınca biraz kaçar
    if (m.hitCd > 0) m.hitCd -= dt;
    if (m.hurtT > 0) m.hurtT -= dt;
    if (m.throwAnim > 0) m.throwAnim -= dt;
    var near = Math.abs(p.x - m.x) < 150;
    var mspeed = 45 + (1 - m.hp / MONSTER_HP) * 50;
    if (near && Math.random() < 0.01) m.dir = p.x < m.x ? 1 : -1;
    m.x += m.dir * mspeed * dt;
    if (m.x < 520) m.dir = 1;
    if (m.x > RIGHT - M_W / 2) { m.x = RIGHT - M_W / 2; m.dir = -1; }
    m.throwT -= dt;
    if (m.throwT <= 0) { throwWord(); m.throwT = rand(1.0, 1.6) * (0.55 + 0.45 * m.hp / MONSTER_HP); }

    // Fırlatılan kelimeler
    pb = playerBox();
    s.shots.forEach(function (sh) {
      sh.vy += sh.g * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.spin += dt * (sh.kind === "arc" ? 5 : 0);
      if (sh.y > GROUND - 14) { sh.y = GROUND - 14; sh.gone = sh.gone || sh.kind === "arc" ? true : sh.gone; if (sh.kind === "arc") ev("thud"); }
      if (sh.x < -100 || sh.x > W + 100) sh.gone = true;
      if (!sh.gone && p.invuln <= 0 && overlap(pb, { x: sh.x - sh.w / 2 + 6, y: sh.y - sh.h / 2 + 4, w: sh.w - 12, h: sh.h - 8 })) {
        sh.gone = true;
        popup(p.x, p.y - P_H - 20, sh.text + "!", "#FF8A80");
        hurt();
      }
    });
    s.shots = s.shots.filter(function (sh) { return !sh.gone; });

    // Düşen kelimeler
    s.waitT += dt;
    s.drops.forEach(function (d) {
      if (d.gone) return;
      if (!d.landed) {
        d.vy += GRAV * 0.6 * dt;
        d.x = Math.max(LEFT + d.w / 2, Math.min(RIGHT - d.w / 2, d.x + d.vx * dt));
        d.y += d.vy * dt;
        if (d.y >= GROUND - d.h / 2) { d.y = GROUND - d.h / 2; d.landed = true; }
        return;
      }
      d.life -= dt;
      if (d.life <= 0) { d.gone = true; return; }
      if (!s.over && overlap(pb, { x: d.x - d.w / 2, y: d.y - d.h / 2, w: d.w, h: d.h })) collect(d);
    });
    s.drops = s.drops.filter(function (d) { return !d.gone; });
    return null;
  }

  // ---------- Çizim ----------
  function drawBackground(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2b1d5c");
    g.addColorStop(0.6, "#6b3fa0");
    g.addColorStop(1, "#d97a5b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Arkada süzülen soluk harfler
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#fff";
    ctx.font = "bold 46px sans-serif";
    ctx.textAlign = "center";
    var L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (var i = 0; i < 14; i++) {
      var x = (i * 137 + s.t * (8 + (i % 3) * 6)) % (W + 80) - 40;
      ctx.fillText(L.charAt((i * 7) % 26), x, 70 + (i * 53) % 260);
    }
    ctx.restore();
    // Zemin
    ctx.fillStyle = "#3d2b1f";
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "#5c9e3a";
    ctx.fillRect(0, GROUND, W, 10);
  }

  function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  function drawPlayer(ctx) {
    var p = s.p, x = p.x, y = p.y;
    if (p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0 && !s.over) return;
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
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
      ctx.fillStyle = "#FFD54F";
      ctx.beginPath(); ctx.arc(x + f * 50, neckY + 4, 8, 0, Math.PI * 2); ctx.fill();
    } else {
      line(ctx, x, neckY + 6, x + f * 18, neckY + 22);
      line(ctx, x + f * 18, neckY + 22, x + f * 26, neckY + 6);
    }
    line(ctx, x, neckY + 6, x - f * 16, neckY + 28);
    // Baş
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y - 75, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b1d5c";
    ctx.beginPath(); ctx.arc(x + f * 5, y - 77, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (s.name && !dead) {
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
    for (var i = 0; i <= n; i++) {
      var k = i / n, L = s.m.letters;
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
      tag(ctx, 0, 0, sh.w, sh.h, sh.text, "#ffebee", "#e53935", 18);
      ctx.restore();
    });
    var need = needed(), hint = s.waitT > HINT_AFTER;
    s.drops.forEach(function (d) {
      var glow = hint && d.token === need && Math.floor(s.t * 4) % 2 === 0;
      ctx.globalAlpha = d.life < 2 ? Math.max(0.2, d.life / 2) : 1;
      tag(ctx, d.x, d.y, d.w, d.h, d.token, glow ? "#fff59d" : "#e8f5e9", glow ? "#f9a825" : "#43a047", 20);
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
    ctx.fillText("❤️ × " + Math.max(0, p.lives), 26, 35);
    // Canavarın canı
    var bx = W - 370, bw = 250; // sağ üstteki duraklat butonuna yer
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(bx - 10, 14, bw + 20, 46);
    ctx.font = "bold 13px sans-serif";
    ctx.fillStyle = "#FFD54F";
    ctx.fillText("KELİME CANAVARI", bx, 25);
    ctx.fillStyle = "#3b1f1f";
    ctx.fillRect(bx, 34, bw, 16);
    ctx.fillStyle = m.hp > 50 ? "#66bb6a" : m.hp > 25 ? "#ffa726" : "#ef5350";
    ctx.fillRect(bx, 34, bw * m.hp / MONSTER_HP, 16);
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
    if (s.t < 4 && !s.over) {
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = "rgba(255,255,255," + Math.min(1, 4 - s.t) + ")";
      ctx.fillText("Kelimelerden kaç! 👊 F / X ile yumruk at, düşen kelimeleri sırayla topla.", cx, 158);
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
    GROUND: GROUND, MONSTER_HP: MONSTER_HP, PUNCH_DMG: PUNCH_DMG, SENTENCE_DMG: SENTENCE_DMG
  };
})();
