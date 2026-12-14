// api/kayit.js'i tarayıcıda çalıştırmak için sahte Node ortamı ve bellekte Redis (yalnız test).
// Gerçek veri dosyaları okunmaz: öğrenci listesi oyunun globallerinden, şifre deneme değeridir (dosyadaki eski şifre geçersiz sayılmalı).
(function () {
  "use strict";
  var srv = window.__srv = { password: "Deneme.Sifre9", ogretmen: "Hoca.Deneme7", off: false, offline: false, handler: null };
  var db = {}, env = { KV_REST_API_URL: "https://sahte", KV_REST_API_TOKEN: "t", TEACHER_PASSWORD: srv.password, OGRETMEN_PASSWORD: srv.ogretmen };

  function run(c) {
    var k = c[1], h;
    switch (c[0]) {
      case "GET": return db[k] == null ? null : String(db[k]);
      case "INCR": db[k] = (+db[k] || 0) + 1; return db[k];
      case "EXPIRE": return 1;
      case "HGET": h = db[k] || {}; return h[c[2]] == null ? null : h[c[2]];
      case "HSET": h = db[k] || (db[k] = {}); for (var i = 2; i + 1 < c.length; i += 2) h[c[i]] = c[i + 1]; return 1;
      case "HDEL": h = db[k] || {}; c.slice(2).forEach(function (x) { delete h[x]; }); return 1;
      case "HGETALL": h = db[k] || {}; return Object.keys(h).reduce(function (a, f) { a.push(f, h[f]); return a; }, []);
      case "LPUSH": h = db[k] || (db[k] = []); h.unshift.apply(h, c.slice(2).reverse()); return h.length;
      case "LTRIM": h = db[k] || []; db[k] = h.slice(+c[2], +c[3] + 1); return "OK";
      case "LRANGE": h = db[k] || []; return h.slice(+c[2], +c[3] + 1);
    }
    throw new Error("sahte redis: " + c[0]);
  }
  srv.redis = run;
  srv.setPassword = function (p) { if (p) env.TEACHER_PASSWORD = p; else delete env.TEACHER_PASSWORD; };
  srv.fetch = function (url, opt) {
    var r = run(JSON.parse(opt.body));
    return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ result: r }); } });
  };

  srv.begin = function () {
    window.fetch = function (u, o) { return srv.fetch(u, o); };
    window.module = { exports: null };
    window.__dirname = "/api";
    window.process = { get env() { return srv.off ? {} : env; } };
    window.require = function (name) {
      if (name === "fs") return {
        readFileSync: function (f) {
          return /students4/.test(f)
            ? "window.STUDENTS_4 = " + JSON.stringify(window.STUDENTS_4)
            : "window.STUDENTS = " + JSON.stringify(window.STUDENTS) + "; window.ADMIN_PASSWORD = \"EskiSifre\"";
        }
      };
      if (name === "path") return { join: function () { return [].slice.call(arguments).join("/"); } };
      return window.Birlestir;
    };
  };
  srv.end = function () {
    srv.handler = window.module.exports;
    delete window.module; // öbür betikler tarayıcıda sanmayı sürdürsün
  };
})();
