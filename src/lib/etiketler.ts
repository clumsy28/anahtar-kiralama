// Sayılan türlerin ekranda görünen Türkçe adları ve renkleri (yeşil: tamam, sarı: bekleyen, kırmızı: acil, mavi: bilgi)
export type Renk = "yesil" | "sari" | "kirmizi" | "mavi" | "gri";

export const REZERVASYON_DURUMU: Record<string, [string, Renk]> = {
  BEKLEMEDE: ["Ödeme bekliyor", "sari"],
  ONAYLANDI: ["Onaylandı", "mavi"],
  KIRADA: ["Kirada", "yesil"],
  TAMAMLANDI: ["Tamamlandı", "gri"],
  IPTAL: ["İptal", "gri"],
  GELMEDI: ["Gelmedi", "kirmizi"],
};

export const ARAC_DURUMU: Record<string, [string, Renk]> = {
  MUSAIT: ["Müsait", "yesil"],
  HAZIRLIKTA: ["Hazırlıkta", "sari"],
  KIRADA: ["Kirada", "mavi"],
  BAKIMDA: ["Bakımda", "kirmizi"],
  PASIF: ["Pasif", "gri"],
};

export const CEZA_DURUMU: Record<string, [string, Renk]> = {
  KAYDEDILDI: ["Kaydedildi", "gri"],
  ESLESTIRILDI: ["İtiraz edilmeli", "kirmizi"],
  ITIRAZ_EDILDI: ["İtiraz edildi", "sari"],
  BILDIRILDI: ["Kiracıya bildirildi", "sari"],
  TAHSIL_EDILDI: ["Tahsil edildi", "yesil"],
  IPTAL_EDILDI: ["İptal edildi", "gri"],
  FIRMADA_KALDI: ["Firmada kaldı", "kirmizi"],
};

export const CEZA_TURU: Record<string, string> = { TRAFIK: "Trafik cezası", HGS_OGS: "HGS / OGS ihlali", OTOPARK: "Otopark" };
export const KANAL: Record<string, string> = { WEB: "Web sitesi", MOBIL: "Mobil uygulama", TELEFON: "Telefon", OFIS: "Ofise gelen", ACENTE: "Acente / otel", KURUMSAL: "Kurumsal anlaşma" };
export const ROL: Record<string, string> = { DANISMAN: "Şube danışmanı", VALE: "Vale", OPERASYON: "Operasyon sorumlusu", YONETICI: "Yönetici" };
export const HASAR_TURU: Record<string, string> = { CIZIK: "Çizik", GOCUK: "Göçük", KIRIK: "Kırık", CAM: "Cam", IC_MEKAN: "İç mekân", DIGER: "Diğer" };
export const BAKIM_TURU: Record<string, string> = {
  PERIYODIK: "Periyodik bakım", MUAYENE: "Muayene", TRAFIK_SIGORTASI: "Trafik sigortası", KASKO: "Kasko", LASTIK: "Lastik", ONARIM: "Onarım",
};
export const ODEME_TURU: Record<string, string> = {
  KAPORA: "Kapora", KIRA: "Kira", EK_UCRET: "Ek ücret", PROVIZYON: "Depozito provizyonu", PROVIZYON_IADE: "Provizyon iadesi", CEZA: "Ceza tahsilatı",
};

export function tl(x: number | string | { toString(): string }): string {
  return `${Math.round(Number(x)).toLocaleString("tr-TR")} TL`;
}
