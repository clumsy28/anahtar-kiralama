import Link from "next/link";
import { LogoIsaret } from "@/components/ortak";
import { SiteUst } from "@/components/SiteUst";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-sayfa">
      <SiteUst />
      <main className="site-govde">{children}</main>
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
    </div>
  );
}
