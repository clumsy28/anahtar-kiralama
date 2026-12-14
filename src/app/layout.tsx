import type { Metadata } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700", "800"], variable: "--font-overpass" });

export const metadata: Metadata = {
  title: { default: "Anahtar Araç Kiralama", template: "%s | Anahtar Araç Kiralama" },
  description:
    "Anahtar Kiralama Yönetim Sistemi (AKYS) – Sistem Analizi ve Tasarımı dersi için hazırlanmış prototip. Gerçek bir işletmeye ait değildir.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
