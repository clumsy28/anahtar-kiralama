import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ortak";
import { GirisFormu } from "./GirisFormu";

export const metadata = { title: "Personel girişi" };

async function Form({ searchParams }: { searchParams: Promise<{ sonra?: string }> }) {
  const { sonra = "/panel" } = await searchParams;
  return <GirisFormu sonra={sonra} />;
}

export default function Giris({ searchParams }: { searchParams: Promise<{ sonra?: string }> }) {
  return (
    <div className="giris-sayfa">
      <div className="giris-kart">
        <Logo alt="Kiralama Yönetim Sistemi" ad="KKYS" />
        <h1>Personel girişi</h1>
        <Suspense fallback={null}><Form searchParams={searchParams} /></Suspense>
        <Link href="/" style={{ fontSize: 14 }}>Müşteri sitesine dön</Link>
      </div>
    </div>
  );
}
