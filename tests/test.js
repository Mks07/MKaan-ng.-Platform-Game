(function () {
  var T = CONFIG.TILE, out = [], I = window.Input, DT = 1 / 60;
  function log(s) { out.push(s); }
  var errs = window.__errs;

  function clean(w) { w.enemies = []; w.bubbles = []; w.shots = []; }
  function surface(w, c, r) { return w.isFullSolid(c, r) || w.isOneWayTile(c, r); }

  // Gerçek Player.update ile zıplama/yürüme benzetimi üzerinden erişim
  function explore(lv, opts) {
    var w = World.fromLevel(lv);
    var bubbles = w.bubbles.slice();
    clean(w);
    var r, c, k;
    if (opts.noBricks) for (r = 0; r < w.rows; r++) for (c = 0; c < w.cols; c++) if (w.tiles[r][c] === "=" || (w.tiles[r][c] === "M" && !opts.keepBurger)) w.tiles[r][c] = ".";
    w.platforms.forEach(function (p) {
      var pc = Math.round(p.x0 / T), pr = Math.round(p.y0 / T), n = p.vertical ? 3 : 7;
      for (var q = 0; q < n; q++) for (var v = 0; v <= (p.vertical ? 3 : 0); v++)
        if (w.tiles[pr - v][pc + q] === ".") w.tiles[pr - v][pc + q] = "-";
    });
    Object.keys(w.crumbleAt).forEach(function (key) { var a = key.split(","); w.tiles[+a[1]][+a[0]] = "-"; });
    w.platforms = []; w.crumbles = []; w.oneWay = []; w.crumbleAt = {};
    for (k = 0; k < (opts.open || 0); k++) w.openGate(k);
    var ate = false, hitY = false;
    w.breakBrick = function (bc, br) { if (w.tileAt(bc, br) === "M") ate = true; if (w.tileAt(bc, br) === "Y") hitY = true; return false; };
    var spike = {};
    w.spikes.forEach(function (s) { spike[s.col + "," + s.row] = 1; });
    w.spikes = [];
    var p = w.player, seen = {}, queue = [];
    if (opts.big) p.setBig(true, w);
    function push(cc, rr) { if (cc < 0 || cc >= w.cols) return; var key = cc + "," + rr; if (!seen[key] && !spike[cc + "," + (rr - 1)]) { seen[key] = 1; queue.push([cc, rr]); } }
    function land() {
      var rr = Math.round((p.y + p.h) / T);
      var m = Math.floor((p.x + p.w / 2) / T), a = Math.floor(p.x / T), b = Math.floor((p.x + p.w - 0.01) / T);
      if (surface(w, m, rr)) push(m, rr); else if (surface(w, a, rr)) push(a, rr); else if (surface(w, b, rr)) push(b, rr);
    }
    var sc = Math.floor((w.spawn.x + 12) / T);
    for (r = 0; r < w.rows; r++) if (r * T >= w.spawn.y + CONFIG.PLAYER_H - 1 && surface(w, sc, r)) { push(sc, r); break; }
    var acts = [];
    [-1, 1].forEach(function (d) {
      [0, 1].forEach(function (run) {
        acts.push([d, run, 0, 99]);
        [99, 8, 14, 22, 30].forEach(function (n) { acts.push([d, run, 1, n]); });
      });
      acts.push([d, 0, 2, 99]); // önce dik, sonra yana
    });
    while (queue.length) {
      var s = queue.pop();
      for (k = 0; k < acts.length; k++) {
        var a = acts[k], d = a[0];
        p.x = s[0] * T + (T - p.w) / 2; p.y = s[1] * T - p.h; p.vx = a[1] ? d * CONFIG.RUN_SPEED : 0; p.vy = 0;
        p.onGround = true; p.ground = "tile"; p.coyote = 0; p.jumpBuffer = 0; p.canCut = false; p._outReported = false; p.fellOut = false;
        I.reset();
        for (var f = 0; f < 110; f++) {
          var dir = a[2] === 2 ? (f > 12 ? d : 0) : (f < a[3] ? d : 0);
          I.left = dir < 0; I.right = dir > 0;
          I.jump = a[2] > 0; I.jumpPressed = a[2] > 0 && f === 0;
          p.update(DT, w);
          if (p.fellOut) break;
          if (p.onGround && f > 0) {
            land();
            if (a[2] > 0 || f > 14) break;
          }
        }
      }
    }
    I.reset();
    return { seen: seen, w: w, bubbles: bubbles, ate: ate, hitY: hitY };
  }
  function maxCol(seen) { var m = 0; Object.keys(seen).forEach(function (k) { m = Math.max(m, +k.split(",")[0]); }); return m; }

  function staticTests() {
    LEVELS.forEach(function (lv, i) {
      var L = "B" + lv.id + ": ", bad = [];
      var W = lv.map[0].length;
      var off = lv.vine ? lv.vine.extra : 0; // sarmaşık satırları
      if (lv.map.length !== 27 + off) bad.push("satir " + lv.map.length);
      if (lv.map.some(function (r) { return r.length !== W; })) bad.push("uzunluk");
      var j = lv.map.join("");
      var cnt = function (ch) { return j.split(ch).length - 1; };
      if (cnt("P") !== 1 || cnt("F") !== 1) bad.push("P/F");
      var fr, fc;
      lv.map.forEach(function (r, y) { var k = r.indexOf("F"); if (k >= 0) { fr = y; fc = k; } });
      for (var c = fc; c < fc + 13; c++) {
        if (lv.map[fr + 1][c] !== "#") bad.push("okul zemini " + c);
        for (var y = 12 + off; y <= fr; y++) if (c > fc && lv.map[y][c] !== ".") bad.push("okul alani dolu " + c + "," + y + lv.map[y][c]);
      }
      var g = lv.gateCols;
      var e0 = explore(lv, { noBricks: true, open: 0 });
      var e1 = explore(lv, { noBricks: true, open: 1 });
      var e2 = explore(lv, { noBricks: true, open: 2 });
      var eb = explore(lv, { noBricks: false, open: 2 });
      var eg = explore(lv, { noBricks: false, open: 0 });
      if (maxCol(e0.seen) > g[0] || maxCol(eg.seen) > g[0]) bad.push("kapi1 asildi " + maxCol(e0.seen));
      if (maxCol(e1.seen) > g[1]) bad.push("kapi2 asildi");
      if (maxCol(e0.seen) < g[0] - 1) bad.push("kapi1e varilamiyor " + maxCol(e0.seen) + "/" + g[0]);
      if (maxCol(e1.seen) < g[1] - 1) bad.push("kapi2ye varilamiyor " + maxCol(e1.seen) + "/" + g[1]);
      if (maxCol(e2.seen) < fc + 8) bad.push("okula varilamiyor (tuglasiz) " + maxCol(e2.seen) + "/" + fc);
      var ebig = explore(lv, { noBricks: true, open: 2, big: true });
      if (maxCol(ebig.seen) < fc + 8) bad.push("buyukken okula varilamiyor " + maxCol(ebig.seen) + "/" + fc);
      // hamburger: tek ve alttan vurulabilir
      var burgers = 0, reach = false, bcol = 0;
      lv.map.forEach(function (row, y) {
        for (var x = 0; x < row.length; x++) if (row[x] === "M") {
          burgers++;
          if (lv.map[y + 4][x] !== "=") bad.push("hamburger tuglanin ustunde degil");
          bcol = x;
          for (var d = 2; d <= 4; d++) if (eg.seen[x + "," + (y + d)]) reach = true;
        }
      });
      if (burgers !== 1) bad.push("hamburger sayisi " + burgers);
      if (!eg.ate) bad.push("hamburgere vurulamiyor");
      if (!explore(lv, { noBricks: true, keepBurger: true, open: 0 }).ate) bad.push("tuglalar kirilinca hamburgere vurulamiyor");
      if (!reach) bad.push("hamburgere ilk asamada erisilemiyor");
      // bonus balonlari ve yildizlar
      lv.regions.forEach(function (reg, ri) {
        var nb = 0;
        lv.map.forEach(function (row) { for (var x = reg.start; x <= reg.end; x++) if (row[x] === "B") nb++; });
        if (nb !== 3) bad.push("bonus balonu bolge " + (ri + 1) + ": " + nb);
      });
      if (cnt("*") < 6) bad.push("yildiz az " + cnt("*"));
      if (lv.timeLimit !== (Grades.current === 4 ? time4lv(lv) : 240)) bad.push("sure " + lv.timeLimit);
      if (maxCol(eb.seen) < fc + 8) bad.push("okula varilamiyor (tuglali) " + maxCol(eb.seen) + "/" + fc);
      // sarmaşık alanına zıplayarak çıkılamaz
      [e2, eb].forEach(function (e) { for (var y = 0; y < off; y++) for (var x = 0; x < W; x++) if (e.seen[x + "," + y] && lv.map[y][x] === "-") bad.push("sarmasiksiz cikiliyor " + x + "," + y); });
      // balonlar
      var miss = [];
      e2.bubbles.forEach(function (b) {
        var bc = Math.floor(b.cx / T), br = Math.floor(b.cy / T), ok = false;
        for (var d = 2; d <= 4; d++) if (e2.seen[bc + "," + (br + d)]) ok = true;
        if (!ok) miss.push(bc + "," + br);
      });
      if (miss.length) bad.push("balon erisilemez: " + miss.join(" "));
      // balonların zeminden yüksekliği (satır farkı)
      var hs = { 2: 0, 3: 0, 4: 0 };
      e2.bubbles.forEach(function (b) {
        var bc = Math.floor(b.cx / T), br = Math.floor(b.cy / T);
        for (var d = 1; d <= 5; d++) { var t = (lv.map[br + d] || "")[bc]; if (t === "#" || t === "S" || t === "C") { hs[d] = (hs[d] || 0) + 1; break; } }
      });
      // gökyüzü
      var sky = lv.regions.map(function (reg) {
        var tot = 0, hit = 0, top = 99;
        for (var y = off; y < off + 12; y++) for (var x = reg.start; x <= reg.end; x++) if (lv.map[y][x] === "-") {
          tot++;
          if (e2.seen[x + "," + y]) { hit++; top = Math.min(top, y); }
        }
        return hit + "/" + tot + " ust" + top;
      });
      log(L + (bad.length ? "HATA " + bad.join(" | ") : "ok") + " W=" + cnt("W") + " yukseklik[4:" + hs[4] + " 3:" + hs[3] + " 2:" + hs[2] + "] tugla=" + cnt("=") + " tas=" + cnt("S") + " gok[" + sky.join("; ") + "] sutun=" + W + " hamburger=" + bcol + "/" + lv.regions[0].end);
    });
  }

  // words.js / sentences.js / levels.js uyumu: oyun uyumsuz soruyu sessizce elediği için burada yakalanır
  function contentTests() {
    var usable = {};
    THEMES.forEach(function (t) {
      var S = (window.SENTENCES || {})[t.id], bad = [], en = {}, tr = {}, ans = {};
      if (!S) { log("HATA icerik " + t.id + ": sentences.js'te tema yok"); return; }
      t.words.forEach(function (w) {
        if (en[w.en] || tr[w.tr]) bad.push("tekrar kelime " + w.en);
        en[w.en] = tr[w.tr] = 1;
        if (w.en.length > 12) bad.push("en uzun: " + w.en);
        if (w.tr.length > 14) bad.push("tr uzun: " + w.tr);
        if (w.en.toLowerCase() === w.tr.toLowerCase()) bad.push("en=tr: " + w.en);
      });
      if (t.words.length < 18) bad.push("kelime az: " + t.words.length);
      S.fill.forEach(function (f) {
        if (f.s.split("___").length !== 2) bad.push("bosluk isareti: " + f.s);
        if (!en[f.a]) bad.push("cevap temada yok: " + f.a);
        if (ans[f.a]) bad.push("cevap tekrar: " + f.a);
        ans[f.a] = 1;
        if (!f.tr) bad.push("ceviri yok: " + f.s);
      });
      var lens = [];
      S.build.forEach(function (b) {
        var k = b.en.trim().replace(/[.?!]$/, "").split(/\s+/), seen = {};
        k.forEach(function (x) { if (seen[x]) bad.push("kelime tekrar: " + b.en); seen[x] = 1; });
        if (k.length < 2 || k.length > 6) bad.push("cumle uzunlugu: " + b.en);
        if (!b.tr) bad.push("ceviri yok: " + b.en);
        lens.push(k.length);
      });
      usable[t.id] = { words: t.words.length, fill: S.fill.length, lens: lens };
      log((bad.length ? "HATA icerik " + t.id + ": " + bad.join(" | ") : "icerik " + t.id + ": ok " + t.words.length + "/" + S.fill.length + "/" + S.build.length));
    });
    Object.keys(window.SENTENCES || {}).forEach(function (k) {
      if (!THEMES.some(function (t) { return t.id === k; })) log("HATA icerik: sentences.js'te fazla tema " + k);
    });
    var lb = [];
    LEVELS.forEach(function (lv) {
      var u = usable[lv.themeId];
      if (!u) { lb.push("B" + lv.id + " temasi yok: " + lv.themeId); return; }
      var n = lv.regions.map(function (reg) {
        var k = 0;
        lv.map.forEach(function (r) { for (var c = reg.start; c <= reg.end; c++) if (r[c] === "W") k++; });
        return k;
      });
      if (n[0] < lv.wordCount) lb.push("B" + lv.id + " balon az");
      if (u.fill < lv.fillCount || n[1] < lv.fillCount) lb.push("B" + lv.id + " bosluk sorusu az");
      var max = n[2] - lv.buildDistractors;
      if (u.lens.filter(function (x) { return x <= max; }).length < lv.buildCount) lb.push("B" + lv.id + " cumle az");
    });
    log((lb.length ? "HATA icerik bolumler: " + lb.join(" | ") : "icerik bolumler: ok"));
    log("can sabiti: " + CONFIG.LIVES);
    log("can gec: " + CONFIG.LIVES_LATE + " " + CONFIG.LIVES_LATE_FROM + " orta: " + CONFIG.LIVES_MID + " " + CONFIG.LIVES_MID_FROM);
  }

  function brickTests() {
    function mk(rows) { return World.fromLevel({ map: rows }); }
    var rows = [];
    for (var i = 0; i < 15; i++) rows.push("....................");
    rows[14] = rows[13] = "####################";
    rows[10] = ".....===............";
    rows[12] = "..P.................";
    function bricks(w) { return w.tiles.map(function (r) { return r.join(""); }).join("").split("=").length - 1; }
    function jumpAt(x, y) {
      var w = mk(rows), p = w.player, minY = 1e9; p.x = x; p.y = y;
      for (var f = 0; f < 5; f++) { I.endFrame(); w.update(DT); }
      var y0 = p.y;
      I.jump = true; I.jumpPressed = true; w.update(DT); I.endFrame();
      for (f = 0; f < 60; f++) { w.update(DT); minY = Math.min(minY, p.y); }
      I.reset();
      return { n: bricks(w), parts: p.brickBroken, rise: y0 - minY };
    }
    var a = jumpAt(6 * T + 6, 12 * T), b = jumpAt(6 * T - 12, 12 * T), c = jumpAt(6 * T + 6, 10 * T - 30), d = jumpAt(12 * T, 12 * T);
    log("tugla alttan: " + a.n + " (2 beklenir), iki karo arasi: " + b.n + " (2), ustten: " + c.n + " (3), bos ziplama: " + d.n + " yukselme " + d.rise.toFixed(1));
    var w = mk(rows), p = w.player; p.x = 4 * T - 40; p.y = 10 * T + 3; p.vy = 0;
    I.right = true; for (var f = 0; f < 12; f++) w.update(DT); I.reset();
    log("yandan: " + bricks(w) + " (3)");
    w = mk(rows); log("yeniden kurulum: " + bricks(w) + " (3)");
  }

  // Dur ve zıpla: koşarak başlayan zıplama balona vurmaz, içinden geçer (fastBubble)
  function bubbleSpeedTests() {
    var I = Input, rows = [], o = [];
    for (var i = 0; i < 15; i++) rows.push("....................");
    rows[14] = rows[13] = "####################";
    rows[9] = "..........W.........";
    rows[12] = "..P.................";
    function tryJump(vx) {
      var w = World.fromLevel({ map: rows }), p = w.player, b = w.bubbles[0], hit = 0, pass = 0;
      b.setText("cat");
      p.x = b.cx - p.w / 2; p.y = 13 * T - p.h;
      I.reset();
      for (var f = 0; f < 5; f++) { w.update(DT); I.endFrame(); }
      p.vx = vx; I.right = vx > 0;
      I.jump = true; I.jumpPressed = true;
      for (f = 0; f < 40; f++) {
        w.update(DT); I.endFrame();
        if (w.touchingBubble()) hit++;
        if (w.fastBubble) pass++;
      }
      I.reset();
      return (hit > 0) + "/" + (pass > 0);
    }
    o.push("duran=" + tryJump(0));
    o.push("yavas=" + tryJump(80));
    o.push("kosan=" + tryJump(CONFIG.RUN_SPEED));
    log("dur ve zipla: " + o.join(" "));
  }

  // Dokunmatik zıplama: iOS'ta pointerup gelmeyen parmak butonu takılı bırakmamalı
  function touchTests() {
    var I = Input, b = document.getElementById("btn-jump"), o = [];
    function pe(type, id, primary) {
      b.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", isPrimary: primary !== false, bubbles: true, cancelable: true }));
    }
    I.reset();
    pe("pointerdown", 11); o.push("ilk=" + I.jumpPressed); I.endFrame();
    // pointerup gelmedi (iOS): parmak kalktı ama kayıt kaldı
    pe("pointerdown", 12); o.push("ikinci=" + I.jumpPressed); I.endFrame();
    pe("pointerup", 12);
    o.push("birakinca=" + I.jump + "/" + b.classList.contains("pressed"));
    pe("pointerdown", 13);
    window.dispatchEvent(new Event("touchend")); // touches yok: sayılmaz
    o.push("ucuncu=" + I.jumpPressed); I.endFrame();
    // İki parmak: ikinci parmak (isPrimary=false) ilkini silmez
    pe("pointerdown", 14, false); o.push("iki parmak=" + I.jumpPressed + "/" + I.jump); I.endFrame();
    pe("pointerup", 13); o.push("biri kalkinca=" + I.jump); pe("pointerup", 14);
    o.push("hepsi=" + I.jump);
    I.reset();
    log("dokunmatik ziplama: " + o.join(" "));
  }

  // Hamburger, büyüme/küçülme, yıldız, bonus, bayrak puanı, avatar
  function featureTests() {
    var rows = [];
    for (var i = 0; i < 15; i++) rows.push("....................");
    rows[14] = rows[13] = "####################";
    rows[9] = ".....M..............";
    rows[12] = "..P.................";
    var w = World.fromLevel({ map: rows }), p = w.player, f;
    p.x = 5 * T + 6; for (f = 0; f < 5; f++) w.update(DT);
    I.jump = true; I.jumpPressed = true; for (f = 0; f < 60; f++) { w.update(DT); I.endFrame(); } I.reset();
    for (f = 0; f < 30; f++) w.update(DT);
    log("hamburger: buyuk=" + p.big + " kutu=" + p.w + "x" + p.h + " yerde=" + p.onGround + " ayak=" + (p.y + p.h) + " (468) karo=" + w.tiles[9][5]);
    p.setBig(false, w); for (f = 0; f < 5; f++) w.update(DT);
    log("kuculme: buyuk=" + p.big + " kutu=" + p.w + "x" + p.h + " ayak=" + (p.y + p.h) + " (468)");

    Game.startLevel(2);
    var run = Game.run; w = run.world; p = w.player; w.enemies = []; w.shots = []; run.lives = 5;
    p.setBig(true, w); p.hurt = true; step(1);
    log("can kaybinda kuculme: hasar buyuk=" + p.big + " can=" + run.lives);
    p.setBig(true, w); p.y = w.pixelHeight + 200; step(2);
    log("can kaybinda kuculme: dusme buyuk=" + p.big + " can=" + run.lives);

    var s0 = run.score, st = w.stars[0];
    p.x = st.x; p.y = st.y; p.vy = 0; step(1);
    log("yildiz: +" + (run.score - s0) + " (10)");

    function jumpBonus(q, right) {
      var b = q.bubbles.filter(function (x) { return (x.word.en === q.word.en) === right; })[0];
      p.x = b.cx - p.w / 2; p.y = (Math.floor(b.cy / T) + 4) * T - p.h; p.vx = p.vy = 0; p.onGround = false; p.invuln = 9;
      step(4);
      I.jump = true; I.jumpPressed = true; step(30); I.reset(); step(20);
    }
    log("bonus sayisi: " + run.bonus.length + " (3) tabela=" + w.bonusSigns.length);
    w.stars.forEach(function (x) { x.taken = true; });
    var l0 = run.lives; s0 = run.score; jumpBonus(run.bonus[0], true);
    log("bonus dogru: +" + (run.score - s0) + " (200) can degisimi=" + (run.lives - l0));
    s0 = run.score; jumpBonus(run.bonus[1], false);
    log("bonus yanlis: +" + (run.score - s0) + " (0) can degisimi=" + (run.lives - l0) + " kapandi=" + run.bonus[1].done + " hata=" + run.errors);
    // Bütün aşamalar bittikten sonra da bonus seçilebilir, normal balon seçilemez
    run.allFound = true; s0 = run.score; jumpBonus(run.bonus[2], true);
    log("sonda bonus: +" + (run.score - s0) + " (200)");

    function flagRun(jump) {
      Game.startLevel(0);
      var r = Game.run, w = r.world, p = w.player;
      w.enemies = []; w.shots = []; r.allFound = true; w.flag.open = true;
      p.x = w.flag.x - (jump ? 92 : 60); p.y = w.flag.baseY - p.h; p.vx = jump ? 220 : 0; p.onGround = true;
      for (var f = 0; f < 120 && !w.entering; f++) { I.right = true; if (jump) { I.jump = true; I.jumpPressed = f === 0; } step(1); }
      I.reset();
      var pts = r.flagPoints;
      for (f = 0; f < 600 && Game.state === "playing"; f++) step(1);
      return pts + "/" + Game.state + "/" + (r.score >= pts);
    }
    log("bayrak yerden: " + flagRun(false) + " (100) ziplayarak: " + flagRun(true) + " (400-500)");
    Game.startLevel(0);
    w = Game.run.world; w.enemies = []; w.shots = []; w.player.x = w.flag.x; w.player.y = w.flag.baseY - 60; step(20);
    log("kilitliyken bayrak: puan=" + Game.run.flagPoints + " giris=" + !!w.entering);

    var cv = document.createElement("canvas").getContext("2d"), kinds = { kiz: {}, erkek: {}, "": {} }, n = 0;
    Object.keys(kinds).forEach(function (g) {
      for (var k = 0; k < 30; k++) {
        var a = Entities.makeAvatar("Deneme" + k, g); kinds[g][a.hairStyle] = 1;
        var pl = new Entities.Player(50, 50); pl.avatar = a; pl.draw(cv); n++;
      }
    });
    log("avatar: cizilen=" + n + " kiz=" + Object.keys(kinds.kiz).sort().join(",") + " erkek=" + Object.keys(kinds.erkek).join(",") + " notr=" + Object.keys(kinds[""]).join(","));
    // Piksel avatarlar (data/avatars5.js): biçim, listedeki adlar, öğrenci girişiyle seçim
    var A5 = window.AVATARS_5 || {}, badPx = 0, unl = 0, lost = 0, sel = 0;
    Object.keys(A5).forEach(function (nm) {
      var a = A5[nm];
      if (STUDENTS.indexOf(nm) < 0) unl++;
      if (a.pixels.length !== 24 || a.pixels.some(function (l) { return l.length !== 18 || l.split("").some(function (ch) { return ch !== "." && !a.colors[ch]; }); })) badPx++;
      [[0, true, 1], [200, true, -1], [200, false, 1]].forEach(function (v) {
        var pl = new Entities.Player(60, 60); pl.avatar = a; pl.vx = v[0]; pl.onGround = v[1]; pl.facing = v[2]; pl.anim = 0.3;
        cv.canvas.width = 200; cv.canvas.height = 200; pl.draw(cv);
        var d = cv.getImageData(0, 0, 200, 200).data, cnt = 0;
        for (var q = 3; q < d.length; q += 4) if (d[q]) cnt++;
        if (cnt < 800) lost++;
      });
      if (Game._test.findAvatar(nm) === a) sel++;
    });
    Grades.set(4);
    var leak = STUDENTS_4.filter(function (nm) { var f = Game._test.findAvatar(nm); return f && f.pixels; }).length;
    Grades.set(5);
    log("piksel avatar: " + sel + "/" + Object.keys(A5).length + " bozuk=" + badPx + " listede yok=" + unl + " cizilmeyen=" + lost + " 4. sinifta=" + leak);
    var missing = STUDENTS.filter(function (s) { return !STUDENT_GENDERS[s]; }).length;
    log("turu yazilmamis ogrenci: " + missing + " fazla: " + Object.keys(STUDENT_GENDERS).filter(function (g) { return STUDENTS.indexOf(g) < 0; }).length);
  }

  // Sarmaşık (js/vine.js): tuğla, tırmanma, kelimeler, düşünce kapanma
  function vineTests() {
    var o = [], w, p, r, v, f, x;
    function fresh() {
      Grades.set(5); Game.startLevel(0);
      r = Game.run; w = r.world; p = w.player; v = w.vine; w.enemies = []; w.shots = [];
    }
    function under() { p.x = v.x - p.w / 2; p.y = v.groundY - p.h; p.vx = p.vy = 0; I.reset(); step(5); }
    function onStep() { under(); p.y = v.spec.step * T - p.h; step(5); }
    function hit() { I.jump = true; I.jumpPressed = true; step(20); I.reset(); step(40); }
    function climb(n) { I.jump = true; for (f = 0; f < n && v.state !== "arrived"; f++) step(1); I.reset(); step(10); return f; }
    fresh(); under();
    climb(60); o.push("tuglasiz=" + v.state + "/" + (p.y > v.groundY - 200));
    fresh(); onStep(); hit(); o.push("vurunca=" + v.state);
    step(200); o.push("buyudu=" + v.state);
    under(); I.right = true; I.jump = true; step(20); o.push("kosarken=" + !!p.climbing); I.reset();
    under(); I.jump = true; step(60); I.reset(); step(30);
    var y0 = p.y; step(60); o.push("asili=" + (!!p.climbing && p.y === y0));
    I.left = true; step(40); I.reset(); step(60); o.push("birakti=" + !p.climbing + "/" + v.state);
    under(); climb(600); o.push("tepe=" + v.state + " ayakta=" + (p.onGround && p.y + p.h === v.topY));
    step(200);
    o.push("kelime=" + r.vine.words.length + " hud=" + /Sarmaşık/.test(document.getElementById("hud-stage").textContent) + " hedefte=" + r.vine.words.filter(function (a) { return r.targets.indexOf(a) >= 0; }).length);
    function bump(b) {
      p.x = b.cx - p.w / 2; p.y = (Math.floor(b.cy / T) + 4) * T - p.h; p.vx = p.vy = 0; p.onGround = false; I.reset(); step(4);
      I.jump = true; I.jumpPressed = true; step(30); I.reset(); step(30);
    }
    function bubble(right) {
      var t = r.vine.words[r.vine.i].en;
      return r.vine.bubbles.filter(function (b) { return b.state === "idle" && (b.word.en === t) === right; })[0];
    }
    w.stars.forEach(function (s) { s.taken = true; });
    var s0 = r.score, l0 = r.lives;
    bump(bubble(true)); o.push("dogru=+" + (r.score - s0) + "/" + r.vine.i);
    s0 = r.score; bump(bubble(false)); o.push("yanlis=+" + (r.score - s0) + "/" + r.vine.i + " can=" + (r.lives - l0) + " hata=" + r.errors);
    for (x = 0; x < 12 && !r.vine.over; x++) { step(100); bump(bubble(true)); }
    o.push("bitti=" + r.vine.over + "/" + r.vine.right + " kalan=" + r.vine.bubbles.filter(function (b) { return b.state === "idle"; }).length + " asama=" + r.phase + "/" + r.qIndex);
    // Düşme
    fresh(); onStep(); hit(); step(200); under(); climb(600); step(60);
    p.x = v.x + 2.9 * T + 18; step(200);
    o.push("dusunce=" + v.state + "/" + r.vine.over + " can=" + (r.lives - (r.level.lives || CONFIG.LIVES)));
    step(150); under(); climb(400); o.push("tekrar=" + v.state + "/" + (p.y > v.groundY - 200));
    fresh(); onStep(); hit(); step(200); under(); I.jump = true; step(60); p.takeHit(null); o.push("hasar=" + !p.climbing); I.reset(); step(60);
    fresh(); o.push("yeniden=" + v.state + "/" + r.vine.i);
    p.setBig(true, w); onStep(); hit(); step(200); under(); climb(600); o.push("buyuk=" + v.state);
    // Her bölümde: yer, basamaktan vurma, gerçek tırmanma, tepede her platforma erişim
    [5, 4].forEach(function (gr) {
      Grades.set(gr);
      var n = 0, bad = [], mid = [];
      LEVELS.forEach(function (lv, i) {
        Game.startLevel(i);
        r = Game.run; w = r.world; p = w.player; v = w.vine; w.enemies = []; w.shots = [];
        if (!v) { bad.push(lv.id + " yok"); return; }
        var s = lv.vine, B = "B" + lv.id + " ";
        mid.push(Math.round(100 * (s.col - lv.regions[0].start) / (lv.regions[0].end - lv.regions[0].start)));
        if (lv.map[s.row][s.col] !== "Y" || lv.map.join("").split("Y").length !== 2) bad.push(B + "Y");
        if (lv.map[s.row][s.col - 1] !== "=" || lv.map[s.row][s.col + 1] !== "=") bad.push(B + "yaninda tugla yok");
        if (s.ground - s.row < 6) bad.push(B + "alcak");
        var ee = explore(lv, { noBricks: true, open: 0 });
        if (!ee.seen[s.col + "," + s.step]) bad.push(B + "basamaga cikilamiyor");
        if (!ee.hitY) bad.push(B + "Yye vurulamiyor");
        lv.map.forEach(function (row, y) { for (var x2 = 0; x2 < row.length; x2++) if (y < s.extra && ee.seen[x2 + "," + y] && row[x2] === "-") bad.push(B + "sarmasiksiz " + x2); });
        // tırmanma
        p.x = v.x - p.w / 2; p.y = s.step * T - p.h; p.vx = p.vy = 0; I.reset(); step(5);
        hit(); step(250);
        p.x = v.x - p.w / 2; p.y = v.groundY - p.h; step(5); climb(900);
        if (v.state !== "arrived" || !p.onGround) bad.push(B + "tepeye cikilamadi " + v.state);
        if (r.vine.words.length < 6) bad.push(B + "kelime " + r.vine.words.length);
        // tepede gezinme: sarmaşığın tepesinden başlayarak
        var lt = {}; for (var k2 in lv) lt[k2] = lv[k2];
        lt.map = lv.map.map(function (row, y) { row = row.replace("P", "."); return y === s.top - 1 ? row.slice(0, s.col) + "P" + row.slice(s.col + 1) : row; });
        var et = explore(lt, { noBricks: true, open: 0 });
        s.bubbles.forEach(function (b) { if (!et.seen[b.col + "," + (b.row + 4)]) bad.push(B + "tepe platformu " + b.col); });
        if (!bad.length) n++;
      });
      if (bad.length) log("HATA sarmasik " + gr + ": " + bad.join(" | "));
      o.push("sinif" + gr + "=" + n + "/" + LEVELS.length + " orta=" + mid.join(","));
    });
    Grades.set(5);
    log("sarmasik: " + o.join(" "));
  }

  function groundUnder(w, b) {
    var c = Math.floor(b.cx / T), r = Math.floor(b.cy / T);
    for (var d = 1; d < 6; d++) if (w.isSolid(c, r + d)) return (r + d) * T;
    return null;
  }
  function step(n) { for (var i = 0; i < n; i++) { if (Game.state === "teacher" && !window.__keepCard) Game.closeTeacher(); if (Game.state === "news") Game.closeNews(); window.__u(DT); I.endFrame(); } }
  // Cümle Kurma: cümlenin balonları arasındaki en büyük uzaklık (sütun); bölgenin bütün balonlarının yayıldığı alanla karşılaştırılır
  function sentenceSpanTests(g) {
    var spans = [], regionSpans = [], over = 0;
    LEVELS.forEach(function (lv, i) {
      Game.startLevel(i);
      var run = Game.run, w = run.world, reg = lv.regions[2];
      if (!reg || !run.phaseBubbles[2] || !run.phaseBubbles[2].length) return;
      w.enemies = []; w.shots = [];
      w.player.x = reg.start * T + T; // aşamaya kapıdan girilir
      Game._test.setupPhase(2);
      if (!run.sentences || !run.sentences.length) return;
      var xs = run.assign.map(function (a) { return a.bubble.cx / T; });
      var all = run.phaseBubbles[2].map(function (b) { return b.cx / T; });
      var s = Math.round(Math.max.apply(null, xs) - Math.min.apply(null, xs));
      spans.push(s);
      regionSpans.push(Math.round(Math.max.apply(null, all) - Math.min.apply(null, all)));
      if (s > 30) over++;
    });
    function avg(a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : 0; }
    log("cumle yakinligi " + g + ": bolum=" + spans.length + " ort=" + avg(spans) + " en cok=" + Math.max.apply(null, spans) +
      " bolge ort=" + avg(regionSpans) + " 30dan uzun=" + over);
    Game.quitToMap && Game.quitToMap();
  }
  function playLevel(i) {
    Game.startLevel(i);
    var run = Game.run, w = run.world, fails = 0, guard = 0, jumpFail = 0;
    w.enemies = []; w.shots = [];
    while (!run.allFound && guard++ < 60 && Game.state === "playing") {
      var want;
      if (run.phase === 0) want = run.assign.filter(function (a) { return a.word.en === run.targets[run.qIndex].en; })[0];
      else if (run.phase === 1) want = run.assign.filter(function (a) { return a.word.en === run.fillQs[run.fIndex].a; })[0];
      else want = run.assign.filter(function (a) { return a.token === run.sentences[run.sIndex].tokens[run.built]; })[0];
      step(260); run.timeLeft = run.timeLimit; var b = want.bubble, gy = groundUnder(w, b), p = w.player, before = run.resolved.length, ph = run.phase, si = run.sIndex;
      if (gy == null) { log("  zemin yok B" + (i+1) + " sutun " + b.cx / T); fails++; break; }
      p.x = b.cx - p.w / 2; p.y = gy - p.h; p.vx = p.vy = 0; p.invuln = 5; p.jumpFromX = null; run.timeLeft = run.timeLimit; step(3);
      I.jump = true; I.jumpPressed = true; var L0 = run.lives, c0 = Math.floor(b.cx / T); step(22); I.reset(); p.x = w.spawn.x; p.y = w.spawn.y; p.vx = p.vy = 0; p.jumpFromX = null; step(15); if (run.lives < L0) log("  can kaybi B" + (i + 1) + " asama " + ph + " sutun " + c0 + " dusme=" + (gy / T) + " karo=" + w.tileAt(c0, gy / T) + " cokenblok=" + !!w.crumbleAt[c0 + "," + (gy / T)] + " y=" + p.y.toFixed(0) + " sure=" + run.timeLeft.toFixed(0) + " state=" + Game.state);
      if (run.resolved.length === before && run.phase === ph && run.sIndex === si && !run.allFound) {
        jumpFail++;
      }
    }
    var errors = run.errors, flagState = Game.state;
    // okul öncesi: kapıya değmek tek başına bitirmemeli kontrolü ayrı
    var p2 = w.player; p2.x = w.flag.x - T * 4; p2.y = w.flag.baseY - p2.h; p2.vx = p2.vy = 0; p2.invuln = 0;
    var entered = -1, t0 = run.timeLeft, t1, f;
    for (f = 0; f < 600 && Game.state === "playing"; f++) {
      I.right = !w.entering;
      step(1);
      if (w.entering && entered < 0) { entered = f; t0 = run.timeLeft; }
    }
    I.reset();
    log("oyna" + (Grades.current === 4 ? "4" : "") + " B" + (Grades.current === 4 ? LEVELS[i].label : i + 1) + ": son=" + Game.state + " yanlis=" + errors + " kafaVurulamayan=" + jumpFail + " giris@" + entered + " sure=" + (f - entered) + " kare, zaman durdu=" + (run.timeLeft === t0) + " can=" + run.lives);
  }
  function lockedTest() {
    Game.startLevel(0);
    var w = Game.run.world, p = w.player;
    w.enemies = []; w.shots = [];
    p.x = w.school.door.x + 10; p.y = w.school.baseY - p.h; step(60);
    log("kilitliyken okul: state=" + Game.state + " entering=" + !!w.entering);
    var gy = [];
    LEVELS.forEach(function (lv, i) {
      Game.startLevel(i);
      var w = Game.run.world, up = w.enemies.filter(function (e) { return e.y < w.baseRow * T; }).length;
      gy.push(up + "/" + w.enemies.length + (w.camera.y !== w.maxCameraY() ? " KAM" : ""));
    });
    log("gokyuzunde canavar/toplam: " + gy.join(" "));
  }

  // Sınıflar: giriş kuralları, ayrı kayıt, öğretmen şifresi, rapor
  function gradeTests() {
    function $(id) { return document.getElementById(id); }
    function login(g, name) {
      $("menu-student" + g).click();
      $("student-name").value = name;
      $("student-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return UI.currentScreen;
    }
    function admin(pw) {
      $("menu-admin").click();
      $("admin-pass").value = pw;
      $("admin-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return UI.currentScreen;
    }
    function report() { Game._test.showReport(); }
    log("sifre: oyunda=" + ("ADMIN_PASSWORD" in window) + " dosyadan=" + admin("deneme") + "/" + /internetteki sitede/.test($("admin-error").textContent) + " bos=" + admin(""));
    $("menu-student5").click(); var t5 = $("student-title").textContent;
    $("menu-student4").click(); var t4 = $("student-title").textContent;
    log("giris basliklari: " + /5\. Sınıf/.test(t5) + " " + /4\. Sınıf/.test(t4));
    SaveData.resetUser(STUDENTS[0], 5);
    SaveData.listUsers(4).forEach(function (n) { SaveData.removeUser(n, 4); });
    log("5 kayitsiz: " + login(5, "qqwwzz yok") + " 5 kayitli: " + login(5, STUDENTS[0].toLocaleLowerCase("tr-TR")) + " bolum=" + LEVELS.length);
    SaveData.setLevelResult(1, 3, 100);
    $("map-back").click();
    log("4 kayitsiz: " + ["7", "qqwwzz yok", "12", ""].map(function (x) { return login(4, x); }).join(",") + " etiket=" + $("student-label").textContent);
    log("4 giris: " + login(4, "  " + STUDENTS_4[0].toLocaleLowerCase("tr-TR").replace(" ", "  ") + " ") + " ad=" + (SaveData.getUser() === STUDENTS_4[0]) + " bolum=" + LEVELS.length + " kart=" + document.querySelectorAll(".level-card").length);
    var u0 = SaveData.load().unlocked;
    SaveData.setLevelResult(1, 2, 50);
    $("map-back").click();
    log("4 acilan=" + u0 + " (1) 4 tekrar: " + login(4, STUDENTS_4[0]) + " acilan=" + SaveData.load().unlocked + " (2) kullanici=" + SaveData.listUsers(4).length + " (1)");
    $("map-back").click();
    // Duraklat > Çıkış: ana menüye döner, öğrenci çıkış yapmış olur, kayıt değişmez
    login(5, STUDENTS[0]); Game.startLevel(0); step(5);
    var b4 = JSON.stringify(SaveData.loadUser(STUDENTS[0], 5)), eng = Game.state;
    Game.pause(); var ps = Game.state + "/" + UI.currentScreen;
    $("pause-exit").click();
    log("durakta cikis: " + eng + " " + ps + " " + Game.state + "/" + UI.currentScreen + " kullanici=" + SaveData.getUser() + " kayit=" + (JSON.stringify(SaveData.loadUser(STUDENTS[0], 5)) === b4) + " hud=" + !$("hud").classList.contains("hidden") + " duraklat=" + !$("btn-pause").classList.contains("hidden"));
    var sn5 = Entities.schoolName(); Grades.set(4); var sn4 = Entities.schoolName(); Grades.set(5);
    log("okul adi: " + sn5 + " / " + sn4);
    log("cikista sinif=" + Grades.current + " (5)");
    $("menu-student5").click();
    log("5 etiketi: " + $("student-label").textContent + " hepsi: " + STUDENTS_4.filter(function (s) { var r = login(4, s) === "map"; $("map-back").click(); return r; }).length + " ogrenci=" + STUDENTS_4.length);
    log("4 canavar: " + (ENEMY_NAMES_4.length === STUDENTS_4.length) + " turu yazilmamis=" + STUDENTS_4.filter(function (s) { return !STUDENT_GENDERS_4[s]; }).length + " fazla=" + Object.keys(STUDENT_GENDERS_4).filter(function (g) { return STUDENTS_4.indexOf(g) < 0; }).length);
    report();
    $("report-tab4").click();
    var r4 = document.querySelectorAll("#report-table tbody tr").length, h4 = document.querySelectorAll(".lv-head").length;
    $("report-tab5").click();
    var r5 = document.querySelectorAll("#report-table tbody tr").length, h5 = document.querySelectorAll(".lv-head").length;
    log("rapor: 4=" + r4 + "/" + h4 + " (" + STUDENTS_4.length + "/" + Grades.get(4).levels.length + ") 5=" + (r5 === STUDENTS.length) + "/" + h5 + " (true/16)");
    $("report-back").click();
    SaveData.setUser("7", 4); SaveData.markLogin(); SaveData.setUser(null);
    report(); $("report-tab4").click();
    log("eski numara raporda: " + (document.querySelectorAll("#report-table tbody tr").length - STUDENTS_4.length) + " (0)");
    $("report-back").click();
    Game.removeOldNumbers();
    log("eski numara kaydi: " + SaveData.listUsers(4).filter(function (x) { return /^\d+$/.test(x); }).length + " (0) adli: " + SaveData.listUsers(4).length + " (" + STUDENTS_4.length + ")");
    STUDENTS_4.forEach(function (x) { SaveData.removeUser(x, 4); });
    SaveData.resetUser(STUDENTS[0], 5);
    log("silinince: " + SaveData.listUsers(4).length + " (0)");
  }

  // Müzeyyen Hoca: her bölümde var, yere basıyor, değince kart açılıyor, can ve puan değişmiyor
  function teacherTests() {
    function txt(id) { return document.getElementById(id).textContent; }
    Grades.set(5); Game.startLevel(0);
    log("5. sinifta ogretmen: " + Game.run.world.teachers.length + " (0)");
    Grades.set(4);
    var bad = [], n = [], clues = 0, minGap = 99;
    THEMES.forEach(function (t) {
      if (!t.tips || t.tips.length < 3) bad.push("bilgi az " + t.id);
      // Her İngilizce bilgi cümlesinin Türkçe çevirisi ve açıklaması olur
      (t.tips || []).forEach(function (x) {
        if (!x.en || !x.tr || !x.ceviri || x.ceviri === x.en) bad.push("ceviri yok " + x.en); else clues++;
      });
    });
    LEVELS.forEach(function (lv, i) {
      Game.startLevel(i);
      var w = Game.run.world, e = explore(lv, { noBricks: true, open: 2 });
      n.push(w.teachers.length);
      // Bulut dışında hiçbir şey engellenmemeli: balon, tuğla, hamburger, kule uzak; kapılar aşılamaz; balon ve hamburger erişilir
      var e0 = explore(lv, { noBricks: true, open: 0 }), e1 = explore(lv, { noBricks: true, open: 1 }), eg = explore(lv, { noBricks: false, open: 0 });
      var fc = Math.floor(w.flag.x / T), BL = "B" + lv.id + " ";
      if (Math.max(maxCol(e0.seen), maxCol(eg.seen)) > lv.gateCols[0] || maxCol(e1.seen) > lv.gateCols[1]) bad.push(BL + "kapi asildi");
      if (maxCol(e.seen) < fc + 8 || maxCol(explore(lv, { noBricks: true, open: 2, big: true }).seen) < fc + 8) bad.push(BL + "okula varilamiyor");
      // uzatılmış haritalar (17-20) da: kapılara ve tuğlalarla okula varılır
      if (maxCol(e0.seen) < lv.gateCols[0] - 1 || maxCol(e1.seen) < lv.gateCols[1] - 1) bad.push(BL + "kapiya varilamiyor");
      if (maxCol(explore(lv, { noBricks: false, open: 2 }).seen) < fc + 8) bad.push(BL + "okula varilamiyor (tuglali)");
      e.bubbles.forEach(function (b) {
        var bc = Math.floor(b.cx / T), br = Math.floor(b.cy / T), ok = false;
        for (var d = 2; d <= 4; d++) if (e.seen[bc + "," + (br + d)]) ok = true;
        if (!ok) bad.push(BL + "balon erisilemez " + bc);
      });
      var burger = false;
      lv.map.forEach(function (row, y) {
        for (var x = 0; x < row.length; x++) {
          if (row[x] === "M") for (var d = 2; d <= 4; d++) if (eg.seen[x + "," + (y + d)]) burger = true;
          if (row[x] === "-" && y >= lv.vine.extra && y < lv.skyRows && !e.seen[x + "," + y]) bad.push(BL + "gokyuzu erisilemez " + x + "," + y);
        }
      });
      if (!burger) bad.push(BL + "hamburgere erisilemiyor");
      if (!eg.ate || !explore(lv, { noBricks: true, keepBurger: true, open: 0 }).ate) bad.push(BL + "hamburgere vurulamiyor");
      w.teachers.forEach(function (t) {
        var r = t.baseY / T, near = 99;
        for (var y = r - 5; y < r + 2; y++) for (var x = t.col - 8; x <= t.col + 8; x++) {
          var ch = (lv.map[y] || "")[x];
          if (ch && "W=MYSC^HVBG".indexOf(ch) >= 0) near = Math.min(near, Math.abs(x - t.col));
        }
        minGap = Math.min(minGap, near);
        if (near < 5) bad.push(BL + "ogretmen engele yakin " + near);
        for (var q = -2; q <= 2; q++) if (lv.map[r + 2][t.col + q] !== "#" || lv.map[r + 1][t.col + q] !== ".") bad.push(BL + "bulutun alti kapali");
      });
      w.teachers.forEach(function (t) {
        var c = Math.floor((t.x + t.w / 2) / T), r = t.baseY / T;
        if (!w.isOneWayTile(c, r)) bad.push("B" + lv.id + " ogretmen havada");
        if (!e.seen[c + "," + r]) bad.push("B" + lv.id + " ogretmene erisilemiyor " + c);
      });
    });
    log((bad.length ? "HATA ogretmen: " + bad.join(" | ") : "ogretmen: ok ceviri=" + clues + " aralik=" + minGap) + " sayi=" + n.join(","));

    Game.startLevel(0);
    var run = Game.run, w = run.world, p = w.player, t = w.teachers[0], o = [];
    w.enemies = []; w.shots = [];
    window.__keepCard = true;
    step(30); o.push(Game.state);
    var gy = t.baseY + 2 * T, f, L = run.lives, S0 = run.score;
    function place(x, y) { p.x = x; p.y = y - p.h; p.vx = p.vy = 0; p.onGround = false; p.invuln = 0; step(8); }
    // Altından koşarak geçmek ve önünden zıplamak kartı açmaz
    place(t.platform.x - 60, gy);
    I.right = true; for (f = 0; f < 70 && Game.state === "playing"; f++) step(1); I.reset();
    o.push("altindan=" + Game.state + "/" + (p.x > t.platform.x + t.platform.w));
    place(t.platform.x - 110, gy); step(10);
    I.right = true; I.jump = true; I.jumpPressed = true;
    for (f = 0; f < 110 && Game.state === "playing"; f++) step(1);
    I.reset();
    o.push("kosarken=" + Game.state);
    // Alttan zıplayıp buluta çıkmak, durunca kart
    place(t.platform.x + 12, gy); step(20);
    I.jump = true; I.jumpPressed = true; step(40); I.reset();
    for (f = 0; f < 90 && Game.state === "playing"; f++) step(1);
    o.push("cikinca=" + Game.state + "/" + UI.currentScreen + " ayak=" + (p.y + p.h === t.baseY));
    var tl = run.timeLeft;
    step(120); o.push("sure durdu=" + (tl === run.timeLeft));
    o.push("metin=" + !!(txt("teacher-hint") && txt("teacher-tip")));
    // English clue yok; İngilizce bilgi cümlesinin hemen altında çevirisi
    var tip = run.theme.tips[run.tipIndex % run.theme.tips.length], cv = document.getElementById("teacher-tip-ceviri");
    o.push("ceviri=" + (txt("teacher-tip-ceviri") === tip.ceviri && cv.previousElementSibling.id === "teacher-tip") + " clue=" + !!document.getElementById("teacher-clue"));
    Game.closeTeacher(); step(90); o.push("ustundeyken=" + Game.state);
    place(t.platform.x - 80, gy); step(10); place(t.platform.x + 20, t.baseY); step(40); o.push("yeniden=" + Game.state);
    Game.closeTeacher();
    place(t.platform.x - 60, gy); step(30);
    var cv = document.getElementById("game"), rc = cv.getBoundingClientRect(), k = rc.width / 960;
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: rc.left + (t.x + 17 - w.camera.x) * k, clientY: rc.top + (t.y + 50 - w.camera.y) * k }));
    o.push("dokununca=" + Game.state);
    step(40); I.jumpPressed = true; step(1); I.reset(); o.push("bosluk=" + Game.state);
    o.push("can=" + (run.lives - L) + " puan=" + (run.score - S0));
    window.__keepCard = false;
    log("ogretmen karti: " + o.join(" "));

    var empty = 0;
    LEVELS.forEach(function (lv, i) {
      Game.startLevel(i);
      var ts = Game.run.world.teachers[0];
      if (!ts) { empty++; return; }
      Game.run.world.enemies = []; Game.run.world.shots = [];
      window.__keepCard = true;
      Game.run.world.player.x = ts.x + 5; Game.run.world.player.y = ts.baseY - 30; step(60);
      if (Game.state !== "teacher" || /undefined|null/.test(txt("screen-teacher"))) empty++;
      window.__keepCard = false;
    });
    log("kart acilmayan bolum: " + empty);
  }

  // Ortak kayıt: gerçek api/kayit.js, bellekte sahte Redis ile. Bütün sözler (promise) sayfa kapanmadan çözülür.
  function cloudTests() {
    var B = Birlestir, srv = window.__srv, o = [];
    function call(body, ip) {
      return new Promise(function (ok) {
        var res = { setHeader: function () { }, end: function (t) { ok({ status: res.statusCode, body: JSON.parse(t) }); } };
        srv.handler({ method: "POST", headers: { "x-real-ip": ip || "1" }, body: body }, res);
      });
    }
    var st = STUDENTS[0], id5 = B.idFor(st, 5), n4 = STUDENTS_4[6], id4 = B.idFor(n4, 4), ids = {};
    STUDENTS.forEach(function (s) { ids[B.idFor(s, 5)] = 1; });
    STUDENTS_4.forEach(function (s) { ids[B.idFor(s, 4)] = 1; });
    log("bulut kod: ayri=" + (Object.keys(ids).length === STUDENTS.length + STUDENTS_4.length) + " harf=" + (B.idFor(st.toLocaleLowerCase("tr-TR"), 5) === id5) + " adsiz=" + (id5.indexOf(st) < 0));
    var old = B.sanitize({ unlocked: 3, stars: { 1: 3, 2: 2 }, best: { 1: 500 }, plays: 4, wins: 2, mistakes: 1, tries: { 1: 4 } }, "cihaz1");
    var two = B.sanitize({ unlocked: 2, stars: { 1: 2 }, best: { 1: 700 }, plays: 3, wins: 1, mistakes: 5, tries: { 1: 3 } }, "cihaz2");
    var m = B.merge(B.merge(old, two), two);
    log("birlestir: " + [m.unlocked, m.stars[1], m.stars[2], m.best[1], m.plays, m.wins, m.mistakes, m.tries[1]].join(",") + " (3,3,2,700,7,3,6,7)");
    var bad = B.sanitize({ unlocked: 9999, stars: { 1: 99, __proto__x: 5, "999": 1 }, best: { 1: 1e12 }, dev: { "<b>": { plays: 1 } }, lastPlayed: "<script>" });
    log("bozuk veri: " + [bad.unlocked, bad.stars[1], Object.keys(bad.stars).length, bad.best[1], bad.plays, bad.lastPlayed].join(",") + " (41,3,1,1000000,0,)");
    var P = srv.password, p = Promise.resolve();
    function then(fn) { p = p.then(fn); }
    then(function () { srv.off = true; return call({ op: "report", pw: P }); });
    then(function (r) { o.push("dbsiz=" + r.status); srv.off = false; return call({ op: "sync", id: "5-yok", data: {} }); });
    then(function (r) { o.push("listedisi=" + r.status); return call({ op: "sync", id: id5, data: old }); });
    then(function () { return call({ op: "sync", id: id5, data: two }); });
    then(function (r) { o.push("iki cihaz=" + r.body.data.plays + "/" + r.body.data.stars[1]); return call({ op: "sync", id: id5, data: { epoch: 50, unlocked: 1 } }); });
    then(function (r) { o.push("silinemez=" + r.body.data.epoch + "/" + r.body.data.stars[1]); return call({ op: "report", pw: P.toUpperCase() }); });
    then(function (r) { o.push("rapor=" + r.status + "/" + Object.keys(r.body.records).length); return call({ op: "report", pw: "yanlis" }, "2"); });
    then(function (r) { o.push("yanlis=" + r.status); return call({ op: "report", pw: "EskiSifre" }, "2"); });
    then(function (r) { o.push("dosyadaki sifre=" + r.status); srv.setPassword(""); return call({ op: "report", pw: "" }, "2"); });
    then(function (r) { o.push("tanimsiz=" + r.status + "/" + r.body.error); return call({ op: "resetAll", pw: "EskiSifre" }, "2"); });
    then(function (r) { o.push(r.status); srv.setPassword(P); return call({ op: "reset", id: id5, pw: "" }, "2"); });
    then(function (r) { o.push("sifresiz sifirla=" + r.status); return call({ op: "reset", id: id5, pw: P }); });
    then(function (r) { o.push("sifirla=" + r.body.data.epoch); return call({ op: "sync", id: id5, data: old }); });
    then(function (r) { o.push("eski geri gelmez=" + r.body.data.plays + "/" + r.body.data.epoch); return call({ op: "sync", id: id5, data: { epoch: 1, unlocked: 2, stars: { 1: 1 } } }); });
    then(function (r) { o.push("yeni=" + r.body.data.stars[1]); });
    then(function () {
      srv.redis(["HSET", "kk:kayit", B.idFor("7", 4), "{}"]);
      srv.redis(["HSET", "kk:kayit", "5-baska", "{}"]);
      return call({ op: "report", pw: P });
    });
    then(function (r) {
      var all = srv.redis(["HGETALL", "kk:kayit"]);
      o.push("eski numara=" + (all.indexOf(B.idFor("7", 4)) < 0) + " digerleri=" + (all.indexOf("5-baska") >= 0 && all.indexOf(id5) >= 0));
    });
    for (var k = 0; k < 10; k++) then(function () { return call({ op: "report", pw: "x" }, "3"); });
    then(function () { return call({ op: "report", pw: P }, "3"); });
    then(function (r) { o.push("cok deneme=" + r.status); return call({ op: "sync", id: id5, data: { x: new Array(30000).join("a") } }); });
    then(function (r) { o.push("buyuk=" + r.status); log("sunucu: " + o.join(" ")); o = []; });

    // İstemci: aynı öğrenci iki cihaz, internet kesintisi, öğretmen
    then(function () {
      SaveData.resetUser(n4, 4);
      Bulut._force(true);
      window.fetch = function (u, opt) {
        if (u !== "/api/kayit") return srv.fetch(u, opt);
        if (srv.offline) return Promise.reject(new Error("internet yok"));
        return call(JSON.parse(opt.body), "9").then(function (r) { return { ok: r.status === 200, status: r.status, json: function () { return Promise.resolve(r.body); } }; });
      };
      return call({ op: "sync", id: id4, data: { unlocked: 4, stars: { 1: 3, 2: 3, 3: 1 }, dev: { baska: { plays: 3, wins: 3 } } } });
    });
    then(function () {
      document.getElementById("menu-student4").click();
      document.getElementById("student-name").value = n4;
      document.getElementById("student-form").dispatchEvent(new Event("submit", { cancelable: true }));
      o.push("ilk=" + SaveData.load().unlocked);
      return wait(200); // giriş cihaz sorusu + eşitleme: söz zinciri uzun
    });
    then(function () {
      o.push("baska cihazdan=" + SaveData.load().unlocked + "/" + document.querySelectorAll(".level-card:not(.locked)").length);
      srv.offline = true;
      SaveData.setLevelResult(4, 2, 300); SaveData.recordAttempt(4, true, 1);
      return Bulut.sync(n4, 4);
    });
    then(function (r) { o.push("cevrimdisi=" + r + "/" + Bulut.pending().length + "/" + SaveData.load().unlocked); srv.offline = false; Bulut.flush(); return wait(200); });
    then(function () { o.push("sonra=" + Bulut.pending().length); return call({ op: "report", pw: P }); });
    then(function (r) {
      o.push("sunucuda=" + r.body.records[id4].unlocked + "/" + r.body.records[id4].plays);
      document.getElementById("map-back").click();
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = "yanlis";
      document.getElementById("admin-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return wait(200);
    });
    then(function () {
      o.push("yanlis sifre=" + UI.currentScreen);
      document.getElementById("admin-pass").value = P;
      document.getElementById("admin-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return wait(200);
    });
    then(function () {
      document.getElementById("report-tab4").click();
      o.push("rapor=" + UI.currentScreen + "/" + /internetten/.test(document.getElementById("report-cloud").textContent));
      o.push("satir=" + document.querySelectorAll("#report-table tbody tr")[6].children[1].textContent);
      window.confirm = function () { return true; };
      document.querySelectorAll("[data-reset]")[6].click();
      return wait(200);
    });
    then(function () {
      o.push("sifirlandi=" + document.querySelectorAll("#report-table tbody tr")[6].children[1].textContent + "/" + SaveData.loadUser(n4, 4).epoch);
      document.getElementById("report-back").click();
      srv.offline = true;
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = P;
      document.getElementById("admin-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return wait(200);
    });
    then(function () {
      o.push("internetsiz rapor=" + UI.currentScreen + "/" + /ulaşılamadı/.test(document.getElementById("admin-error").textContent));
      document.getElementById("report-back").click();
      log("istemci: " + o.join(" ")); o = [];
      srv.offline = false;
      return call({ op: "resetAll", pw: "yanlis" }, "5");
    });
    then(function (r) {
      o.push("sifresiz=" + r.status);
      srv.redis(["HSET", "kk:kayit", "5-eskiad", "{}"]);
      return call({ op: "sync", id: id4, data: { epoch: 1, unlocked: 6, stars: { 1: 3 } } });
    });
    then(function () {
      SaveData.mergeUser(st, 5, { unlocked: 9, epoch: 1, stars: { 1: 2 } });
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = P;
      document.getElementById("admin-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return wait(200);
    });
    then(function () {
      var asked = 0;
      window.confirm = function () { return ++asked < 2; };
      document.getElementById("report-reset-all").click();
      o.push("vazgecince=" + asked + "/" + SaveData.loadUser(st, 5).unlocked);
      window.confirm = function () { return true; };
      document.getElementById("report-reset-all").click();
      return wait(80);
    });
    then(function () {
      var flat = srv.redis(["HGETALL", "kk:kayit"]), n = 0, dirty = 0;
      for (var q = 0; q < flat.length; q += 2) { n++; var d = B.sanitize(JSON.parse(flat[q + 1])); if (d.unlocked > 1 || d.epoch < 1) dirty++; }
      o.push("kayit=" + (n === STUDENTS.length + STUDENTS_4.length) + " kirli=" + dirty + " cihaz=" + SaveData.loadUser(st, 5).unlocked + " ekran=" + UI.currentScreen);
      return call({ op: "sync", id: id5, data: { epoch: 1, unlocked: 9, stars: { 1: 3 } } });
    });
    then(function (r) {
      o.push("eski cihaz=" + r.body.data.unlocked);
      document.getElementById("report-back").click();
      log("toplu sifirlama: " + o.join(" "));
      SaveData.resetUser(st, 5);
      Bulut._force(false);
      SaveData.removeUser(n4, 4);
    });
    return p;
  }
  // Cihaz sınırı: bir ad en çok 2 cihazdan girer; öğretmen cihazları silebilir
  function deviceTests() {
    var B = Birlestir, srv = window.__srv, o = [], p = Promise.resolve(), P = srv.password;
    function then(fn) { p = p.then(fn); }
    function call(body, ip) {
      return new Promise(function (ok) {
        var res = { setHeader: function () { }, end: function (t) { ok({ status: res.statusCode, body: JSON.parse(t) }); } };
        srv.handler({ method: "POST", headers: { "x-real-ip": ip || "d1" }, body: body }, res);
      });
    }
    function submit(form) { document.getElementById(form).dispatchEvent(new Event("submit", { cancelable: true })); }
    var id = B.idFor(STUDENTS[2], 5), n4 = STUDENTS_4[3], id4 = B.idFor(n4, 4);
    then(function () { return call({ op: "giris", id: id, cihaz: "aaaaaa1", etiket: "Windows · Edge<b>" }); });
    then(function (r) { o.push("bir=" + r.status); return call({ op: "giris", id: id, cihaz: "bbbbbb2" }); });
    then(function (r) { o.push("iki=" + r.status); return call({ op: "giris", id: id, cihaz: "aaaaaa1" }); });
    then(function (r) { o.push("ayni=" + r.status); return call({ op: "giris", id: id, cihaz: "cccccc3" }); });
    then(function (r) { o.push("ucuncu=" + r.status + "/" + r.body.error); return call({ op: "sync", id: id, cihaz: "cccccc3", data: { unlocked: 5 } }); });
    then(function (r) { o.push("ucuncu sync=" + r.status); return call({ op: "sync", id: id, data: {} }); });
    then(function (r) { o.push("kodsuz sync=" + r.status); return call({ op: "giris", id: id, cihaz: "<x>" }); });
    then(function (r) { o.push("bozuk=" + r.status); return call({ op: "giris", id: "5-yok", cihaz: "aaaaaa1" }); });
    // Cihaz başına 2 ad: aaaaaa1'de id var, id2 girer, id3 giremez (ve id3'ün cihaz listesine de yazılmaz)
    var id2 = B.idFor(STUDENTS[3], 5), id3 = B.idFor(STUDENTS[4], 5);
    then(function (r) { o.push("listedisi=" + r.status); return call({ op: "giris", id: id2, cihaz: "aaaaaa1" }); });
    then(function (r) { o.push("ikinci ad=" + r.status); return call({ op: "giris", id: id3, cihaz: "aaaaaa1" }); });
    then(function (r) {
      o.push("ucuncu ad=" + r.status + "/" + r.body.error + "/" + (srv.redis(["HGET", "kk:cihaz", id3]) === null));
      return call({ op: "sync", id: id3, cihaz: "aaaaaa1", data: {} });
    });
    then(function (r) { o.push("ucuncu ad sync=" + r.status); return call({ op: "report", pw: P }); });
    then(function (r) {
      var l = r.body.cihazlar[id] || [];
      o.push("raporda=" + l.length + "/" + l[0].e + "/" + r.body.sinir + " adlar=" + (r.body.cihazAdlari.aaaaaa1 || []).length + "/" + r.body.adSiniri);
      return call({ op: "cihazSil", id: id, pw: "yanlis" }, "d2");
    });
    then(function (r) { o.push("sifresiz sil=" + r.status); return call({ op: "cihazSil", id: id, pw: P }); });
    then(function (r) {
      o.push("sil=" + r.status + " cihazda kalan=" + JSON.parse(srv.redis(["HGET", "kk:cihaz-ad", "aaaaaa1"])).length + "/" + (srv.redis(["HGET", "kk:cihaz-ad", "bbbbbb2"]) === null));
      return call({ op: "giris", id: id3, cihaz: "aaaaaa1" });
    });
    then(function (r) { o.push("ad acildi=" + r.status); return call({ op: "giris", id: id, cihaz: "cccccc3" }); });
    then(function (r) { o.push("sonra=" + r.status); log("cihaz sunucu: " + o.join(" ")); o = []; });

    // İstemci: 2 cihazı dolu ad girişte reddedilir; öğretmen silince girer
    then(function () {
      Bulut._force(true);
      window.fetch = function (u, opt) {
        if (u !== "/api/kayit") return srv.fetch(u, opt);
        return call(JSON.parse(opt.body), "d9").then(function (x) { return { ok: x.status === 200, status: x.status, json: function () { return Promise.resolve(x.body); } }; });
      };
      srv.redis(["HSET", "kk:cihaz", id4, JSON.stringify([{ c: "baska11", e: "iPhone · Safari" }, { c: "baska22", e: "Android telefon · Chrome" }])]);
      document.getElementById("menu-student4").click();
      document.getElementById("student-name").value = n4;
      submit("student-form");
      return wait(200);
    });
    then(function () {
      o.push("dolu=" + UI.currentScreen + "/" + /2 farklı cihaz/.test(document.getElementById("student-error").textContent));
      document.getElementById("student-back").click();
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = P;
      submit("admin-form");
      return wait(200);
    });
    then(function () {
      document.getElementById("report-tab4").click();
      var b = [].filter.call(document.querySelectorAll("[data-devclear]"), function (x) { return x.getAttribute("data-devclear") === n4; })[0];
      var cell = b && b.closest("td");
      o.push("sutun=" + (cell ? cell.querySelector(".dev-count").textContent + "/" + cell.querySelectorAll(".dev-name").length : "yok"));
      window.confirm = function () { return true; };
      if (b) b.click();
      return wait(200);
    });
    then(function () {
      o.push("silindi=" + (srv.redis(["HGET", "kk:cihaz", id4]) === null));
      document.getElementById("report-back").click();
      document.getElementById("menu-student4").click();
      document.getElementById("student-name").value = n4;
      submit("student-form");
      return wait(200);
    });
    then(function () {
      var l = JSON.parse(srv.redis(["HGET", "kk:cihaz", id4]) || "[]");
      o.push("giris=" + UI.currentScreen + " kayitli=" + l.length + "/" + (l[0] && l[0].c === SaveData.deviceId()) + "/" + !!(l[0] && l[0].e));
      document.getElementById("map-back").click();
      // Bu cihazda artık 2 ad var (cloudTests'teki öğrenci ve n4): üçüncü ad giremez
      o.push("cihaz adlari=" + JSON.parse(srv.redis(["HGET", "kk:cihaz-ad", SaveData.deviceId()]) || "[]").length);
      document.getElementById("menu-student4").click();
      document.getElementById("student-name").value = STUDENTS_4[4];
      submit("student-form");
      return wait(200);
    });
    then(function () {
      o.push("ucuncu ad=" + UI.currentScreen + "/" + /2 farklı adla/.test(document.getElementById("student-error").textContent));
      document.getElementById("student-back").click();
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = P;
      submit("admin-form");
      return wait(200);
    });
    then(function () {
      document.getElementById("report-tab4").click();
      var b = [].filter.call(document.querySelectorAll("[data-devclear]"), function (x) { return x.getAttribute("data-devclear") === n4; })[0];
      var other = b && b.closest("td").querySelector(".dev-others");
      o.push("ayrica=" + !!(other && /^ayrıca: \S/.test(other.textContent)));
      document.getElementById("report-back").click();
      log("cihaz istemci: " + o.join(" "));
      srv.redis(["HDEL", "kk:cihaz-ad", SaveData.deviceId()]);
      SaveData.removeUser(n4, 4);
      Bulut._force(false);
    });
    return p;
  }
  // Müzeyyen Hoca girişi (30 can), öneri sekmesi, günlük süre sınırı
  function hocaTests() {
    var B = Birlestir, srv = window.__srv, o = [], p = Promise.resolve();
    function then(fn) { p = p.then(fn); }
    function call(body, ip) {
      return new Promise(function (ok) {
        var res = { setHeader: function () { }, end: function (t) { ok({ status: res.statusCode, body: JSON.parse(t) }); } };
        srv.handler({ method: "POST", headers: { "x-real-ip": ip || "h1" }, body: body }, res);
      });
    }
    function submit(form) { document.getElementById(form).dispatchEvent(new Event("submit", { cancelable: true })); }
    var day = Game._test.today(), st = STUDENTS[1];
    // Günlük süre birleştirme: aynı gün cihazlar toplanır, eski gün düşer
    var a = B.sanitize({ gun: { tarih: day, dev: { c1: 600 } } }), b = B.sanitize({ gun: { tarih: day, dev: { c2: 300, c1: 100 } } });
    var c = B.sanitize({ gun: { tarih: "2000-01-01", dev: { c3: 5000 } } });
    log("gunluk birlestir: " + B.playedOn(B.merge(a, b), day) + "/" + B.playedOn(B.merge(c, a), day) + "/" + B.playedOn(B.sanitize({ gun: { tarih: "<x>", dev: { c1: 9 } } }), day) + " (900/600/0)");

    then(function () { return call({ op: "hoca", pw: "yanlis" }); });
    then(function (r) { o.push("hoca yanlis=" + r.status); return call({ op: "hoca", pw: srv.hoca.toUpperCase() }); });
    then(function (r) { o.push("hoca=" + r.status); return call({ op: "hoca", pw: srv.password }, "h2"); });
    then(function (r) { o.push("ogretmen sifresiyle=" + r.status); return call({ op: "oneri", id: "5-yok", t: "merhaba" }); });
    then(function (r) { o.push("listedisi=" + r.status); return call({ op: "oneri", id: B.idFor(st, 5), t: "   " }); });
    then(function (r) { o.push("bos=" + r.status); return call({ op: "oneri", id: B.idFor(st, 5), lv: 3, t: "Daha çok bölüm olsun." }); });
    then(function (r) { o.push("oneri=" + r.status); return call({ op: "report", pw: srv.password }); });
    then(function (r) {
      o.push("raporda=" + r.body.oneriler.length + "/" + r.body.oneriler[0].lv);
      log("hoca sunucu: " + o.join(" ")); o = [];
      // İstemci
      Bulut._force(true);
      window.fetch = function (u, opt) {
        if (u !== "/api/kayit") return srv.fetch(u, opt);
        return call(JSON.parse(opt.body), "h9").then(function (x) { return { ok: x.status === 200, status: x.status, json: function () { return Promise.resolve(x.body); } }; });
      };
      // 5. sınıfta Hoca girişi yok: şifre satırı açılmaz, ad reddedilir
      document.getElementById("menu-student5").click();
      var n = document.getElementById("student-name");
      n.value = "müzeyyen hoca"; n.dispatchEvent(new Event("input"));
      var row5 = !document.getElementById("student-pass-row").classList.contains("hidden");
      submit("student-form");
      o.push("5. sinifta=" + row5 + "/" + UI.currentScreen + "/" + /kayıtlı bir/.test(document.getElementById("student-error").textContent));
      document.getElementById("student-back").click();
      document.getElementById("menu-student4").click();
      n.value = "müzeyyen hoca"; n.dispatchEvent(new Event("input"));
      o.push("sifre satiri=" + !document.getElementById("student-pass-row").classList.contains("hidden"));
      document.getElementById("student-pass").value = "yanlis";
      submit("student-form");
      return wait(200);
    });
    then(function () {
      o.push("yanlis=" + UI.currentScreen + "/" + /yanlış/.test(document.getElementById("student-error").textContent));
      document.getElementById("student-pass").value = srv.hoca;
      submit("student-form");
      return wait(200);
    });
    then(function () {
      o.push("giris=" + UI.currentScreen + "/" + /30 can/.test(document.getElementById("map-user").textContent));
      o.push("kilitli=" + document.querySelectorAll(".level-card.locked").length + "/" + document.querySelectorAll(".level-card").length);
      Telaffuz._force(false); // telaffuz aşaması speechTests'te; burada bayrak doğrudan açılsın
      localStorage.removeItem("kelimeKosusu.yenilik.4." + Birlestir.HOCA_NAME);
      Game.startLevel(0);
      o.push("yenilik=" + Game.state + "/" + document.querySelectorAll("#news-list li").length);
      Game.closeNews();
      var run = Game.run;
      o.push("sinif=" + Grades.current + " can=" + run.lives + "/" + /30/.test(document.getElementById("hud-lives").textContent));
      run.world.enemies = []; run.world.shots = [];
      Game._test.openFlag();
      o.push("oneri ekrani=" + Game.state + "/" + UI.currentScreen + "/" + /Musa Kaan ŞAHİN/.test(document.getElementById("screen-feedback").textContent));
      document.getElementById("feedback-text").value = "Bir. İki. Üç. Dört. Beş. Altı.";
      submit("feedback-form");
      o.push("alti cumle=" + Game.state + "/" + !document.getElementById("feedback-error").classList.contains("hidden"));
      document.getElementById("feedback-text").value = "Müzik daha hızlı olsun. Daha çok canavar olsun!";
      submit("feedback-form");
      o.push("gonderince=" + Game.state + "/" + run.allFound);
      return wait(200);
    });
    then(function () {
      o.push("sunucuda=" + srv.redis(["LRANGE", "kk:oneri", 0, 9]).length + "/" + Bulut.pendingFeedback());
      Game.pause(); document.getElementById("pause-exit").click();
      document.getElementById("menu-admin").click();
      document.getElementById("admin-pass").value = srv.password;
      submit("admin-form");
      return wait(200);
    });
    then(function () {
      document.getElementById("report-tabfb").click();
      var rows = document.querySelectorAll("#report-table tbody tr");
      o.push("rapor sekmesi=" + rows.length + "/" + rows[0].children[1].textContent + "/" + /canavar/.test(rows[0].textContent));
      document.getElementById("report-tab5").click();
      document.getElementById("report-back").click();
      log("hoca istemci: " + o.join(" ")); o = [];
      // Günlük süre: dolmuşsa giriş yok; azsa bölüm içinde çıkış
      Bulut._force(false);
      var d = SaveData.loadUser(st, 5); d.gun = { tarih: day, dev: { x1: CONFIG.DAILY_LIMIT } };
      SaveData.setUser(st, 5); SaveData.save(d); SaveData.setUser(null);
      document.getElementById("menu-student5").click();
      document.getElementById("student-name").value = st;
      submit("student-form");
      o.push("dolu giris=" + UI.currentScreen + "/" + /1,5 saat/.test(document.getElementById("student-error").textContent));
      d.gun = { tarih: day, dev: { x1: CONFIG.DAILY_LIMIT - 130 } };
      SaveData.setUser(st, 5); SaveData.save(d); SaveData.setUser(null);
      submit("student-form");
      o.push("harita=" + UI.currentScreen + "/" + /kalan: 3 dk/.test(document.getElementById("map-user").textContent));
      Game.startLevel(0); Game.run.world.enemies = []; Game.run.world.shots = [];
      step(60);
      o.push("uyari=" + /bitiyor/.test(Game.run.noticeText));
      for (var t = 0; t < 200 && Game.state === "playing"; t++) { Game.run.lives = 99; step(60); }
      o.push("bitince=" + Game.state + "/" + UI.currentScreen + "/" + /1,5 saat/.test(document.getElementById("student-error").textContent) + " saniye=" + t + " sayac=" + SaveData.playedToday(day, st, 5));
      SaveData.resetUser(st, 5);
      document.getElementById("student-back").click();
      log("gunluk sure: " + o.join(" "));
    });
    return p;
  }

  // Kelime Canavarı (4. sınıf dövüşü)
  function fightTests() {
    var o = [], I = window.Input, $ = function (id) { return document.getElementById(id); };
    function hidden(id) { return $(id).classList.contains("hidden"); }
    function login(g, name) {
      $("menu-student" + g).click();
      $("student-name").value = name;
      $("student-form").dispatchEvent(new Event("submit", { cancelable: true }));
    }
    function drop(token) {
      var F = Fight.state;
      F.drops.push({ token: token, x: F.p.x, y: F.p.y - 16, vx: 0, vy: 0, w: 60, h: 32, landed: true, life: 10, gone: false });
      step(1);
    }
    function shoot() {
      var F = Fight.state;
      F.shots.push({ text: "word", x: F.p.x, y: F.p.y - 40, vx: 0, vy: 0, g: 0, w: 60, h: 30, kind: "low", spin: 0 });
      step(1);
    }
    login(5, STUDENTS[0]);
    o.push("5. sinif buton=" + !hidden("map-fight-row"));
    $("map-back").click();
    login(4, STUDENTS_4[0]);
    o.push("4. sinif buton=" + !hidden("map-fight-row"));
    $("map-fight").click();
    o.push("secim=" + Game.state + "/" + document.querySelectorAll("#fightsel-grid .level-card").length);
    document.querySelectorAll("#fightsel-grid .level-card")[2].click();
    var F = Fight.state;
    o.push("dovus=" + Game.state + " can=" + F.p.lives + " yumruk butonu=" + !hidden("btn-punch") + " cumle=" + (F.sentences.length >= 3));
    Fight._calm();
    step(60);
    o.push("sakin=" + F.shots.length);
    // Yumruk: canavara yakınken can azalır, kelime düşer
    F.m.x = 700; F.p.x = 700 - 90; F.p.face = 1;
    // Düşen kelime rastgele hızla oyuncunun üstüne inebilir (toplanır: drops=0, yanlışsa can -1); oyuncu vuruştan sonra uzaklaşır
    I.punchPressed = true; step(1); F.p.x = 200; step(60);
    o.push("yumruk=" + (Fight.MONSTER_HP - F.m.hp) + "/" + F.drops.length);
    // Uzaktan yumruk boşa gider
    F.drops = []; F.p.x = 200; var hp0 = F.m.hp;
    I.punchPressed = true; step(30);
    o.push("uzak=" + (hp0 - F.m.hp));
    // Doğru kelime cümleyi ilerletir, yanlış kelime can götürür
    var c = F.sentences[F.sIndex % F.sentences.length];
    drop(c.tokens[0]);
    o.push("dogru=" + F.built + " can=" + F.p.lives);
    drop("zzz");
    o.push("yanlis=" + F.built + " can=" + F.p.lives);
    step(90);
    shoot();
    o.push("carpan=" + F.p.lives);
    step(90);
    // Cümleleri bitir: her cümle canavarı zayıflatır
    var guard = 0, before = F.m.hp;
    while (!F.over && guard++ < 40) {
      c = F.sentences[F.sIndex % F.sentences.length];
      var s0 = F.sIndex;
      drop(c.tokens[F.built]);
      if (F.sIndex !== s0 && !F.over && F.sIndex === 1) o.push("cumle=" + (before - F.m.hp) + "/" + F.learned.length);
    }
    o.push("kazandi=" + F.over);
    step(140);
    o.push("son=" + Game.state + "/" + UI.currentScreen + "/" + /yendin/.test($("end-title").textContent) + " kelime=" + $("end-words").children.length + " buton=" + hidden("btn-punch"));
    // Tekrar, duraklat, devam, haritaya dönüş
    $("end-retry").click();
    o.push("tekrar=" + Game.state + "/" + (Fight.state.m.hp === Fight.MONSTER_HP));
    Game.pause();
    o.push("duraklat=" + Game.state + "/" + UI.currentScreen);
    $("pause-resume").click();
    o.push("devam=" + Game.state);
    // Kaybetme
    Fight._calm(); Fight.state.p.lives = 1; Fight.state.p.invuln = 0;
    shoot(); step(140);
    o.push("kaybetti=" + Game.state + "/" + UI.currentScreen + "/" + /canavar/i.test($("over-title").textContent));
    $("over-map").click();
    o.push("harita=" + Game.state + " yumruk butonu=" + hidden("btn-punch"));
    $("map-back").click();
    log("kelime canavari: " + o.join(" "));
  }

  // Söz zincirlerinin ilerlemesi için n mikro görev bekler
  function wait(n) { var q = Promise.resolve(); for (var i = 0; i < n; i++) q = q.then(function () { }); return q; }

  // Sahte speechSynthesis: okunanlar "metin@hız" olarak spoken'a yazılır; endSpeech() bekleyen okumaları bitirir
  var spoken = [], speakPend = [], realSS = null, realUtt = null, realSound = true;
  function endSpeech() { var q = speakPend; speakPend = []; q.forEach(function (u) { if (u.onend) u.onend({}); }); }
  function fakeSpeech(on) {
    if (on) {
      realSS = Object.getOwnPropertyDescriptor(window, "speechSynthesis"); realUtt = window.SpeechSynthesisUtterance; realSound = Sound.enabled;
      spoken = []; speakPend = [];
      var ss = { speaking: false, getVoices: function () { return []; },
        speak: function (u) { spoken.push(u.text + "@" + u.rate); speakPend.push(u); },
        cancel: function () { var q = speakPend; speakPend = []; q.forEach(function (u) { if (u.onerror) u.onerror({ error: "canceled" }); }); } };
      Object.defineProperty(window, "speechSynthesis", { value: ss, configurable: true, writable: true });
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Sound.enabled = true;
    } else {
      if (realSS) Object.defineProperty(window, "speechSynthesis", realSS); else delete window.speechSynthesis;
      window.SpeechSynthesisUtterance = realUtt; Sound.enabled = realSound;
    }
  }

  // Okuma desteği: telaffuz öncesi normal + yavaş okuma, okurken mikrofon açılmaz, 🔊 / 🐢 düğmeleri,
  // HUD hedef kutusuna dokununca okuma, ses kapalıyken ve speechSynthesis yokken sessizlik
  function readTests() {
    function $(id) { return document.getElementById(id); }
    var o = [], started = 0;
    function Fake() { this.start = function () { started++; }; this.abort = function () { }; }
    fakeSpeech(true);
    Grades.set(4);
    Telaffuz._force(true, Fake);
    Game.startLevel(0);
    var run = Game.run; run.world.enemies = []; run.world.shots = [];
    run.phase = 2; run.sIndex = run.sentences.length; run.timeLeft = 100; Game._test.openFlag();
    for (var f = 0; f < 200 && Game.state === "playing"; f++) step(1);
    var w = run.speech.words[0].en;
    o.push("once=" + (spoken.join(",") === w + "@0.9," + w + "@0.6"));
    $("speech-mic").click();
    o.push("okurken mikrofon=" + started + "/" + $("speech-mic").disabled);
    endSpeech();
    o.push("okuma bitince=" + started + "/" + run.speech.busy);
    Telaffuz.abort();
    o.push("dugmeler=" + !!($("speech-hear") && $("speech-slow")));
    return wait(12).then(function () {
      spoken = [];
      $("speech-slow").click(); $("speech-hear").click(); endSpeech();
      o.push("yavas/normal=" + spoken.join(",").replace(new RegExp(w, "g"), "W"));
      $("speech-map").click();
      // HUD hedef kutusu (5. sınıf, Kelime Eşleştirme)
      Grades.set(5); Telaffuz._force(false);
      Game.startLevel(0);
      var r = Game.run; r.world.enemies = []; r.world.shots = []; step(3); r.noticeTimer = 0; r.hintTimer = 0; step(2);
      var box = $("hud-target"), q = r.targets[r.qIndex], want = r.dir === "tr2en" ? q.tr : q.en;
      o.push("hedef=" + box.classList.contains("speakable") + "/" + !!box.querySelector(".t-speak") + " dokunma=" + getComputedStyle(box).pointerEvents + "/" + getComputedStyle($("hud")).pointerEvents);
      spoken = []; box.click();
      o.push("tik=" + (spoken.length === 1 && spoken[0].indexOf(want + "@") === 0));
      Game._test.setupPhase(1); r.noticeTimer = 0; r.hintTimer = 0; step(2); spoken = []; box.click();
      o.push("bosluk=" + (spoken.length === 1 && spoken[0].indexOf("...") >= 0 && spoken[0].indexOf("___") < 0));
      r.hintText = "deneme ipucu"; r.hintTimer = 2; step(1); spoken = []; box.click();
      o.push("ipucu=" + box.classList.contains("speakable") + "/" + spoken.length);
      r.hintTimer = 0; r.phase = 0; step(2);
      // Ses kapalı: okuma yok, simge yok
      Sound.enabled = false; spoken = [];
      UI.showHUD(true, r.color); step(2); box.click();
      o.push("ses kapali=" + spoken.length + "/" + box.classList.contains("speakable"));
      Grades.set(4); Telaffuz._force(true, Fake); started = 0;
      Game.startLevel(1); run = Game.run; run.world.enemies = []; run.world.shots = [];
      run.phase = 2; run.sIndex = run.sentences.length; Game._test.openFlag();
      for (f = 0; f < 200 && Game.state === "playing"; f++) step(1);
      $("speech-mic").click();
      o.push("ses kapali telaffuz=" + spoken.length + "/" + started);
      Telaffuz.abort(); $("speech-map").click();
      // speechSynthesis yok: hata yok
      Sound.enabled = true;
      Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true, writable: true });
      var hata = 0;
      try { Sound.speak("apple"); Sound.speakSeq([{ text: "a" }, { text: "b", rate: 0.6 }], function () { hata--; }); hata++; } catch (e) { hata = 99; }
      o.push("yok=" + Sound.canSpeak() + "/" + hata);
      fakeSpeech(false); Telaffuz._force(null, null); Grades.set(5);
      log("okuma destegi: " + o.join(" "));
      return wait(12);
    });
  }

  // Konuşma kartında dinleyerek seçip bitirir (mikrofon yoksa)
  function talkByPick() {
    for (var k = 0; k < 10 && Game.state === "talk"; k++) {
      var t = Game.run.talk;
      if (t.mode !== "listen") document.getElementById("talk-nomic").click();
      var it = t.items[t.i], j = t.options.findIndex(function (x) { return it.say.indexOf(x) >= 0; });
      if (j >= 0) document.querySelectorAll("#talk-options [data-pick]")[j].click();
      step(90);
    }
  }

  // Telaffuz: kelime seçimi, karşılaştırma, sahte tanıyıcıyla bütün akış
  function speechTests() {
    var o = [], bad = [], few = 99;
    fakeSpeech(true); // okuma bitmeden mikrofon açılmaz: mic() okumayı bitirir
    Grades.set(4);
    Telaffuz._force(null);
    log("telaffuz ayari: " + (Telaffuz.enabled === CONFIG.SPEECH_STAGE));
    THEMES.forEach(function (t) {
      var el = t.words.filter(Telaffuz.eligible);
      few = Math.min(few, el.length);
      el.forEach(function (w) {
        if (!Telaffuz.match(w.en, [w.en]) || !Telaffuz.match(w.en, ["it is a " + w.en.toUpperCase() + "."])) bad.push("eslesmedi " + w.en);
        t.words.forEach(function (x) { if (x !== w && Telaffuz.match(w.en, [x.en])) bad.push(x.en + " yerine gecti: " + w.en); });
      });
    });
    log((bad.length ? "HATA telaffuz: " + bad.join(" | ") : "telaffuz kelime: ok en az " + few));
    var M = Telaffuz.match;
    log("eslesme: " + [M("thirty", ["30"]), M("pencil case", ["pencilcase"]), M("yoghurt", ["yogurt"]), M("moustache", ["mustache"]), M("coloring", ["colouring"]), M("window", ["widow", "window"]), M("teacher", ["teachers"])].join(",") +
      " / " + [M("window", ["widow"]), M("thirty", ["13"]), M("pencil", ["pen"]), M("door", [""]), M("door", []), M("apple", ["I like to eat a big red apple with my friends"]), M("winter", ["water"])].join(","));
    var next = [], started = 0, live = null;
    function Fake() {
      var self = this;
      this.start = function () {
        started++; live = self;
        var r = next.shift();
        if (r === "wait") return;
        Promise.resolve().then(function () {
          if (r === "nospeech" || r === "not-allowed" || r === "network") self.onerror && self.onerror({ error: r });
          else if (self.onresult) { var l = r.map(function (x) { return { transcript: x }; }); self.onresult({ results: [l] }); }
        });
      };
      this.abort = function () { };
    }
    Telaffuz._force(true, Fake);
    function $(id) { return document.getElementById(id); }
    function mic(r) { next = [r]; $("speech-mic").click(); endSpeech(); return wait(12); }
    // Konuşma aşaması (telaffuzdan sonra): doğru cevaplarla bitirir (talkTests ayrıca sınar)
    function talkByMic() {
      if (Game.state !== "talk") return Promise.resolve();
      var t = Game.run.talk, it = t.items[t.i];
      next = [[it.say[0]]]; $("talk-mic").click(); endSpeech();
      return wait(12).then(function () { step(90); return talkByMic(); });
    }
    function begin(i) {
      Game.startLevel(i);
      var run = Game.run; run.world.enemies = []; run.world.shots = [];
      run.phase = 2; run.sIndex = run.sentences.length;
      run.timeLeft = 100; Game._test.openFlag();
      var f; for (f = 0; f < 200 && Game.state === "playing"; f++) step(1);
      return run;
    }
    var run, p = Promise.resolve(), w0, sc;
    function then(fn) { p = p.then(fn); }
    then(function () {
      run = begin(0); sc = run.score;
      o.push(Game.state + "/" + UI.currentScreen + " sure=" + (run.timeLeft === 100) + " kilitli=" + (!run.allFound && !run.world.flag.open) + " kelime=" + run.speech.words.length);
      w0 = run.speech.words[0].en;
      return mic(["bambaska bir sey"]);
    });
    then(function () { o.push("yanlis=" + run.speech.i + "/" + run.speech.wrong + " can=" + (run.lives === (run.level.lives || CONFIG.LIVES)) + " hata=" + run.errors + " duyulan=" + /bambaska/.test($("speech-msg").textContent)); return mic("nospeech"); });
    then(function () { o.push("sessiz=" + run.speech.wrong + " teklif=" + !$("speech-offer").classList.contains("hidden")); $("speech-nomic").click(); o.push("teklifsiz gecilemez=" + (run.speech.mode === "mic")); return mic(["the " + w0]); });
    then(function () { o.push("dogru=" + run.speech.i + " puan=" + (run.score - sc)); w0 = run.speech.words[1].en; return mic(["x"]); });
    [1, 2, 3].forEach(function () { then(function () { return mic(["x"]); }); });
    then(function () { o.push("dortte ayni=" + (run.speech.words[1].en === w0)); return mic(["x"]); });
    then(function () { o.push("beste degisti=" + (run.speech.words[1].en !== w0 && run.speech.wrong === 0)); return mic([run.speech.words[1].en]); });
    then(function () {
      o.push("bitti=" + Game.state + "/" + run.allFound + "/" + run.world.flag.open);
      log("telaffuz akis: " + o.join(" ")); o = [];
      return talkByMic();
    });
    then(function () {
      o.push("konusmadan sonra=" + Game.state + "/" + run.allFound + "/" + run.world.flag.open);
      var pl = run.world.player; pl.x = run.world.flag.x - T * 4; pl.y = run.world.flag.baseY - pl.h;
      for (var f = 0; f < 700 && Game.state === "playing"; f++) { I.right = !run.world.entering; step(1); }
      I.reset();
      o.push("son=" + Game.state + " kayit=" + SaveData.load().say["1"]);
      // 12. bölüm: kelime sayısı level.speechCount (haritadaki sıraya göre), havuz yetmezse havuz kadar
      run = begin(idx4(12)); o.push("ileri bolumde kelime=" + run.speech.words.length + "/" + Math.min(run.level.speechCount, run.speech.words.length + run.speech.spare.length));
      return mic("not-allowed");
    });
    then(function () { o.push("izinsiz teklif=" + !$("speech-offer").classList.contains("hidden")); $("speech-nomic").click(); o.push("dinleme=" + run.speech.mode + "/" + document.querySelectorAll("#speech-options [data-pick]").length + " gizli=" + ($("speech-word").textContent.indexOf(run.speech.words[0].en) < 0)); });
    then(function () {
      var bad = run.speech.options.findIndex(function (x) { return x !== run.speech.words[0]; });
      document.querySelectorAll("#speech-options [data-pick]")[bad].click();
      o.push("yanlis secim=" + run.speech.i + " can=" + (run.lives === (run.level.lives || CONFIG.LIVES)));
      for (var k = 0; k < 20 && Game.state === "speech"; k++) document.querySelectorAll("#speech-options [data-pick]")[run.speech.options.indexOf(run.speech.words[run.speech.i])].click();
      talkByPick();
      o.push("gecti=" + run.allFound + "/" + run.speech.skipped);
      var pl = run.world.player; pl.x = run.world.flag.x - T * 4; pl.y = run.world.flag.baseY - pl.h;
      for (var f = 0; f < 700 && Game.state === "playing"; f++) { I.right = !run.world.entering; step(1); }
      I.reset();
      o.push("kayit=" + SaveData.load().say["12"]);
      run = begin(2);
      next = ["wait"]; $("speech-mic").click(); endSpeech();
      o.push("dinlerken=" + $("speech-mic").disabled);
      $("speech-map").click();
      return wait(12);
    });
    then(function () {
      o.push("haritaya cikis=" + (Game.state !== "speech"));
      Grades.set(5); Game.startLevel(0); Game._test.openFlag();
      o.push("5. sinif=" + !!Game.run.speech + "/" + Game.run.allFound);
      Telaffuz._force(null, null);
      fakeSpeech(false);
      log("telaffuz kayit: " + o.join(" "));
      SaveData.reset();
    });
    return p;
  }

  // Konuşma aşaması (4. sınıf, data/konusma4.js): içerik tutarlılığı, cümle karşılaştırma,
  // sahte tanıyıcı ve sahte speechSynthesis ile akış, dinleyerek seçme, kayıt ve birleştirme
  function talkTests() {
    function $(id) { return document.getElementById(id); }
    var K = window.KONUSMA_4 || {}, TF = Telaffuz, MS = TF.matchSentence, bad = [], nq = 0, few = 99;
    Grades.set(4);
    THEMES.forEach(function (t) { few = Math.min(few, (K[t.id] || []).length); });
    Object.keys(K).forEach(function (id) {
      if (!THEMES.some(function (t) { return t.id === id; })) bad.push("fazla unite " + id);
      K[id].forEach(function (q, qi) {
        var at = id + "#" + (qi + 1) + " ", xs = q.x && q.x.length ? q.x : [null];
        nq++;
        var slot = [q.q].concat(q.say, q.ok).some(function (a) { return a.indexOf("{x}") >= 0; });
        if (slot && xs[0] === null) bad.push(at + "x yok");
        if (q.tr.indexOf("{x}") >= 0 && (!q.xTr || q.xTr.length !== xs.length)) bad.push(at + "xTr");
        if (!q.wrong || q.wrong.length < 3) bad.push(at + "celdirici az");
        q.ok.forEach(function (p) { if (/[^a-z ]/.test(p.split("{x}").join(""))) bad.push(at + "kalip bicimi: " + p); });
        xs.forEach(function (x) {
          q.say.forEach(function (a) { if (!MS(q, x, [TF.fill(a, x)])) bad.push(at + "cevap tutmadi: " + TF.fill(a, x)); });
          q.wrong.forEach(function (a) { if (MS(q, x, [TF.fill(a, x)])) bad.push(at + "celdirici tuttu: " + a + " / " + x); });
          q.ok.forEach(function (p) { if (!MS(q, x, [TF.fill(p, x)])) bad.push(at + "kalip tutmadi: " + p + " / " + x); });
          if (x && MS(q, x, [x])) bad.push(at + "tek basina x: " + x);
          var shown = [TF.fill(q.q, x)].concat(q.say.map(function (a) { return TF.fill(a, x); })).join(" ");
          if (/\ba [aeiou]/i.test(shown)) bad.push(at + "a/an: " + shown);
        });
      });
    });
    log(bad.length ? "HATA konusma icerik: " + bad.slice(0, 12).join(" | ") : "konusma icerik: ok unite=" + Object.keys(K).length + " soru=" + nq + " en az=" + few);
    var A = { ok: ["yes i can", "no i cannot"], xAny: false };
    var J = { x: ["Japan", "Germany"], ok: ["i am from {x}"], xAny: true };
    var Y = { x: ["Japan", "Germany"], ok: ["yes i am from {x}"], xAny: false };
    var C7 = { x: ["seven o'clock", "eight o'clock"], ok: ["it is {x}"], xAny: false };
    var F = { ok: ["he works on a farm"], xAny: false };
    log("konusma eslesme: " + [MS(A, null, ["Yes, I can."]), MS(A, null, ["no I can't"]), MS(A, null, ["No, I can not."]), MS(A, null, ["well yes I can swim fast"]),
      MS(J, "Germany", ["I'm from Japan"]), MS(Y, "Japan", ["yes im from japan"]), MS(C7, "seven o'clock", ["it's 7 o'clock"]), MS(C7, "seven o'clock", ["It is 7:00."]),
      MS(F, null, ["he work on a farm"]), MS(A, null, ["xyz", "yes i can"])].join(",") + " / " +
      [MS(A, null, ["yes"]), MS(J, "Japan", ["Japan"]), MS(A, null, ["yes I can do it right now"]), MS(C7, "seven o'clock", ["it's 8 o'clock"]),
      MS(A, null, ["yes I can not"]), MS(A, null, ["I can yes"]), MS(Y, "Japan", ["yes I am from Germany"]), MS(A, null, []),
      MS(A, null, ["a", "b", "c", "d", "e", "yes i can"]), MS({ ok: ["yes i am"] }, null, ["yes I'm not"])].join(","));
    log("konusma normal: " + [TF.normalize("It's 7 o'clock!"), TF.normalize("I can't, I'm OK"), TF.normalize("She's an actress"), TF.normalize("What's 12 o clock?")].join("|") +
      " a/an: " + [TF.fill("She is a {x}.", "actress"), TF.fill("I have a {x}.", "cup"), TF.fill("A {x}", "orange")].join("|"));

    var next = [], started = 0;
    function Fake() {
      var self = this;
      this.start = function () {
        started++;
        var r = next.shift();
        if (r === "wait") return;
        Promise.resolve().then(function () {
          if (r === "nospeech" || r === "not-allowed" || r === "network") self.onerror && self.onerror({ error: r });
          else if (self.onresult) self.onresult({ results: [r.map(function (x) { return { transcript: x }; })] });
        });
      };
      this.abort = function () { };
    }
    fakeSpeech(true);
    Telaffuz._force(true, Fake);
    function mic(id, r) { next = [r]; $(id).click(); endSpeech(); return wait(12); }
    function begin(i) {
      Game.startLevel(i);
      var r = Game.run; r.world.enemies = []; r.world.shots = [];
      r.phase = 2; r.sIndex = r.sentences.length; r.timeLeft = 100; Game._test.openFlag();
      for (var f = 0; f < 200 && Game.state === "playing"; f++) step(1);
      return r;
    }
    function speechDone() {
      if (Game.state !== "speech") return Promise.resolve();
      var s = Game.run.speech;
      return mic("speech-mic", [s.words[s.i].en]).then(speechDone);
    }
    function toSchool() {
      var pl = run.world.player; pl.x = run.world.flag.x - T * 4; pl.y = run.world.flag.baseY - pl.h;
      for (var f = 0; f < 700 && Game.state === "playing"; f++) { I.right = !run.world.entering; step(1); }
      I.reset();
    }
    function mood() { return ($("talk-monster").getAttribute("class") || "").replace("talk-monster mood-", ""); }
    var run, o = [], p = Promise.resolve(), sc, lv0, t0;
    function then(fn) { p = p.then(fn); }
    then(function () { run = begin(0); return speechDone(); });
    then(function () {
      var t = run.talk;
      o.push("durum=" + Game.state + "/" + UI.currentScreen + " kilitli=" + (!run.allFound && !run.world.flag.open) + " soru=" + (t && t.items.length) + "/" + run.level.talkCount);
      o.push("okudu=" + (spoken.indexOf(t.items[0].q + "@0.9") >= 0) + "/" + mood());
      sc = run.score; lv0 = run.lives; t0 = run.timeLeft;
      started = 0; next = [["bambaska bir sey"]]; $("talk-mic").click();
      o.push("okurken mikrofon=" + started + "/" + $("talk-mic").disabled);
      step(30);
      o.push("sure durdu=" + (run.timeLeft === t0));
      endSpeech();
      return wait(12);
    });
    then(function () {
      var t = run.talk, it = t.items[0], msg = $("talk-msg").textContent;
      o.push("dinledi=" + started + " yanlis=" + t.i + "/" + t.wrong + " can=" + (run.lives === lv0) + " hata=" + run.errors + " puan=" + (run.score - sc) +
        " duyulan=" + /bambaska/.test(msg) + " ipucu=" + (/Şöyle diyebilirsin: /.test(msg) && it.say.some(function (a) { return spoken.indexOf(a + "@0.8") >= 0; })));
      endSpeech();
      o.push("uzgun=" + mood());
      return mic("talk-mic", "nospeech");
    });
    then(function () {
      o.push("sessiz=" + run.talk.wrong + "/" + run.talk.silent);
      var it = run.talk.items[0];
      return mic("talk-mic", ["xx", "um " + it.say[it.say.length - 1]]);
    });
    then(function () {
      o.push("dogru=" + (run.score - sc) + " sevindi=" + mood() + " hemen acilmaz=" + run.allFound);
      step(90);
      o.push("bitti=" + Game.state + "/" + run.allFound + "/" + run.world.flag.open);
      toSchool();
      o.push("son=" + Game.state + " kayit=" + SaveData.load().konus[String(run.level.id)]);
      log("konusma akis: " + o.join(" ")); o = [];
      run = begin(20); return speechDone();
    });
    then(function () {
      o.push("ileri=" + Game.state + " soru=" + run.talk.items.length + "/" + run.level.talkCount);
      return mic("talk-mic", "not-allowed");
    });
    then(function () {
      o.push("izinsiz teklif=" + !$("talk-offer").classList.contains("hidden"));
      $("talk-nomic").click();
      var t = run.talk, box = $("talk-options"), it = t.items[0];
      o.push("dinleme=" + t.mode + "/" + box.querySelectorAll("[data-pick]").length + "/" + box.querySelectorAll("[data-say]").length + " mikrofon gizli=" + $("talk-mic").classList.contains("hidden"));
      box.querySelectorAll("[data-pick]")[t.options.findIndex(function (x) { return it.say.indexOf(x) < 0; })].click();
      o.push("yanlis secim=" + t.i + " can=" + (run.lives === (run.level.lives || CONFIG.LIVES)) + " hata=" + run.errors);
      endSpeech(); spoken = [];
      box.querySelectorAll("[data-say]")[1].click();
      o.push("secenek okundu=" + (spoken[0] === t.options[1] + "@0.9"));
      endSpeech();
      var four = 0, acc = 0, yn = 0;
      for (var k = 0; k < 10 && Game.state === "talk"; k++) {
        it = t.items[t.i];
        var good = t.options.filter(function (x) { return it.say.indexOf(x) >= 0; });
        if (t.options.length === 4 && good.length === it.say.length) four++;
        var pick = it.say[(k + 1) % it.say.length]; // evet/hayır sorusunda ikinci doğru cevap da kabul
        if (it.say.length === 2) yn++;
        box.querySelectorAll("[data-pick]")[t.options.indexOf(pick)].click();
        if (t.mood === "happy") acc++;
        step(90);
      }
      o.push("secenek=" + four + "/" + t.items.length + " kabul=" + acc + "/" + t.items.length + " evet-hayir=" + (yn > 0) + " gecti=" + run.allFound + "/" + t.skipped);
      toSchool();
      o.push("kayit=" + SaveData.load().konus[String(run.level.id)]);
      SaveData.setTalk(30, 1); SaveData.setTalk(30, 2); SaveData.setTalk(30, 1);
      o.push("en iyisi=" + SaveData.load().konus["30"]);
      run = begin(1); return speechDone();
    });
    then(function () {
      next = ["wait"]; $("talk-mic").click(); endSpeech();
      o.push("dinlerken=" + $("talk-mic").disabled);
      $("talk-map").click();
      return wait(12);
    });
    then(function () {
      o.push("haritaya=" + Game.state);
      Grades.set(5); Game.startLevel(0); Game._test.openFlag();
      o.push("5. sinif=" + !!Game.run.talk + "/" + Game.run.allFound);
      var B = Birlestir, m = B.merge({ konus: { 1: 1, 2: 2 } }, { konus: { 1: 2, 3: 1 } });
      o.push("birlestir=" + JSON.stringify(m.konus) + " sinir=" + JSON.stringify(B.sanitize({ konus: { 1: 7, 99: 1, x: 2, 2: -3 } }).konus) + " eski=" + JSON.stringify(B.sanitize({ unlocked: 2 }).konus));
      Telaffuz._force(null, null);
      fakeSpeech(false);
      log("konusma kayit: " + o.join(" "));
      SaveData.reset();
    });
    return p;
  }

  // Sunucu (api/kayit.js) konuşma kaydını korur ve sınırlar. Sonda çalışır: öbür sunucu testlerinin kayıt sayısını bozmasın.
  function talkServerTest() {
    var srv = window.__srv, id = Birlestir.idFor(STUDENTS_4[STUDENTS_4.length - 1], 4);
    function call(data) {
      return new Promise(function (ok) {
        var res = { setHeader: function () { }, end: function (t) { ok({ status: res.statusCode, body: JSON.parse(t) }); } };
        srv.handler({ method: "POST", headers: { "x-real-ip": "k1" }, body: { op: "sync", id: id, data: data } }, res);
      });
    }
    // Önceki testler kaydı sıfırlamış olabilir: sunucudaki epoch ile gönderilir
    return call({}).then(function (r) {
      return call({ epoch: r.body.data.epoch, unlocked: 2, konus: { 3: 2, 4: 1, 77: 2, 5: 9 } });
    }).then(function (r) { return call({ epoch: r.body.data.epoch, konus: { 3: 1, 4: 2 } }); })
      .then(function (r) { log("konusma sunucu: " + r.status + " " + JSON.stringify(r.body.data && r.body.data.konus)); });
  }

  // Yenilikler kartı: öğrenci bölüme girince oyun içinde açılır, oyun durur; Tamam öğrenci başına saklar,
  // aynı öğrenciye yeniden açılmaz; başka öğrenciye ve daha yeni yenilikte açılır; sinif süzgeci; haritada kutu yok
  function newsTests() {
    function $(id) { return document.getElementById(id); }
    function say() { return document.querySelectorAll("#news-list li").length; }
    function gir(g, name) {
      $("menu-student" + g).click();
      $("student-name").value = name;
      $("student-form").dispatchEvent(new Event("submit", { cancelable: true }));
      return UI.currentScreen;
    }
    var o = [], eski = window.YENILIKLER, a = STUDENTS[0], b = STUDENTS[1];
    var ka = "kelimeKosusu.yenilik.5." + a, kb = "kelimeKosusu.yenilik.5." + b;
    var sa = localStorage.getItem(ka), sb = localStorage.getItem(kb);
    var top = eski.reduce(function (m, n) { return Math.max(m, n.id); }, 0);
    var idler = {}; eski.forEach(function (n) { idler[n.id] = 1; });
    o.push("veri=" + eski.length + "/" + (Object.keys(idler).length === eski.length) + "/" +
      eski.every(function (n) { return n.metin && /^\d{4}-\d\d-\d\d$/.test(n.tarih); }));
    localStorage.removeItem(ka); localStorage.removeItem(kb);
    o.push("harita=" + gir(5, a) + "/" + !$("screen-map").querySelector(".news-list, .news-box"));
    Game.startLevel(0);
    var t0 = Game.run.timeLeft;
    for (var i = 0; i < 30; i++) { window.__u(1 / 60); Input.endFrame(); }
    o.push("bolumde=" + Game.state + "/" + UI.currentScreen + "/" + say() + " sure durdu=" + (Game.run.timeLeft === t0));
    $("news-close").click();
    // 5. sınıf öğrencisi yalnız kendi sınıfına açık yenilikleri görür (sinif süzgeci)
    var top5 = eski.filter(function (n) { return !n.sinif || n.sinif.indexOf(5) >= 0; })
      .reduce(function (m, n) { return Math.max(m, n.id); }, 0);
    o.push("tamam=" + Game.state + "/" + UI.currentScreen + "/" + (localStorage.getItem(ka) === String(top5)));
    Game.startLevel(1); o.push("tekrar=" + Game.state);
    gir(5, b); Game.startLevel(0); o.push("baska=" + Game.state);
    Game.closeNews();
    window.YENILIKLER = eski.concat([{ id: top + 1, tarih: "2026-01-01", metin: "deneme" }, { id: top + 2, tarih: "2026-01-01", sinif: [4], metin: "dort" }]);
    gir(5, a); Game.startLevel(0);
    o.push("yeni=" + Game.state + "/" + say() + "/" + !/dort/.test($("news-list").textContent));
    Game.closeNews();
    window.YENILIKLER = eski;
    [[ka, sa], [kb, sb]].forEach(function (k) { if (k[1] === null) localStorage.removeItem(k[0]); else localStorage.setItem(k[0], k[1]); });
    log("yenilikler: " + o.join(" "));
  }

  // Dik telefonda yatay döndürme
  function screenTests() {
    var iw = window.innerWidth, ih = window.innerHeight, o = [];
    function size(a, b) {
      Object.defineProperty(window, "innerWidth", { value: a, configurable: true, writable: true });
      Object.defineProperty(window, "innerHeight", { value: b, configurable: true, writable: true });
    }
    size(390, 844);
    Ekran.force(true); UI.showMenu();
    o.push("menu=" + Ekran.rotated + " " + Ekran.width + "x" + Ekran.height + " olcek=" + Engine.scale.toFixed(3));
    var q = Engine.toLogical(195, 422);
    o.push("orta=" + Math.round(q.x) + "," + Math.round(q.y));
    UI.showLogin("student"); o.push("giris=" + Ekran.rotated);
    UI.showLogin("admin"); o.push("ogretmen=" + Ekran.rotated);
    UI.showMenu(); o.push("donus=" + Ekran.rotated);
    Ekran.force(false); o.push("bilgisayar=" + Ekran.rotated);
    size(iw, ih);
    Ekran.force(null);
    log("ekran: " + o.join(" "));
  }

  // Ateş atan canavarlar (yalnız 4. sınıf, js/ates.js)
  function fireTests() {
    function shooters(w) { return w.enemies.filter(function (e) { return e.shooter; }).length; }
    var o = [], has = 0, first = 0, f, c, r, q;
    Grades.set(4);
    LEVELS.forEach(function (lv, i) { Game.startLevel(i); var k = shooters(Game.run.world); if (k > 0) has++; if (i === 0) first = k; });
    o.push("4. sinif=" + has + "/" + LEVELS.length + " ilk bolum=" + first);

    // 1. bölümde düz bir yer: oyuncu c sütununda, ateşçi 4 karo sağında
    Game.startLevel(0);
    var w = Game.run.world, p = w.player, spot = null;
    clean(w); w.spikes = [];
    for (r = w.baseRow; r < w.rows && !spot; r++) for (c = 2; c < w.cols - 8 && !spot; c++) {
      var ok = true;
      for (q = 0; q <= 5; q++) if (!w.isFullSolid(c + q, r) || w.isSolid(c + q, r - 1) || w.isSolid(c + q, r - 2) || w.isOneWayTile(c + q, r - 1)) ok = false;
      if (ok) spot = [c, r];
    }
    if (!spot) { log("HATA ates: duz yer yok"); return; }
    var shoots = 0, so = Sound.shoot;
    Sound.shoot = function () { shoots++; };
    function put() { p.x = spot[0] * T + (T - p.w) / 2; p.y = spot[1] * T - p.h; p.vx = p.vy = 0; p.hurt = false; I.reset(); }
    put(); p.invuln = 0;
    var en = new Entities.Enemy((spot[0] + 4) * T + 5, spot[1] * T - 26);
    en.speed = 0; Ates.makeShooter(en, 0.1); en.fireCd = 0.1;
    w.enemies = [en]; w.snapCamera();
    var warned = false, most = 0, dirOk = null;
    for (f = 0; f < 60; f++) { // ~1 sn: parlar ve atar, ateş henüz varmaz
      w.update(DT);
      if (en.fireWarn > 0) warned = true;
      most = Math.max(most, w.shots.length);
      if (w.shots.length && dirOk === null) dirOk = w.shots[0].vx < 0; // oyuncu solda
    }
    for (f = 0; f < 120 && !p.hurt; f++) w.update(DT);
    o.push("parlama=" + warned + " atis=" + most + " yon=" + dirOk + " ses=" + shoots + " hasar=" + p.hurt);

    // korunurken (invuln > 0) değen ateş can aldırmaz ama söner
    put(); p.invuln = 99; w.shots = []; en.fireCd = 0.1; en.fireWarn = 0; en.x = (spot[0] + 4) * T + 5; en.y = spot[1] * T - 26;
    var minX = 1e9, fired = false;
    for (f = 0; f < 150; f++) { w.update(DT); w.shots.forEach(function (s) { fired = true; minX = Math.min(minX, s.x); }); }
    o.push("korumali=" + p.hurt + "/" + (fired && minX > p.x - 20 && w.shots.length === 0));

    // duvara giden ateş söner
    var rows = [];
    for (r = 0; r < 15; r++) rows.push("....................");
    rows[14] = rows[13] = "####################";
    rows[10] = rows[11] = rows[12] = ".........#..........";
    rows[12] = ".P.......#..........";
    var w2 = World.fromLevel({ map: rows }), s = new Ates.Shot(5 * T, 12 * T + 20, 1), maxX = 0;
    w2.shots = [s];
    for (f = 0; f < 120; f++) { w2.update(DT); w2.shots.forEach(function (x) { maxX = Math.max(maxX, x.x + x.w); }); }
    o.push("duvar=" + (w2.shots.length === 0) + "/" + (maxX <= 9 * T + 2));
    Sound.shoot = so;

    // 5. sınıfta ateşçi yok
    Grades.set(5);
    var n5 = 0;
    LEVELS.forEach(function (lv, i) { Game.startLevel(i); n5 += shooters(Game.run.world); });
    o.push("5. sinif=" + n5);
    Grades.set(4);
    // dost canavarlar ateş atmaz
    var wf = World.fromLevel(LEVELS[0]), wn = World.fromLevel(LEVELS[0]);
    wf.populateMonsters(10, { friendly: true, speed: 1 });
    wn.populateMonsters(10, { friendly: false, speed: 1 });
    o.push("dost=" + shooters(wf) + "/" + shooters(wn));
    log("ates: " + o.join(" "));
  }

  // 4. sınıf zor bölümleri: kilit kuralı (Grades.isOpen), ilerleme (setLevelResult unlockTo), haritadaki sonraki bölüm, harita kartları
  function hardLevelTests() {
    var o = [], L, nm = "zor deneme";
    Grades.set(4); L = LEVELS;
    function $(id) { return document.getElementById(id); }
    function lv(id) { return L[idx4(id)]; }
    function open(ids, sv) { return ids.map(function (id) { return Grades.isOpen(lv(id), sv) ? 1 : 0; }).join(""); }
    // Eski kayıt (unlocked=7): 3..7 ve kapısı geçilmiş zor bölümler açık kalır
    var old = { unlocked: 7, stars: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 1, 6: 1 } };
    o.push("eski=" + open([21, 22, 23, 24], old) + "/" + open([3, 4, 5, 6, 7, 8], old));
    // Sıfırdan: 1 > 2 > Z1 > 3 (haritadaki sıra, "Sonraki" düğmesiyle)
    SaveData.setUser(nm, 4); SaveData.resetUser(nm, 4);
    var seq = [], acilan = [];
    Game.startLevel(idx4(1));
    for (var k = 0; k < 3; k++) {
      seq.push(Game.run.level.label);
      Game._test.winLevel();
      acilan.push(SaveData.load().unlocked);
      if (k === 1) o.push("2 gecince=" + open([3, 21], SaveData.load()));
      if ($("end-next").classList.contains("hidden")) break;
      $("end-next").click();
    }
    seq.push(Game.run.level.label);
    o.push("yeni=" + seq.join(">") + " acilan=" + acilan.join(","));
    // Z1 geçilince unlocked 3 (22 değil); "Sonraki" Z1'den sonra 3'tür
    o.push("z1 sonra=" + open([3, 4, 22], SaveData.load()));
    // Z5: 10. bölümden sonra açılır, geçilince 11 açılır
    SaveData.resetUser(nm, 4);
    SaveData.setLevelResult(10, 1, 10, null);
    var s10 = SaveData.load();
    Game.startLevel(idx4(25)); Game._test.winLevel();
    o.push("z5=" + s10.unlocked + "/" + open([25, 11], s10) + ">" + SaveData.load().unlocked);
    // setLevelResult: unlockTo yok = id+1, null = artmaz, sayı = en az o
    SaveData.resetUser(nm, 4);
    SaveData.setLevelResult(1, 1, 1); var a = SaveData.load().unlocked;
    SaveData.setLevelResult(2, 1, 1, null); var b = SaveData.load().unlocked;
    SaveData.setLevelResult(21, 1, 1, 3); var c = SaveData.load().unlocked;
    SaveData.setLevelResult(21, 0, 1, 3); var d = SaveData.load().unlocked;
    o.push("kayit=" + [a, b, c, d].join(","));
    // Harita kartları: 5 zor kart (⭐ rozet), yeni öğrencide 1, 2, Z1 açık
    UI.showMap({ unlocked: 2, stars: { 1: 3, 2: 1 } }, "DENEME", Grades.get().label);
    var cards = document.querySelectorAll(".level-card"), hc = document.querySelectorAll(".level-card.hard");
    o.push("kart=" + cards.length + "/" + hc.length + "/" + (hc[0] && hc[0].querySelector(".lc-num").textContent) +
      " acik=" + Array.prototype.map.call(document.querySelectorAll(".level-card:not(.locked) .lc-num"), function (e) { return e.textContent; }).join(","));
    Game.quitToMap && Game.quitToMap();
    SaveData.removeUser(nm, 4); SaveData.setUser(null);
    Grades.set(5);
    log("zor bolum: " + o.join(" "));
  }

  // 4. sınıf zorluk eğrisi (js/grades.js buildLevels4): haritadaki sırayla 25 bölüm (20 normal + ünite 1-5'e zor bölüm).
  // Normal bölümler kendi aralarında azalmadan zorlaşır; zor bölüm kendinden sonraki normal bölümden kolay değildir
  // (hız ve ateş payı daha yüksek, bekleme daha kısa). Sahne, müzik, telaffuz sayısı haritadaki sıraya göre.
  function difficultyTests() {
    var L4 = Grades.get(4).levels, L5 = Grades.get(5).levels, bad = [], bgs = {}, mus = {}, prevN = null;
    var keys = [
      ["genislik", function (lv) { return lv.map[0].length; }, 1],
      ["kelime", function (lv) { return lv.wordCount; }, 1],
      ["doldurma", function (lv) { return lv.fillCount; }, 1],
      ["cumle", function (lv) { return lv.buildCount; }, 1],
      ["celdirici", function (lv) { return lv.buildDistractors; }, 1],
      ["hiz", function (lv) { return lv.monsterSpeed; }, 1],
      ["pay", function (lv) { return lv.fire && lv.fire.share; }, 1],
      ["bekleme", function (lv) { return lv.fire && lv.fire.cooldown; }, -1]
    ];
    var order = [], hard = 0;
    L4.forEach(function (lv, i) {
      var B = "B" + lv.label + " ";
      order.push(lv.label);
      if (lv.order !== i + 1) bad.push(B + "sira " + lv.order);
      if (lv.timeLimit !== time4lv(lv)) bad.push(B + "sure " + lv.timeLimit);
      if (Arkaplan.sahneler.indexOf(lv.bg) < 0) bad.push(B + "sahne yok " + lv.bg);
      if (!Music.has(lv.music)) bad.push(B + "parca yok " + lv.music);
      if (lv.music !== "lvl" + i) bad.push(B + "parca sirasi " + lv.music);
      if (lv.speechCount !== Math.min(10, i + 2)) bad.push(B + "telaffuz " + lv.speechCount);
      if (lv.talkCount !== (i < 7 ? 1 : i < 14 ? 2 : 3)) bad.push(B + "konusma " + lv.talkCount);
      if (lv.mixed !== (i >= 13)) bad.push(B + "karisik " + lv.mixed);
      bgs[lv.bg] = 1; mus[lv.music] = 1;
      keys.forEach(function (k) { if (typeof k[1](lv) !== "number") bad.push(B + k[0] + " yok"); });
      if (i) {
        var pv = L4[i - 1];
        if (lv.bg === pv.bg) bad.push(B + "sahne ayni");
        if (lv.music === pv.music) bad.push(B + "parca ayni");
      }
      if (lv.hard) {
        hard++;
        var nx = L4[i + 1];
        if (!nx || nx.hard || nx.id !== lv.unlockTo || L4[i - 1].id !== lv.after || lv.label !== "Z" + (lv.id - 20)) { bad.push(B + "yer"); return; }
        if (lv.themeId !== L4[i - 1].themeId) bad.push(B + "tema");
        keys.forEach(function (k) { if ((k[1](lv) - k[1](nx)) * k[2] < 0) bad.push(B + k[0] + " " + k[1](lv) + "<" + k[1](nx)); });
        ["hiz", "pay", "bekleme"].forEach(function (n) {
          var k = keys.filter(function (x) { return x[0] === n; })[0];
          if ((k[1](lv) - k[1](nx)) * k[2] <= 0) bad.push(B + n + " zor degil");
        });
        return;
      }
      if (lv.label !== String(lv.id)) bad.push(B + "etiket");
      if (prevN) keys.forEach(function (k) { if ((k[1](lv) - k[1](prevN)) * k[2] < 0) bad.push(B + k[0] + " " + k[1](prevN) + ">" + k[1](lv)); });
      prevN = lv;
    });
    var ok5 = 0;
    L5.forEach(function (lv) {
      if (lv.bg || lv.music || lv.fire || lv.hard || lv.speechCount) bad.push("5. sinif B" + lv.id + " bg/music/fire/hard var");
      if (lv.timeLimit === 240) ok5++;
    });
    var last = L4[L4.length - 1];
    log((bad.length ? "HATA zorluk: " + bad.join(" | ") + " | " : "zorluk: ") + "bolum=" + L4.length + " zor=" + hard + " sira=" + order.join(",") + " " +
      keys.map(function (k) { return k[0] + "=" + k[1](L4[0]) + ".." + k[1](last); }).join(" ") +
      " sure=" + L4.map(function (lv) { return lv.timeLimit / 60; }).join(",") +
      " telaffuz=" + L4.map(function (lv) { return lv.speechCount; }).join(",") +
      " konusma=" + L4.map(function (lv) { return lv.talkCount; }).join(",") +
      " sahne=" + Object.keys(bgs).length + " parca=" + Object.keys(mus).length + " 5. sinif=" + ok5 + "/" + L5.length);
  }

  // 4. sınıf bölüm süresi (sn), sabitlerden bağımsız yazılmış beklenen değer: 1-4. bölüm 5 dk, 5. bölüm 9 dk, sonra her bölüm +1 dk
  function time4(id) { return id < 5 ? 300 : 540 + (id - 5) * 60; }
  // Zor bölüm (lv.hard) haritada kendinden sonraki normal bölümün (lv.unlockTo) süresini alır
  function time4lv(lv) { return time4(lv.hard ? lv.unlockTo : lv.id); }
  // 4. sınıfta id'si verilen bölümün LEVELS dizisindeki yeri
  function idx4(id) { var L = Grades.get(4).levels; for (var i = 0; i < L.length; i++) if (L[i].id === id) return i; return -1; }

  // Bölüm başı can: 4. sınıf 5. bölümden LIVES_MID, 11. bölümden LIVES_LATE (level.lives), 5. sınıf hep LIVES
  function livesTests() {
    var o = [];
    function at(g, i, name) {
      Grades.set(g); Game.startLevel(i);
      var h = document.getElementById("hud-lives").textContent;
      o.push(g + "B" + (name || i + 1) + "=" + Game.run.lives + "/" + (h.indexOf(String(Game.run.lives)) >= 0));
    }
    at(4, idx4(4), 4); at(4, idx4(5), 5); at(4, idx4(10), 10); at(4, idx4(11), 11); at(4, idx4(20), 20); at(4, idx4(22), "Z2"); at(4, idx4(25), "Z5"); at(5, 10); at(5, 15);
    Game.quitToMap && Game.quitToMap();
    Grades.set(5);
    log("can sinifa gore: " + o.join(" "));
  }

  // Çukura düşünce ~RESPAWN_BACK sn önceki güvenli yerden devam (World.safeSpot)
  function respawnTests() {
    var o = [], back = CONFIG.RESPAWN_BACK;
    Grades.set(5); Game.startLevel(0);
    var run = Game.run, w = run.world, p = w.player, i;
    w.enemies = []; w.shots = []; w.spikes = [];
    w.checkpoints = []; // kontrol noktası spawn'ı taşımasın (checkpointTests ayrıca sınar)
    var fr = Math.round((w.spawn.y + p.h) / T), sc = Math.floor((w.spawn.x + p.w / 2) / T), cols = [];
    for (i = sc; i < w.cols && cols.length < 16; i++) {
      if (w.isFullSolid(i, fr) && !w.crumbleAt[i + "," + fr] && !w.isSolid(i, fr - 1) && !w.isSolid(i, fr - 2)) cols.push(i);
    }
    function stand(c, n) { p.x = c * T + (T - p.w) / 2; p.y = fr * T - p.h; p.vx = p.vy = 0; I.reset(); step(n); run.timeLeft = run.timeLimit; }
    cols.forEach(function (c) { stand(c, 60); }); // her sütunda 1 sn
    function fall() {
      var L0 = run.lives, t0 = w.time, spot = w.safeSpot(back);
      p.y = w.pixelHeight + 200; step(2);
      return { can: run.lives - L0, spot: spot, geri: spot ? (t0 - spot.t).toFixed(1) : "-",
        yer: spot ? Math.abs(p.x - spot.x) < 0.01 && Math.abs(p.y - spot.y) < 3 : Math.abs(p.x - w.spawn.x) < 0.01 };
    }
    var a = fall();
    o.push("sutun=" + cols.length + " can=" + a.can + " geri=" + a.geri + " yerinde=" + a.yer + " spawn=" + (Math.abs(p.x - w.spawn.x) < 1));
    // Ayak altındaki karo kırılınca (tuğla) o kayıt geçmez: daha eski kayda döner
    stand(cols[cols.length - 1], 30);
    var s1 = w.safeSpot(back), c1 = Math.floor((s1.x + p.w / 2) / T), keep = w.tiles[fr][c1];
    w.tiles[fr][c1] = ".";
    var b = fall();
    w.tiles[fr][c1] = keep;
    o.push("kirik=" + b.can + "/" + (b.spot ? b.spot.t < s1.t && Math.floor((b.spot.x + p.w / 2) / T) !== c1 : "spawn") + "/" + b.yer);
    // Yakında canavar varsa o kayıt geçmez
    var s2 = w.safeSpot(back);
    w.enemies = [{ alive: true, x: s2.x, y: s2.y, w: 30, h: 30 }];
    var s3 = w.safeSpot(back);
    w.enemies = [];
    o.push("canavar=" + !!(s3 && Math.abs(s3.x - s2.x) > 2 * T));
    // Yeterince eski kayıt yoksa daha yenisi
    o.push("eskisi yok=" + !!w.safeSpot(1e6));
    // Kapı açılınca spawn ilerler: gerideki kayıtlara dönülmez, spawn'a dönülür
    var sp0 = w.spawn;
    w.spawn = { x: (cols[cols.length - 1] + 1) * T + (T - p.w) / 2, y: fr * T - p.h };
    var c = fall();
    w.spawn = sp0;
    o.push("kapi=" + c.can + "/" + (c.spot === null) + "/" + c.yer);
    Game.quitToMap && Game.quitToMap();
    log("dusunce donus: " + o.join(" "));
  }

  // Kontrol noktası (Stages.findCheckpoints, World.updateCheckpoints): her aşamada bir tane, sağlam zeminde;
  // geçince spawn ilerler (yalnız ileri), düşünce eski kayıt yoksa ona dönülür, kapı açılınca spawn kapıya geçer.
  function checkpointTests() {
    var o = [];
    [5, 4].forEach(function (g) {
      Grades.set(g);
      var full = 0, sky = 0, weak = 0, spike = 0, edge = 0, out = 0;
      LEVELS.forEach(function (lv, i) {
        Game.startLevel(i);
        var w = Game.run.world, cps = w.checkpoints || [];
        if (cps.length === lv.regions.length) full++;
        cps.forEach(function (k) {
          var reg = lv.regions[k.region];
          if (k.row < w.baseRow) sky++;
          if (["#", "S"].indexOf(w.tiles[k.row + 1][k.col]) < 0 || w.crumbleAt[k.col + "," + (k.row + 1)]) weak++;
          if (w.spikes.some(function (s) { return Math.abs(s.col - k.col) <= 3; })) spike++;
          for (var d = -2; d <= 2; d++) if (!w.isFullSolid(k.col + d, k.row + 1) || w.isSolid(k.col + d, k.row)) { edge++; break; }
          if (k.col < reg.start || k.col > reg.end) out++;
        });
      });
      o.push("sinif" + g + "=" + full + "/" + LEVELS.length + " gok=" + sky + " zayif=" + weak + " diken=" + spike + " kenar=" + edge + " disarda=" + out);
    });
    Grades.set(5); Game.startLevel(0);
    var run = Game.run, w = run.world, p = w.player, k = w.checkpoints[0], k1 = w.checkpoints[1];
    w.enemies = []; w.shots = [];
    var sp0 = w.spawn.x;
    function standAt(col, kk, n) { p.x = col * T + (T - p.w) / 2; p.y = kk.footY - p.h; p.vx = p.vy = 0; I.reset(); step(n); run.timeLeft = run.timeLimit; }
    standAt(k.col - 2, k, 5);
    var before = k.on;
    standAt(k.col + 1, k, 5);
    var cs = w.checkpointSpawn(k);
    o.push("gecince=" + before + "/" + k.on + " spawn=" + (Math.abs(w.spawn.x - cs.x) < 0.01 && w.spawn.x > sp0));
    // Düşüş: gerideki kayıt geçmez, kontrol noktasına dönülür
    w.safe = [{ t: w.time - 11, cx: k.x - 3 * T + T / 2, footY: k.footY }];
    var L0 = run.lives;
    p.y = w.pixelHeight + 200; step(2);
    o.push("dusus=" + (run.lives - L0) + "/" + (Math.abs(p.x - cs.x) < 0.01 && Math.abs(p.y + p.h - k.footY) < 3));
    // Yalnız ileri: spawn daha ilerideyken açılan kontrol noktası spawn'ı geri almaz
    var far = { x: w.spawn.x + 50 * T, y: w.spawn.y };
    w.spawn = far; k.on = false; standAt(k.col + 1, k, 3);
    o.push("ileri=" + (w.spawn === far));
    w.spawn = { x: cs.x, y: cs.y };
    // Aşama bitince (phaseDone) spawn kapının sağına geçer; sonra 2. aşamanın kontrol noktası
    run.qIndex = run.targets.length - 1;
    var want = run.assign.filter(function (a) { return a.word && a.word.en === run.targets[run.qIndex].en; })[0];
    w.touchingBubble = function () { return want.bubble; }; step(1); delete w.touchingBubble;
    var gx = (LEVELS[0].gateCols[0] + 2) * T + (T - CONFIG.PLAYER_W) / 2;
    o.push("asama=" + run.phase + "/" + (Math.abs(w.spawn.x - gx) < 0.01));
    standAt(k1.col + 1, k1, 3);
    o.push("ikinci=" + k1.on + "/" + (Math.abs(w.spawn.x - w.checkpointSpawn(k1).x) < 0.01));
    Game.quitToMap && Game.quitToMap();
    log("kontrol noktasi: " + o.join(" "));
  }

  // Art arda STREAK_LIFE doğru +1 can (Game streakLife); yanlış sıfırlar; can lives0'ı aşmaz
  function streakTests() {
    var o = [], N = CONFIG.STREAK_LIFE;
    Grades.set(5); Game.startLevel(15);
    var run = Game.run, w = run.world, max = run.lives;
    w.enemies = []; w.shots = [];
    function expected() {
      if (run.phase === 0) return run.targets[run.qIndex].en;
      if (run.phase === 1) return run.fillQs[run.fIndex].a;
      return run.sentences[run.sIndex].tokens[run.built];
    }
    function val(a) { return run.phase === 2 ? a.token : (a.word && a.word.en); }
    function hit(right) {
      var e = expected();
      var a = run.assign.filter(function (x) {
        return x.bubble.state === "idle" && run.resolved.indexOf(x.bubble) < 0 && (right ? val(x) === e : val(x) !== e);
      })[0];
      w.touchingBubble = function () { return a.bubble; };
      w.player.invuln = 5;
      step(1);
      delete w.touchingBubble;
      if (!right) step(100); // yanlış balonun beklemesi (WRONG_COOLDOWN) geçsin: sıradaki hedef o olabilir
      run.timeLeft = run.timeLimit;
    }
    var i;
    run.lives = max - 3;
    for (i = 0; i < N - 1; i++) hit(true);
    var a1 = run.lives - (max - 3);
    hit(false);
    var a2 = run.lives - (max - 3);
    for (i = 0; i < N - 1; i++) hit(true);
    var a3 = run.lives - (max - 3);
    hit(true);
    var a4 = run.lives - (max - 3);
    var pop = w.popups.some(function (x) { return /\+1/.test(x.text); });
    o.push("dort=" + a1 + " yanlis=" + a2 + " sifirdan" + (N - 1) + "=" + a3 + " bes=" + a4 + " yazi=" + pop);
    run.lives = max;
    for (i = 0; i < N; i++) hit(true);
    o.push("tavan=" + run.lives + "/" + max + " seri=" + (run.streak || 0) + " asama=" + run.phase);
    Game.quitToMap && Game.quitToMap();
    log("can kazanma: " + o.join(" "));
  }

  // Yanlış kelimeleri tekrar (kayıttaki yanlis) ve bölüm başına düşme (falls): kayıt, sonraki bölüm, birleştirme, rapor.
  // Öğrenci adı yazılmaz; yalnız sayılar ve doğru/yanlış.
  function reviewTests() {
    var o = [], B = Birlestir, name = STUDENTS[0], H = Game._test.handleBubble;
    function low(s) { return String(s).toLocaleLowerCase("tr-TR"); }
    Grades.set(5);
    SaveData.resetUser(name, 5); SaveData.setUser(name, 5);
    var th3 = THEMES.filter(function (t) { return t.id === LEVELS[2].themeId; })[0];
    function clash(w) { return th3.words.some(function (x) { return low(x.en) === low(w.en) || low(x.tr) === low(w.tr); }); }
    // B1: hedeflerden biri yanlış, aynı denemede doğru bilinse de listede kalır
    Game.startLevel(0);
    var run = Game.run, tg = run.targets.filter(function (w) { return !clash(w); })[0];
    run.qIndex = run.targets.indexOf(tg);
    var bad = run.assign.filter(function (a) { return a.word && a.word.en !== tg.en; })[0];
    var good = run.assign.filter(function (a) { return a.word && a.word.en === tg.en; })[0];
    H(bad.bubble);
    var y = SaveData.load().yanlis[tg.en];
    o.push("kayit=" + (y ? y.n + "/" + y.k + "/" + y.lv : "yok"));
    H(good.bubble);
    o.push("ayni denemede=" + SaveData.load().yanlis[tg.en].k);
    // B3 (başka tema): tekrar kelimesi hedeflerde, hedef sayısı aynı, tr ve emoji kelimenin kendisinden
    Game.startLevel(2);
    run = Game.run; run.world.enemies = []; run.world.shots = [];
    var rv = run.targets.filter(function (w) { return w.review; }), r = rv[0];
    var wc = Math.min(LEVELS[2].wordCount, run.phaseBubbles[0].length);
    o.push("tekrar=" + rv.length + "/" + !!(r && r.en === tg.en && r.tr === tg.tr && (r.emoji || "") === (tg.emoji || "")) +
      " hedef=" + run.targets.length + "/" + wc + " balonda=" + run.assign.some(function (a) { return a.word === r; }));
    if (r) {
      run.qIndex = run.targets.indexOf(r); run.dir = "tr2en"; step(2);
      o.push("hud=" + /Tekrar/.test(document.getElementById("hud-target").textContent));
      H(run.assign.filter(function (a) { return a.word === r; })[0].bubble);
      y = SaveData.load().yanlis[tg.en];
      o.push("dogru=" + y.k + "/" + y.n);
    }
    Game.startLevel(4);
    o.push("sonra=" + Game.run.targets.filter(function (w) { return w.review; }).length);
    // Düşme: iki kez çukura düşer, ikincisinde can biter; deneme kaydına bölüm başına yazılır
    Game.startLevel(0);
    run = Game.run; run.world.enemies = []; run.world.shots = [];
    var p = run.world.player;
    p.y = run.world.pixelHeight + 200; step(2);
    run.lives = 1; p.invuln = 0;
    p.y = run.world.pixelHeight + 200; step(2);
    o.push("dusme=" + run.falls + "/" + (SaveData.load().falls["1"] || 0) + " durum=" + Game.state);
    // Rapor: düşme işaretli satırda B1 hücresi ↓2, zorlandığı kelimelerde "kelime (1)", Düşme sütunu
    SaveData.setUser(null);
    Game._test.showReport();
    document.getElementById("report-tab5").click();
    var row = [].filter.call(document.querySelectorAll("#report-table tbody tr"), function (tr) { return tr.querySelector(".lv-fall"); })[0];
    o.push("rapor=" + (row ? row.querySelector(".lv-fall").textContent + "/" + (row.querySelector(".r-words").textContent.indexOf(tg.en + " (1)") >= 0) +
      "/" + row.querySelector(".r-falls").textContent : "yok"));
    document.getElementById("report-back").click();
    // Eski kayıt (alan yok): okunur, tekrar yok, bölüm kurulur
    try { localStorage.setItem("kelimeKosusu.v2.ogrenci." + name, JSON.stringify({ unlocked: 3, stars: { 1: 3 }, plays: 2, mistakes: 1 })); } catch (e) { /* yok */ }
    SaveData.setUser(name, 5);
    var old = SaveData.load();
    Game.startLevel(2);
    o.push("eski=" + JSON.stringify(old.yanlis) + "/" + JSON.stringify(old.falls) + "/" + SaveData.reviewWords(3).length + "/" + (Game.run.targets.length === wc));
    Game.quitToMap && Game.quitToMap();
    SaveData.resetUser(name, 5); SaveData.setUser(null);
    log("yanlis kelime: " + o.join(" "));
    // Birleştirme: kelime başına toplam yanlışın büyüğü, durum sonraki tarihten; düşme cihaz başına büyüğü, cihazlar toplanır
    var T1 = "2026-12-01T10:00:00.000Z", T2 = "2026-12-02T10:00:00.000Z";
    var a = { yanlis: { cat: { n: 2, k: 1, lv: 1, t: T1 } }, dev: { d1: { plays: 1, falls: { 1: 2 } } } };
    var b = { yanlis: { cat: { n: 1, k: 0, lv: 1, t: T2 }, dog: { n: 1, k: 1, lv: 2, t: T1 } },
              dev: { d1: { plays: 1, falls: { 1: 1 } }, d2: { plays: 1, falls: { 1: 3, 2: 1 } } } };
    var m1 = B.merge(a, b), m2 = B.merge(b, a), m3 = B.merge(a, { unlocked: 2, plays: 1 }, "d9"), many = { yanlis: {} };
    for (var i = 0; i < 40; i++) many.yanlis["w" + i] = { n: 1, k: i % 2, lv: 1, t: T1 };
    var cap = B.sanitize(many).yanlis;
    log("yanlis birlestir: cat=" + m1.yanlis.cat.n + "/" + m1.yanlis.cat.k + " dog=" + !!m1.yanlis.dog + " dusme=" + m1.falls["1"] + "/" + m1.falls["2"] +
      " ters=" + (JSON.stringify(m1.yanlis) === JSON.stringify(m2.yanlis) && JSON.stringify(m1.falls) === JSON.stringify(m2.falls)) +
      " eskiyle=" + m3.yanlis.cat.k + "/" + m3.falls["1"] + " sinir=" + Object.keys(cap).length + "/" +
      Object.keys(cap).filter(function (k) { return cap[k].k; }).length +
      " bozuk=" + Object.keys(B.sanitize({ yanlis: { "<x>": { n: 1, t: T1 }, ok: { n: 1 } } }).yanlis).length);
  }

  // ---------- 4. sınıf görsel efektleri (js/efekt.js) ----------
  // Çizimde ilerleyen durum (hava sayımı, canlandırma) için her adımda hem __u hem __r.
  function stepR(n) {
    for (var i = 0; i < n; i++) {
      if (Game.state === "teacher" && !window.__keepCard) Game.closeTeacher();
      if (Game.state === "news") Game.closeNews();
      window.__u(DT); I.endFrame(); window.__r(Engine.ctx);
    }
  }
  var EF_KEY = "kelimeKosusu.efekt";
  function efektKayit() { try { return localStorage.getItem(EF_KEY); } catch (e) { return null; } }
  function efektGeri(v) {
    Efekt.ayar(v !== "0");
    try { if (v == null) localStorage.removeItem(EF_KEY); else localStorage.setItem(EF_KEY, v); } catch (e) { /* yok */ }
  }
  // Doğru (right) ya da yanlış balona dokunma (streakTests ile aynı yol: markRight / markWrong)
  function efHedef(run) {
    if (run.phase === 0) return run.targets[run.qIndex].en;
    if (run.phase === 1) return run.fillQs[run.fIndex].a;
    return run.sentences[run.sIndex].tokens[run.built];
  }
  function efBalon(run, right) {
    var e = efHedef(run);
    return run.assign.filter(function (x) {
      var v = run.phase === 2 ? x.token : (x.word && x.word.en);
      return x.bubble.state === "idle" && run.resolved.indexOf(x.bubble) < 0 && (right ? v === e : v !== e);
    })[0];
  }
  function efDokun(run, a, draw) {
    var w = run.world;
    w.touchingBubble = function () { return a.bubble; };
    w.player.invuln = 5;
    if (draw) stepR(1); else step(1);
    delete w.touchingBubble;
    run.timeLeft = run.timeLimit;
  }
  function idxBy(f) { for (var i = 0; i < LEVELS.length; i++) if (f(LEVELS[i])) return i; return -1; }

  function efektTests() {
    var o = [], E = window.Efekt, eski = efektKayit();
    if (!E) { log("HATA efekt: Efekt yok"); return; }
    efektGeri("1");
    // 5. sınıf: etkisiz
    Grades.set(5); Game.startLevel(0);
    var run = Game.run, w = run.world;
    w.enemies = []; w.shots = [];
    I.right = true; stepR(30); I.reset(); stepR(5);
    var s5 = E._say(w);
    o.push("sinif5=" + E.aktif(w) + "/" + (s5.hava + s5.onPlan + s5.konfeti + s5.yazi + s5.fisek + s5.titreme) +
      "/" + (w.player.pose === undefined && w._anim === undefined));
    // 4. sınıf: ilk 8 sıra 8 farklı sahne; hava çizilir ve bütçe içinde
    Grades.set(4);
    var sahne = [], bas = {}, butce = true, i;
    for (i = 0; i < 8; i++) {
      Game.startLevel(i);
      w = Game.run.world; w.enemies = []; w.shots = [];
      stepR(6);
      var sy = E._say(w), bg = LEVELS[i].bg;
      bas[bg] = 1;
      if (!(E.aktif(w) && sy.hava > 0 && sy.hava <= 36 && sy.onPlan <= 10 && w.level.bg === bg)) butce = false;
      sahne.push(bg + "=" + sy.hava + (sy.onPlan ? "+" + sy.onPlan : ""));
    }
    o.push("sahne=" + Object.keys(bas).length + " " + sahne.join(",") + " butce=" + butce);
    // Duraklatma: dünya donar (world.time, sayım ve tuval aynı)
    Game.startLevel(5);
    run = Game.run; w = run.world; w.enemies = []; w.shots = [];
    stepR(20);
    Game.pause();
    stepR(1);
    var t0 = w.time, j0 = JSON.stringify(E._say(w)), px0 = tuvalOzet();
    stepR(3);
    o.push("duraklat=" + Game.state + "/" + (w.time === t0) + "/" + (JSON.stringify(E._say(w)) === j0) + "/" + (tuvalOzet() === px0));
    Game.resume();
    // Seri yazıları ve titreme (en çok kelimeli bölüm: bir aşamada 7 doğru yer)
    var big = 0;
    LEVELS.forEach(function (lv, k) { if (lv.wordCount > LEVELS[big].wordCount) big = k; });
    Game.startLevel(big);
    run = Game.run; w = run.world; w.enemies = []; w.shots = [];
    run.lives = 3; stepR(3);
    var yazilar = [], tit = [], maxK = 0, maxS = 0, kamOk = true, a;
    function vur(right) {
      a = efBalon(run, right);
      if (!a) return { yazi: "balon-yok", titreme: -1, duman: -1, yaziN: -1 };
      efDokun(run, a, true);
      var fx = w._fx, sy = E._say(w);
      maxK = Math.max(maxK, sy.konfeti);
      var cx = w.camera.x, cy = w.camera.y, sh = E._sarsinti(w);
      maxS = Math.max(maxS, Math.sqrt(sh.x * sh.x + sh.y * sh.y));
      window.__r(Engine.ctx);
      if (w.camera.x !== cx || w.camera.y !== cy) kamOk = false;
      return { yazi: fx && fx.yazi.length ? fx.yazi[0].text : "-", titreme: sy.titreme, duman: fx ? fx.duman.length : 0, yaziN: sy.yazi };
    }
    for (i = 0; i < 5; i++) { var r1 = vur(true); yazilar.push(r1.yazi); tit.push(r1.titreme); }
    stepR(100); // yazı ve titreme söner
    var yw = vur(false);
    stepR(100);
    var y1 = vur(true), y2 = vur(true);
    o.push("seri=" + yazilar.join(",") + " sonra=" + y1.yazi + "," + y2.yazi + " titreme=" + tit.join("") + "/" + y2.titreme +
      " sarsinti=" + (maxS > 0 && maxS <= 2 + 1e-9) + " kamera=" + kamOk);
    o.push("yanlis=duman" + yw.duman + "/yazi" + yw.yaziN + "/titreme" + yw.titreme);
    // Konfeti üst sınırı: üst üste 5 büyük seri
    for (i = 0; i < 5; i++) E.dogru(w, w.player.x, w.player.y, 5);
    o.push("konfeti=" + Math.max(maxK, E._say(w).konfeti) + "/" + (E._say(w).konfeti <= 80) + " oyunda en cok=" + maxK);
    // Ayar: kapalıyken etkisiz, açınca geri
    E.ayar(false); stepR(2);
    var kapali = !E.aktif(w) && E._say(w).hava === 0 && E._say(w).konfeti === 0 && efektKayit() === "0";
    E.ayar(true); stepR(2);
    o.push("ayar=" + kapali + "/" + (E.aktif(w) && E._say(w).hava > 0));
    // Fizik eşitliği: aynı tohum ve aynı girdiyle efekt açık / kapalı 300 kare
    function oyna(acik) {
      var rs = Math.random, seed = 987654;
      Math.random = function () { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
      try {
        E.ayar(acik); E._tohum(7);
        Game.startLevel(0);
        var r2 = Game.run, w2 = r2.world, p = w2.player, iz = [], hv = 0;
        w2.enemies = []; w2.shots = [];
        for (var f = 0; f < 300; f++) {
          I.right = f < 200 || f > 260; I.left = f >= 200 && f <= 240;
          I.jump = f % 45 < 12; I.jumpPressed = f % 45 === 0;
          stepR(1);
          hv = Math.max(hv, E._say(w2).hava + E._say(w2).konfeti);
          iz.push([p.x, p.y, p.w, p.h, p.vx, p.vy].join(","));
        }
        I.reset();
        return { iz: iz, hv: hv, can: r2.lives, durum: Game.state };
      } finally { Math.random = rs; }
    }
    var A = oyna(true), B = oyna(false), fark = -1;
    for (i = 0; i < 300; i++) if (A.iz[i] !== B.iz[i]) { fark = i; break; }
    E.ayar(true);
    o.push("fizik=" + (fark < 0 && A.iz.length === 300) + (fark >= 0 ? "@" + fark : "") + " efekt=" + (A.hv > 0) + "/" + (B.hv === 0));
    efektGeri(eski);
    Grades.set(5);
    log("efekt: " + o.join(" "));
  }
  // Tuvalin seyrek piksel özeti (duraklatmada hava kıpırdamasın)
  function tuvalOzet() {
    var c = Engine.ctx.canvas, h = 0;
    try {
      var d = Engine.ctx.getImageData(0, 0, c.width, c.height).data;
      for (var i = 0; i < d.length; i += 4 * 97) h = (Math.imul(h, 31) + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0;
    } catch (e) { return "yok"; }
    return h;
  }

  // 4. sınıf canlandırması (World.prototype._animDurum): iniş, toz, göz kırpma, el sallama, dans
  function animTests() {
    var o = [], eski = efektKayit();
    efektGeri("1");
    Grades.set(4); Game.startLevel(0);
    var run = Game.run, w = run.world, p = w.player, d, f;
    w.enemies = []; w.shots = []; w.bubbles = []; run.lives = 3;
    stepR(30);
    // İniş: havadan düşer, yere değince olcekY < 1, 0,15 sn sonra 1
    p.y -= 120; p.vy = 0; p.onGround = false;
    var minY = 9, inis = -1;
    for (f = 0; f < 90; f++) {
      stepR(1); d = w._animDurum();
      if (p.onGround && inis < 0) inis = f;
      if (inis >= 0) minY = Math.min(minY, d.olcekY);
    }
    o.push("inis=" + (minY < 1) + "/" + minY.toFixed(2) + " sonra=" + w._animDurum().olcekY);
    // Koşu tozu
    var tz = 0;
    I.right = true;
    for (f = 0; f < 60; f++) { stepR(1); tz = Math.max(tz, w._animDurum().toz); }
    I.reset();
    o.push("toz=" + tz + "/" + (tz > 0 && tz <= 6));
    // Durgun: 2,5 sn sonra kırpma, 6 sn sonra el sallama
    p.vx = 0; stepR(30);
    var kirp = -1, salla = -1;
    for (f = 0; f < 480; f++) {
      stepR(1); d = w._animDurum();
      if (d.kirpma && kirp < 0) kirp = d.durgun;
      if (d.salla > 0 && salla < 0) salla = d.durgun;
    }
    o.push("kirpma=" + (kirp >= 2.5) + "@" + kirp.toFixed(1) + " salla=" + (salla >= 6) + "@" + salla.toFixed(1));
    // Okula giriş: dans evresi ve bölüm sonu
    run.allFound = true; w.flag.open = true;
    p.x = w.flag.x - T * 4; p.y = w.flag.baseY - p.h; p.vx = p.vy = 0; p.invuln = 0;
    var dans = 0, evre = {};
    for (f = 0; f < 900 && Game.state === "playing"; f++) {
      I.right = !w.entering; stepR(1);
      if (w.entering) evre[w.entering.phase] = 1;
      dans = Math.max(dans, w._animDurum().dans);
    }
    I.reset();
    o.push("dans=" + (dans > 0) + "/" + dans.toFixed(2) + " evre=" + Object.keys(evre).join(">") + " son=" + Game.state);
    // 5. sınıf: nötr
    Grades.set(5); Game.startLevel(0);
    run = Game.run; w = run.world; p = w.player; w.enemies = []; w.shots = [];
    p.y -= 120; p.onGround = false; I.right = true; stepR(90); I.reset(); stepR(10);
    d = w._animDurum();
    o.push("sinif5=" + (d.olcekX === 1 && d.olcekY === 1 && d.toz === 0 && !d.kirpma && !d.salla && !d.dans && d.dansY === 0) +
      "/" + (p.pose === undefined && w._anim === undefined));
    efektGeri(eski);
    log("canlandirma: " + o.join(" "));
  }

  // Bölüm sonu kutlaması (UI.showLevelEnd d.fx) ve Efektler ayarı
  function levelEndFxTests() {
    var o = [], E = window.Efekt, $ = function (id) { return document.getElementById(id); }, eski = efektKayit();
    efektGeri("1");
    Grades.set(4); Game.startLevel(0);
    var run = Game.run, scr = $("screen-levelend");
    run.world.enemies = []; run.world.shots = [];
    run.learned = [];
    for (var i = 0; i < 12; i++) run.learned.push({ en: "word" + i, tr: "kelime" + i });
    Game._test.winLevel();
    var stars = scr.querySelectorAll(".star-drop"), li = $("end-words").querySelectorAll("li.card-in");
    var gec = stars.length ? stars[0].style.animationDelay.split(",").map(function (x) { return parseFloat(x); }) : [];
    var sd = Sound.starDelay(0);
    o.push("fx=" + scr.classList.contains("fx") + " yildiz=" + stars.length + " gecikme=" + gec.join("/") +
      " uyum=" + (gec.length === 2 && Math.abs(gec[1] - sd) < 0.006 && Math.abs(gec[0] - (sd - 0.36)) < 0.006) +
      " kart=" + li.length + "/" + (li.length ? li[li.length - 1].style.animationDelay : "-"));
    var f0 = E._say().fisek;
    function fxDolu() { // #end-fx tuvalinde çizili piksel var mı
      var c = $("end-fx"), px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (var k = 3; k < px.length; k += 4) if (px[k]) return true;
      return false;
    }
    stepR(30);
    var dolu = fxDolu();
    o.push("fisek=" + (f0 > 0) + "/" + (E._say().fisek > 0) + " durum=" + Game.state);
    scr.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    o.push("atla=" + scr.classList.contains("fx-skip") + "/" + E._say().fisek + " tuval=" + dolu + "/" + fxDolu());
    // 5. sınıf: kutlamasız
    Grades.set(5); Game.startLevel(0);
    Game.run.world.enemies = []; Game.run.world.shots = [];
    Game._test.winLevel();
    o.push("sinif5=" + scr.classList.contains("fx") + "/" + scr.querySelectorAll(".star-drop").length + "/" + E._say().fisek);
    // Ayar anahtarı
    UI.showSettings({});
    var row = $("set-efekt-row"), a0 = E.acik();
    o.push("ayar satiri=" + !row.classList.contains("hidden"));
    $("set-efekt").click();
    var a1 = E.acik(), b1 = $("set-efekt").getAttribute("aria-pressed");
    $("set-efekt").click();
    o.push("tikla=" + (a1 === !a0) + "/" + b1 + " geri=" + (E.acik() === a0));
    efektGeri(eski);
    UI.showScreen && UI.showScreen(null);
    log("bolum sonu: " + o.join(" "));
  }

  function finish() {
    log("konsol hatalari: " + errs.length + " " + errs.slice(0, 5).join(" || "));
    var pre = document.createElement("pre");
    pre.id = "SONUC";
    pre.textContent = out.join("\n");
    document.body.appendChild(pre);
  }

  window.addEventListener("load", function () {
    var mode = location.hash.slice(1) || "test";
    if (mode === "test") {
      Telaffuz._force(false); // bölüm testleri telaffuzsuz; aşama speechTests ile sınanır
      try { staticTests(); contentTests(); brickTests(); touchTests(); bubbleSpeedTests(); featureTests(); vineTests(); lockedTest(); LEVELS.forEach(function (_, i) { playLevel(i); }); sentenceSpanTests(5); gradeTests(); screenTests(); newsTests(); teacherTests(); fireTests(); difficultyTests(); hardLevelTests(); livesTests(); respawnTests(); reviewTests(); checkpointTests(); streakTests(); efektTests(); animTests(); levelEndFxTests(); Grades.set(4); contentTests(); LEVELS.forEach(function (_, i) { playLevel(i); }); sentenceSpanTests(4); }
      catch (e) { log("ISTISNA " + e.stack); }
      speechTests().then(readTests).then(talkTests).then(cloudTests).then(deviceTests).then(hocaTests).then(fightTests).then(talkServerTest).then(finish, function (e) { log("ISTISNA bulut " + e.stack); finish(); });
      return;
    }
    // ekran görüntüleri: shot-<bölüm>-<sahne>
    var noAnim = document.createElement("style"); // animasyon yarıda çekilmesin
    noAnim.textContent = "*{animation:none !important}";
    document.head.appendChild(noAnim);
    // shot4-...: 4. sınıf. Sonda -dik: dik telefon gibi (döndürülmüş) çiz
    var m = mode.split("-"), idx = +m[1] - 1, sc = m[2];
    if (m[0] === "shot4") Grades.set(4);
    if (m[3] === "dik") Ekran.force(true);
    if (sc === "login") { UI.showLogin("student", { grade: 4, label: "4. Sınıf", byNumber: true, count: 13 }); window.__r(Engine.ctx); return; }
    if (sc === "map") { UI.showMap({ unlocked: 6, stars: { 1: 3, 2: 2 } }, "DENEME", Grades.get().label); window.__r(Engine.ctx); return; }
    if (sc === "report") {
      UI.showReport([5, 4].map(function (g) {
        return { grade: g, label: Grades.get(g).label, levels: Grades.get(g).levels, rows: [{ name: "ÖĞRENCİ " + g, listed: g === 5,
          data: { unlocked: 3, stars: { 1: 3, 2: 1 }, best: { 1: 900 }, plays: 4, wins: 2, mistakes: 3, falls: { 1: 2, 2: 1 },
          yanlis: { apple: { n: 3, k: 1, lv: 1, t: "2026-12-01T10:00:00.000Z" }, ruler: { n: 1, k: 0, lv: 2, t: "2026-12-01T10:00:00.000Z" } } } }] };
      }));
      if (m[0] === "shot4") document.getElementById("report-tab4").click();
      window.__r(Engine.ctx);
      return;
    }
    if (sc === "menu") { step(2); window.__r(Engine.ctx); return; }
    if (sc === "settings") { UI.showSettings({}); window.__r(Engine.ctx); return; }
    // Kelime Canavarı: fightmap (haritadaki buton), fightsel (ünite seçimi), fight (dövüş anı). Ad etiketi "OYUNCU" yapılır.
    if (sc === "fightmap" || sc === "fightsel" || sc === "fight") {
      Grades.set(4);
      document.getElementById("menu-student4").click();
      document.getElementById("student-name").value = STUDENTS_4[0];
      document.getElementById("student-form").dispatchEvent(new Event("submit", { cancelable: true }));
      document.getElementById("map-user").textContent = "· 👤 OYUNCU (4. Sınıf)";
      if (sc !== "fightmap") Game._test.openFightSelect();
      if (sc === "fight") {
        Game._test.startFight(Math.max(0, idx));
        var F = Fight.state;
        F.name = "OYUNCU";
        step(200);
        Fight._calm();
        F.p.x = 380; F.p.y = Fight.GROUND - 60; F.p.vy = -100; F.p.onGround = false; F.p.punchT = 0.1; F.p.face = 1; F.p.invuln = 0;
        F.built = 1;
        var c = F.sentences[F.sIndex % F.sentences.length];
        F.shots = [{ text: "classroom", x: 560, y: Fight.GROUND - 40, vx: 0, vy: 0, g: 0, w: 120, h: 30, kind: "low", spin: 0 },
                   { text: "ruler", x: 460, y: Fight.GROUND - 220, vx: 0, vy: 0, g: 0, w: 74, h: 30, kind: "arc", spin: 0.6 }];
        F.drops = [{ token: c.tokens[1], x: 230, y: Fight.GROUND - 16, w: 70, h: 32, landed: true, life: 9, gone: false },
                   { token: "board", x: 120, y: Fight.GROUND - 16, w: 80, h: 32, landed: true, life: 9, gone: false }];
      }
      window.__r(Engine.ctx);
      return;
    }
    Game.startLevel(idx);
    var run = Game.run, w = run.world, p = w.player;
    if (sc === "news") { UI.showNews({ items: YENILIKLER.slice(0, 4).map(function (n) { return n.metin; }), color: run.color }); window.__r(Engine.ctx); return; }
    if (sc === "ground") step(5);
    if (sc === "pause") { step(5); Game.pause(); }
    if (sc === "feedback") { // öneri sekmesi (ad etiketi yok)
      UI.showFeedback({ color: run.color });
      document.getElementById("feedback-text").value = "Müzik daha hızlı olsun. Daha çok bölüm olsun!";
      document.getElementById("feedback-text").dispatchEvent(new Event("input"));
      window.__r(Engine.ctx); return;
    }
    if (sc === "speech" || sc === "speechlisten") {
      Telaffuz._force(true, function () { });
      w.enemies = []; w.shots = []; run.phase = 2; run.sIndex = run.sentences.length; Game._test.openFlag(); step(150);
      if (sc === "speechlisten") { run.speech.offer = "x"; document.getElementById("speech-nomic").click(); }
    }
    if (sc === "talk" || sc === "talklisten") { // Konuşma kartı: telaffuz dinleyerek geçilir
      Telaffuz._force(true, function () { });
      w.enemies = []; w.shots = []; run.phase = 2; run.sIndex = run.sentences.length; Game._test.openFlag(); step(150);
      run.speech.offer = "x"; document.getElementById("speech-nomic").click();
      for (var k = 0; k < 20 && Game.state === "speech"; k++) document.querySelectorAll("#speech-options [data-pick]")[run.speech.options.indexOf(run.speech.words[run.speech.i])].click();
      run.talk.offer = "Mikrofon izni yok.";
      if (sc === "talklisten") document.getElementById("talk-nomic").click();
      else UI.showTalk({ index: 1, total: run.talk.items.length, q: run.talk.items[0].q, tr: run.talk.items[0].tr, mode: "mic", offer: run.talk.offer,
        msg: 'Duyduğum: "yes". Şöyle diyebilirsin: ' + run.talk.items[0].say[0], kind: "bad", mood: "talk", color: run.color });
    }
    if (sc === "teacher" || sc === "card") {
      var tt = w.teachers[0];
      w.enemies = []; w.shots = []; window.__keepCard = true;
      p.x = sc === "card" ? tt.x + 6 : tt.x - 110; p.y = tt.baseY + (sc === "card" ? 0 : 2 * T) - p.h; p.avatar = Entities.makeAvatar("Deneme", "kiz");
      w.snapCamera(); step(60);
    }
    if (sc === "bonus") {
      var mb = run.bonus[0].bubbles[1];
      w.enemies = []; w.shots = []; p.x = mb.cx - 12; p.y = (Math.floor(mb.cy / T) + 4) * T - p.h; w.snapCamera(); step(40);
    }
    if (sc === "burger" || sc === "big") {
      for (var by = 0; by < w.rows; by++) for (var bx = 0; bx < w.cols; bx++) if (w.tiles[by][bx] === "M") { p.x = bx * T + 6; p.y = (by + 4) * T - p.h; }
      w.enemies = []; w.shots = []; w.snapCamera(); step(10);
      if (sc === "big") { I.jump = true; I.jumpPressed = true; step(30); I.reset(); step(50); }
    }
    if (sc === "flagjump") {
      w.enemies = []; w.shots = []; run.allFound = true; w.flag.open = true;
      p.x = w.flag.x - 92; p.y = w.flag.baseY - p.h; p.vx = 220; p.onGround = true; w.snapCamera();
      for (var fq = 0; fq < 120 && !w.entering; fq++) { I.right = true; I.jump = true; I.jumpPressed = fq === 0; step(1); }
      step(12);
    }
    if (sc === "climbers") {
      w.enemies = []; w.shots = []; w.bubbles = []; step(2);
      w.drawPlayer = function (ctx) {
        Object.keys(AVATARS_5).slice(0, 10).concat(["kiz", "erkek", "", "kus"]).forEach(function (nm, k) {
          var pl = new Entities.Player(100 + (k % 7) * 110, w.pixelHeight - 420 + Math.floor(k / 7) * 130);
          pl.avatar = k < 10 ? AVATARS_5[nm] : nm === "kus" ? null : Entities.makeAvatar("Deneme" + k, nm);
          pl.climbing = true; pl.climbT = k * 0.13;
          ctx.save(); ctx.translate(pl.x, pl.y); ctx.scale(1.7, 1.7); ctx.translate(-pl.x, -pl.y); pl.draw(ctx); ctx.restore();
        });
      };
    }
    if (sc === "vineleft") {
      w.enemies = []; w.shots = []; w.vine.state = "arrived"; p.x = 2 * T; p.y = run.level.map.length && 9 * T - p.h; w.snapCamera(); step(60);
    }
    if (sc === "vinebrick" || sc === "vinegrow" || sc === "vineclimb" || sc === "vinetop") {
      var vn = w.vine; w.enemies = []; w.shots = [];
      p.avatar = Entities.makeAvatar("Deneme", "kiz");
      p.x = vn.x - p.w / 2; p.y = vn.spec.step * T - p.h; w.snapCamera(); step(10);
      if (sc !== "vinebrick") { I.jump = true; I.jumpPressed = true; step(20); I.reset(); step(sc === "vinegrow" ? 22 : 100); }
      if (sc === "vineclimb" || sc === "vinetop") { I.jump = true; step(sc === "vineclimb" ? 130 : 400); I.reset(); step(200); }
    }
    if (sc === "avatars") {
      w.enemies = []; w.shots = []; w.bubbles = [];
      step(2);
      w.drawPlayer = function (ctx) {
        ["kiz", "erkek", ""].forEach(function (g, gi) {
          for (var k = 0; k < 8; k++) {
            var pl = new Entities.Player(120 + k * 100, w.pixelHeight - 420 + gi * 120);
            pl.anim = 1; pl.onGround = true; pl.avatar = Entities.makeAvatar("Deneme" + k * 7, g);
            ctx.save(); ctx.translate(pl.x, pl.y); ctx.scale(1.6, 1.6); ctx.translate(-pl.x, -pl.y); pl.draw(ctx); ctx.restore();
          }
        });
      };
    }
    if (sc === "avatars5") {
      w.enemies = []; w.shots = []; w.bubbles = [];
      step(2);
      w.drawPlayer = function (ctx) {
        Object.keys(AVATARS_5).forEach(function (nm, k) {
          var pl = new Entities.Player(90 + (k % 9) * 100, w.pixelHeight - 440 + Math.floor(k / 9) * 130);
          pl.avatar = AVATARS_5[nm]; pl.onGround = k % 5 !== 4; pl.vx = k % 2 ? 200 : 0; pl.anim = k * 0.07; pl.facing = k % 4 === 3 ? -1 : 1;
          ctx.save(); ctx.translate(pl.x, pl.y); ctx.scale(1.6, 1.6); ctx.translate(-pl.x, -pl.y); pl.draw(ctx); ctx.restore();
        });
      };
    }
    if (sc === "avatar5oyun") { p.avatar = AVATARS_5[Object.keys(AVATARS_5)[6]]; p.vx = 150; }
    // checkpoint: 1. aşamanın kontrol noktası; checkpoint2: geçilmiş (açık) hâli
    if (sc === "checkpoint" || sc === "checkpoint2") {
      var ck = w.checkpoints[0];
      w.enemies = []; w.shots = [];
      p.x = ck.x + (sc === "checkpoint" ? -T * 4 : T * 3); p.y = ck.footY - p.h; p.facing = 1; w.snapCamera(); step(60);
    }
    if (sc === "sky" || sc === "tower" || sc === "brick") {
      var best = null;
      for (var r = 0; r < w.rows; r++) for (var c = 0; c < w.cols; c++) {
        if (sc === "sky" && !best && w.tiles[r][c] === "-" && r < 12 && c > 12) best = [c + 1, r];
        if (sc === "tower" && w.tiles[r][c] === "-" && r > 18) best = [c, 25];
        if (sc === "brick" && !best && w.tiles[r][c] === "=" && r > 18) best = [c + 1, 25];
      }
      p.x = best[0] * T; p.y = best[1] * T - p.h; w.enemies = []; w.shots = []; w.snapCamera(); step(20);
      if (sc === "brick") { I.jump = true; I.jumpPressed = true; step(16); }
    }
    // Efektler: senlik (4. art arda doğrudan ~0,1 sn sonra), levelend (4. sınıfta kutlamalı), dans (okul kapısında dansın ortası)
    if (sc === "senlik") {
      w.enemies = []; w.shots = []; step(3);
      for (var sh = 0; sh < 4; sh++) {
        var sa = efBalon(run, true), sg = sa && groundUnder(w, sa.bubble);
        if (!sa) break;
        if (sg != null) { p.x = sa.bubble.cx - p.w / 2 - 60; p.y = sg - p.h; p.vx = p.vy = 0; w.snapCamera(); }
        efDokun(run, sa, false);
      }
      step(6);
    }
    if (sc === "levelend") {
      w.enemies = []; w.shots = [];
      run.learned = run.targets.slice();
      Game._test.winLevel(); step(50);
      // Kutlamasız yolda yıldızlar starIn ile görünür (temel opacity 0); animasyonlar kapalı olduğundan son hâli elle verilir
      var endSt = document.createElement("style");
      endSt.textContent = "#screen-levelend:not(.fx) .end-stars .star{opacity:1;transform:none}";
      document.head.appendChild(endSt);
    }
    if (sc === "dans") {
      w.enemies = []; w.shots = [];
      p.x = w.flag.x - T * 5; p.y = w.flag.baseY - p.h; p.facing = 1; w.snapCamera();
      run.allFound = true; w.flag.open = true;
      step(60);
      for (var dq = 0; dq < 600 && !(w.entering && (w.entering.phase === "dance" ? w.entering.t >= 0.35 : w.entering.k > 0.35)); dq++) { I.right = !w.entering; step(1); }
    }
    if (sc === "school" || sc === "schoolopen" || sc === "enter") {
      w.enemies = []; w.shots = [];
      p.x = w.flag.x - T * 5; p.y = w.flag.baseY - p.h; p.facing = 1; w.snapCamera();
      if (sc !== "school") { run.allFound = true; w.flag.open = true; }
      step(60);
      if (sc === "enter") { for (var q = 0; q < 400 && !(w.entering && w.entering.k > 0.35); q++) { I.right = true; step(1); } }
    }
    Engine.ctx.setTransform(Engine.dpr, 0, 0, Engine.dpr, 0, 0);
    window.__r(Engine.ctx);
  });
})();
