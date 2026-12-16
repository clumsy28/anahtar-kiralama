import { SiteAlt } from "@/components/SiteAlt";
import { SiteUst } from "@/components/SiteUst";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-sayfa">
      <SiteUst />
      <main className="site-govde">{children}</main>
      <SiteAlt />
    </div>
  );
}
