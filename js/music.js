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
    penta: [0, 2, 4, 4, 7, 9, 9],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    harmMinor: [0, 2, 3, 5, 7, 8, 11],
    pentaMinor: [0, 3, 3, 5, 7, 10, 10],
    // Blues: majör pentatonik + küçük 3. ve küçük 7. (7 basamak)
    blues: [0, 2, 3, 4, 7, 9, 10]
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

  // 4. sınıf: bölüm başına stilli parça (lvl0-lvl24; bölümün music alanı). Izgara on altılıktır.
  // Stil: beats (ölçüdeki vuruş), swing (0.5 düz, 0.67 üçleme), mel (ezgi ritimleri; sonuncusu cümle sonu),
  // bass ([adım, süre, akor kökünden basamak]), bass0 (yoğunluk 0 basi; yoksa yarım ölçüler), comp
  // ([adım, süre, [akor sesleri]]), davul: k0 (yoğunluk 0), k, s (trampet), h8, h16, oh (açık zil), k3 (dolu davul),
  // cl (iki ölçülük clave, her düzeyde), dalgalar: lead, comp, bass, ctr (kontrmelodi; "bell" = çan tınısı).
  // Stil bölümün sahnesinden gelir (SCENE_STYLE).
  function every(n, step, from) { var a = []; for (var i = from || 0; i < n; i += step) a.push(i); return a; }
  // Dörtnala: her vuruşta "da-da-dum" (on altılık, on altılık, sekizlik)
  var GALLOP = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
  var STYLES = {
    // orman: canlı, ilerleyen; sekizlik oktav bas, 3-3-2 akor vuruşu, yükselen noktalı ezgi
    macera: {
      beats: 4, swing: 0.5, w: ["square", "triangle", "triangle", "sawtooth"],
      mel: [[[0, 3], [3, 1], [4, 4], [8, 3], [11, 1], [12, 4]], [[0, 2], [2, 2], [4, 2], [6, 2], [8, 6], [14, 2]],
        [[0, 6], [6, 2], [8, 2], [10, 2], [12, 4]], [[0, 4], [4, 4], [8, 8]]],
      bass: every(16, 2).map(function (s) { return [s, 2, s % 4 ? 7 : 0]; }),
      comp: [[0, 3, [0, 2, 4]], [3, 3, [0, 2, 4]], [6, 2, [0, 2, 4]], [12, 2, [0, 2, 4]]],
      k: [0, 6, 8], s: [4, 12], k3: [0, 3, 6, 8, 11], oh: [14]
    },
    // sehir: funk; hafif swing, oktav sıçrayan bas, senkoplu yedili akor
    funk: {
      beats: 4, swing: 0.6, w: ["square", "triangle", "sine", "triangle"],
      mel: [[[0, 2], [3, 2], [6, 2], [8, 4], [14, 2]], [[2, 2], [4, 1], [5, 3], [10, 2], [12, 4]],
        [[0, 1], [1, 1], [2, 4], [8, 2], [11, 5]], [[0, 3], [3, 13]]],
      bass: [[0, 2, 0], [3, 1, 7], [6, 2, 0], [8, 1, 0], [10, 2, 7], [13, 1, 0], [14, 2, 7]],
      bass0: [[0, 6, 0], [8, 6, 0]],
      comp: [[2, 1, [2, 4, 6]], [5, 1, [2, 4, 6]], [10, 1, [2, 4, 6]], [13, 1, [2, 4, 6]]],
      k0: [0, 10], k: [0, 7, 10], s: [4, 12], k3: [0, 3, 7, 10], oh: [6, 14]
    },
    // bulut: havadar; lidyen, arp gibi yayılan eşlik, hafif davul
    hava: {
      beats: 4, swing: 0.5, w: ["triangle", "sine", "sine", "sine"],
      mel: [[[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 2], [2, 2], [4, 4], [8, 2], [10, 6]],
        [[0, 8], [8, 8]], [[0, 4], [4, 12]]],
      bass: [[0, 3, 0], [4, 2, 4], [8, 3, 0], [12, 2, 2]], bass0: [[0, 16, 0]],
      comp: every(16, 2).map(function (s) { return [s, 2, [[0, 4, 7, 9][(s / 2) % 4]]]; }),
      k: [0, 8], s: [12], h8: [4, 12], h16: every(16, 2), k3: [0, 8, 10]
    },
    // deniz: sakin dalga; üçleme (6/8 hissi), sinüs, beşik gibi sallanan kırık akor
    dalga: {
      beats: 4, swing: 0.67, w: ["sine", "sine", "sine", "triangle"],
      mel: [[[0, 6], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 4], [12, 4]], [[2, 4], [6, 2], [8, 8]], [[0, 16]]],
      bass: [[0, 6, 0], [6, 2, 4], [8, 6, 2], [14, 2, 4]], bass0: [[0, 8, 0], [8, 8, 4]],
      comp: every(16, 2).map(function (s) { return [s, 2, [[0, 2, 4, 2][(s / 2) % 4]]]; }),
      k: [0, 8], s: [12], h8: [4, 12], h16: every(16, 2), k3: [0, 6, 8]
    },
    // çöl: western; bas ve zil dörtnala, ıslık gibi sinüs ezgi, "bum-çak" akor
    western: {
      beats: 4, swing: 0.5, w: ["sine", "triangle", "triangle", "square"],
      mel: [[[0, 6], [6, 2], [8, 6], [14, 2]], [[0, 2], [2, 2], [4, 8], [12, 4]], [[0, 4], [4, 2], [6, 2], [8, 8]],
        [[0, 4], [4, 12]]],
      bass: GALLOP.map(function (s) { return [s, s % 4 === 2 ? 2 : 1, s % 4 === 2 && s % 8 === 6 ? 4 : 0]; }),
      comp: [[4, 2, [0, 2, 4]], [12, 2, [0, 2, 4]]],
      k0: [0, 8], k: [0, 2, 8, 10], s: [4, 12], h8: GALLOP, h16: GALLOP, k3: [0, 1, 2, 8, 9, 10], oh: [6, 14]
    },
    // kar: kış valsi; çan tınılı ezgi, 2 ve 3'te tek tek çalınan akor sesleri, kızak zili gibi zil
    kis: {
      beats: 3, swing: 0.5, w: ["bell", "sine", "sine", "triangle"],
      mel: [[[0, 4], [4, 4], [8, 4]], [[0, 6], [6, 2], [8, 4]], [[0, 2], [2, 2], [4, 8]], [[0, 12]]],
      bass: [[0, 4, 0], [8, 4, 4]], bass0: [[0, 12, 0]],
      comp: [[4, 2, [2]], [6, 2, [4]], [8, 2, [2]], [10, 2, [4]]],
      k: [0], s: [8], h8: [4, 8], h16: every(12, 2), k3: [0, 8]
    },
    // gece: gizem; seyrek ezgi, uzun bas, yumuşak eşlik, ara on altılıklarda zil
    gizem: {
      beats: 4, swing: 0.5, w: ["sine", "triangle", "sine", "sine"],
      mel: [[[0, 6], [8, 4]], [[2, 4], [8, 8]], [[0, 4], [6, 2], [8, 6]], [[0, 16]]],
      bass: [[0, 6, 0], [6, 2, 0], [8, 4, 0], [12, 4, -1]], bass0: [[0, 8, 0], [8, 8, 0]],
      comp: [[4, 2, [0, 2]], [12, 2, [2, 4]]],
      k: [0, 10], s: [8], h8: [4, 12], h16: every(16, 2, 1), k3: [0, 6, 10], oh: [14]
    },
    // gün batımı: latin; 3-2 clave (her düzeyde), tumbao bas, montuno eşlik
    latin: {
      beats: 4, swing: 0.5, w: ["triangle", "triangle", "sine", "sine"],
      mel: [[[0, 3], [3, 3], [6, 2], [8, 4], [12, 2], [14, 2]], [[2, 2], [4, 2], [6, 4], [10, 2], [12, 4]],
        [[0, 3], [3, 3], [6, 4], [12, 4]], [[0, 3], [3, 3], [6, 10]]],
      bass: [[0, 2, 0], [6, 6, 4], [12, 4, 7]], bass0: [[0, 6, 0], [6, 10, 4]],
      comp: [[0, 1, [0, 4]], [3, 1, [2]], [6, 1, [0, 4]], [8, 1, [2]], [10, 1, [0, 4]], [13, 1, [2]], [14, 2, [4]]],
      cl: [[0, 6, 12], [4, 8]], k: [0, 10], s: [12], k3: [0, 6, 10]
    }
  };

  // Sahneler grades.js BGS sırasıyla: p. bölümün sahnesi SCENES[p % 8]; stil sahneden gelir
  var SCENES = ["orman", "sehir", "bulut", "deniz", "col", "kar", "gunbatimi", "gece"];
  var SCENE_STYLE = { orman: "macera", sehir: "funk", bulut: "hava", deniz: "dalga", col: "western", kar: "kis",
    gunbatimi: "latin", gece: "gizem" };
  // Bölüm sırası (p): [tempo, dizi, kök, akor dizisi]. Komşu bölümler tempo (>= 12) ve dizi bakımından uzak;
  // aynı sahne her 8 bölümde başka tempo, dizi ve kökle gelir; sonraki bölümler biraz daha hızlı.
  var LVL = [
    [120, "major", 60, 0],      [104, "dorian", 62, 5],     [116, "lydian", 65, 4],     [86, "penta", 60, 1],
    [140, "mixo", 62, 6],       [108, "major", 67, 1],      [122, "dorian", 57, 5],     [90, "harmMinor", 57, 3],
    [128, "mixo", 58, 6],       [110, "blues", 60, 7],      [124, "penta", 67, 0],      [88, "major", 62, 1],
    [148, "harmMinor", 59, 3],  [114, "lydian", 64, 4],     [128, "harmMinor", 62, 3],  [96, "aeolian", 55, 2],
    [136, "dorian", 62, 5],     [116, "mixo", 63, 6],       [130, "major", 65, 1],      [94, "dorian", 57, 5],
    [156, "major", 64, 8],      [120, "aeolian", 60, 2],    [134, "mixo", 60, 6],       [102, "pentaMinor", 58, 2],
    [144, "aeolian", 64, 2]
  ];
  var PROGS = [
    [0, 3, 4, 0, 5, 3, 4, 0],   // 0 majör
    [0, 4, 5, 3, 0, 3, 4, 0],   // 1 majör
    [0, 5, 6, 0, 3, 5, 4, 0],   // 2 eolyen: i VI VII i iv VI v i
    [0, 3, 4, 0, 5, 3, 4, 0],   // 3 armonik minör
    [0, 1, 0, 1, 5, 1, 4, 0],   // 4 lidyen
    [0, 3, 0, 3, 0, 6, 3, 0],   // 5 doryen
    [0, 6, 3, 0, 0, 6, 3, 0],   // 6 miksolidyen
    [0, 3, 0, 0, 3, 3, 0, 4],   // 7 blues
    [0, 3, 0, 4, 0, 3, 4, 0]    // 8 kır (I IV I V)
  ];
  var HARM = { pentaMinor: "aeolian", blues: "mixo", penta: "major" };
  LVL.forEach(function (r, i) {
    var scene = SCENES[i % SCENES.length];
    TRACKS["lvl" + i] = {
      style: SCENE_STYLE[scene], amb: scene, bpm: r[0], mode: r[1], harm: HARM[r[1]] || r[1], root: r[2],
      prog: PROGS[r[3]], seed: 211 + i * 37
    };
  });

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
  // menu ve theme0-7 (5. sınıf) bu yolla üretilir; yoğunluk yoktur, sekizlik ızgara.
  var cache = {};
  function composeClassic(name) {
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
    cache[name] = { events: ev, steps: bars * 8, bar: 8, spb: 2, bpm: tr.bpm, swing: 0.5, waves: { lead: tr.lead, pluck: tr.pluck } };
    return cache[name];
  }

  // Stilli parça (lvl*): on altılık ızgara, A A' B A, 16 ölçü. level 0-3 yoğunluk; önbellek ad + düzey.
  // 0 sade (ezgi, sade bas, eşlik, hafif davul); 1 + sekizlik zil, tam bas; 2 + on altılık zil, trampet,
  // kontrmelodi; 3 + dolgu, zil vuruşu, dolu davul.
  function pitchIn(tr, mode, deg) {
    var sc = MODES[mode], oct = Math.floor(deg / 7);
    return tr.root + oct * 12 + sc[((deg % 7) + 7) % 7];
  }
  function composeStyle(name, level) {
    var key = name + "|" + level;
    if (cache[key]) return cache[key];
    var tr = TRACKS[name], st = STYLES[tr.style];
    var B = st.beats * 4, bars = 16, half = st.beats === 3 ? B : B / 2;
    var rand = rng(tr.seed), ev = [], b, i, n;
    var mel = st.mel, last = mel.length - 1;
    function phrase() {
      var out = [], prev = 0;
      for (var k = 0; k < 4; k++) {
        var rh = mel[k === 3 ? last : Math.floor(rand() * last)], bar = [];
        for (var j = 0; j < rh.length; j++) {
          var strong = rh[j][0] % 4 === 0;
          var off = strong ? [0, 2, 4][Math.floor(rand() * 3)] : prev + (rand() < 0.5 ? -1 : 1);
          off = Math.max(-2, Math.min(7, off));
          prev = off;
          bar.push([rh[j][0], rh[j][1], off]);
        }
        out.push(bar);
      }
      return out;
    }
    var A = phrase(), Bp = phrase();
    // Yoğunluk 0 basi: verilmemişse yarım ölçü başlarındaki bas notaları uzatılır
    var bass0 = st.bass0 || (function () {
      var keep = st.bass.filter(function (x) { return x[0] % half === 0; });
      return keep.map(function (x, j) { return [x[0], (j + 1 < keep.length ? keep[j + 1][0] : B) - x[0], x[2]]; });
    })();
    var bassPat = level >= 1 ? st.bass : bass0;
    var kick = level >= 3 ? (st.k3 || st.k) : level >= 1 ? st.k : (st.k0 || [0]);
    var hats = level >= 2 ? (st.h16 || every(B, 1)) : level >= 1 ? (st.h8 || every(B, 2)) : [];
    function push(s, d, m, k) { ev.push({ s: s, d: d, m: m, k: k }); }
    for (b = 0; b < bars; b++) {
      var part = Math.floor(b / 4), chord = tr.prog[b % 8], base = b * B, endBar = b === bars - 1;
      var bar = endBar ? [[0, B - 2, 0]] : (part === 2 ? Bp : A)[b % 4];
      for (i = 0; i < bar.length; i++) {
        var d = chord + bar[i][2];
        if (part === 1 && bar[i][0] >= B - 4 && !endBar) d += 1; // A' küçük çeşitleme
        if (d > 9) d -= 7;
        push(base + bar[i][0], bar[i][1], pitchIn(tr, tr.mode, d + 7), "lead");
      }
      bassPat.forEach(function (x) { push(base + x[0], x[1], pitchIn(tr, tr.harm, chord + x[2] - 14), "bass"); });
      st.comp.forEach(function (x) {
        x[2].forEach(function (t) { push(base + x[0], x[1], pitchIn(tr, tr.harm, chord + t), "comp"); });
      });
      if (level >= 2) {
        // Kontrmelodi: akorun 5'inden inen yavaş ses
        var c3 = B - B / 4;
        push(base, half === B ? B / 2 : half, pitchIn(tr, tr.harm, chord + 4), "ctr");
        push(base + (half === B ? B / 2 : half), c3 - (half === B ? B / 2 : half), pitchIn(tr, tr.harm, chord + 2), "ctr");
        push(base + c3, B - c3, pitchIn(tr, tr.harm, chord + (b % 2 ? 3 : 1)), "ctr");
      }
      var fill = level >= 3 && b % 4 === 3;
      kick.forEach(function (s) { if (!(fill && s >= B - 4)) push(base + s, 1, 0, "kick"); });
      if (st.cl) st.cl[b % 2].forEach(function (s) { push(base + s, 1, 0, "clave"); });
      hats.forEach(function (s) { if (!(fill && s >= B - 4)) push(base + s, 1, 0, "hat"); });
      if (level >= 2) st.s.forEach(function (s) { if (!(fill && s >= B - 4)) push(base + s, 1, 0, "snare"); });
      if (level >= 3) {
        if (st.oh) st.oh.forEach(function (s) { if (!(fill && s >= B - 4)) push(base + s, 1, 0, "ohat"); });
        if (b % 4 === 0) push(base, 1, 0, "crash");
        if (fill) for (n = B - 4; n < B; n++) push(base + n, 1, 0, n === B - 4 ? "kick" : "snare");
      }
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    cache[key] = { events: ev, steps: bars * B, bar: B, spb: 4, bpm: tr.bpm, swing: st.swing, styled: true,
      waves: { lead: st.w[0], comp: st.w[1], bass: st.w[2], ctr: st.w[3] } };
    return cache[key];
  }

  function compose(name, level) {
    var tr = TRACKS[name];
    if (!tr) return null;
    if (!tr.style) return composeClassic(name);
    return composeStyle(name, Math.max(0, Math.min(3, level | 0)));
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

  // Stilli parçaların sesleri. Davul sesleri bağlam başına bir kez kodla üretilen kısa tamponlardır
  // (tohumlu beyaz gürültü, zarf ve ses düzeyi içinde): her vuruş tek düğüm (AudioBufferSourceNode).
  var STYLED = {
    lead: { vol: 0.27, len: 0.92 },
    bass: { vol: 0.40, len: 0.92 },
    comp: { vol: 0.08, len: 0.7 },
    ctr:  { vol: 0.10, len: 0.95 }
  };
  var WAVE_GAIN = { sine: 1, triangle: 1, square: 0.45, sawtooth: 0.4, bell: 0.85 };
  // Çan dalgası bağlam başına bir kez kurulur: temel + 3., 4. ve 6. kısmi
  function bellWave(ac) {
    if (ac.__kkBell) return ac.__kkBell;
    var re = new Float32Array([0, 0, 0, 0, 0, 0, 0]), im = new Float32Array([0, 1, 0, 0.32, 0.38, 0, 0.14]);
    ac.__kkBell = ac.createPeriodicWave(re, im);
    return ac.__kkBell;
  }
  var DRUMS = {
    kick:  { len: 0.25 }, snare: { len: 0.2 }, hat: { len: 0.05 },
    ohat:  { len: 0.25 }, crash: { len: 1.0 }, clave: { len: 0.06 }
  };
  function drumBuffers(ac) {
    if (ac.__kkDrums) return ac.__kkDrums;
    var sr = ac.sampleRate, rand = rng(7), out = {};
    Object.keys(DRUMS).forEach(function (k) {
      var n = Math.ceil(DRUMS[k].len * sr), buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
      var prev = 0, ph = 0;
      for (var i = 0; i < n; i++) {
        var t = i / sr, w = rand() * 2 - 1, hp = (w - prev) * 0.5, a = Math.min(1, t / 0.001), v;
        prev = w;
        if (k === "kick") { ph += 2 * Math.PI * (45 + 110 * Math.exp(-t * 25)) / sr; v = Math.sin(ph) * Math.exp(-t * 14) * 0.5; }
        else if (k === "snare") v = w * Math.exp(-t * 22) * 0.3 + Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 35) * 0.22;
        else if (k === "hat") v = hp * Math.exp(-t * 90) * 0.16;
        else if (k === "ohat") v = hp * Math.exp(-t * 14) * 0.09;
        else if (k === "crash") v = (hp * 0.7 + w * 0.3) * Math.exp(-t * 4) * 0.08;
        else v = Math.sin(2 * Math.PI * 2300 * t) * Math.exp(-t * 60) * 0.18;
        d[i] = v * a;
      }
      out[k] = buf;
    });
    ac.__kkDrums = out;
    return out;
  }
  function playStyled(ac, dest, ev, t, stepDur, waves) {
    if (DRUMS[ev.k]) {
      var src = ac.createBufferSource();
      src.buffer = drumBuffers(ac)[ev.k];
      src.connect(dest);
      src.start(t);
      return;
    }
    var v = STYLED[ev.k], osc = ac.createOscillator(), g = ac.createGain();
    var type = waves[ev.k] || "sine", vol = v.vol * (WAVE_GAIN[type] || 1);
    var dur = Math.max(0.05, ev.d * stepDur * v.len), bell = type === "bell";
    if (bell) {
      // Çan: tek osilatör, kodla kurulan dalga (sinüs + yüksek kısmiler), hızlı sönüm
      osc.setPeriodicWave(bellWave(ac));
      dur = Math.max(0.3, Math.min(0.9, dur));
    } else osc.type = type;
    osc.frequency.setValueAtTime(440 * Math.pow(2, (ev.m - 69) / 12), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (bell ? 0.004 : 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  // Swing: vuruş içindeki on altılık konumu (0-3) kaydırılır; r = 0.5 düz, 0.67 üçleme. Dönüş: adım cinsinden kayma
  function swingShift(s, r) {
    if (!r || r === 0.5) return 0;
    var p = s % 4, pos = p < 2 ? p * 2 * r : 4 * r + (p - 2) * (2 - 2 * r);
    return pos - p;
  }
  function playEvent(ac, dest, data, ev, t, sd) {
    if (data.styled) playStyled(ac, dest, ev, t + swingShift(ev.s, data.swing) * sd, sd, data.waves);
    else playNote(ac, dest, ev, t, sd, data.waves);
  }

  // ------------------------------------------------------------------
  // Ortam sesi (yalnız lvl* parçaları; TRACKS.lvlN.amb = sahne). Müziğin altında, kendi kazancıyla (amb.bus).
  // Sürekli katman: paylaşılan tek gürültü tamponu (bağlam başına bir kez, tohumlu) -> filtre -> kazanç -> amb.bus.
  // Yavaş değişim (rüzgâr, dalga) LFO düğümü değil, tick içinde önceden zamanlanan kazanç / frekans rampalarıdır.
  // Olay sesleri (kuş, martı, korna, cırcır) lookahead içinde seyrek zamanlanır; olay başına en çok 3 düğüm.
  // n: [filtre, frekans, Q, kazanç], per: değişim süresi (sn), g: kazanç çarpanı aralığı, f: filtre frekansı aralığı,
  // wave: dalga gibi kabarıp çekilir, ev: olay, every: iki olay arası (sn)
  var AMB_VOLUME = 1;
  var AMB = {
    orman: { n: ["highpass", 2600, 0.5, 0.03], per: [3, 6], g: [0.35, 1], f: [2200, 3600], ev: "kus", every: [1.8, 5] },
    sehir: { n: ["lowpass", 240, 0.7, 0.028], per: [3, 7], g: [0.55, 1], f: [170, 330], ev: "korna", every: [9, 18] },
    bulut: { n: ["bandpass", 1500, 0.7, 0.036], per: [4, 8], g: [0.3, 1], f: [1000, 2000] },
    deniz: { n: ["lowpass", 700, 0.5, 0.055], wave: true, per: [6, 9], g: [0.12, 1], f: [420, 1100], ev: "marti", every: [7, 14] },
    col: { n: ["bandpass", 500, 0.9, 0.22], per: [2.5, 5], g: [0.2, 1], f: [300, 950] },
    kar: { n: ["bandpass", 1100, 2, 0.09], per: [3, 6], g: [0.2, 1], f: [700, 1600] },
    gunbatimi: null,
    gece: { ev: "cirr", every: [0.8, 1.05] }
  };

  // Pembe gürültü (4 sn, döngü dikişi yumuşatılmış); bağlam başına bir kez
  function noiseBuffer(ac) {
    if (ac.__kkNoise) return ac.__kkNoise;
    var sr = ac.sampleRate, n = Math.ceil(4 * sr), f = Math.ceil(0.2 * sr), rand = rng(13), d = new Float32Array(n + f);
    var b0 = 0, b1 = 0, b2 = 0, sum = 0, i;
    for (i = 0; i < n + f; i++) {
      var w = rand() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913;
      d[i] = b0 + b1 + b2 + w * 0.1848;
    }
    for (i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[n + i] * (1 - i / f);
    for (i = 0; i < n; i++) sum += d[i] * d[i];
    var k = 0.3 / Math.sqrt(sum / n), buf = ac.createBuffer(1, n, sr), c = buf.getChannelData(0);
    for (i = 0; i < n; i++) c[i] = d[i] * k;
    ac.__kkNoise = buf;
    return buf;
  }

  // Olay sesleri: (ac, hedef, zaman, rastgele) -> [düğüm sayısı, süre]
  var AMB_EVENTS = {
    // Kuş: 2-5 kısa, yukarı süpürülen sinüs cıvıltısı
    kus: function (ac, dest, t, r) {
      var o = ac.createOscillator(), g = ac.createGain(), n = 2 + Math.floor(r() * 4), f0 = 2600 + r() * 1600, x = t;
      o.type = "sine";
      g.gain.setValueAtTime(0, t);
      for (var i = 0; i < n; i++) {
        var d = 0.05 + r() * 0.05;
        o.frequency.setValueAtTime(f0 * (0.9 + r() * 0.2), x);
        o.frequency.exponentialRampToValueAtTime(f0 * (1.3 + r() * 0.4), x + d);
        g.gain.setValueAtTime(0, x);
        g.gain.linearRampToValueAtTime(0.012, x + 0.01);
        g.gain.linearRampToValueAtTime(0, x + d);
        x += d + 0.04 + r() * 0.08;
      }
      o.connect(g); g.connect(dest); o.start(t); o.stop(x + 0.02);
      return [2, x + 0.02 - t];
    },
    // Martı: 2-3 "kii-yu" (yükselip inen üçgen dalga)
    marti: function (ac, dest, t, r) {
      var o = ac.createOscillator(), g = ac.createGain(), n = 2 + Math.floor(r() * 2), f0 = 1150 + r() * 250, x = t;
      o.type = "triangle";
      g.gain.setValueAtTime(0, t);
      for (var i = 0; i < n; i++) {
        o.frequency.setValueAtTime(f0, x);
        o.frequency.exponentialRampToValueAtTime(f0 * 1.65, x + 0.05);
        o.frequency.exponentialRampToValueAtTime(f0 * 0.85, x + 0.32);
        g.gain.setValueAtTime(0, x);
        g.gain.linearRampToValueAtTime(0.014, x + 0.03);
        g.gain.linearRampToValueAtTime(0, x + 0.32);
        x += 0.42 + r() * 0.1;
      }
      o.connect(g); g.connect(dest); o.start(t); o.stop(x);
      return [2, x - t];
    },
    // Uzak korna: iki tonlu kısa "dıt-dat", alçak geçiren filtreyle boğuk
    korna: function (ac, dest, t, r) {
      var o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain(), f1 = 360 + r() * 60;
      o.type = "square";
      fl.type = "lowpass"; fl.frequency.setValueAtTime(800, t);
      o.frequency.setValueAtTime(f1, t);
      o.frequency.setValueAtTime(f1 * 1.26, t + 0.22);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.008, t + 0.02);
      g.gain.setValueAtTime(0.008, t + 0.16);
      g.gain.linearRampToValueAtTime(0, t + 0.19);
      g.gain.linearRampToValueAtTime(0.008, t + 0.24);
      g.gain.setValueAtTime(0.008, t + 0.44);
      g.gain.linearRampToValueAtTime(0, t + 0.5);
      o.connect(fl); fl.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.52);
      return [3, 0.52];
    },
    // Cırcır böceği: yüksek sinüste 3-4 kısa titreşim darbesi
    cirr: function (ac, dest, t, r) {
      var o = ac.createOscillator(), g = ac.createGain(), n = 3 + Math.floor(r() * 2), x = t;
      o.type = "sine";
      o.frequency.setValueAtTime(4300 + r() * 500, t);
      g.gain.setValueAtTime(0, t);
      for (var i = 0; i < n; i++) {
        g.gain.setValueAtTime(0, x);
        g.gain.linearRampToValueAtTime(0.009, x + 0.008);
        g.gain.linearRampToValueAtTime(0, x + 0.022);
        x += 0.045;
      }
      o.connect(g); g.connect(dest); o.start(t); o.stop(x);
      return [2, x - t];
    }
  };

  // Ortam katmanını başlatır. fade: canlı çalmada yavaşça açılır
  function ambStart(ac, dest, scene, seed, t, fade) {
    var c = AMB[scene] || null, rand = rng(seed);
    var a = { scene: scene, cfg: c, ac: ac, rand: rand, bus: ac.createGain(), src: null, filt: null, g: null, cont: 1,
      evs: [], peak: 1, events: 0, nMod: t, nEv: t + 0.8 + rand() * 1.5 };
    if (fade) {
      a.bus.gain.setValueAtTime(0.0001, t);
      a.bus.gain.linearRampToValueAtTime(AMB_VOLUME, t + 2);
    } else a.bus.gain.setValueAtTime(AMB_VOLUME, t);
    a.bus.connect(dest);
    if (c && c.n) {
      var buf = noiseBuffer(ac);
      a.src = ac.createBufferSource(); a.src.buffer = buf; a.src.loop = true;
      a.filt = ac.createBiquadFilter(); a.filt.type = c.n[0]; a.filt.Q.value = c.n[2];
      a.filt.frequency.setValueAtTime(c.n[1], t);
      a.g = ac.createGain(); a.g.gain.setValueAtTime(c.n[3] * c.g[0], t);
      a.src.connect(a.filt); a.filt.connect(a.g); a.g.connect(a.bus);
      a.src.start(t, rand() * buf.duration);
      a.cont += 3;
    }
    a.peak = a.cont;
    return a;
  }
  // until zamanına kadar rampaları ve olayları zamanlar
  function ambTick(a, until) {
    var c = a.cfg;
    if (!c) return;
    while (a.g && a.nMod < until) {
      var p = c.per[0] + a.rand() * (c.per[1] - c.per[0]), lo = c.n[3] * c.g[0];
      if (c.wave) {
        // Dalga: %45'te kabarır, sonra çekilir
        a.g.gain.linearRampToValueAtTime(c.n[3] * c.g[1] * (0.7 + 0.3 * a.rand()), a.nMod + p * 0.45);
        a.g.gain.linearRampToValueAtTime(lo, a.nMod + p);
        a.filt.frequency.linearRampToValueAtTime(c.f[1], a.nMod + p * 0.45);
        a.filt.frequency.linearRampToValueAtTime(c.f[0], a.nMod + p);
      } else {
        // Rüzgâr / uğultu: güç ve parlaklık birlikte (esinti)
        var r = a.rand();
        a.g.gain.linearRampToValueAtTime(lo + r * (c.n[3] * c.g[1] - lo), a.nMod + p);
        a.filt.frequency.linearRampToValueAtTime(c.f[0] + r * (c.f[1] - c.f[0]), a.nMod + p);
      }
      a.nMod += p;
    }
    while (c.ev && a.nEv < until) {
      var e = AMB_EVENTS[c.ev](a.ac, a.bus, a.nEv, a.rand), t0 = a.nEv, now = a.cont + e[0];
      a.evs = a.evs.filter(function (x) { return x[1] > t0; });
      a.evs.forEach(function (x) { now += x[2]; });
      a.evs.push([t0, t0 + e[1], e[0]]);
      if (now > a.peak) a.peak = now;
      a.events++;
      a.nEv += c.every[0] + a.rand() * (c.every[1] - c.every[0]);
    }
  }
  // Şu an çalan ortam düğümü sayısı (sürekli katman + süren olaylar)
  function ambNodes(a) {
    var t = a.ac.currentTime, n = a.cont;
    a.evs.forEach(function (x) { if (x[0] <= t && x[1] > t) n += x[2]; });
    return n;
  }

  var amb = null;       // çalan ortam katmanı
  function ambStop() {
    if (!amb) return;
    var a = amb;
    amb = null;
    try {
      var now = a.ac.currentTime;
      a.bus.gain.cancelScheduledValues(now);
      a.bus.gain.setTargetAtTime(0, now, 0.1);
    } catch (e) { /* yok say */ }
    window.setTimeout(function () {
      try { if (a.src) a.src.stop(); } catch (e) { /* yok say */ }
      try { a.bus.disconnect(); } catch (e) { /* yok say */ }
    }, 700);
  }

  // ------------------------------------------------------------------
  var current = null;   // istenen parça adı
  var tempo = 1;         // istenen hız (çalan parça playing.tp ile ona yaklaşır)
  var density = 0;      // istenen yoğunluk (0-3)
  var starts = 0;       // parça başlatma sayısı (test)
  var bus = null;       // çalan parçanın ses düğümü
  var playing = null;   // { name, data, level, idx, step, time, ducked, tp }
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
    ambStop();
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
      if (!wanted()) { if (playing || amb) halt(); return; }
      var out = window.Sound.output(false);   // bağlam yoksa oluşturmaz (ilk dokunuş beklenir)
      if (!out || out.ctx.state !== "running") return;
      var ac = out.ctx, now = ac.currentTime;
      if (playing && playing.name !== current) halt();
      if (!playing) {
        var data = compose(current, density);
        if (!data) return;
        bus = ac.createGain();
        bus.gain.setValueAtTime(0.0001, now);
        bus.gain.linearRampToValueAtTime(VOLUME, now + 0.6);
        bus.connect(out.master);
        starts++;
        playing = { name: current, data: data, level: data.styled ? density : 0, idx: 0, step: 0, time: now + 0.1,
          ducked: false, tp: tempo };
        // Ortam sesi: yalnız sahnesi olan (lvl*) parçalarda, parçayla birlikte başlar ve durur
        var tr = TRACKS[current];
        if (tr.amb) amb = ambStart(ac, out.master, tr.amb, tr.seed + 5, now + 0.1, true);
      }
      // Konuşma sırasında müzik kısılır
      var duck = Date.now() < duckUntil;
      if (duck !== playing.ducked) {
        playing.ducked = duck;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(duck ? VOLUME * 0.22 : VOLUME, now, 0.12);
        if (amb) {
          amb.bus.gain.cancelScheduledValues(now);
          amb.bus.gain.setTargetAtTime(duck ? AMB_VOLUME * 0.25 : AMB_VOLUME, now, 0.12);
        }
      }
      if (amb) {
        if (amb.nMod < now - 1) amb.nMod = now + 0.05;   // uzun duraklama sonrası birikeni atla
        if (amb.nEv < now - 1) amb.nEv = now + 0.5;
        ambTick(amb, now + LOOKAHEAD);
      }
      // Tempo hedefe her adımda yaklaşır (~1 sn): hızlanma yumuşak duyulur
      playing.tp += (tempo - playing.tp) * 0.2;
      if (Math.abs(tempo - playing.tp) < 0.002) playing.tp = tempo;
      var sd = 60 / (playing.data.bpm * playing.tp * playing.data.spb);   // ızgara adımının süresi
      if (playing.time < now - 0.5) playing.time = now + 0.05; // uzun duraklama sonrası birikeni atla
      while (playing.time < now + LOOKAHEAD) {
        // Yoğunluk değiştiyse ölçü başında yeni olay dizisine geçilir; parça kesilmez, yer adımdan bulunur
        if (playing.data.styled && playing.level !== density && playing.step % playing.data.bar === 0) {
          playing.data = compose(playing.name, density);
          playing.level = density;
          var e2 = playing.data.events, j = 0;
          while (j < e2.length && e2[j].s < playing.step) j++;
          playing.idx = j;
        }
        var ev = playing.data.events;
        while (playing.idx < ev.length && ev[playing.idx].s === playing.step) {
          playEvent(ac, bus, playing.data, ev[playing.idx], playing.time, sd);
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

    // Aynı parça yeniden istenirse kesilmeden sürer. name null ise susar. speed: 1 normal hız (yumuşak geçiş).
    // level: yoğunluk 0-3 (yalnız lvl* parçaları; ölçü başında geçilir, diğer parçalar yok sayar)
    play: function (name, speed, level) {
      current = name || null;
      tempo = speed || 1;
      density = Math.max(0, Math.min(3, level | 0));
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
    // Parçanın özeti: { stil, bpm, dizi, kok, sure, amb } (stil ve amb yalnız lvl* parçalarında, öbürlerinde null;
    // amb: ortam sesinin sahnesi; sure: 1 kat hızda döngü, sn)
    info: function (name) {
      var tr = TRACKS[name];
      if (!tr) return null;
      var d = compose(name, 0);
      return { stil: tr.style || null, bpm: tr.bpm, dizi: tr.mode, kok: tr.root, sure: d.steps * 60 / (d.bpm * d.spb),
        amb: tr.amb || null };
    },
    // Test için: çalan parçanın durumu; baslatma her yeni başlatmada artar (yoğunluk geçişinde artmaz).
    // ortam: çalan ortam sahnesi; ortamDugum: şu an çalan ortam düğümü; ortamEnCok: eşzamanlı en çok; ortamDuzey: kazanç
    durum: function () {
      return { ad: playing ? playing.name : null, yogunluk: playing ? playing.level : null,
        adim: playing ? playing.step : null, hiz: playing ? playing.tp : null, baslatma: starts,
        ortam: amb ? amb.scene : null, ortamDugum: amb ? ambNodes(amb) : 0, ortamEnCok: amb ? amb.peak : 0,
        ortamDuzey: amb ? amb.bus.gain.value : 0 };
    },

    // Test için: parçayı verilen (çevrimdışı) bağlama yazar, süreyi döndürür (ortam sesi yazmaz).
    // until (sn, isteğe bağlı): bu zamandan sonra başlayan olaylar yazılmaz (kısa çizimde düğüm kurulmasın)
    renderTo: function (ac, dest, name, level, until) {
      var d = compose(name, level), sd = 60 / (d.bpm * d.spb);
      d.events.forEach(function (ev) { if (!(until > 0) || ev.s * sd < until) playEvent(ac, dest, d, ev, ev.s * sd, sd); });
      return d.steps * sd;
    },
    // Test için: sahnenin ortam sesini verilen (çevrimdışı) bağlama sure saniye yazar.
    // Dönüş: { dugum: eşzamanlı en çok düğüm, olay: olay sesi sayısı } | null (sahne tanınmazsa)
    ortamTo: function (ac, dest, scene, sure) {
      if (!Object.prototype.hasOwnProperty.call(AMB, scene)) return null;
      var a = ambStart(ac, dest, scene, 5 + SCENES.indexOf(scene) * 31, 0, false);
      ambTick(a, sure);
      return { dugum: a.peak, olay: a.events };
    },
    sahneler: SCENES.slice()
  };

  document.addEventListener("visibilitychange", tick);
  window.Music = Music;
})();
