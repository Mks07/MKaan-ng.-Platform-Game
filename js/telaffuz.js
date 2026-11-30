// Telaffuz (window.Telaffuz): tarayıcının ses tanıması ile kelime denetimi. Ses kaydedilmez, oyun ses görmez;
// tarayıcı konuşmayı yazıya çevirir (bunun için kendi sunucusunu kullanabilir), burada yalnız metin karşılaştırılır.
// Aşama CONFIG.SPEECH_STAGE ile açılır; adrese ?telaffuz=1 eklenince deneme için yine açılır.
(function () {
  "use strict";

  var LISTEN_MS = 8000;
  var forced = null, Fake = null; // test
  var current = null;

  function Recognizer() { return Fake || window.SpeechRecognition || window.webkitSpeechRecognition || null; }

  function enabled() {
    if (forced !== null) return forced;
    return !!(window.CONFIG && window.CONFIG.SPEECH_STAGE) || /[?&]telaffuz=1(&|$)/.test(window.location.search);
  }

  // ---------- Hangi kelime sorulur ----------
  // Kısa, eş sesli ya da tanımanın sık karıştırdığı kelimeler sorulmaz (bald/bold, thin/tin, policeman/policemen ...)
  var CONFUSING = ("pencil,near,east,west,bald,thin,hair,eyes,wavy,short,slim,sock,boot,coat,melt,dive,fold,farm,meet,noon,wash," +
    "read,sing,like,kite,hero,full,join,stay,take,leave,actor,actress,businessman,policeman,policewoman,fireman," +
    "chef,catch,carry,board,ruler,marbles,comics,slowly,blonde,skirt,dancer,windy,olive,pasta,write,wake up,turn on,turn off").split(",");
  var DAYS = /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/;

  function eligible(w) {
    var en = String((w && w.en) || "");
    if (en.length < 4 || CONFUSING.indexOf(en) >= 0) return false;
    return en.charAt(0) === en.charAt(0).toLowerCase() || DAYS.test(en); // ülke ve millet adları sorulmaz
  }

  // ---------- Karşılaştırma ----------
  var NUMBERS = { "30": "thirty", "40": "forty", "50": "fifty" };
  var SPELLING = {
    colour: "color", colouring: "coloring", yogurt: "yoghurt", mustache: "moustache", mustaches: "moustache",
    grey: "gray"
  };
  // Tanımanın aynı ses için yazabildiği başka kelimeler
  var SAME_SOUND = { night: ["knight"] };

  function tokens(s) {
    return String(s || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ")
      .filter(Boolean).map(function (t) { return NUMBERS[t] || SPELLING[t] || t; });
  }
  function same(heard, want) {
    if (heard === want || heard === want + "s") return true;
    return (SAME_SOUND[want] || []).indexOf(heard) >= 0;
  }

  // Duyulan metin hedefi içeriyor mu: "ruler", "a ruler", "it is a ruler", "pencilcase"
  function match(word, heardList) {
    var want = tokens(word).join("");
    if (!want) return false;
    return (heardList || []).some(function (h) {
      var t = tokens(h);
      if (!t.length || t.length > tokens(word).length + 4) return false; // uzun konuşmada rastlantı sayılmaz
      for (var i = 0; i < t.length; i++) {
        var joined = "";
        for (var k = i; k < t.length && k < i + 4; k++) {
          joined += t[k];
          if (same(joined, want)) return true;
        }
      }
      return false;
    });
  }

  // ---------- Dinleme ----------
  // Sonuç (Promise): { status: "ok", heard: [metin] }
  //   | { status: "unsupported" | "denied" | "network" | "nospeech" | "error" | "aborted" }
  function listen() {
    abort();
    var R = Recognizer();
    if (!R) return Promise.resolve({ status: "unsupported" });
    return new Promise(function (resolve) {
      var rec, timer = null, done = false;
      function finish(r) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (current && current.rec === rec) current = null;
        try { rec.onresult = rec.onerror = rec.onend = null; rec.abort(); } catch (e) { /* bitmiş */ }
        resolve(r);
      }
      try {
        rec = new R();
        rec.lang = "en-US";
        rec.continuous = false;
        rec.interimResults = false;
        rec.maxAlternatives = 5;
        rec.onresult = function (e) {
          var out = [], list = e.results && e.results[e.results.length - 1];
          for (var i = 0; list && i < list.length; i++) if (list[i].transcript) out.push(String(list[i].transcript));
          finish(out.length ? { status: "ok", heard: out } : { status: "nospeech" });
        };
        rec.onerror = function (e) {
          var map = {
            "not-allowed": "denied", "service-not-allowed": "denied", "audio-capture": "denied",
            "language-not-supported": "unsupported", network: "network", "no-speech": "nospeech", aborted: "aborted"
          };
          finish({ status: map[e && e.error] || "error" });
        };
        rec.onend = function () { finish({ status: "nospeech" }); };
        current = { rec: rec, finish: finish };
        rec.start();
        timer = setTimeout(function () { finish({ status: "nospeech" }); }, LISTEN_MS);
      } catch (e) {
        finish({ status: "error" });
      }
    });
  }

  function abort() { if (current) current.finish({ status: "aborted" }); }

  window.Telaffuz = {
    get enabled() { return enabled(); },
    get supported() { return !!Recognizer(); },
    eligible: eligible,
    match: match,
    listen: listen,
    abort: abort,
    _force: function (on, fake) { forced = on; Fake = fake || null; } // test
  };
})();
