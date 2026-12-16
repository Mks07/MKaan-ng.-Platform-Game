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
Food and Drinks (g4food). Ünite başına 2 bölüm (1-20) ve ünite 1-5'e birer "⭐ Zor" bölüm (Z1-Z5, id 21-25): 25 bölüm
`js/grades.js` içinde üretilir, haritalar 5. sınıfınkilerin genişletilmiş kopyasıdır. Zor bölüm kendi ünitesinin içeriğini sorar.
Haritadaki sıra ve kilit: `docs/OYUN-AKISI.md`, "Harita ve kilit".
`data/words4.js` temada ayrıca `tips` taşır: `{ en, ceviri, tr }` (İngilizce cümle, Türkçesi, açıklama). Kelimede `resimYok: true`:
emojisi tek başına anlaşılmaz ya da ünitedeki başka kelimeyle karışır (ör. lunch / dinner); resim sorusunda sorulmaz.

4. sınıfta soru sayıları 5. sınıf değerlerinden alınmaz; `buildLevels4` normal bölümlere haritadaki sıraya (p = 0..24) göre
doğrusal eğriyle (`lerp`) yazar, azalmaz. Zor bölüm kendinden sonraki normal bölümün değerlerinden biraz zordur (`wordCount` +1,
`fillCount` +1 en çok 4, `buildCount` +1 en çok 3, `buildDistractors` ve `mixed` aynı). `wordCount`, ilk aşama bölgesindeki balon
sayısının 1 eksiğini geçmez (en az bir yanlış seçenek kalsın). `mixed` sıra 13'ten (10. bölüm) başlar.
Soru türleri (`turler`): p 0'da `tr2en` ve `resim`, p 1'den `dinle`, p 13'ten `en2tr` de. `harfCount` (Harfleri topla): p 0-1'de 0, p 2-13'te 1, sonra 2.
Nasıl sorulduğu: `docs/OYUN-AKISI.md`, "Üç aşama".
Süre, can, ateş, canavar hızı, manzara, müzik: `docs/HARITA-VE-FIZIK.md`.
Değerlerin kendisi `buildLevels4` içindedir; uçları `zorluk` test satırı gösterir (`tests/CLAUDE.md`).


### Konuşma soruları (`data/konusma4.js`)

`KONUSMA_4 = { uniteId: [soru] }`; 10 ünitenin hepsinde en az 4 soru (şu an 48). Sorular ünitenin dil işlevlerinden ve örnek
kalıplarından (2018 programı, 4. sınıf) alınır. Soru: `{ q, tr, x?, xTr?, ok, xAny, say, wrong }`.

| Alan | Anlamı |
|---|---|
| `q` | soru; `{x}` yuvası olabilir |
| `tr` | sorunun Türkçesi; `{x}` varsa `xTr`'deki aynı sıradaki metin **olduğu gibi** konur (Türkçe ek uyumu için bazen tam söz öbeği) |
| `x`, `xTr` | yuva değerleri ve Türkçeleri (aynı sırada). Saatler yazıyla ("seven o'clock") |
| `ok` | kabul kalıpları: küçük harf, noktalamasız, kısaltmalar açık (`i am`, `cannot`, `do not`, `it is`); `{x}` olabilir |
| `xAny` | `true`: `ok` içindeki `{x}` yerine listedeki her değer kabul (açık uçlu soru); `false`: yalnız soruda seçilen |
| `say` | örnek doğru cevaplar (ipucunda okunur, dinleyerek seçmede hepsi doğru seçenek). Evet/hayır sorusunda ikisi de |
| `wrong` | çeldiriciler, en az 3; o soruya hiçbir zaman doğru olmayan başka kalıp |

- Her `say` cevabı kendi kalıbına uymalı, hiçbir `wrong` uymamalı; yuvanın tek başına söylenmesi cevap değildir (`talkTests` denetler).
- Öğrenci adı ve özel ad yok (ülke adları hariç). Türkiye ile ilgili soru ve cevap konmaz (`data/CLAUDE.md`): programdaki
  "Where are you from?" / "What is your nationality?" yerine "Is he from {x}?" ve "Is he {x}?" vardır.
- Kullanım ve eşleştirme kuralları: `docs/KONUSMA.md`.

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
| `...ogrenci.Öğretmen` (iki sınıfın öneki) | Öğretmen girişinin cihazdaki kaydı |
| `kelimeKosusu.sound` | `"0"` / `"1"`, ortak |
| `kelimeKosusu.music` | `"0"` / `"1"`, ortak (`js/music.js` yazar) |
| `kelimeKosusu.touchButtons` | `"0"` / `"1"`, ortak (`js/game.js` yazar) |
| `kelimeKosusu.yenilik.` + sınıf + `.` + ad | öğrencinin (ya da Öğretmen'in) gördüğü son yenilik id'si (`js/game.js` yazar) |

Kayıt: `{ unlocked, stars, best, sound, tries, falls, plays, wins, mistakes, lastPlayed, lastLogin, epoch, dev, say, konus, canavar, sokak, kardes, gun, yanlis, dolap, devam }`
(`stars`, `best`, `tries`, `falls`, `say`, `konus` bölüm id'sine göre; 4. sınıfın zor bölümleri 21-25;
`say` telaffuz, `konus` konuşma sonucu: 2 söyleyerek / konuşarak, 1 dinleyerek; `falls` çukura düşme sayısı; tarihler ISO metni; `gun`: `{ tarih: "YYYY-AA-GG", dev: { cihaz: saniye } }` günlük oyun süresi).

- Anahtar listedeki özgün yazımdır: **listede ad yazımı değişirse eski kayıt görünmez olur.**
- `sanitize` tanımadığı alanı atar. `sound` öğrenci kaydından değil ortak anahtardan okunur.
- `setLevelResult` en iyi yıldız ve puanı tutar, sonraki bölümü açar (`unlockTo`: zor bölüm kuralı, `docs/OYUN-AKISI.md`).
  `unlocked` bir sayıdır ve normal bölüm id'sini gösterir; zor bölüm onu `unlockTo`'ya taşır (22-26'ya değil).
- `setFight` Kelime Canavarı seviyesinin yıldızını `canavar` alanına yazar (seviye 1-10), en iyisi kalır. Bölüm yıldızına ve Dolabım'a sayılmaz.
- `setSokak` Sokak Kahramanı'nda bitirilen kısmı (`k` 0-4) ve yıldızı (`y` 0-3) `sokak` alanına yazar, en iyisi kalır. Raporda "🥋 3/4" ya da "🥋 4/4 · ★ 2"; CSV'de iki sütun.
- `setKardes` Kayıp Kardeş bölümünün yıldızını (1-3) `kardes` alanına yazar: `{ "bölüm 1-6": yıldız }`, en iyisi kalır; bölüm 1-6 ve yıldız 1-3 dışı yok sayılır.
  Alanı olmayan eski kayıt boş `{}` alır. Bölüm yıldızına ve Dolabım'a sayılmaz. Raporda "Kayıp Kardeş" sütunu `🏰 n/6 · ★ y` (n yıldızlı bölüm sayısı, y toplam yıldız) ya da `—`;
  CSV'de "Kayıp Kardeş (bölüm)" ve "Kayıp Kardeş (yıldız)" (Sokak Kahramanı sütunlarından sonra). Oyun: `docs/KAYIP-KARDES.md`.
- `setTalk` konuşma sonucunu yazar, en iyisi kalır. Alanı olmayan eski kayıt boş `konus` alır.
- `recordAttempt` bitirince ve kaybedince çağrılır; haritaya çıkmak ya da yeniden başlatmak deneme sayılmaz.
  Denemedeki düşme sayısını cihaz sayacına bölüm başına ekler (`dev[cihaz].falls`).
- `yanlis`: yanlış yapılan kelimeler, `en` -> `{ n: toplam yanlış, k: 1 tekrar bekliyor / 0 doğru bildi, lv: bölüm id, t: ISO }`.
  En çok 30 kelime (`MAX_WORDS`); fazlasında önce tekrar bekleyenler, sonra yeni tarihliler kalır. Kayıt sınıfa göre ayrı olduğu
  için liste de sınıfa göredir. `wrongWord`, `rightWord`, `reviewWords`; oyundaki kullanımı `docs/OYUN-AKISI.md`. Alanı olmayan
  eski kayıt boş liste alır.
- `dolap`: 4. sınıfta takılan kıyafet ve hayvan, `{ s: { yuva: eşya id }, t: son değişiklik (ISO) | null }`; hiç seçilmediyse `{ s: {}, t: null }`.
  Yalnız seçim yazılır; açık eşyalar yıldızdan hesaplanır (`docs/KIYAFET-VE-HAYVAN.md`). `setDolap` bütün seçimi yazar.
  `sanitize` tanımadığı eşyayı ve yanlış yuvayı atar (`ESYA`); tarihi ya da seçimi bozuksa alanı boşaltır. Alanı olmayan eski kayıt boş `dolap` alır.
  Raporda ve CSV'de yoktur. Sıfırlama seçimi de siler.
- `devam`: 4. sınıfta yarım kalan bölümler, bölüm id -> `{ p: biten aşama 1-3 | 0 silindi, e: yanlış, r: e'nin rapora yazılmış kısmı, s: puan,
  z: kalan saniye, t: ISO }`. `setDevam(id, veri)` verilen alanları yazar, `null` siler (`p: 0` kalır); `getDevam(id)` yarım kalanı ya da `null` verir.
  Oyundaki kullanımı `docs/OYUN-AKISI.md`, "Kaldığı yerden devam". Raporda ve CSV'de yoktur. Alanı olmayan eski kayıt boş alır.
- Kayıt önce tarayıcıda tutulur; sitede veritabanıyla eşitlenir (`docs/ORTAK-KAYIT.md`).

**Tema değişikliğinin etkisi:** kayıt bölüm id'siyle tutulur; bir bölümün teması değişince eski yıldız o id'de kalır.

## Rapor

`showReport` (`js/game.js`) her sınıfın öğrencileri için `SaveData.loadUser` okur (liste boşsa bu cihazda kaydı
olanlar); `UI.showReport` sınıf sekmelerini, `renderReport` tabloyu kurar, `summarize` toplar. Satırda "Düşme" (toplam) ve "Zorlandığı kelimeler" (`hardWords`:
`yanlis` içinden en çok yanlış yapılan 5 kelime, "kelime (n)", tekrar bekleyen 🔁) sütunları; bölüm hücresinde düşme varsa `↓n` (`.lv-fall`).
CSV ayrıca "Düşme", "Zorlandığı kelimeler" ve bölüm başına "Bn düşme" sütunlarını taşır. CSV iki sınıfı birlikte içerir.
4. sınıf sekmesinde "Telaffuz" (🎤 söyleyerek · 🎧 dinleyerek) ve "Konuşma" (🗣 konuşarak · 👂 dinleyerek; `summarize` içinde `talked`,
`listened`) sütunları vardır; CSV'de "Telaffuz (söyledi)", "Telaffuz (dinledi)", "Konuşma (konuştu)", "Konuşma (dinledi)".
Bölüm sütunları haritadaki sıradadır ve bölümün etiketini (`label`) taşır: zor bölüm "Z1" ünitesinin yanında (sarı başlık `.lv-hard`).
CSV'de bölüm sütunları en çok bölümü olan sınıfın sırasıyla "B1 yıldız" .. "BZ1 yıldız" .. "B20 yıldız", sonra öbür sınıfta olup
bunda olmayan etiketler; hücre satırın sınıfında aynı etiketli bölümden gelir, yoksa boştur (5. sınıf satırlarında BZ1-BZ5 ve B17-B20 boş).
Hücrenin açık / kilitli görünümü `Grades.isOpen` ile hesaplanır.
Öneriler sekmesi (`renderFeedback`): sunucudaki öneriler; CSV'ye girmez.
Listede olmayan öğrencinin satırında "Sil" vardır (`removeUser`). `downloadCSV`: `;` ayraç, UTF-8 BOM (Türkçe Excel). Sıfırlama: satır butonu, onay, `SaveData.resetUser`.
