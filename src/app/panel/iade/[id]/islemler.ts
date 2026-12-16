"use server";

import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { ekUcretHesapla, fiyatHesapla } from "@/lib/fiyat";
import { gunlugeYaz, kullaniciGetir } from "@/lib/yetki";

export type IadeDurumu = { hata?: string };

/** UC-10 Aracı İade Al (UC-11 hasar kaydı ve UC-12 ek ücret hesabı dahil). */
export async function iadeTamamla(kiralamaId: number, _o: IadeDurumu, fd: FormData): Promise<IadeDurumu> {
  const k = await kullaniciGetir();
  const kir = await db.kiralama.findUnique({ where: { id: kiralamaId }, include: { rezervasyon: { include: { sinif: true, arac: true, musteri: true } }, formlar: true } });
  if (!kir || kir.durum !== "ACIK") return { hata: "Bu kiralama zaten kapanmış." };
  const rz = kir.rezervasyon, teslim = kir.formlar.find((x) => x.tip === "TESLIM");
  if (!teslim || !rz.arac) return { hata: "Teslim belgesi bulunamadı." };
  const km = Number(fd.get("km")), yakit = Number(fd.get("yakit"));
  const hasarlar = JSON.parse(String(fd.get("hasarlar") ?? "[]")) as { bolge: string; tur: string; x: number; y: number }[];
  const fotolar = JSON.parse(String(fd.get("fotolar") ?? "[]")) as { aciklama: string; veri: string }[];
  if (!Number.isInteger(km) || km < teslim.km) return { hata: `İade km'si teslimdeki km'den (${teslim.km.toLocaleString("tr-TR")}) düşük olamaz.` };
  if (km - teslim.km > 30000) return { hata: `İade km'si teslimdeki km'den (${teslim.km.toLocaleString("tr-TR")}) 30.000 km'den fazla yüksek görünüyor; değeri kontrol edin.` };
  if (!(yakit >= 0 && yakit <= 8)) return { hata: "Yakıt seviyesini seçin." };
  if (fd.get("musteriOnay") !== "on") return { hata: "Müşterinin iade belgesini ve hesap dökümünü gördüğünü işaretleyin." };
  const simdi = new Date();
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const ek = ekUcretHesapla({ planlananIade: rz.iadeZamani, gercekIade: simdi, cikisKm: teslim.km, donusKm: km, cikisYakit: teslim.yakitSeviyesi, donusYakit: yakit, kmHakki: f.kmHakki, kmAsimUcreti: Number(rz.sinif.kmAsimUcreti), gunlukFiyat: f.gunlukFiyat });
  const kaydedildi = await db.$transaction(async (tx) => {
    const form = await tx.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId: k.id, tip: "IADE", zaman: simdi, km, yakitSeviyesi: yakit } });
    for (const h of hasarlar) await tx.hasar.create({ data: { aracId: rz.arac!.id, formId: form.id, bolge: h.bolge.slice(0, 40), tur: h.tur as never, konumX: Math.round(h.x), konumY: Math.round(h.y), durum: "ACIK" } });
    if (fotolar.length) await tx.fotograf.createMany({ data: fotolar.slice(0, 12).map((p) => ({ formId: form.id, aciklama: p.aciklama.slice(0, 40), dosyaYolu: p.veri })) });
    if (ek.toplam > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "EK_UCRET", tutar: ek.toplam, yontem: "KART", posReferans: `TEST-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.kiralama.update({ where: { id: kir.id }, data: { durum: "KAPANDI", toplamTutar: Number(kir.toplamTutar) + ek.toplam } });
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "TAMAMLANDI" } });
    await tx.arac.update({ where: { id: rz.arac!.id }, data: { km, durum: hasarlar.length ? "BAKIMDA" : "HAZIRLIKTA", subeId: rz.iadeSubeId } });
    await bildir(tx, { musteriId: rz.musteriId, eposta: rz.musteri.eposta, konu: `Taşıt iade belgeniz ve hesap dökümü (${kir.sozlesmeNo})`,
      icerik: `İade: ${km.toLocaleString("tr-TR")} km (${ek.yapilanKm.toLocaleString("tr-TR")} km kullanım), yakıt ${yakit}/8. ${ek.kalemler.length ? `Ek ücretler: ${ek.kalemler.map((x) => `${x.ad} ${tl(x.tutar)}`).join(", ")}.` : "Ek ücret yok."} ${hasarlar.length ? "Yeni hasar kaydedildi; bağımsız ekspertiz raporu çıkmadan size bir bedel yansıtılmaz." : ""} Depozito provizyonu en geç 7 gün içinde kaldırılacaktır.` });
    return true;
  }).catch((e) => {
    console.error("İade kaydedilemedi", e);
    return false;
  });
  if (!kaydedildi) return { hata: "İade kaydedilemedi. Girdiğiniz bilgileri kontrol edip yeniden deneyin." };
  await gunlugeYaz(k.id, "IADE", `${kir.sozlesmeNo} iade alındı, ek ücret ${tl(ek.toplam)}${hasarlar.length ? `, ${hasarlar.length} yeni hasar` : ""}`);
  redirect(`/panel/kiralamalar/${kir.id}?islem=iade`);
}
