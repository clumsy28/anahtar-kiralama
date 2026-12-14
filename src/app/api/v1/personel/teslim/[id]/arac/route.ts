import { apiPersonel, islem, jsonOku, yanit } from "@/lib/api";
import { aracAta } from "@/lib/hizmet/teslim";

/** POST /api/v1/personel/teslim/{rezervasyonId}/arac {aracId}: rezervasyona araç atar (UC-06). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    const k = await apiPersonel(req);
    const b = await jsonOku(req);
    await aracAta(Number((await params).id), Number(b.aracId), k.id, "mobil");
    return yanit({ atandi: true });
  });
}
