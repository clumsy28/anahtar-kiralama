"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikOzeti, kimlikSifrele, normalleKimlik, tcknGecerliMi } from "@/lib/kimlik";
import { atanabilirAraclar, gelmediSiniri, iptalUcreti, musaitAdet, rezervasyonNoUret } from "@/lib/kurallar";
import { trTarihSaat, yaz, yilFarki } from "@/lib/zaman";
import { gunlugeYaz, kullaniciGetir } from "@/lib/yetki";

/** UC-06 Araç Ata. Çakışma son olarak veritabanındaki dışlama kısıtıyla engellenir. */
export async function aracAta(rezervasyonId: number, fd: FormData) {
  const k = await kullaniciGetir();
  const aracId = Number(fd.get("aracId"));
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId } });
  if (!rz || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum)) redirect(`/panel/rezervasyonlar/${rezervasyonId}`);
  const uygun = await atanabilirAraclar(db, rz.sinifId, rz.alisZamani, rz.iadeZamani, rz.id);
  if (!uygun.some((a) => a.id === aracId)) redirect(`/panel/rezervasyonlar/${rezervasyonId}?hata=cakisma`);
  try {
    await db.rezervasyon.update({ where: { id: rz.id }, data: { aracId } });
  } catch {
    redirect(`/panel/rezervasyonlar/${rezervasyonId}?hata=cakisma`);
  }
  await gunlugeYaz(k.id, "ARAC_ATA", `${rz.rezervasyonNo} rezervasyonuna araç #${aracId} atandı`);
  refresh();
}

export async function rezervasyonIptal(rezervasyonId: number) {
  const k = await kullaniciGetir();
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { sinif: true, musteri: true } });
  if (!rz || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum)) return;
  const gunluk = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: 0, gunlukKmLimiti: 150 }, rz.alisZamani, rz.iadeZamani).gunlukFiyat;
  const ucret = iptalUcreti(rz.alisZamani, gunluk);
  await db.$transaction(async (tx) => {
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: `Personel iptali (${k.adSoyad})${ucret ? `, ${tl(ucret)} kesinti` : ""}` } });
    await bildir(tx, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, konu: `Rezervasyon iptal edildi: ${rz.rezervasyonNo}`, icerik: `${rz.rezervasyonNo} numaralı rezervasyonunuz iptal edildi.` });
  });
  await gunlugeYaz(k.id, "IPTAL", `${rz.rezervasyonNo} iptal edildi`);
  refresh();
}

/** İG-07: bekleme süresi dolan rezervasyon GELMEDI olarak işaretlenir. */
export async function gelmediIsaretle(rezervasyonId: number) {
  const k = await kullaniciGetir();
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId } });
  if (!rz || rz.durum !== "ONAYLANDI" || gelmediSiniri(rz.alisZamani, rz.iadeZamani) > new Date()) return;
  await db.rezervasyon.update({ where: { id: rz.id }, data: { durum: "GELMEDI", aracId: null } });
  await gunlugeYaz(k.id, "GELMEDI", `${rz.rezervasyonNo} gelmedi olarak işaretlendi`);
  refresh();
}

export type YeniDurum = { hata?: string; alanlar?: Record<string, string> };

/** Telefonla / ofiste gelen rezervasyon (UC-02, personel tarafı). Kapora alınmadan ONAYLANDI olarak kaydedilir. */
export async function personelRezervasyon(_o: YeniDurum, fd: FormData): Promise<YeniDurum> {
  const k = await kullaniciGetir();
  const v = Object.fromEntries(fd.entries()) as Record<string, string>;
  const hata = (m: string) => ({ hata: m, alanlar: v });
  const alis = trTarihSaat(v.alisTarih, v.alisSaat || "10:00");
  const iade = trTarihSaat(v.iadeTarih, v.iadeSaat || "10:00");
  if (Number.isNaN(alis.getTime()) || Number.isNaN(iade.getTime())) return hata("Tarihleri girin.");
  if (iade.getTime() - alis.getTime() < 24 * 3600_000) return hata("İade, alıştan en az 24 saat sonra olmalı.");
  const sinif = await db.aracSinifi.findUnique({ where: { id: Number(v.sinifId) } });
  if (!sinif) return hata("Sınıf seçin.");
  if (!v.adSoyad || v.adSoyad.length < 5) return hata("Müşteri adını girin.");
  if (!tcknGecerliMi(v.kimlik ?? "")) return hata("Kimlik / pasaport numarası geçerli değil.");
  if (!/^0?5\d{9}$/.test((v.telefon ?? "").replace(/\s+/g, ""))) return hata("Cep telefonunu kontrol edin.");
  const dogum = new Date(`${v.dogumTarihi}T00:00:00Z`), ehliyet = new Date(`${v.ehliyetTarihi}T00:00:00Z`);
  if (Number.isNaN(dogum.getTime()) || Number.isNaN(ehliyet.getTime())) return hata("Doğum ve ehliyet tarihlerini girin.");
  if (yilFarki(dogum, alis) < sinif.minYas) return hata(`Sürücü ${sinif.ad} için en az ${sinif.minYas} yaşında olmalı.`);
  if (yilFarki(ehliyet, alis) < sinif.minEhliyetYili) return hata(`${sinif.ad} için en az ${sinif.minEhliyetYili} yıllık ehliyet gerekir.`);
  const ozet = kimlikOzeti(v.kimlik);
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: ozet } });
  if (mevcut?.karaListe && v.karaListeOnay !== "on") return hata(`Bu müşteri kara listede: ${mevcut.karaListeNotu ?? ""}. Devam etmek için yönetici onayını işaretleyin.`);
  const fiyat = fiyatHesapla({ gunlukFiyat: Number(sinif.gunlukFiyat), depozito: Number(sinif.depozito), gunlukKmLimiti: sinif.gunlukKmLimiti }, alis, iade);
  const telefon = v.telefon.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  let rzId = 0;
  try {
    rzId = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${sinif.id})`;
      if ((await musaitAdet(tx, sinif.id, alis, iade)).musait <= 0) throw new Error("DOLU");
      const m = mevcut
        ? await tx.musteri.update({ where: { id: mevcut.id }, data: { telefon, eposta: v.eposta || mevcut.eposta, adres: v.adres || mevcut.adres } })
        : await tx.musteri.create({ data: { tur: "BIREYSEL", adUnvan: v.adSoyad, kimlikVergiNo: kimlikSifrele(v.kimlik), kimlikOzeti: ozet, kimlikSon4: normalleKimlik(v.kimlik).slice(-4), telefon, eposta: v.eposta || null, adres: v.adres || null, kvkkOnayZamani: new Date() } });
      const s = await tx.surucu.create({ data: { musteriId: m.id, adSoyad: v.adSoyad, kimlikNo: kimlikSifrele(v.kimlik), dogumTarihi: dogum, ehliyetNo: v.ehliyetNo || "-", ehliyetTarihi: ehliyet } });
      const r = await tx.rezervasyon.create({ data: {
        rezervasyonNo: rezervasyonNoUret(alis), musteriId: m.id, surucuId: s.id, sinifId: sinif.id, alisSubeId: Number(v.alisSubeId), iadeSubeId: Number(v.iadeSubeId),
        alisZamani: alis, iadeZamani: iade, kanal: (v.kanal as "TELEFON") || "TELEFON", tutar: fiyat.toplam, durum: "ONAYLANDI",
      } });
      await bildir(tx, { musteriId: m.id, telefon, konu: `Rezervasyonunuz alındı: ${r.rezervasyonNo}`, icerik: `Anahtar Araç Kiralama: ${r.rezervasyonNo} numaralı ${sinif.ad} rezervasyonunuz alındı. Alış: ${yaz.uzun(alis)}. Toplam ${tl(fiyat.toplam)}.` });
      return r.id;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "DOLU") return hata("Bu tarihlerde bu sınıfta müsait araç yok.");
    throw e;
  }
  await gunlugeYaz(k.id, "REZERVASYON", `Personel rezervasyonu #${rzId} (${v.kanal})`);
  redirect(`/panel/rezervasyonlar/${rzId}`);
}
