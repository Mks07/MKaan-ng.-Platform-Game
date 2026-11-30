# 0020 - 4. sınıfta telaffuz aşaması

- Tarih: 2026-11-30
- Durum: Kısmen (yayında kapalı; gerçek telefonda deneme bekleniyor)
- Yedek: aynı gün alınan son yedek klasörü

## İstek
4. sınıfta öğrenci kelimeyi doğru telaffuz edince ilerlesin, yanlışsa ilerleyemesin.

## Neden böyle yapıldı
- Tarayıcının ses tanıması: sunucu, paket ve ses kaydı gerektirmez. Elenen: ayrı telaffuz bölümleri (harita işi, aynı öğrenme).
- Mikrofonu olmayan öğrenci takılmasın diye dinleyerek geçiş var ve ayrı kaydedilir (öğretmen seçti).
- Tanıma yanılabildiği için yanlış can götürmez, kelime 5 yanlışta değişir.
- Önce öğretmen denesin diye `CONFIG.SPEECH_STAGE` kapalı yayınlandı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/telaffuz.js` | yeni | `Telaffuz` |
| `js/game.js` | `openFlag`, `startSpeech`, `speech*`, `unlockSchool` | `speech` durumu |
| `js/ui.js`, `index.html`, `css/style.css` | `showSpeech`, rapor | ekran, Telaffuz sütunu |
| `js/birlestir.js`, `js/storage.js` | `say`, `setSpeech` | kayıt |
| `js/audio.js` | `speak` | hız parametresi |

## Davranış kuralları
`docs/TELAFFUZ.md`.

## Tuzaklar
Ünitede uygun kelime azalırsa test uyarır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. Gerçek mikrofon sınanmadı.

## Güncellenen belgeler
`docs/TELAFFUZ.md` (yeni), kök `CLAUDE.md`, `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `README.txt`

## Açık kalanlar
Öğretmen denemesinden sonra `CONFIG.SPEECH_STAGE` açılacak.
