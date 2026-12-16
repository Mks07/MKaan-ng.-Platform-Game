// Kayıt biçimi ve birleştirme (Birlestir). Tarayıcı (js/storage.js) ve sunucu (api/kayit.js) aynı dosyayı kullanır.
// Birleştirme yalnız ilerletir: yıldız, puan ve açılan bölümde büyük olan kalır. Sıfırlama "epoch" artırır;
// büyük epoch'lu kayıt küçüğü tümüyle geçersiz kılar.
// Sayaçlar cihaz başına tutulur (dev); aynı kayıt iki kez gelse de sayı şişmez.
// Yanlış kelimeler (yanlis) kelime başına birleşir: tekrar durumu sonraki tarihli kayıttan gelir.
// Yarım kalan bölüm (devam) bölüm başına birleşir: sonraki tarihli olan kalır; p 0 "silindi" demektir.
// Dolap seçimi (dolap) bütün alınır: son değiştirilen seçim kalır, yuvalar karışmaz.
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root && root.document) root.Birlestir = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  var MAX_LEVEL = 40, MAX_DEV = 40, MAX_COUNT = 100000, MAX_SCORE = 1000000, MAX_DAY = 86400;
  var MAX_FIGHT = 10; // Kelime Canavarı seviyesi (js/fight.js LEVELS)
  var MAX_KARDES = 6; // Kayıp Kardeş bölümü (js/kardes-harita.js)
  var MAX_WORDS = 30; // yanlış kelime listesinin en çok kaydı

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
  // Kelime Canavarı: seviye (1-10) -> yıldız (1-3)
  function fights(src) {
    var m = map(src, 3), out = {};
    Object.keys(m).forEach(function (k) { if (+k <= MAX_FIGHT && m[k] > 0) out[+k] = m[k]; });
    return out;
  }
  // Kayıp Kardeş: bölüm (1-6) -> yıldız (1-3); eski kayıtta yoktur -> {}
  function kardesMap(src) {
    var m = map(src, 3), out = {};
    Object.keys(m).forEach(function (k) { if (+k <= MAX_KARDES && m[k] > 0) out[+k] = m[k]; });
    return out;
  }
  // Sokak Kahramanı: { k: bitirilen kısım 0-4, y: yıldız 0-3 }
  function sokak(src) {
    src = src && typeof src === "object" ? src : {};
    return { k: toInt(src.k, 0, 4), y: toInt(src.y, 0, 3) };
  }
  function maxMap(a, b) {
    var out = {}, k;
    for (k in a) if (own(a, k)) out[k] = a[k];
    for (k in b) if (own(b, k)) out[k] = Math.max(out[k] || 0, b[k]);
    return out;
  }
  function iso(v) { return typeof v === "string" && /^\d{4}-\d\d-\d\dT[\d:.]{5,12}Z$/.test(v) ? v : null; }
  function later(a, b) { return !a ? b : (!b ? a : (a > b ? a : b)); }

  // Günlük oyun süresi: { tarih: "YYYY-AA-GG" (cihazın yerel günü), dev: { cihaz: saniye } }
  function day(g) {
    var out = { tarih: null, dev: {} };
    if (!g || typeof g !== "object" || typeof g.tarih !== "string" || !/^\d{4}-\d\d-\d\d$/.test(g.tarih)) return out;
    out.tarih = g.tarih;
    if (g.dev && typeof g.dev === "object") {
      Object.keys(g.dev).filter(function (id) { return /^[a-z0-9]{1,16}$/.test(id); }).slice(0, MAX_DEV)
        .forEach(function (id) { out.dev[id] = toInt(g.dev[id], 0, MAX_DAY); });
    }
    return out;
  }
  // Farklı günse sonraki gün kalır; aynı günse her cihazın büyük sayacı
  function mergeDay(a, b) {
    if (a.tarih !== b.tarih) return later(a.tarih, b.tarih) === a.tarih ? a : b;
    return { tarih: a.tarih, dev: maxMap(a.dev, b.dev) };
  }
  // O gün bütün cihazlarda oynanan saniye
  function playedOn(d, tarih) {
    var g = d && d.gun;
    if (!g || g.tarih !== tarih || !g.dev) return 0;
    return Object.keys(g.dev).reduce(function (s, id) { return s + (+g.dev[id] || 0); }, 0);
  }

  // Yanlış yapılan kelimeler: { "<en>": { n: toplam yanlış, k: 1 tekrar bekliyor / 0 doğru bildi, lv: bölüm, t: ISO } }
  function wordKey(w) { return typeof w === "string" && /^[^<>"\\]{1,30}$/.test(w) && w.trim() === w; }
  function words(src) {
    var list = [];
    if (src && typeof src === "object") {
      Object.keys(src).forEach(function (w) {
        var e = src[w], t = e && typeof e === "object" ? iso(e.t) : null;
        if (!wordKey(w) || !t) return;
        list.push({ w: w, n: toInt(e.n, 1, 999), k: e.k ? 1 : 0, lv: toInt(e.lv, 1, MAX_LEVEL), t: t });
      });
    }
    // Sınır aşılınca önce tekrar bekleyenler, sonra yeni tarihli olanlar kalır
    list.sort(function (a, b) { return (b.k - a.k) || (a.t < b.t ? 1 : (a.t > b.t ? -1 : 0)); });
    var out = {};
    list.slice(0, MAX_WORDS).forEach(function (e) { out[e.w] = { n: e.n, k: e.k, lv: e.lv, t: e.t }; });
    return out;
  }
  // Kelime başına: toplam yanlışın büyüğü; tekrar durumu ve bölüm sonraki tarihli kayıttan
  function mergeWords(a, b) {
    var out = {}, k;
    for (k in a) if (own(a, k)) out[k] = a[k];
    for (k in b) {
      if (!own(b, k)) continue;
      var x = out[k], y = b[k];
      if (!x) { out[k] = y; continue; }
      var z = y.t > x.t ? y : x;
      out[k] = { n: Math.max(x.n, y.n), k: z.k, lv: z.lv, t: z.t };
    }
    return words(out);
  }

  // Dolap (4. sınıf): { s: { yuva: eşya id }, t: son değişiklik (ISO) ya da null }. Eşyalar js/kiyafet.js KATALOG ile aynıdır.
  var YUVALAR = ["bas", "yuz", "boyun", "sirt", "ayak", "hayvan"];
  var ESYA = {
    "cap": "bas",
    "scarf": "boyun",
    "cat": "hayvan",
    "glasses": "yuz",
    "backpack": "sirt",
    "dog": "hayvan",
    "hat": "bas",
    "crown": "bas",
    "rabbit": "hayvan",
    "boots": "ayak",
    "cape": "sirt",
    "parrot": "hayvan",
    "wizard-hat": "bas",
    "golden-cape": "sirt"
  };
  var DOLAP_SON = Date.UTC(2100, 0, 1); // bundan sonraki tarih bozuk sayılır

  function dolapT(v) {
    if (typeof v !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)) return null;
    var n = Date.parse(v);
    return n < DOLAP_SON && new Date(n).toISOString() === v ? v : null;
  }
  // Tarihi ya da seçimi bozuksa alan boş kalır (seçimi bozuk kayıt "hepsini çıkardım" sayılmasın)
  function dolap(src) {
    var out = { s: {}, t: null };
    if (!src || typeof src !== "object" || !src.s || typeof src.s !== "object" || Array.isArray(src.s)) return out;
    out.t = dolapT(src.t);
    if (!out.t) return out;
    YUVALAR.forEach(function (y) {
      var id = own(src.s, y) ? src.s[y] : null;
      if (typeof id === "string" && own(ESYA, id) && ESYA[id] === y) out.s[y] = id;
    });
    return out;
  }
  // Sonraki t kazanır. Eşitse çok eşyalı olan, o da eşitse JSON'u büyük olan (sonuç sıradan bağımsız)
  function mergeDolap(a, b) {
    if (a.t !== b.t) return later(a.t, b.t) === a.t ? a : b;
    var x = Object.keys(a.s).length, y = Object.keys(b.s).length;
    if (x !== y) return x > y ? a : b;
    return JSON.stringify(a.s) >= JSON.stringify(b.s) ? a : b;
  }
  // Yeni seçimin tarihi: saati geri kalan cihazda da eskisinden büyüktür. simdi: ms; geçersiz saat yok sayılır
  function nextDolapT(eski, simdi) {
    var e = dolapT(eski), n = simdi >= 0 && simdi < DOLAP_SON ? simdi : 0;
    if (e) n = Math.max(n, Date.parse(e) + 1);
    return new Date(Math.min(n, DOLAP_SON - 1)).toISOString();
  }

  // Yarım kalan bölüm (4. sınıf): { "<bölüm>": { p: biten aşama 1-3 | 0 silindi, e: yanlış, r: rapora yazılmış yanlış,
  // s: puan, z: kalan saniye, t: ISO } }. Tarih nextDolapT ile üretilir.
  function devam(src) {
    var out = {};
    if (!src || typeof src !== "object" || Array.isArray(src)) return out;
    Object.keys(src).forEach(function (k) {
      var v = src[k], t = v && typeof v === "object" ? dolapT(v.t) : null;
      if (!t || !/^\d{1,2}$/.test(k) || +k < 1 || +k > MAX_LEVEL) return;
      var p = toInt(v.p, 0, 3), e = p ? toInt(v.e, 0, 9999) : 0;
      out[+k] = { p: p, e: e, r: p ? toInt(v.r, 0, e) : 0, s: p ? toInt(v.s, 0, MAX_SCORE) : 0, z: p ? toInt(v.z, 0, MAX_DAY) : 0, t: t };
    });
    return out;
  }
  // Bölüm başına sonraki t; eşitse JSON'u büyük olan (sonuç sıradan bağımsız)
  function mergeDevam(a, b) {
    var out = {}, k;
    for (k in a) if (own(a, k)) out[k] = a[k];
    for (k in b) if (own(b, k)) {
      var x = out[k], y = b[k];
      if (!x || y.t > x.t || (y.t === x.t && JSON.stringify(y) > JSON.stringify(x))) out[k] = y;
    }
    return out;
  }

  function counters(c) {
    c = c || {};
    return {
      plays: toInt(c.plays, 0, MAX_COUNT), wins: toInt(c.wins, 0, MAX_COUNT),
      mistakes: toInt(c.mistakes, 0, MAX_COUNT), tries: map(c.tries, MAX_COUNT),
      falls: map(c.falls, MAX_COUNT) // bölüm -> çukura düşme
    };
  }

  // Toplamlar cihaz sayaçlarından hesaplanır
  function total(d) {
    d.plays = d.wins = d.mistakes = 0;
    d.tries = {};
    d.falls = {};
    Object.keys(d.dev).forEach(function (id) {
      var c = d.dev[id];
      d.plays += c.plays;
      d.wins += c.wins;
      d.mistakes += c.mistakes;
      Object.keys(c.tries).forEach(function (k) { d.tries[k] = (d.tries[k] || 0) + c.tries[k]; });
      Object.keys(c.falls).forEach(function (k) { d.falls[k] = (d.falls[k] || 0) + c.falls[k]; });
    });
    return d;
  }

  function defaults() {
    return {
      unlocked: 1, stars: {}, best: {},
      say: {},                                   // telaffuz: bölüm -> 2 söyledi, 1 dinleyerek geçti
      konus: {},                                 // konuşma: bölüm -> 2 konuşarak, 1 dinleyerek geçti
      canavar: {},                               // Kelime Canavarı: seviye -> yıldız
      sokak: { k: 0, y: 0 },                     // Sokak Kahramanı: bitirilen kısım, yıldız
      kardes: {},                                // Kayıp Kardeş: bölüm -> yıldız
      tries: {}, falls: {}, plays: 0, wins: 0, mistakes: 0, // dev'den hesaplanır
      yanlis: {},                                // yanlış yapılan kelimeler (words)
      lastPlayed: null, lastLogin: null,         // ISO tarih
      epoch: 0,                                  // her sıfırlamada artar
      gun: { tarih: null, dev: {} },             // günlük oyun süresi (cihaz -> saniye)
      dolap: { s: {}, t: null },                 // takılan kıyafet ve hayvan (yuva -> eşya)
      devam: {},                                 // yarım kalan bölüm: bölüm -> { p, e, r, s, z, t }
      dev: {}                                    // cihaz -> { plays, wins, mistakes, tries, falls }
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
    d.konus = map(obj.konus, 2);
    d.canavar = fights(obj.canavar);
    d.sokak = sokak(obj.sokak);
    d.kardes = kardesMap(obj.kardes);
    d.lastPlayed = iso(obj.lastPlayed);
    d.lastLogin = iso(obj.lastLogin);
    d.epoch = toInt(obj.epoch, 0, MAX_COUNT);
    d.gun = day(obj.gun);
    d.yanlis = words(obj.yanlis);
    d.dolap = dolap(obj.dolap);
    d.devam = devam(obj.devam);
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
    d.konus = maxMap(a.konus, b.konus);
    d.canavar = maxMap(a.canavar, b.canavar);
    d.sokak = { k: Math.max(a.sokak.k, b.sokak.k), y: Math.max(a.sokak.y, b.sokak.y) };
    d.kardes = maxMap(a.kardes, b.kardes);
    d.lastPlayed = later(a.lastPlayed, b.lastPlayed);
    d.lastLogin = later(a.lastLogin, b.lastLogin);
    d.gun = mergeDay(a.gun, b.gun);
    d.yanlis = mergeWords(a.yanlis, b.yanlis);
    d.dolap = mergeDolap(a.dolap, b.dolap);
    d.devam = mergeDevam(a.devam, b.devam);
    [a, b].forEach(function (src) {
      Object.keys(src.dev).forEach(function (id) {
        var x = d.dev[id], y = src.dev[id];
        d.dev[id] = !x ? counters(y) : {
          plays: Math.max(x.plays, y.plays), wins: Math.max(x.wins, y.wins),
          mistakes: Math.max(x.mistakes, y.mistakes), tries: maxMap(x.tries, y.tries),
          falls: maxMap(x.falls, y.falls)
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

  // "Öğretmen" girişi (bütün sınıflar): sınırsız can, her şey açık. Şifresi yalnız sunucuda: OGRETMEN_PASSWORD
  var OGRETMEN_NAME = "Öğretmen";
  function isOgretmen(name) {
    var k = normName(name);
    return k === normName(OGRETMEN_NAME) || k === "OGRETMEN";
  }

  return { defaults: defaults, sanitize: sanitize, merge: merge, total: total, normName: normName, idFor: idFor,
           playedOn: playedOn, nextDolapT: nextDolapT, 
           OGRETMEN_NAME: OGRETMEN_NAME, isOgretmen: isOgretmen };
});
