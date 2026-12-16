import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";

export const metadata = { title: "Şubeler" };

const NOTLAR: Record<string, string> = {
  Kozyatağı: "Merkez şubemiz. Aracınızı şubeden teslim alabilir, iadeyi çalışma saatleri içinde yapabilirsiniz. Hasar ve ceza işlemleri de burada yürütülür.",
  Ataşehir: "Ataşehir'deki iş merkezlerine yakın şubemiz. Kurumsal kiralamalarda araç teslimi ve iadesi için randevu verilir.",
  "Sabiha Gökçen Havalimanı": "Gelen yolcu çıkışında görevlimiz sizi karşılar ve aracı otoparkta teslim eder. Uçuşunuz gecikirse araç, rezervasyon saatinden itibaren en az 12 saat bekletilir.",
};

async function Liste() {
  await io();
  const subeler = await db.sube.findMany({ orderBy: { siralama: "asc" } });
  return (
    <div className="sube-liste">
      {subeler.map((s) => (
        <article className="sube-karti" key={s.id}>
          <span className="etiket mavi">{s.tur === "SUBE" ? "Şube" : "Teslim noktası"}</span>
          <h2>{s.ad}</h2>
          <dl>
            <dt>Adres</dt><dd>{s.adres}</dd>
            <dt>Çalışma saatleri</dt><dd>{s.saatler}</dd>
          </dl>
          <p>{NOTLAR[s.ad] ?? ""}</p>
        </article>
      ))}
    </div>
  );
}

export default function Subeler() {
  return (
    <div className="sayfa-genis">
      <h1>Şubeler ve teslim noktaları</h1>
      <p className="soluk giris-metni">Aracı bir noktadan alıp diğerine bırakabilirsiniz; farklı noktaya iade için ek ücret alınmaz. Rezervasyon yaparken alış ve iade noktasını ayrı ayrı seçmeniz yeterli.</p>
      <Suspense fallback={<Yukleniyor />}><Liste /></Suspense>
      <p style={{ marginTop: 22 }}><Link className="dugme" href="/#ara">Araç ara</Link></p>
    </div>
  );
}
