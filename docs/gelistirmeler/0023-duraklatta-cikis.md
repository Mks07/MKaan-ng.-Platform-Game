# 0023 - Duraklat ekranına Çıkış butonu

- Tarih: 2026-12-01
- Durum: Tamamlandı
- Yedek: alınmadı (küçük iş)

## İstek
Oyun durdurulunca çıkış butonu olsun.

## Neden böyle yapıldı
Harita butonu zaten vardı; Çıkış, haritadaki Çıkış ile aynı işi yapar (`logout`): öğrenci çıkar, ana menü açılır.
Onay sorulmaz: Harita butonu gibi yalnız yarıdaki bölüm kaybolur, kayıt değişmez.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `index.html` | `#screen-pause` | `pause-exit` butonu |
| `js/ui.js`, `js/game.js` | `bind`, `onPauseExit` | yalnız `paused` durumunda `logout` |
| `css/style.css` | yatay telefon | duraklat butonları 2 x 2 |
| `tests/` | `gradeTests`, `pause` sahnesi, `degerlendir.pl` | çıkış denetimi |

## Davranış kuralları
Yarıda çıkmak deneme sayılmaz.

## Tuzaklar
Yok.

## Test sonucu
`test`: GEÇTİ. Geniş, yatay telefon ve dik telefon görüntülerine bakıldı. Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/OYUN-AKISI.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
Yok.
