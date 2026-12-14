import { apiMusteri, islem, yanit } from "@/lib/api";
import { musteriIptal, rezervasyonGetir, rezervasyonOzeti } from "@/lib/hizmet/musteri";

/** POST /api/v1/rezervasyonlar/{no}/iptal: müşteri iptali; son 24 saatte 1 günlük kira kesilir (İG-06). */
export async function POST(req: Request, { params }: { params: Promise<{ no: string }> }) {
  return islem(async () => {
    const no = await apiMusteri(req, (await params).no);
    const sonuc = await musteriIptal(no);
    const rz = await rezervasyonGetir(no);
    return yanit({ ...sonuc, rezervasyon: rz && rezervasyonOzeti(rz) });
  });
}
