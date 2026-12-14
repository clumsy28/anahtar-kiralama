import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { gunEkle, trGunAnahtari } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { YeniFormu } from "./YeniFormu";

export const metadata = { title: "Yeni rezervasyon" };

async function Icerik() {
  const k = await kullaniciGetir();
  const [siniflar, subeler] = await Promise.all([
    db.aracSinifi.findMany({ orderBy: { siralama: "asc" }, select: { id: true, ad: true } }),
    db.sube.findMany({ orderBy: { siralama: "asc" }, select: { id: true, ad: true } }),
  ]);
  const yarin = gunEkle(new Date(), 1);
  return <YeniFormu siniflar={siniflar} subeler={subeler} varsayilan={{ tarih: trGunAnahtari(yarin), iade: trGunAnahtari(gunEkle(yarin, 3)), sube: k.subeId }} />;
}

export default function Yeni() {
  return (
    <>
      <div className="ust-satir"><div><h1>Yeni rezervasyon</h1><p>Telefonla, ofiste veya acente aracılığıyla gelen talepler. Müsaitlik ve sürücü koşulları web sitesiyle aynı kurallarla kontrol edilir.</p></div></div>
      <Suspense fallback={<Yukleniyor />}><Icerik /></Suspense>
    </>
  );
}
