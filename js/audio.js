// Sesler: WebAudio osilatörleri ve speechSynthesis. Global: window.Sound
(function () {
  "use strict";

  var ac = null;     // AudioContext
  var master = null; // ana ses düzeyi

  function ensureContext() {
    if (ac) return ac;
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = 0.35;
      master.connect(ac.destination);
    } catch (e) {
      ac = null;
      master = null;
    }
    return ac;
  }

  // Tek kısa ton. opts: { type, vol, to (bitiş frekansı), delay }
  function tone(freq, dur, opts) {
    if (!Sound.enabled) return;
    opts = opts || {};
    try {
      var ctx = ensureContext();
      if (!ctx || !master) return;
      if (ctx.state === "suspended" && ctx.resume) {
        try { ctx.resume(); } catch (e) { /* yok say */ }
      }
      var t0 = ctx.currentTime + (opts.delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = opts.type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
      var vol = opts.vol == null ? 0.5 : opts.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* ses çalınamadı, sessizce geç */ }
  }

  // Kısa gürültü (kırılma, çarpma). opts: { vol, freq (alçak geçiren süzgeç), delay }
  function noise(dur, opts) {
    if (!Sound.enabled) return;
    opts = opts || {};
    try {
      var ctx = ensureContext();
      if (!ctx || !master) return;
      var t0 = ctx.currentTime + (opts.delay || 0);
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      var f = ctx.createBiquadFilter();
      var g = ctx.createGain();
      src.buffer = buf;
      f.type = "lowpass";
      f.frequency.value = opts.freq || 1200;
      g.gain.value = opts.vol == null ? 0.3 : opts.vol;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0);
    } catch (e) { /* ses çalınamadı, sessizce geç */ }
  }

  // --- Konuşma ---
  var cachedVoices = [];

  function refreshVoices() {
    try {
      if (window.speechSynthesis && window.speechSynthesis.getVoices) {
        cachedVoices = window.speechSynthesis.getVoices() || [];
      }
    } catch (e) { cachedVoices = []; }
  }

  try {
    if (window.speechSynthesis) {
      refreshVoices();
      if (window.speechSynthesis.addEventListener) {
        window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }
  } catch (e) { /* yok say */ }

  function pickVoice(lang) {
    if (!cachedVoices.length) refreshVoices();
    var want = String(lang || "en-US").toLowerCase().replace("_", "-");
    var prefix = want.split("-")[0];
    var exact = null, local = null, any = null;
    for (var i = 0; i < cachedVoices.length; i++) {
      var v = cachedVoices[i];
      var vl = String(v.lang || "").toLowerCase().replace("_", "-");
      if (vl === want) {
        if (!exact || (v.localService && !exact.localService)) exact = v;
      } else if (vl.indexOf(prefix + "-") === 0 || vl === prefix) {
        if (!any) any = v;
        if (!local && v.localService) local = v;
      }
    }
    return exact || local || any || null;
  }

  var speakSeqNo = 0; // son okuma; kesilen okumanın bitişi müziği erken açmasın

  var initialSound = true;
  try {
    if (window.SaveData) initialSound = window.SaveData.load().sound !== false;
  } catch (e) { initialSound = true; }

  var Sound = {
    enabled: initialSound,

    setEnabled: function (on) {
      Sound.enabled = !!on;
      try { if (window.SaveData) window.SaveData.setSound(Sound.enabled); } catch (e) { /* yok say */ }
      if (!Sound.enabled) {
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* yok say */ }
      }
    },

    unlock: function () {
      try {
        var ctx = ensureContext();
        if (ctx && ctx.state === "suspended" && ctx.resume) ctx.resume();
      } catch (e) { /* yok say */ }
      refreshVoices();
    },

    // Sesli okuma açık ve tarayıcıda var mı (kapalıysa okuma sessizce atlanır)
    canSpeak: function () {
      try { return !!(Sound.enabled && window.speechSynthesis && window.SpeechSynthesisUtterance); } catch (e) { return false; }
    },

    // onDone: okuma bitince (ya da kesilince, okunamazsa hemen) bir kez çağrılır
    speak: function (text, lang, rate, onDone) {
      Sound.speakSeq([{ text: text, lang: lang, rate: rate }], onDone);
    },

    // Art arda okuma: parts = [{ text, lang, rate }]. Önceki okumayı keser.
    // Bitiş olayı gelmezse tahmini süre sonunda onDone yine çağrılır (mikrofon takılı kalmasın).
    speakSeq: function (parts, onDone) {
      var called = false;
      function finish() {
        if (called) return;
        called = true;
        if (typeof onDone === "function") { try { onDone(); } catch (e) { /* yok say */ } }
      }
      var seq = ++speakSeqNo;
      parts = (parts || []).filter(function (p) { return p && p.text; });
      if (!Sound.canSpeak() || !parts.length) { finish(); return; }
      try {
        var ss = window.speechSynthesis;
        var Utt = window.SpeechSynthesisUtterance;
        ss.cancel();
        var est = 0, timer = null;
        var end = function () {
          if (called) return;
          clearTimeout(timer);
          if (window.Music && seq === speakSeqNo && !ss.speaking) window.Music.duck(0);
          finish();
        };
        parts.forEach(function (p, i) {
          var u = new Utt(String(p.text));
          u.lang = p.lang || "en-US";
          u.rate = p.rate || 0.9;
          u.pitch = 1;
          var v = pickVoice(u.lang);
          if (v) u.voice = v;
          est += 900 + String(p.text).length * 110 / u.rate;
          u.onerror = end;
          if (i === parts.length - 1) u.onend = end;
          ss.speak(u);
        });
        // Müzik konuşma boyunca kısılır; bitiş olayı gelmezse süre kendiliğinden dolar
        if (window.Music) window.Music.duck(est + 300);
        timer = setTimeout(end, est + 1500);
      } catch (e) { finish(); /* konuşma desteklenmiyor */ }
    },

    jump: function () {
      tone(420, 0.14, { type: "triangle", to: 760, vol: 0.35 });
    },
    // Müzik için ortak ses çıkışı. create=false ise bağlam yoksa oluşturmaz, null döner.
    output: function (create) {
      if (create === false && !ac) return null;
      var ctx = ensureContext();
      return ctx && master ? { ctx: ctx, master: master } : null;
    },

    stomp: function () {
      tone(300, 0.12, { type: "square", to: 120, vol: 0.16 });
      tone(520, 0.1, { type: "triangle", to: 760, vol: 0.25, delay: 0.06 });
    },
    shoot: function () { // canavar ateşi: kısa, hafif "fış"
      noise(0.12, { vol: 0.12, freq: 2200 });
      tone(880, 0.1, { type: "sine", to: 520, vol: 0.1 });
    },
    land: function () {
      noise(0.07, { vol: 0.14, freq: 500 });
    },
    crumble: function () {
      noise(0.28, { vol: 0.22, freq: 700 });
      tone(140, 0.25, { type: "triangle", to: 80, vol: 0.18 });
    },
    fall: function () {
      tone(620, 0.55, { type: "triangle", to: 110, vol: 0.3 });
    },
    gate: function () {
      noise(0.35, { vol: 0.12, freq: 900 });
      [392, 494, 587, 784].forEach(function (f, i) {
        tone(f, 0.18, { type: "triangle", vol: 0.35, delay: 0.05 + i * 0.1 });
      });
    },
    school: function () { // okul zili
      for (var i = 0; i < 6; i++) {
        tone(i % 2 ? 1319 : 1047, 0.16, { type: "sine", vol: 0.28, delay: i * 0.12 });
      }
    },
    // i. yıldız sesinin gecikmesi (sn); bölüm sonu yıldız düşüşü (UI.showLevelEnd) de bunu kullanır
    starDelay: function (i) { return 1 + (i || 0) * 0.28; },
    star: function (i) {
      tone(880 + (i || 0) * 220, 0.25, { type: "triangle", to: 1320 + (i || 0) * 330, vol: 0.32, delay: Sound.starDelay(i) });
    },
    grow: function () {
      [330, 415, 494, 660].forEach(function (f, i) { tone(f, 0.16, { type: "triangle", vol: 0.34, delay: i * 0.08 }); });
    },
    shrink: function () {
      tone(500, 0.35, { type: "triangle", to: 190, vol: 0.28 });
    },
    collect: function () {
      tone(1175, 0.07, { type: "triangle", vol: 0.26 });
      tone(1568, 0.14, { type: "triangle", vol: 0.26, delay: 0.06 });
    },
    flag: function () {
      [523, 587, 698, 880, 1047].forEach(function (f, i) { tone(f, 0.14, { type: "triangle", vol: 0.3, delay: i * 0.07 }); });
    },
    tick: function () {
      tone(1000, 0.06, { type: "square", vol: 0.12 });
    },
    brick: function () {
      noise(0.16, { vol: 0.3, freq: 1600 });
      tone(240, 0.09, { type: "square", to: 110, vol: 0.2 });
      tone(170, 0.12, { type: "sawtooth", to: 70, vol: 0.16, delay: 0.04 });
    },
    correct: function () {
      tone(660, 0.12, { type: "triangle", vol: 0.45 });
      tone(880, 0.12, { type: "triangle", vol: 0.45, delay: 0.09 });
      tone(1175, 0.2, { type: "triangle", vol: 0.4, delay: 0.18 });
    },
    wrong: function () {
      tone(300, 0.16, { type: "square", to: 220, vol: 0.18 });
      tone(220, 0.22, { type: "square", to: 160, vol: 0.18, delay: 0.14 });
    },
    hurt: function () {
      tone(520, 0.25, { type: "sawtooth", to: 140, vol: 0.2 });
    },
    win: function () {
      var notes = [523, 659, 784, 1047, 784, 1047];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i === notes.length - 1 ? 0.45 : 0.14, { type: "triangle", vol: 0.4, delay: i * 0.12 });
      }
    },
    lose: function () {
      var notes = [440, 392, 330, 262];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i === notes.length - 1 ? 0.5 : 0.2, { type: "triangle", vol: 0.35, delay: i * 0.2 });
      }
    },
    click: function () {
      tone(900, 0.05, { type: "sine", vol: 0.25 });
    }
  };

  window.Sound = Sound;
})();
