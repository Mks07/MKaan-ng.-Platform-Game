# Telaffuz aşaması (4. sınıf)

Kod: `js/telaffuz.js` (tanıma ve karşılaştırma), `js/game.js` (kurallar), `UI.showSpeech` (ekran).

## Açma

`CONFIG.SPEECH_STAGE` herkese açar (şu an açık). `false` iken adrese `?telaffuz=1` eklenince yalnız o sayfada açılır (deneme).

## Akış

Cümle kurma bitince `openFlag` -> `startSpeech`: 1,2 sn sonra, oyuncu yere basınca `speech` durumu ve kart açılır.
Süre durur. Bütün kelimeler doğru söylenince `unlockSchool` okulu açar.

- Kelime sayısı: 1-10. bölüm 2, sonrası 3. Önce o bölümde sorulan kelimeler, sonra ünitenin öbür kelimeleri.
- `eligible`: kısa, özel ad ya da sık karışan kelimeler (`CONFUSING`) sorulmaz. Her ünitede en az 4 uygun kelime kalmalıdır.
- Yanlışta can, puan, yıldız değişmez; hoca yavaşça tekrar okur, duyulan metin gösterilir. 5 yanlışta kelime değişir.
- Sessizlik, ağ hatası ve izin sorunu yanlış sayılmaz.
- Doğru: `POINTS_CORRECT` puan.

## Mikrofon kullanılamıyorsa

Tarayıcı desteklemiyorsa, izin yoksa, iki ağ hatasında ya da 6 sessiz denemede "Dinleyerek devam et" sunulur:
hoca okur, 4 seçenekten doğrusu bulunur. Bu geçiş kayda 1, söyleyerek geçiş 2 yazılır (`kayit.say`).
Raporda 🎤 söylenen, 🎧 dinlenerek geçilen bölüm sayısıdır.

## Karşılaştırma (`match`)

Tarayıcının en çok 5 tahmininden biri hedefi içeriyorsa doğrudur: büyük/küçük harf, noktalama, boşluk, çoğul -s, rakam (30)
ve yazım farkları (color / colour) yok sayılır. Hedeften 4 kelimeden uzun konuşma sayılmaz. Telaffuz puanı verilmez.

## Gizlilik ve sınırlar

- Mikrofon yalnız 🎤 butonuyla açılır; oyun ses almaz ve saklamaz. Tarayıcı sesi kendi sunucusunda yazıya çevirebilir.
- HTTPS ve internet gerekir. Chrome ve Edge en iyisidir; iPhone ve uygulama içi tarayıcılar sorunlu olabilir.

## Test

`speechTests` sahte tanıyıcı kullanır. Gerçek mikrofon ve gerçek tanıma yalnız elle denenir.
