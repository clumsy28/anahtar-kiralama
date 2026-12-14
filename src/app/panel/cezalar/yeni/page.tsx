import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { trGunAnahtari } from "@/lib/zaman";
import { yetkiIste } from "@/lib/yetki";
import { CezaFormu } from "./CezaFormu";

export const metadata = { title: "Yeni ceza kaydı" };

async function Icerik() {
  await yetkiIste("OPERASYON");
  const araclar = await db.arac.findMany({ select: { plaka: true }, orderBy: { plaka: "asc" } });
  return <CezaFormu plakalar={araclar.map((a) => a.plaka)} bugun={trGunAnahtari(new Date())} />;
}

export default function YeniCeza() {
  return (
    <>
      <div className="ust-satir"><div><h1>Yeni ceza kaydı</h1><p>Tebligattaki bilgileri girin; sistem ihlal anında aracı kimin kullandığını bulur.</p></div></div>
      <Suspense fallback={<Yukleniyor />}><Icerik /></Suspense>
    </>
  );
}
