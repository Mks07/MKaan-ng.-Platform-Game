# 0053 - Kelime Canavarı: 10 seviye

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261212-111923`

## İstek
4. sınıf için Kelime Canavarı seviye seviye olsun (10 seviye), can 15 olsun; öğrenci canavarın attığı doğru (yeşil) kelimeleri toplasın, yanlışlar can
götürsün; her seviyenin arka planı farklı olsun; 1. seviye 5 cümle, sonra her seviyede 2 cümle fazla. Ek istek: öğrenci yalnız yeşile bakmasın; sırayı
bozarsa önce uyarı, sonra can kaybı; oyunun başında oyunu anlatan metin.

## Neden böyle yapıldı
- Yeşil = cümlede geçen bütün kelimeler (kullanıcı kararı). Yalnız sıradaki kelime yeşil olsaydı sıra düşünülmezdi.
- Uyarı hakkı dövüş başına birdir; cümle başına olsaydı deneyerek geçilebilirdi.
- Yumruk savunmadır; hasar verseydi seviye cümle kurulmadan geçilirdi.
- Cümleler o seviyeye kadarki ünitelerden: hazır 60 cümle yeter, eski üniteler tekrar edilir.
- Kırmızı sıklığı ölçülerek azaltıldı: ilk hâlinde testteki basit oyuncu 4. seviyeden sonra 15 canla bitiremiyordu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/fight.js` | `LEVELS`, `throwWord`, `nextGreen`, `freeSpot`, `touchGreen`, yumruk, çizim | seviye, yeşil / kırmızı, sıra uyarısı, sersemletme, manzara |
| `js/arkaplan.js` | `volkan`, `uzay`, `ciz`, `dovus` | iki yeni sahne, dünyasız çizim |
| `js/game.js` | `startFight`, `beginFight`, `fightOpen`, `fightGoal`, `endFight`, `onNext` | seviye, anlatım kartı, kayıt, sonraki seviye |
| `js/ui.js`, `index.html`, `css/style.css` | `showFightSelect`, `showFightIntro`, rapor, CSV | kilitli seviye kartları, anlatım kartı, rapor sütunu |
| `js/birlestir.js`, `js/storage.js` | `fights`, `setFight` | `canavar` alanı (sunucuyla ortak) |
| `js/config.js` | `FIGHT_LIVES`, `FIGHT_GOAL`, `FIGHT_GOAL_STEP` | 15, 5, 2 |
| `tests/` | `fightTests`, `fightLevelTests` | yeni kurallar, 10 seviyeyi oynayan basit oyuncu |

## Davranış kuralları
- Seviye yalnız cümleyle geçilir. Kırmızı kelimenin hiçbir parçası kurulan cümlede geçmez.
- `Arkaplan.sahneler` müzik sahneleriyle aynı 8 sahne kalır; dövüş sahneleri `dovus` listesindedir.
- `canavar` alanı eski sunucuda düşer: site ve sunucu aynı push ile yayımlanır.

## Tuzaklar
- Yeni cümleye geçince ortadaki kelimeler silinmelidir; renkleri eski cümleye göredir.
- Kırmızı sıklığı değişirse `kelime canavari oyun` satırındaki can kaybına bak.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ, konsol hatası 0. Basit oyuncu 10 seviyeyi 1-13 can kaybıyla bitirdi (45-225 sn).
Görüntüler: 10 seviye, anlatım kartı, uyarı, seviye seçimi (960x540, 640x320, dik). Gerçek telefonda ve öğrenciyle denenmedi.

## Güncellenen belgeler
`docs/KELIME-CANAVARI.md`, `docs/ARKAPLAN-VE-ATES.md`, `docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/ORTAK-KAYIT.md`, `CONTRACT.md`,
`README.txt`, `CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`

## Açık kalanlar
- Gerçek telefonda deneme. Yenilikler satırı (id 15) ve yayın 2026-12-12'de onaylandı.
- Yüksek seviyelerin zorluğu öğrencilerle denenip gerekirse `RED_GAP` ile ayarlanır.
