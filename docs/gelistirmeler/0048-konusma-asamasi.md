# 0048 - Konuşma aşaması (4. sınıf): canavar sorar, öğrenci cümleyle cevap verir

- Tarih: 2026-12-11
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261211-220520

## İstek
Ünitenin temel cümle yapılarıyla küçük bir canavar sesli ve yazılı soru sorsun (ör. "Can you swim?"), öğrenci sesli cümleyle
cevap versin ("Yes, I can."). Kullanıcı kararları: aşama telaffuzdan hemen sonra, okul ondan sonra açılır; soru sayısı bölümden bölüme
1 → 3 artar; sonuç kaydedilip raporda gösterilir; dinleyerek seçmede evet/hayır sorularında iki doğru cevap da kabul edilir.

## Neden böyle yapıldı
- Telaffuzun altyapısı (`Telaffuz.listen`, sahte tanıyıcıyla test, "Dinleyerek devam et" yolu, `say` kaydı) yeniden kullanıldı;
  yalnız cümle karşılaştırması (`matchSentence`) yeni. Tek kelime eşleştirmesi (`match`) cümleye yetmezdi.
- Karşılaştırma kalıp listesiyle: kalıp sözcükleri sırayla geçmeli, en çok 3 fazla sözcük, fazla sözcük `not` olamaz. Serbest benzerlik
  ölçüsü (harf uzaklığı) "Yes, I can" / "No, I can't" gibi zıt cevapları ayırt edemediği için elendi.
- İçerik ayrı dosyada (`data/konusma4.js`): öğretmen tek dosyadan gözden geçirebilsin; programın (2018) 4. sınıf dil işlevleri ve
  örnek kalıplarından 10 ünite, 48 soru. Proje kuralı (Türkiye ile ilgili içerik yok, 0007) gereği "Where are you from?" ve
  "What is your nationality?" yerine "Is he from {x}?" ve "Is he {x}?" kondu.
- Yanlışta ceza yok (can, puan, hata): konuşma pratiği cesaretlendirilsin; telaffuzla aynı yaklaşım.
- Kayıt ayrı alan (`konus`): telaffuz sonucundan ayrı raporlansın. `birlestir.js` hem sitede hem sunucuda kullanıldığı için
  `api/kayit.js` değişmedi.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/konusma4.js` | `KONUSMA_4` | yeni: 10 ünite, 48 soru `{ q, tr, x?, xTr?, ok, xAny, say, wrong }` |
| `index.html` | betik sırası, `#screen-talk` | `data/konusma4.js` (`data/sentences4.js`'ten sonra); konuşma kartı, satır içi SVG canavar |
| `js/telaffuz.js` | `sentenceTokens`, `normalize`, `inOrder`, `sameWord`, `matchSentence`, `fill` | cümle karşılaştırma, kısaltma / rakam / o'clock, a → an |
| `js/game.js` | `talkOn`, `makeTalk`, `openTalk`, `renderTalk`, `talkSay`, `askTalk`, `talkRight`, `talkAdvance`, `updateTalk`, `talkListen`, `talkResult`, `talkFallback`, `talkPick`, `talkHear`, `talkSayOption`, `closeCardAndUnlock` | durum `talk`, `run.talk`; `TALK_SWAP` 4, `TALK_NEXT` 1,2 sn; günlük süre, müzik, çizim, sekme gizleme, HUD aşama yazısı |
| `js/ui.js` | `showTalk`, `summarize`, `renderReport`, `downloadCSV` | konuşma ekranı ve handler'ları; rapor "Konuşma" sütunu, CSV iki sütun |
| `js/storage.js` | `setTalk` | yeni |
| `js/birlestir.js` | `defaults`, `sanitize`, `merge` | `konus` alanı (0-2, bölüm 1-40, en büyük) |
| `css/style.css` | Konuşma bölümü (dosya sonu) | kart, canavar ifadeleri ve animasyon, seçenekler, telefon boyutları |
| `tests/test.js`, `tests/degerlendir.pl` | `talkTests`, `talkServerTest`, `speechTests`, shot `talk` / `talklisten` | `konusma *` satırları; telaffuz akışı artık konuşmaya geçer |

## Davranış kuralları
- Konuşma doğru tamamlanmadan okul açılmaz (telaffuz gibi); mikrofonsuz öğrenci dinleyerek geçebilmelidir.
- Konuşma yanlışı can, puan, yıldız ve `errors`'u etkilemez; seriye (`streakLife`) girmez.
- `KONUSMA_4` yoksa ya da ünitede geçerli soru yoksa aşama sessizce atlanır.
- Her `say` cevabı kendi kalıbına uymalı, hiçbir `wrong` uymamalıdır (test denetler).

## Tuzaklar
- Site ve sunucu birlikte yayımlanmalı: eski `api/kayit.js` (eski `birlestir.js`) `konus` alanını `sanitize` ile düşürür.
- Telaffuz stillerini (`.speech-msg`, `.speech-offer`, `.speech-note`) değiştirmek konuşma kartını da değiştirir.
- `xTr` Türkçe cümleye olduğu gibi konur; ek uyumu içerikte çözülür.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (2026-12-11; `konusma icerik: ok unite=10 soru=48`, `konusma eslesme`, `konusma normal`,
`konusma akis`, `konusma kayit`, `konusma sunucu`). `bash tests/calistir.sh ses`: GEÇTİ (2026-12-11).
Görüntü: `shot4-1-talk`, `shot4-17-talklisten`. Gerçek mikrofon ve gerçek tanıma sınanmadı (yalnız elle denenir).

## Güncellenen belgeler
`docs/KONUSMA.md` (yeni), `CONTRACT.md`, `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/TELAFFUZ.md`, `docs/ICERIK-VE-KAYIT.md`,
`docs/ORTAK-KAYIT.md`, `docs/SES-VE-MUZIK.md`, `css/CLAUDE.md`, `data/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`,
`CLAUDE.md` (okuma haritası ve dosya tablosu).

## Açık kalanlar
- Gerçek mikrofonla telefonda ve akıllı tahtada elle denenmeli.
- Açık uçlu sorularda (ör. "Where is the cup?") doğru yer ekranda görünmediği için birkaç cevap kabul ediliyor; öğretmen içeriği
  gözden geçirmeli.
