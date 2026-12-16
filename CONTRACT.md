# Geliştirici sözleşmesi: globaller, imzalar, veri şekilleri

Yalnız API burada. Davranış ve gerekçe: `docs/`. Genel kurallar: `CLAUDE.md`. Yükleme sırası: `docs/MIMARI.md`.

## Globaller

| Global | Dosya |
|---|---|
| `CONFIG` | `js/config.js` |
| `THEMES` | `data/words.js` |
| `SENTENCES` | `data/sentences.js` |
| `STUDENTS` | `data/students.js` |
| `ENEMY_NAMES` | `data/names.js` |
| `AVATARS` | `data/avatars.js` |
| `AVATARS_5` | `data/avatars5.js` |
| `STUDENT_GENDERS` | `data/genders.js` |
| `THEMES_4`, `SENTENCES_4` | `data/words4.js`, `data/sentences4.js` |
| `KONUSMA_4` | `data/konusma4.js` |
| `STUDENTS_4`, `STUDENT_GENDERS_4`, `ENEMY_NAMES_4` | `data/students4.js` |
| `YENILIKLER` | `data/yenilikler.js` |
| `LEVELS` | `js/levels.js` (sonra `js/stages.js`, `js/sky.js` değiştirir) |
| `Stages` | `js/stages.js` (`findCheckpoints(level) -> [{ region, col, row }]`; `row` oyuncunun durduğu satır) |
| `Grades` | `js/grades.js` (`THEMES`, `SENTENCES`, `LEVELS` globallerini değiştirir) |
| `Birlestir` | `js/birlestir.js` (sunucuda `require`) |
| `SaveData` | `js/storage.js` |
| `Bulut` | `js/bulut.js` |
| `Telaffuz` | `js/telaffuz.js` |
| `Fight` | `js/fight.js` |
| `Sokak` | `js/sokak.js` |
| `Hareket` | `js/hareket.js` |
| `KARDES_HARITA`, `KardesHarita` | `js/kardes-harita.js` |
| `KardesSoru` | `js/kardes-soru.js` |
| `Kardes` | `js/kardes.js` |
| `Sound` | `js/audio.js` |
| `Music` | `js/music.js` |
| `Ekran` | `js/ekran.js` |
| `Engine`, `Input` | `js/engine.js` |
| `Entities`, `World` | `js/entities.js` (`js/school.js`, `js/teacher.js` ekler) |
| `Arkaplan` | `js/arkaplan.js` (`World.prototype.drawBackground` sarmalar) |
| `Ates` | `js/ates.js` (`World` ve `Enemy` / `Monster` işlevlerini sarmalar) |
| `Efekt` | `js/efekt.js` (`World.prototype.drawBackground`, `draw`, `update` sarmalar) |
| `Kiyafet` | `js/kiyafet.js` |
| `Hayvan` | `js/hayvan.js` (`World.prototype.update`, `updateEntering`, `respawnPlayer`, `drawPlayer` sarmalar) |
| `UI` | `js/ui.js` |
| `Game` | `js/game.js` |

`Storage` ve `Audio` adları yasak. Tablo dışında global ekleme; eklersen buraya yaz.

## Veri

```js
THEMES    = [{ id, title, titleEn, color, words: [{ en, tr, emoji?, resimYok? }] }]   // resimYok: 4. sınıf, resim sorusunda sorulmaz
THEMES_4  = THEMES + temada tips: [{ en, ceviri, tr }]   // ceviri: en'in Türkçesi, tr: açıklama
SENTENCES = { temaId: { fill: [{ s: "... ___ ...", a, tr }], build: [{ en, tr }] } }
STUDENTS = [ad]   ENEMY_NAMES = [ad]
AVATARS = { ad: { skin, skinShade, hair, beard, eyes, shirt, pants, shoes } }
AVATARS_5 = { ad: { colors: { harf: renk }, pixels: [24 satır x 18 harf; "." saydam] } }
YENILIKLER = [{ id, tarih: "YYYY-AA-GG", metin, sinif?: [4|5] }]   // id büyük = yeni
KONUSMA_4 = { uniteId: [{ q, tr, x?: [metin], xTr?: [metin], ok: [kalıp], xAny: bool, say: [metin], wrong: [metin] }] }
// q, tr, ok, say, wrong içinde {x} yuvası olabilir; ok küçük harf, noktalamasız, kısaltmalar açık (docs/KONUSMA.md)
```

Kurallar ve tema id'leri: `docs/ICERIK-VE-KAYIT.md`.

## LEVELS

```js
// js/levels.js (ham)
{ id, themeId, name, wordCount,
  distractors,      // okunmaz
  mixed,            // yalnız aşama 1
  timeLimit,        // sn, 0 = süresiz; stages.js 3 ile çarpar
  map }             // 15 eşit uzunlukta metin; sky.js sonrası 27 satır
// js/stages.js ekler
regions: [{ start, end }], gateCols: [sutun], fillCount, buildCount, buildDistractors,
monsterFriendly, monsterSpeed
// js/sky.js ekler
skyRows
// js/grades.js ekler (4. sınıf; buildLevels4). LEVELS haritadaki sıradadır: 1, 2, Z1, 3, 4, Z2, ..., 9, 10, Z5, 11..20
id                              // normal bölüm 1-20; ünite k'nin (1-5) zor bölümü 20 + k
label                           // "1".."20", "Z1".."Z5" (harita, rapor, CSV)
order                           // haritadaki sıra 1..25 (aşağıda p = order - 1)
hard, after, unlockTo           // zor bölümde hard: true, after: 2k (kapı bölümü), unlockTo: 2k + 1
                                // ünite 1-5'in 2. normal bölümünde unlockTo: null; öbür bölümlerde alan yok
speechCount                     // telaffuz kelime sayısı: min(10, p + 2)
talkCount                       // konuşma soru sayısı: p < 7: 1, p < 14: 2, sonra 3
turler: ["tr2en"|"resim"|"dinle"|"en2tr"]   // Kelime Eşleştirme soru türleri; yoksa mixed kuralı
harfCount                       // Harfleri topla kelime sayısı: p < 2: 0, p < 14: 1, sonra 2
teacherSpots: [{ col, row }]   // row: bulut satırı
timeLimit                       // CONFIG.LEVEL_TIME_4; n >= LEVEL_TIME_4_FROM: + LEVEL_TIME_4_EXTRA + (n - LEVEL_TIME_4_FROM) * LEVEL_TIME_4_STEP
lives                           // n >= CONFIG.LIVES_MID_FROM: LIVES_MID; n >= LIVES_LATE_FROM: LIVES_LATE (yoksa alan yok, CONFIG.LIVES)
                                // n: normal bölümde id, zor bölümde unlockTo (sonraki normal bölüm)
bg: "orman"|"sehir"|"bulut"|"deniz"|"col"|"kar"|"gunbatimi"|"gece"   // Arkaplan sahnesi, BGS[p % 8]
music: "lvl0".."lvl24"          // Music parçası, "lvl" + p
fire: { share, cooldown }       // ateşçi canavar oranı (0-1), iki ateş arası sn
monsterSpeed, wordCount, fillCount, buildCount, buildDistractors, mixed   // zorluk eğrisiyle (p'ye göre) yeniden yazılır
```

5. sınıf bölümlerinde `bg`, `music`, `fire` yoktur; yoksa ya da tanınmazsa eski davranış sürer.

Karo karakterleri: `docs/HARITA-VE-FIZIK.md`.

## Grades

```
list  current  get(sinif?) -> { grade, label, teacher, openLogin, byNumber, themes, sentences, levels, students, genders, enemies }
set(5|4)
isOpen(level, kayit) -> bool   // normal: id <= unlocked; zor: unlocked > after || stars[after] >= 1
```

## SaveData

```
setUser(ad|null, sinif = 5)  getUser()  load()  save(kayit)  deviceId() -> "a-z0-9" (6-16, bu tarayıcı)
setLevelResult(levelId, stars, score, unlockTo?)   // stars >= 1 iken unlocked: unlockTo undefined -> max(unlocked, id + 1); null -> değişmez; sayı -> max(unlocked, unlockTo)
recordAttempt(levelId, kazandi, yanlis, dusme = 0)   setTalk(levelId, 2|1)   // konuşma sonucu, en iyisi kalır
wrongWord(levelId, en)  rightWord(en)  reviewWords(levelId) -> [{ en, n, lv, t }]   // tekrar bekleyen, levelId bölümününkiler hariç
markLogin()  setSound(bool)  reset()       loadUser(ad, sinif)  resetUser(ad, sinif)
addPlayTime(saniye, "YYYY-AA-GG")  playedToday("YYYY-AA-GG", ad?, sinif?) -> saniye   // ad yoksa giriş yapan
removeUser(ad, sinif)  listUsers(sinif) -> [ad]  mergeUser(ad, sinif, kayit)
setDolap({ yuva: id }) -> kayit   // bütün seçimi yazar, {} hepsini çıkarır; nesne değilse kayıt değişmez
setDevam(levelId, { p, e, r, s, z } | null) -> kayit   // yarım kalan bölüm; verilmeyen alan kalır, null siler   getDevam(levelId) -> { p, e, r, s, z, t } | null
kayit = { unlocked, stars, best, sound, say, konus, canavar, sokak, kardes, tries, falls, plays, wins, mistakes, lastPlayed, lastLogin,
          epoch, dev: { cihaz: { plays, wins, mistakes, tries, falls } }, gun: { tarih, dev: { cihaz: saniye } },
          yanlis: { en: { n: toplam yanlış, k: 1 tekrar bekliyor | 0, lv: bölüm id, t: ISO } },   // en çok 30 kelime
          devam: { bölüm id: { p: biten aşama 1-3 | 0 silindi, e: yanlış, r: rapora yazılmış yanlış, s: puan, z: kalan sn, t: ISO } },   // 4. sınıf
          dolap: { s: { yuva: eşya id }, t: ISO | null } }   // takılanlar; t: son seçim, null: hiç seçilmedi
// plays, wins, mistakes, tries, falls (bölüm -> çukura düşme): dev toplamı
// canavar (Kelime Canavarı, 4. sınıf): { seviye 1-10: yıldız 1-3 }
// sokak (Sokak Kahramanı, 4. sınıf): { k: bitirilen kısım 0-4, y: yıldız 0-3 }
// kardes (Kayıp Kardeş, 4. sınıf): { bölüm 1-6: yıldız 1-3 }   setKardes(bölüm 1-6, yıldız 1-3) -> kayit   // en iyisi kalır
// say (telaffuz), konus (konuşma): { bölüm id: 2 söyleyerek / konuşarak | 1 dinleyerek }
```

`localStorage` erişimleri korumalıdır; yoksa bellekte çalışır. Anahtarlar: `docs/ICERIK-VE-KAYIT.md`.

## Birlestir, Bulut, /api/kayit

```
Birlestir.defaults()  sanitize(kayit, cihaz)  merge(a, b, cihaz)  normName(ad)  idFor(ad, sinif) -> "4-..."
Birlestir.playedOn(kayit, "YYYY-AA-GG") -> saniye   OGRETMEN_NAME   isOgretmen(ad) -> bool
// defaults().kardes = {}; sanitize: kardes anahtarı 1-6 (MAX_KARDES), değeri 1-3; merge: bölüm başına büyük (maxMap)
Birlestir.nextDolapT(eskiT|null, simdiMs) -> ISO   // yeni dolap seçiminin tarihi; eskiT'den en az 1 ms büyük
Bulut.enabled  sync(ad, sinif) -> Promise("ok"|"yok"|"bekliyor"|"cihaz")  flush()  pending()
Bulut.login(ad, sinif) -> Promise({ status, error })   // 200 | 403 error "cihaz-sinir" | "ad-sinir" | 0 (kapalı ya da ulaşılamadı)
Bulut.clearDevices(ad, sinif, sifre) -> Promise({ status })   deviceLabel() -> "Android telefon · Chrome"
Bulut.report(sifre) -> Promise({ status, records })   reset(ad, sinif, sifre) -> Promise({ status })
Bulut.report(sifre) döndürdüğünde ayrıca oneriler: [{ id, lv, t, d }], cihazlar: { id: [{ c, e, ilk, son }] },
  cihazAdlari: { cihazKodu: [id] }, sinir: 2, adSiniri: 2
Bulut.ogretmen(sifre) -> Promise({ status })   feedback(ad, sinif, bolumId, metin) -> Promise("ok"|"bekliyor"|"yok")   pendingFeedback() -> sayı
Bulut.resetAll(sifre, [{ name, grade }]) -> Promise({ status })
POST /api/kayit { op: "sync", id, data, cihaz?, etiket? } | { op: "report", pw } | { op: "reset", id, pw } | { op: "resetAll", pw }
  | { op: "ogretmen", pw } | { op: "oneri", id, lv, t } | { op: "giris", id, cihaz, etiket } | { op: "cihazSil", id, pw }
  200 tamam, 400 boş öneri ya da bozuk cihaz kodu, 401 şifre, 403 cihaz-sinir / ad-sinir, 404 öğrenci yok, 429 çok deneme, 503 veritabanı ya da `TEACHER_PASSWORD` / `OGRETMEN_PASSWORD` yok
```

## Fight (Kelime Canavarı)

```
start({ level (0-9), goal, sentences: [{ tokens, punct, en, tr }], words: [en], lives, name, color }) -> durum
update(dt, { left, right, jump, jumpPressed, punchPressed }) -> null | "win" | "lose"   // sonuç sahnesi bitince
draw(ctx)  takeEvents() -> [{ type, data }]   state   GROUND  MONSTER_HP
LEVELS = [{ bg, ad, en, zemin: [üst, toprak] }]   // 10 seviye; bg: Arkaplan.sahneler ya da Arkaplan.dovus
_calm()  _throw()  // test
olay türleri: throw punch hit smash thud hurt jump land collect(kelime) early(kelime: ilk sıra hatası) wrong(kelime: sonraki sıra hatası) sentence(cümle) win lose
Input.punch  Input.punchPressed   (F, X, J, btn-punch)   Input.kick  Input.kickPressed   (K, C, btn-kick; Sokak'ta tekme, Kayıp Kardeş'te büyü)
UI.showFightSelect([{ title, titleEn, color, goal, stars, locked, alt? }], { baslik?, aciklama?, kardes? }?)   // alt: kart altı metni ("titleEn · goal cümle" yerine); kardes: 3 sütun
UI.showFightIntro({ level, goal, lives, color })  UI.showMap(..., { fight })
UI.setFightMode(on, mod)   // mod: true | 'sokak' -> 🦶 tekme; 'kardes' -> 🦶 düğmesi ✨ "Büyü" ve btn-down görünür; başka -> yalnız 👊. Kapanınca 🦶 "Tekme" geri
handlers: onFightOpen, onFightBack, onFightStart(i), onFightIntroClose
SaveData.setFight(seviye 1-10, yıldız)   kayit.canavar = { seviye: 1-3 }   // en iyisi kalır
```

## Sokak (Sokak Kahramanı)

```
start({ lives, name, kisim, kayip, para, learned })   // son dördü isteğe bağlı: ulaşılan kısımdan (0-3) devam
update(dt, { ..., punchPressed, kickPressed }), draw, takeEvents, state: Fight ile aynı
olay türleri: say(cümle) kisim(biten 1-4) gate right hit kick down coin heart throw windup early wrong hurt punch jump land win lose
GROUND  HITS  ESYA  RENK  KISIM  YIYECEK  GORUNUS  PATRON_CAN  FIYAT   _calm() _tarif(tur) _tarifTr(tur) _adi(eşya, renkli) _cevap(rakip, tur)   // test
SaveData.setSokak(biten kısım 1-4, yıldız 0-3)   // en iyisi kalır
Hareket.VURUS[ad] = { sure, vurus, hasar, itme, kaldir?, ileri?, sicra?, cak?, dal?, tekme?, hava?, k }
Hareket.sec(tuş 'yumruk'|'tekme', n, havada, koşuyor) -> ad   Hareket.vurusPozu(ad, u 0-1)   Hareket.durusPozu(durum, anim)
Hareket.yumusat(o, poz, t)   Hareket.cizim(poz, hava) -> { ayak, el, don, kay, sx, hava }   Hareket.diz(ayak)   Hareket.dirsek(el)
UI.showMap(..., { sokak })   UI.showFightIntro({ sokak: true, lives, color })   handler: onSokakOpen
```

## Kardes (Kayıp Kardeş)

```
Kardes.start({ bolum 0-5, lives 100|Infinity, name, kontrol?, olum?, yanlis? }) -> state   // Infinity = Öğretmen; kontrol: yenilince son fenerden
Kardes.update(dt, { left, right, jump, jumpPressed, down, downPressed, punchPressed, kickPressed /* büyü */, hpPressed, mpPressed, ringPressed })
  -> null | "win" | "lose"   // sonuç, bitişten 1.8 sn sonra döner
Kardes.draw(ctx)  tap(x, y) -> bool (mantıksal 960x540; önce açık kart, sonra HUD şişe ve halka)  takeEvents() -> [{ type, data }]  yildiz() -> 1-3
Kardes.BOLUMLER -> [{ ad, en, renk, uniteSayisi }]   URUNLER = [{ id, en, tr, fiyat, fiyatEn, ikon, renk }]   DUSMAN   PATRON
Kardes.SABIT = { HASAR, ARKADAN, GORUS, SUPHE, KAYIP, WINDUP, IKSIR_HP, IKSIR_MP, MP: { kalkan, dalga, ates }, FIYAT: { kirmizi, mavi, kalkan, ates },
  ATES_HASAR, GOZ_ALTIN, GOZ_HASAR, KURE_HASAR, YORGUN, T, OY, HUD_H, JUMP, GRAV, SPEED, CLIMB, HP, MPMAX, DUS_HASAR, INVULN,
  KALKAN_SURE, DALGA_YOL, DALGA_HASAR, ATES_BUYU, ATES_ALAN, ALTIN, SALDIRI, KURE_SURE, PATRON_PAY, MP_YEN }
olay türleri: jump land punch hit backhit hurt coin chest key buy right wrong spell hide fire gate checkpoint down(düşman yenildi) click
  say(İngilizce metin) ogren({ en, tr, emoji? }) win lose
state = { bolum, t, p: { x, y, vx, vy, hp, maxHp, mp, maxMp, face, onGround, merdiven, gizli, kalkanT, invuln, ... }, cam, camY, hudBoy, gen, grid,
  sandiklar: [{ id, c, r, x, y, icerik, acik }], magaralar: [{ tip: 'S'|'M'|'E', c, r, x, y, temiz? }], gozler, atesler, fenerler: [{ id, yandi }],
  kapi: { c, r, x, y, acik }, kafes, dusman: [{ id, tip, durum, face, hp, maxHp, sol, sag, son }], oda: { bas, son } | null, odaKilit,
  patron: { tip, ad, durum: bekle|giris|saldiri|soru|yorgun|yenik, hp, maxHp, pay, cd, kalkan, kureler: [{ x, y, en, dogru, olu }], soru } | null,
  sok, altin, anahtar, iksir: { k, m }, halka: { kalkan, dalga, ates }, etkin, learned: [{ en, tr, emoji? }], yanlis, olum,
  kontrol: { fener (-1 = bölüm başı), x, y, altin, anahtar, iksir, halka, etkin, acilan, olen, para, learned, rehber, goz, fenerler, kapiAcik } | null,
  sonFener, kurtar: { t, faz: kilit|kos|saril|bitti } | null, kurtarildi, over: null|"win"|"lose", kart: { tur, d, cb } | null }
_calm()  _git(sütun, satır)  _kart() -> { tur, d } | null  _cevapla(dogru)  _dusmanKur(tip, sütun, satır, durum) -> düşman   // test
```

```
KARDES_HARITA = [{ no, ad, en, dunya: 0|1|2, renk, uniteler: [THEMES_4 id], muzik, patron: null | { tip: "nobetci"|"buz"|"kral", can },
  sandik: ["anahtar"|"altin"|"kirmizi"|"mavi"], rehber: [[{ en, tr }]], harita: [10 satır] }]   // harfler: docs/KAYIP-KARDES.md
KardesHarita.dogrula(i 0-5) -> { ok, hata: [metin], genislik, sayac: { K, S, M, E, X, B, Q, c, f, dusman, o, anahtar, rehber }, ulasilan, toplam }
```

```
KardesSoru.rnd = Math.random   // test belirlenimli olsun diye değiştirebilir
KardesSoru.kelimeler(uniteler) -> [{ en, tr, unite, emoji?, resimYok? }]   // window.THEMES_4'ten okur
KardesSoru.kelimeSorusu(uniteler, tip? 'tr'|'resim'|'dinle') -> { tip, baslik, soru, soruTr, en, tr, emoji, secenekler: [3], dogru, trler: [3], ses } | null
KardesSoru.cumleSorusu(uniteler) -> { tip: 'cumle', baslik, soru: "... ___ ...", tr, en, kelimeTr, secenekler: [3], dogru, ses } | null
KardesSoru.harfSorusu(uniteler, fazla = 2) -> { en, tr, emoji, harfler: [karışık + fazla] } | null   // tek sözcük, 3-7 harf
KardesSoru.cizIsil(ctx, x, y, r, t)  cizNane(ctx, x, y, olcek, t)
KardesSoru.Kart.ac(d, cb) -> bool   // tür d.kart / d.tip ya da alanlardan: secim (secenekler) | harf (harfler) | dukkan (urunler) | rehber (satirlar)
  // secim: cb(dogruMu, i)   harf: d.onYanlis() her yanlış harfte, cb(true) bitince
  // dukkan: d = { urunler: [{ id, en, tr, fiyat, fiyatEn, ikon, satildi }], altin: sayı | fn, onAl(id) -> bool, onBilgi(id) }, cb() çıkışta
  // rehber: d = { satirlar: [{ en, tr }] }, cb(false) son satırda OK, cb(true) SKIP
Kart.acik  kapat()  update(dt, input)  tap(x, y) -> bool  draw(ctx)  olaylar() -> [{ type: 'say'|'right'|'wrong'|'click', data? }] (boşaltır)
Kart.tur() -> tür | null   durum() -> { sec, cevap, hedef, girilen, kul, bitti, mesaj, i }   // test
```

Game içinde (dışa açık değil, `Game._test`'te): `startKardes` devam değişkeni `{ kontrol, olum, yanlis }`. Bölüm kartı `onFightStart(i)` ile gelir;
hangi oyunun seçimi olduğunu `secimArena` ('fight' | 'kardes') tutar. Kayıt: `SaveData.setKardes`.

## Telaffuz

```
enabled  supported  eligible(kelime)  match(hedef, [metin]) -> bool  abort()
listen() -> Promise({ status: "ok"|"unsupported"|"denied"|"network"|"nospeech"|"error"|"aborted", heard? })
matchSentence(soru, xDegeri, [metin]) -> bool   // KONUSMA_4 sorusu; tahminlerin ilk 5'i
normalize(metin) -> metin                       // "It's 7 o'clock!" -> "it is seven oclock"
fill(metin, x) -> metin                         // {x} yerine x; hemen önceki "a", sesliyle başlayan x'ten önce "an"
SaveData.setSpeech(levelId, 2|1)   kayit.say = { bölüm: 2 söyledi | 1 dinledi }
SaveData.setTalk(levelId, 2|1)     kayit.konus = { bölüm: 2 konuştu | 1 dinledi }
```

## Sound

```
enabled  setEnabled(bool)  unlock()  canSpeak() -> bool   // ses açık ve speechSynthesis var
speak(metin, dil = "en-US", hiz = 0.9, onDone?)
// onDone okuma bitince, kesilince ya da okunamazsa (ses kapalı, speechSynthesis yok: hemen) bir kez çağrılır;
// bitiş olayı gelmezse tahmini süre + 1,5 sn sonra
speakSeq([{ text, lang, rate }], onDone?)   // art arda okur; önceki okumayı keser
output(create) -> { ctx, master } | null
jump() land() brick() stomp() crumble() correct() wrong() hurt() fall() gate() school()
grow() shrink() collect() flag() win() star(i) lose() tick() click() shoot()
starDelay(i) -> sn   // i. yıldız sesinin gecikmesi
```

## Music

```
enabled  setEnabled(bool)  play(ad | null, hiz = 1, yogunluk = 0)  stop()  duck(ms)  trackFor(temaSirasi)  tracks
renderTo(ctx, hedef, ad, yogunluk = 0, until?) -> döngü süresi (sn, 1 kat hızda)   // ortam sesi yazmaz; until sn'den sonra başlayan olay yazılmaz
has(ad) -> bool   // bu adda parça var mı
info(ad) -> { stil, bpm, dizi, kok, sure, amb } | null   // stil ve amb (ortam sahnesi) yalnız lvl* parçalarında, öbürlerinde null
durum() -> { ad, yogunluk, adim, hiz, baslatma, ortam, ortamDugum, ortamEnCok, ortamDuzey }   // test için; baslatma yalnız yeni parça başlayınca artar
ortamTo(ctx, hedef, sahne, sure) -> { dugum, olay } | null   // test: sahnenin ortam sesini çevrimdışı yazar; tanınmayan sahne null
sahneler -> [sahne adı]                                      // grades.js BGS ile aynı sıra
```

`yogunluk` 0-3 yalnız `lvl*` parçalarında etkilidir (ölçü başında, kesmeden geçilir); `menu` ve `theme*` yok sayar.
`hiz` her adımda hedefe yaklaşır (yumuşak).

## Arkaplan, Ates

```
Arkaplan.sahneler -> [sahne adı]   Arkaplan.temizle()   // önbelleği boşaltır
Arkaplan.dovus -> ["volkan", "uzay"]   Arkaplan.ciz(ctx, sahne, { time, cam, ust }) -> bool   // dünyasız çizim (Kelime Canavarı)
Ates.Shot(cx, cy, yon)  Ates.makeShooter(canavar, bekleme)  Ates.canShoot(canavar) -> bool
Ates.inRange(world, canavar) -> bool  Ates.fireFrom(world, canavar) -> Shot  Ates.update(world, dt)
Shot: x y w h dir vx life t alive fade trail  update(dt, world)  draw(ctx)  die()
```

## Efekt

```
aktif(world) -> bool              // ayar açık ve bölümde level.bg var (4. sınıf)
acik() -> bool  ayar(bool)        // cihaz ayarı, localStorage "kelimeKosusu.efekt"
dogru(world, x, y, seri)          // seri: art arda doğru sayısı; 0 = yalnız küçük konfeti
yanlis(world, x, y)
kutla(yildiz)  tick(dt, world)  bitir(world?)   // bölüm sonu havai fişeği, #end-fx tuvalinde
_tohum(n)  _say(world?) -> { hava, onPlan, konfeti, yazi, fisek, titreme }  _sarsinti(world?) -> { x, y }   // test için
```

## Kiyafet, Hayvan

Davranış: `docs/KIYAFET-VE-HAYVAN.md`.

```
Kiyafet.KATALOG = [{ id, yuva, en, tr, yildiz }]   // yuva: bas | yuz | boyun | sirt | ayak | hayvan; yildiz: gereken toplam yıldız
secim = { yuva: id }              // takılı olmayan yuva yazılmaz; yalnız bellekte
bul(id) -> eşya | null            tak(id) -> bool            cikar(yuva)
sec(secim)                        // bütün seçimi değiştirir, geçersizi atar; sec({}) boşaltır
secili() -> secim                 // kopya
giydir(player, secim)             // player.kiyafet yazar (hayvan hariç)
ciz(ctx, player, parca, govde, x, y, arka?)   // entities.js giy() çağırır; parca: sirtArka | ayak | sirtOn | boyun | yuz | bas; govde: insan | kus
etiketPay(player) -> px           // ad etiketinin yukarı kayması
YUVALAR = [yuva]
acik(id, yildiz) -> bool          // bu toplam yıldızla açık mı
suz(secim, yildiz) -> secim       // kopya; kilitli ve geçersiz eşyalar atılır
yeniler(once, sonra) -> [eşya]    // once < yildiz <= sonra, katalog sırasıyla

Hayvan.TURLER                     // cat dog rabbit parrot
kur(world, tur|null)              // world.hayvan yazar; null, tanınmayan tür ya da level.bg yoksa null
dogru(world)  yanlis(world)       // sevinme, üzülme
goster(world, balon|null)         // yardım; her adımda çağrılabilir, null bitirir ya da askıya alır
_durum(world) -> null | { tur, mod, poz, x, y, yon, alfa, yardim, balon, ekranDisi, aci, yerde, duvarda, iz, isin, dogru, yanlis }   // test için
   // mod: takip | git | yardim | bekle | don | kapi;  poz: dur | kos | zipla | tirman | goster | sevin | uzul
_figur(ctx, tur, { poz, pozT, t, yol, vy, yon })   // tek hayvan çizer; (0, 0) ayak ortası
```

`CONFIG` ek anahtarları (değerler `docs/HARITA-VE-FIZIK.md`): `LEVEL_TIME_4`, `LEVEL_TIME_4_FROM`, `LEVEL_TIME_4_EXTRA`, `LEVEL_TIME_4_STEP`, `LIVES_MID`, `LIVES_MID_FROM`, `LIVES_LATE`, `LIVES_LATE_FROM`, `FIRE_SPEED`, `FIRE_WARN`, `FIRE_LIFE`, `FIRE_MAX`.

## Ekran

```
width  height  rotated  apply()  setUpright(bool)  onChange(fn)  toApp(x, y) -> {x, y}  force(bool|null)   // force: test
```

## Engine, Input

```
Engine.init(canvas)  start(update, render)  stop()  resize()  toLogical(x, y) -> {x, y}|null  overlaps(a, b)
Engine.canvas  ctx  dpr  scale  step  running
Input.left  right  jump  punch  kick  down  hp  mp  ring              // basılı mı
Input.jumpPressed  pausePressed  punchPressed  kickPressed
Input.downPressed  hpPressed  mpPressed  ringPressed                  // bu adımda basıldı mı
Input.preventKeys  endFrame()  reset()
// down: ↓, S, btn-down   hp: Q, 1   mp: E, 2   ring: R, 3   (yalnız Kayıp Kardeş okur)
```

`update(dt)` sabit 1/60 sn; `render(ctx)` 960x540 mantıksal koordinatta. Kutular `{ x, y, w, h }`, sol-üst.
DOM butonları: `btn-left`, `btn-right`, `btn-jump`, `btn-punch`, `btn-kick`, `btn-down` (`btn-pause` UI'dadır).

## Entities

`Player(x, y)`, `Enemy(x, y, fast)`, `Monster(kind, x, y, opts)`, `WordBubble(cx, cy)`, `MovingPlatform(x, y, vertical)`,
`CrumbleBlock(x, y)`, `Flag(x, y)`, `School(x, baseY)`, `drawTurkishFlag(ctx, x, y, G, t)`,
`Teacher(cx, baseY)`, `placeTeachers(world)`, `drawTeacherPortrait(canvas)`, `teacherName`.  `schoolName()`.

- Varlıklar: `x, y, w, h`, `update(dt, world)`, `draw(ctx)` (kamera uygulanmış).
- `Player` olayları (Game okur, sıfırlar): `hurt`, `fellOut`, `jumped`, `brickBroken`, `stomped`, `crumbled`, `landed`, `grew`, `starsGot`; `setBig(bool, world)`.
- `World`: `breakBrick` kırılan karonun karakterini (`=` / `M`) ya da `false` döndürür; `flagPoints()`, `addPopup(x, y, metin, renk)`, `startEntering(bayraktaDur)`, `stars`, `popups`, `bonusSigns`.
- `Entities.makeAvatar(ad, tur)` avatar renklerini ve `hairStyle` döndürür.
- `world.vine` (yoksa `null`): `state`, `spec` (`lv.vine`), `events` (Game okur: `sprout`, `arrive`, `fall`). `Player.climbing`.
  Diğer: `name`, `avatar`, `kiyafet` (`{ yuva: id }`, hayvansız; yoksa `null` ya da tanımsız), `invuln`, `onGround`, `jumpFromX`, `takeHit(kaynak)`.
- `Enemy` / `Monster`: `alive`, `squashed`, `squash()`, `name`, `palette`, `friendly`, `speed`;
  ateşçide (`js/ates.js`) `shooter`, `fireCd` (sonraki ateşe sn), `fireWarn` (> 0: uyarı sürüyor).
- `WordBubble`: `text`, `word`, `state` (`idle`, `correct`, `gone`), `cooldown`, `highlight`,
  `setText(metin, kelime)`, `flashWrong()`, `markCorrect()`.
- `Teacher`: `platform { x, w }`, `touched`, `still` (kendisi günceller); `armed` (Game false yapar). `world.teachers` içindedir.
- `Flag`: `open`, `baseY`. `School`: `open`, `door` (kutu), `doorK`, `doorTarget`, `baseY`.

## World

```
World.fromLevel(level) -> world
cols rows pixelWidth pixelHeight baseRow tiles spawn camera {x,y} time level
player enemies bubbles platforms crumbles crumbleAt oneWay spikes flag school gates particles
shots       // js/ates.js: uçan ateşler (Ates.Shot); yoksa tanımsız
hayvan      // js/hayvan.js: evcil hayvanın iç durumu (dışarıdan Hayvan._durum ile oku); yoksa null ya da tanımsız
entering    // null | { phase, t, k }; phase: flag walk dance(4. sınıf) in close
_animDurum() -> { olcekX, olcekY, toz, durgun, kirpma, salla, dans, dansY }   // test için (docs/EFEKTLER.md)
selectable  // vurgulu balon | null

update(dt)  draw(ctx, renk)  respawnPlayer(konum?)   // konum { x, y } yoksa spawn
safe  safeT  groundFor           // güvenli yer kayıtları [{ t, cx, footY }] (recordSafe)
recordSafe(dt)                    // update çağırır
safePos(kayit) -> { x, y }|null   // kayıt şimdi güvenli mi (oyuncunun bugünkü boyuyla)
safeSpot(geri) -> { x, y, t }|null  // geri sn önceki güvenli yer; yoksa null
checkpoints     // [{ region, col, row, x, footY, on, k }] (fromLevel, Stages.findCheckpoints); k açılış animasyonu 0-1
checkpointHit   // bu karede açılan kontrol noktası | null (Game ses çalar, null yapar)
updateCheckpoints(dt)             // update çağırır; geçilince on, spawn ileri
checkpointSpawn(k) -> { x, y }    drawCheckpoints(ctx)
tileAt(c, r)  isFullSolid(c, r)  isOneWayTile(c, r)  isSolid(c, r)
breakBrick(c, r) -> bool          openGate(i)
touchingBubble() -> balon|null    // alttan kafa vurulan
selectableBubble() -> balon|null  // yakındaki
startEntering() -> bool           updateEntering(dt) -> bitti mi
populateMonsters(sayi, { friendly, speed })
snapCamera()  updateCamera(dt)  cameraTarget()  cameraTargetY()  maxCameraY()
```

## UI

```
init(handlers)  showScreen(ad|null)  currentScreen  showError(metin)  blurActive()
showMenu()  showLogin("student"|"admin", { grade, label, open, byNumber, count })  showLoginError(tur, metin)
showDevam({ ad, dan: "2. aşamadan", yanlis, color })
showMap(kayit, ad, sinifAdi, not?, { fight, sokak, kardes, dolap: { acik, toplam } | null, devam?: { bölüm id: "2. aşama" } }?)   // dolap yoksa "Dolabım" düğmesi gizli; dört düğme birden varsa #map-fight-row .dort alır
showDolap({ secim, yildiz, enCok, avatar, hepsi? })   // hepsi: bütün eşyalar açık (Öğretmen)
updateDolap({ secim, yildiz, hepsi? })   // yalnız kartların durumu; kaydırma yeri korunur
drawDolap(t)                      // önizleme; Game.render her karede çağırır, t: sn
showNews({ items: [metin], color })  showReport([{ grade, label, levels, rows: [{ name, label, data, listed }] }], not, [{ date, name, grade, level, text }])
showSpeech({ index, total, word, tr, emoji, mode, busy, msg, kind, offer, options, color, micWait })
showTalk({ index, total, q, tr, mode: "mic"|"listen", busy, micWait, msg, kind: ""|"ok"|"bad", offer, options: [metin], mood: "idle"|"talk"|"happy"|"sad", color })
showReportNote(metin)  setLoginBusy(bool, "admin"|"student")  showFeedback({ color })  showFeedbackError(metin)
showTeacher({ title, unit, hint, tip: { en, ceviri, tr }|null, color })
showSettings({ sound, music, touch })  updateSettings({ sound, music, touch })  showSettingsMessage(metin)
showHUD(acik, renk)
updateHUD({ lives, maxLives, score, time|null, progress, stage, target })
   target = { key, kind: "ask"|"hint"|"flag", label, word, sub, emoji, text, say, sayLang, resim } | null
   // say varsa (yalnız "ask") kutu 🔊 gösterir, dokununca Sound.speak(say, sayLang) okur
showPause()
showLevelEnd({ title?, stars, score, timeBonus, best, words, hasNext, color, fx?, yeni?: [{ en, tr }] })   // fx: kutlama; yeni: dolapta açılan eşyalar
showGameOver({ reason: "lives"|"time"|"fight"|"sokak"|"kardes", color, devam?: "2. aşamadan", kisim?, kontrol? })   // devam: ana düğme devam eder, "Baştan" görünür
   // kisim (sokak): devam edilecek kısmın adı; kontrol (kardes): true ise "son fenerden", değilse "bölüm başından" yazar
showFightIntro({ kardes: true, bolum 1-6, ad, color })   // Kayıp Kardeş anlatım kartı (rules-kardes); diğer biçimleri "Fight" ve "Sokak" bölümünde
setTouchEnabled(bool)  setPlaying(bool)
```

`handlers`: `onFeedbackSend(metin)`, `onFeedbackSkip`, `onStudentLogin(ad, sifre)`, `onStudentLoginOpen(sinif)`, `onTeacherClose`, `onNewsClose`, `onSpeechHear`, `onSpeechSlow`, `onSpeechMic`, `onSpeechFallback`, `onSpeechPick(i)`, `onTalkHear`, `onTalkMic`, `onTalkFallback`, `onTalkPick(i)`, `onTalkSay(i)`, `onAdminLoginOpen`, `onLoginBack`, `onAdminLogin`, `onReportBack`, `onReportRefresh`, `onResetAll`,
`onResetStudent(ad, sinif)`, `onOpenSettings`, `onCloseSettings`, `onMapBack`, `onSelectLevel`, `onPause`, `onResume`, `onRestart`,
`onDolapOpen`, `onDolapClose`, `onDolapSec(id)` (kilitli eşyada da gelir), `onFightOpen`, `onSokakOpen`, `onKardesOpen`, `onFightBack`, `onFightStart(i)`, `onFightIntroClose`, `onRetry`, `onBastan`, `onDevam`, `onDevamBastan`, `onNext`, `onToMap`, `onSoundToggle`, `onMusicToggle`, `onTouchToggle` (kullanılmayan: `onPlay`, `onReset`).

## Game

`boot()`, `startLevel(index, devam?)` (devam: `SaveData.getDevam` kaydı; yoksa baştan başlar ve yarım kaydı siler), `pause()`, `resume()`, `closeTeacher()`, `closeNews()`, `closeFeedback()`, `removeOldNumbers()`, salt okunur `state` ve `run`.
`run.streak` (art arda doğru; `streakLife`), `run.lifeGained` (bu denemede seriyle kazanılan can).
`run.yardim` (evcil hayvanın yardımı; ilk yanlışa kadar tanımsız): `key` (`soruKey`), `bitti`, `gokte`.
`run.talk` (konuşma aşaması açılınca): `items: [{ raw, x, q, tr, say, wrong }]`, `spare`, `i`, `wrong`, `silent`, `net`, `mode`, `offer`,
`skipped`, `busy`, `msg`, `kind`, `options`, `mood`, `reading`, `readNo`, `micWait`, `next`, `finished`.
`Game._test` içinde ayrıca `winLevel`, `dogruBalon() -> balon | null`, `soruKey() -> metin`, `enterStudent(ad, sinif)`, `enterOgretmen(sinif)`, `logout()`,
`showMap()`, `syncNow()`, `openDolap()`, `closeDolap()`, `dolapSec(id)`, `startKardes(i, intro, devam?)`, `openKardesSelect()`, `endKardes(sonuc)` (test).
Zorunlu API listesi `js/game.js` içinde `REQUIRED`; `boot` sırasında `checkContract` denetler. `Kardes`, `KardesSoru`, `KARDES_HARITA` `REQUIRED`'da değildir.
