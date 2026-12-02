# 0027 - Müzeyyen Hoca girişi, öneri sekmesi, günlük süre sınırı

- Tarih: 2026-12-02
- Durum: Tamamlandı
- Yedek: ingilizce-platform-oyunu-yedek-20261202-225425

## İstek
- Müzeyyen Hoca adıyla ve şifreyle oyuna girilsin; can sayısı 30 olsun.
- Öğrenci günde en fazla 1,5 saat oynayabilsin.
- Bayrağa varmadan önce "eksik bulduğunuz, geliştirilmesini istediğiniz bir şey varsa yazınız" sekmesi çıksın;
  en fazla 4-5 cümle yazılsın, altında yapımcının adı yazsın.
- Yazılanlar puanların göründüğü öğretmen girişinde (rapor) görünsün.

## Neden böyle yapıldı
- Şifre dosyaya yazılmadı (0022 kuralı): sunucuda `HOCA_PASSWORD` ortam değişkeni denetler. Kullanıcı bu yolu seçti;
  bedeli Hoca girişinin `file://` ile çalışmaması. Dosyada özet tutmak (çevrimdışı çalışsın diye) elendi: kısa şifre özetten bulunur.
- Hoca ayrı menü butonu değil, öğrenci girişindeki addır: ad yazılınca şifre satırı açılır; menü kalabalıklaşmaz, iki sınıfta da girilir.
- Öneri sekmesi kullanıcının seçimiyle **her bölümde** açılır (seçenekler: yalnız son bölüm, günde bir, her bölüm).
  Yalnız internetteki sitede açılır: `file://` ile yazılan öneri hiçbir yere ulaşmazdı.
- Öneriler ayrı Redis listesinde, ad değil öğrenci kodu ile tutulur; raporda kod ada istemcide çevrilir (veritabanına ad yazılmaz kuralı).
- Günlük süre kayıt biçimine (`gun`) girdi; böylece eşitlemeyle cihazlar toplanır. Yalnız cihazda tutmak, cihaz değiştirerek aşılırdı.
  Sayılan süre yalnız bölüm içidir (menü ve harita sayılmaz). Hoca sınırsızdır.

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `js/config.js` | `HOCA_LIVES`, `DAILY_LIMIT`, `DAILY_WARN` | yeni sabitler |
| `js/birlestir.js` | `defaults`, `sanitize`, `merge`, `day`, `mergeDay`, `playedOn`, `isHoca`, `HOCA_NAME` | `gun` alanı, Hoca adı |
| `js/storage.js` | `addPlayTime`, `playedToday` | günlük süre |
| `js/bulut.js` | `hoca`, `feedback`, `sendFb`, `pendingFeedback`, `flush` | Hoca girişi, öneri kuyruğu |
| `api/kayit.js` | `teacher(req, pw, envName)`, `canWrite`, `feedbackList`, `op: hoca`, `op: oneri`, `report` | Hoca şifresi, öneriler |
| `js/game.js` | `hocaLogin`, `enterHoca`, `lives0`, `trackPlayTime`, `timeUp`, `openFeedback`, `sendFeedback`, `closeFeedback`, `feedbackRows` | yeni akışlar; durum `feedback` |
| `js/ui.js` | `showFeedback`, `showFeedbackError`, `renderFeedback`, `showMap` (not), `setLoginBusy` (tür), şifre satırı | ekranlar |
| `index.html` | `#student-pass-row`, `#screen-feedback`, `#report-tabfb` | yeni öğeler |
| `css/style.css` | sondaki bölüm | şifre satırı, öneri paneli, rapor metni |
| `tests/` | `hocaTests`, sahte Redis liste komutları, `HOCA_PASSWORD`, `shot-1-feedback`, `degerlendir.pl` | yeni testler |

## Davranış kuralları
- Hoca şifresi hiçbir dosyaya yazılmaz; yalnız Vercel `HOCA_PASSWORD`.
- Öneri veritabanına ad yazılmaz; yalnız öğrenci kodu.
- Süre sınırı Hoca için yoktur.

## Tuzaklar
- `HOCA_PASSWORD` tanımlanıp Redeploy edilmeden Hoca girişi 503 verir ("Sunucu ayarı eksik").
- Hoca ile öğretmen girişi yanlış deneme sayacını paylaşır (IP başına 10 dakikada 10).
- Gün cihazın saatine göredir; saati yanlış cihaz sayacı erken ya da geç sıfırlar.
- 4. sınıfta telaffuz aşaması açıksa öneri sekmesi telaffuzdan sonra açılır.
- Testte `openFlag` 4. sınıfta telaffuz başlatır; öneri testi 5. sınıfla yapılır.

## Test sonucu
`bash tests/calistir.sh test`: GEÇTİ (yeni satırlar: `gunluk birlestir`, `hoca sunucu`, `hoca istemci`, `gunluk sure`).
`shot-1-feedback` geniş ve 740x360 boyutta bakıldı. Gerçek Vercel/Upstash ve telefon klavyesi sınanmadı.

## Güncellenen belgeler
`CONTRACT.md`, `README.txt`, `docs/OYUN-AKISI.md`, `docs/ORTAK-KAYIT.md`, `docs/ICERIK-VE-KAYIT.md`, `tests/CLAUDE.md`, `css/CLAUDE.md`.

## Açık kalanlar
- Raporda öneri silme butonu yok (liste 500 ile sınırlı).
- `file://` ile açılınca öneri sekmesi ve Hoca girişi yoktur.
