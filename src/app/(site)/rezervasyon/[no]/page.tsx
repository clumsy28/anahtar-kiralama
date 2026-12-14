import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { yaz } from "@/lib/zaman";

export const metadata = { title: "Rezervasyon" };

async function Icerik({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ odeme?: string }> }) {
  const [{ no }, { odeme }] = await Promise.all([params, searchParams]);
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: no }, include: { sinif: true, alisSube: true, iadeSube: true, hizmetler: { include: { hizmet: true } } } });
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  return (
    <>
      {odeme === "tamam" && <div className="basari-kutusu" style={{ marginBottom: 16 }}>Kapora alındı, rezervasyonunuz onaylandı. Rezervasyon formu telefonunuza ve e-postanıza gönderildi.</div>}
      {odeme === "basarisiz" && <div className="hata-kutusu" style={{ marginBottom: 16 }}>Ödeme alınamadığı için rezervasyon iptal edildi. Araç yeniden müsait listesine döndü; dilerseniz yeniden deneyebilirsiniz.</div>}
      <h1>Rezervasyon {rz.rezervasyonNo}</h1>
      <p style={{ marginBottom: 16 }}><DurumEtiketi tablo={REZERVASYON_DURUMU} durum={rz.durum} /></p>
      <div className="blok">
        <div className="bilgi-izgara">
          <div><b>Araç sınıfı</b>{rz.sinif.ad}<br /><span style={{ color: "var(--gri)", fontSize: 13 }}>{rz.sinif.ornekler}</span></div>
          <div><b>Alış</b>{rz.alisSube.ad}<br />{yaz.uzun(rz.alisZamani)}</div>
          <div><b>İade</b>{rz.iadeSube.ad}<br />{yaz.uzun(rz.iadeZamani)}</div>
          <div><b>Toplam</b>{tl(Number(rz.tutar))}</div>
          <div><b>Depozito provizyonu (teslimde)</b>{tl(f.depozito)}</div>
          <div><b>Km hakkı</b>{f.kmHakki.toLocaleString("tr-TR")} km</div>
          {rz.hizmetler.length > 0 && <div className="tam" style={{ gridColumn: "1 / -1" }}><b>Ek hizmetler</b>{rz.hizmetler.map((h) => h.hizmet.ad).join(", ")}</div>}
        </div>
      </div>
      <p style={{ marginTop: 16, fontSize: 14 }}>
        Teslimde kimliğinizi ve ehliyetinizi yanınızda bulundurun. Rezervasyonu görüntülemek veya iptal etmek için{" "}
        <Link href={`/rezervasyonum?no=${rz.rezervasyonNo}`}>Rezervasyonum</Link> sayfasını kullanabilirsiniz.
      </p>
    </>
  );
}

export default function RezervasyonDetay(props: { params: Promise<{ no: string }>; searchParams: Promise<{ odeme?: string }> }) {
  return (
    <div className="sayfa-dar">
      <Suspense fallback={<Yukleniyor />}>
        <Icerik {...props} />
      </Suspense>
    </div>
  );
}
