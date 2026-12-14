import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ortak";
import { db } from "@/lib/db";
import { ROL } from "@/lib/etiketler";
import { gunEkle } from "@/lib/zaman";
import { kullaniciGetir, yetkiliMi } from "@/lib/yetki";
import { cikisYap } from "../giris/islemler";
import { YanMenuBaglantilari, type MenuOgesi } from "./YanMenuBaglantilari";

async function YanMenu() {
  const k = await kullaniciGetir();
  const simdi = new Date();
  const [bakimUyari, cezaAcik] = await Promise.all([
    db.bakim.count({ where: { gecerlilikBitis: { gte: simdi, lte: gunEkle(simdi, 30) } } }),
    db.ceza.count({ where: { durum: { in: ["KAYDEDILDI", "ESLESTIRILDI"] } } }),
  ]);
  const ogeler: MenuOgesi[] = [
    { href: "/panel", ad: "Bugün" },
    { href: "/panel/rezervasyonlar", ad: "Rezervasyonlar" },
    { href: "/panel/plan", ad: "Araç planı" },
    { href: "/panel/filo", ad: "Filo ve bakım", rozet: bakimUyari },
  ];
  if (yetkiliMi(k, "OPERASYON")) ogeler.push({ href: "/panel/cezalar", ad: "Cezalar ve HGS", rozet: cezaAcik });
  if (yetkiliMi(k, "YONETICI")) ogeler.push({ href: "/panel/raporlar", ad: "Raporlar" });
  ogeler.push({ href: "/panel/iletiler", ad: "Giden iletiler" });
  return (
    <aside className="yan">
      <Logo alt="Anahtar Kiralama Yönetim Sistemi" ad="AKYS" href="/panel" />
      <YanMenuBaglantilari ogeler={ogeler} />
      <div className="alt-bilgi">
        <Link href="/uygulama" className="mobil-baglanti">Mobil uygulama (teslim ve iade)</Link>
        <div><strong>{k.adSoyad}</strong>{ROL[k.rol]}, {k.subeAd}</div>
        <form action={cikisYap}><button type="submit">Çıkış yap</button></form>
      </div>
    </aside>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="uygulama">
      <Suspense fallback={<aside className="yan"><Logo alt="Anahtar Kiralama Yönetim Sistemi" ad="AKYS" href="/panel" /></aside>}>
        <YanMenu />
      </Suspense>
      <main className="icerik">{children}</main>
    </div>
  );
}
