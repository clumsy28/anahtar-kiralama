import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { maskele } from "@/lib/kimlik";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { YazdirDugmesi } from "./YazdirDugmesi";
import { kayitNo } from "@/lib/adres";

export const metadata = { title: "Kiralama sözleşmesi" };

/** İG-10: Motorlu Kara Taşıtlarının Kiralanması Hk. Yönetmelik md. 10/3'te sayılan zorunlu bilgileri içeren sözleşme. */
async function Sozlesme({ params }: { params: Promise<{ id: string }> }) {
  await kullaniciGetir();
  const { id } = await params;
  const kir = await db.kiralama.findUnique({
    where: { id: kayitNo(id) },
    include: { formlar: true, suruculer: { include: { surucu: true } }, rezervasyon: { include: { musteri: true, sinif: true, arac: true, alisSube: true, iadeSube: true, hizmetler: { include: { hizmet: true } } } } },
  });
  if (!kir) return <div className="hata-kutusu">Sözleşme bulunamadı.</div>;
  const rz = kir.rezervasyon, t = kir.formlar.find((f) => f.tip === "TESLIM");
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani,
    rz.hizmetler.map((h) => ({ ad: h.hizmet.ad, fiyat: Number(h.birimFiyat), ucretTipi: h.hizmet.ucretTipi, adet: h.adet })));
  return (
    <>
      <div className="yazdir-arac"><YazdirDugmesi /></div>
      <article className="yazdir-sayfa">
        <h1>Araç Kiralama Sözleşmesi, No {kir.sozlesmeNo}</h1>
        <p style={{ color: "var(--gri)" }}>Prototip belgesidir; kurgusal işletmeye aittir ve hukuki geçerliliği yoktur.</p>
        <h2>1. Taraflar</h2>
        <table><tbody>
          <tr><th>Kiraya veren</th><td>Anahtar Araç Kiralama (örnek işletme). Yetki belgesi no: YB-34-000000 (örnek), MERSİS no: 0000000000000000 (örnek)</td></tr>
          <tr><th>Kiracı</th><td>{rz.musteri.adUnvan}, kimlik / vergi no {maskele(rz.musteri.kimlikSon4)}, {rz.musteri.telefon}</td></tr>
          <tr><th>Tebligat adresi</th><td>{rz.musteri.adres ?? "–"}</td></tr>
          <tr><th>Sürücüler</th><td>{kir.suruculer.map((s) => `${s.surucu.adSoyad} (ehliyet no ${s.surucu.ehliyetNo}, veriliş ${yaz.tarih(s.surucu.ehliyetTarihi)})${s.anaSurucu ? ", ana sürücü" : ""}`).join("; ")}</td></tr>
        </tbody></table>
        <h2>2. Araç ve teslim durumu</h2>
        <table><tbody>
          <tr><th>Araç</th><td>{rz.arac?.plaka}, {rz.arac?.markaModel}, {rz.arac?.modelYili} model, {rz.arac?.yakitVites}</td></tr>
          <tr><th>Teslim</th><td>{rz.alisSube.ad}, {t ? yaz.tarihSaat(t.zaman) : yaz.tarihSaat(rz.alisZamani)}, {t?.km.toLocaleString("tr-TR")} km, yakıt/şarj {t?.yakitSeviyesi}/8</td></tr>
          <tr><th>İade</th><td>{rz.iadeSube.ad}, {yaz.tarihSaat(rz.iadeZamani)}</td></tr>
          <tr><th>KABİS bildirimi</th><td>{kir.kabisBildirimNo} ({kir.kabisBildirimZamani ? yaz.tarihSaat(kir.kabisBildirimZamani) : ""})</td></tr>
        </tbody></table>
        <h2>3. Ücretler</h2>
        <table><tbody>
          <tr><th>Kira bedeli</th><td>{f.gun} gün × {tl(f.gunlukFiyat)} = {tl(f.kiraBrut)}{f.indirim ? `, indirim ${tl(f.indirim)}` : ""}</td></tr>
          {f.hizmetler.map((h) => <tr key={h.ad}><th>{h.ad}</th><td>{tl(h.tutar)} ({h.aciklama})</td></tr>)}
          <tr><th>Kasko ve zorunlu trafik sigortası</th><td>Kira bedeline dahildir.</td></tr>
          <tr><th>Sözleşme toplamı</th><td><strong>{tl(Number(rz.tutar))}</strong> (iadede doğabilecek km, yakıt ve geç iade ücretleri hariç)</td></tr>
          <tr><th>Depozito</th><td>{tl(f.depozito)}, kart provizyonu. Araç iadesinden sonra en geç 7 gün içinde kaldırılır; mahsup edilecek kalem önceden bildirilir.</td></tr>
        </tbody></table>
        <h2>4. Kullanım koşulları</h2>
        <table><tbody>
          <tr><th>Km hakkı</th><td>Toplam {f.kmHakki.toLocaleString("tr-TR")} km; aşan her km için {Number(rz.sinif.kmAsimUcreti)} TL.</td></tr>
          <tr><th>Geç iade</th><td>1 saate kadar ücretsiz; aşan her başlayan 24 saat için günlük kira bedeli.</td></tr>
          <tr><th>Yakıt / şarj</th><td>Teslimdeki seviyede iade edilir; eksik her 1/8 için 450 TL.</td></tr>
          <tr><th>Köprü, otoyol ve trafik cezaları</th><td>HGS geçişleri kiracıya yansıtılır. Trafik cezaları KABİS kaydına dayanılarak kiracı adına düzenlenir (KTK md. 116).</td></tr>
          <tr><th>Hasar</th><td>Teslim ve iade belgelerinde kayıtlı olmayan hasar yansıtılamaz; hasar bedeli bağımsız ekspertiz raporuyla belirlenir.</td></tr>
          <tr><th>Fesih</th><td>Aracın kiracı dışındaki kişilere kullandırılması veya hukuka aykırı kullanımı halinde kiraya veren sözleşmeyi feshedebilir.</td></tr>
        </tbody></table>
        <h2>5. Onay</h2>
        <p>Kiracı, sözleşmeyi {kir.smsOnayZamani ? yaz.tarihSaat(kir.smsOnayZamani) : "–"} tarihinde {rz.musteri.telefon} numarasına gönderilen kodla elektronik olarak onaylamıştır.</p>
      </article>
    </>
  );
}

export default function SozlesmeSayfasi({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Sozlesme params={params} /></Suspense>;
}
