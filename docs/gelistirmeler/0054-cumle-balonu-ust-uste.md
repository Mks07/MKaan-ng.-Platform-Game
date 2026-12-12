# 0054 - Cümle Kurma'da üst üste gelen balonlar

- Tarih: 2026-12-12
- Durum: Tamamlandı

## İstek
Test sırasında bulundu: 4. sınıf 8. bölüm bir koşuda bitirilemedi; aynı kusur tekrarlı oynatmada 9. bölümde yakalandı (300 oynamada 1).

## Neden böyle yapıldı
`compactSentence` cümlenin balonlarını yakına taşır. Sonraki cümlede uygun yer bulamazsa çıkıyordu; önceki cümlede taşınmış balonlarla
taşınmamış olanlar üst üste gelebiliyor, doğru balona vuran öğrenci komşusuna da vurup can kaybediyordu. Haritadaki yerler üst üste gelmez:
her cümleden önce balonlar oraya döner, sonra yeniden yakına taşınır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/game.js` | `setupSentence` | balonun ilk yeri (`yer0`) saklanır ve her cümlede geri verilir |
| `tests/` | `cumleYeriTest` | `cumle yeri` satırı |

## Davranış kuralları
Balon taşıyan kod, yer bulamadığında da balonları tutarlı bırakmalıdır.

## Test sonucu
Düzeltmeden sonra 4. sınıfın 25 bölümü 12'şer kez oynatıldı: 300/300 hatasız. `bash tests/calistir.sh test`: GEÇTİ.

## Açık kalanlar
- Yok.
