# Kelime Canavarı (4. sınıf dövüşü)

Kod: `js/fight.js` (`Fight`: sahne, kurallar, çizim), `js/game.js` (açma, durumlar, sesler, sonuç). İmza: `CONTRACT.md`.

## Giriş

- Yalnız 4. sınıfta (`Grades.get().teacher`): haritada "👊 Kelime Canavarı ile dövüş" butonu (`map-fight`, `fightAvailable`).
- `openFightSelect`: ünite seçimi (`screen-fightsel`, 10 kart). Bölümlerden bağımsızdır; kilit yoktur.
- `startFight(i)`: ünitenin `build` cümleleri (`parseSentence`, 2-6 kelime, karışık) ve kelimeleri (`en`) `Fight.start`'a verilir.
- Günlük süre dövüşte de sayılır (`trackPlayTime`, durum `fight`). Müzeyyen Hoca `HOCA_LIVES`, öğrenci `FIGHT_LIVES` canla başlar.

## Kurallar (`js/fight.js`)

| Ne | Değer |
|---|---|
| Canavarın canı | `MONSTER_HP` 100 |
| Yumruk | `PUNCH_DMG` 3; menzil 64 px, 0,32 sn bekleme |
| Tamamlanan cümle | `SENTENCE_DMG` 25 |
| Çarpan kelime / yanlış kelime | 1 can, ardından 1,2 sn dokunulmazlık |
| Yerde en çok | 3 kelime, her biri 10 sn kalır |
| İpucu | gereken kelime 7 sn toplanmazsa yerdeki kelime yanıp söner |

- Canavar sağ yarıda yürür, ünite kelimelerini fırlatır: `low` (zıplayarak kaç), `high` (baş hizası; zıplamazsan geçer),
  `arc` (oyuncunun yerine düşer; yer değiştir). Canı azaldıkça daha sık ve hızlı atar.
- Yumruk fırlatılan kelimeyi kırar ya da canavara vurur. Vuruşta canavardan bir kelime düşer (`dropWord`):
  gereken kelime yerde yoksa çoğunlukla o; değilse cümlenin sonraki kelimeleri ya da ünite kelimeleri (çeldirici).
  Yer dolmadan önce gereken kelime mutlaka bırakılır.
- Kelime, oyuncu üstünden geçince toplanır (`collect`). Sıradaki kelimeyse cümle ilerler ve sesli okunur; değilse can gider.
- Cümle bitince canavar `SENTENCE_DMG` kadar zayıflar, sıradaki cümleye geçilir, yerdeki kelimeler silinir.
- Canavarın gövdesi oyuncuyu iter, can götürmez.
- Canavarın canı biterse kazanılır (harfleri saçılır), oyuncunun canı biterse kaybedilir. 1,8 sn sonra sonuç ekranı.

## Durumlar (`js/game.js`)

`fightSelect` -> `fight` <-> `paused` (`pausedFrom`) -> `fightEnd`.
- Kazanınca bölüm sonu ekranı (`showLevelEnd`, başlık "Kelime Canavarını yendin!", kurulan cümleler). Yıldız: hiç can
  kaybetmezse 3, en çok 2 kayıpta 2, fazlasında 1. Puan: cümle başına 100 + kalan can x 20.
- Kaybedince `showGameOver({ reason: "fight" })`. Tekrar (`onRetry`) aynı üniteyi yeniden başlatır.
- Sonuç kaydedilmez ve raporda görünmez.

## Girdi

Yürü ve zıpla platform oyunuyla aynıdır. Yumruk: F, X, J; dokunmatikte `btn-punch` (yalnız dövüşte, `UI.setFightMode`).
Duraklat: P, Esc ya da `btn-pause`.

## Sahne

960x540 mantıksal; zemin `GROUND` 400 (dokunmatik butonlar yerdeki kelimeleri örtmesin). Üstte can, cümle kutusu
(Türkçesi ve kurulan kısmı), sağ üstte canavarın can çubuğu (duraklat butonuna yer bırakır). Karakterler çöp adamdır;
canavarın uzuvları ünite kelimelerinin harflerinden çizilir. Görsel ve ses dosyası yoktur.

## Test

`fightTests` (`kelime canavari` satırı): 5. sınıfta buton yok, seçim, yumruk ve menzil, doğru ve yanlış kelime, çarpan kelime,
cümle hasarı, kazanma, tekrar, duraklat, kaybetme, haritaya dönüş. Görüntü: `shot4-1-fight`, `shot4-1-fightsel`, `shot4-1-fightmap`.
Sınanmayan: gerçek oynanış dengesi, dokunmatikte yumruk.
