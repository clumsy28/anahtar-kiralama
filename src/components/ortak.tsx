import Link from "next/link";
import type { Renk } from "@/lib/etiketler";

export function LogoIsaret({ boyut = 30 }: { boyut?: number }) {
  return (
    <svg viewBox="0 0 30 30" width={boyut} height={boyut} aria-hidden="true">
      <rect width="30" height="30" rx="6" fill="#0B4F9C" />
      <path d="M12 3h6v9h9v6h-9v9h-6v-9H3v-6h9z" fill="#fff" />
      <path d="M15 5v5M15 20v5M5 15h5M20 15h5" stroke="#0B4F9C" strokeWidth="1.3" strokeDasharray="1.6 1.6" />
    </svg>
  );
}

export function Logo({ alt = "Araç Kiralama", href = "/", ad = "Kavşak" }: { alt?: string; href?: string; ad?: string }) {
  return (
    <Link href={href} className="logo">
      <LogoIsaret />
      <span>{ad}<small>{alt}</small></span>
    </Link>
  );
}

export function Plaka({ plaka, buyuk }: { plaka: string; buyuk?: boolean }) {
  return <span className={`plaka${buyuk ? " buyuk" : ""}`}><span>{plaka}</span></span>;
}

export function Etiket({ renk, children }: { renk: Renk; children: React.ReactNode }) {
  return <span className={`etiket ${renk}`}>{children}</span>;
}

export function DurumEtiketi({ tablo, durum }: { tablo: Record<string, [string, Renk]>; durum: string }) {
  const [ad, renk] = tablo[durum] ?? [durum, "gri"];
  return <Etiket renk={renk}>{ad}</Etiket>;
}

/** Sınıf listesinde kullanılan yandan araç silueti */
export function AracSilueti({ tip, soluk }: { tip: string; soluk?: boolean }) {
  const renk = soluk ? "#5B6570" : "#22272E";
  const dolgu = soluk ? "#EEF0F2" : "#DCE5EF";
  const suv = /SUV|Ticari/.test(tip);
  const govde = suv
    ? "M12 46V34c0-5 3-8 8-9l14-11c4-3 9-5 15-5h40c6 0 10 2 14 5l14 12c8 1 15 4 17 9v11H12z"
    : "M12 44c0-6 3-9 9-11l17-12c5-3 10-5 17-5h30c7 0 12 2 17 6l14 11c9 1 18 4 20 9v6H12z";
  return (
    <svg viewBox="0 0 150 62" aria-hidden="true">
      <path d={govde} fill={dolgu} stroke={renk} strokeWidth="2" />
      <circle cx="41" cy="48" r={suv ? 9 : 8} fill="#fff" stroke={renk} strokeWidth="2.5" />
      <circle cx="112" cy="48" r={suv ? 9 : 8} fill="#fff" stroke={renk} strokeWidth="2.5" />
    </svg>
  );
}

export function YonOku({ yon }: { yon: "sag" | "yukari" | "capraz" }) {
  const d = yon === "sag" ? "M3 11h13M11 5l6 6-6 6" : yon === "yukari" ? "M11 19V5M5 11l6-6 6 6" : "M5 17L17 5M9 5h8v8";
  return <svg viewBox="0 0 22 22" aria-hidden="true"><path d={d} stroke="#fff" strokeWidth="2.6" fill="none" /></svg>;
}

export function Yukleniyor({ metin = "Yükleniyor…" }: { metin?: string }) {
  return <div className="yukleniyor" role="status">{metin}</div>;
}
