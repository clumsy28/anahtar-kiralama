import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AracSilueti, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";

export const metadata = { title: "Araçlarımız" };

async function Liste() {
  await io();
  const [siniflar, modeller] = await Promise.all([
    db.aracSinifi.findMany({ orderBy: { siralama: "asc" } }),
    db.arac.groupBy({ by: ["sinifId", "markaModel", "yakitVites"], _count: true, orderBy: { markaModel: "asc" } }),
  ]);
  return (
    <div className="filo-liste">
      {siniflar.map((s) => {
        const m = modeller.filter((x) => x.sinifId === s.id);
        return (
          <article className="filo-sinif" id={`sinif-${s.id}`} key={s.id}>
            <div className="gorsel"><AracSilueti tip={s.ad} /></div>
            <div>
              <h2>{s.ad}</h2>
              <p className="soluk">{s.ornekler}</p>
              <p>{s.ozellikler}</p>
              {m.length > 0 && (
                <p className="modeller"><b>Filomuzdaki modeller:</b> {m.map((x) => `${x.markaModel} (${x.yakitVites.toLocaleLowerCase("tr-TR")})`).join(", ")}</p>
              )}
            </div>
            <ul className="filo-kosul">
              <li>Sürücü en az {s.minYas} yaşında, ehliyeti en az {s.minEhliyetYili} yıllık</li>
              <li>Günlük {s.gunlukKmLimiti} km dahil, aşan km başına {tl(Number(s.kmAsimUcreti))}</li>
              <li>Depozito {tl(Number(s.depozito))} (kredi kartından provizyon)</li>
            </ul>
            <div className="fiyat">
              <span>Günlük</span>
              <strong>{tl(Number(s.gunlukFiyat))}</strong>
              <span>7 gün ve üzeri %10, 14 gün ve üzeri %15 indirim</span>
              <Link className="dugme" href="/#ara">Tarih seç</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function Araclar() {
  return (
    <div className="sayfa-genis">
      <h1>Araçlarımız</h1>
      <p className="soluk giris-metni">Rezervasyon araç sınıfına göre yapılır. Teslimde aynı sınıftan, rezervasyondaki özelliklere uygun bir araç verilir; o sınıfta araç kalmazsa bir üst sınıf ek ücret alınmadan verilir.</p>
      <Suspense fallback={<Yukleniyor />}><Liste /></Suspense>
    </div>
  );
}
