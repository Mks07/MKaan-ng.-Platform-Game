# 0061 - Sokak Kahramanı: dövüş hareketleri

- Tarih: 2026-12-15
- Durum: Tamamlandı
- Yedek: `ingilizce-platform-oyunu-yedek-20261214-224416`

## İstek
Kullanıcı sevdiği bir çöp adam dövüş oyununun videosunu gönderdi: "bu oyunun karakterlerini ve dövüş becerilerini istiyorum", "adamlar da bize vursun".
Kararları: iki sınıfın (2 ve 4) Sokak Kahramanı'na; düz renkli, bize özgü çöp adamlar; yumruk ve tekme ayrı düğme; kan yok.

## Neden böyle yapıldı
- Hareketler ortak bir dosyada (`js/hareket.js`): iki oyunda aynı kalsın, kurallar (`js/sokak.js`) ayrı dursun.
- Karakterler kopyalanmadı (proje kuralı); yalnız dövüş türü (seri vuruş, havaya kaldırma, uçan tekme, yere düşme) örnek alındı.
- İngilizce kuralı değişmedi: yanlış kişiye vurmak yine uyarı ve can; hareketler yalnız dövüşü zenginleştirir.
- Rakipler kalabalık turda ikişer saldırır, ama "!" uyarısı ve yavaş vuruş (`YAVAS`) kalır: küçük öğrenciler kaçabilsin.
- Vurulan rakip beyaz değil pembe parlar: beyaz kahramanla karışıyordu.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/hareket.js` | yeni | vuruş tablosu, pozlar, diz ve dirsek |
| `js/sokak.js` | `update`, `vur`, `vurul`, `rakipler`, `yenildi`, `patla`, `iskelet`, `poz`, `fxCiz` | seri vuruş, tekme, havaya kaldırma, yere düşme, iskelet çizimi, efekt |
| `js/engine.js` | `Input.kick`, `kickPressed` | K, C ve `btn-kick` |
| `js/ui.js`, `js/game.js`, `index.html`, `css/style.css` | `setFightMode(on, tekme)`, `btn-kick` | tekme düğmesi yalnız Sokak'ta |
| `tests/` | `sokakTests`, `sokakhareket` | yeni ölçümler ve görüntüler |

## Davranış kuralları
`docs/SOKAK-KAHRAMANI.md`, "Dövüş hareketleri". `js/hareket.js` iki oyunda aynı tutulur: birinde değişirse ötekine de kopyalanır.

## Tuzaklar
- Vuruş basınca değil hareketin `vurus` anında değer; test basıp birkaç kare beklemelidir.
- `iskelet` bacakları gövdeden önce ve dönmeden çizer; gövde, kollar ve baş `don` kadar döner. Yeni eşya hangi parçaya bağlıysa oraya çizilir.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (iki oyunda). Görüntüler 960x540 ve 640x320. Gerçek telefonda ve öğrenciyle denenmedi.

## Güncellenen belgeler
`docs/SOKAK-KAHRAMANI.md`, `CONTRACT.md`, `CLAUDE.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `README.txt`.

## Açık kalanlar
- İki rakibin birlikte saldırması küçük öğrencilere zor gelebilir; öğrenciyle denenince ayarlanır.
