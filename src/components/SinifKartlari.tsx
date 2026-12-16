import { io } from "next/cache";
import Link from "next/link";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { AracSilueti } from "./ortak";

/** Ana sayfadaki araç sınıfları: sınıf başına "günlük ... TL'den" fiyat ve filodaki örnek modeller. */
export async function SinifKartlari() {
  await io();
  const siniflar = await db.aracSinifi.findMany({ orderBy: { siralama: "asc" } });
  return (
    <div className="sinif-kartlari">
      {siniflar.map((s) => (
        <Link key={s.id} href={`/araclar#sinif-${s.id}`} className="sinif-karti">
          <AracSilueti tip={s.ad} />
          <strong>{s.ad}</strong>
          <span className="soluk">{s.ornekler}</span>
          <span className="fiyat-etiketi">Günlük <b>{tl(Number(s.gunlukFiyat))}</b>&apos;den</span>
        </Link>
      ))}
    </div>
  );
}

export function SinifKartlariIskelet() {
  return <div className="sinif-kartlari">{Array.from({ length: 5 }, (_, i) => <div key={i} className="sinif-karti iskelet" />)}</div>;
}
