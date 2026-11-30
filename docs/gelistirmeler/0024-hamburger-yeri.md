# 0024 - Hamburger ileride ve tuğlaların üstünde

- Tarih: 2026-12-01
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261201-005123

## İstek
Hamburger biraz ileriye ve tuğlaların üstünde bir yere alınsın.

## Neden böyle yapıldı
- İlk aşamanın %76'sına en yakın uygun yer seçilir: gökyüzü kulesinin dış yanı ya da yerde küçük bir basamak.
- Tuğladan 4 satır yukarıda: alttan vurma kuralı değişmedi. Bitişik koymak tam güçte zıplama isterdi.
- Tuğlalar kırılınca da yetişilsin diye tuğla sırasının yanında kırılmaz `-` basamak vardır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/sky.js` | `placeBurger`, kule `steps` | yeni yerleşim |
| `js/entities.js` | `populateMonsters` içindeki `groundRow` | hamburger zemin sayılmaz |
| `tests/test.js` | `explore`, `staticTests`, `teacherTests` | hamburgere gerçek vuruş denetimi |

## Davranış kuralları
- Hamburger bölümde bir tanedir, ilk kapıdan öncedir, altında tuğla vardır; tuğlalar kırılsa da vurulabilir.

## Tuzaklar
- Tuğla sırası `SKY_ROWS + 5` satırından yukarı konmaz: canavar yerleşimi tuğlayı zemin sayar, gökyüzüne taşar.

## Test sonucu
`test` birkaç kez: GEÇTİ (canavar yerleşimi rastgele olduğundan). Bölüm 1 ve 7 (ayar sırasında 5 ve 12) görüntülerine bakıldı.

## Güncellenen belgeler
`docs/HARITA-VE-FIZIK.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
Yok.
