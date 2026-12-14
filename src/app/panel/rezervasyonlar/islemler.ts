"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { HizmetHatasi, telefonBicimle } from "@/lib/hizmet/ortak";
import { personelRezervasyonu } from "@/lib/hizmet/rezervasyon";
import { aracAta as aracAtaHizmeti } from "@/lib/hizmet/teslim";
import { gelmediSiniri, iptalUcreti } from "@/lib/kurallar";
import { trTarihSaat, yaz } from "@/lib/zaman";
import { gunlugeYaz, kullaniciGetir } from "@/lib/yetki";

/** UC-06 Araç Ata (web paneli). Kural ve çakışma kontrolü mobil uygulamayla ortaktır (lib/hizmet/teslim.ts). */
export async function aracAta(rezervasyonId: number, fd: FormData) {
  const k = await kullaniciGetir();
  try {
    await aracAtaHizmeti(rezervasyonId, Number(fd.get("aracId")), k.id, "web");
  } catch (e) {
    if (e instanceof HizmetHatasi) redirect(`/panel/rezervasyonlar/${rezervasyonId}?hata=cakisma`);
    throw e;
  }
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

/** Telefonla / ofiste gelen rezervasyon (UC-02, personel tarafı). Kapora alınmadan ONAYLANDI olarak kaydedilir.
 *  Müşteri, sürücü ve rezervasyon kaydı web sitesi ve mobil uygulamayla aynı fonksiyondan geçer. */
export async function personelRezervasyon(_o: YeniDurum, fd: FormData): Promise<YeniDurum> {
  const k = await kullaniciGetir();
  const v = Object.fromEntries(fd.entries()) as Record<string, string>;
  const alis = trTarihSaat(v.alisTarih, v.alisSaat || "10:00");
  const iade = trTarihSaat(v.iadeTarih, v.iadeSaat || "10:00");
  if (Number.isNaN(alis.getTime()) || Number.isNaN(iade.getTime())) return { hata: "Tarihleri girin.", alanlar: v };
  if (iade.getTime() - alis.getTime() < 24 * 3600_000) return { hata: "İade, alıştan en az 24 saat sonra olmalı.", alanlar: v };
  const kanal = (["TELEFON", "OFIS", "ACENTE", "KURUMSAL"] as const).find((x) => x === v.kanal) ?? "TELEFON";
  let rzId = 0;
  try {
    ({ id: rzId } = await personelRezervasyonu({
      p: { alisSube: Number(v.alisSubeId), iadeSube: Number(v.iadeSubeId), alis, iade }, sinifId: Number(v.sinifId), kanal,
      karaListeOnay: v.karaListeOnay === "on",
      surucu: {
        adSoyad: v.adSoyad ?? "", kimlik: v.kimlik ?? "", telefon: v.telefon ?? "", eposta: v.eposta || null, adres: v.adres || null,
        dogum: new Date(`${v.dogumTarihi}T00:00:00Z`), ehliyet: new Date(`${v.ehliyetTarihi}T00:00:00Z`), ehliyetNo: v.ehliyetNo ?? "",
      },
      sonra: async (tx, r, musteriId, sinif, toplam) => {
        await bildir(tx, { musteriId, telefon: telefonBicimle(v.telefon ?? ""), konu: `Rezervasyonunuz alındı: ${r.rezervasyonNo}`,
          icerik: `Anahtar Araç Kiralama: ${r.rezervasyonNo} numaralı ${sinif.ad} rezervasyonunuz alındı. Alış: ${yaz.uzun(alis)}. Toplam ${tl(toplam)}.` });
      },
    }));
  } catch (e) {
    if (e instanceof HizmetHatasi) return { hata: e.message, alanlar: v };
    throw e;
  }
  await gunlugeYaz(k.id, "REZERVASYON", `Personel rezervasyonu #${rzId} (${kanal})`);
  redirect(`/panel/rezervasyonlar/${rzId}`);
}
