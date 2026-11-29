# 0002 - MD belge yapısı ve geliştirme süreci

- Tarih: 2026-11-29
- Durum: Tamamlandı
- Yedek: alınmadı (kod ve veri değişmedi)

## İstek
Sistemin işleyişini ve mimarisini anlatan MD dosyaları; sistem okutulurken her şeyin bunlardan anlaşılması; yapının süreç
boyunca kullanılması ve her yeni geliştirmede yeni MD açılması.

## Neden böyle yapıldı
- Kök `CLAUDE.md` kısa tutuldu: kurallar, süreç ve okuma haritası. Ayrıntı `docs/` altında, gerektiğinde okunur.
- Oturum `css/` içinden açılabildiği için kritik kurallar köktedir; klasör `CLAUDE.md` dosyalarının kendiliğinden
  yüklenmesine güvenilmez.
- Test ve stil için ayrı `docs/` belgesi açılmadı (tekrar olurdu). Süreç ve indeks tek dosyada birleşti.
- `CONTRACT.md` adı korundu: `js/game.js` hata iletisi ve `js/levels.js` yorumu ona atıf yapar.

## Ne değişti
| Dosya | Değişiklik |
|---|---|
| `CLAUDE.md` ile `js/`, `data/`, `css/`, `tests/` altındaki `CLAUDE.md` | yeni |
| `docs/MIMARI.md`, `docs/OYUN-AKISI.md`, `docs/HARITA-VE-FIZIK.md`, `docs/ICERIK-VE-KAYIT.md` | yeni |
| `docs/gelistirmeler/` | yeni: indeks, şablon, 0001, 0002 |
| `CONTRACT.md` | güncel API'ye göre yeniden yazıldı |
| `README.txt` | tuğla, gökyüzü, okul, Seç butonu, temalar, cümle kuralları; şifre ve kişi adları çıkarıldı |

## Davranış kuralları
Kök `CLAUDE.md` içindeki zorunlu süreç.

## Test sonucu
Kod değişmedi. Belgelerdeki adların kodda varlığı, gizlilik ve uzunluk denetlendi.

## Açık kalanlar
- `index.html` giriş kutusundaki örnek metin ve `data/students.js` yorumu örnek ad içeriyor; kod kapsam dışıydı.
