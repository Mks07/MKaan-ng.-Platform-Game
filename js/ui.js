// Kelime Koşusu - DOM arayüzü (window.UI)
// Ekranlar index.html içindeki #screen-* bölümleridir. Oyun mantığı game.js'tedir;
// UI yalnızca gösterir ve buton olaylarını UI.init(handlers) ile verilen işleyicilere iletir.
(function () {
  'use strict';

  var TAG = '[Kelime Koşusu / UI]';
  var SCREEN_IDS = {
    menu: 'screen-menu',
    map: 'screen-map',
    settings: 'screen-settings',
    pause: 'screen-pause',
    news: 'screen-news',
    levelend: 'screen-levelend',
    gameover: 'screen-gameover',
    student: 'screen-student',
    admin: 'screen-admin',
    report: 'screen-report',
    teacher: 'screen-teacher',
    speech: 'screen-speech',
    talk: 'screen-talk',
    feedback: 'screen-feedback',
    fightsel: 'screen-fightsel',
    fightintro: 'screen-fightintro',
    dolap: 'screen-dolap',
    devam: 'screen-devam'
  };
  var lastReport = null; // CSV için son rapor verisi: [{ grade, label, levels, rows }]
  var lastFeedback = []; // raporun öneriler sekmesi: [{ date, name, grade, level, text }]
  var reportGrade = 5;   // raporda açık olan sekme: 5 | 4 | 'fb' (öneriler)
  var loginGrade = 5;    // açık öğrenci girişinin sınıfı

  var handlers = {};
  var touchEnabled = true;
  var playing = false;
  var fighting = false;   // Kelime Canavarı dövüşü: 👊 butonu görünür
  var tekmeli = false;    // Sokak Kahramanı: 🦶 butonu da görünür
  var kardesMod = false;  // Kayıp Kardeş: 🦶 düğmesi ✨ büyü olur, ⬇ düğmesi görünür
  var hudCache = {};
  var currentScreen = null;
  var warned = {};

  function $(id) {
    var el = document.getElementById(id);
    if (!el && !warned[id]) {
      warned[id] = true;
      console.error(TAG + ' index.html içinde #' + id + ' bulunamadı.');
    }
    return el;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    return e;
  }

  // Sound çağrıları: tanımsızsa oyunu bozmadan konsola yazar.
  function snd(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var S = window.Sound;
    if (!S || typeof S[fn] !== 'function') {
      if (!warned['Sound.' + fn]) {
        warned['Sound.' + fn] = true;
        console.error(TAG + ' Sound.' + fn + '() tanımsız (js/audio.js sözleşmeye uymuyor ya da yüklenmedi).');
      }
      return;
    }
    try { return S[fn].apply(S, args); } catch (e) { console.error(TAG + ' Sound.' + fn + '() hata verdi:', e); }
  }

  function fire(name) {
    var args = Array.prototype.slice.call(arguments, 1);
    var h = handlers[name];
    if (typeof h !== 'function') {
      console.error(TAG + ' "' + name + '" işleyicisi tanımlı değil (UI.init ile verilmeli).');
      return;
    }
    try { h.apply(null, args); } catch (e) { console.error(TAG + ' "' + name + '" işleyicisi hata verdi:', e); }
  }

  function bind(id, handlerName) {
    var b = $(id);
    if (!b) return;
    b.addEventListener('click', function (e) {
      e.preventDefault();
      fire(handlerName);
    });
  }

  function findTheme(id) {
    var list = window.THEMES || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function starsText(container, n, total) {
    for (var i = 0; i < total; i++) {
      container.appendChild(el('span', i < n ? 'on' : 'off', '★'));
    }
  }

  // ---------- Genel ----------
  function setupGlobalListeners() {
    // Her kullanıcı etkileşiminde ses bağlamını aç (ilk tıklama dahil).
    var unlock = function () { snd('unlock'); };
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('keydown', unlock, true);

    // Tüm arayüz butonlarında tık sesi (dokunmatik oyun butonları ve 🔊 hariç).
    document.addEventListener('click', function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest('button') : null;
      if (!btn || btn.disabled) return;
      if (btn.classList.contains('touch-btn') && btn.id !== 'btn-pause') return;
      if (btn.classList.contains('speak-btn')) return;
      snd('click');
    }, true);

    // Sağ tık menüsü, metin seçimi ve sürükleme kapalı.
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('selectstart', function (e) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return; // yazı kutularında seçime izin ver
      e.preventDefault();
    });
    document.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // iOS çift dokunmayla yakınlaştırma / iki parmak hareketlerini engelle.
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  }

  function init(h) {
    handlers = h || {};
    setupGlobalListeners();

    [5, 4].forEach(function (g) {
      var mb = $('menu-student' + g);
      if (mb) mb.addEventListener('click', function (e) { e.preventDefault(); fire('onStudentLoginOpen', g); });
      var tab = $('report-tab' + g);
      if (tab) tab.addEventListener('click', function (e) { e.preventDefault(); reportGrade = g; renderReport(); });
    });
    var fbTab = $('report-tabfb');
    if (fbTab) fbTab.addEventListener('click', function (e) { e.preventDefault(); reportGrade = 'fb'; renderReport(); });
    var fbf = $('feedback-form');
    if (fbf) fbf.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('feedback-text');
      fire('onFeedbackSend', t ? t.value : '');
    });
    bind('feedback-skip', 'onFeedbackSkip');
    var fbt = $('feedback-text');
    if (fbt) fbt.addEventListener('input', updateFeedbackCount);
    // Ad yerine "Öğretmen" yazılınca şifre satırı açılır
    var sn = $('student-name');
    if (sn) sn.addEventListener('input', function () {
      var B = window.Birlestir, row = $('student-pass-row');
      if (row) row.classList.toggle('hidden', !(B && B.isOgretmen(sn.value)));
    });
    bind('teacher-close', 'onTeacherClose');
    bind('speech-hear', 'onSpeechHear');
    bind('speech-slow', 'onSpeechSlow');
    // HUD hedef kutusuna dokununca hedef sesli okunur (yalnız say alanı olan hedefte; ses kapalıysa sessiz)
    var ht = $('hud-target');
    if (ht) ht.addEventListener('click', function (e) {
      e.preventDefault();
      if (hudTarget && hudTarget.say) snd('speak', hudTarget.say, hudTarget.sayLang || 'en-US');
    });
    bind('speech-mic', 'onSpeechMic');
    bind('speech-nomic', 'onSpeechFallback');
    bind('speech-map', 'onToMap');
    bind('talk-hear', 'onTalkHear');
    bind('talk-mic', 'onTalkMic');
    bind('talk-nomic', 'onTalkFallback');
    bind('talk-map', 'onToMap');
    var to = $('talk-options');
    if (to) to.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null;
      var say = t ? t.closest('[data-say]') : null, pick = t ? t.closest('[data-pick]') : null;
      if (say) fire('onTalkSay', +say.getAttribute('data-say'));
      else if (pick) fire('onTalkPick', +pick.getAttribute('data-pick'));
    });
    var so = $('speech-options');
    if (so) so.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-pick]') : null;
      if (b) fire('onSpeechPick', +b.getAttribute('data-pick'));
    });
    bind('menu-admin', 'onAdminLoginOpen');
    bind('student-back', 'onLoginBack');
    bind('admin-back', 'onLoginBack');
    bind('report-back', 'onReportBack');
    bind('report-refresh', 'onReportRefresh');
    var ra = $('report-reset-all');
    if (ra) ra.addEventListener('click', function (e) {
      e.preventDefault();
      var ok = false;
      try {
        ok = window.confirm('İKİ SINIFTAKİ BÜTÜN öğrencilerin ilerlemesi bütün cihazlarda silinecek. Önce Excel (CSV) raporunu indirmeniz önerilir. Devam edilsin mi?') &&
          window.confirm('Son onay: Bu işlem GERİ ALINAMAZ. Herkes sıfırdan başlasın mı?');
      } catch (er) { ok = false; }
      if (ok) fire('onResetAll');
    });
    bind('menu-settings', 'onOpenSettings');
    bind('news-close', 'onNewsClose');

    var sf = $('student-form');
    if (sf) sf.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('student-name'), pw = $('student-pass');
      fire('onStudentLogin', inp ? inp.value : '', pw ? pw.value : '');
    });
    var af = $('admin-form');
    if (af) af.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('admin-pass');
      fire('onAdminLogin', inp ? inp.value : '');
    });
    var csv = $('report-csv');
    if (csv) csv.addEventListener('click', function (e) { e.preventDefault(); downloadCSV(); });
    var rt = $('report-table');
    if (rt) rt.addEventListener('click', function (e) {
      var dv = e.target && e.target.closest ? e.target.closest('[data-devclear]') : null;
      if (dv) {
        var okDev = false;
        try { okDev = window.confirm((dv.getAttribute('data-label') || '') + ' öğrencisinin kayıtlı cihazları silinecek ve adı o cihazlardan çıkarılacak; ilerlemesi silinmez. Yeniden girebilir. Emin misiniz?'); } catch (er) { okDev = false; }
        if (okDev) fire('onClearDevices', dv.getAttribute('data-devclear'), reportGrade);
        return;
      }
      var b = e.target && e.target.closest ? e.target.closest('[data-reset]') : null;
      if (!b) return;
      var name = b.getAttribute('data-reset');
      var gone = b.hasAttribute('data-remove');
      var ok = false;
      try { ok = window.confirm((b.getAttribute('data-label') || name) + ' öğrencisinin tüm ilerlemesi (yıldızlar, açılan bölümler, istatistikler) silinecek' + (gone ? ' ve adı rapordan kalkacak' : '') + '. Emin misiniz?'); } catch (er) { ok = false; }
      if (ok) fire('onResetStudent', name, reportGrade);
    });
    bind('map-back', 'onMapBack');
    bind('map-fight', 'onFightOpen');
    bind('map-sokak', 'onSokakOpen');
    bind('map-kardes', 'onKardesOpen');
    bind('fightsel-back', 'onFightBack');
    bind('fightintro-back', 'onFightBack');
    bind('fightintro-start', 'onFightIntroClose');
    bind('map-dolap', 'onDolapOpen');
    bind('dolap-back', 'onDolapClose');
    var dl = $('dolap-liste');
    if (dl) dl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.dolap-esya') : null;
      if (b) fire('onDolapSec', b.getAttribute('data-id')); // kilitli de gider: yalnız okunur
    });
    if (dl) dl.addEventListener('scroll', dolapDevam);
    if (window.Ekran) window.Ekran.onChange(dolapDevam);
    var fg = $('fightsel-grid');
    if (fg) fg.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.level-card') : null;
      if (card) fire('onFightStart', parseInt(card.getAttribute('data-index'), 10));
    });
    bind('set-back', 'onCloseSettings');
    bind('pause-resume', 'onResume');
    bind('pause-restart', 'onRestart');
    bind('pause-map', 'onToMap');
    bind('pause-exit', 'onPauseExit');
    bind('end-retry', 'onRetry');
    bind('end-next', 'onNext');
    bind('end-map', 'onToMap');
    bind('over-retry', 'onRetry');
    bind('over-map', 'onToMap');
    bind('over-bastan', 'onBastan');
    bind('devam-et', 'onDevam');
    bind('devam-bastan', 'onDevamBastan');
    bind('devam-map', 'onToMap');
    bind('btn-pause', 'onPause');

    var s = $('set-sound');
    if (s) s.addEventListener('click', function () {
      fire('onSoundToggle', s.getAttribute('aria-pressed') !== 'true');
    });
    var mu = $('set-music');
    if (mu) mu.addEventListener('click', function () {
      fire('onMusicToggle', mu.getAttribute('aria-pressed') !== 'true');
    });
    var t = $('set-touch');
    if (t) t.addEventListener('click', function () {
      fire('onTouchToggle', t.getAttribute('aria-pressed') !== 'true');
    });
    var ef = $('set-efekt');
    if (ef) ef.addEventListener('click', function () {
      var on = ef.getAttribute('aria-pressed') !== 'true';
      try { if (window.Efekt && window.Efekt.ayar) window.Efekt.ayar(on); } catch (e) { /* yok say */ }
      syncEfektToggle();
    });

    var grid = $('map-grid');
    if (grid) grid.addEventListener('click', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.level-card') : null;
      if (!card || card.disabled || card.classList.contains('locked')) return;
      var idx = parseInt(card.getAttribute('data-index'), 10);
      if (!isNaN(idx)) fire('onSelectLevel', idx);
    });
  }

  function showScreen(name) {
    for (var key in SCREEN_IDS) {
      var e = $(SCREEN_IDS[key]);
      if (e) e.classList.toggle('hidden', key !== name);
    }
    currentScreen = name || null;
    // Klavye açılan giriş ekranlarında telefon dik kullanılabilir
    if (window.Ekran) window.Ekran.setUpright(name === 'student' || name === 'admin' || name === 'feedback');
    if (name) {
      var scr = $(SCREEN_IDS[name]);
      if (scr) scr.scrollTop = 0;
    }
  }

  function blurActive() {
    try {
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) {
        document.activeElement.blur();
      }
    } catch (e) { /* yok say */ }
  }

  function showError(msg) {
    var e = $('menu-error');
    if (!e) return;
    e.textContent = msg;
    e.classList.remove('hidden');
  }

  // ---------- Ana menü ----------
  function showMenu() {
    setPlaying(false);
    showHUD(false);
    showScreen('menu');
  }

  // ---------- Yenilikler kartı (bölüme girince; Game.openNews) ----------
  // d = { items: [metin], color }
  function showNews(d) {
    d = d || {};
    setPlaying(false);
    var ul = $('news-list');
    if (ul) {
      ul.innerHTML = '';
      (d.items || []).forEach(function (t) { ul.appendChild(el('li', '', t)); });
    }
    var panel = document.querySelector('#screen-news .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    showScreen('news');
  }

  // ---------- Bölüm haritası ----------
  // ---------- Girişler ----------
  // opts (öğrenci): { grade, label, open, byNumber, count }
  function showLogin(kind, opts) {
    if (kind !== 'admin') {
      opts = opts || { grade: 5, label: '5. Sınıf' };
      var ti = $('student-title'), note = $('student-note');
      if (ti) ti.textContent = '🎒 ' + opts.label + ' Öğrenci Girişi';
      if (note) note.classList.toggle('hidden', !opts.open);
      var lb = $('student-label'), ni = $('student-name');
      if (lb) lb.textContent = opts.byNumber ? 'Numaranı yaz:' : 'Adını yaz:';
      if (ni) {
        ni.placeholder = opts.byNumber ? '1 - ' + opts.count : 'Adın';
        ni.setAttribute('inputmode', opts.byNumber ? 'numeric' : 'text');
        ni.maxLength = opts.byNumber ? 3 : 30;
      }
      loginGrade = opts.grade === 4 ? 4 : 5;
      var pr = $('student-pass-row'), pi = $('student-pass');
      if (pr) pr.classList.add('hidden');
      if (pi) pi.value = '';
      setLoginBusy(false, 'student');
    }
    setPlaying(false);
    showHUD(false);
    var inpId = kind === 'admin' ? 'admin-pass' : 'student-name';
    var inp = $(inpId);
    if (inp) inp.value = '';
    var er = $(kind === 'admin' ? 'admin-error' : 'student-error');
    if (er) er.classList.add('hidden');
    showScreen(kind === 'admin' ? 'admin' : 'student');
    if (inp) setTimeout(function () { try { inp.focus(); } catch (e) { /* yok say */ } }, 50);
  }

  function showLoginError(kind, msg) {
    var er = $(kind === 'admin' ? 'admin-error' : 'student-error');
    if (!er) return;
    er.textContent = msg;
    er.classList.remove('hidden');
    er.classList.remove('shake'); void er.offsetWidth; er.classList.add('shake');
    var inp = $(kind === 'admin' ? 'admin-pass' : 'student-name');
    var row = $('student-pass-row');
    if (kind !== 'admin' && row && !row.classList.contains('hidden')) inp = $('student-pass');
    if (inp) { try { inp.focus(); inp.select(); } catch (e) { /* yok say */ } }
  }

  // ---------- Öğretmen raporu ----------
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function countSay(say, v) { return Object.keys(say || {}).filter(function (k) { return say[k] === v; }).length; }

  // En çok yanlış yapılan kelimeler: "word (3)"; tekrar bekleyen 🔁 işaretli
  function hardWords(y, n) {
    y = y || {};
    return Object.keys(y).sort(function (a, b) { return (y[b].n - y[a].n) || (y[b].k - y[a].k) || a.localeCompare(b); })
      .slice(0, n).map(function (w) { return w + ' (' + y[w].n + ')' + (y[w].k ? ' 🔁' : ''); });
  }

  // Bölüm açık mı: Grades.isOpen (zor bölüm kuralı); yoksa id <= unlocked
  function levelOpen(lv, save) {
    var G = window.Grades;
    if (G && typeof G.isOpen === 'function') return G.isOpen(lv, save);
    return lv.id <= ((save && save.unlocked) || 1);
  }
  function levelLabel(lv) { return lv.label || String(lv.id); }

  // Kelime Canavarı: geçilen seviye ve toplam yıldız
  function countFights(m) { return Object.keys(m || {}).filter(function (k) { return m[k] > 0; }).length; }
  function sumFights(m) { return Object.keys(m || {}).reduce(function (t, k) { return t + (+m[k] || 0); }, 0); }

  function summarize(r, levels) {
    var s = r.data || {};
    var stars = s.stars || {};
    var falls = s.falls || {};
    var done = 0, totalStars = 0, totalBest = 0, totalFalls = 0;
    levels.forEach(function (lv) {
      var st = stars[lv.id] || stars[String(lv.id)] || 0;
      if (st > 0) done++;
      totalStars += st;
      totalFalls += falls[String(lv.id)] || 0;
      totalBest += (s.best && (s.best[lv.id] || s.best[String(lv.id)])) || 0;
    });
    return { done: done, stars: totalStars, score: totalBest, plays: s.plays || 0, wins: s.wins || 0, mistakes: s.mistakes || 0,
             lastPlayed: s.lastPlayed, lastLogin: s.lastLogin, starMap: stars, unlocked: s.unlocked || 1,
             said: countSay(s.say, 2), heard: countSay(s.say, 1),
             talked: countSay(s.konus, 2), listened: countSay(s.konus, 1),
             fights: countFights(s.canavar), fightStars: sumFights(s.canavar),
             sokak: s.sokak || { k: 0, y: 0 },
             kardes: { n: countFights(s.kardes), y: sumFights(s.kardes) },
             falls: totalFalls, fallMap: falls, hard: hardWords(s.yanlis, 5) };
  }

  // groups: [{ grade, label, levels, rows: [{ name, data: SaveData kaydı, listed }] }]
  // feedback: [{ date (ISO), name, grade (etiket), level, text }] en yeni önce
  function showReport(groups, note, feedback) {
    setPlaying(false);
    showHUD(false);
    lastReport = groups || [];
    lastFeedback = feedback || [];
    renderReport();
    showReportNote(note || '');
    showScreen('report');
  }

  function showReportNote(text) {
    var e = $('report-cloud');
    if (e) e.textContent = text;
  }

  // Şifre sunucuda denetlenirken (rapor ya da Öğretmen adıyla giriş)
  function setLoginBusy(on, kind) {
    var b = $(kind === 'student' ? 'student-submit' : 'admin-submit');
    if (!b) return;
    b.disabled = !!on;
    b.textContent = on ? 'Bağlanıyor…' : 'Giriş ▶';
  }

  // Öneriler sekmesi: tarih, öğrenci, sınıf, bölüm, metin
  function renderFeedback() {
    var table = $('report-table');
    if (!table) return;
    table.innerHTML = '';
    var hr = el('tr');
    ['Tarih', 'Öğrenci', 'Sınıf', 'Bölüm', 'Öneri / istek'].forEach(function (h) { hr.appendChild(el('th', null, h)); });
    var thead = el('thead');
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el('tbody');
    lastFeedback.forEach(function (f) {
      var tr = el('tr');
      tr.appendChild(el('td', 'r-date', fmtDate(f.date)));
      tr.appendChild(el('td', 'r-name', f.name || '?'));
      tr.appendChild(el('td', null, f.grade || ''));
      tr.appendChild(el('td', null, f.level ? String(f.level) : '—'));
      tr.appendChild(el('td', 'r-feedback', f.text));
      tbody.appendChild(tr);
    });
    if (!lastFeedback.length) {
      var etr = el('tr'), etd = el('td', null, 'Henüz öneri yok. Öneriler yalnız internetteki siteden gelir.');
      etd.colSpan = 5;
      etr.appendChild(etd);
      tbody.appendChild(etr);
    }
    table.appendChild(tbody);
    var sum = $('report-summary');
    if (sum) sum.textContent = '💬 Öğrenci önerileri · ' + lastFeedback.length + ' öneri (en yeni üstte)';
  }

  // Cihaz sütunu: "📱 1/2" ve cihaz adları; internetteki kayıt yoksa "—"
  function deviceCell(r) {
    var td = el('td', 'r-dev');
    if (!r.devices) { td.textContent = '—'; td.title = 'Cihazlar yalnız internetteki kayıttan görünür.'; return td; }
    var n = r.devices.length, lim = r.deviceLimit || 2;
    td.appendChild(el('span', 'dev-count' + (n >= lim ? ' full' : ''), '📱 ' + n + '/' + lim));
    r.devices.forEach(function (d) {
      var line = el('div', 'dev-name', d.e || 'Bilinmeyen cihaz');
      line.title = 'İlk giriş: ' + fmtDate(d.ilk) + ' · Son: ' + fmtDate(d.son);
      td.appendChild(line);
      // Aynı cihazdan giren öbür öğrenci (cihaz başına en çok 2 ad)
      if (d.others && d.others.length) td.appendChild(el('div', 'dev-others', 'ayrıca: ' + d.others.join(', ')));
    });
    if (n) {
      var b = el('button', 'btn btn-tiny btn-gray', 'Cihazları sil');
      b.type = 'button';
      b.setAttribute('data-devclear', r.name);
      b.setAttribute('data-label', r.label || r.name);
      td.appendChild(b);
    }
    return td;
  }

  function renderReport() {
    if (!lastReport || !lastReport.length) return;
    var group = lastReport[0];
    lastReport.forEach(function (g) {
      if (g.grade === reportGrade) group = g;
      var tab = $('report-tab' + g.grade);
      if (!tab) return;
      tab.textContent = g.label + ' (' + g.rows.length + ')';
      tab.setAttribute('aria-pressed', g.grade === reportGrade ? 'true' : 'false');
    });
    var fbTab = $('report-tabfb');
    if (fbTab) {
      fbTab.textContent = '💬 Öneriler (' + lastFeedback.length + ')';
      fbTab.setAttribute('aria-pressed', reportGrade === 'fb' ? 'true' : 'false');
    }
    if (reportGrade === 'fb') { renderFeedback(); return; }
    var rows = group.rows, levels = group.levels;
    var table = $('report-table');
    if (table) {
      table.innerHTML = '';
      var thead = el('thead');
      var hr = el('tr');
      var heads = ['Öğrenci', 'Bitirdiği bölüm', 'Yıldız', 'Toplam puan', 'Deneme', 'Yanlış', 'Düşme', 'Zorlandığı kelimeler', 'Son oynama', 'Cihaz'];
      if (group.speech) heads.splice(8, 0, 'Telaffuz', 'Konuşma', 'Kelime Canavarı', 'Sokak Kahramanı', 'Kayıp Kardeş');
      heads.forEach(function (h) {
        hr.appendChild(el('th', null, h));
      });
      levels.forEach(function (lv) {
        var th = el('th', 'lv-head' + (lv.hard ? ' lv-hard' : ''), levelLabel(lv));
        th.title = 'Bölüm ' + levelLabel(lv) + ': ' + (lv.name || '');
        hr.appendChild(th);
      });
      hr.appendChild(el('th', null, ''));
      thead.appendChild(hr);
      table.appendChild(thead);

      var tbody = el('tbody');
      var active = 0, sumDone = 0;
      (rows || []).forEach(function (r) {
        var m = summarize(r, levels);
        if (m.plays > 0 || m.lastLogin) active++;
        sumDone += m.done;
        var tr = el('tr', m.plays === 0 && !m.lastLogin ? 'not-played' : null);
        tr.appendChild(el('td', 'r-name', r.label || r.name));
        var doneTd = el('td', 'r-done');
        var bar = el('div', 'bar');
        var fill = el('span');
        fill.style.width = Math.round(100 * m.done / Math.max(1, levels.length)) + '%';
        bar.appendChild(fill);
        doneTd.appendChild(bar);
        doneTd.appendChild(el('span', 'bar-txt', m.done + ' / ' + levels.length));
        tr.appendChild(doneTd);
        tr.appendChild(el('td', null, '★ ' + m.stars + ' / ' + levels.length * 3));
        tr.appendChild(el('td', null, m.score));
        tr.appendChild(el('td', null, m.plays ? (m.plays + ' (' + m.wins + ' başarılı)') : '—'));
        tr.appendChild(el('td', null, m.plays ? m.mistakes : '—'));
        tr.appendChild(el('td', 'r-falls', m.plays ? m.falls : '—'));
        var hw = el('td', 'r-words', m.hard.length ? m.hard.join(', ') : '—');
        hw.title = 'Kelime (toplam yanlış); 🔁 sonraki bölümlerde yeniden sorulacak';
        tr.appendChild(hw);
        if (group.speech) tr.appendChild(el('td', null, m.said + m.heard ? '🎤 ' + m.said + (m.heard ? ' · 🎧 ' + m.heard : '') : '—'));
        if (group.speech) tr.appendChild(el('td', null, m.talked + m.listened ? '🗣 ' + m.talked + (m.listened ? ' · 👂 ' + m.listened : '') : '—'));
        if (group.speech) tr.appendChild(el('td', null, m.fights ? '👊 ' + m.fights + '. seviye · ★ ' + m.fightStars : '—'));
        if (group.speech) tr.appendChild(el('td', null, m.sokak.k ? '🥋 ' + m.sokak.k + '/4' + (m.sokak.y ? ' · ★ ' + m.sokak.y : '') : '—'));
        if (group.speech) tr.appendChild(el('td', null, m.kardes.n ? '🏰 ' + m.kardes.n + '/6 · ★ ' + m.kardes.y : '—'));
        tr.appendChild(el('td', 'r-date', m.plays ? fmtDate(m.lastPlayed) : (m.lastLogin ? 'Giriş: ' + fmtDate(m.lastLogin) : 'Henüz oynamadı')));
        tr.appendChild(deviceCell(r));
        levels.forEach(function (lv) {
          var st = m.starMap[lv.id] || m.starMap[String(lv.id)] || 0;
          var open = levelOpen(lv, { unlocked: m.unlocked, stars: m.starMap });
          var td = el('td', 'lv-cell s' + st + (open ? '' : ' locked'), st ? String(st) : (open ? '·' : ''));
          td.title = 'Bölüm ' + levelLabel(lv) + ': ' + (st ? st + ' yıldız' : (open ? 'açık, bitirilmedi' : 'kilitli'));
          var fl = m.fallMap[String(lv.id)] || 0; // çukura düşme
          if (fl) {
            td.appendChild(el('span', 'lv-fall', '↓' + fl));
            td.title += ', ' + fl + ' kez düştü';
          }
          tr.appendChild(td);
        });
        var act = el('td');
        var rb = el('button', 'btn btn-tiny btn-red', r.listed === false ? 'Sil' : 'Sıfırla');
        rb.type = 'button';
        if (r.listed === false) rb.setAttribute('data-remove', '1');
        rb.setAttribute('data-reset', r.name);
        rb.setAttribute('data-label', r.label || r.name);
        act.appendChild(rb);
        tr.appendChild(act);
        tbody.appendChild(tr);
      });
      if (!rows.length) {
        var etr = el('tr'), etd = el('td', null, 'Bu cihazda henüz ' + group.label + ' öğrencisi giriş yapmadı.');
        etd.colSpan = levels.length + heads.length + 1;
        etr.appendChild(etd);
        tbody.appendChild(etr);
      }
      table.appendChild(tbody);

      var sum = $('report-summary');
      if (sum) {
        var n = (rows || []).length;
        sum.textContent = group.label + ' · Kayıtlı öğrenci: ' + n + ' · Giriş yapmış: ' + active +
          ' · Sınıf ortalaması: ' + (n ? (sumDone / n).toFixed(1) : '0') + ' / ' + levels.length + ' bölüm';
      }
    }
  }

  function downloadCSV() {
    if (!lastReport) return;
    // İki sınıf tek dosyada; bölüm sütunları en çok bölümü olan sınıfın harita sırasıyla (zor bölüm "BZ1" ünitesinin
    // yanında), öteki sınıfta olmayan etiketler sona. Hücre, satırın sınıfında aynı etiketli bölümdür; yoksa boş.
    var levels = [], cols = [], seen = {};
    lastReport.forEach(function (g) { if (g.levels.length > levels.length) levels = g.levels; });
    [levels].concat(lastReport.map(function (g) { return g.levels; })).forEach(function (list) {
      list.forEach(function (lv) { var k = levelLabel(lv); if (!seen[k]) { seen[k] = true; cols.push(k); } });
    });
    var head = ['Sınıf', 'Öğrenci', 'Bitirdiği bölüm', 'Toplam yıldız', 'Toplam puan', 'Deneme', 'Başarılı deneme', 'Yanlış cevap', 'Düşme', 'Zorlandığı kelimeler', 'Telaffuz (söyledi)', 'Telaffuz (dinledi)', 'Konuşma (konuştu)', 'Konuşma (dinledi)', 'Kelime Canavarı (seviye)', 'Kelime Canavarı (yıldız)', 'Sokak Kahramanı (kısım)', 'Sokak Kahramanı (yıldız)', 'Kayıp Kardeş (bölüm)', 'Kayıp Kardeş (yıldız)', 'Son oynama', 'Son giriş'];
    cols.forEach(function (k) { head.push('B' + k + ' yıldız'); });
    cols.forEach(function (k) { head.push('B' + k + ' düşme'); });
    var lines = [head];
    lastReport.forEach(function (g) { g.rows.forEach(function (r) {
      var m = summarize(r, g.levels), byLabel = {};
      g.levels.forEach(function (lv) { byLabel[levelLabel(lv)] = lv; });
      var row = [g.label, r.label || r.name, m.done, m.stars, m.score, m.plays, m.wins, m.mistakes, m.falls, m.hard.join(', '), m.said, m.heard, m.talked, m.listened, m.fights, m.fightStars, m.sokak.k, m.sokak.y, m.kardes.n, m.kardes.y, m.lastPlayed ? fmtDate(m.lastPlayed) : '', m.lastLogin ? fmtDate(m.lastLogin) : ''];
      cols.forEach(function (k) { var lv = byLabel[k]; row.push(lv ? (m.starMap[lv.id] || m.starMap[String(lv.id)] || 0) : ''); });
      cols.forEach(function (k) { var lv = byLabel[k]; row.push(lv ? (m.fallMap[String(lv.id)] || 0) : ''); });
      lines.push(row);
    }); });
    // Türkçe Excel için ; ayraç + UTF-8 BOM
    var text = '﻿' + lines.map(function (row) {
      return row.map(function (v) {
        v = String(v == null ? '' : v);
        return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(';');
    }).join('\r\n');
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      var d = new Date();
      a.download = 'kelime-kosusu-rapor-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } catch (e) {
      console.error(TAG + ' CSV indirilemedi:', e);
    }
  }

  // note: kullanıcı adının yanında kısa bilgi (ör. bugün kalan süre); opts.fight: Kelime Canavarı butonu; opts.sokak, opts.kardes: Sokak Kahramanı, Kayıp Kardeş butonları;
  // opts.dolap: { acik, toplam } "Dolabım" butonu (4. sınıf); yoksa gizli
  // opts.devam: { bölüm id: "2. aşama" } yarım kalan bölümün rozeti
  function showMap(save, userName, gradeLabel, note, opts) {
    save = save || {};
    var fr = $('map-fight-row');
    var dv = (opts && opts.dolap) || null, fb = $('map-fight'), db = $('map-dolap');
    if (fr) fr.classList.toggle('hidden', !(opts && (opts.fight || dv)));
    if (fb) fb.classList.toggle('hidden', !(opts && opts.fight));
    if ($('map-sokak')) $('map-sokak').classList.toggle('hidden', !(opts && opts.sokak));
    if ($('map-kardes')) $('map-kardes').classList.toggle('hidden', !(opts && opts.kardes));
    if (fr) fr.classList.toggle('dort', !!(opts && opts.fight && opts.sokak && opts.kardes && dv));
    if (db) {
      db.classList.toggle('hidden', !dv);
      db.textContent = '🎒 Dolabım ';
      if (dv) db.appendChild(el('span', 'dolap-say', dv.acik + '/' + dv.toplam));
    }
    setPlaying(false);
    showHUD(false);
    var mu = $('map-user');
    if (mu) mu.textContent = userName ? '· 👤 ' + userName + (gradeLabel ? ' (' + gradeLabel + ')' : '') + (note ? ' · ' + note : '') : '';
    var grid = $('map-grid');
    if (grid) {
      grid.innerHTML = '';
      var levels = window.LEVELS || [];
      var starsMap = save.stars || {}, yarim = (opts && opts.devam) || {};
      var totalStars = 0;
      for (var i = 0; i < levels.length; i++) {
        var lv = levels[i];
        if (!lv) continue;
        var theme = findTheme(lv.themeId) || {};
        var locked = !levelOpen(lv, save);
        var stars = Math.max(0, Math.min(3, starsMap[lv.id] || starsMap[String(lv.id)] || 0));
        totalStars += stars;

        var card = el('button', 'level-card' + (lv.hard ? ' hard' : '') + (locked ? ' locked' : ''));
        card.type = 'button';
        card.setAttribute('data-index', String(i));
        card.style.setProperty('--c', theme.color || '#4F8EF7');
        if (locked) {
          card.disabled = true;
          card.setAttribute('aria-disabled', 'true');
        }
        card.setAttribute('aria-label', 'Bölüm ' + levelLabel(lv) + ': ' + (lv.name || '') + (locked ? ' (kilitli)' : ', ' + stars + ' yıldız' + (yarim[lv.id] ? ', yarım kaldı: ' + yarim[lv.id] : '')));

        card.appendChild(el('span', 'lc-num', lv.hard ? '⭐' : lv.id)); // zor bölüm: numara yerine yıldız rozeti
        card.appendChild(el('span', 'lc-name', lv.name || theme.title || ('Bölüm ' + lv.id)));
        if (!locked && yarim[lv.id]) card.appendChild(el('span', 'lc-devam', '▶ ' + yarim[lv.id])); // yarım kaldı: İngilizce adın yerine
        else card.appendChild(el('span', 'lc-en', theme.titleEn || ''));
        if (locked) {
          card.appendChild(el('span', 'lc-lock', '🔒'));
        } else {
          var st = el('span', 'lc-stars');
          starsText(st, stars, 3);
          card.appendChild(st);
        }
        grid.appendChild(card);
      }
      var tot = $('map-total');
      if (tot) tot.textContent = '★ ' + totalStars + ' / ' + (levels.length * 3);
    }
    showScreen('map');
  }

  // ---------- Ayarlar ----------
  function setToggle(id, on) {
    var b = $(id);
    if (!b) return;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? 'Açık' : 'Kapalı';
  }

  // Efektler anahtarı (js/efekt.js): Efekt yoksa satır gizli. 5. sınıfta efekt yok; anahtar etkisizdir.
  function syncEfektToggle() {
    var E = window.Efekt, ok = !!(E && typeof E.acik === 'function' && typeof E.ayar === 'function');
    var row = $('set-efekt-row');
    if (row) row.classList.toggle('hidden', !ok);
    if (ok) {
      var on = true;
      try { on = !!E.acik(); } catch (e) { /* yok say */ }
      setToggle('set-efekt', on);
    }
  }

  function showSettings(opts) {
    opts = opts || {};
    setToggle('set-sound', opts.sound !== false);
    setToggle('set-music', opts.music !== false);
    setToggle('set-touch', opts.touch !== false);
    syncEfektToggle();
    var m = $('set-msg');
    if (m) m.classList.add('hidden');
    showScreen('settings');
  }

  function updateSettings(opts) {
    opts = opts || {};
    if ('sound' in opts) setToggle('set-sound', !!opts.sound);
    if ('music' in opts) setToggle('set-music', !!opts.music);
    if ('touch' in opts) setToggle('set-touch', !!opts.touch);
  }

  function showSettingsMessage(text) {
    var m = $('set-msg');
    if (!m) return;
    m.textContent = text;
    m.classList.remove('hidden');
  }

  // ---------- Dokunmatik butonlar ----------
  function applyTouchVisibility() {
    var showMove = playing && touchEnabled;
    var tc = $('touch-controls');
    if (tc) tc.classList.toggle('hidden', !showMove);
    if (tc) tc.classList.toggle('kardes', kardesMod); // küçük ekranda daha küçük düğmeler (css: #touch-controls.kardes)
    ['btn-left', 'btn-right', 'btn-jump'].forEach(function (id) {
      var b = $(id);
      if (b) b.classList.toggle('hidden', !showMove);
    });
    var pb = $('btn-punch');
    if (pb) pb.classList.toggle('hidden', !(showMove && fighting));
    var kb = $('btn-kick');
    if (kb) kb.classList.toggle('hidden', !(showMove && fighting && (tekmeli || kardesMod)));
    var dn = $('btn-down');
    if (dn) dn.classList.toggle('hidden', !(showMove && fighting && kardesMod));
    // Duraklat butonu oyun sırasında her zaman görünür.
    var p = $('btn-pause');
    if (p) p.classList.toggle('hidden', !playing);
  }

  function setTouchEnabled(on) {
    touchEnabled = !!on;
    applyTouchVisibility();
  }

  // mod: true ya da 'sokak' = Sokak Kahramanı (yumruk ve tekme ayrı düğme); 'kardes' = Kayıp Kardeş (🦶 düğmesi ✨ büyü, ⬇ düğmesi);
  // başka değer = Kelime Canavarı (yalnız 👊). Kapanınca 🦶 düğmesi eski haline döner.
  function setFightMode(on, mod) {
    fighting = !!on;
    kardesMod = !!on && mod === 'kardes';
    tekmeli = !!on && (mod === true || mod === 'sokak');
    var kb = $('btn-kick');
    if (kb) {
      kb.textContent = kardesMod ? '✨' : '🦶';
      kb.setAttribute('aria-label', kardesMod ? 'Büyü' : 'Tekme');
    }
    applyTouchVisibility();
  }

  function setPlaying(on) {
    playing = !!on;
    applyTouchVisibility();
    if (playing) blurActive();
  }

  // ---------- HUD ----------
  function showHUD(on, color) {
    var h = $('hud');
    if (!h) return;
    h.classList.toggle('hidden', !on);
    if (color) h.style.setProperty('--theme', color);
    if (on) hudCache = {};
  }

  function setText(id, text) {
    if (hudCache[id] === text) return;
    hudCache[id] = text;
    var e = $(id);
    if (e) e.textContent = text;
  }

  var hudTarget = null; // son çizilen hedef; dokununca okunur
  function renderTarget(t) {
    var box = $('hud-target');
    if (!box) return;
    hudTarget = t || null;
    box.innerHTML = '';
    box.classList.remove('hint', 'flag', 'ask', 'pop', 'long', 'xlong', 'speakable', 'resim');
    box.removeAttribute('title');
    if (!t) return;
    box.classList.add(t.kind || 'ask');
    var len = String(t.word || t.text || '').length + String(t.label || '').length;
    if (len > 46) box.classList.add('xlong');
    else if (len > 26) box.classList.add('long');
    if (t.kind === 'ask') {
      if (t.label) box.appendChild(el('span', 't-label', t.label));
      if (t.emoji) box.appendChild(el('span', 't-emoji', t.emoji));
      if (t.resim) box.classList.add('resim'); // yalnız büyük emoji
      if (t.word) box.appendChild(el('span', 't-word', t.word));
      if (t.sub) box.appendChild(el('span', 't-sub', t.sub));
      if (t.say && window.Sound && typeof window.Sound.canSpeak === 'function' && window.Sound.canSpeak()) {
        box.classList.add('speakable');
        box.title = 'Dokun, dinle';
        box.appendChild(el('span', 't-speak', '🔊'));
      }
    } else {
      box.appendChild(el('span', 't-word', t.text || ''));
    }
    // animasyonu yeniden başlat
    void box.offsetWidth;
    box.classList.add('pop');
  }

  // d: { lives, maxLives, score, time (sayı | null), progress "2/5", target {key, kind, label, word, sub, emoji, text} }
  function updateHUD(d) {
    if (!d) return;
    var maxL = d.maxLives || 3;
    var sonsuz = d.maxLives === Infinity, lives = sonsuz ? 0 : Math.max(0, d.lives | 0); // Öğretmen: sınırsız can
    var hearts = '';
    if (sonsuz) hearts = '❤️ × ∞';
    else if (maxL > 5) hearts = '❤️ × ' + lives; // çok canda kalpler yan yana HUD'a sığmaz
    else for (var i = 0; i < Math.max(maxL, lives); i++) hearts += i < lives ? '❤️' : '🤍';
    setText('hud-lives', hearts);
    setText('hud-score', '⭐ ' + (d.score | 0));
    setText('hud-progress', '🎯 ' + (d.progress || '0/0'));
    if (d.stage != null) setText('hud-stage', d.stage);

    var tEl = $('hud-time');
    if (tEl) {
      if (d.time == null) {
        if (hudCache.timeVisible !== false) { tEl.classList.add('hidden'); hudCache.timeVisible = false; }
      } else {
        if (hudCache.timeVisible !== true) { tEl.classList.remove('hidden'); hudCache.timeVisible = true; }
        var sec = Math.max(0, Math.ceil(d.time));
        var mm = Math.floor(sec / 60), ss = sec % 60;
        setText('hud-time', '⏱ ' + mm + ':' + (ss < 10 ? '0' : '') + ss);
        var warn = sec <= 10;
        if (hudCache.timeWarn !== warn) { tEl.classList.toggle('warn', warn); hudCache.timeWarn = warn; }
      }
    }

    var key = d.target ? (d.target.key || JSON.stringify(d.target)) : '';
    if (hudCache.targetKey !== key) {
      hudCache.targetKey = key;
      renderTarget(d.target);
    }
  }

  // ---------- Duraklat ----------
  function showPause() {
    setPlaying(false);
    showScreen('pause');
  }

  // ---------- Müzeyyen Hoca kartı ----------
  // d: { title, unit, hint, tip: { en, ceviri, tr } | null, color }
  function showTeacher(d) {
    d = d || {};
    setPlaying(false);
    var ti = $('teacher-title');
    if (ti) ti.textContent = d.title || '';
    var un = $('teacher-unit');
    if (un) un.textContent = d.unit || '';
    function part(id, text, speak) {
      var box = $(id);
      if (!box) return;
      box.innerHTML = '';
      box.parentNode.classList.toggle('hidden', !text);
      if (!text) return;
      box.appendChild(el('span', 'w-text', text));
      if (!speak) return;
      var b = el('button', 'speak-btn', '🔊');
      b.type = 'button';
      b.setAttribute('aria-label', 'Dinle');
      b.addEventListener('click', function (e) { e.preventDefault(); snd('speak', text); });
      box.appendChild(b);
    }
    part('teacher-hint', d.hint, false);
    part('teacher-tip', d.tip && d.tip.en, true);
    var cv = $('teacher-tip-ceviri'); // İngilizce cümlenin Türkçesi, hemen altında
    if (cv) cv.textContent = (d.tip && d.tip.ceviri) || '';
    var tr = $('teacher-tip-tr');
    if (tr) tr.textContent = (d.tip && d.tip.tr) || '';
    var E = window.Entities;
    if (E && E.drawTeacherPortrait) E.drawTeacherPortrait($('teacher-portrait'));
    var panel = document.querySelector('#screen-teacher .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    showScreen('teacher');
  }

  // ---------- Kelime Canavarı: seviye seçimi ----------
  // levels: [{ title, titleEn, color, goal, stars, locked, alt? }]; alt varsa kart altında "titleEn · goal cümle" yerine yazılır
  // opts: { baslik, aciklama, kardes } (Kayıp Kardeş); yoksa Kelime Canavarı başlığı
  var FIGHTSEL_BASLIK = '👊 Kelime Canavarı', FIGHTSEL_ACIKLAMA = 'Bir seviyeyi geçince sonraki açılır. Her seviyede 2 cümle daha kurarsın!';
  function showFightSelect(levels, opts) {
    opts = opts || {};
    setPlaying(false);
    showHUD(false);
    var grid = $('fightsel-grid'), total = 0;
    if ($('fightsel-title')) $('fightsel-title').textContent = opts.baslik || FIGHTSEL_BASLIK;
    if ($('fightsel-howto')) $('fightsel-howto').textContent = opts.aciklama || FIGHTSEL_ACIKLAMA;
    if (grid) {
      grid.innerHTML = '';
      grid.classList.toggle('kardes', !!opts.kardes);
      (levels || []).forEach(function (u, i) {
        total += u.stars || 0;
        var card = el('button', 'level-card' + (u.locked ? ' locked' : ''));
        card.type = 'button';
        card.setAttribute('data-index', String(i));
        card.style.setProperty('--c', u.color || '#8e44ad');
        if (u.locked) {
          card.disabled = true;
          card.setAttribute('aria-disabled', 'true');
        }
        var alt = u.alt || ((u.titleEn || '') + ' · ' + u.goal + ' cümle');
        card.setAttribute('aria-label', (opts.kardes ? 'Bölüm ' : 'Seviye ') + (i + 1) + ': ' + (u.title || '') + ', ' + (u.alt || u.goal + ' cümle') + (u.locked ? ' (kilitli)' : ', ' + (u.stars || 0) + ' yıldız'));
        card.appendChild(el('span', 'lc-num', i + 1));
        card.appendChild(el('span', 'lc-name', u.title || ''));
        card.appendChild(el('span', 'lc-en', alt));
        if (u.locked) {
          card.appendChild(el('span', 'lc-lock', '🔒'));
        } else {
          var st = el('span', 'lc-stars');
          starsText(st, u.stars || 0, 3);
          card.appendChild(st);
        }
        grid.appendChild(card);
      });
    }
    var tot = $('fightsel-total');
    if (tot) tot.textContent = '★ ' + total + ' / ' + (levels || []).length * 3;
    showScreen('fightsel');
  }

  // Dövüşten önce oyunu anlatan kart. d: { level, goal, lives, color }; Sokak Kahramanı: { sokak: true, lives, color };
  // Kayıp Kardeş: { kardes: true, bolum (1-6), ad, color }
  function showFightIntro(d) {
    setPlaying(false);
    var kd = !!d.kardes, sk = !kd && !!d.sokak;
    $('rules-fight').classList.toggle('hidden', kd || sk);
    $('rules-sokak').classList.toggle('hidden', !sk);
    if ($('rules-kardes')) $('rules-kardes').classList.toggle('hidden', !kd);
    var can = d.lives === Infinity ? 'sınırsız canın' : d.lives + ' canın';
    $('sokak-lives').textContent = can;
    $('fightintro-title').textContent = kd ? '🏰 Kayıp Kardeş · ' + d.bolum + '. bölüm' + (d.ad ? ' · ' + d.ad : '')
      : sk ? '🥋 Sokak Kahramanı' : '👊 Seviye ' + d.level;
    $('fightintro-goal').textContent = d.goal + ' cümle kur';
    $('fightintro-lives').textContent = can;
    var panel = document.querySelector('#screen-fightintro .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    showScreen('fightintro');
  }

  // ---------- Dolabım (4. sınıf) ----------
  // Kartlar showDolap'ta bir kez kurulur; updateDolap yalnız durumlarını değiştirir (kaydırma yeri ve odak korunur).
  // Yüz, boyun ve ayakta birer eşya var: yan yana dursunlar diye art ardadır.
  var DOLAP_YUVA = [['bas', 'Baş'], ['yuz', 'Yüz'], ['boyun', 'Boyun'], ['ayak', 'Ayak'], ['sirt', 'Sırt'], ['hayvan', 'Evcil hayvan']];
  // Kart resmi: karakterin hangi noktası ortada (ayak tabanına göre) ve kaç kat büyük
  var DOLAP_KART = {
    bas: [0, -47, 2.5], 'wizard-hat': [0, -56, 1.75], yuz: [2, -37, 2.9], boyun: [0, -27, 2.9], ayak: [0, -8, 3.4], sirt: [-3, -18, 2.35],
    hayvan: [0, -16, 2.5], rabbit: [0, -20, 2.2], parrot: [0, -13, 2.3]
  };
  var dolap = null; // { secim, yildiz, hepsi, avatar, kart: { id: { b, durum } }, t, sevin }

  // Karakteri kıyafetiyle çizer; ayak ortası (0, 0)
  function dolapKarakter(ctx, avatar, secim, t) {
    var p = new window.Entities.Player(0, 0);
    p.x = -p.w / 2; p.y = -p.h;
    p.onGround = true;
    p.anim = t;
    p.avatar = avatar || null;
    window.Kiyafet.giydir(p, secim);
    p.draw(ctx, true);
  }
  function dolapHayvan(ctx, tur, t, poz, pozT) {
    if (window.Hayvan && window.Hayvan._figur) window.Hayvan._figur(ctx, tur, { poz: poz, pozT: pozT, t: t, yol: 0, vy: 0, yon: -1 });
  }

  function dolapKartCiz(cv, e, avatar) {
    var ctx = cv.getContext('2d'), m = DOLAP_KART[e.id] || DOLAP_KART[e.yuva], s = {};
    s[e.yuva] = e.id;
    ctx.save();
    ctx.translate(cv.width / 2, cv.height / 2);
    ctx.scale(m[2], m[2]);
    ctx.translate(-m[0], -m[1]);
    try {
      if (e.yuva === 'hayvan') dolapHayvan(ctx, e.id, 0.4, 'dur', 0);
      else dolapKarakter(ctx, avatar && avatar.pixels ? null : avatar, s, 0); // piksel avatar kıyafet göstermez
    } catch (er) { console.error(TAG + ' dolap kartı çizilemedi (' + e.id + '):', er); }
    ctx.restore();
  }

  // Önizleme; Game.render her karede çağırır. t: saniye
  function drawDolap(t) {
    if (!dolap || currentScreen !== 'dolap' || dolap.hata) return;
    var cv = $('dolap-onizleme'), ctx = cv && cv.getContext('2d');
    if (!ctx) return;
    dolap.t = t = t || 0;
    var h = dolap.secim.hayvan, YER = 364, K = 4.3, px = h ? 112 : 150;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    try {
      ctx.fillStyle = '#bfe3a8';
      ctx.beginPath(); ctx.ellipse(150, YER + 4, 142, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(px, YER); ctx.scale(K, K);
      dolapKarakter(ctx, dolap.avatar, dolap.secim, t);
      ctx.restore();
      if (h) {
        if (dolap.sevin === true) dolap.sevin = t; // yeni takıldı: 1 sn sevinir
        var gecen = dolap.sevin == null ? 9 : t - dolap.sevin, sev = gecen >= 0 && gecen < 1;
        ctx.translate(230, YER + 8 - (h === 'parrot' ? 112 : 0)); ctx.scale(2.75, 2.75);
        dolapHayvan(ctx, h, t, sev ? 'sevin' : 'dur', sev ? gecen : 0);
      }
    } catch (e) { // her karede yinelenmesin
      dolap.hata = true;
      console.error(TAG + ' dolap önizlemesi çizilemedi:', e);
    }
    ctx.restore();
  }

  // Listenin altında görünmeyen eşya varken ▼ işareti (.dolap-govde.devam)
  function dolapDevam() {
    var l = currentScreen === 'dolap' && $('dolap-liste');
    if (l) l.parentNode.classList.toggle('devam', l.scrollTop + l.clientHeight < l.scrollHeight - 12);
  }

  // d: { secim, yildiz, enCok, avatar, hepsi } hepsi: Öğretmen, bütün eşyalar açık
  function showDolap(d) {
    d = d || {};
    setPlaying(false);
    showHUD(false);
    dolap = { secim: d.secim || {}, yildiz: 0, enCok: d.enCok, hepsi: false, avatar: d.avatar || null, kart: {}, t: 0, sevin: null };
    var liste = $('dolap-liste');
    if (liste) {
      liste.innerHTML = '';
      DOLAP_YUVA.forEach(function (y) {
        var esyalar = window.Kiyafet.KATALOG.filter(function (e) { return e.yuva === y[0]; });
        if (!esyalar.length || (y[0] === 'hayvan' && !window.Hayvan)) return;
        var kutu = el('div', 'dolap-yuva' + (esyalar.length === 1 ? ' tek' : '')), sira = el('div', 'dolap-sira');
        kutu.appendChild(el('h3', null, y[1]));
        esyalar.forEach(function (e) {
          var b = el('button', 'dolap-esya'), cv = el('canvas'), ad = el('span', 'd-ad');
          b.type = 'button';
          b.setAttribute('data-id', e.id);
          cv.width = 144; cv.height = 112;
          cv.setAttribute('aria-hidden', 'true');
          dolapKartCiz(cv, e, dolap.avatar);
          ad.appendChild(el('b', null, e.en));
          ad.appendChild(document.createTextNode(' – ' + e.tr));
          b.appendChild(cv);
          b.appendChild(ad);
          var durum = el('span', 'd-durum');
          b.appendChild(durum);
          dolap.kart[e.id] = { b: b, durum: durum, e: e };
          sira.appendChild(b);
        });
        kutu.appendChild(sira);
        liste.appendChild(kutu);
      });
    }
    updateDolap(d);
    showScreen('dolap');
    if (liste) liste.scrollTop = 0;
    dolapDevam();
    drawDolap(0);
  }

  // d: { secim, yildiz, hepsi }
  function updateDolap(d) {
    if (!dolap) return;
    d = d || {};
    var eski = dolap.secim.hayvan;
    dolap.secim = d.secim || {};
    dolap.yildiz = d.yildiz || 0;
    if (d.hepsi !== undefined) dolap.hepsi = !!d.hepsi;
    if (dolap.secim.hayvan !== eski) dolap.sevin = dolap.secim.hayvan ? true : null;
    var tot = $('dolap-total');
    if (tot) tot.textContent = dolap.hepsi ? '🔓 Hepsi açık' : '★ ' + dolap.yildiz + (dolap.enCok ? ' / ' + dolap.enCok : '');
    Object.keys(dolap.kart).forEach(function (id) {
      var k = dolap.kart[id], e = k.e, acik = dolap.hepsi || window.Kiyafet.acik(id, dolap.yildiz);
      var takili = acik && dolap.secim[e.yuva] === id;
      k.b.setAttribute('aria-pressed', takili ? 'true' : 'false');
      if (acik) k.b.removeAttribute('aria-disabled'); else k.b.setAttribute('aria-disabled', 'true'); // disabled değil: dokununca okunur
      k.durum.textContent = !acik ? '⭐ ' + e.yildiz + ' yıldızda açılır' : takili ? '✓ Takılı' : 'Tak';
    });
  }

  // ---------- Öneri ve istek ----------
  var FB_MAX = 500;
  function updateFeedbackCount() {
    var t = $('feedback-text'), c = $('feedback-count');
    if (t && c) c.textContent = t.value.length + ' / ' + FB_MAX;
  }

  // d: { color }
  function showFeedback(d) {
    d = d || {};
    setPlaying(false);
    var t = $('feedback-text');
    if (t) t.value = '';
    updateFeedbackCount();
    var er = $('feedback-error');
    if (er) er.classList.add('hidden');
    var panel = document.querySelector('#screen-feedback .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    showScreen('feedback');
  }

  function showFeedbackError(msg) {
    var er = $('feedback-error');
    if (!er) return;
    er.textContent = msg;
    er.classList.remove('hidden');
    er.classList.remove('shake'); void er.offsetWidth; er.classList.add('shake');
    var t = $('feedback-text');
    if (t) { try { t.focus(); } catch (e) { /* yok say */ } }
  }

  // ---------- Telaffuz ----------
  // d: { index, total, word, tr, emoji, mode: "mic"|"listen", busy, msg, kind: ""|"ok"|"bad", offer, options, color }
  function showSpeech(d) {
    d = d || {};
    setPlaying(false);
    function text(id, t) { var e = $(id); if (e) e.textContent = t; }
    function show(id, on) { var e = $(id); if (e) e.classList.toggle('hidden', !on); }
    var listen = d.mode === 'listen';
    text('speech-progress', d.index + ' / ' + d.total);
    text('speech-word', listen ? '🎧' : ((d.emoji ? d.emoji + ' ' : '') + d.word));
    text('speech-tr', d.tr || '');
    text('speech-msg', d.msg || '');
    var m = $('speech-msg');
    if (m) m.className = 'speech-msg ' + (d.kind || '');
    show('speech-mic', !listen);
    var mic = $('speech-mic');
    if (mic) {
      mic.disabled = !!d.busy || !!d.micWait;
      mic.textContent = d.busy ? '🔴 Dinliyorum…' : d.micWait ? '⏳ Hoca okuyor…' : '🎤 Söyle';
    }
    ['speech-hear', 'speech-slow'].forEach(function (id) {
      var b = $(id);
      if (b) b.disabled = !!d.busy;
    });
    show('speech-offer', !listen && !!d.offer && !d.busy);
    text('speech-offer-text', d.offer || '');
    show('speech-options', listen);
    var box = $('speech-options');
    if (box) {
      box.innerHTML = '';
      (d.options || []).forEach(function (o, i) {
        var b = el('button', 'btn btn-blue', o);
        b.type = 'button';
        b.setAttribute('data-pick', String(i));
        box.appendChild(b);
      });
    }
    var E = window.Entities;
    if (E && E.drawTeacherPortrait) E.drawTeacherPortrait($('speech-portrait'));
    var panel = document.querySelector('#screen-speech .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    if (currentScreen !== 'speech') showScreen('speech');
  }

  // ---------- Konuşma (4. sınıf) ----------
  // d: { index, total, q, tr, mode: "mic"|"listen", busy, micWait, msg, kind: ""|"ok"|"bad", offer,
  //      options: [metin], mood: "idle"|"talk"|"happy"|"sad", color }
  function showTalk(d) {
    d = d || {};
    setPlaying(false);
    function text(id, t) { var e = $(id); if (e) e.textContent = t; }
    function show(id, on) { var e = $(id); if (e) e.classList.toggle('hidden', !on); }
    var listen = d.mode === 'listen';
    text('talk-progress', d.index + ' / ' + d.total);
    text('talk-q', d.q || '');
    text('talk-tr', d.tr || '');
    text('talk-msg', d.msg || '');
    var m = $('talk-msg');
    if (m) m.className = 'speech-msg ' + (d.kind || '');
    var mon = $('talk-monster');
    if (mon) mon.setAttribute('class', 'talk-monster mood-' + (d.mood || 'idle'));
    show('talk-mic', !listen);
    var mic = $('talk-mic');
    if (mic) {
      mic.disabled = !!d.busy || !!d.micWait;
      mic.textContent = d.busy ? '🔴 Dinliyorum…' : d.micWait ? '⏳ Soruyu okuyor…' : '🎤 Cevap ver';
    }
    var hear = $('talk-hear');
    if (hear) hear.disabled = !!d.busy;
    show('talk-offer', !listen && !!d.offer && !d.busy);
    text('talk-offer-text', d.offer || '');
    show('talk-options', listen);
    show('talk-note', !listen); // mikrofon notu dinleyerek seçmede gerekmez
    var box = $('talk-options');
    if (box) {
      box.innerHTML = '';
      if (listen) (d.options || []).forEach(function (o, i) {
        var row = el('div', 'talk-opt');
        var sp = el('button', 'btn btn-small btn-blue talk-say', '🔊');
        sp.type = 'button';
        sp.title = 'Dinle';
        sp.setAttribute('aria-label', 'Dinle: ' + o);
        sp.setAttribute('data-say', String(i));
        var b = el('button', 'btn btn-green talk-pick', o);
        b.type = 'button';
        b.disabled = !!d.busy;
        b.setAttribute('data-pick', String(i));
        row.appendChild(sp);
        row.appendChild(b);
        box.appendChild(row);
      });
    }
    var panel = document.querySelector('#screen-talk .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    if (currentScreen !== 'talk') showScreen('talk');
  }

  // ---------- Bölüm sonu ----------
  // d: { title, stars, score, timeBonus, best, words:[{en,tr,emoji}], hasNext, color, fx, yeni: [{en,tr}] }
  // yeni: bu bölümle Dolabım'da açılan eşyalar (4. sınıf); yoksa satır gizli
  // fx: kutlama (4. sınıf, efektler açık). Yıldızlar Sound.star sesiyle aynı anda yere düşer, kelime kartları sırayla gelir.
  var END_FALL = 0.36;       // starDrop içinde yere değme anı (sn): 0.6 sn x %60
  var END_CARDS = 1.9;       // ilk kelime kartı (sn)
  var END_CARD_STEP = 0.22;  // kartlar arası (sn)
  var END_CARD_MAX = 10;     // sırayla gelen en çok kart; kalanı birlikte
  var endSkipOff = null;     // açık atlama dinleyicilerini kaldırır

  function starDelay(i) {
    var S = window.Sound;
    return S && typeof S.starDelay === 'function' ? S.starDelay(i) : 1 + i * 0.28;
  }

  // Ekrana ilk dokunuş ya da tuş: animasyonlar son haline geçer, havai fişek biter. Olay yutulmaz (butonlar çalışır).
  function armEndSkip(scr) {
    if (endSkipOff) endSkipOff();
    if (!scr) return;
    function skip() {
      if (endSkipOff) endSkipOff();
      scr.classList.add('fx-skip');
      try { if (window.Efekt && window.Efekt.bitir) window.Efekt.bitir(); } catch (e) { /* yok say */ }
    }
    function onKey() { if (currentScreen === 'levelend') skip(); else if (endSkipOff) endSkipOff(); }
    scr.addEventListener('pointerdown', skip, true);
    document.addEventListener('keydown', onKey, true);
    endSkipOff = function () {
      scr.removeEventListener('pointerdown', skip, true);
      document.removeEventListener('keydown', onKey, true);
      endSkipOff = null;
    };
  }

  function showLevelEnd(d) {
    d = d || {};
    setPlaying(false);
    showHUD(false);
    var fx = !!d.fx;
    var scr = $('screen-levelend');
    if (scr) {
      scr.classList.toggle('fx', fx);
      scr.classList.remove('fx-skip');
    }
    armEndSkip(fx ? scr : null);

    var title = $('end-title');
    if (title) title.textContent = d.title || (d.stars >= 3 ? 'Mükemmel! 🎉' : d.stars === 2 ? 'Çok iyi! 👏' : 'Bölüm tamam! 👍');

    var starBox = $('end-stars');
    if (starBox) {
      starBox.innerHTML = '';
      for (var i = 0; i < 3; i++) {
        var s = el('span', 'star' + (i < d.stars ? ' on' : ''), '★');
        if (fx) {
          // Yere değme anı yıldız sesine denk gelir; parlama (starGlow) o anda başlar
          var land = starDelay(i);
          s.classList.add('star-drop');
          s.style.animationDelay = Math.max(0, land - END_FALL).toFixed(2) + 's, ' + land.toFixed(2) + 's';
        } else {
          s.style.animationDelay = (0.25 + i * 0.35) + 's';
        }
        starBox.appendChild(s);
      }
    }

    var sc = $('end-score');
    if (sc) {
      sc.innerHTML = '';
      sc.appendChild(document.createTextNode('Puan: ' + (d.score | 0)));
      var extra = [];
      if (d.timeBonus > 0) extra.push('Süre bonusu: +' + d.timeBonus);
      if (d.flagPoints > 0) extra.push('Bayrak: +' + d.flagPoints);
      if (d.bonusPoints > 0) extra.push('Gökyüzü: +' + d.bonusPoints);
      if (d.best != null) extra.push('En iyi: ' + d.best);
      if (extra.length) sc.appendChild(el('small', null, extra.join(' · ')));
    }

    var yn = $('end-yeni'), yeni = d.yeni || [];
    if (yn) {
      yn.textContent = yeni.length ? '🎁 Yeni: ' + yeni.map(function (e) { return e.en + ' – ' + e.tr; }).join(', ') + '!' : '';
      yn.classList.toggle('hidden', !yeni.length);
    }

    var list = $('end-words');
    if (list) {
      list.innerHTML = '';
      var shown = 0;
      (d.words || []).forEach(function (w) {
        if (!w) return;
        var li = el('li');
        if (fx) {
          li.className = 'card-in';
          li.style.animationDelay = (END_CARDS + END_CARD_STEP * Math.min(shown, END_CARD_MAX)).toFixed(2) + 's';
        }
        shown++;
        var txt = el('span', 'w-text');
        if (w.emoji) txt.appendChild(document.createTextNode(w.emoji + ' '));
        txt.appendChild(el('span', 'w-en', w.en));
        txt.appendChild(document.createTextNode(' — '));
        txt.appendChild(el('span', 'w-tr', w.tr));
        li.appendChild(txt);
        var sp = el('button', 'speak-btn', '🔊');
        sp.type = 'button';
        sp.setAttribute('aria-label', w.en + ' kelimesini dinle');
        sp.addEventListener('click', function (e) {
          e.preventDefault();
          snd('speak', w.en);
        });
        li.appendChild(sp);
        list.appendChild(li);
      });
    }

    var next = $('end-next');
    if (next) next.classList.toggle('hidden', !d.hasNext);

    var panel = document.querySelector('#screen-levelend .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    if (panel) panel.classList.toggle('yeni', !!yeni.length); // alçak ekranda düğmelere yer açar

    showScreen('levelend');
  }

  // ---------- Kaldığı yerden devam (4. sınıf) ----------
  // d: { ad: bölüm adı, dan: "2. aşamadan", yanlis, color }
  function showDevam(d) {
    setPlaying(false);
    showHUD(false);
    var b = $('devam-et'), t = $('devam-text'), p = document.querySelector('#screen-devam .panel');
    if ($('devam-title')) $('devam-title').textContent = d.ad || '';
    if (b) b.textContent = '▶ ' + d.dan + ' devam et';
    if (t) t.textContent = 'Bu bölüm yarım kalmıştı. Canların tam olarak devam edebilirsin.' +
      (d.yanlis ? ' Önceki yanlışların (' + d.yanlis + ') yıldıza sayılır.' : '');
    if (p) p.style.borderColor = d.color || '';
    showScreen('devam');
  }

  // ---------- Oyun bitti ----------
  // d: { reason: "lives" | "time" | "fight" | "sokak" | "kardes", color, devam?: "2. aşamadan", kisim? (sokak), kontrol? (kardes: fenerden sürer) }
  function showGameOver(d) {
    d = d || {};
    setPlaying(false);
    showHUD(false);
    var title = $('over-title');
    var text = $('over-text');
    if (title) title.textContent = d.reason === 'time' ? 'Süre doldu! ⏰' : d.reason === 'fight' ? 'Kelime Canavarı kazandı! 👾' : d.reason === 'sokak' ? 'Az kaldı kahraman! 🥋' : d.reason === 'kardes' ? 'Az kaldı kahraman! 🏰' : 'Az kaldı! 💪';
    if (text) {
      text.textContent = d.reason === 'fight'
        ? 'Bu sefer canavar kazandı ama sen çok yaklaştın! Kırmızı kelimelerden kaç, yeşil kelimeleri doğru sırayla topla ve tekrar dene.'
        : d.reason === 'sokak'
        ? 'İngilizce cümleyi dinle, dikkatle bak ve tekrar dene. ' + (d.kisim ? '"' + d.kisim + '" kısmından devam edeceksin. ' : '') + 'Başarabilirsin!'
        : d.reason === 'kardes'
        ? 'Düşmanın arkasından sessizce yaklaş, iksirlerini unutma. ' + (d.kontrol ? 'Tekrar Dene: son fenerden devam edersin.' : 'Tekrar Dene: bölüm başından başlarsın.') + ' Eşyaların seninle!'
        : d.reason === 'time'
        ? 'Sorun değil! Kelimeleri artık daha iyi tanıyorsun. Bir daha denersen daha hızlı olacaksın.'
        : 'Hata yapmak öğrenmenin bir parçası. Doğru cevapları gördün, şimdi tekrar dene. Başarabilirsin!';
    }
    if ($('over-retry')) $('over-retry').textContent = d.devam ? '▶ ' + d.devam + ' devam et' : '↻ Tekrar dene';
    if ($('over-bastan')) $('over-bastan').classList.toggle('hidden', !d.devam);
    if (text && d.devam) text.textContent += ' Canların tam olarak, kaldığın yerden sürdürebilirsin.';
    var panel = document.querySelector('#screen-gameover .panel');
    if (panel && d.color) panel.style.borderColor = d.color;
    showScreen('gameover');
  }

  window.UI = {
    init: init,
    showScreen: showScreen,
    showDevam: showDevam,
    showMenu: showMenu,
    showNews: showNews,
    showMap: showMap,
    showLogin: showLogin,
    showLoginError: showLoginError,
    showReport: showReport,
    showReportNote: showReportNote,
    setLoginBusy: setLoginBusy,
    showSettings: showSettings,
    updateSettings: updateSettings,
    showSettingsMessage: showSettingsMessage,
    showHUD: showHUD,
    updateHUD: updateHUD,
    showPause: showPause,
    showTeacher: showTeacher,
    showSpeech: showSpeech,
    showTalk: showTalk,
    showFeedback: showFeedback,
    showFeedbackError: showFeedbackError,
    showLevelEnd: showLevelEnd,
    showGameOver: showGameOver,
    setTouchEnabled: setTouchEnabled,
    setPlaying: setPlaying,
    setFightMode: setFightMode,
    showFightSelect: showFightSelect,
    showFightIntro: showFightIntro,
    showDolap: showDolap,
    updateDolap: updateDolap,
    drawDolap: drawDolap,
    showError: showError,
    blurActive: blurActive,
    get currentScreen() { return currentScreen; }
  };
})();
