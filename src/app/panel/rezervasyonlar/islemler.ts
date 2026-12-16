"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { gunAlani } from "@/lib/dogrulama";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikOzeti, kimlikSifrele, normalleKimlik, tcknGecerliMi } from "@/lib/kimlik";
import { subeAcikMi } from "@/lib/arama";
import { atanabilirAraclar, BEKLEME_SURESI_MS, gelmediSiniri, iptalUcreti, musaitAdet, rezervasyonNoUret } from "@/lib/kurallar";
import { trTarihSaat, yaz, yilFarki } from "@/lib/zaman";
import { gunlugeYaz, kullaniciGetir, yetkiliMi } from "@/lib/yetki";

/** UC-06 Araç Ata. Çakışma son olarak veritabanındaki dışlama kısıtıyla engellenir. */
export async function aracAta(rezervasyonId: number, fd: FormData) {
  const k = await kullaniciGetir();
  const aracId = Number(fd.get("aracId"));
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId } });
  // Ödemesi beklenen rezervasyon yalnızca 30 dakikalık bekleme süresi içinde yer tutar; süresi dolmuşsa araç atanmaz.
  const beklemeBitti = rz?.durum === "BEKLEMEDE" && rz.olusturmaZamani.getTime() < Date.now() - BEKLEME_SURESI_MS;
  if (!rz || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) || beklemeBitti) redirect(`/panel/rezervasyonlar/${rezervasyonId}`);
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
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { sinif: true, musteri: true, odemeler: true } });
  if (!rz || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum)) return;
  const gunluk = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: 0, gunlukKmLimiti: 150 }, rz.alisZamani, rz.iadeZamani).gunlukFiyat;
  // Müşteri iptaliyle aynı kural: son 24 saatte bir günlük kira kesilir, kaporanın kalanı karta iade edilir.
  const ucret = iptalUcreti(rz.alisZamani, gunluk);
  const kapora = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const kesinti = Math.min(ucret, kapora), iade = Math.max(0, kapora - ucret);
  const yapildi = await db.$transaction(async (tx) => {
    const g = await tx.rezervasyon.updateMany({ where: { id: rz.id, durum: { in: ["ONAYLANDI", "BEKLEMEDE"] } }, data: { durum: "IPTAL", iptalZamani: new Date(), aracId: null, iptalNedeni: `Personel iptali (${k.adSoyad})${kesinti ? `, ${tl(kesinti)} kesinti` : ""}` } });
    if (g.count === 0) return false;
    if (iade > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: iade, yontem: "KART", durum: "IADE", posReferans: "IADE-TEST" } });
    await bildir(tx, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, eposta: rz.musteri.eposta, konu: `Rezervasyon iptal edildi: ${rz.rezervasyonNo}`,
      icerik: `${rz.rezervasyonNo} numaralı rezervasyonunuz iptal edildi.${iade > 0 ? ` ${tl(iade)} kartınıza 7 gün içinde iade edilecektir.` : ""}` });
    return true;
  });
  if (!yapildi) return;
  await gunlugeYaz(k.id, "IPTAL", `${rz.rezervasyonNo} iptal edildi${iade > 0 ? `, ${tl(iade)} kapora iadesi` : ""}`);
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

const KANALLAR = ["TELEFON", "OFIS", "ACENTE", "KURUMSAL"] as const;

/** Telefonla / ofiste gelen rezervasyon (UC-02, personel tarafı). Kapora alınmadan ONAYLANDI olarak kaydedilir. */
export async function personelRezervasyon(_o: YeniDurum, fd: FormData): Promise<YeniDurum> {
  const k = await kullaniciGetir();
  const v = Object.fromEntries(fd.entries()) as Record<string, string>;
  const hata = (m: string) => ({ hata: m, alanlar: v });
  const gun = /^\d{4}-\d{2}-\d{2}$/, saat = /^(\d{2}:\d{2})?$/;
  if (!gun.test(v.alisTarih ?? "") || !gun.test(v.iadeTarih ?? "") || !saat.test(v.alisSaat ?? "") || !saat.test(v.iadeSaat ?? "")) return hata("Tarihleri girin.");
  const alis = trTarihSaat(v.alisTarih, v.alisSaat || "10:00");
  const iade = trTarihSaat(v.iadeTarih, v.iadeSaat || "10:00");
  if (Number.isNaN(alis.getTime()) || Number.isNaN(iade.getTime())) return hata("Tarihleri girin.");
  if (alis.getTime() < Date.now() - 15 * 60_000) return hata("Alış zamanı geçmişte olamaz.");
  if (iade.getTime() - alis.getTime() < 24 * 3600_000) return hata("İade, alıştan en az 24 saat sonra olmalı.");
  if (iade.getTime() - alis.getTime() > 90 * 24 * 3600_000) return hata("Rezervasyon en fazla 90 gün olabilir; daha uzun kiralamalar için kurumsal sözleşme yapın.");
  if (!(KANALLAR as readonly string[]).includes(v.kanal)) return hata("Kanalı seçin.");
  const [sinif, alisSube, iadeSube] = await Promise.all([
    db.aracSinifi.findUnique({ where: { id: Number(v.sinifId) || 0 } }),
    db.sube.findUnique({ where: { id: Number(v.alisSubeId) || 0 } }),
    db.sube.findUnique({ where: { id: Number(v.iadeSubeId) || 0 } }),
  ]);
  if (!sinif) return hata("Sınıf seçin.");
  if (!alisSube || !iadeSube) return hata("Alış ve iade noktasını seçin.");
  if (!subeAcikMi(alisSube.saatler, alis)) return hata(`${alisSube.ad} ${alisSube.saatler} saatleri arasında açık; alış saatini bu aralıkta seçin.`);
  if (!subeAcikMi(iadeSube.saatler, iade)) return hata(`${iadeSube.ad} ${iadeSube.saatler} saatleri arasında açık; iade saatini bu aralıkta seçin.`);
  const adSoyad = (v.adSoyad ?? "").trim();
  if (adSoyad.length < 5 || adSoyad.length > 80) return hata("Müşteri adını girin (en fazla 80 karakter).");
  if (!tcknGecerliMi(v.kimlik ?? "")) return hata("Kimlik / pasaport numarası geçerli değil.");
  if (!/^0?5\d{9}$/.test((v.telefon ?? "").replace(/\s+/g, ""))) return hata("Cep telefonunu kontrol edin.");
  const eposta = (v.eposta ?? "").trim().toLowerCase();
  if (eposta && (eposta.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta))) return hata("E-posta adresini kontrol edin.");
  const adres = (v.adres ?? "").trim().slice(0, 200), ehliyetNo = (v.ehliyetNo ?? "").trim().slice(0, 20);
  const dogumG = gunAlani("").safeParse(v.dogumTarihi), ehliyetG = gunAlani("").safeParse(v.ehliyetTarihi);
  if (!dogumG.success || !ehliyetG.success) return hata("Doğum ve ehliyet tarihlerini geçerli bir gün olarak girin.");
  const dogum = new Date(`${v.dogumTarihi}T00:00:00Z`), ehliyet = new Date(`${v.ehliyetTarihi}T00:00:00Z`);
  if (yilFarki(dogum, alis) < sinif.minYas) return hata(`Sürücü ${sinif.ad} için en az ${sinif.minYas} yaşında olmalı.`);
  if (yilFarki(ehliyet, alis) < sinif.minEhliyetYili) return hata(`${sinif.ad} için en az ${sinif.minEhliyetYili} yıllık ehliyet gerekir.`);
  const ozet = kimlikOzeti(v.kimlik);
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: ozet } });
  if (mevcut?.karaListe && !yetkiliMi(k, "OPERASYON")) return hata(`Bu müşteri kara listede: ${mevcut.karaListeNotu ?? ""}. Rezervasyonu ancak operasyon sorumlusu ya da yönetici alabilir.`);
  if (mevcut?.karaListe && v.karaListeOnay !== "on") return hata(`Bu müşteri kara listede: ${mevcut.karaListeNotu ?? ""}. Devam etmek için yönetici onayını işaretleyin.`);
  const fiyat = fiyatHesapla({ gunlukFiyat: Number(sinif.gunlukFiyat), depozito: Number(sinif.depozito), gunlukKmLimiti: sinif.gunlukKmLimiti }, alis, iade);
  const telefon = v.telefon.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  let rzId = 0;
  try {
    rzId = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${sinif.id})`;
      if ((await musaitAdet(tx, sinif.id, alis, iade)).musait <= 0) throw new Error("DOLU");
      const m = mevcut
        // Üyenin giriş e-postası personel formundan değiştirilmez.
        ? await tx.musteri.update({ where: { id: mevcut.id }, data: { telefon, eposta: mevcut.parolaOzeti ? mevcut.eposta : eposta || mevcut.eposta, adres: adres || mevcut.adres } })
        : await tx.musteri.create({ data: { tur: "BIREYSEL", adUnvan: adSoyad, kimlikVergiNo: kimlikSifrele(v.kimlik), kimlikOzeti: ozet, kimlikSon4: normalleKimlik(v.kimlik).slice(-4), telefon, eposta: eposta || null, adres: adres || null, kvkkOnayZamani: new Date() } });
      const s = await tx.surucu.create({ data: { musteriId: m.id, adSoyad, kimlikNo: kimlikSifrele(v.kimlik), dogumTarihi: dogum, ehliyetNo: ehliyetNo || "-", ehliyetTarihi: ehliyet } });
      const r = await tx.rezervasyon.create({ data: {
        rezervasyonNo: rezervasyonNoUret(alis), musteriId: m.id, surucuId: s.id, sinifId: sinif.id, alisSubeId: alisSube.id, iadeSubeId: iadeSube.id,
        alisZamani: alis, iadeZamani: iade, kanal: v.kanal as (typeof KANALLAR)[number], tutar: fiyat.toplam, durum: "ONAYLANDI",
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
