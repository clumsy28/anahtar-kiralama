import { apiPersonel, hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { fotolariDogrula, hasarlariDogrula } from "@/lib/hizmet/belge";
import { teslimBilgisi, teslimTamamla } from "@/lib/hizmet/teslim";

/** GET /api/v1/personel/teslim/{rezervasyonId}: teslim belgesini doldurmak için gereken bilgiler. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    await apiPersonel(req);
    const b = await teslimBilgisi(Number((await params).id));
    if (!b) return hataYaniti("Rezervasyon bulunamadı.", 404);
    const { rz, f } = b;
    return yanit({
      rezervasyon: {
        id: rz.id, no: rz.rezervasyonNo, durum: rz.durum, alis: rz.alisZamani, iade: rz.iadeZamani, alisSube: rz.alisSube.ad, iadeSube: rz.iadeSube.ad,
        musteri: rz.musteri.adUnvan, surucu: rz.surucu?.adSoyad ?? rz.musteri.adUnvan, sinif: rz.sinif.ad, adresEksik: !rz.musteri.adres,
      },
      arac: rz.arac && { id: rz.arac.id, plaka: rz.arac.plaka, markaModel: rz.arac.markaModel, modelYili: rz.arac.modelYili, renk: rz.arac.renk, km: rz.arac.km },
      mevcutHasarlar: rz.arac?.hasarlar.map((h) => ({ id: h.id, bolge: h.bolge, tur: h.tur, x: h.konumX, y: h.konumY })) ?? [],
      depozito: f.depozito, kalan: b.kalan, kabisMetni: b.kabisMetni,
      uygunAraclar: b.uygunAraclar.map((a) => ({ id: a.id, plaka: a.plaka, markaModel: a.markaModel, km: a.km, durum: a.durum, sube: a.sube.ad })),
      teslimeUygun: rz.durum === "ONAYLANDI" && !!rz.arac,
      enErkenTeslim: new Date(rz.alisZamani.getTime() - 24 * 3600_000),
    });
  });
}

/** POST /api/v1/personel/teslim/{rezervasyonId}: teslim belgesini kaydeder, kiralamayı açar (UC-07, UC-08, UC-09). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    const k = await apiPersonel(req);
    const g = await jsonOku(req);
    const sonuc = await teslimTamamla(Number((await params).id), {
      km: Number(g.km), yakit: Number(g.yakit), kabisNo: String(g.kabisNo ?? ""), kod: String(g.kod ?? ""),
      kimlikGoruldu: g.kimlikGoruldu === true, provizyon: g.provizyon === true,
      hasarlar: hasarlariDogrula(g.hasarlar), fotolar: fotolariDogrula(g.fotolar),
    }, k.id, "mobil");
    return yanit(sonuc, 201);
  });
}
