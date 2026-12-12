# data/ - içerik kuralları

Biçim ve müfredat ayrıntısı: `docs/ICERIK-VE-KAYIT.md`.

## Gizli dosyalar

`students.js`, `students4.js`, `names.js`, `avatars.js`, `avatars5.js`, `genders.js` gerçek öğrenci adları içerir.
İş gerektirmedikçe okuma; içeriğini ekrana, belgeye ya da kayda yazma.
Aynı sınıfta iki öğrencinin adı aynı yazılmaz (tek öğrenci sayılır); ikinci ad ya da harf ekle.
Kullanıcı kararıyla depoya girerler (0008); boş hâlleri `*.ornek.js` dosyalarıdır.

## words.js

- 8 tema, sabit id ve sıra: school, classroom, personal, family, neighbourhood, world, nature, universe.
- Her temada 20 kelime. `en` en çok 12, `tr` en çok 14 karakter; `en` ile `tr` aynı olamaz; `emoji` isteğe bağlı.
- `en` küçük harf (özel ad hariç). Tema içinde `en` ya da `tr` tekrarı yok (`uniqueWords` tekrarı sessizce atar).
- Ülke bayrağı emojisi kullanma: Windows'ta harf olarak görünür.
- Türkiye ile ilgili kelime ve cümle konmaz (öğretmen isteği, 0007); başka ülke kullan.

## words4.js, sentences4.js (4. sınıf)

- 10 ünite, 20'şer kelime; aynı kurallar geçerlidir. Her ünitede en az 3 `tips`: `en` (İngilizce cümle), `ceviri` (onun Türkçesi),
  `tr` (kısa açıklama); üçü de zorunludur (`teacherTests` denetler). Program 2018'dir; neden: 0012.
- Emoji resim sorusunda tek başına sorulur: anlaşılmıyorsa ya da ünitedeki başka kelimeyle karışıyorsa `resimYok: true` ekle.

## konusma4.js (4. sınıf, konuşma aşaması)

- Ünite başına en az 4 soru. Biçim: `docs/ICERIK-VE-KAYIT.md`, "Konuşma soruları".
- `ok` kalıpları küçük harf, noktalamasız, kısaltmalar açık yazılır; her `say` kalıba uymalı, `wrong` uymamalı (`talkTests` denetler).
- `xTr`, `tr` içindeki `{x}`'e olduğu gibi konur: Türkçe ek uyumunu `xTr` taşır.
- Burada da Türkiye ile ilgili soru ya da cevap yok.

## sentences.js

- Anahtar tema id'sidir. Temada 6 `fill`, 6 `build`.
- `fill`: `s` içinde tam bir `___`; `a` aynı temadaki bir `en` ile birebir aynı olmalı, yoksa soru **sessizce elenir**.
  Aynı temanın başka hiçbir kelimesi boşlukta doğru sayılamamalı: balonlarda o kelimeler çeldirici olur.
- `build`: tek doğru kelime sırası olmalı. Aynı kelime iki kez geçerse cümle **sessizce elenir**
  (karşılaştırma büyük/küçük harf duyarlı). En çok 6 kelime önerilir; balon sayısına sığmayan cümle de elenir.
- Sondaki `.` `?` `!` otomatik ayrılır. Ortadaki virgül kelimeye yapışık kalır; kullanma.

## Değişiklikten sonra

`bash tests/calistir.sh test`. Test uyumsuz soruyu bildirir; tek doğru cevap elle denetlenir.
Tema id'si değişirse `js/levels.js` içindeki `themeId` de değişir.
