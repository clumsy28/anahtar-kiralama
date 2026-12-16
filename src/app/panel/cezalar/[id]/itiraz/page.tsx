import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { itirazSonTarihi } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { yetkiIste } from "@/lib/yetki";
import { YazdirDugmesi } from "../../../kiralamalar/[id]/sozlesme/YazdirDugmesi";
import { kayitNo } from "@/lib/adres";

export const metadata = { title: "İtiraz dosyası" };

/** UC-15 İtiraz Dosyası Hazırla: 5326 s. Kabahatler Kanunu md. 27 uyarınca sulh ceza hâkimliğine başvuru için özet. */
async function Dosya({ params }: { params: Promise<{ id: string }> }) {
  await yetkiIste("OPERASYON");
  const { id } = await params;
  const c = await db.ceza.findUnique({ where: { id: kayitNo(id) }, include: { arac: true, kiralama: { include: { formlar: true, suruculer: { include: { surucu: true } }, rezervasyon: { include: { musteri: true } } } } } });
  if (!c || !c.kiralama) return <div className="hata-kutusu">Eşleşmiş bir kiralama yok; itiraz dosyası hazırlanamaz.</div>;
  if (c.tur !== "TRAFIK" || !["ESLESTIRILDI", "ITIRAZ_EDILDI"].includes(c.durum)) return <div className="hata-kutusu">İtiraz dosyası yalnızca firmaya kesilmiş ve kiracıyla eşleşmiş trafik cezaları için hazırlanır.</div>;
  const kr = c.kiralama, t = kr.formlar.find((f) => f.tip === "TESLIM"), i = kr.formlar.find((f) => f.tip === "IADE");
  return (
    <>
      <div className="yazdir-arac"><YazdirDugmesi /></div>
      <article className="yazdir-sayfa">
        <h1>İdari para cezasına itiraz için ek belge özeti</h1>
        <p style={{ color: "var(--gri)" }}>Prototip belgesidir. Son başvuru günü: <strong>{yaz.tarih(itirazSonTarihi(c.tebligTarihi))}</strong> (tebliğden itibaren 15 gün, 5326 s. Kabahatler Kanunu md. 27).</p>
        <h2>1. İtiraz edilen ceza</h2>
        <table><tbody>
          <tr><th>Tutanak / belge no</th><td>{c.belgeNo}</td></tr>
          <tr><th>Araç plakası</th><td>{c.arac.plaka}</td></tr>
          <tr><th>İhlal zamanı</th><td>{yaz.tarihSaat(c.ihlalZamani)}</td></tr>
          <tr><th>Tebliğ tarihi</th><td>{yaz.tarih(c.tebligTarihi)}</td></tr>
          <tr><th>Tutar</th><td>{tl(Number(c.tutar))}</td></tr>
          <tr><th>Açıklama</th><td>{c.aciklama}</td></tr>
        </tbody></table>
        <h2>2. İtiraz gerekçesi</h2>
        <p>Araç, ihlal anında aşağıda bilgileri bulunan kiracıya kiralanmış ve kiralama, teslim sırasında Kiralık Araç Bildirim Sistemi&apos;ne (KABİS) bildirilmiştir.
          2918 sayılı Karayolları Trafik Kanunu&apos;nun 116. maddesinin son fıkrası uyarınca cezanın, tebligata elverişli adresi bulunan kiracı adına düzenlenmesi gerekmektedir.</p>
        <h2>3. Kiralama kaydı</h2>
        <table><tbody>
          <tr><th>Sözleşme no</th><td>{kr.sozlesmeNo}</td></tr>
          <tr><th>Kiracı</th><td>{kr.rezervasyon.musteri.adUnvan}</td></tr>
          <tr><th>Sürücü(ler)</th><td>{kr.suruculer.map((s) => s.surucu.adSoyad).join(", ")}</td></tr>
          <tr><th>Kiracının tebligat adresi</th><td>{kr.rezervasyon.musteri.adres}</td></tr>
          <tr><th>KABİS bildirim no ve zamanı</th><td>{kr.kabisBildirimNo}, {kr.kabisBildirimZamani ? yaz.tarihSaat(kr.kabisBildirimZamani) : ""}</td></tr>
          <tr><th>Taşıt teslim belgesi</th><td>{t ? `${yaz.tarihSaat(t.zaman)}, ${t.km.toLocaleString("tr-TR")} km` : "–"}</td></tr>
          <tr><th>Taşıt iade belgesi</th><td>{i ? `${yaz.tarihSaat(i.zaman)}, ${i.km.toLocaleString("tr-TR")} km` : "Kiralama devam ediyor"}</td></tr>
        </tbody></table>
        <h2>4. Eklenecek belgeler</h2>
        <ul style={{ paddingLeft: 20 }}><li>Kiralama sözleşmesi ({kr.sozlesmeNo})</li><li>KABİS bildirim kaydının çıktısı</li><li>Taşıt teslim ve iade belgeleri</li><li>Tebliğ edilen ceza tutanağı</li></ul>
      </article>
    </>
  );
}

export default function Itiraz({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Dosya params={params} /></Suspense>;
}
