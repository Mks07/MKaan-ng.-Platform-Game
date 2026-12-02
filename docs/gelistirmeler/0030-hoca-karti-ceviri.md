# 0030 - Hoca kartında English clue kalktı, İngilizce bilgiye Türkçe çeviri

- Tarih: 2026-12-02
- Durum: Tamamlandı
- Yedek: yok (önceki hâl git geçmişinde: b2d0af7)

## İstek
4. sınıf Müzeyyen Hoca kartında "English clue" kısmı tamamen çıksın. "İngilizce bilgi" kısmındaki İngilizce cümlenin
hemen altına o cümlenin Türkçe çevirisi yazılsın.

## Neden böyle yapıldı
- "Tamamen" istendiği için yalnız kart bölümü değil, artık hiçbir yerde kullanılmayan veriler de silindi: kelimelerdeki
  `clue` (İngilizce ipucu) ve 0029'da eklenen `ornek` (Türkçe örnek cümle). Gerekirse git geçmişinden geri alınır.
- Var olan `tr` alanı çeviri değil, dil bilgisi açıklamasıdır; bu yüzden ayrı `ceviri` alanı eklendi ve açıklama korundu.
  Kartta sıra: İngilizce cümle, Türkçesi (yeşil), açıklama.
- Kart açılınca eskiden İngilizce ipucu sesli okunuyordu; artık İngilizce bilgi cümlesi okunur.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `data/words4.js` | kelimeler, `tips` | `clue` ve `ornek` silindi; 40 bilgiye `ceviri` |
| `js/game.js` | `teacherCard`, `openTeacher` | `clue` ve `ornekText` kalktı; açılışta bilgi cümlesi okunur |
| `js/ui.js` | `showTeacher` | `#teacher-tip-ceviri` |
| `index.html` | `#screen-teacher` | English clue bölümü silindi, `#teacher-tip-ceviri` eklendi |
| `css/style.css` | sondaki bölüm | `.teacher-ceviri` |
| `tests/test.js`, `tests/degerlendir.pl` | `teacherTests` | her bilgide `ceviri`; kartta çeviri cümlenin hemen altında, clue yok |

## Davranış kuralları
- 4. sınıfın her ünite bilgisinde `en`, `ceviri`, `tr` üçü de bulunur.

## Tuzaklar
- Yok.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (`ogretmen: ok ceviri=40`, `ogretmen karti: ... ceviri=true clue=false`).
`shot4-1-card` 960x540 ve 740x360 boyutta bakıldı.

## Güncellenen belgeler
`CONTRACT.md`, `README.txt`, `data/CLAUDE.md`, `docs/ICERIK-VE-KAYIT.md`, `docs/OYUN-AKISI.md`.

## Açık kalanlar
- Çeviriler elle yazıldı; öğretmenin gözden geçirmesi iyi olur.
