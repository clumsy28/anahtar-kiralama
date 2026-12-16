import type { Metadata } from "next";
import { BulunamadiIcerik } from "@/components/SiteAlt";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function SiteBulunamadi() {
  return <BulunamadiIcerik />;
}
