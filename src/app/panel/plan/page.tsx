import Link from "next/link";
import { Suspense } from "react";
import { Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { ARAC_DURUMU } from "@/lib/etiketler";
import { gunEkle, trGunBasi, yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";

export const metadata = { title: "Araç planı" };
const GUN = 14;

async function Plan({ searchParams }: { searchParams: Promise<{ sinif?: string; kaydir?: string }> }) {
  await kullaniciGetir();
  const sp = await searchParams;
  const kaydir = Math.max(-520, Math.min(520, Math.trunc(Number(sp.kaydir ?? 0)) || 0));
  const simdi = new Date();
  const bas = gunEkle(trGunBasi(simdi), -1 + kaydir), bit = gunEkle(bas, GUN);
  const siniflar = await db.aracSinifi.findMany({ orderBy: { siralama: "asc" } });
  const istenen = Number(sp.sinif);
  const sinifId = siniflar.some((s) => s.id === istenen) ? istenen : siniflar[0]?.id;
  const [araclar, atanmamis] = await Promise.all([
    db.arac.findMany({
      where: { sinifId, durum: { not: "PASIF" } },
      include: { rezervasyonlar: { where: { alisZamani: { lt: bit }, iadeZamani: { gt: bas }, durum: { in: ["BEKLEMEDE", "ONAYLANDI", "KIRADA", "TAMAMLANDI"] } }, include: { musteri: true, kiralama: { include: { formlar: { where: { tip: "IADE" } } } } } } },
      orderBy: { plaka: "asc" },
    }),
    db.rezervasyon.findMany({ where: { sinifId, aracId: null, durum: { in: ["ONAYLANDI", "BEKLEMEDE"] }, alisZamani: { lt: bit }, iadeZamani: { gt: bas } } }),
  ]);
  const sure = bit.getTime() - bas.getTime();
  const yuzde = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - bas.getTime()) / sure) * 100));
  const gunler = Array.from({ length: GUN }, (_, i) => gunEkle(bas, i));
  const gunlukAtanmamis = gunler.map((g) => atanmamis.filter((r) => r.alisZamani < gunEkle(g, 1) && r.iadeZamani > g).length);
  const izgara = { gridTemplateColumns: "250px 1fr" };
  const cizgi = { backgroundSize: `calc(100% / ${GUN}) 100%` };
  return (
    <>
      <div className="filtre">
        <div className="sekmeler">
          {siniflar.map((s) => <Link key={s.id} href={`/panel/plan?sinif=${s.id}&kaydir=${kaydir}`} className={s.id === sinifId ? "aktif" : undefined}>{s.ad}</Link>)}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <Link className="dugme ikincil kucuk" href={`/panel/plan?sinif=${sinifId}&kaydir=${kaydir - 7}`}>← 1 hafta</Link>
          <Link className="dugme ikincil kucuk" href={`/panel/plan?sinif=${sinifId}`}>Bugün</Link>
          <Link className="dugme ikincil kucuk" href={`/panel/plan?sinif=${sinifId}&kaydir=${kaydir + 7}`}>1 hafta →</Link>
        </div>
      </div>
      <section className="panel plan">
        <div className="plan-izgara" style={izgara}>
          <div className="plan-bas" style={{ textAlign: "left", paddingLeft: 10 }}>{araclar.length} araç</div>
          <div className="plan-bas" style={{ display: "grid", gridTemplateColumns: `repeat(${GUN}, 1fr)`, padding: 0 }}>
            {gunler.map((g) => <div key={g.getTime()} className={`plan-bas${trGunBasi(simdi).getTime() === g.getTime() ? " bugun" : ""}`} style={{ border: 0 }}>{yaz.kisa(g)}</div>)}
          </div>
          <div className="plan-arac" style={{ background: "#FFFBEF" }}><strong>Araç atanmamış talepler</strong></div>
          <div className="plan-satir" style={{ ...cizgi, display: "grid", gridTemplateColumns: `repeat(${GUN}, 1fr)`, alignItems: "center", background: "#FFFBEF" }}>
            {gunlukAtanmamis.map((n, i) => <div key={i} style={{ textAlign: "center", fontWeight: 800, color: n ? "#7A5300" : "#C8CED5" }}>{n || "–"}</div>)}
          </div>
          {araclar.map((a) => (
            <div key={a.id} style={{ display: "contents" }}>
              <div className="plan-arac"><Plaka plaka={a.plaka} /><span style={{ fontSize: 12, color: "var(--gri)" }}>{a.markaModel.split(" ").slice(0, 2).join(" ")}, {ARAC_DURUMU[a.durum][0].toLowerCase()}</span></div>
              <div className="plan-satir" style={cizgi}>
                {simdi > bas && simdi < bit && <div className="plan-simdi" style={{ left: `${yuzde(simdi)}%` }} />}
                {a.rezervasyonlar.map((r) => {
                  // Erken dönen aracın çubuğu gerçek iade anında biter; geciken kiralama şu ana kadar uzar.
                  const donus = r.kiralama?.formlar[0]?.zaman;
                  const bitis = r.durum === "TAMAMLANDI" && donus ? donus : r.durum === "KIRADA" && r.iadeZamani < simdi ? simdi : r.iadeZamani;
                  const sol = yuzde(r.alisZamani), sag = yuzde(bitis);
                  return (
                    <Link key={r.id} href={`/panel/rezervasyonlar/${r.id}`} className={`plan-cubuk ${r.durum}`}
                      style={{ left: `${sol}%`, width: `calc(${sag - sol}% - 2px)` }} title={`${r.rezervasyonNo}, ${r.musteri.adUnvan}, ${yaz.tarihSaat(r.alisZamani)} – ${yaz.tarihSaat(r.iadeZamani)}`}>
                      {r.musteri.adUnvan}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
      <p style={{ fontSize: 13, color: "var(--gri)" }}>
        Yeşil: kirada, mavi: onaylı, sarı: ödeme bekliyor, gri: tamamlandı. Kırmızı çizgi şu anı gösterir. Bir araca zaman aralığı çakışan
        iki rezervasyon atanamaz; bu kural veritabanı düzeyinde de denetlenir.
      </p>
    </>
  );
}

export default function AracPlani({ searchParams }: { searchParams: Promise<{ sinif?: string; kaydir?: string }> }) {
  return (
    <>
      <div className="ust-satir"><div><h1>Araç planı</h1><p>Sınıf bazında 14 günlük doluluk. Bir çubuğa tıklayarak rezervasyonu açabilirsiniz.</p></div></div>
      <Suspense fallback={<Yukleniyor />}><Plan searchParams={searchParams} /></Suspense>
    </>
  );
}
