# Kelime Canavarı (4. sınıf dövüşü)

Kod: `js/fight.js` (`Fight`: sahne, kurallar, çizim), `js/game.js` (açma, seviyeler, durumlar, sesler, kayıt). İmza: `CONTRACT.md`.

## Giriş ve seviyeler

- Yalnız 4. sınıfta (`Grades.get().teacher`): haritada "👊 Kelime Canavarı ile dövüş" butonu (`map-fight`, `fightAvailable`).
- `openFightSelect`: 10 seviye kartı (`screen-fightsel`, `Fight.LEVELS`). Bir seviye geçilince sonraki açılır (`fightOpen`); Müzeyyen Hoca'da hepsi açık.
- Hedef cümle: `FIGHT_GOAL` (5) + her seviyede `FIGHT_GOAL_STEP` (2); 10. seviye 23 cümle (`fightGoal`).
- `startFight(i, intro)`: n. seviye ilk n ünitenin `build` cümlelerini (`parseSentence`, 2-6 kelime) ve kelimelerini kullanır. Önce kendi
  ünitesinin cümleleri alınır, kalanı önceki ünitelerden; sıra karışık, cümle tekrarı yok.
- Seviye seçiminden girince oyunu anlatan kart çıkar (`screen-fightintro`, durum `fightIntro`); dövüş "Başla" ile (ya da zıpla / P) başlar.
  "Tekrar" ve "Sonraki" kartı göstermez.
- Günlük süre dövüşte de sayılır (`trackPlayTime`, durum `fight`; kartta sayılmaz). Müzeyyen Hoca `HOCA_LIVES`, öğrenci `FIGHT_LIVES` canla başlar.

## Kurallar (`js/fight.js`)

| Ne | Değer |
|---|---|
| Canavarın canı | kurulan cümle / hedef; yalnız cümleyle azalır |
| Yeşil ✓ kelime | kurulan cümlede geçer; yere düşer, `WORD_LIFE` 10 sn kalır, en çok `MAX_GREEN` 3 |
| Kırmızı ✗ kelime | cümlede geçmez (`wrongWords`); çarparsa 1 can, ardından 1,2 sn dokunulmazlık |
| Sırası gelmemiş yeşile basma | dövüşte ilk kez uyarı (`WARN_TIME` 4 sn), sonra her seferinde 1 can; kelime yerinde kalır |
| Yumruk | kırmızıyı kırar, yeşile dokunmaz; canavarı `STUN` 1,5 sn sersemletir, sonra `STUN_REST` 3 sn bağışık |
| İpucu | gereken kelime 7 sn toplanmazsa yerdeki kelime yanıp söner |

- Sıradaki kelime ortada yoksa en çok `NEED_EVERY` başka kelimeden sonra mutlaka atılır (`nextGreen`).
- Sırası gelmemiş yeşil havada değerse sayılmaz; oyuncunun üstüne düşerse ya da üstünde durulursa yeniden ceza yazılmaz (`d.on`).
- Yeşiller birbirinden ve oyuncudan uzağa düşer (`freeSpot`, `GREEN_GAP`): oyuncu aralarına basabilsin, üstlerinden zıplayabilsin.
- Kırmızı atışlar: `low` (zıplayarak kaç), `high` (baş hizası; zıplamazsan geçer; 3. seviyeden sonra), `arc` (oyuncunun yakınına düşer). İki kırmızı
  arasında en az `RED_GAP` - seviye x `RED_GAP_STEP` sn. Hız ve atış sıklığı seviyeyle az artar.
- Cümle bitince canavar zayıflar, ortadaki bütün kelimeler silinir. Canavar sağ yarıda kalır, gövdesi oyuncuyu iter, can götürmez.
- Hedef cümle sayısına ulaşınca kazanılır (harfleri saçılır), oyuncunun canı biterse kaybedilir. 1,8 sn sonra sonuç ekranı.

## Durumlar ve sonuç (`js/game.js`)

`fightSelect` -> `fightIntro` -> `fight` <-> `paused` (`pausedFrom`) -> `fightEnd`.
- Kazanınca bölüm sonu ekranı (`showLevelEnd`, "Seviye N geçildi!", kurulan cümleler, "Sonraki"). Yıldız: en çok 3 can kaybında 3,
  en çok 8 kayıpta 2, fazlasında 1. Puan: cümle başına 100 + kalan can x 20.
- Yıldız `SaveData.setFight` ile kayda (`canavar`) yazılır, ortak kayda gider (`docs/ORTAK-KAYIT.md`). Raporda "Kelime Canavarı" sütunu ve CSV'de iki sütun.
  Bölüm yıldızlarına ve Dolabım'a sayılmaz.
- Kaybedince `showGameOver({ reason: "fight" })`. Tekrar (`onRetry`) aynı seviyeyi yeniden başlatır.

## Girdi

Yürü ve zıpla platform oyunuyla aynıdır. Yumruk: F, X, J; dokunmatikte `btn-punch` (yalnız dövüşte, `UI.setFightMode`).
Duraklat: P, Esc ya da `btn-pause`.

## Sahne

960x540 mantıksal; zemin `GROUND` 400 (dokunmatik butonlar yerdeki kelimeleri örtmesin). Seviye manzarası `Arkaplan.ciz` ile çizilir: 8 bölüm
sahnesi, 9. seviyede `volkan`, 10. seviyede `uzay`; zemin renkleri `LEVELS[].zemin`. Üstte can, cümle kutusu (Türkçesi ve kurulan kısmı), sağ üstte
seviye, cümle sayacı ve canavarın dilimli can çubuğu. Karakterler çöp adamdır, açık manzarada seçilsin diye koyu çevre çizgilidir.
Renk körlüğü için renkten başka ✓ / ✗ işareti vardır. Görsel ve ses dosyası yoktur.

## Test

`fightTests`, `fightLevelTests` (`tests/CLAUDE.md`). Sınanmayan: gerçek öğrenciyle zorluk, gerçek telefonda yumruk.
