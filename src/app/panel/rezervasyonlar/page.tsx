import Link from "next/link";
import { Suspense } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { DurumEtiketi, Etiket, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { beklemeSuresiDolanlariKapat } from "@/lib/kurallar";
import { KANAL, REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { gunEkle, trGunBasi, yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";

export const metadata = { title: "Rezervasyonlar" };
type Sp = Promise<{ goster?: string; q?: string }>;

const GORUNUMLER: Record<string, string> = { gelecek: "Gelecek", bugun: "Bugün", kirada: "Kirada", gecmis: "Geçmiş", iptal: "İptal / gelmedi" };

async function Liste({ searchParams }: { searchParams: Sp }) {
  await kullaniciGetir();
  await beklemeSuresiDolanlariKapat(db);
  const { goster = "gelecek", q = "" } = await searchParams;
  const simdi = new Date(), gb = trGunBasi(simdi);
  const filtre: Record<string, Prisma.RezervasyonWhereInput> = {
    gelecek: { durum: { in: ["ONAYLANDI", "BEKLEMEDE"] }, alisZamani: { gte: gb } },
    bugun: { alisZamani: { gte: gb, lt: gunEkle(gb, 1) } },
    kirada: { durum: "KIRADA" },
    gecmis: { durum: "TAMAMLANDI" },
    iptal: { durum: { in: ["IPTAL", "GELMEDI"] } },
  };
  const arama: Prisma.RezervasyonWhereInput = q
    ? { OR: [{ rezervasyonNo: { contains: q.toUpperCase() } }, { musteri: { adUnvan: { contains: q, mode: "insensitive" } } }, { arac: { plaka: { contains: q.toUpperCase() } } }] }
    : {};
  const kayitlar = await db.rezervasyon.findMany({
    where: { ...(filtre[goster] ?? filtre.gelecek), ...arama },
    include: { musteri: true, sinif: true, arac: true, alisSube: true },
    orderBy: { alisZamani: goster === "gecmis" || goster === "iptal" ? "desc" : "asc" },
    take: 120,
  });
  return (
    <>
      <div className="filtre">
        <div className="sekmeler">
          {Object.entries(GORUNUMLER).map(([k, ad]) => <Link key={k} href={`/panel/rezervasyonlar?goster=${k}`} className={goster === k ? "aktif" : undefined}>{ad}</Link>)}
        </div>
        <form className="alan" style={{ flexDirection: "row", gap: 8, marginLeft: "auto" }}>
          <input type="hidden" name="goster" value={goster} />
          <input name="q" defaultValue={q} placeholder="No, müşteri veya plaka" aria-label="Ara" style={{ minWidth: 240 }} />
          <button className="dugme ikincil" type="submit">Ara</button>
        </form>
      </div>
      <section className="panel">
        <header><h2>{GORUNUMLER[goster] ?? "Gelecek"}</h2><span>{kayitlar.length} kayıt{kayitlar.length === 120 ? " (ilk 120)" : ""}</span></header>
        {kayitlar.length === 0 ? <p className="bos">Kayıt yok.</p> : (
          <div className="tablo-kap"><table className="liste">
            <thead><tr><th>No</th><th>Alış</th><th>Müşteri</th><th>Sınıf / araç</th><th>Kanal</th><th className="sag">Tutar</th><th>Durum</th></tr></thead>
            <tbody>
              {kayitlar.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/panel/rezervasyonlar/${r.id}`}><strong>{r.rezervasyonNo}</strong></Link></td>
                  <td>{yaz.kisa(r.alisZamani)} {yaz.saat(r.alisZamani)}<span className="ikincil-metin">{r.alisSube.ad} → {yaz.kisa(r.iadeZamani)}</span></td>
                  <td>{r.musteri.adUnvan}</td>
                  <td>{r.sinif.ad}<span className="ikincil-metin">{r.arac ? <Plaka plaka={r.arac.plaka} /> : r.durum === "ONAYLANDI" ? <Etiket renk="gri">Araç atanmadı</Etiket> : "–"}</span></td>
                  <td>{KANAL[r.kanal]}</td>
                  <td className="sag">{tl(Number(r.tutar))}</td>
                  <td><DurumEtiketi tablo={REZERVASYON_DURUMU} durum={r.durum} /></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}

export default function Rezervasyonlar({ searchParams }: { searchParams: Sp }) {
  return (
    <>
      <div className="ust-satir">
        <div><h1>Rezervasyonlar</h1><p>Telefonla ve ofiste gelen talepler de buradan girilir; müsaitlik web sitesiyle aynı kurallarla hesaplanır.</p></div>
        <Link className="dugme" href="/panel/rezervasyonlar/yeni">Yeni rezervasyon</Link>
      </div>
      <Suspense fallback={<Yukleniyor />}><Liste searchParams={searchParams} /></Suspense>
    </>
  );
}
