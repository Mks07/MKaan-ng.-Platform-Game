// Motor: canvas kurulumu, sabit adımlı döngü, klavye ve dokunmatik girdi.
// Global: window.Engine, window.Input
(function () {
  "use strict";

  var CFG = window.CONFIG;
  var W = CFG.WIDTH;
  var H = CFG.HEIGHT;
  var STEP = 1 / 60;
  var MAX_STEPS = 5;

  // ------------------------------------------------------------------
  // Girdi
  // ------------------------------------------------------------------
  var keysHeld = { left: false, right: false, jump: false, punch: false, kick: false, down: false, hp: false, mp: false, ring: false };
  // Dokunmatik butonlar: her biri basılı tutan pointerId kümesi
  var pointerHeld = { left: {}, right: {}, jump: {}, punch: {}, kick: {}, down: {}, hp: {}, mp: {}, ring: {} };
  var ACTIONS = ["left", "right", "jump", "punch", "kick", "down", "hp", "mp", "ring"];

  function anyPointer(set) {
    for (var k in set) {
      if (Object.prototype.hasOwnProperty.call(set, k)) return true;
    }
    return false;
  }

  var Input = {
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    pausePressed: false,
    punch: false,          // yumruk (Kelime Canavarı): F, X, J ya da btn-punch
    punchPressed: false,
    kick: false,           // tekme (Sokak Kahramanı): K, C ya da btn-kick
    kickPressed: false,
    // Kayıp Kardeş: aşağı / gir (S, ↓, btn-down), kırmızı iksir (Q, 1), mavi iksir (E, 2), halka değiştir (R, 3)
    down: false,
    downPressed: false,
    hp: false,
    hpPressed: false,
    mp: false,
    mpPressed: false,
    ring: false,
    ringPressed: false,
    // Game false yaparsa Space/ok tuşlarında preventDefault yapılmaz
    preventKeys: true,

    endFrame: function () {
      Input.jumpPressed = false;
      Input.pausePressed = false;
      Input.punchPressed = false;
      Input.kickPressed = false;
      Input.downPressed = Input.hpPressed = Input.mpPressed = Input.ringPressed = false;
    },

    reset: function () {
      ACTIONS.forEach(function (a) { keysHeld[a] = false; pointerHeld[a] = {}; Input[a] = false; });
      Input.kickPressed = false;
      Input.downPressed = Input.hpPressed = Input.mpPressed = Input.ringPressed = false;
      Input.jumpPressed = false;
      Input.pausePressed = false;
      Input.punchPressed = false;
      clearPressedClasses();
    }
  };

  function recompute() {
    var wasJump = Input.jump, wasPunch = Input.punch, wasKick = Input.kick;
    Input.left = keysHeld.left || anyPointer(pointerHeld.left);
    Input.right = keysHeld.right || anyPointer(pointerHeld.right);
    Input.jump = keysHeld.jump || anyPointer(pointerHeld.jump);
    if (Input.jump && !wasJump) Input.jumpPressed = true;
    Input.punch = keysHeld.punch || anyPointer(pointerHeld.punch);
    if (Input.punch && !wasPunch) Input.punchPressed = true;
    Input.kick = keysHeld.kick || anyPointer(pointerHeld.kick);
    if (Input.kick && !wasKick) Input.kickPressed = true;
    ["down", "hp", "mp", "ring"].forEach(function (a) {
      var was = Input[a];
      Input[a] = keysHeld[a] || anyPointer(pointerHeld[a]);
      if (Input[a] && !was) Input[a + "Pressed"] = true;
    });
  }

  function actionForKey(e) {
    var code = e.code || "";
    var key = e.key || "";
    if (code === "ArrowLeft" || code === "KeyA" || key === "ArrowLeft" || key === "Left" || key === "a" || key === "A") return "left";
    if (code === "ArrowRight" || code === "KeyD" || key === "ArrowRight" || key === "Right" || key === "d" || key === "D") return "right";
    if (code === "Space" || code === "KeyW" || code === "ArrowUp" || key === " " || key === "Spacebar" || key === "ArrowUp" || key === "Up" || key === "w" || key === "W") return "jump";
    if (code === "KeyF" || code === "KeyX" || code === "KeyJ" || key === "f" || key === "F" || key === "x" || key === "X" || key === "j" || key === "J") return "punch";
    if (code === "KeyK" || code === "KeyC" || key === "k" || key === "K" || key === "c" || key === "C") return "kick";
    if (code === "ArrowDown" || code === "KeyS" || key === "ArrowDown" || key === "Down" || key === "s" || key === "S") return "down";
    if (code === "KeyQ" || code === "Digit1" || key === "q" || key === "Q" || key === "1") return "hp";
    if (code === "KeyE" || code === "Digit2" || key === "e" || key === "E" || key === "2") return "mp";
    if (code === "KeyR" || code === "Digit3" || key === "r" || key === "R" || key === "3") return "ring";
    if (code === "KeyP" || code === "Escape" || key === "p" || key === "P" || key === "Escape" || key === "Esc") return "pause";
    return null;
  }

  function isFormField(t) {
    if (!t || !t.tagName) return false;
    var tag = String(t.tagName).toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!t.isContentEditable;
  }

  function shouldPrevent(e) {
    var code = e.code || "";
    var key = e.key || "";
    return code === "Space" || code === "ArrowLeft" || code === "ArrowRight" || code === "ArrowUp" || code === "ArrowDown" ||
      key === " " || key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown";
  }

  function onKeyDown(e) {
    if (isFormField(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var a = actionForKey(e);
    if (Input.preventKeys && shouldPrevent(e)) {
      try { e.preventDefault(); } catch (err) { /* yok say */ }
    }
    if (!a) return;
    if (a === "pause") {
      if (!e.repeat) Input.pausePressed = true;
      return;
    }
    keysHeld[a] = true;
    recompute();
  }

  function onKeyUp(e) {
    var a = actionForKey(e);
    if (!a || a === "pause") return;
    keysHeld[a] = false;
    recompute();
  }

  var touchButtons = [];

  function clearPressedClasses() {
    for (var i = 0; i < touchButtons.length; i++) {
      try { touchButtons[i].el.classList.remove("pressed"); } catch (err) { /* yok say */ }
    }
  }

  function bindTouchButton(id, action) {
    var el = document.getElementById(id);
    if (!el) return;
    touchButtons.push({ el: el, action: action });

    function press(e) {
      pointerHeld[action][e.pointerId] = true;
      try { el.classList.add("pressed"); } catch (err) { /* yok say */ }
      recompute();
    }
    function release(e) {
      if (pointerHeld[action][e.pointerId]) {
        delete pointerHeld[action][e.pointerId];
        if (!anyPointer(pointerHeld[action])) {
          try { el.classList.remove("pressed"); } catch (err) { /* yok say */ }
        }
        recompute();
      }
    }

    el.addEventListener("pointerdown", function (e) {
      try { e.preventDefault(); } catch (err) { /* yok say */ }
      // Dokunmada örtük yakalamayı bırak: parmak butondan kayınca pointerleave gelsin
      try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (err) { /* yok say */ }
      // Ekranda başka parmak yokken (isPrimary) kalan kayıtlar bayattır: iOS Safari parmak kalkınca
      // pointerup göndermeyebilir; kalan kayıt butonu hep basılı gösterir ve zıplama bir daha tetiklenmez.
      if (e.pointerType === "touch" && e.isPrimary) dropStale(e.pointerId);
      press(e);
      // Her yeni basış zıplar / yumruk atar; birleşik durum takılı kalsa bile
      if (action === "jump") Input.jumpPressed = true;
      if (action === "punch") Input.punchPressed = true;
      if (action === "kick") Input.kickPressed = true;
      if (action === "down") Input.downPressed = true;
    });
    // Parmak basılıyken başka butonun üstüne kayarsa o buton da basılı sayılır
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch" || (e.buttons & 1) === 1) press(e);
    });
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerleave", release);
    el.addEventListener("contextmenu", function (e) {
      try { e.preventDefault(); } catch (err) { /* yok say */ }
    });
  }

  // keep dışındaki bütün dokunma kayıtlarını siler (bayat parmaklar)
  function dropStale(keep) {
    var changed = false;
    ACTIONS.forEach(function (a) {
      Object.keys(pointerHeld[a]).forEach(function (id) {
        if (String(id) !== String(keep)) { delete pointerHeld[a][id]; changed = true; }
      });
    });
    if (!changed) return;
    for (var i = 0; i < touchButtons.length; i++) {
      if (!anyPointer(pointerHeld[touchButtons[i].action])) {
        try { touchButtons[i].el.classList.remove("pressed"); } catch (err) { /* yok say */ }
      }
    }
    recompute();
  }

  // iOS: touchend güvenilirdir; ekranda parmak kalmadıysa bütün dokunma kayıtları silinir
  function onTouchEnd(e) {
    if (e.touches && e.touches.length === 0) dropStale(null);
  }

  // Butonların dışında bırakılan parmaklar için güvenlik ağı
  function onGlobalPointerUp(e) {
    var changed = false;
    ACTIONS.forEach(function (a) {
      if (pointerHeld[a][e.pointerId]) {
        delete pointerHeld[a][e.pointerId];
        changed = true;
      }
    });
    if (changed) {
      for (var i = 0; i < touchButtons.length; i++) {
        if (!anyPointer(pointerHeld[touchButtons[i].action])) {
          try { touchButtons[i].el.classList.remove("pressed"); } catch (err) { /* yok say */ }
        }
      }
      recompute();
    }
  }

  // ------------------------------------------------------------------
  // Motor
  // ------------------------------------------------------------------
  var Engine = {
    canvas: null,
    ctx: null,
    dpr: 1,
    scale: 1,          // CSS ölçeği (mantıksal px -> ekran CSS px)
    step: STEP,
    running: false,

    init: function (canvas) {
      Engine.canvas = canvas;
      Engine.ctx = canvas.getContext("2d");
      applySize();
      if (window.Ekran) window.Ekran.onChange(applySize);
      else window.addEventListener("resize", applySize);

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", function () { Input.reset(); });
      window.addEventListener("pointerup", onGlobalPointerUp);
      window.addEventListener("pointercancel", onGlobalPointerUp);
      window.addEventListener("touchend", onTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onTouchEnd, { passive: true });
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) Input.reset();
        lastTime = 0;
        acc = 0;
      });

      bindTouchButton("btn-left", "left");
      bindTouchButton("btn-right", "right");
      bindTouchButton("btn-jump", "jump");
      bindTouchButton("btn-punch", "punch");
      bindTouchButton("btn-kick", "kick");
      bindTouchButton("btn-down", "down");
      return Engine;
    },

    start: function (update, render) {
      Engine.stop();
      updateFn = update;
      renderFn = render;
      Engine.running = true;
      lastTime = 0;
      acc = 0;
      rafId = window.requestAnimationFrame(frame);
    },

    stop: function () {
      Engine.running = false;
      if (rafId !== null) {
        try { window.cancelAnimationFrame(rafId); } catch (err) { /* yok say */ }
      }
      rafId = null;
    },

    overlaps: function (a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },

    // Canvas iç çözünürlüğünü ve CSS boyutunu yeniden hesaplar
    resize: function () { applySize(); },

    // Ekran (client) noktasını 960x540 mantıksal noktaya çevirir; canvas dışındaysa null
    toLogical: function (x, y) {
      var c = Engine.canvas;
      if (!c) return null;
      var p = window.Ekran ? window.Ekran.toApp(x, y) : { x: x, y: y };
      var lx = (p.x - (parseFloat(c.style.left) || 0)) / Engine.scale;
      var ly = (p.y - (parseFloat(c.style.top) || 0)) / Engine.scale;
      return lx < 0 || ly < 0 || lx > W || ly > H ? null : { x: lx, y: ly };
    }
  };

  var updateFn = null;
  var renderFn = null;
  var rafId = null;
  var lastTime = 0;
  var acc = 0;

  function applySize() {
    var canvas = Engine.canvas;
    if (!canvas) return;
    var dpr = window.devicePixelRatio || 1;
    if (dpr > 3) dpr = 3;
    var cw = Math.round(W * dpr);
    var ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    Engine.dpr = dpr;

    var E = window.Ekran; // telefonda yatay döndürülmüş boyut
    var vw = (E && E.width) || window.innerWidth || W;
    var vh = (E && E.height) || window.innerHeight || H;
    var s = Math.min(vw / W, vh / H);
    if (!(s > 0)) s = 1;
    Engine.scale = s;
    var cssW = Math.floor(W * s);
    var cssH = Math.floor(H * s);
    var st = canvas.style;
    st.width = cssW + "px";
    st.height = cssH + "px";
    st.position = "absolute";
    st.left = Math.floor((vw - cssW) / 2) + "px";
    st.top = Math.floor((vh - cssH) / 2) + "px";

    resetTransform();
  }

  function resetTransform() {
    var ctx = Engine.ctx;
    if (!ctx) return;
    ctx.setTransform(Engine.dpr, 0, 0, Engine.dpr, 0, 0);
  }

  function frame(now) {
    if (!Engine.running) return;
    rafId = window.requestAnimationFrame(frame);
    if (typeof now !== "number") now = Date.now();
    if (!lastTime) lastTime = now;
    var dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt < 0) dt = 0;
    if (dt > 0.25) dt = 0.25; // sekme gizlenip dönünce birikmeyi sınırla
    acc += dt;

    var steps = 0;
    while (acc >= STEP && steps < MAX_STEPS) {
      if (updateFn) updateFn(STEP);
      Input.endFrame();
      acc -= STEP;
      steps++;
    }
    if (steps >= MAX_STEPS && acc >= STEP) acc = 0; // geride kaldıysak kalan birikimi at

    if (renderFn && Engine.ctx) {
      resetTransform();
      renderFn(Engine.ctx);
    }
  }

  window.Engine = Engine;
  window.Input = Input;
})();
