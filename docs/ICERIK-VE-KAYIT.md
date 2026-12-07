# İçerik ve kayıt

İçerik düzenlerken uyulacak kısa kurallar: `data/CLAUDE.md`. Sorular oyunda nasıl kullanılır: `docs/OYUN-AKISI.md`.

## Müfredat

Kaynaklar:
- MEB, *The English Language Curriculum (Years 2-8)*, 2025; 5. sınıf A2.1, s. 409-560:
  https://tymm.meb.gov.tr/assets/pdf/ingilizce-dersi-2-8.pdf
- MEB, *Student's Book Year 5* (2026-2027).

| Sıra | id | Tema (İngilizce) | Bölümler |
|---|---|---|---|
| 1 | school | School Life | 1-2 |
| 2 | classroom | Classroom Life | 3-4 |
| 3 | personal | Personal Life | 5-6 |
| 4 | family | Family Life | 7-8 |
| 5 | neighbourhood | Life in the Neighbourhood & City | 9-10 |
| 6 | world | Life in the World (yiyecek) | 11-12 |
| 7 | nature | Life in Nature | 13-14 |
| 8 | universe | Life in the Universe & Future | 15-16 |

Türkçe tema adları `data/words.js` içindeki `title` alanındadır. Yazım: Türkiye.

### 4. sınıf

Kaynaklar:
- MEB, *İngilizce Dersi Öğretim Programı (2-8)*, TTK 19.01.2018/15, 4. sınıf: s. 39-48 (https://mufredat.meb.gov.tr/).
- Neden bu program: TEGM, 2026-2027 taslak çerçeve planlar, "4.Sınıf" sayfası (0012).

Üniteler (id): Classroom Rules (g4rules), Nationality (g4nation), Cartoon Characters (g4heroes), Free Time (g4free),
My Day (g4day), Fun with Science (g4science), Jobs (g4jobs), My Clothes (g4clothes), My Friends (g4friends),
Food and Drinks (g4food). Ünite başına 2 bölüm; 20 bölüm `js/grades.js` içinde üretilir, haritalar 5. sınıfınkilerin genişletilmiş kopyasıdır.
`data/words4.js` temada ayrıca `tips` taşır: `{ en, ceviri, tr }` (İngilizce cümle, Türkçesi, açıklama).

4. sınıfta soru sayıları 5. sınıf değerlerinden alınmaz; `buildLevels4` 1. bölümden 20. bölüme doğrusal eğriyle (`lerp`)
yazar, azalmaz. `wordCount`, ilk aşama bölgesindeki balon sayısının 1 eksiğini geçmez (en az bir yanlış seçenek kalsın).
Süre, ateş, canavar hızı, manzara, müzik: `docs/HARITA-VE-FIZIK.md`.

| Bölüm | `wordCount` | `fillCount` | `buildCount` | `buildDistractors` | `mixed` |
|---|---|---|---|---|---|
| 1-2 | 4 | 2 | 1 | 0 | hayır |
| 3-5 | 5 | 2 | 1 | 0 | hayır |
| 6 | 5 | 3 | 2 | 1 | hayır |
| 7-9 | 6 | 3 | 2 | 1 | hayır |
| 10 | 6 | 3 | 2 | 1 | evet |
| 11-14 | 7 | 3 | 2 | 1 | evet |
| 15 | 8 | 3 | 2 | 1 | evet |
| 16-18 | 8 | 4 | 3 | 2 | evet |
| 19-20 | 9 | 4 | 3 | 2 | evet |

## THEMES (`data/words.js`)

`{ id, title, titleEn, color, words: [{ en, tr, emoji? }] }`. Temada 20 kelime; `en` en çok 12, `tr` en çok 14 karakter,
`en` ile `tr` farklı. `uniqueWords` tema içinde yinelenen `en` ya da `tr` değerini atar.

## SENTENCES (`data/sentences.js`)

```
temaId: { fill: [{ s: "... ___ ...", a: "en değeri", tr }], build: [{ en, tr }] }
```

Temada 6 `fill`, 6 `build`.
- `fill`: cevap o temada olmalı ve aynı temanın diğer kelimelerinden hiçbiri doğru sayılamamalı
  (çeldiriciler aynı temadan gelir).
- `build`: tek doğru sıra; yinelenen kelime yok; en çok 6 kelime önerilir.
- Cevabı temada olmayan ya da kelimesi yinelenen soru hata vermez, oyunda sessizce elenir; `tests` içindeki `contentTests` yakalar.

## LEVELS (`js/levels.js`)

Ham alanlar: `id`, `themeId`, `name`, `wordCount`, `distractors` (okunmaz), `mixed`, `timeLimit`, `map` (15 satır).

| Bölüm | `wordCount` | `mixed` | Ham süre (okunmaz) |
|---|---|---|---|
| 1-3 | 4 | hayır | yok |
| 4-6 | 5 | hayır | yok |
| 7-8 | 6 | hayır | 180 sn |
| 9-10 | 6 | evet | 180 sn |
| 11-14 | 7 | evet | 150 sn |
| 15-16 | 8 | evet | 120 sn |

Oyundaki süre `js/stages.js`'ten gelir: bütün bölümlerde `LEVEL_TIME` (`docs/HARITA-VE-FIZIK.md`).

Çalışma anında eklenen alanlar: `docs/HARITA-VE-FIZIK.md`.

## Gizli veri (yalnız biçim)

| Dosya | Biçim |
|---|---|
| `data/students.js` | `STUDENTS`: ad dizisi |
| `data/students4.js` | `STUDENTS_4`: ad dizisi (hepsi rakamsa numarayla giriş; boşsa serbest), `STUDENT_GENDERS_4`, `ENEMY_NAMES_4` (listeden türetilir) |
| `data/names.js` | `ENEMY_NAMES`: canavar adı dizisi (canavar sayısını belirler) |
| `data/genders.js` | `STUDENT_GENDERS`: ad -> `"kiz"` / `"erkek"`; yazılmayan nötr insan avatarı alır (`makeAvatar`) |
| `data/avatars.js` | `AVATARS`: ad -> `{ skin, skinShade, hair, beard, eyes, shirt, pants, shoes }` renkleri |
| `data/avatars5.js` | `AVATARS_5`: 5. sınıf piksel avatarları, ad -> `{ colors, pixels }` (24 satır x 18 harf, nokta saydam). Adı bulunan 5. sınıf öğrencisinde `AVATARS` ve `STUDENT_GENDERS` yerine bu kullanılır; 4. sınıfta kullanılmaz |

## Kayıt (`js/storage.js`)

| localStorage anahtarı | İçerik |
|---|---|
| `kelimeKosusu.v2.ogrenci.` + ad | 5. sınıf öğrencisinin kaydı (JSON) |
| `kelimeKosusu.v2.sinif4.ogrenci.` + ad | 4. sınıf öğrencisinin kaydı |
| `kelimeKosusu.v2.misafir` | giriş yokken kullanılan kayıt |
| `kelimeKosusu.cihaz` | tarayıcının rastgele kodu (`dev` anahtarı) |
| `kelimeKosusu.bulut.bekleyen` | sunucuya gönderilemeyen kayıtlar |
| `kelimeKosusu.bulut.oneriler` | gönderilemeyen öneriler |
| `kelimeKosusu.v2.ogrenci.Müzeyyen Hoca` (ya da `sinif4`) | Müzeyyen Hoca'nın cihazdaki kaydı |
| `kelimeKosusu.sound` | `"0"` / `"1"`, ortak |
| `kelimeKosusu.music` | `"0"` / `"1"`, ortak (`js/music.js` yazar) |
| `kelimeKosusu.touchButtons` | `"0"` / `"1"`, ortak (`js/game.js` yazar) |
| `kelimeKosusu.yenilik.` + sınıf + `.` + ad | öğrencinin (ya da Müzeyyen Hoca'nın) gördüğü son yenilik id'si (`js/game.js` yazar) |

Kayıt: `{ unlocked, stars, best, sound, tries, falls, plays, wins, mistakes, lastPlayed, lastLogin, epoch, dev, say, gun, yanlis }`
(`stars`, `best`, `tries`, `falls` bölüm id'sine göre; `falls` çukura düşme sayısı; tarihler ISO metni; `gun`: `{ tarih: "YYYY-AA-GG", dev: { cihaz: saniye } }` günlük oyun süresi).

- Anahtar listedeki özgün yazımdır: **listede ad yazımı değişirse eski kayıt görünmez olur.**
- `sanitize` tanımadığı alanı atar. `sound` öğrenci kaydından değil ortak anahtardan okunur.
- `setLevelResult` en iyi yıldız ve puanı tutar, sonraki bölümü açar.
- `recordAttempt` bitirince ve kaybedince çağrılır; haritaya çıkmak ya da yeniden başlatmak deneme sayılmaz.
  Denemedeki düşme sayısını cihaz sayacına bölüm başına ekler (`dev[cihaz].falls`).
- `yanlis`: yanlış yapılan kelimeler, `en` -> `{ n: toplam yanlış, k: 1 tekrar bekliyor / 0 doğru bildi, lv: bölüm id, t: ISO }`.
  En çok 30 kelime (`MAX_WORDS`); fazlasında önce tekrar bekleyenler, sonra yeni tarihliler kalır. Kayıt sınıfa göre ayrı olduğu
  için liste de sınıfa göredir. `wrongWord`, `rightWord`, `reviewWords`; oyundaki kullanımı `docs/OYUN-AKISI.md`. Alanı olmayan
  eski kayıt boş liste alır.
- Kayıt önce tarayıcıda tutulur; sitede veritabanıyla eşitlenir (`docs/ORTAK-KAYIT.md`).

**Tema değişikliğinin etkisi:** kayıt bölüm id'siyle tutulur; bir bölümün teması değişince eski yıldız o id'de kalır.

## Rapor

`showReport` (`js/game.js`) her sınıfın öğrencileri için `SaveData.loadUser` okur (liste boşsa bu cihazda kaydı
olanlar); `UI.showReport` sınıf sekmelerini, `renderReport` tabloyu kurar, `summarize` toplar. Satırda "Düşme" (toplam) ve "Zorlandığı kelimeler" (`hardWords`:
`yanlis` içinden en çok yanlış yapılan 5 kelime, "kelime (n)", tekrar bekleyen 🔁) sütunları; bölüm hücresinde düşme varsa `↓n` (`.lv-fall`).
CSV ayrıca "Düşme", "Zorlandığı kelimeler" ve bölüm başına "Bn düşme" sütunlarını taşır. CSV iki sınıfı birlikte içerir.
Öneriler sekmesi (`renderFeedback`): sunucudaki öneriler; CSV'ye girmez.
Listede olmayan öğrencinin satırında "Sil" vardır (`removeUser`). `downloadCSV`: `;` ayraç, UTF-8 BOM (Türkçe Excel). Sıfırlama: satır butonu, onay, `SaveData.resetUser`.
