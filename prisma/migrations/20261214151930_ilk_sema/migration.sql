-- CreateEnum
CREATE TYPE "sube_turu" AS ENUM ('SUBE', 'TESLIM_NOKTASI');

-- CreateEnum
CREATE TYPE "personel_rolu" AS ENUM ('DANISMAN', 'VALE', 'OPERASYON', 'YONETICI');

-- CreateEnum
CREATE TYPE "musteri_turu" AS ENUM ('BIREYSEL', 'KURUMSAL');

-- CreateEnum
CREATE TYPE "arac_durumu" AS ENUM ('MUSAIT', 'HAZIRLIKTA', 'KIRADA', 'BAKIMDA', 'PASIF');

-- CreateEnum
CREATE TYPE "kanal" AS ENUM ('WEB', 'TELEFON', 'OFIS', 'ACENTE', 'KURUMSAL');

-- CreateEnum
CREATE TYPE "rezervasyon_durumu" AS ENUM ('BEKLEMEDE', 'ONAYLANDI', 'KIRADA', 'TAMAMLANDI', 'IPTAL', 'GELMEDI');

-- CreateEnum
CREATE TYPE "ucret_tipi" AS ENUM ('GUNLUK', 'TEK_SEFER');

-- CreateEnum
CREATE TYPE "kiralama_durumu" AS ENUM ('ACIK', 'KAPANDI');

-- CreateEnum
CREATE TYPE "form_tipi" AS ENUM ('TESLIM', 'IADE');

-- CreateEnum
CREATE TYPE "hasar_turu" AS ENUM ('CIZIK', 'GOCUK', 'KIRIK', 'CAM', 'IC_MEKAN', 'DIGER');

-- CreateEnum
CREATE TYPE "hasar_durumu" AS ENUM ('ACIK', 'ONARILDI');

-- CreateEnum
CREATE TYPE "odeme_turu" AS ENUM ('KAPORA', 'KIRA', 'EK_UCRET', 'PROVIZYON', 'PROVIZYON_IADE', 'CEZA');

-- CreateEnum
CREATE TYPE "odeme_yontemi" AS ENUM ('KART', 'NAKIT', 'HAVALE');

-- CreateEnum
CREATE TYPE "odeme_durumu" AS ENUM ('BASARILI', 'BASARISIZ', 'IADE');

-- CreateEnum
CREATE TYPE "ceza_turu" AS ENUM ('TRAFIK', 'HGS_OGS', 'OTOPARK');

-- CreateEnum
CREATE TYPE "ceza_durumu" AS ENUM ('KAYDEDILDI', 'ESLESTIRILDI', 'ITIRAZ_EDILDI', 'BILDIRILDI', 'TAHSIL_EDILDI', 'IPTAL_EDILDI', 'FIRMADA_KALDI');

-- CreateEnum
CREATE TYPE "bakim_turu" AS ENUM ('PERIYODIK', 'MUAYENE', 'TRAFIK_SIGORTASI', 'KASKO', 'LASTIK', 'ONARIM');

-- CreateEnum
CREATE TYPE "bildirim_kanali" AS ENUM ('SMS', 'EPOSTA');

-- CreateTable
CREATE TABLE "sube" (
    "sube_id" SERIAL NOT NULL,
    "ad" VARCHAR(60) NOT NULL,
    "tur" "sube_turu" NOT NULL,
    "adres" TEXT NOT NULL,
    "telefon" VARCHAR(15),
    "saatler" VARCHAR(80),
    "siralama" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "sube_pkey" PRIMARY KEY ("sube_id")
);

-- CreateTable
CREATE TABLE "personel" (
    "personel_id" SERIAL NOT NULL,
    "sube_id" INTEGER NOT NULL,
    "ad_soyad" VARCHAR(80) NOT NULL,
    "rol" "personel_rolu" NOT NULL,
    "eposta" VARCHAR(120) NOT NULL,
    "parola_ozeti" VARCHAR(255) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "personel_pkey" PRIMARY KEY ("personel_id")
);

-- CreateTable
CREATE TABLE "musteri" (
    "musteri_id" SERIAL NOT NULL,
    "tur" "musteri_turu" NOT NULL,
    "ad_unvan" VARCHAR(120) NOT NULL,
    "kimlik_vergi_no" TEXT NOT NULL,
    "kimlik_ozeti" VARCHAR(64) NOT NULL,
    "kimlik_son4" VARCHAR(4) NOT NULL,
    "telefon" VARCHAR(15) NOT NULL,
    "eposta" VARCHAR(120),
    "adres" TEXT,
    "kara_liste" BOOLEAN NOT NULL DEFAULT false,
    "kara_liste_notu" TEXT,
    "kvkk_onay_zamani" TIMESTAMPTZ(6),
    "kampanya_onayi" BOOLEAN NOT NULL DEFAULT false,
    "kayit_zamani" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "musteri_pkey" PRIMARY KEY ("musteri_id")
);

-- CreateTable
CREATE TABLE "surucu" (
    "surucu_id" SERIAL NOT NULL,
    "musteri_id" INTEGER NOT NULL,
    "ad_soyad" VARCHAR(80) NOT NULL,
    "kimlik_no" TEXT NOT NULL,
    "dogum_tarihi" DATE NOT NULL,
    "ehliyet_no" VARCHAR(20) NOT NULL,
    "ehliyet_tarihi" DATE NOT NULL,

    CONSTRAINT "surucu_pkey" PRIMARY KEY ("surucu_id")
);

-- CreateTable
CREATE TABLE "arac_sinifi" (
    "sinif_id" SERIAL NOT NULL,
    "ad" VARCHAR(40) NOT NULL,
    "ornekler" VARCHAR(120) NOT NULL,
    "ozellikler" VARCHAR(120) NOT NULL,
    "gunluk_fiyat" DECIMAL(10,2) NOT NULL,
    "depozito" DECIMAL(10,2) NOT NULL,
    "gunluk_km_limiti" INTEGER NOT NULL,
    "km_asim_ucreti" DECIMAL(10,2) NOT NULL,
    "min_yas" SMALLINT NOT NULL,
    "min_ehliyet_yili" SMALLINT NOT NULL,
    "siralama" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "arac_sinifi_pkey" PRIMARY KEY ("sinif_id")
);

-- CreateTable
CREATE TABLE "arac" (
    "arac_id" SERIAL NOT NULL,
    "sinif_id" INTEGER NOT NULL,
    "sube_id" INTEGER NOT NULL,
    "plaka" VARCHAR(12) NOT NULL,
    "marka_model" VARCHAR(60) NOT NULL,
    "model_yili" SMALLINT NOT NULL,
    "yakit_vites" VARCHAR(30) NOT NULL,
    "renk" VARCHAR(20),
    "km" INTEGER NOT NULL,
    "durum" "arac_durumu" NOT NULL DEFAULT 'MUSAIT',
    "hgs_etiket_no" VARCHAR(20),
    "gps_cihaz_no" VARCHAR(30) NOT NULL,

    CONSTRAINT "arac_pkey" PRIMARY KEY ("arac_id")
);

-- CreateTable
CREATE TABLE "rezervasyon" (
    "rezervasyon_id" SERIAL NOT NULL,
    "rezervasyon_no" VARCHAR(12) NOT NULL,
    "musteri_id" INTEGER NOT NULL,
    "surucu_id" INTEGER,
    "sinif_id" INTEGER NOT NULL,
    "arac_id" INTEGER,
    "alis_sube_id" INTEGER NOT NULL,
    "iade_sube_id" INTEGER NOT NULL,
    "alis_zamani" TIMESTAMPTZ(6) NOT NULL,
    "iade_zamani" TIMESTAMPTZ(6) NOT NULL,
    "kanal" "kanal" NOT NULL,
    "tutar" DECIMAL(10,2) NOT NULL,
    "durum" "rezervasyon_durumu" NOT NULL DEFAULT 'BEKLEMEDE',
    "olusturma_zamani" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "iptal_zamani" TIMESTAMPTZ(6),
    "iptal_nedeni" TEXT,

    CONSTRAINT "rezervasyon_pkey" PRIMARY KEY ("rezervasyon_id")
);

-- CreateTable
CREATE TABLE "ek_hizmet" (
    "hizmet_id" SERIAL NOT NULL,
    "ad" VARCHAR(60) NOT NULL,
    "aciklama" VARCHAR(160) NOT NULL,
    "fiyat" DECIMAL(10,2) NOT NULL,
    "ucret_tipi" "ucret_tipi" NOT NULL,

    CONSTRAINT "ek_hizmet_pkey" PRIMARY KEY ("hizmet_id")
);

-- CreateTable
CREATE TABLE "rezervasyon_hizmet" (
    "rezervasyon_id" INTEGER NOT NULL,
    "hizmet_id" INTEGER NOT NULL,
    "adet" SMALLINT NOT NULL,
    "birim_fiyat" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "rezervasyon_hizmet_pkey" PRIMARY KEY ("rezervasyon_id","hizmet_id")
);

-- CreateTable
CREATE TABLE "kiralama" (
    "kiralama_id" SERIAL NOT NULL,
    "rezervasyon_id" INTEGER NOT NULL,
    "sozlesme_no" VARCHAR(12) NOT NULL,
    "kabis_bildirim_no" VARCHAR(30),
    "kabis_bildirim_zamani" TIMESTAMPTZ(6),
    "sms_onay_zamani" TIMESTAMPTZ(6),
    "toplam_tutar" DECIMAL(10,2) NOT NULL,
    "durum" "kiralama_durumu" NOT NULL DEFAULT 'ACIK',
    "depozito_iade_zamani" TIMESTAMPTZ(6),

    CONSTRAINT "kiralama_pkey" PRIMARY KEY ("kiralama_id")
);

-- CreateTable
CREATE TABLE "kiralama_surucu" (
    "kiralama_id" INTEGER NOT NULL,
    "surucu_id" INTEGER NOT NULL,
    "ana_surucu" BOOLEAN NOT NULL,

    CONSTRAINT "kiralama_surucu_pkey" PRIMARY KEY ("kiralama_id","surucu_id")
);

-- CreateTable
CREATE TABLE "kontrol_formu" (
    "form_id" SERIAL NOT NULL,
    "kiralama_id" INTEGER NOT NULL,
    "personel_id" INTEGER NOT NULL,
    "tip" "form_tipi" NOT NULL,
    "zaman" TIMESTAMPTZ(6) NOT NULL,
    "km" INTEGER NOT NULL,
    "yakit_seviyesi" SMALLINT NOT NULL,
    "imza_dosyasi" TEXT,
    "notlar" TEXT,

    CONSTRAINT "kontrol_formu_pkey" PRIMARY KEY ("form_id")
);

-- CreateTable
CREATE TABLE "hasar" (
    "hasar_id" SERIAL NOT NULL,
    "arac_id" INTEGER NOT NULL,
    "form_id" INTEGER,
    "bolge" VARCHAR(40) NOT NULL,
    "tur" "hasar_turu" NOT NULL,
    "ekspertiz_rapor_no" VARCHAR(30),
    "tahmini_maliyet" DECIMAL(10,2),
    "durum" "hasar_durumu" NOT NULL DEFAULT 'ACIK',
    "konum_x" SMALLINT NOT NULL,
    "konum_y" SMALLINT NOT NULL,
    "tespit_zamani" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hasar_pkey" PRIMARY KEY ("hasar_id")
);

-- CreateTable
CREATE TABLE "fotograf" (
    "foto_id" SERIAL NOT NULL,
    "form_id" INTEGER NOT NULL,
    "hasar_id" INTEGER,
    "aciklama" VARCHAR(40) NOT NULL,
    "dosya_yolu" TEXT NOT NULL,
    "cekim_zamani" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fotograf_pkey" PRIMARY KEY ("foto_id")
);

-- CreateTable
CREATE TABLE "odeme" (
    "odeme_id" SERIAL NOT NULL,
    "rezervasyon_id" INTEGER,
    "ceza_id" INTEGER,
    "tur" "odeme_turu" NOT NULL,
    "tutar" DECIMAL(10,2) NOT NULL,
    "yontem" "odeme_yontemi" NOT NULL,
    "pos_referans" VARCHAR(40),
    "durum" "odeme_durumu" NOT NULL,
    "zaman" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "odeme_pkey" PRIMARY KEY ("odeme_id")
);

-- CreateTable
CREATE TABLE "ceza" (
    "ceza_id" SERIAL NOT NULL,
    "arac_id" INTEGER NOT NULL,
    "kiralama_id" INTEGER,
    "tur" "ceza_turu" NOT NULL,
    "belge_no" VARCHAR(30) NOT NULL,
    "ihlal_zamani" TIMESTAMPTZ(6) NOT NULL,
    "teblig_tarihi" DATE NOT NULL,
    "tutar" DECIMAL(10,2) NOT NULL,
    "durum" "ceza_durumu" NOT NULL DEFAULT 'KAYDEDILDI',
    "aciklama" TEXT,
    "kayit_zamani" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ceza_pkey" PRIMARY KEY ("ceza_id")
);

-- CreateTable
CREATE TABLE "bakim" (
    "bakim_id" SERIAL NOT NULL,
    "arac_id" INTEGER NOT NULL,
    "tur" "bakim_turu" NOT NULL,
    "islem_tarihi" DATE NOT NULL,
    "km" INTEGER NOT NULL,
    "tutar" DECIMAL(10,2),
    "gecerlilik_bitis" DATE,
    "sonraki_km" INTEGER,
    "aciklama" TEXT,

    CONSTRAINT "bakim_pkey" PRIMARY KEY ("bakim_id")
);

-- CreateTable
CREATE TABLE "bildirim" (
    "bildirim_id" SERIAL NOT NULL,
    "musteri_id" INTEGER,
    "kanal" "bildirim_kanali" NOT NULL,
    "alici" VARCHAR(120) NOT NULL,
    "konu" VARCHAR(120) NOT NULL,
    "icerik" TEXT NOT NULL,
    "zaman" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bildirim_pkey" PRIMARY KEY ("bildirim_id")
);

-- CreateTable
CREATE TABLE "islem_gunlugu" (
    "gunluk_id" SERIAL NOT NULL,
    "personel_id" INTEGER,
    "islem" VARCHAR(60) NOT NULL,
    "ayrinti" TEXT NOT NULL,
    "zaman" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "islem_gunlugu_pkey" PRIMARY KEY ("gunluk_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "personel_eposta_key" ON "personel"("eposta");

-- CreateIndex
CREATE UNIQUE INDEX "musteri_kimlik_ozeti_key" ON "musteri"("kimlik_ozeti");

-- CreateIndex
CREATE UNIQUE INDEX "arac_sinifi_ad_key" ON "arac_sinifi"("ad");

-- CreateIndex
CREATE UNIQUE INDEX "arac_plaka_key" ON "arac"("plaka");

-- CreateIndex
CREATE UNIQUE INDEX "rezervasyon_rezervasyon_no_key" ON "rezervasyon"("rezervasyon_no");

-- CreateIndex
CREATE INDEX "rezervasyon_sinif_id_alis_zamani_iade_zamani_idx" ON "rezervasyon"("sinif_id", "alis_zamani", "iade_zamani");

-- CreateIndex
CREATE INDEX "rezervasyon_arac_id_idx" ON "rezervasyon"("arac_id");

-- CreateIndex
CREATE UNIQUE INDEX "kiralama_rezervasyon_id_key" ON "kiralama"("rezervasyon_id");

-- CreateIndex
CREATE UNIQUE INDEX "kiralama_sozlesme_no_key" ON "kiralama"("sozlesme_no");

-- CreateIndex
CREATE UNIQUE INDEX "kontrol_formu_kiralama_id_tip_key" ON "kontrol_formu"("kiralama_id", "tip");

-- CreateIndex
CREATE UNIQUE INDEX "ceza_belge_no_key" ON "ceza"("belge_no");

-- AddForeignKey
ALTER TABLE "personel" ADD CONSTRAINT "personel_sube_id_fkey" FOREIGN KEY ("sube_id") REFERENCES "sube"("sube_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surucu" ADD CONSTRAINT "surucu_musteri_id_fkey" FOREIGN KEY ("musteri_id") REFERENCES "musteri"("musteri_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arac" ADD CONSTRAINT "arac_sinif_id_fkey" FOREIGN KEY ("sinif_id") REFERENCES "arac_sinifi"("sinif_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arac" ADD CONSTRAINT "arac_sube_id_fkey" FOREIGN KEY ("sube_id") REFERENCES "sube"("sube_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_musteri_id_fkey" FOREIGN KEY ("musteri_id") REFERENCES "musteri"("musteri_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_surucu_id_fkey" FOREIGN KEY ("surucu_id") REFERENCES "surucu"("surucu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_sinif_id_fkey" FOREIGN KEY ("sinif_id") REFERENCES "arac_sinifi"("sinif_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_arac_id_fkey" FOREIGN KEY ("arac_id") REFERENCES "arac"("arac_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_alis_sube_id_fkey" FOREIGN KEY ("alis_sube_id") REFERENCES "sube"("sube_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_iade_sube_id_fkey" FOREIGN KEY ("iade_sube_id") REFERENCES "sube"("sube_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon_hizmet" ADD CONSTRAINT "rezervasyon_hizmet_rezervasyon_id_fkey" FOREIGN KEY ("rezervasyon_id") REFERENCES "rezervasyon"("rezervasyon_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon_hizmet" ADD CONSTRAINT "rezervasyon_hizmet_hizmet_id_fkey" FOREIGN KEY ("hizmet_id") REFERENCES "ek_hizmet"("hizmet_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kiralama" ADD CONSTRAINT "kiralama_rezervasyon_id_fkey" FOREIGN KEY ("rezervasyon_id") REFERENCES "rezervasyon"("rezervasyon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kiralama_surucu" ADD CONSTRAINT "kiralama_surucu_kiralama_id_fkey" FOREIGN KEY ("kiralama_id") REFERENCES "kiralama"("kiralama_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kiralama_surucu" ADD CONSTRAINT "kiralama_surucu_surucu_id_fkey" FOREIGN KEY ("surucu_id") REFERENCES "surucu"("surucu_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kontrol_formu" ADD CONSTRAINT "kontrol_formu_kiralama_id_fkey" FOREIGN KEY ("kiralama_id") REFERENCES "kiralama"("kiralama_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kontrol_formu" ADD CONSTRAINT "kontrol_formu_personel_id_fkey" FOREIGN KEY ("personel_id") REFERENCES "personel"("personel_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasar" ADD CONSTRAINT "hasar_arac_id_fkey" FOREIGN KEY ("arac_id") REFERENCES "arac"("arac_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasar" ADD CONSTRAINT "hasar_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "kontrol_formu"("form_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotograf" ADD CONSTRAINT "fotograf_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "kontrol_formu"("form_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotograf" ADD CONSTRAINT "fotograf_hasar_id_fkey" FOREIGN KEY ("hasar_id") REFERENCES "hasar"("hasar_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "odeme" ADD CONSTRAINT "odeme_rezervasyon_id_fkey" FOREIGN KEY ("rezervasyon_id") REFERENCES "rezervasyon"("rezervasyon_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "odeme" ADD CONSTRAINT "odeme_ceza_id_fkey" FOREIGN KEY ("ceza_id") REFERENCES "ceza"("ceza_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ceza" ADD CONSTRAINT "ceza_arac_id_fkey" FOREIGN KEY ("arac_id") REFERENCES "arac"("arac_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ceza" ADD CONSTRAINT "ceza_kiralama_id_fkey" FOREIGN KEY ("kiralama_id") REFERENCES "kiralama"("kiralama_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bakim" ADD CONSTRAINT "bakim_arac_id_fkey" FOREIGN KEY ("arac_id") REFERENCES "arac"("arac_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bildirim" ADD CONSTRAINT "bildirim_musteri_id_fkey" FOREIGN KEY ("musteri_id") REFERENCES "musteri"("musteri_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "islem_gunlugu" ADD CONSTRAINT "islem_gunlugu_personel_id_fkey" FOREIGN KEY ("personel_id") REFERENCES "personel"("personel_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Raporun 7.4. bölümündeki bütünlük kuralları (Prisma şemasıyla ifade edilemeyenler)
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Çifte rezervasyon engeli: aynı araç, etkin durumdaki zaman aralığı çakışan iki rezervasyona atanamaz.
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_arac_cakisma_yok"
  EXCLUDE USING gist ("arac_id" WITH =, tstzrange("alis_zamani", "iade_zamani") WITH &&)
  WHERE ("arac_id" IS NOT NULL AND "durum" IN ('BEKLEMEDE', 'ONAYLANDI', 'KIRADA'));

ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_tarih_sirasi" CHECK ("iade_zamani" > "alis_zamani");

-- Ödeme ya bir rezervasyona ya da bir cezaya bağlıdır (tam olarak biri).
ALTER TABLE "odeme" ADD CONSTRAINT "odeme_tek_baglanti"
  CHECK (("rezervasyon_id" IS NOT NULL) <> ("ceza_id" IS NOT NULL));
ALTER TABLE "odeme" ADD CONSTRAINT "odeme_tutar_pozitif" CHECK ("tutar" > 0);

ALTER TABLE "kontrol_formu" ADD CONSTRAINT "kontrol_formu_yakit" CHECK ("yakit_seviyesi" BETWEEN 0 AND 8);
ALTER TABLE "kontrol_formu" ADD CONSTRAINT "kontrol_formu_km" CHECK ("km" >= 0);
ALTER TABLE "arac" ADD CONSTRAINT "arac_km" CHECK ("km" >= 0);

-- Yönetmelik: depozito en fazla 3 günlük kira, günlük km sınırı en az 150 km.
ALTER TABLE "arac_sinifi" ADD CONSTRAINT "arac_sinifi_depozito_siniri" CHECK ("depozito" <= 3 * "gunluk_fiyat");
ALTER TABLE "arac_sinifi" ADD CONSTRAINT "arac_sinifi_km_siniri" CHECK ("gunluk_km_limiti" >= 150);
ALTER TABLE "arac_sinifi" ADD CONSTRAINT "arac_sinifi_fiyat" CHECK ("gunluk_fiyat" > 0);

ALTER TABLE "ceza" ADD CONSTRAINT "ceza_tutar_pozitif" CHECK ("tutar" > 0);
ALTER TABLE "rezervasyon_hizmet" ADD CONSTRAINT "rezervasyon_hizmet_adet" CHECK ("adet" >= 1);
