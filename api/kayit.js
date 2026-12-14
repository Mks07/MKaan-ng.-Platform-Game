// Ortak kayıt sunucusu (Vercel Function). Tek uç: POST /api/kayit, gövde JSON.
//   { op: "giris", id, cihaz, etiket } -> ad-cihaz bağını kaydeder; 403 cihaz-sinir (adın 2 cihazı dolu)
//                                         ya da ad-sinir (cihazın 2 adı dolu)
//   { op: "sync", id, data, cihaz } -> kaydı birleştirir, birleşmiş hâlini döndürür (sınır doluysa 403)
//   { op: "cihazSil", id, pw }   -> adın cihazlarını boşaltır, adı cihazların ad listesinden çıkarır (öğretmen)
//   { op: "report", pw }         -> { records: { id: kayıt } }            (öğretmen)
//   { op: "reset", id, pw }      -> kaydı sıfırlar, epoch'u artırır       (öğretmen)
//   { op: "resetAll", pw }       -> listedeki herkesi sıfırlar, liste dışı kayıtları siler (öğretmen)
//   { op: "ogretmen", pw }       -> "Öğretmen" adının oyun girişi (OGRETMEN_PASSWORD)
//   { op: "oneri", id, lv, t }   -> öğrencinin önerisini ekler; rapor "oneriler" ile döndürür
// Veritabanı: Upstash Redis REST (Vercel Marketplace). Bağımlılık yok. Ayrıntı: docs/ORTAK-KAYIT.md
"use strict";
var fs = require("fs");
var path = require("path");
var B = require("../js/birlestir.js");

var HASH = "kk:kayit";
var MAX_BODY = 20000;
var MAX_FAIL = 10, FAIL_SEC = 600; // öğretmen şifresi: 10 dakikada en çok 10 yanlış deneme
var FB_KEY = "kk:oneri", MAX_FB = 500, MAX_FB_TEXT = 600; // öğrenci önerileri: en yeni 500 tanesi tutulur
var FB_IP_MAX = 30, FB_IP_SEC = 3600;                     // IP başına saatte en çok 30 öneri
var DEV_HASH = "kk:cihaz", MAX_DEVICES = 2;               // öğrenci başına en çok 2 cihaz (kod -> JSON liste)
var NAME_HASH = "kk:cihaz-ad", MAX_NAMES = 2;             // cihaz başına en çok 2 ad (cihaz -> JSON öğrenci kodları)

// 4. sınıfın numarayla girdiği dönemin kayıtları (1-13, bkz. 0013): öğretmen raporu açınca silinir.
// Liste dışı başka hiçbir kayıt silinmez: yazım hatası öğrencinin kaydını yok etmemeli.
var OLD_NUMBERS = [];
for (var no = 1; no <= 13; no++) OLD_NUMBERS.push(B.idFor(String(no), 4));

// ---- Veritabanı ----
// Bağlama sırasında verilen öneke göre adlar değişebilir: ..._REST_API_URL / ..._REDIS_REST_URL
function credentials() {
  var env = process.env, url = null, token = null;
  Object.keys(env).forEach(function (k) {
    var m = /^(.*)_(REST_API|REDIS_REST)_URL$/.exec(k);
    if (!m || url || !/^https:/.test(env[k] || "")) return;
    var t = env[m[1] + "_" + m[2] + "_TOKEN"];
    if (t) { url = env[k]; token = t; }
  });
  return url ? { url: url, token: token } : null;
}

async function redis(cmd) {
  var c = credentials();
  var r = await fetch(c.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + c.token, "Content-Type": "application/json" },
    body: JSON.stringify(cmd)
  });
  var j = await r.json();
  if (!r.ok || j.error) throw new Error("redis: " + (j.error || r.status));
  return j.result;
}

function parse(text) {
  try { return text ? JSON.parse(text) : null; } catch (e) { return null; }
}

// ---- Öğrenci listesi: oyunun veri dosyalarından (şifre orada yoktur) ----
var cache = null;
function lists() {
  if (cache) return cache;
  var w = {};
  [path.join(__dirname, "..", "data", "students.js"), path.join(__dirname, "..", "data", "students4.js")].forEach(function (f) {
    new Function("window", fs.readFileSync(f, "utf8"))(w);
  });
  var ids = {};
  (w.STUDENTS || []).forEach(function (n) { ids[B.idFor(n, 5)] = true; });
  (w.STUDENTS_4 || []).forEach(function (n) { ids[B.idFor(n, 4)] = true; });
  cache = { ids: ids };
  return cache;
}

function passwordOk(pw, envName) {
  var expected = process.env[envName || "TEACHER_PASSWORD"];
  return typeof pw === "string" && pw.length <= 80 && B.normName(pw) === B.normName(expected);
}

function clientIp(req) {
  var h = req.headers || {};
  return String(h["x-real-ip"] || h["x-forwarded-for"] || "?").split(",")[0].trim().slice(0, 60);
}

// Şifre yalnız Vercel ortam değişkeni TEACHER_PASSWORD'dedir; tanımlı değilse öğretmen girişi kapalıdır (503).
// envName: "OGRETMEN_PASSWORD" Öğretmen adının oyun girişi içindir. Yanlış deneme sayacı ortaktır.
async function teacher(req, pw, envName) {
  if (!B.normName(process.env[envName || "TEACHER_PASSWORD"] || "")) return 503;
  var key = "kk:yanlis:" + clientIp(req);
  if (+(await redis(["GET", key])) >= MAX_FAIL) return 429;
  if (passwordOk(pw, envName)) return 200;
  var n = await redis(["INCR", key]);
  if (+n === 1) await redis(["EXPIRE", key, FAIL_SEC]);
  return 401;
}

// Öneri yazabilenler: listedeki öğrenciler ve Öğretmen
function canWrite(id) {
  return Object.prototype.hasOwnProperty.call(lists().ids, id) || id === B.idFor(B.OGRETMEN_NAME, 4) || id === B.idFor(B.OGRETMEN_NAME, 5);
}

// ---- Cihaz sınırı: her öğrenci en çok MAX_DEVICES cihazdan girer ----
// Liste: [{ c: cihaz kodu, e: etiket ("Android · Chrome"), ilk: tarih, son: tarih }]
function validDevice(c) { return typeof c === "string" && /^[a-z0-9]{6,16}$/.test(c); }
function cleanLabel(e) {
  return typeof e === "string" ? e.replace(/[^A-Za-z0-9 .\/·()-]/g, "").slice(0, 40).trim() : "";
}
function deviceList(text) {
  var a = parse(text);
  return (Array.isArray(a) ? a : []).filter(function (x) { return x && validDevice(x.c); }).slice(0, 10).map(function (x) {
    return { c: x.c, e: cleanLabel(x.e), ilk: String(x.ilk || "").slice(0, 30), son: String(x.son || "").slice(0, 30) };
  });
}
// Cihazın adları (NAME_HASH: cihaz kodu -> JSON öğrenci kodu listesi)
function nameList(text) {
  var a = parse(text);
  return (Array.isArray(a) ? a : []).filter(function (x) { return typeof x === "string" && x.length <= 40; }).slice(0, 10);
}
// İki kural birlikte: ad en çok MAX_DEVICES cihaz, cihaz en çok MAX_NAMES ad.
// Önce ikisi de denetlenir, ancak ikisi de geçerse yazılır.
// Sonuç: "ok" | "cihaz-sinir" (adın cihazları dolu) | "ad-sinir" (cihazın adları dolu)
async function deviceAccess(id, cihaz, etiket) {
  var list = deviceList(await redis(["HGET", DEV_HASH, id])), now = new Date().toISOString();
  var names = nameList(await redis(["HGET", NAME_HASH, cihaz]));
  var mine = list.filter(function (x) { return x.c === cihaz; })[0];
  if (!mine && list.length >= MAX_DEVICES) return "cihaz-sinir";
  if (names.indexOf(id) < 0 && names.length >= MAX_NAMES) return "ad-sinir";
  if (!mine) { mine = { c: cihaz, e: "", ilk: now, son: now }; list.push(mine); }
  mine.son = now;
  if (cleanLabel(etiket)) mine.e = cleanLabel(etiket);
  await redis(["HSET", DEV_HASH, id, JSON.stringify(list)]);
  if (names.indexOf(id) < 0) { names.push(id); await redis(["HSET", NAME_HASH, cihaz, JSON.stringify(names)]); }
  return "ok";
}
// Öğretmen: adın cihaz listesini boşaltır ve adı bütün cihazların ad listesinden çıkarır
async function clearDevices(id) {
  await redis(["HDEL", DEV_HASH, id]);
  var flat = (await redis(["HGETALL", NAME_HASH])) || [], set = [], del = [];
  for (var i = 0; i + 1 < flat.length; i += 2) {
    var n = nameList(flat[i + 1]);
    if (n.indexOf(id) < 0) continue;
    n = n.filter(function (x) { return x !== id; });
    if (n.length) set.push(flat[i], JSON.stringify(n)); else del.push(flat[i]);
  }
  if (set.length) await redis(["HSET", NAME_HASH].concat(set));
  if (del.length) await redis(["HDEL", NAME_HASH].concat(del));
}
function deviceError(res) { return [403, { error: res, sinir: res === "ad-sinir" ? MAX_NAMES : MAX_DEVICES }]; }

async function feedbackList() {
  return ((await redis(["LRANGE", FB_KEY, 0, MAX_FB - 1])) || []).map(parse).filter(function (x) {
    return x && typeof x.t === "string" && typeof x.id === "string";
  });
}

async function handle(req) {
  if (req.method !== "POST") return [405, { error: "yontem" }];
  if (!credentials()) return [503, { error: "veritabani-yok" }];
  var body = req.body;
  if (typeof body === "string") {
    if (body.length > MAX_BODY) return [413, { error: "buyuk" }];
    body = parse(body);
  }
  if (!body || typeof body !== "object" || JSON.stringify(body).length > MAX_BODY) return [400, { error: "govde" }];

  if (body.op === "report") {
    var s = await teacher(req, body.pw);
    if (s !== 200) return [s, { error: s === 503 ? "sifre-tanimsiz" : "sifre" }];
    var flat = (await redis(["HGETALL", HASH])) || [], known = lists().ids, records = {}, stale = [];
    OLD_NUMBERS.forEach(function (x) { if (!known[x] && flat.indexOf(x) >= 0) stale.push(x); });
    if (stale.length) await redis(["HDEL", HASH].concat(stale));
    for (var i = 0; i + 1 < flat.length; i += 2) if (known[flat[i]]) records[flat[i]] = B.sanitize(parse(flat[i + 1]));
    var dflat = (await redis(["HGETALL", DEV_HASH])) || [], devices = {};
    for (var di = 0; di + 1 < dflat.length; di += 2) if (known[dflat[di]]) devices[dflat[di]] = deviceList(dflat[di + 1]);
    // Cihazdan girilen adlar (rapor "ayrıca: ..." yazar); yalnız listedeki öğrencilerin kodları
    var nflat = (await redis(["HGETALL", NAME_HASH])) || [], deviceNames = {};
    for (var ni = 0; ni + 1 < nflat.length; ni += 2) {
      var nl = nameList(nflat[ni + 1]).filter(function (x) { return known[x]; });
      if (nl.length) deviceNames[nflat[ni]] = nl;
    }
    return [200, { records: records, oneriler: await feedbackList(), cihazlar: devices, cihazAdlari: deviceNames,
      sinir: MAX_DEVICES, adSiniri: MAX_NAMES }];
  }

  if (body.op === "ogretmen") {
    var sh = await teacher(req, body.pw, "OGRETMEN_PASSWORD");
    return [sh, sh === 200 ? { ok: true } : { error: sh === 503 ? "sifre-tanimsiz" : "sifre" }];
  }

  if (body.op === "oneri") {
    var fid = String(body.id || "");
    if (!canWrite(fid)) return [404, { error: "ogrenci" }];
    var text = typeof body.t === "string" ? body.t.replace(/\s+/g, " ").trim().slice(0, MAX_FB_TEXT) : "";
    if (!text) return [400, { error: "bos" }];
    var fkey = "kk:oneri-ip:" + clientIp(req);
    var cnt = await redis(["INCR", fkey]);
    if (+cnt === 1) await redis(["EXPIRE", fkey, FB_IP_SEC]);
    if (+cnt > FB_IP_MAX) return [429, { error: "cok" }];
    var lv = Math.floor(Number(body.lv));
    var item = { id: fid, lv: isFinite(lv) && lv >= 1 && lv <= 40 ? lv : 0, t: text, d: new Date().toISOString() };
    await redis(["LPUSH", FB_KEY, JSON.stringify(item)]);
    await redis(["LTRIM", FB_KEY, 0, MAX_FB - 1]);
    return [200, { ok: true }];
  }

  if (body.op === "resetAll") {
    var sa = await teacher(req, body.pw);
    if (sa !== 200) return [sa, { error: sa === 503 ? "sifre-tanimsiz" : "sifre" }];
    var all = (await redis(["HGETALL", HASH])) || [], cur0 = {}, gone = [], set = [], fresh0 = {};
    for (var j = 0; j + 1 < all.length; j += 2) {
      if (Object.prototype.hasOwnProperty.call(lists().ids, all[j])) cur0[all[j]] = B.sanitize(parse(all[j + 1]));
      else gone.push(all[j]);
    }
    // Kaydı olmayana da yazılır: cihazında gönderilmemiş eski ilerleme geri gelmesin
    Object.keys(lists().ids).forEach(function (k) {
      var d = B.defaults();
      d.epoch = (cur0[k] ? cur0[k].epoch : 0) + 1;
      fresh0[k] = d;
      set.push(k, JSON.stringify(d));
    });
    await redis(["HSET", HASH].concat(set));
    if (gone.length) await redis(["HDEL", HASH].concat(gone));
    return [200, { records: fresh0 }];
  }

  var id = String(body.id || "");
  if (!Object.prototype.hasOwnProperty.call(lists().ids, id)) return [404, { error: "ogrenci" }];

  if (body.op === "giris") {
    if (!validDevice(body.cihaz)) return [400, { error: "cihaz" }];
    var ga = await deviceAccess(id, body.cihaz, body.etiket);
    return ga === "ok" ? [200, { ok: true }] : deviceError(ga);
  }
  if (body.op === "cihazSil") {
    var sd = await teacher(req, body.pw);
    if (sd !== 200) return [sd, { error: sd === 503 ? "sifre-tanimsiz" : "sifre" }];
    await clearDevices(id);
    return [200, { ok: true }];
  }
  if (body.op === "sync") {
    // Cihaz kodlu eşitleme iki kuralı da denetler; kodsuz istek eski sürümün bekleyen kaydıdır
    if (body.cihaz != null) {
      if (!validDevice(body.cihaz)) return deviceError("cihaz-sinir");
      var sa2 = await deviceAccess(id, body.cihaz, body.etiket);
      if (sa2 !== "ok") return deviceError(sa2);
    }
    var old = parse(await redis(["HGET", HASH, id]));
    var merged = B.merge(old, limitEpoch(body.data, old));
    await redis(["HSET", HASH, id, JSON.stringify(merged)]);
    return [200, { data: merged }];
  }
  if (body.op === "reset") {
    var st = await teacher(req, body.pw);
    if (st !== 200) return [st, { error: st === 503 ? "sifre-tanimsiz" : "sifre" }];
    var cur = B.sanitize(parse(await redis(["HGET", HASH, id])));
    var fresh = B.defaults();
    fresh.epoch = cur.epoch + 1;
    await redis(["HSET", HASH, id, JSON.stringify(fresh)]);
    return [200, { data: fresh }];
  }
  return [400, { error: "islem" }];
}

// Öğrenci tarafı epoch artıramaz: sunucudakinden büyük epoch, kaydı silme yolu olurdu
function limitEpoch(data, old) {
  var d = B.sanitize(data);
  d.epoch = Math.min(d.epoch, old ? B.sanitize(old).epoch : 0);
  return d;
}

module.exports = async function (req, res) {
  var out;
  try {
    out = await handle(req);
  } catch (e) {
    console.error("kayit:", e && e.message);
    out = [500, { error: "sunucu" }];
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.statusCode = out[0];
  res.end(JSON.stringify(out[1]));
};
