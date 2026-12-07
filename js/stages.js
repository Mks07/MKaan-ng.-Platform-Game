// Her bölümü 3 aşamalı uzun bir haritaya dönüştürür:
//   Aşama 1 (Kelime eşleştirme)  : bölümün kendi haritası
//   Aşama 2 (Boşluk doldurma)     : aynı haritanın aynalanmış hâli
//   Aşama 3 (Cümle kurma)         : aynı temanın diğer bölümünün haritası
// Aşamalar arasında kilitli bir kapı (G) vardır; aşama bitince açılır.
// levels.js'ten sonra, entities.js'ten önce yüklenir.
(function () {
  "use strict";
  var LEVELS = window.LEVELS;
  if (!Array.isArray(LEVELS) || !LEVELS.length || LEVELS.__staged) return;

  var CONNECTOR = 6;     // iki aşama arasındaki düz geçit genişliği
  var GATE_OFFSET = 2;   // kapının geçit içindeki sütunu

  var originals = LEVELS.map(function (l) { return (l.map || []).slice(); });

  function width(map) { return map.reduce(function (m, r) { return Math.max(m, r.length); }, 0); }

  function pad(map) {
    var w = width(map);
    return map.map(function (r) { while (r.length < w) r += "."; return r; });
  }

  function strip(map, chars) {
    return map.map(function (r) {
      var out = "";
      for (var i = 0; i < r.length; i++) out += chars.indexOf(r[i]) >= 0 ? "." : r[i];
      return out;
    });
  }

  // Yatay aynalama. Hareketli platformların (H: 3 karo + 4 karo yol, V: 3 karo) sol ucu yeniden hesaplanır.
  function mirror(map) {
    map = pad(map);
    var W = width(map);
    return map.map(function (r) {
      var out = [];
      var i;
      for (i = 0; i < W; i++) out.push(".");
      for (i = 0; i < W; i++) {
        var ch = r[i];
        if (ch === "H") out[Math.max(0, W - 1 - (i + 6))] = "H";
        else if (ch === "V") out[Math.max(0, W - 1 - (i + 2))] = "V";
        else if (ch !== ".") out[W - 1 - i] = ch;
      }
      return out.join("");
    });
  }

  function connector(rows) {
    var out = [];
    for (var r = 0; r < rows; r++) {
      var s = "";
      for (var c = 0; c < CONNECTOR; c++) {
        if (r >= rows - 2) s += "#";
        else if (c === GATE_OFFSET) s += "G";
        else s += ".";
      }
      out.push(s);
    }
    return out;
  }

  // Balonlar ALTINDAN zıplanarak seçildiği için her balonun tam altında, zıplayarak
  // ulaşılabilecek yükseklikte (1-3 karo aşağıda) basılacak bir zemin olmalı.
  // Çukur ya da hareketli platform üstündeki balonlar en yakın uygun zeminin üstüne taşınır.
  function fixBubbles(map, regions) {
    var rows = map.map(function (r) { return r.split(""); });
    var R = rows.length, W = rows[0].length;
    // Tuğla (=) kırılabildiği için balonun dayanağı sayılmaz
    function solid(c, r) { var t = rows[r] && rows[r][c]; return t === "#" || t === "S" || t === "C"; }
    function free(c, r) { return r >= 0 && r < R && c >= 0 && c < W && rows[r][c] === "."; }
    // c sütununda, r satırının altındaki ilk katı karo; 2-4 satır aşağıdaysa o satırı döndürür
    function groundUnder(c, r) {
      for (var d = 1; d <= 4; d++) {
        if (r + d >= R) return -1;
        if (solid(c, r + d)) return d >= 2 ? r + d : -1;
        if (!free(c, r + d)) return -1;        // diken, platform vb.
      }
      return -1;
    }
    // Balonun altı DÜZ olmalı: c-2..c+2 sütunlarında zemin aynı yükseklikte ve arası boş.
    // Böylece balon bir basamağın / çukur kenarının üstünde kalmaz; basamak çıkarken
    // ya da çukur atlarken kafa balona çarpmaz.
    function okAt(c, r, flat) {
      if (flat == null) flat = 2;
      var g = groundUnder(c, r);
      if (g < 0) return false;
      for (var dc = -flat; dc <= flat; dc++) {
        if (groundUnder(c + dc, r) !== g) return false;
      }
      // Balon (geniş metniyle) tuğlaların önünü kapatmasın: hemen üstünde/yanında tuğla olmasın
      if (flat >= 1) for (var bc = c - 3; bc <= c + 3; bc++) for (var br = r - 2; br <= r; br++) {
        if (rows[br] && rows[br][bc] === "=") return false;
      }
      return true;
    }
    function nearW(c, r, self, sp) {
      sp = sp == null ? 4 : sp;
      for (var cc = c - sp; cc <= c + sp; cc++) for (var rr = r - 2; rr <= r + 2; rr++) {
        if (cc === self[0] && rr === self[1]) continue;
        if (rows[rr] && rows[rr][cc] === "W") return true;
      }
      return false;
    }
    function regionOf(c) {
      for (var i = 0; i < regions.length; i++) if (c >= regions[i].start && c <= regions[i].end) return regions[i];
      return { start: 0, end: W - 1 };
    }
    // Aday satırlar: sütundaki HER zemin yüzeyinin 1 ve 2 karo üstü (+ balonun kendi satırı)
    function candidateRows(nc, r) {
      var out = [r];
      for (var g = 1; g < R; g++) {
        if (solid(nc, g) && free(nc, g - 1)) {
          if (g - 3 >= 0) out.push(g - 3);
          if (g - 2 >= 0) out.push(g - 2);
        }
      }
      return out;
    }
    // Önce 5 karo düz zemin, olmazsa 3 karo, en son yalnızca altında zemin
    var TIERS = [{ flat: 2, sp: 4 }, { flat: 1, sp: 3 }, { flat: 0, sp: 3 }, { flat: 0, sp: 1 }, { flat: 0, sp: 0 }];
    for (var c = 0; c < W; c++) for (var r = 0; r < R; r++) {
      if (rows[r][c] !== "W" || okAt(c, r, 2)) continue;
      var reg = regionOf(c), moved = false;
      var maxDist = Math.max(c - reg.start, reg.end - c);
      for (var t = 0; t < TIERS.length && !moved; t++) {
        if (okAt(c, r, TIERS[t].flat)) break; // bu seviyede zaten uygun: yerinde kalsın
        for (var dist = 1; dist <= maxDist && !moved; dist++) {
          for (var s = -1; s <= 1 && !moved; s += 2) {
            var nc = c + s * dist;
            if (nc < reg.start + 3 || nc > reg.end - 3) continue;
            var cands = candidateRows(nc, r);
            for (var k = 0; k < cands.length && !moved; k++) {
              var nr = cands[k];
              if (!free(nc, nr) || !okAt(nc, nr, TIERS[t].flat) || nearW(nc, nr, [c, r], TIERS[t].sp)) continue;
              rows[r][c] = ".";
              rows[nr][nc] = "W";
              moved = true;
            }
          }
        }
      }
    }
    // Balonları yukarı al: zeminin 4 satır üstü (3 boş karo). Kafayla yetişilen en yüksek
    // güvenli satır budur (zıplama 3,2 karo; kafa balonun altına 2,2 karoda değer).
    for (var uc = 0; uc < W; uc++) for (var ur = 0; ur < R; ur++) {
      if (rows[ur][uc] !== "W") continue;
      var ug = groundUnder(uc, ur);
      if (ug < 0 || ug - ur >= 4) continue;
      var uf = okAt(uc, ur, 2) ? 2 : (okAt(uc, ur, 1) ? 1 : 0);
      rows[ur][uc] = "."; // denerken balonun kendi karesi engel sayılmasın
      var best = ur, wasNear = nearW(uc, ur, [uc, ur], 3);
      for (var un = Math.max(0, ug - 4); un < ur; un++) {
        if (!free(uc, un) || !okAt(uc, un, uf)) continue;
        if (nearW(uc, un, [uc, ur], 3) && !wasNear) continue;
        best = un;
        break;
      }
      rows[best][uc] = "W";
    }
    // Taşınamayan ve tuğlaya dayanan balon kaldıysa o tuğlalar kırılmaz taş (S) olur
    for (var bc = 0; bc < W; bc++) for (var br = 0; br < R; br++) {
      if (rows[br][bc] !== "W" || okAt(bc, br, 0)) continue;
      for (var bd = 1; bd <= 4; bd++) {
        if (!rows[br + bd] || rows[br + bd][bc] !== "=") continue;
        for (var bx = bc; bx < W && rows[br + bd][bx] === "="; bx++) rows[br + bd][bx] = "S";
        for (bx = bc - 1; bx >= 0 && rows[br + bd][bx] === "="; bx--) rows[br + bd][bx] = "S";
        break;
      }
    }
    return rows.map(function (r) { return r.join(""); });
  }

  LEVELS.forEach(function (lv, i) {
    var pairIndex = (i % 2 === 0) ? i + 1 : i - 1;
    if (pairIndex >= originals.length) pairIndex = i;
    var r1 = pad(strip(originals[i], "F"));
    var r2 = pad(strip(mirror(originals[i]), "PF"));
    var r3 = pad(strip(originals[pairIndex], "P"));
    var rows = r1.length;
    var conn = connector(rows);
    var w1 = width(r1), w2 = width(r2), w3 = width(r3);

    var map = [];
    for (var r = 0; r < rows; r++) map.push(r1[r] + conn[r] + r2[r] + conn[r] + r3[r]);

    var s2 = w1 + CONNECTOR, s3 = s2 + w2 + CONNECTOR;
    lv.map = map;
    lv.regions = [
      { start: 0, end: w1 - 1 },
      { start: s2, end: s2 + w2 - 1 },
      { start: s3, end: s3 + w3 - 1 }
    ];
    lv.gateCols = [w1 + GATE_OFFSET, s2 + w2 + GATE_OFFSET];
    lv.map = fixBubbles(lv.map, lv.regions);

    var id = lv.id;
    // Süre: bütün bölümlerde aynı (levels.js timeLimit okunmaz)
    lv.timeLimit = window.CONFIG.LEVEL_TIME;
    // Aşama 2: boşluk doldurma soru sayısı
    lv.fillCount = id <= 6 ? 2 : (id <= 12 ? 3 : 4);
    // Aşama 3: kurulacak cümle sayısı ve ek (yanlış) kelime balonu sayısı
    lv.buildCount = id <= 8 ? 1 : 2;
    lv.buildDistractors = id <= 6 ? 0 : (id <= 12 ? 1 : 2);
    // Canavarlar: tüm bölümlerde dokununca 1 can gider, üstüne basınca ölür.
    // İlk bölümlerde yavaş, sonra giderek hızlanır.
    lv.monsterFriendly = false;
    lv.monsterSpeed = id <= 3 ? 0.5 : (id <= 6 ? 0.6 : (id <= 10 ? 0.8 : 1));
  });

  LEVELS.__staged = true;

  // Kontrol noktaları: her aşamanın ortasına en yakın sağlam yer. Bölüm haritası bütün dönüşümlerden
  // (sky.js, grades.js, vine.js) sonra hazır olduğu için World.fromLevel çağırır; sütunlar o anki haritaya göredir.
  // Yer: zemin "#" ya da "S" (kırılır "=", çöken blok, hamburger değil), üstü 3 satır boş, iki yanında aynı yükseklikte
  // düz zemin (çukur kenarı değil); yakınında diken, çöken blok, hareketli platform, kapı, sarmaşık, hamburger,
  // öğretmen bulutu, başlangıç ve bayrak yok. Gökyüzü satırlarına (skyRows) bakılmaz.
  // Döndürür: [{ region, col, row }]; row oyuncunun durduğu satır (zeminin bir üstü). Yer bulunamayan aşama atlanır.
  function findCheckpoints(lv) {
    var map = (lv && lv.map) || [];
    var R = map.length, W = width(map), base = (lv && lv.skyRows) || 0;
    var regions = (lv && lv.regions) || [{ start: 0, end: W - 1 }];
    function at(c, r) { return (r >= 0 && r < R && c >= 0 && c < W && map[r].charAt(c)) || "."; }
    var bad = {}, c, r;                          // sütun -> true: kontrol noktası konmaz
    function mark(c0, c1) { for (var x = c0; x <= c1; x++) bad[x] = true; }
    for (r = 0; r < R; r++) for (c = 0; c < W; c++) {
      var ch = at(c, r);
      if (ch === "H") mark(c - 2, c + 9);        // 3 karo + 4 karo yol
      else if (ch === "V") mark(c - 2, c + 4);
      else if (ch === "^" || ch === "C") mark(c - 3, c + 3);
      else if (ch === "G" || ch === "Y" || ch === "M" || ch === "P") mark(c - 3, c + 3);
      else if (ch === "F") mark(c - 6, c + 14);  // bayrak ve okul
    }
    ((lv && lv.teacherSpots) || []).forEach(function (s) { mark(s.col - 5, s.col + 5); });
    // Sütunun zemini: asıl haritada yukarıdan ilk dolu karo "#" / "S" ise o satır, değilse -1
    function ground(col) {
      for (var y = base; y < R; y++) {
        var t = at(col, y);
        if (t === "." || t === "W" || t === "*" || t === "e" || t === "E") continue;
        return (t === "#" || t === "S") ? y : -1;
      }
      return -1;
    }
    function ok(col, flat) {
      if (bad[col]) return -1;
      var g = ground(col), q;
      if (g < base + 3) return -1;
      for (q = 1; q <= 3; q++) { var t = at(col, g - q); if (t !== "." && t !== "e" && t !== "E") return -1; }
      for (q = -flat; q <= flat; q++) if (ground(col + q) !== g) return -1;
      return g;
    }
    var out = [];
    regions.forEach(function (reg, ri) {
      var mid = Math.round((reg.start + reg.end) / 2), half = Math.ceil((reg.end - reg.start) / 2), found = null;
      [3, 2].forEach(function (flat) {                 // önce 7 karo düz zemin, olmazsa 5
        for (var d = 0; d <= half && !found; d++) {
          for (var s = 0; s < 2 && !found; s++) {
            var col = s ? mid - d : mid + d;
            if (col < reg.start + 4 || col > reg.end - 4) continue;
            var g = ok(col, flat);
            if (g >= 0) found = { region: ri, col: col, row: g - 1 };
          }
        }
      });
      if (found) out.push(found);
    });
    return out;
  }

  window.Stages = { findCheckpoints: findCheckpoints };
})();
