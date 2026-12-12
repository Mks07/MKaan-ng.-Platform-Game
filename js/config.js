// Ortak sabitler. Tüm dosyalar bunu kullanır. Değiştirirseniz bölüm tasarımları etkilenir.
window.CONFIG = {
  WIDTH: 960,            // mantıksal canvas genişliği (px)
  HEIGHT: 540,           // mantıksal canvas yüksekliği (px)
  TILE: 36,              // karo boyutu (px)
  ROWS: 15,              // her bölüm haritası 15 satır (15*36 = 540)

  GRAVITY: 1800,         // px/s^2
  MAX_FALL: 900,         // px/s
  RUN_SPEED: 220,        // px/s
  ACCEL: 1600,           // px/s^2 (yerde)
  AIR_ACCEL: 1100,       // px/s^2 (havada)
  JUMP_VELOCITY: -660,   // px/s  -> en fazla ~121 px (3.3 karo) yükselir
  JUMP_CUT: 0.45,        // zıplama tuşu erken bırakılırsa dikey hız bu oranla çarpılır
  COYOTE: 0.1,           // s
  JUMP_BUFFER: 0.12,     // s
  STOMP_BOUNCE: -480,    // düşmana üstten basınca

  PLAYER_W: 24,
  PLAYER_H: 30,
  INVULN: 1.5,           // hasar sonrası dokunulmazlık (s)
  LIVES: 10,
  LIVES_MID: 15,         // 4. sınıfta LIVES_MID_FROM. bölümden başlayarak can
  LIVES_MID_FROM: 5,
  LIVES_LATE: 20,        // 4. sınıfta LIVES_LATE_FROM. bölümden başlayarak can
  LIVES_LATE_FROM: 11,
  RESPAWN_BACK: 10,      // çukura düşünce bu kadar oyun saniyesi önceki güvenli yerden devam (s)
  STREAK_LIFE: 5,        // art arda bu kadar doğru cevap +1 can (bölümün başlangıç canını aşmaz)
  HOCA_LIVES: 30,        // Müzeyyen Hoca girişinde can
  FIGHT_LIVES: 15,       // Kelime Canavarı dövüşünde öğrencinin canı
  FIGHT_GOAL: 5,         // Kelime Canavarı 1. seviyede kurulacak cümle
  FIGHT_GOAL_STEP: 2,    // sonraki her seviyede eklenen cümle
  DAILY_LIMIT: 5400,     // öğrencinin günlük oyun süresi (s), 1,5 saat
  DAILY_WARN: 300,       // süre bitmeden bu kadar önce uyarı (s)
  LEVEL_TIME: 240,       // her bölümün süresi (s), 5. sınıf
  LEVEL_TIME_4: 300,     // 4. sınıf bölüm süresi (s), LEVEL_TIME_4_FROM. bölümden önce
  LEVEL_TIME_4_FROM: 5,  // bu bölümden başlayarak süre LEVEL_TIME_4 + LEVEL_TIME_4_EXTRA
  LEVEL_TIME_4_EXTRA: 240, // (s) 4 dk
  LEVEL_TIME_4_STEP: 60, // sonraki her bölümde eklenen süre (s)
  FIRE_SPEED: 150,       // canavar ateşinin yatay hızı (px/s), 4. sınıf
  FIRE_WARN: 0.5,        // ateş atmadan önce parlama (s)
  FIRE_LIFE: 3,          // ateşin en uzun ömrü (s)
  FIRE_MAX: 8,           // aynı anda en çok ateş
  BIG_W: 28,             // hamburger yiyince kutu (tek karoluk geçide sığar)
  BIG_H: 35,

  // Bölüm tasarımı için güvenli sınırlar
  MAX_JUMP_UP_TILES: 3,  // bir yüzeyden en fazla 3 karo yukarıdaki yüzeye çıkılabilir
  MAX_GAP_TILES: 3,      // aynı yükseklikte en fazla 3 karo boşluk atlanabilir

  ENEMY_SLOW: 50,        // px/s
  ENEMY_FAST: 110,       // px/s
  MOVING_PLATFORM_SPEED: 60, // px/s
  CRUMBLE_DELAY: 0.5,    // s (basıldıktan sonra düşme)
  CRUMBLE_RESPAWN: 3,    // s

  WRONG_COOLDOWN: 1.5,   // yanlış balona tekrar dokunma beklemesi (s)
  BUBBLE_MAX_VX: 110,    // px/s: balona yalnız bundan yavaş başlayan zıplama vurur (koşarak zıplayan içinden geçer)
  POINTS_CORRECT: 100,
  POINTS_BONUS: 200,     // gökyüzü bonus sorusu
  POINTS_VINE: 100,      // sarmaşığın tepesindeki her doğru kelime
  POINTS_STAR: 10,       // gökyüzü yıldızı
  POINTS_PER_SECOND: 5,
  SPEECH_STAGE: true     // 4. sınıf telaffuz aşaması herkese açık mı (kapalıyken ?telaffuz=1 ile denenir)
};
