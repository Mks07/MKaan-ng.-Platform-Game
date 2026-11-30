# Ortak kayıt (veritabanı)

İlerleme bütün cihazlardan internetteki tek kayda toplanır. Kod: `js/birlestir.js`, `js/bulut.js`, `api/kayit.js`.
Kayıt biçimi: `docs/ICERIK-VE-KAYIT.md`.

## Akış

```
oyun -> SaveData (cihaz, her zaman önce) -> Bulut.sync -> POST /api/kayit -> Upstash Redis
öğretmen girişi -> Bulut.report -> bütün kayıtlar -> cihazdakiyle birleşip raporda görünür
```

- Eşitleme: öğrenci girişinde ve her deneme bitiminde (`syncNow`). Gönderilemeyen kayıt
  `kelimeKosusu.bulut.bekleyen` içinde bekler; sayfa açılınca ya da internet gelince `flush` gönderir.
- `file://` ile açılınca kapalıdır. Veritabanı bağlı değilse sunucu 503 döner, oyun yalnız cihazda kaydeder.
- Projede ağ isteği yalnız `js/bulut.js` içindedir.

## Birleştirme kuralları (`Birlestir.merge`)

- Yıldız, puan, açılan bölüm: büyük olan. Tarih: sonraki olan.
- Deneme, başarı, yanlış: cihaz başına sayaç (`dev`); aynı kayıt iki kez gelse de şişmez, cihazlar toplanır.
- Sıfırlama `epoch` artırır; büyük epoch küçüğü geçersiz kılar (eski cihaz kaydı geri gelmez).
  Epoch'u yalnız öğretmen artırabilir (`limitEpoch`).

## Güvenlik ve gizlilik

- Öğrencinin kodu `idFor`: sınıf + adın özeti. Ad veritabanına yazılmaz. Özet gizli değildir: adı bilen kodu hesaplar.
- Sunucu yalnız `data/students.js` ve `data/students4.js` içindeki öğrencileri kabul eder.
- Toplu sıfırlama (`resetAll`): listedeki herkesin epoch'u artar, liste dışı kayıtlar silinir. Raporda iki onay ister.
- Rapor açılınca 0013 döneminin numara kayıtları (1-13) silinir; liste dışı başka kayıt silinmez.
- PIN yoktur: başkasının adıyla girilebilir, sahte ilerleme eklenebilir; ama var olan ilerleme silinemez.
- Rapor ve sıfırlama öğretmen şifresi ister; IP başına 10 dakikada 10 yanlış deneme.
- Şifre yalnız Vercel ortam değişkeni `TEACHER_PASSWORD`'dedir; depoda ve sitede bulunmaz. Tanımlı değilse öğretmen işlemleri 503
  (`sifre-tanimsiz`) döner, öğrenci eşitlemesi sürer. İnternetsiz rapor yoktur.

## Kurulum (Vercel)

1. Proje > Storage > Upstash Redis (Marketplace) > ücretsiz plan > projeye bağla. Ortam değişkenleri kendiliğinden gelir
   (`..._REST_API_URL` ve `..._REST_API_TOKEN`, ya da `..._REDIS_REST_URL` ve `..._REDIS_REST_TOKEN`).
2. Zorunlu: Settings > Environment Variables > `TEACHER_PASSWORD` (Production, Sensitive; en çok 40 karakter, uzun ve tahmin edilemez).
3. Yeniden yayınla (push ya da Redeploy).

Redis anahtarları: `kk:kayit` (hash: kod -> JSON), `kk:yanlis:<ip>` (yanlış şifre sayacı, 10 dk).

## Test

`tests/sunucu.js` gerçek `api/kayit.js`'i bellekte sahte Redis ile çalıştırır (`cloudTests`).
Gerçek Vercel ve Upstash sınanmaz; yayından sonra elle denenir.
