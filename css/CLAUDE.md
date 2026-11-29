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
- `#hud` ve `#touch-controls` `pointer-events: none`; `.touch-btn` kendisi `auto` verir.
- Canvas boyutu ve konumu CSS'ten değil `Engine` içindeki `applySize` fonksiyonundan satır içi gelir.

## Değişkenler

- `--bg`, `--shadow`: buton renkleri (`.btn-green`, `.btn-blue`, `.btn-orange`, `.btn-red`, `.btn-gray`).
- `--theme`: HUD hedef kutusu; `UI.showHUD` verir.
- `--c`: bölüm kartı; `UI.showMap` verir.

## Bölümlerin sırası

Genel butonlar, ekran katmanları, bölüm haritası, ayarlar, HUD, dokunmatik butonlar, bölüm sonu,
animasyonlar, ekran boyutları (media query), girişler, öğretmen raporu, aşamalar / Seç butonu, mobilde Seç gizleme.

Kırılımlar: `max-width: 1100px`; `max-height: 520px` (yatay telefon);
`max-width: 700px` ile `max-height: 520px` birlikte; `max-width: 600px`.

## Tuzaklar

- Girişler, rapor ve aşamalar bölümleri media query'lerden **sonra** gelir; eşit özgüllükte onları ezer.
- `.panel-menu` iki kez tanımlı; sondaki geçerlidir.
- `.hud-target.long` ve `.hud-target.xlong` birkaç kez tanımlı; çakışan özellikte en sondaki geçerlidir.
  Bu sınıfları `renderTarget` metin uzunluğuna göre verir.
- Sayfa genelinde metin seçimi ve `touch-action` kapalıdır; `.screen` kaydırma için `touch-action: pan-y` verir.

## Denetim

Geniş ve telefon boyutunda bak: `WS=740,360 bash tests/calistir.sh shot-1-ground`.
