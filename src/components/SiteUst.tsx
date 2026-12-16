import Link from "next/link";
import { Suspense } from "react";
import { aktifUye } from "@/lib/uyelik";
import { Logo } from "./ortak";

function GirisBaglantilari() {
  return (
    <>
      <Link href="/hesap/giris" className="dugme ikincil kucuk">Giriş yap</Link>
      <Link href="/hesap/uye-ol" className="dugme kucuk">Üye ol</Link>
    </>
  );
}

async function HesapDurumu() {
  const u = await aktifUye();
  if (!u) return <GirisBaglantilari />;
  const [ad] = u.adSoyad.split(" ");
  return <Link href="/hesap" className="dugme ikincil kucuk hesap-dugme"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="6.5" r="3.6" fill="currentColor" /><path d="M2.8 18c.6-4 3.5-6.2 7.2-6.2s6.6 2.2 7.2 6.2z" fill="currentColor" /></svg>Hesabım ({ad})</Link>;
}

/** Müşteri sitesinin üst şeridi. Dar ekranda menü, CSS'teki onay kutusu yöntemiyle açılıp kapanır (JavaScript gerekmez). */
export function SiteUst() {
  return (
    <header className="site-ust">
      <Logo alt="Araç Kiralama" />
      <input type="checkbox" id="menu-anahtari" className="menu-anahtari" aria-label="Menüyü aç" />
      <label htmlFor="menu-anahtari" className="menu-dugmesi" aria-hidden="true"><span /><span /><span /></label>
      <div className="site-menu">
        <nav aria-label="Ana menü">
          <Link href="/#ara">Araç kirala</Link>
          <Link href="/araclar">Araçlarımız</Link>
          <Link href="/subeler">Şubeler</Link>
          <Link href="/sss">Sık sorulan sorular</Link>
        </nav>
        <div className="hesap-alan">
          <Link href="/rezervasyon-sorgula" className="sorgula">Rezervasyon sorgula</Link>
          <Suspense fallback={<GirisBaglantilari />}><HesapDurumu /></Suspense>
        </div>
      </div>
    </header>
  );
}
