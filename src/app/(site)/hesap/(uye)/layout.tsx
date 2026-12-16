import Link from "next/link";
import { Suspense } from "react";
import { aktifUye } from "@/lib/uyelik";
import { cikisYap } from "../islemler";

async function Selam() {
  const u = await aktifUye();
  return u ? <p className="soluk">{u.adSoyad}</p> : null;
}

export default function HesapDuzeni({ children }: { children: React.ReactNode }) {
  return (
    <div className="hesap-duzen">
      <aside className="hesap-menu">
        <strong>Hesabım</strong>
        <Suspense fallback={null}><Selam /></Suspense>
        <nav aria-label="Hesap menüsü">
          <Link href="/hesap">Rezervasyonlarım</Link>
          <Link href="/hesap/bilgiler">Bilgilerim</Link>
          <Link href="/#ara">Yeni rezervasyon</Link>
        </nav>
        <form action={cikisYap}><button type="submit">Çıkış yap</button></form>
      </aside>
      <div className="hesap-icerik">{children}</div>
    </div>
  );
}
