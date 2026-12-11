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
  // 16000 Hz ve yalnız ilk dörtte bir (ilk cümle; 3. düzeyin zil vuruşu ve dolgusu da içindedir): 25 parça
  // tarayıcının 60 sn'sine sığsın diye.
  async function render(n, level) {
    var SR = level === undefined ? 44100 : 16000, part = level === undefined ? 1 : 0.25;
    var len = Math.min(45, Music.info(n).sure * part + 0.5);
    var oc = new OfflineAudioContext(1, Math.ceil(len * SR), SR);
    var dur = Music.renderTo(oc, oc.destination, n, level, part < 1 ? len : 0);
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
      var sigs = {}, levelSigs = {}, nLevel = 0, t0 = performance.now(), musicRms = [];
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
        musicRms.push(+rs[0].rms);
        out.push((bad || !inf.amb ? "HATA " : "ok ") + n + " stil=" + inf.stil + " amb=" + inf.amb + " bpm=" + inf.bpm + " dizi=" + inf.dizi +
          " sure=" + rs[0].dur.toFixed(1) + " tepe=" + Math.max.apply(null, rs.map(function (q) { return q.peak; })).toFixed(3) +
          " rms=" + all + " en uzun sessizlik=" + Math.max.apply(null, rs.map(function (q) { return q.silent; })).toFixed(2));
      }
      out.push("farkli parca: " + Object.keys(sigs).length + "/" + Music.tracks.length);
      out.push("farkli yogunluk: " + Object.keys(levelSigs).length + "/" + nLevel);
      // Komşu 4. sınıf bölümleri: aynı stil, aynı dizi ya da 12'den yakın tempo sayılır
      var st = {}, kSt = 0, kDz = 0, kTp = 0, nLvl = Music.tracks.filter(function (x) { return /^lvl\d+$/.test(x); }).length;
      for (var b = 0; b < nLvl; b++) {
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
      // Ortam sesi çevrimdışı: her sahne 12 sn; düzey müziğin (VOLUME 0.32 ile ana çıkışa giden) en kısığının yarısından az
      var ambRms = 0, ambPeak = 0, ambLine = [];
      for (var si = 0; si < Music.sahneler.length; si++) {
        var sc = Music.sahneler[si], SRa = 16000, oca = new OfflineAudioContext(1, 12 * SRa, SRa);
        var ra = Music.ortamTo(oca, oca.destination, sc, 12);
        var ba = (await oca.startRendering()).getChannelData(0), sa = 0;
        for (var k2 = 0; k2 < ba.length; k2++) sa += ba[k2] * ba[k2];
        var rr = Math.sqrt(sa / ba.length);
        if (rr > ambRms) ambRms = rr;
        if (ra.dugum > ambPeak) ambPeak = ra.dugum;
        ambLine.push(sc + "=" + rr.toFixed(4) + "/" + ra.olay + "/" + ra.dugum);
      }
      var musicMin = Math.min.apply(null, musicRms) * 0.32;
      out.push("ortam cizimi (rms/olay/dugum): " + ambLine.join(" "));
      out.push("ortam duzeyi: en cok=" + ambRms.toFixed(4) + " muzik en az=" + musicMin.toFixed(4) + " altinda=" + (ambRms < musicMin * 0.5));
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
      // Ortam sesi canlı: parçayla başlar, parça değişince değişir, duck ile kısılır; null, tema, gizli sekme, müzik / ses kapalı susar
      var lvls = Grades.get(4).levels, uy = 0;
      lvls.forEach(function (lv) { var mi = Music.info(lv.music); if (mi && mi.amb === lv.bg) uy++; });
      Music.play("lvl4", 1, 0); await wait(400);
      var a1 = Music.durum(), basla = a1.ortam === "col" && a1.ortamDugum >= 4;
      Music.play("lvl3", 1, 0); await wait(2200);
      var a2 = Music.durum(), degisti = a2.ortam === "deniz" && a2.baslatma > a1.baslatma, normal = a2.ortamDuzey;
      Music.duck(3000); await wait(500); var kisik = normal > 0.5 && Music.durum().ortamDuzey < normal * 0.5; Music.duck(0);
      Music.play("lvl7", 1, 0); await wait(1500); var a3 = Music.durum(), gece = a3.ortam === "gece" && a3.ortamEnCok > 1;
      Music.play(null); await wait(300); var durdu = Music.durum().ortam === null;
      Music.play("theme0"); await wait(400); var tema = Music.durum().ortam;
      Music.play("lvl4"); await wait(400); var once = Music.durum().ortam === "col";
      Object.defineProperty(document, "hidden", { configurable: true, get: function () { return true; } });
      document.dispatchEvent(new Event("visibilitychange")); await wait(300);
      var gizli = once && Music.durum().ortam === null;
      delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); await wait(400);
      var geri = Music.durum().ortam === "col";
      Music.setEnabled(false); await wait(200); var mk = Music.durum().ortam === null; Music.setEnabled(true); await wait(400);
      Sound.setEnabled(false); await wait(200); var sk = Music.durum().ortam === null; Sound.setEnabled(true);
      out.push("ortam: sahne=" + Music.sahneler.length + " uyum=" + uy + "/" + lvls.length + " basladi=" + basla + " degisti=" + degisti +
        " kisik=" + kisik + " gece=" + gece + " dugum=" + Math.max(ambPeak, a1.ortamEnCok, a2.ortamEnCok, a3.ortamEnCok) +
        " durdu=" + durdu + " tema=" + tema + " gizli=" + gizli + "/" + geri + " muzik kapali=" + mk + " ses kapali=" + sk);
      Music.play(null); await wait(200);
      document.getElementById("set-music").click();
      out.push("ayar dugmesi: " + Music.enabled + " " + document.getElementById("set-music").getAttribute("aria-pressed"));
    } catch (e) { out.push("ISTISNA " + e.stack); }
    finish();
  });
})();
