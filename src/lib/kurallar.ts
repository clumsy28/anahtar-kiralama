import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { SAAT_MS } from "./zaman";

type Istemci = PrismaClient | Prisma.TransactionClient;

/** Kapasiteyi işgal eden rezervasyon durumları. BEKLEMEDE olanlar yalnızca 30 dakika boyunca yer tutar. */
export const ETKIN_DURUMLAR = ["ONAYLANDI", "KIRADA"] as const;
export const BEKLEME_SURESI_MS = 30 * 60 * 1000;

function etkinFiltre(simdi = new Date()): Prisma.RezervasyonWhereInput {
  return {
    OR: [
      { durum: { in: [...ETKIN_DURUMLAR] } },
      { durum: "BEKLEMEDE", olusturmaZamani: { gt: new Date(simdi.getTime() - BEKLEME_SURESI_MS) } },
    ],
  };
}

/** İG-01: sınıftaki araç sayısından çakışan rezervasyonları düşerek müsait adedi bulur. */
export async function musaitAdet(c: Istemci, sinifId: number, alis: Date, iade: Date, haricId?: number) {
  const [kapasite, dolu] = await Promise.all([
    c.arac.count({ where: { sinifId, durum: { not: "PASIF" } } }),
    c.rezervasyon.count({
      where: {
        sinifId, alisZamani: { lt: iade }, iadeZamani: { gt: alis }, ...etkinFiltre(),
        ...(haricId ? { id: { not: haricId } } : {}),
      },
    }),
  ]);
  return { kapasite, dolu, musait: Math.max(0, kapasite - dolu) };
}

/** UC-06: araca atanabilecek, aralığı boş olan araçlar. Asıl güvence veritabanındaki dışlama kısıtıdır. */
export async function atanabilirAraclar(c: Istemci, sinifId: number, alis: Date, iade: Date, haricRezervasyonId?: number) {
  return c.arac.findMany({
    where: {
      sinifId, durum: { notIn: ["PASIF"] },
      rezervasyonlar: {
        none: {
          alisZamani: { lt: iade }, iadeZamani: { gt: alis }, ...etkinFiltre(),
          ...(haricRezervasyonId ? { id: { not: haricRezervasyonId } } : {}),
        },
      },
    },
    include: { sube: true },
    orderBy: [{ durum: "asc" }, { km: "asc" }],
  });
}

/** İG-07: gelmeyen müşteri için bekleme süresi (1–6 gün: 12 saat, 7+ gün: 24 saat). */
export function gelmediSiniri(alis: Date, iade: Date): Date {
  const gun = Math.ceil((iade.getTime() - alis.getTime()) / (24 * SAAT_MS));
  return new Date(alis.getTime() + (gun >= 7 ? 24 : 12) * SAAT_MS);
}

/** İG-06: iptal ücreti – alıştan 24 saat öncesine kadar ücretsiz, sonrasında en fazla 1 günlük ücret. */
export function iptalUcreti(alis: Date, gunlukFiyat: number, simdi = new Date()): number {
  return alis.getTime() - simdi.getTime() >= 24 * SAAT_MS ? 0 : gunlukFiyat;
}

/** İG-14: itiraz son günü – tebliğden itibaren 15 gün (5326 s. Kabahatler Kanunu md. 27). */
export function itirazSonTarihi(teblig: Date): Date {
  return new Date(teblig.getTime() + 15 * 24 * SAAT_MS);
}

/** İG-12: provizyon iadesi için son gün – iadeden itibaren 7 gün. */
export function depozitoSonTarihi(iade: Date): Date {
  return new Date(iade.getTime() + 7 * 24 * SAAT_MS);
}

/** İG-16: yönetmelik sınırları (6 model yılı, 180.000 km; elektrikli 300.000 km). */
export function yonetmelikUyarisi(a: { modelYili: number; km: number; yakitVites: string }, buYil: number) {
  const kmSiniri = a.yakitVites.toLowerCase().includes("elektrik") ? 300_000 : 180_000;
  const yas = buYil - a.modelYili;
  const uyarilar: string[] = [];
  if (a.km >= kmSiniri - 10_000) uyarilar.push(`${a.km.toLocaleString("tr-TR")} km, sınır ${kmSiniri.toLocaleString("tr-TR")} km`);
  if (yas >= 5) uyarilar.push(`${a.modelYili} model, 6 model yılı sınırına ${Math.max(0, 6 - yas)} yıl`);
  return uyarilar;
}

const HARF = "ACDEFGHJKLMNPQRTUVWXY34679";
export function rezervasyonNoUret(alis: Date): string {
  const yy = String(alis.getUTCFullYear()).slice(2);
  let s = "";
  for (let i = 0; i < 5; i++) s += HARF[Math.floor(Math.random() * HARF.length)];
  return `K${yy}-${s}`;
}

export async function sozlesmeNoUret(c: Istemci, zaman: Date): Promise<string> {
  const yy = String(zaman.getUTCFullYear()).slice(2);
  const adet = await c.kiralama.count({ where: { sozlesmeNo: { startsWith: `S${yy}-` } } });
  return `S${yy}-${String(adet + 1).padStart(5, "0")}`;
}
