import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { SAAT_MS, trGunAnahtari } from "./zaman";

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
  const yy = trGunAnahtari(alis).slice(2, 4);
  let s = "";
  for (let i = 0; i < 5; i++) s += HARF[Math.floor(Math.random() * HARF.length)];
  return `A${yy}-${s}`;
}

/** Yılın son sözleşme numarasının bir fazlası (S26-00001, S26-00002 …). Sayı beş haneli tutulduğu için
 *  metin sıralaması sayı sıralamasıyla aynıdır; kayıt sayısı yerine en büyük numara alındığından araya
 *  boşluk düşse de aynı numara ikinci kez üretilmez. */
export async function sozlesmeNoUret(c: Istemci, zaman: Date): Promise<string> {
  const yy = trGunAnahtari(zaman).slice(2, 4);
  const son = await c.kiralama.findFirst({ where: { sozlesmeNo: { startsWith: `S${yy}-` } }, orderBy: { sozlesmeNo: "desc" }, select: { sozlesmeNo: true } });
  const sira = son ? Number(son.sozlesmeNo.slice(4)) || 0 : 0;
  return `S${yy}-${String(sira + 1).padStart(5, "0")}`;
}

/** Teslimden önce aracın gerçekten verilebilir olduğunu denetler: önceki kiracı aracı iade etmemişse,
 *  araç bakımdaysa ya da aynı araç daha önce başlayan başka bir rezervasyona ayrılmışsa teslim yapılamaz.
 *  Engel varsa personele gösterilecek açıklamayı döner. */
export async function teslimEngeli(
  c: Istemci,
  rz: { id: number; aracId: number | null; alisZamani: Date; arac: { plaka: string; durum: string } | null },
): Promise<string | null> {
  if (!rz.aracId || !rz.arac) return "Rezervasyona araç atanmamış.";
  if (rz.arac.durum === "BAKIMDA" || rz.arac.durum === "PASIF") {
    return `${rz.arac.plaka} şu an ${rz.arac.durum === "BAKIMDA" ? "bakımda" : "kullanım dışı"}. Teslim için rezervasyona başka bir araç atayın.`;
  }
  const acik = await c.kiralama.findFirst({
    where: { durum: "ACIK", rezervasyon: { aracId: rz.aracId, id: { not: rz.id } } },
    include: { rezervasyon: { include: { musteri: true } } },
  });
  if (acik) {
    return `${rz.arac.plaka} hâlâ önceki kiracıda (sözleşme ${acik.sozlesmeNo}, ${acik.rezervasyon.musteri.adUnvan}). Önce aracın iadesini alın ya da bu rezervasyona başka bir araç atayın.`;
  }
  const once = await c.rezervasyon.findFirst({
    where: { aracId: rz.aracId, id: { not: rz.id }, durum: "ONAYLANDI", alisZamani: { lt: rz.alisZamani } },
    orderBy: { alisZamani: "asc" },
  });
  if (once) {
    return `${rz.arac.plaka} daha önce başlayan ${once.rezervasyonNo} numaralı rezervasyona ayrılmış ve o teslim henüz yapılmadı. Bu rezervasyona başka bir araç atayın ya da önceki rezervasyonu sonuçlandırın.`;
  }
  return null;
}

/** 30 dakika içinde ödemesi yapılmayan çevrim içi rezervasyonları iptal eder. Zamanlayıcı her sabah çalıştırır;
 *  panel listeleri de açılırken çağırır ki süresi dolmuş kayıtlar "yaklaşan" görünmesin. */
export async function beklemeSuresiDolanlariKapat(c: Istemci, simdi = new Date()) {
  return c.rezervasyon.updateMany({
    where: { durum: "BEKLEMEDE", olusturmaZamani: { lt: new Date(simdi.getTime() - BEKLEME_SURESI_MS) } },
    data: { durum: "IPTAL", iptalZamani: simdi, iptalNedeni: "30 dakika içinde ödeme yapılmadı" },
  });
}
