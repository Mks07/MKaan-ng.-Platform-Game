# Kelime Koşusu

5. ve 4. sınıf İngilizce dersi için 2D platform oyunu. Saf HTML/CSS/JS ve canvas; derleme adımı yok.
`index.html` çift tıklanarak (`file://`) açılır. 5. sınıf: 8 tema, 16 bölüm; 4. sınıf: 10 ünite, 25 bölüm (20 + ünite 1-5'e birer zor bölüm). Her bölüm 3 aşamadır
(Kelime Eşleştirme, Boşluk Doldurma, Cümle Kurma) ve okula girilerek biter.
4. sınıfta haritadan ayrıca üç oyun açılır: Kelime Canavarı (10 seviye), Sokak Kahramanı (4 kısım), Kayıp Kardeş (6 bölüm).

Bu dosya giriş kapısıdır. Sistemi anlamak için önce buradan ilgili belgeye git; kodu ancak
belge yetmediğinde tara. Belge ile kod çelişirse kod doğrudur; belgeyi aynı işte düzelt.

## Zorunlu süreç

**Başlamadan önce**
1. Aşağıdaki okuma haritasından işe uyan belgeyi oku. Dokunacağın klasörün `CLAUDE.md` dosyasını da
   elle oku: oturum `css/` gibi bir alt klasörden açıldıysa kardeş klasörlerinki kendiliğinden yüklenmeyebilir.
2. `docs/gelistirmeler/README.md` indeksine bak; aynı konuda eski kayıt varsa oku.
3. Büyük işten önce proje klasörünü yanına
   `ingilizce-platform-oyunu-yedek-YYYYMMDD-HHMMSS` adıyla kopyala.

**İş bitince (kod, veri biçimi ya da davranış değiştiyse atlanamaz)**
1. `bash tests/calistir.sh test` çalıştır ve **çıktıyı oku** (nasıl okunacağı: `tests/CLAUDE.md`).
   Görünüm değiştiyse `shot-...` görüntüsüne de bak.
2. `docs/gelistirmeler/SABLON.md` dosyasını kopyalayıp `docs/gelistirmeler/NNNN-kisa-ad.md` oluştur
   (NNNN = son numara + 1).
3. İndekse satır ekle: `docs/gelistirmeler/README.md`.
4. Etkilenen belgeyi güncelle: `docs/`, `CONTRACT.md` (imza/veri şekli), klasör `CLAUDE.md`,
   öğretmeni ilgilendiriyorsa `README.txt`.
5. Yeni modül ya da sistem eklediysen `docs/` altında yeni konu MD'si aç, aşağıdaki haritaya ve
   dosya tablosuna ekle.
6. Yazdığın MD'lerde öğrenci adı ve şifre olmadığını denetle.
7. Değişiklik öğrencinin gördüğü bir şeyse kullanıcıya **"Bu güncelleme öğrencilere bilgi kutusunda gösterilsin mi?"** diye sor
   (önerdiğin kısa metinle). Evet derse `data/yenilikler.js` başına yeni satır ekle (`docs/OYUN-AKISI.md`, "Yenilikler kutusu").

Yalnız yazım düzeltmesi ya da tek kelimelik içerik düzeltmesi kayıt gerektirmez.
Toplu içerik değişikliği tek kayıttır.

## Okuma haritası

| İş | Oku | Kod |
|---|---|---|
| Genel yapı, yükleme, globaller | `docs/MIMARI.md` | `index.html`, `js/` |
| Fonksiyon imzası, veri şekli | `CONTRACT.md` | `js/` |
| Giriş, ekran, aşama, can, puan, yıldız, HUD, girdi, ses, yenilikler kutusu | `docs/OYUN-AKISI.md` | `js/game.js`, `js/ui.js`, `js/engine.js`, `js/audio.js` |
| Müzik, ses efekti | `docs/SES-VE-MUZIK.md` | `js/audio.js`, `js/music.js` |
| Harita, karo, fizik, kamera, canavar, okul, bayrak | `docs/HARITA-VE-FIZIK.md` | `js/levels.js`, `js/stages.js`, `js/sky.js`, `js/entities.js`, `js/school.js` |
| Kelime, cümle, müfredat, kayıt, rapor | `docs/ICERIK-VE-KAYIT.md` | `data/`, `js/storage.js`, `js/ui.js` |
| Görünüm, düzen, yatay ekran | `css/CLAUDE.md` | `css/style.css`, `js/ekran.js` |
| 4. sınıf, Müzeyyen Hoca | `docs/OYUN-AKISI.md`, `docs/ICERIK-VE-KAYIT.md` | `js/grades.js`, `js/teacher.js`, `data/*4.js` |
| Ortak kayıt, veritabanı, sunucu | `docs/ORTAK-KAYIT.md` | `api/kayit.js`, `js/birlestir.js`, `js/bulut.js` |
| Telaffuz aşaması, mikrofon | `docs/TELAFFUZ.md` | `js/telaffuz.js`, `js/game.js` |
| Konuşma aşaması, canavar soru-cevap | `docs/KONUSMA.md` | `js/game.js`, `js/telaffuz.js`, `data/konusma4.js` |
| Sarmaşık | `docs/SARMASIK.md` | `js/vine.js`, `js/game.js` |
| Kelime Canavarı dövüşü (4. sınıf) | `docs/KELIME-CANAVARI.md` | `js/fight.js`, `js/game.js` |
| Sokak Kahramanı (4. sınıf) | `docs/SOKAK-KAHRAMANI.md` | `js/sokak.js`, `js/hareket.js`, `js/game.js` |
| Kayıp Kardeş: katlı harita, gizlilik, büyü, sandık soruları, patron (4. sınıf) | `docs/KAYIP-KARDES.md` | `js/kardes.js`, `js/kardes-harita.js`, `js/kardes-soru.js`, `js/game.js` |
| Arka plan sahnesi, ateş atan canavar (4. sınıf) | `docs/ARKAPLAN-VE-ATES.md` | `js/arkaplan.js`, `js/ates.js`, `js/grades.js` |
| Görsel efekt, karakter canlandırması, bölüm sonu kutlaması (4. sınıf) | `docs/EFEKTLER.md` | `js/efekt.js`, `js/entities.js`, `js/ui.js` |
| Kıyafet, evcil hayvan, hayvanın yardımı, Dolabım (4. sınıf) | `docs/KIYAFET-VE-HAYVAN.md` | `js/kiyafet.js`, `js/hayvan.js`, `js/entities.js`, `js/game.js`, `js/ui.js` |
| Test, ekran görüntüsü | `tests/CLAUDE.md` | `tests/` |
| Bir şey neden böyle? | `docs/gelistirmeler/README.md` | - |
| Öğretmene anlatım | `README.txt` | - |

## Dosyalar

| Dosya | Sorumluluk |
|---|---|
| `index.html` | Canvas, HUD, ekran bölümleri, betik sırası |
| `css/style.css` | Bütün stiller |
| `js/config.js` | Ortak sabitler (`CONFIG`) |
| `js/levels.js` | 16 bölümün elle çizilmiş 15 satırlık haritası |
| `js/stages.js` | Haritayı 3 aşamalı yapar, balonları düzeltir |
| `js/sky.js` | Gökyüzü katmanı, kırılır tuğlalar, okul alanı |
| `js/grades.js` | Sınıf seçimi (`Grades`), 4. sınıf bölümleri |
| `js/birlestir.js` | Kayıt biçimi ve birleştirme (`Birlestir`); sunucuyla ortak |
| `js/storage.js` | Kayıt (`SaveData`) |
| `js/bulut.js` | Ortak kayıt istemcisi (`Bulut`) |
| `api/kayit.js` | Ortak kayıt sunucusu (Vercel Function) |
| `js/audio.js` | Ses ve sesli okuma (`Sound`) |
| `js/music.js` | Arka plan müziği (`Music`) |
| `js/ekran.js` | Yatay görünüm ve ekran boyutu (`Ekran`) |
| `js/engine.js` | Döngü, canvas boyutu, girdi (`Engine`, `Input`) |
| `js/entities.js` | Varlıklar, dünya, çarpışma, çizim (`Entities`, `World`) |
| `js/school.js` | Okul binası ve Türk bayrağı |
| `js/teacher.js` | Müzeyyen Hoca (4. sınıf) |
| `js/arkaplan.js` | 4. sınıf bölüm manzaraları (`Arkaplan`) |
| `js/ates.js` | 4. sınıf ateş atan canavarlar (`Ates`) |
| `js/vine.js` | Sarmaşık: tuğla, tırmanma, tepe alanı |
| `js/efekt.js` | 4. sınıf hava, cevap ve bölüm sonu efektleri (`Efekt`) |
| `js/kiyafet.js` | 4. sınıf kıyafet kataloğu, açılması, seçimi ve çizimi (`Kiyafet`) |
| `js/hayvan.js` | 4. sınıf evcil hayvanı: takip, tepki, yardım (`Hayvan`) |
| `js/telaffuz.js` | Ses tanıma ile telaffuz (`Telaffuz`) |
| `js/fight.js` | Kelime Canavarı: 10 seviyeli çöp adam dövüşü (`Fight`) |
| `js/sokak.js` | Sokak Kahramanı: sokak, park, market, patron (`Sokak`) |
| `js/hareket.js` | Sokak Kahramanı'nın dövüş hareketleri ve eklemli iskeleti (`Hareket`); iki sınıf oyununda aynı dosya |
| `js/kardes-harita.js` | Kayıp Kardeş: 6 bölümün 10 satırlık haritası ve denetimi (`KARDES_HARITA`, `KardesHarita`) |
| `js/kardes-soru.js` | Kayıp Kardeş: soru üretimi ve canvas kartları (`KardesSoru`) |
| `js/kardes.js` | Kayıp Kardeş: kurallar, fizik, düşman, patron, çizim, HUD (`Kardes`) |
| `js/ui.js` | DOM ekranları, HUD, rapor (`UI`) |
| `js/game.js` | Durum makinesi ve oyun kuralları (`Game`) |
| `data/words.js`, `data/sentences.js` | 5. sınıf içeriği |
| `data/words4.js`, `data/sentences4.js` | 4. sınıf içeriği ve ipuçları |
| `data/konusma4.js` | 4. sınıf konuşma aşamasının soruları (`KONUSMA_4`) |
| `data/yenilikler.js` | Öğrencilere bölüme girince gösterilen yenilikler (`YENILIKLER`) |
| `data/students.js`, `data/students4.js`, `data/names.js`, `data/avatars.js`, `data/avatars5.js`, `data/genders.js` | **Gizli**: gerçek öğrenci adları |
| `tests/calistir.sh`, `tests/test.js`, `tests/sunucu.js`, `tests/ses.js`, `tests/degerlendir.pl` | Başsız Edge testi ve ekran görüntüsü |

## Değişmez kurallar

- ES module, `import`, `fetch`, CDN, dış yazı tipi, hazır görsel ya da ses dosyası **yok**.
  Tek istisna: `js/bulut.js` içindeki `/api/kayit` isteği. Oyun o istek olmadan da (`file://`) çalışır.
- Betik sırası korunur. Yeni betik: `index.html` + `CONTRACT.md` + gerekiyorsa `js/game.js` içindeki `REQUIRED`.
- `Storage` ve `Audio` global adı olarak kullanılmaz (tarayıcının yerleşik adları).
- Tema id'leri ve sırası ancak `data/words.js`, `data/sentences.js`, `js/levels.js` birlikte değişirse değişir.
- Gökyüzü isteğe bağlıdır: zorunlu hiçbir şey (balon, kapı, bayrak) gökyüzüne konmaz.
- Gökyüzü yolu yalnız `-` karosuyla kurulur; bütün tuğlalar kırılsa bile bölüm geçilebilmelidir.
- Balonun dayanağı kırılır tuğla (`=`) olamaz.
- Karakterler özgündür; var olan hiçbir oyunun karakterine benzemez.
- Okul adı ve Türk bayrağı oranları değiştirilmez.
- Arayüz metinleri ve belgeler Türkçe, dosyalar UTF-8.

## Gizlilik

- Öğretmen şifresi hiçbir dosyaya yazılmaz; yalnız Vercel ortam değişkenindedir (`docs/ORTAK-KAYIT.md`).
- Hiçbir MD'ye ya da `README.txt`'ye öğrenci adı ya da şifre yazma. Yalnız veri biçimini anlat.
- Gizli veri dosyalarını iş gerektirmedikçe okuma; okursan içeriğini ekrana ve belgeye taşıma.
- Oyun içi ekran görüntülerinde canavar etiketleri ad gösterir: projeye ya da belgeye koyma.

## Belge kuralları

- Her bilginin tek evi var: imza `CONTRACT.md`, davranış `docs/`, klasör tuzağı klasör `CLAUDE.md`,
  gerekçe ve tarih `docs/gelistirmeler/`. Başka yerde yalnız bağlantı ver.
- `docs/` şimdiki durumu anlatır. `docs/gelistirmeler/` tarihçedir: eskiyen kayıt silinmez,
  "Yerine geçen: NNNN" notu alır.
- Satır numarası yazma; fonksiyon adı yaz. Fizik sabitlerinin değeri yalnız `docs/HARITA-VE-FIZIK.md` tablosundadır.
