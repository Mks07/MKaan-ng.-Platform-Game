# 0029 - Hoca kartında Türkçe örnek cümle

- Tarih: 2026-12-02
- Durum: Tamamlandı
- Yedek: yok (önceki hâl git geçmişinde: b3c1036)

## İstek
Müzeyyen Hoca'ya dokununca açılan kartta, "English clue" kısmında ilgili kelimenin geçtiği Türkçe örnek cümle olsun
(yalnız 4. sınıf; 5. sınıfta Hoca yok).

## Neden böyle yapıldı
- Cümle veriye (`data/words4.js`, `ornek`) kelime başına yazıldı: 200 kelime, kısa ve 4. sınıf düzeyinde.
- Kelime (ekiyle birlikte) `[ ]` içinde işaretlidir. Aşama 1'de kelimenin Türkçesi sorulurken (`mixed` bölümlerde `en2tr`)
  cümle cevabı ele verirdi; o yönde işaretli kısım `____` olarak gösterilir.
- Aşama 3'te (cümle kurma) ve bütün sorular bitince örnek cümle gösterilmez: o anda tek bir kelime yoktur.
- Türkiye ile ilgili cümle konmadı (data kuralı, 0007).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/words4.js` | her kelime | `ornek` alanı |
| `js/game.js` | `ornekText`, `teacherCard` | `d.ornek`, gizleme |
| `js/ui.js` | `showTeacher` | `#teacher-clue-tr` satırı ("Örnek: ...") |
| `index.html` | `#screen-teacher` | `#teacher-clue-tr` |
| `css/style.css` | sondaki bölüm | örnek satırı; yatay telefonda kart sığsın diye ses butonu küçüldü |
| `tests/test.js`, `tests/degerlendir.pl` | `teacherTests` | her kelimede tek `[ ]`'li örnek; kartta görünme ve gizleme |

## Davranış kuralları
- Yeni 4. sınıf kelimesi `ornek` olmadan eklenemez (`teacherTests` hata verir).

## Tuzaklar
- `[ ]` dışında köşeli parantez kullanılmaz.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`ogretmen karti: ... ornek=true/____ temizler./Silgi temizler.`).
`shot4-1-card` 960x540 ve 740x360 boyutta bakıldı; telefonda Anladım butonu sığıyor.

## Güncellenen belgeler
`CONTRACT.md`, `README.txt`, `data/CLAUDE.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/OYUN-AKISI.md`.

## Açık kalanlar
- Cümleler elle yazıldı; öğretmenin gözden geçirmesi iyi olur.
