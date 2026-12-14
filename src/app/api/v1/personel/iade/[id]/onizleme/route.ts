import { apiPersonel, hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { ekUcretOnizleme, iadeBilgisi } from "@/lib/hizmet/iade";

/** POST /api/v1/personel/iade/{kiralamaId}/onizleme {km, yakit}: girilen değerlere göre ek ücret dökümü (UC-12). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    await apiPersonel(req);
    const g = await jsonOku(req);
    const b = await iadeBilgisi(Number((await params).id));
    if (!b) return hataYaniti("Kiralama bulunamadı.", 404);
    const km = Number(g.km), yakit = Number(g.yakit);
    if (!Number.isFinite(km) || !Number.isFinite(yakit)) return hataYaniti("Km ve yakıt seviyesini girin.", 400);
    return yanit({ onizleme: ekUcretOnizleme(b, km, yakit) });
  });
}
