# js/ - kod kuralları

Davranış: `docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md`. İmza: `CONTRACT.md`. Süreç: kök `CLAUDE.md`.

## Kalıp

- Kod ES5'tir (`var`, `function`), IIFE içindedir; dışarıya tek yol `window.X`.
- `game.js` ve `ui.js` başka modülü çoğunlukla korumalı çağırır: `api()`, `S()`, `snd()`, `hasFn()`.
  Hata konsola yazılır (yineleneni bastırılır) ve oyun sürer; sorun ararken konsola bak.
- Oyun mantığı `game.js`'te, gösterim `ui.js`'te. UI, olayları `UI.init(handlers)` ile verilen işleyicilere iletir.

## Tuzaklar

- `stages.js` ve `sky.js` LEVELS'i yükleme anında **yerinde** değiştirir. Oyundaki harita `levels.js`'teki değildir.
- `school.js`, `entities.js`'ten sonra yüklenir ve `Entities`'e ekleme yapar.
- `entities.js` içinde `Enemy`, `WordBubble` ve `Player` için `draw` sonradan sarmalanır
  (`baseEnemyDraw`, `baseBubbleDraw`, `basePlayerDraw`). İlk tanımı değiştirirken sarmalayanı da oku.
- `isFullSolid` (oyuncu) ile `isSolid` (canavar, yerleşim) farklıdır. `-` karosunu yalnız `isOneWayTile` görür.
- `SaveData` içindeki `sanitize` tanımadığı alanı atar. Yeni alan `defaults` ve `sanitize`'a birlikte eklenir.
- `THEMES`, `SENTENCES`, `LEVELS` sınıfa göre değişir (`Grades.set`); yüklenirken değişkene alma.
- Ekran boyutunu `window.innerWidth` yerine `Ekran.width` / `height` ile oku (döndürme).
- `Input` basış bayrakları her adımdan sonra `endFrame` ile silinir; yalnız `update` içinde oku.
- Harita dışı sağ/sol katıdır; alt boştur (düşme).
- Türkçe büyük/küçük harf: ad karşılaştırması yalnız `normName` ile. Sabit metinde `toUpperCase` kullanma (i/İ).

## X eklemek için

| Ne | Nerede |
|---|---|
| Ses | `Sound`'a fonksiyon, `game.js`'te `S('ad')`; CONTRACT |
| Karo | `World.fromLevel`, katılık fonksiyonları, `drawTiles`; gerekirse `stages.js` ve `sky.js`; CONTRACT; HARITA-VE-FIZIK |
| Canavar türü | `Monster` (boyut, `update`, `draw`) ve `populateMonsters` içindeki tür listeleri |
| Ekran | `index.html` `#screen-*`, `SCREEN_IDS`, UI fonksiyonu, `handlers`, durum adı, `update` içindeki arka plan listesi |
| Kayıt alanı | `defaults`, `sanitize`; raporda görünecekse `summarize`, `showReport`, `downloadCSV` |
| Aşama kuralı | `setupPhase`, `handleBubble`, `pushHUD`, `PHASE_NAMES` |
| Oyuncu olayı | `Player` bayrağı; `updatePlaying` içinde oku ve sıfırla |
