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

| Bölüm | `wordCount` | `mixed` | Ham süre | Oyundaki süre |
|---|---|---|---|---|
| 1-3 | 4 | hayır | yok | yok |
| 4-6 | 5 | hayır | yok | yok |
| 7-8 | 6 | hayır | 180 sn | 540 sn |
| 9-10 | 6 | evet | 180 sn | 540 sn |
| 11-14 | 7 | evet | 150 sn | 450 sn |
| 15-16 | 8 | evet | 120 sn | 360 sn |

Çalışma anında eklenen alanlar: `docs/HARITA-VE-FIZIK.md`.

## Gizli veri (yalnız biçim)

| Dosya | Biçim |
|---|---|
| `data/students.js` | `STUDENTS`: ad dizisi; `ADMIN_PASSWORD`: metin |
| `data/names.js` | `ENEMY_NAMES`: canavar adı dizisi (canavar sayısını belirler) |
| `data/genders.js` | `STUDENT_GENDERS`: ad -> `"kiz"` / `"erkek"`; yazılmayan nötr insan avatarı alır (`makeAvatar`) |
| `data/avatars.js` | `AVATARS`: ad -> `{ skin, skinShade, hair, beard, eyes, shirt, pants, shoes }` renkleri |

## Kayıt (`js/storage.js`)

| localStorage anahtarı | İçerik |
|---|---|
| `kelimeKosusu.v2.ogrenci.` + ad | öğrencinin kaydı (JSON) |
| `kelimeKosusu.v2.misafir` | giriş yokken kullanılan kayıt |
| `kelimeKosusu.sound` | `"0"` / `"1"`, ortak |
| `kelimeKosusu.music` | `"0"` / `"1"`, ortak (`js/music.js` yazar) |
| `kelimeKosusu.touchButtons` | `"0"` / `"1"`, ortak (`js/game.js` yazar) |

Kayıt: `{ unlocked, stars, best, sound, tries, plays, wins, mistakes, lastPlayed, lastLogin }`
(`stars`, `best`, `tries` bölüm id'sine göre; tarihler ISO metni).

- Anahtar listedeki özgün yazımdır: **listede ad yazımı değişirse eski kayıt görünmez olur.**
- `sanitize` tanımadığı alanı atar. `sound` öğrenci kaydından değil ortak anahtardan okunur.
- `setLevelResult` en iyi yıldız ve puanı tutar, sonraki bölümü açar.
- `recordAttempt` bitirince ve kaybedince çağrılır; haritaya çıkmak ya da yeniden başlatmak deneme sayılmaz.
- Kayıt tarayıcıya ve bilgisayara özeldir.

**Tema değişikliğinin etkisi:** kayıt bölüm id'siyle tutulur; bir bölümün teması değişince eski yıldız o id'de kalır.

## Rapor

`showReport` (`js/game.js`) `STUDENTS` içindeki herkes için `SaveData.loadUser` okur; `UI.showReport` tabloyu kurar,
`summarize` toplar. `downloadCSV`: `;` ayraç, UTF-8 BOM (Türkçe Excel). Sıfırlama: satır butonu, onay, `SaveData.resetUser`.
