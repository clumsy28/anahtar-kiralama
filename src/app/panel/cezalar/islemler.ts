"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { CEZA_TURU, tl } from "@/lib/etiketler";
import { tarihDegeri, trGunAnahtari, trTarihSaat, yaz } from "@/lib/zaman";
import { gunlugeYaz, yetkiIste } from "@/lib/yetki";

export type CezaFormDurumu = { hata?: string; alanlar?: Record<string, string> };

/** UC-13 Ceza / HGS Kaydı Gir + UC-14 Kiralama ile Eşleştir (Şekil 11.6, Düzey 2 VAD 5.1–5.4). */
export async function cezaKaydet(_o: CezaFormDurumu, fd: FormData): Promise<CezaFormDurumu> {
  const k = await yetkiIste("OPERASYON");
  const v = Object.fromEntries(fd.entries()) as Record<string, string>;
  const hata = (m: string) => ({ hata: m, alanlar: v });
  const plaka = (v.plaka ?? "").toUpperCase().replace(/\s+/g, " ").trim();
  const arac = await db.arac.findUnique({ where: { plaka } });
  if (!arac) return hata(`${plaka || "Bu"} plakalı bir araç filoda yok.`);
  const tur = v.tur as "TRAFIK" | "HGS_OGS" | "OTOPARK";
  if (!CEZA_TURU[tur]) return hata("Tür seçin.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.ihlalTarih ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(v.tebligTarih ?? "") || !/^(\d{2}:\d{2})?$/.test(v.ihlalSaat ?? "")) return hata("İhlal ve tebliğ tarihlerini girin.");
  const ihlal = trTarihSaat(v.ihlalTarih, v.ihlalSaat || "00:00");
  // Tebliğ tarihi yalnızca gün olarak saklanır; İstanbul gece yarısı kullanılırsa veritabanına bir önceki gün yazılır.
  const teblig = tarihDegeri(v.tebligTarih);
  if (Number.isNaN(ihlal.getTime()) || Number.isNaN(teblig.getTime())) return hata("İhlal ve tebliğ tarihlerini girin.");
  if (teblig < new Date(ihlal.getTime() - 24 * 3600_000)) return hata("Tebliğ tarihi ihlalden önce olamaz.");
  if (ihlal.getTime() > Date.now() || v.tebligTarih > trGunAnahtari(new Date())) return hata("İhlal ve tebliğ tarihi bugünden sonra olamaz.");
  const tutar = Number(String(v.tutar).replace(/\./g, "").replace(",", "."));
  if (!(tutar > 0)) return hata("Tutarı girin.");
  if (tutar > 1_000_000) return hata("Tutar çok yüksek görünüyor; değeri kontrol edin.");
  if (!v.belgeNo?.trim()) return hata("Belge / tutanak numarasını girin.");
  if (v.belgeNo.trim().length > 30) return hata("Belge / tutanak numarası en fazla 30 karakter olabilir.");
  if (await db.ceza.findUnique({ where: { belgeNo: v.belgeNo.trim() } })) return hata("Bu belge numarası daha önce kaydedilmiş.");

  // Eşleştirme: ihlal anını kapsayan (teslim ≤ ihlal ≤ iade) kiralama
  const adaylar = await db.kiralama.findMany({
    where: { rezervasyon: { aracId: arac.id }, formlar: { some: { tip: "TESLIM", zaman: { lte: ihlal } } } },
    include: { formlar: true, rezervasyon: { include: { musteri: true } } },
  });
  const kiralama = adaylar.find((kr) => {
    const iade = kr.formlar.find((f) => f.tip === "IADE")?.zaman ?? new Date(8.64e15);
    return iade >= ihlal;
  });
  let durum: "ESLESTIRILDI" | "BILDIRILDI" | "FIRMADA_KALDI" = "FIRMADA_KALDI";
  if (kiralama) durum = tur === "TRAFIK" && kiralama.kabisBildirimNo ? "ESLESTIRILDI" : "BILDIRILDI";
  const ceza = await db.$transaction(async (tx) => {
    const c = await tx.ceza.create({ data: { aracId: arac.id, kiralamaId: kiralama?.id ?? null, tur, belgeNo: v.belgeNo.trim(), ihlalZamani: ihlal, tebligTarihi: teblig, tutar, durum, aciklama: v.aciklama || null } });
    if (kiralama && durum === "BILDIRILDI") {
      const m = kiralama.rezervasyon.musteri;
      await bildir(tx, { musteriId: m.id, telefon: m.telefon, eposta: m.eposta, konu: `${CEZA_TURU[tur]} bildirimi (${c.belgeNo})`,
        icerik: `${yaz.tarihSaat(ihlal)} tarihinde, kiraladığınız ${arac.plaka} plakalı araçla ilgili ${CEZA_TURU[tur].toLowerCase()} kaydı alındı: ${tl(tutar)}. ${v.aciklama ?? ""} Ödeme için şubemizle iletişime geçebilir veya tutarın depozitonuzdan mahsup edilmesini isteyebilirsiniz.` });
    }
    return c;
  }).catch((e) => {
    console.error("Ceza kaydedilemedi", e);
    return null;
  });
  if (!ceza) return hata("Kayıt yapılamadı. Girdiğiniz bilgileri kontrol edip yeniden deneyin.");
  await gunlugeYaz(k.id, "CEZA", `${ceza.belgeNo} kaydedildi, durum ${durum}`);
  redirect(`/panel/cezalar/${ceza.id}`);
}

type Gecis = "ITIRAZ_EDILDI" | "IPTAL_EDILDI" | "BILDIRILDI" | "TAHSIL_EDILDI" | "FIRMADA_KALDI";
const IZINLI: Record<string, Gecis[]> = {
  ESLESTIRILDI: ["ITIRAZ_EDILDI", "BILDIRILDI"],
  ITIRAZ_EDILDI: ["IPTAL_EDILDI", "BILDIRILDI"],
  BILDIRILDI: ["TAHSIL_EDILDI", "FIRMADA_KALDI"],
  KAYDEDILDI: ["FIRMADA_KALDI"],
};

/** Durum diyagramındaki (Şekil 11.9) geçişlere izin verilir, diğerleri reddedilir. */
export async function cezaDurumDegistir(cezaId: number, yeni: Gecis) {
  const k = await yetkiIste("OPERASYON");
  const c = await db.ceza.findUnique({ where: { id: cezaId }, include: { kiralama: { include: { rezervasyon: { include: { musteri: true } } } } } });
  if (!c || !IZINLI[c.durum]?.includes(yeni)) return;
  await db.$transaction(async (tx) => {
    await tx.ceza.update({ where: { id: c.id }, data: { durum: yeni } });
    if (yeni === "TAHSIL_EDILDI") await tx.odeme.create({ data: { cezaId: c.id, tur: "CEZA", tutar: c.tutar, yontem: "KART", durum: "BASARILI", posReferans: `TEST-${Date.now() % 1_000_000}` } });
    if (yeni === "BILDIRILDI" && c.kiralama) {
      const m = c.kiralama.rezervasyon.musteri;
      await bildir(tx, { musteriId: m.id, telefon: m.telefon, eposta: m.eposta, konu: `Ceza bildirimi (${c.belgeNo})`, icerik: `Kiralama süreniz içindeki ${CEZA_TURU[c.tur].toLowerCase()} kaydı: ${tl(Number(c.tutar))}.` });
    }
  });
  await gunlugeYaz(k.id, "CEZA_DURUM", `${c.belgeNo}: ${c.durum} → ${yeni}`);
  refresh();
}
