# 0010 - Mobilde Seç butonu yok

- Tarih: 2026-11-29
- Durum: Yerine geçen: 0011
- Yedek: yok (küçük değişiklik, git geçmişi var)

## İstek
"mobilde oynarken seç butonu kalksın."

## Neden böyle yapıldı
Balonlar alttan zıplayarak seçilir; telefonda buton yer kaplıyordu. Akıllı tahta istenmediği için orada kaldı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `css/style.css` | son media query | dokunmatik ve 1400 px'e kadar ekranda `#btn-select` gizli |
| `index.html`, `README.txt` | anlatım | mobilde Seç butonundan söz edilmez |

## Davranış kuralları
Her balon Seç olmadan, kafayla seçilebilmelidir (test: `kafaVurulamayan=0`).

## Tuzaklar
Kural `css/style.css` sonunda kalmalı; `#btn-select` ana kuralından sonra gelmelidir.

## Test sonucu
`test`: GEÇTİ. Benzetilmiş dokunmatik ekranlarda görünürlük ölçüldü; gerçek telefonda denenmedi.

## Güncellenen belgeler
`README.txt`, `docs/OYUN-AKISI.md`, `css/CLAUDE.md`.

## Açık kalanlar
Yok.
