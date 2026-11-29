# 0008 - Öğrenci veri dosyaları depoya eklendi

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: yok

## İstek
"gönderilmeyen dosyalarda gizli bilgiler yok onları da repoya gönder"

## Neden böyle yapıldı
Önce `students.js`, `names.js`, `avatars.js`, `genders.js` depo dışında tutulmuştu. Kullanıcı gönderilmesine karar verdi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `.gitignore` | tümü | kaldırıldı |
| `data/` | dört veri dosyası | depoya eklendi |

## Davranış kuralları
MD dosyalarına ve `README.txt`'ye öğrenci adı ve şifre yazılmaması kuralı sürer.

## Tuzaklar
Dosya sonradan silinse bile git geçmişinde kalır.

## Test sonucu
Kod değişmedi.

## Güncellenen belgeler
`CLAUDE.md`, `data/CLAUDE.md`.

## Açık kalanlar
Yok.
