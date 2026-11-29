# 0001 - Gökyüzü katmanı, kırılır tuğla, bayrak ve okula giriş

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: `C:\Users\mkaan\ingilizce-platform-oyunu-yedek-20261129-110726` (bu geliştirmeler öncesi hâl)

## İstek
Bu kayıt geliştirmeden sonra koddan çıkarılarak yazıldı; özgün istek metni kayıtta yok. Kapsam: oyuncu yukarı
çıkabilsin, tuğlalar alttan vurunca kırılsın, bölüm sonunda Türk bayrağı ve AZİMLİ ORTAOKULU olsun, oyuncu okula girsin.

## Neden böyle yapıldı
- 16 harita elle çizilmiş durumda; gökyüzü `js/sky.js` ile yükleme anında üretilir, haritalar elle büyütülmez.
- Üretim tohumlu: her açılışta aynı harita.
- Yol kırılmaz, tek yönlü `-` ile kurulur; tuğla kırmak bölümü kilitleyemez.
- Balonlar kırılır tuğlaya dayanamaz; taşınamayanın altındaki tuğla kırılmaz `S` taşa çevrilir.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/sky.js` | tümü | üste 12 satır, kule ve yol, ek tuğlalar, okul alanı, göğe uzayan kapı |
| `js/school.js` | `School`, `drawTurkishFlag` | okul binası, kapı, bayrak |
| `js/entities.js` | `breakBrick`, `isOneWayTile`, `isFullSolid` | tuğla kırma, tek yönlü karo, kapının üstten aşılamaması |
| `js/entities.js` | `cameraTargetY`, `snapCamera`, `maxCameraY` | dikey kamera |
| `js/entities.js` | `updateParticles`, `drawParticles` | tuğla parçaları |
| `js/entities.js` | `startEntering`, `updateEntering`, `drawPlayer` | okula giriş sahnesi |
| `js/stages.js` | `fixBubbles` | `=` dayanak sayılmaz; `S` taş |
| `js/game.js` | `updatePlaying`, `showTouchButtons` | okula giriş, dokunmatik butonları gizleme, tuğla sesi |
| `js/audio.js` | `brick` | tuğla sesi |
| `index.html` | betikler, nasıl oynanır | yeni betikler ve anlatım; dosya sonundaki başıboş metin giderildi |
| `tests/` | `tests/calistir.sh`, `tests/test.js` | geçilebilirlik ve uçtan uca test |

## Davranış kuralları
- Tuğlalar kırılsa da kırılmasa da her bölüm geçilir; kapalı kapı gökyüzünden aşılamaz.
- Gökyüzünde canavar yerleşmez. Kilitliyken okula girilemez. Girişte süre ve hasar durur.

## Tuzaklar
- Test 27 satır ve 12 gök satırını elle varsayar.
- `-` karosunu canavarlar görmez.

## Test sonucu
`bash tests/calistir.sh test`: 16 bölüm `ok`, 16 oynanış `levelEnd`, konsol hatası 0.
Sınanmadı: canavar çarpışması, gerçek dokunmatik cihaz.

## Güncellenen belgeler
0002 ile birlikte bütün belgeler.

## Açık kalanlar
- `tests/calistir.sh test` sonuçta `HATA` olsa da 0 ile çıkıyor (kullanıcıya sorulacak).
