# AKYS REST API (v1)

Mobil uygulama (Android ve iOS), web sitesi ve personel panelinin kullandığı sunucuya bu API üzerinden bağlanır.
Uç noktalar `src/app/api/v1/` altındadır ve iş kurallarını `src/lib/hizmet/` içindeki ortak fonksiyonlardan çağırır.
Web sitesindeki sunucu işlemleri (server actions) de aynı fonksiyonları kullandığı için fiyat, müsaitlik, iptal ücreti,
KABİS ve onay kodu kuralları iki kanalda da aynıdır.

- Taban adres: `https://<alan-adı>/api/v1`
- İstek ve yanıt gövdesi JSON'dur. Tarih-saat alanları ISO 8601 (UTC) biçimindedir.
- Hata yanıtı her uç noktada aynıdır: `{ "hata": "kullanıcıya gösterilebilecek Türkçe mesaj" }`

| Durum | Anlamı |
|---|---|
| 400 | İstek eksik veya biçimi hatalı (ör. geçmiş tarihli arama) |
| 401 | Jeton yok, süresi dolmuş ya da bu kaynak için geçerli değil |
| 403 | Kara listedeki müşteri çevrim içi rezervasyon yapamaz |
| 404 | Kayıt bulunamadı |
| 409 | Çakışma: son araç başkasına ayrıldı, ödeme süresi doldu, rezervasyon artık iptal edilemiyor |
| 422 | İş kuralı ihlali (yaş, ehliyet yılı, KABİS numarası, onay kodu, km vb.) |
| 500 | Beklenmeyen sunucu hatası |

## Kimlik doğrulama

**Müşteri.** Müşteri hesabı yoktur. Rezervasyon oluşturulduğunda ya da numara ve telefonun son 4 hanesiyle
bulunduğunda yanıtta bir **müşteri jetonu** döner. Bu jeton yalnızca o rezervasyon için geçerlidir (180 gün) ve
`Authorization: Bearer <jeton>` başlığıyla gönderilir.

**Personel.** `POST /oturum` web panelindeki oturumla aynı imzalı jetonu döndürür (10 saat, bir vardiya). Personel her
istekte veritabanından yeniden doğrulanır; pasife alınan hesabın jetonu hemen geçersiz olur. Müşteri jetonu personel
uç noktalarında kabul edilmez.

## Herkese açık uç noktalar

| Yöntem ve yol | Açıklama |
|---|---|
| `GET /subeler` | Alış ve iade noktaları |
| `GET /hizmetler` | Ek hizmetler (bebek koltuğu, ek sürücü vb.) |
| `GET /arama?alisSube&iadeSube&alisTarih&alisSaat&iadeTarih&iadeSaat` | Sınıf bazında müsait araç sayısı ve fiyat dökümü (UC-01) |
| `GET /fiyat?…arama…&sinif=3&hizmetler=1,4` | Seçilen ek hizmetlerle toplam fiyat |
| `GET /surum` | API sürümü ve uygulamanın son sürümü, APK bağlantısı |

## Müşteri uç noktaları

| Yöntem ve yol | Jeton | Açıklama |
|---|---|---|
| `POST /rezervasyonlar` | – | Rezervasyon oluşturur (kanal `MOBIL`, durum `BEKLEMEDE`). Yanıt: `{ no, jeton, rezervasyon }` |
| `POST /rezervasyonlar/bul` | – | `{ no, tel }` ile web sitesinden ya da telefonla yapılmış rezervasyonu bulur, jeton verir |
| `GET /rezervasyonlar/{no}` | müşteri | Rezervasyon özeti (durum, tutarlar, iptal ücreti, plaka) |
| `POST /rezervasyonlar/{no}/odeme` | müşteri | `{ basarili }` test POS ile kapora; başarılıysa `ONAYLANDI` |
| `POST /rezervasyonlar/{no}/iptal` | müşteri | Müşteri iptali; son 24 saatte 1 günlük kira kesilir |
| `GET /rezervasyonlar/{no}/mesajlar` | müşteri | Müşteriye giden SMS ve e-postaların kopyası (teslim onay kodu dahil) |

`POST /rezervasyonlar` gövdesi:

```json
{
  "alisSube": 1, "iadeSube": 1, "alisTarih": "2026-12-26", "alisSaat": "10:00", "iadeTarih": "2026-12-29", "iadeSaat": "10:00",
  "sinif": 2, "adSoyad": "Deniz Arslan", "kimlik": "10000000146", "dogumTarihi": "1994-05-11", "ehliyetTarihi": "2014-03-02",
  "ehliyetNo": "445566", "telefon": "0532 000 00 00", "eposta": "deniz@example.com", "adres": "Kozyatağı Mah., Kadıköy / İstanbul",
  "aydinlatma": true, "kampanya": false, "hizmetler": [2]
}
```

## Personel uç noktaları

Hepsi `Authorization: Bearer <personel jetonu>` ister.

| Yöntem ve yol | Açıklama |
|---|---|
| `POST /oturum` | `{ eposta, parola }` ile giriş. Yanıt: `{ jeton, gecerlilikSn, personel }` |
| `GET /oturum` | Jetonun geçerliliği ve personel bilgisi |
| `GET /personel/bugun?sube=2\|tumu` | Bugünkü teslim ve iade listesi (paneldeki "Bugün" ekranıyla aynı) |
| `GET /personel/teslim/{rezervasyonId}` | Teslim belgesi bilgileri: araç, açık hasarlar, depozito, KABİS metni, atanabilir araçlar |
| `POST /personel/teslim/{rezervasyonId}/arac` | `{ aracId }` ile araç atar (UC-06); çakışma veritabanındaki dışlama kısıtıyla da engellenir |
| `POST /personel/teslim/{rezervasyonId}/kod` | Müşterinin telefonuna sözleşme onay kodu gönderir |
| `POST /personel/teslim/{rezervasyonId}` | Teslim belgesini kaydeder, kiralamayı açar (UC-07, UC-08, UC-09) |
| `GET /personel/iade/{kiralamaId}` | İade belgesi bilgileri: teslimdeki km/yakıt, km hakkı, açık hasarlar |
| `POST /personel/iade/{kiralamaId}/onizleme` | `{ km, yakit }` için ek ücret dökümü (UC-12) |
| `POST /personel/iade/{kiralamaId}` | İade belgesini kaydeder, ek ücreti tahsil eder, kiralamayı kapatır (UC-10, UC-11) |

Teslim gövdesi:

```json
{
  "km": 48120, "yakit": 8, "kabisNo": "8845120", "kod": "493201", "kimlikGoruldu": true, "provizyon": true,
  "hasarlar": [{ "bolge": "Sol ön kapı", "tur": "CIZIK", "x": 30, "y": 45 }],
  "fotolar": [{ "aciklama": "Ön", "veri": "data:image/jpeg;base64,..." }]
}
```

- `tur` değerleri: `CIZIK`, `GOCUK`, `KIRIK`, `CAM`, `IC_MEKAN`, `DIGER`.
- `x` ve `y`, üstten araç krokisinde 0–100 arası yüzde konumdur.
- Fotoğraflar en fazla 900 piksele küçültülmüş JPEG olarak gönderilir; belge başına en çok 12 fotoğraf alınır.
- İade gövdesi `{ km, yakit, musteriOnay, hasarlar, fotolar }` biçimindedir.

## İşlem günlüğü

Mobil uygulamadan yapılan giriş, araç atama, teslim ve iade işlemleri işlem günlüğüne "(mobil uygulama)" notuyla yazılır.
Böylece bir belgenin hangi kanaldan doldurulduğu panelde ve denetimde görülebilir.
