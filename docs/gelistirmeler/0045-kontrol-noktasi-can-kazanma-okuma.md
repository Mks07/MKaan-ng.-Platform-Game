# 0045 - Kontrol noktası, art arda doğruyla can, okuma desteği

- Tarih: 2026-12-07
- Durum: Tamamlandı
- Yedek: yok (geri dönüş noktası commit 8b43889)

## İstek
0043 sonrası sunulan önerilerden 1 (kontrol noktası bayrağı), 3 (can kazanma) ve 6 (okuma desteği).
Öneri 2 ve 5: [0044](0044-yanlis-kelime-tekrar-dusme-raporu.md).

## Neden böyle yapıldı
- Kontrol noktası haritaya karo olarak yazılmaz; `Stages.findCheckpoints` son haritada her aşamanın ortasına en yakın,
  düz ve güvenli zemin sütununu bulur. Böylece 36 bölümün elle çizilmiş haritası değişmedi. Gökyüzü ve `=` sayılmaz.
- Bayrak `world.spawn`'ı yalnız ileri taşır. `safePos` zaten `x < spawn.x` kaydı reddettiği için kontrol noktası çukur dönüşünün alt sınırı olur.
- Bayrak özgün (direk, fener, çatal flama); Türk bayrağına benzemez.
- Can kazanma: art arda `STREAK_LIFE` (5) doğru `markRight` → +1 can, tavan `lives0(level)`. Dolu canda seri yalnız sıfırlanır.
  Bonus, sarmaşık, telaffuz ve dövüş seriye girmez.
- Okuma: cevabı ele vermeyen metin okunur (Bul'da Türkçe, Find'da İngilizce, boşlukta "..." ile cümle, cümle kurmada Türkçe).
  Telaffuzda önce normal sonra yavaş okuma; mikrofon okuma bitmeden açılmaz (`speakSeq` bitiş geri çağrısı, zaman aşımı korumalı).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/stages.js` | `Stages.findCheckpoints` | Yeni global |
| `js/entities.js` | `fromLevel`, `updateCheckpoints`, `checkpointSpawn`, `drawCheckpoints` | Kontrol noktası |
| `js/game.js` | `phaseDone`, `updatePlaying`, `streakLife`, `markRight`, `markWrong` | Spawn yalnız ileri, ses, seri |
| `js/game.js` | `speechSay`, `askSpeech`, `speechHear`, `onSpeechSlow`, `speechListen`, `pushHUD` | Okuma desteği |
| `js/audio.js` | `canSpeak`, `speak`, `speakSeq` | Sıralı okuma, bitiş geri çağrısı |
| `js/ui.js` | `renderTarget`, `showSpeech` | 🔊 dokunulabilir hedef, 🐢 düğmesi |
| `js/config.js` | `STREAK_LIFE` | |
| `index.html`, `css/style.css` | `#speech-slow`, `.hud-target.speakable` | |
| `tests/test.js`, `tests/degerlendir.pl` | `checkpointTests`, `streakTests`, `readTests` | |

## Davranış kuralları
- Kontrol noktası gökyüzüne, kırılır tuğlaya, dikene, kapıya, sarmaşığa yakın konmaz.
- `#hud` `pointer-events: none` kalır; yalnız `.hud-target.speakable` `auto` alır.
- Okunan hedef metni cevabı vermez.

## Tuzaklar
- Testte çukur dönüşü denetlenirken `w.checkpoints = []` gerekir, yoksa bayrak alt sınırı `geri=` değerini değiştirir.
- Ana menü arka plan dünyasında da kontrol noktaları çizilir (zararsız).

## Test sonucu
`bash tests/calistir.sh test` iki kez arka arkaya: SONUÇ: GEÇTİ (`kontrol noktasi`, `can kazanma`, `okuma destegi`).
`bash tests/calistir.sh ses`: SONUÇ: GEÇTİ.
Geliştirme sırasında bir kez `oyna B15` cümle aşamasında kaldı; sonraki dört çalıştırmada çıkmadı (rastgele balon yerleşimi şüphesi).
Sınanmayan: gerçek telefonda dokunma ve speechSynthesis bitiş olayı.

## Güncellenen belgeler
`CONTRACT.md`, `docs/HARITA-VE-FIZIK.md`, `docs/OYUN-AKISI.md`, `docs/TELAFFUZ.md`, `docs/SES-VE-MUZIK.md`, `css/CLAUDE.md`, `tests/CLAUDE.md`, `README.txt`.

## Açık kalanlar
- Telaffuz doğruları seriye girsin mi (`speechNext` içine `streakLife()`)?
- `oyna B15` kararsızlığı tekrar ederse incelenmeli.
