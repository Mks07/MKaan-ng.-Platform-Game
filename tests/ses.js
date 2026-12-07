// Ses testi (calistir.sh ses): parçalar çevrimdışı üretilir, efektler ve müzik denetimi canlı denenir.
(function () {
  // Satırlar hemen yazılır: süre aşılırsa nerede kalındığı görünür
  var out = { push: function (s) { console.log("SES| " + s); } };
  function finish() {
    out.push("konsol hatalari: " + window.__errs.length + " " + window.__errs.slice(0, 5).join(" || "));
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Parçayı çevrimdışı çizer: { dur, peak, rms, silent }
  // 5. sınıf parçaları eski imzayla karşılaştırıldığından 44100 Hz ve tam boy; yoğunluklu çizimler hız için
  // 16000 Hz, 0-2. düzeyler yalnız ilk dörtte bir (ilk cümle), 3. düzey tam boy.
  async function render(n, level) {
    var SR = level === undefined ? 44100 : 16000, part = level === undefined || level === 3 ? 1 : 0.25;
    var len = Math.min(45, Music.info(n).sure * part + 0.5);
    var oc = new OfflineAudioContext(1, Math.ceil(len * SR), SR);
    var dur = Music.renderTo(oc, oc.destination, n, level);
    var buf = (await oc.startRendering()).getChannelData(0), peak = 0, sum = 0, bad = 0, N = Math.floor(dur * part * SR), silent = 0, run = 0;
    for (var k = 0; k < N; k++) {
      var v = Math.abs(buf[k]);
      if (v !== v) bad++;
      if (v > peak) peak = v;
      sum += v * v;
      run = v < 0.002 ? run + 1 : 0;
      if (run > silent) silent = run;
    }
    return { dur: dur, bad: bad, peak: peak * 0.32 * 0.35, rms: Math.sqrt(sum / N).toFixed(5), silent: silent / SR, empty: sum === 0 };
  }
  function broken(r) { return r.bad || r.peak > 0.8 || r.dur > 45 || r.empty || r.silent > 1; }

  window.addEventListener("load", async function () {
    try {
      var sigs = {}, levelSigs = {}, nLevel = 0, t0 = performance.now();
      for (var i = 0; i < Music.tracks.length; i++) {
        var n = Music.tracks[i], inf = Music.info(n);
        if (!inf.stil) {
          var r = await render(n);
          sigs[r.rms] = 1;
          out.push((broken(r) ? "HATA " : "ok ") + n + " sure=" + r.dur.toFixed(1) +
            " tepe=" + r.peak.toFixed(3) + " rms=" + r.rms + " en uzun sessizlik=" + r.silent.toFixed(2));
          continue;
        }
        // 4. sınıf parçası: dört yoğunluk düzeyi; her düzeyin imzası farklı olmalı
        var rs = [], bad = false, own = {};
        for (var y = 0; y < 4; y++) {
          var q = await render(n, y);
          rs.push(q); bad = bad || broken(q);
          own[q.rms] = 1; levelSigs[q.rms] = 1; nLevel++;
        }
        if (Object.keys(own).length !== 4) bad = true;
        var all = rs.map(function (q) { return q.rms; }).join("/");
        sigs[all] = 1;
        out.push((bad ? "HATA " : "ok ") + n + " stil=" + inf.stil + " bpm=" + inf.bpm + " dizi=" + inf.dizi +
          " sure=" + rs[0].dur.toFixed(1) + " tepe=" + Math.max.apply(null, rs.map(function (q) { return q.peak; })).toFixed(3) +
          " rms=" + all + " en uzun sessizlik=" + Math.max.apply(null, rs.map(function (q) { return q.silent; })).toFixed(2));
      }
      out.push("farkli parca: " + Object.keys(sigs).length + "/" + Music.tracks.length);
      out.push("farkli yogunluk: " + Object.keys(levelSigs).length + "/" + nLevel);
      // Komşu 4. sınıf bölümleri: aynı stil, aynı dizi ya da 12'den yakın tempo sayılır
      var st = {}, kSt = 0, kDz = 0, kTp = 0;
      for (var b = 0; b < 20; b++) {
        var a = Music.info("lvl" + b);
        st[a.stil] = 1;
        if (b > 0) {
          var p = Music.info("lvl" + (b - 1));
          if (p.stil === a.stil) kSt++;
          if (p.dizi === a.dizi) kDz++;
          if (Math.abs(p.bpm - a.bpm) < 12) kTp++;
        }
      }
      out.push("stil sayisi: " + Object.keys(st).length + " komsu ayni stil=" + kSt + " dizi=" + kDz + " yakin tempo=" + kTp);
      out.push("cizim suresi: " + Math.round(performance.now() - t0) + " ms");

      var started = 0, orig = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function () { started++; return orig.apply(this, arguments); };
      Sound.setEnabled(true); Music.setEnabled(true); Sound.unlock();
      var o = Sound.output();
      out.push("baglam: " + o.ctx.state);
      ["jump", "brick", "stomp", "land", "crumble", "fall", "gate", "school", "star", "tick", "correct", "wrong", "hurt", "win", "lose", "click"]
        .forEach(function (f) { Sound[f](); });
      out.push("efekt osilator: " + started);
      async function count(label, ms) { started = 0; await wait(ms); out.push(label + ": " + started); return started; }
      Music.play("theme0"); await count("muzik acik (>0)", 1500);
      Music.setEnabled(false); await wait(200); await count("muzik kapali (0)", 800);
      Music.setEnabled(true); await count("yeniden acik (>0)", 800);
      Sound.setEnabled(false); await wait(200); await count("ses kapali (0)", 800);
      Sound.setEnabled(true); Music.play("theme3"); await count("baska parca (>0)", 800);
      Music.play(null); await wait(300); await count("durdu (0)", 800);
      // Oyun durumuna bağlı müzik
      var asked = null, rp = Music.play;
      Music.play = function (n, s, y) { asked = n + "@" + (s || 1) + (y === undefined ? "" : "/" + y); };
      window.__u(1 / 60); out.push("menude: " + asked);
      Game.startLevel(10); window.__u(1 / 60); out.push("bolum 11: " + asked);
      Game.run.timeLeft = 20; window.__u(1 / 60); out.push("son 30 sn: " + asked);
      var ticks = 0, ot = Sound.tick; Sound.tick = function () { ticks++; };
      Game.run.timeLeft = 5.5; for (var q = 0; q < 120; q++) window.__u(1 / 60);
      Sound.tick = ot; out.push("2 sn'de geri sayim sesi: " + ticks + " (2)");
      Game.pause(); window.__u(1 / 60); out.push("duraklat: " + asked);
      // 4. sınıf: yoğunluk aşamayla, hız kalan süreyle
      Grades.set(4); Game.startLevel(4); var R = Game.run, dz = [], hz = [];
      [[0, false], [1, false], [2, false], [2, true]].forEach(function (c) {
        R.phase = c[0]; R.allFound = c[1]; window.__u(1 / 60); dz.push(asked);
      });
      R.phase = 0; R.allFound = false;
      [0.6, 0.5, 0.25, 30 / R.timeLimit].forEach(function (f) {
        R.timeLeft = R.timeLimit * f; window.__u(1 / 60); hz.push(asked.replace(/^.*@|\/.*$/g, ""));
      });
      out.push("4. sinif yogunluk: " + dz.join(" "));
      out.push("4. sinif hiz: " + hz.join(" ") + " sure=" + R.timeLimit);
      Grades.set(5);
      Music.play = rp;
      // Yoğunluk geçişi canlı: parça kesilmez, ölçü başında daha çok davul
      var hits = 0, ob = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function () { hits++; return ob.apply(this, arguments); };
      Music.play("lvl4", 1, 0); await wait(1500);
      var d0 = Music.durum(); hits = 0; await wait(1500); var h0 = hits;
      Music.play("lvl4", 1, 3); await wait(2500);
      hits = 0; await wait(1500); var h3 = hits, d3 = Music.durum();
      out.push("yogunluk gecisi: ad=" + d3.ad + " yogunluk=" + d0.yogunluk + ">" + d3.yogunluk + " kesilmedi=" + (d0.baslatma === d3.baslatma) +
        " davul=" + (h3 > h0) + " (" + h0 + "<" + h3 + ")");
      Music.play("lvl4", 1.25, 3); await wait(250); var ara = Music.durum().hiz;
      await wait(2000); var son = Music.durum().hiz.toFixed(2);
      out.push("hiz gecisi: ara=" + (ara > 1 && ara < 1.25) + " son=" + son + " kesilmedi=" + (Music.durum().baslatma === d0.baslatma));
      AudioBufferSourceNode.prototype.start = ob;
      Music.play(null); await wait(200);
      document.getElementById("set-music").click();
      out.push("ayar dugmesi: " + Music.enabled + " " + document.getElementById("set-music").getAttribute("aria-pressed"));
    } catch (e) { out.push("ISTISNA " + e.stack); }
    finish();
  });
})();
