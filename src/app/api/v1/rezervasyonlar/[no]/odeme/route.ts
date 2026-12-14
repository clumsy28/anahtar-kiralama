import { apiMusteri, hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { kaporaOde, rezervasyonGetir, rezervasyonOzeti } from "@/lib/hizmet/musteri";

/** POST /api/v1/rezervasyonlar/{no}/odeme {basarili}: test POS ile kapora ödemesi (gerçek kart bilgisi alınmaz). */
export async function POST(req: Request, { params }: { params: Promise<{ no: string }> }) {
  return islem(async () => {
    const no = await apiMusteri(req, (await params).no);
    const b = await jsonOku(req);
    const sonuc = await kaporaOde(no, b.basarili !== false);
    if (sonuc === "uygun-degil") return hataYaniti("Bu rezervasyon ödeme beklemiyor.", 409);
    if (sonuc === "suresi-doldu") return hataYaniti("Ödeme süresi (30 dakika) dolduğu için rezervasyon iptal edildi. Lütfen yeniden arama yapın.", 409);
    const rz = await rezervasyonGetir(no);
    return yanit({ sonuc, rezervasyon: rz && rezervasyonOzeti(rz) });
  });
}
