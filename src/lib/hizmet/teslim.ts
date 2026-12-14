import "server-only";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikCoz } from "@/lib/kimlik";
import { atanabilirAraclar, sozlesmeNoUret } from "@/lib/kurallar";
import { onayKodu } from "@/lib/smsKodu";
import { yaz } from "@/lib/zaman";
import { gunlugeYaz } from "@/lib/yetki";
import type { FotoGirdisi, HasarGirdisi } from "./belge";
import { HizmetHatasi, kaynakNotu, sinifFiyatGirdisi, type IslemKaynagi } from "./ortak";

/** Teslim belgesini açmak için gereken her şey: rezervasyon, araç ve açık hasarları, fiyat ve KABİS metni. */
export async function teslimBilgisi(rezervasyonId: number) {
  const rz = await db.rezervasyon.findUnique({
    where: { id: rezervasyonId },
    include: {
      arac: { include: { hasarlar: { where: { durum: "ACIK" }, orderBy: { tespitZamani: "asc" } } } },
      sinif: true, musteri: true, surucu: true, alisSube: true, iadeSube: true, odemeler: true,
    },
  });
  if (!rz) return null;
  const f = fiyatHesapla(sinifFiyatGirdisi(rz.sinif), rz.alisZamani, rz.iadeZamani);
  const kapora = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const kabisMetni = rz.arac ? [
    `Plaka: ${rz.arac.plaka}`, `Sürücü: ${rz.surucu?.adSoyad ?? rz.musteri.adUnvan}`, `Kimlik no: ${rz.surucu ? kimlikCoz(rz.surucu.kimlikNo) : ""}`,
    `Ehliyet no: ${rz.surucu?.ehliyetNo ?? ""}`, `Kiralama: ${yaz.tarihSaat(rz.alisZamani)} – ${yaz.tarihSaat(rz.iadeZamani)}`,
    `Telefon: ${rz.musteri.telefon}`, `Adres: ${rz.musteri.adres ?? ""}`,
  ].join("\n") : "";
  const uygunAraclar = rz.arac || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum)
    ? [] : await atanabilirAraclar(db, rz.sinifId, rz.alisZamani, rz.iadeZamani, rz.id);
  return { rz, f, kapora, kalan: Number(rz.tutar) - kapora, kabisMetni, uygunAraclar };
}

/** UC-06 Araç Ata. Çakışma son olarak veritabanındaki dışlama kısıtıyla engellenir. */
export async function aracAta(rezervasyonId: number, aracId: number, personelId: number, kaynak: IslemKaynagi = "web") {
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId } });
  if (!rz || !["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum)) throw new HizmetHatasi("Bu rezervasyona araç atanamaz.", 409);
  const uygun = await atanabilirAraclar(db, rz.sinifId, rz.alisZamani, rz.iadeZamani, rz.id);
  if (!uygun.some((a) => a.id === aracId)) throw new HizmetHatasi("Seçilen araç bu tarihlerde başka bir rezervasyona ayrılmış.", 409);
  try {
    await db.rezervasyon.update({ where: { id: rz.id }, data: { aracId } });
  } catch {
    throw new HizmetHatasi("Seçilen araç bu tarihlerde başka bir rezervasyona ayrılmış.", 409);
  }
  await gunlugeYaz(personelId, "ARAC_ATA", `${rz.rezervasyonNo} rezervasyonuna araç #${aracId} atandı${kaynakNotu(kaynak)}`);
}

/** Sözleşme onay kodunu müşterinin telefonuna gönderir (prototipte "Giden iletiler" tablosuna yazılır). */
export async function teslimKoduGonder(rezervasyonId: number) {
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { musteri: true } });
  if (!rz) throw new HizmetHatasi("Rezervasyon bulunamadı.", 404);
  await bildir(db, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, konu: "Sözleşme onay kodu",
    icerik: `Anahtar Araç Kiralama sözleşme onay kodunuz: ${onayKodu("teslim", rz.id)}. Kodu yalnızca teslim sırasında personelimizle paylaşın.` });
}

export type TeslimGirdisi = {
  km: number; yakit: number; kabisNo: string; kod: string; kimlikGoruldu: boolean; provizyon: boolean;
  hasarlar: HasarGirdisi[]; fotolar: FotoGirdisi[];
};

/** UC-07 Aracı Teslim Et (UC-08 teslim belgesi ve UC-09 KABİS bildirimi dahil). */
export async function teslimTamamla(rezervasyonId: number, g: TeslimGirdisi, personelId: number, kaynak: IslemKaynagi) {
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { arac: true, sinif: true, musteri: true, odemeler: true } });
  if (!rz || rz.durum !== "ONAYLANDI" || !rz.arac) throw new HizmetHatasi("Bu rezervasyon teslime uygun değil (onaylı ve araç atanmış olmalı).", 409);
  if (rz.alisZamani.getTime() - Date.now() > 24 * 3600_000) throw new HizmetHatasi("Teslim, alış zamanından en erken 24 saat önce yapılabilir. Daha erken alış için önce rezervasyon tarihini değiştirin.");
  const kabis = g.kabisNo.trim(), kod = g.kod.replace(/\D/g, "");
  if (kabis.length < 5) throw new HizmetHatasi("KABİS bildirim numarası girilmeden teslim tamamlanamaz (Kimlik Bildirme Kanunu ek md. 3).");
  if (!Number.isFinite(g.km) || g.km < rz.arac.km) throw new HizmetHatasi(`Kilometre, aracın son kaydından (${rz.arac.km.toLocaleString("tr-TR")} km) düşük olamaz.`);
  if (!(g.yakit >= 1 && g.yakit <= 8)) throw new HizmetHatasi("Yakıt / şarj seviyesini seçin.");
  if (!g.kimlikGoruldu) throw new HizmetHatasi("Kimlik ve ehliyetin görülerek doğrulandığını işaretleyin.");
  if (!g.provizyon) throw new HizmetHatasi("Depozito provizyonu alınmadan teslim yapılamaz.");
  if (kod !== onayKodu("teslim", rz.id)) throw new HizmetHatasi("Sözleşme onay kodu hatalı. Müşterinin telefonuna gelen 6 haneli kodu girin.");
  if (!rz.surucuId) throw new HizmetHatasi("Rezervasyonda sürücü bilgisi yok.");

  const arac = rz.arac;
  const f = fiyatHesapla(sinifFiyatGirdisi(rz.sinif), rz.alisZamani, rz.iadeZamani);
  const odenen = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0)
    - rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "IADE").reduce((t, o) => t + Number(o.tutar), 0);
  const simdi = new Date();
  const kiralama = await db.$transaction(async (tx) => {
    const kir = await tx.kiralama.create({ data: {
      rezervasyonId: rz.id, sozlesmeNo: await sozlesmeNoUret(tx, simdi), kabisBildirimNo: kabis, kabisBildirimZamani: simdi,
      smsOnayZamani: simdi, toplamTutar: rz.tutar, durum: "ACIK",
    } });
    await tx.kiralamaSurucu.create({ data: { kiralamaId: kir.id, surucuId: rz.surucuId!, anaSurucu: true } });
    const form = await tx.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId, tip: "TESLIM", zaman: simdi, km: g.km, yakitSeviyesi: g.yakit } });
    for (const h of g.hasarlar) {
      await tx.hasar.create({ data: { aracId: arac.id, formId: form.id, bolge: h.bolge, tur: h.tur, konumX: h.x, konumY: h.y, durum: "ACIK" } });
    }
    if (g.fotolar.length) await tx.fotograf.createMany({ data: g.fotolar.map((p) => ({ formId: form.id, aciklama: p.aciklama, dosyaYolu: p.veri })) });
    const kalan = Number(rz.tutar) - odenen;
    if (kalan > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KIRA", tutar: kalan, yontem: "KART", posReferans: `TEST-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "PROVIZYON", tutar: f.depozito, yontem: "KART", posReferans: `PRV-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "KIRADA" } });
    await tx.arac.update({ where: { id: arac.id }, data: { durum: "KIRADA", km: g.km } });
    await bildir(tx, { musteriId: rz.musteriId, eposta: rz.musteri.eposta, konu: `Kiralama sözleşmeniz ve taşıt teslim belgeniz (${kir.sozlesmeNo})`,
      icerik: `Sözleşme ${kir.sozlesmeNo}: ${arac.plaka}, teslim ${g.km.toLocaleString("tr-TR")} km, yakıt ${g.yakit}/8. Depozito provizyonu ${tl(f.depozito)}. İade: ${rz.iadeZamani.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}.` });
    return kir;
  });
  await gunlugeYaz(personelId, "TESLIM", `${rz.rezervasyonNo} teslim edildi, sözleşme ${kiralama.sozlesmeNo}, KABİS ${kabis}${kaynakNotu(kaynak)}`);
  return { kiralamaId: kiralama.id, sozlesmeNo: kiralama.sozlesmeNo };
}
