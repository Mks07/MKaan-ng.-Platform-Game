// Gökyüzü katmanı + okul alanı. stages.js'ten sonra, entities.js'ten önce yüklenir.
//  - Haritanın üstüne SKY_ROWS satır ekler; kapı sütunlarını göğe kadar uzatır.
//  - Her aşama bölgesine bir tırmanma kulesi ve gökyüzü yolu kurar.
//    Yol "-" (tek yönlü, kırılmaz) karolarla kurulur; "=" yalnızca ek, kırılabilir tuğladır.
//    Yani bütün tuğlalar kırılsa bile yol ve bölüm geçilebilir kalır.
//  - Bayrağın sağına okul için düz alan ekler.
// Üretim bölüm numarasına bağlıdır (her açılışta aynı harita).
(function () {
  "use strict";
  var LEVELS = window.LEVELS;
  if (!Array.isArray(LEVELS) || !LEVELS.length || LEVELS.__sky) return;

  var SKY_ROWS = 12;
  var SCHOOL_COLS = 18;   // bayraktan sonra en az bu kadar düz sütun
  var TOP = 5, LOW = 10;  // gökyüzü yolunun satır aralığı

  function rng(seed) {
    var s = (seed * 2654435761) >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function repeat(ch, n) { var o = ""; while (n-- > 0) o += ch; return o; }

  LEVELS.forEach(function (lv) {
    var map = lv.map.slice();
    var W = map[0].length, fr = -1, fc = -1, r, c;
    for (r = 0; r < map.length; r++) {
      var k = map[r].indexOf("F");
      if (k >= 0) { fr = r; fc = k; }
    }
    if (fr < 0) return;

    // Okul alanı
    var add = Math.max(0, fc + SCHOOL_COLS + 1 - W);
    for (r = 0; r < map.length; r++) map[r] += repeat(r > fr ? "#" : ".", add);
    W += add;

    // Gökyüzü satırları
    var sky = [];
    for (r = 0; r < SKY_ROWS; r++) sky.push(repeat(".", W));
    var g = sky.concat(map).map(function (row) { return row.split(""); });
    var R = g.length;
    (lv.gateCols || []).forEach(function (gc) {
      for (var y = 0; y < SKY_ROWS; y++) g[y][gc] = "G";
    });

    // Hareketli platformların süpürdüğü sütunlar
    var moving = {};
    for (r = 0; r < R; r++) for (c = 0; c < W; c++) {
      var n = g[r][c] === "H" ? 7 : (g[r][c] === "V" ? 3 : 0);
      for (var q = 0; q < n; q++) moving[c + q] = true;
    }

    // Sütunun zemin satırı (üstü göğe kadar boşsa; canavarlar engel sayılmaz), yoksa -1
    function openGround(col) {
      if (col < 0 || col >= W || moving[col]) return -1;
      for (var rr = 0; rr < R; rr++) {
        var t = g[rr][col];
        if (t === "#") return rr;
        if (t !== "." && t !== "e" && t !== "E") return -1;
      }
      return -1;
    }
    function hasBubble(c0, c1) {
      for (var cc = Math.max(0, c0); cc <= Math.min(W - 1, c1); cc++)
        for (var rr = 0; rr < R; rr++) if (g[rr][cc] === "W") return true;
      return false;
    }
    function flatOpen(c0, c1) {
      var h = openGround(c0);
      if (h < 0) return -1;
      for (var cc = c0 + 1; cc <= c1; cc++) if (openGround(cc) !== h) return -1;
      return h;
    }
    function put(row, col, len, ch) {
      for (var i = 0; i < len; i++) if (g[row] && g[row][col + i] === ".") g[row][col + i] = ch;
    }

    (lv.regions || []).forEach(function (reg, ri) {
      var rand = rng(lv.id * 31 + ri * 7 + 5);
      var left = reg.start + 1, right = Math.min(reg.end - 1, fc - 7);
      var mid = Math.round((left + right) / 2);

      // Yerdeki düz ve boş alanlara birkaç kırılabilir tuğla sırası için adaylar kuleden sonra aranır.
      // Kule yeri: önce geniş ve balonlardan uzak, bulunamazsa daha dar
      var tries = [{ w: 5, m: 1, b: 3 }, { w: 5, m: 0, b: 2 }, { w: 3, m: 0, b: 2 }, { w: 3, m: 0, b: 1 }, { w: 3, m: 0, b: 0 }];
      var tc = -1, tw = 0, tg = -1;
      for (var t = 0; t < tries.length && tc < 0; t++) {
        var o = tries[t];
        for (var d = 0; d < right - left && tc < 0; d++) {
          for (var s = -1; s <= 1 && tc < 0; s += 2) {
            var cc = mid + s * d;
            if (cc < left + (ri === 0 ? 6 : 1) || cc + o.w - 1 > right) continue;
            var h = flatOpen(cc - o.m, cc + o.w - 1 + o.m);
            if (h < 0 || hasBubble(cc - o.b, cc + o.w - 1 + o.b)) continue;
            tc = cc; tw = o.w; tg = h;
          }
        }
      }
      if (tc < 0) return;

      var row = tg, side = 0, topRow = tg, lastCol = tc;
      while (row - 2 >= 8) {
        row -= 2;
        lastCol = (tw === 5 && side) ? tc + 2 : tc;
        put(row, lastCol, 3, "-");
        side ^= 1;
        topRow = row;
      }

      // Kuleden iki yana gökyüzü yolu. Yeterli yer olan ilk yana bonus alanı kurulur:
      // aynı satırda 3 platform, her birinin 4 satır üstünde bir bonus balonu (B).
      var bonusDone = false;
      function path(dir) {
        var cr = topRow, edge = dir > 0 ? lastCol + 2 : lastCol, count = 0;
        var room = dir > 0 ? right - edge : edge - left;
        if (!bonusDone && room >= 19) {
          bonusDone = true;
          for (var bi = 0; bi < 3; bi++) {
            var b0 = dir > 0 ? edge + 2 : edge - 6;
            put(cr, b0, 5, "-");
            put(cr - 4, b0 + 2, 1, "B");
            edge = dir > 0 ? b0 + 4 : b0;
            count++;
          }
        }
        for (;;) {
          var gap = count === 0 ? 1 : 1 + Math.floor(rand() * 2);
          var len = 3 + Math.floor(rand() * 3);
          var c0 = dir > 0 ? edge + gap + 1 : edge - gap - len;
          if (c0 < left || c0 + len - 1 > right) break;
          var dr = Math.floor(rand() * 5) - 2;
          if (cr + dr < TOP || cr + dr > LOW) dr = -dr;
          cr = Math.max(TOP, Math.min(LOW, cr + dr));
          put(cr, c0, len, "-");
          // Üstüne kırılabilir tuğlalar (alttan zıplayınca kafa yetişir)
          if (len >= 4) put(cr - 4, c0 + 1, len - 2, "=");
          // Toplanacak yıldızlar (isteğe bağlı puan)
          put(cr - 1, c0, 1, "*");
          put(cr - 1, c0 + len - 1, 1, "*");
          edge = dir > 0 ? c0 + len - 1 : c0;
          count++;
        }
      }
      path(1);
      path(-1);

      // Yerdeki düz ve boş alanlara birkaç kırılabilir tuğla sırası
      var placed = 0;
      for (var bc = left + 8; bc < right - 4 && placed < 2; bc++) {
        // gökyüzü yolunun altı da olabilir: yalnızca yerden 5 satır yukarısı boş olsun
        var bh = -1, ok = true;
        for (var x = bc - 2; x <= bc + 4 && ok; x++) {
          var gh = -1;
          for (var y = SKY_ROWS; y < R; y++) if (g[y][x] === "#") { gh = y; break; }
          if (gh < 0 || moving[x] || (bh >= 0 && gh !== bh)) { ok = false; break; }
          bh = gh;
          for (y = Math.max(SKY_ROWS, gh - 8); y < gh; y++) {
            var ch = g[y][x];
            if (ch !== "." && ch !== "e" && ch !== "E") ok = false;
          }
        }
        if (!ok || hasBubble(bc - 4, bc + 6)) continue;
        put(bh - 4, bc, 3, "=");
        placed++;
        bc += 12;
      }
    });

    placeBurger();

    // Bölümde tek hamburger tuğla, ilk aşamada. Sırayla denenir:
    // yerden vurulabilen tuğla, yerde boş bir yer (balona 3, sonra 2 karo uzak), gökyüzü tuğlası.
    function placeBurger() {
      var reg = (lv.regions || [])[0];
      if (!reg) return;
      var from = reg.start + 8, to = reg.end - 2;
      function groundRow(col) {
        for (var y = SKY_ROWS; y < R; y++) if (g[y][col] === "#") return y;
        return -1;
      }
      function emptyBetween(col, y0, y1) {
        for (var y = y0; y <= y1; y++) {
          var t = g[y][col];
          if (t !== "." && t !== "e" && t !== "E") return false;
        }
        return true;
      }
      function flat3(col) {
        var h = groundRow(col);
        if (h < 0 || moving[col - 1] || moving[col] || moving[col + 1]) return -1;
        for (var x = col - 1; x <= col + 1; x++) if (groundRow(x) !== h || !emptyBetween(x, h - 2, h - 1)) return -1;
        return h;
      }
      var x, h, d;
      for (x = from; x <= to; x++) {
        h = flat3(x);
        if (h < 0) continue;
        for (d = 3; d <= 4; d++) if (g[h - d][x] === "=" && emptyBetween(x, h - d + 1, h - 1)) { g[h - d][x] = "M"; return; }
      }
      for (d = 3; d >= 2; d--) for (x = from; x <= to; x++) {
        h = flat3(x);
        if (h < 0 || hasBubble(x - d, x + d) || !emptyBetween(x, h - 4, h - 1)) continue;
        g[h - 4][x] = "M";
        return;
      }
      for (var y = 0; y < SKY_ROWS; y++) for (x = reg.start; x <= reg.end; x++) {
        if (g[y][x] === "=" && g[y + 4][x] === "-") { g[y][x] = "M"; return; }
      }
    }

    lv.map = g.map(function (row) { return row.join(""); });
    lv.skyRows = SKY_ROWS;
  });

  LEVELS.__sky = true;
})();
