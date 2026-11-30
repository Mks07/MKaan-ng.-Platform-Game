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

    // İlk aşamanın kulesi (hamburgerin yeri için)
    var steps = [], towerCol = -1, towerGround = -1, tw5 = false;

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

      if (ri === 0) { towerCol = tc; towerGround = tg; tw5 = tw === 5; }
      var row = tg, side = 0, topRow = tg, lastCol = tc;
      while (row - 2 >= 8) {
        row -= 2;
        lastCol = (tw === 5 && side) ? tc + 2 : tc;
        put(row, lastCol, 3, "-");
        if (ri === 0) steps.push({ r: row, c: lastCol });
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

    // Bölümde tek hamburger: ilk aşamanın ilerisinde, bir tuğla sırasının 4 satır üstünde.
    // Öğrenci tuğlaların üstüne çıkar, oradan zıplayıp alttan vurur. Tuğlaların yanında hep kırılmaz "-" basamak
    // vardır: tuğlalar kırılsa da hamburgere yetişilir. Yer: kulenin yanı ya da yerde küçük bir merdiven.
    function placeBurger() {
      var reg = (lv.regions || [])[0];
      if (!reg) return;
      var goal = reg.start + (reg.end - reg.start) * 0.76, best = null;
      function clear(c0, c1, y0, y1) {
        for (var x = c0; x <= c1; x++) {
          if (moving[x]) return false;
          for (var y = y0; y <= y1; y++) {
            var t = g[y] && g[y][x];
            if (t !== "." && t !== "e" && t !== "E") return false;
          }
        }
        return true;
      }
      function consider(cand, cost) {
        if (cand.m < reg.start + 8 || cand.m > reg.end - 3) return;
        cand.cost = Math.abs(cand.m - goal) + cost;
        if (!best || cand.cost < best.cost) best = cand;
      }
      // Kulenin basamaklarının dış yanı
      steps.forEach(function (st) {
        [1, -1].forEach(function (dir) {
          var b0 = dir > 0 ? st.c + 3 : st.c - 3;
          if (tw5 && (dir > 0) !== (st.c > towerCol)) return; // iç yan öbür basamakların yolu
          if (st.r > towerGround - 4 || st.r < SKY_ROWS + 5) return; // canavar gökyüzüne taşmasın
          if (!clear(b0 - 1 + (dir > 0 ? 1 : 0), b0 + 2 + (dir > 0 ? 1 : 0), st.r - 5, st.r) || !clear(b0, b0 + 2, st.r, st.r + 2)) return;
          consider({ m: dir > 0 ? b0 : b0 + 2, row: st.r, b0: b0 }, st.r < towerGround - 8 ? 4 : 0);
        });
      });
      // Yerde: basamak, tuğlalarla aynı hizada kırılmaz kenar ve tuğlalar; merdiven solda ya da sağda
      for (var bc = reg.start + 8; bc <= reg.end - 5; bc++) [-1, 3].forEach(function (off) {
        var h = -1, x, y, sc = bc + off, c0 = Math.min(sc, bc), c1 = Math.max(sc, bc + 2);
        for (x = c0; x <= c1; x++) {
          var gh = -1;
          for (y = SKY_ROWS; y < R && gh < 0; y++) if (g[y][x] === "#") gh = y;
          if (gh < 0 || moving[x] || (h >= 0 && gh !== h)) return;
          h = gh;
        }
        if (hasBubble(c0, c1)) return;
        [4, 3].forEach(function (up) { // 3: yalnız haritada alçak duran hazır tuğla sırası
          var b = h - up, row = g[b].slice(bc, bc + 3).join("");
          if (b < SKY_ROWS + 5) return;
          if (row !== "===" && (row !== "..." || up === 3)) return;
          if (!clear(c0, c1, b - 5, b - 1) || !clear(c0, c1, b + 1, h - 1) || !clear(sc, sc, b, b)) return;
          consider({ m: off < 0 ? bc : bc + 2, row: b, b0: bc, h: h, sc: sc }, hasBubble(c0 - 1, c1 + 1) ? 3 : 0);
        });
      });
      if (!best) { console.error("sky.js: hamburgere yer yok, bölüm " + lv.id); return; }
      put(best.row, best.b0, 3, "=");
      if (best.h) {
        if (best.row === best.h - 4) put(best.h - 2, best.sc, 1, "-");
        put(best.row, best.sc, 1, "-");
      }
      g[best.row - 4][best.m] = "M";
    }

    lv.map = g.map(function (row) { return row.join(""); });
    lv.skyRows = SKY_ROWS;
  });

  LEVELS.__sky = true;
})();
