import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { CEZA_DURUMU, CEZA_TURU, tl } from "@/lib/etiketler";
import { itirazSonTarihi } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { yetkiIste } from "@/lib/yetki";

export const metadata = { title: "Cezalar ve HGS" };

async function Liste({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  await yetkiIste("OPERASYON");
  const { durum } = await searchParams;
  const cezalar = await db.ceza.findMany({
    where: durum === "acik" ? { durum: { in: ["KAYDEDILDI", "ESLESTIRILDI", "ITIRAZ_EDILDI", "BILDIRILDI"] } } : {},
    include: { arac: true, kiralama: { include: { rezervasyon: { include: { musteri: true } } } } },
    orderBy: { tebligTarihi: "desc" },
  });
  const toplam = (f: (c: (typeof cezalar)[number]) => boolean) => cezalar.filter(f).reduce((t, c) => t + Number(c.tutar), 0);
  return (
    <>
      <div className="sayilar">
        <div className="sayi"><strong>{cezalar.filter((c) => c.durum === "ESLESTIRILDI").length}</strong><span>itiraz<br />edilmeli</span></div>
        <div className="sayi"><strong>{cezalar.filter((c) => c.durum === "BILDIRILDI").length}</strong><span>kiracıdan<br />tahsil bekliyor</span></div>
        <div className="sayi"><strong>{tl(toplam((c) => c.durum === "TAHSIL_EDILDI"))}</strong><span>kiracıya<br />yansıtılan</span></div>
        <div className="sayi"><strong>{tl(toplam((c) => c.durum === "FIRMADA_KALDI"))}</strong><span>firmada<br />kalan</span></div>
      </div>
      <div className="filtre"><div className="sekmeler">
        <Link href="/panel/cezalar" className={!durum ? "aktif" : undefined}>Tümü</Link>
        <Link href="/panel/cezalar?durum=acik" className={durum === "acik" ? "aktif" : undefined}>Açık olanlar</Link>
      </div></div>
      <section className="panel">
        <header><h2>Tebligatlar</h2><span>{cezalar.length} kayıt</span></header>
        {cezalar.length === 0 ? <p className="bos">Kayıt yok.</p> : (
          <div className="tablo-kap"><table className="liste">
            <thead><tr><th>Belge no</th><th>Tür</th><th>Araç</th><th>İhlal</th><th>Kiracı</th><th className="sag">Tutar</th><th>Durum</th><th>Son gün</th></tr></thead>
            <tbody>{cezalar.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/panel/cezalar/${c.id}`}><strong>{c.belgeNo}</strong></Link></td>
                <td>{CEZA_TURU[c.tur]}</td>
                <td><Plaka plaka={c.arac.plaka} /></td>
                <td>{yaz.tarihSaat(c.ihlalZamani)}</td>
                <td>{c.kiralama?.rezervasyon.musteri.adUnvan ?? <span style={{ color: "var(--gri)" }}>Eşleşme yok</span>}</td>
                <td className="sag">{tl(Number(c.tutar))}</td>
                <td><DurumEtiketi tablo={CEZA_DURUMU} durum={c.durum} /></td>
                <td>{c.durum === "ESLESTIRILDI" ? yaz.kisa(itirazSonTarihi(c.tebligTarihi)) : "–"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}

export default function Cezalar({ searchParams }: { searchParams: Promise<{ durum?: string }> }) {
  return (
    <>
      <div className="ust-satir">
        <div><h1>Cezalar ve HGS</h1><p>Trafik cezaları KABİS kaydıyla doğrudan kiracıya kesilir (KTK md. 116). Firmaya gelenler burada eşleştirilir ve takip edilir.</p></div>
        <Link className="dugme" href="/panel/cezalar/yeni">Yeni ceza kaydı</Link>
      </div>
      <Suspense fallback={<Yukleniyor />}><Liste searchParams={searchParams} /></Suspense>
    </>
  );
}
