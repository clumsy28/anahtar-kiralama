import type { Metadata } from "next";
import { BulunamadiIcerik, SiteAlt } from "@/components/SiteAlt";
import { SiteUst } from "@/components/SiteUst";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

/** Hiçbir sayfayla eşleşmeyen adresler için (site düzeninin dışında kaldığı için üst ve alt şerit burada eklenir). */
export default function Bulunamadi() {
  return (
    <div className="site-sayfa">
      <SiteUst />
      <main className="site-govde"><BulunamadiIcerik /></main>
      <SiteAlt />
    </div>
  );
}
