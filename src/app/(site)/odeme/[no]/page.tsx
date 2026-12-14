import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { yaz } from "@/lib/zaman";
import { odemeyiSonuclandir } from "./islemler";

export const metadata = { title: "Kapora ödemesi (test)" };

async function Icerik({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: no }, include: { sinif: true, alisSube: true, iadeSube: true } });
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  if (rz.durum !== "BEKLEMEDE") redirect(`/rezervasyon/${no}`);
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const onayla = odemeyiSonuclandir.bind(null, no, true);
  const reddet = odemeyiSonuclandir.bind(null, no, false);
  return (
    <>
      <h1>Kapora ödemesi</h1>
      <p style={{ color: "var(--gri)", marginBottom: 18 }}>Rezervasyon {no}: {rz.sinif.ad}, {rz.alisSube.ad} → {rz.iadeSube.ad}, {yaz.kisa(rz.alisZamani)} – {yaz.kisa(rz.iadeZamani)}</p>
      <div className="test-banti" style={{ marginBottom: 18 }}>
        <strong>Bu bir test ödemesidir.</strong> Prototipte gerçek bir sanal POS kullanılmaz ve kart bilgisi istenmez.
        Aşağıdaki düğmeler, bankanın 3D Secure doğrulamasından dönebilecek iki sonucu taklit eder.
      </div>
      <div className="blok">
        <div className="kalem" style={{ padding: "4px 0" }}><span>Toplam kira bedeli</span><span>{tl(Number(rz.tutar))}</span></div>
        <div className="kalem toplam" style={{ padding: "10px 0 4px" }}><span>Şimdi ödenecek kapora (1 günlük kira)</span><span>{tl(f.kapora)}</span></div>
        <p style={{ fontSize: 13.5, color: "var(--gri)", margin: "10px 0 16px" }}>
          Kalan {tl(Number(rz.tutar) - f.kapora)} teslimde alınır. Rezervasyon, ödeme tamamlanmazsa 30 dakika sonra kendiliğinden iptal olur.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <form action={onayla}><button className="dugme" type="submit">Ödemeyi onayla (test)</button></form>
          <form action={reddet}><button className="dugme ikincil" type="submit">Başarısız ödemeyi dene (test)</button></form>
        </div>
      </div>
    </>
  );
}

export default function OdemeSayfasi({ params }: { params: Promise<{ no: string }> }) {
  return (
    <div className="sayfa-dar">
      <Suspense fallback={<Yukleniyor />}>
        <Icerik params={params} />
      </Suspense>
    </div>
  );
}
