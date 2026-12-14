import Link from "next/link";
import { Logo } from "@/components/ortak";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-ust">
        <Logo alt="Araç Kiralama, Anadolu Yakası" />
        <nav aria-label="Ana menü">
          <Link href="/#ara">Araç ara</Link>
          <Link href="/kosullar">Kiralama koşulları</Link>
          <Link href="/rezervasyonum">Rezervasyonum</Link>
          <Link href="/uygulama">Mobil uygulama</Link>
          <Link href="/kimlik">Kurumsal kimlik</Link>
        </nav>
        <Link href="/giris" className="tel">Personel girişi</Link>
      </header>
      <main className="site-govde">{children}</main>
      <footer className="site-alt">
        <div>
          <strong>Anahtar Araç Kiralama</strong>
          Kozyatağı, Ataşehir ve Sabiha Gökçen Havalimanı.<br />Fiyatlara kasko ve zorunlu trafik sigortası dahildir.
        </div>
        <div>
          <strong>Bilgi</strong>
          <Link href="/kosullar">Kiralama koşulları</Link><br />
          <Link href="/aydinlatma">Kişisel verilerin işlenmesi (aydınlatma metni)</Link>
        </div>
        <div>
          <strong>Müşteri</strong>
          <Link href="/rezervasyonum">Rezervasyonu görüntüle veya iptal et</Link><br />
          <Link href="/uygulama">Android ve iPhone uygulaması</Link>
        </div>
        <p className="prototip-notu">
          Bu site, Nişantaşı Üniversitesi EYON203 Sistem Analizi ve Tasarımı dersi kapsamında hazırlanmış bir prototiptir.
          &quot;Anahtar Araç Kiralama&quot; kurgusal bir işletmedir; sitedeki fiyatlar, araçlar ve kişiler örnek veridir.
          Ödeme adımı test amaçlıdır, gerçek bir ödeme alınmaz.
        </p>
      </footer>
    </>
  );
}
