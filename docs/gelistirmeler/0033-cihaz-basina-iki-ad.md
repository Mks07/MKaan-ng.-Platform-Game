# 0033 - Cihaz başına en çok 2 ad

- Tarih: 2026-12-05
- Durum: Tamamlandı
- Yedek: git commit b95319a (0032'nin hâli)

## İstek
0032'deki "bir ad en çok 2 cihaz" kuralına ek olarak "bir cihazdan en çok 2 farklı ad" kuralı; ikisi birlikte çalışsın.

## Neden böyle yapıldı
- İki kural farklı kötüye kullanımı engeller: ad paylaşmayı (0032) ve aynı cihazdan başkasının adıyla girmeyi (bu kayıt).
- Ters yönlü ayrı liste tutuldu (`kk:cihaz-ad`: cihaz -> öğrenci kodları); ad listesini her girişte bütün kayıtlarda taramak gerekmesin.
- `deviceAccess` önce iki kuralı da denetler, ancak ikisi geçerse yazar: reddedilen giriş öbür listede yer kaplamasın.
- Öğretmene ayrı "cihazı serbest bırak" butonu eklenmedi: "Cihazları sil" iki yönü birden temizler; ad kuralına takılanı
  açmak için o cihazı kullanan öbür öğrencinin (raporda "ayrıca") cihazları silinir. Tek buton, tek kavram.
- Sınır yayından sonra sıfırdan başlar (yeni anahtar).

## Ne değişti
| Dosya | Fonksiyon / bölüm | Değişiklik |
|---|---|---|
| `api/kayit.js` | `deviceAccess` (eski `deviceOk`), `nameList`, `clearDevices`, `deviceError`, `handle` | `MAX_NAMES`, `kk:cihaz-ad`; 403 `ad-sinir`; raporda `cihazAdlari`, `adSiniri` |
| `js/bulut.js` | `login`, `report` | `error` ve `cihazAdlari` döner |
| `js/game.js` | `onStudentLogin`, `NAMES_MSG`, `whoMap`, `idName`, `showReport` | Ayrı uyarı; satırdaki cihaza "öbür adlar" |
| `js/ui.js` | `deviceCell`, onay metni | "ayrıca: ..." satırı |
| `css/style.css` | `.dev-others` | |
| `tests/test.js`, `tests/degerlendir.pl` | `deviceTests`, `wait` | Ad kuralı sınamaları; sunucuya giden adımlarda `wait(200)` |

## Davranış kuralları
- Bilinen ad-cihaz çifti her zaman girer. Reddedilen giriş hiçbir listeye yazılmaz.
- "Cihazları sil" ilerlemeye dokunmaz; adı bütün cihazların ad listesinden çıkarır.

## Tuzaklar
- Paylaşılan cihazda (okul bilgisayarı, ortak tablet) 3. öğrenci giremez; öğretmen "Cihazları sil" ile açar.
- Tarayıcı verisini silmek ad kuralını sıfırlar (yeni cihaz), ama ad kuralında öğrencinin kendi cihaz hakkını harcar.
- `wait(40)` girişteki fazladan sunucu adımlarına yetmedi (`istemci` satırı kaldı); bütün `wait(40|60)` `wait(200)` oldu.

## Test sonucu
`bash tests/calistir.sh test` -> `SONUÇ: GEÇTİ`. `cihaz sunucu`: ikinci ad 200, üçüncü ad 403/ad-sinir (cihaz listesine
yazılmadı), üçüncü ad sync 403, raporda adlar 2/2, silince cihazda kalan 1, ad açıldı 200. `cihaz istemci`: üçüncü adla
giriş ekranında uyarı, raporda "ayrıca" satırı. Gerçek Vercel ve Upstash sınanmadı.

## Güncellenen belgeler
`docs/ORTAK-KAYIT.md`, `docs/OYUN-AKISI.md`, `CONTRACT.md`, `README.txt`, `tests/CLAUDE.md`.

## Açık kalanlar
- Eşzamanlı girişte iki liste atomik yazılmaz (0032'deki gibi); önemsenmedi.
