"use server";

import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { BEKLEME_SURESI_MS } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";

/** Test ödemesi: gerçek bir sanal POS çağrılmaz; sonuç kullanıcının seçimine göre belirlenir (Şekil 11.5). */
export async function odemeyiSonuclandir(no: string, basarili: boolean) {
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: no }, include: { musteri: true, sinif: true, alisSube: true } });
  if (!rz || rz.durum !== "BEKLEMEDE") redirect(`/rezervasyon/${no}`);
  if (Date.now() - rz.olusturmaZamani.getTime() > BEKLEME_SURESI_MS) {
    await db.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: "30 dakika içinde ödeme yapılmadı" } });
    redirect(`/rezervasyon/${no}`);
  }
  const kapora = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani).kapora;
  const referans = `TEST-${Math.floor(100000 + Math.random() * 900000)}`;
  if (!basarili) {
    await db.$transaction([
      db.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: kapora, yontem: "KART", posReferans: referans, durum: "BASARISIZ" } }),
      db.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: "Ödeme alınamadı" } }),
    ]);
    redirect(`/rezervasyon/${no}?odeme=basarisiz`);
  }
  await db.$transaction(async (tx) => {
    await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: kapora, yontem: "KART", posReferans: referans, durum: "BASARILI" } });
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "ONAYLANDI" } });
    await bildir(tx, {
      musteriId: rz.musteriId, telefon: rz.musteri.telefon, eposta: rz.musteri.eposta,
      konu: `Rezervasyonunuz onaylandı: ${no}`,
      icerik: `Anahtar Araç Kiralama: ${no} numaralı ${rz.sinif.ad} rezervasyonunuz onaylandı. Alış: ${rz.alisSube.ad}, ${yaz.uzun(rz.alisZamani)}. Kapora: ${tl(kapora)}. Ücretsiz iptal alıştan 24 saat öncesine kadar geçerlidir.`,
    });
  });
  redirect(`/rezervasyon/${no}?odeme=tamam`);
}
