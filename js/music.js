// Arka plan müziği: WebAudio ile üretilen özgün ezgiler (ses dosyası yok). Global: window.Music
// audio.js'ten sonra yüklenir; ses bağlamını Sound.output() ile paylaşır.
// "Ses" kapalıysa müzik de susar; "Müzik" ayarı yalnız müziği kapatır.
(function () {
  "use strict";

  var PREF_KEY = "kelimeKosusu.music";
  var LOOKAHEAD = 0.35;  // s: bu kadar ilerisi önceden planlanır
  var VOLUME = 0.32;

  var MODES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    mixo: [0, 2, 4, 5, 7, 9, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    // Pentatonik: 7 basamak korunur (oktav hesabı değişmesin); 4. ve 7. basamak komşusunu yineler
    penta: [0, 2, 4, 4, 7, 9, 9]
  };

  // root: MIDI; prog: 8 ölçünün akor dereceleri (0 = birinci derece)
  var TRACKS = {
    menu:   { root: 60, mode: "major",  bpm: 96,  seed: 11, prog: [0, 4, 5, 3, 0, 3, 4, 0] },
    theme0: { root: 60, mode: "major",  bpm: 116, seed: 21, prog: [0, 3, 4, 0, 5, 3, 4, 0] },
    theme1: { root: 62, mode: "mixo",   bpm: 112, seed: 34, prog: [0, 6, 3, 0, 0, 6, 3, 0] },
    theme2: { root: 65, mode: "major",  bpm: 120, seed: 47, prog: [0, 5, 3, 4, 0, 5, 4, 0] },
    theme3: { root: 57, mode: "dorian", bpm: 108, seed: 58, prog: [0, 3, 0, 4, 0, 6, 3, 0] },
    theme4: { root: 67, mode: "mixo",   bpm: 118, seed: 63, prog: [0, 3, 6, 3, 0, 4, 6, 0] },
    theme5: { root: 58, mode: "major",  bpm: 122, seed: 79, prog: [0, 1, 4, 0, 5, 1, 4, 0] },
    theme6: { root: 64, mode: "dorian", bpm: 104, seed: 86, prog: [0, 6, 3, 0, 2, 6, 3, 0] },
    theme7: { root: 60, mode: "lydian", bpm: 100, seed: 95, prog: [0, 1, 0, 4, 5, 1, 4, 0] }
  };

  // 4. sınıf: her bölümün kendi parçası (lvl0-lvl19; bölümün music alanı). Kök, dizi, akor,
  // tohum ve dalga bölüme göre döner; tempo bölüm ilerledikçe 108'den 124'e çıkar.
  (function () {
    var ROOTS = [60, 62, 65, 67, 64, 57, 59, 62, 60, 65, 63, 67, 58, 60, 64, 62, 57, 65, 67, 60];
    var MODE_LIST = ["major", "penta", "mixo", "lydian", "major", "penta", "mixo"];
    var PROGS = [
      [0, 3, 4, 0, 5, 3, 4, 0], [0, 4, 5, 3, 0, 3, 4, 0], [0, 5, 3, 4, 0, 5, 4, 0],
      [0, 3, 0, 4, 3, 0, 4, 0], [0, 1, 4, 0, 5, 1, 4, 0], [0, 4, 3, 4, 0, 4, 3, 0],
      [0, 5, 1, 4, 0, 5, 1, 4], [0, 3, 5, 4, 0, 3, 4, 0]
    ];
    var LEADS = ["triangle", "square", "sine", "triangle", "square"];
    var PLUCKS = ["sine", "triangle", "square"];
    for (var i = 0; i < 20; i++) {
      TRACKS["lvl" + i] = {
        root: ROOTS[i], mode: MODE_LIST[i % MODE_LIST.length],
        bpm: 108 + Math.round(i * 16 / 19), seed: 107 + i * 23,
        prog: PROGS[(i * 3) % PROGS.length],
        lead: LEADS[i % LEADS.length], pluck: PLUCKS[i % PLUCKS.length]
      };
    }
  })();

  function rng(seed) {
    var s = (seed * 2654435761) >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  // Derece -> MIDI
  function pitch(tr, deg) {
    var sc = MODES[tr.mode], oct = Math.floor(deg / 7);
    return tr.root + oct * 12 + sc[((deg % 7) + 7) % 7];
  }

  // Ölçü ritimleri (sekizlik adımlar: [başlangıç, süre])
  var RHYTHMS = [
    [[0, 2], [2, 1], [3, 1], [4, 2], [6, 2]],
    [[0, 1], [1, 1], [2, 2], [4, 1], [5, 1], [6, 2]],
    [[0, 3], [3, 1], [4, 2], [6, 1], [7, 1]],
    [[0, 2], [2, 2], [4, 4]]
  ];

  // 16 ölçülük ezgi: A A' B A (4'er ölçü). Olaylar adım sırasına göre döner.
  var cache = {};
  function compose(name) {
    if (cache[name]) return cache[name];
    var tr = TRACKS[name];
    if (!tr) return null;
    var rand = rng(tr.seed), ev = [], bars = 16, b, i;
    function phrase() {
      var out = [], prev = 0;
      for (var k = 0; k < 4; k++) {
        var rh = RHYTHMS[k === 3 ? 3 : Math.floor(rand() * 3)], bar = [];
        for (var n = 0; n < rh.length; n++) {
          // güçlü vuruşta akor sesi, zayıfta komşu ses
          var strong = rh[n][0] % 4 === 0;
          var off = strong ? [0, 2, 4][Math.floor(rand() * 3)] : prev + (rand() < 0.5 ? -1 : 1);
          off = Math.max(-2, Math.min(7, off));
          prev = off;
          bar.push([rh[n][0], rh[n][1], off]);
        }
        out.push(bar);
      }
      return out;
    }
    var A = phrase(), B = phrase();
    for (b = 0; b < bars; b++) {
      var part = Math.floor(b / 4), chord = tr.prog[b % 8], base = b * 8;
      var bar = (part === 2 ? B : A)[b % 4];
      var last = b === bars - 1;
      if (last) bar = [[0, 6, 0]];
      for (i = 0; i < bar.length; i++) {
        var d = chord + bar[i][2];
        if (part === 1 && bar[i][0] === 6 && !last) d += 1; // A' küçük çeşitleme
        if (d > 9) d -= 7;
        ev.push({ s: base + bar[i][0], d: bar[i][1], m: pitch(tr, d + 7), k: "lead" });
      }
      // Bas
      ev.push({ s: base, d: 3, m: pitch(tr, chord - 14), k: "bass" });
      ev.push({ s: base + 4, d: 2, m: pitch(tr, chord - 10), k: "bass" });
      // Eşlik (kırık akor)
      [2, 3, 6, 7].forEach(function (st, n) {
        ev.push({ s: base + st, d: 1, m: pitch(tr, chord + [0, 2, 4, 2][n]), k: "pluck" });
      });
      // Hafif vurmalı
      for (i = 0; i < 8; i += 2) ev.push({ s: base + i, d: 1, m: 0, k: i % 4 === 0 ? "thump" : "tick" });
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    cache[name] = { events: ev, steps: bars * 8, bpm: tr.bpm, waves: { lead: tr.lead, pluck: tr.pluck } };
    return cache[name];
  }

  var VOICES = {
    lead:  { type: "triangle", vol: 0.30 },
    bass:  { type: "sine",     vol: 0.42 },
    pluck: { type: "sine",     vol: 0.13 },
    thump: { type: "sine",     vol: 0.22 },
    tick:  { type: "square",   vol: 0.02 }
  };

  // waves: parçaya özgü dalga biçimi ({ lead, pluck }); sonradan seçilen kare dalga sert olduğundan kısılır
  function playNote(ac, dest, ev, t, stepDur, waves) {
    var v = VOICES[ev.k], osc = ac.createOscillator(), g = ac.createGain();
    var dur = Math.max(0.06, ev.d * stepDur * 0.92);
    var type = (waves && waves[ev.k]) || v.type;
    var vol = type !== v.type && type === "square" ? v.vol * 0.45 : v.vol;
    osc.type = type;
    if (ev.k === "thump") {
      dur = 0.1;
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + dur);
    } else if (ev.k === "tick") {
      dur = 0.03;
      osc.frequency.setValueAtTime(5200, t);
    } else {
      osc.frequency.setValueAtTime(440 * Math.pow(2, (ev.m - 69) / 12), t);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  // ------------------------------------------------------------------
  var current = null;   // istenen parça adı
  var tempo = 1;
  var bus = null;       // çalan parçanın ses düğümü
  var playing = null;   // { name, data, idx, loopStart }
  var timer = null;
  var duckUntil = 0;

  function readPref() {
    try { if (window.localStorage.getItem(PREF_KEY) === "0") return false; } catch (e) { /* yok */ }
    return true;
  }

  function wanted() {
    return current && Music.enabled && window.Sound && window.Sound.enabled && !document.hidden;
  }

  function halt() {
    playing = null;
    if (!bus) return;
    var b = bus;
    bus = null;
    try {
      var out = window.Sound.output();
      b.gain.cancelScheduledValues(out.ctx.currentTime);
      b.gain.setTargetAtTime(0, out.ctx.currentTime, 0.08);
    } catch (e) { /* yok say */ }
    window.setTimeout(function () { try { b.disconnect(); } catch (e) { /* yok say */ } }, 600);
  }

  function tick() {
    try {
      if (!wanted()) { if (playing) halt(); return; }
      var out = window.Sound.output(false);   // bağlam yoksa oluşturmaz (ilk dokunuş beklenir)
      if (!out || out.ctx.state !== "running") return;
      var ac = out.ctx, now = ac.currentTime;
      if (playing && playing.name !== current) halt();
      if (!playing) {
        var data = compose(current);
        if (!data) return;
        bus = ac.createGain();
        bus.gain.setValueAtTime(0.0001, now);
        bus.gain.linearRampToValueAtTime(VOLUME, now + 0.6);
        bus.connect(out.master);
        playing = { name: current, data: data, idx: 0, step: 0, time: now + 0.1, ducked: false };
      }
      // Konuşma sırasında müzik kısılır
      var duck = Date.now() < duckUntil;
      if (duck !== playing.ducked) {
        playing.ducked = duck;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(duck ? VOLUME * 0.22 : VOLUME, now, 0.12);
      }
      var sd = 30 / (playing.data.bpm * tempo);   // sekizlik süre
      if (playing.time < now - 0.5) playing.time = now + 0.05; // uzun duraklama sonrası birikeni atla
      while (playing.time < now + LOOKAHEAD) {
        var ev = playing.data.events;
        while (playing.idx < ev.length && ev[playing.idx].s === playing.step) {
          playNote(ac, bus, ev[playing.idx], playing.time, sd, playing.data.waves);
          playing.idx++;
        }
        playing.step++;
        playing.time += sd;
        if (playing.step >= playing.data.steps) { playing.step = 0; playing.idx = 0; }
      }
    } catch (e) { /* müzik çalınamadı, oyun sürer */ }
  }

  var Music = {
    enabled: readPref(),

    // Aynı parça yeniden istenirse kesilmeden sürer. name null ise susar. speed: 1 normal hız
    play: function (name, speed) {
      current = name || null;
      tempo = speed || 1;
      if (!timer) timer = window.setInterval(tick, 90);
    },
    stop: function () { current = null; tick(); },

    setEnabled: function (on) {
      Music.enabled = !!on;
      try { window.localStorage.setItem(PREF_KEY, on ? "1" : "0"); } catch (e) { /* yok say */ }
      tick();
    },

    // ms boyunca müziği kıs (sesli okuma için)
    duck: function (ms) { duckUntil = ms > 0 ? Date.now() + ms : 0; },

    trackFor: function (themeIndex) { return "theme" + (((themeIndex % 8) + 8) % 8); },
    tracks: Object.keys(TRACKS),
    // Bu adda parça var mı (ör. 4. sınıf bölümünün music alanı)
    has: function (name) { return !!(name && Object.prototype.hasOwnProperty.call(TRACKS, name)); },

    // Test için: parçayı verilen (çevrimdışı) bağlama yazar, süreyi döndürür
    renderTo: function (ac, dest, name) {
      var d = compose(name), sd = 30 / d.bpm;
      d.events.forEach(function (ev) { playNote(ac, dest, ev, ev.s * sd, sd, d.waves); });
      return d.steps * sd;
    }
  };

  document.addEventListener("visibilitychange", tick);
  window.Music = Music;
})();
