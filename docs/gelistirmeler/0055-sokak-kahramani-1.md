# 0055 - Sokak Kahramanı, 1. kısım

- Tarih: 2026-12-12
- Durum: Tamamlandı (2-4. kısımlar, kayıt ve rapor: 0056)
- Yedek: `ingilizce-platform-oyunu-yedek-20261212-120205`

## İstek
Kullanıcı sevdiği bir sokak dövüşü oyununu (Anger of Stick 2 videosu) temel alan, 4. sınıf için 1 bölümlük İngilizce oyunu istedi. Plandaki öneriler onaylandı:
dört ünite, yazılı + sesli tarif (Türkçesi yalnız yanlışta), Dolabım kıyafetiyle kahraman, baştan açık; önce 1. kısım oynanır hâle gelsin.

## Neden böyle yapıldı
- Karakter ve çizimler kopyalanmadı (proje kuralı); sokak, tempo ve çöp adam türü esinlenmedir. Kan ve silah konmadı.
- Kelime Canavarı cümle kurdurur; bu oyun tarifi anlayıp doğru kişiyi seçtirir.
- Durumlar Kelime Canavarı ile paylaşıldı (`arena`): duraklatma, süre ve sonuç ekranı yeniden yazılmadı.
- Rakip gövdeleri donuk renkli: "a red hat" tarifinde kırmızı gövde şaşırtmasın.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/sokak.js` | yeni | oyunun tamamı |
| `js/game.js` | `startSokak`, `endSokak`, `arena`, `arenaYeniden` | açma, sonuç |
| `js/ui.js`, `index.html` | `map-sokak`, `rules-sokak`, `showFightIntro`, `showGameOver` | düğme, anlatım, metin; "Kelime Canavarı ile dövüş" düğmesi "Kelime Canavarı" oldu (üç düğme sığsın) |
| `tests/` | `sokakTests`, `sokak...` sahneleri | yeni |

## Davranış kuralları
`docs/SOKAK-KAHRAMANI.md`

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ. Basit oyuncu 1. kısmı 31 saniyede bitirdi. Görüntüler 960x540 ve 640x320. Gerçek telefonda denenmedi.

## Açık kalanlar
- Kullanıcı 1. kısmı deneyecek; beğenirse 2-4. kısımlar, kayıt ve rapor, sonra yenilikler kutusu ve yayın.
