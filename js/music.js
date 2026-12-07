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

  // 4. sınıf: bölüm başına stilli parça (lvl0-lvl19; bölümün music alanı). Izgara on altılıktır.
  // Stil: beats (ölçüdeki vuruş), swing (0.5 düz, 0.67 üçleme), mel (ezgi ritimleri; sonuncusu cümle sonu),
  // bass ([adım, süre, akor kökünden basamak]), bass0 (yoğunluk 0 basi; yoksa yarım ölçüler), comp
  // ([adım, süre, [akor sesleri]]), davul: k0 (yoğunluk 0), k, s (trampet), h8, h16, oh (açık zil), k3 (dolu davul),
  // cl (iki ölçülük clave, her düzeyde), dalgalar: lead, comp, bass, ctr (kontrmelodi).
  function every(n, step, from) { var a = []; for (var i = from || 0; i < n; i += step) a.push(i); return a; }
  var STYLES = {
    mars: {
      beats: 4, swing: 0.5, w: ["square", "square", "triangle", "triangle"],
      mel: [[[0, 3], [3, 1], [4, 4], [8, 3], [11, 1], [12, 4]], [[0, 4], [4, 2], [6, 2], [8, 3], [11, 1], [12, 4]],
        [[0, 2], [2, 2], [4, 3], [7, 1], [8, 8]], [[0, 4], [4, 4], [8, 8]]],
      bass: [[0, 3, 0], [4, 3, 4], [8, 3, 0], [12, 3, 4]],
      comp: [[4, 2, [2, 4]], [12, 2, [2, 4]]],
      k: [0, 8], s: [4, 12, 14, 15], k3: [0, 8, 10]
    },
    balad: {
      beats: 3, swing: 0.5, w: ["sine", "triangle", "sine", "sine"],
      mel: [[[0, 6], [6, 2], [8, 4]], [[0, 4], [4, 4], [8, 4]], [[0, 8], [8, 2], [10, 2]], [[0, 12]]],
      bass: [[0, 6, 0], [8, 4, 4]], bass0: [[0, 12, 0]],
      comp: [[4, 4, [2, 4]], [8, 4, [2, 4]]],
      k: [0], s: [8], h8: [0, 4, 8], h16: every(12, 2)
    },
    chip: {
      beats: 4, swing: 0.5, w: ["square", "square", "triangle", "triangle"],
      mel: [[[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 4], [8, 4], [12, 4]],
        [[0, 6], [6, 2], [8, 6], [14, 2]], [[0, 4], [4, 12]]],
      bass: every(16, 2).map(function (s) { return [s, 2, s % 4 ? 7 : 0]; }),
      comp: every(16, 1).map(function (s) { return [s, 1, [[0, 2, 4, 7][s % 4]]]; }),
      k: [0, 8], s: [4, 12], k3: [0, 6, 8]
    },
    reggae: {
      beats: 4, swing: 0.5, w: ["sine", "square", "sine", "triangle"],
      mel: [[[0, 4], [6, 2], [8, 6], [14, 2]], [[2, 2], [4, 4], [10, 2], [12, 4]], [[0, 2], [2, 4], [8, 2], [10, 6]],
        [[0, 8], [8, 8]]],
      bass: [[0, 3, 0], [6, 2, 2], [8, 2, 4], [11, 1, 4], [12, 4, 5]],
      comp: [[2, 1, [0, 2, 4]], [6, 1, [0, 2, 4]], [10, 1, [0, 2, 4]], [14, 1, [0, 2, 4]]],
      k0: [8], k: [8], s: [8], h8: [2, 6, 10, 14], k3: [0, 8]
    },
    polka: {
      beats: 4, swing: 0.5, w: ["square", "triangle", "triangle", "sine"],
      mel: [[[0, 2], [2, 2], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 1], [1, 1], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 4]],
        [[0, 4], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]], [[0, 4], [4, 4], [8, 8]]],
      bass: [[0, 3, 0], [8, 3, 4]],
      comp: [[4, 1, [0, 2, 4]], [6, 1, [0, 2, 4]], [12, 1, [0, 2, 4]], [14, 1, [0, 2, 4]]],
      k0: [0, 8], k: [0, 8], s: [4, 12], h8: [4, 6, 12, 14]
    },
    swing: {
      beats: 4, swing: 0.67, w: ["triangle", "sine", "sine", "triangle"],
      mel: [[[0, 6], [6, 2], [8, 4], [12, 2], [14, 2]], [[0, 2], [2, 2], [4, 2], [6, 6], [12, 4]],
        [[2, 2], [4, 4], [10, 2], [12, 4]], [[0, 4], [4, 2], [6, 10]]],
      bass: [[0, 4, 0], [4, 4, 2], [8, 4, 4], [12, 4, 5]],
      comp: [[0, 3, [2, 4, 6]], [6, 2, [2, 4, 6]]],
      k: [0, 8], s: [4, 12], h8: [0, 4, 6, 8, 12, 14], h16: [0, 4, 6, 8, 10, 12, 14]
    },
    latin: {
      beats: 4, swing: 0.5, w: ["triangle", "triangle", "sine", "sine"],
      mel: [[[0, 3], [3, 3], [6, 2], [8, 4], [12, 2], [14, 2]], [[2, 2], [4, 2], [6, 4], [10, 2], [12, 4]],
        [[0, 3], [3, 3], [6, 4], [12, 4]], [[0, 3], [3, 3], [6, 10]]],
      bass: [[0, 2, 0], [6, 6, 4], [12, 4, 7]], bass0: [[0, 6, 0], [6, 10, 4]],
      comp: [[0, 1, [0, 4]], [3, 1, [2]], [6, 1, [0, 4]], [8, 1, [2]], [10, 1, [0, 4]], [13, 1, [2]], [14, 2, [4]]],
      cl: [[0, 6, 12], [4, 8]], k: [0, 10], s: [12], k3: [0, 6, 10]
    },
    rock: {
      beats: 4, swing: 0.5, w: ["square", "sawtooth", "triangle", "square"],
      mel: [[[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 2], [2, 2], [4, 2], [6, 6], [12, 2], [14, 2]],
        [[0, 8], [8, 4], [12, 4]], [[0, 4], [4, 4], [8, 8]]],
      bass: every(16, 2).map(function (s) { return [s, 2, s >= 12 ? 4 : 0]; }),
      comp: [[0, 3, [0, 4]], [3, 3, [0, 4]], [6, 2, [0, 4]], [8, 3, [0, 4]], [11, 3, [0, 4]], [14, 2, [0, 4]]],
      k: [0, 6, 8], s: [4, 12], k3: [0, 6, 8, 10], oh: [14]
    },
    blues: {
      beats: 4, swing: 0.67, w: ["square", "triangle", "triangle", "sine"],
      mel: [[[0, 4], [4, 2], [6, 2], [8, 6], [14, 2]], [[2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
        [[0, 2], [2, 2], [4, 2], [6, 10]], [[0, 4], [4, 12]]],
      bass: [[0, 2, 0], [2, 2, 2], [4, 2, 4], [6, 2, 5], [8, 2, 6], [10, 2, 5], [12, 2, 4], [14, 2, 2]],
      comp: [[2, 2, [2, 6]], [6, 2, [2, 6]], [10, 2, [2, 6]], [14, 2, [2, 6]]],
      k: [0, 8], s: [4, 12], h16: every(16, 2)
    },
    disko: {
      beats: 4, swing: 0.5, w: ["triangle", "square", "square", "sine"],
      mel: [[[0, 2], [2, 2], [4, 2], [6, 2], [8, 6], [14, 2]], [[0, 6], [6, 2], [8, 2], [10, 2], [12, 4]],
        [[2, 2], [4, 2], [6, 2], [8, 8]], [[0, 4], [4, 12]]],
      bass: every(16, 2).map(function (s) { return [s, 1, s % 4 ? 7 : 0]; }),
      comp: [[0, 2, [2, 4]], [3, 2, [2, 4]], [8, 2, [2, 4]], [11, 2, [2, 4]]],
      k0: [0, 4, 8, 12], k: [0, 4, 8, 12], s: [4, 12], oh: [2, 6, 10, 14]
    }
  };

  // Bölüm sırası: komşu bölümler stil, tempo ve dizi bakımından uzak; sonraki bölümler biraz daha hızlı.
  // harm: bas ve eşliğin dizisi (yoksa mode)
  var LVL = [
    ["mars", 112, "major", 60, 0],          ["balad", 88, "aeolian", 57, 2],
    ["chip", 132, "lydian", 62, 4],         ["reggae", 90, "dorian", 55, 5],
    ["polka", 140, "major", 65, 1],         ["swing", 118, "mixo", 63, 6],
    ["latin", 104, "harmMinor", 64, 3],     ["rock", 136, "pentaMinor", 57, 2],
    ["blues", 96, "blues", 60, 7],          ["disko", 124, "dorian", 62, 5],
    ["balad", 94, "lydian", 65, 4],         ["chip", 146, "major", 67, 0],
    ["latin", 110, "aeolian", 59, 2],       ["mars", 128, "mixo", 58, 6],
    ["reggae", 96, "aeolian", 64, 2],       ["rock", 142, "harmMinor", 61, 3],
    ["swing", 126, "dorian", 60, 5],        ["polka", 150, "harmMinor", 62, 3],
    ["blues", 108, "blues", 57, 7],         ["disko", 132, "mixo", 64, 6]
  ];
  var PROGS = [
    [0, 3, 4, 0, 5, 3, 4, 0],   // 0 majör
    [0, 4, 5, 3, 0, 3, 4, 0],   // 1 majör
    [0, 5, 6, 0, 3, 5, 4, 0],   // 2 eolyen: i VI VII i iv VI v i
    [0, 3, 4, 0, 5, 3, 4, 0],   // 3 armonik minör
    [0, 1, 0, 1, 5, 1, 4, 0],   // 4 lidyen
    [0, 3, 0, 3, 0, 6, 3, 0],   // 5 doryen
    [0, 6, 3, 0, 0, 6, 3, 0],   // 6 miksolidyen
    [0, 3, 0, 0, 3, 3, 0, 4]    // 7 blues
  ];
  var HARM = { pentaMinor: "aeolian", blues: "mixo", penta: "major" };
  LVL.forEach(function (r, i) {
    TRACKS["lvl" + i] = {
      style: r[0], bpm: r[1], mode: r[2], harm: HARM[r[2]] || r[2], root: r[3],
      prog: PROGS[r[4]], seed: 211 + i * 37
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
  var WAVE_GAIN = { sine: 1, triangle: 1, square: 0.45, sawtooth: 0.4 };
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
    var dur = Math.max(0.05, ev.d * stepDur * v.len);
    osc.type = type;
    osc.frequency.setValueAtTime(440 * Math.pow(2, (ev.m - 69) / 12), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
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
        var data = compose(current, density);
        if (!data) return;
        bus = ac.createGain();
        bus.gain.setValueAtTime(0.0001, now);
        bus.gain.linearRampToValueAtTime(VOLUME, now + 0.6);
        bus.connect(out.master);
        starts++;
        playing = { name: current, data: data, level: data.styled ? density : 0, idx: 0, step: 0, time: now + 0.1,
          ducked: false, tp: tempo };
      }
      // Konuşma sırasında müzik kısılır
      var duck = Date.now() < duckUntil;
      if (duck !== playing.ducked) {
        playing.ducked = duck;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(duck ? VOLUME * 0.22 : VOLUME, now, 0.12);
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
    // Parçanın özeti: { stil, bpm, dizi, kok, sure } (stil yalnız lvl* parçalarında; sure: 1 kat hızda döngü, sn)
    info: function (name) {
      var tr = TRACKS[name];
      if (!tr) return null;
      var d = compose(name, 0);
      return { stil: tr.style || null, bpm: tr.bpm, dizi: tr.mode, kok: tr.root, sure: d.steps * 60 / (d.bpm * d.spb) };
    },
    // Test için: çalan parçanın durumu; baslatma her yeni başlatmada artar (yoğunluk geçişinde artmaz)
    durum: function () {
      return { ad: playing ? playing.name : null, yogunluk: playing ? playing.level : null,
        adim: playing ? playing.step : null, hiz: playing ? playing.tp : null, baslatma: starts };
    },

    // Test için: parçayı verilen (çevrimdışı) bağlama yazar, süreyi döndürür
    renderTo: function (ac, dest, name, level) {
      var d = compose(name, level), sd = 60 / (d.bpm * d.spb);
      d.events.forEach(function (ev) { playEvent(ac, dest, d, ev, ev.s * sd, sd); });
      return d.steps * sd;
    }
  };

  document.addEventListener("visibilitychange", tick);
  window.Music = Music;
})();
