# 0012 - 4. sınıf oyunu, Müzeyyen Hoca, yatay ekran, iki sınıflı rapor

- Tarih: 2026-11-30
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261130-201348

## İstek
Öğretmen şifresi değişsin, büyük/küçük harf fark etmesin. Oyun telefonda doğrudan yatay olsun. Öğrenci girişinde
"5. Sınıf" yazsın; güncel MEB müfredatına göre 4. sınıf oyunu ve girişi eklensin. Öğretmen iki sınıfı da görsün.
4. sınıf oyununda Müzeyyen Hoca (uzun boylu, beyaz önlüklü, başörtülü, orta yaşlı kadın) olsun; dokununca kelimelerle
ilgili ipucu ve İngilizce bilgi çıksın.

## Neden böyle yapıldı
- **Müfredat:** TEGM duyurusuna göre 2026-2027'de Maarif Modeli 1-3 ve 5-7. sınıflarda uygulanır. Aynı duyurudaki çerçeve
  yıllık planın "4.Sınıf" sayfası 2018 programına (TTK 19.01.2018/15) bağlıdır. Bu yüzden TYMM'nin 4. sınıf temaları değil,
  2018 programının 10 ünitesi kullanıldı. 4. sınıf TYMM'ye geçince `words4.js` ve `sentences4.js` yeniden yazılmalıdır.
- **Tek motor:** `Grades.set`, `THEMES`, `SENTENCES`, `LEVELS` globallerini değiştirir; oyun kodu ikiye bölünmedi.
  4. sınıf haritaları 5. sınıfınkilerdir (10 ünite x 2 = 20 bölüm; 17-20, 13-16'nın haritaları).
- **Açık giriş:** 4. sınıf listesi verilmediği için liste boşken her ad girebilir; liste doldurulunca yalnız listedekiler.
- **Canavar adları:** 4. sınıfta öğrenci adı değil uydurma adlar kullanılır.
- **Yatay ekran:** yatay kilit iPhone'da ve bazı uygulama içi tarayıcılarda olmadığından yedek olarak `.app` döndürülür.
  Klavye döndürülemediği için giriş ekranları döndürülmez. Container query yerine değişken + sınıf: eski tahtalarda da çalışır.
- **Kart:** sürekli açılıp oyunu bölmesin diye aynı soruda yalnız yanında durunca ya da üstüne dokununca yeniden açılır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/words4.js`, `data/sentences4.js`, `data/students4.js` | yeni | 4. sınıf içeriği, `clue`, `tips`, liste |
| `data/students.js` | `ADMIN_PASSWORD` | yeni şifre |
| `js/grades.js` | yeni | `Grades` |
| `js/teacher.js` | yeni | `Teacher`, `placeTeachers`, `drawTeacherPortrait` |
| `js/ekran.js` | yeni | `Ekran` |
| `js/storage.js` | `setUser`, `loadUser`, `resetUser`, `removeUser`, `listUsers` | sınıf parametresi; 5. sınıf anahtarı aynı |
| `js/game.js` | giriş, rapor, `openTeacher`, `closeTeacher`, `teacherCard`, `checkTeachers`, `tapTeacher` | `teacher` durumu |
| `js/ui.js` | `showLogin`, `showReport`, `renderReport`, `downloadCSV`, `showTeacher` | sınıf sekmeleri, kart |
| `js/engine.js` | `applySize`, `toLogical` | `Ekran` boyutu |
| `css/style.css` | hepsi | vw/vh yerine `--vw`/`--vh`; media query yerine `html` sınıfları |
| `tests/` | `gradeTests`, `teacherTests`, `screenTests` | yeni denetimler |

## Davranış kuralları
- Kart can, puan ve yıldızı değiştirmez; açıkken süre durur. İpucu cevabı doğrudan söylemez.
- `css/style.css` içinde vw / vh / boyut media query'si kullanılmaz.
- 5. sınıf kayıt anahtarı değişmez.

## Tuzaklar
- `clue` kelimenin kendisini içermemeli (test denetler).
- `THEMES`, `LEVELS`, `SENTENCES` sınıfa göre değişir; başka modülde yüklenirken kopyalanmamalı.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (16 + 20 bölüm baştan sona). Görüntüler: masaüstü, 740x360, 844x390, dik 500x900.
Sınanmayan: gerçek Android/iPhone'da yatay kilit, döndürülmüş ekranda parmakla kaydırma, sesin kulakla dinlenmesi.

## Güncellenen belgeler
Kök, `js/`, `data/`, `css/`, `tests/` `CLAUDE.md`; `CONTRACT.md`; `docs/MIMARI.md`, `OYUN-AKISI.md`, `ICERIK-VE-KAYIT.md`; `README.txt`

## Açık kalanlar
- 4. sınıf öğrenci listesi (`data/students4.js`).
- Kayıtlar cihaza özeldir: öğretmen başka telefondaki öğrenciyi göremez.
