# 0014 - Ortak kayıt (veritabanı)

- Tarih: 2026-11-30
- Durum: Kısmen (kod hazır; Vercel'de veritabanı bağlanması bekleniyor)
- Yedek: ingilizce-platform-oyunu-yedek-20261130-213059

## İstek
Öğretmen, kendi telefonunda oynayan öğrencileri de görebilsin. 4. ve 5. sınıf veritabanına bağlansın.

## Neden böyle yapıldı
- Site Vercel'de olduğundan Vercel Function + Upstash Redis. Paket ve derleme yok: Redis'e REST ile erişilir.
- Cihaz kaydı asıl kaldı: internet kesilince oyun durmaz, sonra eşitlenir.
- Girişler değişmedi (5. sınıf ad, 4. sınıf numara, PIN yok). PIN olmadığı için birleştirme yalnız ilerletir.
- Veritabanında ad yerine kod tutulur.
- "fetch yok" kuralı yalnız `js/bulut.js` için gevşetildi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/birlestir.js` | yeni | kayıt biçimi, birleştirme, öğrenci kodu |
| `js/bulut.js` | yeni | `Bulut` istemcisi |
| `api/kayit.js` | yeni | sync, report, reset |
| `js/storage.js` | `sanitize`, `recordAttempt`, `mergeUser` | cihaz sayaçları, epoch |
| `js/game.js` | `syncNow`, `onAdminLogin`, `refreshReport`, `onResetStudent` | eşitleme, internetten rapor |
| `js/ui.js`, `index.html` | rapor | Yenile, kayıt kaynağı notu |
| `vercel.json` | `functions`, `headers` | veri dosyaları sunucuya, API önbelleksiz |
| `tests/sunucu.js`, `cloudTests` | yeni | sunucu ve istemci denetimi |

## Davranış kuralları
`docs/ORTAK-KAYIT.md`.

## Tuzaklar
- Listede ad yazımı değişirse öğrencinin kodu da değişir; eski kaydı görünmez.
- `tests/calistir.sh`, `index.html` içindeki `js/bulut.js` satırına dayanır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. Gerçek Vercel ve Upstash sınanmadı.

## Güncellenen belgeler
`docs/ORTAK-KAYIT.md` (yeni), kök ve `tests/` `CLAUDE.md`, `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`,
`docs/ICERIK-VE-KAYIT.md`, `README.txt`

## Açık kalanlar
- Vercel'de veritabanının bağlanması ve yayında deneme.
- Depo herkese açık; içinde öğrenci adları ve şifre var.
