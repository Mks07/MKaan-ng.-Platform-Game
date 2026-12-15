# css/ - stil

Tek dosya: `style.css`. Dış yazı tipi ve kaynak yok. Ekranların ne zaman açıldığı: `docs/OYUN-AKISI.md`.

## Katmanlar (z-index)

| Öğe | Değer |
|---|---|
| `#hud` | 10 |
| `#touch-controls` | 20 |
| `#btn-pause` | 25 |
| `.screen` | 30 |

- `.hidden` `display: none !important` verir; göster/gizle bu sınıfla yapılır.
  İstisna: okula giriş sahnesinde `#touch-controls` satır içi `visibility` ile gizlenir (`showTouchButtons`).
- `#hud` ve `#touch-controls` `pointer-events: none`; `.touch-btn` kendisi `auto` verir. HUD'da yalnız `.hud-target.speakable`
  (dokununca okunan hedef) `auto` alır.
- Canvas boyutu ve konumu CSS'ten değil `Engine` içindeki `applySize` fonksiyonundan satır içi gelir.

## Değişkenler

- `--vw`, `--vh`, `--app-w`, `--app-h`: `js/ekran.js` yazar. **Dosyada vw / vh kullanma**: `calc(2 * var(--vw))`.
- `--sal`, `--sar`: sol / sağ çentik payı (döndürülünce üst / alt olur).
- `--bg`, `--shadow`: buton renkleri (`.btn-green`, `.btn-blue`, `.btn-orange`, `.btn-red`, `.btn-gray`).
- `--theme`: HUD hedef kutusu; `UI.showHUD` verir.
- `--c`: bölüm kartı; `UI.showMap` verir.

## Bölümlerin sırası

Genel butonlar, ekran katmanları, bölüm haritası, ayarlar, HUD, dokunmatik butonlar, bölüm sonu,
animasyonlar, ekran boyutları, girişler, öğretmen raporu, aşamalar, yatay görünüm, sınıf sekmeleri, Müzeyyen Hoca kartı, telaffuz, Müzeyyen Hoca şifresi ve öneri sekmesi, Kelime Canavarı, Konuşma, Dolabım.

Kırılımlar media query değil, `html` sınıfıdır (`js/ekran.js`): `w-1100`, `h-520` (yatay telefon), `w-700.h-520`, `w-600`.
`:where(html.h-520) .x` yazımı özgüllüğü artırmaz. Dik telefonda `html.rotated` `.app`'i 90 derece döndürür.

## Tuzaklar

- Girişler, rapor ve aşamalar bölümleri ekran boyutlarından **sonra** gelir; eşit özgüllükte onları ezer.
- `.panel-menu` iki kez tanımlı; sondaki geçerlidir.
- Yenilikler kartı (`.panel-news`, `.news-list`; oyun içinde) `.howto` kurallarının hemen altındadır; telefon boyutu `h-520` bölümünde.
- `.hud-target.long` ve `.hud-target.xlong` birkaç kez tanımlı; çakışan özellikte en sondaki geçerlidir.
  Bu sınıfları `renderTarget` metin uzunluğuna göre verir.
- `.hud-target.resim`: resim sorusu (4. sınıf), yalnız emojiyi büyütür.
- Zor bölüm kartı (`.level-card.hard`: altın çerçeve, `.lc-num` içinde ⭐) bölüm haritası bölümünde, `.lc-lock`'tan hemen sonradır;
  rapor başlığındaki zor bölüm `.lv-head.lv-hard`. Kilitli zor kart `.locked` da alır.
- Yarım kalan bölüm (4. sınıf): `.lc-devam`, kartta `.lc-en`'in yerine geçer. Köşeye alma: küçük telefonda numarayı örter.
- Konuşma kartı (`#screen-talk`) kendi kuralları dışında `.panel-teacher` ile telaffuzun `.speech-msg`, `.speech-offer`, `.speech-note`
  kurallarını kullanır; telaffuz stillerini değiştirmek konuşmayı da değiştirir. Canavarın yüz ifadesi `.talk-monster.mood-*` sınıfıyla
  (SVG içinde `.tm-mouth`, `.tm-brow` gizle/göster); telefon boyutu dosya sonunda `h-520` ve `w-600` kurallarıyla.
- `.panel-end` dikey flex: yer yetmezse yalnız `.end-words` daralır, düğmeler hep görünür. Panele yeni öğe eklersen 740x360 ve 640x320'de bak.
- Kutlama (`#screen-levelend.fx`, 4. sınıf): temel kural animasyonun son halidir, `@keyframes` yalnız başlangıcı verir; `.fx-skip` animasyonları keser.
  `.end-fx` (havai fişek tuvali) panelin üstündedir, `pointer-events: none` kalmalıdır (`docs/EFEKTLER.md`).
- Bölüm sonunda yalnız `.end-words` daralır, düğmeler hep görünür. "🎁 Yeni" satırı (`.end-yeni`) varken panel `.yeni` alır (`UI.showLevelEnd`):
  `h-520`'de `.words-title` gizlenir ve listenin en az boyu küçülür. Panele yeni satır eklersen 740x360 ve 640x320'de düğmelere bak.
- Dolap (`.panel-dolap`, dosya sonunda) dikey flex'tir: başlık ve önizleme durur, yalnız `.dolap-liste` kayar. Aşağıda eşya kaldıkça
  `.dolap-govde.devam` (solan kenar ve ▼; `dolapDevam`). Kart durumu sınıfla değil `aria-pressed` / `aria-disabled` ile boyanır.
  Tek eşyalı yuva (`.dolap-yuva.tek`) bir sütun kaplar, yan yana dizilir; `w-700`'de 4 yerine 3 sütun.
- Seviye seçimi (`#fightsel-grid`) her boyutta 5 sütundur. Dövüş anlatımı (`#screen-fightintro`) `.panel-news` ve `.news-list` kullanır;
  dikey flex: yalnız `.fight-rules` kayar, "Başla" hep görünür (640x320'de bak).
- Rapor (`.panel-report`) dikey flex'tir. `h-520`'de (yatay telefon) düğmeler sıkışır, `.report-wrap` en çok 62 vh boyda kendi içinde kayar,
  sığmayan panel kayar. Rapora yeni satır ya da düğme eklersen 740x360 ve 640x320'de öğrenci satırlarının göründüğüne bak (`shot-1-report-cok`).
- `#btn-kick` (🦶) yalnız Sokak Kahramanı'nda görünür (`UI.setFightMode(true, true)`), yumruğun solundadır. Konumu zıplama ve yumruk
  düğmelerinin boyuyla hesaplanır: `.touch-btn` ya da `#btn-jump` boyunu değiştirirsen `#btn-kick`'in `right` değerini de değiştir.
- Yeni kayan alan `html.rotated ... { touch-action: pan-x pan-y }` listesine de eklenir; yoksa dik telefonda kaymaz.
- Sayfa genelinde metin seçimi ve `touch-action` kapalıdır; `.screen` kaydırma için `touch-action: pan-y` verir.

## Denetim

Geniş ve telefon boyutunda bak: `WS=740,360 bash tests/calistir.sh shot-1-ground`;
dik telefon: `WS=500,900 bash tests/calistir.sh shot-1-ground-dik`.
