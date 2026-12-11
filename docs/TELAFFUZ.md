# Telaffuz aşaması (4. sınıf)

Kod: `js/telaffuz.js` (tanıma ve karşılaştırma), `js/game.js` (kurallar), `UI.showSpeech` (ekran).

## Açma

`CONFIG.SPEECH_STAGE` herkese açar (şu an açık). `false` iken adrese `?telaffuz=1` eklenince yalnız o sayfada açılır (deneme).

## Akış

Cümle kurma bitince `openFlag` -> `startSpeech`: 1,2 sn sonra, oyuncu yere basınca `speech` durumu ve kart açılır.
Süre durur. Bütün kelimeler doğru söylenince konuşma aşaması açılır (`openTalk`; `docs/KONUSMA.md`); o yoksa
(`talkOn` false) `closeCardAndUnlock` kartı kapatıp `unlockSchool` ile okulu açar. Bildirim konuşma varken
"🎤 Sırada Müzeyyen Hoca ile telaffuz, sonra konuşma!" der.

- Kart açılınca ve sıradaki kelimede hoca kelimeyi önce normal (0,9), sonra yavaş (0,6) okur (`speechSay`, `Sound.speakSeq`).
  🔊 Dinle normal, 🐢 Yavaş dinle yavaş okur. Okuma bitmeden mikrofon açılmaz: okurken 🎤'ye basılırsa düğme
  "⏳ Hoca okuyor…" olur (`micWait`), okuma bitince dinleme kendiliğinden başlar. Ses kapalıysa okuma yoktur, 🎤 hemen dinler.
- Kelime sayısı `level.speechCount` (`buildLevels4`): haritadaki 1. bölümde 2, her bölümde 1 fazla, en çok 10
  (sıra p için `min(10, p + 2)`; zor bölümler de sıraya girer, 9. sıradan sonrası 10). Alan yoksa eski kural: 1-10. bölüm 2, sonrası 3.
  Ünitede uygun kelime azsa o kadar sorulur. Önce o bölümde sorulan kelimeler, sonra ünitenin öbür kelimeleri.
  Orta ve son bölümlerde aşama belirgin biçimde uzar (10 kelime).
- `eligible`: kısa, özel ad ya da sık karışan kelimeler (`CONFUSING`) sorulmaz. Her ünitede en az 4 uygun kelime kalmalıdır.
- Yanlışta can, puan, yıldız değişmez; hoca yavaşça tekrar okur, duyulan metin gösterilir. 5 yanlışta kelime değişir.
- Sessizlik, ağ hatası ve izin sorunu yanlış sayılmaz.
- Doğru: `POINTS_CORRECT` puan.

## Mikrofon kullanılamıyorsa

Tarayıcı desteklemiyorsa, izin yoksa, iki ağ hatasında ya da 6 sessiz denemede "Dinleyerek devam et" sunulur:
hoca okur, 4 seçenekten doğrusu bulunur. Bu geçiş kayda 1, söyleyerek geçiş 2 yazılır (`kayit.say`).
Raporda 🎤 söylenen, 🎧 dinlenerek geçilen bölüm sayısıdır.

## Karşılaştırma (`match`)

Konuşma aşamasının cümle karşılaştırması (`matchSentence`) ayrıdır: `docs/KONUSMA.md`.
Tarayıcının en çok 5 tahmininden biri hedefi içeriyorsa doğrudur: büyük/küçük harf, noktalama, boşluk, çoğul -s, rakam (30)
ve yazım farkları (color / colour) yok sayılır. Hedeften 4 kelimeden uzun konuşma sayılmaz. Telaffuz puanı verilmez.

## Gizlilik ve sınırlar

- Mikrofon yalnız 🎤 butonuyla açılır; oyun ses almaz ve saklamaz. Tarayıcı sesi kendi sunucusunda yazıya çevirebilir.
- HTTPS ve internet gerekir. Chrome ve Edge en iyisidir; iPhone ve uygulama içi tarayıcılar sorunlu olabilir.

## Test

`speechTests` sahte tanıyıcı ve sahte `speechSynthesis` kullanır; `readTests` okuma desteğini sınar (`okuma destegi` satırı). Gerçek mikrofon ve gerçek tanıma yalnız elle denenir.
