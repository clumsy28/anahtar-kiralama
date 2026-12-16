"use server";

import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { sozlesmeNoUret, teslimEngeli } from "@/lib/kurallar";
import { onayKodu } from "@/lib/smsKodu";
import { gunlugeYaz, kullaniciGetir } from "@/lib/yetki";

export type TeslimDurumu = { hata?: string; kodGonderildi?: boolean };

type Hasar = { bolge: string; tur: string; x: number; y: number };
type Foto = { aciklama: string; veri: string };
const KABIS_NO = /^[0-9A-Za-z-]{5,30}$/;
const HASAR_TURLERI = ["CIZIK", "GOCUK", "KIRIK", "CAM", "IC_MEKAN", "DIGER"];

/** Formdaki JSON listesini okur; bozuk ya da liste olmayan veri boş liste sayılır. */
function jsonDizi<T>(v: FormDataEntryValue | null): T[] {
  try {
    const d = JSON.parse(String(v ?? "[]"));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

export async function onayKoduGonder(rezervasyonId: number): Promise<TeslimDurumu> {
  await kullaniciGetir();
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { musteri: true } });
  if (!rz) return { hata: "Rezervasyon bulunamadı." };
  await bildir(db, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, konu: "Sözleşme onay kodu",
    icerik: `Anahtar Araç Kiralama sözleşme onay kodunuz: ${onayKodu("teslim", rz.id)}. Kodu yalnızca teslim sırasında personelimizle paylaşın.` });
  return { kodGonderildi: true };
}

/** Prototipte KABİS'e gerçekten bağlanılmaz; test bildirimi deneme amaçlı bir bildirim numarası üretir. */
export async function kabisTestBildirimi(rezervasyonId: number): Promise<{ kabisNo?: string; hata?: string }> {
  await kullaniciGetir();
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, select: { durum: true, aracId: true } });
  if (!rz || rz.durum !== "ONAYLANDI" || !rz.aracId) return { hata: "Bu rezervasyon için bildirim yapılamaz (onaylı ve araç atanmış olmalı)." };
  return { kabisNo: String(randomInt(10_000_000, 100_000_000)) };
}

/** UC-07 Aracı Teslim Et (UC-08 teslim belgesi ve UC-09 KABİS bildirimi dahil). */
export async function teslimTamamla(rezervasyonId: number, _o: TeslimDurumu, fd: FormData): Promise<TeslimDurumu> {
  const k = await kullaniciGetir();
  const rz = await db.rezervasyon.findUnique({ where: { id: rezervasyonId }, include: { arac: true, sinif: true, musteri: true, odemeler: true } });
  if (!rz || rz.durum !== "ONAYLANDI" || !rz.arac) return { hata: "Bu rezervasyon teslime uygun değil (onaylı ve araç atanmış olmalı)." };
  if (rz.alisZamani.getTime() - Date.now() > 24 * 3600_000) return { hata: "Teslim, alış zamanından en erken 24 saat önce yapılabilir. Daha erken alış için önce rezervasyon tarihini değiştirin." };
  const engel = await teslimEngeli(db, rz);
  if (engel) return { hata: engel };
  const km = Number(fd.get("km")), yakit = Number(fd.get("yakit"));
  const kabis = String(fd.get("kabisNo") ?? "").trim();
  const kod = String(fd.get("kod") ?? "").replace(/\D/g, "");
  const hasarlar = jsonDizi<Hasar>(fd.get("hasarlar")).filter((h) => typeof h?.bolge === "string" && HASAR_TURLERI.includes(h.tur) && Number.isFinite(h.x) && Number.isFinite(h.y)).slice(0, 30);
  const fotolar = jsonDizi<Foto>(fd.get("fotolar")).filter((p) => typeof p?.veri === "string" && p.veri.startsWith("data:image/") && typeof p.aciklama === "string");
  if (kabis.length < 5) return { hata: "KABİS bildirim numarası girilmeden teslim tamamlanamaz (Kimlik Bildirme Kanunu ek md. 3)." };
  if (!KABIS_NO.test(kabis)) return { hata: "KABİS bildirim numarası en fazla 30 karakter olabilir ve yalnızca rakam, harf ve tire içerebilir. Bu alana sürücü bilgilerini değil, KABİS'in verdiği bildirim numarasını girin." };
  if (!Number.isInteger(km) || km < rz.arac.km) return { hata: `Kilometre, aracın son kaydından (${rz.arac.km.toLocaleString("tr-TR")} km) düşük olamaz.` };
  if (km > rz.arac.km + 5000) return { hata: `Kilometre, aracın son kaydından (${rz.arac.km.toLocaleString("tr-TR")} km) 5.000 km'den fazla yüksek görünüyor; değeri kontrol edin.` };
  if (!(yakit >= 1 && yakit <= 8)) return { hata: "Yakıt / şarj seviyesini seçin." };
  if (fd.get("kimlikGoruldu") !== "on") return { hata: "Kimlik ve ehliyetin görülerek doğrulandığını işaretleyin." };
  if (fd.get("provizyon") !== "on") return { hata: "Depozito provizyonu alınmadan teslim yapılamaz." };
  if (kod !== onayKodu("teslim", rz.id)) return { hata: "Sözleşme onay kodu hatalı. Müşterinin telefonuna gelen 6 haneli kodu girin." };
  if (!rz.surucuId) return { hata: "Rezervasyonda sürücü bilgisi yok." };

  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const odenen = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0)
    - rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "IADE").reduce((t, o) => t + Number(o.tutar), 0);
  const simdi = new Date();
  const kiralama = await db.$transaction(async (tx) => {
    // Çift tıklamada ikinci gönderim ikinci bir kiralama açmasın; araç durumu da işlem içinde yeniden denetlenir.
    const al = await tx.rezervasyon.updateMany({ where: { id: rz.id, durum: "ONAYLANDI" }, data: { durum: "KIRADA" } });
    if (al.count === 0) throw new Error("ZATEN_TESLIM");
    if (await teslimEngeli(tx, rz)) throw new Error("ENGEL");
    const kir = await tx.kiralama.create({ data: {
      rezervasyonId: rz.id, sozlesmeNo: await sozlesmeNoUret(tx, simdi), kabisBildirimNo: kabis, kabisBildirimZamani: simdi,
      smsOnayZamani: simdi, toplamTutar: rz.tutar, durum: "ACIK",
    } });
    await tx.kiralamaSurucu.create({ data: { kiralamaId: kir.id, surucuId: rz.surucuId!, anaSurucu: true } });
    const form = await tx.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId: k.id, tip: "TESLIM", zaman: simdi, km, yakitSeviyesi: yakit } });
    for (const h of hasarlar) {
      await tx.hasar.create({ data: { aracId: rz.aracId!, formId: form.id, bolge: h.bolge.slice(0, 40), tur: h.tur as never, konumX: Math.round(h.x), konumY: Math.round(h.y), durum: "ACIK" } });
    }
    if (fotolar.length) await tx.fotograf.createMany({ data: fotolar.slice(0, 12).map((p) => ({ formId: form.id, aciklama: p.aciklama.slice(0, 40), dosyaYolu: p.veri })) });
    const kalan = Number(rz.tutar) - odenen;
    if (kalan > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KIRA", tutar: kalan, yontem: "KART", posReferans: `TEST-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "PROVIZYON", tutar: f.depozito, yontem: "KART", posReferans: `PRV-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.arac.update({ where: { id: rz.aracId! }, data: { durum: "KIRADA", km } });
    await bildir(tx, { musteriId: rz.musteriId, eposta: rz.musteri.eposta, konu: `Kiralama sözleşmeniz ve taşıt teslim belgeniz (${kir.sozlesmeNo})`,
      icerik: `Sözleşme ${kir.sozlesmeNo}: ${rz.arac!.plaka}, teslim ${km.toLocaleString("tr-TR")} km, yakıt ${yakit}/8. Depozito provizyonu ${tl(f.depozito)}. İade: ${rz.iadeZamani.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}.` });
    return kir;
  }).catch((e) => {
    if (e instanceof Error && (e.message === "ZATEN_TESLIM" || e.message === "ENGEL")) return e.message;
    console.error("Teslim kaydedilemedi", e);
    return null;
  });
  if (kiralama === "ZATEN_TESLIM") return { hata: "Bu rezervasyonun teslimi zaten yapılmış. Bugün ekranından kiralamayı açabilirsiniz." };
  if (kiralama === "ENGEL") return { hata: "Araç az önce başka bir işlemde kullanıldı; sayfayı yenileyip yeniden deneyin." };
  if (!kiralama) return { hata: "Teslim kaydedilemedi. Girdiğiniz bilgileri kontrol edip yeniden deneyin." };
  await gunlugeYaz(k.id, "TESLIM", `${rz.rezervasyonNo} teslim edildi, sözleşme ${kiralama.sozlesmeNo}, KABİS ${kabis}`);
  redirect(`/panel/kiralamalar/${kiralama.id}?islem=teslim`);
}
