# 0034 - iPhone'da zıplama butonunun takılması

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: git commit 672a7da

## İstek
iPhone'da oyunun başında zıplanıyor, bir süre sonra zıplama butonu tepki vermiyor.

## Neden böyle yapıldı
- Neden: `Input.jumpPressed` yalnız birleşik durumun false -> true geçişinde verilir (`recompute`). iOS Safari bazen
  parmak kalkınca `pointerup` / `pointercancel` göndermez; `pointerHeld.jump` içinde bayat kayıt kalır, `Input.jump`
  hep true olur, yeni basış geçiş sayılmaz. Yürüme "basılı tut" olduğu için etkilenmez; bu yüzden yalnız zıplama ölür.
- Test eski kodla belirtiyi birebir verdi (`ikinci=false`, `hepsi=true`).
- Düzeltme üç katmandır: (1) ekranda başka parmak yokken (`isPrimary`) gelen dokunuş öbür kayıtları siler (`dropStale`);
  (2) parmaksız `touchend` / `touchcancel` bütün kayıtları siler (iOS'ta touch olayları güvenilir);
  (3) `btn-jump` / `btn-punch` her `pointerdown`'da `jumpPressed` / `punchPressed` verir.
- Gerçek iPhone'da pointerup'ın tam olarak hangi hareketle kaybolduğu (alt kenar hareketi, uzun basış vb.) belirlenmedi;
  düzeltme nedenden bağımsız çalışır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/engine.js` | `bindTouchButton`, `dropStale`, `onTouchEnd`, `Engine.init` | Bayat dokunma temizliği, her basışta zıplama |
| `tests/test.js`, `tests/degerlendir.pl` | `touchTests` | `dokunmatik ziplama` satırı |

## Davranış kuralları
- İki parmakla oynama bozulmaz: ikinci parmak (`isPrimary` false) öbürünü silmez.

## Tuzaklar
- `isPrimary` yalnız dokunmada denetlenir; fareyle temizlik yapılmaz.

## Test sonucu
`bash tests/calistir.sh test` -> `SONUÇ: GEÇTİ`. Gerçek iPhone'da denenmedi.

## Güncellenen belgeler
`docs/OYUN-AKISI.md` (Girdi), `tests/CLAUDE.md`.

## Açık kalanlar
- Gerçek iPhone'da doğrulama.
