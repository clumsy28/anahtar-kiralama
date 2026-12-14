import "server-only";
import { db } from "@/lib/db";
import { gunEkle, trGunBasi } from "@/lib/zaman";

/**
 * Şube personelinin "Bugün" listesi: bugün teslim edilecek (dün gelmeyip hâlâ onaylı olanlar dahil) ve
 * bugün ya da daha önce iade edilmesi gereken açık kiralamalar. Panel ve mobil uygulama aynı listeyi görür.
 */
export async function bugunListeleri(subeId: number | undefined, simdi = new Date()) {
  const gb = trGunBasi(simdi), gs = gunEkle(gb, 1);
  const [teslimler, iadeler] = await Promise.all([
    db.rezervasyon.findMany({
      where: {
        ...(subeId ? { alisSubeId: subeId } : {}),
        OR: [
          { alisZamani: { gte: gb, lt: gs }, durum: { in: ["ONAYLANDI", "KIRADA"] } },
          { alisZamani: { gte: gunEkle(gb, -1), lt: gb }, durum: "ONAYLANDI" },
        ],
      },
      include: { musteri: true, sinif: true, arac: true, kiralama: true, hizmetler: { include: { hizmet: true } } },
      orderBy: { alisZamani: "asc" },
    }),
    db.kiralama.findMany({
      where: { durum: "ACIK", rezervasyon: { iadeZamani: { lt: gs }, ...(subeId ? { iadeSubeId: subeId } : {}) } },
      include: { rezervasyon: { include: { musteri: true, sinif: true, arac: true, iadeSube: true } }, formlar: { where: { tip: "TESLIM" } } },
      orderBy: { rezervasyon: { iadeZamani: "asc" } },
    }),
  ]);
  return { gb, gs, teslimler, iadeler };
}
