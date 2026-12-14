import { apiMusteri, hataYaniti, islem, yanit } from "@/lib/api";
import { rezervasyonGetir, rezervasyonOzeti } from "@/lib/hizmet/musteri";

/** GET /api/v1/rezervasyonlar/{no}: rezervasyonun güncel durumu (müşteri jetonu gerekir). */
export async function GET(req: Request, { params }: { params: Promise<{ no: string }> }) {
  return islem(async () => {
    const no = await apiMusteri(req, (await params).no);
    const rz = await rezervasyonGetir(no);
    if (!rz) return hataYaniti("Rezervasyon bulunamadı. Örnek veriler yenilenmiş olabilir.", 404);
    return yanit({ rezervasyon: rezervasyonOzeti(rz) });
  });
}
