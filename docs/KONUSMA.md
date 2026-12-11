# Konuşma aşaması (4. sınıf)

Kod: `js/game.js` (kurallar: `talkOn`, `openTalk`, `askTalk`, `talkListen`, `talkResult`, `talkFallback`, `talkPick` ...),
`js/telaffuz.js` (`matchSentence`, `normalize`, `fill`), `UI.showTalk` (ekran `#screen-talk`), `data/konusma4.js` (`KONUSMA_4`).
İmzalar ve veri şekli: `CONTRACT.md`. Gerekçe: `docs/gelistirmeler/0048-konusma-asamasi.md`.

## Ne zaman

Telaffuz aşaması (`docs/TELAFFUZ.md`) bitince, okul açılmadan hemen önce. `talkOn`: telaffuz açık (`speechOn`), `UI.showTalk` ve
`Telaffuz.matchSentence` var, ünitenin `KONUSMA_4` listesinde geçerli soru (`q`, `ok`, `say` dolu) var. Değilse aşama atlanır
ve okul telaffuzdan sonra açılır. Bütün sorular bitince `closeCardAndUnlock` kartı kapatır, `unlockSchool` okulu açar.

## Akış

- Durum `talk`. Küçük mor canavar (satır içi SVG, `#talk-monster`) soruyu yazılı gösterir (`q` ve Türkçesi `tr`) ve sesli okur
  (`talkSay`, `Sound.speakSeq`, hız 0,9). Okurken ağzı oynar (`mood-talk`); doğru cevapta sevinir (`mood-happy`), yanlışta üzülür (`mood-sad`).
- Soru sayısı `level.talkCount` (haritadaki sıraya göre 1 → 2 → 3; `docs/HARITA-VE-FIZIK.md`); sorular ünitenin listesinden karışık seçilir,
  kalanlar yedektir (`spare`). `{x}` yuvalı soruda değer rastgele seçilir (`makeTalk`; gösterimde `Telaffuz.fill`, "a" → "an").
- 🎤 Cevap ver: okuma bitmeden mikrofon açılmaz; okurken basılırsa "⏳ Soruyu okuyor…" (`micWait`), okuma bitince dinler. 🔊 Tekrar dinle soruyu yeniden okur.
- Doğru: `POINTS_CORRECT` puan, `Sound.correct`, "Harika! 👏" ve duyulan cümle; `TALK_NEXT` (1,2 sn) sonra sıradaki soru (`updateTalk`).
- Yanlış: can, yıldız, `errors` değişmez; duyulan metin ve "Şöyle diyebilirsin: ..." ipucu (sırayla `say`'den) yazılır ve 0,8 hızla okunur.
  `TALK_SWAP` (4) yanlışta yedekte soru varsa başka soru gelir; yoksa soru geçilir.
- Sessizlik, ağ hatası, izin sorunu ve "aborted" yanlış sayılmaz (telaffuzdaki gibi).
- Bölüm süresi durur; günlük süre sayılır (`trackPlayTime`). Müzik susar (`syncMusic`). Duraklatma yoktur; çıkış "🗺 Harita"
  (bölüm yarıda kalır). Sekme gizlenirse dinleme kesilir (`Telaffuz.abort`).
- Konuşma seriye (`streakLife`) girmez.

## Mikrofon kullanılamıyorsa

Koşullar telaffuzla aynıdır: tarayıcı desteklemiyor, izin yok, iki ağ hatası ya da `SPEECH_SILENT` sessiz deneme; telaffuzda zaten
"Dinleyerek devam et" gerektiyse konuşma da hemen sunar. "🎧 Dinleyerek devam et" (`talkFallback`): 4 seçenek gösterilir
(`say`'in hepsi + `wrong`'dan çeldirici), her birinin yanında 🔊 seçeneği okur (`talkSayOption`). `say` içindeki her seçenek doğrudur:
evet/hayır sorularında hem evet hem hayır cevabı kabul edilir. Yanlış seçimde soru yeniden okunur.

## Kayıt ve rapor

Bütün sorular bitince (`run.talk.finished`) `winLevel` `SaveData.setTalk(id, 2)` (konuşarak) ya da `1` (dinleyerek; `skipped`) yazar;
en iyisi kalır (`kayit.konus`). Eşitleme: `docs/ORTAK-KAYIT.md`. Raporda "Konuşma" sütunu: 🗣 konuşarak, 👂 dinleyerek geçilen bölüm sayısı
(`docs/ICERIK-VE-KAYIT.md`).

## Karşılaştırma (`Telaffuz.matchSentence`)

Tarayıcının ilk 5 tahmininden biri bir kabul kalıbına (`ok`) uyarsa doğrudur. İki taraf da `sentenceTokens` ile sözcüklere ayrılır:
- küçük harf, noktalama atılır; kısaltmalar açılır (`I'm` → `i am`, `can't` / `can not` → `cannot`, `it's` → `it is` ...), `an` → `a`;
- rakamlar yazıya çevrilir (`7` → `seven`), `o'clock` ve `7:00` tek biçime iner (`oclock`); telaffuzdaki yazım farkları (`SPELLING`) da uygulanır.

Kalıbın sözcükleri duyulanda **sırayla** geçmelidir. Aradaki ve kenardaki fazla sözcük toplam en çok 3 olabilir; fazla sözcük `not`
olamaz ("yes i am not" kabul edilmez). 3+ harfli kökte -s farkı yok sayılır (work / works). Kalıpta `{x}` varsa: `xAny: false` iken
yalnız soruda seçilen değer, `xAny: true` iken (açık uçlu soru) listedeki her değer kabul edilir. Yalnız yuvanın söylenmesi ("japan")
kabul değildir; listede olmayan cevap kabul edilmez.

## İçerik (`data/konusma4.js`)

Biçim ve yazım kuralları: `docs/ICERIK-VE-KAYIT.md`, "Konuşma soruları".

## Test

`talkTests` (sahte tanıyıcı ve sahte `speechSynthesis`) ve `talkServerTest`: `konusma icerik`, `konusma eslesme`, `konusma normal`,
`konusma akis`, `konusma kayit`, `konusma sunucu` satırları (`tests/CLAUDE.md`). Görüntü: `shot4-1-talk`, `shot4-17-talklisten`.
Gerçek mikrofon ve gerçek tanıma yalnız elle denenir.

## Sınırlar

- Açık uçlu sorularda (ör. "Where is the cup?") doğru yer ekranda görünmez; birkaç makul cevap kabul edilir. İçerik öğretmen gözüyle
  gözden geçirilmelidir.
- Gizlilik ve tarayıcı koşulları telaffuzla aynıdır (`docs/TELAFFUZ.md`).
