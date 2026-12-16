import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { aktifUye, guvenliYol } from "@/lib/uyelik";
import { UyeOlFormu } from "../Formlar";
import { YanBilgi } from "../YanBilgi";

export const metadata = { title: "Üye ol" };

type Sp = Promise<{ sonra?: string }>;

async function Form({ searchParams }: { searchParams: Sp }) {
  const { sonra } = await searchParams;
  if (await aktifUye()) redirect(guvenliYol(sonra));
  return <UyeOlFormu sonra={guvenliYol(sonra)} />;
}

export default function UyeOl({ searchParams }: { searchParams: Sp }) {
  return (
    <div className="hesap-giris-duzen">
      <section className="hesap-kart">
        <h1>Üye ol</h1>
        <p className="soluk">Üyelik ücretsizdir. Kimlik ve iletişim bilgileriniz kiralama sözleşmesinde kullanılır.</p>
        <Suspense fallback={<Yukleniyor />}><Form searchParams={searchParams} /></Suspense>
      </section>
      <YanBilgi />
    </div>
  );
}
