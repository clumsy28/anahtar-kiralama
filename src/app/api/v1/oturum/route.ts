import { apiPersonel, hataYaniti, islem, jsonOku, yanit } from "@/lib/api";
import { ROL } from "@/lib/etiketler";
import { personelDogrula } from "@/lib/hizmet/giris";
import { OTURUM_SURESI_SN, oturumImzala } from "@/lib/oturum";
import { gunlugeYaz } from "@/lib/yetki";

/** POST /api/v1/oturum {eposta, parola}: personel girişi. Web panelindeki oturumun aynısı (10 saat, bir vardiya). */
export async function POST(req: Request) {
  return islem(async () => {
    const b = await jsonOku(req);
    const p = await personelDogrula(String(b.eposta ?? ""), String(b.parola ?? ""));
    if (!p) return hataYaniti("E-posta veya parola hatalı.", 401);
    const jeton = await oturumImzala({ personelId: p.id, rol: p.rol, ad: p.adSoyad });
    await gunlugeYaz(p.id, "GIRIS", `${p.adSoyad} mobil uygulamadan giriş yaptı`);
    return yanit({
      jeton, gecerlilikSn: OTURUM_SURESI_SN,
      personel: { id: p.id, adSoyad: p.adSoyad, rol: p.rol, rolAd: ROL[p.rol], subeId: p.subeId, subeAd: p.sube.ad },
    });
  });
}

/** GET /api/v1/oturum: jetonun hâlâ geçerli olup olmadığını ve personeli döndürür. */
export async function GET(req: Request) {
  return islem(async () => {
    const k = await apiPersonel(req);
    return yanit({ personel: { id: k.id, adSoyad: k.adSoyad, rol: k.rol, rolAd: ROL[k.rol], subeId: k.subeId, subeAd: k.subeAd } });
  });
}
