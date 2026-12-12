# Sarmaşık

İsteğe bağlı bonus. Kod: `js/vine.js` (harita, fizik, çizim), `js/game.js` (`setupVine`, `handleVine`, `vineEvents`, `vineActive`).
5. sınıfın 16, 4. sınıfın 25 bölümünde (zor bölümler dahil), 1. aşamada bir tane.

## Akış (`world.vine.state`)

| Durum | Ne olur |
|---|---|
| `hidden` | Filiz sembollü yeşil tuğla (`Y`) durur; alttan kafa vurulunca kırılır |
| `growing` | Sarmaşık tuğladan yukarı ve yere doğru büyür |
| `grown` | Zıpla tuşu / butonu basılıyken tırmanılır; bırakınca asılı kalınır; sol / sağ bırakır; hasar düşürür |
| `arrived` | Tepeye varıldı; kelime soruları başlar, artık tırmanılmaz |
| `fallen` | Platformlardan düşüldü: sarmaşık kurur, sorular kapanır, o denemede geri çıkılmaz |

Tepeye varmadan bırakan öğrenci yeniden tırmanabilir. Bölüm yeniden başlayınca her şey sıfırlanır.

## Tepedeki alan

- Haritanın üstüne `EXTRA` satır eklenir; `lv.skyRows` de artar. Normal gökyüzünden zıplayarak ulaşılamaz (test denetler).
- Sarmaşığın iki yanına 7 sütun arayla en çok 8 platform (`MAX_WORDS`; dar aşamada 7): her birinin 4 satır üstünde bir altın balon; uçlarda ve boşluklarda yıldız (`POINTS_STAR`).
- Kelimeler temadan, 1. aşamada sorulmayanlardan seçilir. Üstte Türkçesi sorulur.
- Doğru: `POINTS_VINE` puan ve sesli okuma. Yanlış: soru puansız geçer, doğrusu gösterilir; can ve `errors` değişmez.
- Süre işlemeyi sürdürür.
- Evcil hayvan (4. sınıf) peşinden gelir ve cevaplara tepki verir; yardımı tırmanırken ve tepede askıdadır (`docs/KIYAFET-VE-HAYVAN.md`).

## Tırmanma görünümü

`Player.climbT` yalnız yukarı çıkarken artar: asılıyken hareket durur. Avatarlar arkadan görünür (`backChar`, `drawAvatar` içindeki
`climb`), kollar sırayla uzanır (`climbArms`), bacaklar çekilir; hepsi (kuş dahil) `swayed` ile salınır. Hız el el üstünde dalgalanır.

## Yer seçimi (`findSpot`, `addVine`)

- Her haritada 1. aşamanın ortasına en yakın uygun sütun seçilir. Yer bulunamazsa konsola hata yazılır (test de kalır).
- Kırılmaz `-` basamak: yerden 2 satır yukarıda (gerekirse 2-3 basamak üst üste) ya da kuleye bitişik. 4 satır üstünde tuğla
  sırası, ortasında `Y`: tuğlalar kırılsa da vurulur, zeminden en az 6 satır yukarıdadır.
- Balon sarmaşığın sütununda ya da sıçrama yolunun 2 sütun yakınında olamaz; hamburgerden 4, Müzeyyen Hoca'dan 7 sütun uzaktadır.
- Sütundaki sıradan `=` tuğlalar kaldırılır; `-` platformların içinden geçilir.
- `vine.js`, `grades.js`'ten sonra çalışır; `lv.skyRows` ve `lv.teacherSpots` satırları `EXTRA` kadar kayar.
