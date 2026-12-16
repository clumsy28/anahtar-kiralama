import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { ARAC_DURUMU, KANAL, ODEME_TURU, REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { maskele } from "@/lib/kimlik";
import { atanabilirAraclar, beklemeSuresiDolanlariKapat, gelmediSiniri } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { aracAta, gelmediIsaretle, rezervasyonIptal } from "../islemler";
import { kayitNo } from "@/lib/adres";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string }> };

async function Icerik({ params, searchParams }: P) {
  await kullaniciGetir();
  const [{ id }, { hata }] = await Promise.all([params, searchParams]);
  await beklemeSuresiDolanlariKapat(db);
  const rz = await db.rezervasyon.findUnique({
    where: { id: kayitNo(id) },
    include: { musteri: true, surucu: true, sinif: true, arac: true, alisSube: true, iadeSube: true, kiralama: true, odemeler: { orderBy: { zaman: "asc" } }, hizmetler: { include: { hizmet: true } } },
  });
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const atanabilir = ["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum);
  const araclar = atanabilir ? await atanabilirAraclar(db, rz.sinifId, rz.alisZamani, rz.iadeZamani, rz.id) : [];
  const simdi = new Date();
  const gelmediOlabilir = rz.durum === "ONAYLANDI" && gelmediSiniri(rz.alisZamani, rz.iadeZamani) <= simdi;
  return (
    <>
      <div className="ust-satir">
        <div>
          <h1>Rezervasyon {rz.rezervasyonNo} <DurumEtiketi tablo={REZERVASYON_DURUMU} durum={rz.durum} /></h1>
          <p>{KANAL[rz.kanal]} kanalından, {yaz.tarihSaat(rz.olusturmaZamani)} tarihinde oluşturuldu.{rz.iptalNedeni ? ` ${rz.iptalNedeni}.` : ""}</p>
        </div>
        <div className="eylemler">
          {rz.kiralama && <Link className="dugme ikincil" href={`/panel/kiralamalar/${rz.kiralama.id}`}>Kiralamayı aç</Link>}
          {rz.durum === "ONAYLANDI" && rz.arac && <Link className="dugme" href={`/panel/teslim/${rz.id}`}>Teslim et</Link>}
          {gelmediOlabilir && <form action={gelmediIsaretle.bind(null, rz.id)}><button className="dugme ikincil" type="submit">Gelmedi olarak işaretle</button></form>}
          {atanabilir && <form action={rezervasyonIptal.bind(null, rz.id)}><button className="dugme tehlike" type="submit">İptal et</button></form>}
        </div>
      </div>
      {hata === "cakisma" && <div className="hata-kutusu">Bu araç seçilen tarihlerde başka bir rezervasyona atanmış. Listeden başka bir araç seçin.</div>}

      <div className="iki-esit">
        <section className="panel">
          <header><h2>Kiralama bilgileri</h2></header>
          <div className="ic bilgi-izgara">
            <div><b>Alış</b>{rz.alisSube.ad}<br />{yaz.uzun(rz.alisZamani)}</div>
            <div><b>İade</b>{rz.iadeSube.ad}<br />{yaz.uzun(rz.iadeZamani)}</div>
            <div><b>Sınıf</b>{rz.sinif.ad}</div>
            <div><b>Toplam</b>{tl(Number(rz.tutar))}</div>
            <div><b>Depozito</b>{tl(f.depozito)}</div>
            <div><b>Km hakkı</b>{f.kmHakki.toLocaleString("tr-TR")} km</div>
            <div style={{ gridColumn: "1 / -1" }}><b>Ek hizmetler</b>{rz.hizmetler.length ? rz.hizmetler.map((h) => `${h.hizmet.ad} (${tl(Number(h.birimFiyat))})`).join(", ") : "Yok"}</div>
          </div>
        </section>
        <section className="panel">
          <header><h2>Müşteri ve sürücü</h2></header>
          <div className="ic bilgi-izgara">
            <div><b>Müşteri</b>{rz.musteri.adUnvan}
              {(rz.musteri.parolaOzeti || rz.musteri.karaListe) && <br />}
              {rz.musteri.parolaOzeti && <span className="etiket mavi">Web sitesi üyesi</span>}{" "}
              {rz.musteri.karaListe && <span className="etiket kirmizi">Kara liste</span>}</div>
            <div><b>Kimlik / vergi no</b>{maskele(rz.musteri.kimlikSon4)}</div>
            <div><b>Telefon</b>{rz.musteri.telefon}</div>
            <div><b>Sürücü</b>{rz.surucu?.adSoyad ?? "–"}</div>
            <div><b>Ehliyet tarihi</b>{rz.surucu ? yaz.tarih(rz.surucu.ehliyetTarihi) : "–"}</div>
            <div><b>Tebligat adresi</b>{rz.musteri.adres ?? <span style={{ color: "var(--kirmizi)" }}>Eksik</span>}</div>
          </div>
        </section>
      </div>

      {atanabilir && (
        <section className="panel">
          <header><h2>Araç ataması</h2><span>{rz.arac ? "Atanmış araç değiştirilebilir" : "Bu tarihlerde boş olan araçlar"}</span></header>
          <div className="ic">
            {rz.arac && <p style={{ marginBottom: 10 }}>Atanan araç: <Plaka plaka={rz.arac.plaka} /> {rz.arac.markaModel}, {rz.arac.km.toLocaleString("tr-TR")} km</p>}
            {araclar.length === 0 ? <div className="uyari-kutusu">Bu sınıfta tarih aralığı boş araç yok. Yönetmelik gereği aynı veya üst sınıftan bir araç ek ücretsiz verilmelidir.</div> : (
              <form action={aracAta.bind(null, rz.id)} style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                <div className="alan" style={{ minWidth: 380 }}>
                  <label htmlFor="aracId">Araç</label>
                  <select id="aracId" name="aracId" defaultValue={rz.aracId ?? araclar[0]?.id}>
                    {araclar.map((a) => <option key={a.id} value={a.id}>{a.plaka}, {a.markaModel}, {a.km.toLocaleString("tr-TR")} km, {a.sube.ad} ({ARAC_DURUMU[a.durum][0].toLowerCase()})</option>)}
                  </select>
                </div>
                <button className="dugme" type="submit">{rz.arac ? "Aracı değiştir" : "Aracı ata"}</button>
              </form>
            )}
          </div>
        </section>
      )}

      <section className="panel">
        <header><h2>Ödemeler</h2></header>
        {rz.odemeler.length === 0 ? <p className="bos">Henüz ödeme yok. Telefonla alınan rezervasyonlarda ödeme teslimde alınır.</p> : (
          <table className="liste"><thead><tr><th>Zaman</th><th>Tür</th><th>Referans</th><th className="sag">Tutar</th><th>Durum</th></tr></thead>
            <tbody>{rz.odemeler.map((o) => (
              <tr key={o.id}><td>{yaz.tarihSaat(o.zaman)}</td><td>{ODEME_TURU[o.tur]}</td><td>{o.posReferans ?? "–"}</td><td className="sag">{tl(Number(o.tutar))}</td>
                <td>{o.durum === "BASARILI" ? <span className="etiket yesil">Başarılı</span> : o.durum === "IADE" ? <span className="etiket mavi">İade</span> : <span className="etiket kirmizi">Başarısız</span>}</td></tr>
            ))}</tbody></table>
        )}
      </section>
    </>
  );
}

export default function RezervasyonDetay(props: P) {
  return <Suspense fallback={<Yukleniyor />}><Icerik {...props} /></Suspense>;
}
