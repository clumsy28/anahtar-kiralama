import { Suspense } from "react";
import { Etiket, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";

export const metadata = { title: "Giden iletiler" };

async function Liste() {
  await kullaniciGetir();
  const iletiler = await db.bildirim.findMany({ orderBy: { zaman: "desc" }, take: 80 });
  return (
    <section className="panel">
      <header><h2>{iletiler.length === 80 ? "Son 80 ileti" : `${iletiler.length} ileti`}</h2></header>
      {iletiler.length === 0 ? <p className="bos">Henüz ileti yok.</p> : (
        <table className="liste">
          <thead><tr><th>Zaman</th><th>Kanal</th><th>Alıcı</th><th>Konu ve içerik</th></tr></thead>
          <tbody>{iletiler.map((i) => (
            <tr key={i.id}>
              <td style={{ whiteSpace: "nowrap" }}>{yaz.tarihSaat(i.zaman)}</td>
              <td><Etiket renk={i.kanal === "SMS" ? "mavi" : "gri"}>{i.kanal === "SMS" ? "SMS" : "E-posta"}</Etiket></td>
              <td style={{ whiteSpace: "nowrap" }}>{i.alici}</td>
              <td><strong>{i.konu}</strong><span className="ikincil-metin">{i.icerik}</span></td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}

export default function Iletiler() {
  return (
    <>
      <div className="ust-satir"><div><h1>Giden iletiler</h1><p>Prototipte SMS ve e-postalar gerçekten gönderilmez; gönderilecek iletiler burada görünür (sözleşme onay kodu dahil).</p></div></div>
      <Suspense fallback={<Yukleniyor />}><Liste /></Suspense>
    </>
  );
}
