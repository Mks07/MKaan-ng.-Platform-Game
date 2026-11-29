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
  var keysHeld = { left: false, right: false, jump: false };
  // Dokunmatik butonlar: her biri basılı tutan pointerId kümesi
  var pointerHeld = { left: {}, right: {}, jump: {} };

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
    selectPressed: false,   // Enter veya ekrandaki "Seç" butonu (bu karede basıldı mı)
    // Game false yaparsa Space/ok tuşlarında preventDefault yapılmaz
    preventKeys: true,

    endFrame: function () {
      Input.jumpPressed = false;
      Input.pausePressed = false;
      Input.selectPressed = false;
    },

    reset: function () {
      keysHeld.left = keysHeld.right = keysHeld.jump = false;
      pointerHeld.left = {};
      pointerHeld.right = {};
      pointerHeld.jump = {};
      Input.left = Input.right = Input.jump = false;
      Input.jumpPressed = false;
      Input.pausePressed = false;
      Input.selectPressed = false;
      clearPressedClasses();
    }
  };

  function recompute() {
    var wasJump = Input.jump;
    Input.left = keysHeld.left || anyPointer(pointerHeld.left);
    Input.right = keysHeld.right || anyPointer(pointerHeld.right);
    Input.jump = keysHeld.jump || anyPointer(pointerHeld.jump);
    if (Input.jump && !wasJump) Input.jumpPressed = true;
  }

  function actionForKey(e) {
    var code = e.code || "";
    var key = e.key || "";
    if (code === "ArrowLeft" || code === "KeyA" || key === "ArrowLeft" || key === "Left" || key === "a" || key === "A") return "left";
    if (code === "ArrowRight" || code === "KeyD" || key === "ArrowRight" || key === "Right" || key === "d" || key === "D") return "right";
    if (code === "Space" || code === "KeyW" || code === "ArrowUp" || key === " " || key === "Spacebar" || key === "ArrowUp" || key === "Up" || key === "w" || key === "W") return "jump";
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
    if (a === "select") {
      if (!e.repeat) Input.selectPressed = true;
      return;
    }
    keysHeld[a] = true;
    recompute();
  }

  function onKeyUp(e) {
    var a = actionForKey(e);
    if (!a || a === "pause" || a === "select") return;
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
      press(e);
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

  // Butonların dışında bırakılan parmaklar için güvenlik ağı
  function onGlobalPointerUp(e) {
    var changed = false;
    ["left", "right", "jump"].forEach(function (a) {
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
      window.addEventListener("resize", applySize);
      window.addEventListener("orientationchange", applySize);

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", function () { Input.reset(); });
      window.addEventListener("pointerup", onGlobalPointerUp);
      window.addEventListener("pointercancel", onGlobalPointerUp);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) Input.reset();
        lastTime = 0;
        acc = 0;
      });

      bindTouchButton("btn-left", "left");
      bindTouchButton("btn-right", "right");
      bindTouchButton("btn-jump", "jump");
      // "Seç" butonu: her dokunuş tek bir seçimdir
      var sel = document.getElementById("btn-select");
      if (sel) {
        sel.addEventListener("pointerdown", function (e) {
          try { e.preventDefault(); } catch (err) { /* yok say */ }
          Input.selectPressed = true;
          try { sel.classList.add("pressed"); } catch (err) { /* yok say */ }
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
          sel.addEventListener(ev, function () { try { sel.classList.remove("pressed"); } catch (err) { /* yok say */ } });
        });
        sel.addEventListener("contextmenu", function (e) { try { e.preventDefault(); } catch (err) { /* yok say */ } });
      }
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
    resize: function () { applySize(); }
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

    var vw = window.innerWidth || W;
    var vh = window.innerHeight || H;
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
