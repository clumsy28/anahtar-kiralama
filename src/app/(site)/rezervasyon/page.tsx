import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { aramaCoz } from "@/lib/arama";
import { db } from "@/lib/db";
import { yaz } from "@/lib/zaman";
import { RezervasyonFormu } from "./RezervasyonFormu";

export const metadata = { title: "Rezervasyonu tamamla" };

type Sp = Promise<Record<string, string | string[] | undefined>>;

function Adimlar() {
  return (
    <div className="site-ust" style={{ justifyContent: "center", borderTop: "1px solid var(--cizgi)" }}>
      <div className="adimlar">
        <span className="tamam"><i>✓</i>Araç sınıfı</span>
        <span className="simdi"><i>2</i>Sürücü ve ek hizmetler</span>
        <span><i>3</i>Kapora ödemesi</span>
      </div>
    </div>
  );
}

async function Icerik({ searchParams }: { searchParams: Sp }) {
  const sp = await searchParams;
  await io();
  const { p, hata, ham } = aramaCoz(sp);
  const sinifId = Number(Array.isArray(sp.sinif) ? sp.sinif[0] : sp.sinif);
  const sinif = sinifId ? await db.aracSinifi.findUnique({ where: { id: sinifId } }) : null;
  if (!p || !sinif) {
    return <div className="sayfa-dar"><div className="hata-kutusu">{hata ?? "Araç sınıfı seçilmedi."}</div><p style={{ marginTop: 12 }}><Link href="/">Aramaya dön</Link></p></div>;
  }
  const [hizmetler, alisSube, iadeSube] = await Promise.all([
    db.ekHizmet.findMany({ orderBy: { id: "asc" } }),
    db.sube.findUnique({ where: { id: p.alisSube } }),
    db.sube.findUnique({ where: { id: p.iadeSube } }),
  ]);
  return (
    <RezervasyonFormu
      sinif={{ id: sinif.id, ad: sinif.ad, ornekler: sinif.ornekler, ozellikler: sinif.ozellikler, gunlukFiyat: Number(sinif.gunlukFiyat), depozito: Number(sinif.depozito), gunlukKmLimiti: sinif.gunlukKmLimiti, minYas: sinif.minYas, minEhliyetYili: sinif.minEhliyetYili }}
      hizmetler={hizmetler.map((h) => ({ id: h.id, ad: h.ad, aciklama: h.aciklama, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi }))}
      arama={ham} alisISO={p.alis.toISOString()} iadeISO={p.iade.toISOString()}
      alisYazi={yaz.uzun(p.alis)} iadeYazi={yaz.uzun(p.iade)} alisSube={alisSube?.ad ?? ""} iadeSube={iadeSube?.ad ?? ""}
    />
  );
}

export default function RezervasyonSayfasi({ searchParams }: { searchParams: Sp }) {
  return (
    <>
      <Adimlar />
      <Suspense fallback={<Yukleniyor />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </>
  );
}
