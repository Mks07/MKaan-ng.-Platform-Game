# 0050 - 4. sınıfta görsel efektler ve karakter canlandırması

- Tarih: 2026-12-12
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261211-232809

## İstek
Yarım kalan 4. sınıf görsel efekt paketinin görünümünün denetlenmesi, kayıt ve belgelerinin tamamlanması. (Kod 2026-12-11'de yazıldı,
kaydı tutulmamıştı; ilk isteğin metni elde değil.)

## Neden böyle yapıldı
- Efektler `World` işlevlerini sarmalar ve `level.bg`'ye bağlıdır: 5. sınıf eski yoldan çizilir.
- Yalnız çizim: fizik ve kamera aynı kalır; test aynı girdiyle efekt açık / kapalı 300 kareyi karşılaştırır.
- Hava durumsuz ve bütçeli: eski telefonlarda az iş, duraklatınca kendiliğinden donma.
- Havai fişek önce oyun tuvaline çiziliyordu; ekran görüntüsünde bölüm sonu panelinin arkasında kaldığı görüldü.
  Panelin üstünde ayrı `#end-fx` tuvaline alındı.
- Ayarlar'a gelen dördüncü satır telefonda "Geri" düğmesini taşırıyordu; `h-520`'de satır boşlukları azaltıldı.
- Bölüm sonu düğmeleri kısa ekranda kesiliyordu (eski sorun, iki sınıfta da). Panel dikey flex yapıldı: yalnız kelime listesi daralır,
  telefonda başlık, yıldız ve puan küçülür.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/efekt.js` | yeni modül | hava, konfeti, seri yazısı, titreme, duman, havai fişek, ayar |
| `js/entities.js` | `ANIM`, `animPlayer`, `drawDust`, `drawPlayer`, `drawTag`, `updateEntering`, avatar çizimleri | canlandırma, `dance` evresi, `_capa` |
| `js/game.js` | doğru / yanlış yolları, bölüm sonu, `update` | `Efekt` çağrıları, `fx` |
| `js/ui.js` | `showLevelEnd`, `armEndSkip`, `syncEfektToggle` | kutlama, atlama, ayar düğmesi |
| `js/audio.js` | `starDelay` | yıldız sesinin gecikmesi ortak |
| `index.html`, `css/style.css` | `#set-efekt-row`, `#end-fx`, `.fx` | düğme, fişek tuvali, animasyonlar |
| `css/style.css` | `.panel-end`, `.h-520 .end-*` | bölüm sonu düğmeleri her boyutta görünür (iki sınıf) |
| `data/yenilikler.js` | id 13 | 4. sınıfa yenilik satırı |
| `tests/test.js`, `tests/degerlendir.pl` | `efektTests`, `animTests`, `levelEndFxTests`, yeni sahneler | `efekt`, `canlandirma`, `bolum sonu` satırları; `fightTests`'te rastgele düşen kelime artık sonucu bozmaz |

## Davranış kuralları
- Efekt oyunun kuralını, fiziğini ve kamerayı değiştirmez; 5. sınıfta hiçbiri çalışmaz.
- Hava en çok 36 + 10, konfeti en çok 80 parçadır; titreme en çok 2 px.
- Kutlama beklemeden geçilebilir; basılan düğme yutulmaz.

## Tuzaklar
`docs/EFEKTLER.md`, "Tuzaklar".

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (2026-12-12). Görüntüler: 8 sahnenin havası, `senlik`, `levelend`, `dans`, `settings`;
`WS=740,360` ile `senlik`, `levelend` (iki sınıf), `settings`; `levelend` ayrıca 640x320 ve 1600x900. Sınanmayan: gerçek telefonda akıcılık, animasyonların hareket halindeki görünümü,
piksel avatarda göz kırpma ve el sallama görüntüsü.

## Güncellenen belgeler
`docs/EFEKTLER.md` (yeni), `CLAUDE.md`, `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md`,
`docs/ARKAPLAN-VE-ATES.md`, `js/CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Kıyafet ve evcil hayvan (`player._capa`) yapılmadı.
