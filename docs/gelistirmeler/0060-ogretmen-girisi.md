# 0060 - "Öğretmen" adıyla şifreli oyun girişi

- Tarih: 2026-12-14
- Durum: Tamamlandı (canlı sitede `OGRETMEN_PASSWORD` tanımlanınca çalışır)
- Yedek: `ingilizce-platform-oyunu-yedek-20261214-211700`

## İstek
Bütün sınıflarda "Öğretmen" adıyla şifreli giriş olsun; can sınırsız, bütün bölümler ve eşyalar açık olsun. Müzeyyen Hoca girişi silinsin.

## Neden böyle yapıldı
Müzeyyen Hoca girişinin yolu kullanıldı, adı ve canı değişti. Bulutta ipucu veren Müzeyyen Hoca karakteri durur; yalnız girişi kalktı.
Şifre koda yazılmadı: sitenin kaynağında herkes görürdü. Sunucudaki `OGRETMEN_PASSWORD` ile denetlenir.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/birlestir.js` | `OGRETMEN_NAME`, `isOgretmen` | `HOCA_NAME`, `isHoca` yerine |
| `js/game.js` | `ogretmenLogin`, `enterOgretmen`, `lives0`, `gidenCan`, `kalanCan` | iki sınıfta giriş, can `Infinity` |
| `js/bulut.js`, `api/kayit.js` | `Bulut.ogretmen`, `op: "ogretmen"` | `op: "hoca"` ve `HOCA_PASSWORD` kalktı |
| `js/ui.js`, `js/fight.js`, `js/sokak.js` | can yazıları | sınırsız canda ∞ |
| `js/config.js` | `HOCA_LIVES` | silindi |

## Davranış kuralları
- Şifre hiçbir dosyaya yazılmaz. `OGRETMEN_PASSWORD`, raporu açan `TEACHER_PASSWORD` ile aynı olmamalıdır.
- Can ile hesap yapan yeni kod `Infinity` için `gidenCan` / `kalanCan` kullanır.

## Tuzaklar
Silinen girişin eski önerileri raporda adıyla görünsün diye `whoMap` içinde "Müzeyyen Hoca" durur.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (iki sınıfta giriş, 40 düşmede can gitmemesi, dövüş sonu yıldız ve puan). Canlı sunucuda denenmedi.

## Güncellenen belgeler
`CONTRACT.md`, `README.txt`, `docs/` (oyun akışı, ortak kayıt, içerik, dövüşler, kıyafet, ses), `js/CLAUDE.md`, `tests/CLAUDE.md`

## Açık kalanlar
- Vercel'de `OGRETMEN_PASSWORD` tanımlanacak; eski `HOCA_PASSWORD` silinebilir.
