# 0017 - 4. sınıfta okul adı AZİMLİ İLKOKULU

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: -

## İstek
4. sınıfta okul tabelasında ortaokul değil Azimli İlkokulu yazsın.

## Neden böyle yapıldı
Okul adı değişmez kuralı öğretmenin isteğiyle 4. sınıf için genişletildi; 5. sınıf aynı kaldı.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/school.js` | `SCHOOL_NAMES`, `schoolName` | ad sınıfa göre |
| `tests/` | `gradeTests` | `okul adi` satırı |

## Davranış kuralları
İki ad da sabittir.

## Tuzaklar
Yok.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ.

## Güncellenen belgeler
`CONTRACT.md`, `docs/HARITA-VE-FIZIK.md`, `README.txt`

## Açık kalanlar
Yok.
