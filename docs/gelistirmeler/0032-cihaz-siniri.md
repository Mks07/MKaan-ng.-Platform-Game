# 0032 - Öğrenci başına en çok 2 cihaz

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261205-113828

## İstek
Oyuncuların girdiği cihazlar görülsün; her öğrenci adını yazarak en fazla 2 farklı cihazdan oyuna girebilsin.

## Neden böyle yapıldı
- Cihaz kimliği olarak zaten var olan tarayıcı kodu (`kelimeKosusu.cihaz`, `SaveData.deviceId`) kullanıldı; ek izin ya da parmak izi yok.
- Denetim sunucudadır (`kk:cihaz`); cihazdaki denetim başka cihazı bilemez. Girişte `op: "giris"` sorulur,
  ayrıca `sync` de denetler: internetsiz girişle 3. cihazın ilerlemesi sunucuya taşınamaz.
- Sunucuya ulaşılamazsa giriş engellenmez: okul ağı kesik olabilir, oyun `file://` ile de çalışmalı.
- Öğretmen cihaz değiştiren öğrenci için raporda "Cihazları sil" kullanır; ilerleme silinmez. Sıfırlamalara bağlanmadı:
  dönem başı sıfırlama ile cihaz listesi ayrı kararlardır.
- Kodsuz `sync` kabul edilir: yayın öncesi açılmış sayfaların bekleyen kayıtları kaybolmasın.
- Sınır yayından sonra sıfırdan başlar: liste yeni anahtardadır (`kk:cihaz`), kayıtlardaki eski `dev` sayaçları
  sayılmaz. Her öğrencinin yayından sonraki ilk 2 cihazı yazılır (kullanıcı isteği).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `api/kayit.js` | `deviceOk`, `deviceList`, `cleanLabel`, `handle` | `giris`, `cihazSil`; `sync` cihaz denetimi; raporda `cihazlar`, `sinir` |
| `js/bulut.js` | `login`, `clearDevices`, `deviceLabel`, `sync` | Cihaz kodu ve etiketi gönderilir; 403 -> "cihaz" |
| `js/storage.js` | `SaveData.deviceId` | Dışa açıldı |
| `js/game.js` | `onStudentLogin`, `enterStudent`, `onClearDevices`, `showReport` | Girişte cihaz sorusu, uyarı (`DEVICE_MSG`), rapor satırına cihazlar |
| `js/ui.js` | `deviceCell`, rapor tıklaması | "Cihaz" sütunu, "Cihazları sil" onayı |
| `css/style.css` | `.r-dev` | Cihaz sütunu |
| `tests/test.js`, `tests/degerlendir.pl` | `deviceTests` | `cihaz sunucu`, `cihaz istemci` satırları |

## Davranış kuralları
- Sınır 2 (`MAX_DEVICES`, `api/kayit.js`). Bilinen cihaz her zaman girer.
- "Cihazları sil" ilerlemeye dokunmaz; sıfırlama cihaz listesine dokunmaz.
- Müzeyyen Hoca ve öğretmen sınırsızdır.

## Tuzaklar
- Aynı cihazda başka tarayıcı, gizli sekme ya da silinen tarayıcı verisi yeni cihazdır.
- Sınır güvenlik değildir: elle yazılmış istekle aşılabilir.

## Test sonucu
`bash tests/calistir.sh test` -> `SONUÇ: GEÇTİ`. Yeni satırlar: `cihaz sunucu` (sınır, 3. cihaz sync, bozuk kod,
rapor, şifreli silme), `cihaz istemci` (dolu adla giriş reddi, rapor sütunu, silince giriş). Rapor görüntüsü
(`shot4-1-report`) internetsiz hâli gösterir ("—"); dolu sütunun görünümü yalnız testle denetlendi.
Gerçek Vercel ve Upstash sınanmadı.

## Güncellenen belgeler
`docs/ORTAK-KAYIT.md`, `docs/OYUN-AKISI.md`, `CONTRACT.md`, `README.txt`, `tests/CLAUDE.md`.

## Açık kalanlar
- Aynı anda iki yeni cihazdan giriş sınırı bir kez aşabilir (oku-yaz atomik değil).
