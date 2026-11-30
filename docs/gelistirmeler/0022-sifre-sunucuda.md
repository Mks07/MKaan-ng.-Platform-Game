# 0022 - Öğretmen şifresi yalnız sunucuda

- Tarih: 2026-12-01
- Durum: Kısmen (`TEACHER_PASSWORD` Vercel'de tanımlanıp yayınlanınca tamamlanır)
- Yedek: ingilizce-platform-oyunu-yedek-20261201-003909

## İstek
Öğretmen şifresi sunucuya taşınsın: site ve herkese açık depo şifreyi gösteriyordu.

## Neden böyle yapıldı
- Tarayıcıya giden her şey okunabilir; şifrenin özeti de çevrimdışı denenebilirdi. Bu yüzden internetsiz rapordan vazgeçildi.
- Ortam değişkeni yoksa dosyadaki şifreye dönülmez: yanlış ayar eski şifreyi geçerli kılmamalı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/students.js`, `data/students.ornek.js` | `ADMIN_PASSWORD` | silindi |
| `api/kayit.js` | `lists`, `passwordOk`, `teacher` | yalnız `TEACHER_PASSWORD`; yoksa 503 |
| `js/game.js` | `onAdminLogin` | yerel denetim (`localPasswordOk`) kalktı, yeni hata metinleri |
| `tests/` | `gradeTests`, `cloudTests`, `sunucu.js`, `degerlendir.pl` | dosyadaki şifrenin geçersizliği, tanımsız şifre, internetsiz giriş |

## Davranış kuralları
- Şifre hiçbir dosyaya yazılmaz.
- Rapor yalnız sunucu şifreyi onaylayınca açılır.

## Tuzaklar
- Eski şifre git geçmişinde durur; yeni şifre farklı olmalı.
- Ortam değişkeni değişince yeniden yayın (Redeploy) gerekir.
- Önce değişken tanımlanır, sonra kod yayınlanır; yoksa öğretmen girişi kapalı kalır.

## Test sonucu
`test`: GEÇTİ. Gerçek Vercel ortamında öğretmen girişi sınanmadı.

## Güncellenen belgeler
`CLAUDE.md`, `CONTRACT.md`, `README.txt`, `data/CLAUDE.md`, `docs/MIMARI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/OYUN-AKISI.md`, `docs/ORTAK-KAYIT.md`.

## Açık kalanlar
- Öğrenci adları sitede ve depoda görünür (0008).
