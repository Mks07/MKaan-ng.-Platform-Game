# 0047 - 4. sınıfta ünite 1-5'e zor bölüm, telaffuzda artan kelime sayısı

- Tarih: 2026-12-11
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261211-220520

## İstek
Öğretmen, öğrencilerin dersten fazla ilerlediğini söyledi; 1-5. ünitelere daha zor seviyeler istedi. Telaffuzda her bölümde
2 kelime yerine bölümden bölüme 1 artan kelime sorulsun.
Kullanıcı kararları: ünite başına 1 zor bölüm; zorunlu (geçilmeden sonraki ünite açılmaz) ama zaten ileride olan öğrencilerin açık
bölümleri kapanmaz; telaffuz 1. bölümde 2, her bölüm +1, en çok 10; CSV'de zor bölüm sütunları ünitesinin yanında.

## Neden böyle yapıldı
- Normal bölümlerin id'leri (1-20) değişmedi: kayıtta yıldız, puan, düşme, telaffuz ve yanlış kelime id'ye bağlıdır; id kaydırmak
  bütün eski kayıtları bozardı. Zor bölüm ünite k için id 20 + k (21-25) aldı; `LEVELS` ise haritadaki sırada (1, 2, Z1, 3, 4, Z2, ...).
- Kilit `unlocked` sayısıyla kaldı (birleştirme "büyük olan"ı tuttuğu için yeni alan gerekmedi). Zor bölüm `isOpen` içinde
  `unlocked > after || stars[after] >= 1` ile açılır: eski kayıtta ileride olan öğrencide açıktır. Ünitenin 2. bölümü `unlockTo: null`
  ile sonraki üniteyi açmaz; zor bölüm `unlockTo: 2k + 1` ile açar. Elenen: `unlocked`'ı sıra numarasına çevirmek (bütün kayıtların
  göçü gerekirdi), ayrı "zor açıldı" alanı (sunucu ve birleştirme değişirdi).
- Süre ve can öğretmenin kuralı gereği bölüm numarasına (id) göre kaldı (0046); zor bölüm sonraki normal bölümünkini alır.
  Zorluk eğrisi, sahne, müzik, telaffuz ve konuşma sayısı ise haritadaki sıraya (p) göre: oyuncunun gördüğü sırada artsın.
- Zor bölüm haritası bir sonraki ünitenin 2. haritasıdır (`L5[2k + 1]`), her aşamaya 8 sütun eklenir; zorluk sonraki normal
  bölümden biraz fazladır (aşağıda). `mixed` için eski kural (10. bölümden başlayarak) sırada p >= 13 ile korundu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/grades.js` | `buildLevels4`, `timeFor`, `livesFor`, `copyLevel`, `tune`, `isOpen` | 5 zor bölüm; `label`, `order`, `hard`, `after`, `unlockTo`, `speechCount`, `talkCount`; eğri sıraya göre; `Grades.isOpen` |
| `js/storage.js` | `setLevelResult` | 4. parametre `unlockTo` (undefined: id + 1, null: artmaz, sayı: en az o) |
| `js/game.js` | `isOpen`, `loadSave`, `winLevel`, `startSpeech`, `onSelectLevel`, `onNext` | kilit `Grades.isOpen` ile; Hoca'da `unlocked` = en büyük id + 1; `unlockTo` kayda; "Sonraki" kilit denetimi; telaffuz `speechCount` |
| `js/ui.js` | `levelOpen`, `levelLabel`, `showMap`, `renderReport`, `downloadCSV` | ⭐ kart, rapor başlığı etiketle, CSV etikete göre eşleme |
| `css/style.css` | bölüm haritası, rapor | `.level-card.hard`, `.lv-head.lv-hard` |
| `tests/test.js`, `tests/degerlendir.pl` | `hardLevelTests`, `difficultyTests`, `livesTests`, 20 → 25 | `zor bolum`, `zorluk` (sıra, süre, telaffuz, konuşma), `oyna4 BZk` |

Zor bölüm parametreleri (sonraki normal bölüme göre): `wordCount` +1 (balon sınırına kadar), `fillCount` +1 (en çok 4),
`buildCount` +1 (en çok 3), `buildDistractors` ve `mixed` aynı, `monsterSpeed` +0,1, `fire.share` +0,05, `fire.cooldown` -0,3 (en az 1).

## Davranış kuralları
- `unlocked` yalnız normal bölüm id'sini gösterir. Zor bölüm sonucu `unlockTo` olmadan yazılırsa `unlocked` 22-26 olur ve
  birleştirme büyük olanı tuttuğu için bütün cihazlarda kalıcıdır: `setLevelResult` çağrısında `level.unlockTo` her zaman verilir.
- Normal bölüm id'leri 1-20 değişmez. Yeni zor bölüm eklenirse id 25'ten sonra verilir; `MAX_LEVEL` (40) sınırı unutulmaz.
- Kilit sorusu her yerde `Grades.isOpen` ile sorulur (harita, rapor hücresi, `onSelectLevel`, "Sonraki").

## Tuzaklar
- `yanlis.lv`, öneriler (`Bulut.feedback`) ve kayıt anahtarları zor bölümü 21-25 olarak gösterir; raporda etiket ("Z1") görünür.
- `run.index` artık haritadaki sıradır, bölüm id'si değildir (5. sınıf müziği `run.index`'i kullanır; 4. sınıfta `music` alanı vardır).
- Telaffuz aşaması orta ve son bölümlerde 10 kelimeye çıkar ve belirgin biçimde uzar.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (2026-12-11; `zor bolum`, `zorluk ... sira=1,2,Z1,3,...`, `oyna4` 25/25, `can sinifa gore` BZ2/BZ5).
`bash tests/calistir.sh ses`: GEÇTİ (2026-12-11).
Gerçek öğrenci kayıtlarıyla (sunucu) geçiş elle denenmedi; eski kayıt durumu `zor bolum` satırının `eski=` kısmında sınanır.

## Güncellenen belgeler
`CONTRACT.md`, `docs/OYUN-AKISI.md` ("Harita ve kilit"), `docs/HARITA-VE-FIZIK.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/TELAFFUZ.md`,
`docs/ORTAK-KAYIT.md`, `docs/ARKAPLAN-VE-ATES.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`, `CLAUDE.md` (bölüm sayısı).

## Açık kalanlar
- Zor bölümlerin gerçekten "zor" gelip gelmediği öğretmen ve öğrenci geri bildirimiyle ayarlanmalı.
- Telaffuzda 10 kelime uzun gelirse `speechCount` tavanı düşürülebilir.
