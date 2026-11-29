# 0006 - Test çıkış kodu, içerik denetimi ve örnek adların kaldırılması

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: yok (küçük değişiklik)

## İstek
0001, 0002 ve 0003'te açık kalanlardan ikisi: arayüz/yorumdaki örnek öğrenci adı; testin hatada da başarılı
koduyla bitmesi ve kelime-cümle uyuşmazlığını yakalamaması.

## Neden böyle yapıldı
Başarı koşulları tek yerde, makinece denetlensin: çıktıyı okumayı unutmak hatayı gizlemesin.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `tests/degerlendir.pl` | tümü (yeni) | çıktıyı değerlendirir, `SONUÇ: GEÇTİ` / `KALDI` yazar |
| `tests/calistir.sh` | `test`, `ses` | değerlendirmenin çıkış koduyla biter |
| `tests/test.js` | `contentTests` | words/sentences/levels uyumu |
| `index.html` | öğrenci giriş kutusu | örnek ad yerine "Adın" |
| `data/students.js` | yorum | örnek adlar çıkarıldı; liste ve şifre aynı |

## Davranış kuralları
Teste yeni denetim eklenince `degerlendir.pl` de güncellenir ve bilerek bozulmuş bir kopyada kaldığı görülür.

## Tuzaklar
Perl'de `need` `($$)` prototipi olmadan çağrılırsa başarısız regex boş liste döndürür ve denetim hep geçer (bu işte yaşandı).

## Test sonucu
`test` ve `ses`: GEÇTİ, çıkış 0. Bilerek bozulan kopyalar (eski `sentences.js`, kırılmayan tuğla, kilitsiz okul): KALDI, çıkış 1.
Boşlukların tek doğru cevaplı olması hâlâ elle denetlenir.

## Güncellenen belgeler
`tests/CLAUDE.md`, `docs/ICERIK-VE-KAYIT.md`, `CLAUDE.md`.

## Açık kalanlar
Yok.
