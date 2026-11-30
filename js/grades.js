// Sınıf seçimi (window.Grades): 5. ve 4. sınıfın içeriğini aynı oyuna bağlar.
// set(g), THEMES / SENTENCES / LEVELS globallerini o sınıfın verisiyle değiştirir; oyun kodu hep bu globalleri okur.
// sky.js'ten sonra yüklenir: 4. sınıf bölümleri 5. sınıfın hazır (3 aşamalı, gökyüzülü) haritalarını kullanır.
(function () {
  "use strict";

  var L5 = window.LEVELS || [];
  var T4 = window.THEMES_4 || [];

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
      students: window.STUDENTS || [], genders: window.STUDENT_GENDERS || {}, enemies: window.ENEMY_NAMES || []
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
