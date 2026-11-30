// Kayıt: localStorage (yoksa bellek). Global: window.SaveData
// Her öğrencinin ilerlemesi ayrı anahtarda tutulur. Ses tercihi tüm öğrenciler için ortaktır.
(function () {
  "use strict";

  // 5. sınıf anahtarı eskisiyle aynıdır: eski kayıtlar korunur
  var PREFIXES = { 5: "kelimeKosusu.v2.ogrenci.", 4: "kelimeKosusu.v2.sinif4.ogrenci." };
  var GUEST = "kelimeKosusu.v2.misafir";
  var SOUND_KEY = "kelimeKosusu.sound";
  var memory = {};   // localStorage kullanılamazsa burada tutulur
  var user = null;   // giriş yapan öğrencinin adı
  var grade = 5;     // giriş yapan öğrencinin sınıfı

  function prefix(g) { return PREFIXES[g] || PREFIXES[5]; }
  function keyFor(name, g) { return name ? prefix(g) + name : GUEST; }

  function defaults() {
    return {
      unlocked: 1, stars: {}, best: {}, sound: true,
      tries: {},          // bölüm başına oynama sayısı
      plays: 0,           // toplam bölüm denemesi
      wins: 0,            // bitirilen bölüm denemesi
      mistakes: 0,        // toplam yanlış balon
      lastPlayed: null,   // ISO tarih
      lastLogin: null     // ISO tarih
    };
  }

  function toInt(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? Math.floor(n) : fallback;
  }

  function copyMap(src, dst, lo, hi) {
    if (!src || typeof src !== "object") return;
    for (var k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k)) {
        var v = Math.max(lo, toInt(src[k], 0));
        if (hi != null) v = Math.min(hi, v);
        dst[String(k)] = v;
      }
    }
  }

  function sanitize(obj) {
    var d = defaults();
    if (!obj || typeof obj !== "object") return d;
    d.unlocked = Math.max(1, toInt(obj.unlocked, 1));
    copyMap(obj.stars, d.stars, 0, 3);
    copyMap(obj.best, d.best, 0, null);
    copyMap(obj.tries, d.tries, 0, null);
    d.plays = Math.max(0, toInt(obj.plays, 0));
    d.wins = Math.max(0, toInt(obj.wins, 0));
    d.mistakes = Math.max(0, toInt(obj.mistakes, 0));
    d.lastPlayed = typeof obj.lastPlayed === "string" ? obj.lastPlayed : null;
    d.lastLogin = typeof obj.lastLogin === "string" ? obj.lastLogin : null;
    return d;
  }

  function readSound() {
    try {
      var v = window.localStorage.getItem(SOUND_KEY);
      if (v === "0") return false;
      if (v === "1") return true;
    } catch (e) { /* yok */ }
    return memory[SOUND_KEY] !== false;
  }

  function readKey(key) {
    try {
      if (window.localStorage) {
        var raw = window.localStorage.getItem(key);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) { /* localStorage yok ya da bozuk veri */ }
    return memory[key] ? JSON.parse(JSON.stringify(memory[key])) : null;
  }

  function writeKey(key, d) {
    memory[key] = JSON.parse(JSON.stringify(d));
    try {
      if (window.localStorage) window.localStorage.setItem(key, JSON.stringify(d));
    } catch (e) { /* bellekte kalır */ }
  }

  function loadKey(key) {
    var d = sanitize(readKey(key));
    d.sound = readSound();
    return d;
  }

  var SaveData = {
    // Giriş yapan öğrenciyi belirler (null = çıkış)
    setUser: function (name, g) { user = name ? String(name) : null; grade = g || 5; },
    getUser: function () { return user; },

    load: function () { return loadKey(keyFor(user, grade)); },

    save: function (data) {
      var d = sanitize(data);
      writeKey(keyFor(user, grade), d);
      d.sound = readSound();
      return d;
    },

    setLevelResult: function (levelId, stars, score) {
      var d = SaveData.load();
      var id = toInt(levelId, 0);
      var k = String(id);
      var s = Math.max(0, Math.min(3, toInt(stars, 0)));
      var sc = Math.max(0, toInt(score, 0));
      d.stars[k] = Math.max(d.stars[k] || 0, s);
      d.best[k] = Math.max(d.best[k] || 0, sc);
      if (s >= 1) d.unlocked = Math.max(d.unlocked, id + 1);
      return SaveData.save(d);
    },

    // Her bölüm denemesinin sonunda (kazansa da kaybetse de) çağrılır
    recordAttempt: function (levelId, won, mistakes) {
      var d = SaveData.load();
      var k = String(toInt(levelId, 0));
      d.tries[k] = (d.tries[k] || 0) + 1;
      d.plays += 1;
      if (won) d.wins += 1;
      d.mistakes += Math.max(0, toInt(mistakes, 0));
      d.lastPlayed = new Date().toISOString();
      return SaveData.save(d);
    },

    markLogin: function () {
      var d = SaveData.load();
      d.lastLogin = new Date().toISOString();
      return SaveData.save(d);
    },

    setSound: function (on) {
      memory[SOUND_KEY] = !!on;
      try { window.localStorage.setItem(SOUND_KEY, on ? "1" : "0"); } catch (e) { /* bellekte kalır */ }
      return SaveData.load();
    },

    // Giriş yapan öğrencinin ilerlemesini sıfırlar
    reset: function () {
      writeKey(keyFor(user, grade), defaults());
      return SaveData.load();
    },

    // Öğretmen raporu için: bir öğrencinin kaydı (giriş yapan kullanıcıyı değiştirmez)
    loadUser: function (name, g) { return loadKey(keyFor(name, g)); },

    resetUser: function (name, g) {
      if (!name) return;
      writeKey(keyFor(name, g), defaults());
    },

    // Kaydı tümüyle siler (listede olmayan, kendi adını yazıp girmiş öğrenci için)
    removeUser: function (name, g) {
      if (!name) return;
      var key = keyFor(name, g);
      delete memory[key];
      try { window.localStorage.removeItem(key); } catch (e) { /* bellekten silindi */ }
    },

    // Bu cihazda kaydı olan adlar
    listUsers: function (g) {
      var pre = prefix(g), found = {}, i, k;
      for (k in memory) {
        if (Object.prototype.hasOwnProperty.call(memory, k) && k.indexOf(pre) === 0) found[k.slice(pre.length)] = true;
      }
      try {
        for (i = 0; i < window.localStorage.length; i++) {
          k = window.localStorage.key(i);
          if (k && k.indexOf(pre) === 0) found[k.slice(pre.length)] = true;
        }
      } catch (e) { /* localStorage yok */ }
      return Object.keys(found).sort(function (a, b) { return a.localeCompare(b, "tr"); });
    }
  };

  window.SaveData = SaveData;
})();
