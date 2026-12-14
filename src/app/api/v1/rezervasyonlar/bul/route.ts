import { hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { musteriRezervasyonuBul, rezervasyonOzeti } from "@/lib/hizmet/musteri";
import { musteriJetonuImzala } from "@/lib/oturum";

/** POST /api/v1/rezervasyonlar/bul {no, tel}: web sitesinden ya da telefonla yapılmış rezervasyonu uygulamaya ekler. */
export async function POST(req: Request) {
  return islem(async () => {
    const b = await jsonOku(req);
    const rz = await musteriRezervasyonuBul(String(b.no ?? ""), String(b.tel ?? ""));
    if (!rz) return hataYaniti("Bu numara ve telefon bilgisiyle eşleşen bir rezervasyon bulunamadı.", 404);
    return yanit({ no: rz.rezervasyonNo, jeton: await musteriJetonuImzala(rz.rezervasyonNo), rezervasyon: rezervasyonOzeti(rz) });
  });
}
