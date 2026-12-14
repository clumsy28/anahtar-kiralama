import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { aramaCoz, type AramaParam } from "@/lib/arama";
import { db } from "@/lib/db";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikOzeti, kimlikSifrele, normalleKimlik, tcknGecerliMi } from "@/lib/kimlik";
import { musaitAdet, rezervasyonNoUret } from "@/lib/kurallar";
import { yilFarki } from "@/lib/zaman";
import { HizmetHatasi, sinifFiyatGirdisi, telefonBicimle } from "./ortak";

type Tx = Prisma.TransactionClient;
type Sinif = Prisma.AracSinifiGetPayload<object>;
type Musteri = Prisma.MusteriGetPayload<object>;
type EkHizmet = Prisma.EkHizmetGetPayload<object>;

/** Web sitesi ve mobil uygulamadaki müşteri formu için ortak doğrulama şeması. */
export const MusteriFormSemasi = z.object({
  sinif: z.coerce.number().int().positive(),
  adSoyad: z.string().trim().min(5, "Ad soyad en az 5 karakter olmalı.").max(80),
  kimlik: z.string().trim().min(6, "Kimlik / pasaport numarasını girin.").max(20),
  dogumTarihi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Doğum tarihini girin."),
  ehliyetTarihi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ehliyet veriliş tarihini girin."),
  ehliyetNo: z.string().trim().min(4, "Ehliyet numarasını girin.").max(20),
  telefon: z.string().trim().regex(/^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, "Cep telefonunu 05xx xxx xx xx biçiminde girin."),
  eposta: z.string().trim().email("Geçerli bir e-posta girin."),
  adres: z.string().trim().min(8, "Tebligat adresi gereklidir (trafik cezalarının doğru kişiye ulaşması için)."),
  aydinlatma: z.literal("on", { message: "Devam etmek için ön bilgilendirme formunu ve aydınlatma metnini okuduğunuzu onaylayın." }),
  kampanya: z.string().optional(),
});

type SurucuBilgisi = {
  adSoyad: string; kimlik: string; dogum: Date; ehliyet: Date; ehliyetNo: string;
  telefon: string; eposta?: string | null; adres?: string | null; kampanya?: boolean; kvkkOnay?: boolean;
};

/** İG-04: sürücünün yaşı ve ehliyet yılı, alış tarihine göre sınıfın alt sınırlarını sağlamalı. */
export function surucuKontrolu(sinif: Sinif, dogum: Date, ehliyet: Date, alis: Date) {
  if (Number.isNaN(dogum.getTime()) || Number.isNaN(ehliyet.getTime())) throw new HizmetHatasi("Doğum ve ehliyet tarihlerini girin.");
  const yas = yilFarki(dogum, alis), ehliyetYili = yilFarki(ehliyet, alis);
  if (yas < sinif.minYas) throw new HizmetHatasi(`${sinif.ad} sınıfı için sürücünün en az ${sinif.minYas} yaşında olması gerekir (alış tarihinde ${yas}).`);
  if (ehliyetYili < sinif.minEhliyetYili) throw new HizmetHatasi(`${sinif.ad} sınıfı için en az ${sinif.minEhliyetYili} yıllık ehliyet gerekir (alış tarihinde ${ehliyetYili} yıl).`);
}

/**
 * Müşteri, sürücü ve rezervasyon kayıtlarını tek işlemde oluşturur. Aynı sınıfa aynı anda gelen iki talep
 * danışma kilidiyle sırayla işlenir ve müsaitlik kilidin içinde yeniden sayılır (çifte rezervasyon önlemi).
 */
async function rezervasyonKaydet(o: {
  sinif: Sinif; p: AramaParam; surucu: SurucuBilgisi; mevcut: Musteri | null;
  kanal: "WEB" | "MOBIL" | "TELEFON" | "OFIS" | "ACENTE" | "KURUMSAL"; durum: "BEKLEMEDE" | "ONAYLANDI";
  tutar: number; hizmetler: EkHizmet[]; sonra?: (tx: Tx, r: { id: number; rezervasyonNo: string }, musteriId: number) => Promise<void>;
}): Promise<{ id: number; no: string }> {
  const { sinif, p, surucu: s, mevcut } = o;
  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${sinif.id})`;
      if ((await musaitAdet(tx, sinif.id, p.alis, p.iade)).musait <= 0) throw new Error("DOLU");
      const onaylar = {
        ...(s.kvkkOnay ? { kvkkOnayZamani: new Date() } : {}),
        ...(s.kampanya !== undefined ? { kampanyaOnayi: s.kampanya } : {}),
      };
      const musteri = mevcut
        ? await tx.musteri.update({ where: { id: mevcut.id }, data: {
            telefon: s.telefon, ...(s.eposta ? { eposta: s.eposta } : {}), ...(s.adres ? { adres: s.adres } : {}), ...onaylar,
          } })
        : await tx.musteri.create({ data: {
            tur: "BIREYSEL", adUnvan: s.adSoyad, kimlikVergiNo: kimlikSifrele(s.kimlik), kimlikOzeti: kimlikOzeti(s.kimlik),
            kimlikSon4: normalleKimlik(s.kimlik).slice(-4), telefon: s.telefon, eposta: s.eposta || null, adres: s.adres || null,
            kvkkOnayZamani: new Date(), kampanyaOnayi: s.kampanya ?? false,
          } });
      const surucu = await tx.surucu.create({ data: {
        musteriId: musteri.id, adSoyad: s.adSoyad, kimlikNo: kimlikSifrele(s.kimlik), dogumTarihi: s.dogum,
        ehliyetNo: s.ehliyetNo || "-", ehliyetTarihi: s.ehliyet,
      } });
      for (let deneme = 0; deneme < 5; deneme++) {
        const aday = rezervasyonNoUret(p.alis);
        if (await tx.rezervasyon.findUnique({ where: { rezervasyonNo: aday } })) continue;
        const r = await tx.rezervasyon.create({ data: {
          rezervasyonNo: aday, musteriId: musteri.id, surucuId: surucu.id, sinifId: sinif.id,
          alisSubeId: p.alisSube, iadeSubeId: p.iadeSube, alisZamani: p.alis, iadeZamani: p.iade,
          kanal: o.kanal, tutar: o.tutar, durum: o.durum,
          hizmetler: { create: o.hizmetler.map((h) => ({ hizmetId: h.id, adet: 1, birimFiyat: h.fiyat })) },
        } });
        await o.sonra?.(tx, r, musteri.id);
        return { id: r.id, no: aday };
      }
      throw new Error("NO");
    });
  } catch (e) {
    if (e instanceof Error && e.message === "DOLU") {
      throw new HizmetHatasi("Üzgünüz, bu sınıftaki son araç az önce başka bir müşteri tarafından ayrıldı. Lütfen başka bir sınıf seçin.", 409);
    }
    throw e;
  }
}

/**
 * UC-02 Rezervasyon Yap (çevrim içi kanal): web sitesi ve mobil uygulama bu fonksiyonu kullanır.
 * Rezervasyon BEKLEMEDE durumunda açılır; 30 dakika içinde kapora ödenmezse iptal edilir.
 */
export async function cevrimiciRezervasyon(ham: Record<string, string>, hizmetIdleri: number[], kanal: "WEB" | "MOBIL") {
  const { p, hata } = aramaCoz(ham);
  if (!p) throw new HizmetHatasi(hata ?? "Arama bilgileri eksik.", 400);
  const sonuc = MusteriFormSemasi.safeParse(ham);
  if (!sonuc.success) throw new HizmetHatasi(sonuc.error.issues[0]?.message ?? "Form eksik.");
  const v = sonuc.data;
  if (!tcknGecerliMi(v.kimlik)) throw new HizmetHatasi("T.C. kimlik numarası geçerli görünmüyor. Yabancı uyruklu müşteriler pasaport numarası girebilir.");
  const sinif = await db.aracSinifi.findUnique({ where: { id: v.sinif } });
  if (!sinif) throw new HizmetHatasi("Araç sınıfı bulunamadı.", 404);
  const dogum = new Date(`${v.dogumTarihi}T00:00:00Z`), ehliyet = new Date(`${v.ehliyetTarihi}T00:00:00Z`);
  surucuKontrolu(sinif, dogum, ehliyet, p.alis);
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: kimlikOzeti(v.kimlik) } });
  if (mevcut?.karaListe) throw new HizmetHatasi("Bu kimlik bilgisiyle çevrim içi rezervasyon yapılamıyor. Lütfen şubemizi arayın.", 403);

  const secilen = await db.ekHizmet.findMany({ where: { id: { in: hizmetIdleri } } });
  const fiyat = fiyatHesapla(sinifFiyatGirdisi(sinif), p.alis, p.iade,
    secilen.map((h) => ({ ad: h.ad, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi, adet: 1 })));
  const r = await rezervasyonKaydet({
    sinif, p, mevcut, kanal, durum: "BEKLEMEDE", tutar: fiyat.toplam, hizmetler: secilen,
    surucu: { adSoyad: v.adSoyad, kimlik: v.kimlik, dogum, ehliyet, ehliyetNo: v.ehliyetNo, telefon: telefonBicimle(v.telefon),
      eposta: v.eposta, adres: v.adres, kampanya: v.kampanya === "on", kvkkOnay: true },
  });
  return { ...r, fiyat };
}

/** UC-02 personel tarafı: telefonla veya ofiste gelen rezervasyon. Kapora alınmadan ONAYLANDI olarak kaydedilir. */
export async function personelRezervasyonu(o: {
  p: AramaParam; sinifId: number; kanal: "TELEFON" | "OFIS" | "ACENTE" | "KURUMSAL";
  surucu: Omit<SurucuBilgisi, "kampanya" | "kvkkOnay">; karaListeOnay: boolean;
  sonra: (tx: Tx, r: { id: number; rezervasyonNo: string }, musteriId: number, sinif: Sinif, toplam: number) => Promise<void>;
}) {
  const sinif = await db.aracSinifi.findUnique({ where: { id: o.sinifId } });
  if (!sinif) throw new HizmetHatasi("Sınıf seçin.");
  if (!o.surucu.adSoyad || o.surucu.adSoyad.length < 5) throw new HizmetHatasi("Müşteri adını girin.");
  if (!tcknGecerliMi(o.surucu.kimlik)) throw new HizmetHatasi("Kimlik / pasaport numarası geçerli değil.");
  if (!/^0?5\d{9}$/.test(o.surucu.telefon.replace(/\s+/g, ""))) throw new HizmetHatasi("Cep telefonunu kontrol edin.");
  surucuKontrolu(sinif, o.surucu.dogum, o.surucu.ehliyet, o.p.alis);
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: kimlikOzeti(o.surucu.kimlik) } });
  if (mevcut?.karaListe && !o.karaListeOnay) {
    throw new HizmetHatasi(`Bu müşteri kara listede: ${mevcut.karaListeNotu ?? ""}. Devam etmek için yönetici onayını işaretleyin.`);
  }
  const fiyat = fiyatHesapla(sinifFiyatGirdisi(sinif), o.p.alis, o.p.iade);
  try {
    return await rezervasyonKaydet({
      sinif, p: o.p, mevcut, kanal: o.kanal, durum: "ONAYLANDI", tutar: fiyat.toplam, hizmetler: [],
      surucu: { ...o.surucu, telefon: telefonBicimle(o.surucu.telefon) },
      sonra: (tx, r, musteriId) => o.sonra(tx, r, musteriId, sinif, fiyat.toplam),
    });
  } catch (e) {
    if (e instanceof HizmetHatasi && e.durum === 409) throw new HizmetHatasi("Bu tarihlerde bu sınıfta müsait araç yok.", 409);
    throw e;
  }
}
