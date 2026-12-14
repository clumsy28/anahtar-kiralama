import { hataYaniti, islem, sayiListesi, sorgu, yanit } from "@/lib/api";
import { aramaCoz } from "@/lib/arama";
import { fiyatOnizleme } from "@/lib/hizmet/arama";

/** GET /api/v1/fiyat?…arama…&sinif=3&hizmetler=1,4: seçilen ek hizmetlerle fiyat dökümü. */
export async function GET(req: Request) {
  return islem(async () => {
    const q = sorgu(req);
    const { p, hata } = aramaCoz(q);
    if (!p) return hataYaniti(hata ?? "Arama bilgileri eksik.", 400);
    const o = await fiyatOnizleme(p, Number(q.sinif), sayiListesi(q.hizmetler));
    if (!o) return hataYaniti("Araç sınıfı bulunamadı.", 404);
    return yanit({ sinif: { id: o.sinif.id, ad: o.sinif.ad, minYas: o.sinif.minYas, minEhliyetYili: o.sinif.minEhliyetYili }, fiyat: o.fiyat });
  });
}
