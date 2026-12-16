import Link from "next/link";
import { LogoIsaret } from "./ortak";

/** Müşteri sitesinin alt bilgisi (site düzeni ve "sayfa bulunamadı" ekranı ortak kullanır). */
export function SiteAlt() {
  return (
    <footer className="site-alt">
      <div className="alt-marka">
        <LogoIsaret boyut={34} />
        <p>Kozyatağı, Ataşehir ve Sabiha Gökçen Havalimanı&apos;nda günlük ve uzun süreli araç kiralama. Fiyatlara kasko ve zorunlu trafik sigortası dahildir.</p>
      </div>
      <div>
        <strong>Kiralama</strong>
        <Link href="/#ara">Araç kirala</Link>
        <Link href="/araclar">Araçlarımız</Link>
        <Link href="/subeler">Şubeler</Link>
      </div>
      <div>
        <strong>Yardım</strong>
        <Link href="/sss">Sık sorulan sorular</Link>
        <Link href="/kosullar">Kiralama koşulları</Link>
        <Link href="/aydinlatma">Aydınlatma metni</Link>
      </div>
      <div>
        <strong>Hesabım</strong>
        <Link href="/hesap">Rezervasyonlarım</Link>
        <Link href="/rezervasyon-sorgula">Rezervasyon sorgula</Link>
        <Link href="/hesap/uye-ol">Üye ol</Link>
      </div>
      <div className="alt-serit">
        <span>© 2026 Anahtar Araç Kiralama</span>
        <span className="prototip-notu">Ders projesi için hazırlanmış örnek bir sitedir; işletme kurgusaldır ve gerçek ödeme alınmaz.</span>
        <Link href="/giris">Personel girişi</Link>
      </div>
    </footer>
  );
}

/** "Sayfa bulunamadı" içeriği: hem genel 404'te hem site içindeki notFound() çağrılarında kullanılır. */
export function BulunamadiIcerik() {
  return (
    <div className="sayfa-dar">
      <h1>Aradığınız sayfa bulunamadı</h1>
      <p>Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir. Bir rezervasyonun ayrıntısını arıyorsanız rezervasyon numaranızla sorgulayabilirsiniz.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
        <Link className="dugme" href="/">Ana sayfaya dön</Link>
        <Link className="dugme ikincil" href="/rezervasyon-sorgula">Rezervasyon sorgula</Link>
      </div>
    </div>
  );
}
