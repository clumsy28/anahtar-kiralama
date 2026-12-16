"use server";

import { refresh } from "next/cache";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { gunlugeYaz, kullaniciGetir } from "@/lib/yetki";

/** İG-12: provizyon iadeden sonra en geç 7 gün içinde kaldırılır; mahsup edilecek kalem önceden bildirilir. */
export async function provizyonKaldir(kiralamaId: number, fd: FormData) {
  const k = await kullaniciGetir();
  const kir = await db.kiralama.findUnique({ where: { id: kiralamaId }, include: { rezervasyon: { include: { musteri: true, odemeler: true } } } });
  if (!kir || kir.durum !== "KAPANDI" || kir.depozitoIadeZamani) return;
  const provizyon = kir.rezervasyon.odemeler.find((o) => o.tur === "PROVIZYON" && o.durum === "BASARILI");
  const mahsup = Math.min(Math.max(0, Number(fd.get("mahsup")) || 0), provizyon ? Number(provizyon.tutar) : 0);
  const aciklama = String(fd.get("aciklama") ?? "").trim().slice(0, 120) || "HGS geçişleri";
  const yapildi = await db.$transaction(async (tx) => {
    // Form iki kez gönderilirse mahsup ve iade ikinci kez yazılmasın.
    const g = await tx.kiralama.updateMany({ where: { id: kir.id, durum: "KAPANDI", depozitoIadeZamani: null }, data: { depozitoIadeZamani: new Date() } });
    if (g.count === 0) return false;
    if (mahsup > 0) {
      await bildir(tx, { musteriId: kir.rezervasyon.musteriId, telefon: kir.rezervasyon.musteri.telefon, eposta: kir.rezervasyon.musteri.eposta,
        konu: `Depozitodan mahsup bildirimi (${kir.sozlesmeNo})`, icerik: `${aciklama} için ${tl(mahsup)} depozitonuzdan mahsup edilecektir. Kalan provizyon kaldırılmıştır.` });
      await tx.odeme.create({ data: { rezervasyonId: kir.rezervasyonId, tur: "EK_UCRET", tutar: mahsup, yontem: "KART", posReferans: "MAHSUP", durum: "BASARILI" } });
    }
    if (provizyon) await tx.odeme.create({ data: { rezervasyonId: kir.rezervasyonId, tur: "PROVIZYON_IADE", tutar: Number(provizyon.tutar), yontem: "KART", posReferans: "PRV-IADE", durum: "IADE" } });
    return true;
  });
  if (!yapildi) return;
  await gunlugeYaz(k.id, "PROVIZYON", `${kir.sozlesmeNo} provizyonu kaldırıldı${mahsup ? `, ${tl(mahsup)} mahsup` : ""}`);
  refresh();
}
