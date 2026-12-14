import { islem, jsonOku, sayiListesi, yanit } from "@/lib/api";
import { rezervasyonGetir, rezervasyonOzeti } from "@/lib/hizmet/musteri";
import { cevrimiciRezervasyon } from "@/lib/hizmet/rezervasyon";
import { musteriJetonuImzala } from "@/lib/oturum";

const ALANLAR = ["alisSube", "iadeSube", "alisTarih", "alisSaat", "iadeTarih", "iadeSaat", "sinif", "adSoyad", "kimlik",
  "dogumTarihi", "ehliyetTarihi", "ehliyetNo", "telefon", "eposta", "adres"] as const;

/**
 * POST /api/v1/rezervasyonlar: mobil uygulamadan rezervasyon (UC-02, kanal MOBIL). Web sitesiyle aynı kurallar
 * uygulanır. Yanıttaki müşteri jetonu, bu rezervasyonun ödemesi, görüntülenmesi ve iptali için kullanılır.
 */
export async function POST(req: Request) {
  return islem(async () => {
    const b = await jsonOku(req);
    const ham: Record<string, string> = Object.fromEntries(ALANLAR.map((k) => [k, b[k] == null ? "" : String(b[k])]));
    if (b.aydinlatma === true) ham.aydinlatma = "on";
    if (b.kampanya === true) ham.kampanya = "on";
    const r = await cevrimiciRezervasyon(ham, sayiListesi(b.hizmetler), "MOBIL");
    const rz = await rezervasyonGetir(r.no);
    return yanit({ no: r.no, jeton: await musteriJetonuImzala(r.no), rezervasyon: rz && rezervasyonOzeti(rz) }, 201);
  });
}
