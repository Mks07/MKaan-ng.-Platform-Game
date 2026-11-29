# 0009 - Vercel yayın hazırlığı

- Tarih: 2026-11-29
- Durum: Kısmen (yayın, kullanıcının Vercel hesabından başlatılır)
- Yedek: yok

## İstek
Oyunu Vercel ile yayına al.

## Neden böyle yapıldı
Derleme yok: statik site. Depo Vercel'e bağlanınca `main` dalına her push yeniden yayınlar.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `.vercelignore` | tümü | belgeler, testler ve örnek veriler siteye çıkmaz |
| `vercel.json` | `headers` | arama motoruna kapalı (`noindex`); eski sürüm önbellekte kalmaz |

## Davranış kuralları
Vercel ayarı: Framework "Other", Build Command ve Output Directory boş, Root Directory `./`.

## Tuzaklar
- Yayındaki site `data/` dosyalarını herkese gösterir (öğrenci adları, öğretmen şifresi); `noindex` erişimi engellemez.
- Kayıtlar tarayıcıda, adrese bağlıdır: `file://` ile kazanılan yıldızlar sitede görünmez.

## Test sonucu
Oyun kodu değişmedi. `index.html` bağlantılarının büyük/küçük harfi depodaki dosyalarla aynı.

## Güncellenen belgeler
Yok.

## Açık kalanlar
Vercel'de içe aktarma ve yayın adresinin denenmesi.
