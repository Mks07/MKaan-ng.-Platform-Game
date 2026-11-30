// Sınıf seçimi (window.Grades): 5. ve 4. sınıfın içeriğini aynı oyuna bağlar.
// set(g), THEMES / SENTENCES / LEVELS globallerini o sınıfın verisiyle değiştirir; oyun kodu hep bu globalleri okur.
// sky.js'ten sonra yüklenir: 4. sınıf bölümleri 5. sınıfın hazır (3 aşamalı, gökyüzülü) haritalarını kullanır.
(function () {
  "use strict";

  var L5 = window.LEVELS || [];
  var T4 = window.THEMES_4 || [];

  // Müzeyyen Hoca'nın yeri: her aşamada düz bir sütun seçilir, oraya WIDEN sütun düz alan eklenir ve ortasına,
  // yerden RISE satır yukarıya 3 karoluk bulut ("-") konur. Eklenen alan sayesinde balon, tuğla, hamburger ve
  // kuleler hocadan en az 5 sütun uzakta kalır. lv yerinde değişir (5. sınıfın haritasına dokunulmaz).
  var WIDEN = 6, RISE = 2;

  function addTeacherSpots(lv) {
    var base = lv.skyRows || 0;
    var rows = lv.map.map(function (r) { return r.split(""); });
    lv.regions = lv.regions.map(function (r) { return { start: r.start, end: r.end }; });
    lv.gateCols = lv.gateCols.slice();
    lv.teacherSpots = [];

    function empty(t) { return t === "." || t === "e" || t === "E"; }
    function groundRow(c) {
      for (var r = base; r < rows.length; r++) {
        var t = rows[r][c];
        if (t === "#") return r;
        if (!empty(t) && t !== "W" && t !== "=" && t !== "M" && t !== "-") return -1; // diken, çöken blok, kapı, P, F ...
      }
      return -1;
    }
    function skyPlank(c) {
      for (var r = 0; r < base; r++) if (rows[r][c] === "-") return r;
      return -1;
    }

    lv.regions.forEach(function (reg, ri) {
      var W = rows[0].length, moving = {}, flag = -1, r, c, q;
      for (r = 0; r < rows.length; r++) for (c = 0; c < W; c++) {
        var n = rows[r][c] === "H" ? 7 : (rows[r][c] === "V" ? 3 : 0);
        for (q = n ? -1 : 0; q <= (n ? n : -1); q++) moving[c + q] = true;
        if (rows[r][c] === "F") flag = c;
      }
      // Sütunun çevresindeki en yakın engelin uzaklığı (yürüme ve zıplama alanında)
      function room(col, h) {
        for (var d = 0; d <= 4; d++) for (var s = -1; s <= 1; s += 2) for (var y = h - 7; y < h; y++) {
          var t = (rows[y] || [])[col + s * d];
          if (t && !empty(t) && t !== "#") return d;
        }
        return 5;
      }
      var best = null;
      for (c = reg.start + (ri === 0 ? 7 : 4); c <= reg.end - 4; c++) {
        var h = groundRow(c);
        if (h < base + 5 || groundRow(c - 1) !== h || groundRow(c + 1) !== h) continue;
        if (moving[c - 1] || moving[c] || moving[c + 1]) continue;
        if (flag >= 0 && Math.abs(flag - c) < 8) continue;
        var d = room(c, h);
        if (d < 2) continue;
        var score = Math.min(d, 3) + (skyPlank(c) >= 0 ? 0.5 : 0); // gökyüzü yolunun boşluğunu genişletmemek yeğlenir
        if (!best || score > best.score) best = { c: c, h: h, score: score };
      }
      if (!best) return;

      // Seçilen sütunu WIDEN kez çoğalt. Gökyüzü yolunun boşluğuna denk gelirse yol köprüyle sürer.
      var left = reg.start, lo = -1, hi = -1, bridge = -1;
      for (c = reg.start; c <= reg.end; c++) if (skyPlank(c) >= 0) { if (lo < 0) lo = c; hi = c; }
      if (best.c > lo && best.c < hi && skyPlank(best.c) < 0) {
        for (left = best.c; skyPlank(left) < 0; left--);
        bridge = skyPlank(left);
      }
      for (r = 0; r < rows.length; r++) {
        var ch = rows[r][best.c];
        if (ch !== "#" && ch !== "-" && ch !== "=") ch = ".";
        if (r === bridge) ch = "-";
        var add = [];
        for (q = 0; q < WIDEN; q++) add.push(ch);
        // Köprü boşluğun soluna bitişik başlar
        if (r === bridge) for (q = left + 1; q <= best.c; q++) rows[r][q] = "-";
        Array.prototype.splice.apply(rows[r], [best.c + 1, 0].concat(add));
      }
      lv.regions.forEach(function (x, i) {
        if (i > ri) x.start += WIDEN;
        if (i >= ri) x.end += WIDEN;
      });
      lv.gateCols = lv.gateCols.map(function (g) { return g > best.c ? g + WIDEN : g; });
      lv.teacherSpots.forEach(function (s) { if (s.col > best.c) s.col += WIDEN; });

      var col = best.c + WIDEN / 2, row = best.h - RISE;
      for (q = -1; q <= 1; q++) rows[row][col + q] = "-";
      lv.teacherSpots.push({ col: col, row: row });
    });
    lv.map = rows.map(function (r) { return r.join(""); });
  }

  // Ünite başına 2 bölüm. 17. bölümden sonrası en zor haritalardan (13-16) devam eder.
  function buildLevels4() {
    var out = [];
    if (!L5.length) return out;
    T4.forEach(function (t, ti) {
      for (var k = 0; k < 2; k++) {
        var i = ti * 2 + k;
        var src = L5[i < L5.length ? i : L5.length - 4 + ((i - L5.length) % 4)];
        if (!src) return;
        var lv = {};
        for (var key in src) if (Object.prototype.hasOwnProperty.call(src, key)) lv[key] = src[key];
        lv.id = i + 1;
        lv.themeId = t.id;
        lv.name = t.title + " " + (k + 1);
        addTeacherSpots(lv);
        out.push(lv);
      }
    });
    return out;
  }

  var S4 = window.STUDENTS_4 || [];

  var DATA = {
    5: {
      grade: 5, label: "5. Sınıf", teacher: false, openLogin: false, byNumber: false,
      themes: window.THEMES, sentences: window.SENTENCES, levels: L5,
      students: window.STUDENTS || [], genders: window.STUDENT_GENDERS || {}, avatars: window.AVATARS_5 || {}, enemies: window.ENEMY_NAMES || []
    },
    4: {
      grade: 4, label: "4. Sınıf", teacher: true,
      openLogin: !S4.length, // liste boşsa her ad girebilir
      byNumber: S4.length > 0 && S4.every(function (s) { return /^\d+$/.test(String(s)); }), // numara ile giriş
      themes: T4, sentences: window.SENTENCES_4 || {}, levels: buildLevels4(),
      students: S4, genders: window.STUDENT_GENDERS_4 || {}, enemies: window.ENEMY_NAMES_4 || []
    }
  };
  var current = 5;

  window.Grades = {
    list: [5, 4],
    get: function (g) { return DATA[g || current] || DATA[5]; },
    set: function (g) {
      current = DATA[g] ? +g : 5;
      var d = DATA[current];
      window.THEMES = d.themes;
      window.SENTENCES = d.sentences;
      window.LEVELS = d.levels;
      return d;
    },
    get current() { return current; }
  };
})();
