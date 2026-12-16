import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { aramaCoz, subeDenetle } from "@/lib/arama";
import { db } from "@/lib/db";
import { maskele } from "@/lib/kimlik";
import { aktifUye } from "@/lib/uyelik";
import { trGunAnahtari, yaz } from "@/lib/zaman";
import { RezervasyonFormu } from "./RezervasyonFormu";

export const metadata = { title: "Rezervasyonu tamamla" };

type Sp = Promise<Record<string, string | string[] | undefined>>;

function Adimlar() {
  return (
    <div className="site-ust adim-serit">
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
  const { p, hata: aramaHatasi, ham } = aramaCoz(sp);
  const hata = aramaHatasi ?? (p ? await subeDenetle(p) : null);
  const sinifId = Number(Array.isArray(sp.sinif) ? sp.sinif[0] : sp.sinif);
  const sinif = sinifId ? await db.aracSinifi.findUnique({ where: { id: sinifId } }) : null;
  if (!p || !sinif || hata) {
    return <div className="sayfa-dar"><div className="hata-kutusu">{hata ?? "Araç sınıfı seçilmedi."}</div><p style={{ marginTop: 12 }}><Link href="/">Aramaya dön</Link></p></div>;
  }
  const [hizmetler, alisSube, iadeSube, u] = await Promise.all([
    db.ekHizmet.findMany({ orderBy: { id: "asc" } }),
    db.sube.findUnique({ where: { id: p.alisSube } }),
    db.sube.findUnique({ where: { id: p.iadeSube } }),
    aktifUye(),
  ]);
  // Üyenin önceki rezervasyonundaki kendi sürücü kaydı varsa doğum ve ehliyet bilgileri oradan doldurulur.
  const sonSurucu = u ? await db.surucu.findFirst({ where: { musteriId: u.id, adSoyad: u.adSoyad }, orderBy: { id: "desc" } }) : null;
  const uye = u ? {
    adSoyad: u.adSoyad, kimlikMaske: maskele(u.kimlikSon4), telefon: u.telefon, eposta: u.eposta, adres: u.adres ?? "",
    dogumTarihi: sonSurucu ? trGunAnahtari(sonSurucu.dogumTarihi) : "", ehliyetTarihi: sonSurucu ? trGunAnahtari(sonSurucu.ehliyetTarihi) : "",
    ehliyetNo: sonSurucu?.ehliyetNo ?? "", kampanya: u.kampanyaOnayi,
  } : null;
  const buSayfa = `/rezervasyon?${new URLSearchParams({ ...ham, sinif: String(sinif.id) })}`;
  return (
    <RezervasyonFormu
      sinif={{ id: sinif.id, ad: sinif.ad, ornekler: sinif.ornekler, ozellikler: sinif.ozellikler, gunlukFiyat: Number(sinif.gunlukFiyat), depozito: Number(sinif.depozito), gunlukKmLimiti: sinif.gunlukKmLimiti, minYas: sinif.minYas, minEhliyetYili: sinif.minEhliyetYili }}
      hizmetler={hizmetler.map((h) => ({ id: h.id, ad: h.ad, aciklama: h.aciklama, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi }))}
      arama={ham} alisISO={p.alis.toISOString()} iadeISO={p.iade.toISOString()}
      alisYazi={yaz.uzun(p.alis)} iadeYazi={yaz.uzun(p.iade)} alisSube={alisSube?.ad ?? ""} iadeSube={iadeSube?.ad ?? ""}
      uye={uye} buSayfa={buSayfa}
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
