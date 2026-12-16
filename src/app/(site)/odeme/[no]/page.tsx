import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { yaz } from "@/lib/zaman";
import { odemeyiSonuclandir } from "./islemler";

export const metadata = { title: "Kapora ödemesi" };

function Adimlar() {
  return (
    <div className="site-ust adim-serit">
      <div className="adimlar">
        <span className="tamam"><i>✓</i>Araç sınıfı</span>
        <span className="tamam"><i>✓</i>Sürücü ve ek hizmetler</span>
        <span className="simdi"><i>3</i>Kapora ödemesi</span>
      </div>
    </div>
  );
}

async function Icerik({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: no }, include: { sinif: true, alisSube: true, iadeSube: true, hizmetler: { include: { hizmet: true } } } });
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  if (rz.durum !== "BEKLEMEDE") redirect(`/rezervasyon/${no}`);
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const onayla = odemeyiSonuclandir.bind(null, no, true);
  const reddet = odemeyiSonuclandir.bind(null, no, false);
  return (
    <div className="rez-duzen">
      <div className="form-yigin">
        <section className="blok">
          <h2>Kartla öde</h2>
          <div className="test-kart" aria-label="Test kartı">
            <span>Test kartı</span>
            <strong>4508 •••• •••• 4509</strong>
            <span>Son kullanma 12/30</span>
          </div>
          <p className="soluk" style={{ margin: "12px 0 16px" }}>
            Bu örnek sitede gerçek bir sanal POS kullanılmaz ve kart bilgisi istenmez. &quot;Ödemeyi tamamla&quot; düğmesi bankanın
            3D Secure onayından başarılı dönüşü, alttaki bağlantı ise reddedilen ödemeyi taklit eder.
          </p>
          <form action={onayla}><button className="dugme" type="submit" style={{ width: "100%" }}>{tl(f.kapora)} öde ve rezervasyonu tamamla</button></form>
          <form action={reddet} style={{ marginTop: 10, textAlign: "center" }}><button className="metin-dugme" type="submit">Reddedilen ödemeyi dene</button></form>
        </section>
        <p className="soluk">Ödeme 30 dakika içinde tamamlanmazsa rezervasyon kendiliğinden iptal olur ve araç yeniden müsait olur.</p>
      </div>
      <aside className="ozet">
        <div className="bas"><strong>{rz.sinif.ad}</strong><span>Rezervasyon {no}</span></div>
        <div className="rota">
          <div><b>Alış</b>{rz.alisSube.ad}, {yaz.uzun(rz.alisZamani)}</div>
          <div><b>İade</b>{rz.iadeSube.ad}, {yaz.uzun(rz.iadeZamani)}</div>
        </div>
        <div className="kalem"><span>Toplam kira bedeli ({f.gun} gün)</span><span>{tl(Number(rz.tutar))}</span></div>
        {rz.hizmetler.length > 0 && <div className="kalem"><span>Ek hizmetler<small>{rz.hizmetler.map((h) => h.hizmet.ad).join(", ")}</small></span><span>Dahil</span></div>}
        <div className="kalem toplam"><span>Şimdi ödenecek kapora</span><span>{tl(f.kapora)}</span></div>
        <div className="not">Kalan {tl(Number(rz.tutar) - f.kapora)} teslimde alınır. Teslimde kartınızdan {tl(f.depozito)} depozito provizyonu alınır.</div>
      </aside>
    </div>
  );
}

export default function OdemeSayfasi({ params }: { params: Promise<{ no: string }> }) {
  return (
    <>
      <Adimlar />
      <Suspense fallback={<Yukleniyor />}>
        <Icerik params={params} />
      </Suspense>
    </>
  );
}
