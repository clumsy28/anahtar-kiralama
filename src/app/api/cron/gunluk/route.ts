import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { BEKLEME_SURESI_MS, gelmediSiniri } from "@/lib/kurallar";
import { uyarilariGetir } from "@/lib/uyarilar";
import { gunEkle, trGunBasi, yaz } from "@/lib/zaman";

/**
 * UC-21 Hatırlatma ve Uyarı Gönder – "Zamanlayıcı" aktörü. Vercel Cron her sabah 08.00'de (05.00 UTC) çağırır.
 * 1) 30 dakikada ödenmeyen çevrim içi rezervasyonları iptal eder.
 * 2) Bekleme süresi dolan rezervasyonları GELMEDI yapar (yönetmelik md. 11).
 * 3) Ertesi gün araç alacak müşterilere hatırlatma gönderir.
 * 4) Operasyon sorumlusuna günün uyarı özetini e-postayla gönderir.
 */
export async function GET(request: Request) {
  const gizli = process.env.CRON_SECRET;
  if (!gizli || request.headers.get("authorization") !== `Bearer ${gizli}`) {
    return Response.json({ hata: "yetkisiz" }, { status: 401 });
  }
  const simdi = new Date();
  const zamanAsimi = await db.rezervasyon.updateMany({
    where: { durum: "BEKLEMEDE", olusturmaZamani: { lt: new Date(simdi.getTime() - BEKLEME_SURESI_MS) } },
    data: { durum: "IPTAL", iptalZamani: simdi, iptalNedeni: "30 dakika içinde ödeme yapılmadı" },
  });

  const bekleyen = await db.rezervasyon.findMany({ where: { durum: "ONAYLANDI", alisZamani: { lt: simdi } } });
  let gelmedi = 0;
  for (const r of bekleyen) {
    if (gelmediSiniri(r.alisZamani, r.iadeZamani) <= simdi) {
      await db.rezervasyon.update({ where: { id: r.id }, data: { durum: "GELMEDI", aracId: null } });
      gelmedi++;
    }
  }

  const yarin = gunEkle(trGunBasi(simdi), 1);
  const yarinkiler = await db.rezervasyon.findMany({
    where: { durum: "ONAYLANDI", alisZamani: { gte: yarin, lt: gunEkle(yarin, 1) } }, include: { musteri: true, alisSube: true },
  });
  for (const r of yarinkiler) {
    await bildir(db, { musteriId: r.musteriId, telefon: r.musteri.telefon, konu: `Hatırlatma: ${r.rezervasyonNo}`,
      icerik: `Anahtar Araç Kiralama: aracınızı yarın ${yaz.saat(r.alisZamani)}'da ${r.alisSube.ad} noktasından teslim alacaksınız. Kimlik ve ehliyetinizi yanınızda bulundurun.` });
  }

  const uyarilar = await uyarilariGetir(simdi);
  const ops = await db.personel.findFirst({ where: { rol: "OPERASYON", aktif: true } });
  if (ops && uyarilar.length) {
    await bildir(db, { eposta: ops.eposta, konu: `Günün uyarıları (${uyarilar.length})`, icerik: uyarilar.slice(0, 15).map((u) => `• ${u.baslik}: ${u.ayrinti}`).join("\n") });
  }
  return Response.json({ zamanAsimi: zamanAsimi.count, gelmedi, hatirlatma: yarinkiler.length, uyari: uyarilar.length });
}
