// Ekran yönü ve boyutu (window.Ekran). Telefonda oyun hep yatay görünür:
//  1) İlk dokunuşta tam ekran + yatay kilit denenir (Android; iPhone'da ve bazı uygulama içi tarayıcılarda yoktur).
//  2) Cihaz hâlâ dikse .app 90 derece döndürülür (html.rotated): oyuncu telefonu yan tutar.
// Giriş (klavye) ekranlarında döndürme kapanır: setUpright(true).
// CSS boyutları --vw / --vh ve html üzerindeki boyut sınıflarıyla buradan beslenir (media query yerine).
(function () {
  "use strict";

  var html = document.documentElement;
  var upright = false;
  var forced = null;        // test için: true / false
  var listeners = [];
  var state = { w: 0, h: 0, rotated: false };

  function coarse() {
    if (forced !== null) return forced;
    try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; }
  }
  function phone() {
    var s = window.screen || {};
    return coarse() && Math.min(s.width || 9999, s.height || 9999) <= 600;
  }

  function apply() {
    var iw = window.innerWidth || 960, ih = window.innerHeight || 540;
    var rot = !upright && coarse() && ih > iw;
    var w = rot ? ih : iw, h = rot ? iw : ih;
    state.w = w; state.h = h; state.rotated = rot;
    html.classList.toggle("rotated", rot);
    html.style.setProperty("--vw", (w / 100) + "px");
    html.style.setProperty("--vh", (h / 100) + "px");
    html.style.setProperty("--app-w", w + "px");
    html.style.setProperty("--app-h", h + "px");
    html.classList.toggle("w-1100", w <= 1100);
    html.classList.toggle("w-700", w <= 700);
    html.classList.toggle("w-600", w <= 600);
    html.classList.toggle("h-520", h <= 520);
    listeners.forEach(function (fn) { fn(); });
  }

  // Tam ekran ve yatay kilit. Yalnız telefonda; desteklenmiyorsa sessizce geçilir.
  function lock() {
    if (!phone()) return;
    var so = window.screen && window.screen.orientation;
    if (!so || typeof so.lock !== "function") return;
    function doLock() {
      try { var p = so.lock("landscape"); if (p && p.catch) p.catch(function () { }); } catch (e) { /* yok say */ }
    }
    try {
      if (!document.fullscreenElement && html.requestFullscreen) {
        var r = html.requestFullscreen({ navigationUI: "hide" });
        if (r && r.then) r.then(doLock, function () { });
      } else doLock();
    } catch (e) { /* yok say */ }
  }

  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
  // Menü butonlarında denenir (tam ekrandan çıkılmışsa yeniden girilir). Oyun butonlarında denenmez.
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (b && !b.classList.contains("touch-btn")) lock();
  }, true);

  window.Ekran = {
    apply: apply,
    setUpright: function (on) {
      on = !!on;
      if (on === upright) return;
      upright = on;
      apply();
    },
    onChange: function (fn) { listeners.push(fn); },
    // Ekran (client) noktasını .app içindeki noktaya çevirir
    toApp: function (x, y) {
      return state.rotated ? { x: y, y: (window.innerWidth || 0) - x } : { x: x, y: y };
    },
    force: function (v) { forced = v; apply(); },
    get width() { return state.w; },
    get height() { return state.h; },
    get rotated() { return state.rotated; }
  };
  apply();
})();
