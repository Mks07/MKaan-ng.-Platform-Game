// Ortak kayıt sunucusu (Vercel Function). Tek uç: POST /api/kayit, gövde JSON.
//   { op: "sync", id, data }     -> kaydı birleştirir, birleşmiş hâlini döndürür
//   { op: "report", pw }         -> { records: { id: kayıt } }            (öğretmen)
//   { op: "reset", id, pw }      -> kaydı sıfırlar, epoch'u artırır       (öğretmen)
//   { op: "resetAll", pw }       -> listedeki herkesi sıfırlar, liste dışı kayıtları siler (öğretmen)
// Veritabanı: Upstash Redis REST (Vercel Marketplace). Bağımlılık yok. Ayrıntı: docs/ORTAK-KAYIT.md
"use strict";
var fs = require("fs");
var path = require("path");
var B = require("../js/birlestir.js");

var HASH = "kk:kayit";
var MAX_BODY = 20000;
var MAX_FAIL = 10, FAIL_SEC = 600; // öğretmen şifresi: 10 dakikada en çok 10 yanlış deneme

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

function passwordOk(pw) {
  var expected = process.env.TEACHER_PASSWORD;
  return typeof pw === "string" && pw.length <= 80 && B.normName(pw) === B.normName(expected);
}

// Şifre yalnız Vercel ortam değişkeni TEACHER_PASSWORD'dedir; tanımlı değilse öğretmen girişi kapalıdır (503)
async function teacher(req, pw) {
  if (!B.normName(process.env.TEACHER_PASSWORD || "")) return 503;
  var h = req.headers || {};
  var ip = String(h["x-real-ip"] || h["x-forwarded-for"] || "?").split(",")[0].trim().slice(0, 60);
  var key = "kk:yanlis:" + ip;
  if (+(await redis(["GET", key])) >= MAX_FAIL) return 429;
  if (passwordOk(pw)) return 200;
  var n = await redis(["INCR", key]);
  if (+n === 1) await redis(["EXPIRE", key, FAIL_SEC]);
  return 401;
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
    return [200, { records: records }];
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

  if (body.op === "sync") {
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
