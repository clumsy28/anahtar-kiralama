import Link from "next/link";
import { Suspense } from "react";
import { Etiket, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { gunSayisi } from "@/lib/fiyat";
import { uyarilariGetir } from "@/lib/uyarilar";
import { gunEkle, trGunBasi, yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";

export const metadata = { title: "Bugün" };

type Sp = Promise<{ sube?: string; yetki?: string }>;

async function Icerik({ searchParams }: { searchParams: Sp }) {
  const k = await kullaniciGetir();
  const sp = await searchParams;
  const simdi = new Date();
  const gb = trGunBasi(simdi), gs = gunEkle(gb, 1);
  const subeler = await db.sube.findMany({ orderBy: { siralama: "asc" } });
  const secim = sp.sube ?? String(k.subeId);
  const subeId = secim === "tumu" ? undefined : Number(secim);
  const subeAd = subeId ? subeler.find((s) => s.id === subeId)?.ad : "Tüm noktalar";

  const [teslimler, iadeler, hazir, haftalik, uyarilar] = await Promise.all([
    db.rezervasyon.findMany({
      where: {
        ...(subeId ? { alisSubeId: subeId } : {}),
        OR: [
          { alisZamani: { gte: gb, lt: gs }, durum: { in: ["ONAYLANDI", "KIRADA"] } },
          { alisZamani: { gte: gunEkle(gb, -1), lt: gb }, durum: "ONAYLANDI" },
        ],
      },
      include: { musteri: true, sinif: true, arac: true, kiralama: true, hizmetler: { include: { hizmet: true } } },
      orderBy: { alisZamani: "asc" },
    }),
    db.kiralama.findMany({
      where: { durum: "ACIK", rezervasyon: { iadeZamani: { lt: gs }, ...(subeId ? { iadeSubeId: subeId } : {}) } },
      include: { rezervasyon: { include: { musteri: true, sinif: true, arac: true, iadeSube: true } }, formlar: { where: { tip: "TESLIM" } } },
      orderBy: { rezervasyon: { iadeZamani: "asc" } },
    }),
    db.arac.count({ where: { durum: "MUSAIT", ...(subeId ? { subeId } : {}) } }),
    (async () => {
      const bas = gunEkle(simdi, -7);
      const [kayitlar, filo] = await Promise.all([
        db.rezervasyon.findMany({ where: { durum: { in: ["KIRADA", "TAMAMLANDI"] }, alisZamani: { lt: simdi }, iadeZamani: { gt: bas } }, select: { alisZamani: true, iadeZamani: true } }),
        db.arac.count({ where: { durum: { not: "PASIF" } } }),
      ]);
      const dolu = kayitlar.reduce((t, r) => t + (Math.min(r.iadeZamani.getTime(), simdi.getTime()) - Math.max(r.alisZamani.getTime(), bas.getTime())), 0);
      return Math.round((dolu / (filo * 7 * 24 * 3600 * 1000)) * 100);
    })(),
    uyarilariGetir(simdi),
  ]);

  return (
    <>
      {sp.yetki === "yok" && <div className="uyari-kutusu">Bu sayfayı görüntüleme yetkiniz yok; Bugün ekranına yönlendirildiniz.</div>}
      <div className="ust-satir">
        <div>
          <h1>Bugün, {yaz.tarihGun(simdi)}</h1>
          <p>{subeAd}. Liste her teslim ve iadeden sonra kendiliğinden güncellenir.</p>
        </div>
        <div className="eylemler">
          <div className="sekmeler">
            {subeler.map((s) => <Link key={s.id} href={`/panel?sube=${s.id}`} className={subeId === s.id ? "aktif" : undefined}>{s.ad}</Link>)}
            <Link href="/panel?sube=tumu" className={!subeId ? "aktif" : undefined}>Tümü</Link>
          </div>
          <Link className="dugme" href="/panel/rezervasyonlar/yeni">Yeni rezervasyon</Link>
        </div>
      </div>

      <div className="sayilar">
        <div className="sayi"><strong>{teslimler.filter((t) => t.durum === "ONAYLANDI").length}</strong><span>teslim<br />yapılacak</span></div>
        <div className="sayi"><strong>{iadeler.length}</strong><span>iade<br />alınacak</span></div>
        <div className="sayi"><strong>{hazir}</strong><span>araç<br />otoparkta hazır</span></div>
        <div className="sayi"><strong>%{haftalik}</strong><span>son 7 günün<br />filo doluluğu</span></div>
      </div>

      <div className="iki">
        <section className="panel">
          <header><h2>Teslim edilecekler</h2><span>{teslimler.length} kiralama</span></header>
          {teslimler.length === 0 ? <p className="bos">Bugün bu noktadan teslim yok.</p> : (
            <div className="tablo-kap"><table className="liste">
              <thead><tr><th>Saat</th><th>Müşteri</th><th>Araç</th><th>Durum</th><th></th></tr></thead>
              <tbody>
                {teslimler.map((r) => {
                  const gecikti = r.durum === "ONAYLANDI" && r.alisZamani < simdi;
                  return (
                    <tr key={r.id} className={gecikti ? "vurgu" : undefined}>
                      <td className="saat">{r.alisZamani < gb ? `${yaz.kisa(r.alisZamani)} ` : ""}{yaz.saat(r.alisZamani)}</td>
                      <td>{r.musteri.adUnvan}<span className="ikincil-metin">{r.sinif.ad}, {gunSayisi(r.alisZamani, r.iadeZamani)} gün{r.hizmetler.length ? `, ${r.hizmetler.map((h) => h.hizmet.ad.split(" (")[0].toLowerCase()).join(", ")}` : ""}</span></td>
                      <td>{r.arac ? <Plaka plaka={r.arac.plaka} /> : <Etiket renk="gri">Araç atanmadı</Etiket>}</td>
                      <td>
                        {r.durum === "KIRADA" ? <Etiket renk="yesil">Teslim edildi</Etiket>
                          : !r.arac ? <Etiket renk="kirmizi">Atama gerekli</Etiket>
                          : r.arac.durum === "KIRADA" ? <Etiket renk="sari">Araç dönmedi</Etiket>
                          : r.arac.durum === "BAKIMDA" ? <Etiket renk="kirmizi">Araç bakımda</Etiket>
                          : gecikti ? <Etiket renk="sari">Müşteri bekleniyor</Etiket>
                          : <Etiket renk="mavi">Teslime hazır</Etiket>}
                      </td>
                      <td className="sag">
                        {r.durum === "KIRADA" && r.kiralama ? <Link className="dugme ikincil kucuk" href={`/panel/kiralamalar/${r.kiralama.id}`}>Aç</Link>
                          : !r.arac ? <Link className="dugme ikincil kucuk" href={`/panel/rezervasyonlar/${r.id}`}>Araç ata</Link>
                          : <Link className="dugme kucuk" href={`/panel/teslim/${r.id}`}>Teslim et</Link>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )}
        </section>

        <section className="panel">
          <header><h2>Dikkat isteyenler</h2><span>{uyarilar.length}</span></header>
          {uyarilar.length === 0 && <p className="bos">Bekleyen uyarı yok.</p>}
          {uyarilar.slice(0, 7).map((u, i) => (
            <div className={`uyari ${u.renk === "sari" ? "" : u.renk}`} key={i}>
              <div><strong>{u.href ? <Link href={u.href} style={{ color: "inherit" }}>{u.baslik}</Link> : u.baslik}</strong><span>{u.ayrinti}</span></div>
            </div>
          ))}
          {uyarilar.length > 7 && <p className="bos" style={{ paddingTop: 8 }}>ve {uyarilar.length - 7} uyarı daha (Filo ve bakım sayfasında).</p>}
        </section>
      </div>

      <section className="panel">
        <header><h2>İade alınacaklar</h2><span>{iadeler.length} kiralama</span></header>
        {iadeler.length === 0 ? <p className="bos">Bugün bu noktaya iade yok.</p> : (
          <div className="tablo-kap"><table className="liste">
            <thead><tr><th>Saat</th><th>Müşteri</th><th>Araç</th><th>Teslimdeki km / yakıt</th><th>Durum</th><th></th></tr></thead>
            <tbody>
              {iadeler.map((k) => {
                const r = k.rezervasyon;
                const gecikti = r.iadeZamani.getTime() + 3600_000 < simdi.getTime();
                const t = k.formlar[0];
                return (
                  <tr key={k.id} className={gecikti ? "vurgu" : undefined}>
                    <td className="saat">{r.iadeZamani < gb ? `${yaz.kisa(r.iadeZamani)} ` : ""}{yaz.saat(r.iadeZamani)}</td>
                    <td>{r.musteri.adUnvan}<span className="ikincil-metin">{r.sinif.ad}, {r.iadeSube.ad}</span></td>
                    <td>{r.arac && <Plaka plaka={r.arac.plaka} />}</td>
                    <td>{t ? `${t.km.toLocaleString("tr-TR")} km, ${t.yakitSeviyesi}/8` : "–"}</td>
                    <td>{gecikti ? <Etiket renk="kirmizi">Gecikti</Etiket> : <Etiket renk="mavi">Bekleniyor</Etiket>}</td>
                    <td className="sag"><Link className="dugme ikincil kucuk" href={`/panel/iade/${k.id}`}>İade al</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}

export default function Bugun({ searchParams }: { searchParams: Sp }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik searchParams={searchParams} /></Suspense>;
}
