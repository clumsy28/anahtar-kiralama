import { hataYaniti, islem, sorgu, yanit } from "@/lib/api";
import { aramaCoz } from "@/lib/arama";
import { sinifSonuclari } from "@/lib/hizmet/arama";

/** GET /api/v1/arama?alisSube&iadeSube&alisTarih&alisSaat&iadeTarih&iadeSaat: sınıf bazında müsaitlik ve fiyat (UC-01). */
export async function GET(req: Request) {
  return islem(async () => {
    const { p, hata } = aramaCoz(sorgu(req));
    if (!p) return hataYaniti(hata ?? "Arama bilgileri eksik.", 400);
    const sonuclar = await sinifSonuclari(p);
    return yanit({
      alis: p.alis, iade: p.iade, gun: sonuclar[0]?.f.gun ?? 0,
      siniflar: sonuclar.map(({ s, m, f }) => ({
        id: s.id, ad: s.ad, ornekler: s.ornekler, ozellikler: s.ozellikler, musait: m.musait,
        gunlukFiyat: f.gunlukFiyat, kiraBrut: f.kiraBrut, indirim: f.indirim, sezon: f.sezon, toplam: f.toplam,
        kapora: f.kapora, depozito: f.depozito, kmHakki: f.kmHakki, kmAsimUcreti: Number(s.kmAsimUcreti),
        minYas: s.minYas, minEhliyetYili: s.minEhliyetYili,
      })),
    });
  });
}
