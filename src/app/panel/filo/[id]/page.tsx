import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { ARAC_DURUMU, BAKIM_TURU, HASAR_TURU, REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { trGunAnahtari, yaz } from "@/lib/zaman";
import { kullaniciGetir, yetkiliMi } from "@/lib/yetki";
import { aracDurumu, bakimEkle, hasarGuncelle } from "../islemler";
import { kayitNo } from "@/lib/adres";

async function Icerik({ params }: { params: Promise<{ id: string }> }) {
  const k = await kullaniciGetir();
  const { id } = await params;
  const a = await db.arac.findUnique({
    where: { id: kayitNo(id) },
    include: { sinif: true, sube: true, bakimlar: { orderBy: { islemTarihi: "desc" } }, hasarlar: { orderBy: { tespitZamani: "desc" } },
      rezervasyonlar: { where: { durum: { in: ["ONAYLANDI", "KIRADA"] } }, include: { musteri: true }, orderBy: { alisZamani: "asc" }, take: 6 } },
  });
  if (!a) return <div className="hata-kutusu">Araç bulunamadı.</div>;
  const ops = yetkiliMi(k, "OPERASYON");
  return (
    <>
      <div className="ust-satir">
        <div><h1 style={{ display: "flex", gap: 12, alignItems: "center" }}><Plaka plaka={a.plaka} buyuk /> {a.markaModel} <DurumEtiketi tablo={ARAC_DURUMU} durum={a.durum} /></h1>
          <p>{a.sinif.ad}, {a.modelYili} model, {a.yakitVites}, {a.renk?.toLowerCase()}. Şu an {a.sube.ad}. {a.km.toLocaleString("tr-TR")} km. HGS {a.hgsEtiketNo ?? "–"}, GPS {a.gpsCihazNo}.</p></div>
        <div className="eylemler">
          {a.durum === "MUSAIT" && <form action={aracDurumu.bind(null, a.id, "BAKIMDA")}><button className="dugme ikincil" type="submit">Bakıma al</button></form>}
          {(a.durum === "BAKIMDA" || a.durum === "HAZIRLIKTA") && <form action={aracDurumu.bind(null, a.id, "MUSAIT")}><button className="dugme" type="submit">Müsait yap</button></form>}
          <Link className="dugme ikincil" href="/panel/filo">Filoya dön</Link>
        </div>
      </div>
      <div className="iki-esit">
        <section className="panel">
          <header><h2>Bakım, muayene ve sigorta</h2></header>
          <table className="liste"><thead><tr><th>Tarih</th><th>Tür</th><th className="sag">Km</th><th>Geçerlilik / sonraki</th><th className="sag">Tutar</th></tr></thead>
            <tbody>{a.bakimlar.map((b) => (
              <tr key={b.id}><td>{yaz.kisa(b.islemTarihi)}</td><td>{BAKIM_TURU[b.tur]}</td><td className="sag">{b.km.toLocaleString("tr-TR")}</td>
                <td>{b.gecerlilikBitis ? yaz.tarih(b.gecerlilikBitis) : b.sonrakiKm ? `${b.sonrakiKm.toLocaleString("tr-TR")} km` : "–"}</td><td className="sag">{b.tutar ? tl(Number(b.tutar)) : "–"}</td></tr>
            ))}</tbody></table>
          {ops && (
            <form action={bakimEkle.bind(null, a.id)} className="ic izgara3" style={{ borderTop: "1px solid var(--cizgi)" }}>
              <div className="alan"><label>Tür</label><select name="tur">{Object.entries(BAKIM_TURU).map(([k2, ad]) => <option key={k2} value={k2}>{ad}</option>)}</select></div>
              <div className="alan"><label>İşlem tarihi</label><input type="date" name="islemTarihi" defaultValue={trGunAnahtari(new Date())} required /></div>
              <div className="alan"><label>Km</label><input type="number" name="km" defaultValue={a.km} /></div>
              <div className="alan"><label>Geçerlilik bitişi</label><input type="date" name="gecerlilikBitis" /></div>
              <div className="alan"><label>Sonraki bakım km</label><input type="number" name="sonrakiKm" /></div>
              <div className="alan"><label>Tutar</label><input type="number" name="tutar" /></div>
              <div className="alan tam"><label>Açıklama</label><input name="aciklama" /></div>
              <div className="tam alt-eylem"><button className="dugme" type="submit">Kaydı ekle</button></div>
            </form>
          )}
        </section>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section className="panel">
            <header><h2>Hasarlar</h2><span>{a.hasarlar.filter((h) => h.durum === "ACIK").length} açık</span></header>
            {a.hasarlar.length === 0 ? <p className="bos">Kayıtlı hasar yok.</p> : a.hasarlar.map((h) => (
              <div className="uyari" key={h.id} style={{ gridTemplateColumns: "6px 1fr" }}>
                <div>
                  <strong>{h.bolge}, {HASAR_TURU[h.tur].toLowerCase()} {h.durum === "ONARILDI" && <span className="etiket gri">Onarıldı</span>}</strong>
                  <span>{yaz.kisa(h.tespitZamani)}{h.tahminiMaliyet ? `, tahmini ${tl(Number(h.tahminiMaliyet))}` : ""}. Ekspertiz: {h.ekspertizRaporNo ?? "yok (müşteriye yansıtılamaz)"}</span>
                  {ops && h.durum === "ACIK" && (
                    <form action={hasarGuncelle.bind(null, h.id)} style={{ display: "flex", gap: 6, marginTop: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <input className="girdi" name="ekspertiz" maxLength={30} defaultValue={h.ekspertizRaporNo ?? ""} placeholder="Ekspertiz rapor no" style={{ maxWidth: 180, minHeight: 32, padding: "4px 8px 2px" }} />
                      <label style={{ fontSize: 13 }}><input type="checkbox" name="onarildi" /> onarıldı</label>
                      <button className="dugme ikincil kucuk" type="submit">Kaydet</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </section>
          <section className="panel">
            <header><h2>Yaklaşan kiralamalar</h2></header>
            {a.rezervasyonlar.length === 0 ? <p className="bos">Atanmış kiralama yok.</p> : (
              <table className="liste"><tbody>{a.rezervasyonlar.map((r) => (
                <tr key={r.id}><td><Link href={`/panel/rezervasyonlar/${r.id}`}>{r.rezervasyonNo}</Link></td><td>{yaz.kisa(r.alisZamani)} – {yaz.kisa(r.iadeZamani)}</td><td>{r.musteri.adUnvan}</td><td><DurumEtiketi tablo={REZERVASYON_DURUMU} durum={r.durum} /></td></tr>
              ))}</tbody></table>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default function AracKarti({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik params={params} /></Suspense>;
}
