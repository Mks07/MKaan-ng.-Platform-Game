# 0062 - Rapor telefonda kaymıyordu

- Tarih: 2026-12-15
- Durum: Tamamlandı

## İstek
Öğretmen: "oyuna telefondan girince öğrenci raporlarını görmek istediğim zaman ekran kaymıyor".

## Neden böyle yapıldı
Yatay telefonda (yükseklik 520 px'ten az) başlık, düğmeler ve özet panelin neredeyse tamamını kaplıyordu; esneyen tablo alanı (`.report-wrap`)
yalnız başlık satırı kadar kalıyor, öğrenci satırları görünmüyor ve kaydırılacak yer kalmıyordu. Tabloya sabit pay verildi, düğmeler sıkıştırıldı;
sığmazsa panelin kendisi kayar. Dik telefonda (döndürülmüş görünüm) rapor zaten sığıyordu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `css/style.css` | rapor, `html.h-520` | düğme, özet ve satır sıkışır; `.report-wrap` en çok 62 vh |
| `tests/test.js` | `report` sahnesi | `-cok` (24 öğrenci), 3: aşağı kaydırılmış |

## Tuzaklar
- Test tarayıcısı 500 px'ten dar pencere açmaz: `WS=390,...` görüntüsü kırpılır, panelin üstü kesik görünür. Dik telefonu `WS=500,900` ile dene.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. Görüntü 740x360, 640x320, 500x900 (dik) ve 1280x720. Gerçek telefonda denenmedi.

## Güncellenen belgeler
`css/CLAUDE.md`, `tests/CLAUDE.md`.
