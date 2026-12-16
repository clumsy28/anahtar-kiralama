import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { ARAC_DURUMU } from "@/lib/etiketler";
import { yonetmelikUyarisi } from "@/lib/kurallar";
import { kalanGun, yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { aracDurumu } from "./islemler";

export const metadata = { title: "Filo ve bakım" };

function Bitis({ d, simdi }: { d?: Date | null; simdi: Date }) {
  if (!d) return <>–</>;
  const g = kalanGun(d, simdi);
  const renk = g < 0 ? "var(--kirmizi)" : g <= 30 ? "#7A5300" : "inherit";
  return (
    <span style={{ color: renk, fontWeight: g <= 30 ? 700 : 400, whiteSpace: "nowrap" }}>
      {yaz.kisaYil(d, simdi)}{g <= 30 && <small style={{ display: "block", fontSize: 12 }}>{g < 0 ? "süresi geçti" : `${g} gün kaldı`}</small>}
    </span>
  );
}

async function Liste({ searchParams }: { searchParams: Promise<{ durum?: string; sinif?: string }> }) {
  await kullaniciGetir();
  const ham = await searchParams;
  // Adresle gelen filtreler yalnızca bilinen değerlerse kullanılır (elle yazılmış hatalı adres hata vermesin)
  const sp = { durum: ham.durum && ham.durum in ARAC_DURUMU ? ham.durum : undefined, sinif: ham.sinif && /^\d{1,9}$/.test(ham.sinif) ? ham.sinif : undefined };
  const simdi = new Date();
  const buYil = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Istanbul", year: "numeric" }).format(simdi));
  const [siniflar, araclar] = await Promise.all([
    db.aracSinifi.findMany({ orderBy: { siralama: "asc" } }),
    db.arac.findMany({
      where: { ...(sp.durum ? { durum: sp.durum as never } : {}), ...(sp.sinif ? { sinifId: Number(sp.sinif) } : {}) },
      include: { sinif: true, sube: true, bakimlar: { orderBy: { islemTarihi: "desc" } }, hasarlar: { where: { durum: "ACIK" } } },
      orderBy: [{ sinif: { siralama: "asc" } }, { plaka: "asc" }],
    }),
  ]);
  const son = (a: (typeof araclar)[number], tur: string) => a.bakimlar.find((b) => b.tur === tur);
  return (
    <>
      <div className="filtre">
        <div className="sekmeler">
          <Link href="/panel/filo" className={!sp.durum && !sp.sinif ? "aktif" : undefined}>Tümü</Link>
          {Object.entries(ARAC_DURUMU).filter(([k]) => k !== "PASIF").map(([k, [ad]]) => <Link key={k} href={`/panel/filo?durum=${k}`} className={sp.durum === k ? "aktif" : undefined}>{ad}</Link>)}
        </div>
        <div className="sekmeler" style={{ marginLeft: "auto" }}>
          {siniflar.map((s) => <Link key={s.id} href={`/panel/filo?sinif=${s.id}`} className={sp.sinif === String(s.id) ? "aktif" : undefined}>{s.ad}</Link>)}
        </div>
      </div>
      <section className="panel">
        <header><h2>Araçlar</h2><span>{araclar.length} araç</span></header>
        <div className="tablo-kap"><table className="liste">
          <thead><tr><th>Plaka</th><th>Araç ve bulunduğu nokta</th><th className="sag">Km</th><th>Durum</th><th>Muayene</th><th>Trafik sig.</th><th>Kasko</th></tr></thead>
          <tbody>{araclar.map((a) => {
            const uyari = [...yonetmelikUyarisi(a, buYil)];
            const p = son(a, "PERIYODIK");
            if (p?.sonrakiKm && p.sonrakiKm - a.km <= 1500) uyari.push(`bakım ${p.sonrakiKm.toLocaleString("tr-TR")} km`);
            if (a.hasarlar.length) uyari.push(`${a.hasarlar.length} açık hasar`);
            return (
              <tr key={a.id}>
                <td><Link href={`/panel/filo/${a.id}`}><Plaka plaka={a.plaka} /></Link></td>
                <td style={{ whiteSpace: "nowrap" }}>{a.markaModel}<span className="ikincil-metin">{a.sinif.ad}, {a.modelYili} model, {a.sube.ad.replace(" Havalimanı", "")}</span>
                  {uyari.length > 0 && <span style={{ display: "block", whiteSpace: "normal", fontSize: 12.5, color: "#7A5300", marginTop: 2 }}>{uyari.join("; ")}</span>}</td>
                <td className="sag">{a.km.toLocaleString("tr-TR")}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <DurumEtiketi tablo={ARAC_DURUMU} durum={a.durum} />
                  {a.durum === "HAZIRLIKTA" && <form action={aracDurumu.bind(null, a.id, "MUSAIT")} style={{ marginTop: 6 }}><button className="dugme kucuk" type="submit">Hazırlık bitti</button></form>}
                  {a.durum === "BAKIMDA" && <form action={aracDurumu.bind(null, a.id, "MUSAIT")} style={{ marginTop: 6 }}><button className="dugme ikincil kucuk" type="submit">Bakım bitti</button></form>}
                </td>
                <td><Bitis d={son(a, "MUAYENE")?.gecerlilikBitis} simdi={simdi} /></td>
                <td><Bitis d={son(a, "TRAFIK_SIGORTASI")?.gecerlilikBitis} simdi={simdi} /></td>
                <td><Bitis d={son(a, "KASKO")?.gecerlilikBitis} simdi={simdi} /></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </section>
    </>
  );
}

export default function Filo({ searchParams }: { searchParams: Promise<{ durum?: string; sinif?: string }> }) {
  return (
    <>
      <div className="ust-satir"><div><h1>Filo ve bakım</h1><p>Muayene, sigorta ve kasko bitişleri 30 gün önceden uyarılır. Yönetmelik sınırı: 6 model yılı ve 180.000 km.</p></div></div>
      <Suspense fallback={<Yukleniyor />}><Liste searchParams={searchParams} /></Suspense>
    </>
  );
}
