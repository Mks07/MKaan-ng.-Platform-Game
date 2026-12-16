// Kelime Koşusu - oyun durum makinesi (window.Game)
// Durumlar: menu, map, settings, playing, paused, levelEnd, gameOver
(function () {
  'use strict';

  var TAG = '[Kelime Koşusu]';
  var C = window.CONFIG || {};
  var TOUCH_PREF_KEY = 'kelimeKosusu.touchButtons';
  var DEFAULT_COLOR = '#4F8EF7';

  var warned = {};
  function err(msg, detail) {
    if (warned[msg]) return;
    warned[msg] = true;
    if (detail !== undefined) console.error(TAG + ' ' + msg, detail);
    else console.error(TAG + ' ' + msg);
  }

  function hasFn(o, n) { return !!o && typeof o[n] === 'function'; }

  // Sözleşme API'sini güvenle çağırır; tanımsızsa anlaşılır hata yazar.
  function api(objName, fn, args) {
    var o = window[objName];
    if (!hasFn(o, fn)) {
      err(objName + '.' + fn + '() tanımsız. İlgili dosyanın CONTRACT.md\'ye uyduğunu kontrol edin.');
      return undefined;
    }
    try {
      return o[fn].apply(o, args || []);
    } catch (e) {
      err(objName + '.' + fn + '() çalışırken hata verdi.', e);
      return undefined;
    }
  }
  function S(fn) { return api('Sound', fn, Array.prototype.slice.call(arguments, 1)); }

  // ---------- Sözleşme kontrolü ----------
  var REQUIRED = {
    CONFIG: [],
    THEMES: 'array',
    LEVELS: 'array',
    Birlestir: ['sanitize', 'merge', 'idFor'],
    Grades: ['get', 'set'],
    SaveData: ['load', 'save', 'setLevelResult', 'setSound', 'reset', 'listUsers', 'removeUser', 'mergeUser', 'addPlayTime', 'playedToday'],
    Sound: ['setEnabled', 'unlock', 'speak', 'speakSeq', 'output', 'jump', 'correct', 'wrong', 'hurt', 'win', 'lose', 'click',
            'brick', 'stomp', 'land', 'crumble', 'fall', 'gate', 'school', 'star', 'tick', 'grow', 'shrink', 'collect', 'flag', 'shoot'],
    Music: ['play', 'stop', 'setEnabled', 'duck', 'trackFor'],
    Engine: ['init', 'start', 'stop', 'overlaps'],
    Input: ['reset'],
    Entities: [],
    World: ['fromLevel'],
    UI: ['init', 'showMenu', 'showMap', 'showSettings', 'updateHUD', 'showHUD', 'showPause',
         'showLevelEnd', 'showGameOver', 'setTouchEnabled', 'setPlaying', 'showScreen', 'showTeacher', 'showFeedback', 'showFeedbackError']
  };
  var FILE_OF = {
    CONFIG: 'js/config.js', THEMES: 'data/words.js', LEVELS: 'js/levels.js', Grades: 'js/grades.js', Birlestir: 'js/birlestir.js', SaveData: 'js/storage.js',
    Sound: 'js/audio.js', Music: 'js/music.js', Engine: 'js/engine.js', Input: 'js/engine.js', Entities: 'js/entities.js',
    World: 'js/entities.js', UI: 'js/ui.js'
  };

  function checkContract() {
    var problems = [];
    Object.keys(REQUIRED).forEach(function (name) {
      var v = window[name];
      var req = REQUIRED[name];
      if (v === undefined || v === null) {
        problems.push('window.' + name + ' tanımsız (' + FILE_OF[name] + ' yüklenmedi ya da hatalı).');
        return;
      }
      if (req === 'array') {
        if (!Array.isArray(v) || v.length === 0) problems.push('window.' + name + ' boş olmayan bir dizi olmalı (' + FILE_OF[name] + ').');
        return;
      }
      req.forEach(function (fn) {
        if (typeof v[fn] !== 'function') problems.push(name + '.' + fn + '() tanımsız (' + FILE_OF[name] + ').');
      });
    });
    if (Array.isArray(window.LEVELS)) {
      window.LEVELS.forEach(function (lv, i) {
        if (!lv || !findTheme(lv.themeId)) problems.push('LEVELS[' + i + '] için tema bulunamadı (themeId: ' + (lv && lv.themeId) + ').');
      });
    }
    if (window.Grades && !((window.Grades.get(4) || {}).levels || []).length) problems.push('4. sınıf içeriği yüklenemedi (data/words4.js).');
    problems.forEach(function (p) { err('Sözleşme hatası: ' + p); });
    return problems;
  }

  function checkWorld(world) {
    var p = [];
    if (!world) return ['World.fromLevel() bir dünya döndürmedi.'];
    ['update', 'draw', 'respawnPlayer', 'selectableBubble'].forEach(function (fn) {
      if (typeof world[fn] !== 'function') p.push('world.' + fn + '() tanımsız (js/entities.js).');
    });
    if (!world.player) p.push('world.player tanımsız (js/entities.js).');
    if (!world.flag) p.push('world.flag tanımsız (js/entities.js).');
    if (!Array.isArray(world.bubbles)) p.push('world.bubbles dizi değil (js/entities.js).');
    else world.bubbles.slice(0, 1).forEach(function (b) {
      ['setText', 'markCorrect', 'flashWrong'].forEach(function (fn) {
        if (typeof b[fn] !== 'function') p.push('bubble.' + fn + '() tanımsız (js/entities.js).');
      });
    });
    p.forEach(function (m) { err('Sözleşme hatası: ' + m); });
    return p;
  }

  // ---------- Yardımcılar ----------
  function findTheme(id) {
    var list = window.THEMES || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function uniqueWords(words) {
    var seenEn = {}, seenTr = {}, out = [];
    (words || []).forEach(function (w) {
      if (!w || !w.en || !w.tr) return;
      var en = String(w.en).toLocaleLowerCase('en-US');
      var tr = String(w.tr).toLocaleLowerCase('tr-TR');
      if (seenEn[en] || seenTr[tr]) return;
      seenEn[en] = seenTr[tr] = true;
      out.push(w);
    });
    return out;
  }

  // Bölüm açık mı (zor bölüm kuralı Grades.isOpen içinde)
  function isOpen(lv) {
    if (!lv) return false;
    if (window.Grades && typeof window.Grades.isOpen === 'function') return window.Grades.isOpen(lv, save);
    return lv.id <= (save.unlocked || 1);
  }

  function defaultSave() { return { unlocked: 1, stars: {}, best: {}, sound: true, dolap: { s: {}, t: null } }; }

  function loadSave() {
    var d = api('SaveData', 'load');
    if (!d || typeof d !== 'object') d = defaultSave();
    if (!d.unlocked) d.unlocked = 1;
    if (!d.stars) d.stars = {};
    if (!d.best) d.best = {};
    if (typeof d.sound !== 'boolean') d.sound = true;
    // Öğretmen bütün bölümleri açık görür (kayda yazılmaz, yalnız bellekte)
    if (isOgretmen) d.unlocked = Math.max(d.unlocked, (window.LEVELS || []).reduce(function (m, lv) { return Math.max(m, (lv && lv.id) || 0); }, 0) + 1);
    return d;
  }

  function readTouchPref() {
    try {
      var v = window.localStorage.getItem(TOUCH_PREF_KEY);
      if (v === '0') return false;
    } catch (e) { /* localStorage yok */ }
    return true;
  }
  function writeTouchPref(on) {
    try { window.localStorage.setItem(TOUCH_PREF_KEY, on ? '1' : '0'); } catch (e) { /* yok say */ }
  }

  function inputFlag(name) { return !!(window.Input && window.Input[name]); }
  function inputReset() { if (window.Input && hasFn(window.Input, 'reset')) api('Input', 'reset'); }

  // ---------- Durum ----------
  var state = 'boot';
  var save = defaultSave();
  var touchEnabled = true;
  var run = null;          // aktif bölüm
  var bgWorld = null;      // menü arka planı
  var bgTime = 0;
  var booted = false;
  var frameErrors = 0;

  var currentStudent = null; // giriş yapan öğrencinin listedeki adı
  var loginGrade = 5;        // açık olan öğrenci girişinin sınıfı
  var isOgretmen = false;    // Öğretmen girişi: sınırsız can, süre sınırı yok, her şey açık

  // Bölümün başlangıç canı: Öğretmen sınırsız; 4. sınıfın 5+ bölümleri level.lives (buildLevels4); yoksa CONFIG.LIVES
  function lives0(level) { return isOgretmen ? Infinity : ((level && level.lives) || C.LIVES || 3); }

  // ---------- Günlük oyun süresi ----------
  // Öğrenci günde en çok DAILY_LIMIT saniye oynar. Sayılan: bölüm sürerken (oyun, ipucu kartı, telaffuz, öneri).
  var playAcc = 0;      // henüz kayda yazılmamış saniye
  var dayWarned = false;
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function dailyLimit() { return C.DAILY_LIMIT || 5400; }
  function playedToday(name, g) {
    return hasFn(window.SaveData, 'playedToday') ? window.SaveData.playedToday(today(), name, g) : 0;
  }
  function timeLeftToday() {
    if (!currentStudent || isOgretmen) return Infinity;
    return dailyLimit() - playedToday() - playAcc;
  }
  function flushPlayTime() {
    if (playAcc >= 1 && currentStudent && !isOgretmen) api('SaveData', 'addPlayTime', [playAcc, today()]);
    playAcc = 0;
  }
  function fmtMinutes(sec) {
    var m = Math.max(0, Math.ceil(sec / 60));
    return m >= 60 ? Math.floor(m / 60) + ' sa' + (m % 60 ? ' ' + (m % 60) + ' dk' : '') : m + ' dk';
  }
  var LIMIT_MSG = '⏰ Bugünkü 1,5 saatlik oyun süren doldu. Yarın yine gel! 👋';

  // Süre dolunca öğrenci çıkar; yarıda kalan bölüm deneme sayılmaz
  function timeUp() {
    var g = loginGrade;
    if (window.Telaffuz) window.Telaffuz.abort();
    showTouchButtons(true);
    flushPlayTime();
    syncNow();
    logout();
    handlers.onStudentLoginOpen(g);
    UI.showLoginError('student', LIMIT_MSG);
  }

  function trackPlayTime(dt) {
    if (!currentStudent || isOgretmen || (!run && state !== 'fight')) return;
    if (state !== 'playing' && state !== 'teacher' && state !== 'speech' && state !== 'talk' && state !== 'feedback' && state !== 'fight') return;
    playAcc += dt;
    var left = timeLeftToday();
    if (left <= 0) { timeUp(); return; }
    if (!dayWarned && left <= (C.DAILY_WARN || 300) && run) {
      dayWarned = true;
      run.noticeText = '⏰ Bugünkü oyun süren ' + fmtMinutes(left) + ' sonra bitiyor.';
      run.noticeTimer = 5;
    }
    if (playAcc >= 10) flushPlayTime();
  }

  // ---------- Öğrenci adları ----------
  // Büyük/küçük harf ve i/İ/ı/I farkını yok sayan karşılaştırma anahtarı.
  function normName(s) {
    return String(s == null ? '' : s).trim().replace(/\s+/g, ' ')
      .toLocaleUpperCase('tr-TR').replace(/İ/g, 'I');
  }

  function gradeData(g) { return window.Grades ? window.Grades.get(g) : { grade: 5, students: window.STUDENTS || [] }; }

  // 4. sınıfın numarayla girdiği dönemden (0013) kalan kayıtlar silinir; adlı kayıtlara dokunulmaz
  function removeOldNumbers() {
    if (gradeData(4).byNumber || gradeData(4).openLogin) return;
    window.SaveData.listUsers(4).forEach(function (n) {
      if (/^\d{1,2}$/.test(n) && !isListed(n, 4)) window.SaveData.removeUser(n, 4);
    });
  }

  // Sınıfın öğrencileri: listedekiler; giriş serbestse (liste boş) bu cihazda kaydı olanlar
  function studentList(g) {
    var out = [], seen = {}, d = gradeData(g);
    function add(n) {
      n = String(n || '').trim();
      var k = normName(n);
      if (n && !seen[k]) { seen[k] = true; out.push(n); }
    }
    (d.students || []).forEach(add);
    if (d.openLogin && hasFn(window.SaveData, 'listUsers')) window.SaveData.listUsers(g).forEach(add);
    return out;
  }

  // Ekranda görünen ad: numaralı sınıfta "No 7"
  function displayName(name, g) {
    return name && gradeData(g).byNumber && /^\d+$/.test(name) ? 'No ' + name : (name || '');
  }

  function isListed(name, g) {
    var k = normName(name);
    return (gradeData(g).students || []).some(function (n) { return normName(n) === k; });
  }

  function findStudent(input, g) {
    var k = normName(input), d = gradeData(g);
    if (d.byNumber) k = k.replace(/^0+(?=\d)/, ''); // 07 = 7
    if (!k) return null;
    var list = d.openLogin ? studentList(g) : (d.students || []);
    for (var i = 0; i < list.length; i++) if (normName(list[i]) === k) return String(list[i]).trim();
    if (!d.openLogin) return null;
    // Açık giriş: ad ilk kez yazılıyor, büyük harfle kaydedilir
    return String(input).trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR');
  }

  // Öğrencinin avatarı: önce sınıfının piksel avatarı, sonra data/avatars.js (isim büyük/küçük harf duyarsız)
  function findAvatar(name) {
    if (!name) return null;
    var k = normName(name), maps = [gradeData().avatars, window.AVATARS];
    for (var i = 0; i < maps.length; i++) {
      for (var key in maps[i] || {}) {
        if (Object.prototype.hasOwnProperty.call(maps[i], key) && normName(key) === k) return maps[i][key];
      }
    }
    // Özel avatarı yoksa türüne göre insan avatarı üretilir (data/genders.js)
    if (window.Entities && hasFn(window.Entities, 'makeAvatar')) {
      var genders = gradeData().genders || {}, gender = null;
      for (var g in genders) {
        if (Object.prototype.hasOwnProperty.call(genders, g) && normName(g) === k) gender = genders[g];
      }
      return window.Entities.makeAvatar(k, gender);
    }
    return null;
  }

  // ---------- Ortak kayıt (js/bulut.js) ----------
  var cloud = { state: 'none', pw: '', records: null, time: null }; // state: ok | none (kapalı) | down (ulaşılamıyor)

  // Giriş yapan öğrencinin kaydını gönderir; haritadaysa başka cihazdan gelen ilerlemeyi gösterir
  function syncNow() {
    if (!window.Bulut || !window.Bulut.enabled || !currentStudent || isOgretmen) return;
    var name = currentStudent, g = gradeData().grade;
    window.Bulut.sync(name, g).then(function () {
      if ((state !== 'map' && state !== 'dolap') || currentStudent !== name || gradeData().grade !== g) return;
      var d = loadSave(), fark = kayitImza(d) !== kayitImza(save); // save: ekranda gösterilen kayıt
      if (state === 'dolap') {
        if (fark) { save = d; dolapYukle(); dolapGoster('updateDolap'); }
        return;
      }
      // Başka cihazda oynanan süre de sayılır
      if (timeLeftToday() <= 0 || fark) showMap();
    });
  }

  // Haritada ve dolapta görünen alanlar: eşitlemeden sonra değiştiyse ekran yenilenir
  function kayitImza(k) {
    var s = (k.dolap && k.dolap.s) || {};
    var dv = k.devam || {};
    return JSON.stringify([k.unlocked, k.stars, Object.keys(dv).sort().map(function (b) { return b + ':' + dv[b].p; }), Object.keys(s).sort().map(function (y) { return y + ':' + s[y]; })]);
  }

  function cloudNote() {
    if (cloud.state === 'ok') return '☁ Bütün cihazların kaydı internetten alındı (' + cloud.time + ').';
    if (cloud.state === 'down') return '⚠ İnternetteki kayda ulaşılamadı; yalnız bu cihazdaki kayıtlar gösteriliyor.';
    return 'Yalnız bu cihazdaki kayıtlar gösteriliyor.';
  }

  function cloudResult(r, pw) {
    if (r.status === 200 && r.records) {
      var t = new Date();
      cloud = { state: 'ok', pw: pw, records: r.records, oneriler: r.oneriler || [], cihazlar: r.cihazlar || {},
        cihazAdlari: r.cihazAdlari || {}, sinir: r.sinir || 2, time: ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) };
    } else {
      cloud = { state: r.status === 503 ? 'none' : 'down', pw: pw, records: null, oneriler: [], time: null };
    }
  }

  // Öğrenci kodu -> { ad, sınıf } (sınıf listeleri ve Öğretmen; silinen Müzeyyen Hoca girişinin eski önerileri adıyla görünsün)
  function whoMap() {
    var who = {};
    ((window.Grades && window.Grades.list) || [5]).forEach(function (g) {
      var label = gradeData(g).label;
      studentList(g).concat(g === 4 ? ['Müzeyyen Hoca'] : [], [window.Birlestir.OGRETMEN_NAME]).forEach(function (n) {
        who[window.Birlestir.idFor(n, g)] = { name: displayName(n, g), grade: label };
      });
    });
    return who;
  }
  // Raporda öbür sınıftan ad, sınıfıyla yazılır
  function idName(who, id, g) {
    var w = who[id];
    return w ? w.name + (w.grade !== gradeData(g).label ? ' (' + w.grade + ')' : '') : '?';
  }

  // Sunucudaki öneriler
  function feedbackRows() {
    var who = whoMap();
    return (cloud.oneriler || []).map(function (f) {
      var w = who[f.id] || { name: '?', grade: /^4-/.test(f.id) ? '4. Sınıf' : '5. Sınıf' };
      return { date: f.d, name: w.name, grade: w.grade, level: f.lv, text: f.t };
    });
  }

  function refreshReport() {
    if (!window.Bulut || !window.Bulut.enabled) { showReport(); return; }
    var pw = cloud.pw;
    window.Bulut.report(pw).then(function (r) {
      if (state !== 'report') return;
      cloudResult(r, pw);
      showReport();
    });
  }

  function reportData(name, g) {
    var local = window.SaveData.loadUser(name, g);
    var remote = cloud.records && cloud.records[window.Birlestir.idFor(name, g)];
    return remote ? window.Birlestir.merge(local, remote) : local;
  }

  function showReport() {
    state = 'report';
    run = null;
    var who = whoMap();
    var groups =((window.Grades && window.Grades.list) || [5]).map(function (g) {
      var d = gradeData(g);
      return {
        grade: g,
        label: d.label,
        speech: !!d.teacher, // telaffuz sütunu
        levels: d.levels || [],
        rows: studentList(g).map(function (n) {
          var me = window.Birlestir.idFor(n, g);
          var dev = cloud.state === 'ok' && cloud.cihazlar ? (cloud.cihazlar[me] || []).map(function (d) {
            // Aynı cihazdan giren öbür öğrenciler
            var others = ((cloud.cihazAdlari || {})[d.c] || []).filter(function (x) { return x !== me; })
              .map(function (x) { return idName(who, x, g); });
            return { c: d.c, e: d.e, ilk: d.ilk, son: d.son, others: others };
          }) : null;
          return { name: n, label: displayName(n, g), data: reportData(n, g), listed: isListed(n, g), devices: dev, deviceLimit: cloud.sinir || 2 };
        })
      };
    });
    UI.showReport(groups, cloudNote(), feedbackRows());
  }

  function logout() {
    flushPlayTime();
    currentStudent = null;
    isOgretmen = false;
    dayWarned = false;
    kiyafetSec({}); // eşya aynı cihazdaki sonraki öğrenciye geçmesin
    if (window.Grades) window.Grades.set(5);
    if (hasFn(window.SaveData, 'setUser')) window.SaveData.setUser(null);
    showMenu();
  }

  // ---------- Menü / harita / ayarlar ----------
  function showMenu() {
    state = 'menu';
    run = null;
    if (hasFn(UI, 'setFightMode')) UI.setFightMode(false);
    UI.showMenu();
  }

  function showMap() {
    if (window.Telaffuz) window.Telaffuz.abort();
    state = 'map';
    run = null;
    if (!currentStudent) { showMenu(); return; } // girişsiz bölüm haritası yok
    flushPlayTime();
    if (timeLeftToday() <= 0) { timeUp(); return; }
    save = loadSave();
    dolapYukle();
    var note = isOgretmen ? '❤️ Sınırsız can' : '⏳ Bugün kalan: ' + fmtMinutes(timeLeftToday());
    if (hasFn(UI, 'setFightMode')) UI.setFightMode(false);
    UI.showMap(save, displayName(currentStudent), gradeData().label, note, { fight: fightAvailable(), sokak: fightAvailable() && !!window.Sokak, kardes: kardesVar(), dolap: dolapSayac(), devam: devamHarita() });
  }

  // ---------- Kaldığı yerden devam (4. sınıf; kayıtta `devam`) ----------
  // Aşama bitince (phaseDone, openFlag) yazılır; bölüm bitince ya da baştan başlayınca silinir. Çıkış ve oyun bitti silmez.
  var DEVAM_AD = ['', '2. aşama', '3. aşama', 'Telaffuz'], DEVAM_DAN = ['', '2. aşamadan', '3. aşamadan', 'Telaffuzdan'];

  function devamKaydi(lv) {
    return lv && gradeData().teacher && hasFn(window.SaveData, 'getDevam') ? window.SaveData.getDevam(lv.id) : null;
  }
  function devamAdi(p, dan) { // telaffuz kapalıysa üç aşama bitince doğrudan okul açılır
    return p === 3 && !speechOn() ? (dan ? 'Okuldan' : 'Okul') : (dan ? DEVAM_DAN : DEVAM_AD)[p] || '';
  }
  function devamHarita() {
    var out = {};
    (window.LEVELS || []).forEach(function (lv) { var d = devamKaydi(lv); if (d) out[lv.id] = devamAdi(d.p); });
    return out;
  }

  // p: biten aşama sayısı
  function devamYaz(p) {
    if (!gradeData().teacher || !hasFn(window.SaveData, 'setDevam')) return;
    run.devamVar = true;
    window.SaveData.setDevam(run.level.id, { p: p, e: run.errors, r: run.raporlu, s: run.score, z: Math.ceil(run.timeLeft) });
    syncNow();
  }

  // k. kapının sağındaki başlangıç yeri (aşama k + 1'in başı)
  function kapiYeri(k) {
    var gateCol = (run.level.gateCols || [])[k], world = run.world, T = C.TILE || 36;
    if (gateCol == null) return null;
    return { x: (gateCol + 2) * T + (T - (C.PLAYER_W || 24)) / 2, y: (world.rows - 2) * T - (C.PLAYER_H || 30) };
  }

  // startLevel: oyuncu biten aşamaların kapısından sonra başlar. Geride kalan yıldız, kontrol noktası ve sarmaşık kapanır.
  function devamKur(d) {
    var w = run.world, kapi = Math.min(d.p, run.phases - 1), yer = kapiYeri(kapi - 1);
    for (var i = 0; i < kapi; i++) if (hasFn(w, 'openGate')) w.openGate(i);
    if (yer) { w.spawn = yer; w.respawnPlayer(null); }
    run.errors = d.e;
    run.raporlu = d.r;
    run.score = d.s;
    run.devamVar = true;
    run.geride = d.p;
    w.enemies = w.enemies.filter(function (e) { return Math.abs(e.x - w.spawn.x) > 7 * (C.TILE || 36); }); // başlarken yanında canavar olmasın
    // Süre: kalan, ama en az kalan aşamaların payı
    if (run.timeLimit > 0) run.timeLeft = Math.min(run.timeLimit, Math.max(d.z, run.timeLimit * Math.max(1, run.phases - d.p) / run.phases));
    (w.stars || []).forEach(function (s) { if (d.p >= run.phases || s.x < w.spawn.x) s.taken = true; });
    (w.checkpoints || []).forEach(function (k) { if (k.x < w.spawn.x) { k.on = true; k.k = 1; } });
    if (w.vine) { w.tiles[w.vine.spec.row][w.vine.spec.col] = 'S'; w.vine = null; } // 1. aşamadadır
  }

  // Haritada yarım kalan bölüme basıldı: devam mı, baştan mı?
  var devamIndex = -1;
  function openDevam(i) {
    var lv = (window.LEVELS || [])[i], d = devamKaydi(lv);
    if (!d || !hasFn(UI, 'showDevam')) { startLevel(i); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }
    devamIndex = i;
    state = 'devamSor';
    UI.showDevam({ ad: lv.name, dan: devamAdi(d.p, true), yanlis: d.e, color: (findTheme(lv.themeId) || {}).color });
  }
  function devamSec(devam) {
    if (state !== 'devamSor') return;
    startLevel(devamIndex, devam ? devamKaydi((window.LEVELS || [])[devamIndex]) : null);
  }

  // ---------- Dolabım (4. sınıf; js/kiyafet.js, UI.showDolap) ----------
  // Seçim kayıtta `dolap` alanındadır; harita açılırken Kiyafet'e yüklenir, startLevel oradan okur.
  var dolapDegisti = false; // dolap açıkken seçim değişti: kapanınca bir kez eşitlenir

  function kiyafetSec(s) { if (hasFn(window.Kiyafet, 'sec')) api('Kiyafet', 'sec', [s || {}]); }

  function dolapVar() {
    var K = window.Kiyafet;
    return !!(gradeData().teacher && currentStudent && K && K.KATALOG && hasFn(K, 'suz') && hasFn(K, 'acik') && hasFn(K, 'secili') &&
      hasFn(window.SaveData, 'setDolap') && hasFn(UI, 'showDolap'));
  }

  function dolapEnCok() { return (window.LEVELS || []).length * 3; }
  // Eşyaları açan toplam yıldız; Öğretmen'de hepsi açık
  function dolapYildiz(k) {
    if (isOgretmen) return dolapEnCok();
    var st = (k && k.stars) || {};
    return (window.LEVELS || []).reduce(function (n, lv) { return n + Math.max(0, Math.min(3, Math.floor(+st[lv && lv.id] || 0))); }, 0);
  }

  // Kayıttaki seçimi Kiyafet'e yükler; kilitli eşya takılmaz (kayıttan silinmez)
  function dolapYukle() {
    kiyafetSec(dolapVar() ? api('Kiyafet', 'suz', [(save.dolap && save.dolap.s) || {}, dolapYildiz(save)]) : {});
  }

  function dolapSayac() {
    if (!dolapVar()) return null;
    var y = dolapYildiz(save), K = window.Kiyafet.KATALOG;
    return { acik: K.filter(function (e) { return api('Kiyafet', 'acik', [e.id, y]); }).length, toplam: K.length };
  }

  // fn: showDolap | updateDolap
  function dolapGoster(fn) {
    api('UI', fn, [{ secim: api('Kiyafet', 'secili') || {}, yildiz: dolapYildiz(save), enCok: dolapEnCok(), avatar: fn === 'showDolap' ? findAvatar(currentStudent) : undefined, hepsi: isOgretmen }]);
  }

  function openDolap() {
    if (state !== 'map' || !dolapVar()) return;
    save = loadSave();
    dolapYukle();
    dolapDegisti = false;
    state = 'dolap';
    dolapGoster('showDolap');
  }

  function closeDolap() {
    if (state !== 'dolap') return;
    var gonder = dolapDegisti;
    dolapDegisti = false;
    showMap();
    if (gonder) syncNow();
  }

  // Eşyaya dokunuldu: İngilizcesi okunur; açıksa takılır ya da çıkarılır
  function dolapSec(id) {
    if (state !== 'dolap' || !dolapVar()) return;
    var K = window.Kiyafet, e = K.KATALOG.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    save = loadSave(); // başka sekmede ya da eşitlemede değişmiş olabilir
    dolapYukle();
    if (api('Kiyafet', 'acik', [id, dolapYildiz(save)])) {
      if (K.secili()[e.yuva] === id) api('Kiyafet', 'cikar', [e.yuva]);
      else api('Kiyafet', 'tak', [id]);
      api('SaveData', 'setDolap', [K.secili()]);
      dolapDegisti = true;
      save = loadSave();
      dolapYukle();
    }
    dolapGoster('updateDolap');
    S('speak', e.en, 'en-US');
  }

  function openSettings() {
    state = 'settings';
    UI.showSettings({ sound: save.sound !== false, music: !window.Music || window.Music.enabled, touch: touchEnabled });
  }

  function buildMenuWorld() {
    bgWorld = null;
    var lv = (window.LEVELS || [])[0];
    if (!lv || !window.World || !hasFn(window.World, 'fromLevel')) return;
    try {
      var w = window.World.fromLevel(lv);
      if (!w || typeof w.draw !== 'function') return;
      (w.bubbles || []).forEach(function (b) { if (b) b.state = 'gone'; });
      if (!w.camera) w.camera = { x: 0, y: 0 };
      bgWorld = w;
    } catch (e) {
      err('Menü arka planı için World.fromLevel(LEVELS[0]) hata verdi; sade gradyan kullanılacak.', e);
      bgWorld = null;
    }
  }

  // ---------- Bölüm kurulumu ----------
  // devam: yarım kalan kayıt (devamKaydi); yoksa bölüm baştan başlar ve yarım kayıt silinir
  function startLevel(index, devam) {
    var levels = window.LEVELS || [];
    var level = levels[index];
    if (!level) { err('LEVELS[' + index + '] bulunamadı.'); showMap(); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }

    var theme = findTheme(level.themeId);
    if (!theme) {
      err('Tema bulunamadı: "' + level.themeId + '" (data/words.js).');
      theme = { id: level.themeId, title: '', titleEn: '', color: DEFAULT_COLOR, words: [] };
    }

    var world = null;
    if (window.World && hasFn(window.World, 'fromLevel')) {
      try { world = window.World.fromLevel(level); } catch (e) { err('World.fromLevel() bölüm ' + level.id + ' için hata verdi.', e); }
    } else {
      err('World.fromLevel() tanımsız (js/entities.js).');
    }
    if (checkWorld(world).length) {
      UI.showError && UI.showError('Bölüm yüklenemedi. Ayrıntılar için tarayıcı konsoluna bakın (F12).');
      showMenu();
      return;
    }

    // Balonları aşama bölgelerine ayır (stages.js level.regions verir)
    var T = C.TILE || 36;
    var regions = level.regions || [{ start: 0, end: world.cols - 1 }];
    var phaseBubbles = regions.map(function () { return []; });
    world.bubbles.forEach(function (b) {
      b.state = 'gone';
      b.cooldown = 0;
      if (b.bonus) return; // bonus balonları setupBonus kurar
      var col = Math.floor(b.cx / T);
      for (var i = 0; i < regions.length; i++) {
        if (col >= regions[i].start && col <= regions[i].end) { phaseBubbles[i].push(b); return; }
      }
    });

    run = {
      index: index,
      level: level,
      theme: theme,
      color: theme.color || DEFAULT_COLOR,
      world: world,
      phases: regions.length,
      phase: 0,
      phaseBubbles: phaseBubbles,
      assign: [],
      // Aşama 1
      targets: [], qIndex: 0, dir: 'tr2en',
      // Aşama 2
      fillQs: [], fIndex: 0,
      // Aşama 3
      sentences: [], sIndex: 0, built: 0,
      learned: [],
      lives: lives0(level),
      score: 0,
      errors: 0,
      timeLimit: Math.max(0, +level.timeLimit || 0),
      timeLeft: Math.max(0, +level.timeLimit || 0),
      hintTimer: 0,
      hintText: '',
      noticeTimer: 0,
      noticeText: '',
      allFound: false,
      bonus: [],          // gökyüzü bonus soruları (isteğe bağlı)
      bonusPoints: 0,
      flagPoints: 0,
      resolved: [],
      wrongLock: [],
      falls: 0,           // çukura düşme (rapor: recordAttempt)
      geride: 0,          // önceden bitmiş aşama sayısı (devam)
      raporlu: 0,         // errors içinden önceki denemede rapora yazılmış olan (devam)
      wrongWords: {}      // bu denemede yanlış yapılan kelimeler (en -> true)
    };
    if (!(devam && devam.p) && devamKaydi(level)) window.SaveData.setDevam(level.id, null); // baştan


    // Müzeyyen Hoca (yalnız 4. sınıf)
    if (gradeData().teacher && window.Entities && hasFn(window.Entities, 'placeTeachers')) {
      try { window.Entities.placeTeachers(world); } catch (e) { err('placeTeachers() hata verdi.', e); }
    }

    // Canavarlar: sınıftaki her öğrenci için bir canavar (giriş yapan öğrencinin kendisi hariç)
    var monsterNames = enemyNameList();
    if (hasFn(world, 'populateMonsters')) {
      try {
        world.populateMonsters(monsterNames.length, { friendly: !!level.monsterFriendly, speed: level.monsterSpeed || 1 });
      } catch (e) { err('populateMonsters() hata verdi.', e); }
    }
    assignEnemyNames(world, index);
    if (devam && devam.p) devamKur(devam); // canavarlar bütün bölüme dağıldıktan sonra
    if (world.player) {
      world.player.name = displayName(currentStudent);
      world.player.avatar = findAvatar(currentStudent);
    }
    if (level.bg && world.player) { // 4. sınıf: seçili kıyafet ve evcil hayvan (modüller yoksa oyun onlarsız sürer)
      try {
        var secim = hasFn(window.Kiyafet, 'secili') ? window.Kiyafet.secili() || {} : {};
        if (hasFn(window.Kiyafet, 'giydir')) window.Kiyafet.giydir(world.player, secim);
        if (hasFn(window.Hayvan, 'kur')) window.Hayvan.kur(world, secim.hayvan || null);
      } catch (e) { err('Kıyafet / evcil hayvan kurulamadı.', e); }
    }

    if (world.flag) world.flag.open = false;
    if (world.player) { world.player.hurt = false; world.player.fellOut = false; world.player.jumped = false; }

    inputReset();
    showTouchButtons(true);
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);

    setupPhase(Math.min(run.geride, run.phases - 1), run.geride >= run.phases);
    setupBonus();
    setupVine();
    if (run.geride >= run.phases) openFlag();
    pushHUD();
    openNews();
  }

  // ---------- Gökyüzü bonus soruları (isteğe bağlı) ----------
  // Her bölgede 3 altın balon ve bir tabela: tabeladaki Türkçe kelimenin İngilizcesi seçilir.
  // Yanlış cevap can götürmez, yalnızca o bonus kapanır. Hiç çıkılmasa da bölüm biter.
  function setupBonus() {
    var T = C.TILE || 36, w = run.world;
    run.bonus = [];
    w.bonusSigns = [];
    var pool = shuffle(uniqueWords(run.theme.words).slice());
    (run.level.regions || []).forEach(function (reg, i) {
      var bs = w.bubbles.filter(function (b) {
        var c = Math.floor(b.cx / T);
        return b.bonus && c >= reg.start && c <= reg.end;
      });
      if (bs.length < 2 || pool.length < bs.length) return;
      var words = pool.splice(0, bs.length);
      if (i < run.geride) return; // devam: bu aşama önceden bitti
      var order = shuffle(words.slice());
      bs.forEach(function (b, i) {
        b.state = 'idle';
        try { b.setText(order[i].en, order[i]); } catch (e) { err('bubble.setText() hata verdi.', e); }
      });
      var mid = bs[Math.floor(bs.length / 2)];
      var sign = { x: mid.cx, y: mid.cy + T * 4.5 + 22, text: '⭐ BONUS: ' + words[0].tr + ' = ?', done: false };
      w.bonusSigns.push(sign);
      run.bonus.push({ word: words[0], bubbles: bs, sign: sign, done: false });
    });
  }

  function handleBonus(b) {
    var q = null;
    run.bonus.forEach(function (x) { if (x.bubbles.indexOf(b) >= 0) q = x; });
    if (!q || q.done) return;
    q.done = true;
    q.sign.done = true;
    q.sign.text = q.word.en + ' = ' + q.word.tr;
    q.bubbles.forEach(function (x) { if (x !== b) x.state = 'gone'; });
    if (b.word && b.word.en === q.word.en) {
      var pts = C.POINTS_BONUS || 200;
      run.score += pts;
      run.bonusPoints += pts;
      run.world.addPopup(b.cx, b.cy - 30, '+' + pts);
      try { b.markCorrect(); } catch (e) { err('bubble.markCorrect() hata verdi.', e); }
      if (window.Efekt && window.Efekt.dogru) window.Efekt.dogru(run.world, b.cx, b.cy, 0); // yalnız küçük konfeti
      S('correct');
      hayvan('dogru');
      S('speak', q.word.en, 'en-US');
      run.learned.push(q.word);
    } else {
      hayvan('yanlis');
      b.state = 'gone';
      S('wrong');
      run.hintText = 'Bonus: ' + q.word.en + ' (can gitmedi)';
      run.hintTimer = 2;
      run.hintId = (run.hintId || 0) + 1;
    }
  }

  // ---------- Sarmaşık (js/vine.js, docs/SARMASIK.md) ----------
  // Tepede her platformda bir kelime; sorulan Türkçe kelimenin İngilizcesine kafa vurulur. Can ve errors değişmez.
  // Yanlışta o soru puansız geçer. Düşünce biter.
  function setupVine() {
    var w = run.world, T = C.TILE || 36;
    run.vine = null;
    if (!w.vine) return;
    var pool = shuffle(uniqueWords(run.theme.words).filter(function (x) { return run.targets.indexOf(x) < 0; }));
    var spots = w.vine.spec.bubbles.slice(0, pool.length);
    var bs = spots.map(function (s, i) {
      var b = new window.Entities.WordBubble(s.col * T + T / 2, s.row * T + T / 2);
      b.bonus = b.vine = true;
      b.setText(pool[i].en, pool[i]);
      b.state = 'idle';
      w.bubbles.push(b);
      return b;
    });
    run.vine = { bubbles: bs, words: shuffle(pool.slice(0, bs.length)), i: 0, right: 0, over: false };
  }

  function vineActive() {
    return !!(run.vine && !run.vine.over && run.world.vine && run.world.vine.state === 'arrived');
  }

  function handleVine(b) {
    var v = run.vine;
    if (!vineActive() || !b.word) return;
    var w = v.words[v.i];
    if (b.word.en === w.en) {
      var pts = C.POINTS_VINE || 100;
      run.score += pts;
      run.bonusPoints += pts;
      v.right++;
      run.world.addPopup(b.cx, b.cy - 30, '+' + pts);
      try { b.markCorrect(); } catch (e) { err('bubble.markCorrect() hata verdi.', e); }
      if (window.Efekt && window.Efekt.dogru) window.Efekt.dogru(run.world, b.cx, b.cy, 0); // yalnız küçük konfeti
      S('correct');
      hayvan('dogru');
      S('speak', w.en, 'en-US');
      run.learned.push(w);
    } else {
      hayvan('yanlis');
      v.bubbles.forEach(function (x) { if (x.word && x.word.en === w.en) x.state = 'gone'; });
      try { b.flashWrong(); } catch (e) { err('bubble.flashWrong() hata verdi.', e); }
      S('wrong');
      run.hintText = w.tr + ' = ' + w.en + ' (can gitmedi)';
      run.hintTimer = 2;
      run.hintId = (run.hintId || 0) + 1;
    }
    v.i++;
    if (v.i >= v.words.length) {
      v.over = true;
      v.bubbles.forEach(function (x) { if (x.state === 'idle') x.state = 'gone'; });
      run.noticeText = '🌿 Sarmaşık bitti: ' + v.right + '/' + v.words.length + ' doğru! Aşağı atlayabilirsin.';
      run.noticeTimer = 4;
    }
  }

  function vineEvents() {
    var v = run.world.vine;
    if (!v) return;
    v.events.splice(0).forEach(function (e) {
      if (e === 'sprout') {
        S('grow');
        run.noticeText = '🌿 Sarmaşığa gel, zıplamayı basılı tut!';
        run.noticeTimer = 4;
      } else if (e === 'arrive') {
        S('gate');
        run.noticeText = '🌿 Kelimeleri bul! Düşersen geri çıkamazsın.';
        run.noticeTimer = 2.5;
      } else if (e === 'fall') {
        S('crumble');
        if (run.vine) {
          run.vine.over = true;
          run.vine.bubbles.forEach(function (x) { if (x.state === 'idle') x.state = 'gone'; });
        }
        run.noticeText = '🍂 Sarmaşık kurudu. Yoluna devam et!';
        run.noticeTimer = 2.5;
      }
    });
  }

  // Can kaybında büyümüş karakter küçülür
  function shrinkPlayer() {
    var p = run.world && run.world.player;
    if (p && p.big && hasFn(p, 'setBig')) { p.setBig(false, run.world); S('shrink'); }
  }

  // ---------- Aşamalar ----------
  var PHASE_NAMES = ['Kelime Eşleştirme', 'Boşluk Doldurma', 'Cümle Kurma'];

  // Cümle Kurma: kelimeler art arda gelen, birbirine en yakın balonlara konur (bütün bölgeye dağılmasın).
  // Pencere puanı = genişlik + 0,3 x oyuncuya (bölge dışındaysa bölge başına) uzaklık.
  function nearWindow(pool, n, refX) {
    pool = pool.slice().sort(function (a, b) { return a.cx - b.cx; });
    var best = null, bestScore = Infinity;
    for (var i = 0; i + n <= pool.length; i++) {
      var a = pool[i], z = pool[i + n - 1];
      var score = (z.cx - a.cx) + 0.3 * Math.abs((a.cx + z.cx) / 2 - refX);
      if (score < bestScore) { bestScore = score; best = pool.slice(i, i + n); }
    }
    return best || pool;
  }

  function fillBubbles(bubbles, items, near) {
    // items: [{ text, word, token }] -> rastgele balonlara dağıt; kalan balonlar gizli
    // Altında zıplanacak zemin olan balonlar önce kullanılır (alttan zıplayarak seçilebilsin)
    var T = C.TILE || 36, w = run.world;
    function grounded(b) {
      var c = Math.floor(b.cx / T), r0 = Math.floor(b.cy / T);
      for (var d = 2; d <= 4; d++) if (w.isSolid(c, r0 + d)) return true;
      return false;
    }
    var bs = shuffle(bubbles.filter(grounded)).concat(shuffle(bubbles.filter(function (b) { return !grounded(b); })));
    if (near && items.length < bubbles.length) {
      var pool = bubbles.filter(grounded);
      if (pool.length < items.length) pool = bubbles.slice();
      var reg = (run.level.regions || [])[run.phase], p = w.player;
      var refX = p ? p.x + p.w / 2 : 0;
      if (reg && refX < reg.start * T) refX = reg.start * T;
      var chosen = nearWindow(pool, items.length, refX);
      bs = shuffle(chosen).concat(bubbles.filter(function (b) { return chosen.indexOf(b) < 0; }));
    }
    var list = shuffle(items.slice());
    var assign = [];
    bs.forEach(function (b, i) {
      if (i < list.length) {
        b.state = 'idle';
        b.cooldown = 0;
        try { b.setText(list[i].text, list[i].word || null); } catch (e) { err('bubble.setText() hata verdi.', e); }
        assign.push({ bubble: b, word: list[i].word || null, token: list[i].token || null });
      } else {
        b.state = 'gone';
      }
    });
    run.resolved = [];
    run.wrongLock = [];
    return assign;
  }

  // ---------- Yanlış kelimeleri tekrar (SaveData.yanlis; kayıt sınıfa göre ayrıdır) ----------
  // Tekrar kelimesi kendi bölümünün temasından alınır (tr, emoji o kelimenindir); bu temadaki bir kelimeyle
  // İngilizcesi ya da Türkçesi çakışan atlanır. 3'ten az hedefte tekrar yok; 6 ve üstünde en çok 2.
  function reviewTargets(words, wc) {
    if (wc < 3 || !hasFn(window.SaveData, 'reviewWords')) return [];
    var max = wc >= 6 ? 2 : 1, out = [], used = {};
    function key(s) { return String(s || '').toLocaleLowerCase('tr-TR'); }
    words.forEach(function (w) { used['e' + key(w.en)] = used['t' + key(w.tr)] = true; });
    var levels = window.LEVELS || [];
    window.SaveData.reviewWords(run.level.id).some(function (r) {
      var lv = levels.filter(function (l) { return l.id === r.lv; })[0];
      var th = lv && findTheme(lv.themeId);
      var w = th && uniqueWords(th.words).filter(function (x) { return x.en === r.en; })[0];
      if (!w || used['e' + key(w.en)] || used['t' + key(w.tr)]) return false;
      used['e' + key(w.en)] = used['t' + key(w.tr)] = true;
      var c = {};
      Object.keys(w).forEach(function (p) { c[p] = w[p]; });
      c.review = r.lv;   // kelimenin geldiği bölüm
      out.push(c);
      return out.length >= max;
    });
    return out;
  }

  // Aynı denemede yanlış yapılan kelime sonradan doğru bilinse de tekrar listesinden düşmez
  function noteWord(w, right) {
    if (!w || !w.en || !run) return;
    run.wrongWords = run.wrongWords || {};
    if (right) {
      if (!run.wrongWords[w.en] && hasFn(window.SaveData, 'rightWord')) window.SaveData.rightWord(w.en);
      return;
    }
    run.wrongWords[w.en] = true;
    if (hasFn(window.SaveData, 'wrongWord')) window.SaveData.wrongWord(w.review || run.level.id, w.en);
  }

  // bitti: aşama önceden bitmiş (devam, telaffuzdan): soru kurulmaz
  function setupPhase(k, bitti) {
    run.phase = k;
    if (bitti) return;
    var level = run.level, theme = run.theme;
    var bubbles = run.phaseBubbles[k] || [];
    var words = uniqueWords(theme.words);

    if (k === 0) {
      var pool = shuffle(words.slice());
      var wc = Math.min(Math.max(1, level.wordCount | 0), pool.length, bubbles.length);
      if (level.turler) pool = resimOne(pool, wc);
      run.targets = pool.slice(0, wc);
      // Önceki bölümlerde yanlış yapılan 1-2 kelime hedeflerin yerine geçer; hedef sayısı değişmez
      var rev = reviewTargets(words, wc);
      if (rev.length) run.targets = shuffle(run.targets.slice(0, wc - rev.length).concat(rev));
      var others = pool.slice(wc, wc + Math.max(0, bubbles.length - wc));
      run.qIndex = 0;
      run.assign = fillBubbles(bubbles, run.targets.concat(others).map(function (w) { return { text: w.en, word: w }; }));
      askCurrent();
    } else if (k === 1) {
      var src = ((window.SENTENCES || {})[theme.id] || {}).fill || [];
      var byEn = {};
      words.forEach(function (w) { byEn[w.en] = w; });
      var qs = shuffle(src.filter(function (q) { return q && byEn[q.a]; }).slice());
      var n = Math.min(level.fillCount || 2, qs.length, bubbles.length);
      if (n === 0) { phaseDone(k); return; }
      run.fillQs = qs.slice(0, n).map(function (q) { return { s: q.s, a: q.a, tr: q.tr, word: byEn[q.a] }; });
      run.fIndex = 0;
      var answers = run.fillQs.map(function (q) { return q.word; });
      var rest = shuffle(words.filter(function (w) { return answers.indexOf(w) < 0; }));
      var items = answers.concat(rest.slice(0, Math.max(0, bubbles.length - answers.length)));
      run.assign = fillBubbles(bubbles, items.map(function (w) { return { text: w.en, word: w }; }));
    } else {
      var bsrc = ((window.SENTENCES || {})[theme.id] || {}).build || [];
      var maxLen = Math.max(0, bubbles.length - (level.buildDistractors || 0));
      var sents = shuffle(bsrc.map(parseSentence).filter(function (s) { return s && s.tokens.length >= 2 && s.tokens.length <= maxLen; }));
      var cnt = Math.min(level.buildCount || 1, sents.length);
      run.sentences = harfSorulari(words, bubbles.length).concat(sents.slice(0, cnt));
      if (!run.sentences.length) { phaseDone(k); return; }
      run.sIndex = 0;
      setupSentence();
    }
  }

  // ---------- Soru türleri (4. sınıf; level.turler, level.harfCount: js/grades.js) ----------
  // run.dir: tr2en, en2tr, resim (yalnız emoji), dinle (yalnız ses). Yalnız en2tr'de balonlar Türkçedir.
  var DINLE_BEKLE = 0.6; // dinle sorusu bu kadar oyun saniyesi sonra okunur (kart açıkken okunmaz)

  // Resim sorusuna uygun mu: emojisi var, sözlükte `resimYok` işaretli değil
  function resimli(w) { return !!(w && w.emoji && !w.resimYok); }

  // Hedeflerin arasında en az 2 resimli kelime olsun (temada varsa). Başa konur: sondakilerin yerine tekrar kelimesi gelebilir
  function resimOne(pool, wc) {
    pool = pool.slice();
    var adet = pool.slice(0, wc).filter(resimli).length;
    for (var i = wc; i < pool.length && adet < Math.min(2, wc - 1); i++) {
      if (!resimli(pool[i])) continue;
      for (var j = 0; j < wc; j++) if (!resimli(pool[j])) { var x = pool[j]; pool[j] = pool[i]; pool[i] = x; adet++; break; }
    }
    return pool;
  }

  function turUygun(tur, w) {
    if (tur === 'dinle') return hasFn(window.Sound, 'canSpeak') && window.Sound.canSpeak();
    if (tur === 'resim') {
      return resimli(w) && !run.assign.some(function (a) {
        return a.word && a.word.en !== w.en && a.word.emoji === w.emoji && a.bubble.state === 'idle';
      });
    }
    return true;
  }

  // Bu bölümde en az sorulan uygun tür; başka seçenek varsa bir önceki tür yinelenmez
  function turSec() {
    var w = run.targets[run.qIndex], say = run.turSay || (run.turSay = {}), once = run.qIndex ? run.dir : '';
    var list = run.level.turler.filter(function (t) { return turUygun(t, w); });
    if (list.length > 1) list = list.filter(function (t) { return t !== once; });
    list = shuffle(list).sort(function (a, b) { return (say[a] || 0) - (say[b] || 0); });
    var tur = list[0] || 'tr2en';
    say[tur] = (say[tur] || 0) + 1;
    return tur;
  }

  // Harfleri topla: Cümle Kurma'nın başında, cümle gibi sırayla toplanan 3-6 harfli kelimeler.
  // Önce bu bölümde sorulan kelimeler; harfler ve en az bir çeldirici bölgenin balonlarına sığmalı.
  function harfSorulari(words, balon) {
    var n = run.level.harfCount || 0;
    if (!n) return [];
    var list = shuffle(words.filter(function (w) { return /^[a-z]{3,6}$/.test(w.en) && w.en.length < balon; }));
    function sorulan(w) { return run.targets.indexOf(w) >= 0 ? 0 : 1; }
    return list.sort(function (a, b) { return sorulan(a) - sorulan(b); }).slice(0, n).map(function (w) {
      return { harf: true, tokens: w.en.split(''), punct: '', tr: w.tr, en: w.en, word: w };
    });
  }

  function harfCeldirici(sent, balon) {
    var n = Math.min((run.level.buildDistractors || 0) + 1, balon - sent.tokens.length);
    return shuffle('abcdefghiklmnoprstuwy'.split('').filter(function (h) { return sent.tokens.indexOf(h) < 0; })).slice(0, Math.max(0, n));
  }

  function parseSentence(s) {
    if (!s || !s.en) return null;
    var txt = String(s.en).trim();
    var m = /[.?!]$/.exec(txt);
    var punct = m ? m[0] : '.';
    if (m) txt = txt.slice(0, -1);
    var tokens = txt.split(/\s+/).filter(Boolean);
    var seen = {};
    for (var i = 0; i < tokens.length; i++) { if (seen[tokens[i]]) return null; seen[tokens[i]] = true; }
    return { tokens: tokens, punct: punct, tr: s.tr || '', en: s.en };
  }

  function setupSentence() {
    var sent = run.sentences[run.sIndex];
    var bubbles = run.phaseBubbles[2] || [];
    run.built = 0;
    // Önceki cümlede taşınan balonlar haritadaki yerine döner: yer bulunamazsa (compactSentence) taşınmış ve taşınmamış
    // balonlar üst üste gelmesin
    bubbles.forEach(function (b) {
      if (!b.yer0) b.yer0 = { cx: b.cx, cy: b.cy };
      b.cx = b.yer0.cx; b.cy = b.yer0.cy;
      b.x = b.cx - b.w / 2; b.y = b.cy - b.h / 2;
    });
    var lower = sent.tokens.map(function (t) { return t.toLowerCase(); });
    var extra = shuffle(uniqueWords(run.theme.words).filter(function (w) {
      return w.en.indexOf(' ') < 0 && lower.indexOf(w.en.toLowerCase()) < 0;
    })).slice(0, run.level.buildDistractors || 0);
    var items = sent.tokens.map(function (t) { return { text: t, token: t }; })
      .concat(sent.harf ? harfCeldirici(sent, bubbles.length).map(function (t) { return { text: t, token: t }; })
        : extra.map(function (w) { return { text: w.en, token: w.en, word: w }; }));
    run.assign = fillBubbles(bubbles, items, true);
    compactSentence(run.assign.map(function (a) { return a.bubble; }));
  }

  // Cümle Kurma: bölgede balonlar için uygun sütunlar. Sütun c: c-1..c+1 asıl zeminin üstü aynı satırda,
  // c-2..c+2 ve 6 satır yukarısı boş; kapı, bayrak, diken, hareketli platform, öğretmen ve sarmaşıktan uzak.
  function sentenceSpots() {
    var w = run.world, T = C.TILE || 36, reg = (run.level.regions || [])[2];
    if (!reg || !w || !w.tiles) return [];
    var key = reg.start + ':' + reg.end;
    if (run.spotCache && run.spotCache.key === key) return run.spotCache.spots;
    function surface(c) {
      var r = w.rows - 1;
      if (!w.isFullSolid(c, r)) return -1;
      while (r > 0 && w.isFullSolid(c, r - 1)) r--;
      return r;
    }
    function nearX(x, list, pad) {
      return list.some(function (o) { return x > o.x - pad && x < o.x + o.w + pad; });
    }
    var avoid = [];
    (run.level.gateCols || []).forEach(function (gc) { avoid.push({ x: gc * T, w: T }); });
    if (w.flag) avoid.push({ x: w.flag.x - 3 * T, w: 1e6 }); // bayrak ve sonrası (okul)
    (w.spikes || []).forEach(function (s) { avoid.push({ x: s.x, w: s.w }); });
    (w.platforms || []).forEach(function (p) { avoid.push({ x: (p.x0 != null ? p.x0 : p.x), w: p.w + (p.vertical ? 0 : (p.range || 0)) }); });
    (w.teachers || []).forEach(function (t) { if (t.platform) avoid.push({ x: t.platform.x, w: t.platform.w }); });
    if (w.vine && w.vine.spec) avoid.push({ x: w.vine.spec.col * T, w: T });
    var spots = [];
    for (var c = reg.start + 2; c <= reg.end - 2; c++) {
      var g = surface(c);
      if (g < 7 || surface(c - 1) !== g || surface(c + 1) !== g) continue;
      var ok = true;
      for (var cc = c - 2; cc <= c + 2 && ok; cc++) for (var rr = g - 6; rr < g; rr++) {
        if (w.tileAt(cc, rr) !== '.') { ok = false; break; }
      }
      if (!ok || nearX(c * T + T / 2, avoid, 3 * T)) continue;
      spots.push({ c: c, cx: c * T + T / 2, cy: (g - 4) * T + T / 2 });
    }
    run.spotCache = { key: key, spots: spots };
    return spots;
  }

  // Cümlenin balonlarını en dar yere, arada yarım karo boşlukla yan yana dizer. Yer yoksa balonlar yerinde kalır.
  function compactSentence(bs) {
    var spots = sentenceSpots(), T = C.TILE || 36, p = run.world.player;
    if (!bs.length || spots.length < bs.length) return;
    var reg = run.level.regions[2], refX = p ? p.x + p.w / 2 : 0;
    if (refX < reg.start * T) refX = reg.start * T;
    var best = null, bestScore = Infinity;
    for (var s = 0; s < spots.length; s++) {
      var chosen = [spots[s]], j = s;
      for (var i = 1; i < bs.length; i++) {
        var need = chosen[i - 1].cx + bs[i - 1].w / 2 + bs[i].w / 2 + T / 2;
        while (j < spots.length && spots[j].cx < need) j++;
        if (j >= spots.length) { chosen = null; break; }
        chosen.push(spots[j]);
      }
      if (!chosen) break;
      var span = chosen[chosen.length - 1].cx - chosen[0].cx;
      var score = span + 0.05 * Math.abs((chosen[0].cx + chosen[chosen.length - 1].cx) / 2 - refX);
      if (score < bestScore) { bestScore = score; best = chosen; }
    }
    if (!best) return;
    bs.forEach(function (b, i) {
      b.cx = best[i].cx; b.cy = best[i].cy;
      b.x = b.cx - b.w / 2; b.y = b.cy - b.h / 2;
    });
  }

  function phaseDone(k) {
    run.hintTimer = 0;
    if (k + 1 < run.phases) {
      var world = run.world;
      if (hasFn(world, 'openGate')) world.openGate(k);
      // kontrol noktası: kapının hemen sağı
      var gs = kapiYeri(k);
      if (gs && world.spawn && gs.x > world.spawn.x) world.spawn = gs; // yalnız ileri (aşama içi kontrol noktası daha gerideyse kapı geçer)
      devamYaz(k + 1);
      run.noticeText = '🔓 Kapı açıldı! Sağa ilerle ➜  Aşama ' + (k + 2) + ': ' + PHASE_NAMES[k + 1];
      run.noticeTimer = 3;
      S('gate');
      setupPhase(k + 1);
    } else {
      openFlag();
    }
  }

  function enemyNameList() {
    var all = [];
    var me = normName(currentStudent);
    (gradeData().enemies || []).forEach(function (n) {
      n = String(n || '').trim();
      if (n && all.indexOf(n) < 0 && normName(n) !== me) all.push(n);
    });
    return all;
  }

  // ---------- Canavar isimleri ----------
  // Her bölüm açılışında isimler rastgele dağıtılır. Aynı bölümdeki canavarlar farklı isim alır.
  // Çeşitlilik için, bu bölümün bir önceki açılışında kullanılan isimler en sona bırakılır.
  var lastEnemyNames = {};
  function assignEnemyNames(world, levelIndex) {
    var enemies = (world && world.enemies) || [];
    if (!enemies.length) return;
    var all = [];
    var me = normName(currentStudent);
    (gradeData().enemies || []).forEach(function (n) {
      n = String(n || '').trim();
      // öğrencinin kendi adı canavarlara verilmez (kendi adı kuşun üstünde yazar)
      if (n && all.indexOf(n) < 0 && normName(n) !== me) all.push(n);
    });
    if (!all.length) return;
    var prev = lastEnemyNames[levelIndex] || [];
    var pool = shuffle(all.filter(function (n) { return prev.indexOf(n) < 0; }))
      .concat(shuffle(all.filter(function (n) { return prev.indexOf(n) >= 0; })));
    var used = [];
    for (var i = 0; i < enemies.length; i++) {
      var name = pool[i % pool.length];
      if (i >= pool.length) name += ' ' + (Math.floor(i / pool.length) + 1); // isim yetmezse yine benzersiz kalsın
      enemies[i].name = name;
      used.push(name);
    }
    lastEnemyNames[levelIndex] = used;
  }

  function entryOf(b) {
    for (var i = 0; i < run.assign.length; i++) if (run.assign[i].bubble === b) return run.assign[i];
    return null;
  }

  function askCurrent() {
    if (run.level.turler) run.dir = turSec();
    else run.dir = run.level.mixed ? (Math.random() < 0.5 ? 'tr2en' : 'en2tr') : 'tr2en';
    run.oku = run.dir === 'dinle' ? DINLE_BEKLE : 0;
    refreshBubbleTexts();
  }

  // Dinle sorusu oyun sürerken okunur. Ses kapandıysa soru yazılıya döner, öğrenci takılmaz.
  function updateDinle(dt) {
    if (run.phase !== 0 || run.dir !== 'dinle' || run.allFound) return;
    var w = run.targets[run.qIndex];
    if (!w) return;
    if (!turUygun('dinle', w)) { run.dir = 'tr2en'; run.oku = 0; return; }
    if (run.oku > 0) {
      run.oku -= dt;
      if (run.oku <= 0) { run.oku = 0; S('speak', w.en, 'en-US'); }
    }
  }

  // Aşama 1: kalan tüm idle balonların metnini sorulan yöne göre günceller.
  function refreshBubbleTexts() {
    run.assign.forEach(function (a) {
      var b = a.bubble;
      if (!a.word || b.state !== 'idle' || run.resolved.indexOf(b) >= 0) return;
      var text = run.dir === 'en2tr' ? a.word.tr : a.word.en;
      if (b.text === text && b.word === a.word) return;
      try { b.setText(text, a.word); } catch (e) { err('bubble.setText() hata verdi.', e); }
    });
  }

  // ---------- Telaffuz aşaması (4. sınıf, js/telaffuz.js) ----------
  // Cümle kurma bitince hoca kelimeleri söyletir; doğru söylenmeden okul açılmaz. Can ve süre gitmez.
  // Mikrofon kullanılamıyorsa dinleyip seçerek geçilir ve bu kayda ayrı yazılır.
  var SPEECH_SWAP = 5;    // bu kadar yanlıştan sonra başka kelime
  var SPEECH_SILENT = 6;  // bu kadar sessiz denemeden sonra dinleyerek geçme sunulur

  function speechOn() {
    return !!(gradeData().teacher && window.Telaffuz && window.Telaffuz.enabled && hasFn(UI, 'showSpeech'));
  }

  function speechPool() {
    var words = uniqueWords(run.theme.words).filter(window.Telaffuz.eligible);
    var mine = words.filter(function (w) { return run.targets.indexOf(w) >= 0; });
    return shuffle(mine).concat(shuffle(words.filter(function (w) { return mine.indexOf(w) < 0; })));
  }

  function startSpeech() {
    var pool = speechPool(), n = Math.min(run.level.speechCount || (run.level.id <= 10 ? 2 : 3), pool.length);
    if (!n) { unlockSchool(); return; }
    run.speech = { wait: 1.2, words: pool.slice(0, n), spare: pool.slice(n), i: 0, wrong: 0, silent: 0, net: 0,
                   mode: 'mic', offer: '', skipped: false, busy: false, msg: '', kind: '', options: [],
                   reading: 0, readNo: 0, micWait: false };
    run.noticeText = talkOn() ? '🎤 Sırada Müzeyyen Hoca ile telaffuz, sonra konuşma!' : '🎤 Son aşama: Müzeyyen Hoca ile telaffuz!';
    run.noticeTimer = 3;
  }

  function speechMsg(kind, text) { run.speech.kind = kind; run.speech.msg = text; }

  function renderSpeech() {
    var s = run.speech, w = s.words[s.i];
    UI.showSpeech({
      index: s.i + 1, total: s.words.length, word: w.en, tr: w.tr, emoji: w.emoji || '', mode: s.mode, busy: s.busy,
      msg: s.msg, kind: s.kind, offer: s.offer, options: s.options.map(function (x) { return x.en; }), color: run.color,
      micWait: s.micWait
    });
  }

  // Hoca kelimeyi okur: rates = [0.9, 0.6] önce normal, sonra yavaş. Okuma bitmeden mikrofon açılmaz:
  // okurken 🎤'ye basılırsa (micWait) okuma bitince dinlemeye geçilir. Ses kapalıysa okuma hemen biter.
  function speechSay(rates) {
    var s = run.speech, me = run, w = s.words[s.i], no = ++s.readNo;
    s.reading = no;
    S('speakSeq', rates.map(function (r) { return { text: w.en, lang: 'en-US', rate: r }; }), function () {
      if (run !== me || s.reading !== no) return; // yeni okuma başladı ya da bölümden çıkıldı
      s.reading = 0;
      if (s.micWait && state === 'speech') { s.micWait = false; speechListen(); }
    });
  }

  function askSpeech() {
    var s = run.speech, w = s.words[s.i];
    s.wrong = 0;
    if (s.mode === 'listen') {
      var others = shuffle(uniqueWords(run.theme.words).filter(function (x) { return x !== w; })).slice(0, 3);
      s.options = shuffle(others.concat([w]));
      speechMsg('', 'Dinle ve doğru kelimeyi seç.');
    } else if (!s.msg) speechMsg('', 'Önce dinle, sonra 🎤 butonuna basıp söyle.');
    renderSpeech();
    speechSay([0.9, 0.6]); // önce normal, sonra yavaş
  }

  function openSpeech() {
    state = 'speech';
    inputReset();
    if (!window.Telaffuz.supported) run.speech.offer = 'Bu tarayıcı ses tanımayı desteklemiyor.';
    askSpeech();
  }

  function speechNext() {
    var s = run.speech, w = s.words[s.i];
    run.score += C.POINTS_CORRECT || 100;
    run.learned.push(w);
    S('correct');
    s.i++;
    s.options = [];
    if (s.i < s.words.length) {
      speechMsg('ok', 'Harika! Sıradaki kelime:');
      askSpeech();
      return;
    }
    s.finished = true;
    if (talkOn()) { openTalk(); return; } // sırada Konuşma aşaması
    closeCardAndUnlock();
  }

  // Telaffuz / Konuşma kartı kapanır, oyuna dönülür ve okul açılır
  function closeCardAndUnlock() {
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);
    if (run.world.player) run.world.player.invuln = Math.max(run.world.player.invuln, 1);
    unlockSchool();
    S('gate');
    pushHUD();
  }

  function speechListen() {
    var s = run && run.speech, me = run;
    if (state !== 'speech' || !s || s.busy || s.mode !== 'mic') return;
    if (s.reading) { // hoca okurken dinleme yok: okuma bitince başlar (speechSay)
      if (!s.micWait) { s.micWait = true; renderSpeech(); }
      return;
    }
    s.micWait = false;
    s.busy = true;
    speechMsg('', '🎤 Dinliyorum… Şimdi söyle!');
    renderSpeech();
    window.Telaffuz.listen().then(function (r) {
      if (run !== me || state !== 'speech') return; // haritaya çıkılmış ya da bölüm yeniden başlamış
      s.busy = false;
      speechResult(r);
    });
  }

  function speechResult(r) {
    var s = run.speech, w = s.words[s.i];
    if (r.status === 'ok') {
      s.silent = 0;
      if (window.Telaffuz.match(w.en, r.heard)) { speechNext(); return; }
      s.wrong++;
      S('wrong');
      if (s.wrong >= SPEECH_SWAP && s.spare.length) {
        s.spare.push(w);
        s.words[s.i] = s.spare.shift();
        speechMsg('bad', 'Bu kelime zor geldi. Başka bir kelime deneyelim:');
        askSpeech();
        return;
      }
      speechMsg('bad', 'Duyduğum: "' + r.heard[0] + '". Hocayı dinle, tekrar dene!');
      renderSpeech();
      speechSay([0.6]);
      return;
    }
    if (r.status === 'denied') {
      s.offer = 'Mikrofon izni yok.';
      speechMsg('bad', 'Mikrofona izin vermen gerekiyor. Tarayıcının izin ayarını açıp tekrar dene.');
    } else if (r.status === 'unsupported') {
      s.offer = 'Bu tarayıcı ses tanımayı desteklemiyor.';
      speechMsg('bad', 'Bu tarayıcıda mikrofonla söyleme çalışmıyor.');
    } else if (r.status === 'network') {
      s.net++;
      if (s.net >= 2) s.offer = 'Ses tanımaya ulaşılamıyor.';
      speechMsg('bad', 'İnternete ulaşılamadı. Tekrar dene.');
    } else if (r.status === 'aborted') {
      speechMsg('', 'Hazır olunca 🎤 butonuna bas.');
    } else {
      s.silent++;
      if (s.silent >= SPEECH_SILENT) s.offer = 'Sesin duyulamıyor.';
      speechMsg('bad', 'Seni duyamadım. Mikrofona yakın ve yüksek sesle söyle.');
    }
    renderSpeech();
  }

  // Mikrofon kullanılamıyor: dinleyip seçerek geçilir
  function speechFallback() {
    var s = run && run.speech;
    if (state !== 'speech' || !s || !s.offer || s.busy) return;
    s.mode = 'listen';
    s.skipped = true;
    askSpeech();
  }

  function speechPick(i) {
    var s = run && run.speech;
    if (state !== 'speech' || !s || s.mode !== 'listen' || !s.options[i]) return;
    if (s.options[i] === s.words[s.i]) { speechNext(); return; }
    S('wrong');
    askSpeech();
    speechMsg('bad', 'Olmadı. Bir daha dinle.');
    renderSpeech();
  }

  // 🔊 Dinle (slow yoksa) ya da 🐢 Yavaş dinle (slow)
  function speechHear(slow) {
    var s = run && run.speech;
    if (state !== 'speech' || !s || s.busy) return;
    speechSay([slow ? 0.6 : 0.9]);
  }

  // ---------- Konuşma aşaması (4. sınıf, data/konusma4.js) ----------
  // Telaffuzdan sonra küçük canavar soru sorar; öğrenci cümleyle cevap verir. Doğru söylenmeden okul açılmaz.
  // Can, yıldız ve süre gitmez. Mikrofon kullanılamıyorsa dinleyip cevabı seçerek geçilir (kayıtta 1).
  var TALK_SWAP = 4;     // bu kadar yanlıştan sonra başka soru (yedek yoksa soru geçilir)
  var TALK_NEXT = 1.2;   // doğru cevaptan sonra canavarın sevindiği süre (sn)

  function talkItems() {
    var K = window.KONUSMA_4, id = run && run.theme && run.theme.id;
    var list = K && id && Array.isArray(K[id]) ? K[id] : [];
    return list.filter(function (q) { return q && q.q && q.ok && q.ok.length && q.say && q.say.length; });
  }

  function talkOn() {
    return !!(speechOn() && hasFn(UI, 'showTalk') && window.Telaffuz && hasFn(window.Telaffuz, 'matchSentence') && talkItems().length);
  }

  // Ham sorudan gösterilecek soru: {x} için rastgele değer, Türkçesi, örnek cevaplar
  function makeTalk(raw) {
    var T = window.Telaffuz, xs = raw.x || [], k = xs.length ? Math.floor(Math.random() * xs.length) : -1;
    var x = k >= 0 ? xs[k] : null;
    return {
      raw: raw, x: x,
      q: T.fill(raw.q, x),
      tr: String(raw.tr || '').split('{x}').join(k >= 0 && raw.xTr ? (raw.xTr[k] || '') : ''),
      say: raw.say.map(function (a) { return T.fill(a, x); }),
      wrong: (raw.wrong || []).map(function (a) { return T.fill(a, x); })
    };
  }

  function openTalk() {
    var pool = shuffle(talkItems()), n = Math.min(run.level.talkCount || 1, pool.length);
    var sp = run.speech;
    run.talk = { items: pool.slice(0, n).map(makeTalk), spare: pool.slice(n), i: 0, wrong: 0, silent: 0, net: 0,
                 mode: 'mic', offer: '', skipped: false, busy: false, msg: '', kind: '', options: [], mood: 'idle',
                 reading: 0, readNo: 0, micWait: false, next: 0, finished: false };
    var t = run.talk;
    if (!window.Telaffuz.supported) t.offer = 'Bu tarayıcı ses tanımayı desteklemiyor.';
    else if (sp && sp.mode === 'listen' && sp.offer) t.offer = sp.offer; // telaffuzda mikrofon çalışmadı
    state = 'talk';
    inputReset();
    talkMsg('ok', '🗣 Şimdi konuşma zamanı! Soruyu dinle, cümleyle cevap ver.');
    askTalk(true);
  }

  function talkMsg(kind, text) { run.talk.kind = kind; run.talk.msg = text; }

  function renderTalk() {
    var t = run.talk, it = t.items[t.i];
    UI.showTalk({
      index: t.i + 1, total: t.items.length, q: it.q, tr: it.tr, mode: t.mode, busy: t.busy || t.next > 0,
      micWait: t.micWait, msg: t.msg, kind: t.kind, offer: t.offer, options: t.options.slice(),
      mood: t.reading && t.next <= 0 ? 'talk' : t.mood, color: run.color
    });
  }

  // Canavar okur (texts sırayla). Okuma bitmeden mikrofon açılmaz; okurken 🎤'ye basılırsa okuma bitince dinler.
  function talkSay(texts, rate) {
    var t = run.talk, me = run, no = ++t.readNo;
    t.reading = no;
    S('speakSeq', texts.map(function (x) { return { text: x, lang: 'en-US', rate: rate || 0.9 }; }), function () {
      if (run !== me || t.reading !== no) return;
      t.reading = 0;
      if (state !== 'talk') return;
      if (t.micWait) { t.micWait = false; talkListen(); return; }
      renderTalk();
    });
    if (t.reading && state === 'talk') renderTalk();
  }

  // Soruyu sorar. keepMsg: var olan mesaj kalsın
  function askTalk(keepMsg) {
    var t = run.talk, it = t.items[t.i];
    t.wrong = 0;
    t.mood = 'idle';
    if (t.mode === 'listen') {
      var extra = shuffle(it.wrong.filter(function (w) { return it.say.indexOf(w) < 0; })).slice(0, Math.max(0, 4 - it.say.length));
      t.options = shuffle(it.say.concat(extra));
      if (!keepMsg) talkMsg('', 'Dinle ve doğru cevabı seç. 🔊 ile seçenekleri dinleyebilirsin.');
    } else {
      t.options = [];
      if (!keepMsg) talkMsg('', 'Soruyu dinle, sonra 🎤 butonuna basıp cevap ver.');
    }
    renderTalk();
    talkSay([it.q]);
  }

  // Doğru cevap: puan, canavar sevinir; TALK_NEXT sn sonra sıradaki soru (updateTalk)
  function talkRight(said) {
    var t = run.talk;
    run.score += C.POINTS_CORRECT || 100;
    S('correct');
    t.mood = 'happy';
    t.next = TALK_NEXT;
    t.reading = 0; t.micWait = false;
    talkMsg('ok', 'Harika! 👏 "' + said + '"');
    renderTalk();
  }

  function talkAdvance() {
    var t = run.talk;
    t.i++;
    t.options = [];
    if (t.i < t.items.length) {
      talkMsg('ok', 'Çok güzel! Sıradaki soru:');
      askTalk(true);
      return;
    }
    t.finished = true;
    closeCardAndUnlock();
  }

  function updateTalk(dt) {
    var t = run.talk;
    if (!t || t.next <= 0) return;
    t.next -= dt;
    if (t.next <= 0) { t.next = 0; talkAdvance(); }
  }

  function talkListen() {
    var t = run && run.talk, me = run;
    if (state !== 'talk' || !t || t.busy || t.next > 0 || t.mode !== 'mic') return;
    if (t.reading) {
      if (!t.micWait) { t.micWait = true; renderTalk(); }
      return;
    }
    t.micWait = false;
    t.busy = true;
    talkMsg('', '🎤 Dinliyorum… Şimdi cevap ver!');
    renderTalk();
    window.Telaffuz.listen().then(function (r) {
      if (run !== me || state !== 'talk') return;
      t.busy = false;
      talkResult(r);
    });
  }

  function talkResult(r) {
    var t = run.talk, it = t.items[t.i];
    if (r.status === 'ok') {
      t.silent = 0;
      var hit = (r.heard || []).slice(0, 5).filter(function (h) { return window.Telaffuz.matchSentence(it.raw, it.x, [h]); })[0];
      if (hit) { talkRight(hit); return; }
      t.wrong++;
      S('wrong');
      t.mood = 'sad';
      if (t.wrong >= TALK_SWAP) {
        if (t.spare.length) {
          t.spare.push(it.raw);
          t.items[t.i] = makeTalk(t.spare.shift());
          talkMsg('bad', 'Bu soru zor geldi. Başka bir soru deneyelim:');
          askTalk(true);
        } else {
          talkMsg('bad', 'Bu soruyu sonra yine deneriz. Devam!');
          t.next = TALK_NEXT;
          renderTalk();
        }
        return;
      }
      var hint = it.say[(t.wrong - 1) % it.say.length];
      talkMsg('bad', 'Duyduğum: "' + r.heard[0] + '". Şöyle diyebilirsin: ' + hint);
      renderTalk();
      talkSay([hint], 0.8);
      return;
    }
    if (r.status === 'denied') {
      t.offer = 'Mikrofon izni yok.';
      talkMsg('bad', 'Mikrofona izin vermen gerekiyor. Tarayıcının izin ayarını açıp tekrar dene.');
    } else if (r.status === 'unsupported') {
      t.offer = 'Bu tarayıcı ses tanımayı desteklemiyor.';
      talkMsg('bad', 'Bu tarayıcıda mikrofonla konuşma çalışmıyor.');
    } else if (r.status === 'network') {
      t.net++;
      if (t.net >= 2) t.offer = 'Ses tanımaya ulaşılamıyor.';
      talkMsg('bad', 'İnternete ulaşılamadı. Tekrar dene.');
    } else if (r.status === 'aborted') {
      talkMsg('', 'Hazır olunca 🎤 butonuna bas.');
    } else {
      t.silent++;
      if (t.silent >= SPEECH_SILENT) t.offer = 'Sesin duyulamıyor.';
      talkMsg('bad', 'Seni duyamadım. Mikrofona yakın ve yüksek sesle söyle.');
    }
    renderTalk();
  }

  function talkFallback() {
    var t = run && run.talk;
    if (state !== 'talk' || !t || !t.offer || t.busy || t.next > 0) return;
    t.mode = 'listen';
    t.skipped = true;
    askTalk(false);
  }

  function talkPick(i) {
    var t = run && run.talk;
    if (state !== 'talk' || !t || t.mode !== 'listen' || t.next > 0 || t.options[i] == null) return;
    var it = t.items[t.i];
    if (it.say.indexOf(t.options[i]) >= 0) { talkRight(t.options[i]); return; }
    S('wrong');
    askTalk(true);
    t.mood = 'sad';
    talkMsg('bad', 'Olmadı. Soruyu bir daha dinle.');
    renderTalk();
  }

  // 🔊 Tekrar dinle: soruyu okur
  function talkHear() {
    var t = run && run.talk;
    if (state !== 'talk' || !t || t.busy || t.next > 0) return;
    talkSay([t.items[t.i].q]);
  }

  // Seçeneğin yanındaki 🔊: seçeneği okur
  function talkSayOption(i) {
    var t = run && run.talk;
    if (state !== 'talk' || !t || t.mode !== 'listen' || t.next > 0 || t.options[i] == null) return;
    talkSay([t.options[i]]);
  }

  function openFlag() {
    devamYaz(run.phases);
    if (speechOn()) startSpeech();
    else unlockSchool();
  }

  function unlockSchool() {
    run.allFound = true;
    run.hintTimer = 0;
    if (run.world.flag) run.world.flag.open = true;
    openFeedback();
  }

  // ---------- Öneri ve istek ----------
  // Bütün aşamalar bitince, bayraktan önce açılır. Yalnız internetteki sitede (öneri sunucuya gider).
  var FB_MAX_SENTENCES = 5;
  function feedbackOn() { return !!(window.Bulut && window.Bulut.enabled && currentStudent); }

  function openFeedback() {
    if (!feedbackOn() || state !== 'playing' || run.feedbackShown) return;
    run.feedbackShown = true;
    state = 'feedback';
    inputReset();
    UI.showFeedback({ color: run.color });
  }

  function closeFeedback() {
    if (state !== 'feedback' || !run) return;
    inputReset();
    if (run.world.player) run.world.player.invuln = Math.max(run.world.player.invuln, 1);
    UI.blurActive();
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);
    pushHUD();
  }

  function countSentences(t) {
    return String(t).split(/[.!?…]+/).filter(function (s) { return /[0-9A-Za-zÇĞİÖŞÜçğıöşü]/.test(s); }).length;
  }

  function sendFeedback(text) {
    if (state !== 'feedback' || !run) return;
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (t.replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '').length < 3) {
      UI.showFeedbackError('Önce isteğini ya da şikâyetini yaz. Yazmak istemiyorsan "Geç"e bas.');
      return;
    }
    if (countSentences(t) > FB_MAX_SENTENCES) {
      UI.showFeedbackError('En fazla ' + FB_MAX_SENTENCES + ' cümle yazabilirsin. Lütfen kısalt.');
      return;
    }
    window.Bulut.feedback(currentStudent, gradeData().grade, run.level.id, t);
    closeFeedback();
    var p = run.world.player;
    if (p && hasFn(run.world, 'addPopup')) run.world.addPopup(p.x + p.w / 2, p.y - 24, 'Teşekkürler! 💌', '#FFE066');
  }

  // ---------- Oyun içi olaylar ----------
  function isWrongLocked(b) {
    var now = bgTime;
    for (var i = run.wrongLock.length - 1; i >= 0; i--) {
      if (run.wrongLock[i].until <= now) run.wrongLock.splice(i, 1);
      else if (run.wrongLock[i].bubble === b) return true;
    }
    return false;
  }

  // ara: kelimenin son harfinden önceki harf (Harfleri topla); puan ve seri kelime başına bir kez sayılır
  function markRight(b, ara) {
    run.resolved.push(b);
    try { b.markCorrect(); } catch (e) { err('bubble.markCorrect() hata verdi.', e); }
    S('correct');
    if (ara) { run.hintTimer = 0; hayvan('dogru'); return; }
    run.score += C.POINTS_CORRECT || 100;
    run.hintTimer = 0;
    var n = (run.streak || 0) + 1; // bu doğruyla art arda doğru sayısı (streakLife sıfırlamadan önce)
    if (window.Efekt && window.Efekt.dogru) window.Efekt.dogru(run.world, b.cx, b.cy, n);
    hayvan('dogru');
    streakLife();
  }

  // Art arda STREAK_LIFE doğru cevap (eşleştirme, boşluk, cümle kelimesi) +1 can; can lives0'ı aşmaz.
  // Seri her ödülde sıfırlanır (can doluysa da); yanlış cevap sıfırlar (markWrong). Bonus, sarmaşık, telaffuz saymaz.
  function streakLife() {
    run.streak = (run.streak || 0) + 1;
    if (run.streak < (C.STREAK_LIFE || 5)) return;
    run.streak = 0;
    if (run.lives >= lives0(run.level)) return;
    run.lives++;
    run.lifeGained = (run.lifeGained || 0) + 1;
    S('grow');
    var p = run.world && run.world.player;
    if (p && hasFn(run.world, 'addPopup')) run.world.addPopup(p.x + p.w / 2, p.y - 46, '+1 ❤️', '#FF8FB1');
  }

  function markWrong(b, hint) {
    run.streak = 0;
    try { b.flashWrong(); } catch (e) { err('bubble.flashWrong() hata verdi.', e); }
    if (window.Efekt && window.Efekt.yanlis) window.Efekt.yanlis(run.world, b.cx, b.cy);
    hayvan('yanlis');
    // Güvenlik: aynı balona bekleme süresi boyunca tekrar ceza verme.
    run.wrongLock.push({ bubble: b, until: bgTime + (C.WRONG_COOLDOWN || 1.5) });
    S('wrong');
    run.errors++;
    if (run.devamVar) window.SaveData.setDevam(run.level.id, { e: run.errors }); // çıkıp dönünce yanlış silinmesin
    run.hintText = hint;
    run.hintTimer = 2;
    run.lives--;
    shrinkPlayer();
    if (run.lives <= 0) { gameOver('lives'); return; }
    // Evcil hayvan bölümde bir kez, ilk yanlıştan sonra bu sorunun doğru balonunu gösterir
    if (run.world.hayvan && !run.yardim) run.yardim = { key: soruKey(), bitti: false, gokte: false };
  }

  // ---------- Evcil hayvan (js/hayvan.js; yalnız 4. sınıf) ----------
  function hayvan(fn, arg) {
    if (!run.world.hayvan || !hasFn(window.Hayvan, fn)) return;
    try { window.Hayvan[fn](run.world, arg); } catch (e) { err('Hayvan.' + fn + '() hata verdi.', e); }
  }

  // Şu anki sorunun anahtarı: aşama + soru sırası (Cümle Kurma'da kelime sırası da)
  function soruKey() {
    return run.phase + '|' + (run.phase === 0 ? run.qIndex : run.phase === 1 ? run.fIndex : run.sIndex + ':' + run.built);
  }

  // Şu anki sorunun doğru balonu (oyuncuya en yakını) ya da null
  function dogruBalon() {
    var q = run.phase === 0 ? run.targets[run.qIndex] : run.phase === 1 ? run.fillQs[run.fIndex] : run.sentences[run.sIndex];
    if (!q) return null;
    var want = run.phase === 0 ? q.en : run.phase === 1 ? q.a : q.tokens[run.built];
    var p = run.world.player, best = null, bd = Infinity;
    run.assign.forEach(function (a) {
      var b = a.bubble;
      if (b.state !== 'idle' || run.resolved.indexOf(b) >= 0) return;
      if ((run.phase === 2 ? a.token : a.word && a.word.en) !== want) return;
      var d = p ? Math.abs(b.cx - p.x - p.w / 2) + Math.abs(b.cy - p.y) : 0;
      if (d < bd) { bd = d; best = b; }
    });
    return best;
  }

  // Yardım soru değişince biter. Tırmanırken, gökyüzünde ve sarmaşığın tepesinde askıdadır; inince sürer.
  function updateYardim() {
    var y = run.yardim, p = run.world.player;
    if (!y || y.bitti || !p) return;
    var b = run.speech || run.allFound || soruKey() !== y.key ? null : dogruBalon();
    if (!b) { y.bitti = true; hayvan('goster', null); return; }
    if (p.onGround) y.gokte = p.y + p.h <= (run.world.baseRow || 0) * (C.TILE || 36); // zıplarken değişmez
    hayvan('goster', p.climbing || y.gokte || vineActive() ? null : b);
  }

  function handleBubble(b) {
    if (b.vine) { handleVine(b); return; }
    if (b.bonus) { handleBonus(b); return; }
    var e = entryOf(b);
    if (!e) return;

    if (run.phase === 0) {
      var target = run.targets[run.qIndex];
      if (!target || !e.word) return;
      if (e.word.en === target.en) {
        markRight(b);
        run.learned.push(target);
        noteWord(target, true);
        run.qIndex++;
        if (run.qIndex >= run.targets.length) { S('speak', target.en, 'en-US'); phaseDone(0); return; }
        askCurrent();
        if (run.dir === 'dinle') { // cevabın okunması kesilmesin: cevap, sonra yeni soru
          run.oku = 0;
          S('speakSeq', [{ text: target.en, lang: 'en-US', rate: 0.9 }, { text: run.targets[run.qIndex].en, lang: 'en-US', rate: 0.8 }]);
        } else S('speak', target.en, 'en-US');
      } else {
        noteWord(target, false);
        markWrong(b, 'Doğrusu: ' + (run.dir === 'en2tr' ? target.tr : target.en));
      }
    } else if (run.phase === 1) {
      var q = run.fillQs[run.fIndex];
      if (!q || !e.word) return;
      if (e.word.en === q.a) {
        markRight(b);
        S('speak', q.s.replace('___', q.a), 'en-US');
        run.learned.push({ en: q.s.replace('___', q.a), tr: q.tr });
        noteWord(q.word, true);
        run.fIndex++;
        if (run.fIndex >= run.fillQs.length) phaseDone(1);
      } else {
        noteWord(q.word, false);
        markWrong(b, 'Doğrusu: ' + q.a);
      }
    } else {
      var sent = run.sentences[run.sIndex];
      if (!sent) return;
      var expected = sent.tokens[run.built];
      if (e.token === expected) {
        markRight(b, sent.harf && run.built + 1 < sent.tokens.length);
        run.built++;
        if (run.built >= sent.tokens.length) {
          S('speak', sent.harf ? sent.en : sent.tokens.join(' ') + sent.punct, 'en-US');
          if (!sent.harf) run.learned.push({ en: sent.en, tr: sent.tr });
          else {
            if (run.learned.indexOf(sent.word) < 0) run.learned.push(sent.word);
            noteWord(sent.word, true);
          }
          run.sIndex++;
          if (run.sIndex >= run.sentences.length) {
            phaseDone(2);
          } else {
            run.noticeText = run.sentences[run.sIndex].harf ? '👏 Harika! Sıradaki kelime' : sent.harf ? '👏 ' + sent.en + '! Şimdi cümle kur' : '👏 Harika! Sıradaki cümle';
            run.noticeTimer = 1.6;
            setupSentence();
          }
        } else {
          S('speak', expected, 'en-US');
        }
      } else {
        if (sent.harf) noteWord(sent.word, false);
        markWrong(b, (sent.harf ? 'Sıradaki harf: ' : 'Sıradaki kelime: ') + expected);
      }
    }
  }

  function loseLife(sound) {
    run.lives--;
    S(sound || 'hurt');
    shrinkPlayer();
    if (run.lives <= 0) { gameOver('lives'); return false; }
    return true;
  }

  function gameOver(reason) {
    run.lives = Math.max(0, run.lives);
    state = 'gameOver';
    inputReset();
    if (hasFn(window.SaveData, 'recordAttempt')) window.SaveData.recordAttempt(run.level.id, false, run.errors - run.raporlu, run.falls);
    if (run.devamVar) window.SaveData.setDevam(run.level.id, { e: run.errors, r: run.errors }); // rapora iki kez yazılmasın
    var d = devamKaydi(run.level);
    syncNow();
    S('lose');
    UI.showGameOver({ reason: reason, color: run.color, devam: d ? devamAdi(d.p, true) : '' });
  }

  function winLevel() {
    state = 'levelEnd';
    inputReset();
    var pps = C.POINTS_PER_SECOND || 5;
    var timeBonus = run.timeLimit > 0 ? Math.max(0, Math.ceil(run.timeLeft)) * pps : 0;
    run.score += timeBonus;
    var timeOk = run.timeLimit <= 0 || run.timeLeft > 0;
    var stars = (run.errors === 0 && timeOk) ? 3 : (run.errors <= 1 ? 2 : 1);

    var eskiYildiz = dolapVar() && !isOgretmen && hasFn(window.Kiyafet, 'yeniler') ? dolapYildiz(loadSave()) : null;
    // unlockTo: zor bölümde açılacak bölüm; null: unlocked artmaz (ünitenin zor bölümü yıldızla açılır); yoksa id + 1
    api('SaveData', 'setLevelResult', [run.level.id, stars, run.score, run.level.unlockTo]);
    if (run.speech) api('SaveData', 'setSpeech', [run.level.id, run.speech.skipped ? 1 : 2]);
    if (run.talk && run.talk.finished && hasFn(window.SaveData, 'setTalk')) window.SaveData.setTalk(run.level.id, run.talk.skipped ? 1 : 2);
    if (hasFn(window.SaveData, 'recordAttempt')) window.SaveData.recordAttempt(run.level.id, true, run.errors - run.raporlu, run.falls);
    if (devamKaydi(run.level)) window.SaveData.setDevam(run.level.id, null);
    syncNow();
    save = loadSave();
    var yeni = eskiYildiz === null ? [] : (api('Kiyafet', 'yeniler', [eskiYildiz, dolapYildiz(save)]) || []);
    S('win');
    for (var si = 0; si < stars; si++) S('star', si);

    var levels = window.LEVELS || [];
    var nextLv = levels[run.index + 1];
    var hasNext = isOpen(nextLv);
    var best = save.best ? (save.best[run.level.id] != null ? save.best[run.level.id] : save.best[String(run.level.id)]) : null;
    var fx = !!(window.Efekt && window.Efekt.aktif && window.Efekt.aktif(run.world)); // 4. sınıf ve efektler açık
    if (fx && window.Efekt.kutla) window.Efekt.kutla(stars);

    UI.showLevelEnd({
      stars: stars,
      score: run.score,
      timeBonus: timeBonus,
      bonusPoints: run.bonusPoints,
      flagPoints: run.flagPoints,
      best: best != null ? best : null,
      words: run.learned.slice(),
      hasNext: hasNext,
      color: run.color,
      fx: fx,
      yeni: yeni.map(function (e) { return { en: e.en, tr: e.tr }; })
    });
  }

  var pausedFrom = 'playing'; // duraklatılan durum: playing | fight
  function pause() {
    if (state !== 'playing' && state !== 'fight') return;
    pausedFrom = state;
    state = 'paused';
    inputReset();
    UI.showPause();
  }

  function resume() {
    if (state === 'paused' && pausedFrom === 'fight') {
      inputReset();
      UI.showScreen(null);
      state = 'fight';
      UI.setFightMode(true, arena);
      UI.setPlaying(true);
      return;
    }
    if (state !== 'paused' || !run) return;
    inputReset();
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);
    pushHUD();
  }

  function pushHUD() {
    if (!run) return;
    var t, progress = '';
    if (run.phase === 0) progress = run.qIndex + '/' + run.targets.length;
    else if (run.phase === 1) progress = run.fIndex + '/' + run.fillQs.length;
    else {
      var simdi = run.sentences[run.sIndex], harfN = run.sentences.filter(function (x) { return x.harf; }).length;
      var cumleN = run.sentences.length - harfN;
      progress = !run.sentences.length ? '✓' : simdi && simdi.harf ? 'Kelime ' + (run.sIndex + 1) + '/' + harfN : 'Cümle ' + Math.min(run.sIndex - harfN + 1, cumleN) + '/' + cumleN;
    }

    if (vineActive()) progress = run.vine.i + '/' + run.vine.words.length;
    if (vineActive() && run.hintTimer <= 0 && run.noticeTimer <= 0) {
      var vw = run.vine.words[run.vine.i];
      t = { key: 'v:' + run.vine.i, kind: 'ask', label: '🌿 Bul:', word: vw.tr, emoji: vw.emoji || '',
            say: vw.tr, sayLang: 'tr-TR' };
    } else if (run.allFound && !vineActive()) {
      t = { key: 'flag', kind: 'flag', text: 'Bayrağa zıpla, okula gir! 🚩🏫' };
    } else if (run.hintTimer > 0) {
      t = { key: 'hint:' + run.phase + ':' + run.errors + ':' + (run.hintId || 0), kind: 'hint', text: run.hintText };
    } else if (run.noticeTimer > 0) {
      t = { key: 'notice:' + run.phase + ':' + run.noticeText, kind: 'flag', text: run.noticeText };
    } else if (run.phase === 0) {
      var w = run.targets[run.qIndex];
      if (!w) t = null;
      else if (run.dir === 'tr2en') {
        t = { key: 'q:' + run.qIndex + ':tr2en', kind: 'ask', label: 'Bul:', word: w.tr, emoji: w.emoji || '',
              say: w.tr, sayLang: 'tr-TR' };
      } else if (run.dir === 'resim') {
        t = { key: 'q:' + run.qIndex + ':resim', kind: 'ask', resim: true, label: 'Resimdeki ne?', word: '', emoji: w.emoji };
      } else if (run.dir === 'dinle') {
        t = { key: 'q:' + run.qIndex + ':dinle', kind: 'ask', label: 'Dinle ve bul:', word: '', sub: 'Dokun, yine dinle', say: w.en, sayLang: 'en-US' };
      } else {
        t = { key: 'q:' + run.qIndex + ':en2tr', kind: 'ask', label: 'Find:', word: w.en, sub: '→ Türkçesi?', emoji: w.emoji || '',
              say: w.en, sayLang: 'en-US' };
      }
      if (t && w.review) t.sub = (t.sub ? t.sub + ' · ' : '') + '🔁 Tekrar'; // önceki bölümden yanlış kelime
    } else if (run.phase === 1) {
      var q = run.fillQs[run.fIndex];
      t = q ? { key: 'f:' + run.fIndex, kind: 'ask', label: 'Boşluğu doldur:', word: q.s.replace('___', '_____'), sub: q.tr,
            say: q.s.replace('___', '...'), sayLang: 'en-US' } : null;
    } else {
      var s = run.sentences[run.sIndex];
      if (s && s.harf) {
        t = { key: 's:' + run.sIndex + ':' + run.built, kind: 'ask', label: 'Harfleri topla:', emoji: s.word.emoji || '', sub: s.tr,
              word: s.tokens.map(function (h, i) { return i < run.built ? h : '_'; }).join(' '), say: s.tr, sayLang: 'tr-TR' };
      } else if (s) {
        var parts = s.tokens.map(function (tok, i) { return i < run.built ? tok : '___'; });
        t = { key: 's:' + run.sIndex + ':' + run.built, kind: 'ask', label: 'Cümle kur:', word: parts.join(' ') + s.punct, sub: s.tr,
              say: s.tr, sayLang: 'tr-TR' };
      } else t = null;
    }
    UI.updateHUD({
      lives: run.lives,
      maxLives: lives0(run.level),
      score: run.score,
      time: run.timeLimit > 0 ? run.timeLeft : null,
      progress: progress,
      stage: 'Aşama ' + (run.talk ? run.phases + 2 : run.speech ? run.phases + 1 : run.phase + 1) + '/' + (run.phases + (speechOn() ? 1 : 0) + (talkOn() ? 1 : 0)) + ' · ' +
        (run.talk ? 'Konuşma' : run.speech ? 'Telaffuz' : vineActive() ? 'Sarmaşık' :
          run.phase === 2 && run.sentences[run.sIndex] && run.sentences[run.sIndex].harf ? 'Harfleri Topla' : PHASE_NAMES[run.phase] || ''),
      target: t
    });
  }

  // Okula giriş sahnesinde dokunmatik butonlar okulu örtmesin
  function showTouchButtons(on) {
    var el = document.getElementById('touch-controls');
    if (el) el.style.visibility = on ? '' : 'hidden';
  }

  // ---------- Yenilikler kartı (data/yenilikler.js) ----------
  // Öğrenci bölüme girince, görmediği yenilik varsa oyun durur ve kart açılır (en çok NEWS_MAX).
  // Tamam en yeni id'yi öğrencinin (ya da Öğretmen'in) anahtarına yazar; daha yenisi eklenene kadar ona açılmaz.
  var NEWS_MAX = 4;
  function newsKey() {
    return currentStudent ? 'kelimeKosusu.yenilik.' + gradeData().grade + '.' + currentStudent : null;
  }
  function newsList() {
    var g = gradeData().grade, list = Array.isArray(window.YENILIKLER) ? window.YENILIKLER : [];
    return list.filter(function (n) {
      return n && isFinite(n.id) && n.metin && (!Array.isArray(n.sinif) || n.sinif.indexOf(g) >= 0);
    }).slice().sort(function (a, b) { return b.id - a.id; });
  }
  function unseenNews() {
    var key = newsKey(), seen = 0;
    if (!key) return [];
    try { seen = parseInt(window.localStorage.getItem(key), 10) || 0; } catch (e) { seen = 0; }
    return newsList().filter(function (n) { return n.id > seen; }).slice(0, NEWS_MAX);
  }
  function openNews() {
    if (state !== 'playing' || !run || !hasFn(UI, 'showNews')) return;
    var items = unseenNews();
    if (!items.length) return;
    state = 'news';
    run.newsTime = 0;
    inputReset();
    UI.showNews({ items: items.map(function (n) { return n.metin; }), color: run.color });
  }
  function closeNews() {
    if (state !== 'news' || !run) return;
    var top = newsList()[0], key = newsKey();
    if (top && key) { try { window.localStorage.setItem(key, String(top.id)); } catch (e) { /* bellekte kalmaz */ } }
    inputReset();
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);
    pushHUD();
  }

  // ---------- Müzeyyen Hoca: ipucu kartı ----------
  // Kart açıkken oyun ve süre durur. İpucu cevabı doğrudan söylemez; can ve puan değişmez.
  function letterHint(text) {
    var parts = String(text).split(' ');
    var n = parts.join('').length;
    return '"' + text.charAt(0) + '" ile başlıyor, ' + n + ' harfli' + (parts.length > 1 ? ', ' + parts.length + ' kelimeden oluşuyor' : '') + '.';
  }

  function teacherCard() {
    var tips = run.theme.tips || [];
    if (run.tipIndex == null) run.tipIndex = Math.floor(Math.random() * Math.max(1, tips.length));
    else run.tipIndex++;
    var tip = tips.length ? tips[run.tipIndex % tips.length] : null;
    var d = { title: 'Müzeyyen Hoca', color: run.color, tip: tip, unit: run.theme.titleEn };
    var w;
    if (run.allFound) {
      d.hint = 'Harikasın! Bütün soruları bitirdin. Şimdi bayrağa zıpla ve okula gir.';
    } else if (run.phase === 0) {
      w = run.targets[run.qIndex];
      if (w && run.dir === 'resim') {
        d.hint = 'Resimdeki kelimenin İngilizcesi ' + letterHint(w.en);
      } else if (w && run.dir === 'dinle') {
        d.hint = 'Duyduğun kelimenin Türkçesi "' + w.tr + '". ' + letterHint(w.en);
      } else if (w && run.dir === 'tr2en') {
        d.hint = '"' + w.tr + '" kelimesinin İngilizcesi ' + letterHint(w.en);
      } else if (w) {
        d.hint = '"' + w.en + '" kelimesinin Türkçesi ' + letterHint(w.tr);
      }
    } else if (run.phase === 1) {
      var q = run.fillQs[run.fIndex];
      w = q && q.word;
      d.hint = w ? 'Boşluğa gelecek kelime ' + letterHint(w.en) + ' Türkçe cümleyi de oku: ' + q.tr : '';
    } else {
      var s = run.sentences[run.sIndex];
      if (s && s.harf) {
        d.hint = run.built === 0 ? '"' + s.tr + '" kelimesinin İngilizcesi ' + letterHint(s.en)
          : '"' + s.tr + '" kelimesinin İngilizcesi "' + s.en.slice(-1) + '" ile bitiyor, ' + (s.tokens.length - run.built) + ' harf kaldı.';
      } else if (s) {
        d.hint = run.built === 0
          ? 'Cümle ' + s.tokens.length + ' kelimeden oluşuyor. İlk kelime "' + s.tokens[0].charAt(0) + '" harfiyle başlıyor; büyük harfli balonu ara.'
          : 'Sıradaki kelime "' + s.tokens[run.built].charAt(0) + '" harfiyle başlıyor, ' + s.tokens[run.built].length + ' harfli.';
      }
    }
    return d;
  }

  function openTeacher(t) {
    if (state !== 'playing' || !run || run.world.entering) return;
    t.armed = false;
    t.still = 0;
    state = 'teacher';
    run.teacherTime = 0;
    inputReset();
    var d = teacherCard();
    S('collect');
    UI.showTeacher(d);
    if (d.tip && d.tip.en) S('speak', d.tip.en, 'en-US'); // İngilizce bilgi cümlesi sesli okunur
  }

  function closeTeacher() {
    if (state !== 'teacher' || !run) return;
    inputReset();
    if (run.world.player) run.world.player.invuln = Math.max(run.world.player.invuln, 1); // karttan çıkınca hazırlıksız yakalanmasın
    UI.showScreen(null);
    UI.showHUD(true, run.color);
    state = 'playing';
    UI.setPlaying(true);
    pushHUD();
  }

  // Öğrenci hocanın bulutuna çıkıp kısa süre durunca açılır; inip yeniden çıkınca yine açılır.
  function checkTeachers() {
    var list = run.world.teachers || [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (t.touched && t.armed && t.still > 0.3) { openTeacher(t); return; }
    }
  }

  // Ekranda Müzeyyen Hoca'ya dokunma / tıklama
  function tapTeacher(x, y) {
    if (state !== 'playing' || !run) return;
    var p = hasFn(window.Engine, 'toLogical') ? window.Engine.toLogical(x, y) : null;
    if (!p) return;
    var w = run.world, wx = p.x + w.camera.x, wy = p.y + w.camera.y;
    (w.teachers || []).some(function (t) {
      if (wx < t.x - 14 || wx > t.x + t.w + 14 || wy < t.y - 34 || wy > t.y + t.h) return false;
      openTeacher(t);
      return true;
    });
  }

  // ---------- Döngü ----------
  function updatePlaying(dt) {
    if (inputFlag('pausePressed')) { pause(); return; }

    var world = run.world;

    // Okula giriş sahnesi: süre, hasar ve girdi durur
    if (world.entering) {
      var done = world.updateEntering(dt);
      pushHUD();
      if (done) { showTouchButtons(true); winLevel(); }
      return;
    }

    world.update(dt);
    if (world.gateClosed) { world.gateClosed = false; S('gate'); } // geçilen kapı arkadan kapandı
    var p = world.player;

    if (run.speech && !run.speech.finished) {
      // Kart açılana dek süre durur; oyuncu yere basınca açılır
      run.speech.wait -= dt;
      if (run.speech.wait <= 0 && p && p.onGround && !p.hurt && !p.fellOut) { openSpeech(); return; }
    } else if (run.timeLimit > 0) {
      var secBefore = Math.ceil(run.timeLeft);
      run.timeLeft -= dt;
      if (run.timeLeft > 0 && run.timeLeft <= 10 && Math.ceil(run.timeLeft) !== secBefore) S('tick');
      if (run.timeLeft <= 0) {
        run.timeLeft = 0;
        pushHUD();
        gameOver('time');
        return;
      }
    }
    if (run.hintTimer > 0) run.hintTimer = Math.max(0, run.hintTimer - dt);

    if (p) {
      if (p.jumped) { p.jumped = false; S('jump'); }
      if (p.brickBroken) { p.brickBroken = false; S('brick'); }
      if (p.stomped) { p.stomped = false; S('stomp'); }
      if (p.crumbled) { p.crumbled = false; S('crumble'); }
      if (p.landed) { p.landed = false; S('land'); }
      if (p.grew) { p.grew = false; S('grow'); world.addPopup(p.x + p.w / 2, p.y - 20, 'Büyüdün!', '#9CF07A'); }
      if (p.starsGot) {
        var sp = p.starsGot * (C.POINTS_STAR || 10);
        p.starsGot = 0;
        run.score += sp;
        run.bonusPoints += sp;
        S('collect');
      }
      if (p.hurt) {
        p.hurt = false;
        if (!loseLife()) { pushHUD(); return; }
      }
      if (p.fellOut) {
        p.fellOut = false;
        run.falls = (run.falls || 0) + 1; // öğretmen raporu (recordAttempt)
        if (!loseLife('fall')) { pushHUD(); return; }
        // ~RESPAWN_BACK oyun saniyesi önceki güvenli yerden devam; uygun kayıt yoksa spawn
        world.respawnPlayer(hasFn(world, 'safeSpot') ? world.safeSpot(C.RESPAWN_BACK || 10) : null);
      }
      if (world.checkpointHit) { world.checkpointHit = null; S('collect'); } // kontrol noktası açıldı (spawn ilerledi)
    }

    if (run.noticeTimer > 0) run.noticeTimer = Math.max(0, run.noticeTimer - dt);
    vineEvents();

    checkTeachers();
    if (state !== 'playing') return;

    // Seçim: balona ALTINDAN zıplayıp kafayla vurmak (bilgisayar + dokunmatik).
    // Bütün aşamalar bitince yalnızca bonus balonları seçilebilir.
    {
      var b = hasFn(world, 'touchingBubble') ? world.touchingBubble() : null;
      var bumped = !!b;
      // Koşarak zıplayıp balonun içinden geçti: bölümde en çok 2 kez ipucu
      var fb = world.fastBubble;
      if (fb && fb !== run.fastBubbleLast && (run.fastHints || 0) < 2 && !run.allFound && !run.speech && run.noticeTimer <= 0) {
        run.fastHints = (run.fastHints || 0) + 1;
        run.noticeText = '🐢 Kelimeye vurmak için altında dur, sonra zıpla!';
        run.noticeTimer = 2.5;
      }
      if (fb) run.fastBubbleLast = fb;
      if (b && (run.allFound || run.speech) && !b.bonus) b = null;
      if (b && run.resolved.indexOf(b) < 0 && !isWrongLocked(b)) {
        if (bumped && p) p.vy = Math.max(p.vy, 40); // kafa vurunca hafifçe sekme
        handleBubble(b);
        if (state !== 'playing') { pushHUD(); return; }
      }
    }

    if (run.allFound && p && world.flag && world.flag.open) {
      var onFlag = hasFn(window.Engine, 'overlaps') ? window.Engine.overlaps(p, world.flag) : false;
      var touching = onFlag;
      if (!touching && world.school) touching = window.Engine.overlaps(p, world.school.door);
      if (touching) {
        if (onFlag && hasFn(world, 'flagPoints')) {
          run.flagPoints = world.flagPoints();
          run.score += run.flagPoints;
          world.addPopup(world.flag.x + 10, p.y - 24, '+' + run.flagPoints);
          S('flag');
        }
        if (hasFn(world, 'startEntering') && world.startEntering(onFlag)) { showTouchButtons(false); S('school'); }
        else winLevel();
        pushHUD();
        return;
      }
    }

    updateYardim();
    updateDinle(dt);
    pushHUD();
  }

  function updateBackground(dt) {
    if (!bgWorld) return;
    var range = Math.max(0, (bgWorld.pixelWidth || 0) - (C.WIDTH || 960));
    bgWorld.camera.x = range * (0.5 - 0.5 * Math.cos(bgTime * 0.06));
    bgWorld.camera.y = hasFn(bgWorld, 'maxCameraY') ? bgWorld.maxCameraY() : 0;
  }

  // Duruma göre arka plan müziği. Aynı parça istenirse Music kesmeden sürdürür.
  function syncMusic() {
    var M = window.Music;
    if (!M) return;
    if (state === 'fight' || state === 'fightIntro') {
      if (arena === 'sokak') M.play(M.trackFor(3), 1.1);
      else if (arena === 'kardes') M.play(kardesMuzik(), 1);
      else M.play(M.trackFor(fightLevel || 0), window.Fight && window.Fight.state && window.Fight.state.m.hp <= 30 ? 1.2 : 1);
    } else if (state === 'fightEnd') {
      M.play(null);
    } else if ((state === 'playing' || state === 'teacher' || state === 'feedback' || state === 'news') && run) {
      var hurry = run.timeLimit > 0 && run.timeLeft <= 30;
      var own = run.level && run.level.music;
      var hasOwn = own && (typeof M.has === 'function' ? M.has(own) : (M.tracks || []).indexOf(own) >= 0);
      if (hasOwn) {
        // 4. sınıf: yoğunluk aşamayla artar (okula koşarken 3); hız kalan süreyle kademeli artar
        var dens = run.allFound ? 3 : Math.max(0, Math.min(2, run.phase || 0));
        var sp = 1, lim = run.timeLimit, left = run.timeLeft;
        if (lim > 0) sp = left <= 30 ? 1.25 : left / lim <= 0.25 ? 1.15 : left / lim <= 0.5 ? 1.08 : 1;
        M.play(own, sp, dens);
      } else {
        M.play(M.trackFor(Math.floor(run.index / 2)), hurry ? 1.2 : 1);
      }
    } else if (state === 'paused' || state === 'speech' || state === 'talk' || state === 'levelEnd' || state === 'gameOver' || state === 'boot') {
      M.play(null);
    } else {
      M.play('menu');
    }
  }

  function update(dt) {
    try {
      syncMusic();
      bgTime += dt;
      trackPlayTime(dt);
      if (state === 'fight') {
        updateFight(dt);
      } else if (state === 'playing' && run) {
        updatePlaying(dt);
      } else if (state === 'paused') {
        if (inputFlag('pausePressed')) resume();
      } else if (state === 'levelEnd') {
        if (window.Efekt && window.Efekt.tick) window.Efekt.tick(dt, run && run.world); // havai fişek (world.update çağrılmaz)
      } else if (state === 'talk' && run) {
        updateTalk(dt);
      } else if (state === 'teacher' && run) {
        run.teacherTime += dt;
        if (run.teacherTime > 0.5 && (inputFlag('pausePressed') || inputFlag('jumpPressed'))) closeTeacher();
      } else if (state === 'fightIntro') {
        introTime += dt;
        if (introTime > 0.5 && (inputFlag('pausePressed') || inputFlag('jumpPressed'))) beginFight();
      } else if (state === 'news' && run) {
        run.newsTime += dt;
        if (run.newsTime > 0.5 && (inputFlag('pausePressed') || inputFlag('jumpPressed'))) closeNews();
      } else if (state === 'devamSor') {
        if (inputFlag('pausePressed')) showMap();
        else updateBackground(dt);
      } else if (state === 'dolap') {
        if (inputFlag('pausePressed')) closeDolap();
        else updateBackground(dt);
      } else if (state === 'menu' || state === 'map' || state === 'settings' || state === 'login' || state === 'report' || state === 'fightSelect') {
        updateBackground(dt);
      }
    } catch (e) {
      frameErrors++;
      if (frameErrors <= 5) console.error(TAG + ' update() içinde hata:', e);
    }
  }

  function drawGradient(ctx, color) {
    var W = C.WIDTH || 960, H = C.HEIGHT || 540;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7cc8ff');
    g.addColorStop(1, color || '#d9f1ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function render(ctx) {
    ctx = ctx || (window.Engine && window.Engine.ctx);
    if (!ctx) return;
    try {
      if (state === 'fight' || state === 'fightIntro' || state === 'fightEnd' || (state === 'paused' && pausedFrom === 'fight')) {
        api(arena === 'sokak' ? 'Sokak' : arena === 'kardes' ? 'Kardes' : 'Fight', 'draw', [ctx]);
        return;
      }
      if (run && run.world && (state === 'playing' || state === 'teacher' || state === 'news' || state === 'speech' || state === 'talk' || state === 'feedback' || state === 'paused' || state === 'levelEnd' || state === 'gameOver')) {
        run.world.draw(ctx, run.color);
      } else if (bgWorld) {
        var t0 = (window.THEMES || [])[0];
        bgWorld.draw(ctx, (t0 && t0.color) || DEFAULT_COLOR);
      } else {
        drawGradient(ctx, '#bfe6ff');
      }
      if (state === 'dolap') api('UI', 'drawDolap', [bgTime]);
    } catch (e) {
      frameErrors++;
      if (frameErrors <= 5) console.error(TAG + ' render() içinde hata:', e);
      try { drawGradient(ctx, '#bfe6ff'); } catch (e2) { /* yok say */ }
    }
  }

  // ---------- Kelime Canavarı (4. sınıf, js/fight.js) ----------
  // Seviyeler Fight.LEVELS; n. seviye ilk n ünitenin cümle ve kelimelerini kullanır. Sonuç kayitta `canavar` alanında.
  var fightLevel = null;
  // fight durumlarını üç oyun paylaşır: 'fight' Kelime Canavarı (js/fight.js), 'sokak' Sokak Kahramanı (js/sokak.js), 'kardes' Kayıp Kardeş (js/kardes.js)
  var arena = 'fight';
  // devam: yenilince Sokak Kahramanı ulaşılan kısımdan sürer (giden can yıldıza sayılır)
  // Kayıp Kardeş: yenilince son fenerden (kontrol noktası) sürer; altın, iksir, halka ve öğrenilenler kontrol kaydındadır
  function arenaYeniden(devam) {
    if (arena === 'kardes') {
      var ks = window.Kardes && window.Kardes.state, ko = null;
      if (devam && ks && kardesSonuc === 'lose') ko = { kontrol: ks.kontrol || null, olum: (ks.olum || 0) + 1, yanlis: ks.yanlis || 0 };
      startKardes(kardesBolum, false, ko);
      return;
    }
    if (arena !== 'sokak') { startFight(fightLevel); return; }
    var f = window.Sokak.state, o = null;
    if (devam && f && f.over === 'lose') o = { kisim: f.kisim, kayip: f.kayip + f.p.maxLives - Math.max(0, f.p.lives), para: f.para, learned: f.learned };
    startSokak(false, o);
  }
  function fightGoal(i) { return (C.FIGHT_GOAL || 5) + i * (C.FIGHT_GOAL_STEP || 0); }
  // Önceki seviye geçildiyse açık; Öğretmen'de hepsi açık
  function fightOpen(i, kayit) {
    if (!window.Fight || !window.Fight.LEVELS[i]) return false;
    return i === 0 || isOgretmen || ((kayit || loadSave()).canavar || {})[String(i)] > 0;
  }
  function fightAvailable() { return !!(gradeData().teacher && window.Fight && currentStudent); }

  function openFightSelect() {
    if (!fightAvailable()) return;
    if (timeLeftToday() <= 0) { timeUp(); return; }
    state = 'fightSelect';
    secimArena = 'fight';
    run = null;
    var kayit = loadSave(), themes = window.THEMES || [];
    UI.showFightSelect(window.Fight.LEVELS.map(function (l, i) {
      return { title: l.ad, titleEn: l.en, color: (themes[i % themes.length] || {}).color, goal: fightGoal(i),
               stars: (kayit.canavar || {})[String(i + 1)] || 0, locked: !fightOpen(i, kayit) };
    }));
  }

  // intro: önce oyunu anlatan kart (seviye seçiminden girince); dövüş kart kapanınca başlar
  function startFight(i, intro) {
    var themes = window.THEMES || [], theme = themes[i % themes.length];
    if (!theme || !fightAvailable() || !fightOpen(i)) { showMap(); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }
    // Cümleler: önce bu ünitenin hepsi, kalanı önceki ünitelerden; kurulma sırası karışık, tekrar yok
    function sents(t) {
      return shuffle((((window.SENTENCES || {})[t.id] || {}).build || []).map(parseSentence)
        .filter(function (s) { return s && s.tokens.length >= 2 && s.tokens.length <= 6; }));
    }
    var goal = fightGoal(i), older = [], words = [];
    themes.slice(0, i + 1).forEach(function (t, n) {
      words = words.concat(t.words);
      if (n < i) older = older.concat(sents(t));
    });
    var list = shuffle(sents(theme).concat(shuffle(older)).slice(0, goal));
    fightLevel = i;
    arena = 'fight';
    run = null;
    window.Fight.start({
      level: i,
      goal: goal,
      sentences: list,
      words: uniqueWords(words).map(function (w) { return w.en; }),
      lives: isOgretmen ? Infinity : (C.FIGHT_LIVES || 15),
      name: displayName(currentStudent),
      color: theme.color
    });
    inputReset();
    UI.showScreen(null);
    UI.showHUD(false);
    if (intro && hasFn(UI, 'showFightIntro')) {
      state = 'fightIntro';
      introTime = 0;
      UI.showFightIntro({ level: i + 1, goal: goal, lives: window.Fight.state.p.lives, color: theme.color });
      return;
    }
    beginFight();
  }

  // Sokak Kahramanı: tek bölüm, 4 kısım; biten kısım ve yıldız kayıtta `sokak` alanında
  var SOKAK_RENK = '#34A853';
  function startSokak(intro, devam) {
    if (!fightAvailable() || !window.Sokak) { showMap(); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }
    arena = 'sokak';
    run = null;
    var o = { lives: isOgretmen ? Infinity : (C.FIGHT_LIVES || 15), name: displayName(currentStudent) };
    for (var k in devam || {}) o[k] = devam[k];
    window.Sokak.start(o);
    UI.showHUD(false);
    if (!intro) { beginFight(); return; }
    inputReset();
    state = 'fightIntro';
    introTime = 0;
    UI.showFightIntro({ sokak: true, lives: window.Sokak.state.p.lives, color: SOKAK_RENK });
  }

  // ---------- Kayıp Kardeş (4. sınıf, js/kardes.js) ----------
  // 6 bölüm; bölüm -> yıldız kayıtta `kardes` alanında (1 tabanlı anahtar). window.Kardes yoksa düğme gizli, her şey atlanır.
  var kardesBolum = 0;
  var kardesSonuc = null; // son bölümün sonucu: 'win' | 'lose' (Tekrar Dene fenerden yalnız yenilince sürer)
  var secimArena = 'fight'; // screen-fightsel hangi oyunun seçimi: 'fight' | 'kardes'
  function kardesVar() { return fightAvailable() && !!(window.Kardes && window.Kardes.BOLUMLER && window.Kardes.BOLUMLER.length); }
  function kardesRenk(i) { var b = kardesVar() && window.Kardes.BOLUMLER[i]; return (b && b.renk) || '#7E57C2'; }
  function kardesMuzik() {
    var M = window.Music, h = (window.KARDES_HARITA || [])[kardesBolum], ad = h && h.muzik;
    return ad && M && (typeof M.has !== 'function' || M.has(ad)) ? ad : M ? M.trackFor(kardesBolum || 0) : null;
  }
  // 1. bölüm açık; n. bölüm önceki geçildiyse; Öğretmen'de hepsi açık
  function kardesAcik(i, kayit) {
    if (!kardesVar() || !window.Kardes.BOLUMLER[i]) return false;
    return i === 0 || isOgretmen || ((kayit || loadSave()).kardes || {})[String(i)] > 0;
  }
  function openKardesSelect() {
    if (!kardesVar()) { showMap(); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }
    state = 'fightSelect';
    secimArena = 'kardes';
    run = null;
    var kayit = loadSave();
    UI.showFightSelect(window.Kardes.BOLUMLER.map(function (b, i) {
      var n = b.uniteSayisi || 0;
      return { title: b.ad, titleEn: b.en, color: b.renk, goal: 0, alt: (b.en || '') + (n ? ' · ' + n + ' ünite' : ''),
               stars: (kayit.kardes || {})[String(i + 1)] || 0, locked: !kardesAcik(i, kayit) };
    }), { baslik: '🏰 Kayıp Kardeş', aciklama: 'Bir bölümü geçince sonraki açılır. Kardeşin Minik\'i Sus Kralı\'ndan kurtar!', kardes: true });
  }
  // intro: önce anlatım kartı; devam: { kontrol, olum, yanlis } (yenilince son fenerden)
  function startKardes(i, intro, devam) {
    i = i || 0;
    if (!kardesVar() || !kardesAcik(i)) { showMap(); return; }
    if (timeLeftToday() <= 0) { timeUp(); return; }
    arena = 'kardes';
    kardesBolum = i;
    kardesSonuc = null;
    run = null;
    var o = { bolum: i, lives: isOgretmen ? Infinity : 100, name: displayName(currentStudent) };
    for (var k in devam || {}) o[k] = devam[k];
    window.Kardes.start(o);
    inputReset();
    UI.showScreen(null);
    UI.showHUD(false);
    if (!intro || !hasFn(UI, 'showFightIntro')) { beginFight(); return; }
    state = 'fightIntro';
    introTime = 0;
    var b = window.Kardes.BOLUMLER[i] || {};
    UI.showFightIntro({ kardes: true, bolum: i + 1, ad: b.ad, color: kardesRenk(i) });
  }
  function kardesYildiz(f) {
    var olum = isOgretmen ? 0 : (f.olum || 0), yanlis = f.yanlis || 0;
    return olum === 0 && yanlis <= 2 ? 3 : olum <= 1 && yanlis <= 6 ? 2 : 1;
  }
  function endKardes(result) {
    var f = window.Kardes.state || {}, i = kardesBolum, renk = kardesRenk(i);
    kardesSonuc = result === 'win' ? 'win' : 'lose';
    state = 'fightEnd';
    inputReset();
    UI.setFightMode(false);
    flushPlayTime();
    if (result !== 'win') { syncNow(); UI.showGameOver({ reason: 'kardes', color: renk, kontrol: !!(f.kontrol && f.kontrol.fener >= 0) }); return; }
    var stars = kardesYildiz(f), learned = (f.learned || []).slice();
    if (hasFn(window.SaveData, 'setKardes')) window.SaveData.setKardes(i + 1, stars);
    syncNow();
    for (var si = 0; si < stars; si++) S('star', si);
    var son = i >= window.Kardes.BOLUMLER.length - 1;
    UI.showLevelEnd({
      title: f.kurtarildi ? 'Minik\'i kurtardın! 🎉' : i + 1 + '. bölüm geçildi! 🏰',
      stars: stars,
      score: (f.altin || 0) * 5 + learned.length * 50,
      words: learned,
      hasNext: !son && kardesAcik(i + 1),
      color: renk
    });
  }
  // Kardes.update'e giden girdi (kickPressed = büyü)
  function kardesGirdi(I) {
    return { left: !!I.left, right: !!I.right, jump: !!I.jump, jumpPressed: !!I.jumpPressed, down: !!I.down, downPressed: !!I.downPressed,
             punchPressed: !!I.punchPressed, kickPressed: !!I.kickPressed, hpPressed: !!I.hpPressed, mpPressed: !!I.mpPressed, ringPressed: !!I.ringPressed };
  }
  // Canvas'a dokunma: Kayıp Kardeş'te soru kartı, HUD şişesi ve halkası
  function tapKardes(x, y) {
    if (state !== 'fight' || arena !== 'kardes' || !window.Kardes || !hasFn(window.Kardes, 'tap')) return;
    var p = hasFn(window.Engine, 'toLogical') ? window.Engine.toLogical(x, y) : null;
    if (p) window.Kardes.tap(p.x, p.y);
  }

  var introTime = 0;
  function beginFight() {
    inputReset();
    UI.showScreen(null);
    state = 'fight';
    UI.setFightMode(true, arena);
    UI.setPlaying(true);
  }

  var FIGHT_SOUNDS = { hit: 'stomp', smash: 'brick', thud: 'land', hurt: 'hurt', wrong: 'wrong', early: 'wrong', kick: 'stomp', right: 'correct', down: 'brick', coin: 'collect', heart: 'grow', throw: 'shoot', windup: 'tick', jump: 'jump', land: 'land' };
  // Kayıp Kardeş olayı -> ses (say, gate, win, lose ortak dalda)
  var KARDES_SOUNDS = { jump: 'jump', land: 'land', punch: 'stomp', hit: 'stomp', backhit: 'brick', hurt: 'hurt', coin: 'collect', chest: 'correct', key: 'grow', buy: 'collect',
                        right: 'correct', wrong: 'wrong', spell: 'shoot', hide: 'tick', fire: 'hurt', checkpoint: 'collect', down: 'brick', click: 'click' };
  function updateFight(dt) {
    if (inputFlag('pausePressed')) { pause(); return; }
    var I = window.Input || {};
    var kd = arena === 'kardes';
    if (kd && !window.Kardes) { showMap(); return; }
    var A = kd ? window.Kardes : arena === 'sokak' ? window.Sokak : window.Fight;
    var r = A.update(dt, kd ? kardesGirdi(I) : { left: !!I.left, right: !!I.right, jump: !!I.jump, jumpPressed: !!I.jumpPressed, punchPressed: !!I.punchPressed, kickPressed: !!I.kickPressed });
    A.takeEvents().forEach(function (e) {
      if (kd && KARDES_SOUNDS[e.type]) S(KARDES_SOUNDS[e.type]);
      else if (kd && e.type === 'ogren') return; // öğrenilen kelime Kardes.state.learned içindedir
      else if (FIGHT_SOUNDS[e.type]) S(FIGHT_SOUNDS[e.type]);
      else if (e.type === 'kisim') { if (hasFn(window.SaveData, 'setSokak')) window.SaveData.setSokak(e.data, 0); S('gate'); }
      else if (e.type === 'gate') S('gate');
      else if (e.type === 'say') S('speak', e.data, 'en-US', 0.85);
      else if (e.type === 'collect') { S('correct'); S('speak', e.data, 'en-US'); }
      else if (e.type === 'sentence') { S('gate'); S('speak', e.data, 'en-US'); }
      else if (e.type === 'win') S('win');
      else if (e.type === 'lose') S('lose');
    });
    if (r) endFight(r);
  }

  // Dövüşte giden ve kalan can; sınırsız canda ikisi de 0 sayılır (yıldız ve puan bozulmasın)
  function gidenCan(p) { return p.maxLives === Infinity ? 0 : p.maxLives - p.lives; }
  function kalanCan(p) { return p.maxLives === Infinity ? 0 : p.lives; }

  function endFight(result) {
    if (arena === 'sokak') { endSokak(result); return; }
    if (arena === 'kardes') { endKardes(result); return; }
    var f = window.Fight.state, theme = (window.THEMES || [])[fightLevel] || {};
    state = 'fightEnd';
    inputReset();
    UI.setFightMode(false);
    flushPlayTime();
    if (result === 'win') {
      var lost = gidenCan(f.p);
      var stars = lost <= 3 ? 3 : lost <= 8 ? 2 : 1;
      if (hasFn(window.SaveData, 'setFight')) window.SaveData.setFight(fightLevel + 1, stars);
      syncNow();
      for (var si = 0; si < stars; si++) S('star', si);
      UI.showLevelEnd({
        title: fightOpen(fightLevel + 1) ? 'Seviye ' + (fightLevel + 1) + ' geçildi! 🏆' : 'Bütün canavarları yendin! 🏆',
        stars: stars,
        score: f.learned.length * 100 + kalanCan(f.p) * 20,
        words: f.learned.slice(),
        hasNext: fightOpen(fightLevel + 1),
        color: theme.color
      });
    } else {
      UI.showGameOver({ reason: 'fight', color: theme.color });
    }
  }

  function endSokak(result) {
    var f = window.Sokak.state;
    state = 'fightEnd';
    inputReset();
    UI.setFightMode(false);
    flushPlayTime();
    if (result !== 'win') { syncNow(); UI.showGameOver({ reason: 'sokak', color: SOKAK_RENK, kisim: window.Sokak.KISIM[f.kisim].ad }); return; }
    var lost = f.kayip + gidenCan(f.p), stars = lost <= 5 ? 3 : lost <= 12 ? 2 : 1;
    if (hasFn(window.SaveData, 'setSokak')) window.SaveData.setSokak(4, stars);
    syncNow();
    for (var si = 0; si < stars; si++) S('star', si);
    UI.showLevelEnd({ title: 'Sokağın kahramanısın! 🥋', stars: stars, score: f.para * 10 + kalanCan(f.p) * 20, words: f.learned.slice(), hasNext: false, color: SOKAK_RENK });
  }

  // ---------- Öğretmen girişi ----------
  // Şifre yalnız sunucudadır (OGRETMEN_PASSWORD); internet olmadan bu giriş yapılmaz.
  function ogretmenLogin(pw) {
    if (!window.Bulut || !window.Bulut.enabled) { UI.showLoginError('student', 'Öğretmen girişi yalnız internetteki sitede yapılır.'); return; }
    if (!String(pw || '')) { UI.showLoginError('student', 'Lütfen şifreyi yaz.'); return; }
    var g = loginGrade;
    UI.setLoginBusy(true, 'student');
    window.Bulut.ogretmen(pw).then(function (r) {
      UI.setLoginBusy(false, 'student');
      if (state !== 'login' || UI.currentScreen !== 'student' || loginGrade !== g) return;
      if (r.status === 200) enterOgretmen(g);
      else if (r.status === 401) UI.showLoginError('student', 'Şifre yanlış.');
      else if (r.status === 429) UI.showLoginError('student', 'Çok fazla yanlış deneme. 10 dakika sonra yeniden dene.');
      else if (r.status === 503) UI.showLoginError('student', 'Sunucu ayarı eksik: veritabanı ya da Öğretmen şifresi tanımlı değil.');
      else UI.showLoginError('student', 'İnternetteki sunucuya ulaşılamadı. Bağlantıyı denetleyip tekrar dene.');
    });
  }

  var DEVICE_MSG = '📱 Bu adla zaten 2 farklı cihazdan girilmiş. Bir ad en fazla 2 cihazdan oynanabilir. ' +
    'Yeni cihazdan girmen gerekiyorsa öğretmenine söyle.';
  var NAMES_MSG = '📱 Bu cihazdan zaten 2 farklı adla girilmiş. Bir cihazdan en fazla 2 öğrenci oynayabilir. ' +
    'Kendi adınla girmen gerekiyorsa öğretmenine söyle.';

  function enterStudent(name, g) {
    kiyafetSec({}); // önceki öğrencinin eşyası kalmasın; showMap kendi seçimini yükler
    currentStudent = name;
    isOgretmen = false;
    dayWarned = false;
    playAcc = 0;
    if (window.Grades) window.Grades.set(g);
    if (hasFn(window.SaveData, 'setUser')) window.SaveData.setUser(name, g);
    if (hasFn(window.SaveData, 'markLogin')) window.SaveData.markLogin();
    showMap();
    syncNow();
  }

  function enterOgretmen(g) {
    kiyafetSec({});
    var name = window.Birlestir.OGRETMEN_NAME;
    currentStudent = name;
    isOgretmen = true;
    playAcc = 0;
    if (window.Grades) window.Grades.set(g);
    if (hasFn(window.SaveData, 'setUser')) window.SaveData.setUser(name, g);
    if (hasFn(window.SaveData, 'markLogin')) window.SaveData.markLogin();
    showMap();
  }

  // ---------- UI işleyicileri ----------
  var handlers = {
    onFeedbackSend: function (text) { sendFeedback(text); },
    onFeedbackSkip: function () { closeFeedback(); },
    onPlay: function () { showMap(); },
    onStudentLoginOpen: function (g) {
      loginGrade = g === 4 ? 4 : 5;
      state = 'login';
      run = null;
      UI.showLogin('student', { grade: loginGrade, label: gradeData(loginGrade).label, open: gradeData(loginGrade).openLogin, byNumber: gradeData(loginGrade).byNumber, count: gradeData(loginGrade).students.length });
    },
    onAdminLoginOpen: function () { state = 'login'; run = null; UI.showLogin('admin'); },
    onLoginBack: function () { showMenu(); },
    onStudentLogin: function (input, pw) {
      if (window.Birlestir && window.Birlestir.isOgretmen(input)) { ogretmenLogin(pw); return; } // her sınıfın girişinden
      if (!String(input || '').trim()) { UI.showLoginError('student', gradeData(loginGrade).byNumber ? 'Lütfen numaranı yaz.' : 'Lütfen adını yaz.'); return; }
      if (gradeData(loginGrade).openLogin && normName(input).replace(/[^A-ZÇĞÖŞÜ]/g, '').length < 2) {
        UI.showLoginError('student', 'Lütfen adını harflerle yaz.');
        return;
      }
      var name = findStudent(input, loginGrade);
      if (!name && gradeData(loginGrade).byNumber) {
        UI.showLoginError('student', '"' + String(input).trim() + '" numaralı bir ' + gradeData(loginGrade).label + ' öğrencisi yok. Numaranı öğretmenine sor.');
        return;
      }
      if (!name) {
        UI.showLoginError('student', '"' + String(input).trim() + '" adında kayıtlı bir ' + gradeData(loginGrade).label + ' öğrencisi yok. Adını doğru yazdığından emin ol ya da öğretmenine sor.');
        return;
      }
      if (playedToday(name, loginGrade) >= dailyLimit()) { UI.showLoginError('student', LIMIT_MSG); return; }
      if (!window.Bulut || !window.Bulut.enabled || !hasFn(window.Bulut, 'login')) { enterStudent(name, loginGrade); return; }
      // Cihaz sınırı: her ad en çok 2 cihazdan girer. Sunucuya ulaşılamazsa giriş olur; kayıt eşitlemede denetlenir.
      var g = loginGrade;
      UI.setLoginBusy(true, 'student');
      window.Bulut.login(name, g).then(function (r) {
        UI.setLoginBusy(false, 'student');
        if (state !== 'login' || UI.currentScreen !== 'student' || loginGrade !== g) return;
        if (r.status === 403) UI.showLoginError('student', r.error === 'ad-sinir' ? NAMES_MSG : DEVICE_MSG);
        else enterStudent(name, g);
      });
    },
    onAdminLogin: function (pw) {
      // Şifre yalnız sunucudadır: internet olmadan rapor açılmaz
      if (!window.Bulut || !window.Bulut.enabled) { UI.showLoginError('admin', 'Öğretmen girişi yalnız internetteki sitede yapılır.'); return; }
      if (!String(pw || '')) { UI.showLoginError('admin', 'Şifre yanlış.'); return; }
      UI.setLoginBusy(true);
      window.Bulut.report(pw).then(function (r) {
        UI.setLoginBusy(false);
        if (state !== 'login' || UI.currentScreen !== 'admin') return;
        if (r.status === 200 && r.records) { cloudResult(r, pw); showReport(); }
        else if (r.status === 401) UI.showLoginError('admin', 'Şifre yanlış.');
        else if (r.status === 429) UI.showLoginError('admin', 'Çok fazla yanlış deneme. 10 dakika sonra yeniden dene.');
        else if (r.status === 503) UI.showLoginError('admin', 'Sunucu ayarı eksik: veritabanı ya da öğretmen şifresi tanımlı değil.');
        else UI.showLoginError('admin', 'İnternetteki sunucuya ulaşılamadı. Bağlantıyı denetleyip tekrar dene.');
      });
    },
    onReportBack: function () { cloud = { state: 'none', pw: '', records: null, time: null }; showMenu(); },
    onReportRefresh: function () { refreshReport(); },
    onResetAll: function () {
      if (cloud.state !== 'ok') { UI.showReportNote('⚠ Toplu sıfırlama yalnız internetteki kayda bağlıyken yapılır.'); return; }
      var all = [];
      [5, 4].forEach(function (g) { studentList(g).forEach(function (n) { all.push({ name: n, grade: g }); }); });
      window.Bulut.resetAll(cloud.pw, all).then(function (r) {
        if (state !== 'report') return;
        if (r.status === 200) refreshReport();
        else UI.showReportNote('⚠ Sıfırlanamadı. Yenile\'ye basıp tekrar dene.');
      });
    },
    onClearDevices: function (name, g) {
      if (cloud.state !== 'ok') { UI.showReportNote('⚠ Cihazlar yalnız internetteki kayda bağlıyken silinir.'); return; }
      window.Bulut.clearDevices(name, g, cloud.pw).then(function (r) {
        if (state !== 'report') return;
        if (r.status === 200) refreshReport();
        else UI.showReportNote('⚠ Cihazlar silinemedi. Yenile\'ye basıp tekrar dene.');
      });
    },
    onResetStudent: function (name, g) {
      if (cloud.state === 'down') { UI.showReportNote('⚠ İnternete ulaşılamadı, sıfırlanmadı. Yenile\'ye basıp tekrar dene.'); return; }
      if (cloud.state === 'ok' && isListed(name, g)) {
        window.Bulut.reset(name, g, cloud.pw).then(function (r) {
          if (state !== 'report') return;
          if (r.status === 200) refreshReport();
          else UI.showReportNote('⚠ Sıfırlanamadı. Yenile\'ye basıp tekrar dene.');
        });
        return;
      }
      // Listede olmayan (kendi adını yazıp girmiş) öğrencinin kaydı tümüyle silinir
      if (isListed(name, g)) window.SaveData.resetUser(name, g);
      else window.SaveData.removeUser(name, g);
      showReport();
    },
    onOpenSettings: function () { openSettings(); },
    onCloseSettings: function () { showMenu(); },
    onMapBack: function () { logout(); },
    onSelectLevel: function (i) {
      var lv = (window.LEVELS || [])[i];
      if (!isOpen(lv)) return; // kilitli
      openDevam(i); // yarım kaldıysa sorar, yoksa başlatır
    },
    onSpeechHear: function () { speechHear(false); },
    onSpeechSlow: function () { speechHear(true); },
    onSpeechMic: function () { speechListen(); },
    onSpeechFallback: function () { speechFallback(); },
    onSpeechPick: function (i) { speechPick(i); },
    onTalkHear: function () { talkHear(); },
    onTalkMic: function () { talkListen(); },
    onTalkFallback: function () { talkFallback(); },
    onTalkPick: function (i) { talkPick(i); },
    onTalkSay: function (i) { talkSayOption(i); },
    onTeacherClose: function () { closeTeacher(); },
    onNewsClose: function () { closeNews(); },
    onPause: function () { pause(); },
    onResume: function () { resume(); },
    onRestart: function () {
      if (state === 'paused' && pausedFrom === 'fight') { arenaYeniden(); return; }
      if (run) startLevel(run.index);
    },
    onRetry: function () {
      if (state === 'fightEnd') { arenaYeniden(true); return; }
      if (run) startLevel(run.index, devamKaydi(run.level));
    },
    onBastan: function () { if (state === 'gameOver' && run) startLevel(run.index); },
    onDevam: function () { devamSec(true); },
    onDevamBastan: function () { devamSec(false); },
    onDolapOpen: function () { openDolap(); },
    onDolapClose: function () { closeDolap(); },
    onDolapSec: function (id) { dolapSec(id); },
    onSokakOpen: function () { startSokak(true); },
    onKardesOpen: function () { openKardesSelect(); },
    onFightOpen: function () { openFightSelect(); },
    onFightBack: function () { showMap(); },
    onFightStart: function (i) {
      if (state !== 'fightSelect') return;
      if (secimArena === 'kardes') startKardes(i, true); else startFight(i, true);
    },
    onFightIntroClose: function () { if (state === 'fightIntro') beginFight(); },
    onNext: function () {
      if (state === 'fightEnd') { if (arena === 'kardes') startKardes(kardesBolum + 1, true); else startFight(fightLevel + 1); return; }
      if (!run) return;
      var n = run.index + 1;
      if (isOpen((window.LEVELS || [])[n])) openDevam(n); else showMap();
    },
    onToMap: function () { showMap(); },
    onPauseExit: function () { if (state === 'paused') { if (hasFn(UI, 'setFightMode')) UI.setFightMode(false); logout(); } }, // bölüm yarıda bırakılır, öğrenci çıkış yapar
    onSoundToggle: function (on) {
      save.sound = !!on;
      api('SaveData', 'setSound', [!!on]);
      S('setEnabled', !!on);
      UI.updateSettings({ sound: !!on });
    },
    onMusicToggle: function (on) {
      api('Music', 'setEnabled', [!!on]);
      UI.updateSettings({ music: !!on });
    },
    onTouchToggle: function (on) {
      touchEnabled = !!on;
      writeTouchPref(touchEnabled);
      UI.setTouchEnabled(touchEnabled);
      UI.updateSettings({ touch: touchEnabled });
    },
    onReset: function () {
      api('SaveData', 'reset');
      save = loadSave();
      S('setEnabled', save.sound !== false);
      UI.updateSettings({ sound: save.sound !== false });
      if (hasFn(UI, 'showSettingsMessage')) UI.showSettingsMessage('İlerleme sıfırlandı. Yeniden başlamaya hazırsın!');
    }
  };

  // ---------- Açılış ----------
  function boot() {
    if (booted) return;
    booted = true;

    if (!window.UI) {
      console.error(TAG + ' window.UI tanımsız (js/ui.js yüklenmedi). Oyun başlatılamıyor.');
      return;
    }
    var problems = checkContract();
    UI.init(handlers);

    var canvas = document.getElementById('game');
    if (!canvas) err('#game canvas elemanı bulunamadı (index.html).');
    api('Engine', 'init', [canvas]);
    if (canvas) canvas.addEventListener('pointerdown', function (e) { tapTeacher(e.clientX, e.clientY); tapKardes(e.clientX, e.clientY); });

    save = loadSave();
    S('setEnabled', save.sound !== false);

    touchEnabled = readTouchPref();
    UI.setTouchEnabled(touchEnabled);

    showMenu();
    if (problems.length && hasFn(UI, 'showError')) {
      UI.showError('Bazı oyun dosyaları eksik ya da hatalı:\n• ' + problems.slice(0, 6).join('\n• ') +
        (problems.length > 6 ? '\n…' : '') + '\nAyrıntılar için konsola bakın (F12).');
    }

    buildMenuWorld();
    removeOldNumbers();

    // Sekme gizlenince oyunu duraklat.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && (state === 'playing' || state === 'fight')) pause();
      if (document.hidden && (state === 'speech' || state === 'talk')) api('Telaffuz', 'abort');
    });

    // Döngü bir kez başlatılır ve hep çalışır.
    api('Engine', 'start', [update, render]);
  }

  window.Game = {
    boot: boot,
    startLevel: startLevel,
    pause: pause,
    resume: resume,
    closeTeacher: closeTeacher,
    closeNews: closeNews,
    closeFeedback: closeFeedback,
    removeOldNumbers: removeOldNumbers,
    _test: { setupPhase: setupPhase, handleBubble: handleBubble, dogruBalon: dogruBalon, soruKey: soruKey, winLevel: winLevel,startFight: startFight, endFight: endFight, startSokak: startSokak, startKardes: startKardes, openKardesSelect: openKardesSelect, endKardes: endKardes, openFightSelect: openFightSelect, openFlag: openFlag, findAvatar: findAvatar, showReport: showReport, enterStudent: enterStudent, enterOgretmen: enterOgretmen, logout: logout, showMap: showMap, syncNow: syncNow, openDolap: openDolap, closeDolap: closeDolap, dolapSec: dolapSec, timeLeftToday: timeLeftToday, today: today },
    get state() { return state; },
    get run() { return run; }   // test/hata ayıklama için salt okunur
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
