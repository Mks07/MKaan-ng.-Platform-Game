# 0056 - Sokak Kahramanı: park, market, patron

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261212-140040`

## İstek
Kullanıcı 1. kısmı (0055) onayladı: "park, market ve patron kısımlarına geç".

## Neden böyle yapıldı
- Dört yer tek bölüm olduğu için art arda gelir; can bitince ulaşılan kısımdan sürer, yoksa patronda yenilen öğrenci bütün yolu yeniden oynardı.
  Giden canlar toplanır, böylece yenilip devam etmek yıldızı artırmaz.
- Plandaki "She has curly hair" örneği ve başörtüsü bırakıldı: bir okul oyununda kız ya da başörtülü rakibe vurulması uygun değil. Aynı nedenle sokaktaki "skirt" çıkarıldı.
- Markette yanlış can değil para götürür: burası dinlenme yeridir.
- Patronda "can" ile "can't" ayrımı karşılık ister: her yeteneğin kendi kaçışı vardır, yalnız "can't" vurma zamanıdır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/sokak.js` | `parkTurlari`, `marketTurlari`, `patron`, `BOLGE`, `gorunusCiz` ... | üç yeni kısım, manzaralar |
| `js/game.js` | `arenaYeniden`, `startSokak`, `endSokak` | kısımdan devam, kayıt |
| `js/birlestir.js`, `js/storage.js` | `sokak`, `setSokak` | kayıt alanı |
| `js/ui.js`, `index.html` | rapor, CSV, `rules-sokak` | sütunlar, anlatım |
| `tests/` | `sokakTests`, `sokakpark`, `sokakmarket`, `sokakpatron`, `sokakbaslik` | yeni |

## Davranış kuralları
`docs/SOKAK-KAHRAMANI.md`

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. Basit oyuncu bölümü 1 dakika 50 saniye dolayında bitirdi; görüntüler 960x540 ve 640x320.

## Açık kalanlar
- Gerçek telefonda ve öğrenciyle denenmedi; patronun zorluğu öğrenciyle ayarlanmalı.
