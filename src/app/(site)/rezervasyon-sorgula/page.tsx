import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { RezervasyonAyrinti, rezervasyonGetir } from "@/components/RezervasyonAyrinti";
import { soyadUyar } from "@/lib/uyelik";

export const metadata = { title: "Rezervasyon sorgula" };

type Sp = Promise<{ no?: string; soyad?: string; iptal?: string }>;

/** UC-05: üye olmadan yapılan rezervasyon, rezervasyon numarası ve soyadıyla bulunur; görüntülenir veya iptal edilir. */
async function Sonuc({ searchParams }: { searchParams: Sp }) {
  const { no = "", soyad = "", iptal } = await searchParams;
  await io();
  const temizNo = no.trim().toUpperCase();
  let icerik: React.ReactNode = null;
  if (temizNo && soyad.trim()) {
    const rz = await rezervasyonGetir(temizNo);
    if (!rz || !soyadUyar([rz.musteri.adUnvan, rz.surucu?.adSoyad], soyad)) {
      icerik = <div className="hata-kutusu">Bu rezervasyon numarası ve soyadıyla eşleşen bir kayıt bulunamadı. Numarayı rezervasyon onay mesajınızdaki gibi (ör. A26-XXXXX) yazdığınızdan emin olun.</div>;
    } else {
      const donus = `/rezervasyon-sorgula?${new URLSearchParams({ no: rz.rezervasyonNo, soyad: soyad.trim() })}`;
      icerik = (
        <>
          {iptal && <div className="basari-kutusu">Rezervasyonunuz iptal edildi. Bilgilendirme mesajı telefonunuza ve e-postanıza gönderildi.</div>}
          <RezervasyonAyrinti rz={rz} soyad={soyad.trim()} donus={donus} />
        </>
      );
    }
  }
  return (
    <>
      <form className="blok sorgu-formu" method="get">
        <div className="alan"><label htmlFor="no">Rezervasyon numarası</label><input id="no" name="no" defaultValue={temizNo} placeholder="A26-XXXXX" required /></div>
        <div className="alan"><label htmlFor="soyad">Soyadınız</label><input id="soyad" name="soyad" defaultValue={soyad} autoComplete="family-name" required /></div>
        <button className="dugme" type="submit">Sorgula</button>
      </form>
      {icerik}
    </>
  );
}

export default function RezervasyonSorgula({ searchParams }: { searchParams: Sp }) {
  return (
    <div className="sayfa-dar">
      <h1>Rezervasyon sorgula</h1>
      <p className="soluk" style={{ marginBottom: 16 }}>
        Rezervasyon numaranızı onay SMS&apos;inde ve e-postasında bulabilirsiniz. Üyeyseniz bütün rezervasyonlarınızı{" "}
        <Link href="/hesap">Hesabım</Link> sayfasında görebilirsiniz.
      </p>
      <Suspense fallback={<Yukleniyor />}><Sonuc searchParams={searchParams} /></Suspense>
    </div>
  );
}
