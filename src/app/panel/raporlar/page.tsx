import Link from "next/link";
import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { KANAL, tl } from "@/lib/etiketler";
import { trTarihSaat } from "@/lib/zaman";
import { yetkiIste } from "@/lib/yetki";
import { ornekVerileriYenile } from "./islemler";

export const metadata = { title: "Raporlar" };
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

function ayAraligi(yil: number, ay: number) {
  const bas = trTarihSaat(`${yil}-${String(ay).padStart(2, "0")}-01`, "00:00");
  const sy = ay === 12 ? yil + 1 : yil, sa = ay === 12 ? 1 : ay + 1;
  return { bas, bit: trTarihSaat(`${sy}-${String(sa).padStart(2, "0")}-01`, "00:00") };
}

async function Rapor({ searchParams }: { searchParams: Promise<{ ay?: string; yenile?: string }> }) {
  await yetkiIste("YONETICI");
  const sp = await searchParams;
  const simdi = new Date();
  const [yb, ab] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit" }).format(simdi).split("-").map(Number);
  const [yil, ay] = sp.ay && /^(20\d{2})-(0[1-9]|1[0-2])$/.test(sp.ay) ? sp.ay.split("-").map(Number) : [yb, ab];
  const { bas, bit } = ayAraligi(yil, ay);
  const ust = new Date(Math.min(bit.getTime(), simdi.getTime()));
  const onceki = ayAraligi(ay === 1 ? yil - 1 : yil, ay === 1 ? 12 : ay - 1);

  const [siniflar, kiralamalar, odemeler, oncekiOdemeler, kapanan, kanallar, cezalar] = await Promise.all([
    db.aracSinifi.findMany({ orderBy: { siralama: "asc" }, include: { _count: { select: { araclar: { where: { durum: { not: "PASIF" } } } } } } }),
    db.rezervasyon.findMany({ where: { durum: { in: ["KIRADA", "TAMAMLANDI"] }, alisZamani: { lt: ust }, iadeZamani: { gt: bas } }, select: { sinifId: true, alisZamani: true, iadeZamani: true } }),
    db.odeme.findMany({ where: { zaman: { gte: bas, lt: bit }, tur: { in: ["KAPORA", "KIRA", "EK_UCRET"] } } }),
    db.odeme.findMany({ where: { zaman: { gte: onceki.bas, lt: onceki.bit }, tur: { in: ["KAPORA", "KIRA", "EK_UCRET"] } } }),
    db.kontrolFormu.count({ where: { tip: "IADE", zaman: { gte: bas, lt: bit } } }),
    db.rezervasyon.groupBy({ by: ["kanal"], where: { olusturmaZamani: { gte: bas, lt: bit }, durum: { not: "IPTAL" } }, _count: true }),
    db.ceza.findMany({ where: { tebligTarihi: { gte: ayAraligi(ay <= 5 ? yil - 1 : yil, ((ay + 6) % 12) + 1).bas } }, select: { tebligTarihi: true, tutar: true, durum: true } }),
  ]);
  const gelir = (o: typeof odemeler) => o.reduce((t, x) => t + (x.durum === "BASARILI" ? Number(x.tutar) : x.durum === "IADE" ? -Number(x.tutar) : 0), 0);
  const saat = Math.max(1, (ust.getTime() - bas.getTime()) / 3600_000);
  const doluluk = siniflar.map((s) => {
    const dolu = kiralamalar.filter((r) => r.sinifId === s.id).reduce((t, r) => t + (Math.min(r.iadeZamani.getTime(), ust.getTime()) - Math.max(r.alisZamani.getTime(), bas.getTime())) / 3600_000, 0);
    return { ad: s.ad, adet: s._count.araclar, oran: s._count.araclar ? Math.round((dolu / (s._count.araclar * saat)) * 100) : 0 };
  });
  const filo = siniflar.reduce((t, s) => t + s._count.araclar, 0);
  const toplamDoluluk = Math.round(doluluk.reduce((t, d) => t + d.oran * d.adet, 0) / Math.max(1, filo));
  const kanalToplam = kanallar.reduce((t, k) => t + k._count, 0);
  const g1 = gelir(odemeler), g0 = gelir(oncekiOdemeler);
  const aylar6 = Array.from({ length: 6 }, (_, i) => { const m = ((ay - 6 + i + 12) % 12) + 1; return { m, y: m > ay ? yil - 1 : yil }; });
  const cezaAyTum = aylar6.map(({ m, y }) => {
    const { bas: b, bit: e } = ayAraligi(y, m);
    const ic = cezalar.filter((c) => c.tebligTarihi >= b && c.tebligTarihi < e);
    return { ad: AYLAR[m - 1], adet: ic.length, yansitilan: ic.filter((c) => ["TAHSIL_EDILDI", "BILDIRILDI", "IPTAL_EDILDI"].includes(c.durum)).reduce((t, c) => t + Number(c.tutar), 0),
      kalan: ic.filter((c) => c.durum === "FIRMADA_KALDI").reduce((t, c) => t + Number(c.tutar), 0) };
  });
  // Kaydın başladığı aydan önceki boş aylar gösterilmez (örnek veride ilk aylar boş kalabiliyor).
  const ilkDolu = cezaAyTum.findIndex((c) => c.adet > 0);
  const cezaAy = ilkDolu < 0 ? [] : cezaAyTum.slice(ilkDolu);
  const enCok = Math.max(1, ...cezaAy.map((c) => Math.max(c.yansitilan, c.kalan)));
  const ayLink = (dy: number, dm: number) => { const d = new Date(Date.UTC(yil, ay - 1 + dm, 1)); return `/panel/raporlar?ay=${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };

  return (
    <>
      <div className="ust-satir">
        <div><h1>{AYLAR[ay - 1]} {yil} raporu</h1><p>Üç nokta toplamı. {bit > simdi ? "Ay devam ediyor; doluluk bugüne kadarki süre üzerinden hesaplanır." : "Rakamlar kapanmış kiralamalardan hesaplanır."}</p></div>
        <div className="eylemler"><Link className="dugme ikincil" href={ayLink(0, -1)}>← Önceki ay</Link>{bit <= simdi && <Link className="dugme ikincil" href={ayLink(0, 1)}>Sonraki ay →</Link>}</div>
      </div>
      <div className="sayilar">
        <div className="sayi"><strong>%{toplamDoluluk}</strong><span>filo<br />doluluğu</span></div>
        <div className="sayi"><strong>{(g1 / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}</strong><span>milyon TL tahsilat<br />{g0 ? `önceki ay ${(g0 / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}` : ""}</span></div>
        <div className="sayi"><strong>{kapanan}</strong><span>kapanan<br />kiralama</span></div>
        <div className="sayi"><strong>0</strong><span>çifte rezervasyon<br />(veritabanı kısıtı)</span></div>
      </div>
      <div className="iki">
        <section className="panel">
          <header><h2>Sınıflara göre doluluk</h2><span>siyah çizgi: hedef %75</span></header>
          <div className="ic">
            {doluluk.map((d) => (
              <div className="cubuk" key={d.ad}><span>{d.ad} ({d.adet})</span><div className="yol"><div className="dolu" style={{ width: `${Math.min(100, d.oran)}%` }} /><div className="hedef" style={{ left: "75%" }} /></div><strong>%{d.oran}</strong></div>
            ))}
          </div>
        </section>
        <section className="panel">
          <header><h2>Rezervasyon kanalları</h2><span>{kanalToplam} rezervasyon</span></header>
          <table className="liste"><thead><tr><th>Kanal</th><th className="sag">Adet</th><th className="sag">Pay</th></tr></thead>
            <tbody>{kanallar.sort((a, b) => b._count - a._count).map((k) => <tr key={k.kanal}><td>{KANAL[k.kanal]}</td><td className="sag">{k._count}</td><td className="sag">%{Math.round((k._count / Math.max(1, kanalToplam)) * 100)}</td></tr>)}</tbody></table>
        </section>
      </div>
      <section className="panel">
        <header><h2>Ceza ve HGS tutarları</h2><span>{`Son ${cezaAy.length || 6} ay`}, tebliğ tarihine göre: kiracıya yönlendirilen ve firmada kalan</span></header>
        <div className="ic">
          {!cezaAy.length && <p style={{ fontSize: 13.5, color: "var(--gri)" }}>Bu dönemde ceza ya da HGS kaydı yok.</p>}
          {cezaAy.map((c) => (
            <div key={c.ad} style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: 10, alignItems: "center", padding: "3px 0" }}>
              <span style={{ fontSize: 13.5 }}>{c.ad}</span>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <div className="cubuk" style={{ gridTemplateColumns: "1fr 90px", padding: 0 }}><div className="yol" style={{ height: 12 }}><div className="dolu" style={{ width: `${(c.yansitilan / enCok) * 100}%` }} /></div><strong style={{ fontWeight: 600, fontSize: 12.5 }}>{tl(c.yansitilan)}</strong></div>
                <div className="cubuk" style={{ gridTemplateColumns: "1fr 90px", padding: 0 }}><div className="yol" style={{ height: 12 }}><div className="dolu kirmizi" style={{ width: `${(c.kalan / enCok) * 100}%` }} /></div><strong style={{ fontWeight: 600, fontSize: 12.5, color: "var(--kirmizi)" }}>{tl(c.kalan)}</strong></div>
              </div>
            </div>
          ))}
          <p style={{ fontSize: 12.5, color: "var(--gri)", marginTop: 8 }}>Mavi: kiracıya yönlendirilen veya itirazla iptal edilen; kırmızı: firmada kalan.</p>
        </div>
      </section>
      <section className="panel">
        <header><h2>Sunum için örnek veriler</h2></header>
        <form action={ornekVerileriYenile} className="ic" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="alan"><label htmlFor="onay">Bütün kayıtlar silinip bugüne göre yeniden oluşturulur. Onay için YENİLE yazın.</label><input id="onay" name="onay" autoComplete="off" /></div>
          <button className="dugme tehlike" type="submit">Örnek verileri yeniden oluştur</button>
          {sp.yenile === "onay" && <span className="ipucu kotu">Onay metni hatalı.</span>}
        </form>
      </section>
    </>
  );
}

export default function Raporlar({ searchParams }: { searchParams: Promise<{ ay?: string; yenile?: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Rapor searchParams={searchParams} /></Suspense>;
}
