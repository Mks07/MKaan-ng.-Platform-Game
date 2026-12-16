# 0064 - Kayıp Kardeş küçük telefon ekranı

- Tarih: 2026-12-16
- Durum: Tamamlandı
- Yedek: yok (küçük iş; önceki hal commit `2f865dd`)

## İstek
Öğretmen 0063'te açık kalan küçük ekran sorunlarının düzeltilmesini istedi: 640x320'de en üst kat HUD'un altına giriyordu,
düğmeler soru kartına ve dükkândaki satıcının adına biniyordu, 568 genişlikte ⬇ düğmesi oyun alanına taşıyordu.

## Neden böyle yapıldı
Üç sorunun kaynağı aynıydı: büyük dokunmatik düğmeler (en az 84 px) 320 px boyda ekranın dörtte birini kaplıyordu, dikey kamera da
kahramanı onların üstünde tutmak için haritayı çok kaydırıyordu. Kartları küçültmek ya da HUD'u daraltmak yerine yalnız Kayıp Kardeş'te,
yalnız yatay telefonda düğmeler küçültüldü; öbür oyunların düğmeleri değişmedi. Ayrıca kamera kaymasına üst sınır kondu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/ui.js` | `applyTouchVisibility` | `#touch-controls` Kayıp Kardeş'te `kardes` sınıfını alır |
| `css/style.css` | Kelime Canavarı bölümü, `#btn-down` sonrası | `html.h-520 #touch-controls.kardes`: düğme 64, zıplama 72, aralık 10 px; ⬇ sırada kalır |
| `js/kardes.js` | `kameraYHedef` | kayma en üst katın yüzeyini HUD şeridinin altına sokmaz |
| `js/kardes.js` | `kameraHedef`, `soruBasla` | (0063'ün son düzeltmesi) patron odası kilitliyken kamera odaya sabit; soru başlayınca patronun söz balonu kapanır |

## Davranış kuralları
- Kayıp Kardeş'in telefon düğme konumları düğme boyundan elle hesaplanmıştır (`css/CLAUDE.md`).
- Dikey kamerada HUD altına girmeme sınırı, düğmeye yer bırakmaktan önce gelir.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ, konsol hatası 0. Görüntüler: `shot4-1-kardes`, `shot4-1-kardessandik`, `shot4-1-kardesdukkan` (640x320),
`shot4-3-kardes` (568x320), `shot4-6-kardes` (740x360), `shot4-1-kardes-dik` (500x900). Gerçek telefonda denenmedi.

## Güncellenen belgeler
`docs/KAYIP-KARDES.md`, `css/CLAUDE.md`, `docs/gelistirmeler/0063-kayip-kardes.md`.

## Açık kalanlar
Yok (0063'ün öbür açık kalanları içerikle ilgili).
