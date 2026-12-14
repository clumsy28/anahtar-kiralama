import "server-only";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { BEKLEME_SURESI_MS, iptalUcreti } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { HizmetHatasi, sinifFiyatGirdisi } from "./ortak";

const ICERIK = { musteri: true, sinif: true, alisSube: true, iadeSube: true, arac: true, odemeler: true, hizmetler: { include: { hizmet: true } } } as const;

/** UC-05: müşteri hesabı yoktur; rezervasyon, numara ve telefonun son 4 hanesiyle bulunur (İG-06). */
export async function musteriRezervasyonuBul(no: string, telSon4: string) {
  const temizNo = no.trim().toUpperCase(), tel = telSon4.replace(/\D/g, "");
  if (!temizNo || tel.length !== 4) return null;
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: temizNo }, include: ICERIK });
  if (!rz || !rz.musteri.telefon.replace(/\D/g, "").endsWith(tel)) return null;
  return rz;
}

export async function rezervasyonGetir(no: string) {
  return db.rezervasyon.findUnique({ where: { rezervasyonNo: no.trim().toUpperCase() }, include: ICERIK });
}

type Rz = NonNullable<Awaited<ReturnType<typeof rezervasyonGetir>>>;

/** Rezervasyonun iptal edilip edilemeyeceği ve kesinti tutarı (alıştan 24 saat önceye kadar ücretsiz). */
export function iptalBilgisi(rz: Pick<Rz, "durum" | "alisZamani" | "iadeZamani" | "sinif">, simdi = new Date()) {
  const gunluk = fiyatHesapla({ ...sinifFiyatGirdisi(rz.sinif), depozito: 0, gunlukKmLimiti: 150 }, rz.alisZamani, rz.iadeZamani).gunlukFiyat;
  return {
    iptalEdilebilir: ["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) && rz.alisZamani > simdi,
    ucret: iptalUcreti(rz.alisZamani, gunluk),
  };
}

/** Müşterinin kendi iptali: kaporadan kesinti düşülerek iade kaydı açılır ve bilgilendirme gönderilir. */
export async function musteriIptal(no: string) {
  const rz = await rezervasyonGetir(no);
  if (!rz) throw new HizmetHatasi("Rezervasyon bulunamadı.", 404);
  const { iptalEdilebilir, ucret } = iptalBilgisi(rz);
  if (!iptalEdilebilir) throw new HizmetHatasi("Bu rezervasyon artık iptal edilemiyor.", 409);
  const kapora = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const iade = Math.max(0, kapora - ucret);
  await db.$transaction(async (tx) => {
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: ucret ? `Müşteri iptali (son 24 saat, ${tl(ucret)} kesinti)` : "Müşteri iptali (ücretsiz)" } });
    if (iade > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: iade, yontem: "KART", durum: "IADE", posReferans: "IADE-TEST" } });
    await bildir(tx, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, eposta: rz.musteri.eposta, konu: `Rezervasyon iptal edildi: ${rz.rezervasyonNo}`,
      icerik: `${rz.rezervasyonNo} numaralı rezervasyonunuz iptal edildi. ${iade > 0 ? `${tl(iade)} kartınıza 7 gün içinde iade edilecektir.` : ""}` });
  });
  return { ucret, iade };
}

export type OdemeSonucu = "tamam" | "basarisiz" | "suresi-doldu" | "uygun-degil";

/** Test ödemesi: gerçek bir sanal POS çağrılmaz; sonuç kullanıcının seçimine göre belirlenir (Şekil 11.5). */
export async function kaporaOde(no: string, basarili: boolean): Promise<OdemeSonucu> {
  const rz = await rezervasyonGetir(no);
  if (!rz || rz.durum !== "BEKLEMEDE") return "uygun-degil";
  if (Date.now() - rz.olusturmaZamani.getTime() > BEKLEME_SURESI_MS) {
    await db.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: "30 dakika içinde ödeme yapılmadı" } });
    return "suresi-doldu";
  }
  const kapora = fiyatHesapla(sinifFiyatGirdisi(rz.sinif), rz.alisZamani, rz.iadeZamani).kapora;
  const referans = `TEST-${Math.floor(100000 + Math.random() * 900000)}`;
  if (!basarili) {
    await db.$transaction([
      db.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: kapora, yontem: "KART", posReferans: referans, durum: "BASARISIZ" } }),
      db.rezervasyon.update({ where: { id: rz.id }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: "Ödeme alınamadı" } }),
    ]);
    return "basarisiz";
  }
  await db.$transaction(async (tx) => {
    await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: kapora, yontem: "KART", posReferans: referans, durum: "BASARILI" } });
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "ONAYLANDI" } });
    await bildir(tx, {
      musteriId: rz.musteriId, telefon: rz.musteri.telefon, eposta: rz.musteri.eposta,
      konu: `Rezervasyonunuz onaylandı: ${rz.rezervasyonNo}`,
      icerik: `Anahtar Araç Kiralama: ${rz.rezervasyonNo} numaralı ${rz.sinif.ad} rezervasyonunuz onaylandı. Alış: ${rz.alisSube.ad}, ${yaz.uzun(rz.alisZamani)}. Kapora: ${tl(kapora)}. Ücretsiz iptal alıştan 24 saat öncesine kadar geçerlidir.`,
    });
  });
  return "tamam";
}

/** Mobil uygulamaya gönderilen rezervasyon özeti. Kimlik numarası ve adres gibi veriler yanıtta yer almaz. */
export function rezervasyonOzeti(rz: Rz) {
  const f = fiyatHesapla(sinifFiyatGirdisi(rz.sinif), rz.alisZamani, rz.iadeZamani,
    rz.hizmetler.map((h) => ({ ad: h.hizmet.ad, fiyat: Number(h.birimFiyat), ucretTipi: h.hizmet.ucretTipi, adet: h.adet })));
  const odenen = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const iadeEdilen = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "IADE").reduce((t, o) => t + Number(o.tutar), 0);
  const ip = iptalBilgisi(rz);
  return {
    no: rz.rezervasyonNo, durum: rz.durum, kanal: rz.kanal,
    musteri: rz.musteri.adUnvan,
    sinif: { id: rz.sinif.id, ad: rz.sinif.ad, ornekler: rz.sinif.ornekler },
    alis: { sube: rz.alisSube.ad, adres: rz.alisSube.adres, telefon: rz.alisSube.telefon, zaman: rz.alisZamani },
    iade: { sube: rz.iadeSube.ad, adres: rz.iadeSube.adres, zaman: rz.iadeZamani },
    plaka: rz.durum === "KIRADA" || rz.durum === "TAMAMLANDI" ? rz.arac?.plaka ?? null : null,
    tutar: Number(rz.tutar), kapora: f.kapora, depozito: f.depozito, kmHakki: f.kmHakki, gun: f.gun,
    hizmetler: f.hizmetler, odenenKapora: odenen, iadeEdilen,
    odemeSonZamani: rz.durum === "BEKLEMEDE" ? new Date(rz.olusturmaZamani.getTime() + BEKLEME_SURESI_MS) : null,
    iptalEdilebilir: ip.iptalEdilebilir, iptalUcreti: ip.ucret, iptalNedeni: rz.iptalNedeni,
  };
}

/** Müşteriye giden SMS ve e-postaların uygulamadaki kopyası (rezervasyonun açıldığı andan itibaren). */
export async function musteriMesajlari(rz: Pick<Rz, "musteriId" | "olusturmaZamani">) {
  const iletiler = await db.bildirim.findMany({
    where: { musteriId: rz.musteriId, zaman: { gte: new Date(rz.olusturmaZamani.getTime() - 60_000) } },
    orderBy: { zaman: "desc" }, take: 40,
  });
  // Aynı ileti hem SMS hem e-posta olarak gidiyorsa uygulamada bir kez gösterilir.
  const gorulen = new Set<string>();
  return iletiler.filter((m) => {
    const anahtar = `${m.konu}|${m.icerik}`;
    if (gorulen.has(anahtar)) return false;
    gorulen.add(anahtar);
    return true;
  }).map((m) => ({ id: m.id, kanal: m.kanal, konu: m.konu, icerik: m.icerik, zaman: m.zaman }));
}
