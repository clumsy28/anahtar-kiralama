import Link from "next/link";
import { Suspense } from "react";
import { DurumEtiketi, Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { CEZA_DURUMU, CEZA_TURU, tl } from "@/lib/etiketler";
import { itirazSonTarihi } from "@/lib/kurallar";
import { GUN_MS, kalanGun, trGunBasi, yaz } from "@/lib/zaman";
import { yetkiIste } from "@/lib/yetki";
import { cezaDurumDegistir } from "../islemler";
import { kayitNo } from "@/lib/adres";

async function Icerik({ params }: { params: Promise<{ id: string }> }) {
  await yetkiIste("OPERASYON");
  const { id } = await params;
  const c = await db.ceza.findUnique({
    where: { id: kayitNo(id) },
    include: { arac: true, odemeler: true, kiralama: { include: { formlar: true, suruculer: { include: { surucu: true } }, rezervasyon: { include: { musteri: true, sinif: true } } } } },
  });
  if (!c) return <div className="hata-kutusu">Kayıt bulunamadı.</div>;
  const kr = c.kiralama;
  const teslim = kr?.formlar.find((f) => f.tip === "TESLIM")?.zaman;
  const iade = kr?.formlar.find((f) => f.tip === "IADE")?.zaman ?? kr?.rezervasyon.iadeZamani;
  const son = itirazSonTarihi(c.tebligTarihi);
  const kalan = kalanGun(son);
  const gecis = (yeni: Parameters<typeof cezaDurumDegistir>[1], metin: string, sinif = "dugme ikincil") =>
    <form action={cezaDurumDegistir.bind(null, c.id, yeni)}><button className={sinif} type="submit">{metin}</button></form>;

  // Zaman çizelgesi: teslimden 1 gün önce ile iadeden 1 gün sonrası
  let cizelge: React.ReactNode = null;
  if (teslim && iade) {
    const bas = trGunBasi(new Date(teslim.getTime() - GUN_MS / 2)).getTime(), bit = trGunBasi(new Date(iade.getTime() + GUN_MS * 1.5)).getTime();
    const y = (d: Date | number) => ((Number(d) - bas) / (bit - bas)) * 100;
    const gunler = [];
    for (let g = bas; g <= bit; g += GUN_MS) gunler.push(g);
    cizelge = (
      <div className="zaman">
        <div className="eksen" />
        <div className="kira" style={{ left: `${y(teslim)}%`, width: `${y(iade) - y(teslim)}%` }}><b>Kiralama: {yaz.kisa(teslim)} {yaz.saat(teslim)} – {yaz.kisa(iade)} {yaz.saat(iade)}</b></div>
        <div className="ihlal" style={{ left: `${y(c.ihlalZamani)}%` }}><b>İhlal: {yaz.kisa(c.ihlalZamani)} {yaz.saat(c.ihlalZamani)}</b></div>
        {gunler.map((g) => <span className="tik" key={g} style={{ left: `${y(g)}%` }}>{yaz.kisa(new Date(g))}</span>)}
      </div>
    );
  }
  return (
    <>
      <div className="ust-satir">
        <div><h1>{CEZA_TURU[c.tur]} <DurumEtiketi tablo={CEZA_DURUMU} durum={c.durum} /></h1><p>Belge {c.belgeNo}, tebliğ {yaz.tarih(c.tebligTarihi)}. {c.aciklama}</p></div>
        <div className="eylemler"><Link className="dugme ikincil" href="/panel/cezalar">Listeye dön</Link></div>
      </div>
      <div className="iki-esit">
        <section className="panel">
          <header><h2>Tebligat</h2></header>
          <div className="ic bilgi-izgara">
            <div><b>Araç</b><Plaka plaka={c.arac.plaka} /></div>
            <div><b>İhlal zamanı</b>{yaz.tarihSaat(c.ihlalZamani)}</div>
            <div><b>Tutar</b>{tl(Number(c.tutar))}</div>
          </div>
        </section>
        <section className="panel">
          <header><h2>Eşleşme sonucu</h2></header>
          <div className="ic" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {kr ? (
              <>
                <div className="basari-kutusu">Kiralama {kr.sozlesmeNo}, {kr.rezervasyon.musteri.adUnvan.replace(/\.$/, "")}. Sürücü: {kr.suruculer.map((s) => s.surucu.adSoyad).join(", ")}.{" "}
                  <Link href={`/panel/kiralamalar/${kr.id}`}>Sözleşmeyi aç</Link></div>
                {cizelge}
                <div className="bilgi-izgara">
                  <div><b>KABİS bildirimi</b>{kr.kabisBildirimNo ? `${kr.kabisBildirimNo}${kr.kabisBildirimZamani ? `, ${yaz.tarihSaat(kr.kabisBildirimZamani)}` : ""}` : <span style={{ color: "var(--kirmizi)" }}>Yok</span>}</div>
                  <div><b>Kiracının tebligat adresi</b>{kr.rezervasyon.musteri.adres ? "Var (sözleşmede)" : "Yok"}</div>
                  <div><b>Ceza kime kesilmeliydi?</b>{c.tur === "TRAFIK" ? (kr.kabisBildirimNo ? "Kiracıya (KTK md. 116)" : "Firmaya (KABİS kaydı yok)") : "Araç sahibine; kiracıya yansıtılır"}</div>
                </div>
              </>
            ) : <div className="uyari-kutusu">İhlal anında araç kirada değildi. Ceza firmada kalır; ilgili personel belirlenmelidir.</div>}
          </div>
        </section>
      </div>

      {c.durum === "ESLESTIRILDI" && (
        <div className={kalan <= 3 ? "hata-kutusu" : "uyari-kutusu"}>
          <strong>Ceza firmaya kesilmiş: itiraz edilmeli.</strong> Son itiraz günü {yaz.tarih(son)} (tebliğden itibaren 15 gün, {kalan >= 0 ? `${kalan} gün kaldı` : "süre geçti"}).
          İtiraz dosyasına sözleşme, KABİS kaydı ve teslim/iade belgeleri eklenir.
        </div>
      )}
      <div className="alt-eylem" style={{ justifyContent: "flex-start" }}>
        {(c.durum === "ESLESTIRILDI" || c.durum === "ITIRAZ_EDILDI") && <Link className="dugme" href={`/panel/cezalar/${c.id}/itiraz`} target="_blank">İtiraz dosyasını aç</Link>}
        {c.durum === "ESLESTIRILDI" && gecis("ITIRAZ_EDILDI", "İtiraz edildi olarak işaretle")}
        {c.durum === "ITIRAZ_EDILDI" && gecis("IPTAL_EDILDI", "İtiraz kabul edildi")}
        {(c.durum === "ITIRAZ_EDILDI" || c.durum === "ESLESTIRILDI") && kr && gecis("BILDIRILDI", c.durum === "ESLESTIRILDI" ? "İtiraz etmeden kiracıya bildir" : "İtiraz reddedildi, kiracıya bildir")}
        {c.durum === "BILDIRILDI" && gecis("TAHSIL_EDILDI", "Tahsil edildi", "dugme")}
        {(c.durum === "BILDIRILDI" || c.durum === "KAYDEDILDI") && gecis("FIRMADA_KALDI", "Tahsil edilemedi, firmada kaldı", "dugme tehlike")}
      </div>
      {c.odemeler.length > 0 && <p style={{ fontSize: 14 }}>Tahsilat: {c.odemeler.map((o) => `${tl(Number(o.tutar))} (${yaz.tarihSaat(o.zaman)})`).join(", ")}</p>}
    </>
  );
}

export default function CezaDetay({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik params={params} /></Suspense>;
}
