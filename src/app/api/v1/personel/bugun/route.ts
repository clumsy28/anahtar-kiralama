import { apiPersonel, islem, sorgu, yanit } from "@/lib/api";
import { db } from "@/lib/db";
import { gunSayisi } from "@/lib/fiyat";
import { bugunListeleri } from "@/lib/hizmet/bugun";

/** GET /api/v1/personel/bugun?sube=2|tumu: şubenin bugünkü teslim ve iade listesi (panelin "Bugün" ekranıyla aynı). */
export async function GET(req: Request) {
  return islem(async () => {
    const k = await apiPersonel(req);
    const secim = sorgu(req).sube ?? String(k.subeId);
    const subeId = secim === "tumu" ? undefined : Number(secim) || k.subeId;
    const simdi = new Date();
    const [{ teslimler, iadeler }, subeler] = await Promise.all([
      bugunListeleri(subeId, simdi),
      db.sube.findMany({ orderBy: { siralama: "asc" }, select: { id: true, ad: true } }),
    ]);
    return yanit({
      simdi, subeId: subeId ?? null, subeler,
      teslimler: teslimler.map((r) => ({
        rezervasyonId: r.id, no: r.rezervasyonNo, zaman: r.alisZamani, musteri: r.musteri.adUnvan, sinif: r.sinif.ad,
        gun: gunSayisi(r.alisZamani, r.iadeZamani), hizmetler: r.hizmetler.map((h) => h.hizmet.ad.split(" (")[0]),
        plaka: r.arac?.plaka ?? null, kiralamaId: r.kiralama?.id ?? null,
        durum: r.durum === "KIRADA" ? "TESLIM_EDILDI" : !r.arac ? "ATAMA_GEREKLI" : r.alisZamani < simdi ? "MUSTERI_BEKLENIYOR" : "TESLIME_HAZIR",
      })),
      iadeler: iadeler.map((kir) => ({
        kiralamaId: kir.id, sozlesmeNo: kir.sozlesmeNo, zaman: kir.rezervasyon.iadeZamani, musteri: kir.rezervasyon.musteri.adUnvan,
        sinif: kir.rezervasyon.sinif.ad, iadeSube: kir.rezervasyon.iadeSube.ad, plaka: kir.rezervasyon.arac?.plaka ?? null,
        teslimKm: kir.formlar[0]?.km ?? null, teslimYakit: kir.formlar[0]?.yakitSeviyesi ?? null,
        gecikti: kir.rezervasyon.iadeZamani.getTime() + 3600_000 < simdi.getTime(),
      })),
    });
  });
}
