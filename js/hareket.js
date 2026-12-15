// Sokak Kahramanı'nın dövüş hareketleri: vuruş tablosu, pozlar ve eklemli çöp adam iskeleti. Global: window.Hareket
// Oyun kuralı bilmez; js/sokak.js kullanır. 2. ve 4. sınıf oyunlarında dosya aynıdır. Ayrıntı: docs/SOKAK-KAHRAMANI.md ("Dövüş hareketleri").
// Yerel koordinat: ayak y = 0, boy 50, yüz +x.
(function () {
  "use strict";

  var KALCA = [0, -15], OMUZ = [0, -25], BACAK = 8.2, KOL = 8.4; // eklemler; uzuvların yarım boyu

  // a: [ön ayak, arka ayak], e: [ön el, arka el], don: gövdenin dönüşü (- geriye yatar), kay: kalça kayması, sx: kendi ekseninde dönüş
  function poz(a, e, don, kay, sx) { return { a: a, e: e, don: don || 0, kay: kay || [0, 0], sx: sx == null ? 1 : sx }; }
  var GARD = poz([[7, 0], [-7, 0]], [[12, -26], [7, -22]], 0.04);

  // sure: hareketin süresi; vurus: bu orandan sonra değer; hasar; itme: geri itme; kaldir: rakibin havaya kalkma hızı;
  // ileri: oyuncunun atılma hızı; cak: havadaki rakibi yere çarpar; hava: gövde ortasından döner; k: [oran, poz] kareleri
  var VURUS = {
    yumruk1: { sure: 0.22, vurus: 0.25, hasar: 1, itme: 170, k: [[0.28, poz([[11, 0], [-9, 0]], [[29, -27], [3, -23]], 0.08, [4, 0])], [0.55, poz([[11, 0], [-9, 0]], [[29, -27], [3, -23]], 0.08, [4, 0])]] },
    yumruk2: { sure: 0.24, vurus: 0.25, hasar: 1, itme: 190, k: [[0.3, poz([[10, 0], [-12, 0]], [[5, -25], [30, -26]], 0.2, [6, 0])], [0.58, poz([[10, 0], [-12, 0]], [[5, -25], [30, -26]], 0.2, [6, 0])]] },
    yumruk3: { sure: 0.34, vurus: 0.38, hasar: 1, itme: 150, kaldir: 430, k: [[0.22, poz([[10, 0], [-9, 0]], [[7, -11], [6, -22]], 0.22, [2, 5])], [0.48, poz([[10, 0], [-8, 0]], [[17, -47], [-6, -19]], -0.14, [5, -3])], [0.7, poz([[10, 0], [-8, 0]], [[15, -48], [-6, -19]], -0.14, [5, -3])]] },
    tekme1: { tekme: true, sure: 0.3, vurus: 0.35, hasar: 1, itme: 330, k: [[0.22, poz([[11, -16], [-4, 0]], [[9, -24], [-6, -22]], -0.1)], [0.42, poz([[30, -22], [-4, 0]], [[2, -20], [-14, -27]], -0.3)], [0.65, poz([[30, -22], [-4, 0]], [[2, -20], [-14, -27]], -0.3)]] },
    tekme2: { tekme: true, sure: 0.4, vurus: 0.48, hasar: 1, itme: 420, k: [[0.18, poz([[5, -3], [-4, 0]], [[9, -24], [-9, -24]], 0, [0, 0], 0.2)], [0.34, poz([[8, -12], [-4, 0]], [[9, -24], [-9, -24]], 0, [0, 0], -1)], [0.46, poz([[18, -24], [-4, 0]], [[6, -22], [-12, -26]], -0.15, [0, 0], 0.3)], [0.56, poz([[30, -34], [-3, 0]], [[-3, -18], [-15, -30]], -0.38)], [0.74, poz([[30, -34], [-3, 0]], [[-3, -18], [-15, -30]], -0.38)]] },
    tekme3: { tekme: true, sure: 0.38, vurus: 0.35, hasar: 2, itme: 90, kaldir: 620, k: [[0.2, poz([[9, 0], [-9, 0]], [[6, -20], [-9, -20]], 0.12, [0, 5])], [0.42, poz([[17, -46], [-3, 0]], [[-7, -14], [-16, -31]], -0.4)], [0.72, poz([[15, -47], [-3, 0]], [[-7, -14], [-16, -31]], -0.4)]] },
    ucan: { tekme: true, hava: true, sure: 0.4, vurus: 0.15, hasar: 2, itme: 620, kaldir: 260, ileri: 470, sicra: -330, k: [[0.2, poz([[4, 3], [-4, 1]], [[9, -36], [-9, -34]], -1.3)], [0.75, poz([[4, 3], [-4, 1]], [[9, -36], [-9, -34]], -1.3)]] },
    havaYumruk: { hava: true, sure: 0.32, vurus: 0.38, hasar: 2, itme: 120, cak: true, dal: 420, k: [[0.25, poz([[6, -8], [-9, -6]], [[9, -50], [0, -50]], -0.25)], [0.5, poz([[0, -5], [-11, -5]], [[22, -14], [18, -11]], 0.45)], [0.8, poz([[0, -5], [-11, -5]], [[22, -14], [18, -11]], 0.45)]] },
    havaTekme: { tekme: true, hava: true, sure: 0.32, vurus: 0.2, hasar: 2, itme: 420, k: [[0.25, poz([[30, -17], [-5, -11]], [[3, -24], [-13, -29]], -0.2)], [0.8, poz([[30, -17], [-5, -11]], [[3, -24], [-13, -29]], -0.2)]] }
  };
  var SIRA = { yumruk: ["yumruk1", "yumruk2", "yumruk3"], tekme: ["tekme1", "tekme2", "tekme3"] };

  // Hangi vuruş: havadaysa hava vuruşu, koşarken tekme uçan tekme, yoksa sıradaki (n: bu düğmeye art arda kaçıncı basış, 0'dan)
  function sec(tus, n, havada, kosuyor) {
    if (havada) return tus === "tekme" ? "havaTekme" : "havaYumruk";
    if (tus === "tekme" && kosuyor) return "ucan";
    return SIRA[tus][n % 3];
  }

  function ara(x, y, u) { return x + (y - x) * u; }
  function ara2(x, y, u) { return [ara(x[0], y[0], u), ara(x[1], y[1], u)]; }
  function karis(p, q, u) {
    return { a: [ara2(p.a[0], q.a[0], u), ara2(p.a[1], q.a[1], u)], e: [ara2(p.e[0], q.e[0], u), ara2(p.e[1], q.e[1], u)],
             don: ara(p.don, q.don, u), kay: ara2(p.kay, q.kay, u), sx: ara(p.sx, q.sx, u) };
  }

  // Vuruşun u (0-1) anındaki pozu: gardla başlar ve biter
  function vurusPozu(ad, u) {
    var k = VURUS[ad].k, once = [0, GARD], i;
    for (i = 0; i <= k.length; i++) {
      var s = k[i] || [1, GARD];
      if (u <= s[0]) return karis(once[1], s[1], (u - once[0]) / Math.max(0.001, s[0] - once[0]));
      once = s;
    }
    return GARD;
  }

  // o: { vx, anim }; durum: "bekle" | "gard" | "kos" | "zipla" | "geril" | "acit" | "ucus" | "yerde" | "yorgun"
  function durusPozu(durum, anim) {
    var f = anim * 12, k = Math.sin(f), c = Math.cos(f), n = Math.sin(anim * 3);
    if (durum === "kos") return poz([[k * 15, -Math.max(0, c) * 8], [-k * 15, -Math.max(0, -c) * 8]], [[-k * 11 + 3, -19 - Math.abs(k) * 2], [k * 11 + 3, -19 - Math.abs(k) * 2]], 0.2, [0, -Math.abs(c) * 1.6]);
    if (durum === "zipla") return poz([[9, -10], [-7, -4]], [[12, -33], [-12, -31]], 0.08);
    if (durum === "gard") return poz(GARD.a, [[12, -26 + n], [7, -22 + n]], 0.04, [0, n * 0.5 + 0.8]);
    if (durum === "geril") return poz([[10, 0], [-9, 0]], [[-12, -31], [13, -24]], -0.2);
    if (durum === "acit") return poz([[9, 0], [-6, 0]], [[14, -32], [6, -34]], -0.34, [-3, 0]);
    if (durum === "ucus") return poz([[8, -4], [0, 1]], [[11, -36], [-11, -35]], 0);
    if (durum === "yerde") return poz([[5, 1], [-4, 0]], [[10, -30], [-9, -31]], -Math.PI / 2, [0, 18]);
    if (durum === "yorgun") return poz([[8, 0], [-8, 0]], [[9, -9], [-5, -9]], 0.14, [0, 2]);
    return poz([[5, 0], [-5, 0]], [[12, -17 + n], [-10, -15 - n]]);
  }

  // Önceki çizimden yumuşak geçiş: o._poz son çizilen poz, t oyunun saati
  function yumusat(o, hedef, t, hiz) {
    var dt = t - (o._pozT == null ? -1 : o._pozT);
    o._pozT = t;
    o._poz = !o._poz || dt < 0 || dt > 0.3 ? hedef : karis(o._poz, hedef, 1 - Math.exp(-dt * (hiz || 22)));
    return o._poz;
  }

  // İki parçalı uzvun eklemi: yon +1 öne (diz), -1 aşağı-arkaya (dirsek)
  function eklem(b, u, yarim, yon) {
    var dx = u[0] - b[0], dy = u[1] - b[1], d = Math.sqrt(dx * dx + dy * dy) || 0.01, h = Math.sqrt(Math.max(0, yarim * yarim - d * d / 4));
    return [(b[0] + u[0]) / 2 + dy / d * h * yon, (b[1] + u[1]) / 2 - dx / d * h * yon];
  }

  // Çizimin kullandığı duruş: ayak ve el gövdeyle birlikte kayan koordinatta
  function cizim(p, hava) {
    function geri(n) { return [n[0] - p.kay[0], n[1] - p.kay[1]]; }
    return { ayak: hava ? p.a.slice() : p.a.map(geri), el: p.e.slice(), don: p.don, kay: p.kay, sx: p.sx, hava: hava };
  }

  window.Hareket = {
    VURUS: VURUS, KALCA: KALCA, OMUZ: OMUZ,
    sec: sec, vurusPozu: vurusPozu, durusPozu: durusPozu, yumusat: yumusat, cizim: cizim,
    diz: function (ayak) { return eklem(KALCA, ayak, BACAK, 1); },
    dirsek: function (el) { return eklem(OMUZ, el, KOL, -1); }
  };
})();
