# Mimari

İlgili: imzalar `CONTRACT.md`, akış `docs/OYUN-AKISI.md`, harita `docs/HARITA-VE-FIZIK.md`, veri `docs/ICERIK-VE-KAYIT.md`.

## Kısıtlar

- `file://` ile çalışır: ES module, `import` yok; `fetch` yalnız `js/bulut.js` (sitede); derleme ve bağımlılık yok.
- Her dosya klasik `<script>`'tir ve bir ya da birkaç global tanımlar; kod dosyaları ES5 IIFE'dir.
- Görseller canvas ile çizilir; efektler WebAudio, okuma `speechSynthesis` ile üretilir.

## Betik sırası (`index.html`)

| Sıra | Dosya | Tanımladığı / değiştirdiği |
|---|---|---|
| 1 | `js/config.js` | `CONFIG` |
| 2 | `data/words.js` | `THEMES` |
| 3 | `data/names.js` | `ENEMY_NAMES` |
| 4 | `data/students.js` | `STUDENTS` |
| 5 | `data/avatars.js` | `AVATARS` |
| 5a | `data/avatars5.js` | `AVATARS_5` |
| 5b | `data/genders.js` | `STUDENT_GENDERS` |
| 6 | `data/sentences.js` | `SENTENCES` |
| 6b | `data/words4.js`, `data/sentences4.js`, `data/konusma4.js`, `data/students4.js` | `THEMES_4`, `SENTENCES_4`, `KONUSMA_4`, `STUDENTS_4`, `STUDENT_GENDERS_4`, `ENEMY_NAMES_4` |
| 7 | `js/levels.js` | `LEVELS` |
| 8 | `js/stages.js` | LEVELS'i değiştirir (`LEVELS.__staged`) |
| 9 | `js/sky.js` | LEVELS'i değiştirir (`LEVELS.__sky`) |
| 9b | `js/grades.js` | `Grades` (LEVELS hazır olduktan sonra) |
| 9c | `js/birlestir.js` | `Birlestir` |
| 10 | `js/storage.js` | `SaveData` |
| 10b | `js/bulut.js` | `Bulut` |
| 11 | `js/audio.js` | `Sound` (yüklenirken `SaveData.load` çağırır) |
| 12 | `js/music.js` | `Music` (`Sound.output` kullanır) |
| 12b | `js/ekran.js` | `Ekran` |
| 13 | `js/engine.js` | `Engine`, `Input` |
| 14 | `js/entities.js` | `Entities`, `World` |
| 15 | `js/school.js` | `Entities.School`, `Entities.drawTurkishFlag` ekler |
| 15b | `js/teacher.js` | `Entities.Teacher`, `placeTeachers`, `drawTeacherPortrait` ekler |
| 15b1 | `js/arkaplan.js` | `Arkaplan`; `World.prototype.drawBackground` sarmalar (4. sınıf manzaraları) |
| 15b1a | `js/ates.js` | `Ates`; `World` (`populateMonsters`, `update`, `respawnPlayer`, `drawParticles`) ve `Enemy` / `Monster` `draw` sarmalar |
| 15b2 | `js/vine.js` | `World` ve `Player` sarmalar, iki sınıfın bütün haritalarını uzatır |
| 15b3 | `js/efekt.js` | `Efekt`; `World` (`drawBackground`, `draw`, `update`) sarmalar (4. sınıf; `docs/EFEKTLER.md`) |
| 15b4 | `js/kiyafet.js` | `Kiyafet` (4. sınıf; `docs/KIYAFET-VE-HAYVAN.md`) |
| 15b5 | `js/hayvan.js` | `Hayvan`; `World` (`update`, `updateEntering`, `respawnPlayer`, `drawPlayer`) sarmalar (4. sınıf) |
| 15c | `js/telaffuz.js` | `Telaffuz` |
| 15d | `js/fight.js` | `Fight` |
| - | `js/hareket.js` | `Hareket`; `sokak.js`'ten önce |
| - | `js/sokak.js` | `Sokak`; `fight.js`'ten hemen sonra, `game.js`'ten önce |
| - | `js/kardes-harita.js` | `KARDES_HARITA`, `KardesHarita`; yüklenirken 6 haritayı denetler (`docs/KAYIP-KARDES.md`) |
| - | `js/kardes-soru.js` | `KardesSoru` (`THEMES_4`, `SENTENCES_4`'ü çalışma anında okur) |
| - | `js/kardes.js` | `Kardes`; `sokak.js`'ten sonra, `ui.js`'ten önce |
| 16 | `js/ui.js` | `UI` |
| 17 | `js/game.js` | `Game`; `DOMContentLoaded`'da `Game.boot` |

Sıra neden önemli: `js/stages.js` ve `js/sky.js` yükleme anında çalışır ve `js/sky.js`, `js/stages.js`'in yazdığı `regions` ile
`gateCols` alanlarını kullanır. Okul ve bayrak, `World.fromLevel` ile `Flag` çiziminde çalışma anında aranır;
yoksa oyun onlarsız sürer (okul yoksa bayrağa değmek bölümü bitirir).
`data/konusma4.js` (`KONUSMA_4`) `REQUIRED` içinde değildir: yoksa konuşma aşaması atlanır (`talkOn`; `docs/KONUSMA.md`).
`js/arkaplan.js` ve `js/ates.js` yüklenirken `World` / `Entities`'i sarmalar: `js/entities.js`'ten sonra, `js/vine.js`'ten
önce gelmelidir. Bölümde `bg` / `fire` alanı yoksa (5. sınıf) eski işleve dönerler (`docs/ARKAPLAN-VE-ATES.md`).
`js/efekt.js` üçünden de sonra gelir; `REQUIRED` içinde değildir, yoksa oyun efektsiz sürer.
`js/kiyafet.js` ve `js/hayvan.js` ondan sonra gelir; onlar da `REQUIRED` içinde değildir, yoksa oyun kıyafetsiz ve hayvansız sürer.
Kayıp Kardeş'in üç dosyası da `REQUIRED` içinde değildir: `Kardes` yoksa harita düğmesi gizlenir (`kardesVar`); `KARDES_HARITA` ya da `KardesSoru`
yoksa `Kardes` düz bir yedek haritayla ve sorusuz (kart açılmaz, cevap doğru sayılır) kilitlenmeden sürer. `Kardes`, `Hareket` ve `Kiyafet`'i çalışma anında arar.

## Veri akışı

```
levels.js -> stages.js -> sky.js -> LEVELS -> World.fromLevel -> world
THEMES + SENTENCES -> Game (setupPhase) -> balon metinleri
Input -> World.update -> Player bayrakları -> Game (updatePlaying) -> can / puan / aşama
Game -> UI.updateHUD ve ekranlar;  Game -> SaveData -> localStorage
UI butonları -> handlers (game.js) -> durum değişimi
```

`Grades.set(sinif)` girişte çağrılır ve `THEMES`, `SENTENCES`, `LEVELS` globallerini değiştirir; çıkışta 5'e döner.
Bu globalleri yüklenirken kopyalama, her kullanımda `window`dan oku.

## Döngü

- `Engine.start(update, render)` bir kez çağrılır ve hep çalışır; hangi işin yapılacağına `Game` durumu karar verir.
- Sabit adım 1/60 sn, karede en çok 5 adım; kare süresi 0,25 sn ile sınırlı. Her adımdan sonra `Input.endFrame`.
- Mantıksal alan `CONFIG.WIDTH` x `CONFIG.HEIGHT`; piksel oranı en çok 3; pencereye 16:9 sığdırılır (`applySize`).

## Yatay ekran (`js/ekran.js`)

- Telefonda menü butonuna basınca tam ekran ve yatay kilit denenir (`lock`); olmazsa sessizce geçilir.
- Dokunmatik cihaz hâlâ dikse `html.rotated` ile `.app` 90 derece döner. Öğrenci ve öğretmen girişi döndürülmez (klavye).
- `Ekran.width` / `height` oyunun gördüğü boyuttur. Fare/parmak noktası gerekiyorsa `Engine.toLogical` kullan.

## Açılış (`Game.boot`)

1. `checkContract`: `REQUIRED` tablosu. SENTENCES, STUDENTS, ENEMY_NAMES, AVATARS ve AVATARS_5 denetlenmez.
2. `UI.init(handlers)`, `Engine.init(canvas)`.
3. Ses tercihi (`SaveData`) ve dokunmatik tercihi (`readTouchPref`).
4. `showMenu`; sorun varsa `UI.showError`.
5. `buildMenuWorld`: menü arka planı, ilk bölümün balonsuz dünyası.
6. Sekme gizlenince duraklatma dinleyicisi; `Engine.start`.

## Dayanıklılık

- `api()`, `S()` (game) ve `snd()` (ui) eksik ya da hatalı çağrıyı konsola yazar, oyunu durdurmaz.
- `update` ve `render` hataları toplam en çok 5 kez yazılır. Ekran donmuş görünüyorsa konsola bak.
- `checkWorld` başarısızsa bölüm açılmaz, menüye dönülür.
- `localStorage` yoksa kayıt bellekte tutulur.

## Dışa açık `Game`

`boot`, `startLevel`, `pause`, `resume` ve salt okunur `state`, `run` (testler kullanır).

## Kullanılmayan kod (güvenme)

- `handlers` içindeki `onPlay` ve `onReset`: bağlı buton yok. `UI.showSettingsMessage` yalnız `onReset`'ten çağrılır.
- `player.stomped`: `Game` okumaz.
- `CONFIG.MAX_JUMP_UP_TILES`, `CONFIG.MAX_GAP_TILES`, `CONFIG.ROWS`: tasarım notudur, kod okumaz.
- Bölümlerdeki `distractors`: okunmaz (bkz. `docs/OYUN-AKISI.md`, aşama 1).
- Zararsız canavar (`friendly`) dalları: `monsterFriendly` bütün bölümlerde `false`.
- `js/game.js` başındaki durum listesi yorumunda login ve report eksiktir.
