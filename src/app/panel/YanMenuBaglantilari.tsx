"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type MenuOgesi = { href: string; ad: string; rozet?: number };

export function YanMenuBaglantilari({ ogeler }: { ogeler: MenuOgesi[] }) {
  const yol = usePathname();
  return (
    <nav aria-label="Panel menüsü">
      {ogeler.map((o) => {
        const aktif = o.href === "/panel" ? yol === "/panel" : yol.startsWith(o.href);
        return (
          <Link key={o.href} href={o.href} className={aktif ? "aktif" : undefined} aria-current={aktif ? "page" : undefined}>
            {o.ad} {o.rozet ? <b>{o.rozet}</b> : null}
          </Link>
        );
      })}
    </nav>
  );
}
