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

  // Kayıt biçimi sunucuyla ortaktır: js/birlestir.js
  var B = window.Birlestir;
  var DEVICE_KEY = "kelimeKosusu.cihaz";
  var device = null;

  // Bu tarayıcının rastgele kodu: deneme sayaçları cihaz başına tutulur
  function deviceId() {
    if (device) return device;
    try { device = window.localStorage.getItem(DEVICE_KEY); } catch (e) { /* yok */ }
    if (!/^[a-z0-9]{6,16}$/.test(device || "")) {
      device = (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 14);
      try { window.localStorage.setItem(DEVICE_KEY, device); } catch (e) { /* bellekte kalır */ }
    }
    return device;
  }

  function defaults() {
    var d = B.defaults();
    d.sound = true;
    return d;
  }

  function toInt(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? Math.floor(n) : fallback;
  }

  function sanitize(obj) {
    var d = B.sanitize(obj, deviceId());
    d.sound = true;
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
    // Bu tarayıcının kodu (cihaz sınırı: js/bulut.js)
    deviceId: function () { return deviceId(); },

    load: function () { return loadKey(keyFor(user, grade)); },

    save: function (data) {
      var d = sanitize(data);
      writeKey(keyFor(user, grade), d);
      d.sound = readSound();
      return d;
    },

    // unlockTo: undefined ise id + 1 açılır; null ise unlocked artmaz; sayı ise unlocked = max(unlocked, unlockTo)
    setLevelResult: function (levelId, stars, score, unlockTo) {
      var d = SaveData.load();
      var id = toInt(levelId, 0);
      var k = String(id);
      var s = Math.max(0, Math.min(3, toInt(stars, 0)));
      var sc = Math.max(0, toInt(score, 0));
      d.stars[k] = Math.max(d.stars[k] || 0, s);
      d.best[k] = Math.max(d.best[k] || 0, sc);
      if (s >= 1 && unlockTo !== null) d.unlocked = Math.max(d.unlocked, unlockTo === undefined ? id + 1 : toInt(unlockTo, 1));
      return SaveData.save(d);
    },

    // Telaffuz aşaması: 2 söyleyerek, 1 dinleyerek geçti (en iyisi kalır)
    setSpeech: function (levelId, value) {
      var d = SaveData.load(), k = String(toInt(levelId, 0));
      d.say[k] = Math.max(d.say[k] || 0, toInt(value, 0));
      return SaveData.save(d);
    },

    // Konuşma aşaması (4. sınıf): 2 konuşarak, 1 dinleyerek geçti (en iyisi kalır)
    setTalk: function (levelId, value) {
      var d = SaveData.load(), k = String(toInt(levelId, 0));
      d.konus[k] = Math.max(d.konus[k] || 0, Math.max(0, Math.min(2, toInt(value, 0))));
      return SaveData.save(d);
    },

    // Kelime Canavarı (4. sınıf): seviye (1-10) -> yıldız, en iyisi kalır
    setFight: function (level, stars) {
      var d = SaveData.load(), k = String(toInt(level, 0));
      d.canavar[k] = Math.max(d.canavar[k] || 0, toInt(stars, 0));
      return SaveData.save(d);
    },

    // Sokak Kahramanı (4. sınıf): k bitirilen kısım (0-4), y yıldız (0-3); en iyisi kalır
    setSokak: function (kisim, stars) {
      var d = SaveData.load();
      d.sokak = { k: Math.max(d.sokak.k, toInt(kisim, 0)), y: Math.max(d.sokak.y, toInt(stars, 0)) };
      return SaveData.save(d);
    },

    // Kayıp Kardeş (4. sınıf): bölüm (1-6) -> yıldız (1-3), en iyisi kalır
    setKardes: function (bolum, stars) {
      var d = SaveData.load(), b = toInt(bolum, 0), y = Math.max(0, Math.min(3, toInt(stars, 0)));
      if (b < 1 || b > 6 || y < 1) return d;
      if (!d.kardes || typeof d.kardes !== 'object') d.kardes = {};
      d.kardes[String(b)] = Math.max(d.kardes[String(b)] || 0, y);
      return SaveData.save(d);
    },

    // Dolap (4. sınıf): takılanların tamamı, { yuva: eşya id }. {} hepsini çıkarır; nesne değilse kayıt değişmez
    setDolap: function (secim) {
      var d = SaveData.load();
      if (!secim || typeof secim !== "object" || Array.isArray(secim)) return d;
      d.dolap = { s: secim, t: B.nextDolapT(d.dolap.t, Date.now()) };
      return SaveData.save(d);
    },

    // Yarım kalan bölüm (4. sınıf): { p: biten aşama 1-3, e: yanlış, r: rapora yazılmış yanlış, s: puan, z: kalan saniye }.
    // Verilmeyen alan eskisinden kalır. null siler (p: 0 yazılır ki öteki cihazdaki eski kayıt geri gelmesin).
    setDevam: function (levelId, veri) {
      var d = SaveData.load(), k = String(toInt(levelId, 0)), e = d.devam[k], y = {};
      if (!veri && (!e || !e.p)) return d;
      ["p", "e", "r", "s", "z"].forEach(function (a) { y[a] = !veri ? 0 : veri[a] != null ? veri[a] : e ? e[a] : 0; });
      y.t = B.nextDolapT(e ? e.t : null, Date.now());
      d.devam[k] = y;
      return SaveData.save(d);
    },
    // Bölümün yarım kalan kaydı ya da null
    getDevam: function (levelId) {
      var e = SaveData.load().devam[String(toInt(levelId, 0))];
      return e && e.p ? e : null;
    },

    // Her bölüm denemesinin sonunda (kazansa da kaybetse de) çağrılır
    // falls: bu denemede çukura düşme sayısı (bölüm başına, cihaz sayacına eklenir)
    recordAttempt: function (levelId, won, mistakes, falls) {
      var d = SaveData.load();
      var k = String(toInt(levelId, 0));
      var id = deviceId();
      var c = d.dev[id] || (d.dev[id] = { plays: 0, wins: 0, mistakes: 0, tries: {}, falls: {} });
      c.tries[k] = (c.tries[k] || 0) + 1;
      c.plays += 1;
      if (won) c.wins += 1;
      c.mistakes += Math.max(0, toInt(mistakes, 0));
      var f = Math.max(0, toInt(falls, 0));
      if (f) c.falls[k] = (c.falls[k] || 0) + f;
      d.lastPlayed = new Date().toISOString();
      return SaveData.save(d);
    },

    // Yanlış kelime: toplam yanlış +1, sonraki bölümlerde tekrar sorulmak üzere işaretlenir
    wrongWord: function (levelId, en) {
      if (!en) return null;
      var d = SaveData.load(), w = String(en), e = d.yanlis[w];
      d.yanlis[w] = { n: (e ? e.n : 0) + 1, k: 1, lv: toInt(levelId, 1), t: new Date().toISOString() };
      return SaveData.save(d);
    },

    // Doğru bilindi: tekrar listesinden düşer (toplam yanlış raporda kalır)
    rightWord: function (en) {
      var d = SaveData.load(), e = d.yanlis[String(en)];
      if (!e || !e.k) return null;
      e.k = 0;
      e.t = new Date().toISOString();
      return SaveData.save(d);
    },

    // Tekrar bekleyen kelimeler (levelId bölümündekiler hariç); çok yanlış yapılan ve eski olan önce
    reviewWords: function (levelId) {
      var y = SaveData.load().yanlis, id = toInt(levelId, 0);
      return Object.keys(y).filter(function (w) { return y[w].k && y[w].lv !== id; })
        .map(function (w) { return { en: w, n: y[w].n, lv: y[w].lv, t: y[w].t }; })
        .sort(function (a, b) { return (b.n - a.n) || (a.t < b.t ? -1 : (a.t > b.t ? 1 : 0)); });
    },

    // Günlük oyun süresi; tarih "YYYY-AA-GG" (yerel gün). Gün değişince sayaç sıfırdan başlar.
    addPlayTime: function (sec, tarih) {
      var d = SaveData.load(), id = deviceId();
      if (d.gun.tarih !== tarih) d.gun = { tarih: tarih, dev: {} };
      d.gun.dev[id] = Math.min(86400, (d.gun.dev[id] || 0) + Math.max(0, Math.round(sec)));
      return SaveData.save(d);
    },
    playedToday: function (tarih, name, g) {
      return B.playedOn(name ? SaveData.loadUser(name, g) : SaveData.load(), tarih);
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

    // Sunucudan gelen kaydı cihazdakiyle birleştirir
    mergeUser: function (name, g, remote) {
      if (!name) return null;
      var key = keyFor(name, g);
      var d = B.merge(readKey(key), remote, deviceId());
      writeKey(key, d);
      return d;
    },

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
