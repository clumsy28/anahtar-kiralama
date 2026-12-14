import "server-only";
import type { AramaParam } from "@/lib/arama";
import { db } from "@/lib/db";
import { fiyatHesapla } from "@/lib/fiyat";
import { musaitAdet } from "@/lib/kurallar";
import { sinifFiyatGirdisi } from "./ortak";

/** UC-01 Müsait Araç Ara: her araç sınıfı için müsait adet ve fiyat dökümü (İG-01, İG-03). */
export async function sinifSonuclari(p: AramaParam) {
  const siniflar = await db.aracSinifi.findMany({ orderBy: { siralama: "asc" } });
  return Promise.all(
    siniflar.map(async (s) => ({
      s,
      m: await musaitAdet(db, s.id, p.alis, p.iade),
      f: fiyatHesapla(sinifFiyatGirdisi(s), p.alis, p.iade),
    })),
  );
}

/** Seçilen ek hizmetlerle fiyat önizlemesi (mobil rezervasyon formundaki canlı toplam). */
export async function fiyatOnizleme(p: AramaParam, sinifId: number, hizmetIdleri: number[]) {
  const [sinif, hizmetler] = await Promise.all([
    db.aracSinifi.findUnique({ where: { id: sinifId } }),
    db.ekHizmet.findMany({ where: { id: { in: hizmetIdleri } } }),
  ]);
  if (!sinif) return null;
  return {
    sinif,
    fiyat: fiyatHesapla(sinifFiyatGirdisi(sinif), p.alis, p.iade,
      hizmetler.map((h) => ({ ad: h.ad, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi, adet: 1 }))),
  };
}
