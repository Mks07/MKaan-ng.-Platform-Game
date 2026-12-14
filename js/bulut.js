// Ortak kayıt istemcisi (window.Bulut). İnternetteki site açıkken öğrenci kaydını /api/kayit ile eşitler.
// Kayıt önce her zaman cihaza yazılır; internet ya da veritabanı yoksa oyun eskisi gibi sürer.
// Dosyadan (file://) açılınca kapalıdır. Projede ağ isteği yalnız bu dosyada yapılır.
(function () {
  "use strict";

  var URL_PATH = "/api/kayit";
  var PENDING_KEY = "kelimeKosusu.bulut.bekleyen"; // gönderilemeyen kayıtlar: ["4|7", ...]
  var TIMEOUT = 8000;
  var enabled = /^https?:$/.test(window.location.protocol);
  var memory = [];
  var busy = {};

  function post(body) {
    if (!enabled || typeof window.fetch !== "function") return Promise.resolve({ status: 0 });
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT);
    return window.fetch(URL_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, body: j }; }, function () { return { status: r.status }; });
    }).then(function (x) { clearTimeout(timer); return x; },
      function () { clearTimeout(timer); return { status: 0 }; });
  }

  // ---- Gönderilemeyenler ----
  function readPending() {
    try {
      var a = JSON.parse(window.localStorage.getItem(PENDING_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return memory.slice(); }
  }
  function writePending(a) {
    memory = a.slice();
    try { window.localStorage.setItem(PENDING_KEY, JSON.stringify(a)); } catch (e) { /* bellekte kalır */ }
  }
  function setPending(key, on) {
    var a = readPending().filter(function (k) { return k !== key; });
    if (on) a.push(key);
    writePending(a);
  }

  // ---- Cihaz: öğrenci başına en çok 2 cihaz (sunucu denetler) ----
  function deviceCode() {
    return window.SaveData && typeof window.SaveData.deviceId === "function" ? window.SaveData.deviceId() : "";
  }
  // Öğretmenin raporda göreceği kısa ad: "Android · Chrome"
  function deviceLabel() {
    var u = String((window.navigator && window.navigator.userAgent) || "");
    var os = /iPad/.test(u) ? "iPad" : /iPhone/.test(u) ? "iPhone" : /Android/.test(u) ? (/Mobile/.test(u) ? "Android telefon" : "Android tablet")
      : /CrOS/.test(u) ? "Chromebook" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "Cihaz";
    var br = /Edg\//.test(u) ? "Edge" : /SamsungBrowser/.test(u) ? "Samsung" : /OPR\//.test(u) ? "Opera" : /Firefox|FxiOS/.test(u) ? "Firefox"
      : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "";
    return os + (br ? " · " + br : "");
  }

  // Öğrencinin kaydını gönderir, sunucudakiyle birleştirir. Sonuç: "ok" | "yok" (kapalı) | "bekliyor" | "cihaz" (sınır dolu)
  function sync(name, grade) {
    if (!enabled || !name) return Promise.resolve("yok");
    var key = grade + "|" + name;
    if (busy[key]) { busy[key] = 2; return Promise.resolve("bekliyor"); } // bitince bir kez daha gönderilir
    busy[key] = 1;
    setPending(key, true);
    var dc = deviceCode();
    var body = { op: "sync", id: window.Birlestir.idFor(name, grade), data: window.SaveData.loadUser(name, grade) };
    if (dc) { body.cihaz = dc; body.etiket = deviceLabel(); }
    return post(body)
      .then(function (r) {
        var again = busy[key] === 2, result = "bekliyor";
        delete busy[key];
        if (r.status === 200 && r.body && r.body.data) {
          window.SaveData.mergeUser(name, grade, r.body.data);
          if (!again) setPending(key, false);
          result = "ok";
        } else if (r.status === 404) { // listede olmayan öğrenci: yalnız cihazda kalır
          setPending(key, false);
          result = "yok";
        } else if (r.status === 403) { // cihaz ya da ad sınırı dolu: kayıt bu cihazda kalır, gönderilmez
          setPending(key, false);
          result = "cihaz";
        }
        return again && result === "ok" ? sync(name, grade) : result;
      });
  }

  // ---- Öneriler: gönderilemeyen en çok 20 öneri cihazda bekler ----
  var FB_KEY = "kelimeKosusu.bulut.oneriler";
  var fbMemory = [];
  function readFb() {
    try {
      var a = JSON.parse(window.localStorage.getItem(FB_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return fbMemory.slice(); }
  }
  function writeFb(a) {
    fbMemory = a.slice(-20);
    try { window.localStorage.setItem(FB_KEY, JSON.stringify(fbMemory)); } catch (e) { /* bellekte kalır */ }
  }
  var fbBusy = false;
  function sendFb() {
    if (!enabled || fbBusy) return Promise.resolve("bekliyor");
    var a = readFb();
    if (!a.length) return Promise.resolve("ok");
    fbBusy = true;
    var item = a[0];
    return post({ op: "oneri", id: item.id, lv: item.lv, t: item.t }).then(function (r) {
      fbBusy = false;
      // 200 gitti; 400/404 hiç gitmeyecek: ikisinde de kuyruktan çıkar
      if (r.status === 200 || r.status === 400 || r.status === 404) {
        writeFb(readFb().filter(function (x) { return x.k !== item.k; }));
        return r.status === 200 ? sendFb() : "yok";
      }
      return "bekliyor";
    });
  }

  function flush() {
    if (!enabled) return;
    sendFb();
    readPending().forEach(function (key) {
      var i = key.indexOf("|");
      if (i > 0) sync(key.slice(i + 1), +key.slice(0, i));
    });
  }

  window.Bulut = {
    get enabled() { return enabled; },
    sync: sync,
    flush: flush,
    pending: readPending,
    deviceLabel: deviceLabel,
    // Öğrenci girişinde cihaz denetimi: { status: 200 | 403 | 404 | 0 (ulaşılamadı) ..., error }
    // 403'te error: "cihaz-sinir" (adın 2 cihazı dolu) | "ad-sinir" (bu cihazın 2 adı dolu)
    login: function (name, grade) {
      if (!enabled || !name || !deviceCode()) return Promise.resolve({ status: 0 });
      return post({ op: "giris", id: window.Birlestir.idFor(name, grade), cihaz: deviceCode(), etiket: deviceLabel() })
        .then(function (r) { return { status: r.status, error: (r.body && r.body.error) || null }; });
    },
    // { status: 200, records, oneriler, cihazlar, cihazAdlari } | { status: 401 | 429 | 503 | 0 ... }
    report: function (pw) {
      return post({ op: "report", pw: String(pw || "") }).then(function (r) {
        var b = r.body || {};
        return { status: r.status, records: b.records || null, oneriler: b.oneriler || [], cihazlar: b.cihazlar || {},
          cihazAdlari: b.cihazAdlari || {}, sinir: b.sinir || 2, adSiniri: b.adSiniri || 2 };
      });
    },
    // Öğretmen: öğrencinin kayıtlı cihazlarını siler (yeni cihazdan girebilsin)
    clearDevices: function (name, grade, pw) {
      return post({ op: "cihazSil", id: window.Birlestir.idFor(name, grade), pw: String(pw || "") })
        .then(function (r) { return { status: r.status }; });
    },
    // "Öğretmen" adının şifreli oyun girişi: { status: 200 | 401 | 429 | 503 | 0 }
    ogretmen: function (pw) {
      return post({ op: "ogretmen", pw: String(pw || "") }).then(function (r) { return { status: r.status }; });
    },
    // Öğrencinin önerisi: önce cihaza yazılır, sonra gönderilir. Sonuç: "ok" | "bekliyor" | "yok"
    feedback: function (name, grade, levelId, text) {
      if (!enabled || !name) return Promise.resolve("yok");
      var t = String(text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!t) return Promise.resolve("yok");
      var a = readFb();
      a.push({ k: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: window.Birlestir.idFor(name, grade), lv: levelId, t: t });
      writeFb(a);
      return sendFb();
    },
    pendingFeedback: function () { return readFb().length; },
    // Öğretmen sıfırlaması; başarılıysa cihazdaki kopya da sıfırlanır
    reset: function (name, grade, pw) {
      return post({ op: "reset", id: window.Birlestir.idFor(name, grade), pw: String(pw || "") }).then(function (r) {
        if (r.status === 200 && r.body && r.body.data) {
          setPending(grade + "|" + name, false);
          window.SaveData.mergeUser(name, grade, r.body.data);
        }
        return { status: r.status };
      });
    },
    // Bütün öğrencileri sıfırlar; bu cihazdaki kopyalar eşitlemede ya da students ile verilirse hemen sıfırlanır
    resetAll: function (pw, students) {
      return post({ op: "resetAll", pw: String(pw || "") }).then(function (r) {
        var rec = r.status === 200 && r.body && r.body.records;
        if (rec) {
          writePending([]);
          (students || []).forEach(function (s) {
            var d = rec[window.Birlestir.idFor(s.name, s.grade)];
            if (d) window.SaveData.mergeUser(s.name, s.grade, d);
          });
        }
        return { status: r.status };
      });
    },
    _force: function (on) { enabled = !!on; } // test
  };

  window.addEventListener("online", flush);
  window.addEventListener("load", flush);
})();
