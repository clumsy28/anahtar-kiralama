import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DurumEtiketi, Yukleniyor } from "@/components/ortak";
import { REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { iptalBilgisi, musteriIptal, musteriRezervasyonuBul } from "@/lib/hizmet/musteri";
import { HizmetHatasi } from "@/lib/hizmet/ortak";
import { yaz } from "@/lib/zaman";

export const metadata = { title: "Rezervasyonum" };

type Sp = Promise<{ no?: string; tel?: string; iptal?: string }>;

/** UC-05: müşteri rezervasyonunu numarası ve telefonunun son 4 hanesiyle bulur ve iptal edebilir (İG-06).
 *  Mobil uygulamadaki "Rezervasyonlarım" ekranı aynı hizmet fonksiyonlarını kullanır (lib/hizmet/musteri.ts). */
async function iptalEt(fd: FormData) {
  "use server";
  const no = String(fd.get("no") ?? "").trim().toUpperCase();
  const tel = String(fd.get("tel") ?? "").replace(/\D/g, "");
  if (!(await musteriRezervasyonuBul(no, tel))) redirect(`/rezervasyonum?no=${no}`);
  try {
    await musteriIptal(no);
  } catch (e) {
    if (e instanceof HizmetHatasi) redirect(`/rezervasyonum?no=${no}&tel=${tel}`);
    throw e;
  }
  redirect(`/rezervasyonum?no=${no}&tel=${tel}&iptal=1`);
}

async function Sonuc({ searchParams }: { searchParams: Sp }) {
  const { no = "", tel = "", iptal } = await searchParams;
  await io();
  const temizNo = no.trim().toUpperCase();
  const temizTel = tel.replace(/\D/g, "");
  let icerik: React.ReactNode = null;
  if (temizNo && temizTel.length === 4) {
    const rz = await musteriRezervasyonuBul(temizNo, temizTel);
    if (!rz) {
      icerik = <div className="hata-kutusu">Bu numara ve telefon bilgisiyle eşleşen bir rezervasyon bulunamadı.</div>;
    } else {
      const { iptalEdilebilir, ucret } = iptalBilgisi(rz);
      icerik = (
        <div className="blok" style={{ marginTop: 18 }}>
          {iptal && <div className="basari-kutusu" style={{ marginBottom: 12 }}>Rezervasyonunuz iptal edildi. Bilgilendirme mesajı gönderildi.</div>}
          <h2 style={{ display: "flex", gap: 10, alignItems: "center" }}>{rz.rezervasyonNo} <DurumEtiketi tablo={REZERVASYON_DURUMU} durum={rz.durum} /></h2>
          <div className="bilgi-izgara">
            <div><b>Araç sınıfı</b>{rz.sinif.ad}</div>
            <div><b>Alış</b>{rz.alisSube.ad}, {yaz.uzun(rz.alisZamani)}</div>
            <div><b>İade</b>{rz.iadeSube.ad}, {yaz.uzun(rz.iadeZamani)}</div>
          </div>
          {iptalEdilebilir && (
            <form action={iptalEt} style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <input type="hidden" name="no" value={rz.rezervasyonNo} /><input type="hidden" name="tel" value={temizTel} />
              <button className="dugme tehlike" type="submit">Rezervasyonu iptal et</button>
              <span style={{ fontSize: 13.5, color: "var(--gri)" }}>{ucret === 0 ? "Alışa 24 saatten fazla olduğu için iptal ücretsizdir." : `Alışa 24 saatten az kaldığı için ${tl(ucret)} (1 günlük kira) kesinti uygulanır.`}</span>
            </form>
          )}
        </div>
      );
    }
  }
  return (
    <>
      <form className="blok" method="get" style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end" }}>
        <div className="alan"><label htmlFor="no">Rezervasyon numarası</label><input id="no" name="no" defaultValue={temizNo} placeholder="A26-XXXXX" required /></div>
        <div className="alan"><label htmlFor="tel">Telefonunuzun son 4 hanesi</label><input id="tel" name="tel" defaultValue={temizTel} inputMode="numeric" maxLength={4} required /></div>
        <button className="dugme" type="submit">Göster</button>
      </form>
      {icerik}
    </>
  );
}

export default function Rezervasyonum({ searchParams }: { searchParams: Sp }) {
  return (
    <div className="sayfa-dar">
      <h1>Rezervasyonum</h1>
      <p style={{ color: "var(--gri)", marginBottom: 16 }}>Rezervasyonunuzu görüntülemek veya iptal etmek için bilgilerinizi girin.</p>
      <Suspense fallback={<Yukleniyor />}><Sonuc searchParams={searchParams} /></Suspense>
    </div>
  );
}
