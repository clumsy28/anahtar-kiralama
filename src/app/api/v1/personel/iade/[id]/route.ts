import { apiPersonel, hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { fotolariDogrula, hasarlariDogrula } from "@/lib/hizmet/belge";
import { ekUcretOnizleme, iadeBilgisi, iadeTamamla } from "@/lib/hizmet/iade";

/** GET /api/v1/personel/iade/{kiralamaId}: iade belgesi için teslimdeki km/yakıt, km hakkı ve açık hasarlar. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    await apiPersonel(req);
    const b = await iadeBilgisi(Number((await params).id));
    if (!b) return hataYaniti("Kiralama bulunamadı.", 404);
    const { kir, rz, teslim, f } = b;
    return yanit({
      kiralama: { id: kir.id, sozlesmeNo: kir.sozlesmeNo, durum: kir.durum },
      rezervasyon: { no: rz.rezervasyonNo, alis: rz.alisZamani, iade: rz.iadeZamani, iadeSube: rz.iadeSube.ad, musteri: (rz.surucu?.adSoyad ?? rz.musteri.adUnvan).replace(/\.$/, ""), sinif: rz.sinif.ad },
      arac: rz.arac && { id: rz.arac.id, plaka: rz.arac.plaka, markaModel: rz.arac.markaModel },
      teslim: teslim && { km: teslim.km, yakit: teslim.yakitSeviyesi, zaman: teslim.zaman },
      kmHakki: f.kmHakki, kmAsimUcreti: Number(rz.sinif.kmAsimUcreti), gunlukFiyat: f.gunlukFiyat,
      mevcutHasarlar: rz.arac?.hasarlar.map((h) => ({ id: h.id, bolge: h.bolge, tur: h.tur, x: h.konumX, y: h.konumY })) ?? [],
      onizleme: teslim && kir.durum === "ACIK" ? ekUcretOnizleme(b, teslim.km, teslim.yakitSeviyesi) : null,
    });
  });
}

/** POST /api/v1/personel/iade/{kiralamaId}: iade belgesini kaydeder, ek ücreti tahsil eder ve kiralamayı kapatır. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    const k = await apiPersonel(req);
    const g = await jsonOku(req);
    const sonuc = await iadeTamamla(Number((await params).id), {
      km: Number(g.km), yakit: Number(g.yakit), musteriOnay: g.musteriOnay === true,
      hasarlar: hasarlariDogrula(g.hasarlar), fotolar: fotolariDogrula(g.fotolar),
    }, k.id, "mobil");
    return yanit(sonuc, 201);
  });
}
