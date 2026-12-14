import { apiMusteri, hataYaniti, islem, yanit } from "@/lib/api";
import { musteriMesajlari, rezervasyonGetir } from "@/lib/hizmet/musteri";

/** GET /api/v1/rezervasyonlar/{no}/mesajlar: müşteriye giden SMS ve e-postaların uygulamadaki kopyası. */
export async function GET(req: Request, { params }: { params: Promise<{ no: string }> }) {
  return islem(async () => {
    const no = await apiMusteri(req, (await params).no);
    const rz = await rezervasyonGetir(no);
    if (!rz) return hataYaniti("Rezervasyon bulunamadı.", 404);
    return yanit({ mesajlar: await musteriMesajlari(rz) });
  });
}
