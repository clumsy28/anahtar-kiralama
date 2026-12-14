# Anahtar Kiralama Yönetim Sistemi (AKYS)

Nişantaşı Üniversitesi EYON203 Sistem Analizi ve Tasarımı dersi final projesi için geliştirilen prototip.
"Anahtar Araç Kiralama" kurgusal bir işletmedir; sitedeki fiyatlar, araçlar ve kişiler örnek veridir.
Ödeme adımı test amaçlıdır, SMS ve e-postalar gönderilmez ("Giden iletiler" ekranında listelenir).

## Neler var

- **Müşteri sitesi:** araç arama, sınıf bazlı müsaitlik ve fiyat, sürücü bilgileri ve ek hizmetler,
  test ödemesi, rezervasyonu görüntüleme ve iptal.
- **Şube paneli:** günün teslim ve iade listesi, araç ataması, taşıt teslim belgesi (hasar krokisi,
  fotoğraf, KABİS numarası, SMS kodlu sözleşme onayı), taşıt iade belgesi ve ek ücret hesabı,
  yazdırılabilir sözleşme, depozito provizyonunun kaldırılması.
- **Operasyon:** ceza ve HGS kaydı, ihlal anındaki kiralamayla otomatik eşleştirme, 15 günlük itiraz
  takibi ve itiraz dosyası, filo, bakım, muayene, sigorta ve kasko takibi.
- **Yönetim:** iki haftalık araç planı, aylık rapor (doluluk, tahsilat, kanallar, ceza tutarları).
- **Mobil uygulama (Android ve iOS):** müşteri için araç arama, rezervasyon, ödeme ve "Rezervasyonlarım";
  vale ve danışman için araç başında teslim ve iade belgesi (kamera, hasar krokisi, cihazda taslak).
  Ayrıntılar: [mobil/README.md](mobil/README.md).

Web sitesi, panel ve mobil uygulama aynı sunucuya ve veritabanına bağlıdır. İş kuralları `src/lib/hizmet/`
altındadır; web sitesinin sunucu işlemleri ve mobil uygulamanın kullandığı REST API ([docs/API.md](docs/API.md))
aynı fonksiyonları çağırır.

Kurallar veritabanında da korunur: aynı araca çakışan rezervasyonlar PostgreSQL dışlama kısıtıyla
(`btree_gist`) engellenir; T.C. kimlik numarası AES-256-GCM ile şifrelenir.

## Teknolojiler

Next.js 16 (App Router, Server Actions, Route Handlers), TypeScript, PostgreSQL, Prisma ORM 7.
Mobil uygulama: React Native 0.88, Expo SDK 58, Expo Router.

## İndirme

- Android APK: <https://github.com/clumsy28/anahtar-kiralama/releases/latest/download/anahtar-kiralama.apk>
- iOS: App Store Connect / TestFlight ([mobil/IOS_YAYIN.md](mobil/IOS_YAYIN.md))

## Yerelde çalıştırma

```bash
npm install
cp .env.example .env        # değerleri doldurun (openssl rand -base64 32)
npm run db:migrate          # tabloları ve kısıtları oluşturur
npm run db:seed             # bugüne göre örnek veriler
npm run dev
```

## Demo hesapları

Parola hepsi için `Anahtar2027`.

| E-posta | Rol |
|---|---|
| danisman@anahtar.test | Şube danışmanı (Kozyatağı) |
| vale@anahtar.test | Vale (Sabiha Gökçen) |
| operasyon@anahtar.test | Operasyon sorumlusu |
| yonetici@anahtar.test | Yönetici |

Yönetici, "Raporlar" ekranından örnek verileri bugünün tarihine göre yeniden oluşturabilir.
