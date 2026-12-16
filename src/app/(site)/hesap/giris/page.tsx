import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { aktifUye, guvenliYol } from "@/lib/uyelik";
import { UyeGirisFormu } from "../Formlar";
import { YanBilgi } from "../YanBilgi";

export const metadata = { title: "Giriş yap" };

type Sp = Promise<{ sonra?: string }>;

async function Form({ searchParams }: { searchParams: Sp }) {
  const { sonra } = await searchParams;
  if (await aktifUye()) redirect(guvenliYol(sonra));
  return <UyeGirisFormu sonra={guvenliYol(sonra)} />;
}

export default function UyeGiris({ searchParams }: { searchParams: Sp }) {
  return (
    <div className="hesap-giris-duzen">
      <section className="hesap-kart">
        <h1>Giriş yap</h1>
        <p className="soluk">Rezervasyonlarınızı görmek ve daha hızlı kiralamak için hesabınıza giriş yapın.</p>
        <Suspense fallback={<Yukleniyor />}><Form searchParams={searchParams} /></Suspense>
        <p className="deneme-notu">Deneme hesabı: <code>musteri@anahtar.test</code>, parola <code>Anahtar2027</code></p>
      </section>
      <YanBilgi />
    </div>
  );
}
