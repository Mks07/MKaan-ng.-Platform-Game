# Görsel efektler ve karakter canlandırması (4. sınıf)

Kod: `js/efekt.js` (`Efekt`), `js/entities.js` (`ANIM`, `animPlayer`, `drawDust`), `js/ui.js` (`showLevelEnd`, `armEndSkip`).
İmzalar: `CONTRACT.md`. Gerekçe: `docs/gelistirmeler/0050-gorsel-efektler.md`.

Hepsi yalnız `level.bg` olan bölümde (4. sınıf) çalışır ve yalnız çizimdir: fizik, oyuncu kutusu, kamera ve kurallar değişmez.

## Hava (`havaArka`, `havaOn`)

| Sahne | Hava |
|---|---|
| `orman` | yaprak (ön planda da) |
| `sehir` | yağmur, uçuşan kâğıt |
| `bulut` | tüy, parıltı |
| `deniz` | kabarcık, ara sıra martı |
| `col` | rüzgârda kum |
| `kar` | kar (ön planda da) |
| `gunbatimi` | ara sıra kuş sürüsü |
| `gece` | ateşböceği |

- Sayılar `HAVA` tablosundadır: arka katman + `ek` en çok 36, ön plan en çok 10. Son 30 karenin ortalaması 1/40 sn'yi aşarsa hava yarıya iner.
- Durumsuzdur: konum tohum, sıra no, `world.time` ve kameradan hesaplanır. Dünya durunca (duraklatma, kartlar) donar.

## Cevap efektleri

- Doğru (`Efekt.dogru(world, x, y, seri)`): konfeti (en çok 80) ve parlama halkası. `seri` art arda doğru sayısıdır: 2 "Güzel!",
  3 "Harika!", 4 "Süper!", 5 ve üstü "Mükemmel!"; 3'ten başlayarak 0,15 sn ve en çok 2 px titreme (yalnız çizim).
  `seri = 0` (gökyüzü bonusu, sarmaşık): yalnız küçük konfeti.
- Yanlış (`Efekt.yanlis`): yalnız duman.
- Cihazda "hareketi azalt" (`prefers-reduced-motion`) açıksa titreme yoktur.

## Bölüm sonu kutlaması

- Yıldızlar `Sound.starDelay` ile yıldız sesiyle aynı anda yere değer; kelime kartları sırayla gelir (en çok 10 adım, kalanı birlikte).
- Yıldız sayısı kadar havai fişek (`Efekt.kutla`, `Efekt.tick`). Bölüm sonu paneli oyun tuvalini kapattığı için fişek
  panelin üstündeki `#end-fx` tuvaline çizilir; bu tuval dokunmayı engellemez.
- İlk dokunuş ya da tuş animasyonları son haline getirir (`.fx-skip`) ve fişeği bitirir; basılan düğme yine çalışır.

## Karakter

Sabitler `js/entities.js` içindeki `ANIM` nesnesindedir. İnişte basılma, yükselirken uzama, koşarken ayak tozu; durunca göz kırpma,
daha uzun durunca bir kez el sallama; okul kapısında kısa sevinç dansı (`entering.phase` `dance`, yalnız 4. sınıf).
Kuş, avatar ve piksel avatar aynı `player.pose` alanını okur. Ad etiketi ezilip uzamaz (`drawTag`).
Piksel avatarın gözü bulunamazsa (`pixelEyes`) kırpma çizilmez.

`player._capa` (baş, el, ayak, sırt noktaları; dünya koordinatı) çizimde yazılır ama hiçbir yer okumaz. Kıyafet onu kullanmaz, çizimin içindeki
`giy` kancalarından çizilir (`docs/KIYAFET-VE-HAYVAN.md`).

## Ayar

Ayarlar > "✨ Efektler" havayı, cevap efektlerini ve kutlamayı kapatır; karakter canlandırması sürer. Cihazda saklanır
(`localStorage` `kelimeKosusu.efekt`, "0" = kapalı), öğrenci kaydına ve sunucuya yazılmaz. 5. sınıfta etkisizdir.

## Tuzaklar

- `world.update` ya da çizimde efekt için `Math.random` kullanma; `rnd` / `hsh` tohumludur.
- `levelEnd` durumunda `world.update` çağrılmaz; fişeği ve kalan konfetiyi `Game` `Efekt.tick` ile ilerletir.
- Fişek ekranı kapatılınca silinir (`bitir`, `fisekSil`); `#end-fx` kaldırılırsa fişek çizilmez, oyun sürer.
- `.fx` stillerinde temel kural animasyonun son halidir: animasyon kapalıyken de yıldızlar görünür.
