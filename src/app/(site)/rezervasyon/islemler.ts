"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { aramaCoz } from "@/lib/arama";
import { db } from "@/lib/db";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikCoz, kimlikOzeti, kimlikSifrele, normalleKimlik, tcknGecerliMi } from "@/lib/kimlik";
import { musaitAdet, rezervasyonNoUret } from "@/lib/kurallar";
import { aktifUye } from "@/lib/uyelik";
import { yilFarki } from "@/lib/zaman";

export type FormDurumu = { hata?: string; alanlar?: Record<string, string> };

const Sema = z.object({
  sinif: z.coerce.number().int().positive(),
  adSoyad: z.string().trim().min(5, "Ad soyad en az 5 karakter olmalı.").max(80),
  // Üye kendi adına kiralıyorsa boş bırakabilir; hesabındaki kimlik numarası kullanılır.
  kimlik: z.string().trim().max(20),
  dogumTarihi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Doğum tarihini girin."),
  ehliyetTarihi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ehliyet veriliş tarihini girin."),
  ehliyetNo: z.string().trim().min(4, "Ehliyet numarasını girin.").max(20),
  telefon: z.string().trim().regex(/^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, "Cep telefonunu 05xx xxx xx xx biçiminde girin."),
  eposta: z.string().trim().email("Geçerli bir e-posta girin."),
  adres: z.string().trim().min(8, "Tebligat adresi gereklidir (trafik cezalarının doğru kişiye ulaşması için)."),
  aydinlatma: z.literal("on", { message: "Devam etmek için ön bilgilendirme formunu ve aydınlatma metnini okuduğunuzu onaylayın." }),
  kampanya: z.string().optional(),
});

export async function rezervasyonOlustur(_onceki: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ham = Object.fromEntries(fd.entries()) as Record<string, string>;
  const { p, hata } = aramaCoz(ham);
  if (!p) return { hata, alanlar: ham };
  const sonuc = Sema.safeParse(ham);
  if (!sonuc.success) return { hata: sonuc.error.issues[0]?.message, alanlar: ham };
  const v = sonuc.data;
  const u = await aktifUye();
  const uyeKaydi = u ? await db.musteri.findUnique({ where: { id: u.id } }) : null;
  const kimlik = v.kimlik || (uyeKaydi ? kimlikCoz(uyeKaydi.kimlikVergiNo) : "");
  if (kimlik.length < 6) return { hata: "Kimlik / pasaport numarasını girin.", alanlar: ham };
  if (!tcknGecerliMi(kimlik)) return { hata: "T.C. kimlik numarası geçerli görünmüyor. Yabancı uyruklu müşteriler pasaport numarası girebilir.", alanlar: ham };

  const [sinif, subeSayisi] = await Promise.all([
    db.aracSinifi.findUnique({ where: { id: v.sinif } }),
    db.sube.count({ where: { id: { in: [p.alisSube, p.iadeSube] } } }),
  ]);
  if (!sinif) return { hata: "Araç sınıfı bulunamadı.", alanlar: ham };
  if (subeSayisi < (p.alisSube === p.iadeSube ? 1 : 2)) return { hata: "Alış veya iade noktası bulunamadı. Lütfen aramayı yeniden yapın.", alanlar: ham };

  // İG-04: yaş, ehliyet yılı ve kara liste kontrolü (rezervasyon anında)
  const dogum = new Date(`${v.dogumTarihi}T00:00:00Z`), ehliyet = new Date(`${v.ehliyetTarihi}T00:00:00Z`);
  const yas = yilFarki(dogum, p.alis), ehliyetYili = yilFarki(ehliyet, p.alis);
  if (yas < sinif.minYas) return { hata: `${sinif.ad} sınıfı için sürücünün en az ${sinif.minYas} yaşında olması gerekir (alış tarihinde ${yas}).`, alanlar: ham };
  if (ehliyetYili < sinif.minEhliyetYili) return { hata: `${sinif.ad} sınıfı için en az ${sinif.minEhliyetYili} yıllık ehliyet gerekir (alış tarihinde ${ehliyetYili} yıl).`, alanlar: ham };
  const ozet = kimlikOzeti(kimlik);
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: ozet } });
  if (mevcut?.karaListe || uyeKaydi?.karaListe) return { hata: "Bu kimlik bilgisiyle çevrim içi rezervasyon yapılamıyor. Lütfen şubemizi arayın.", alanlar: ham };

  const hizmetler = await db.ekHizmet.findMany();
  const secilen = hizmetler.filter((h) => fd.get(`hizmet_${h.id}`) === "on");
  const fiyat = fiyatHesapla(
    { gunlukFiyat: Number(sinif.gunlukFiyat), depozito: Number(sinif.depozito), gunlukKmLimiti: sinif.gunlukKmLimiti },
    p.alis, p.iade,
    secilen.map((h) => ({ ad: h.ad, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi, adet: 1 })),
  );
  const telefon = v.telefon.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");

  let no = "";
  try {
    no = await db.$transaction(async (tx) => {
      // Aynı sınıfa aynı anda gelen iki talep sırayla işlensin (müsaitlik yeniden kontrol edilir)
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${sinif.id})`;
      const m = await musaitAdet(tx, sinif.id, p.alis, p.iade);
      if (m.musait <= 0) throw new Error("DOLU");
      // Giriş yapmış üyede kiracı üyenin kendisidir; sürücü başka biri olabilir. Üyenin giriş e-postası buradan değişmez.
      const kiraci = uyeKaydi ?? mevcut;
      const musteri = kiraci
        ? await tx.musteri.update({ where: { id: kiraci.id }, data: {
            telefon, ...(kiraci.parolaOzeti ? {} : { eposta: v.eposta }), adres: v.adres, kvkkOnayZamani: new Date(), kampanyaOnayi: v.kampanya === "on",
          } })
        : await tx.musteri.create({ data: {
            tur: "BIREYSEL", adUnvan: v.adSoyad, kimlikVergiNo: kimlikSifrele(kimlik), kimlikOzeti: ozet,
            kimlikSon4: normalleKimlik(kimlik).slice(-4), telefon, eposta: v.eposta, adres: v.adres,
            kvkkOnayZamani: new Date(), kampanyaOnayi: v.kampanya === "on",
          } });
      const surucu = await tx.surucu.create({ data: {
        musteriId: musteri.id, adSoyad: v.adSoyad, kimlikNo: kimlikSifrele(kimlik), dogumTarihi: dogum,
        ehliyetNo: v.ehliyetNo, ehliyetTarihi: ehliyet,
      } });
      for (let deneme = 0; deneme < 5; deneme++) {
        const aday = rezervasyonNoUret(p.alis);
        if (await tx.rezervasyon.findUnique({ where: { rezervasyonNo: aday } })) continue;
        await tx.rezervasyon.create({ data: {
          rezervasyonNo: aday, musteriId: musteri.id, surucuId: surucu.id, sinifId: sinif.id,
          alisSubeId: p.alisSube, iadeSubeId: p.iadeSube, alisZamani: p.alis, iadeZamani: p.iade,
          kanal: "WEB", tutar: fiyat.toplam, durum: "BEKLEMEDE",
          hizmetler: { create: secilen.map((h) => ({ hizmetId: h.id, adet: 1, birimFiyat: h.fiyat })) },
        } });
        return aday;
      }
      throw new Error("NO");
    });
  } catch (e) {
    if (e instanceof Error && e.message === "DOLU") return { hata: "Üzgünüz, bu sınıftaki son araç az önce başka bir müşteri tarafından ayrıldı. Lütfen başka bir sınıf seçin.", alanlar: ham };
    throw e;
  }
  redirect(`/odeme/${no}`);
}
