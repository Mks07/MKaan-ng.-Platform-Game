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

  // Öğrencinin kaydını gönderir, sunucudakiyle birleştirir. Sonuç: "ok" | "yok" (kapalı) | "bekliyor"
  function sync(name, grade) {
    if (!enabled || !name) return Promise.resolve("yok");
    var key = grade + "|" + name;
    if (busy[key]) { busy[key] = 2; return Promise.resolve("bekliyor"); } // bitince bir kez daha gönderilir
    busy[key] = 1;
    setPending(key, true);
    return post({ op: "sync", id: window.Birlestir.idFor(name, grade), data: window.SaveData.loadUser(name, grade) })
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
        }
        return again && result === "ok" ? sync(name, grade) : result;
      });
  }

  function flush() {
    if (!enabled) return;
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
    // { status: 200, records } | { status: 401 | 429 | 503 | 0 ... }
    report: function (pw) {
      return post({ op: "report", pw: String(pw || "") }).then(function (r) {
        return { status: r.status, records: (r.body && r.body.records) || null };
      });
    },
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
