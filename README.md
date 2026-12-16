# Anahtar Kiralama Yönetim Sistemi (AKYS)

Nişantaşı Üniversitesi EYON203 Sistem Analizi ve Tasarımı dersi final projesi için geliştirilen prototip.
"Anahtar Araç Kiralama" kurgusal bir işletmedir; sitedeki fiyatlar, araçlar ve kişiler örnek veridir.
Ödeme adımı test amaçlıdır, SMS ve e-postalar gönderilmez ("Giden iletiler" ekranında listelenir).

**Canlı prototip:** https://anahtar-kiralama.vercel.app (Vercel, veritabanı Neon PostgreSQL, Frankfurt).
Müşteri hesabı için `musteri@anahtar.test`, personel paneli için `danisman@anahtar.test`,
`operasyon@anahtar.test` veya `yonetici@anahtar.test` hesabıyla, `Anahtar2027` parolasıyla girilebilir.

## Neler var

- **Müşteri sitesi:** araç arama, sınıf bazlı müsaitlik ve fiyat, sürücü bilgileri ve ek hizmetler,
  test ödemesi; araç sınıfları, şubeler ve sık sorulan sorular sayfaları.
- **Müşteri hesabı:** üye olma ve giriş, "Rezervasyonlarım" (yaklaşan, geçmiş, iptal edilen),
  rezervasyon ayrıntısı ve iptal, bilgileri ve parolayı değiştirme. Üye olarak rezervasyon yapan
  müşterinin bilgileri forma kendiliğinden gelir. Üye olmayan müşteri rezervasyonunu numarası ve
  soyadıyla sorgulayıp iptal edebilir.
- **Şube paneli:** günün teslim ve iade listesi, araç ataması, taşıt teslim belgesi (hasar krokisi,
  fotoğraf, KABİS numarası, SMS kodlu sözleşme onayı), taşıt iade belgesi ve ek ücret hesabı,
  yazdırılabilir sözleşme, depozito provizyonunun kaldırılması.
- **Operasyon:** ceza ve HGS kaydı, ihlal anındaki kiralamayla otomatik eşleştirme, 15 günlük itiraz
  takibi ve itiraz dosyası, filo, bakım, muayene, sigorta ve kasko takibi.
- **Yönetim:** iki haftalık araç planı, aylık rapor (doluluk, tahsilat, kanallar, ceza tutarları).

Kurallar veritabanında da korunur: aynı araca çakışan rezervasyonlar PostgreSQL dışlama kısıtıyla
(`btree_gist`) engellenir; T.C. kimlik numarası AES-256-GCM ile şifrelenir.

## Teknolojiler

Next.js 16 (App Router, Server Actions), TypeScript, PostgreSQL, Prisma ORM 7.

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
| musteri@anahtar.test | Müşteri (web sitesi üyesi; giriş: /hesap/giris) |
| danisman@anahtar.test | Şube danışmanı (Kozyatağı) |
| vale@anahtar.test | Vale (Sabiha Gökçen) |
| operasyon@anahtar.test | Operasyon sorumlusu |
| yonetici@anahtar.test | Yönetici |

Yönetici, "Raporlar" ekranından örnek verileri bugünün tarihine göre yeniden oluşturabilir.
