import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { uyeIste } from "@/lib/uyelik";
import { yaz } from "@/lib/zaman";

export const metadata = { title: "Rezervasyonlarım" };

type Satir = Awaited<ReturnType<typeof getir>>[number];
const getir = (musteriId: number) =>
  db.rezervasyon.findMany({ where: { musteriId }, include: { sinif: true, alisSube: true, iadeSube: true }, orderBy: { alisZamani: "desc" } });

function Liste({ baslik, satirlar, bos }: { baslik: string; satirlar: Satir[]; bos?: React.ReactNode }) {
  if (!satirlar.length && !bos) return null;
  return (
    <section className="rz-grup">
      <h2>{baslik}</h2>
      {satirlar.length === 0 ? bos : satirlar.map((r) => (
        <Link className="rz-satir" key={r.id} href={`/hesap/rezervasyon/${r.rezervasyonNo}`}>
          <div><strong>{r.sinif.ad}</strong><span>{r.rezervasyonNo}</span></div>
          <div><strong>{r.alisSube.ad}{r.iadeSube.id !== r.alisSube.id ? ` → ${r.iadeSube.ad}` : ""}</strong><span>{yaz.kisa(r.alisZamani)} – {yaz.kisa(r.iadeZamani)}</span></div>
          <div className="sag"><DurumEtiketi tablo={REZERVASYON_DURUMU} durum={r.durum} /><span>{tl(Number(r.tutar))}</span></div>
        </Link>
      ))}
    </section>
  );
}

async function Icerik({ searchParams }: { searchParams: Promise<{ yeni?: string }> }) {
  const u = await uyeIste("/hesap");
  const { yeni } = await searchParams;
  const hepsi = await getir(u.id);
  const simdi = new Date();
  const yaklasan = hepsi.filter((r) => ["BEKLEMEDE", "ONAYLANDI", "KIRADA"].includes(r.durum) && r.iadeZamani >= simdi).reverse();
  const gecmis = hepsi.filter((r) => ["TAMAMLANDI", "GELMEDI"].includes(r.durum) || (["ONAYLANDI", "KIRADA"].includes(r.durum) && r.iadeZamani < simdi));
  const iptal = hepsi.filter((r) => r.durum === "IPTAL" || (r.durum === "BEKLEMEDE" && r.iadeZamani < simdi));
  return (
    <>
      {yeni && <div className="basari-kutusu">Üyeliğiniz açıldı. Hoş geldiniz!</div>}
      <Liste baslik="Yaklaşan rezervasyonlar" satirlar={yaklasan}
        bos={<div className="bos-durum">Yaklaşan bir rezervasyonunuz yok. <Link href="/#ara">Araç arayın</Link></div>} />
      <Liste baslik="Geçmiş kiralamalar" satirlar={gecmis} />
      <Liste baslik="İptal edilenler" satirlar={iptal} />
    </>
  );
}

export default function Rezervasyonlarim({ searchParams }: { searchParams: Promise<{ yeni?: string }> }) {
  return (
    <>
      <h1>Rezervasyonlarım</h1>
      <Suspense fallback={<Yukleniyor />}><Icerik searchParams={searchParams} /></Suspense>
    </>
  );
}
