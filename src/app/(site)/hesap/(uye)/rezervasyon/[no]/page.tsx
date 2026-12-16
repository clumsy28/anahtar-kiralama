import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { RezervasyonAyrinti, rezervasyonGetir } from "@/components/RezervasyonAyrinti";
import { uyeIste } from "@/lib/uyelik";

export const metadata = { title: "Rezervasyon ayrıntısı" };

type P = { params: Promise<{ no: string }>; searchParams: Promise<{ iptal?: string }> };

async function Icerik({ params, searchParams }: P) {
  const { no } = await params;
  const u = await uyeIste(`/hesap/rezervasyon/${no}`);
  const { iptal } = await searchParams;
  const rz = await rezervasyonGetir(no);
  if (!rz || rz.musteriId !== u.id) notFound();
  return (
    <>
      {iptal && <div className="basari-kutusu">Rezervasyonunuz iptal edildi. Bilgilendirme mesajı telefonunuza ve e-postanıza gönderildi.</div>}
      <RezervasyonAyrinti rz={rz} donus={`/hesap/rezervasyon/${rz.rezervasyonNo}`} />
    </>
  );
}

export default function HesapRezervasyon(p: P) {
  return (
    <>
      <p><Link href="/hesap">← Rezervasyonlarım</Link></p>
      <Suspense fallback={<Yukleniyor />}><Icerik {...p} /></Suspense>
    </>
  );
}
