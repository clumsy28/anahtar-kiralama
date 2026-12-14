import { apiPersonel, islem, yanit } from "@/lib/api";
import { teslimKoduGonder } from "@/lib/hizmet/teslim";

/** POST /api/v1/personel/teslim/{rezervasyonId}/kod: müşterinin telefonuna sözleşme onay kodu gönderir. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return islem(async () => {
    await apiPersonel(req);
    await teslimKoduGonder(Number((await params).id));
    return yanit({ gonderildi: true });
  });
}
