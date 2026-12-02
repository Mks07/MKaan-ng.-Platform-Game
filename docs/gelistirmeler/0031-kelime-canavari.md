# 0031 - Kelime Canavarı (4. sınıf çöp adam dövüşü)

- Tarih: 2026-12-02
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261202-234232

## İstek
Çöp adam şeklinde bir dövüş: İngilizce kelimelerden oluşan bir kelime canavarı kelimeler fırlatsın, çarpınca can gitsin,
oyuncu kaçsın ve yumruk atsın (tekme şimdilik yok). Yumruktan sonra canavardan kelimeler düşsün; düşen kelimelerle
4. sınıf müfredatına uygun cümleler kurulsun.

## Neden böyle yapıldı
Kullanıcının seçimleri:
- Yer: 4. sınıf haritasında ayrı mod; ünite seçilir (seçenekler: ünite sonu, her bölüm sonu).
- Karakterler: ikisi de çöp adam (seçenek: öğrencinin avatarı).
- Cümle: yerdeki kelimeler Türkçesi verilen cümlenin sırasıyla toplanır (seçenek: dövüş sonunda dizme).
- Kazanma: canavarın canı bitince (seçenek: 3 cümle).

Benim kararlarım: cümleler ünitenin `build` cümleleridir (müfredata uygun, testten geçmiş içerik); çeldiriciler aynı
cümle ve ünitedendir; yumruk fırlatılan kelimeyi de kırar; ipucu için gereken kelime 7 sn sonra yanıp söner;
sonuç kaydedilmez (rapor biçimi değişmesin, ilk sürüm). Ayrıntı: `docs/KELIME-CANAVARI.md`.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/fight.js` | `Fight` | yeni modül |
| `js/engine.js` | `Input.punch`, `punchPressed`, `actionForKey`, `btn-punch` | yumruk girdisi |
| `js/game.js` | `fightAvailable`, `openFightSelect`, `startFight`, `updateFight`, `endFight`, `pause`, `resume`, `syncMusic`, `render`, işleyiciler | durumlar `fightSelect`, `fight`, `fightEnd` |
| `js/ui.js` | `showFightSelect`, `setFightMode`, `showMap` (`opts.fight`), `showGameOver` (`fight`) | ekranlar |
| `js/config.js` | `FIGHT_LIVES` | 5 |
| `index.html` | `#btn-punch`, `#map-fight-row`, `#screen-fightsel`, betik | yeni öğeler |
| `css/style.css` | sondaki bölüm | yumruk butonu, harita butonu |
| `tests/` | `fightTests`, `shot4-*-fight*`, `degerlendir.pl` | test |

## Davranış kuralları
- Dövüş yalnız 4. sınıftadır.
- Zorunlu bir içerik dövüşe bağlı değildir; bölümler dövüşsüz bitirilir.

## Tuzaklar
- Sahne zemini 400'dür; 470'e inerse telefonda butonlar yerdeki kelimeleri örter.
- Duraklat ekranındaki "Yeniden başla" dövüşte `pausedFrom` ile dövüşü yeniden başlatır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`kelime canavari:` satırı). Görüntüler 960x540 ve 740x360 boyutta bakıldı.
Oynanış dengesi (hız, zorluk) gerçek öğrencilerle denenmedi.

## Güncellenen belgeler
`CLAUDE.md`, `CONTRACT.md`, `README.txt`, `docs/OYUN-AKISI.md`, `docs/MIMARI.md`, `tests/CLAUDE.md`, `css/CLAUDE.md`, yeni `docs/KELIME-CANAVARI.md`.

## Açık kalanlar
- Tekme, dövüş sonuçlarının kaydı ve raporda görünmesi.
- Zorluk ayarı öğrenci denemesine göre yapılmalı.
