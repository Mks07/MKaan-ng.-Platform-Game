// Kayıt biçimi ve birleştirme (Birlestir). Tarayıcı (js/storage.js) ve sunucu (api/kayit.js) aynı dosyayı kullanır.
// Birleştirme yalnız ilerletir: yıldız, puan ve açılan bölümde büyük olan kalır. Sıfırlama "epoch" artırır;
// büyük epoch'lu kayıt küçüğü tümüyle geçersiz kılar.
// Sayaçlar cihaz başına tutulur (dev); aynı kayıt iki kez gelse de sayı şişmez.
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root && root.document) root.Birlestir = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  var MAX_LEVEL = 40, MAX_DEV = 40, MAX_COUNT = 100000, MAX_SCORE = 1000000;

  function toInt(v, lo, hi) {
    var n = Math.floor(Number(v));
    if (!isFinite(n)) n = lo;
    return Math.max(lo, Math.min(hi, n));
  }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  // Anahtarı bölüm numarası olan sayı tablosu
  function map(src, hi) {
    var out = {};
    if (!src || typeof src !== "object") return out;
    Object.keys(src).forEach(function (k) {
      if (/^\d{1,2}$/.test(k) && +k >= 1 && +k <= MAX_LEVEL) out[k] = toInt(src[k], 0, hi);
    });
    return out;
  }
  function maxMap(a, b) {
    var out = {}, k;
    for (k in a) if (own(a, k)) out[k] = a[k];
    for (k in b) if (own(b, k)) out[k] = Math.max(out[k] || 0, b[k]);
    return out;
  }
  function iso(v) { return typeof v === "string" && /^\d{4}-\d\d-\d\dT[\d:.]{5,12}Z$/.test(v) ? v : null; }
  function later(a, b) { return !a ? b : (!b ? a : (a > b ? a : b)); }

  function counters(c) {
    c = c || {};
    return {
      plays: toInt(c.plays, 0, MAX_COUNT), wins: toInt(c.wins, 0, MAX_COUNT),
      mistakes: toInt(c.mistakes, 0, MAX_COUNT), tries: map(c.tries, MAX_COUNT)
    };
  }

  // Toplamlar cihaz sayaçlarından hesaplanır
  function total(d) {
    d.plays = d.wins = d.mistakes = 0;
    d.tries = {};
    Object.keys(d.dev).forEach(function (id) {
      var c = d.dev[id];
      d.plays += c.plays;
      d.wins += c.wins;
      d.mistakes += c.mistakes;
      Object.keys(c.tries).forEach(function (k) { d.tries[k] = (d.tries[k] || 0) + c.tries[k]; });
    });
    return d;
  }

  function defaults() {
    return {
      unlocked: 1, stars: {}, best: {},
      say: {},                                   // telaffuz: bölüm -> 2 söyledi, 1 dinleyerek geçti
      tries: {}, plays: 0, wins: 0, mistakes: 0, // dev'den hesaplanır
      lastPlayed: null, lastLogin: null,         // ISO tarih
      epoch: 0,                                  // her sıfırlamada artar
      dev: {}                                    // cihaz -> { plays, wins, mistakes, tries }
    };
  }

  // device: eski (dev'siz) kaydın sayaçlarının yazılacağı cihaz
  function sanitize(obj, device) {
    var d = defaults();
    if (!obj || typeof obj !== "object") return d;
    d.unlocked = toInt(obj.unlocked, 1, MAX_LEVEL + 1);
    d.stars = map(obj.stars, 3);
    d.best = map(obj.best, MAX_SCORE);
    d.say = map(obj.say, 2);
    d.lastPlayed = iso(obj.lastPlayed);
    d.lastLogin = iso(obj.lastLogin);
    d.epoch = toInt(obj.epoch, 0, MAX_COUNT);
    if (obj.dev && typeof obj.dev === "object") {
      Object.keys(obj.dev).filter(function (id) { return /^[a-z0-9]{1,16}$/.test(id); }).slice(0, MAX_DEV)
        .forEach(function (id) { d.dev[id] = counters(obj.dev[id]); });
    } else if (obj.plays || obj.mistakes) {
      d.dev[device || "eski"] = counters(obj);
    }
    return total(d);
  }

  function merge(a, b, device) {
    a = sanitize(a, device);
    b = sanitize(b, device);
    if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
    var d = defaults();
    d.epoch = a.epoch;
    d.unlocked = Math.max(a.unlocked, b.unlocked);
    d.stars = maxMap(a.stars, b.stars);
    d.best = maxMap(a.best, b.best);
    d.say = maxMap(a.say, b.say);
    d.lastPlayed = later(a.lastPlayed, b.lastPlayed);
    d.lastLogin = later(a.lastLogin, b.lastLogin);
    [a, b].forEach(function (src) {
      Object.keys(src.dev).forEach(function (id) {
        var x = d.dev[id], y = src.dev[id];
        d.dev[id] = !x ? counters(y) : {
          plays: Math.max(x.plays, y.plays), wins: Math.max(x.wins, y.wins),
          mistakes: Math.max(x.mistakes, y.mistakes), tries: maxMap(x.tries, y.tries)
        };
      });
    });
    return total(d);
  }

  // Büyük/küçük harf ve i/İ/ı/I farkını yok sayan ad anahtarı
  function normName(s) {
    return String(s == null ? "" : s).trim().replace(/\s+/g, " ")
      .toLocaleUpperCase("tr-TR").replace(/İ/g, "I");
  }

  // Öğrencinin sunucudaki kodu: sınıf + adın özeti (cyrb53). Ad sunucuya gitmez.
  function idFor(name, grade) {
    var s = normName(name), h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (grade === 4 ? 4 : 5) + "-" + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  return { defaults: defaults, sanitize: sanitize, merge: merge, total: total, normName: normName, idFor: idFor };
});
