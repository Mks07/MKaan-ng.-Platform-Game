// Ses testi (calistir.sh ses): parçalar çevrimdışı üretilir, efektler ve müzik denetimi canlı denenir.
(function () {
  var out = [];
  function finish() {
    out.push("konsol hatalari: " + window.__errs.length + " " + window.__errs.slice(0, 5).join(" || "));
    out.forEach(function (s) { console.log("SES| " + s); });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  window.addEventListener("load", async function () {
    try {
      var sigs = {};
      for (var i = 0; i < Music.tracks.length; i++) {
        var n = Music.tracks[i];
        var oc = new OfflineAudioContext(1, 44100 * 45, 44100);
        var dur = Music.renderTo(oc, oc.destination, n);
        var buf = (await oc.startRendering()).getChannelData(0), peak = 0, sum = 0, bad = 0, N = Math.floor(dur * 44100), silent = 0, run = 0;
        for (var k = 0; k < N; k++) {
          var v = Math.abs(buf[k]);
          if (v !== v) bad++;
          if (v > peak) peak = v;
          sum += v * v;
          run = v < 0.002 ? run + 1 : 0;
          if (run > silent) silent = run;
        }
        var sig = Math.sqrt(sum / N).toFixed(5);
        sigs[sig] = 1;
        out.push((bad || peak * 0.32 * 0.35 > 0.8 || dur > 45 || sum === 0 || silent > 44100 ? "HATA " : "ok ") + n + " sure=" + dur.toFixed(1) +
          " tepe=" + (peak * 0.32 * 0.35).toFixed(3) + " rms=" + sig + " en uzun sessizlik=" + (silent / 44100).toFixed(2));
      }
      out.push("farkli parca: " + Object.keys(sigs).length + "/" + Music.tracks.length);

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
      Music.play = function (n, s) { asked = n + "@" + (s || 1); };
      window.__u(1 / 60); out.push("menude: " + asked);
      Game.startLevel(10); window.__u(1 / 60); out.push("bolum 11: " + asked);
      Game.run.timeLeft = 20; window.__u(1 / 60); out.push("son 30 sn: " + asked);
      var ticks = 0, ot = Sound.tick; Sound.tick = function () { ticks++; };
      Game.run.timeLeft = 5.5; for (var q = 0; q < 120; q++) window.__u(1 / 60);
      Sound.tick = ot; out.push("2 sn'de geri sayim sesi: " + ticks + " (2)");
      Game.pause(); window.__u(1 / 60); out.push("duraklat: " + asked);
      Music.play = rp;
      document.getElementById("set-music").click();
      out.push("ayar dugmesi: " + Music.enabled + " " + document.getElementById("set-music").getAttribute("aria-pressed"));
    } catch (e) { out.push("ISTISNA " + e.stack); }
    finish();
  });
})();
