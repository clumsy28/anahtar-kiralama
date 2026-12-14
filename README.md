# Kavşak Kiralama Yönetim Sistemi (KKYS)

Nişantaşı Üniversitesi EYON203 Sistem Analizi ve Tasarımı dersi final projesi için geliştirilen prototip.
"Kavşak Araç Kiralama" kurgusal bir işletmedir; sitedeki fiyatlar, araçlar ve kişiler örnek veridir.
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

Parola hepsi için `Kavsak2027`.

| E-posta | Rol |
|---|---|
| danisman@kavsak.test | Şube danışmanı (Kozyatağı) |
| vale@kavsak.test | Vale (Sabiha Gökçen) |
| operasyon@kavsak.test | Operasyon sorumlusu |
| yonetici@kavsak.test | Yönetici |

Yönetici, "Raporlar" ekranından örnek verileri bugünün tarihine göre yeniden oluşturabilir.
