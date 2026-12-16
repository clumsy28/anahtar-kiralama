import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Etiket, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { CEZA_DURUMU, CEZA_TURU, HASAR_TURU, ODEME_TURU, tl } from "@/lib/etiketler";
import { depozitoSonTarihi } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { provizyonKaldir } from "../islemler";
import { kayitNo } from "@/lib/adres";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ islem?: string }> };

async function Icerik({ params, searchParams }: P) {
  await kullaniciGetir();
  const [{ id }, { islem }] = await Promise.all([params, searchParams]);
  const kir = await db.kiralama.findUnique({
    where: { id: kayitNo(id) },
    include: {
      rezervasyon: { include: { musteri: true, sinif: true, arac: true, alisSube: true, iadeSube: true, odemeler: { orderBy: { zaman: "asc" } } } },
      suruculer: { include: { surucu: true } },
      formlar: { include: { personel: true, hasarlar: true, fotograflar: true }, orderBy: { zaman: "asc" } },
      cezalar: true,
    },
  });
  if (!kir) return <div className="hata-kutusu">Kiralama bulunamadı.</div>;
  const rz = kir.rezervasyon;
  const iade = kir.formlar.find((f) => f.tip === "IADE");
  const provizyonAcik = kir.durum === "KAPANDI" && !kir.depozitoIadeZamani;
  return (
    <>
      {islem === "teslim" && <div className="basari-kutusu">Teslim tamamlandı. Sözleşme ve taşıt teslim belgesi müşterinin e-posta adresine gönderildi.</div>}
      {islem === "iade" && <div className="basari-kutusu">İade alındı. Taşıt iade belgesi ve hesap dökümü aynı gün e-postayla gönderildi.</div>}
      <div className="ust-satir">
        <div>
          <h1>Sözleşme {kir.sozlesmeNo} {kir.durum === "ACIK" ? <Etiket renk="yesil">Kirada</Etiket> : <Etiket renk="gri">Kapandı</Etiket>}</h1>
          <p>Rezervasyon <Link href={`/panel/rezervasyonlar/${rz.id}`}>{rz.rezervasyonNo}</Link>, kiracı {rz.musteri.adUnvan.replace(/\.$/, "")}. KABİS bildirim no {kir.kabisBildirimNo ?? <strong style={{ color: "var(--kirmizi)" }}>yok</strong>}{kir.kabisBildirimZamani ? ` (${yaz.tarihSaat(kir.kabisBildirimZamani)})` : ""}.</p>
        </div>
        <div className="eylemler">
          <Link className="dugme ikincil" href={`/panel/kiralamalar/${kir.id}/sozlesme`} target="_blank">Sözleşmeyi yazdır</Link>
          {kir.durum === "ACIK" && <Link className="dugme" href={`/panel/iade/${kir.id}`}>İade al</Link>}
        </div>
      </div>

      {provizyonAcik && (
        <section className="panel">
          <header><h2>Depozito provizyonu</h2><span>Son gün {yaz.tarih(depozitoSonTarihi(iade?.zaman ?? rz.iadeZamani))}</span></header>
          <form action={provizyonKaldir.bind(null, kir.id)} className="ic" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
            <div className="alan"><label htmlFor="mahsup">Mahsup tutarı (varsa)</label><input id="mahsup" name="mahsup" type="number" min={0} defaultValue={0} /></div>
            <div className="alan" style={{ minWidth: 260 }}><label htmlFor="aciklama">Mahsup gerekçesi</label><input id="aciklama" name="aciklama" placeholder="Ör. 15 Temmuz Köprüsü geçişi" /></div>
            <button className="dugme" type="submit">Provizyonu kaldır</button>
            <span style={{ fontSize: 13, color: "var(--gri)" }}>Mahsup varsa müşteriye önce bildirim gider (yönetmelik md. 14).</span>
          </form>
        </section>
      )}

      <div className="iki-esit">
        <section className="panel">
          <header><h2>Kiralama</h2></header>
          <div className="ic bilgi-izgara">
            <div><b>Araç</b>{rz.arac && <Plaka plaka={rz.arac.plaka} />}<br />{rz.arac?.markaModel}</div>
            <div><b>Alış</b>{rz.alisSube.ad}<br />{yaz.tarihSaat(rz.alisZamani)}</div>
            <div><b>İade</b>{rz.iadeSube.ad}<br />{yaz.tarihSaat(rz.iadeZamani)}</div>
            <div><b>Sürücüler</b>{kir.suruculer.map((s) => `${s.surucu.adSoyad}${s.anaSurucu ? " (ana)" : ""}`).join(", ")}</div>
            <div><b>Toplam tutar</b>{tl(Number(kir.toplamTutar))}</div>
            <div><b>SMS onayı</b>{kir.smsOnayZamani ? yaz.tarihSaat(kir.smsOnayZamani) : "–"}</div>
          </div>
        </section>
        <section className="panel">
          <header><h2>Ödemeler</h2></header>
          <table className="liste"><tbody>
            {rz.odemeler.map((o) => <tr key={o.id}><td>{yaz.tarihSaat(o.zaman)}</td><td>{ODEME_TURU[o.tur]}</td><td className="sag">{tl(Number(o.tutar))}</td>
              <td>{o.durum === "BASARILI" ? <Etiket renk="yesil">Başarılı</Etiket> : o.durum === "IADE" ? <Etiket renk="mavi">İade</Etiket> : <Etiket renk="kirmizi">Başarısız</Etiket>}</td></tr>)}
          </tbody></table>
        </section>
      </div>

      {kir.formlar.map((f) => (
        <section className="panel" key={f.id}>
          <header><h2>Taşıt {f.tip === "TESLIM" ? "teslim" : "iade"} belgesi</h2><span>{yaz.tarihSaat(f.zaman)}, {f.personel.adSoyad}</span></header>
          <div className="ic" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="bilgi-izgara">
              <div><b>Kilometre</b>{f.km.toLocaleString("tr-TR")} km</div>
              <div><b>Yakıt / şarj</b>{f.yakitSeviyesi}/8</div>
              <div><b>Bu belgede kaydedilen hasar</b>{f.hasarlar.length ? f.hasarlar.map((h) => `${h.bolge} (${HASAR_TURU[h.tur].toLowerCase()})`).join(", ") : "Yok"}</div>
            </div>
            {f.fotograflar.length > 0 && (
              <div className="fotolar">{f.fotograflar.map((p) => <div className="foto" key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- fotoğraflar data URL */}
                <img src={p.dosyaYolu} alt={p.aciklama} /><em>{p.aciklama}</em></div>)}</div>
            )}
          </div>
        </section>
      ))}

      {kir.cezalar.length > 0 && (
        <section className="panel">
          <header><h2>Bu kiralamaya ait cezalar</h2></header>
          <table className="liste"><tbody>
            {kir.cezalar.map((c) => <tr key={c.id}><td><Link href={`/panel/cezalar/${c.id}`}>{c.belgeNo}</Link></td><td>{CEZA_TURU[c.tur]}</td><td>{yaz.tarihSaat(c.ihlalZamani)}</td><td className="sag">{tl(Number(c.tutar))}</td><td><DurumEtiketi tablo={CEZA_DURUMU} durum={c.durum} /></td></tr>)}
          </tbody></table>
        </section>
      )}
    </>
  );
}

export default function KiralamaDetay(props: P) {
  return <Suspense fallback={<Yukleniyor />}><Icerik {...props} /></Suspense>;
}
