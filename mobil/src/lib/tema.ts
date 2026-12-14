/** Web sitesiyle aynı palet (raporun 12.1 Kurumsal Kimlik bölümü, Tablo 12.1). */
export const renk = {
  mavi: "#0B4F9C",
  maviKoyu: "#083B75",
  maviAcik: "#E7EFF8",
  maviYazi: "#CFE0F3",
  asfalt: "#22272E",
  gri: "#5B6570",
  zemin: "#F2F4F6",
  cizgi: "#D5DAE0",
  beyaz: "#FFFFFF",
  sinyal: "#F0A500",
  sinyalAcik: "#FFF4D6",
  sinyalYazi: "#7A5300",
  yesil: "#1F7A4D",
  yesilAcik: "#E3F2EA",
  kirmizi: "#B3261E",
  kirmiziAcik: "#FBEAE8",
  pasif: "#C8CED5",
} as const;

/** Overpass: Türkiye'deki yol levhalarında kullanılan harf karakterinden türetilmiş açık kaynak yazı tipi. */
export const yazi = {
  normal: "Overpass_400Regular",
  orta: "Overpass_600SemiBold",
  kalin: "Overpass_700Bold",
  siyah: "Overpass_800ExtraBold",
} as const;

export type EtiketRengi = "yesil" | "sari" | "kirmizi" | "mavi" | "gri";

export const etiketRenkleri: Record<EtiketRengi, { zemin: string; yazi: string }> = {
  yesil: { zemin: renk.yesilAcik, yazi: renk.yesil },
  sari: { zemin: renk.sinyalAcik, yazi: renk.sinyalYazi },
  kirmizi: { zemin: renk.kirmiziAcik, yazi: renk.kirmizi },
  mavi: { zemin: renk.maviAcik, yazi: renk.mavi },
  gri: { zemin: "#E9ECEF", yazi: renk.gri },
};

export const REZERVASYON_DURUMU: Record<string, [string, EtiketRengi]> = {
  BEKLEMEDE: ["Ödeme bekliyor", "sari"],
  ONAYLANDI: ["Onaylandı", "mavi"],
  KIRADA: ["Kirada", "yesil"],
  TAMAMLANDI: ["Tamamlandı", "gri"],
  IPTAL: ["İptal", "gri"],
  GELMEDI: ["Gelmedi", "kirmizi"],
};

export const HASAR_TURLERI: [string, string][] = [
  ["CIZIK", "Çizik"], ["GOCUK", "Göçük"], ["KIRIK", "Kırık"], ["CAM", "Cam"], ["IC_MEKAN", "İç mekân"], ["DIGER", "Diğer"],
];

export function tl(x: number): string {
  return `${Math.round(x).toLocaleString("tr-TR")} TL`;
}
