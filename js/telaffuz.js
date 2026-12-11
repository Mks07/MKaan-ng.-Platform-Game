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

  // ---------- Cümle karşılaştırma (Konuşma aşaması, data/konusma4.js) ----------
  // Kısaltmalar açılır, rakamlar yazıya çevrilir, "o'clock" tek biçime iner, "an" "a" olur.
  var EXPAND = {
    "i'm": "i am", im: "i am", "can't": "cannot", cant: "cannot", "isn't": "is not", isnt: "is not",
    "aren't": "are not", arent: "are not", "don't": "do not", dont: "do not", "doesn't": "does not", doesnt: "does not",
    "it's": "it is", its: "it is", "he's": "he is", hes: "he is", "she's": "she is", shes: "she is",
    "that's": "that is", thats: "that is", "i've": "i have", ive: "i have", "haven't": "have not", havent: "have not",
    "hasn't": "has not", hasnt: "has not", "what's": "what is", whats: "what is", "let's": "let us",
    "you're": "you are", youre: "you are", "we're": "we are", "they're": "they are", "wasn't": "was not",
    "won't": "will not", okay: "ok", an: "a"
  };
  var ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " +
    "seventeen eighteen nineteen").split(" ");
  var TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function numWords(d) {
    var n = +d;
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
    return String(d);
  }

  // Cümleyi karşılaştırma sözcüklerine çevirir: "It's 7 o'clock!" -> ["it", "is", "seven", "oclock"]
  function sentenceTokens(s) {
    var t = String(s || "").toLowerCase().replace(/[’‘`´]/g, "'")
      .replace(/\b(\d{1,2}):00\b/g, "$1 oclock")
      .replace(/\bo\s*'?\s*clock\b/g, " oclock ")
      .replace(/\d+/g, function (d) { return " " + numWords(d) + " "; })
      .replace(/[^a-z']+/g, " ").replace(/(^|\s)'+|'+(?=\s|$)/g, " ").trim();
    var out = [];
    t.split(" ").filter(Boolean).forEach(function (w) {
      var e = EXPAND[w];
      if (e === undefined) { w = w.replace(/'/g, ""); e = SPELLING[w] || w; }
      e.split(" ").forEach(function (x) {
        if (x === "not" && out[out.length - 1] === "can") out[out.length - 1] = "cannot"; // "can not"
        else if (x) out.push(x);
      });
    });
    return out;
  }
  function normalize(s) { return sentenceTokens(s).join(" "); }

  // Çoğul -s farkı (en az 3 harfli kökte): "work" / "works"
  function sameWord(a, b) {
    if (a === b) return true;
    return (a.length >= 3 && b === a + "s") || (b.length >= 3 && a === b + "s");
  }

  // want sözcükleri heard içinde sırayla geçiyor mu; aradaki ve kenardaki fazla sözcük toplam en çok MAX_EXTRA.
  // Fazla sözcük "not" olamaz: "yes i am not" "yes i am" sayılmaz.
  var MAX_EXTRA = 3;
  function inOrder(want, heard) {
    if (!want.length || heard.length < want.length || heard.length - want.length > MAX_EXTRA) return false;
    var j = 0;
    for (var i = 0; i < heard.length; i++) {
      if (j < want.length && sameWord(heard[i], want[j])) j++;
      else if (heard[i] === "not") return false;
    }
    return j === want.length;
  }

  // item: KONUSMA_4 sorusu; xValue: soruda seçilen yuva değeri; heardList: tarayıcının tahminleri (ilk 5'i)
  function matchSentence(item, xValue, heardList) {
    if (!item || !item.ok) return false;
    var xs = item.xAny ? (item.x || []) : (xValue != null ? [xValue] : []);
    var pats = [];
    item.ok.forEach(function (p) {
      if (p.indexOf("{x}") < 0) pats.push(sentenceTokens(p));
      else xs.forEach(function (x) { pats.push(sentenceTokens(p.split("{x}").join(" " + x + " "))); });
    });
    return (heardList || []).slice(0, 5).some(function (h) {
      var t = sentenceTokens(h);
      return t.length > 0 && pats.some(function (p) { return inOrder(p, t); });
    });
  }

  // Gösterim: {x} yerine x konur; hemen önceki "a", sesli harfle başlayan x'ten önce "an" olur ("a actress" -> "an actress")
  function fill(text, x) {
    var parts = String(text || "").split("{x}");
    if (x == null) return parts.join("");
    var vowel = /^[aeiou]/i.test(String(x));
    return parts.reduce(function (acc, p) {
      if (vowel) acc = acc.replace(/(^|\s)([aA]) $/, function (m, s, a) { return s + a + "n "; });
      return acc + x + p;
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
    matchSentence: matchSentence,
    normalize: normalize,
    fill: fill,
    listen: listen,
    abort: abort,
    _force: function (on, fake) { forced = on; Fake = fake || null; } // test
  };
})();
